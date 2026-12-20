/**
 * Matematika pinjaman: bunga sederhana dan majemuk, cicilan flat dan anuitas (efektif), serta
 * bunga efektif yang setara dengan bunga flat.
 *
 * Dipakai mini-lab ML.3 (U13, episode A5 "Bunga lebih kecil, cicilan lebih mahal?"). Semua suku
 * bunga ditulis sebagai pecahan per periode (3% per bulan = 0,03). Perhitungan memakai bilangan
 * real tanpa pembulatan per bulan (U13 D11); pembulatan ke rupiah hanya untuk tampilan.
 */

import {
  bisection,
  newton,
  type BisectionStep,
  type NewtonStep,
  type RootOptions,
  type RootResult,
} from "./root-finding.js";

/** Pastikan pokok, suku bunga, dan banyak periode sah. */
function assertLoan(principal: number, rate: number, periods: number): void {
  if (!(principal >= 0 && Number.isFinite(principal)))
    throw new Error(`pokok ${principal}: harus bilangan ≥ 0`);
  if (!(rate >= 0 && Number.isFinite(rate)))
    throw new Error(`bunga ${rate}: harus bilangan ≥ 0`);
  if (!Number.isSafeInteger(periods) || periods < 1)
    throw new Error(`periode ${periods}: harus bilangan bulat ≥ 1`);
}

/** Utang dengan bunga sederhana setelah n periode: P(1 + r·n). Grafiknya garis lurus. */
export function simpleInterestBalance(
  principal: number,
  rate: number,
  periods: number,
): number {
  return principal * (1 + rate * periods);
}

/** Utang dengan bunga majemuk setelah n periode: P(1 + r)ⁿ. Grafiknya eksponensial. */
export function compoundBalance(
  principal: number,
  rate: number,
  periods: number,
): number {
  return principal * (1 + rate) ** periods;
}

/** Waktu tepat sampai utang dua kali lipat dengan bunga majemuk: ln 2 / ln(1 + r) periode. */
export function doublingTime(rate: number): number {
  if (!(rate > 0)) throw new Error(`bunga ${rate}: harus > 0`);
  return Math.LN2 / Math.log1p(rate);
}

/**
 * Aturan 72: waktu dua kali lipat ≈ 72 / (bunga dalam persen).
 *
 * Asalnya ln 2 / ln(1 + r) ≈ 0,693 / r untuk r kecil; 72 sedikit lebih besar dari 69,3 untuk
 * menutup koreksi ln(1 + r) ≈ r − r²/2 di sekitar 8%, dan mudah dibagi 2, 3, 4, 6, 8, 9, 12.
 */
export function ruleOf72(rate: number): number {
  if (!(rate > 0)) throw new Error(`bunga ${rate}: harus > 0`);
  return 72 / (rate * 100);
}

/**
 * Faktor anuitas 1 − (1 + r)⁻ⁿ, dihitung sebagai −expm1(−n·ln(1 + r)) supaya tetap teliti
 * untuk r sangat kecil (pengurangan dua bilangan yang hampir sama).
 */
function discountComplement(rate: number, periods: number): number {
  return -Math.expm1(-periods * Math.log1p(rate));
}

/**
 * Cicilan anuitas (bunga efektif): A = P·r / (1 − (1 + r)⁻ⁿ).
 *
 * Syaratnya: jumlah nilai sekarang semua cicilan, Σₖ₌₁ⁿ A/(1 + r)ᵏ, sama dengan pinjaman P.
 * Ruas kiri adalah deret geometri dengan rasio 1/(1 + r), jumlahnya A·(1 − (1 + r)⁻ⁿ)/r.
 * Untuk r = 0 rumusnya 0/0; limitnya A = P/n (pokok dibagi rata).
 */
export function annuityPayment(
  principal: number,
  rate: number,
  periods: number,
): number {
  assertLoan(principal, rate, periods);
  if (rate === 0) return principal / periods;
  return (principal * rate) / discountComplement(rate, periods);
}

/**
 * Turunan cicilan anuitas terhadap r (untuk metode Newton):
 * dA/dr = P·(D − r·n·(1 + r)⁻ⁿ⁻¹) / D², dengan D = 1 − (1 + r)⁻ⁿ.
 * Di r = 0 nilainya P·(n + 1)/(2n) (limit).
 */
export function annuityPaymentDerivative(
  principal: number,
  rate: number,
  periods: number,
): number {
  assertLoan(principal, rate, periods);
  const n = periods;
  if (rate === 0) return (principal * (n + 1)) / (2 * n);
  const d = discountComplement(rate, n);
  return (principal * (d - rate * n * (1 + rate) ** (-n - 1))) / (d * d);
}

/** Cicilan bunga flat: pokok dibagi rata P/n ditambah bunga tetap P·f setiap periode. */
export function flatPayment(
  principal: number,
  flatRate: number,
  periods: number,
): number {
  assertLoan(principal, flatRate, periods);
  return principal / periods + principal * flatRate;
}

/** Satu baris jadwal cicilan. */
export interface ScheduleRow {
  /** Periode ke-1 … n. */
  period: number;
  /** Sisa utang di awal periode. */
  balanceStart: number;
  interest: number;
  /** Bagian cicilan yang mengurangi utang. */
  principalPart: number;
  payment: number;
  /** Sisa utang di akhir periode (periode terakhir: 0, sampai galat pembulatan). */
  balanceEnd: number;
}

/** Jenis bunga: flat (dari pinjaman awal) atau efektif (dari sisa utang, cicilan anuitas). */
export type InterestKind = "flat" | "efektif";

/**
 * Jadwal bunga flat: bunga selalu P·f walau sisa utang terus berkurang P/n setiap periode.
 * Di periode terakhir bunganya tetap P·f padahal sisa utang tinggal P/n.
 */
export function flatSchedule(
  principal: number,
  flatRate: number,
  periods: number,
): ScheduleRow[] {
  const payment = flatPayment(principal, flatRate, periods);
  const principalPart = principal / periods;
  const interest = principal * flatRate;
  return Array.from({ length: periods }, (_, k) => {
    const balanceStart = principal - k * principalPart;
    return {
      period: k + 1,
      balanceStart,
      interest,
      principalPart,
      payment,
      balanceEnd: balanceStart - principalPart,
    };
  });
}

/**
 * Jadwal anuitas: bunga = sisa · r, pokok = A − bunga, sisa berikutnya = sisa − pokok.
 * Bunga turun dan porsi pokok naik setiap periode; sisa akhir 0.
 */
export function annuitySchedule(
  principal: number,
  rate: number,
  periods: number,
): ScheduleRow[] {
  const payment = annuityPayment(principal, rate, periods);
  const rows: ScheduleRow[] = [];
  let balance = principal;
  for (let k = 1; k <= periods; k++) {
    const interest = balance * rate;
    const principalPart = payment - interest;
    rows.push({
      period: k,
      balanceStart: balance,
      interest,
      principalPart,
      payment,
      balanceEnd: balance - principalPart,
    });
    balance -= principalPart;
  }
  return rows;
}

/** Ringkasan satu tawaran cicilan. */
export interface LoanSummary {
  payment: number;
  /** Total dibayar = n × cicilan. */
  total: number;
  totalInterest: number;
  schedule: ScheduleRow[];
}

/** Hitung cicilan, total bayar, total bunga, dan jadwal untuk tawaran flat atau efektif. */
export function loanSummary(
  kind: InterestKind,
  principal: number,
  rate: number,
  periods: number,
): LoanSummary {
  const schedule =
    kind === "flat"
      ? flatSchedule(principal, rate, periods)
      : annuitySchedule(principal, rate, periods);
  const payment = schedule[0]!.payment;
  const total = payment * periods;
  return { payment, total, totalInterest: total - principal, schedule };
}

/** Hasil pencarian bunga efektif setara: dengan bagi dua dan dengan Newton. */
export interface EquivalentRate {
  /** Cicilan flat yang dikejar (per 1 rupiah pinjaman bila principal = 1). */
  target: number;
  bisection: RootResult<BisectionStep>;
  newton: RootResult<NewtonStep>;
}

/**
 * Bunga efektif r yang membuat cicilan anuitas sama dengan cicilan flat f:
 * selesaikan g(r) = A(r) − (P/n + P·f) = 0.
 *
 * A(r) naik monoton dan kontinu, jadi akarnya tunggal. Selang bawaan [f, f + 1/n] selalu
 * mengapit akar: A(f) ≤ cicilan flat (bunga dari sisa ≤ bunga dari pinjaman awal) dan
 * A(f + 1/n) > P·(f + 1/n) = cicilan flat (cicilan anuitas selalu > bunga periode pertama).
 * Newton mulai dari r = f. Hasilnya tidak bergantung pada P.
 */
export function equivalentEffectiveRate(
  principal: number,
  flatRate: number,
  periods: number,
  options: RootOptions & { bracket?: [number, number] },
): EquivalentRate {
  const target = flatPayment(principal, flatRate, periods);
  const g = (r: number) =>
    annuityPayment(principal, Math.max(r, 0), periods) - target;
  const dg = (r: number) =>
    annuityPaymentDerivative(principal, Math.max(r, 0), periods);
  const [a, b] = options.bracket ?? [flatRate, flatRate + 1 / periods];
  return {
    target,
    bisection: bisection(g, a, b, options),
    newton: newton(g, dg, flatRate, options),
  };
}
