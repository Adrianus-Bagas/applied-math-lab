import { migrateLab } from "@lab/db/lab";
import { startTestServer } from "@lab/db/testing";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { readConfig } from "../src/config.js";

const ASAL = "https://applied-math-lab.portfolio-bagas.tech";
const KODE = "kode-uji-yang-cukup-panjang";

let server: Awaited<ReturnType<typeof startTestServer>>;
let databaseUrl: string;
let app: NestExpressApplication;
let dasar: string;

/** Nyalakan API di port acak, dengan atau tanpa kode pribadi. */
async function startApp(kodeBelajar?: string) {
  const a = await createApp(
    {
      databaseUrl,
      port: 0,
      asalWeb: [ASAL],
      versi: "uji",
      ...(kodeBelajar ? { kodeBelajar } : {}),
    },
    ["fatal"],
  );
  await a.listen(0, "127.0.0.1");
  return { a, url: `${await a.getUrl()}/belajar/entries` };
}

beforeAll(async () => {
  server = await startTestServer();
  databaseUrl = await server.createDatabase();
  await migrateLab(databaseUrl);
  ({ a: app, url: dasar } = await startApp(KODE));
}, 120_000);
afterAll(async () => {
  await app.close();
  await server.stop();
});

/** Nilai sah dengan id berakhiran `n`. */
const grade = (n: number, ubah: object = {}) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  unit: "p1-m1",
  waktu: "2027-01-04T01:00:00.000Z",
  jenis: "nilai",
  latihan: "p1-m1-l1-01",
  nilai: "b",
  ...ubah,
});
/** POST dengan kode pribadi. */
const post = (entries: unknown, kode = KODE) =>
  fetch(dasar, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${kode}`,
    },
    body: JSON.stringify({ entries }),
  });
/** GET setelah satu posisi. */
const list = (after: number | string) =>
  fetch(`${dasar}?after=${after}`, {
    headers: { Authorization: `Bearer ${KODE}` },
  });

/** Isi GET yang berhasil. */
const read = async (after: number) =>
  (await (await list(after)).json()) as {
    entries: unknown[];
    next: number;
    more: boolean;
  };

describe("kode pribadi", () => {
  it("menolak tanpa kode dan dengan kode salah, untuk baca dan tulis", async () => {
    expect((await fetch(dasar)).status).toBe(401);
    expect((await post([grade(1)], "salah")).status).toBe(401);
    expect((await post([grade(1)], `${KODE}x`)).status).toBe(401);
  });

  it("kode belum dipasang: 503, rute lain tetap jalan", async () => {
    const { a, url } = await startApp();
    try {
      const headers = { Authorization: "Bearer undefined" };
      expect((await fetch(url, { headers })).status).toBe(503);
      expect((await fetch(new URL("/readyz", url))).status).toBe(200);
    } finally {
      await a.close();
    }
  });

  it("kode pendek ditolak saat menyala; kosong berarti mati", () => {
    const env = { DATABASE_URL: "postgres://x" };
    expect(() => readConfig({ ...env, LAB_BELAJAR_KODE: "pendek" })).toThrow(
      "minimal 20",
    );
    expect(readConfig({ ...env, LAB_BELAJAR_KODE: "" })).not.toHaveProperty(
      "kodeBelajar",
    );
  });

  it("preflight portal mengizinkan header Authorization", async () => {
    const res = await fetch(dasar, {
      method: "OPTIONS",
      headers: {
        Origin: ASAL,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    expect(res.headers.get("access-control-allow-origin")).toBe(ASAL);
    expect(res.headers.get("access-control-allow-headers")).toContain(
      "authorization",
    );
  });
});

describe("isi kiriman", () => {
  it.each([
    ["bukan daftar", "x"],
    ["kosong", []],
    ["terlalu banyak", Array.from({ length: 51 }, (_, i) => grade(i))],
    ["nilai tak dikenal", [grade(1, { nilai: "z" })]],
    ["latihan milik unit lain", [grade(1, { latihan: "p1-m2-l1-01" })]],
    ["unit berisi jalur", [grade(1, { unit: "../x" })]],
    ["waktu bukan ISO UTC", [grade(1, { waktu: "4 Jan 2027" })]],
    ["id bukan UUID", [grade(1, { id: "1" })]],
    ["catatan kosong", [grade(1, { jenis: "catatan", teks: " " })]],
    ["satu salah membatalkan semua", [grade(1), grade(2, { jenis: "lain" })]],
  ])("menolak %s", async (_, entries) => {
    expect((await post(entries)).status).toBe(422);
    expect((await read(0)).entries).toEqual([]);
  });

  it("menyimpan sekali walau dikirim ulang, dan membaca dari posisi terakhir", async () => {
    const catatan = {
      id: grade(3).id,
      unit: "p1-m1",
      waktu: "2027-01-04T02:00:00.000Z",
      jenis: "catatan",
      teks: "Soal 4: kenapa ∀?",
    };
    expect((await post([grade(1), grade(2)])).status).toBe(200);
    expect((await post([grade(1), grade(2), catatan])).status).toBe(200);

    const semua = await read(0);
    expect(semua.entries).toEqual([grade(1), grade(2), catatan]);
    expect(semua.more).toBe(false);
    expect((await read(semua.next)).entries).toEqual([]);

    await post([grade(4, { asing: 1, nilai: "" })]);
    const baru = await read(semua.next);
    expect(baru.entries).toEqual([grade(4, { nilai: "" })]); // field asing dibuang
  });

  it.each(["-1", "abc", "1.5"])("menolak after=%s", async (after) => {
    expect((await list(after)).status).toBe(422);
  });
});
