import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { dateInJakarta } from "./dates.js";

/** Jatah karakter per periode untuk tiap pilar (OTOMASI_V3 §7). */
export const JATAH = { kanal: 60_000, belajar: 60_000 } as const;
/** Rem darurat satu kali perintah, sama dengan batas di media.vo.api. */
export const MAKS_JALAN = 15_000;
/** Kredit ElevenLabs terisi ulang tiap tanggal 4. */
const HARI_ISI = 4;

type Pillar = keyof typeof JATAH;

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
  const berkas = path.join(catatan, "kredit.tsv");
  if (!existsSync(berkas)) return 0;
  const awal = creditPeriodStart(kini);
  return readFileSync(berkas, "utf8")
    .split("\n")
    .slice(1)
    .map((b) => b.split("\t"))
    .filter(
      ([waktu, p]) =>
        waktu && p === pilar && dateInJakarta(new Date(waktu)) >= awal,
    )
    .reduce((n, b) => n + Number(b[4]), 0);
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
): void {
  const berkas = path.join(catatan, "kredit.tsv");
  if (!existsSync(berkas))
    appendFileSync(berkas, "waktu\tpilar\tunit\tscene\tkarakter\n");
  appendFileSync(
    berkas,
    `${[kini.toISOString(), pilar, unit, scene, karakter].join("\t")}\n`,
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
