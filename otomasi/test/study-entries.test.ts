import { cpSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Commands } from "../src/commands.js";
import { loadGrades } from "../src/grade-store.js";
import { pullStudyEntries } from "../src/study-entries.js";
import { loadFeedback } from "../src/worklist.js";
import { createContext, createRepository } from "./helpers.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Nilai satu soal P1-M1 pada menit ke-`menit`. */
const grade = (menit: number, latihan: string, nilai: string) => ({
  id: String(menit),
  unit: "p1-m1",
  waktu: `2027-01-04T01:${String(menit).padStart(2, "0")}:00.000Z`,
  jenis: "nilai",
  latihan,
  nilai,
});

/** Konteks dengan unit p1-m1 dan API tiruan berisi `baris`, dua per halaman. */
function setup(baris: object[], status = 200) {
  const akar = createRepository();
  cpSync(
    path.join(AKAR, "unit/p1-m1.toml"),
    path.join(akar, "unit/p1-m1.toml"),
  );
  const k = createContext(akar);
  k.apiBelajar = { url: "https://api.uji", kode: "rahasia" };
  const ambil = vi.fn(async (url: string) => {
    if (status !== 200) return new Response("{}", { status });
    const after = Number(new URL(url).searchParams.get("after"));
    const next = Math.min(after + 2, baris.length);
    return Response.json({
      entries: baris.slice(after, next),
      next,
      more: next < baris.length,
    });
  });
  vi.stubGlobal("fetch", ambil);
  return { k, ambil, catatan: k.config.catatan };
}
afterEach(() => vi.unstubAllGlobals());

describe("nilai dari portal", () => {
  it("masuk mui-catatan dalam bentuk yang dibaca skor dan daftar kerja", async () => {
    const { k, ambil, catatan } = setup([
      grade(1, "p1-m1-l1-01", "x"),
      grade(2, "p1-m1-l1-02", "?"),
      grade(3, "p1-m1-l1-01", "b"),
      grade(5, "p1-m1-l1-02", ""),
      {
        id: "4",
        unit: "p1-m1",
        waktu: "2027-01-04T01:04:00.000Z",
        jenis: "catatan",
        teks: "Soal 2 aneh",
      },
    ]);
    expect(await pullStudyEntries(k)).toBe(5);
    expect(Object.fromEntries(loadGrades(catatan, "p1-m1"))).toEqual({
      "p1-m1-l1-01": "b",
      "p1-m1-l1-02": "-",
    });
    expect(loadFeedback(catatan)).toMatchObject([
      { jenis: "catatan", unit: "p1-m1" },
    ]);

    // Jalan berikutnya mulai dari posisi terakhir.
    expect(await pullStudyEntries(k)).toBe(0);
    expect(ambil.mock.lastCall![0]).toContain("after=5");
  });

  it("aman diulang bila proses mati sebelum posisi dicatat", async () => {
    const { k, catatan } = setup([grade(1, "p1-m1-l1-01", "b")]);
    await pullStudyEntries(k);
    k.config.antrean = path.join(k.config.akar, "kerja"); // posisi hilang
    await pullStudyEntries(k);
    expect(readdirSync(path.join(catatan, "nilai"))).toHaveLength(1);
  });

  it("unit tak dikenal dilaporkan sekali dan tidak menahan yang lain", async () => {
    const { k, catatan } = setup([
      { ...grade(1, "p9-m9-l1-01", "b"), unit: "p9-m9" },
      grade(2, "p1-m1-l1-01", "b"),
    ]);
    expect(await pullStudyEntries(k)).toBe(1);
    await pullStudyEntries(k);
    expect(k.pesan).toHaveLength(1);
    expect(loadGrades(catatan, "p1-m1").size).toBe(1);
  });

  it("segarkan: API mati dilewati, kode salah dilaporkan setelah kerja lain selesai", async () => {
    const mati = setup([], 502).k;
    await new Commands(mati).refresh();

    const salah = setup([], 401).k;
    await expect(new Commands(salah).refresh()).rejects.toThrow(
      "LAB_BELAJAR_KODE",
    );
    expect(salah.perintah.some((p) => p.includes("sinkron"))).toBe(true);
  });

  it("tanpa kode di .env tidak menghubungi API", async () => {
    const { k, ambil } = setup([]);
    delete k.apiBelajar;
    expect(await pullStudyEntries(k)).toBe(0);
    expect(ambil).not.toHaveBeenCalled();
  });
});
