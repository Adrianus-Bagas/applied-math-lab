import ziggurat from "@stdlib/random-base-improved-ziggurat";
import mt19937 from "@stdlib/random-base-mt19937";

/** Sumber bilangan acak berseed. Seed sama → barisan sama, di worker maupun di browser. */
export interface Acak {
  /** U[0, 1) dengan resolusi 53 bit. */
  seragam(): number;
  /** N(0, 1). */
  normal(): number;
}

/**
 * Mersenne Twister MT19937 + ziggurat untuk normal.
 *
 * Seed lab adalah bilangan bulat 0 … 2^53 − 1 (LAB-ADR-010), sedangkan MT19937 menerima kata
 * 32 bit. Seed dipecah menjadi [32 bit bawah, 21 bit atas], jadi dua seed berbeda tidak
 * pernah jatuh ke kunci yang sama.
 */
export function buatAcak(seed: number): Acak {
  if (!Number.isSafeInteger(seed) || seed < 0) {
    throw new RangeError(`seed harus bilangan bulat 0 … 2^53 - 1: ${seed}`);
  }
  const bawah = seed % 2 ** 32;
  const atas = Math.floor(seed / 2 ** 32);
  const kata = mt19937.factory({ seed: [bawah, atas] });
  // Dua kata 32 bit → satu bilangan 53 bit (genrand_res53 dari penulis MT19937).
  const seragam = () => ((kata() >>> 5) * 2 ** 26 + (kata() >>> 6)) / 2 ** 53;
  // Ziggurat mengambil bit dari generator yang sama: satu seed, satu barisan.
  const normal = ziggurat.factory({ prng: seragam });
  return { seragam, normal: () => normal() };
}

/** n sampel N(0, 1). */
export function sampelNormal(acak: Acak, n: number): Float64Array {
  const xs = new Float64Array(n);
  for (let i = 0; i < n; i++) xs[i] = acak.normal();
  return xs;
}
