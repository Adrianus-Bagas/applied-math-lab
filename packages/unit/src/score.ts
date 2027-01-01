import type { Unit } from "./types.js";

/** Field latihan yang dibutuhkan untuk menghitung skor. */
export type Exercise = Pick<
  NonNullable<Unit["latihan"]>[number],
  "id" | "level" | "review"
>;

/** b benar, s sebagian, x salah, - tidak dikerjakan, ? curiga kunci salah. */
export type Grade = "b" | "s" | "x" | "-" | "?";

/** Nilai terakhir per id latihan. */
export type Grades = ReadonlyMap<string, Grade>;

export type Verdict = "lanjut" | "remedial" | "kurang-data";

export interface Score {
  /** Skor = pembilang / penyebut; keduanya bulat supaya perbandingan di ambang eksak. */
  pembilang: number;
  penyebut: number;
  putusan: Verdict;
  /** Latihan berkartu Anki yang bernilai x atau s. */
  ulang: string[];
  /** Latihan bertanda ?, untuk diperiksa kuncinya. */
  periksa: string[];
}

/** Bobot latihan = angka levelnya: L1 → 1 … L4 → 4. */
function weight(latihan: Exercise): number {
  return Number(latihan.level.slice(1));
}

/** Pasangkan kode `bbsxb-?` dengan latihan menurut urutannya di unit. */
export function parseGrades(
  latihan: readonly Exercise[],
  kode: string,
): Map<string, Grade> {
  if (!/^[bsx?-]+$/.test(kode)) {
    throw new Error(`kode hanya boleh berisi b, s, x, -, dan ?: ${kode}`);
  }
  if (kode.length !== latihan.length) {
    throw new Error(
      `kode berisi ${kode.length} huruf, padahal ada ${latihan.length} soal`,
    );
  }
  return new Map(latihan.map((l, i) => [l.id, kode[i] as Grade]));
}

/**
 * Skor berbobot (OTOMASI_V3 §8): Σ w·v / Σ w atas soal bernilai b, s, atau x, dengan
 * v = 1, ½, 0. Soal - dan ? tidak ikut, karena belum memberi informasi tentang pemahaman.
 *
 * Pembilang dan penyebut dikali 2 supaya ½ tetap bulat. Ambang 70% lalu diperiksa sebagai
 * 10·pembilang < 7·penyebut, tanpa pembulatan.
 */
export function computeScore(
  latihan: readonly Exercise[],
  nilai: Grades,
): Score {
  const skor: Score = {
    pembilang: 0,
    penyebut: 0,
    putusan: "lanjut",
    ulang: [],
    periksa: [],
  };
  let total = 0;
  let kosong = 0;
  for (const l of latihan) {
    const w = weight(l);
    const n = nilai.get(l.id) ?? "-";
    total += w;
    if (n === "-") kosong += w;
    else if (n === "?") skor.periksa.push(l.id);
    else {
      skor.penyebut += 2 * w;
      skor.pembilang += n === "b" ? 2 * w : n === "s" ? w : 0;
      if (n !== "b" && l.review) skor.ulang.push(l.id);
    }
  }
  if (skor.penyebut === 0 || 3 * kosong > total) skor.putusan = "kurang-data";
  else if (10 * skor.pembilang < 7 * skor.penyebut) skor.putusan = "remedial";
  return skor;
}

/** Ringkasan skor dalam satu teks. */
export function formatScore(id: string, skor: Score): string {
  const { pembilang, penyebut, putusan, ulang, periksa } = skor;
  const persen =
    penyebut === 0 ? "" : ` ${Math.round((100 * pembilang) / penyebut)}%`;
  const arti: Record<Verdict, string> = {
    lanjut: "lanjut",
    remedial: "di bawah 70%, materi berikutnya diberi remedial",
    "kurang-data": "data belum cukup",
  };
  return [
    `${id}:${persen} (${arti[putusan]})`,
    ...(ulang.length > 0 ? [`Kartu diulang: ${ulang.join(", ")}`] : []),
    ...(periksa.length > 0 ? [`Kunci diperiksa: ${periksa.join(", ")}`] : []),
  ].join("\n");
}
