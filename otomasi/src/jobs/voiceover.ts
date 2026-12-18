import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import type { Context } from "../context.js";
import { assertCredit, recordUsage } from "../credit.js";
import { pushCues } from "../cues-branch.js";
import { pullVoice, pushVoice, voiceFolder } from "../drive.js";
import { readVoices, runMedia, staleScenes, syncMedia } from "../media-tool.js";
import { syncNotes } from "../notes.js";
import { lastLines } from "../run.js";
import type { Video } from "../units.js";

/**
 * `mui vo`: rekam scene yang belum cocok dengan naskah, atau satu scene yang disebut.
 *
 * Setiap take langsung disimpan ke Drive sebelum langkah berikutnya, karena sudah dibayar. Gagal
 * merekam menghentikan sisanya tanpa mengulang; scene yang sudah terekam tetap diselesaikan.
 */
export async function recordVoiceover(
  k: Context,
  v: Video,
  scene?: string,
): Promise<void> {
  const { nama: ep, pilar, unit } = v;
  const kunci = pilar === "kanal" ? k.kunciVo : k.kunciVoBelajar;
  syncMedia(k);
  pullVoice(k, v);
  const suara = readVoices(k, [ep], pilar)[ep] ?? {};
  if (scene && !suara[scene])
    throw new Error(`scene tidak ada di naskah: ${scene}`);
  const perlu = scene ? [scene] : staleScenes(suara);
  if (perlu.length === 0) {
    await k.kirim.text(
      `🎙️ Semua VO ${ep} sudah cocok dengan naskah. Rekam ulang: 'mui vo ${ep} S<n>'.`,
    );
    return;
  }
  // Take yang teksnya sama sudah dibayar; hanya perintah eksplisit per scene yang merekamnya lagi.
  const rekam = perlu.filter((s) => scene !== undefined || !suara[s]!.take);
  const karakter = rekam.reduce((n, s) => n + suara[s]!.karakter, 0);
  const { catatan } = k.config;
  assertCredit(catatan, pilar, karakter, k.kini());
  if (rekam.length > 0 && !kunci)
    throw new Error(
      `${pilar === "kanal" ? "ELEVENLABS_API_KEY" : "ELEVENLABS_API_KEY_BELAJAR"} tidak ada di .env`,
    );

  const masalah: string[] = [];
  const siap = perlu.filter((s) => !rekam.includes(s));
  for (const s of rekam) {
    recordUsage(catatan, pilar, unit.id, s, suara[s]!.karakter, k.kini());
    try {
      runMedia(k, ["vo", pilar, ep, s], { ELEVENLABS_API_KEY: kunci! });
      siap.push(s);
      pushVoice(k, v);
    } catch (e) {
      masalah.push(`${s}: ${(e as Error).message}`);
      break;
    }
  }
  for (const s of siap) {
    try {
      const isi = runMedia(k, ["jeda", pilar, ep, s], { MEDIA_CUES: "vo" });
      const ringkas = isi
        .split("\n")
        .filter((b) => /^S\w+:|mengalir/.test(b))
        .join("\n");
      const mp3 = path.join(voiceFolder(k, v), `${s}.kirim.mp3`);
      const wav = path.join(voiceFolder(k, v), `${s}.wav`);
      k.run("ffmpeg", [
        ..."-y -loglevel error -i".split(" "),
        wav,
        "-b:a",
        "96k",
        mp3,
      ]);
      await k.kirim.media("audio", mp3, `${ep} · ${ringkas}`);
      rmSync(mp3);
    } catch (e) {
      masalah.push(`${s}: ${lastLines((e as Error).message, 10)}`);
    }
  }
  let cues = "belum ada cues baru";
  if (existsSync(path.join(voiceFolder(k, v), "cues.json"))) {
    pushVoice(k, v);
    cues = pushCues(k, v, `cues ${ep}: VO ${perlu.join(" ")} (mui vo)`);
  }
  syncNotes(k.run, catatan, `kredit ${unit.id}`);
  if (masalah.length > 0)
    throw new Error(`${masalah.join("\n")}\n(${cues}; tidak diulang otomatis)`);
  await k.kirim.text(
    `✅ VO ${ep} di Drive · ${karakter} karakter · ${cues}\nUlang satu scene: 'mui vo ${ep} S<n>'. Lolos: minta Claude menulis animasi ${ep}.`,
  );
}
