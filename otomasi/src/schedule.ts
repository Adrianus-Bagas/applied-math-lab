import type { Unit } from "@lab/unit";
import { daysBetween, shortDate } from "./dates.js";
import type { StageResult } from "./stage.js";
import { episodeName } from "./units.js";

const HARI_INGAT = 14;

/** Hal yang perlu dikerjakan untuk satu episode dalam 14 hari ke depan. */
function actions(u: Unit, tahap: StageResult, kini: string): string[] {
  const hasil: string[] = [];
  const terbit = tahap.tahap === "terbit";
  const sisa = u.tayang ? daysBetween(kini, u.tayang) : Infinity;
  if (!terbit && sisa >= 0 && sisa <= HARI_INGAT)
    hasil.push(`⚠ belum dijadwalkan di YouTube, tayang ${sisa} hari lagi`);
  if (!terbit && u.tenggat && daysBetween(kini, u.tenggat) <= HARI_INGAT)
    hasil.push(`🎯 tenggat ${shortDate(u.tenggat)}`);
  const posting = u.posting ? daysBetween(kini, u.posting) : -1;
  if (posting >= 0 && posting <= 7)
    hasil.push(`📝 postingan ${shortDate(u.posting!)}`);
  return hasil;
}

/** Episode bertanggal, urut tayang. */
function dated(episode: Unit[]): (Unit & { tayang: string })[] {
  return episode
    .filter((u): u is Unit & { tayang: string } => u.tayang !== undefined)
    .sort(
      (a, b) => a.tayang.localeCompare(b.tayang) || a.id.localeCompare(b.id),
    );
}

/** Isi `mui jadwal`: episode yang belum lewat seminggu, lalu modul belajar dua minggu ke depan. */
export function formatSchedule(
  episode: Unit[],
  belajar: Unit[],
  tahap: Map<string, StageResult>,
  kini: string,
): string {
  const baris = dated(episode)
    .filter((u) => daysBetween(kini, u.tayang) >= -7)
    .flatMap((u) => {
      const t = tahap.get(u.id)!;
      return [
        `${shortDate(u.tayang)} · ${episodeName(u)} [${t.tahap}] · ${daysBetween(kini, u.tayang)} hari${u.posting ? ` · postingan ${shortDate(u.posting)}` : ""}`,
        ...(t.kurang.length > 0 ? [`belum: ${t.kurang.join(", ")}`] : []),
        ...(u.catatan ? [u.catatan] : []),
        ...actions(u, t, kini),
      ].map((b, i) => (i === 0 ? b : `   ${b}`));
    });
  const modul = belajar
    .filter((u) => {
      const sisa = u.kirim ? daysBetween(kini, u.kirim) : -1;
      return sisa >= 0 && sisa <= HARI_INGAT;
    })
    .sort((a, b) => a.kirim!.localeCompare(b.kirim!))
    .map((u) => `${shortDate(u.kirim!)} · ${u.id} · ${u.judul}`);
  return [
    `📅 Jadwal per ${shortDate(kini)} ${kini.slice(0, 4)}`,
    ...baris,
    ...(modul.length > 0 ? ["", "📘 Modul belajar", ...modul] : []),
  ].join("\n");
}

/** Pengingat Senin; `undefined` bila tidak ada yang perlu dikerjakan. */
export function formatReminder(
  episode: Unit[],
  tahap: Map<string, StageResult>,
  kini: string,
): string | undefined {
  const isi = dated(episode).flatMap((u) => {
    const t = tahap.get(u.id)!;
    const perlu = actions(u, t, kini);
    if (perlu.length === 0) return [];
    return [
      [
        `${shortDate(u.tayang)} · ${episodeName(u)} [${t.tahap}]`,
        ...perlu,
        ...(u.catatan ? [u.catatan] : []),
      ].join("\n  "),
    ];
  });
  if (isi.length === 0) return undefined;
  return [
    `📅 Pengingat kanal (${shortDate(kini)}, ${HARI_INGAT} hari ke depan)`,
    ...isi,
  ].join("\n\n");
}
