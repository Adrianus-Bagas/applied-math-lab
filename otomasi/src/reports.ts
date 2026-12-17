import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { saveGrades } from "./grade-store.js";
import { parseEntry } from "./grade.js";
import type { Grade } from "./score.js";

/** Nama berkas laporan BMT `20270105-203015.md` (jam WIB) → waktu. */
function parseReportTime(berkas: string): Date {
  const cocok = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)\.md$/.exec(berkas);
  if (!cocok) throw new Error("nama berkas bukan <YYYYMMDD-HHMMSS>.md");
  const [, th, bl, tg, j, m, d] = cocok;
  return new Date(`${th}-${bl}-${tg}T${j}:${m}:${d}+07:00`);
}

/** Baris `nilai <id> <kode>` di laporan; teks lain, termasuk sesudah kode, diabaikan. */
function findEntries(teks: string): { id: string; kode: string }[] {
  return [
    ...teks.matchAll(
      /^\s*(?:bmt\s+lapor\s+)?nilai\s+([a-z0-9]+(?:-[a-z0-9]+)+)\s+(\S+)/gim,
    ),
  ].map(([, id, kode]) => ({ id: id!, kode: kode! }));
}

export interface ImportResult {
  ditulis: string[];
  galat: string[];
}

/**
 * Impor nilai dari `umpan/lapor/` repo BMT ke mui-catatan.
 *
 * Waktu kejadian = waktu laporan, jadi nama berkas hasilnya selalu sama dan impor ulang tidak
 * menggandakan apa pun. Laporan yang salah tulis dilaporkan tanpa menghentikan yang lain.
 */
export function importReports(
  akar: string,
  lapor: string,
  catatan: string,
): ImportResult {
  const hasil: ImportResult = { ditulis: [], galat: [] };
  for (const berkas of readdirSync(lapor).sort()) {
    if (!berkas.endsWith(".md")) continue;
    const entri = findEntries(readFileSync(path.join(lapor, berkas), "utf8"));
    const perUnit = new Map<string, Record<string, Grade>>();
    for (const { id, kode } of entri) {
      try {
        const { unit, nilai } = parseEntry(akar, id, kode);
        perUnit.set(unit.id, { ...perUnit.get(unit.id), ...nilai });
      } catch (e) {
        hasil.galat.push(`${berkas}: ${(e as Error).message}`);
      }
    }
    for (const [unit, nilai] of perUnit) {
      try {
        const waktu = parseReportTime(berkas).toISOString();
        saveGrades(catatan, { versi: 1, unit, waktu, hasil: nilai });
        hasil.ditulis.push(`${berkas} → ${unit}`);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "EEXIST") continue;
        hasil.galat.push(`${berkas}: ${(e as Error).message}`);
      }
    }
  }
  return hasil;
}
