import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Unit } from "@lab/unit";
import { describe, expect, it } from "vitest";
import { Commands } from "../src/commands.js";
import { saveEvent } from "../src/notes.js";
import {
  buildWorklist,
  doneKey,
  doneTimes,
  type GradeAt,
  loadDone,
  loadGradeHistory,
  saveWorklist,
  scenesNeedingAnimation,
  type WorklistInput,
} from "../src/worklist.js";
import { createContext, createRepository, write } from "./helpers.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Unit materi tiruan: empat latihan L1–L4 (bobot 1–4). */
function unit(id: string, kirim: string): Unit {
  return {
    id,
    kirim,
    latihan: [1, 2, 3, 4].map((n) => ({
      id: `${id}-l${n}-0${n}`,
      level: `L${n}`,
    })),
  } as unknown as Unit;
}

/** Bukti kosong pada 20 Jan 2027, ditimpa sebagian oleh tiap tes. */
function input(ubah: Partial<WorklistInput> = {}): WorklistInput {
  return {
    hari: "2027-01-20",
    materi: [],
    nilai: new Map(),
    umpan: [],
    unitBelajar: new Set(["p1-m1", "p1-m2"]),
    selesai: new Map(),
    cues: [],
    animasi: [],
    ...ubah,
  };
}

/** Nilai satu unit dari kode `bbx?`, semua pada `waktu`. */
function grades(u: Unit, kode: string, waktu: string): Map<string, GradeAt> {
  return new Map(
    u.latihan!.map((l, i) => [
      l.id,
      { nilai: kode[i] as GradeAt["nilai"], waktu },
    ]),
  );
}

describe("daftar kerja Claude", () => {
  it("kosong bila tidak ada bukti", () => {
    expect(buildWorklist(input())).toEqual([]);
  });

  it("TERLAMBAT: belum ditulis, belum terkirim, kirim ≤ 3 hari lagi (atau sudah lewat)", () => {
    const m = (id: string, kirim: string, tex = false, terkirim = false) => ({
      unit: unit(id, kirim),
      tex,
      terkirim,
    });
    const d = buildWorklist(
      input({
        materi: [
          m("a", "2027-01-18"),
          m("b", "2027-01-23"),
          m("c", "2027-01-24"),
          m("d", "2027-01-21", true),
          m("e", "2027-01-19", false, true),
        ],
      }),
    );
    expect(d).toEqual([
      { jenis: "TERLAMBAT", sasaran: "a", ket: "kirim 2027-01-18" },
      { jenis: "TERLAMBAT", sasaran: "b", ket: "kirim 2027-01-23" },
    ]);
  });

  it("ERRATA hilang setelah selesai, muncul lagi bila ? diberikan ulang sesudahnya", () => {
    const u = unit("p1-m1", "2027-01-04");
    const nilai = new Map([
      ["p1-m1", grades(u, "bb?b", "2027-01-10T00:00:00Z")],
    ]);
    expect(buildWorklist(input({ nilai })).map((i) => i.sasaran)).toEqual([
      "p1-m1-l3-03",
    ]);
    const selesai = new Map([["errata/p1-m1-l3-03", "2027-01-11T00:00:00Z"]]);
    expect(buildWorklist(input({ nilai, selesai }))).toEqual([]);
    const lagi = new Map([
      ["p1-m1", grades(u, "bb?b", "2027-01-12T00:00:00Z")],
    ]);
    expect(buildWorklist(input({ nilai: lagi, selesai }))).toHaveLength(1);
  });

  it("CATATAN hanya untuk unit Belajar; LAPOR selalu; keduanya hilang setelah selesai", () => {
    const umpan = [
      { jalur: "umpan/2__lapor.json", jenis: "lapor" as const, waktu: "x" },
      {
        jalur: "umpan/1__p1-m2.json",
        jenis: "catatan" as const,
        unit: "p1-m2",
        waktu: "x",
      },
      {
        jalur: "umpan/3__a2-cabai.json",
        jenis: "catatan" as const,
        unit: "a2-cabai",
        waktu: "x",
      },
    ];
    expect(buildWorklist(input({ umpan }))).toEqual([
      { jenis: "CATATAN", sasaran: "umpan/1__p1-m2.json", ket: "p1-m2" },
      { jenis: "LAPOR", sasaran: "umpan/2__lapor.json" },
    ]);
    const selesai = new Map([["umpan/2__lapor.json", "2027-01-20T00:00:00Z"]]);
    expect(
      buildWorklist(input({ umpan, selesai })).map((i) => i.jenis),
    ).toEqual(["CATATAN"]);
  });

  it("REMEDIAL: skor < 70% dan materi berikutnya sudah ditulis tetapi belum terkirim", () => {
    const a = unit("p1-m1", "2027-01-04");
    const b = unit("p1-m2", "2027-01-07");
    // bxxb: (1 + 4) / 10 = 50% → remedial.
    const nilai = new Map([
      ["p1-m1", grades(a, "bxxb", "2027-01-05T00:00:00Z")],
    ]);
    const materi = (tex: boolean, terkirim: boolean) => [
      { unit: a, tex: true, terkirim: true },
      { unit: b, tex, terkirim },
    ];
    expect(
      buildWorklist(input({ nilai, materi: materi(true, false) })),
    ).toEqual([{ jenis: "REMEDIAL", sasaran: "p1-m1", ket: "→ p1-m2" }]);
    // Belum ditulis → tugas produksi yang menambahkan remedial; sudah terkirim → terlambat.
    expect(
      buildWorklist(
        input({ nilai, materi: materi(false, false), hari: "2027-01-01" }),
      ),
    ).toEqual([]);
    expect(buildWorklist(input({ nilai, materi: materi(true, true) }))).toEqual(
      [],
    );
    // bbbx: 6/10 = 60% → masih remedial; bbbb: lanjut.
    const lulus = new Map([
      ["p1-m1", grades(a, "bbbb", "2027-01-05T00:00:00Z")],
    ]);
    expect(
      buildWorklist(input({ nilai: lulus, materi: materi(true, false) })),
    ).toEqual([]);
  });

  it("urutan prioritas dan format berkas", () => {
    const d = buildWorklist(
      input({
        cues: ["kanal/episodes/tka"],
        animasi: [
          {
            folder: "belajar/video/mg03_proyeksi",
            unit: "f1-mg03-m1",
            scene: ["S2", "S3"],
          },
        ],
        umpan: [{ jalur: "umpan/1__lapor.json", jenis: "lapor", waktu: "x" }],
        materi: [
          { unit: unit("p2-m1", "2027-01-21"), tex: false, terkirim: false },
        ],
      }),
    );
    expect(d.map((i) => i.jenis)).toEqual([
      "TERLAMBAT",
      "CUES",
      "LAPOR",
      "ANIMASI",
    ]);
    expect(d.map(doneKey)).toEqual([
      undefined,
      undefined,
      "umpan/1__lapor.json",
      undefined,
    ]);
  });
});

describe("berkas tugas-claude.txt", () => {
  it("hanya ditulis ulang bila isinya berubah", () => {
    const catatan = path.join(createRepository(), "catatan");
    const isi = () =>
      readFileSync(path.join(catatan, "tugas-claude.txt"), "utf8");
    expect(saveWorklist(catatan, [], "2027-01-20 10:00 WIB")).toBe(true);
    expect(isi()).toContain("# diperbarui 2027-01-20 10:00 WIB\nKOSONG\n");
    expect(saveWorklist(catatan, [], "2027-01-20 10:30 WIB")).toBe(false);
    const item = [{ jenis: "LAPOR" as const, sasaran: "umpan/1__lapor.json" }];
    expect(saveWorklist(catatan, item, "2027-01-20 11:00 WIB")).toBe(true);
    expect(isi().split("\n").slice(-3)).toEqual([
      "# diperbarui 2027-01-20 11:00 WIB",
      "LAPOR umpan/1__lapor.json",
      "",
    ]);
  });
});

describe("membaca mui-catatan", () => {
  it("nilai terakhir per latihan dengan waktunya; selesai yang rusak dilewati", () => {
    const catatan = path.join(createRepository(), "catatan");
    saveEvent(catatan, "nilai", "p1-m1", {
      versi: 1,
      unit: "p1-m1",
      waktu: "2027-01-06T00:00:00Z",
      hasil: { "p1-m1-l1-01": "?" },
    } as { waktu: string });
    saveEvent(catatan, "nilai", "p1-m1", {
      versi: 1,
      unit: "p1-m1",
      waktu: "2027-01-05T00:00:00Z",
      hasil: { "p1-m1-l1-01": "b", "p1-m1-l1-02": "x" },
    } as { waktu: string });
    expect(loadGradeHistory(catatan).get("p1-m1")).toEqual(
      new Map([
        ["p1-m1-l1-01", { nilai: "?", waktu: "2027-01-06T00:00:00Z" }],
        ["p1-m1-l1-02", { nilai: "x", waktu: "2027-01-05T00:00:00Z" }],
      ]),
    );
    write(
      path.join(catatan, "selesai/a.json"),
      '{"versi":1,"waktu":"2027-01-07T00:00:00Z","sasaran":["errata/x"],"tanggapan":"ok"}',
    );
    write(
      path.join(catatan, "selesai/b.json"),
      '{"versi":1,"sasaran":"errata/x"}',
    );
    write(path.join(catatan, "selesai/c.json"), "bukan json");
    expect(loadDone(catatan).map(([n]) => n)).toEqual(["a.json"]);
    expect(doneTimes(loadDone(catatan))).toEqual(
      new Map([["errata/x", "2027-01-07T00:00:00Z"]]),
    );
  });
});

describe("scene yang perlu animasi mode VO", () => {
  const cues = (n: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(n).map(([s, k]) => [s, { kalimat: Array(k).fill(0) }]),
    );

  it("mg03_proyeksi di repo: S1 sudah mode VO", () => {
    const folder = path.join(AKAR, "belajar/video/mg03_proyeksi");
    const py = readFileSync(path.join(folder, "mg03_proyeksi.py"), "utf8");
    const asli = JSON.parse(
      readFileSync(path.join(folder, "cues.json"), "utf8"),
    );
    expect(scenesNeedingAnimation(asli, py)).toEqual([]);
    // Setelah S2 dan S3 direkam (U18), keduanya perlu ditulis ulang ke mode VO.
    expect(
      scenesNeedingAnimation({ ...asli, ...cues({ S3: 9, S2: 7 }) }, py),
    ).toEqual(["S2", "S3"]);
  });

  it("kelas hilang, jumlah kalimat berubah, S10 tidak tertukar dengan S1", () => {
    const py = [
      "class S1Hook(X):\n    self.ke(1)\n    self.ke(2)\n",
      "class S10Akhir(X):\n    self.ke(1)\n",
    ].join("");
    expect(scenesNeedingAnimation(cues({ S1: 2, S10: 1, S2: 3 }), py)).toEqual([
      "S2",
    ]);
    expect(scenesNeedingAnimation(cues({ S1: 3, S10: 1 }), py)).toEqual(["S1"]);
    expect(scenesNeedingAnimation(cues({ S1: 2 }), "")).toEqual(["S1"]);
  });
});

describe("segarkan", () => {
  it("menulis daftar kerja dan mengirim tanggapan selesai sekali", async () => {
    const akar = createRepository();
    const k = createContext(akar);
    await new Commands(k).refresh();
    const daftar = path.join(k.config.catatan, "tugas-claude.txt");
    expect(readFileSync(daftar, "utf8")).toContain("\nKOSONG\n");

    // Jalan pertama sudah lewat: tanggapan lama tidak dikirim ulang, yang baru dikirim sekali.
    saveEvent(k.config.catatan, "umpan", "lapor", {
      versi: 1,
      jenis: "lapor",
      waktu: "2027-01-19T00:00:00Z",
      teks: "Soal 3 P1-M1 belum paham",
    } as { waktu: string });
    await new Commands(k).refresh();
    expect(readFileSync(daftar, "utf8")).toMatch(
      /\nLAPOR umpan\/20270119T000000Z__lapor\.json\n$/,
    );

    write(
      path.join(k.config.catatan, "selesai/20270120T000000Z__harian.json"),
      JSON.stringify({
        versi: 1,
        waktu: "2027-01-20T00:00:00Z",
        sasaran: ["umpan/20270119T000000Z__lapor.json"],
        tanggapan: "Kotak Ingat dulu ditambahkan di P1-M2.",
        commit: "https://github.com/x/y/pull/60",
      }),
    );
    await new Commands(k).refresh();
    await new Commands(k).refresh();
    expect(k.pesan).toEqual([
      "🤖 Claude: Kotak Ingat dulu ditambahkan di P1-M2.\nhttps://github.com/x/y/pull/60",
    ]);
    expect(readFileSync(daftar, "utf8")).toContain("\nKOSONG\n");
  });
});

describe("unit minggu depan yang didaftarkan tanpa modul", () => {
  /** Unit Mg 6 seperti yang didaftarkan tugas produksi: tanggal, rujukan, folder kosong. */
  function registerNextWeek(akar: string): void {
    write(
      path.join(akar, "unit/f1-mg06-m1.toml"),
      [
        'id = "f1-mg06-m1"',
        'pilar = "belajar"',
        'bentuk = "m1"',
        'jenis = "teori"',
        'konteks = "campuran"',
        'judul = "Optimasi tanpa kendala dan gradient descent"',
        'audiens = "A04"',
        'level = "L4"',
        'sumber = "belajar/materi/Mg06-M1"',
        "prasyarat = []",
        "terkait = []",
        "menggantikan = []",
        'status = "aktif"',
        "kirim = 2027-03-01",
        "",
        "[[rujukan]]",
        'jenis = "buku"',
        'penulis = "Stephen Boyd, Lieven Vandenberghe"',
        'judul = "Convex Optimization"',
        "tahun = 2004",
        "",
      ].join("\n"),
    );
    write(path.join(akar, "belajar/materi/Mg06-M1/.gitkeep"), "");
  }

  it("pra-cek memperingatkan dan daftar kerja menandai TERLAMBAT", async () => {
    const akar = createRepository();
    registerNextWeek(akar);
    const k = createContext(akar);
    k.kini = () => new Date("2027-02-21T12:00:00Z"); // Minggu 19.00 WIB
    await new Commands(k).precheck();
    expect(k.pesan).toEqual([
      "⚠️ Modul belum ditulis:\nf1-mg06-m1 (kirim 1 Mar)",
    ]);
    k.kini = () => new Date("2027-02-26T22:23:00Z"); // Sabtu 05.23 WIB, kirim Senin
    await new Commands(k).refresh();
    expect(
      readFileSync(path.join(k.config.catatan, "tugas-claude.txt"), "utf8"),
    ).toMatch(/\nTERLAMBAT f1-mg06-m1 kirim 2027-03-01\n$/);
  });
});
