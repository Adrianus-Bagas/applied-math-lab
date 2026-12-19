/**
 * Aritmetika pecahan eksak dengan `BigInt`, untuk `kunci.ts` modul Belajar (OTOMASI_V3 §2, U08d D2–D3).
 *
 * Satu-satunya bagian paket ini yang boleh diimpor `kunci.ts` (lewat `@lab/matematika/pecahan`):
 * kunci jawaban tidak boleh memakai fungsi lain paket ini, karena fungsi itulah yang nanti diuji
 * dengan fixture dari kunci (aturan anti-melingkar, §9).
 */

/** Bilangan yang diterima `q`: bilangan bulat, `bigint`, atau teks `"182/3"`, `"-12.5"`, `"7"`. */
export type FractionInput = Fraction | bigint | number | string;

/** Faktor persekutuan terbesar dua bilangan tak negatif (algoritma Euklides). */
function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/** Nilai mutlak `bigint`. */
function abs(a: bigint): bigint {
  return a < 0n ? -a : a;
}

/** Ubah satu masukan menjadi pasangan pembilang/penyebut (belum disederhanakan). */
function parse(x: Exclude<FractionInput, Fraction>): [bigint, bigint] {
  if (typeof x === "bigint") return [x, 1n];
  if (typeof x === "number") {
    if (!Number.isSafeInteger(x))
      throw new Error(
        `q(${x}): number harus bilangan bulat aman; tulis desimal sebagai teks, mis. q("12.5")`,
      );
    return [BigInt(x), 1n];
  }
  const teks = x.trim();
  const pecahan = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(teks);
  if (pecahan) return [BigInt(pecahan[1]!), BigInt(pecahan[2]!)];
  const desimal = /^([+-]?)(\d+)(?:[.,](\d+))?$/.exec(teks);
  if (!desimal) throw new Error(`q("${x}"): bukan bilangan`);
  const [, tanda, bulat, pecah = ""] = desimal;
  const p = BigInt(bulat! + pecah) * (tanda === "-" ? -1n : 1n);
  return [p, 10n ** BigInt(pecah.length)];
}

/** Pecahan p/q dalam bentuk paling sederhana dengan penyebut positif. Tidak bisa diubah. */
export class Fraction {
  readonly num: bigint;
  readonly den: bigint;

  /** Bentuk sederhana p/q; penyebut nol ditolak. */
  constructor(p: bigint, q: bigint = 1n) {
    if (q === 0n) throw new Error("penyebut nol");
    const f = gcd(abs(p), abs(q)) || 1n;
    const s = q < 0n ? -1n : 1n;
    this.num = (s * p) / f;
    this.den = (s * q) / f;
  }

  /** Jumlah. */
  add(y: FractionInput): Fraction {
    const b = q(y);
    return new Fraction(this.num * b.den + b.num * this.den, this.den * b.den);
  }

  /** Selisih. */
  sub(y: FractionInput): Fraction {
    return this.add(q(y).neg());
  }

  /** Hasil kali. */
  mul(y: FractionInput): Fraction {
    const b = q(y);
    return new Fraction(this.num * b.num, this.den * b.den);
  }

  /** Hasil bagi; pembagi nol ditolak. */
  div(y: FractionInput): Fraction {
    const b = q(y);
    if (b.num === 0n) throw new Error("bagi dengan nol");
    return new Fraction(this.num * b.den, this.den * b.num);
  }

  /** Lawan (−x). */
  neg(): Fraction {
    return new Fraction(-this.num, this.den);
  }

  /** Pangkat bilangan bulat; pangkat negatif = kebalikan. */
  pow(n: number): Fraction {
    if (!Number.isSafeInteger(n)) throw new Error("pangkat harus bulat");
    const e = BigInt(Math.abs(n));
    const hasil = new Fraction(this.num ** e, this.den ** e);
    return n < 0 ? q(1).div(hasil) : hasil;
  }

  /** −1, 0, atau 1 menurut tanda (x − y). */
  cmp(y: FractionInput): -1 | 0 | 1 {
    const d = this.sub(y).num;
    return d < 0n ? -1 : d > 0n ? 1 : 0;
  }

  /** Sama persis. */
  eq(y: FractionInput): boolean {
    return this.cmp(y) === 0;
  }

  /** Benar bila penyebutnya 1. */
  isInteger(): boolean {
    return this.den === 1n;
  }

  /** Bentuk `"182/3"` atau `"7"`; dipakai fixture (OTOMASI_V3 §9). */
  toString(): string {
    return this.isInteger() ? `${this.num}` : `${this.num}/${this.den}`;
  }
}

/** Buat pecahan: `q(182, 3)`, `q("12.5")`, `q(7)`. */
export function q(a: FractionInput, b: FractionInput = 1): Fraction {
  const x = a instanceof Fraction ? a : new Fraction(...parse(a));
  if (b === 1) return x;
  const y = b instanceof Fraction ? b : new Fraction(...parse(b));
  return x.div(y);
}

/** Jumlah semua anggota (0 untuk daftar kosong). */
export function sum(xs: readonly FractionInput[]): Fraction {
  return xs.reduce<Fraction>((s, x) => s.add(x), q(0));
}

/** Rata-rata; daftar kosong ditolak. */
export function mean(xs: readonly FractionInput[]): Fraction {
  if (xs.length === 0) throw new Error("rata-rata daftar kosong");
  return sum(xs).div(xs.length);
}

/** Pembulatan ke `n` angka di belakang koma, setengah menjauhi nol (cara sekolah). */
export function roundTo(x: FractionInput, n: number): Fraction {
  if (!Number.isSafeInteger(n) || n < 0)
    throw new Error("jumlah desimal harus bulat ≥ 0");
  const a = q(x);
  const skala = 10n ** BigInt(n);
  const p = abs(a.num) * skala;
  // floor(p/den + 1/2) = floor((2p + den) / 2den), semua bilangan bulat tak negatif.
  const bulat = (2n * p + a.den) / (2n * a.den);
  return new Fraction(a.num < 0n ? -bulat : bulat, skala);
}

/** Pilihan tampilan angka di modul. */
export interface FormatOptions {
  /** Pemisah ribuan untuk bagian bulat ≥ 1000: `"."` (bawaan), `"\\,"`, atau `""`. */
  thousands?: string;
}

/** Bagian bulat dengan pemisah ribuan. */
function groupThousands(digit: string, pemisah: string): string {
  if (digit.length < 4 || pemisah === "") return digit;
  return digit.replace(/\B(?=(\d{3})+$)/g, pemisah);
}

/** Tanda minus: `-` di LaTeX mode matematika sudah dicetak sebagai minus. */
function sign(x: Fraction): string {
  return x.num < 0n ? "-" : "";
}

/**
 * Teks LaTeX desimal dengan tepat `n` angka di belakang koma: `decimal(q(182, 3), 2)` → `60{,}67`.
 * Pembulatan setengah menjauhi nol; hasil −0 ditulis `0`.
 */
export function decimal(
  x: FractionInput,
  n: number,
  opsi: FormatOptions = {},
): string {
  const r = roundTo(x, n);
  const skala = 10n ** BigInt(n);
  const m = abs(r.num) * (skala / r.den);
  const bulat = groupThousands(`${m / skala}`, opsi.thousands ?? ".");
  const pecah = n > 0 ? `{,}${`${m % skala}`.padStart(n, "0")}` : "";
  return `${sign(r)}${bulat}${pecah}`;
}

/** Bilangan bulat: `integer(q(12500))` → `12.500`. Bukan bilangan bulat → galat (pakai `decimal`). */
export function integer(x: FractionInput, opsi: FormatOptions = {}): string {
  const a = q(x);
  if (!a.isInteger())
    throw new Error(`${a} bukan bilangan bulat; pakai decimal(x, n)`);
  return decimal(a, 0, opsi);
}

/** Persen: `percent(q(2, 3), 1)` → `66{,}7\%`. */
export function percent(
  x: FractionInput,
  n: number,
  opsi: FormatOptions = {},
): string {
  return `${decimal(q(x).mul(100), n, opsi)}\\%`;
}

/** Pecahan LaTeX: `frac(q(-1, 2))` → `-\frac{1}{2}`; bilangan bulat ditulis tanpa `\frac`. */
export function frac(
  x: FractionInput,
  opsi: { command?: "frac" | "dfrac" | "tfrac" } = {},
): string {
  const a = q(x);
  if (a.isInteger()) return `${a.num}`;
  return `${sign(a)}\\${opsi.command ?? "frac"}{${abs(a.num)}}{${a.den}}`;
}
