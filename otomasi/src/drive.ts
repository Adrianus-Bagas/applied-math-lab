import { existsSync } from "node:fs";
import path from "node:path";
import type { Context } from "./context.js";
import type { Video } from "./units.js";

/** `rclone copy`, bukan `sync`: tidak pernah menghapus di tujuan. */
function copy(k: Context, dari: string, ke: string, filter: string[] = []) {
  k.run("rclone", [
    "copy",
    dari,
    ke,
    ...[...filter, "- *:Zone.Identifier"].flatMap((f) => ["--filter", f]),
  ]);
}

/** Folder `<pilar>/vo/<nama>` di VPS (tidak di git). */
export function voiceFolder(k: Context, v: Video): string {
  return path.join(k.config.akar, v.pilar, "vo", v.nama);
}

/**
 * Folder VO di Drive. Kanal: `<remote>/<episode>/vo` (pola arsip.sh); Belajar: `<remote Belajar>/vo/<nama>`
 * (pola pipeline BMT lama, supaya take yang sudah dibayar tetap terbaca).
 */
function remoteVoice(k: Context, v: Video): string {
  return v.pilar === "kanal"
    ? `${k.config.remote}/${v.nama}/vo`
    : `${k.config.remoteBelajar}/vo/${v.nama}`;
}

/** Ambil VO dari Drive. Video yang belum pernah direkam belum punya folder; itu bukan galat. */
export function pullVoice(k: Context, v: Video): void {
  const [induk, nama, sub] =
    v.pilar === "kanal"
      ? [k.config.remote, v.nama, "vo/"]
      : [`${k.config.remoteBelajar}/vo`, v.nama, undefined];
  const ada = k.run("rclone", ["lsf", "--dirs-only", induk]).split("\n");
  if (!ada.includes(`${nama}/`)) return;
  if (sub) {
    const isi = k.run("rclone", ["lsf", "--dirs-only", `${induk}/${nama}`]);
    if (!isi.split("\n").includes(sub)) return;
  }
  copy(k, remoteVoice(k, v), voiceFolder(k, v));
}

/** Simpan VO ke Drive. */
export function pushVoice(k: Context, v: Video): void {
  copy(k, voiceFolder(k, v), remoteVoice(k, v));
}

/** Unggah video final Belajar ke `<remote Belajar>/video/<nama>.mp4`, tempat email mengambil tautannya. */
export function pushStudyFinal(k: Context, v: Video, berkas: string): void {
  k.run("rclone", [
    "copyto",
    berkas,
    `${k.config.remoteBelajar}/video/${v.nama}.mp4`,
  ]);
}

const SFX = ["kartu", "pop", "whoosh"];

/**
 * Pastikan efek suara lengkap. Scene melewati berkas yang hilang tanpa pesan, jadi harus diperiksa
 * sebelum render (tidak ada di git, LAB-ADR-016 §7).
 */
export function ensureSoundEffects(k: Context): void {
  const folder = path.join(k.config.akar, "kanal/sfx");
  /** Benar bila ketiga efek ada. */
  const complete = () =>
    SFX.every((n) => existsSync(path.join(folder, `${n}.mp3`)));
  if (!complete())
    copy(k, `${k.config.remote}/sfx`, folder, ["+ *.mp3", "- *"]);
  if (!complete())
    throw new Error(`efek suara tidak lengkap (cek ${k.config.remote}/sfx)`);
}

/**
 * Arsipkan hasil final; tata letak folder sama dengan kanal/tools/arsip.sh.
 *
 * @param keluaran folder video jadi dan subtitle
 * @param kanal salinan `kanal/` di folder kerja render
 */
export function pushFinal(
  k: Context,
  ep: string,
  keluaran: string,
  kanal: string,
): void {
  const tujuan = `${k.config.remote}/${ep}`;
  copy(k, keluaran, `${tujuan}/render`, ["- daftar.txt"]);
  const naskah = path.join(k.config.akar, "kanal/episodes", ep);
  copy(k, naskah, `${tujuan}/naskah`, ["+ naskah.txt", "+ lds.md", "- *"]);
  for (const [folder, sub, pola] of [
    [ep, "thumbnail", "+ Thumbnail*.png"],
    ["postingan", "postingan", "+ Post*.png"],
  ] as const) {
    const gambar = path.join(kanal, "media/images", folder);
    if (existsSync(gambar)) copy(k, gambar, `${tujuan}/${sub}`, [pola, "- *"]);
  }
}

/** Tautan folder render; jatuh ke nama remote bila ID tidak terbaca. */
export function renderLink(k: Context, ep: string): string {
  const induk = `${k.config.remote}/${ep}`;
  try {
    const isi = JSON.parse(
      k.run("rclone", ["lsjson", "--dirs-only", induk]),
    ) as { Name: string; ID?: string }[];
    const id = isi.find((x) => x.Name === "render")?.ID;
    if (id) return `https://drive.google.com/drive/folders/${id}`;
  } catch {
    // tautan hanya pelengkap pesan; berkasnya sudah terunggah
  }
  return `${induk}/render`;
}

/** Episode yang berkas finalnya ada di Drive; `undefined` bila Drive tidak terjangkau. */
export function listFinals(k: Context): Set<string> | undefined {
  try {
    const isi = k.run("rclone", [
      ..."lsf -R --files-only --timeout 20s --retries 1 --include".split(" "),
      "/*/render/*.mp4",
      k.config.remote,
    ]);
    return new Set(
      isi.split("\n").flatMap((b) => {
        const [ep, , berkas] = b.split("/");
        return ep && berkas === `${ep}.mp4` ? [ep] : [];
      }),
    );
  } catch {
    return undefined;
  }
}

/**
 * Video Belajar di Drive (`<remote Belajar>/video/<nama>.mp4`) beserta tautannya; `undefined` bila
 * Drive tidak terjangkau. Tautan biasa Drive: terbuka untuk akun BMT sendiri, tidak dibagikan publik.
 */
export function studyVideoLinks(k: Context): Map<string, string> | undefined {
  try {
    const isi = JSON.parse(
      k.run("rclone", [
        ..."lsjson --files-only --timeout 30s --retries 2".split(" "),
        `${k.config.remoteBelajar}/video`,
      ]) || "[]",
    ) as { Name: string; ID?: string }[];
    return new Map(
      isi
        .filter((f) => f.Name.endsWith(".mp4") && f.ID)
        .map((f) => [
          f.Name.slice(0, -".mp4".length),
          `https://drive.google.com/file/d/${f.ID}/view`,
        ]),
    );
  } catch (e) {
    if (/directory not found/.test((e as Error).message)) return new Map();
    return undefined;
  }
}

/** Arsipkan PDF Belajar: `pdf/` untuk yang terkirim, `draf/` untuk yang baru ditulis. */
export function archiveStudyPdf(
  k: Context,
  berkas: string,
  folder: "pdf" | "draf",
): void {
  k.run("rclone", [
    "copyto",
    berkas,
    `${k.config.remoteBelajar}/${folder}/${path.basename(berkas)}`,
    "-q",
  ]);
}
