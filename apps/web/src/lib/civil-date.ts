import type { CivilDate } from "@lab/matematika";

/** Nama bulan Indonesia, indeks 0 = Januari. */
const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** Baca nilai `<input type="date">` ("2027-02-27"); `null` bila kosong atau tidak sah. */
export function parseIsoDate(value: string): CivilDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

/** Tulis tanggal sebagai "27 Februari 2027", tanpa objek `Date` (bebas zona waktu). */
export function formatDate({ year, month, day }: CivilDate): string {
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

/** Tulis tanggal sebagai nilai `<input type="date">`. */
export function toIsoDate({ year, month, day }: CivilDate): string {
  const dua = (n: number) => String(n).padStart(2, "0");
  return `${year}-${dua(month)}-${dua(day)}`;
}
