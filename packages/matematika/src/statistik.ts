export interface RataVariansi {
  rata: number;
  variansi: number;
}

/**
 * Rata-rata dan variansi satu lintasan (Welford).
 *
 * Untuk x_k ke-k:  δ = x_k − m_{k−1};  m_k = m_{k−1} + δ/k;  S_k = S_{k−1} + δ·(x_k − m_k).
 * Variansi = S_n / (n − ddof). Rumus Σx² − n·m² tidak dipakai: dua bilangan besar yang hampir
 * sama saling mengurangi sehingga angka pentingnya hilang (pembatalan).
 *
 * @param ddof 0 = variansi populasi, 1 = variansi sampel.
 * @returns `undefined` bila n ≤ ddof (variansi tidak terdefinisi).
 */
export function rataVariansi(
  xs: ArrayLike<number>,
  ddof = 0,
): RataVariansi | undefined {
  const n = xs.length;
  if (n === 0 || n <= ddof) return undefined;
  let m = 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = xs[i]!;
    const delta = x - m;
    m += delta / (i + 1);
    s += delta * (x - m);
  }
  return { rata: m, variansi: s / (n - ddof) };
}
