#!/usr/bin/env node
// Kode keluar: 0 berhasil, 1 sebagian laporan gagal diimpor, 2 salah pakai atau masukan ditolak.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCards } from "./cards.js";
import { renderDeck } from "./deck.js";
import { loadGrades } from "./grade-store.js";
import { recordGrades } from "./grade.js";
import { importReports } from "./reports.js";
import { computeScore } from "./score.js";
import { findUnit, listStudyUnits } from "./units.js";

const PAKAI = `pakai:
  nilai <id> <kode> --catatan <folder>
  impor <folder umpan/lapor> --catatan <folder>
  dek <folder keluaran> [id unit ...] [--belajar <folder>] [--catatan <folder>]
semua perintah menerima --akar <folder repo>`;

/**
 * Pisahkan opsi dan argumen dengan tangan: `parseArgs` menganggap kode seperti `-b` sebagai opsi,
 * padahal `-` di depan berarti soal pertama tidak dikerjakan.
 */
function parseArguments(arg: string[]): {
  posisi: string[];
  opsi: Map<string, string>;
} {
  const posisi: string[] = [];
  const opsi = new Map<string, string>();
  for (let i = 0; i < arg.length; i++) {
    const a = arg[i]!;
    if (["--catatan", "--akar", "--belajar"].includes(a))
      opsi.set(a, arg[++i] ?? "");
    else posisi.push(a);
  }
  return { posisi, opsi };
}

/** Pastikan jalur adalah folder yang ada. */
function requireFolder(jalur: string | undefined): string {
  if (!jalur) throw new Error(PAKAI);
  if (!statSync(jalur, { throwIfNoEntry: false })?.isDirectory())
    throw new Error(`folder tidak ada: ${jalur}`);
  return jalur;
}

/** Tulis satu berkas dek per unit; tanpa id, semua unit belajar aktif. */
function writeDecks(
  akar: string,
  belajar: string,
  keluaran: string,
  id: string[],
  catatan: string | undefined,
): string {
  const unit =
    id.length > 0
      ? id.map((i) => findUnit(akar, i).unit)
      : listStudyUnits(akar);
  mkdirSync(keluaran, { recursive: true });
  return unit
    .map((u) => {
      const materi = (u.sumber ?? "").replace(/^belajar\//, "");
      const tex = path.join(belajar, materi, `${path.basename(materi)}.tex`);
      const kartu = buildCards(u, readFileSync(tex, "utf8"));
      if (kartu.length === 0) return `${u.id}: tanpa kartu`;
      const ulang = catatan
        ? computeScore(u.latihan ?? [], loadGrades(catatan, u.id)).ulang
        : [];
      writeFileSync(
        path.join(keluaran, `${u.id}.txt`),
        renderDeck(kartu, new Set(ulang)),
      );
      return `${u.id}: ${kartu.length} kartu, ${ulang.length} diulang`;
    })
    .join("\n");
}

try {
  const { posisi, opsi } = parseArguments(process.argv.slice(2));
  const [perintah, a, b] = posisi;
  const akar = path.resolve(
    opsi.get("--akar") || fileURLToPath(new URL("../..", import.meta.url)),
  );
  const catatan = opsi.get("--catatan");
  if (perintah === "nilai" && a && b && posisi.length === 3) {
    console.log(recordGrades(akar, requireFolder(catatan), a, b));
  } else if (perintah === "impor" && a && posisi.length === 2) {
    const { ditulis, galat } = importReports(
      akar,
      requireFolder(a),
      requireFolder(catatan),
    );
    console.log([`${ditulis.length} nilai baru`, ...ditulis].join("\n"));
    if (galat.length > 0) {
      console.error(galat.map((g) => `GAGAL ${g}`).join("\n"));
      process.exitCode = 1;
    }
  } else if (perintah === "dek" && a) {
    const belajar = opsi.get("--belajar") ?? path.join(akar, "belajar");
    if (catatan !== undefined) requireFolder(catatan);
    console.log(
      writeDecks(akar, requireFolder(belajar), a, posisi.slice(2), catatan),
    );
  } else throw new Error(PAKAI);
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 2;
}
