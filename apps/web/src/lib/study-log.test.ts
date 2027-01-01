import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  latestGrades,
  parseLog,
  readRaw,
  record,
  setCode,
  type StudyEntry,
  sync,
} from "./study-log";

const KODE = "kode-uji-yang-panjang";

/** API tiruan: menyimpan kiriman menurut id, seperti tabel study_entries. */
function createServer() {
  const server = {
    isDown: false,
    rows: [] as StudyEntry[],
    fetch: vi.fn(async (url: string, init: RequestInit) => {
      if (server.isDown) throw new TypeError("Failed to fetch");
      const auth = (init.headers as Record<string, string>).Authorization;
      if (auth !== `Bearer ${KODE}`) return new Response("{}", { status: 401 });
      if (init.method === "POST") {
        const { entries } = JSON.parse(init.body as string) as {
          entries: StudyEntry[];
        };
        for (const e of entries)
          if (!server.rows.some((r) => r.id === e.id)) server.rows.push(e);
        return Response.json({ saved: entries.length });
      }
      const after = Number(new URL(url).searchParams.get("after"));
      return Response.json({
        entries: server.rows.slice(after),
        next: server.rows.length,
        more: false,
      });
    }),
  };
  return server;
}

let server: ReturnType<typeof createServer>;
beforeEach(() => {
  const isi = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => isi.get(k) ?? null,
    setItem: (k: string, v: string) => void isi.set(k, v),
    removeItem: (k: string) => void isi.delete(k),
  });
  server = createServer();
  vi.stubGlobal("fetch", server.fetch);
});
afterEach(() => vi.unstubAllGlobals());

/** Nilai satu soal P1-M1. */
const grade = (nilai: "b" | "s" | "x") =>
  record({ unit: "p1-m1", jenis: "nilai", latihan: "p1-m1-l1-01", nilai });
const local = () => parseLog(readRaw());

describe("pengiriman nilai", () => {
  it("API mati: tersimpan di perangkat, lalu terkirim saat API hidup", async () => {
    server.isDown = true;
    expect(await setCode(KODE)).toBe("offline");
    grade("s");
    grade("b");
    expect(await sync()).toBe("offline");
    expect(local().unsent).toHaveLength(2);
    expect(latestGrades(local().entries, "p1-m1").size).toBe(1);

    server.isDown = false;
    expect(await sync()).toBe("idle");
    expect(local().unsent).toEqual([]);
    expect(server.rows).toHaveLength(2);
    expect(local().entries).toHaveLength(2); // yang diambil kembali tidak digandakan
  });

  it("lebih banyak dari satu kiriman tetap habis terkirim", async () => {
    server.isDown = true;
    await setCode(KODE);
    for (let i = 0; i < 12; i++) grade(i % 2 ? "b" : "x");
    await sync();
    server.isDown = false;
    await sync();
    expect(server.rows).toHaveLength(12);
  });

  it("kode salah tidak membuang nilai", async () => {
    await setCode("salah");
    grade("b");
    expect(await sync()).toBe("denied");
    expect(local().unsent).toHaveLength(1);
    expect(await setCode(KODE)).toBe("idle");
    expect(server.rows).toHaveLength(1);
  });

  it("nilai dari perangkat lain ikut terbaca", async () => {
    server.rows.push({
      id: "x",
      unit: "p1-m1",
      waktu: "2027-01-04T01:00:00.000Z",
      jenis: "nilai",
      latihan: "p1-m1-l1-02",
      nilai: "?",
    });
    await setCode(KODE);
    expect(latestGrades(local().entries, "p1-m1").get("p1-m1-l1-02")).toBe("?");
  });
});

it("nilai terakhir ditentukan waktu pengisian, bukan urutan tiba", () => {
  const e = (waktu: string, nilai: "b" | "x"): StudyEntry => ({
    id: waktu,
    unit: "p1-m1",
    waktu,
    jenis: "nilai",
    latihan: "p1-m1-l1-01",
    nilai,
  });
  const entries = [
    e("2027-01-04T02:00:00.000Z", "b"),
    e("2027-01-04T01:00:00.000Z", "x"),
  ];
  expect(latestGrades(entries, "p1-m1").get("p1-m1-l1-01")).toBe("b");
});

it("nilai yang dibatalkan hilang, lalu bisa diisi lagi", () => {
  /** Nilai terakhir soal 1 setelah satu isian baru. */
  const after = (nilai: "b" | "") => {
    vi.setSystemTime(Date.now() + 1000);
    record({ unit: "p1-m1", jenis: "nilai", latihan: "p1-m1-l1-01", nilai });
    return latestGrades(local().entries, "p1-m1").get("p1-m1-l1-01");
  };
  vi.useFakeTimers();
  try {
    expect([after("b"), after(""), after("b")]).toEqual(["b", undefined, "b"]);
  } finally {
    vi.useRealTimers();
  }
});

it("penyimpanan rusak dibaca sebagai kosong", () => {
  expect(parseLog("{rusak")).toEqual(parseLog(null));
});
