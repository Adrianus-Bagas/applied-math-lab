const BULAN = "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split(" ");
const WIB_MS = 7 * 3600 * 1000;

/** Tanggal ISO di Indonesia bagian barat, tanpa bergantung pada zona waktu mesin. */
export function dateInJakarta(waktu: Date): string {
  return new Date(waktu.getTime() + WIB_MS).toISOString().slice(0, 10);
}

/** Selisih hari `b − a` untuk dua tanggal ISO. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** `2027-01-09` → `9 Jan`. */
export function shortDate(tanggal: string): string {
  const [, bulan, hari] = tanggal.split("-").map(Number);
  return `${hari} ${BULAN[bulan! - 1]}`;
}
