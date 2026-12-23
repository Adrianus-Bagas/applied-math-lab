import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { Commands } from "../src/commands.js";
import { sendMaterial } from "../src/jobs/study.js";
import { composeMail, longDate, packMail } from "../src/mail.js";
import { buildPdf } from "../src/pdf.js";
import { JobQueue } from "../src/queue.js";
import { renderReferences } from "../src/references.js";
import { importSent, loadSent, recordSent } from "../src/sent-log.js";
import { findAnyUnit } from "../src/units.js";
import {
  createContext,
  createRepository,
  type FakeContext,
  write,
} from "./helpers.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Repo uji dengan dua materi Belajar: P1-M1 (kirim 4 Jan) dan Mg03-M1 (8 Feb, ber-video). */
function createStudyRepository(): string {
  const akar = createRepository();
  for (const [id, kode] of [
    ["p1-m1", "P1-M1"],
    ["f1-mg03-m1", "Mg03-M1"],
  ] as const) {
    let isi = readFileSync(path.join(AKAR, `unit/${id}.toml`), "utf8");
    isi = isi.replace(/^prasyarat = .*$/m, "prasyarat = []");
    write(path.join(akar, `unit/${id}.toml`), isi);
    write(
      path.join(akar, `belajar/materi/${kode}/${kode}.tex`),
      "\\documentclass{bmt}\n",
    );
  }
  write(path.join(akar, "belajar/latex/bmt.cls"), "% kelas\n");
  return akar;
}

/**
 * Tiruan render LaTeX: menulis PDF di folder build seperti latexmk. `pdftotext` dan `pdfinfo` dijawab
 * dari teks tetap; `rujukan` menentukan apakah bagian Rujukan "tercetak".
 */
function texContext(akar: string, rujukan = true): FakeContext {
  const k = createContext(akar, (p) => {
    if (p === "render") {
      const tugas = readFileSync(path.join(akar, "kerja/tugas.txt"), "utf8");
      const [, kode] = tugas.split("\n");
      write(
        path.join(akar, `kerja/belajar/materi/${kode}/build/${kode}.pdf`),
        "%PDF",
      );
      return "";
    }
    if (p.startsWith("cp ")) {
      const [, , , dari, ke] = p.split(" ");
      cpSync(dari!, path.join(ke!, path.basename(dari!)), { recursive: true });
      return "";
    }
    if (p.startsWith("pdftotext"))
      return rujukan ? "isi\nRujukan (bacaan pendamping)\n" : "isi\n";
    if (p.startsWith("pdfinfo")) return "Title: x\nPages:          13\n";
    if (p.startsWith("rclone lsjson"))
      return JSON.stringify([{ Name: "mg03_proyeksi.mp4", ID: "abc" }]);
    return undefined;
  });
  k.config.keluaran = path.join(akar, "keluaran");
  return k;
}

describe("rujukan", () => {
  it("mencetak buku dan data dengan rentang bab dan tautan", () => {
    const unit = findAnyUnit(createStudyRepository(), "p1-m1");
    const tex = renderReferences({
      ...unit,
      rujukan: [
        {
          jenis: "buku",
          penulis: "Richard Hammack",
          judul: "Book of Proof",
          edisi: "3",
          tahun: 2018,
          penerbit: "VCU",
          bagian: "Bab 1-2, 10",
          tautan: "https://example.org/~a/",
        },
        {
          jenis: "data",
          penulis: "Bank Indonesia",
          judul: "PIHPS Nasional",
          catatan: "Angka modul ilustrasi",
        },
      ],
    })!;
    expect(tex).toContain(
      "\\item Richard Hammack (2018). \\emph{Book of Proof}, ed.~3. VCU. Bab 1--2, 10. \\url{https://example.org/~a/}",
    );
    expect(tex).toContain(
      "\\item Bank Indonesia. \\emph{PIHPS Nasional}. Angka modul ilustrasi.",
    );
    // Peran AI disebut di setiap PDF (U21 K3).
    expect(tex).toContain("dengan bantuan AI (Claude)");
    expect(renderReferences({ ...unit, rujukan: [] })).toBeUndefined();
  });
});

describe("PDF Belajar", () => {
  let akar: string;
  beforeEach(() => {
    akar = createStudyRepository();
  });

  it("menyalin modul dan rujukan ke folder kerja, lalu mengambil PDF-nya", () => {
    const k = texContext(akar);
    const unit = findAnyUnit(akar, "P1-M1");
    const pdf = buildPdf(k, unit, path.join(akar, "keluaran"));
    expect(pdf).toEqual({
      berkas: path.join(akar, "keluaran/P1-M1.pdf"),
      info: "13 hlm",
    });
    expect(k.perintah).toContain("render");
    // folder kerja dikosongkan; tugas berbentuk "latexmk <KODE>"
    expect(existsSync(path.join(akar, "kerja/tugas.txt"))).toBe(false);
  });

  it("menolak PDF tanpa Rujukan, karena hook di bmt.cls hilang", () => {
    const k = texContext(akar, false);
    expect(() =>
      buildPdf(k, findAnyUnit(akar, "p1-m1"), path.join(akar, "keluaran")),
    ).toThrow("tanpa bagian Rujukan");
  });

  it("melaporkan baris galat LaTeX", () => {
    const k = texContext(akar);
    const asli = k.run;
    k.run = (program, arg, opsi) => {
      if (program !== "render") return asli(program, arg, opsi);
      write(
        path.join(akar, "kerja/belajar/materi/P1-M1/build/P1-M1.log"),
        "This is pdfTeX\n! Undefined control sequence.\nl.12 \\salah\n",
      );
      throw new Error("render gagal");
    };
    expect(() =>
      buildPdf(k, findAnyUnit(akar, "p1-m1"), path.join(akar, "keluaran")),
    ).toThrow("! Undefined control sequence.\nl.12 \\salah");
  });
});

describe("email", () => {
  it("menyusun isi yang sama dengan kirim.py lama", async () => {
    const akar = createStudyRepository();
    const unit = findAnyUnit(akar, "mg03-m1");
    const berkas = path.join(akar, "Mg03-M1.pdf");
    writeFileSync(berkas, "%PDF");
    const m = composeMail(
      unit,
      "Mg03-M1",
      { berkas, info: "11 hlm" },
      new Map(),
      true,
    );
    expect(m.subjek).toBe(
      "[UJI] [BMT] Mg03-M1 · Ruang kolom, basis, proyeksi ortogonal, dan persamaan normal",
    );
    expect(m.teks).toContain("Jadwal: Senin 8 Feb 2027\n");
    expect(m.teks).toContain(
      "  mg03_proyeksi: menyusul (belum ada di Drive)\n",
    );
    expect(m.teks).toContain("  1. Tonton video intuisi (tanpa mencatat).\n");
    expect(m.html).toContain("&quot;kenapa&quot;-nya");
    const eml = (await packMail(m)).toString();
    expect(eml).toMatch(/filename="?Mg03-M1\.pdf/);
    expect(longDate("2027-01-04")).toBe("Senin 4 Jan 2027");
  });

  it("mengirim, mencatat, dan tidak mengirim dua kali", async () => {
    const akar = createStudyRepository();
    const k = texContext(akar);
    const unit = findAnyUnit(akar, "p1-m1");
    // tanpa SMTP ditolak sebelum apa pun dikerjakan
    await expect(sendMaterial(k, unit, false)).rejects.toThrow("SMTP");
    recordSent(k.config.catatan, "p1-m1", new Date("2027-01-03T22:30:00Z"));
    await sendMaterial(k, unit, false); // sudah tercatat → dilewati tanpa SMTP
    expect(loadSent(k.config.catatan).get("p1-m1")).toBe("2027-01-04 05:30");
  });
});

describe("terkirim.tsv", () => {
  it("mengimpor log lama per kode folder dan melewati yang sudah ada", () => {
    const akar = createStudyRepository();
    const catatan = path.join(akar, "catatan");
    const lama = path.join(akar, "terkirim-lama.tsv");
    writeFileSync(
      lama,
      "P1-M1\t2027-01-04 05:30\nP1-M2\t2027-01-07 05:31\ncek-cepat-P\t2026-12-28 05:30\n",
    );
    const unit = ["p1-m1", "f1-mg03-m1"].map((i) => findAnyUnit(akar, i));
    expect(importSent(catatan, lama, unit)).toEqual({
      ditulis: ["p1-m1"],
      tidakDikenal: ["P1-M2", "cek-cepat-P"],
    });
    expect(importSent(catatan, lama, unit).ditulis).toEqual([]);
  });
});

describe("antrean dan jadwal email", () => {
  it("email terjadwal mendahului draf; final tetap terakhir", () => {
    const akar = createStudyRepository();
    const q = new JobQueue(path.join(akar, "antrean"));
    const job = (jenis: "final" | "draf" | "kirim", t: string) => ({
      versi: 1 as const,
      jenis,
      unit: "x",
      waktu: `2027-01-04T0${t}:00:00Z`,
    });
    q.add(job("final", "1"), "siap");
    q.add(job("draf", "2"), "siap");
    q.add(job("kirim", "3"), "siap");
    const urutan = [q.take(), q.take(), q.take()].map((a) => {
      a!.done();
      return a!.job.jenis;
    });
    expect(urutan).toEqual(["kirim", "draf", "final"]);
  });

  it("mengantre kiriman hari ini yang belum tercatat", () => {
    const akar = createStudyRepository();
    const k = texContext(akar);
    k.kini = () => new Date("2027-01-03T22:30:00Z"); // Senin 4 Jan 05.30 WIB
    const c = new Commands(k);
    expect(c.sendToday()).toContain("kirim p1-m1 masuk antrean");
    expect(c.sendToday()).toContain("sudah ada di antrean");
    recordSent(k.config.catatan, "p1-m1", k.kini());
    expect(() => c.send("p1-m1")).toThrow("sudah terkirim 2027-01-04 05:30");
  });

  it("pra-cek mengantre kiriman besok dan memperingatkan modul yang belum ada", async () => {
    const akar = createStudyRepository();
    const k = texContext(akar);
    k.kini = () => new Date("2027-01-31T12:00:00Z"); // Minggu 31 Jan 19.00 WIB
    const c = new Commands(k);
    await c.precheck();
    expect(new JobQueue(k.config.antrean).list("siap")).toEqual([]);
    expect(k.pesan).toEqual([]);
    k.kini = () => new Date("2027-02-07T12:00:00Z"); // Minggu 7 Feb, besok Mg03-M1
    await c.precheck();
    expect(new JobQueue(k.config.antrean).list("siap")[0]).toMatchObject({
      jenis: "precek",
      unit: "f1-mg03-m1",
    });
  });
});

describe("PDF draf dari modul yang berubah", () => {
  /** Konteks dengan jawaban git tetap: HEAD = `kini`, diff = `berubah`. */
  const gitContext = (akar: string, kini: string, berubah: string[]) => {
    const k = createContext(akar, (p) => {
      if (p === "git rev-parse HEAD") return `${kini}\n`;
      if (p.startsWith("git diff")) return berubah.join("\n");
      return undefined;
    });
    k.kini = () => new Date("2027-01-02T00:00:00Z");
    return k;
  };

  it("tarikan pertama hanya mencatat; berikutnya mengantre modul yang berubah", () => {
    const akar = createStudyRepository();
    new Commands(gitContext(akar, "a1", [])).refresh();
    const k = gitContext(akar, "b2", [
      "belajar/materi/Mg03-M1/Mg03-M1.tex",
      "belajar/materi/Mg03-M1/gambar.tikz",
    ]);
    new Commands(k).refresh();
    expect(
      new JobQueue(k.config.antrean).list("siap").map((j) => j.unit),
    ).toEqual(["f1-mg03-m1"]);
    expect(
      readFileSync(path.join(k.config.antrean, "belajar-terakhir"), "utf8"),
    ).toBe("b2\n");
  });

  it("animasi video Belajar yang berubah mendapat cek + klip draf (U08d D8)", async () => {
    const akar = createStudyRepository();
    write(
      path.join(akar, "belajar/video/mg03_proyeksi/mg03_proyeksi.py"),
      "class S1Masalah(SceneBMT):\n",
    );
    await new Commands(gitContext(akar, "a1", [])).refresh();
    const k = gitContext(akar, "b2", [
      "belajar/video/mg03_proyeksi/mg03_proyeksi.py",
      "belajar/video/lain/lain.py",
    ]);
    await new Commands(k).refresh();
    expect(
      new JobQueue(k.config.antrean)
        .list("siap")
        .map((j) => `${j.jenis} ${j.unit}`),
    ).toEqual(["draf f1-mg03-m1-v1"]);
  });

  it("perubahan besar tidak membanjiri Telegram dengan PDF", () => {
    const akar = createStudyRepository();
    for (const n of ["P1-M2", "P2-M1", "P2-M2", "P3-M1"]) {
      const id = n.toLowerCase();
      let isi = readFileSync(path.join(AKAR, `unit/${id}.toml`), "utf8");
      isi = isi.replace(/^prasyarat = .*$/m, "prasyarat = []");
      write(path.join(akar, `unit/${id}.toml`), isi);
      write(path.join(akar, `belajar/materi/${n}/${n}.tex`), "x");
    }
    new Commands(gitContext(akar, "a1", [])).refresh();
    const semua = ["P1-M1", "P1-M2", "P2-M1", "P2-M2", "P3-M1"];
    const k = gitContext(
      akar,
      "b2",
      semua.map((n) => `belajar/materi/${n}/${n}.tex`),
    );
    new Commands(k).refresh();
    expect(new JobQueue(k.config.antrean).list("siap")).toEqual([]);
    expect(k.pesan[0]).toContain("5 modul/video berubah sekaligus");
  });
});
