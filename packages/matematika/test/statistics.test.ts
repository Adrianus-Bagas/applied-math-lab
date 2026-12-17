import { describe, expect, it } from "vitest";
import { meanVariance } from "../src/index.js";

describe("meanVariance", () => {
  it("cocok dengan hitung tangan", () => {
    // x = 1, 2, 3, 4: m = 2,5; S = 2,25 + 0,25 + 0,25 + 2,25 = 5.
    expect(meanVariance([1, 2, 3, 4])).toEqual({ rata: 2.5, variansi: 1.25 });
    expect(meanVariance([1, 2, 3, 4], 1)?.variansi).toBeCloseTo(5 / 3, 15);
  });

  it("tidak terdefinisi bila n ≤ ddof", () => {
    expect(meanVariance([])).toBeUndefined();
    expect(meanVariance([7], 1)).toBeUndefined();
    expect(meanVariance([7])).toEqual({ rata: 7, variansi: 0 });
  });

  it("bertahan terhadap pembatalan saat data digeser 1e9", () => {
    // Var(x + c) = Var(x) = 5/3 untuk pembagi n − 1.
    const c = 1e9;
    const xs = [1 + c, 2 + c, 3 + c, 4 + c];
    const v = meanVariance(xs, 1)!.variansi;
    // δ bisa meleset ~ulp(1e9) ≈ 1,2e-7; S punya 4 suku dengan |δ| ≤ 3 → ≤ 4·3·2·1,2e-7 ≈ 3e-6.
    expect(Math.abs(v - 5 / 3)).toBeLessThan(3e-6);
    // Rumus naif Σx² − n·m² pada data yang sama meleset jauh lebih besar.
    const jumlah = xs.reduce((a, x) => a + x, 0);
    const kuadrat = xs.reduce((a, x) => a + x * x, 0);
    const naif = (kuadrat - jumlah ** 2 / 4) / 3;
    expect(Math.abs(naif - 5 / 3)).toBeGreaterThan(0.1);
  });
});
