import type { Unit } from "./types.js";

/**
 * Satu siklus di graf prasyarat, atau `undefined` bila urutan belajarnya sah (graf tanpa siklus).
 *
 * Algoritma Kahn: ambil berulang-ulang unit yang semua prasyaratnya sudah diambil. Bila ada yang
 * tersisa, tiap sisa punya prasyarat yang juga tersisa, jadi berjalan mundur pasti mengulang satu
 * unit; lintasan di antara dua kunjungannya adalah siklus.
 */
export function findPrerequisiteCycle(daftar: Unit[]): string[] | undefined {
  const sisa = new Map(daftar.map((u) => [u.id, u.prasyarat]));
  /** Prasyarat yang belum diambil; id yang tidak ada dilaporkan aturan lain. */
  const pending = (id: string) => sisa.get(id)!.find((p) => sisa.has(p));
  for (let maju = true; maju;) {
    maju = false;
    for (const id of [...sisa.keys()])
      if (pending(id) === undefined) maju = sisa.delete(id);
  }
  const jalur: string[] = [];
  let kini = sisa.keys().next().value;
  if (kini === undefined) return undefined;
  while (!jalur.includes(kini)) {
    jalur.push(kini);
    kini = pending(kini)!;
  }
  // Dibalik supaya terbaca prasyarat → unit yang membutuhkannya.
  return [...jalur.slice(jalur.indexOf(kini)), kini].reverse();
}

/**
 * Prasyarat langsung tiap unit (reduksi transitif): p dibuang bila sudah tersirat lewat prasyarat
 * lain. Untuk graf tanpa siklus hasilnya tunggal. Data di `unit/` tidak berubah.
 */
export function directPrerequisites(daftar: Unit[]): Map<string, string[]> {
  const prasyarat = new Map(daftar.map((u) => [u.id, u.prasyarat]));
  const leluhur = new Map<string, Set<string>>();
  /** Semua unit yang harus dipelajari sebelum `id`, langsung maupun tidak. */
  const ancestors = (id: string): Set<string> => {
    const ada = leluhur.get(id);
    if (ada) return ada;
    const hasil = new Set<string>();
    // Dicatat sebelum diisi supaya graf yang (keliru) melingkar tetap berhenti.
    leluhur.set(id, hasil);
    for (const p of prasyarat.get(id) ?? []) {
      hasil.add(p);
      for (const q of ancestors(p)) hasil.add(q);
    }
    return hasil;
  };
  return new Map(
    daftar.map((u) => [
      u.id,
      u.prasyarat.filter(
        (p) => !u.prasyarat.some((q) => q !== p && ancestors(q).has(p)),
      ),
    ]),
  );
}
