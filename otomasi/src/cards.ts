import type { Unit } from "@lab/unit";
import type { Card } from "./deck.js";
import { texToHtml } from "./tex.js";

export interface ModuleExercise {
  level: string;
  soal: string;
  jawaban: string;
}

/** Soal latihan modul menurut urutan, dipasangkan dengan jawabannya lewat label `soal:<n>`. */
export function readExercises(tex: string): ModuleExercise[] {
  const jawaban = new Map(
    [
      ...tex.matchAll(
        /\\begin\{jawab\}\{Soal \\ref\{(soal:\d+)\}\}([\s\S]*?)\\end\{jawab\}/g,
      ),
    ].map(([, label, isi]) => [label, isi!]),
  );
  return [
    ...tex.matchAll(/\\begin\{soal\}\{(\d)\}\{\d+\}([\s\S]*?)\\end\{soal\}/g),
  ].map(([, level, soal], i) => {
    const label = /\\label\{(soal:\d+)\}/.exec(soal!)?.[1];
    const jawab = jawaban.get(label);
    if (jawab === undefined) throw new Error(`Soal ${i + 1} tanpa jawaban`);
    return { level: `L${level}`, soal: soal!, jawaban: jawab };
  });
}

/**
 * Kartu untuk latihan `review = true`.
 *
 * Sekaligus memeriksa bahwa unit dan modul cocok: jumlah soal, level, dan nomor di akhir id.
 * Tanpa ini, kode `bbsxb-?` bisa menilai soal yang salah.
 */
export function buildCards(unit: Unit, tex: string): Card[] {
  const latihan = unit.latihan ?? [];
  const soal = readExercises(tex);
  if (latihan.length !== soal.length) {
    throw new Error(
      `${unit.id}: ${latihan.length} latihan di unit, ${soal.length} soal di modul`,
    );
  }
  const kode = unit.sumber?.split("/").at(-1);
  return latihan.flatMap((l, i) => {
    const s = soal[i]!;
    if (l.level !== s.level || Number(l.id.slice(-2)) !== i + 1) {
      throw new Error(`${l.id} tidak cocok dengan Soal ${i + 1} (${s.level})`);
    }
    if (!l.review) return [];
    return [
      {
        id: l.id,
        depan: `<small>${kode} · Soal ${i + 1}</small>\n${texToHtml(s.soal)}`,
        belakang: texToHtml(s.jawaban),
        tag: [unit.id, l.level],
      },
    ];
  });
}
