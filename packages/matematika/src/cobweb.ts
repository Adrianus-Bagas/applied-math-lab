/**
 * Jaring laba-laba (cobweb): harga berayun karena panen mengikuti harga musim sebelumnya.
 *
 * Notasi episode A2 "Kenapa harga cabai melonjak?": permintaan P = a − b·Q dengan b = kecuraman
 * garis, dan penawaran Qₜ = c + d·Pₜ₋₁ dengan d = kepekaan petani. Simpangan dari harga normal
 * dikali −b·d tiap musim. Dipakai mini-lab cabai (U28), rancangan di claude/U28-MINILAB-CABAI.md.
 * Semua angka bawaan halaman adalah ilustrasi.
 */

/** Garis permintaan dan penawaran. */
export interface CobwebMarket {
  /** Harga bila tidak ada panen sama sekali (a). */
  demandIntercept: number;
  /** Kecuraman permintaan: kenaikan harga tiap panen kurang satu satuan (b). */
  demandSlope: number;
  /** Pasokan dasar yang tetap ada berapa pun harganya (c). */
  baseSupply: number;
  /** Kepekaan petani: tambahan panen musim depan tiap harga naik satu satuan (d). */
  supplyResponse: number;
}

/** Satu titik di grafik penawaran–permintaan. */
export interface MarketPoint {
  quantity: number;
  price: number;
}

/** Arah ayunan harga dari musim ke musim: mereda, tetap, atau melebar. */
export type SwingTrend = "calms" | "steady" | "grows";

/** Pastikan `x` bilangan hingga > 0. */
function assertPositive(name: string, x: number): void {
  if (!(x > 0 && Number.isFinite(x)))
    throw new Error(`${name} ${x}: harus bilangan > 0`);
}

/** Pastikan `x` di [lo, hi]. */
function assertWithin(name: string, x: number, lo: number, hi: number): void {
  if (!(x >= lo && x <= hi))
    throw new Error(`${name} ${x}: harus di [${lo}, ${hi}]`);
}

/** Pastikan `x` bilangan bulat ≥ `min`. */
function assertInteger(name: string, x: number, min: number): void {
  if (!Number.isSafeInteger(x) || x < min)
    throw new Error(`${name} ${x}: harus bilangan bulat ≥ ${min}`);
}

/** Pastikan kedua garis sah: permintaan turun, penawaran tidak turun. */
function assertMarket(market: CobwebMarket): void {
  assertPositive("harga tanpa panen", market.demandIntercept);
  assertPositive("kecuraman permintaan", market.demandSlope);
  assertWithin("pasokan dasar", market.baseSupply, 0, Number.MAX_VALUE);
  assertWithin("kepekaan petani", market.supplyResponse, 0, Number.MAX_VALUE);
}

/**
 * Kedua garis yang berpotongan di titik normal: a = P* + b·Q* dan c = Q* − d·P*.
 * Mengubah b atau d memutar garis di titik itu, jadi harga normalnya tidak ikut berubah.
 */
export function marketThrough(
  normal: MarketPoint,
  demandSlope: number,
  supplyResponse: number,
): CobwebMarket {
  const market = {
    demandIntercept: normal.price + demandSlope * normal.quantity,
    demandSlope,
    baseSupply: normal.quantity - supplyResponse * normal.price,
    supplyResponse,
  };
  assertMarket(market);
  return market;
}

/** Titik normal, yaitu potongan kedua garis: P* = (a − b·c)/(1 + b·d) dan Q* = c + d·P*. */
export function normalPoint(market: CobwebMarket): MarketPoint {
  assertMarket(market);
  const price =
    (market.demandIntercept - market.demandSlope * market.baseSupply) /
    (1 + swingRatio(market));
  return {
    quantity: market.baseSupply + market.supplyResponse * price,
    price,
  };
}

/** Pengali ayunan b·d: harga 1 di atas normal menjadi b·d di bawah normal musim depan. */
export function swingRatio(market: CobwebMarket): number {
  return market.demandSlope * market.supplyResponse;
}

/** Arah ayunan bila `ratio` dibandingkan dengan `limit` (1, kecuali untuk tanam bergiliran). */
export function swingTrend(ratio: number, limit = 1): SwingTrend {
  if (Math.abs(ratio - limit) < 1e-9) return "steady";
  return ratio < limit ? "calms" : "grows";
}

/**
 * Elastisitas permintaan di titik normal: pembelian berubah berapa persen bila harga berubah 1%,
 * yaitu P* ÷ (b·Q*). Di bawah 1 disebut tidak lentur.
 */
export function demandElasticity(market: CobwebMarket): number {
  const { quantity, price } = normalPoint(market);
  return price / (market.demandSlope * quantity);
}

/**
 * Harga musim ke-t bila musim 0 berharga `start`: P* + (−b·d)ᵗ·(P₀ − P*). Barisan geometri dengan
 * rasio negatif; berlaku tanpa peredam dan selama harga di atas ongkos petik.
 */
export function priceAfter(
  market: CobwebMarket,
  start: number,
  season: number,
): number {
  assertInteger("musim", season, 0);
  const { price } = normalPoint(market);
  return price + (-swingRatio(market)) ** season * (start - price);
}

/** Gangguan awal, lama simulasi, dan batas bawah harga. */
export interface CobwebSetup {
  /** Kekurangan panen karena hujan di musim 0, terhadap panen normal. */
  shortage: number;
  /** Banyak musim setelah musim 0. */
  seasons: number;
  /** Ongkos petik dan angkut: di bawah harga ini cabai tidak dipetik. */
  floorPrice: number;
}

/** Peredam ayunan; yang tidak disebut berarti tidak dipakai. */
export interface CobwebDampers {
  /** Informasi: porsi petani yang berpegang pada harga normal, bukan harga terakhir (φ). */
  informedShare?: number;
  /** Tanam bergiliran: banyak kelompok; tiap musim satu kelompok menyesuaikan tanamannya (n). */
  groups?: number;
  /** Pengeringan: porsi kelebihan panen yang tidak masuk pasar cabai segar (σ). */
  driedShare?: number;
}

/** Keadaan pasar di satu musim. */
export interface CobwebSeason {
  /** Cabai yang siap dipetik. */
  harvest: number;
  /** Bagian panen yang dikeringkan. */
  dried: number;
  /** Bagian panen yang tidak dipetik karena harganya tidak menutup ongkos. */
  unpicked: number;
  /** Harga pasar. */
  price: number;
}

/**
 * Jalankan pasar dari musim hujan (musim 0) sampai `seasons` musim sesudahnya.
 *
 * Urutan semusim: (1) tanaman mengikuti rata-rata `groups` harga terakhir, karena tiap kelompok
 * memegang rencananya sampai gilirannya tiba lagi; porsi petani yang punya informasi memakai harga
 * normal. (2) Sebagian kelebihan panen dikeringkan. (3) Sisanya dijual dengan harga a − b·Q. Bila
 * hasilnya di bawah ongkos petik, sebagian cabai tidak dipetik sampai harganya sama dengan ongkos.
 * Sebelum musim 0 harga dianggap normal.
 */
export function simulateCobweb(
  market: CobwebMarket,
  setup: CobwebSetup,
  dampers: CobwebDampers = {},
): CobwebSeason[] {
  const normal = normalPoint(market);
  const { shortage, seasons, floorPrice } = setup;
  const { informedShare = 0, groups = 1, driedShare = 0 } = dampers;
  assertWithin("kekurangan panen", shortage, 0, normal.quantity);
  assertInteger("banyak musim", seasons, 0);
  assertWithin("ongkos petik", floorPrice, 0, normal.price);
  assertWithin("porsi informasi", informedShare, 0, 1);
  assertInteger("banyak kelompok", groups, 1);
  assertWithin("porsi pengeringan", driedShare, 0, 1);

  const { demandIntercept: a, demandSlope: b } = market;

  /** Jual panen satu musim dan catat harganya. */
  const sell = (harvest: number): CobwebSeason => {
    const dried = driedShare * Math.max(0, harvest - normal.quantity);
    const fresh = harvest - dried;
    const price = a - b * fresh;
    if (price >= floorPrice) return { harvest, dried, unpicked: 0, price };
    const sold = (a - floorPrice) / b;
    return { harvest, dried, unpicked: fresh - sold, price: floorPrice };
  };

  const run = [sell(normal.quantity - shortage)];
  // Harga yang masih diingat, yang terbaru di akhir; satu harga untuk tiap kelompok.
  let recent = [...Array<number>(groups - 1).fill(normal.price), run[0]!.price];
  while (run.length <= seasons) {
    const seen = recent.reduce((s, p) => s + p, 0) / groups;
    const guide = seen + informedShare * (normal.price - seen);
    const season = sell(market.baseSupply + market.supplyResponse * guide);
    run.push(season);
    recent = [...recent.slice(1), season.price];
  }
  return run;
}

/** Porsi petani yang perlu informasi agar ayunan tidak melebar: b·d(1 − φ) = 1. */
export function informedShareNeeded(ratio: number): number {
  assertPositive("b·d", ratio);
  return Math.max(0, 1 - 1 / ratio);
}

/** Banyak kelompok paling sedikit agar ayunan mereda: bilangan bulat terkecil di atas b·d. */
export function groupsNeeded(ratio: number): number {
  assertPositive("b·d", ratio);
  return Math.floor(ratio) + 1;
}

/**
 * Porsi kelebihan panen yang perlu dikeringkan agar ayunan tidak melebar. Pengeringan hanya bekerja
 * di musim melimpah, jadi yang dihitung pengali dua musim: (b·d)²(1 − σ) = 1.
 */
export function driedShareNeeded(ratio: number): number {
  assertPositive("b·d", ratio);
  return Math.max(0, 1 - 1 / ratio ** 2);
}

/**
 * Musim pertama yang sejak itu harganya selalu dalam ±`tolerance` (pecahan) dari harga normal;
 * `null` bila harga terakhir masih di luar batas itu.
 */
export function settledSince(
  prices: readonly number[],
  normalPrice: number,
  tolerance: number,
): number | null {
  assertPositive("harga normal", normalPrice);
  assertPositive("toleransi", tolerance);
  let since = 0;
  prices.forEach((p, t) => {
    if (Math.abs(p - normalPrice) > tolerance * normalPrice) since = t + 1;
  });
  return since < prices.length ? since : null;
}
