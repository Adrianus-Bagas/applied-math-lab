import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Grade } from "./score.js";

/** Satu kali `mui nilai`. Disimpan di repo privat mui-catatan, tidak pernah di repo ini. */
export interface GradeEvent {
  versi: 1;
  unit: string;
  /** ISO 8601 UTC. */
  waktu: string;
  /** id latihan → nilai. */
  hasil: Record<string, Grade>;
}

/**
 * Tulis kejadian ke `<catatan>/nilai/<waktu>__<unit>.json`.
 *
 * Satu kejadian = satu berkas baru, jadi push dari VPS dan Claude tidak pernah mengubah berkas
 * yang sama. Flag `wx` menolak menimpa.
 */
export function saveGrades(catatan: string, kejadian: GradeEvent): string {
  const folder = path.join(catatan, "nilai");
  mkdirSync(folder, { recursive: true });
  const stempel = kejadian.waktu.replace(/[-:.]/g, "");
  const berkas = path.join(folder, `${stempel}__${kejadian.unit}.json`);
  writeFileSync(berkas, `${JSON.stringify(kejadian, null, 2)}\n`, {
    flag: "wx",
  });
  return berkas;
}

/** Nilai terakhir tiap latihan satu unit: kejadian dilipat menurut waktu, yang baru menimpa. */
export function loadGrades(catatan: string, unit: string): Map<string, Grade> {
  const folder = path.join(catatan, "nilai");
  if (!existsSync(folder)) return new Map();
  const kejadian = readdirSync(folder)
    .filter((b) => b.endsWith(`__${unit}.json`))
    .map(
      (b) =>
        JSON.parse(readFileSync(path.join(folder, b), "utf8")) as GradeEvent,
    )
    .sort((a, b) => Date.parse(a.waktu) - Date.parse(b.waktu));
  return new Map(kejadian.flatMap((k) => Object.entries(k.hasil)));
}
