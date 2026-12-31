import { readFileSync } from "node:fs";
import { KOMODITAS } from "@lab/db/lab-data";
import { expect, test } from "vitest";
import { dsda } from "../src/sources/dsda.js";
import { petabencana } from "../src/sources/petabencana.js";
import { pihps, WILAYAH_PIHPS } from "../src/sources/pihps.js";
import { BARANG, siskaperbapo } from "../src/sources/siskaperbapo.js";
import type { Meta } from "../src/sources/types.js";

/** Respons contoh dari folder fixtures/. */
const readFixture = (n: string) =>
  readFileSync(new URL(`fixtures/${n}.json`, import.meta.url));
/** Meta arsip tiruan dengan parameter yang diberikan. */
const buildMeta = (param: Record<string, string> = {}): Meta => ({
  sumber: "x",
  kunci: "x",
  url: "x",
  param,
  diambilPada: "2026-12-16T08:17:00.000Z",
  sha256: "",
});

test("pihps: level 1 dilewati, '-' dan kosong menjadi NULL, yang aneh ditolak", () => {
  const r = { dari: "2026-12-14", sampai: "2026-12-15" };
  const p = pihps.buildRequests(r).find((p) => p.param.wilayah === "3578")!;
  const h = pihps.parse(readFixture("pihps"), buildMeta(p.param));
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
  const h = pihps.parse(readFixture("pihps"), buildMeta(p));
  expect(h.harga!.every((x) => x.tanggal === "2026-12-15")).toBe(true);
});

test("pihps: satu permintaan per wilayah, kunci unik dan aman untuk nama berkas", () => {
  const p = pihps.buildRequests({ dari: "2026-01-01", sampai: "2026-12-31" });
  expect(p).toHaveLength(11);
  expect(new Set(p.map((x) => x.kunci)).size).toBe(WILAYAH_PIHPS.length);
  expect(p.every((x) => /^[a-z0-9-]+$/.test(x.kunci))).toBe(true);
});

test("siskaperbapo: 0 menjadi NULL, satuan berubah dan nama hilang ditolak", () => {
  const p = siskaperbapo.buildRequests({
    dari: "2026-12-30",
    sampai: "2026-12-31",
  });
  expect(p).toHaveLength(20);
  expect(new Set(p.map((x) => x.kunci)).size).toBe(20);
  const satu = p.find((x) => x.kunci === "konsumen-3578-2026-12-30")!;
  expect(satu.isian).toEqual({
    tanggal: "2026-12-30",
    kabkota: "surabayakota",
    pasar: "",
  });
  const h = siskaperbapo.parse(
    readFileSync(new URL("fixtures/siskaperbapo.html", import.meta.url)),
    buildMeta(satu.param),
  );
  expect(h.harga!.map((x) => [x.komoditas, x.harga, x.satuan])).toEqual([
    ["beras-premium", "15000", "kg"],
    ["minyak-goreng-sederhana", null, "liter"],
    ["minyakita", "16250", "liter"],
    ["jagung-pipilan", "10750", "kg"],
  ]);
  expect(h.harga![0]).toMatchObject({
    tanggal: "2026-12-30",
    wilayahKode: "3578",
  });
  expect(h.ditolak).toContain('Telur Ayam Ras: "27.000" per "butir"');
  expect(h.ditolak).toContain("tidak ada di tabel: Beras Medium");
});

test("siskaperbapo: setiap barang punya kode dan satuan yang cocok", () => {
  const satuan = new Map(KOMODITAS.map((k) => [k.kode, k.satuan]));
  const kode = Object.values(BARANG).map(([, k]) => k);
  expect(new Set(kode).size).toBe(kode.length);
  for (const [s, k] of Object.values(BARANG)) {
    expect(s).toBe(satuan.get(k) === "liter" ? "1 liter" : satuan.get(k));
  }
});

test("dsda: mm → cm, WIB → UTC, pos rusak ditolak tanpa menggagalkan yang lain", () => {
  const h = dsda.parse(readFixture("dsda"), buildMeta());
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

test("dsda: tanggal nol = pos tanpa bacaan, tanggal purba ditolak", () => {
  const isi = JSON.parse(readFixture("dsda").toString()).slice(0, 3);
  isi[1].TANGGAL = "0001-01-01T00:00:00";
  isi[2].TANGGAL = "1970-01-01T00:00:00";
  const h = dsda.parse(
    new TextEncoder().encode(JSON.stringify(isi)),
    buildMeta(),
  );
  expect(h.tma!.map((x) => x.posId)).toEqual(["1"]);
  expect(h.pos!.map((x) => x.posId)).toEqual(["1", "2"]);
  expect(h.ditolak).toEqual(["pos 3: waktu 1970-01-01T00:00:00"]);
});

test("petabencana: kosong diam saja, berisi memicu peringatan", () => {
  /** Respons PetaBencana tiruan berisi fitur `f`. */
  const encodeFeatures = (f: unknown[]) =>
    new TextEncoder().encode(JSON.stringify({ result: { features: f } }));
  expect(petabencana.parse(encodeFeatures([]), buildMeta())).toEqual({
    ditolak: [],
  });
  expect(() => petabencana.parse(encodeFeatures([{}]), buildMeta())).toThrow(
    "hidup lagi (1 pos)",
  );
});
