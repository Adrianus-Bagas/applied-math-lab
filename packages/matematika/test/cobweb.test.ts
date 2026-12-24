import { describe, expect, it } from "vitest";
import {
  demandElasticity,
  driedShareNeeded,
  groupsNeeded,
  informedShareNeeded,
  marketThrough,
  normalPoint,
  priceAfter,
  settledSince,
  simulateCobweb,
  swingRatio,
  swingTrend,
  type CobwebDampers,
  type CobwebMarket,
  type CobwebSetup,
  type MarketPoint,
} from "../src/index.js";

/** Pasar di halaman: panen normal 100 ton, harga normal Rp40 ribu, d = 1,1. */
const NORMAL: MarketPoint = { quantity: 100, price: 40 };
/** Contoh melebar (b·d = 1,265) dan mereda (b·d = 0,77). */
const GROWING = marketThrough(NORMAL, 1.15, 1.1);
const CALMING = marketThrough(NORMAL, 0.7, 1.1);
const SETUP: CobwebSetup = { shortage: 10, seasons: 12, floorPrice: 10 };

/** Harga tiap musim, dari musim 0. */
function prices(
  market: CobwebMarket,
  dampers?: CobwebDampers,
  setup: CobwebSetup = SETUP,
): number[] {
  return simulateCobweb(market, setup, dampers).map((s) => s.price);
}

/** Ayunan terbesar di 20 musim terakhir dibagi ayunan terbesar di 20 musim pertama. */
function growth(ratio: number, dampers: CobwebDampers): number {
  // b = ratio, d = 1. Gangguan sangat kecil, jadi harga tidak pernah menyentuh batas bawah.
  const run = prices(marketThrough(NORMAL, ratio, 1), dampers, {
    shortage: 1e-6,
    seasons: 3000,
    floorPrice: 0,
  });
  const swing = (part: number[]) =>
    Math.max(...part.map((p) => Math.abs(p - NORMAL.price)));
  return swing(run.slice(-20)) / swing(run.slice(0, 20));
}

// Nilai harapan 🧪 dari hitung tangan Bagas, 24 Des 2026 (claude/U28-MINILAB-CABAI.md §4).
describe("hitung tangan", () => {
  /** Pasar latihan: P = 140 − 2·Q dan Qₜ = 40 + 0,25·Pₜ₋₁. */
  const practice: CobwebMarket = {
    demandIntercept: 140,
    demandSlope: 2,
    baseSupply: 40,
    supplyResponse: 0.25,
  };
  /** Petani lebih peka: Qₜ = 10 + Pₜ₋₁. */
  const keen: CobwebMarket = { ...practice, baseSupply: 10, supplyResponse: 1 };
  /** Hujan membuat panen 42 ton, 8 ton di bawah normal. */
  const rain: CobwebSetup = { shortage: 8, seasons: 3, floorPrice: 10 };

  /** Pasangan [panen, harga] tiap musim, dari musim 0. */
  const table = (
    market: CobwebMarket,
    setup: CobwebSetup,
    dampers?: CobwebDampers,
  ) => simulateCobweb(market, setup, dampers).map((s) => [s.harvest, s.price]);

  it("🧪 soal 1: normal 50 ton dan 40 ribu; panen −16%, harga +40%", () => {
    expect(normalPoint(practice)).toEqual({ quantity: 50, price: 40 });
    expect(normalPoint(keen)).toEqual({ quantity: 50, price: 40 });
    expect(table(practice, rain)[0]).toEqual([42, 56]);
    expect(demandElasticity(practice)).toBeCloseTo(0.16 / 0.4, 12);
  });

  it("🧪 soal 2: tiga musim berikutnya 54, 48, 51 ton", () => {
    expect(table(practice, rain).slice(1)).toEqual([
      [54, 32],
      [48, 44],
      [51, 38],
    ]);
  });

  it("🧪 soal 3: Pₜ = 40 + 16·(−0,5)ᵗ, dan ayunan tetap bila d = 0,5", () => {
    [16, -8, 4, -2].forEach((swing, t) =>
      expect(priceAfter(practice, 56, t)).toBe(40 + swing),
    );
    const steady = marketThrough({ quantity: 50, price: 40 }, 2, 0.5);
    expect(swingTrend(swingRatio(steady))).toBe("steady");
    expect(prices(steady, undefined, rain)).toEqual([56, 24, 56, 24]);
  });

  it("🧪 soal 4a: harga hitungan 8 berhenti di 10, 1 ton tidak dipetik", () => {
    expect(swingTrend(swingRatio(keen))).toBe("grows");
    expect(simulateCobweb(keen, rain)[1]).toEqual({
      harvest: 66,
      dried: 0,
      unpicked: 1,
      price: 10,
    });
  });

  it("🧪 soal 4b: dua kelompok bergiliran, musim 3 kembali ke musim 0", () => {
    expect(table(keen, { ...rain, seasons: 4 }, { groups: 2 })).toEqual([
      [42, 56],
      [58, 24],
      [50, 40],
      [42, 56],
      [58, 24],
    ]);
  });
});

describe("episode A2", () => {
  /** Gambar di episode memakai P = a − b·Q dan P = s·Q, jadi c = 0 dan d = 1/s. */
  const fromEpisode = (a: number, b: number, s: number): CobwebMarket => ({
    demandIntercept: a,
    demandSlope: b,
    baseSupply: 0,
    supplyResponse: 1 / s,
  });

  it("S6: jaring kiri mereda, jaring kanan melebar", () => {
    const left = swingRatio(fromEpisode(10, 0.7, 0.9));
    const right = swingRatio(fromEpisode(10, 1.15, 0.9));
    expect(left).toBeCloseTo(7 / 9, 12);
    expect(right).toBeCloseTo(23 / 18, 12);
    expect(swingTrend(left)).toBe("calms");
    expect(swingTrend(right)).toBe("grows");
    // Contoh di halaman menirunya.
    expect(Math.abs(swingRatio(CALMING) - left)).toBeLessThan(0.02);
    expect(Math.abs(swingRatio(GROWING) - right)).toBeLessThan(0.02);
  });

  it("S5: jaring dari harga 6 sama dengan P ← 10 − P/0,9", () => {
    const market = fromEpisode(10, 1, 0.9);
    const { quantity } = normalPoint(market);
    // Harga 6 berarti panen 4.
    const run = prices(market, undefined, {
      shortage: quantity - 4,
      seasons: 5,
      floorPrice: 0,
    });
    let expected = 6;
    for (const price of run) {
      expect(price).toBeCloseTo(expected, 9);
      expected = 10 - expected / 0.9;
    }
  });
});

describe("dua garis", () => {
  it("berpotongan di titik normal untuk semua kenop di halaman", () => {
    for (let b = 0.2; b < 1.61; b += 0.05)
      for (let d = 0.2; d < 1.61; d += 0.05) {
        const { quantity, price } = normalPoint(marketThrough(NORMAL, b, d));
        expect(quantity).toBeCloseTo(100, 9);
        expect(price).toBeCloseTo(40, 9);
      }
  });

  it("lonjakan = b × kekurangan, dan elastisitas = persen panen ÷ persen harga", () => {
    const [start] = simulateCobweb(GROWING, SETUP);
    expect(start!.price).toBeCloseTo(40 + 1.15 * 10, 9);
    const priceRise = (start!.price - 40) / 40;
    expect(demandElasticity(GROWING)).toBeCloseTo(0.1 / priceRise, 9);
  });
});

describe("jaring laba-laba", () => {
  it("simulasi sama dengan barisan geometri selama harga di atas ongkos petik", () => {
    const calming = prices(CALMING);
    calming.forEach((p, t) =>
      expect(p).toBeCloseTo(priceAfter(CALMING, calming[0]!, t), 9),
    );
    // Contoh melebar menyentuh ongkos petik di musim ke-5.
    const growing = prices(GROWING);
    for (let t = 0; t < 5; t++)
      expect(growing[t]).toBeCloseTo(priceAfter(GROWING, growing[0]!, t), 9);
    expect(priceAfter(GROWING, growing[0]!, 5)).toBeLessThan(10);
    expect(growing[5]).toBe(10);
  });

  it("b·d = 1 berayun tetap", () => {
    const run = prices(marketThrough(NORMAL, 0.8, 1.25));
    expect(swingTrend(0.8 * 1.25)).toBe("steady");
    run.forEach((p, t) => expect(p).toBeCloseTo(t % 2 === 0 ? 48 : 32, 9));
  });

  it("ayunan yang melebar berakhir di antara ongkos petik dan P* + b·d(P* − m)", () => {
    for (const [b, d] of [
      [1.15, 1.1],
      [1.05, 1],
      [1.6, 1.6],
    ] as const) {
      const run = prices(marketThrough(NORMAL, b, d), undefined, {
        ...SETUP,
        seasons: 400,
      });
      const [low, high] = run.slice(-2).sort((x, y) => x - y);
      expect(low).toBeCloseTo(10, 9);
      expect(high).toBeCloseTo(40 + b * d * 30, 9);
    }
  });

  it("harga tidak pernah di bawah ongkos petik, dan sisanya tidak dipetik", () => {
    const run = simulateCobweb(marketThrough(NORMAL, 1.6, 1.6), SETUP);
    expect(run.some((s) => s.unpicked > 0)).toBe(true);
    for (const { harvest, dried, unpicked, price } of run) {
      expect(price).toBeGreaterThanOrEqual(10);
      expect(unpicked).toBeGreaterThanOrEqual(0);
      // Cabai yang terjual tepat menghasilkan harga pasar: P = a − b·Q.
      expect(200 - 1.6 * (harvest - dried - unpicked)).toBeCloseTo(price, 9);
    }
  });
});

describe("peredam", () => {
  it("cocok dengan skrip Python terpisah (rancangan U28 §3)", () => {
    // Harga terendah dan tertinggi di musim 9–12, lalu musim mulai tenang (±10%).
    const cases: [CobwebDampers, number, number, number | null][] = [
      [{}, 10, 77.95, null],
      [{ informedShare: 0.3 }, 36.15, 43.41, 9],
      [{ groups: 2 }, 39.01, 41.3, 4],
      [{ driedShare: 0.3 }, 22.04, 62.72, null],
      [{ driedShare: 0.5 }, 37.02, 43.77, 9],
    ];
    for (const [dampers, low, high, settled] of cases) {
      const run = prices(GROWING, dampers);
      expect(Math.min(...run.slice(9))).toBeCloseTo(low, 2);
      expect(Math.max(...run.slice(9))).toBeCloseTo(high, 2);
      expect(settledSince(run, 40, 0.1)).toBe(settled);
    }
  });

  it("bergiliran sama dengan n kelompok yang memegang rencananya sendiri", () => {
    // Pembanding: tiap kelompok menanam 1/n bagian dan hanya mengubahnya saat gilirannya.
    for (const n of [2, 3, 4]) {
      const plans = Array<number>(n).fill((56 + 1.1 * 40) / n);
      const expected = [51.5];
      for (let t = 1; t <= 12; t++) {
        plans[t % n] = (56 + 1.1 * expected[t - 1]!) / n;
        const harvest = plans.reduce((s, q) => s + q, 0);
        expected.push(Math.max(10, 155 - 1.15 * harvest));
      }
      prices(GROWING, { groups: n }).forEach((p, t) =>
        expect(p).toBeCloseTo(expected[t]!, 9),
      );
    }
  });

  it("pengeringan hanya bekerja di musim melimpah", () => {
    for (const { harvest, dried } of simulateCobweb(GROWING, SETUP, {
      driedShare: 0.3,
    }))
      expect(dried).toBeCloseTo(harvest > 100 ? 0.3 * (harvest - 100) : 0, 9);
  });

  it("ambang informasi 1 − 1/(b·d) dan pengeringan 1 − 1/(b·d)²", () => {
    for (const ratio of [1.1, 1.265, 2]) {
      const informed = informedShareNeeded(ratio);
      expect(growth(ratio, { informedShare: informed + 0.01 })).toBeLessThan(1);
      expect(growth(ratio, { informedShare: informed - 0.01 })).toBeGreaterThan(
        1,
      );
      const dried = driedShareNeeded(ratio);
      expect(growth(ratio, { driedShare: dried + 0.01 })).toBeLessThan(1);
      expect(growth(ratio, { driedShare: dried - 0.01 })).toBeGreaterThan(1);
    }
    expect(informedShareNeeded(0.77)).toBe(0);
    expect(driedShareNeeded(0.77)).toBe(0);
  });

  it("bergiliran mereda tepat bila b·d < banyak kelompok", () => {
    for (const n of [1, 2, 3, 4]) {
      expect(growth(0.99 * n, { groups: n })).toBeLessThan(1);
      expect(growth(1.01 * n, { groups: n })).toBeGreaterThan(1);
    }
    expect([0.77, 1, 1.265, 2, 2.56].map(groupsNeeded)).toEqual([
      1, 2, 2, 3, 3,
    ]);
  });

  it("tepat di batas b·d = n, ayunan berulang tiap n + 1 musim", () => {
    // Simpangan baru = −(jumlah n simpangan terakhir), jadi n + 1 simpangan berurutan berjumlah nol.
    for (const n of [1, 2, 3, 4]) {
      const run = prices(
        marketThrough(NORMAL, n, 1),
        { groups: n },
        { shortage: 5, seasons: 30, floorPrice: 0 },
      );
      for (let t = n + 1; t < run.length; t++)
        expect(run[t]).toBeCloseTo(run[t - n - 1]!, 9);
    }
  });
});

describe("musim mulai tenang", () => {
  it("dihitung sejak harga terakhir yang keluar batas", () => {
    expect(settledSince([50, 38, 45, 41, 39], 40, 0.1)).toBe(3);
    expect(settledSince([41, 39], 40, 0.1)).toBe(0);
    expect(settledSince([41, 50], 40, 0.1)).toBeNull();
  });
});

describe("validasi", () => {
  it("menolak masukan tidak sah", () => {
    expect(() => marketThrough(NORMAL, 0, 1)).toThrow();
    // d terlalu besar membuat pasokan dasar negatif.
    expect(() => marketThrough(NORMAL, 1, 3)).toThrow();
    expect(() => prices(GROWING, { groups: 0 })).toThrow();
    expect(() => prices(GROWING, { informedShare: 1.2 })).toThrow();
    expect(() => prices(GROWING, { driedShare: -0.1 })).toThrow();
    expect(() =>
      simulateCobweb(GROWING, { ...SETUP, shortage: 101 }),
    ).toThrow();
    expect(() =>
      simulateCobweb(GROWING, { ...SETUP, floorPrice: 41 }),
    ).toThrow();
    expect(() => priceAfter(GROWING, 50, 1.5)).toThrow();
    expect(() => settledSince([40], 40, 0)).toThrow();
  });
});
