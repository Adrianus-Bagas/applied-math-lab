import { type LabDb, labJobs, migrateLab, openLab } from "@lab/db/lab";
import { startTestServer } from "@lab/db/testing";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import {
  claim,
  complete,
  Contracts,
  enqueue,
  fail,
  heartbeat,
  reclaimStale,
  reportProgress,
} from "../src/index.js";

let server: Awaited<ReturnType<typeof startTestServer>>;
let db: LabDb;
let close: () => Promise<void>;

beforeAll(async () => {
  server = await startTestServer();
  const url = await server.createDatabase();
  await migrateLab(url);
  ({ db, close } = openLab(url, { maks: 8 }));
}, 120_000);
afterAll(async () => {
  await close();
  await server.stop();
});
beforeEach(() => db.delete(labJobs));

/** Sisipkan job langsung ke tabel, tanpa validasi dan NOTIFY; mengembalikan id. */
async function insertJob(nilai: Partial<typeof labJobs.$inferInsert> = {}) {
  const [b] = await db
    .insert(labJobs)
    .values({ kind: "demo", schemaVersion: 1, payload: {}, ...nilai })
    .returning();
  return b!.id;
}
/** Baris lengkap satu job. */
const readJob = async (id: string) =>
  (await db.select().from(labJobs).where(eq(labJobs.id, id)))[0]!;
/** Buat semua lease yang berjalan menjadi basi. */
const expireLeases = () =>
  db
    .update(labJobs)
    .set({ heartbeatAt: sql`now() - interval '1 hour'` })
    .where(eq(labJobs.status, "running"));

test("klaim: antrean kosong, saringan kind, prioritas, attempts naik", async () => {
  expect(await claim(db, "w1", ["demo"])).toBeUndefined();
  await insertJob({ payload: { i: 1 } });
  const tinggi = await insertJob({ priority: 5, payload: { i: 2 } });
  expect(await claim(db, "w1", ["lain"])).toBeUndefined();
  const job = await claim(db, "w1", ["lain", "demo"]);
  expect(job).toMatchObject({ id: tinggi, attempts: 1, payload: { i: 2 } });
  expect((await readJob(tinggi)).status).toBe("running");
});

test("klaim konkuren: tiap job tepat sekali", async () => {
  const ids = await Promise.all(Array.from({ length: 50 }, () => insertJob()));
  const diklaim: string[] = [];
  await Promise.all(
    Array.from({ length: 8 }, async (_, w) => {
      for (;;) {
        const job = await claim(db, `w${w}`, ["demo"]);
        if (!job) return;
        diklaim.push(job.id);
      }
    }),
  );
  expect(diklaim.toSorted()).toEqual(ids.toSorted());
});

test("klaim melewati baris yang sedang dikunci transaksi lain", async () => {
  const pertama = await insertJob({ priority: 9 });
  const kedua = await insertJob();
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select 1 from lab_jobs where id = ${pertama} for update`,
    );
    expect((await claim(db, "w1", ["demo"]))?.id).toBe(kedua);
  });
});

test("fencing menolak percobaan basi meski worker_id sama", async () => {
  await insertJob();
  const lama = (await claim(db, "w1", ["demo"]))!;
  await expireLeases();
  expect(await reclaimStale(db, 30)).toEqual([
    { id: lama.id, status: "queued" },
  ]);
  expect((await readJob(lama.id)).error).toEqual({
    kind: "lease_expired",
    worker_id: "w1",
    attempt: 1,
  });
  const baru = (await claim(db, "w1", ["demo"]))!;
  expect(baru.attempts).toBe(2);

  expect(await heartbeat(db, lama)).toBe(false);
  expect(await reportProgress(db, lama, { basi: true })).toBe(false);
  expect(await complete(db, lama, { basi: true })).toBe(false);
  expect(await fail(db, lama, { kind: "x" }, 0)).toBe("hilang");
  expect(await heartbeat(db, baru)).toBe(true);
  expect(await complete(db, baru, { ok: true })).toBe(true);
  expect(await readJob(lama.id)).toMatchObject({
    status: "succeeded",
    result: { ok: true },
  });
});

test("gagal: diulang setelah jeda, lalu gagal saat jatah habis", async () => {
  const id = await insertJob({ maxAttempts: 2 });
  const j1 = (await claim(db, "w1", ["demo"]))!;
  expect(await fail(db, j1, { kind: "boom" }, 60)).toBe("ulang");
  expect(await readJob(id)).toMatchObject({
    status: "queued",
    finishedAt: null,
  });
  expect(await claim(db, "w1", ["demo"])).toBeUndefined(); // run_after di depan
  await db.update(labJobs).set({ runAfter: sql`now()` });
  const j2 = (await claim(db, "w1", ["demo"]))!;
  expect(await fail(db, j2, { kind: "boom" }, 60)).toBe("gagal");
  expect(await readJob(id)).toMatchObject({
    status: "failed",
    error: { kind: "boom", worker_id: "w1", attempt: 2 },
    finishedAt: expect.any(Date),
  });
});

test("gagal permanen tidak diulang", async () => {
  await insertJob();
  const job = (await claim(db, "w1", ["demo"]))!;
  expect(await fail(db, job, { kind: "x" }, undefined)).toBe("gagal");
});

test("reaper: jatah habis → failed; heartbeat segar dibiarkan", async () => {
  const id = await insertJob({ maxAttempts: 1 });
  await claim(db, "w1", ["demo"]);
  expect(await reclaimStale(db, 30)).toEqual([]);
  await expireLeases();
  expect(await reclaimStale(db, 30)).toEqual([{ id, status: "failed" }]);
});

test("enqueue ikut transaksi dan memvalidasi payload", async () => {
  const kontrak = Contracts.fromDefault();
  const job = { kind: "lab.stats.summary", schemaVersion: 1 };
  const sah = { ...job, payload: { n: 10, seed: 1 } };
  await expect(
    db.transaction(async (tx) => {
      await enqueue(tx, kontrak, sah);
      throw new Error("batal");
    }),
  ).rejects.toThrow("batal");
  expect(await db.$count(labJobs)).toBe(0);
  await expect(enqueue(db, kontrak, { ...job, payload: {} })).rejects.toThrow(
    /payload/,
  );
  const id = await db.transaction((tx) => enqueue(tx, kontrak, sah));
  expect(await readJob(id)).toMatchObject({
    payload: { n: 10, seed: 1 },
    maxAttempts: 3,
    timeoutS: 600,
  });
});
