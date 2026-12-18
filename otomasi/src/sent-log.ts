import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";

/** `mui-catatan/terkirim.tsv`: satu baris per email materi yang terkirim, `<id unit>\t<waktu WIB>`. */
function logFile(catatan: string): string {
  return path.join(catatan, "terkirim.tsv");
}

/** id unit → waktu terkirim pertama. */
export function loadSent(catatan: string): Map<string, string> {
  const hasil = new Map<string, string>();
  const berkas = logFile(catatan);
  if (!existsSync(berkas)) return hasil;
  for (const baris of readFileSync(berkas, "utf8").split("\n")) {
    const [id, waktu] = baris.split("\t");
    if (id && waktu && !hasil.has(id)) hasil.set(id, waktu);
  }
  return hasil;
}

/** `2027-01-04T22:30:00Z` → `2027-01-05 05:30` (WIB). */
export function wibTime(waktu: Date): string {
  return new Date(waktu.getTime() + 7 * 3600_000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
}

/** Catat satu kiriman. Hanya VPS yang menulis berkas ini, jadi menambah baris tidak bentrok. */
export function recordSent(catatan: string, id: string, waktu: Date): void {
  appendFileSync(logFile(catatan), `${id}\t${wibTime(waktu)}\n`);
}

/**
 * Impor `~bmt/log/terkirim.tsv` lama (`<KODE>\t<waktu>`), supaya kiriman lewat pipeline lama tidak
 * dikirim ulang. Kode dicocokkan dengan folder `sumber` unit; mengembalikan id yang baru dicatat.
 */
export function importSent(
  catatan: string,
  lama: string,
  unit: Unit[],
): { ditulis: string[]; tidakDikenal: string[] } {
  const sudah = loadSent(catatan);
  const menurutKode = new Map(
    unit.map((u) => [path.basename(u.sumber ?? ""), u.id]),
  );
  const ditulis: string[] = [];
  const tidakDikenal: string[] = [];
  for (const baris of readFileSync(lama, "utf8").split("\n")) {
    const [kode, waktu] = baris.split("\t");
    if (!kode || !waktu) continue;
    const id = menurutKode.get(kode);
    if (!id) {
      tidakDikenal.push(kode);
      continue;
    }
    if (sudah.has(id)) continue;
    appendFileSync(logFile(catatan), `${id}\t${waktu.trim()}\n`);
    sudah.set(id, waktu);
    ditulis.push(id);
  }
  return { ditulis, tidakDikenal };
}
