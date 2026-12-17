import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Run } from "./run.js";

/** Waktu ISO UTC sebagai awalan nama berkas, sehingga urutan nama = urutan waktu. */
export function timeStamp(waktu: string): string {
  return waktu.replace(/[-:.]/g, "");
}

/**
 * Tulis satu kejadian ke `<catatan>/<folder>/<waktu>__<nama>.json`.
 *
 * Satu kejadian = satu berkas baru, jadi push dari VPS dan Claude tidak pernah mengubah berkas
 * yang sama. Flag `wx` menolak menimpa.
 */
export function saveEvent(
  catatan: string,
  folder: string,
  nama: string,
  kejadian: { waktu: string },
): string {
  const tujuan = path.join(catatan, folder);
  mkdirSync(tujuan, { recursive: true });
  const berkas = path.join(
    tujuan,
    `${timeStamp(kejadian.waktu)}__${nama}.json`,
  );
  writeFileSync(berkas, `${JSON.stringify(kejadian, null, 2)}\n`, {
    flag: "wx",
  });
  return berkas;
}

/** Keputusan yang tidak bisa disimpulkan dari berkas (OTOMASI_V3 §2). */
export const KEPUTUSAN = ["naskah", "qa", "unggah"] as const;
export type Decision = (typeof KEPUTUSAN)[number];

interface DecisionEvent {
  versi: 1;
  unit: string;
  waktu: string;
  keputusan: Decision[];
}

/** Catat satu atau beberapa keputusan untuk satu unit. */
export function saveDecision(
  catatan: string,
  unit: string,
  keputusan: Decision[],
  waktu: string = new Date().toISOString(),
): void {
  const kejadian: DecisionEvent = { versi: 1, unit, waktu, keputusan };
  saveEvent(catatan, "keputusan", unit, kejadian);
}

/** Semua keputusan, dikelompokkan per unit. */
export function loadDecisions(catatan: string): Map<string, Set<Decision>> {
  const hasil = new Map<string, Set<Decision>>();
  const folder = path.join(catatan, "keputusan");
  if (!existsSync(folder)) return hasil;
  for (const b of readdirSync(folder).filter((b) => b.endsWith(".json"))) {
    const k = JSON.parse(
      readFileSync(path.join(folder, b), "utf8"),
    ) as DecisionEvent;
    hasil.set(k.unit, new Set([...(hasil.get(k.unit) ?? []), ...k.keputusan]));
  }
  return hasil;
}

const SINKRON = `
git add -A
git diff --cached --quiet || git -c user.name="MUI VPS" -c user.email="mui-vps@users.noreply.github.com" commit -qm "$1" || exit 1
git -c user.name="MUI VPS" -c user.email="mui-vps@users.noreply.github.com" pull -q --rebase || { git rebase --abort 2>/dev/null; exit 1; }
git push -q`;

/**
 * Commit semua catatan baru lalu samakan dengan GitHub.
 *
 * Kegagalan jaringan tidak membuang apa pun: commit tetap ada dan ikut terkirim pada sinkron
 * berikutnya. Kunci mencegah perintah Telegram dan antrean menjalankan git bersamaan.
 *
 * @returns `false` bila catatan baru tersimpan di VPS saja.
 */
export function syncNotes(run: Run, catatan: string, pesan: string): boolean {
  try {
    const kunci = path.join(".git", "otomasi.lock");
    run("flock", ["-w", "60", kunci, "bash", "-c", SINKRON, "_", pesan], {
      cwd: catatan,
    });
    return true;
  } catch (e) {
    console.error(`sinkron catatan: ${(e as Error).message}`);
    return false;
  }
}
