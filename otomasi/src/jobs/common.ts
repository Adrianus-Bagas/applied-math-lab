import type { Unit } from "@lab/unit";
import type { Context } from "../context.js";
import { ensureSoundEffects, pullVoice } from "../drive.js";
import { assertCuesMerged, readVoices, syncMedia } from "../media-tool.js";
import { episodeName } from "../units.js";

/**
 * Tarik `main` terbaru. Gagal bila salinan kerja berubah, supaya tidak ada yang tertimpa diam-diam.
 * Kunci: perintah Telegram, antrean, dan timer bisa menarik pada saat yang sama.
 */
export function pullRepository(k: Context): void {
  const tarik = "-w 120 .git/otomasi.lock git pull --ff-only -q";
  k.run("flock", tarik.split(" "), { cwd: k.config.akar });
}

/** Siapkan semua masukan render: lingkungan Python, efek suara, dan VO dari Drive. */
export function prepareSources(k: Context, unit: Unit): string {
  const ep = episodeName(unit);
  syncMedia(k);
  ensureSoundEffects(k);
  pullVoice(k, ep);
  assertCuesMerged(readVoices(k, [ep])[ep] ?? {});
  return ep;
}
