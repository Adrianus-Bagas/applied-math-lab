import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { dsda } from "../src/sumber/dsda.js";
import { petabencana } from "../src/sumber/petabencana.js";
import { pihps, WILAYAH_PIHPS } from "../src/sumber/pihps.js";
import type { Meta } from "../src/sumber/tipe.js";

const contoh = (n: string) =>
  readFileSync(new URL(`contoh/${n}.json`, import.meta.url));
const meta = (param: Record<string, string> = {}): Meta => ({
  sumber: "x",
  kunci: "x",
  url: "x",
  param,
  diambilPada: "2026-12-16T08:17:00.000Z",
  sha256: "",
});

test("pihps: level 1 dilewati, '-' dan kosong menjadi NULL, yang aneh ditolak", () => {
  const r = { dari: "2026-12-14", sampai: "2026-12-15" };
  const p = pihps.permintaan(r).find((p) => p.param.wilayah === "3578")!;
  const h = pihps.urai(contoh("pihps"), meta(p.param));
  const ringkas = h.harga!.map((x) => [
    x.komoditas,
    x.tanggal,
    x.harga,
    x.satuan,
  ]);
  expect(ringkas).toEqual([
    ["beras-bawah-1", "2026-12-14", "9000", "kg"],
    ["beras-bawah-1", "2026-12-15", "9050", "kg"],
    ["cabai-merah-keriting", "2026-12-14", "42500", "kg"],
    ["cabai-merah-keriting", "2026-12-15", null, "kg"],
    ["daging-sapi-1", "2026-12-14", "123450", "kg"],
    ["daging-sapi-1", "2026-12-15", null, "kg"],
    ["minyak-goreng-curah", "2026-12-14", "15000", "liter"],
  ]);
  expect(h.harga!.every((x) => x.wilayahKode === "3578")).toBe(true);
  expect(h.ditolak).toEqual([
    'Minyak Goreng Curah 15/12/2026: "N/A"',
    "komoditas tidak dikenal: Komoditas Baru",
  ]);
});

test("pihps: tanggal di luar permintaan ditolak", () => {
  const p = {
    wilayah: "00",
    tingkat: "t",
    dari: "2026-12-15",
    sampai: "2026-12-15",
  };
  const h = pihps.urai(contoh("pihps"), meta(p));
  expect(h.harga!.every((x) => x.tanggal === "2026-12-15")).toBe(true);
});

test("pihps: satu permintaan per wilayah, kunci unik dan aman untuk nama berkas", () => {
  const p = pihps.permintaan({ dari: "2026-01-01", sampai: "2026-12-31" });
  expect(p).toHaveLength(11);
  expect(new Set(p.map((x) => x.kunci)).size).toBe(WILAYAH_PIHPS.length);
  expect(p.every((x) => /^[a-z0-9-]+$/.test(x.kunci))).toBe(true);
});

test("dsda: mm → cm, WIB → UTC, pos rusak ditolak tanpa menggagalkan yang lain", () => {
  const h = dsda.urai(contoh("dsda"), meta());
  expect(h.tma).toEqual([
    {
      posId: "1",
      waktu: new Date("2026-12-16T08:00:00Z"),
      tinggiCm: "45.6",
      status: "Normal",
    },
    {
      posId: "2",
      waktu: new Date("2026-12-16T07:50:00Z"),
      tinggiCm: "-173.3",
      status: "Siaga 3",
    },
  ]);
  expect(h.pos![0]).toMatchObject({ lintang: -6.633167, siaga1Cm: "200.0" });
  expect(h.ditolak).toEqual([
    "pos 3: waktu 2030-01-01T00:00:00",
    "pos 4: TINGGI_AIR",
  ]);
});

test("petabencana: kosong diam saja, berisi memicu peringatan", () => {
  const isi = (f: unknown[]) =>
    new TextEncoder().encode(JSON.stringify({ result: { features: f } }));
  expect(petabencana.urai(isi([]), meta())).toEqual({ ditolak: [] });
  expect(() => petabencana.urai(isi([{}]), meta())).toThrow(
    "hidup lagi (1 pos)",
  );
});
