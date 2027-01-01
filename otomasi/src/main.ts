#!/usr/bin/env node
// Kode keluar: 0 berhasil, 1 sebagian laporan gagal diimpor, 2 salah pakai atau masukan ditolak.
// Perintah Telegram diteruskan ke sini apa adanya oleh skill Hermes; semua masukan divalidasi di sini.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkAnswerKeys, formatKeyChecks } from "./answer-keys.js";
import { buildCards } from "./cards.js";
import { Commands } from "./commands.js";
import { readConfig } from "./config.js";
import { renderDeck } from "./deck.js";
import { loadGrades } from "./grade-store.js";
import { recordGrades } from "./grade.js";
import { composeMail, packMail, readSmtp } from "./mail.js";
import { buildPdf, materialCode } from "./pdf.js";
import { importReports } from "./reports.js";
import { importSent } from "./sent-log.js";
import { computeScore } from "./score.js";
import { runCommand } from "./run.js";
import { createTelegram } from "./telegram.js";
import { findAnyUnit, findUnit, listStudyUnits } from "./units.js";

const PAKAI = `pakai:
  status <id> | jadwal | antrean
  vo <id> [S<n>] | draf <id> [Scene] | final <id> | batal <id>
  tandai <id> naskah|qa|unggah
  nilai <id> <kode> | lapor | catatan <id>     (teks lapor dan catatan lewat stdin)
  pdf <id> | kirim <id> | ujiemail <id>        (materi Belajar)
alat:
  impor-terkirim <terkirim.tsv lama> [--catatan <folder>]
  surel <id> --simpan <folder>                 (PDF + .eml tanpa mengirim)
  nilai <id> <kode> --catatan <folder>
  impor <folder umpan/lapor> --catatan <folder>
  dek <folder keluaran> [id unit ...] [--belajar <folder>] [--catatan <folder>]
  kunci [id unit | kode ...]                   (\\kunci di modul vs kunci.ts; tidak di VPS)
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
    if (["--catatan", "--akar", "--belajar", "--simpan"].includes(a))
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

/** Rakit runner dari variabel lingkungan. */
function createCommands(akar: string): Commands {
  const env = process.env;
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: obrolan } = env;
  return new Commands({
    config: readConfig(akar),
    run: runCommand,
    kirim:
      token && obrolan
        ? createTelegram(token, obrolan)
        : {
            text: async (isi) => console.log(isi),
            media: async (_, berkas, isi) => console.log(`${isi}: ${berkas}`),
          },
    kini: () => new Date(),
    ...(env.ELEVENLABS_API_KEY ? { kunciVo: env.ELEVENLABS_API_KEY } : {}),
    ...(env.ELEVENLABS_API_KEY_BELAJAR
      ? { kunciVoBelajar: env.ELEVENLABS_API_KEY_BELAJAR }
      : {}),
    ...(readSmtp(env) ? { smtp: readSmtp(env)! } : {}),
    ...(env.LAB_BELAJAR_KODE
      ? {
          apiBelajar: {
            url:
              env.LAB_BELAJAR_API ||
              "https://api.applied-math-lab.portfolio-bagas.tech",
            kode: env.LAB_BELAJAR_KODE,
          },
        }
      : {}),
  });
}

/** Perintah yang hanya dipanggil unit systemd, yang menyetel MUI_SISTEM. sudo membuang variabel itu. */
async function runInternal(c: Commands, perintah: string): Promise<void> {
  if (!process.env.MUI_SISTEM)
    throw new Error(`${perintah} hanya dijalankan systemd`);
  if (perintah === "_antrean") await c.work();
  else if (perintah === "_malam") console.log(c.night());
  else if (perintah === "_pengingat") await c.remind();
  else if (perintah === "_segarkan") await c.refresh();
  else if (perintah === "_precek") await c.precheck();
  else if (perintah === "_kirim") console.log(c.sendToday());
  else throw new Error(PAKAI);
}

/** Jalankan perintah runner; `undefined` bila bentuknya tidak dikenal. */
function runPublic(c: Commands, posisi: string[]): string | undefined {
  const [perintah, a, b] = posisi;
  switch (`${perintah}/${posisi.length - 1}`) {
    case "status/0":
    case "jadwal/0":
      return c.schedule();
    case "status/1":
      return c.status(a!);
    case "antrean/0":
      return c.queue();
    case "vo/1":
    case "vo/2":
      return c.voiceover(a!, b);
    case "draf/1":
    case "draf/2":
      return c.draft(a!, b);
    case "final/1":
      return c.final(a!);
    case "batal/1":
      return c.cancel(a!);
    case "tandai/2":
      return c.mark(a!, b!);
    case "nilai/2":
      return c.grade(a!, b!);
    case "lapor/0":
      return c.feedback(readFileSync(0, "utf8"));
    case "catatan/1":
      return c.feedback(readFileSync(0, "utf8"), a!);
    case "pdf/1":
      return c.pdf(a!);
    case "kirim/1":
      return c.send(a!);
    case "ujiemail/1":
      return c.testMail(a!);
    default:
      return undefined;
  }
}

try {
  const { posisi, opsi } = parseArguments(process.argv.slice(2));
  const [perintah, a, b] = posisi;
  const akar = path.resolve(
    opsi.get("--akar") || fileURLToPath(new URL("../..", import.meta.url)),
  );
  const catatan = opsi.get("--catatan");
  if (perintah?.startsWith("_")) {
    await runInternal(createCommands(akar), perintah);
  } else if (
    catatan !== undefined &&
    perintah === "nilai" &&
    a &&
    b &&
    posisi.length === 3
  ) {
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
  } else if (perintah === "impor-terkirim" && a && posisi.length === 2) {
    const folder = requireFolder(catatan ?? readConfig(akar).catatan);
    const { ditulis, tidakDikenal } = importSent(
      folder,
      a,
      listStudyUnits(akar),
    );
    console.log(`${ditulis.length} kiriman lama dicatat: ${ditulis.join(" ")}`);
    if (tidakDikenal.length > 0) {
      console.error(`kode tanpa unit: ${tidakDikenal.join(" ")}`);
      process.exitCode = 1;
    }
  } else if (perintah === "surel" && a && opsi.get("--simpan")) {
    // Uji banding U08c: render memakai MUI_RENDER, Drive tidak dihubungi (video = "menyusul").
    const simpan = opsi.get("--simpan")!;
    const config = readConfig(akar);
    const k = {
      config,
      run: runCommand,
      kirim: { text: async () => {}, media: async () => {} },
      kini: () => new Date(),
    };
    const unit = findAnyUnit(akar, a);
    const kode = materialCode(unit);
    const pdf = buildPdf(k, unit, simpan);
    const surat = composeMail(unit, kode, pdf, new Map(), false);
    writeFileSync(path.join(simpan, `${kode}.eml`), await packMail(surat));
    console.log(`${kode}.eml (${pdf.info})`);
  } else if (perintah === "kunci") {
    const hasil = checkAnswerKeys(akar, posisi.slice(1));
    console.log(formatKeyChecks(hasil) || "tidak ada modul");
    if (hasil.some((h) => h.hasil === "gagal")) process.exitCode = 1;
  } else if (perintah === "dek" && a) {
    const belajar = opsi.get("--belajar") ?? path.join(akar, "belajar");
    if (catatan !== undefined) requireFolder(catatan);
    console.log(
      writeDecks(akar, requireFolder(belajar), a, posisi.slice(2), catatan),
    );
  } else {
    const balasan = runPublic(createCommands(akar), posisi);
    if (balasan === undefined) throw new Error(PAKAI);
    console.log(balasan);
  }
} catch (e) {
  console.error(`DITOLAK: ${(e as Error).message}`);
  process.exitCode = 2;
}
