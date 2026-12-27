import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  GRADES,
  LEVELS,
  MAX_EXPLANATION,
  newReportId,
  readReport,
  STEPS,
  WORKSHEETS,
} from "../src/lib/worksheet-report";
import { loadScript } from "./fake-google";

const valid = {
  worksheet: "weton",
  grade: "6",
  before: 2,
  after: 3,
  lastStep: 4,
  explanation: "Karena 35 ada di kelipatan 7 dan 5.",
  website: "",
};

/** Badan permintaan dengan id baru; `changes` mengganti sebagian isian yang sah. */
function body(changes: Record<string, unknown> = {}): string {
  return JSON.stringify({ id: newReportId(), ...valid, ...changes });
}

let script: ReturnType<typeof loadScript>;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-01-23T02:00:00Z") });
  script = loadScript();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Code.gs", () => {
  it("memakai pilihan dan batas yang sama dengan form", () => {
    expect(script.constant("WORKSHEETS")).toEqual(WORKSHEETS);
    expect(script.constant("GRADES")).toEqual(GRADES);
    expect(script.constant("LEVELS")).toEqual(
      LEVELS.map(({ value }) => (value ? Number(value) : null)),
    );
    expect(script.constant("STEPS")).toEqual(
      STEPS.map(({ value }) => Number(value)),
    );
    expect(script.constant("MAX_EXPLANATION")).toBe(MAX_EXPLANATION);
  });

  it("menulis satu laporan sebagai satu baris di bawah judul kolom", () => {
    expect(script.post(body())).toEqual({ ok: true });
    expect(script.rows()).toEqual([
      [
        "Waktu",
        "Lembar",
        "Kelas",
        "Sebelum",
        "Sesudah",
        "Langkah terakhir",
        "Penjelasan",
      ],
      [
        new Date("2027-01-23T02:00:00Z"),
        "weton",
        "6",
        2,
        3,
        4,
        "'Karena 35 ada di kelipatan 7 dan 5.",
      ],
    ]);
  });

  it("mengosongkan sel untuk angka dan kalimat yang tidak diisi", () => {
    script.post(body({ before: null, after: null, explanation: "" }));
    expect(script.rows()[1].slice(3)).toEqual(["", "", 4, ""]);
  });

  it("tidak mencatat dua kali laporan yang dikirim ulang", () => {
    const same = body();
    expect(script.post(same)).toEqual({ ok: true });
    expect(script.post(same)).toEqual({ ok: true });
    expect(script.rows()).toHaveLength(2);
  });

  it("menyimpan teks yang mirip rumus sebagai teks biasa", () => {
    script.post(body({ explanation: '=IMPORTRANGE("x";"A1")' }));
    expect(script.rows()[1].at(-1)).toBe('\'=IMPORTRANGE("x";"A1")');
  });

  it.each([
    ["lembar yang tidak dikenal", { worksheet: "lain" }],
    ["kelas di luar pilihan", { grade: "10" }],
    ["angka di luar 1–4", { before: 5 }],
    ["angka berupa teks", { after: "3" }],
    ["langkah di luar 1–4", { lastStep: 0 }],
    ["kalimat terlalu panjang", { explanation: "a".repeat(301) }],
    ["kalimat yang bukan teks", { explanation: ["a"] }],
    ["id yang bukan buatan form", { id: "1" }],
    ["badan terlalu panjang", { tambahan: "a".repeat(2000) }],
  ])("menolak %s", (_, changes) => {
    expect(script.post(body(changes))).toEqual({ ok: false, error: "invalid" });
    expect(script.rows()).toEqual([]);
  });

  it("menolak badan yang bukan JSON", () => {
    expect(script.post("halo").ok).toBe(false);
    expect(script.rows()).toEqual([]);
  });

  it("membuang laporan yang mengisi kotak tersembunyi", () => {
    expect(script.post(body({ website: "x" }))).toEqual({ ok: true });
    expect(script.rows()).toEqual([]);
  });

  it("berhenti di 100 laporan per jam, lalu menerima lagi di jam berikutnya", () => {
    for (let i = 0; i < 100; i++) script.post(body());
    expect(script.post(body())).toEqual({ ok: false, error: "busy" });
    expect(script.rows()).toHaveLength(101);

    vi.advanceTimersByTime(3600 * 1000);
    expect(script.post(body())).toEqual({ ok: true });
  });

  it("tidak mengaku tersimpan bila spreadsheet gagal ditulis, dan bisa dicoba lagi", () => {
    const same = body();
    script.get();
    script.state.writable = false;
    expect(script.post(same)).toEqual({ ok: false, error: "internal" });

    script.state.writable = true;
    expect(script.post(same)).toEqual({ ok: true });
    expect(script.rows()).toHaveLength(2);
  });

  it("doGet menyiapkan tab laporan satu kali saja", () => {
    expect(script.get()).toEqual({ ok: true });
    expect(script.get()).toEqual({ ok: true });
    expect(script.rows()).toHaveLength(1);
  });
});

describe("saringan kalimat di form dan di Code.gs sepakat", () => {
  it.each([
    [true, "Karena 7 14 21 28 35 dan 5 10 15 20 25 30 35 bertemu di 35"],
    [true, "0 8 16 24 32 40 selalu genap, jadi 7-14-21-28-35 tidak ikut"],
    [true, "4 dan 6 sama-sama habis dibagi 2.jadi lebih cepat"],
    [true, "28+62 bukan kelipatan 7"],
    [false, "lihat https://contoh.id"],
    [false, "buka www.contoh.id"],
    [false, "tanya ibu@contoh.id"],
    [false, "hubungi 0812-3456-7890"],
    [false, "hubungi +62 812 3456 7890"],
  ])("%s: %s", (allowed, explanation) => {
    const form = new FormData();
    form.set("grade", "6");
    form.set("before", "2");
    form.set("lastStep", "4");
    form.set("after", "3");
    form.set("explanation", explanation);
    expect("report" in readReport("weton", form)).toBe(allowed);
    expect(script.post(body({ explanation })).ok).toBe(allowed);
  });
});
