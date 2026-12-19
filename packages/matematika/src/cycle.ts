/**
 * Aritmetika siklus: sisa pembagian, FPB/KPK, dan Teorema Sisa Cina (TSC).
 *
 * Dipakai mini-lab ML.1 "kalkulator siklus" (U10, episode K6 weton). Semua fungsi menerima
 * bilangan bulat aman (`Number.isSafeInteger`); modulus harus ≥ 1.
 */

/** Pastikan `x` bilangan bulat aman; lempar galat berlabel bila bukan. */
function assertInteger(name: string, x: number): void {
  if (!Number.isSafeInteger(x))
    throw new Error(`${name} = ${x}: harus bilangan bulat aman`);
}

/** Pastikan `n` modulus yang sah (bilangan bulat ≥ 1). */
function assertModulus(name: string, n: number): void {
  assertInteger(name, n);
  if (n < 1) throw new Error(`${name} = ${n}: modulus harus ≥ 1`);
}

/**
 * Sisa pembagian yang selalu tak negatif: hasil di {0, …, n − 1}.
 *
 * Operator `%` JavaScript mengikuti tanda pembilang (−3 % 7 = −3), padahal hari ke −3 dari Sabtu
 * adalah Rabu, yaitu sisa 4. Rumus ((a % n) + n) % n memindahkan hasil ke rentang yang benar.
 */
export function mod(a: number, n: number): number {
  assertInteger("a", a);
  assertModulus("n", n);
  return ((a % n) + n) % n;
}

/** Faktor persekutuan terbesar (algoritma Euklides): fpb(a, b) = fpb(b, a mod b), fpb(a, 0) = |a|. */
export function gcd(a: number, b: number): number {
  assertInteger("a", a);
  assertInteger("b", b);
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

/**
 * Kelipatan persekutuan terkecil: kpk(a, b) = a / fpb(a, b) · b.
 *
 * Dibagi dulu baru dikali supaya hasil antara tidak lebih besar dari jawaban akhir.
 * kpk(a, 0) = 0 menurut kesepakatan.
 */
export function lcm(a: number, b: number): number {
  const g = gcd(a, b);
  if (g === 0) return 0;
  const hasil = Math.abs((a / g) * b);
  if (!Number.isSafeInteger(hasil))
    throw new Error(`kpk(${a}, ${b}) melebihi bilangan bulat aman`);
  return hasil;
}

/** Hasil Euklides diperluas: g = fpb(a, b) dan koefisien Bézout x, y dengan a·x + b·y = g. */
export interface ExtendedGcd {
  g: number;
  x: number;
  y: number;
}

/**
 * Euklides diperluas: selain fpb, catat cara menulis fpb sebagai kombinasi a dan b.
 *
 * Invarian tiap langkah: r₀ = a·x₀ + b·y₀ dan r₁ = a·x₁ + b·y₁. Saat r₁ = 0, r₀ = fpb(a, b).
 * Contoh: fpb(7, 5) = 1 = 7·(−2) + 5·3, jadi 5·3 = 15 ≡ 1 (mod 7): 3 adalah invers 5 modulo 7.
 */
export function extendedGcd(a: number, b: number): ExtendedGcd {
  assertInteger("a", a);
  assertInteger("b", b);
  let [r0, r1] = [a, b];
  let [x0, x1] = [1, 0];
  let [y0, y1] = [0, 1];
  while (r1 !== 0) {
    const q = Math.trunc(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [x0, x1] = [x1, x0 - q * x1];
    [y0, y1] = [y1, y0 - q * y1];
  }
  // Jadikan fpb positif (a, b negatif menghasilkan r₀ negatif).
  return r0 < 0 ? { g: -r0, x: -x0, y: -y0 } : { g: r0, x: x0, y: y0 };
}

/** Solusi TSC: semua t ≡ `residue` (mod `modulus`), dengan 0 ≤ `residue` < `modulus`. */
export interface CrtSolution {
  residue: number;
  modulus: number;
}

/**
 * Teorema Sisa Cina umum: selesaikan t ≡ rᵢ (mod nᵢ) untuk semua i.
 *
 * Dua persamaan t ≡ r₁ (mod n₁), t ≡ r₂ (mod n₂) digabung satu per satu. Tulis t = r₁ + n₁·k,
 * maka n₁·k ≡ r₂ − r₁ (mod n₂). Dengan g = fpb(n₁, n₂):
 * - bila g tidak membagi r₂ − r₁, sistem tidak punya solusi (pasangan itu tak pernah muncul);
 * - bila membagi, k ≡ ((r₂ − r₁)/g) · x (mod n₂/g), dengan x invers n₁/g modulo n₂/g dari
 *   Euklides diperluas, dan solusinya tunggal modulo kpk(n₁, n₂).
 *
 * @returns solusi terkecil tak negatif beserta periodenya, atau `undefined` bila tidak ada.
 */
export function crt(
  residues: readonly number[],
  moduli: readonly number[],
): CrtSolution | undefined {
  if (residues.length !== moduli.length)
    throw new Error("crt: jumlah sisa dan modulus harus sama");
  let r = 0;
  let n = 1;
  for (let i = 0; i < moduli.length; i++) {
    const ni = moduli[i]!;
    assertModulus(`n[${i}]`, ni);
    const ri = mod(residues[i]!, ni);
    const { g, x } = extendedGcd(n, ni);
    const selisih = ri - r;
    if (selisih % g !== 0) return undefined;
    const m = ni / g;
    // k dihitung modulo m dulu supaya hasil kali tetap kecil.
    const k = mod(mod(selisih / g, m) * mod(x, m), m);
    const baru = lcm(n, ni);
    r = mod(r + n * k, baru);
    n = baru;
  }
  return { residue: r, modulus: n };
}

/** Tabel dua roda berukuran a × b (baris = roda b, kolom = roda a). */
export interface CycleGrid {
  a: number;
  b: number;
  /** fpb(a, b). */
  gcd: number;
  /** kpk(a, b): hari pertama kedua roda kembali ke posisi awal bersamaan. */
  period: number;
  /**
   * `day[row * a + col]` = hari pertama t ≥ 0 dengan t mod a = col dan t mod b = row,
   * atau −1 bila pasangan itu tidak pernah muncul.
   */
  day: Int32Array;
  /** Banyak kotak yang terisi = kpk(a, b). */
  filled: number;
}

/**
 * Isi tabel dua roda hari demi hari, dari t = 0 sampai kpk(a, b) − 1 (S4 dan S8 episode K6).
 *
 * Peta t ↦ (t mod a, t mod b) satu-satu pada {0, …, kpk − 1}: bila dua hari t < s memberi pasangan
 * sama, s − t habis dibagi a dan b, jadi habis dibagi kpk, mustahil karena 0 < s − t < kpk.
 * Maka tepat kpk(a, b) kotak terisi, dan semua ab kotak terisi tepat bila fpb(a, b) = 1.
 */
export function cycleGrid(a: number, b: number): CycleGrid {
  assertModulus("a", a);
  assertModulus("b", b);
  if (a * b > 1_000_000)
    throw new Error(`cycleGrid: a·b = ${a * b} terlalu besar (maks 10⁶)`);
  const period = lcm(a, b);
  const day = new Int32Array(a * b).fill(-1);
  for (let t = 0; t < period; t++) day[(t % b) * a + (t % a)] = t;
  return { a, b, gcd: gcd(a, b), period, day, filled: period };
}
