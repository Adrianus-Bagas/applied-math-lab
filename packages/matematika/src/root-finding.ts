/**
 * Mencari akar persamaan f(x) = 0 secara numerik: metode bagi dua dan metode Newton.
 *
 * Dipakai mini-lab ML.3 (U13, episode A5) untuk mencari bunga efektif yang setara dengan bunga
 * flat. Kedua fungsi mengembalikan riwayat iterasi supaya langkahnya bisa ditampilkan.
 */

/** Satu iterasi bagi dua: selang [a, b] di awal iterasi dan titik tengahnya. */
export interface BisectionStep {
  a: number;
  b: number;
  mid: number;
  /** f(mid). Tandanya menentukan separuh selang yang dipertahankan. */
  fMid: number;
}

/** Satu iterasi Newton: x lama, f(x), f′(x), dan x baru = x − f(x)/f′(x). */
export interface NewtonStep {
  x: number;
  fx: number;
  dfx: number;
  next: number;
}

/** Hasil pencarian akar beserta riwayatnya. */
export interface RootResult<Step> {
  root: number;
  steps: Step[];
  /** Benar bila syarat berhenti terpenuhi sebelum batas iterasi. */
  converged: boolean;
}

/** Pilihan syarat berhenti. */
export interface RootOptions {
  /** Bagi dua: lebar selang; Newton: |x baru − x lama|. */
  tolerance: number;
  maxIterations: number;
}

/**
 * Metode bagi dua pada selang [a, b] dengan f(a) dan f(b) berbeda tanda.
 *
 * Teorema nilai antara menjamin ada akar di selang itu bila f kontinu. Setiap iterasi selang
 * dibagi dua dan separuh yang ujung-ujungnya masih berbeda tanda dipertahankan, jadi lebar
 * selang setelah k iterasi = (b − a)/2ᵏ: konvergen linear, pasti, tetapi lambat.
 * Berhenti saat lebar selang ≤ tolerance; akar = titik tengah selang terakhir.
 */
export function bisection(
  f: (x: number) => number,
  a: number,
  b: number,
  { tolerance, maxIterations }: RootOptions,
): RootResult<BisectionStep> {
  if (!(a < b)) throw new Error(`selang [${a}, ${b}] tidak sah: harus a < b`);
  let fa = f(a);
  const fb = f(b);
  if (fa === 0) return { root: a, steps: [], converged: true };
  if (fb === 0) return { root: b, steps: [], converged: true };
  if (Math.sign(fa) === Math.sign(fb))
    throw new Error("f(a) dan f(b) bertanda sama: selang tidak mengapit akar");
  const steps: BisectionStep[] = [];
  while (steps.length < maxIterations) {
    const mid = (a + b) / 2;
    const fMid = f(mid);
    steps.push({ a, b, mid, fMid });
    if (fMid === 0) return { root: mid, steps, converged: true };
    // Pertahankan separuh yang ujungnya berbeda tanda.
    if (Math.sign(fMid) === Math.sign(fa)) {
      a = mid;
      fa = fMid;
    } else b = mid;
    if (b - a <= tolerance)
      return { root: (a + b) / 2, steps, converged: true };
  }
  return { root: (a + b) / 2, steps, converged: false };
}

/**
 * Metode Newton: x ← x − f(x)/f′(x), yaitu titik potong garis singgung di x dengan sumbu-x.
 *
 * Bila tebakan cukup dekat ke akar sederhana, galat kira-kira dikuadratkan setiap iterasi
 * (konvergen kuadratik): banyak digit benar berlipat dua. Tidak dijamin konvergen; berhenti
 * dengan `converged = false` bila f′(x) = 0 atau batas iterasi tercapai.
 */
export function newton(
  f: (x: number) => number,
  df: (x: number) => number,
  x0: number,
  { tolerance, maxIterations }: RootOptions,
): RootResult<NewtonStep> {
  const steps: NewtonStep[] = [];
  let x = x0;
  while (steps.length < maxIterations) {
    const fx = f(x);
    const dfx = df(x);
    if (dfx === 0 || !Number.isFinite(dfx))
      return { root: x, steps, converged: false };
    const next = x - fx / dfx;
    steps.push({ x, fx, dfx, next });
    if (Math.abs(next - x) <= tolerance)
      return { root: next, steps, converged: true };
    x = next;
  }
  return { root: x, steps, converged: false };
}
