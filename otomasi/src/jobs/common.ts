import type { Context } from "../context.js";
import { ensureSoundEffects, pullVoice } from "../drive.js";
import { assertCuesMerged, readVoices, syncMedia } from "../media-tool.js";
import type { Video } from "../units.js";

/**
 * Tarik `main` terbaru. Gagal bila salinan kerja berubah, supaya tidak ada yang tertimpa diam-diam.
 * Kunci: perintah Telegram, antrean, dan timer bisa menarik pada saat yang sama.
 */
export function pullRepository(k: Context): void {
  const tarik = "-w 120 .git/otomasi.lock git pull --ff-only -q";
  k.run("flock", tarik.split(" "), { cwd: k.config.akar });
}

/** Siapkan semua masukan render: lingkungan Python, efek suara (kanal), dan VO dari Drive. */
export function prepareSources(k: Context, v: Video): string {
  syncMedia(k);
  if (v.pilar === "kanal") ensureSoundEffects(k);
  pullVoice(k, v);
  assertCuesMerged(readVoices(k, [v.nama], v.pilar)[v.nama] ?? {});
  return v.nama;
}
