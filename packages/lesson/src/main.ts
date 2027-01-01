#!/usr/bin/env node
// Modul Belajar → HTML (U14).
//   node dist/main.js periksa [KODE…]   konversi semua modul (atau yang disebut), tanpa menulis apa pun
//   node dist/main.js gambar [KODE…]    TikZ → gambar-<n>.svg di folder modul; butuh TeX Live + poppler
// Kode keluar: 0 lolos, 1 ada pelanggaran, 2 salah pakai.
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createReader, type Unit } from "@lab/unit";
import {
  compileFigures,
  figureHash,
  figureName,
  readFigure,
} from "./figures.js";
import { allBlocks, buildLesson } from "./lesson.js";
import { parseLesson } from "./parser.js";

const akar = fileURLToPath(new URL("../../..", import.meta.url));
const [perintah, ...kode] = process.argv.slice(2);

if (perintah === "periksa") run(check);
else if (perintah === "gambar") {
  // Modul tidak ditinjau; LaTeX-nya hanya dikompilasi di laptop, CI, atau sesi Claude.
  if (process.env["MUI_VPS"]) {
    console.error("`gambar` tidak dijalankan di VPS");
    process.exit(2);
  }
  run(draw);
} else {
  console.error("pakai: main.js periksa [KODE…] | gambar [KODE…]");
  process.exit(2);
}

/** Jalankan satu kerja untuk tiap modul dan cetak hasilnya; satu modul gagal tidak menghentikan lainnya. */
function run(kerja: (unit: Unit, folder: string, tex: string) => string): void {
  const modul = lessons();
  const asing = kode.filter((k) => !modul.some((m) => m.kode === k));
  if (asing.length > 0) {
    console.error(`GAGAL modul tidak ada: ${asing.join(", ")}`);
    process.exitCode = 1;
  }
  for (const { unit, kode: k, folder, tex } of modul) {
    if (kode.length > 0 && !kode.includes(k)) continue;
    try {
      console.log(`OK    ${k}: ${kerja(unit, folder, tex)}`);
    } catch (e) {
      for (const baris of (e as Error).message.split("\n"))
        console.error(`GAGAL ${k}: ${baris}`);
      process.exitCode = 1;
    }
  }
}

/** Unit Belajar aktif yang modulnya sudah ditulis; unit boleh terdaftar lebih dulu. */
function lessons(): {
  unit: Unit;
  kode: string;
  folder: string;
  tex: string;
}[] {
  const readUnit = createReader(
    path.join(akar, "contracts/unit/unit.v1.schema.json"),
  );
  return readdirSync(path.join(akar, "unit"))
    .filter((b) => b.endsWith(".toml"))
    .sort()
    .flatMap((b) => {
      const { unit, galat } = readUnit(
        readFileSync(path.join(akar, "unit", b), "utf8"),
      );
      if (!unit) throw new Error(`${b}: ${galat.join("; ")}`);
      if (unit.pilar !== "belajar" || unit.status !== "aktif" || !unit.sumber)
        return [];
      const folder = path.join(akar, unit.sumber);
      const nama = path.basename(folder);
      const berkas = path.join(folder, `${nama}.tex`);
      if (!existsSync(berkas)) return [];
      return [{ unit, kode: nama, folder, tex: readFileSync(berkas, "utf8") }];
    });
}

/** Isi `gambar-<n>.svg`, atau `undefined`. */
function readSvg(folder: string, index: number): string | undefined {
  const berkas = path.join(folder, figureName(index));
  return existsSync(berkas) ? readFileSync(berkas, "utf8") : undefined;
}

/** Konversi penuh satu modul; hasilnya dibuang, yang penting tidak ada galat. */
function check(unit: Unit, folder: string, tex: string): string {
  const { bodyHtml, exercises } = buildLesson({
    unit,
    tex,
    readSvg: (n) => readSvg(folder, n),
  });
  const panjang = exercises.reduce((n, x) => n + x.html.length, 0);
  const kb = Math.round((bodyHtml.length + panjang) / 1024);
  return `${unit.latihan?.length ?? 0} soal, ${kb} KB HTML`;
}

/** Buat SVG yang belum ada atau tidak cocok dengan TikZ-nya; SVG yang tidak dipakai dihapus. */
function draw(_unit: Unit, folder: string, tex: string): string {
  const sumber = allBlocks(parseLesson(tex)).flatMap((b) =>
    b.type === "figure" ? [b.source] : [],
  );
  const lama = sumber.every((t, i) =>
    readSvg(folder, i + 1)?.includes(`tikz:${figureHash(t)}`),
  );
  for (const b of readdirSync(folder)) {
    const n = /^gambar-(\d+)\.svg$/.exec(b)?.[1];
    if (n && Number(n) > sumber.length) rmSync(path.join(folder, b));
  }
  if (lama) return `${sumber.length} gambar, tidak berubah`;
  compileFigures(sumber, path.join(akar, "belajar/latex")).forEach((svg, i) => {
    readFigure(svg, sumber[i]!);
    writeFileSync(path.join(folder, figureName(i + 1)), svg);
  });
  return `${sumber.length} gambar dibuat`;
}
