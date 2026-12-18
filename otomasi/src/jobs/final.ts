import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Context } from "../context.js";
import {
  pushFinal,
  pushStudyFinal,
  renderLink,
  voiceFolder,
} from "../drive.js";
import { readVoices, runMedia } from "../media-tool.js";
import { listScenes, RenderWorkspace } from "../render.js";
import type { Video } from "../units.js";
import { prepareSources } from "./common.js";

const SUARA =
  "-c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k".split(
    " ",
  );

/** ffmpeg dengan prioritas terendah, sambil memegang kunci job berat. */
function encode(k: Context, arg: string[], cwd: string): void {
  const perintah = "nice -n 19 ffmpeg -y -loglevel error".split(" ");
  k.run("flock", [k.config.kunci, ...perintah, ...arg], { cwd });
}

/** Durasi video sebagai `8:05`. */
function duration(k: Context, berkas: string): string {
  const detik = Math.round(
    Number(
      k.run("ffprobe", [
        ..."-v error -show_entries format=duration -of csv=p=0".split(" "),
        berkas,
      ]),
    ),
  );
  return `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, "0")}`;
}

/** Folder keluaran final, di luar folder kerja: kode animasi tidak boleh bisa menyentuhnya. */
function freshOutput(k: Context): string {
  const keluar = path.join(k.config.antrean, "keluaran");
  rmSync(keluar, { recursive: true, force: true });
  mkdirSync(keluar, { recursive: true });
  return keluar;
}

/**
 * Final video Belajar: scene utama digabung, suara dinormalkan −14 LUFS, lalu diunggah ke
 * `<remote Belajar>/video/<nama>.mp4`, tempat email materi mengambil tautannya. Tanpa Shorts,
 * thumbnail, atau subtitle (pola `tools/video.sh final` lama).
 */
async function renderStudyFinal(k: Context, v: Video): Promise<void> {
  await k.kirim.text(`🌙 Render final ${v.nama} (${v.unit.id}) dimulai.`);
  const ep = prepareSources(k, v);
  const kode = readFileSync(
    path.join(k.config.akar, v.folder, `${ep}.py`),
    "utf8",
  );
  const daftar = listScenes(kode);
  const suara = readVoicesFor(k, v);
  const bisu = daftar.utama.filter((s) => !suara.has(/^S\d+/.exec(s)![0]));
  if (bisu.length > 0)
    throw new Error(
      `scene tanpa VO: ${bisu.join(", ")} (video Belajar wajib bersuara)`,
    );
  const ruang = new RenderWorkspace(k, v);
  ruang.prepare();
  const keluar = freshOutput(k);
  const potongan = daftar.utama.map((s) => ruang.video(s, "-qh"));
  writeFileSync(
    path.join(keluar, "daftar.txt"),
    potongan.map((f) => `file '${f}'\n`).join(""),
  );
  encode(
    k,
    "-f concat -safe 0 -i daftar.txt -c copy gabung.mp4".split(" "),
    keluar,
  );
  encode(k, ["-i", "gabung.mp4", ...SUARA, `${ep}.mp4`], keluar);
  const lama = duration(k, path.join(keluar, `${ep}.mp4`));
  pushStudyFinal(k, v, path.join(keluar, `${ep}.mp4`));
  rmSync(keluar, { recursive: true });
  rmSync(voiceFolder(k, v), { recursive: true, force: true });
  ruang.clear();
  await k.kirim.text(
    `✅ Final ${ep} (${lama}) di Drive ${k.config.remoteBelajar}/video/. Email ${v.unit.id} mengambil tautannya otomatis.`,
  );
}

/** Kode scene (`S2`) yang sudah punya VO menurut `media naskah`. */
function readVoicesFor(k: Context, v: Video): Set<string> {
  const isi = readVoices(k, [v.nama], v.pilar)[v.nama] ?? {};
  return new Set(
    Object.keys(isi).filter((s) => ["cocok", "menunggu"].includes(isi[s]!.vo)),
  );
}

/** `mui final`: video utuh, Shorts bersubtitle, thumbnail, dan gambar postingan → Drive. */
export async function renderFinal(k: Context, v: Video): Promise<void> {
  if (v.pilar === "belajar") return renderStudyFinal(k, v);
  const unit = v.unit;
  await k.kirim.text(`🌙 Render final ${unit.id} dimulai.`);
  const ep = prepareSources(k, v);
  const daftar = listScenes(
    readFileSync(
      path.join(k.config.akar, `kanal/episodes/${ep}/${ep}.py`),
      "utf8",
    ),
  );
  const ruang = new RenderWorkspace(k, v);
  ruang.prepare();
  const keluar = freshOutput(k);

  /** Subtitle dari naskah + cues; durasi dibaca dari hasil render di folder kerja. */
  const subtitle = (scene: string[], berkas: string, res: string) => {
    const tujuan = path.join(keluar, berkas);
    const arg = ["srt", "kanal", ep, scene.join(" "), tujuan, "--res", res];
    runMedia(k, [...arg, "--akar", ruang.proyek]);
    if (statSync(tujuan).size === 0)
      throw new Error(
        `subtitle ${scene.join(" ")} kosong: tidak ada cues untuk scene ini`,
      );
  };

  const potongan = daftar.utama.map((s) => ruang.video(s, "-qh"));
  writeFileSync(
    path.join(keluar, "daftar.txt"),
    potongan.map((f) => `file '${f}'\n`).join(""),
  );
  const gabung = "-f concat -safe 0 -i daftar.txt -c copy gabung.mp4";
  encode(k, gabung.split(" "), keluar);
  encode(k, ["-i", "gabung.mp4", ...SUARA, `${ep}.mp4`], keluar);
  rmSync(path.join(keluar, "gabung.mp4"));
  subtitle(daftar.utama, `${ep}.srt`, "1080p60");

  for (const s of daftar.shorts) {
    copyFileSync(ruang.video(s, "-qh"), path.join(keluar, "mentah.mp4"));
    encode(k, ["-i", "mentah.mp4", ...SUARA, `${s}_shorts.mp4`], keluar);
    rmSync(path.join(keluar, "mentah.mp4"));
    subtitle([s], `${s}_shorts.srt`, "1920p60");
    encode(
      k,
      [
        "-i",
        `${s}_shorts.mp4`,
        "-vf",
        `subtitles=${s}_shorts.srt:force_style='FontSize=14,Alignment=2,MarginV=60,Outline=2'`,
        ..."-c:v libx264 -crf 18 -preset veryfast -c:a copy".split(" "),
        `${s}_shorts_final.mp4`,
      ],
      keluar,
    );
  }

  if (daftar.semua.includes("Thumbnail")) ruang.image("episode", "Thumbnail");
  const postingan = listScenes(
    readFileSync(path.join(k.config.akar, "kanal/tools/postingan.py"), "utf8"),
  ).semua.find((n) => n.toLowerCase() === `post${ep}`);
  if (postingan) ruang.image("postingan", postingan, "1080,1080");

  const lama = duration(k, path.join(keluar, `${ep}.mp4`));
  pushFinal(k, ep, keluar, ruang.proyek);
  rmSync(keluar, { recursive: true });
  rmSync(voiceFolder(k, v), { recursive: true, force: true });
  ruang.clear();
  await k.kirim.text(
    `✅ Final ${ep} (${lama}) di Drive${daftar.shorts.length > 0 ? " + Shorts" : ""}${postingan ? " + postingan" : ""}:\n${renderLink(k, ep)}\nSetelah dijadwalkan di Studio: 'mui tandai ${ep} unggah'.`,
  );
}
