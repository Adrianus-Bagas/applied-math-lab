/**
 * Paradoks Braess: menambah jalan pintas bisa membuat perjalanan semua orang lebih lama.
 *
 * Jaringan S → A → E dan S → B → E. Ruas S–A dan B–E padat (waktu = mobil di ruas itu dibagi
 * `carsPerMinute`), ruas A–E dan S–B tetap (`fixedMinutes`), jalan pintas A → B 0 menit.
 * Dipakai permainan Braess (U27). Semua angka bawaan halaman adalah ilustrasi.
 */

/** Rute dari S ke E: lewat A, lewat B, atau S–A–B–E lewat jalan pintas. */
export type BraessRoute = "viaA" | "viaB" | "shortcut";

/** Nilai untuk setiap rute: jumlah mobil atau waktu tempuh. */
export type PerRoute = Record<BraessRoute, number>;

/** Sifat ruas jalan. */
export interface BraessNetwork {
  /** Tambahan mobil yang menambah satu menit di ruas padat. */
  carsPerMinute: number;
  /** Waktu tempuh ruas tetap, menit. */
  fixedMinutes: number;
}

/** Akibat jalan pintas terhadap waktu tempuh setimbang. */
export type ShortcutEffect = "helps" | "hurts" | "same";

/** Pastikan `x` bilangan hingga > 0. */
function assertPositive(name: string, x: number): void {
  if (!(x > 0 && Number.isFinite(x)))
    throw new Error(`${name} ${x}: harus bilangan > 0`);
}

/** Pastikan jumlah mobil hingga dan ≥ 0. */
function assertCars(cars: number): void {
  if (!(cars >= 0 && Number.isFinite(cars)))
    throw new Error(`jumlah mobil ${cars}: harus bilangan ≥ 0`);
}

/** Pastikan sifat jaringan sah. */
function assertNetwork(network: BraessNetwork): void {
  assertPositive("mobil per menit", network.carsPerMinute);
  assertPositive("waktu ruas tetap", network.fixedMinutes);
}

/** Rute yang bisa dipilih saat jalan pintas terbuka atau tertutup. */
export function availableRoutes(open: boolean): BraessRoute[] {
  return open ? ["viaA", "viaB", "shortcut"] : ["viaA", "viaB"];
}

/** Waktu tempuh tiap rute (menit) untuk pembagian mobil tertentu. */
export function routeTimes(network: BraessNetwork, flow: PerRoute): PerRoute {
  assertNetwork(network);
  Object.values(flow).forEach(assertCars);
  const sa = (flow.viaA + flow.shortcut) / network.carsPerMinute;
  const be = (flow.viaB + flow.shortcut) / network.carsPerMinute;
  return {
    viaA: sa + network.fixedMinutes,
    viaB: network.fixedMinutes + be,
    shortcut: sa + be,
  };
}

/** Rute dengan waktu terkecil; bila sama, yang lebih dulu di `availableRoutes`. */
export function fastestRoute(times: PerRoute, open: boolean): BraessRoute {
  return availableRoutes(open).reduce((best, route) =>
    times[route] < times[best] ? route : best,
  );
}

/**
 * Pembagian mobil setimbang (Nash): tidak ada pengemudi yang lebih cepat bila pindah sendirian.
 *
 * Tanpa jalan pintas, mobil terbagi dua. Dengan jalan pintas, misalkan K = carsPerMinute ·
 * fixedMinutes, yaitu isi ruas padat saat waktunya menyamai ruas tetap: semua lewat jalan pintas
 * bila T ≤ K; sebagian bila K < T < 2K (kedua ruas padat berisi tepat K); tidak ada bila T ≥ 2K.
 */
export function equilibriumFlow(
  network: BraessNetwork,
  cars: number,
  open: boolean,
): PerRoute {
  assertNetwork(network);
  assertCars(cars);
  const capacity = network.carsPerMinute * network.fixedMinutes;
  const shortcut = open ? Math.max(0, Math.min(cars, 2 * capacity - cars)) : 0;
  const side = (cars - shortcut) / 2;
  return { viaA: side, viaB: side, shortcut };
}

/** Waktu tempuh setiap pengemudi saat arus setimbang (menit). */
export function equilibriumTime(
  network: BraessNetwork,
  cars: number,
  open: boolean,
): number {
  const times = routeTimes(network, equilibriumFlow(network, cars, open));
  return times[fastestRoute(times, open)];
}

/** Bandingkan waktu setimbang dengan dan tanpa jalan pintas. */
export function shortcutEffect(
  network: BraessNetwork,
  cars: number,
): ShortcutEffect {
  const change =
    equilibriumTime(network, cars, true) -
    equilibriumTime(network, cars, false);
  if (Math.abs(change) < 1e-9) return "same";
  return change < 0 ? "helps" : "hurts";
}

/**
 * Jumlah mobil saat jalan pintas mulai merugikan. Titik potong 2T/k = T/(2k) + c, jadi
 * T = 2ck/3 (k = carsPerMinute, c = fixedMinutes).
 */
export function harmThreshold(network: BraessNetwork): number {
  assertNetwork(network);
  return (2 * network.fixedMinutes * network.carsPerMinute) / 3;
}

/**
 * Arus besok pagi: di tiap rute yang lebih lambat, porsi pengemudi yang pindah ke rute tercepat
 * hari ini = `rate` × selisih menit (paling banyak semua). Porsi yang sebanding dengan selisih
 * membuat arus menuju setimbang; porsi tetap atau `rate` terlalu besar membuatnya berayun.
 */
export function nextMorning(
  flow: PerRoute,
  times: PerRoute,
  open: boolean,
  rate: number,
): PerRoute {
  if (!(rate >= 0 && Number.isFinite(rate)))
    throw new Error(`laju pindah ${rate}: harus bilangan ≥ 0`);
  const best = fastestRoute(times, open);
  const next = { ...flow };
  for (const route of availableRoutes(open)) {
    const share = Math.min(1, rate * (times[route] - times[best]));
    const moved = Math.round(flow[route] * share);
    next[route] -= moved;
    next[best] += moved;
  }
  return next;
}

/** Pengaturan babak "jadi pengemudi". */
export interface CommuteSetup {
  network: BraessNetwork;
  /** Pembagian pengemudi lain di pagi pertama (pemain tidak termasuk). */
  others: PerRoute;
  /** Indeks pagi (mulai 0) saat jalan pintas dibuka. */
  opensOn: number;
  /** Porsi pengemudi yang pindah per menit selisih waktu. */
  rate: number;
}

/** Hasil satu pagi. */
export interface CommuteMorning {
  open: boolean;
  choice: BraessRoute;
  /** Pembagian semua mobil, termasuk pemain. */
  flow: PerRoute;
  times: PerRoute;
  /** Waktu tempuh pemain. */
  minutes: number;
  /** Waktu rute tercepat pagi itu. */
  fastest: number;
}

/** Putar pagi demi pagi menurut pilihan pemain; satu pilihan = satu pagi. */
export function playCommute(
  setup: CommuteSetup,
  choices: readonly BraessRoute[],
): CommuteMorning[] {
  let others = setup.others;
  return choices.map((choice, day) => {
    const open = day >= setup.opensOn;
    if (!availableRoutes(open).includes(choice))
      throw new Error(`pagi ${day + 1}: jalan pintas belum dibuka`);
    const flow = { ...others, [choice]: others[choice] + 1 };
    const times = routeTimes(setup.network, flow);
    others = nextMorning(others, times, open, setup.rate);
    return {
      open,
      choice,
      flow,
      times,
      minutes: times[choice],
      fastest: times[fastestRoute(times, open)],
    };
  });
}
