import { describe, expect, it } from "vitest";
import type { Decision } from "../src/notes.js";
import { formatReminder, formatSchedule } from "../src/schedule.js";
import { computeStage, type Evidence } from "../src/stage.js";
import { findEpisode } from "../src/units.js";
import { createRepository } from "./helpers.js";

/** Bukti kosong yang ditimpa sebagian. */
const evidence = (b: Partial<Evidence>, ...k: Decision[]): Evidence => ({
  naskah: false,
  vo: {},
  kode: false,
  final: false,
  keputusan: new Set(k),
  ...b,
});
/** Satu scene dengan keadaan VO tertentu. */
const voice = (vo: "cocok" | "menunggu" | "beda") => ({
  S1: { sidik: "x", karakter: 1, vo, take: false },
});

describe("tahap dihitung dari bukti", () => {
  it.each([
    [evidence({}), "rencana", []],
    [evidence({ naskah: true }), "naskah", ["persetujuan naskah"]],
    [evidence({ naskah: true, vo: voice("menunggu") }, "naskah"), "vo", []],
    [
      evidence({ naskah: true, vo: voice("beda"), kode: true }, "naskah"),
      "animasi",
      ["VO S1", "QA"],
    ],
    [
      evidence(
        { naskah: true, vo: voice("cocok"), kode: true, final: true },
        "naskah",
        "qa",
      ),
      "final",
      [],
    ],
    [evidence({}, "unggah"), "terbit", []],
  ])("%#", (b, tahap, kurang) => {
    expect(computeStage(b)).toEqual({ tahap, kurang });
  });

  it("Drive tidak terjangkau tidak dianggap final", () => {
    const b = evidence({ naskah: true, kode: true, final: undefined });
    expect(computeStage(b).tahap).toBe("animasi");
  });
});

it("jadwal dan pengingat berasal dari unit", () => {
  const u = findEpisode(createRepository(), "cabai");
  const animasi = new Map([[u.id, { tahap: "animasi" as const, kurang: [] }]]);
  const terbit = new Map([[u.id, { tahap: "terbit" as const, kurang: [] }]]);

  expect(formatReminder([u], animasi, "2027-01-10")).toBeUndefined();
  const ingat = formatReminder([u], animasi, "2027-02-01")!;
  expect(ingat).toContain("tayang 12 hari lagi");
  expect(ingat).toContain("tenggat 6 Feb");
  // sudah terjadwal: tinggal postingan jawaban
  expect(formatReminder([u], terbit, "2027-02-01")).toBeUndefined();
  expect(formatReminder([u], terbit, "2027-02-15")).toContain(
    "postingan 20 Feb",
  );
  expect(formatSchedule([u], [], animasi, "2027-02-20")).toContain("13 Feb");
  expect(formatSchedule([u], [], animasi, "2027-02-21")).not.toContain(
    "13 Feb",
  );
});
