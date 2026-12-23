import { MAKS_JALAN } from "./credit.js";
import type { SceneVoice } from "./media-tool.js";

/**
 * Perencana otomasi video Belajar (U08d D8): fungsi murni, diisi `segarkan`. Belajar tidak punya
 * gerbang QA manusia (OTOMASI_V3 §2), jadi naskah yang masuk `main` direkam, dan video yang semua
 * scene-nya bersuara serta beranimasi mode VO dirender final malam itu.
 */

/** Hanya video materi yang dikirim dalam sekian hari yang direkam otomatis. */
export const HARI_VO_OTOMATIS = 21;

/** Satu video Belajar calon VO otomatis. */
export interface AutoVoiceVideo {
  kunci: string;
  nama: string;
  unit: string;
  kirim: string;
  suara: Record<string, SceneVoice>;
}

/** Satu scene yang akan direkam (atau ditunda karena jatah). */
export interface AutoVoiceScene {
  kunci: string;
  nama: string;
  scene: string;
  /** Kredit yang terpakai: 0 bila take untuk teks itu sudah ada. */
  karakter: number;
}

/** Bukti di luar data video yang dipakai perencana. */
export interface AutoVoiceOptions {
  /** Sisa jatah Belajar periode ini. */
  sisa: number;
  /** Jumlah rekaman otomatis scene ini periode ini. */
  autoCount: (unit: string, scene: string) => number;
  /** Benar bila rekaman otomatis untuk naskah ini (sidik) pernah gagal. */
  failed: (kunci: string, scene: string, sidik: string) => boolean;
  /** Benar bila job VO untuk video ini sedang menunggu atau berjalan. */
  pending: (kunci: string) => boolean;
  maksPerScene: number;
}

/** Urutkan kode scene secara angka: S2 sebelum S10. */
function sceneOrder(a: string, b: string): number {
  return Number(a.replace(/\D/g, "")) - Number(b.replace(/\D/g, ""));
}

/**
 * Scene yang direkam otomatis jalan ini. Tanggal kirim terdekat lebih dulu; begitu satu scene tidak
 * muat dalam sisa jatah (dan batas 15 ribu per jalan), scene berikutnya ikut ditunda, supaya materi
 * yang lebih dekat tidak dilangkahi materi yang lebih jauh.
 */
export function planAutoVoice(
  video: readonly AutoVoiceVideo[],
  o: AutoVoiceOptions,
): { rekam: AutoVoiceScene[]; ditunda: AutoVoiceScene[] } {
  let anggaran = Math.min(MAKS_JALAN, o.sisa);
  let penuh = false;
  const rekam: AutoVoiceScene[] = [];
  const ditunda: AutoVoiceScene[] = [];
  const urut = [...video].sort(
    (a, b) => a.kirim.localeCompare(b.kirim) || a.nama.localeCompare(b.nama),
  );
  for (const v of urut) {
    if (o.pending(v.kunci)) continue;
    const basi = Object.keys(v.suara)
      .filter((s) => ["beda", "belum"].includes(v.suara[s]!.vo))
      .sort(sceneOrder);
    for (const scene of basi) {
      const s = v.suara[scene]!;
      if (o.failed(v.kunci, scene, s.sidik)) continue;
      const karakter = s.take ? 0 : s.karakter;
      if (karakter > 0 && o.autoCount(v.unit, scene) >= o.maksPerScene)
        continue;
      const item = { kunci: v.kunci, nama: v.nama, scene, karakter };
      if (penuh || karakter > anggaran) {
        penuh = true;
        ditunda.push(item);
        continue;
      }
      anggaran -= karakter;
      rekam.push(item);
    }
  }
  return { rekam, ditunda };
}

/**
 * Video siap final otomatis: semua scene di naskah cocok dengan rekamannya (cues sudah di `main`),
 * dan tidak ada scene yang animasinya belum mode VO.
 */
export function readyForFinal(
  suara: Record<string, SceneVoice>,
  animasiKurang: readonly string[],
): boolean {
  const scene = Object.values(suara);
  return (
    scene.length > 0 &&
    scene.every((s) => s.vo === "cocok") &&
    animasiKurang.length === 0
  );
}
