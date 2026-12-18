import { homedir } from "node:os";
import path from "node:path";

/** Lokasi dan perintah yang berbeda antara VPS, laptop, dan tes. */
export interface Config {
  /** Akar monorepo. */
  akar: string;
  /** Clone repo privat mui-catatan. */
  catatan: string;
  /** Antrean runner. */
  antrean: string;
  /** Folder kerja render, satu-satunya yang terlihat oleh user `mui-render`. */
  kerja: string;
  /** Lingkungan Python bersama; dibaca `mui-render`, ditulis `mui`. Kosong = bawaan uv. */
  venv: string | undefined;
  /** Folder kanal di Drive. */
  remote: string;
  /** Folder Belajar di Drive (akun BMT): `video/`, `pdf/`, `draf/`. */
  remoteBelajar: string;
  /** PDF dan email Belajar yang sedang disiapkan; milik `mui`, tidak terlihat `mui-render`. */
  keluaran: string;
  /** Kunci render dan job berat, juga dipakai container worker (OTOMASI_V3 §10). */
  kunci: string;
  /** Perintah yang merender isi `tugas.txt`, tanpa argumen dari runner. */
  render: string[];
}

/** Konfigurasi dari variabel lingkungan; bawaannya tata letak VPS. */
export function readConfig(
  akar: string,
  env: NodeJS.ProcessEnv = process.env,
): Config {
  const rumah = homedir();
  return {
    akar,
    catatan: env.MUI_CATATAN || path.join(rumah, "mui-catatan"),
    antrean: env.MUI_ANTREAN || path.join(rumah, "antrean-v3"),
    kerja: env.MUI_KERJA || "/srv/mui-render/kerja",
    venv: env.MUI_VENV || undefined,
    remote: env.MUI_REMOTE || "gdrive:MUI",
    remoteBelajar: env.MUI_REMOTE_BELAJAR || "bmt-drive:BMT",
    keluaran: env.MUI_KELUARAN || path.join(rumah, "keluaran-belajar"),
    kunci: env.MUI_KUNCI || "/srv/lab-kunci/berat.lock",
    render: env.MUI_RENDER
      ? [env.MUI_RENDER]
      : ["sudo", "-n", "systemctl", "start", "mui-render.service"],
  };
}
