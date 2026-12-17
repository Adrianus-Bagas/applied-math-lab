import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type LabDb, labJobs, migrateLab, openLab } from "@lab/db/lab";
import { startTestServer } from "@lab/db/testing";
import { Contracts, enqueue, reclaimStale } from "@lab/jobqueue";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { Worker, type WorkerOptions } from "../src/worker.js";

const KIND = "uji.kerja";
let server: Awaited<ReturnType<typeof startTestServer>>;
let url: string;
let db: LabDb;
let close: () => Promise<void>;
let kontrak: Contracts;

beforeAll(async () => {
  const folder = mkdtempSync(join(tmpdir(), "kontrak-"));
  writeFileSync(
    join(folder, `${KIND}.v1.schema.json`),
    JSON.stringify({
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      required: ["mode"],
      properties: { mode: { type: "string" }, x: { type: "integer" } },
    }),
  );
  kontrak = Contracts.fromFolder(folder);
  server = await startTestServer();
  url = await server.createDatabase();
  await migrateLab(url);
  ({ db, close } = openLab(url, { maks: 5 }));
}, 120_000);
afterAll(async () => {
  await close();
  await server.stop();
});
beforeEach(() => db.delete(labJobs));

const DIAM = { log() {}, warn() {}, error() {} };

/** Nyalakan pekerja selama `f`; galat dari pekerja diteruskan ke tes. */
async function withWorker(
  f: () => Promise<void>,
  opsi: Partial<WorkerOptions> = {},
) {
  const pekerja = new Worker(
    {
      databaseUrl: url,
      kinds: [KIND],
      berkasThread: new URL("./helpers/test-thread.mjs", import.meta.url),
      workerId: "w-uji",
      detakMs: 100,
      basiMs: 60_000,
      reaperMs: 60_000,
      retry: { dasar: 0.01, maks: 0.05 },
      ...opsi,
    },
    db,
    kontrak,
    DIAM,
  );
  const henti = new AbortController();
  const jalan = pekerja.run(henti.signal);
  try {
    await Promise.race([f(), jalan]);
  } finally {
    henti.abort();
    await jalan;
  }
}

/** Masukkan job uji ke antrean; mengembalikan id. */
const submitJob = (
  payload: Record<string, unknown>,
  lain: { maxAttempts?: number; timeoutS?: number } = {},
) =>
  db.transaction((tx) =>
    enqueue(tx, kontrak, { kind: KIND, schemaVersion: 1, payload, ...lain }),
  );
/** Baris lengkap satu job. */
const readJob = async (id: string) =>
  (await db.select().from(labJobs).where(eq(labJobs.id, id)))[0]!;
/** Tunggu `ms` milidetik. */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Tunggu job mencapai salah satu status, paling lama ±10 detik. */
async function waitForStatus(id: string, ...status: string[]) {
  for (let i = 0; i < 400; i++) {
    const job = await readJob(id);
    if (status.includes(job.status)) return job;
    await sleep(25);
  }
  throw new Error(
    `job tidak mencapai ${status}: ${(await readJob(id)).status}`,
  );
}

test("sukses, dibangunkan NOTIFY", async () => {
  await withWorker(async () => {
    await sleep(300); // beri waktu masuk ke tahap menunggu; poll bawaan 30 dtk
    const mulai = performance.now();
    const job = await waitForStatus(
      await submitJob({ mode: "echo", x: 7 }),
      "succeeded",
    );
    expect(performance.now() - mulai).toBeLessThan(3000);
    expect(job).toMatchObject({
      attempts: 1,
      result: { echo: 7 },
      progress: { tahap: "mulai" },
    });
  });
});

test("polling cadangan saat NOTIFY tidak ada", async () => {
  await withWorker(
    async () => {
      await sleep(200);
      const [b] = await db
        .insert(labJobs)
        .values({ kind: KIND, schemaVersion: 1, payload: { mode: "echo" } })
        .returning();
      await waitForStatus(b!.id, "succeeded");
    },
    { pollMs: 200 },
  );
});

test("loop sinkron tidak menghentikan heartbeat", async () => {
  // Reaper lain menyapu dengan ambang 400 ms selagi handler memblokir 1,5 dtk.
  // Tanpa thread terpisah, job ini akan diambil alih dan attempts menjadi 2.
  await withWorker(async () => {
    const id = await submitJob({ mode: "sibuk", x: 1500 });
    await waitForStatus(id, "running");
    for (let i = 0; i < 10; i++) {
      expect(await reclaimStale(db, 0.4)).toEqual([]);
      await sleep(100);
    }
    expect(await waitForStatus(id, "succeeded")).toMatchObject({ attempts: 1 });
  });
});

test("timeout menghentikan loop sinkron, lalu worker mengambil job berikutnya", async () => {
  await withWorker(async () => {
    const id = await submitJob(
      { mode: "sibuk", x: 60_000 },
      { maxAttempts: 1, timeoutS: 1 },
    );
    const berikut = await submitJob({ mode: "echo", x: 1 });
    expect(await waitForStatus(id, "failed")).toMatchObject({
      error: { kind: "timeout", timeout_s: 1, worker_id: "w-uji", attempt: 1 },
      result: null,
    });
    await waitForStatus(berikut, "succeeded");
  });
});

test("galat biasa diulang sampai jatah habis", async () => {
  await withWorker(
    async () => {
      const id = await submitJob({ mode: "galat" }, { maxAttempts: 2 });
      expect(await waitForStatus(id, "failed")).toMatchObject({
        attempts: 2,
        error: { kind: "TypeError", message: "sementara" },
      });
    },
    { pollMs: 100 },
  );
});

test.each([
  ["permanen", "GalatPermanen", /mustahil/],
  ["nan", "GalatPermanen", /hasil\.dalam\.nilai/],
  ["heap", "ERR_WORKER_OUT_OF_MEMORY", /memory/],
])(
  "%s: gagal tanpa diulang",
  async (mode, kind, pesan) => {
    await withWorker(async () => {
      const job = await waitForStatus(await submitJob({ mode }), "failed");
      expect(job).toMatchObject({
        attempts: 1,
        error: { kind, message: expect.stringMatching(pesan) },
      });
    });
  },
  20_000,
);

test("thread yang keluar tanpa hasil dicatat sebagai galat", async () => {
  await withWorker(async () => {
    const id = await submitJob({ mode: "keluar" }, { maxAttempts: 1 });
    expect(await waitForStatus(id, "failed")).toMatchObject({
      error: { kind: "ThreadBerhenti" },
    });
  });
});

test("payload tidak sah langsung gagal", async () => {
  await withWorker(
    async () => {
      const [b] = await db
        .insert(labJobs)
        .values({ kind: KIND, schemaVersion: 1, payload: { x: "teks" } })
        .returning();
      expect(await waitForStatus(b!.id, "failed")).toMatchObject({
        attempts: 1,
        error: { kind: "invalid_payload" },
      });
    },
    { pollMs: 100 },
  );
});

test("lease yang diserobot: thread dihentikan, hasil dibuang", async () => {
  await withWorker(async () => {
    const id = await submitJob({ mode: "sibuk", x: 60_000 });
    await waitForStatus(id, "running");
    await db
      .update(labJobs)
      .set({ workerId: "penyusup" })
      .where(eq(labJobs.id, id));
    // Worker bebas lagi jauh sebelum 60 dtk, dan job milik penyusup tidak tersentuh.
    await waitForStatus(await submitJob({ mode: "echo", x: 1 }), "succeeded");
    expect(await readJob(id)).toMatchObject({
      status: "running",
      workerId: "penyusup",
      result: null,
    });
  });
});

test("reaper mengambil alih job worker yang mati", async () => {
  const id = await submitJob({ mode: "echo", x: 3 });
  await db
    .update(labJobs)
    .set({
      status: "running",
      attempts: 1,
      workerId: "mati",
      heartbeatAt: sql`now() - interval '1 hour'`,
    })
    .where(eq(labJobs.id, id));
  await withWorker(async () => {
    expect(await waitForStatus(id, "succeeded")).toMatchObject({
      attempts: 2,
      workerId: "w-uji",
      result: { echo: 3 },
    });
  });
});

test("progres beruntun digabung dan yang terakhir tersimpan", async () => {
  await withWorker(async () => {
    const job = await waitForStatus(
      await submitJob({ mode: "cerewet", x: 20_000 }),
      "succeeded",
    );
    expect(job.progress).toEqual({ i: 20_000 });
  });
});

test("SIGTERM menunggu job berjalan selesai", async () => {
  let id = "";
  await withWorker(async () => {
    id = await submitJob({ mode: "sibuk", x: 500 });
    await waitForStatus(id, "running");
  });
  expect((await readJob(id)).status).toBe("succeeded");
});

test("crash-only: koneksi LISTEN putus membuat run() melempar", async () => {
  await expect(
    withWorker(async () => {
      await sleep(200);
      await db.execute(
        sql`select pg_terminate_backend(pid) from pg_stat_activity
            where application_name = 'lab-worker-dengar' and datname = current_database()`,
      );
      await sleep(5000);
    }),
  ).rejects.toThrow();
});

test("menolak mulai bila job tidak punya kontrak", async () => {
  await expect(
    withWorker(async () => {}, { kinds: ["tanpa.kontrak"] }),
  ).rejects.toThrow(/tanpa kontrak/);
});
