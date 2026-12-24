import type {
  BraessNetwork,
  BraessRoute,
  CommuteSetup,
  ShortcutEffect,
} from "@lab/matematika";

/** Jaringan khayalan: ruas padat T/100 menit, ruas tetap 45 menit. */
export const NETWORK: BraessNetwork = { carsPerMinute: 100, fixedMinutes: 45 };

/** Jumlah mobil di babak 1, termasuk pemain. */
export const CARS = 4000;

/** Banyak pagi di babak 1. */
export const MORNINGS = 12;

/** Babak 1: awalnya timpang, jalan pintas dibuka mulai pagi ke-5. */
export const COMMUTE: CommuteSetup = {
  network: NETWORK,
  others: { viaA: 2799, viaB: 1200, shortcut: 0 },
  opensOn: 4,
  rate: 0.02,
};

/** Nama rute yang tampil di halaman. */
export const ROUTE_LABEL: Record<BraessRoute, string> = {
  viaA: "Lewat A",
  viaB: "Lewat B",
  shortcut: "Jalan pintas",
};

/** Warna rute di peta dan grafik. */
export const ROUTE_COLOR: Record<BraessRoute, string> = {
  viaA: "#0ea5e9",
  viaB: "#f59e0b",
  shortcut: "#ef4444",
};

/** Kata untuk akibat jalan pintas. */
export const EFFECT_LABEL: Record<ShortcutEffect, string> = {
  helps: "Lebih cepat",
  hurts: "Lebih lama",
  same: "Sama saja",
};
