/**
 * Model lalu lintas Nagel–Schreckenberg (NaSch, 1992): otomata seluler satu lajur di jalan melingkar.
 *
 * Dipakai mini-lab ML.2 (U13, episode A6 "Kenapa macet bisa muncul tanpa sebab?"). Jalan = `length`
 * sel; tiap sel kosong atau berisi satu mobil dengan kecepatan 0 … `vmax` (sel per langkah). Satu
 * langkah, semua mobil diperbarui SERENTAK dengan empat aturan (naskah A6 S3):
 *
 * 1. percepat: v ← min(v + 1, vmax);
 * 2. jangan menabrak: v ← min(v, g), g = banyak sel kosong sampai mobil di depan;
 * 3. rem acak: dengan peluang p, v ← max(v − 1, 0);
 * 4. maju v sel.
 *
 * "Serentak" berarti semua jarak g dihitung dari posisi di awal langkah, sebelum ada mobil yang
 * bergerak (fixture 🧪 no. 1). Karena aturan 2, mobil tidak pernah menyalip, jadi urutan mobil di
 * lingkaran tetap: mobil i selalu tepat di belakang mobil i + 1 (mobil terakhir di belakang mobil 0).
 *
 * Konvensi satuan (literatur NaSch): 1 sel = 7,5 m, 1 langkah = 1 detik.
 */

import { createRandom, type RandomSource } from "./random.js";

/** Panjang satu sel dalam meter (ruang yang dipakai satu mobil dalam antrean rapat). */
export const CELL_LENGTH_M = 7.5;

/** Lama satu langkah waktu dalam detik. */
export const STEP_SECONDS = 1;

/** Parameter model. */
export interface NaSchParams {
  /** Banyak sel di jalan melingkar, ≥ 1. */
  length: number;
  /** Kecepatan maksimum (sel per langkah), bilangan bulat ≥ 1. */
  vmax: number;
  /** Peluang rem acak p di [0, 1]. */
  brakeProbability: number;
}

/**
 * Keadaan jalan. Mobil ke-i ada di sel `positions[i]` dengan kecepatan `speeds[i]`.
 * Mobil dinomori menurut posisi awal dari sel 0; nomor itu tetap selama simulasi.
 */
export interface Road extends NaSchParams {
  positions: Int32Array;
  speeds: Int32Array;
}

/** Pilihan untuk satu langkah. */
export interface StepOptions {
  /** Nomor mobil yang dipaksa berhenti (v = 0) di langkah ini: satu "pemicu" gangguan. */
  forceStop?: number;
}

/** Pastikan parameter model sah; lempar galat berlabel bila tidak. */
function assertParams({ length, vmax, brakeProbability }: NaSchParams): void {
  if (!Number.isSafeInteger(length) || length < 1)
    throw new Error(`length = ${length}: harus bilangan bulat ≥ 1`);
  if (!Number.isSafeInteger(vmax) || vmax < 1)
    throw new Error(`vmax = ${vmax}: harus bilangan bulat ≥ 1`);
  if (!(brakeProbability >= 0 && brakeProbability <= 1))
    throw new Error(`p = ${brakeProbability}: harus di [0, 1]`);
}

/**
 * Buat jalan dari posisi (dan kecepatan) awal yang ditentukan.
 *
 * Posisi diurutkan naik, jadi mobil 0 adalah mobil yang paling dekat ke sel 0. Kecepatan bawaan 0.
 */
export function createRoad(
  params: NaSchParams,
  positions: readonly number[],
  speeds?: readonly number[],
): Road {
  assertParams(params);
  if (speeds && speeds.length !== positions.length)
    throw new Error("banyak kecepatan harus sama dengan banyak mobil");
  const cars = positions.map((x, i) => {
    if (!Number.isSafeInteger(x) || x < 0 || x >= params.length)
      throw new Error(`posisi ${x}: harus sel 0 … ${params.length - 1}`);
    const v = speeds?.[i] ?? 0;
    if (!Number.isSafeInteger(v) || v < 0 || v > params.vmax)
      throw new Error(`kecepatan ${v}: harus 0 … ${params.vmax}`);
    return { x, v };
  });
  cars.sort((a, b) => a.x - b.x);
  for (let i = 1; i < cars.length; i++)
    if (cars[i]!.x === cars[i - 1]!.x)
      throw new Error(`dua mobil di sel ${cars[i]!.x}`);
  return {
    ...params,
    positions: Int32Array.from(cars, (c) => c.x),
    speeds: Int32Array.from(cars, (c) => c.v),
  };
}

/** Banyak mobil untuk kepadatan ρ di jalan sepanjang `length`: round(ρ · length). */
export function carCount(density: number, length: number): number {
  if (!(density >= 0 && density <= 1))
    throw new Error(`kepadatan ${density}: harus di [0, 1]`);
  return Math.round(density * length);
}

/**
 * Jalan dengan mobil di sel acak (semua diam), dari sumber acak berseed.
 *
 * Sel dipilih dengan Fisher–Yates parsial: ambil `n` sel berbeda, masing-masing peluangnya sama.
 */
export function randomRoad(
  params: NaSchParams,
  density: number,
  random: RandomSource,
): Road {
  assertParams(params);
  const n = carCount(density, params.length);
  const cells = Int32Array.from({ length: params.length }, (_, i) => i);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random.uniform() * (params.length - i));
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
  }
  return createRoad(params, Array.from(cells.subarray(0, n)));
}

/**
 * Jalan dengan mobil tersebar serata mungkin (sel round(i · L / n)) dan sudah melaju:
 * kecepatan awal = min(vmax, jarak ke mobil depan). Titik awal tanpa gangguan untuk percobaan pemicu.
 */
export function uniformRoad(params: NaSchParams, density: number): Road {
  assertParams(params);
  const n = carCount(density, params.length);
  const positions = Array.from({ length: n }, (_, i) =>
    Math.round((i * params.length) / n),
  );
  const road = createRoad(params, positions);
  const gaps = gapsAhead(road);
  for (let i = 0; i < n; i++) road.speeds[i] = Math.min(params.vmax, gaps[i]!);
  return road;
}

/**
 * Jarak tiap mobil ke mobil di depannya: banyak sel kosong di antara keduanya.
 *
 * Mobil di depan mobil i adalah mobil i + 1 (mobil terakhir: mobil 0, memutar lingkaran), maka
 * g = (x_depan − x − 1) mod L. Mobil sendirian di jalan melihat L − 1 sel kosong.
 */
export function gapsAhead(road: Road): Int32Array {
  const { positions, length } = road;
  const n = positions.length;
  const gaps = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const ahead = positions[(i + 1) % n]!;
    gaps[i] = (((ahead - positions[i]! - 1) % length) + length) % length;
  }
  return gaps;
}

/**
 * Satu langkah NaSch, mengubah `road` di tempat. Mengembalikan jumlah kecepatan Σv
 * (banyak sel yang ditempuh semua mobil di langkah ini; dibagi L memberi arus).
 *
 * Rem acak menarik satu `uniform()` per mobil, urut nomor mobil, hanya bila p > 0; dengan seed
 * yang sama, hasilnya sama di worker maupun browser.
 */
export function stepNaSch(
  road: Road,
  random?: RandomSource,
  options: StepOptions = {},
): number {
  const { positions, speeds, vmax, brakeProbability: p, length } = road;
  const n = positions.length;
  if (p > 0 && !random) throw new Error("p > 0 butuh sumber acak");
  // Semua jarak dihitung dulu dari posisi awal langkah: pembaruan serentak.
  const gaps = gapsAhead(road);
  let total = 0;
  for (let i = 0; i < n; i++) {
    let v = Math.min(speeds[i]! + 1, vmax); // 1. percepat
    v = Math.min(v, gaps[i]!); // 2. jangan menabrak
    if (p > 0 && random!.uniform() < p) v = Math.max(v - 1, 0); // 3. rem acak
    if (options.forceStop === i) v = 0; // pemicu: mobil ini berhenti di langkah ini
    speeds[i] = v;
    total += v;
  }
  for (let i = 0; i < n; i++)
    positions[i] = (positions[i]! + speeds[i]!) % length; // 4. maju
  return total;
}

/**
 * Satu baris diagram ruang–waktu: sel kosong = −1, sel berisi mobil = kecepatannya.
 */
export function roadRow(road: Road): Int8Array {
  const row = new Int8Array(road.length).fill(-1);
  for (let i = 0; i < road.positions.length; i++)
    row[road.positions[i]!] = road.speeds[i]!;
  return row;
}

/**
 * Jalankan `steps` langkah dan simpan tiap keadaan sesudah langkah sebagai baris (untuk diagram
 * ruang–waktu). `forceStopAt` memaksa mobil `car` berhenti tepat di langkah ke-`step` (0 = pertama).
 */
export function simulateNaSch(
  road: Road,
  steps: number,
  random?: RandomSource,
  forceStopAt?: { step: number; car: number },
): Int8Array[] {
  const rows: Int8Array[] = [];
  for (let t = 0; t < steps; t++) {
    const options =
      forceStopAt && forceStopAt.step === t
        ? { forceStop: forceStopAt.car }
        : {};
    stepNaSch(road, random, options);
    rows.push(roadRow(road));
  }
  return rows;
}

/** Ringkasan satu keadaan jalan. */
export interface RoadStats {
  /** Kepadatan ρ = N / L (mobil per sel). */
  density: number;
  /** Kecepatan rata-rata v̄ (sel per langkah); 0 bila jalan kosong. */
  meanSpeed: number;
  /** Arus J = Σv / L = ρ · v̄ (mobil yang melewati satu titik per langkah). */
  flow: number;
  /** Banyak mobil yang berhenti (v = 0). */
  stopped: number;
}

/** Hitung kepadatan, kecepatan rata-rata, arus, dan mobil berhenti dari keadaan `road`. */
export function roadStats(road: Road): RoadStats {
  const n = road.speeds.length;
  let sum = 0;
  let stopped = 0;
  for (const v of road.speeds) {
    sum += v;
    if (v === 0) stopped++;
  }
  return {
    density: n / road.length,
    meanSpeed: n === 0 ? 0 : sum / n,
    flow: sum / road.length,
    stopped,
  };
}

/**
 * Arus teori untuk p = 0 dalam keadaan tunak: J = min(ρ · vmax, 1 − ρ).
 *
 * Kiri (jalan sepi): semua mobil melaju vmax, J = ρ · vmax. Kanan (padat): tiap mobil maju paling
 * jauh sebanyak sel kosong di depannya; seluruh sel kosong ada L(1 − ρ), jadi J ≤ 1 − ρ.
 */
export function deterministicFlow(density: number, vmax: number): number {
  return Math.min(density * vmax, 1 - density);
}

/** Kepadatan kritis untuk p = 0: ρc = 1 / (vmax + 1), tempat kedua cabang J bertemu. */
export function criticalDensity(vmax: number): number {
  return 1 / (vmax + 1);
}

/** Satu titik diagram fundamental. */
export interface FlowPoint {
  density: number;
  flow: number;
}

/** Pilihan perhitungan diagram fundamental. */
export interface FundamentalDiagramOptions {
  /** Daftar kepadatan yang diukur. */
  densities: readonly number[];
  /** Langkah pemanasan sebelum diukur (membuang keadaan awal acak). */
  warmup: number;
  /** Langkah pengukuran; arus dirata-rata atas langkah ini. */
  steps: number;
  /** Seed; kepadatan ke-k memakai `createRandom(seed + k)`. */
  seed: number;
}

/**
 * Diagram fundamental hasil simulasi: untuk tiap kepadatan, arus rata-rata waktu
 * J = (1 / T) Σₜ Σv / L sesudah pemanasan. Untuk p > 0 tidak ada rumus tertutup sederhana,
 * jadi kurvanya diukur seperti percobaan.
 */
export function fundamentalDiagram(
  params: NaSchParams,
  options: FundamentalDiagramOptions,
): FlowPoint[] {
  return options.densities.map((density, k) => {
    const random = createRandom(options.seed + k);
    const road = randomRoad(params, density, random);
    for (let t = 0; t < options.warmup; t++) stepNaSch(road, random);
    let total = 0;
    for (let t = 0; t < options.steps; t++) total += stepNaSch(road, random);
    return {
      density: road.positions.length / params.length,
      flow: options.steps === 0 ? 0 : total / (options.steps * params.length),
    };
  });
}

/** Kepadatan per sel → mobil per km. */
export function toVehiclesPerKm(density: number): number {
  return (density * 1000) / CELL_LENGTH_M;
}

/** Kecepatan sel per langkah → km/jam. */
export function toKmPerHour(cellsPerStep: number): number {
  return (cellsPerStep * CELL_LENGTH_M * 3600) / (STEP_SECONDS * 1000);
}

/** Arus mobil per langkah → mobil per jam. */
export function toVehiclesPerHour(flow: number): number {
  return (flow * 3600) / STEP_SECONDS;
}

/** Arus = kepadatan × kecepatan: (mobil/km) × (km/jam) = mobil/jam. */
export function trafficFlow(vehiclesPerKm: number, kmPerHour: number): number {
  return vehiclesPerKm * kmPerHour;
}
