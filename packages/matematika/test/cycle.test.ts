import { describe, expect, it } from "vitest";
import { crt, cycleGrid, extendedGcd, gcd, lcm, mod } from "../src/index.js";

describe("mod", () => {
  it("selalu tak negatif", () => {
    expect(mod(-3, 7)).toBe(4);
    expect(mod(100, 7)).toBe(2);
    expect(mod(100, 5)).toBe(0);
    expect(() => mod(3, 0)).toThrow();
  });
});

describe("gcd, lcm, extendedGcd", () => {
  it("cocok dengan hitung tangan", () => {
    expect(gcd(7, 5)).toBe(1);
    expect(lcm(7, 5)).toBe(35);
    expect(gcd(4, 6)).toBe(2);
    expect(lcm(0, 5)).toBe(0);
  });

  it("koefisien Bézout memenuhi a·x + b·y = fpb", () => {
    for (const [a, b] of [
      [7, 5],
      [4, 6],
      [210, 9],
      [-12, 18],
      [0, 5],
    ] as const) {
      const { g, x, y } = extendedGcd(a, b);
      expect(g).toBe(gcd(a, b));
      expect(a * x + b * y).toBe(g);
    }
  });
});

describe("crt", () => {
  it("🧪 hari pertama Selasa Pon bila hari 0 = Sabtu Kliwon adalah hari ke-3 (Bagas)", () => {
    // Selasa = Sabtu + 3 ⇒ t ≡ 3 (mod 7); Pon = Kliwon + 3 ⇒ t ≡ 3 (mod 5).
    expect(crt([3, 3], [7, 5])).toEqual({ residue: 3, modulus: 35 });
  });

  it("modulus tidak relatif prima: ada solusi hanya bila sisa cocok modulo fpb", () => {
    // 🧪 (Bagas) roda 6 dan 9: pasangan (2, 3) tidak pernah muncul, karena 2 ≢ 3 (mod 3).
    expect(crt([2, 3], [6, 9])).toBeUndefined();
    expect(crt([2, 5], [6, 9])).toEqual({ residue: 14, modulus: 18 });
  });

  it("solusi memenuhi setiap kongruensi (semua pasangan 7 × 5 × 6)", () => {
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 5; b++)
        for (let c = 0; c < 6; c++) {
          const s = crt([a, b, c], [7, 5, 6])!;
          expect(s.modulus).toBe(210);
          expect([s.residue % 7, s.residue % 5, s.residue % 6]).toEqual([
            a,
            b,
            c,
          ]);
        }
  });

  it("sisa negatif dan sistem kosong", () => {
    expect(crt([-1], [7])).toEqual({ residue: 6, modulus: 7 });
    expect(crt([], [])).toEqual({ residue: 0, modulus: 1 });
    expect(() => crt([1], [7, 5])).toThrow();
  });
});

describe("cycleGrid", () => {
  it("roda 7 dan 5: 35 kotak terisi, masing-masing sekali", () => {
    const g = cycleGrid(7, 5);
    expect(g.period).toBe(35);
    expect(g.filled).toBe(35);
    expect([...g.day].sort((x, y) => x - y)).toEqual([...Array(35).keys()]);
  });

  it("🧪 roda 4 dan 6: kpk 12, 12 dari 24 kotak terisi (Bagas)", () => {
    const g = cycleGrid(4, 6);
    expect(g.period).toBe(12);
    expect(g.filled).toBe(12);
    expect([...g.day].filter((t) => t >= 0)).toHaveLength(12);
  });

  it("🧪 roda 6 dan 9: kpk 18, 18 terisi, (2, 3) kosong (Bagas)", () => {
    const g = cycleGrid(6, 9);
    expect(g.period).toBe(18);
    expect([...g.day].filter((t) => t >= 0)).toHaveLength(18);
    expect(g.day[3 * 6 + 2]).toBe(-1);
  });

  it("isi kotak sama dengan TSC", () => {
    const g = cycleGrid(8, 12);
    for (let row = 0; row < 12; row++)
      for (let col = 0; col < 8; col++)
        expect(g.day[row * 8 + col]).toBe(
          crt([col, row], [8, 12])?.residue ?? -1,
        );
  });
});
