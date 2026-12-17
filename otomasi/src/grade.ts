import { loadGrades, saveGrades } from "./grade-store.js";
import { computeScore, formatScore, parseGrades } from "./score.js";
import { findUnit } from "./units.js";

/**
 * Catat nilai satu unit (`p1-m1 bbsxb-?`) atau satu latihan yang dikerjakan ulang
 * (`p1-m1-l3-01 b`), lalu kembalikan ringkasan skor unitnya.
 */
export function recordGrades(
  akar: string,
  catatan: string,
  id: string,
  kode: string,
  waktu: Date = new Date(),
): string {
  const unit = findUnit(akar, id);
  const semua = unit.latihan ?? [];
  const dinilai = id === unit.id ? semua : semua.filter((l) => l.id === id);
  if (dinilai.length === 0) throw new Error(`tidak ada latihan untuk ${id}`);
  const hasil = Object.fromEntries(parseGrades(dinilai, kode));
  saveGrades(catatan, {
    versi: 1,
    unit: unit.id,
    waktu: waktu.toISOString(),
    hasil,
  });
  return formatScore(
    unit.id,
    computeScore(semua, loadGrades(catatan, unit.id)),
  );
}
