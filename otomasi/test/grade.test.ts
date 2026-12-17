import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import { recordGrades } from "../src/grade.js";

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
  ["../../etc/passwd", "id hanya boleh"],
  ["p9-m9", "unit tidak ada"],
  ["p1-m1-l4-01", "tidak ada latihan"],
])("menolak id %s", (id, petunjuk) => {
  expect(() => record(id, "b", 0)).toThrow(petunjuk);
});
