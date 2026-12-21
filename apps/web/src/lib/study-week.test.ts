import type { Unit } from "@lab/unit";
import { describe, expect, it } from "vitest";

import { formatDate, groupByWeek, weekName } from "./study-week";

/** Unit dengan field yang dipakai pengelompokan saja. */
const unit = (id: string, kirim?: string) => ({ id, kirim }) as Unit;

describe("weekName", () => {
  it.each([
    ["p1-m1", "Prasyarat 1"],
    ["f1-mg03-m2", "Fondasi I · Minggu 3"],
    ["j1-mg23-m1", "Harga pangan · Minggu 23"],
    ["z9-mg100-m1", "Z9 · Minggu 100"],
  ])("%s → %s", (id, nama) => expect(weekName(id)).toBe(nama));

  it("menolak id di luar pola", () => {
    expect(() => weekName("a6-macet")).toThrow("a6-macet");
  });
});

it("mengelompokkan menurut tanggal kirim, bukan urutan berkas", () => {
  const weeks = groupByWeek([
    unit("f1-mg01-m2", "2027-01-28"),
    unit("p1-m2", "2027-01-07"),
    unit("f1-mg01-m1", "2027-01-25"),
    unit("f1-mg02-m1"),
    unit("p1-m1", "2027-01-04"),
  ]);
  expect(weeks.map((w) => [w.name, w.units.map((u) => u.id)])).toEqual([
    ["Prasyarat 1", ["p1-m1", "p1-m2"]],
    ["Fondasi I · Minggu 1", ["f1-mg01-m1", "f1-mg01-m2"]],
    ["Fondasi I · Minggu 2", ["f1-mg02-m1"]],
  ]);
});

it("menulis tanggal dalam bahasa Indonesia tanpa bergeser zona waktu", () => {
  expect(formatDate("2027-01-04")).toBe("Senin, 4 Januari 2027");
});
