import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  jedaRetry,
  KindTidakDikenal,
  Kontrak,
  PayloadTidakSah,
} from "../src/index.js";

describe("jedaRetry", () => {
  it("menggandakan jeda sampai batas, hasil di [d/2, d)", () => {
    // dasar 5, maks 300: d = 5, 10, 20, …, 160, lalu 320 → 300.
    for (const [k, d] of [
      [1, 5],
      [2, 10],
      [6, 160],
      [7, 300],
      [5000, 300],
    ] as const) {
      expect(jedaRetry(k, { acak: () => 0 })).toBe(d / 2);
      expect(jedaRetry(k, { acak: () => 0.5 })).toBe(0.75 * d);
    }
  });
  it("menolak parameter tidak sah", () => {
    expect(() => jedaRetry(0)).toThrow(RangeError);
    expect(() => jedaRetry(1, { dasar: 10, maks: 5 })).toThrow(RangeError);
  });
});

describe("Kontrak", () => {
  const k = Kontrak.bawaan();
  const KIND = "lab.stats.summary";

  it("menerima payload sah, termasuk batas seed 2^53 − 1", () => {
    k.periksa(KIND, 1, { n: 1, seed: 0 });
    k.periksa(KIND, 1, { n: 10_000_000, seed: Number.MAX_SAFE_INTEGER });
    expect(k.punyaKind(KIND)).toBe(true);
    expect(k.punyaKind("lab.stats")).toBe(false);
  });

  it.each([
    [[]],
    [null],
    [{ n: 1 }],
    [{ n: 0, seed: 1 }],
    [{ n: 1.5, seed: 1 }],
    [{ n: 1, seed: 1, lain: 1 }],
  ])("menolak %j", (payload) => {
    expect(() => k.periksa(KIND, 1, payload)).toThrow(PayloadTidakSah);
  });

  it("membedakan kind dan versi yang tidak ada", () => {
    expect(() => k.periksa(KIND, 2, {})).toThrow(KindTidakDikenal);
    expect(() => k.periksa("tidak.ada", 1, {})).toThrow(KindTidakDikenal);
  });

  it("gagal saat mulai bila folder kosong atau nama berkas salah", () => {
    const d = mkdtempSync(join(tmpdir(), "kontrak-"));
    expect(() => Kontrak.dariFolder(d)).toThrow(/tidak ada skema/);
    writeFileSync(join(d, "Salah.schema.json"), "{}");
    expect(() => Kontrak.dariFolder(d)).toThrow(/pola/);
  });
});
