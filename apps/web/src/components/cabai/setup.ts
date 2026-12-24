import {
  type CobwebMarket,
  type CobwebSetup,
  type MarketPoint,
  marketThrough,
  type SwingTrend,
} from "@lab/matematika";

import { rp } from "../format";

/** Pasar khayalan: panen normal 100 ton per musim, harga normal Rp40 ribu per kg. */
export const NORMAL: MarketPoint = { quantity: 100, price: 40 };

/** Ongkos petik dan angkut (ribu rupiah per kg): batas bawah harga. */
export const FLOOR_PRICE = 10;

/** Banyak musim yang diikuti; 1 musim = 3 bulan, jadi tiga tahun. */
export const SEASONS = 12;

/** Pengaturan yang dipakai bersama oleh ketiga bagian halaman. */
export interface Knobs {
  /** Kekurangan panen karena hujan, ton. */
  shortage: number;
  /** Kecuraman permintaan (b). */
  slope: number;
  /** Kepekaan petani (d). */
  response: number;
}

/** Rentang penggeser b dan d. */
export const KNOB_RANGE = { min: 0.2, max: 1.6, step: 0.05 };

/** Contoh melebar dan mereda; b·d-nya hampir sama dengan dua jaring di episode A2 (1,28 dan 0,78). */
export const GROWING = { slope: 1.15, response: 1.1 };
export const CALMING = { slope: 0.7, response: 1.1 };

/** Warna garis: penawaran biru, permintaan merah, dan harga jingga seperti di episode A2. */
export const COLOR = {
  supply: "#0284c7",
  demand: "#e11d48",
  price: "#d97706",
  neutral: "#94a3b8",
};

/** Kata untuk arah ayunan. */
export const TREND_LABEL: Record<SwingTrend, string> = {
  calms: "mereda",
  steady: "berayun tetap",
  grows: "melebar",
};

/** Kedua garis pasar untuk kenop saat ini. */
export function toMarket(knobs: Knobs): CobwebMarket {
  return marketThrough(NORMAL, knobs.slope, knobs.response);
}

/** Hujan di musim 0 dan lama simulasi untuk kenop saat ini. */
export function toSetup(knobs: Knobs): CobwebSetup {
  return {
    shortage: knobs.shortage,
    seasons: SEASONS,
    floorPrice: FLOOR_PRICE,
  };
}

/** Harga model (ribu rupiah) sebagai rupiah, dibulatkan ke Rp10: 25,4525 → "Rp25.450". */
export function rupiah(price: number): string {
  return rp(Math.round(price * 100) * 10);
}
