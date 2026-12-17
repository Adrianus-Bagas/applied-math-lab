import { bukaLab, type LabDb, labJobs, migrasiLab } from "@lab/db/lab";
import { serverUji } from "@lab/db/uji";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import {
  ambilAlihBasi,
  detak,
  gagalkan,
  klaim,
  Kontrak,
  laporProgres,
  masukkan,
  selesaikan,
} from "../src/index.js";

let server: Awaited<ReturnType<typeof serverUji>>;
let db: LabDb;
let tutup: () => Promise<void>;

beforeAll(async () => {
  server = await serverUji();
  const url = await server.databaseBaru();
  await migrasiLab(url);
  ({ db, tutup } = bukaLab(url, { maks: 8 }));
}, 120_000);
afterAll(async () => {
  await tutup();
  await server.berhenti();
});
beforeEach(() => db.delete(labJobs));

async function tambah(nilai: Partial<typeof labJobs.$inferInsert> = {}) {
  const [b] = await db
    .insert(labJobs)
    .values({ kind: "demo", schemaVersion: 1, payload: {}, ...nilai })
    .returning();
  return b!.id;
}
const baca = async (id: string) =>
  (await db.select().from(labJobs).where(eq(labJobs.id, id)))[0]!;
const basikan = () =>
  db
    .update(labJobs)
    .set({ heartbeatAt: sql`now() - interval '1 hour'` })
    .where(eq(labJobs.status, "running"));

test("klaim: antrean kosong, saringan kind, prioritas, attempts naik", async () => {
  expect(await klaim(db, "w1", ["demo"])).toBeUndefined();
  await tambah({ payload: { i: 1 } });
  const tinggi = await tambah({ priority: 5, payload: { i: 2 } });
  expect(await klaim(db, "w1", ["lain"])).toBeUndefined();
  const job = await klaim(db, "w1", ["lain", "demo"]);
  expect(job).toMatchObject({ id: tinggi, attempts: 1, payload: { i: 2 } });
  expect((await baca(tinggi)).status).toBe("running");
});

test("klaim konkuren: tiap job tepat sekali", async () => {
  const ids = await Promise.all(Array.from({ length: 50 }, () => tambah()));
  const diklaim: string[] = [];
  await Promise.all(
    Array.from({ length: 8 }, async (_, w) => {
      for (;;) {
        const job = await klaim(db, `w${w}`, ["demo"]);
        if (!job) return;
        diklaim.push(job.id);
      }
    }),
  );
  expect(diklaim.toSorted()).toEqual(ids.toSorted());
});

test("klaim melewati baris yang sedang dikunci transaksi lain", async () => {
  const pertama = await tambah({ priority: 9 });
  const kedua = await tambah();
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select 1 from lab_jobs where id = ${pertama} for update`,
    );
    expect((await klaim(db, "w1", ["demo"]))?.id).toBe(kedua);
  });
});

test("fencing menolak percobaan basi meski worker_id sama", async () => {
  await tambah();
  const lama = (await klaim(db, "w1", ["demo"]))!;
  await basikan();
  expect(await ambilAlihBasi(db, 30)).toEqual([
    { id: lama.id, status: "queued" },
  ]);
  expect((await baca(lama.id)).error).toEqual({
    kind: "lease_expired",
    worker_id: "w1",
    attempt: 1,
  });
  const baru = (await klaim(db, "w1", ["demo"]))!;
  expect(baru.attempts).toBe(2);

  expect(await detak(db, lama)).toBe(false);
  expect(await laporProgres(db, lama, { basi: true })).toBe(false);
  expect(await selesaikan(db, lama, { basi: true })).toBe(false);
  expect(await gagalkan(db, lama, { kind: "x" }, 0)).toBe("hilang");
  expect(await detak(db, baru)).toBe(true);
  expect(await selesaikan(db, baru, { ok: true })).toBe(true);
  expect(await baca(lama.id)).toMatchObject({
    status: "succeeded",
    result: { ok: true },
  });
});

test("gagal: diulang setelah jeda, lalu gagal saat jatah habis", async () => {
  const id = await tambah({ maxAttempts: 2 });
  const j1 = (await klaim(db, "w1", ["demo"]))!;
  expect(await gagalkan(db, j1, { kind: "boom" }, 60)).toBe("ulang");
  expect(await baca(id)).toMatchObject({ status: "queued", finishedAt: null });
  expect(await klaim(db, "w1", ["demo"])).toBeUndefined(); // run_after di depan
  await db.update(labJobs).set({ runAfter: sql`now()` });
  const j2 = (await klaim(db, "w1", ["demo"]))!;
  expect(await gagalkan(db, j2, { kind: "boom" }, 60)).toBe("gagal");
  expect(await baca(id)).toMatchObject({
    status: "failed",
    error: { kind: "boom", worker_id: "w1", attempt: 2 },
    finishedAt: expect.any(Date),
  });
});

test("gagal permanen tidak diulang", async () => {
  await tambah();
  const job = (await klaim(db, "w1", ["demo"]))!;
  expect(await gagalkan(db, job, { kind: "x" }, undefined)).toBe("gagal");
});

test("reaper: jatah habis → failed; heartbeat segar dibiarkan", async () => {
  const id = await tambah({ maxAttempts: 1 });
  await klaim(db, "w1", ["demo"]);
  expect(await ambilAlihBasi(db, 30)).toEqual([]);
  await basikan();
  expect(await ambilAlihBasi(db, 30)).toEqual([{ id, status: "failed" }]);
});

test("enqueue ikut transaksi dan memvalidasi payload", async () => {
  const kontrak = Kontrak.bawaan();
  const job = { kind: "lab.stats.summary", schemaVersion: 1 };
  const sah = { ...job, payload: { n: 10, seed: 1 } };
  await expect(
    db.transaction(async (tx) => {
      await masukkan(tx, kontrak, sah);
      throw new Error("batal");
    }),
  ).rejects.toThrow("batal");
  expect(await db.$count(labJobs)).toBe(0);
  await expect(masukkan(db, kontrak, { ...job, payload: {} })).rejects.toThrow(
    /payload/,
  );
  const id = await db.transaction((tx) => masukkan(tx, kontrak, sah));
  expect(await baca(id)).toMatchObject({
    payload: { n: 10, seed: 1 },
    maxAttempts: 3,
    timeoutS: 600,
  });
});
