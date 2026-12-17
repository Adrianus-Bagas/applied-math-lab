#!/usr/bin/env node
// node dist/main.js nilai <id> <kode> --catatan <folder mui-catatan> [--akar <folder repo>]
// Kode keluar: 0 berhasil, 2 salah pakai atau nilai ditolak.
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { recordGrades } from "./grade.js";

const PAKAI = "nilai <id> <kode> --catatan <folder> [--akar <folder>]";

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
    if (a === "--catatan" || a === "--akar") opsi.set(a, arg[++i] ?? "");
    else posisi.push(a);
  }
  return { posisi, opsi };
}

try {
  const { posisi, opsi } = parseArguments(process.argv.slice(2));
  const [perintah, id, kode] = posisi;
  const catatan = opsi.get("--catatan");
  if (perintah !== "nilai" || !id || !kode || !catatan || posisi.length !== 3) {
    throw new Error(`pakai: ${PAKAI}`);
  }
  if (!statSync(catatan, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`folder catatan tidak ada: ${catatan}`);
  }
  const akar =
    opsi.get("--akar") || fileURLToPath(new URL("../..", import.meta.url));
  console.log(recordGrades(path.resolve(akar), catatan, id, kode));
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 2;
}
