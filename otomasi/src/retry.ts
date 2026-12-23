import type { Unit } from "@lab/unit";
import { readExercises } from "./cards.js";
import { daysBetween } from "./dates.js";
import type { Grade } from "./score.js";
import { texToHtml } from "./tex.js";
import type { GradeAt } from "./worklist.js";

/**
 * Email "Ulang soal" (U08d D7): pengganti sementara bila modul hari itu belum ditulis.
 *
 * Isinya soal yang pernah dijawab salah atau sebagian, karena itulah yang paling berguna diulang
 * sambil menunggu: latihan pengambilan ulang (retrieval practice) pada bagian yang belum kuat.
 */

/** Paling banyak sekian soal: ±45 menit, setara satu sesi belajar pendek. */
export const MAKS_SOAL_ULANG = 6;
/** Soal diambil dari materi yang dikirim dalam sekian hari terakhir. */
export const HARI_ULANG = 21;
/** Hanya L1–L3: soal L4 terlalu panjang untuk dikerjakan tanpa modulnya. */
const LEVEL_ULANG = new Set(["L1", "L2", "L3"]);

/** Satu soal yang akan diulang. */
export interface RetryItem {
  id: string;
  /** Kode sampul modul asalnya (`P1-M1`). */
  kode: string;
  nomor: number;
  level: string;
  nilai: Grade;
  /** Soal dan jawaban sebagai HTML (rumus tetap notasi LaTeX). */
  soal: string;
  jawaban: string;
}

/** Materi asal soal: unit dan isi `.tex`-nya (tidak ada = modul belum ditulis). */
export interface RetrySource {
  unit: Unit;
  kode: string;
  tex?: string;
}

/**
 * Pilih soal untuk diulang: nilai terakhir `x` atau `s`, level L1–L3, dari materi yang dikirim
 * 21 hari terakhir (sebelum hari ini). Urutan: `x` sebelum `s`, materi terbaru lebih dulu, lalu
 * nomor soal. Fungsi murni.
 */
export function pickRetryItems(
  sumber: readonly RetrySource[],
  nilai: ReadonlyMap<string, ReadonlyMap<string, GradeAt>>,
  hari: string,
): RetryItem[] {
  const calon = sumber
    .filter(({ unit, tex }) => {
      if (!unit.kirim || tex === undefined) return false;
      const lalu = daysBetween(unit.kirim, hari);
      return lalu > 0 && lalu <= HARI_ULANG;
    })
    .flatMap(({ unit, kode, tex }) => {
      const soal = readExercises(tex!);
      const n = nilai.get(unit.id);
      return (unit.latihan ?? []).flatMap((l) => {
        const g = n?.get(l.id)?.nilai;
        const nomor = Number(l.id.slice(-2));
        const s = soal[nomor - 1];
        if ((g !== "x" && g !== "s") || !LEVEL_ULANG.has(l.level) || !s)
          return [];
        return [
          {
            item: {
              id: l.id,
              kode,
              nomor,
              level: l.level,
              nilai: g,
              soal: texToHtml(s.soal),
              jawaban: texToHtml(s.jawaban),
            },
            kirim: unit.kirim!,
          },
        ];
      });
    });
  return calon
    .sort(
      (a, b) =>
        Number(a.item.nilai === "s") - Number(b.item.nilai === "s") ||
        b.kirim.localeCompare(a.kirim) ||
        a.item.nomor - b.item.nomor,
    )
    .slice(0, MAKS_SOAL_ULANG)
    .map((c) => c.item);
}
