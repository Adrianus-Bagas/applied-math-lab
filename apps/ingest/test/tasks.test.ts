import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import {
  FOLDER_MIGRASI,
  hargaHarian,
  type LabDataDb,
  pengambilan,
  posTma,
  seedReferenceData,
  tma,
} from "@lab/db/lab-data";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { Archive } from "../src/archive.js";
import { checkCompleteness, longestGap } from "../src/completeness.js";
import { SourceRejectedError } from "../src/http.js";
import { errorMessage, type TaskEnvironment, Tasks } from "../src/tasks.js";

/** Respons contoh dari folder fixtures/. */
const readFixture = (n: string) =>
  readFileSync(new URL(`fixtures/${n}.json`, import.meta.url));
/** Nilai → byte JSON, seperti yang diterima dari jaringan. */
const encodeJson = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));

let db: LabDataDb;
let akar: string;
let kini: Date;

beforeAll(async () => {
  const d = drizzle(new PGlite());
  await migrate(d, { migrationsFolder: FOLDER_MIGRASI });
  db = d as unknown as LabDataDb;
  await seedReferenceData(db);
});

beforeEach(async () => {
  for (const t of [hargaHarian, tma, posTma, pengambilan]) await db.delete(t);
  akar = mkdtempSync(join(tmpdir(), "lab-data-"));
  kini = new Date("2026-12-16T08:30:00Z"); // Rabu 15.30 WIB
});

/** Tasks dengan arsip sementara, database tes, dan jam tetap; `ubah` menimpa sebagian. */
const createTasks = (ubah: Partial<TaskEnvironment>) =>
  new Tasks({
    arsip: new Archive(akar),
    db: async () => db,
    log: () => {},
    now: () => kini,
    jedaMs: 0,
    ...ubah,
  });

/** Respons PIHPS satu komoditas untuk setiap tanggal akhir permintaan. */
const fakePihps = (harga: string) => async (url: string) => {
  const [y, m, d] = new URL(url).searchParams.get("end_date")!.split("-");
  return encodeJson({
    data: [
      {
        no: 1,
        name: "Cabai Rawit Merah",
        level: 2,
        [`${d}/${m}/${y}`]: harga,
      },
    ],
  });
};

test("ambil dsda: arsip lengkap dengan checksum yang lolos sha256sum, tabel terisi", async () => {
  await createTasks({ fetchJson: async () => readFixture("dsda") }).fetchLatest(
    "dsda",
  );
  const folder = join(akar, "dsda/2026/12/16");
  expect(readdirSync(folder).sort()).toEqual([
    "20261216T153000-tma.json.gz",
    "20261216T153000-tma.meta.json",
    "SHA256SUMS",
  ]);
  execFileSync("sha256sum", ["-c", "SHA256SUMS"], { cwd: folder });
  expect(await db.$count(tma)).toBe(2);
  const [p] = await db.select().from(pengambilan);
  expect(p).toMatchObject({ baris: 2, ditolak: 2 });
});

test("database mati: data tetap terarsip dan bisa diolah ulang", async () => {
  const mati = createTasks({
    fetchJson: async () => readFixture("dsda"),
    db: () => Promise.reject(new Error("koneksi ditolak")),
  });
  await expect(mati.fetchLatest("dsda")).rejects.toThrow("koneksi ditolak");
  expect(await db.$count(tma)).toBe(0);
  await createTasks({}).reprocess("dsda", {
    dari: "2026-12-16",
    sampai: "2026-12-16",
  });
  expect(await db.$count(tma)).toBe(2);
});

test("pos bertanggal nol tidak menggagalkan pos lain (28 Des 2026)", async () => {
  const isi = JSON.parse(readFixture("dsda").toString()).slice(0, 2);
  isi[1].TANGGAL = "0001-01-01T00:00:00";
  await createTasks({ fetchJson: async () => encodeJson(isi) }).fetchLatest(
    "dsda",
  );
  expect(await db.$count(tma)).toBe(1);
  expect(await db.$count(posTma)).toBe(2);
});

test("galat query: penyebabnya tampil, parameternya tidak", async () => {
  const galat = await db
    .insert(tma)
    .values({
      sumber: "dsda",
      posId: "pos-rahasia",
      waktu: new Date("0000-12-31T17:00:00Z"),
      diambilPada: kini,
      arsip: "x",
    })
    .then(
      () => "",
      (g: unknown) => errorMessage(g),
    );
  expect(galat).toMatch(/^query gagal \(insert into "tma"/);
  expect(galat).toContain("out of range");
  expect(galat).not.toContain("pos-rahasia");
});

test("revisi menimpa, mengolah ulang arsip lama tidak memundurkan", async () => {
  await createTasks({ fetchJson: fakePihps("50,000") }).fetchLatest("pihps");
  kini = new Date("2026-12-16T10:00:00Z");
  await createTasks({ fetchJson: fakePihps("51,500") }).fetchLatest("pihps");
  /** Himpunan harga yang tersimpan di tabel. */
  const readPrices = async () =>
    new Set((await db.select().from(hargaHarian)).map((h) => h.harga));
  expect(await readPrices()).toEqual(new Set(["51500.00"]));

  const semua = { dari: "2026-12-16", sampai: "2026-12-16" };
  await createTasks({}).reprocess("pihps", semua);
  expect(await readPrices()).toEqual(new Set(["51500.00"]));
  // Dibangun dari nol pun hasilnya sama: tabel benar-benar turunan arsip.
  await db.delete(hargaHarian);
  await createTasks({}).reprocess("pihps", semua);
  expect(await readPrices()).toEqual(new Set(["51500.00"]));
  expect(await db.$count(hargaHarian)).toBe(11);
});

test("siskaperbapo: HTML terarsip sebagai .html.gz dan bisa diolah ulang", async () => {
  const isi = readFileSync(
    new URL("fixtures/siskaperbapo.html", import.meta.url),
  );
  await createTasks({
    openForm: () => ({ submit: async () => isi }),
  }).fetchLatest("siskaperbapo");
  const folder = join(akar, "siskaperbapo/2026/12/16");
  expect(readdirSync(folder)).toContain(
    "20261216T153000-konsumen-3578-2026-12-15.html.gz",
  );
  execFileSync("sha256sum", ["-c", "SHA256SUMS"], { cwd: folder });
  expect(await db.$count(hargaHarian)).toBe(80); // 10 wilayah × 2 hari × 4 barang
  await db.delete(hargaHarian);
  const hari = { dari: "2026-12-16", sampai: "2026-12-16" };
  await createTasks({}).reprocess("siskaperbapo", hari);
  expect(await db.$count(hargaHarian)).toBe(80);
});

test("arsip yang berubah isinya ditolak", async () => {
  await createTasks({ fetchJson: async () => readFixture("dsda") }).fetchLatest(
    "dsda",
  );
  const meta = join(akar, "dsda/2026/12/16/20261216T153000-tma.meta.json");
  const isi = JSON.parse(readFileSync(meta, "utf8")) as object;
  writeFileSync(meta, JSON.stringify({ ...isi, sha256: "0" }));
  await expect(
    createTasks({}).reprocess("dsda", {
      dari: "2026-12-16",
      sampai: "2026-12-16",
    }),
  ).rejects.toThrow("arsip rusak");
});

test("isi-mundur dipecah per tahun dan dilanjutkan tanpa mengulang", async () => {
  const r = { dari: "2024-06-01", sampai: "2025-12-31" };
  let n = 0;
  const putus = createTasks({
    fetchJson: async (url) => {
      if (++n === 15) throw new SourceRejectedError("HTTP 403");
      return fakePihps("50,000")(url);
    },
  });
  await expect(putus.backfill("pihps", r)).rejects.toThrow(
    "berhenti: 7 permintaan tidak dikirim",
  );
  expect(n).toBe(15);
  n = 0;
  const lanjut = createTasks({
    fetchJson: async (url) => (n++, fakePihps("50,000")(url)),
  });
  await lanjut.backfill("pihps", r);
  expect(n).toBe(8);
  expect(await db.$count(hargaHarian)).toBe(22);
  await expect(lanjut.backfill("dsda", r)).rejects.toThrow(
    "tidak punya riwayat",
  );
});

test("galat satu wilayah tidak menghentikan wilayah lain", async () => {
  let n = 0;
  const t = createTasks({
    fetchJson: async (url) => {
      if (++n === 3) throw new Error("HTTP 500");
      return fakePihps("50,000")(url);
    },
  });
  await expect(t.fetchLatest("pihps")).rejects.toThrow("HTTP 500");
  expect(await db.$count(hargaHarian)).toBe(10);
});

test("cek-lengkap: lengkap, lalu bolong, membeku, dan kosong", async () => {
  await expect(createTasks({}).checkCompleteness()).rejects.toThrow(
    "belum pernah diambil",
  );

  const bersih = encodeJson(
    JSON.parse(readFixture("dsda").toString()).slice(0, 2),
  );
  await createTasks({ fetchJson: async () => bersih }).fetchLatest("dsda");
  // Selasa lengkap, Rabu (hari ini) baru "-": keadaan normal pukul 18.00.
  const afternoonResponse = async () =>
    encodeJson({
      data: [
        {
          no: 1,
          name: "Cabai Rawit Merah",
          level: 2,
          "15/12/2026": "50,000",
          "16/12/2026": "-",
        },
      ],
    });
  await createTasks({ fetchJson: afternoonResponse }).fetchLatest("pihps");
  kini = new Date("2026-12-16T11:00:00Z"); // 18.00 WIB, 2,5 jam setelah ambil
  await createTasks({}).checkCompleteness();

  kini = new Date("2026-12-17T11:00:00Z");
  const galat = await createTasks({})
    .checkCompleteness()
    .then(
      () => "",
      (g: Error) => g.message,
    );
  expect(galat).toContain("PIHPS 2026-12-16 kosong untuk wilayah");
  expect(galat).toContain("bolong 24.0 jam");
  expect(galat).toContain("membeku");
});

test("cek-lengkap melompati hari libur, hari kerja sebelumnya tetap diperiksa", async () => {
  /** Masalah PIHPS saja; TMA tidak diisi di tes ini. */
  const checkPihps = async () =>
    (await checkCompleteness(db, kini)).filter((m) => m.startsWith("PIHPS"));

  // Natal 2026: Rabu 23 Des terisi, Kamis–Jumat libur dan di sumbernya masih "-".
  const holidayResponse = async () =>
    encodeJson({
      data: [
        {
          no: 1,
          name: "Cabai Rawit Merah",
          level: 2,
          "23/12/2026": "50,000",
          "24/12/2026": "-",
          "25/12/2026": "-",
        },
      ],
    });
  kini = new Date("2026-12-25T08:30:00Z"); // Jumat 15.30 WIB
  await createTasks({ fetchJson: holidayResponse }).fetchLatest("pihps");
  for (const hari of ["2026-12-25", "2026-12-28"]) {
    kini = new Date(`${hari}T11:00:00Z`); // 18.00 WIB
    expect(await checkPihps()).toEqual([]);
  }

  await db.delete(hargaHarian);
  expect(await checkPihps()).toEqual([
    expect.stringContaining("PIHPS 2026-12-23 kosong untuk wilayah"),
  ]);
});

test("ambil pihps bawaan mencakup 4 hari, jadi Senin menjangkau Jumat", async () => {
  kini = new Date("2026-12-21T08:30:00Z"); // Senin
  const dari = new Set<string | null>();
  await createTasks({
    fetchJson: async (url) => {
      dari.add(new URL(url).searchParams.get("start_date"));
      return fakePihps("50,000")(url);
    },
  }).fetchLatest("pihps");
  expect([...dari]).toEqual(["2026-12-18"]);
});

test("longestGap", () => {
  expect(longestGap([5])).toBe(0);
  expect(longestGap([0, 1, 5, 7])).toBe(4);
});
