import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Unit } from "@lab/unit";
import { materialCode } from "./pdf.js";
import { listStudyUnits } from "./units.js";

/** Satu-satunya impor yang diizinkan di `kunci.ts` (aturan anti-melingkar, OTOMASI_V3 §9). */
export const IZIN_IMPOR = "@lab/matematika/pecahan";
/** Materi yang dikirim mulai tanggal ini wajib punya `kunci.ts` (Mg 6, OTOMASI_V3 §2). */
export const WAJIB_SEJAK = "2027-03-01";
/** Nama kunci: huruf, angka, `_`, `.`, diawali huruf. */
const NAMA = /^[A-Za-z][\w.]*$/;
/** Batas waktu satu `kunci.ts`; hitungan kunci jawaban selesai jauh di bawah ini. */
const BATAS_MS = 20_000;

/** Satu pemakaian `\kunci{nama}{tampil}` di modul. */
export interface KeyUse {
  nama: string;
  tampil: string;
  berkas: string;
  baris: number;
}

/** Hapus komentar LaTeX (`%` yang tidak didahului `\`) tanpa mengubah nomor baris. */
function stripComments(tex: string): string {
  return tex
    .split("\n")
    .map((b) => b.replace(/(^|[^\\])%.*$/, "$1"))
    .join("\n");
}

/** Isi kurung kurawal yang dimulai di `awal` (harus `{`), dengan kurung bersarang; `\{` dilewati. */
function readGroup(
  tex: string,
  awal: number,
): { isi: string; akhir: number } | undefined {
  let i = awal;
  while (/\s/.test(tex[i] ?? "")) i++;
  if (tex[i] !== "{") return undefined;
  let dalam = 0;
  for (let j = i; j < tex.length; j++) {
    const c = tex[j];
    if (c === "\\") {
      j++;
      continue;
    }
    if (c === "{") dalam++;
    if (c === "}" && --dalam === 0)
      return { isi: tex.slice(i + 1, j), akhir: j + 1 };
  }
  return undefined;
}

/** Semua `\kunci{nama}{tampil}` dalam satu berkas `.tex`. Bentuk yang rusak dilaporkan di `galat`. */
export function findKeyUses(
  tex: string,
  berkas: string,
): { pakai: KeyUse[]; galat: string[] } {
  const bersih = stripComments(tex);
  const pakai: KeyUse[] = [];
  const galat: string[] = [];
  for (const m of bersih.matchAll(/\\kunci(?![A-Za-z@])/g)) {
    const baris = bersih.slice(0, m.index).split("\n").length;
    const nama = readGroup(bersih, m.index + m[0].length);
    const tampil = nama && readGroup(bersih, nama.akhir);
    if (!nama || !tampil) {
      galat.push(`${berkas}:${baris}: \\kunci harus {nama}{tampil}`);
      continue;
    }
    const n = nama.isi.trim();
    if (!NAMA.test(n)) {
      galat.push(`${berkas}:${baris}: nama kunci tidak sah: "${n}"`);
      continue;
    }
    pakai.push({ nama: n, tampil: tampil.isi.trim(), berkas, baris });
  }
  return { pakai, galat };
}

/** Semua spesifier impor di `kunci.ts`; `import()` dinamis dan `require` ditolak. */
export function checkImports(sumber: string): string[] {
  const galat: string[] = [];
  if (/\bimport\s*\(/.test(sumber)) galat.push("import() dinamis dilarang");
  if (/\brequire\s*\(/.test(sumber)) galat.push("require() dilarang");
  for (const m of sumber.matchAll(
    /\b(?:import|export)\b[^"'`;]*?\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']/g,
  )) {
    const spes = m[1] ?? m[2]!;
    if (spes !== IZIN_IMPOR)
      galat.push(`impor "${spes}" dilarang; hanya "${IZIN_IMPOR}"`);
  }
  return galat;
}

/** Berkas aritmetika pecahan yang sudah dibangun (`packages/matematika/dist`). */
function fractionModule(akar: string): string {
  const berkas = path.join(akar, "packages/matematika/dist/fraction.js");
  if (!existsSync(berkas))
    throw new Error("packages/matematika belum dibangun (just build-konten)");
  return berkas;
}

/**
 * Jalankan `kunci.ts` di proses Node terpisah dan kembalikan `{nama: tampil}`.
 *
 * Berkas ini masuk lewat lajur Konten tanpa ditinjau, jadi hanya boleh dijalankan di CI dan sesi
 * Claude, tidak pernah di VPS (U08d D1). Proses anak tidak mewarisi variabel lingkungan apa pun
 * selain PATH. Spesifier impor diganti dengan jalur berkas pecahan, karena `belajar/` tidak punya
 * `node_modules`.
 */
export function evaluateKeys(
  akar: string,
  kunciTs: string,
): Record<string, string> {
  if (process.env.MUI_VPS)
    throw new Error(
      "kunci.ts tidak dijalankan di VPS (U08d D1); cek kunci ada di CI dan sesi Claude",
    );
  const sumber = readFileSync(kunciTs, "utf8");
  const galatImpor = checkImports(sumber);
  if (galatImpor.length > 0) throw new Error(galatImpor.join("; "));
  const kerja = mkdtempSync(path.join(tmpdir(), "kunci-"));
  try {
    const salinan = path.join(kerja, "kunci.mts");
    const url = pathToFileURL(fractionModule(akar)).href;
    writeFileSync(
      salinan,
      sumber
        .split(`"${IZIN_IMPOR}"`)
        .join(`"${url}"`)
        .split(`'${IZIN_IMPOR}'`)
        .join(`"${url}"`),
    );
    const skrip = `const m = await import(${JSON.stringify(pathToFileURL(salinan).href)});
process.stdout.write(JSON.stringify(m.default ?? null));`;
    const bendera = process.features.typescript
      ? []
      : ["--experimental-strip-types"];
    const h = spawnSync(
      process.execPath,
      [...bendera, "--no-warnings", "--input-type=module", "-e", skrip],
      {
        cwd: kerja,
        encoding: "utf8",
        timeout: BATAS_MS,
        env: { PATH: process.env.PATH ?? "/usr/bin:/bin" },
      },
    );
    if (h.error) throw new Error(`kunci.ts tidak jalan: ${h.error.message}`);
    if (h.status !== 0) {
      const pesan = h.stderr
        .split("\n")
        .filter((b) => /Error|galat|^\s*at .*kunci\.mts/.test(b))
        .slice(0, 4)
        .join(" | ");
      throw new Error(`kunci.ts gagal: ${pesan || h.stderr.slice(0, 300)}`);
    }
    const isi = JSON.parse(h.stdout) as unknown;
    if (isi === null || typeof isi !== "object" || Array.isArray(isi))
      throw new Error("kunci.ts harus `export default { nama: teks, … }`");
    const hasil: Record<string, string> = {};
    for (const [nama, nilai] of Object.entries(isi)) {
      if (!NAMA.test(nama)) throw new Error(`nama kunci tidak sah: "${nama}"`);
      if (typeof nilai !== "string")
        throw new Error(
          `${nama}: nilai harus teks LaTeX (pakai decimal, integer, percent, frac)`,
        );
      hasil[nama] = nilai;
    }
    return hasil;
  } finally {
    rmSync(kerja, { recursive: true, force: true });
  }
}

/** Hasil pemeriksaan satu modul. */
export interface KeyCheck {
  kode: string;
  /** `tanpa-kunci` = modul lama tanpa `kunci.ts`, dilewati. */
  hasil: "ok" | "gagal" | "tanpa-kunci";
  jumlah: number;
  galat: string[];
}

/** `.tex` di folder modul, selain berkas yang ditulis runner. */
function moduleTexFiles(folder: string): string[] {
  return readdirSync(folder)
    .filter((b) => b.endsWith(".tex") && b !== "rujukan.tex")
    .sort();
}

/** Cocokkan setiap `\kunci` di modul dengan keluaran `kunci.ts`, dua arah. */
export function compareKeys(
  pakai: readonly KeyUse[],
  kunci: Readonly<Record<string, string>>,
): string[] {
  const galat: string[] = [];
  for (const p of pakai) {
    const harap = kunci[p.nama];
    if (harap === undefined)
      galat.push(
        `${p.berkas}:${p.baris}: \\kunci{${p.nama}} tidak ada di kunci.ts`,
      );
    else if (harap !== p.tampil)
      galat.push(
        `${p.berkas}:${p.baris}: ${p.nama}: modul "${p.tampil}", kunci.ts "${harap}"`,
      );
  }
  const dipakai = new Set(pakai.map((p) => p.nama));
  for (const nama of Object.keys(kunci))
    if (!dipakai.has(nama)) galat.push(`kunci ${nama} tidak dipakai di modul`);
  return galat;
}

/** Periksa satu modul: `\kunci` di semua `.tex`-nya terhadap `kunci.ts` di folder yang sama. */
export function checkModule(akar: string, unit: Unit): KeyCheck {
  const kode = materialCode(unit);
  const folder = path.join(akar, unit.sumber ?? "");
  const kunciTs = path.join(folder, "kunci.ts");
  const galat: string[] = [];
  const pakai: KeyUse[] = [];
  for (const b of moduleTexFiles(folder)) {
    const h = findKeyUses(readFileSync(path.join(folder, b), "utf8"), b);
    pakai.push(...h.pakai);
    galat.push(...h.galat);
  }
  if (!existsSync(kunciTs)) {
    if (unit.kirim && unit.kirim >= WAJIB_SEJAK)
      galat.push(
        `kunci.ts wajib untuk materi yang dikirim mulai ${WAJIB_SEJAK}`,
      );
    if (pakai.length > 0) galat.push("modul memakai \\kunci tanpa kunci.ts");
    return {
      kode,
      hasil: galat.length > 0 ? "gagal" : "tanpa-kunci",
      jumlah: 0,
      galat,
    };
  }
  try {
    galat.push(...compareKeys(pakai, evaluateKeys(akar, kunciTs)));
  } catch (e) {
    galat.push((e as Error).message);
  }
  return {
    kode,
    hasil: galat.length > 0 ? "gagal" : "ok",
    jumlah: pakai.length,
    galat,
  };
}

/**
 * Periksa modul yang disebut (id unit atau kode sampul), atau semua modul yang `.tex`-nya ada.
 * Unit tanpa folder modul (materi yang belum ditulis) dilewati.
 */
export function checkAnswerKeys(
  akar: string,
  pilih: string[] = [],
): KeyCheck[] {
  const cari = pilih.map((p) => p.toLowerCase());
  const unit = listStudyUnits(akar).filter((u) => {
    if (cari.length === 0) return true;
    const kode = materialCode(u).toLowerCase();
    return cari.some((c) => c === u.id || c === kode || u.id.endsWith(`-${c}`));
  });
  if (cari.length > 0 && unit.length === 0)
    throw new Error(`modul tidak dikenal: ${pilih.join(" ")}`);
  return unit
    .filter((u) => {
      const folder = path.join(akar, u.sumber ?? "");
      return existsSync(path.join(folder, `${materialCode(u)}.tex`));
    })
    .map((u) => checkModule(akar, u));
}

/** Ringkasan untuk terminal: satu baris per modul, galat di bawahnya. */
export function formatKeyChecks(hasil: readonly KeyCheck[]): string {
  return hasil
    .map((h) =>
      [
        h.hasil === "ok"
          ? `OK ${h.kode}: ${h.jumlah} \\kunci cocok`
          : h.hasil === "tanpa-kunci"
            ? `-- ${h.kode}: tanpa kunci.ts (modul lama)`
            : `GAGAL ${h.kode}`,
        ...h.galat.map((g) => `   ${g}`),
      ].join("\n"),
    )
    .join("\n");
}
