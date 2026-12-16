import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import {
  FOLDER_MIGRASI,
  hargaHarian,
  isiRujukan,
  type LabDataDb,
  pengambilan,
  posTma,
  tma,
} from "@lab/db/lab-data";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { Arsip } from "../src/arsip.js";
import { jedaTerpanjang } from "../src/cek-lengkap.js";
import { DitolakSumber } from "../src/http.js";
import { type Lingkungan, Tugas } from "../src/tugas.js";

const contoh = (n: string) =>
  readFileSync(new URL(`contoh/${n}.json`, import.meta.url));
const json = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));

let db: LabDataDb;
let akar: string;
let kini: Date;

beforeAll(async () => {
  const d = drizzle(new PGlite());
  await migrate(d, { migrationsFolder: FOLDER_MIGRASI });
  db = d as unknown as LabDataDb;
  await isiRujukan(db);
});

beforeEach(async () => {
  for (const t of [hargaHarian, tma, posTma, pengambilan]) await db.delete(t);
  akar = mkdtempSync(join(tmpdir(), "lab-data-"));
  kini = new Date("2026-12-16T08:30:00Z"); // Rabu 15.30 WIB
});

const tugas = (ubah: Partial<Lingkungan>) =>
  new Tugas({
    arsip: new Arsip(akar),
    db: async () => db,
    catat: () => {},
    kini: () => kini,
    jedaMs: 0,
    ...ubah,
  });

/** Respons PIHPS satu komoditas untuk setiap tanggal akhir permintaan. */
const pihpsPalsu = (harga: string) => async (url: string) => {
  const [y, m, d] = new URL(url).searchParams.get("end_date")!.split("-");
  return json({
    data: [
      { no: 1, name: "Cabai Rawit Merah", level: 2, [`${d}/${m}/${y}`]: harga },
    ],
  });
};

test("ambil dsda: arsip lengkap dengan checksum yang lolos sha256sum, tabel terisi", async () => {
  await tugas({ ambil: async () => contoh("dsda") }).ambilTerbaru("dsda");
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
  const mati = tugas({
    ambil: async () => contoh("dsda"),
    db: () => Promise.reject(new Error("koneksi ditolak")),
  });
  await expect(mati.ambilTerbaru("dsda")).rejects.toThrow("koneksi ditolak");
  expect(await db.$count(tma)).toBe(0);
  await tugas({}).olahUlang("dsda", {
    dari: "2026-12-16",
    sampai: "2026-12-16",
  });
  expect(await db.$count(tma)).toBe(2);
});

test("revisi menimpa, mengolah ulang arsip lama tidak memundurkan", async () => {
  await tugas({ ambil: pihpsPalsu("50,000") }).ambilTerbaru("pihps");
  kini = new Date("2026-12-16T10:00:00Z");
  await tugas({ ambil: pihpsPalsu("51,500") }).ambilTerbaru("pihps");
  const harga = async () =>
    new Set((await db.select().from(hargaHarian)).map((h) => h.harga));
  expect(await harga()).toEqual(new Set(["51500.00"]));

  const semua = { dari: "2026-12-16", sampai: "2026-12-16" };
  await tugas({}).olahUlang("pihps", semua);
  expect(await harga()).toEqual(new Set(["51500.00"]));
  // Dibangun dari nol pun hasilnya sama: tabel benar-benar turunan arsip.
  await db.delete(hargaHarian);
  await tugas({}).olahUlang("pihps", semua);
  expect(await harga()).toEqual(new Set(["51500.00"]));
  expect(await db.$count(hargaHarian)).toBe(11);
});

test("arsip yang berubah isinya ditolak", async () => {
  await tugas({ ambil: async () => contoh("dsda") }).ambilTerbaru("dsda");
  const meta = join(akar, "dsda/2026/12/16/20261216T153000-tma.meta.json");
  const isi = JSON.parse(readFileSync(meta, "utf8")) as object;
  writeFileSync(meta, JSON.stringify({ ...isi, sha256: "0" }));
  await expect(
    tugas({}).olahUlang("dsda", { dari: "2026-12-16", sampai: "2026-12-16" }),
  ).rejects.toThrow("arsip rusak");
});

test("isi-mundur dipecah per tahun dan dilanjutkan tanpa mengulang", async () => {
  const r = { dari: "2024-06-01", sampai: "2025-12-31" };
  let n = 0;
  const putus = tugas({
    ambil: async (url) => {
      if (++n === 15) throw new DitolakSumber("HTTP 403");
      return pihpsPalsu("50,000")(url);
    },
  });
  await expect(putus.isiMundur("pihps", r)).rejects.toThrow(
    "berhenti: 7 permintaan tidak dikirim",
  );
  expect(n).toBe(15);
  n = 0;
  const lanjut = tugas({
    ambil: async (url) => (n++, pihpsPalsu("50,000")(url)),
  });
  await lanjut.isiMundur("pihps", r);
  expect(n).toBe(8);
  expect(await db.$count(hargaHarian)).toBe(22);
  await expect(lanjut.isiMundur("dsda", r)).rejects.toThrow(
    "tidak punya riwayat",
  );
});

test("galat satu wilayah tidak menghentikan wilayah lain", async () => {
  let n = 0;
  const t = tugas({
    ambil: async (url) => {
      if (++n === 3) throw new Error("HTTP 500");
      return pihpsPalsu("50,000")(url);
    },
  });
  await expect(t.ambilTerbaru("pihps")).rejects.toThrow("HTTP 500");
  expect(await db.$count(hargaHarian)).toBe(10);
});

test("cek-lengkap: lengkap, lalu bolong, membeku, dan kosong", async () => {
  await expect(tugas({}).cekLengkap()).rejects.toThrow("belum pernah diambil");

  const bersih = json(JSON.parse(contoh("dsda").toString()).slice(0, 2));
  await tugas({ ambil: async () => bersih }).ambilTerbaru("dsda");
  // Selasa lengkap, Rabu (hari ini) baru "-": keadaan normal pukul 18.00.
  const sore = async () =>
    json({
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
  await tugas({ ambil: sore }).ambilTerbaru("pihps");
  kini = new Date("2026-12-16T11:00:00Z"); // 18.00 WIB, 2,5 jam setelah ambil
  await tugas({}).cekLengkap();

  kini = new Date("2026-12-17T11:00:00Z");
  const galat = await tugas({})
    .cekLengkap()
    .then(
      () => "",
      (g: Error) => g.message,
    );
  expect(galat).toContain("PIHPS 2026-12-16 kosong untuk wilayah");
  expect(galat).toContain("bolong 24.0 jam");
  expect(galat).toContain("membeku");
});

test("ambil pihps bawaan mencakup 4 hari, jadi Senin menjangkau Jumat", async () => {
  kini = new Date("2026-12-21T08:30:00Z"); // Senin
  const dari = new Set<string | null>();
  await tugas({
    ambil: async (url) => {
      dari.add(new URL(url).searchParams.get("start_date"));
      return pihpsPalsu("50,000")(url);
    },
  }).ambilTerbaru("pihps");
  expect([...dari]).toEqual(["2026-12-18"]);
});

test("jedaTerpanjang", () => {
  expect(jedaTerpanjang([5])).toBe(0);
  expect(jedaTerpanjang([0, 1, 5, 7])).toBe(4);
});
