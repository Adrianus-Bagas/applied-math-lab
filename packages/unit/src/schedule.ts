import type { Unit } from "./types.js";

/** Field jadwal di unit (OTOMASI_V3 §4); `kirim` tidak ada di jadwal.yaml kanal. */
export type Schedule = Pick<Unit, "tayang" | "posting" | "tenggat" | "catatan">;

/** Nama kunci di jadwal.yaml → nama field di unit. */
const FIELD: Record<string, keyof Schedule> = {
  tayang: "tayang",
  post: "posting",
  target: "tenggat",
  catatan: "catatan",
};

/**
 * Jadwal per episode dari kanal/docs/jadwal.yaml. Dihapus bersama berkas itu di U08b.
 *
 * Berkas itu bukan YAML baku (teks bebas boleh memuat ": "), jadi dibaca dengan aturan yang sama
 * seperti kanal/tools/jadwal.py: satu `kunci: nilai` per baris, `- ` membuka entri baru.
 */
export function readSchedule(teks: string): Map<string, Schedule> {
  const hasil = new Map<string, Schedule>();
  let entri: Schedule = {};
  for (const baris of teks.split("\n")) {
    if (baris.trimStart().startsWith("#")) continue;
    const cocok = /^\s*(-\s+)?(\w+):\s*(.*)$/.exec(baris);
    if (!cocok) continue;
    const [, awal, kunci = "", mentah = ""] = cocok;
    const nilai = mentah.trim().replace(/^(["'])(.*)\1$/, "$2");
    if (awal) entri = {};
    const field = FIELD[kunci];
    if (kunci === "ep") hasil.set(nilai, entri);
    else if (field) entri[field] = nilai;
  }
  return hasil;
}
