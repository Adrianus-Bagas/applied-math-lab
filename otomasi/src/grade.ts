import type { Unit } from "@lab/unit";
import { loadGrades, saveGrades } from "./grade-store.js";
import { computeScore, formatScore, type Grade, parseGrades } from "./score.js";
import { findUnit } from "./units.js";

/**
 * Baca satu masukan nilai: seluruh unit (`p1-m1 bbsxb-?`) atau satu latihan (`p1-m1-l3-06 b`).
 *
 * Keyboard HP sering mengubah huruf pertama menjadi kapital dan `--` menjadi tanda pisah; keduanya
 * dikembalikan dulu.
 */
export function parseEntry(
  akar: string,
  id: string,
  kode: string,
): { unit: Unit; nilai: Record<string, Grade> } {
  const bersih = kode.toLowerCase().replaceAll("—", "--").replaceAll("–", "-");
  const { unit, latihan } = findUnit(akar, id.toLowerCase());
  return { unit, nilai: Object.fromEntries(parseGrades(latihan, bersih)) };
}

/** Catat nilai, lalu kembalikan ringkasan skor unitnya. */
export function recordGrades(
  akar: string,
  catatan: string,
  id: string,
  kode: string,
  waktu: Date = new Date(),
): string {
  const { unit, nilai } = parseEntry(akar, id, kode);
  saveGrades(catatan, {
    versi: 1,
    unit: unit.id,
    waktu: waktu.toISOString(),
    hasil: nilai,
  });
  return formatScore(
    unit.id,
    computeScore(unit.latihan ?? [], loadGrades(catatan, unit.id)),
  );
}
