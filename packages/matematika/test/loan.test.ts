import { describe, expect, it } from "vitest";
import {
  annuityPayment,
  annuityPaymentDerivative,
  annuitySchedule,
  bisection,
  compoundBalance,
  doublingTime,
  equivalentEffectiveRate,
  flatPayment,
  flatSchedule,
  loanSummary,
  newton,
  ruleOf72,
  simpleInterestBalance,
} from "../src/index.js";

describe("bunga flat", () => {
  it("🧪 Rp2 jt, flat 1,5%, 10 bulan: cicilan 230 rb, total 2,3 jt (Bagas)", () => {
    const s = loanSummary("flat", 2_000_000, 0.015, 10);
    expect(s.payment).toBeCloseTo(230_000, 6);
    expect(s.total).toBeCloseTo(2_300_000, 6);
    expect(s.schedule[0]!.interest).toBeCloseTo(30_000, 6);
  });

  it("episode A5: flat 2%, 6 jt, 12 bulan → 620 rb, total 7,44 jt; bulan 12 bunga 24% dari sisa", () => {
    const s = loanSummary("flat", 6_000_000, 0.02, 12);
    expect(s.payment).toBeCloseTo(620_000, 6);
    expect(s.total).toBeCloseTo(7_440_000, 6);
    const akhir = s.schedule[11]!;
    expect(akhir.balanceStart).toBeCloseTo(500_000, 6);
    expect(akhir.interest / akhir.balanceStart).toBeCloseTo(0.24, 12);
    expect(akhir.balanceEnd).toBeCloseTo(0, 6);
  });
});

describe("anuitas (bunga efektif)", () => {
  it("🧪 Rp1 jt, efektif 10%, 2 bulan: cicilan 576.190,48 dan jadwalnya (Bagas)", () => {
    const [b1, b2] = annuitySchedule(1_000_000, 0.1, 2);
    expect(b1!.payment).toBeCloseTo(576_190.48, 2);
    expect(b1!.interest).toBeCloseTo(100_000, 6);
    expect(b1!.principalPart).toBeCloseTo(476_190.48, 2);
    expect(b1!.balanceEnd).toBeCloseTo(523_809.52, 2);
    expect(b2!.interest).toBeCloseTo(52_380.95, 2);
    expect(b2!.principalPart).toBeCloseTo(523_809.52, 2);
    expect(b2!.balanceEnd).toBeCloseTo(0, 6);
  });

  it("episode A5: efektif 3%, 6 jt, 12 bulan → 602.773, total 7.233.270; bunga bulan 6 ±113 rb, bulan 12 ±18 rb", () => {
    const s = loanSummary("efektif", 6_000_000, 0.03, 12);
    expect(s.payment).toBeCloseTo(602_772.51, 2);
    expect(Math.round(s.total)).toBe(7_233_270);
    expect(s.schedule[0]!.principalPart).toBeCloseTo(422_772.51, 2);
    expect(Math.round(s.schedule[5]!.interest / 1000)).toBe(113);
    expect(Math.round(s.schedule[11]!.interest / 1000)).toBe(18);
  });

  it("jumlah pokok = pinjaman, sisa akhir 0, cicilan = nilai sekarang", () => {
    for (const [P, r, n] of [
      [6_000_000, 0.03, 12],
      [25_000_000, 0.009, 60],
      [1_000_000, 0, 5],
      [3_000_000, 0.5, 3],
    ] as const) {
      const rows = annuitySchedule(P, r, n);
      const pokok = rows.reduce((s, x) => s + x.principalPart, 0);
      expect(pokok).toBeCloseTo(P, 4);
      expect(rows[n - 1]!.balanceEnd).toBeCloseTo(0, 4);
      const A = annuityPayment(P, r, n);
      let pv = 0;
      for (let k = 1; k <= n; k++) pv += A / (1 + r) ** k;
      expect(pv).toBeCloseTo(P, 4);
    }
  });

  it("r = 0: cicilan = P/n; r sangat kecil mendekati P/n", () => {
    expect(annuityPayment(1_200_000, 0, 12)).toBe(100_000);
    expect(annuityPayment(1_200_000, 1e-12, 12)).toBeCloseTo(100_000, 3);
  });

  it("turunan cocok dengan beda hingga", () => {
    for (const r of [0, 0.001, 0.03, 0.2]) {
      const h = 1e-7;
      const kanan = annuityPayment(6_000_000, r + h, 12);
      const kiri = annuityPayment(6_000_000, Math.max(r - h, 0), 12);
      const beda = (kanan - kiri) / (r === 0 ? h : 2 * h);
      expect(annuityPaymentDerivative(6_000_000, r, 12) / beda).toBeCloseTo(
        1,
        4,
      );
    }
  });

  it("efektif r selalu lebih murah dari flat r (n > 1)", () => {
    expect(annuityPayment(6_000_000, 0.02, 12)).toBeLessThan(
      flatPayment(6_000_000, 0.02, 12),
    );
  });
});

describe("flat → efektif setara", () => {
  const P = 6_000_000;
  const target = flatPayment(P, 0.02, 12);
  const g = (r: number) => annuityPayment(P, r, 12) - target;

  it("🧪 bagi dua di [3%, 4%]: 3,5% terlalu besar, 3,25% dan 3,375% terlalu kecil (Bagas)", () => {
    const { steps } = bisection(g, 0.03, 0.04, {
      tolerance: 1e-9,
      maxIterations: 3,
    });
    expect(steps.map((s) => s.mid)).toEqual([0.035, 0.0325, 0.03375]);
    expect(steps.map((s) => Math.round(s.fMid + target))).toEqual([
      620_904, 611_803, 616_345,
    ]);
    expect(steps.map((s) => (s.fMid > 0 ? "besar" : "kecil"))).toEqual([
      "besar",
      "kecil",
      "kecil",
    ]);
  });

  it("episode A5: flat 2% (12 bulan) setara efektif 3,48%; bagi dua dan Newton sepakat", () => {
    const hasil = equivalentEffectiveRate(P, 0.02, 12, {
      tolerance: 1e-10,
      maxIterations: 100,
    });
    expect(hasil.bisection.converged).toBe(true);
    expect(hasil.newton.converged).toBe(true);
    expect(hasil.bisection.root).toBeCloseTo(0.0347526, 6);
    expect(hasil.newton.root).toBeCloseTo(hasil.bisection.root, 9);
    // Newton jauh lebih sedikit iterasi daripada bagi dua.
    expect(hasil.newton.steps.length).toBeLessThanOrEqual(6);
    expect(hasil.bisection.steps.length).toBeGreaterThan(20);
  });

  it("tidak bergantung pada besar pinjaman; rasio efektif/flat 12 bulan ±1,7", () => {
    const opsi = { tolerance: 1e-12, maxIterations: 200 };
    const a = equivalentEffectiveRate(1, 0.02, 12, opsi).newton.root;
    const b = equivalentEffectiveRate(50_000_000, 0.02, 12, opsi).newton.root;
    expect(a).toBeCloseTo(b, 10);
    for (const f of [0.01, 0.02, 0.03]) {
      const r = equivalentEffectiveRate(1, f, 12, opsi).bisection.root;
      expect(r / f).toBeGreaterThan(1.68);
      expect(r / f).toBeLessThan(1.8);
    }
  });

  it("flat 0% setara efektif 0%", () => {
    const hasil = equivalentEffectiveRate(P, 0, 12, {
      tolerance: 1e-9,
      maxIterations: 50,
    });
    expect(hasil.bisection.root).toBe(0);
    expect(hasil.newton.root).toBe(0);
  });
});

describe("bagi dua dan Newton umum", () => {
  it("akar 2: lebar selang (b − a)/2ᵏ", () => {
    const { root, steps } = bisection((x) => x * x - 2, 1, 2, {
      tolerance: 1e-6,
      maxIterations: 100,
    });
    expect(root).toBeCloseTo(Math.SQRT2, 6);
    steps.forEach((s, k) => expect(s.b - s.a).toBeCloseTo(1 / 2 ** k, 12));
  });

  it("selang yang tidak mengapit akar ditolak", () => {
    expect(() =>
      bisection((x) => x * x + 1, -1, 1, {
        tolerance: 1e-6,
        maxIterations: 10,
      }),
    ).toThrow();
  });

  it("Newton berhenti bila f′ = 0", () => {
    const hasil = newton(
      (x) => x * x + 1,
      (x) => 2 * x,
      0,
      { tolerance: 1e-9, maxIterations: 10 },
    );
    expect(hasil.converged).toBe(false);
  });
});

describe("bunga sederhana vs majemuk", () => {
  it("episode A5: 1 jt, 3%, 24 bulan → sederhana 1,72 jt, majemuk 2.032.794", () => {
    expect(simpleInterestBalance(1_000_000, 0.03, 24)).toBeCloseTo(
      1_720_000,
      6,
    );
    expect(Math.round(compoundBalance(1_000_000, 0.03, 24))).toBe(2_032_794);
  });

  it("🧪 bunga 6%: aturan 72 → 12 periode, tepat 11,90 (Bagas)", () => {
    expect(ruleOf72(0.06)).toBeCloseTo(12, 12);
    expect(doublingTime(0.06)).toBeCloseTo(11.8957, 4);
  });

  it("episode A5: 3% → aturan 72 = 24 bulan, tepat 23,4", () => {
    expect(ruleOf72(0.03)).toBeCloseTo(24, 12);
    expect(doublingTime(0.03)).toBeCloseTo(23.45, 2);
  });
});

describe("validasi", () => {
  it("menolak masukan tidak sah", () => {
    expect(() => annuityPayment(-1, 0.03, 12)).toThrow();
    expect(() => annuityPayment(1, -0.01, 12)).toThrow();
    expect(() => annuityPayment(1, 0.03, 0)).toThrow();
    expect(() => flatSchedule(1, 0.03, 1.5)).toThrow();
    expect(() => doublingTime(0)).toThrow();
  });
});
