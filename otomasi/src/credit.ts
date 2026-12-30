import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { dateInJakarta } from "./dates.js";

/** Jatah karakter per periode untuk tiap pilar (OTOMASI_V3 §7). */
export const JATAH = { kanal: 60_000, belajar: 60_000 } as const;
/** Rem darurat satu kali perintah, sama dengan batas di media.vo.api. */
export const MAKS_JALAN = 15_000;
/** Kredit ElevenLabs terisi ulang tiap tanggal 4. */
const HARI_ISI = 4;

/** Rekaman otomatis Belajar per scene per periode (OTOMASI_V3 §7, U08d D8). */
export const MAKS_OTOMATIS_SCENE = 2;
const KEPALA = "waktu\tpilar\tunit\tscene\tkarakter\tcara";

type Pillar = keyof typeof JATAH;
/** `perintah` = `mui vo` dari Telegram; `otomatis` = rekaman otomatis Belajar. */
export type RecordingMode = "perintah" | "otomatis";

/** Baris buku kredit periode ini: `[waktu, pilar, unit, scene, karakter, cara?]`. */
function periodRows(catatan: string, kini: Date): string[][] {
  const berkas = path.join(catatan, "kredit.tsv");
  if (!existsSync(berkas)) return [];
  const awal = creditPeriodStart(kini);
  return readFileSync(berkas, "utf8")
    .split("\n")
    .slice(1)
    .map((b) => b.split("\t"))
    .filter(([waktu]) => waktu && dateInJakarta(new Date(waktu)) >= awal);
}

/** Tanggal ISO awal periode kredit yang sedang berjalan. */
export function creditPeriodStart(kini: Date): string {
  const [tahun, bulan, hari] = dateInJakarta(kini).split("-").map(Number);
  const mundur = hari! < HARI_ISI ? 1 : 0;
  return new Date(Date.UTC(tahun!, bulan! - 1 - mundur, HARI_ISI))
    .toISOString()
    .slice(0, 10);
}

/** Jumlah karakter yang sudah dipakai satu pilar pada periode ini. */
export function usedCredit(catatan: string, pilar: Pillar, kini: Date): number {
  return periodRows(catatan, kini)
    .filter(([, p]) => p === pilar)
    .reduce((n, b) => n + Number(b[4]), 0);
}

/** Berapa kali satu scene Belajar direkam otomatis pada periode ini (termasuk yang gagal). */
export function autoRecordings(
  catatan: string,
  unit: string,
  scene: string,
  kini: Date,
): number {
  return periodRows(catatan, kini).filter(
    ([, p, u, s, , cara]) =>
      p === "belajar" && u === unit && s === scene && cara === "otomatis",
  ).length;
}

/**
 * Catat pemakaian SEBELUM merekam. Bila proses mati di tengah, buku kredit melebihkan, bukan
 * mengurangi, sehingga batasnya tidak pernah terlampaui tanpa diketahui.
 */
export function recordUsage(
  catatan: string,
  pilar: Pillar,
  unit: string,
  scene: string,
  karakter: number,
  kini: Date,
  cara: RecordingMode = "perintah",
): void {
  const berkas = path.join(catatan, "kredit.tsv");
  if (!existsSync(berkas)) appendFileSync(berkas, `${KEPALA}\n`);
  else {
    // Buku lama (U08b) belum punya kolom `cara`; baris lamanya dianggap `perintah`.
    const isi = readFileSync(berkas, "utf8");
    const [kepala, ...sisa] = isi.split("\n");
    if (kepala !== KEPALA) writeFileSync(berkas, [KEPALA, ...sisa].join("\n"));
  }
  appendFileSync(
    berkas,
    `${[kini.toISOString(), pilar, unit, scene, karakter, cara].join("\t")}\n`,
  );
}

/** Tolak rekaman yang melewati batas sekali jalan atau sisa jatah periode ini. */
export function assertCredit(
  catatan: string,
  pilar: Pillar,
  perlu: number,
  kini: Date,
): void {
  if (perlu > MAKS_JALAN)
    throw new Error(`${perlu} karakter melewati batas ${MAKS_JALAN} per jalan`);
  const sisa = JATAH[pilar] - usedCredit(catatan, pilar, kini);
  if (perlu > sisa)
    throw new Error(
      `jatah ${pilar} tidak cukup: perlu ${perlu}, sisa ${sisa} karakter sejak ${creditPeriodStart(kini)}`,
    );
}
