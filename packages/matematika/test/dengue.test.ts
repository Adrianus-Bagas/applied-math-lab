import { describe, expect, it } from "vitest";
import {
  caseRounds,
  foggingRecoveryTime,
  incubationSurvival,
  mosquitoesAfterFogging,
  outbreakPeak,
  remainingLifespan,
  reproductionNumber,
  simulateDengue,
  totalCases,
  type DengueControl,
  type DengueParams,
  type DengueSetup,
} from "../src/index.js";

/** Angka ilustrasi musim hujan (R ≈ 2,4) dan kemarau (R ≈ 0,6) di mini-lab. */
const WET: DengueParams = {
  mosquitoesPerPerson: 2.2,
  bitesPerDay: 0.5,
  toHuman: 0.5,
  toMosquito: 0.5,
  survival: 0.9,
  incubationDays: 10,
  infectiousDays: 5,
};
const DRY: DengueParams = {
  ...WET,
  mosquitoesPerPerson: 1.1,
  survival: 0.865,
};
const SETUP: DengueSetup = {
  population: 100_000,
  initialInfectious: 10,
  humanIncubationDays: 5,
  days: 1095,
};

/** Total tertular di hari terakhir. */
function finalSize(params: DengueParams, control?: DengueControl): number {
  return simulateDengue(params, SETUP, control).cumulative[SETUP.days - 1]!;
}

// Nilai harapan 🧪 berasal dari hitung tangan Bagas (claude/U26-MINILAB-DBD.md §3).
describe("hitung tangan", () => {
  it("🧪 p = 0,8, n = 3: pⁿ = 0,512 dan pⁿ/(1 − p) = 2,56 (Bagas)", () => {
    expect(incubationSurvival(0.8, 3)).toBeCloseTo(0.512, 12);
    expect(incubationSurvival(0.8, 3) * remainingLifespan(0.8)).toBeCloseTo(
      2.56,
      12,
    );
  });

  it("🧪 m = 2, a = 0,5, b·c = 0,25, D = 4: R = 1,28 (Bagas)", () => {
    expect(
      reproductionNumber({
        mosquitoesPerPerson: 2,
        bitesPerDay: 0.5,
        toHuman: 0.5,
        toMosquito: 0.5,
        survival: 0.8,
        incubationDays: 3,
        infectiousDays: 4,
      }),
    ).toBeCloseTo(1.28, 12);
  });

  it("🧪 1.000 nyamuk, p = 0,9, fogging sekali 80%: 200, 280, 352, 416,8 (Bagas)", () => {
    const expected = [200, 280, 352, 416.8];
    // Kenop simulasi: 1.000 orang × 1 nyamuk per orang, tanpa kasus.
    const { mosquitoes } = simulateDengue(
      { ...WET, mosquitoesPerPerson: 1 },
      { ...SETUP, population: 1000, initialInfectious: 0, days: 4 },
      { fogging: { days: [0], killed: 0.8 } },
    );
    expected.forEach((n, t) => {
      expect(mosquitoesAfterFogging(1000, 0.9, 0.8, t)).toBeCloseTo(n, 9);
      expect(mosquitoes[t]).toBeCloseTo(n, 9);
    });
  });

  it("🧪 1.000 − 800·0,9ᵗ kembali ke 90% setelah ln(1/8)/ln(0,9) ≈ 19,7 hari (Bagas)", () => {
    expect(foggingRecoveryTime(0.9, 0.8, 0.9)).toBeCloseTo(19.7, 1);
    expect(mosquitoesAfterFogging(1000, 0.9, 0.8, 19)).toBeLessThan(900);
    expect(mosquitoesAfterFogging(1000, 0.9, 0.8, 20)).toBeGreaterThan(900);
  });
});

describe("angka reproduksi", () => {
  it("episode A1: 0,9¹⁰ ≈ 35%, 0,85¹⁰ ≈ 20%", () => {
    expect(incubationSurvival(0.9, 10)).toBeCloseTo(0.35, 2);
    expect(incubationSurvival(0.85, 10)).toBeCloseTo(0.2, 2);
  });

  it("episode A1: kemarau R ≈ 0,6, hujan R ≈ 2,4", () => {
    expect(reproductionNumber(DRY)).toBeCloseTo(0.6, 2);
    expect(reproductionNumber(WET)).toBeCloseTo(2.4, 2);
  });

  it("sisa umur = jumlah deret geometri 1 + p + p² + …", () => {
    let total = 0;
    for (let k = 0; k < 500; k++) total += 0.9 ** k;
    expect(remainingLifespan(0.9)).toBeCloseTo(total, 9);
  });

  it("sebanding dengan m dan dengan kuadrat a", () => {
    const r = reproductionNumber(WET);
    expect(
      reproductionNumber({ ...WET, mosquitoesPerPerson: 2.2 * 3 }),
    ).toBeCloseTo(3 * r, 9);
    expect(reproductionNumber({ ...WET, bitesPerDay: 0.25 })).toBeCloseTo(
      r / 4,
      9,
    );
  });

  it("cocok dengan simulasi: satu kasus di populasi sangat besar", () => {
    // Masa inkubasi orang 400 hari memisahkan generasi pertama dari generasi kedua.
    const run = simulateDengue(WET, {
      population: 1e12,
      initialInfectious: 1,
      humanIncubationDays: 400,
      days: 400,
    });
    // Kasus awal tersebar rata pada D hari masa menular: rata-rata sisa (D + 1)/2 hari dari D.
    const share = (WET.infectiousDays + 1) / (2 * WET.infectiousDays);
    expect((run.cumulative[399]! - 1) / share).toBeCloseTo(
      reproductionNumber(WET),
      2,
    );
  });
});

describe("putaran kasus", () => {
  it("episode A1: 100 kasus, putaran ke-5 → ±8 (R 0,6) dan ±8 ribu (R 2,4)", () => {
    expect(caseRounds(100, 0.6, 5)[5]).toBeCloseTo(7.776, 9);
    expect(caseRounds(100, 2.4, 5)[5]).toBeCloseTo(7962.624, 6);
  });

  it("episode A1: R 0,6 → total 250; R ≥ 1 → tak hingga", () => {
    expect(totalCases(100, 0.6)).toBeCloseTo(250, 9);
    expect(totalCases(100, 1)).toBe(Infinity);
    expect(totalCases(0, 2)).toBe(0);
  });
});

describe("nyamuk setelah fogging", () => {
  it("rumus tertutup sama dengan simulasi", () => {
    const { mosquitoes } = simulateDengue(WET, SETUP, {
      fogging: { days: [60], killed: 0.8 },
    });
    for (const t of [0, 1, 7, 30])
      expect(mosquitoes[60 + t]).toBeCloseTo(
        mosquitoesAfterFogging(220_000, 0.9, 0.8, t),
        4,
      );
  });

  it("waktu pulih adalah kebalikan rumus jumlah nyamuk", () => {
    const t = foggingRecoveryTime(0.85, 0.7, 0.95);
    expect(mosquitoesAfterFogging(1, 0.85, 0.7, t)).toBeCloseTo(0.95, 12);
    expect(foggingRecoveryTime(0.9, 0.05, 0.9)).toBe(0);
  });
});

describe("simulasi wabah", () => {
  const once = { fogging: { days: [60], killed: 0.8 } };
  const weekly = { fogging: { days: [60, 67, 74, 81], killed: 0.8 } };
  const psn40 = { sourceReduction: { start: 60, reduction: 0.4 } };
  const psn60 = { sourceReduction: { start: 60, reduction: 0.6 } };

  it("R < 1 padam, R > 1 mewabah", () => {
    expect(finalSize(DRY)).toBeLessThan(50);
    expect(finalSize(WET)).toBeGreaterThan(80_000);
  });

  it("cocok dengan skrip Python terpisah (rancangan U26 §2)", () => {
    const base = simulateDengue(WET, SETUP);
    // Skrip mencatat di akhir hari (275), modul di awal hari (276).
    expect(outbreakPeak(base).day).toBe(276);
    expect(Math.round(base.cumulative[1094]!)).toBe(85_585);
    expect(Math.round(finalSize(WET, once))).toBe(85_574);
    expect(Math.round(finalSize(WET, weekly))).toBe(85_569);
    expect(Math.round(finalSize(WET, psn40))).toBe(52_584);
    expect(Math.round(finalSize(WET, psn60))).toBe(1882);
  });

  it("fogging menunda puncak; setahun pertama kasusnya jauh lebih sedikit", () => {
    const base = simulateDengue(WET, SETUP);
    const fog = simulateDengue(WET, SETUP, weekly);
    expect(outbreakPeak(fog).day).toBeGreaterThan(outbreakPeak(base).day + 100);
    expect(fog.cumulative[364]!).toBeLessThan(base.cumulative[364]! / 5);
  });

  it("PSN tetap menurunkan jumlah nyamuk ke tingkat setimbang baru", () => {
    const { mosquitoes } = simulateDengue(WET, SETUP, psn40);
    expect(mosquitoes[1094]).toBeCloseTo(0.6 * 220_000, 3);
  });

  it("total tertular tidak pernah turun atau melebihi penduduk", () => {
    const { cumulative } = simulateDengue(
      { ...WET, mosquitoesPerPerson: 20 },
      SETUP,
    );
    cumulative.forEach((x, t) => {
      expect(x).toBeLessThanOrEqual(SETUP.population + 1e-6);
      if (t > 0) expect(x).toBeGreaterThanOrEqual(cumulative[t - 1]!);
    });
  });
});

describe("validasi", () => {
  it("menolak masukan tidak sah", () => {
    expect(() => reproductionNumber({ ...WET, survival: 1 })).toThrow();
    expect(() => reproductionNumber({ ...WET, toHuman: 1.2 })).toThrow();
    expect(() => reproductionNumber({ ...WET, incubationDays: 0 })).toThrow();
    expect(() => simulateDengue(WET, { ...SETUP, population: 5 })).toThrow();
    expect(() => caseRounds(-1, 2, 3)).toThrow();
    expect(() => foggingRecoveryTime(0.9, 0.8, 1)).toThrow();
  });
});
