/**
 * Penularan demam berdarah (DBD) lewat nyamuk: angka reproduksi R gaya Ross–Macdonald, putaran
 * kasus sebagai barisan geometri, dan simulasi harian dengan fogging, PSN, dan pencegahan gigitan.
 *
 * Dipakai mini-lab DBD (U26, episode A1 "Kenapa DBD melonjak saat musim hujan?"). Waktu berjalan
 * per hari dan masa tunggu virus di nyamuk tepat n hari, jadi peluang nyamuk melewatinya pⁿ,
 * sama dengan episode. Semua angka bawaan adalah ilustrasi, bukan taksiran untuk kota tertentu.
 */

/** Parameter penularan. */
export interface DengueParams {
  /** Nyamuk betina dewasa per orang (m). */
  mosquitoesPerPerson: number;
  /** Gigitan per nyamuk per hari (a). */
  bitesPerDay: number;
  /** Peluang satu gigitan menulari orang (b). */
  toHuman: number;
  /** Peluang satu gigitan menulari nyamuk (c). */
  toMosquito: number;
  /** Peluang nyamuk tetap hidup dalam sehari (p). */
  survival: number;
  /** Masa tunggu virus di nyamuk, hari (n). */
  incubationDays: number;
  /** Lama orang sakit bisa menulari nyamuk, hari (D). */
  infectiousDays: number;
}

/** Pastikan `x` peluang di [0, 1]. */
function assertProbability(name: string, x: number): void {
  if (!(x >= 0 && x <= 1)) throw new Error(`${name} ${x}: harus di [0, 1]`);
}

/** Pastikan `x` bilangan hingga ≥ 0. */
function assertNonNegative(name: string, x: number): void {
  if (!(x >= 0 && Number.isFinite(x)))
    throw new Error(`${name} ${x}: harus bilangan ≥ 0`);
}

/** Pastikan `x` bilangan bulat ≥ 1. */
function assertPositiveInteger(name: string, x: number): void {
  if (!Number.isSafeInteger(x) || x < 1)
    throw new Error(`${name} ${x}: harus bilangan bulat ≥ 1`);
}

/** Pastikan peluang hidup harian di [0, 1): untuk p = 1 nyamuk tidak pernah mati. */
function assertSurvival(p: number): void {
  if (!(p >= 0 && p < 1))
    throw new Error(`peluang hidup ${p}: harus di [0, 1)`);
}

/** Pastikan semua parameter penularan sah. */
function assertParams(params: DengueParams): void {
  assertNonNegative("nyamuk per orang", params.mosquitoesPerPerson);
  assertNonNegative("gigitan per hari", params.bitesPerDay);
  assertProbability("peluang tular ke orang", params.toHuman);
  assertProbability("peluang tular ke nyamuk", params.toMosquito);
  assertSurvival(params.survival);
  assertPositiveInteger("masa tunggu", params.incubationDays);
  assertPositiveInteger("lama menular", params.infectiousDays);
}

/** Peluang nyamuk hidup melewati masa tunggu n hari: pⁿ. */
export function incubationSurvival(survival: number, days: number): number {
  assertSurvival(survival);
  assertNonNegative("masa tunggu", days);
  return survival ** days;
}

/**
 * Rata-rata banyak hari menggigit yang tersisa bagi nyamuk hidup: 1 + p + p² + … = 1/(1 − p).
 * Ini deret geometri tak hingga dengan rasio p < 1.
 */
export function remainingLifespan(survival: number): number {
  assertSurvival(survival);
  return 1 / (1 - survival);
}

/**
 * Angka reproduksi: R = m · a² · b·c · pⁿ/(1 − p) · D.
 *
 * Satu orang sakit digigit m·a kali per hari selama D hari dan setiap gigitan menulari nyamuk
 * dengan peluang c. Nyamuk itu selamat melewati masa tunggu dengan peluang pⁿ, lalu menggigit a
 * kali per hari selama rata-rata 1/(1 − p) hari, masing-masing menulari orang dengan peluang b.
 */
export function reproductionNumber(params: DengueParams): number {
  assertParams(params);
  return (
    params.mosquitoesPerPerson *
    params.bitesPerDay ** 2 *
    params.toHuman *
    params.toMosquito *
    incubationSurvival(params.survival, params.incubationDays) *
    remainingLifespan(params.survival) *
    params.infectiousDays
  );
}

/** Kasus baru tiap putaran penularan: C, C·R, C·R², … (barisan geometri, `rounds` + 1 suku). */
export function caseRounds(
  initial: number,
  r: number,
  rounds: number,
): number[] {
  assertNonNegative("kasus awal", initial);
  assertNonNegative("R", r);
  assertNonNegative("putaran", rounds);
  return Array.from({ length: rounds + 1 }, (_, k) => initial * r ** k);
}

/** Total kasus semua putaran: C/(1 − R) bila R < 1; tak hingga bila R ≥ 1. */
export function totalCases(initial: number, r: number): number {
  assertNonNegative("kasus awal", initial);
  assertNonNegative("R", r);
  if (initial === 0) return 0;
  return r < 1 ? initial / (1 - r) : Infinity;
}

/**
 * Jumlah nyamuk t hari setelah satu kali fogging: M·(1 − q·pᵗ).
 *
 * Setiap hari N ← p·N + (1 − p)·M: yang mati diganti nyamuk baru dari jentik, yang tidak terkena
 * fogging. Kekurangannya terhadap M dikali p setiap hari, jadi menyusut sebagai barisan geometri.
 */
export function mosquitoesAfterFogging(
  equilibrium: number,
  survival: number,
  killed: number,
  days: number,
): number {
  assertNonNegative("nyamuk setimbang", equilibrium);
  assertSurvival(survival);
  assertProbability("nyamuk mati", killed);
  assertNonNegative("hari", days);
  return equilibrium * (1 - killed * survival ** days);
}

/**
 * Lama (hari, real) sampai nyamuk pulih ke pecahan `fraction` dari jumlah semula setelah fogging:
 * selesaikan 1 − q·pᵗ = fraction, jadi t = ln((1 − fraction)/q) / ln p.
 */
export function foggingRecoveryTime(
  survival: number,
  killed: number,
  fraction: number,
): number {
  if (!(survival > 0 && survival < 1))
    throw new Error(`peluang hidup ${survival}: harus di (0, 1)`);
  assertProbability("nyamuk mati", killed);
  if (!(fraction >= 0 && fraction < 1))
    throw new Error(`pecahan ${fraction}: harus di [0, 1)`);
  if (killed <= 1 - fraction) return 0;
  return Math.log((1 - fraction) / killed) / Math.log(survival);
}

/** Tindakan yang dijalankan selama simulasi. */
export interface DengueControl {
  /** Fogging: pada hari-hari ini, pecahan `killed` nyamuk dewasa mati seketika. */
  fogging?: { days: readonly number[]; killed: number };
  /** PSN: sejak hari `start` dan seterusnya, nyamuk baru berkurang sebesar pecahan `reduction`. */
  sourceReduction?: { start: number; reduction: number };
}

/** Penduduk, kasus awal, dan lama simulasi. */
export interface DengueSetup {
  population: number;
  /** Orang yang sudah menular di hari 0, tersebar rata pada D hari masa menularnya. */
  initialInfectious: number;
  /** Masa inkubasi di tubuh orang, hari. */
  humanIncubationDays: number;
  days: number;
}

/** Riwayat simulasi; indeks = hari. */
export interface DengueRun {
  /** Orang yang sedang menular di awal hari. */
  infectious: Float64Array;
  /** Total orang yang pernah tertular sampai akhir hari (termasuk kasus awal). */
  cumulative: Float64Array;
  /** Nyamuk dewasa di awal hari, sesudah fogging bila ada. */
  mosquitoes: Float64Array;
}

/**
 * Simulasi harian deterministik; semua keadaan diperbarui serentak.
 *
 * Urutan sehari: (1) fogging, (2) gigitan menulari orang dan nyamuk, (3) nyamuk yang selamat
 * (peluang p) menua sehari dan nyamuk baru masuk. Masa tunggu, masa inkubasi, dan masa menular
 * disimpan sebagai antrean per hari, jadi lamanya tepat. Peluang tertular dalam sehari
 * 1 − e^(−laju), supaya tidak melebihi 1. Orang yang sembuh kebal (satu serotipe).
 */
export function simulateDengue(
  params: DengueParams,
  setup: DengueSetup,
  control: DengueControl = {},
): DengueRun {
  assertParams(params);
  assertPositiveInteger("penduduk", setup.population);
  assertPositiveInteger("masa inkubasi orang", setup.humanIncubationDays);
  assertPositiveInteger("lama simulasi", setup.days);
  assertNonNegative("kasus awal", setup.initialInfectious);
  if (setup.initialInfectious > setup.population)
    throw new Error("kasus awal melebihi penduduk");
  const { fogging, sourceReduction } = control;
  if (fogging) assertProbability("nyamuk mati", fogging.killed);
  if (sourceReduction)
    assertProbability("pengurangan nyamuk baru", sourceReduction.reduction);

  const N = setup.population;
  const p = params.survival;
  const equilibrium = params.mosquitoesPerPerson * N;
  const foggingDays = new Set(fogging?.days);

  let susceptible = N - setup.initialInfectious;
  let cumulative = setup.initialInfectious;
  // Antrean: elemen 0 = baru masuk hari ini, elemen terakhir = keluar besok.
  let exposed: number[] = Array(setup.humanIncubationDays).fill(0);
  let infectious: number[] = Array(params.infectiousDays).fill(
    setup.initialInfectious / params.infectiousDays,
  );
  let cleanMosquitoes = equilibrium;
  let waiting: number[] = Array(params.incubationDays - 1).fill(0);
  let infectiousMosquitoes = 0;

  const run: DengueRun = {
    infectious: new Float64Array(setup.days),
    cumulative: new Float64Array(setup.days),
    mosquitoes: new Float64Array(setup.days),
  };

  for (let day = 0; day < setup.days; day++) {
    if (fogging && foggingDays.has(day)) {
      const alive = 1 - fogging.killed;
      cleanMosquitoes *= alive;
      infectiousMosquitoes *= alive;
      waiting = waiting.map((w) => w * alive);
    }

    const sick = sum(infectious);
    run.infectious[day] = sick;
    run.mosquitoes[day] = cleanMosquitoes + sum(waiting) + infectiousMosquitoes;

    const a = params.bitesPerDay;
    const newHuman =
      susceptible *
      -Math.expm1((-a * params.toHuman * infectiousMosquitoes) / N);
    const newMosquito =
      cleanMosquitoes * -Math.expm1((-a * params.toMosquito * sick) / N);
    const emergence =
      (1 - p) *
      equilibrium *
      (sourceReduction && day >= sourceReduction.start
        ? 1 - sourceReduction.reduction
        : 1);

    susceptible -= newHuman;
    cumulative += newHuman;
    run.cumulative[day] = cumulative;
    infectious = [exposed[exposed.length - 1]!, ...infectious.slice(0, -1)];
    exposed = [newHuman, ...exposed.slice(0, -1)];

    // Nyamuk yang tertular hari ini mulai menularkan tepat n hari kemudian.
    const queue = [newMosquito, ...waiting].map((w) => w * p);
    infectiousMosquitoes = p * infectiousMosquitoes + queue.pop()!;
    waiting = queue;
    cleanMosquitoes = p * (cleanMosquitoes - newMosquito) + emergence;
  }
  return run;
}

/** Jumlah semua elemen. */
function sum(values: readonly number[]): number {
  return values.reduce((s, x) => s + x, 0);
}

/** Puncak wabah: hari dengan orang menular terbanyak dan jumlahnya. */
export function outbreakPeak(run: DengueRun): { day: number; count: number } {
  let day = 0;
  run.infectious.forEach((x, t) => {
    if (x > run.infectious[day]!) day = t;
  });
  return { day, count: run.infectious[day]! };
}
