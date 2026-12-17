import { describe, expect, it } from "vitest";
import { computeScore, type Exercise, parseGrades } from "../src/score.js";

/** Latihan dengan level berurutan; L1–L2 berkartu Anki. */
function buildExercises(...level: number[]): Exercise[] {
  return level.map((l, i) => ({
    id: `p1-m1-l${l}-0${i + 1}`,
    level: `L${l}`,
    review: l <= 2,
    fixture: false,
  }));
}

/** Skor langsung dari level dan kode. */
function scoreOf(level: number[], kode: string) {
  const latihan = buildExercises(...level);
  return computeScore(latihan, parseGrades(latihan, kode));
}

describe("skor", () => {
  it("cocok dengan contoh hitung tangan OTOMASI_V3 §8", () => {
    // (1 + 1 + 1 + 0 + 3) / (1 + 1 + 2 + 2 + 3) = 6/9, disimpan ×2
    expect(scoreOf([1, 1, 2, 2, 3, 3, 4], "bbsxb-?")).toEqual({
      pembilang: 12,
      penyebut: 18,
      putusan: "remedial",
      ulang: ["p1-m1-l2-03", "p1-m1-l2-04"],
      periksa: ["p1-m1-l4-07"],
    });
  });

  it("tepat 70% bukan remedial", () => {
    expect(scoreOf([4, 3, 3], "bbx").putusan).toBe("lanjut");
    expect(scoreOf([4, 3, 3], "bsx").putusan).toBe("remedial");
  });

  it("tepat 1/3 kosong masih cukup, lebih dari itu tidak", () => {
    expect(scoreOf([1, 2], "-b").putusan).toBe("lanjut");
    expect(scoreOf([2, 3], "-b").putusan).toBe("kurang-data");
  });

  it("semua ? = belum ada data, bukan 0%", () => {
    expect(scoreOf([1, 2], "??").putusan).toBe("kurang-data");
  });
});

it.each([
  ["bb", "2 huruf"],
  ["bbz", "hanya boleh"],
  ["", "hanya boleh"],
])("menolak kode %j", (kode, petunjuk) => {
  expect(() => parseGrades(buildExercises(1, 1, 2), kode)).toThrow(petunjuk);
});
