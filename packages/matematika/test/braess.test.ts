import { describe, expect, it } from "vitest";
import {
  availableRoutes,
  equilibriumFlow,
  equilibriumTime,
  harmThreshold,
  nextMorning,
  playCommute,
  routeTimes,
  shortcutEffect,
  type BraessNetwork,
  type BraessRoute,
  type CommuteSetup,
  type PerRoute,
} from "../src/index.js";

/** Jaringan di halaman: T/100 menit dan 45 menit. */
const NETWORK: BraessNetwork = { carsPerMinute: 100, fixedMinutes: 45 };
/** Babak 1 di halaman: 3.999 pengemudi lain + pemain. */
const SETUP: CommuteSetup = {
  network: NETWORK,
  others: { viaA: 2799, viaB: 1200, shortcut: 0 },
  opensOn: 4,
  rate: 0.02,
};

/** Arus pagi ke-1 sampai ke-`days` tanpa pemain, jalan pintas tertutup. */
function closedFlows(rate: number, days: number): number[] {
  let flow: PerRoute = { viaA: 2800, viaB: 1200, shortcut: 0 };
  return Array.from({ length: days }, () => {
    flow = nextMorning(flow, routeTimes(NETWORK, flow), false, rate);
    return flow.viaA;
  });
}

// Nilai harapan 🧪 berasal dari hitung tangan Bagas (claude/U27-PERMAINAN-BRAESS.md §4).
describe("hitung tangan", () => {
  /** Ruas padat T/50 menit, ruas tetap 30 menit. */
  const network: BraessNetwork = { carsPerMinute: 50, fixedMinutes: 30 };

  it("🧪 1.200 mobil tanpa jalan pintas: 600 per rute, 42 menit (Bagas)", () => {
    expect(equilibriumFlow(network, 1200, false)).toEqual({
      viaA: 600,
      viaB: 600,
      shortcut: 0,
    });
    expect(equilibriumTime(network, 1200, false)).toBeCloseTo(42, 12);
  });

  it("🧪 semua lewat jalan pintas: 24 + 24 = 48 menit (Bagas)", () => {
    expect(equilibriumFlow(network, 1200, true).shortcut).toBe(1200);
    expect(equilibriumTime(network, 1200, true)).toBeCloseTo(48, 12);
  });

  it("🧪 satu pengemudi pindah ke S–A–E: 54 menit, jadi tidak mau pindah (Bagas)", () => {
    const times = routeTimes(network, { viaA: 1, viaB: 0, shortcut: 1199 });
    expect(times.viaA).toBeCloseTo(54, 12);
    expect(times.viaA).toBeGreaterThan(equilibriumTime(network, 1200, true));
  });

  it("🧪 jalan pintas merugikan bila T > 1.000 (Bagas)", () => {
    expect(harmThreshold(network)).toBeCloseTo(1000, 9);
    expect(shortcutEffect(network, 999)).toBe("helps");
    expect(shortcutEffect(network, 1000)).toBe("same");
    expect(shortcutEffect(network, 1001)).toBe("hurts");
  });
});

describe("keseimbangan", () => {
  it("4.000 mobil: 65 menit tanpa jalan pintas, 80 menit dengan jalan pintas", () => {
    expect(equilibriumFlow(NETWORK, 4000, false)).toEqual({
      viaA: 2000,
      viaB: 2000,
      shortcut: 0,
    });
    expect(equilibriumTime(NETWORK, 4000, false)).toBeCloseTo(65, 12);
    expect(equilibriumTime(NETWORK, 4000, true)).toBeCloseTo(80, 12);
  });

  it("babak 2: 2.000 membantu, 6.000 merugikan, 10.000 tidak berpengaruh", () => {
    const cases = [
      [2000, 55, 40, "helps"],
      [6000, 75, 90, "hurts"],
      [10_000, 95, 95, "same"],
    ] as const;
    for (const [cars, closed, open, effect] of cases) {
      expect(equilibriumTime(NETWORK, cars, false)).toBeCloseTo(closed, 12);
      expect(equilibriumTime(NETWORK, cars, true)).toBeCloseTo(open, 12);
      expect(shortcutEffect(NETWORK, cars)).toBe(effect);
    }
  });

  it("tidak ada yang lebih cepat bila pindah sendirian (Nash)", () => {
    for (const open of [false, true])
      for (let cars = 100; cars <= 12_000; cars += 100) {
        const flow = equilibriumFlow(NETWORK, cars, open);
        const now = routeTimes(NETWORK, flow);
        for (const from of availableRoutes(open)) {
          if (flow[from] < 1) continue;
          for (const to of availableRoutes(open)) {
            if (to === from) continue;
            const moved = { ...flow };
            moved[from] -= 1;
            moved[to] += 1;
            expect(routeTimes(NETWORK, moved)[to]).toBeGreaterThanOrEqual(
              now[from] - 1e-9,
            );
          }
        }
      }
  });

  it("batas 3.000 dan 9.000", () => {
    expect(harmThreshold(NETWORK)).toBeCloseTo(3000, 9);
    expect(shortcutEffect(NETWORK, 2900)).toBe("helps");
    expect(shortcutEffect(NETWORK, 3000)).toBe("same");
    expect(shortcutEffect(NETWORK, 3100)).toBe("hurts");
    expect(shortcutEffect(NETWORK, 8900)).toBe("hurts");
    expect(shortcutEffect(NETWORK, 9000)).toBe("same");
  });

  it("babak 3: bagi dua pada 1.000–8.000 kelipatan 100 selesai ≤ 7 percobaan", () => {
    for (let target = 10; target <= 80; target++) {
      let low = 10;
      let high = 80;
      let tries = 0;
      for (;;) {
        const middle = Math.floor((low + high) / 2);
        tries++;
        if (middle === target) break;
        if (middle < target) low = middle + 1;
        else high = middle - 1;
      }
      expect(tries).toBeLessThanOrEqual(7);
    }
  });
});

describe("pengemudi lain", () => {
  it("2% per menit: setimbang dalam ±4 pagi", () => {
    expect(Math.abs(closedFlows(0.02, 4)[3]! - 2000)).toBeLessThan(5);
  });

  it("5% per menit: berayun penuh 0 ↔ 4.000", () => {
    expect(closedFlows(0.05, 12).slice(-2).sort()).toEqual([0, 4000]);
  });

  it("jumlah mobil tetap dan tidak ada rute negatif", () => {
    let flow: PerRoute = { viaA: 2800, viaB: 1200, shortcut: 0 };
    for (let day = 0; day < 40; day++) {
      flow = nextMorning(flow, routeTimes(NETWORK, flow), true, 0.02);
      expect(flow.viaA + flow.viaB + flow.shortcut).toBe(4000);
      expect(Math.min(...Object.values(flow))).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("babak 1", () => {
  const always: BraessRoute[] = [
    ...Array<BraessRoute>(4).fill("viaA"),
    ...Array<BraessRoute>(8).fill("shortcut"),
  ];

  it("jalan pintas selalu tercepat, tetapi makin lama tiap pagi", () => {
    const open = playCommute(SETUP, always).slice(4);
    expect(open[0]!.minutes).toBeCloseTo(40, 0);
    open.forEach((m, i) => {
      expect(m.minutes).toBe(m.fastest);
      if (i > 0) expect(m.minutes).toBeGreaterThan(open[i - 1]!.minutes);
    });
    // Lebih lama dari 65 menit, waktu setimbang sebelum jalan pintas dibuka.
    expect(open[7]!.minutes).toBeGreaterThan(74);
  });

  it("jalan pintas tetap tercepat apa pun pilihan pemain", () => {
    for (const route of ["viaA", "viaB"] as const)
      for (const m of playCommute(SETUP, Array(12).fill(route)).slice(4))
        expect(m.times.shortcut).toBe(m.fastest);
  });

  it("pemain termasuk 4.000 mobil", () => {
    for (const { flow } of playCommute(SETUP, always))
      expect(flow.viaA + flow.viaB + flow.shortcut).toBe(4000);
  });
});

describe("validasi", () => {
  it("menolak masukan tidak sah", () => {
    expect(() => equilibriumTime(NETWORK, -1, true)).toThrow();
    expect(() => harmThreshold({ ...NETWORK, carsPerMinute: 0 })).toThrow();
    expect(() => playCommute(SETUP, ["shortcut"])).toThrow();
    expect(() => playCommute({ ...SETUP, rate: -1 }, ["viaA"])).toThrow();
  });
});
