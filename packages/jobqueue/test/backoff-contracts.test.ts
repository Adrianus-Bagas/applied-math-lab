import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  Contracts,
  InvalidPayloadError,
  retryDelay,
  UnknownKindError,
} from "../src/index.js";

describe("retryDelay", () => {
  it("menggandakan jeda sampai batas, hasil di [d/2, d)", () => {
    // dasar 5, maks 300: d = 5, 10, 20, …, 160, lalu 320 → 300.
    for (const [k, d] of [
      [1, 5],
      [2, 10],
      [6, 160],
      [7, 300],
      [5000, 300],
    ] as const) {
      expect(retryDelay(k, { random: () => 0 })).toBe(d / 2);
      expect(retryDelay(k, { random: () => 0.5 })).toBe(0.75 * d);
    }
  });
  it("menolak parameter tidak sah", () => {
    expect(() => retryDelay(0)).toThrow(RangeError);
    expect(() => retryDelay(1, { dasar: 10, maks: 5 })).toThrow(RangeError);
  });
});

describe("Contracts", () => {
  const k = Contracts.fromDefault();
  const KIND = "lab.stats.summary";

  it("menerima payload sah, termasuk batas seed 2^53 − 1", () => {
    k.validate(KIND, 1, { n: 1, seed: 0 });
    k.validate(KIND, 1, { n: 10_000_000, seed: Number.MAX_SAFE_INTEGER });
    expect(k.hasKind(KIND)).toBe(true);
    expect(k.hasKind("lab.stats")).toBe(false);
  });

  it.each([
    [[]],
    [null],
    [{ n: 1 }],
    [{ n: 0, seed: 1 }],
    [{ n: 1.5, seed: 1 }],
    [{ n: 1, seed: 1, lain: 1 }],
  ])("menolak %j", (payload) => {
    expect(() => k.validate(KIND, 1, payload)).toThrow(InvalidPayloadError);
  });

  it("membedakan kind dan versi yang tidak ada", () => {
    expect(() => k.validate(KIND, 2, {})).toThrow(UnknownKindError);
    expect(() => k.validate("tidak.ada", 1, {})).toThrow(UnknownKindError);
  });

  it("gagal saat mulai bila folder kosong atau nama berkas salah", () => {
    const d = mkdtempSync(join(tmpdir(), "kontrak-"));
    expect(() => Contracts.fromFolder(d)).toThrow(/tidak ada skema/);
    writeFileSync(join(d, "Salah.schema.json"), "{}");
    expect(() => Contracts.fromFolder(d)).toThrow(/pola/);
  });
});
