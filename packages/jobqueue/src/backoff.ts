/**
 * Jeda sebelum percobaan berikutnya, setelah percobaan ke-`percobaan` gagal (detik).
 *
 * Eksponensial dengan equal jitter: d = min(maks, dasar · 2^(percobaan − 1)), hasil di [d/2, d).
 * Jitter mencegah banyak job yang gagal bersamaan kembali pada saat yang sama.
 */
export function retryDelay(
  percobaan: number,
  { dasar = 5, maks = 300, random = Math.random } = {},
): number {
  if (percobaan < 1 || dasar <= 0 || maks < dasar) {
    throw new RangeError("parameter jeda retry tidak sah");
  }
  const d = Math.min(maks, dasar * 2 ** (percobaan - 1));
  return d / 2 + random() * (d / 2);
}
