import path from "node:path";
import type { Context } from "./context.js";

/** Keadaan VO satu scene menurut `media naskah`. */
export interface SceneVoice {
  sidik: string;
  karakter: number;
  /** `menunggu` = sudah direkam, tetapi cues-nya masih di branch `vps/hasil`. */
  vo: "cocok" | "menunggu" | "beda" | "belum";
  /** Audio mentah untuk teks ini sudah ada. */
  take: boolean;
}

/** Lingkungan uv bersama: user `mui` menulisnya, `mui-render` hanya membaca. */
function uvEnvironment(k: Context): Record<string, string> {
  return k.config.venv ? { UV_PROJECT_ENVIRONMENT: k.config.venv } : {};
}

/** Samakan lingkungan Python dengan `media/uv.lock`, termasuk Manim. */
export function syncMedia(k: Context): void {
  k.run(
    "uv",
    [
      ..."sync -q --extra render --locked --project".split(" "),
      path.join(k.config.akar, "media"),
    ],
    { env: uvEnvironment(k) },
  );
  // Runner memakai umask 077, sedangkan lingkungan ini juga dibaca `mui-render`.
  // Python yang dikelola uv berada di folder sendiri, di luar rumah `mui`.
  const python = process.env.UV_PYTHON_INSTALL_DIR;
  if (k.config.venv)
    k.run("chmod", ["-R", "go+rX", k.config.venv, ...(python ? [python] : [])]);
}

/** Jalankan CLI `media`. Tidak mengeksekusi kode episode, jadi boleh di user yang memegang rahasia. */
export function runMedia(
  k: Context,
  arg: string[],
  env: Record<string, string> = {},
): string {
  const proyek = path.join(k.config.akar, "media");
  // Extra `render` wajib di setiap panggilan: tanpa itu uv menganggap Manim tidak dibutuhkan dan mencopotnya.
  return k.run(
    "uv",
    [
      ..."run -q --extra render --locked --project".split(" "),
      proyek,
      "media",
      ...arg,
    ],
    { env: { ...uvEnvironment(k), MEDIA_REPO: k.config.akar, ...env } },
  );
}

/** Scene yang perlu direkam atau diproses lagi. */
export function staleScenes(vo: Record<string, SceneVoice>): string[] {
  return Object.keys(vo).filter((s) => ["beda", "belum"].includes(vo[s]!.vo));
}

/** Tolak render selama cues rekaman terbaru belum ada di `main`: waktu animasi akan salah. */
export function assertCuesMerged(vo: Record<string, SceneVoice>): void {
  const s = Object.keys(vo).filter((s) => vo[s]!.vo === "menunggu");
  if (s.length > 0)
    throw new Error(
      `cues ${s.join(", ")} masih di branch vps/hasil; minta Claude menggabungkannya dulu`,
    );
}

/** Keadaan VO per video per scene; `pilar` menentukan folder (`kanal/episodes` atau `belajar/video`). */
export function readVoices(
  k: Context,
  episode: string[],
  pilar: "kanal" | "belajar" = "kanal",
): Record<string, Record<string, SceneVoice>> {
  if (episode.length === 0) return {};
  return JSON.parse(runMedia(k, ["naskah", pilar, ...episode])) as Record<
    string,
    Record<string, SceneVoice>
  >;
}
