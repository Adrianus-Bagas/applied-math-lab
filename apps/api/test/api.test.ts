import { type LabDb, labJobs, migrateLab, openLab } from "@lab/db/lab";
import { startTestServer } from "@lab/db/testing";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const ASAL = "https://applied-math-lab.portfolio-bagas.tech";
const SAH = { n: 1_000_000, seed: 42 };

let server: Awaited<ReturnType<typeof startTestServer>>;
let app: NestExpressApplication;
let dasar: string;
let db: LabDb;
let close: () => Promise<void>;

/** Nyalakan API di port acak terhadap database yang diberikan. */
async function startApp(databaseUrl: string) {
  const a = await createApp(
    { databaseUrl, port: 0, asalWeb: [ASAL], versi: "uji" },
    ["fatal"],
  );
  await a.listen(0, "127.0.0.1");
  return { a, url: await a.getUrl() };
}

beforeAll(async () => {
  server = await startTestServer();
  const url = await server.createDatabase();
  await migrateLab(url);
  ({ db, close } = openLab(url, { maks: 2 }));
  ({ a: app, url: dasar } = await startApp(url));
}, 120_000);
afterAll(async () => {
  await app.close();
  await close();
  await server.stop();
});

/** POST mentah ke /hello/jobs dengan Origin portal. */
const postJob = (body: string, jenis = "application/json") =>
  fetch(`${dasar}/hello/jobs`, {
    method: "POST",
    headers: { "Content-Type": jenis, Origin: ASAL },
    body,
  });
/** Ajukan job yang sah; mengembalikan id. */
async function submitJob(): Promise<string> {
  return ((await (await postJob(JSON.stringify(SAH))).json()) as { id: string })
    .id;
}
/** Ubah baris job langsung di database, menirukan worker. */
const updateJob = (id: string, nilai: Record<string, unknown>) =>
  db.update(labJobs).set(nilai).where(eq(labJobs.id, id));

/** Pembaca SSE sederhana: satu blok teks per event. */
async function* readEvents(res: Response) {
  let sisa = "";
  for await (const potong of res.body!.pipeThrough(new TextDecoderStream())) {
    sisa += potong;
    for (let i; (i = sisa.indexOf("\n\n")) >= 0; sisa = sisa.slice(i + 2)) {
      yield sisa.slice(0, i);
    }
  }
}
/** Isi JSON dari baris `data:` satu event. */
const parseEvent = (b: string | undefined | void) =>
  JSON.parse(/^data: (.*)$/m.exec(b ?? "")![1]!) as Record<string, unknown>;

describe("kesehatan", () => {
  it("healthz dan readyz", async () => {
    const hidup = await fetch(`${dasar}/healthz`);
    expect([hidup.status, await hidup.json()]).toEqual([
      200,
      { status: "ok", version: "uji" },
    ]);
    expect((await fetch(`${dasar}/readyz`)).status).toBe(200);
    expect(hidup.headers.has("x-powered-by")).toBe(false);
  });

  it("database mati: tetap hidup, tetapi tidak siap", async () => {
    const { a, url } = await startApp("postgres://x@127.0.0.1:1/x");
    try {
      expect((await fetch(`${url}/healthz`)).status).toBe(200);
      const siap = await fetch(`${url}/readyz`);
      expect([siap.status, await siap.json()]).toEqual([
        503,
        { error: "database tidak siap" },
      ]);
    } finally {
      await a.close();
    }
  });
});

describe("jobs", () => {
  it.each([
    ["bukan JSON", "{bukan json", 400],
    ["melanggar skema", "[]", 422],
    ["bukan objek", "3", 422],
    ["terlalu besar", JSON.stringify("x".repeat(64 * 1024)), 413],
  ])("POST menolak %s", async (_, body, status) => {
    const res = await postJob(body);
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: expect.any(String) });
  });

  it("POST menolak selain JSON", async () => {
    expect((await postJob("halo", "text/plain")).status).toBe(400);
  });

  it("POST lalu GET lewat Location", async () => {
    const res = await postJob(JSON.stringify(SAH));
    expect(res.status).toBe(202);
    const job = await fetch(dasar + res.headers.get("Location"));
    expect(await job.json()).toEqual({
      id: ((await res.json()) as { id: string }).id,
      kind: "lab.stats.summary",
      status: "queued",
      attempts: 0,
      max_attempts: 3,
      progress: null,
      result: null,
      error: null,
      created_at: expect.stringMatching(/^\d{4}-.*Z$/),
      started_at: null,
      finished_at: null,
    });
  });

  it.each(["", "/events"])("GET id salah%s", async (akhiran) => {
    /** Status HTTP untuk satu id. */
    const status = async (id: string) =>
      (await fetch(`${dasar}/hello/jobs/${id}${akhiran}`)).status;
    expect(await status("bukan-uuid")).toBe(400);
    expect(await status("00000000-0000-0000-0000-000000000000")).toBe(404);
  });

  it("tidak membuka job milik modul lain", async () => {
    const [b] = await db
      .insert(labJobs)
      .values({ kind: "lain.punya", schemaVersion: 1, payload: {} })
      .returning();
    expect((await fetch(`${dasar}/hello/jobs/${b!.id}`)).status).toBe(404);
  });
});

describe("CORS", () => {
  /** Permintaan preflight CORS dari satu origin. */
  const preflight = (asal: string) =>
    fetch(`${dasar}/hello/jobs`, {
      method: "OPTIONS",
      headers: {
        Origin: asal,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });

  it("hanya mengizinkan origin portal", async () => {
    const boleh = await preflight(ASAL);
    expect(boleh.headers.get("access-control-allow-origin")).toBe(ASAL);
    const tolak = await preflight("https://jahat.example");
    expect(tolak.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("berlaku juga untuk stream dan galat", async () => {
    const id = await submitJob();
    const batal = new AbortController();
    const sse = await fetch(`${dasar}/hello/jobs/${id}/events`, {
      headers: { Origin: ASAL },
      signal: batal.signal,
    });
    expect(sse.headers.get("access-control-allow-origin")).toBe(ASAL);
    batal.abort();
    const galat = await postJob("[]");
    expect(galat.headers.get("access-control-allow-origin")).toBe(ASAL);
  });
});

describe("SSE", () => {
  it("mengirim snapshot tiap perubahan lalu menutup stream", async () => {
    const id = await submitJob();
    const res = await fetch(`${dasar}/hello/jobs/${id}/events`);
    expect(res.headers.get("content-type")).toBe("text/event-stream");
    const s = readEvents(res);
    /** Blok event berikutnya dari stream. */
    const nextEvent = async () => (await s.next()).value;

    const awal = await nextEvent();
    expect(awal).toContain("event: job\n");
    expect(awal).toContain("retry: 3000");
    expect(parseEvent(awal).status).toBe("queued");

    await updateJob(id, {
      status: "running",
      attempts: 1,
      workerId: "uji",
      heartbeatAt: sql`now()`,
    });
    const jalan = parseEvent(await nextEvent());
    expect(jalan).toMatchObject({ status: "running", attempts: 1 });
    expect(jalan).not.toHaveProperty("worker_id");

    await updateJob(id, { progress: { tahap: "hitung" } });
    expect(parseEvent(await nextEvent()).progress).toEqual({ tahap: "hitung" });

    await updateJob(id, { heartbeatAt: sql`now()` }); // tidak boleh memicu event
    await updateJob(id, { status: "succeeded", result: { mean: 0 } });
    expect(parseEvent(await nextEvent())).toMatchObject({
      status: "succeeded",
      result: { mean: 0 },
    });
    expect((await s.next()).done).toBe(true);
  }, 5000); // jauh di bawah detak 15 dtk: event harus datang dari NOTIFY

  it("job yang sudah selesai: satu event lalu tutup", async () => {
    const id = await submitJob();
    await updateJob(id, { status: "cancelled" });
    const res = await fetch(`${dasar}/hello/jobs/${id}/events`);
    const s = readEvents(res);
    expect(parseEvent((await s.next()).value).status).toBe("cancelled");
    expect((await s.next()).done).toBe(true);
  });

  it("menyambung ulang LISTEN yang putus dan menyusul yang terlewat", async () => {
    const id = await submitJob();
    const s = readEvents(await fetch(`${dasar}/hello/jobs/${id}/events`));
    await s.next();
    await db.execute(
      sql`select pg_terminate_backend(pid) from pg_stat_activity
          where application_name = 'lab-api-progres' and datname = current_database()`,
    );
    await updateJob(id, { status: "cancelled" }); // NOTIFY ini tidak ada yang mendengar
    expect(parseEvent((await s.next()).value).status).toBe("cancelled");
  }, 5000);

  it("stream terbuka tidak menahan shutdown", async () => {
    const url = await server.createDatabase();
    await migrateLab(url);
    const { a, url: alamat } = await startApp(url);
    const { id } = (await (
      await fetch(`${alamat}/hello/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAH),
      })
    ).json()) as { id: string };
    const s = readEvents(await fetch(`${alamat}/hello/jobs/${id}/events`));
    await s.next();
    const mulai = performance.now();
    await a.close();
    expect((await s.next()).done).toBe(true);
    expect(performance.now() - mulai).toBeLessThan(2000);
  });
});
