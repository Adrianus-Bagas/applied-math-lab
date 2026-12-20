import { describe, expect, it } from "vitest";
import {
  createRandom,
  createRoad,
  criticalDensity,
  deterministicFlow,
  fundamentalDiagram,
  gapsAhead,
  randomRoad,
  roadRow,
  roadStats,
  simulateNaSch,
  stepNaSch,
  toKmPerHour,
  toVehiclesPerHour,
  toVehiclesPerKm,
  trafficFlow,
  uniformRoad,
  type Road,
} from "../src/index.js";

/** Pasangan (posisi, kecepatan) tiap mobil, urut nomor mobil. */
const cars = (road: Road) =>
  Array.from(road.positions, (x, i) => [x, road.speeds[i]!]);

describe("stepNaSch", () => {
  it("🧪 L = 10, vmax = 2, p = 0, mobil diam di sel 0, 1, 2: tiga langkah (Bagas)", () => {
    const road = createRoad(
      { length: 10, vmax: 2, brakeProbability: 0 },
      [0, 1, 2],
    );
    // Pembaruan serentak + percepatan +1 per langkah: mobil depan berangkat dulu,
    // mobil di belakangnya satu langkah kemudian.
    stepNaSch(road);
    expect(cars(road)).toEqual([
      [0, 0],
      [1, 0],
      [3, 1],
    ]);
    stepNaSch(road);
    expect(cars(road)).toEqual([
      [0, 0],
      [2, 1],
      [5, 2],
    ]);
    stepNaSch(road);
    expect(cars(road)).toEqual([
      [1, 1],
      [4, 2],
      [7, 2],
    ]);
  });

  it("jarak dihitung memutar lingkaran", () => {
    const road = createRoad(
      { length: 10, vmax: 2, brakeProbability: 0 },
      [0, 1, 2],
    );
    expect(Array.from(gapsAhead(road))).toEqual([0, 0, 7]);
    const sendiri = createRoad(
      { length: 10, vmax: 2, brakeProbability: 0 },
      [4],
    );
    expect(Array.from(gapsAhead(sendiri))).toEqual([9]);
  });

  it("tidak pernah menabrak atau menyalip, banyak mobil tetap", () => {
    const acak = createRandom(7);
    const road = randomRoad(
      { length: 200, vmax: 5, brakeProbability: 0.3 },
      0.35,
      acak,
    );
    const n = road.positions.length;
    for (let t = 0; t < 500; t++) {
      const sebelum = Array.from(road.positions);
      const gaps = gapsAhead(road);
      stepNaSch(road, acak);
      expect(new Set(road.positions).size).toBe(n);
      for (let i = 0; i < n; i++) {
        // maju tidak lebih jauh dari jarak ke mobil depan di awal langkah
        expect(road.speeds[i]!).toBeLessThanOrEqual(gaps[i]!);
        expect((sebelum[i]! + road.speeds[i]!) % 200).toBe(road.positions[i]);
      }
    }
  });

  it("p = 1, vmax = 1: semua mobil selalu diam", () => {
    const acak = createRandom(1);
    const road = randomRoad(
      { length: 50, vmax: 1, brakeProbability: 1 },
      0.2,
      acak,
    );
    for (let t = 0; t < 20; t++) expect(stepNaSch(road, acak)).toBe(0);
  });

  it("p > 0 tanpa sumber acak ditolak", () => {
    const road = createRoad(
      { length: 10, vmax: 2, brakeProbability: 0.1 },
      [0],
    );
    expect(() => stepNaSch(road)).toThrow();
  });

  it("seed sama → diagram ruang–waktu sama", () => {
    const params = { length: 100, vmax: 5, brakeProbability: 0.25 };
    const jalan = (seed: number) => {
      const acak = createRandom(seed);
      return simulateNaSch(randomRoad(params, 0.3, acak), 60, acak);
    };
    expect(jalan(3)).toEqual(jalan(3));
    expect(jalan(3)).not.toEqual(jalan(4));
  });
});

describe("createRoad", () => {
  it("menolak masukan yang tidak sah", () => {
    const params = { length: 10, vmax: 2, brakeProbability: 0 };
    expect(() => createRoad(params, [3, 3])).toThrow();
    expect(() => createRoad(params, [10])).toThrow();
    expect(() => createRoad(params, [1], [3])).toThrow();
    expect(() =>
      createRoad({ ...params, brakeProbability: 1.5 }, [1]),
    ).toThrow();
  });

  it("mobil dinomori urut posisi", () => {
    const road = createRoad(
      { length: 10, vmax: 2, brakeProbability: 0 },
      [7, 2, 5],
      [1, 0, 2],
    );
    expect(cars(road)).toEqual([
      [2, 0],
      [5, 2],
      [7, 1],
    ]);
    expect(Array.from(roadRow(road))).toEqual([
      -1, -1, 0, -1, -1, 2, -1, 1, -1, -1,
    ]);
  });
});

describe("arus dan kepadatan kritis", () => {
  it("🧪 vmax = 5: ρc = 1/6, J puncak = 5/6; J(0,1) = J(0,5) = 0,5 (Bagas)", () => {
    expect(criticalDensity(5)).toBeCloseTo(1 / 6, 12);
    expect(deterministicFlow(1 / 6, 5)).toBeCloseTo(5 / 6, 12);
    expect(deterministicFlow(0.1, 5)).toBeCloseTo(0.5, 12);
    expect(deterministicFlow(0.5, 5)).toBeCloseTo(0.5, 12);
  });

  it("simulasi p = 0 mencapai J = min(ρ·vmax, 1 − ρ)", () => {
    const densities = [0.05, 0.1, 0.3, 0.5, 0.8];
    const hasil = fundamentalDiagram(
      { length: 600, vmax: 5, brakeProbability: 0 },
      { densities, warmup: 500, steps: 200, seed: 1 },
    );
    for (const { density, flow } of hasil)
      expect(flow).toBeCloseTo(deterministicFlow(density, 5), 6);
  });

  it("rem acak menurunkan arus puncak", () => {
    const params = { length: 400, vmax: 5, brakeProbability: 0.25 };
    const [titik] = fundamentalDiagram(params, {
      densities: [1 / 6],
      warmup: 300,
      steps: 300,
      seed: 1,
    });
    expect(titik!.flow).toBeLessThan(deterministicFlow(1 / 6, 5) - 0.1);
  });

  it("J = ρ · v̄", () => {
    const acak = createRandom(2);
    const road = randomRoad(
      { length: 100, vmax: 5, brakeProbability: 0.25 },
      0.3,
      acak,
    );
    for (let t = 0; t < 50; t++) stepNaSch(road, acak);
    const s = roadStats(road);
    expect(s.flow).toBeCloseTo(s.density * s.meanSpeed, 12);
  });
});

describe("pemicu: satu mobil berhenti sekali (p = 0)", () => {
  const params = { length: 100, vmax: 5, brakeProbability: 0 };

  /** Posisi mobil yang berhenti di tiap baris. */
  const berhenti = (rows: Int8Array[]) =>
    rows.map((row) => [...row.keys()].filter((x) => row[x] === 0));

  it("di bawah ρc gangguan hilang", () => {
    const rows = simulateNaSch(uniformRoad(params, 0.12), 60, undefined, {
      step: 10,
      car: 0,
    });
    const s = berhenti(rows);
    expect(s[10]!.length).toBe(1);
    for (const baris of s.slice(12)) expect(baris).toEqual([]);
  });

  it("di atas ρc gangguan bertahan dan merambat mundur satu sel per langkah", () => {
    const rows = simulateNaSch(uniformRoad(params, 0.25), 150, undefined, {
      step: 10,
      car: 0,
    });
    const s = berhenti(rows);
    expect(s[149]!.length).toBeGreaterThan(0);
    const a = s[60]![0]!;
    const b = s[80]![0]!;
    expect((((a - b) % 100) + 100) % 100).toBe(20);
  });

  it("tanpa pemicu, jalan serata itu tetap lancar", () => {
    const rows = simulateNaSch(uniformRoad(params, 0.25), 100);
    for (const baris of berhenti(rows)) expect(baris).toEqual([]);
  });
});

describe("satuan", () => {
  it("🧪 30 mobil/km × 60 km/jam = 1.800 mobil/jam (Bagas)", () => {
    expect(trafficFlow(30, 60)).toBe(1800);
  });

  it("1 sel = 7,5 m, 1 langkah = 1 detik", () => {
    expect(toKmPerHour(5)).toBeCloseTo(135, 12);
    expect(toVehiclesPerKm(1)).toBeCloseTo(133.333, 3);
    expect(toVehiclesPerHour(5 / 6)).toBeCloseTo(3000, 9);
  });
});
