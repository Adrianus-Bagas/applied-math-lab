/**
 * Weton (hari + pasaran) dan wuku dari tanggal Masehi, untuk mini-lab ML.1 (U10, episode K6).
 *
 * Tanggal diubah ke Julian Day Number (JDN), bilangan bulat yang naik satu setiap hari. Tiga siklus
 * lalu cukup dibaca dari sisa pembagian JDN:
 * - hari pekan  = (JDN + 1) mod 7     (JDN ≡ 0 mod 7 adalah Senin; 0 = Minggu di sini),
 * - pasaran     = JDN mod 5           (0 = Legi),
 * - hari pawukon = (JDN + 64) mod 210 (0 = Minggu wuku Sinta).
 * Jangkar: 27 Feb 2027 (JDN 2461464) = Sabtu Kliwon, wuku Krulut (naskah K6 S1), dan
 * 13 Jan 2027 = Rabu Kliwon wuku Dungulan = Galungan (S3). Objek `Date` tidak dipakai supaya
 * hasil tidak bergantung pada zona waktu browser.
 */

import { crt, mod } from "./cycle.js";

/** Nama hari pekan, indeks 0 = Minggu. */
export const WEEKDAY_NAMES = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

/** Nama pasaran (pancawara), indeks 0 = Legi. */
export const PASARAN_NAMES = [
  "Legi",
  "Pahing",
  "Pon",
  "Wage",
  "Kliwon",
] as const;

/** Nama 30 wuku (ejaan Bali, seperti di episode K6), indeks 0 = Sinta. */
export const WUKU_NAMES = [
  "Sinta",
  "Landep",
  "Ukir",
  "Kulantir",
  "Tolu",
  "Gumbreg",
  "Wariga",
  "Warigadean",
  "Julungwangi",
  "Sungsang",
  "Dungulan",
  "Kuningan",
  "Langkir",
  "Medangsia",
  "Pujut",
  "Pahang",
  "Krulut",
  "Merakih",
  "Tambir",
  "Medangkungan",
  "Matal",
  "Uye",
  "Menail",
  "Prangbakat",
  "Bala",
  "Ugu",
  "Wayang",
  "Klawu",
  "Dukut",
  "Watugunung",
] as const;

/** Tanggal kalender Gregorius. */
export interface CivilDate {
  year: number;
  /** 1–12. */
  month: number;
  /** 1–31. */
  day: number;
}

/** Batas tanggal yang diterima (U10 D7): 1 Jan 1600 – 31 Des 2400. */
export const MIN_JULIAN_DAY = 2305448;
export const MAX_JULIAN_DAY = 2598007;

/** Geser hari pawukon terhadap JDN (dari jangkar Galungan 13 Jan 2027 = hari ke-73). */
const PAWUKON_OFFSET = 64;

/** Banyak hari dalam bulan tertentu (tahun kabisat Gregorius). */
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const kabisat = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return kabisat ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Lempar galat bila JDN di luar rentang yang diterima. */
function assertJulianDay(jdn: number): void {
  if (
    !Number.isSafeInteger(jdn) ||
    jdn < MIN_JULIAN_DAY ||
    jdn > MAX_JULIAN_DAY
  )
    throw new Error(`JDN ${jdn} di luar rentang 1 Jan 1600 – 31 Des 2400`);
}

/**
 * Tanggal Gregorius → JDN (Fliegel & Van Flandern, 1968), hanya aritmetika bilangan bulat.
 *
 * Tahun digeser supaya dimulai bulan Maret (a = 1 untuk Jan/Feb), sehingga hari kabisat jatuh di
 * akhir tahun dan panjang bulan Maret–Januari berpola 31, 30, 31, 30, 31, … yang dihitung oleh
 * ⌊(153m + 2)/5⌋. Suku 365y + ⌊y/4⌋ − ⌊y/100⌋ + ⌊y/400⌋ menjumlahkan hari tahun-tahun penuh.
 */
export function toJulianDay({ year, month, day }: CivilDate): number {
  if (![year, month, day].every(Number.isSafeInteger))
    throw new Error("tanggal harus bilangan bulat");
  if (month < 1 || month > 12) throw new Error(`bulan ${month} tidak ada`);
  if (day < 1 || day > daysInMonth(year, month))
    throw new Error(`tanggal ${day}/${month}/${year} tidak ada`);
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jdn =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  assertJulianDay(jdn);
  return jdn;
}

/** JDN → tanggal Gregorius (kebalikan `toJulianDay`, algoritma Richards). */
export function fromJulianDay(jdn: number): CivilDate {
  assertJulianDay(jdn);
  const f =
    jdn +
    1401 +
    Math.floor((Math.floor((4 * jdn + 274277) / 146097) * 3) / 4) -
    38;
  const e = 4 * f + 3;
  const g = Math.floor((e % 1461) / 4);
  const h = 5 * g + 2;
  const day = Math.floor((h % 153) / 5) + 1;
  const month = ((Math.floor(h / 153) + 2) % 12) + 1;
  const year = Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12);
  return { year, month, day };
}

/** Kedudukan satu hari di tiga siklus. */
export interface Weton {
  jdn: number;
  /** 0 = Minggu … 6 = Sabtu. */
  weekday: number;
  /** 0 = Legi … 4 = Kliwon. */
  pasaran: number;
  /** 0–209, hari ke berapa dalam pawukon (0 = Minggu wuku Sinta). */
  pawukonDay: number;
  /** 0–29 = ⌊pawukonDay / 7⌋. */
  wuku: number;
}

/** Hitung weton dan wuku sebuah JDN. */
export function wetonOfJulianDay(jdn: number): Weton {
  assertJulianDay(jdn);
  const pawukonDay = mod(jdn + PAWUKON_OFFSET, 210);
  return {
    jdn,
    weekday: mod(jdn + 1, 7),
    pasaran: mod(jdn, 5),
    pawukonDay,
    wuku: Math.floor(pawukonDay / 7),
  };
}

/** Hitung weton dan wuku sebuah tanggal Masehi. */
export function weton(date: CivilDate): Weton {
  return wetonOfJulianDay(toJulianDay(date));
}

/** Tulis weton sebagai teks, mis. "Sabtu Kliwon". */
export function wetonName(w: Pick<Weton, "weekday" | "pasaran">): string {
  return `${WEEKDAY_NAMES[w.weekday]} ${PASARAN_NAMES[w.pasaran]}`;
}

/** Syarat pencarian; bagian yang tidak diisi berarti "apa saja". */
export interface WetonQuery {
  weekday?: number;
  pasaran?: number;
  wuku?: number;
}

/** Hasil pencarian hari. */
export interface DaySearch {
  /** JDN yang cocok, urut naik, paling banyak `limit`. */
  days: number[];
  /**
   * Periode pola: hari yang cocok berulang persis setiap `period` hari (kpk modulus syarat).
   * Wuku tanpa hari pekan memberi tujuh hari berturut-turut per 210 hari. `undefined` bila
   * tidak ada yang cocok.
   */
  period?: number;
  /** Benar bila hasil dipotong karena melebihi `limit`. */
  truncated: boolean;
}

/**
 * Cari semua hari di [from, to] yang memenuhi syarat weton/wuku, lewat Teorema Sisa Cina.
 *
 * Tiap syarat menjadi kongruensi JDN: hari pekan w ⇒ JDN ≡ w − 1 (mod 7), pasaran p ⇒ JDN ≡ p
 * (mod 5), wuku k dengan hari pekan w ⇒ hari pawukon 7k + w ⇒ JDN ≡ 7k + w − 64 (mod 210).
 * TSC menggabungkannya menjadi satu kongruensi JDN ≡ r (mod n), lalu hari yang cocok cukup
 * dilompati per n, tanpa memeriksa setiap hari. Wuku tanpa hari pekan dicari untuk ketujuh harinya.
 */
export function findDays(
  from: number,
  to: number,
  query: WetonQuery,
  limit = 400,
): DaySearch {
  assertJulianDay(from);
  assertJulianDay(to);
  const { weekday, pasaran, wuku } = query;
  const weekdays =
    weekday !== undefined
      ? [weekday]
      : wuku !== undefined
        ? [0, 1, 2, 3, 4, 5, 6]
        : [undefined];
  const hasil: number[] = [];
  let period: number | undefined;
  for (const w of weekdays) {
    const residues: number[] = [];
    const moduli: number[] = [];
    if (w !== undefined) (residues.push(w - 1), moduli.push(7));
    if (pasaran !== undefined) (residues.push(pasaran), moduli.push(5));
    if (wuku !== undefined && w !== undefined)
      (residues.push(7 * wuku + w - PAWUKON_OFFSET), moduli.push(210));
    const s = crt(residues, moduli);
    if (!s) continue;
    period = s.modulus;
    for (
      let t = from + mod(s.residue - from, s.modulus);
      t <= to;
      t += s.modulus
    ) {
      hasil.push(t);
      if (hasil.length > limit * 7) break;
    }
  }
  hasil.sort((x, y) => x - y);
  return {
    days: hasil.slice(0, limit),
    period: hasil.length > 0 ? period : undefined,
    truncated: hasil.length > limit,
  };
}
