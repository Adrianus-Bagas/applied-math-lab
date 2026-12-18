import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import type { Context } from "./context.js";
import { renderReferences } from "./references.js";
import { lastLines } from "./run.js";

/** Kode materi dari folder sumber: `belajar/materi/P1-M1` → `P1-M1`. */
export function materialCode(unit: Unit): string {
  const kode = path.basename(unit.sumber ?? "");
  if (unit.pilar !== "belajar" || !/^[A-Za-z0-9-]{2,40}$/.test(kode))
    throw new Error(`${unit.id} bukan materi Belajar`);
  return kode;
}

/** Jalur `.tex` materi di repo; melempar bila belum ada (modul belum ditulis atau belum di-merge). */
export function materialSource(k: Context, unit: Unit): string {
  const kode = materialCode(unit);
  const tex = path.join(k.config.akar, unit.sumber!, `${kode}.tex`);
  if (!existsSync(tex))
    throw new Error(`${unit.sumber}/${kode}.tex belum ada di repo`);
  return tex;
}

/** PDF jadi beserta jumlah halamannya. */
export interface Pdf {
  berkas: string;
  /** Untuk email: "11 hlm". */
  info: string;
}

/** Baris galat LaTeX (`! …`) beserta beberapa baris sesudahnya, supaya pesan Telegram ringkas. */
function summarizeTexLog(log: string): string {
  const baris = log.split("\n");
  const i = baris.findIndex((b) => b.startsWith("!"));
  return i >= 0 ? baris.slice(i, i + 5).join("\n") : lastLines(log, 12);
}

/**
 * Kompilasi satu modul Belajar menjadi PDF di `keluaran`.
 *
 * Modul masuk ke `main` tanpa ditinjau, jadi LaTeX dijalankan user `mui-render` yang tidak bisa
 * membaca rumah `mui`: satu `\input` ke `.env` akan mencetak token ke PDF yang lalu dikirim lewat
 * email. Runner hanya menyalin `belajar/latex` dan folder modul ke folder kerja, menulis
 * `rujukan.tex` dari unit, lalu mengambil PDF-nya kembali.
 */
export function buildPdf(k: Context, unit: Unit, keluaran: string): Pdf {
  const kode = materialCode(unit);
  materialSource(k, unit);
  const { akar, kerja, render } = k.config;
  for (const n of readdirSync(kerja))
    rmSync(path.join(kerja, n), { recursive: true, force: true });
  const mask = process.umask(0o007); // grup mui-render ikut membaca dan menulis
  try {
    const belajar = path.join(kerja, "belajar");
    mkdirSync(path.join(belajar, "materi"), { recursive: true });
    for (const [dari, ke] of [
      ["belajar/latex", "belajar/"],
      [unit.sumber!, "belajar/materi/"],
    ])
      k.run("cp", [
        "-r",
        "--no-preserve=mode,ownership",
        path.join(akar, dari!),
        path.join(kerja, ke!),
      ]);
    const rujukan = renderReferences(unit);
    const folder = path.join(belajar, "materi", kode);
    rmSync(path.join(folder, "rujukan.tex"), { force: true });
    if (rujukan)
      writeFileSync(path.join(folder, "rujukan.tex"), rujukan, { flag: "wx" });
    const tugas = path.join(kerja, "tugas.txt");
    writeFileSync(tugas, `latexmk\n${kode}\n`, { flag: "wx" });
  } finally {
    process.umask(mask);
  }

  const log = path.join(kerja, "keluar.log");
  const [program, ...sisa] = render;
  try {
    k.run(program!, sisa);
  } catch (e) {
    const isi =
      existsSync(log) && lstatSync(log).isFile()
        ? readFileSync(log, "utf8")
        : "";
    const texLog = path.join(
      kerja,
      "belajar/materi",
      kode,
      "build",
      `${kode}.log`,
    );
    const rinci =
      existsSync(texLog) && lstatSync(texLog).isFile()
        ? summarizeTexLog(readFileSync(texLog, "utf8"))
        : lastLines(isi, 12);
    throw new Error(`PDF ${kode} gagal\n${rinci || (e as Error).message}`, {
      cause: e,
    });
  }

  // Hanya berkas biasa: tautan simbolik buatan modul bisa menunjuk berkas rahasia milik `mui`.
  const hasil = path.join(
    kerja,
    "belajar/materi",
    kode,
    "build",
    `${kode}.pdf`,
  );
  if (!lstatSync(hasil, { throwIfNoEntry: false })?.isFile())
    throw new Error(`PDF ${kode} tidak ada setelah kompilasi`);
  mkdirSync(keluaran, { recursive: true });
  const berkas = path.join(keluaran, `${kode}.pdf`);
  copyFileSync(hasil, berkas);
  for (const n of readdirSync(kerja))
    rmSync(path.join(kerja, n), { recursive: true, force: true });

  const teks = k.run("pdftotext", ["-q", berkas, "-"]);
  if (unit.rujukan?.length && !teks.includes("Rujukan (bacaan pendamping)"))
    throw new Error(
      `PDF ${kode} tanpa bagian Rujukan: hook rujukan.tex di belajar/latex/bmt.cls hilang?`,
    );
  const halaman = /^Pages:\s+(\d+)/m.exec(k.run("pdfinfo", [berkas]))?.[1];
  return { berkas, info: halaman ? `${halaman} hlm` : "PDF" };
}
