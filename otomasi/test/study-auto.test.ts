import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Unit } from "@lab/unit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Commands } from "../src/commands.js";
import { autoRecordings, recordUsage, usedCredit } from "../src/credit.js";
import { autoVoiceFailure } from "../src/jobs/voiceover.js";
import { composeRetryMail, type Mail, packMail } from "../src/mail.js";
import type { SceneVoice } from "../src/media-tool.js";
import { JobQueue } from "../src/queue.js";
import { pickRetryItems } from "../src/retry.js";
import { loadSent, recordSent } from "../src/sent-log.js";
import {
  type AutoVoiceVideo,
  planAutoVoice,
  readyForFinal,
} from "../src/study-auto.js";
import type { GradeAt } from "../src/worklist.js";
import { createContext, createRepository, write } from "./helpers.js";

const terkirim: Mail[] = [];
vi.mock("../src/mail.js", async (asli) => ({
  ...(await asli<typeof import("../src/mail.js")>()),
  sendMail: async (m: Mail) => void terkirim.push(m),
}));

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Tiga soal: L1, L3, L4, masing-masing dengan jawaban berlabel. */
const TEX = String.raw`\documentclass{bmt}
\begin{soal}{1}{5}\label{soal:1}Hitung $1+1$.\end{soal}
\begin{soal}{3}{15}\label{soal:2}Buktikan $a^2 \ge 0$.\end{soal}
\begin{soal}{4}{30}\label{soal:3}Proyek panjang.\end{soal}
\begin{jawab}{Soal \ref{soal:1}}$2$.\end{jawab}
\begin{jawab}{Soal \ref{soal:2}}Kuadrat tak negatif.\end{jawab}
\begin{jawab}{Soal \ref{soal:3}}Panjang.\end{jawab}
`;

/** Unit materi tiruan dengan tiga latihan seperti TEX. */
function unit(id: string, kirim: string): Unit {
  return {
    id,
    kirim,
    latihan: [
      { id: `${id}-l1-01`, level: "L1" },
      { id: `${id}-l3-02`, level: "L3" },
      { id: `${id}-l4-03`, level: "L4" },
    ],
  } as unknown as Unit;
}

/** Nilai satu unit dari kode per soal. */
function grades(id: string, kode: string): Map<string, GradeAt> {
  const u = unit(id, "2027-01-04");
  return new Map(
    u.latihan!.map((l, i) => [
      l.id,
      { nilai: kode[i] as GradeAt["nilai"], waktu: "2027-01-05T00:00:00Z" },
    ]),
  );
}

describe("buku kredit: kolom cara", () => {
  it("buku lama dinaikkan; rekaman otomatis dihitung per scene per periode", () => {
    const catatan = path.join(createRepository(), "catatan");
    const berkas = path.join(catatan, "kredit.tsv");
    write(
      berkas,
      "waktu\tpilar\tunit\tscene\tkarakter\n2027-01-05T00:00:00.000Z\tbelajar\tf1-mg03-m1\tS2\t700\n",
    );
    const kini = new Date("2027-01-20T00:00:00Z");
    recordUsage(catatan, "belajar", "f1-mg03-m1", "S2", 700, kini, "otomatis");
    recordUsage(catatan, "belajar", "f1-mg03-m1", "S3", 500, kini, "otomatis");
    expect(readFileSync(berkas, "utf8").split("\n")[0]).toBe(
      "waktu\tpilar\tunit\tscene\tkarakter\tcara",
    );
    expect(usedCredit(catatan, "belajar", kini)).toBe(1900);
    expect(autoRecordings(catatan, "f1-mg03-m1", "S2", kini)).toBe(1);
    // Periode baru mulai tanggal 4.
    expect(
      autoRecordings(
        catatan,
        "f1-mg03-m1",
        "S2",
        new Date("2027-02-05T00:00:00Z"),
      ),
    ).toBe(0);
  });
});

describe("rencana VO otomatis", () => {
  const sv = (
    vo: SceneVoice["vo"],
    karakter: number,
    take = false,
  ): SceneVoice => ({
    sidik: `h${karakter}`,
    vo,
    karakter,
    take,
  });
  const v = (
    nama: string,
    kirim: string,
    suara: Record<string, SceneVoice>,
  ): AutoVoiceVideo => ({
    kunci: `${nama}-v1`,
    nama,
    unit: nama,
    kirim,
    suara,
  });
  const opsi = {
    sisa: 60_000,
    autoCount: () => 0,
    failed: () => false,
    pending: () => false,
    maksPerScene: 2,
  };

  it("hanya scene basi, kirim terdekat dulu, S2 sebelum S10", () => {
    const r = planAutoVoice(
      [
        v("jauh", "2027-02-20", { S1: sv("belum", 1000) }),
        v("dekat", "2027-02-08", {
          S10: sv("beda", 300),
          S2: sv("belum", 200),
          S1: sv("cocok", 900),
          S3: sv("menunggu", 100),
        }),
      ],
      opsi,
    );
    expect(r.rekam.map((x) => `${x.nama} ${x.scene}`)).toEqual([
      "dekat S2",
      "dekat S10",
      "jauh S1",
    ]);
  });

  it("jatah habis: sisanya ditunda berurutan, take yang sudah dibayar tetap jalan", () => {
    const r = planAutoVoice(
      [
        v("a", "2027-02-08", { S1: sv("belum", 9000), S2: sv("belum", 9000) }),
        v("b", "2027-02-11", {
          S1: sv("beda", 100),
          S2: sv("beda", 100, true),
        }),
      ],
      { ...opsi, sisa: 12_000 },
    );
    expect(r.rekam.map((x) => `${x.nama} ${x.scene} ${x.karakter}`)).toEqual([
      "a S1 9000",
    ]);
    expect(r.ditunda.map((x) => `${x.nama} ${x.scene}`)).toEqual([
      "a S2",
      "b S1",
      "b S2",
    ]);
  });

  it("batas per scene, kegagalan per naskah, dan job yang sedang antre", () => {
    const video = [
      v("a", "2027-02-08", { S1: sv("belum", 10), S2: sv("belum", 20) }),
      v("b", "2027-02-08", { S1: sv("belum", 30) }),
    ];
    const r = planAutoVoice(video, {
      ...opsi,
      autoCount: (_, s) => (s === "S1" ? 2 : 0),
      failed: (_, s, sidik) => s === "S2" && sidik === "h20",
      pending: (kunci) => kunci === "b-v1",
    });
    expect(r).toEqual({ rekam: [], ditunda: [] });
  });

  it("final hanya bila semua scene cocok dan animasi lengkap", () => {
    expect(readyForFinal({ S1: sv("cocok", 1), S2: sv("cocok", 1) }, [])).toBe(
      true,
    );
    expect(
      readyForFinal({ S1: sv("cocok", 1), S2: sv("menunggu", 1) }, []),
    ).toBe(false);
    expect(readyForFinal({ S1: sv("cocok", 1) }, ["S1"])).toBe(false);
    expect(readyForFinal({}, [])).toBe(false);
  });
});

describe("Ulang soal", () => {
  it("x sebelum s, materi terbaru dulu, hanya L1–L3 dan 21 hari terakhir", () => {
    const sumber = [
      { unit: unit("p1-m1", "2027-01-04"), kode: "P1-M1", tex: TEX },
      { unit: unit("p1-m2", "2027-01-07"), kode: "P1-M2", tex: TEX },
      { unit: unit("p0-m1", "2026-12-01"), kode: "P0-M1", tex: TEX },
      { unit: unit("p2-m1", "2027-01-11"), kode: "P2-M1" },
    ];
    const nilai = new Map([
      ["p1-m1", grades("p1-m1", "sxx")],
      ["p1-m2", grades("p1-m2", "bsx")],
      ["p0-m1", grades("p0-m1", "xxx")],
    ]);
    const s = pickRetryItems(sumber, nilai, "2027-01-11");
    expect(s.map((x) => `${x.kode} ${x.nomor} ${x.nilai}`)).toEqual([
      "P1-M1 2 x",
      "P1-M2 2 s",
      "P1-M1 1 s",
    ]);
    expect(s[0]).toMatchObject({
      level: "L3",
      soal: "Buktikan \\(a^2 \\ge 0\\).",
      jawaban: "Kuadrat tak negatif.",
    });
  });

  it("email tanpa lampiran, soal dulu lalu kunci", async () => {
    const [soal] = pickRetryItems(
      [{ unit: unit("p1-m1", "2027-01-04"), kode: "P1-M1", tex: TEX }],
      new Map([["p1-m1", grades("p1-m1", "xbb")]]),
      "2027-01-11",
    );
    const u = { ...unit("p2-m1", "2027-01-11"), judul: "Fungsi" } as Unit;
    const m = composeRetryMail(u, "P2-M1", [soal!], false);
    expect(m.subjek).toBe("[BMT] Ulang soal · P2-M1 menyusul");
    expect(m.lampiran).toBeUndefined();
    expect(m.teks).toMatch(
      /Modul P2-M1 \(Fungsi\) belum siap[\s\S]*1\. P1-M1 Soal 1 \(L1, dulu salah\)\nHitung \\\(1\+1\\\)\.[\s\S]*— KUNCI —[\s\S]*\\\(2\\\)\./,
    );
    const eml = (await packMail(m)).toString();
    expect(eml).not.toContain("application/pdf");
  });
});

/** Repo uji: P2-M1 dikirim Senin 11 Jan (modul belum ditulis), P1-M1 sudah terkirim dan bernilai. */
function createRetryRepository(): string {
  const akar = createRepository();
  for (const id of ["p1-m1", "p2-m1"]) {
    const isi = readFileSync(
      path.join(AKAR, `unit/${id}.toml`),
      "utf8",
    ).replace(/^prasyarat = .*$/m, "prasyarat = []");
    write(path.join(akar, `unit/${id}.toml`), isi);
  }
  write(path.join(akar, "belajar/materi/P2-M1/.gitkeep"), "");
  write(
    path.join(akar, "belajar/materi/P1-M1/P1-M1.tex"),
    readFileSync(path.join(AKAR, "belajar/materi/P1-M1/P1-M1.tex"), "utf8"),
  );
  return akar;
}

describe("Senin tanpa modul", () => {
  let akar: string;
  beforeEach(() => {
    akar = createRetryRepository();
    terkirim.length = 0;
  });

  /** Konteks pada jam WIB tertentu Senin 11 Jan 2027, dengan SMTP terisi. */
  function at(jam: string) {
    const k = createContext(akar);
    k.kini = () => new Date(`2027-01-11T${jam}:00+07:00`);
    k.smtp = { user: "a@b", sandi: "x", ke: "a@b", host: "h", port: 465 };
    return k;
  }

  it("05.30 Ulang soal sekali; modul yang masuk siang dikirim segarkan, tidak sesudah 21.00", async () => {
    const k = at("05:30");
    const id = "p1-m1-l1-01";
    write(
      path.join(k.config.catatan, "nilai/20270105T000000Z__p1-m1.json"),
      JSON.stringify({
        versi: 1,
        unit: "p1-m1",
        waktu: "2027-01-05T00:00:00Z",
        hasil: { [id]: "x" },
      }),
    );
    recordSent(k.config.catatan, "p1-m1", new Date("2027-01-03T22:30:00Z"));
    const c = new Commands(k);
    expect(c.sendToday()).toBe(
      "ulang p2-m1 masuk antrean; hasil dikirim ke Telegram",
    );
    await c.work();
    expect(terkirim.map((m) => m.subjek)).toEqual([
      "[BMT] Ulang soal · P2-M1 menyusul",
    ]);
    expect(k.pesan.at(-1)).toMatch(
      /^⚠️ P2-M1 belum ditulis\. 📧 Ulang soal terkirim \(1 soal\)/,
    );
    expect(loadSent(k.config.catatan).has("p2-m1#ulang")).toBe(true);
    expect(at("06:30") && new Commands(at("06:30")).sendToday()).toBe(
      "tidak ada kiriman",
    );

    // Modul masuk main siang hari → segarkan mengantre kirim.
    write(
      path.join(akar, "belajar/materi/P2-M1/P2-M1.tex"),
      "\\documentclass{bmt}\n",
    );
    await new Commands(at("13:00")).refresh();
    const q = new JobQueue(k.config.antrean);
    expect(q.list("siap").map((j) => `${j.jenis} ${j.unit}`)).toEqual([
      "kirim p2-m1",
    ]);
    q.cancel("p2-m1");
    await new Commands(at("21:30")).refresh();
    expect(q.list("siap")).toEqual([]);
  });

  it("tanpa penanda Ulang soal, segarkan tidak pernah mengirim modul (peralihan U08c aman)", async () => {
    write(
      path.join(akar, "belajar/materi/P2-M1/P2-M1.tex"),
      "\\documentclass{bmt}\n",
    );
    const k = at("08:00");
    await new Commands(k).refresh();
    expect(new JobQueue(k.config.antrean).list("siap")).toEqual([]);
  });
});

/** Repo uji: video mg03_proyeksi (S1, S2), materi dikirim 8 Feb, modul sudah ada. */
function createVideoRepository(): string {
  const akar = createRepository();
  const isi = readFileSync(
    path.join(AKAR, "unit/f1-mg03-m1.toml"),
    "utf8",
  ).replace(/^prasyarat = .*$/m, "prasyarat = []");
  write(path.join(akar, "unit/f1-mg03-m1.toml"), isi);
  write(path.join(akar, "belajar/materi/Mg03-M1/Mg03-M1.tex"), "x\n");
  const v = path.join(akar, "belajar/video/mg03_proyeksi");
  write(path.join(v, "naskah.txt"), "## S1\nSatu.\n## S2\nDua.\n");
  write(
    path.join(v, "mg03_proyeksi.py"),
    "class S1Masalah(SceneBMT):\n    self.ke(1)\nclass S2Garis(SceneBMT):\n    self.ke(1)\n",
  );
  write(
    path.join(v, "cues.json"),
    JSON.stringify({ S1: { kalimat: [0] }, S2: { kalimat: [0] } }),
  );
  return akar;
}

describe("video Belajar otomatis di segarkan", () => {
  let akar: string;
  let s2: SceneVoice["vo"];
  let hash: string;
  beforeEach(() => {
    akar = createVideoRepository();
    s2 = "belum";
    hash = "aaa";
  });

  /** Konteks 25 Jan 2027 (14 hari sebelum kirim) dengan media dan git tiruan. */
  function context() {
    const k = createContext(akar, (p) => {
      if (p.includes(" media naskah belajar "))
        return JSON.stringify({
          mg03_proyeksi: {
            S1: { sidik: "a", vo: "cocok", karakter: 300, take: true },
            S2: { sidik: "b", vo: s2, karakter: 400, take: false },
          },
        });
      if (p === "git rev-parse HEAD:belajar/video/mg03_proyeksi")
        return `${hash}\n`;
      return undefined;
    });
    k.kini = () => new Date("2027-01-25T03:00:00Z");
    k.kunciVoBelajar = "kunci-belajar";
    return k;
  }

  it("naskah S2 baru → satu job VO otomatis; gagal sekali → tidak diulang sampai naskah berubah", async () => {
    const k = context();
    await new Commands(k).refresh();
    const q = new JobQueue(k.config.antrean);
    expect(
      q.list("siap").map((j) => [j.jenis, j.unit, j.scene, j.otomatis]),
    ).toEqual([["vo", "f1-mg03-m1-v1", "S2", true]]);
    await new Commands(k).refresh(); // job masih antre → tidak dobel
    expect(q.list("siap")).toHaveLength(1);

    // Rekaman gagal: penanda per sidik, tidak diantre lagi.
    q.cancel("f1-mg03-m1-v1");
    write(autoVoiceFailure(k.config.antrean, "f1-mg03-m1-v1", "S2", "b"), "x");
    await new Commands(k).refresh();
    expect(q.list("siap")).toEqual([]);
  });

  it("job VO otomatis memakai cara otomatis dan berhenti di batas per scene", async () => {
    const k = context();
    const c = new Commands(k);
    await c.refresh();
    await c.work();
    expect(k.perintah.join("\n")).toContain(
      " media vo belajar mg03_proyeksi S2",
    );
    expect(autoRecordings(k.config.catatan, "f1-mg03-m1", "S2", k.kini())).toBe(
      1,
    );

    recordUsage(
      k.config.catatan,
      "belajar",
      "f1-mg03-m1",
      "S2",
      400,
      k.kini(),
      "otomatis",
    );
    await c.refresh();
    expect(new JobQueue(k.config.antrean).list("siap")).toEqual([]);
  });

  it("final otomatis: jalan pertama hanya mencatat, lalu sekali per isi folder", async () => {
    s2 = "cocok";
    const k = context();
    const q = new JobQueue(k.config.antrean);
    await new Commands(k).refresh();
    expect(q.list("malam")).toEqual([]);
    expect(
      existsSync(path.join(k.config.antrean, "final-otomatis/mg03_proyeksi")),
    ).toBe(true);

    hash = "bbb"; // animasi berubah
    await new Commands(k).refresh();
    expect(q.list("malam").map((j) => [j.jenis, j.unit, j.otomatis])).toEqual([
      ["final", "f1-mg03-m1-v1", true],
    ]);
    expect(k.pesan.at(-1)).toContain(
      "🌙 Final otomatis malam ini (23.07): mg03_proyeksi",
    );
    await new Commands(k).refresh();
    expect(q.list("malam")).toHaveLength(1);
  });

  it("materi terkirim atau masih lebih dari 21 hari: tidak disentuh", async () => {
    const k = context();
    k.kini = () => new Date("2027-01-10T03:00:00Z"); // 29 hari sebelum kirim
    await new Commands(k).refresh();
    expect(k.perintah.join("\n")).not.toContain(" media naskah belajar ");
    recordSent(
      k.config.catatan,
      "f1-mg03-m1",
      new Date("2027-01-24T00:00:00Z"),
    );
    await new Commands(context()).refresh();
    expect(new JobQueue(k.config.antrean).list("siap")).toEqual([]);
  });
});
