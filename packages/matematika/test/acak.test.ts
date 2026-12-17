import mt19937 from "@stdlib/random-base-mt19937";
import { describe, expect, it } from "vitest";
import { buatAcak, rataVariansi, sampelNormal } from "../src/index.js";

const ambil = (seed: number, k = 5) => {
  const a = buatAcak(seed);
  return Array.from({ length: k }, () => a.seragam());
};

describe("buatAcak", () => {
  it("memakai MT19937 yang benar (nilai rujukan luar)", () => {
    // Keluaran pertama mt19937ar.out (Matsumoto & Nishimura) untuk kunci di bawah.
    const a = mt19937.factory({ seed: [0x123, 0x234, 0x345, 0x456] });
    expect([a(), a(), a()]).toEqual([1067595299, 955945823, 477289528]);
    // Standar C++ [rand.predef]: keluaran ke-10000 std::mt19937 (seed 5489).
    const b = mt19937.factory({ seed: 5489 });
    let x = 0;
    for (let i = 0; i < 10_000; i++) x = b();
    expect(x).toBe(4123659995);
  });

  it("seed sama memberi barisan sama, tanpa state bersama", () => {
    const a = buatAcak(42);
    const b = buatAcak(42);
    for (let i = 0; i < 100; i++) {
      expect(a.seragam()).toBe(b.seragam());
      expect(a.normal()).toBe(b.normal());
    }
  });

  it("membedakan seed yang 32 bit bawahnya sama", () => {
    expect(ambil(1)).not.toEqual(ambil(1 + 2 ** 32));
    expect(ambil(0)).not.toEqual(ambil(2 ** 32));
    expect(() => buatAcak(Number.MAX_SAFE_INTEGER)).not.toThrow();
  });

  it.each([-1, 0.5, NaN, 2 ** 53])("menolak seed %s", (seed) => {
    expect(() => buatAcak(seed)).toThrow(RangeError);
  });
});

describe("sampelNormal", () => {
  it("momennya sesuai N(0, 1)", () => {
    const n = 200_000;
    const xs = sampelNormal(buatAcak(42), n);
    const { rata, variansi } = rataVariansi(xs, 1)!;
    // Simpangan baku taksiran: 1/√n untuk rata-rata, √(2/(n−1)) untuk variansi. Batas 5σ.
    expect(Math.abs(rata)).toBeLessThan(5 / Math.sqrt(n));
    expect(Math.abs(variansi - 1)).toBeLessThan(5 * Math.sqrt(2 / (n - 1)));
    // Ekor: P(|Z| > 1,96) = 0,05; galat baku √(0,05·0,95/n).
    const ekor = xs.filter((x) => Math.abs(x) > 1.959964).length / n;
    expect(Math.abs(ekor - 0.05)).toBeLessThan(
      5 * Math.sqrt((0.05 * 0.95) / n),
    );
  });
});
