import type { Unit } from "@lab/unit";
import type { Context } from "../context.js";
import { ensureSoundEffects, pullVoice } from "../drive.js";
import { assertCuesMerged, readVoices, syncMedia } from "../media-tool.js";
import { episodeName } from "../units.js";

/** Tarik `main` terbaru. Gagal bila salinan kerja berubah, supaya tidak ada yang tertimpa diam-diam. */
export function pullRepository(k: Context): void {
  k.run("git", ["pull", "--ff-only", "-q"], { cwd: k.config.akar });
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
