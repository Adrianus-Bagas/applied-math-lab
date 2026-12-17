import { bukaLab, labJobs, type LabDb, migrasiLab } from "@lab/db/lab";
import { serverUji } from "@lab/db/uji";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatAplikasi } from "../src/aplikasi.js";

const ASAL = "https://applied-math-lab.portfolio-bagas.tech";
const SAH = { n: 1_000_000, seed: 42 };

let server: Awaited<ReturnType<typeof serverUji>>;
let app: NestExpressApplication;
let dasar: string;
let db: LabDb;
let tutup: () => Promise<void>;

async function nyalakan(databaseUrl: string) {
  const a = await buatAplikasi(
    { databaseUrl, port: 0, asalWeb: [ASAL], versi: "uji" },
    ["fatal"],
  );
  await a.listen(0, "127.0.0.1");
  return { a, url: await a.getUrl() };
}

beforeAll(async () => {
  server = await serverUji();
  const url = await server.databaseBaru();
  await migrasiLab(url);
  ({ db, tutup } = bukaLab(url, { maks: 2 }));
  ({ a: app, url: dasar } = await nyalakan(url));
}, 120_000);
afterAll(async () => {
  await app.close();
  await tutup();
  await server.berhenti();
});

const kirim = (body: string, jenis = "application/json") =>
  fetch(`${dasar}/hello/jobs`, {
    method: "POST",
    headers: { "Content-Type": jenis, Origin: ASAL },
    body,
  });
async function ajukan(): Promise<string> {
  return ((await (await kirim(JSON.stringify(SAH))).json()) as { id: string })
    .id;
}
const ubah = (id: string, nilai: Record<string, unknown>) =>
  db.update(labJobs).set(nilai).where(eq(labJobs.id, id));

/** Pembaca SSE sederhana: satu blok teks per event. */
async function* blok(res: Response) {
  let sisa = "";
  for await (const potong of res.body!.pipeThrough(new TextDecoderStream())) {
    sisa += potong;
    for (let i; (i = sisa.indexOf("\n\n")) >= 0; sisa = sisa.slice(i + 2)) {
      yield sisa.slice(0, i);
    }
  }
}
const isi = (b: string | undefined | void) =>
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
    const { a, url } = await nyalakan("postgres://x@127.0.0.1:1/x");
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
    const res = await kirim(body);
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: expect.any(String) });
  });

  it("POST menolak selain JSON", async () => {
    expect((await kirim("halo", "text/plain")).status).toBe(400);
  });

  it("POST lalu GET lewat Location", async () => {
    const res = await kirim(JSON.stringify(SAH));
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
  const prapenerbangan = (asal: string) =>
    fetch(`${dasar}/hello/jobs`, {
      method: "OPTIONS",
      headers: {
        Origin: asal,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });

  it("hanya mengizinkan origin portal", async () => {
    const boleh = await prapenerbangan(ASAL);
    expect(boleh.headers.get("access-control-allow-origin")).toBe(ASAL);
    const tolak = await prapenerbangan("https://jahat.example");
    expect(tolak.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("berlaku juga untuk stream dan galat", async () => {
    const id = await ajukan();
    const batal = new AbortController();
    const sse = await fetch(`${dasar}/hello/jobs/${id}/events`, {
      headers: { Origin: ASAL },
      signal: batal.signal,
    });
    expect(sse.headers.get("access-control-allow-origin")).toBe(ASAL);
    batal.abort();
    const galat = await kirim("[]");
    expect(galat.headers.get("access-control-allow-origin")).toBe(ASAL);
  });
});

describe("SSE", () => {
  it("mengirim snapshot tiap perubahan lalu menutup stream", async () => {
    const id = await ajukan();
    const res = await fetch(`${dasar}/hello/jobs/${id}/events`);
    expect(res.headers.get("content-type")).toBe("text/event-stream");
    const s = blok(res);
    const lanjut = async () => (await s.next()).value;

    const awal = await lanjut();
    expect(awal).toContain("event: job\n");
    expect(awal).toContain("retry: 3000");
    expect(isi(awal).status).toBe("queued");

    await ubah(id, {
      status: "running",
      attempts: 1,
      workerId: "uji",
      heartbeatAt: sql`now()`,
    });
    const jalan = isi(await lanjut());
    expect(jalan).toMatchObject({ status: "running", attempts: 1 });
    expect(jalan).not.toHaveProperty("worker_id");

    await ubah(id, { progress: { tahap: "hitung" } });
    expect(isi(await lanjut()).progress).toEqual({ tahap: "hitung" });

    await ubah(id, { heartbeatAt: sql`now()` }); // tidak boleh memicu event
    await ubah(id, { status: "succeeded", result: { mean: 0 } });
    expect(isi(await lanjut())).toMatchObject({
      status: "succeeded",
      result: { mean: 0 },
    });
    expect((await s.next()).done).toBe(true);
  }, 5000); // jauh di bawah detak 15 dtk: event harus datang dari NOTIFY

  it("job yang sudah selesai: satu event lalu tutup", async () => {
    const id = await ajukan();
    await ubah(id, { status: "cancelled" });
    const res = await fetch(`${dasar}/hello/jobs/${id}/events`);
    const s = blok(res);
    expect(isi((await s.next()).value).status).toBe("cancelled");
    expect((await s.next()).done).toBe(true);
  });

  it("menyambung ulang LISTEN yang putus dan menyusul yang terlewat", async () => {
    const id = await ajukan();
    const s = blok(await fetch(`${dasar}/hello/jobs/${id}/events`));
    await s.next();
    await db.execute(
      sql`select pg_terminate_backend(pid) from pg_stat_activity
          where application_name = 'lab-api-progres' and datname = current_database()`,
    );
    await ubah(id, { status: "cancelled" }); // NOTIFY ini tidak ada yang mendengar
    expect(isi((await s.next()).value).status).toBe("cancelled");
  }, 5000);

  it("stream terbuka tidak menahan shutdown", async () => {
    const url = await server.databaseBaru();
    await migrasiLab(url);
    const { a, url: alamat } = await nyalakan(url);
    const { id } = (await (
      await fetch(`${alamat}/hello/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAH),
      })
    ).json()) as { id: string };
    const s = blok(await fetch(`${alamat}/hello/jobs/${id}/events`));
    await s.next();
    const mulai = performance.now();
    await a.close();
    expect((await s.next()).done).toBe(true);
    expect(performance.now() - mulai).toBeLessThan(2000);
  });
});
