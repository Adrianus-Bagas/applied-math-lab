import { readFileSync } from "node:fs";
import path from "node:path";
import type { Context } from "../context.js";
import { runMedia } from "../media-tool.js";
import { listScenes, RenderWorkspace } from "../render.js";
import { CommandError } from "../run.js";
import type { Video } from "../units.js";
import { prepareSources } from "./common.js";

/** Cek timing dari kode dan cues; tidak menjalankan kode animasi. */
function checkTiming(k: Context, v: Video): string {
  try {
    return runMedia(k, ["cek", v.pilar, v.nama]);
  } catch (e) {
    if (e instanceof CommandError) return e.keluaran; // masalah timing = laporan, bukan kegagalan
    throw e;
  }
}

/** `mui draf`: cek timing dan tata letak, lalu kirim klip mutu rendah tiap scene ke Telegram. */
export async function renderDraft(
  k: Context,
  v: Video,
  scene?: string,
): Promise<void> {
  const ep = prepareSources(k, v);
  const kode = path.join(k.config.akar, v.folder, `${ep}.py`);
  const daftar = listScenes(readFileSync(kode, "utf8"));
  if (scene && !daftar.semua.includes(scene))
    throw new Error(`scene tidak ada di ${ep}.py: ${scene}`);
  const ruang = new RenderWorkspace(k, v);
  ruang.prepare();
  if (!scene) {
    const masalah = [...daftar.utama, ...daftar.shorts].flatMap((s) => {
      const isi = ruang.checkLayout(s);
      return isi ? [`${s}:\n${isi}`] : [];
    });
    await k.kirim.text(
      `🔎 Cek ${ep}\n${checkTiming(k, v)}\n${masalah.length > 0 ? masalah.join("\n") : "Layar OK"}`,
    );
  }
  for (const s of scene ? [scene] : daftar.utama)
    await k.kirim.media("video", ruang.video(s, "-ql"), `${ep} · ${s} (draf)`);
  ruang.clear();
  await k.kirim.text(
    `✅ Draf ${ep} selesai. Revisi: minta Claude, lalu 'mui draf ${ep} <Scene>'. Lolos QA: 'mui final ${ep}'.`,
  );
}
