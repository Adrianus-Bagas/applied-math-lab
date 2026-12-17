import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import { loadGrades } from "../src/grade-store.js";
import { recordGrades } from "../src/grade.js";
import { importReports } from "../src/reports.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));
const SKEMA = "contracts/unit/unit.v1.schema.json";
let akar: string;
let catatan: string;

/** Repo tiruan dengan satu unit berisi tiga latihan L1, L2, L3. */
beforeEach(() => {
  akar = mkdtempSync(path.join(tmpdir(), "otomasi-"));
  catatan = path.join(akar, "catatan");
  mkdirSync(path.join(akar, "unit"));
  cpSync(path.join(AKAR, SKEMA), path.join(akar, SKEMA));
  const latihan = [1, 2, 3].map(
    (l) => `[[latihan]]
id = "p1-m1-l${l}-01"
level = "L${l}"
review = ${l < 3}
fixture = false
`,
  );
  writeFileSync(
    path.join(akar, "unit/p1-m1.toml"),
    `id = "p1-m1"
pilar = "belajar"
bentuk = "m1"
jenis = "teori"
konteks = "indonesia"
judul = "Contoh"
audiens = "A04"
level = "L1"
sumber = "belajar/materi/P1-M1"
prasyarat = []
terkait = []
menggantikan = []
status = "aktif"

${latihan.join("\n")}`,
  );
});
afterEach(() => rmSync(akar, { recursive: true }));

/** Catat nilai pada menit tertentu. */
const record = (id: string, kode: string, menit: number) =>
  recordGrades(
    akar,
    catatan,
    id,
    kode,
    new Date(Date.UTC(2027, 0, 5, 3, menit)),
  );

it("mencatat nilai unit, lalu satu latihan yang dikerjakan ulang", () => {
  expect(record("p1-m1", "bbx", 0)).toContain("50% (di bawah 70%");
  expect(record("p1-m1-l3-01", "b", 1)).toContain("100% (lanjut)");
  expect(readdirSync(path.join(catatan, "nilai"))).toEqual([
    "20270105T030000000Z__p1-m1.json",
    "20270105T030100000Z__p1-m1.json",
  ]);
});

it("kejadian lama yang masuk belakangan tidak menimpa yang baru", () => {
  record("p1-m1", "bbb", 5);
  expect(record("p1-m1", "xxx", 1)).toContain("100%");
});

it.each([
  ["../../etc/passwd", "unit tidak ada"],
  ["p9-m9", "unit tidak ada"],
  ["p1-m1-l4-01", "tidak ada latihan"],
])("menolak id %s", (id, petunjuk) => {
  expect(() => record(id, "b", 0)).toThrow(petunjuk);
});

it("menerima kapital dan tanda pisah dari keyboard HP", () => {
  // "–b" + "b" = soal 1 kosong (bobot 1 dari 6), sisanya benar
  expect(record("P1-M1", "–Bb", 0)).toContain("100% (lanjut)");
});

it("menerima kode di sampul PDF untuk unit mingguan", () => {
  const isi = readFileSync(path.join(akar, "unit/p1-m1.toml"), "utf8");
  writeFileSync(
    path.join(akar, "unit/f1-mg03-m1.toml"),
    isi.replaceAll("p1-m1", "f1-mg03-m1"),
  );
  expect(record("Mg03-M1", "bbb", 0)).toContain("f1-mg03-m1: 100%");
  expect(record("mg03-m1-l1-01", "x", 1)).toContain("83%");
});

it("mengimpor laporan BMT tanpa menggandakan atau menimpa nilai baru", () => {
  const lapor = path.join(akar, "lapor");
  mkdirSync(lapor);
  /** Laporan seperti tulisan `bmt lapor`. */
  const write = (nama: string, teks: string) =>
    writeFileSync(
      path.join(lapor, nama),
      `masuk: 2027-01-05 10:00 WIB\n\n${teks}\n`,
    );
  write("20270105-100000.md", "nilai p1-m1 xxx susah di soal 3");
  write("20270105-110000.md", "bab nilai mutlak masih membingungkan");
  write("20270105-120000.md", "nilai p1-m1 bb");
  record("p1-m1", "bbb", 30); // 03.30 UTC = 10.30 WIB, sesudah laporan pertama

  const pertama = importReports(akar, lapor, catatan);
  expect(pertama.ditulis).toEqual(["20270105-100000.md → p1-m1"]);
  expect(pertama.galat).toEqual([expect.stringContaining("120000.md: kode")]);
  expect(importReports(akar, lapor, catatan).ditulis).toEqual([]);
  expect([...loadGrades(catatan, "p1-m1").values()]).toEqual(["b", "b", "b"]);
});
