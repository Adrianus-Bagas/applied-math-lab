import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Context } from "../src/context.js";
import { readConfig } from "../src/config.js";
import type { Run, RunOptions } from "../src/run.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Tulis berkas beserta foldernya. */
export function write(berkas: string, isi: string): void {
  mkdirSync(path.dirname(berkas), { recursive: true });
  writeFileSync(berkas, isi);
}

/** git dengan identitas tetap, supaya tes jalan di CI tanpa konfigurasi. */
export function git(cwd: string, ...arg: string[]): string {
  const siapa = ["-c", "user.name=tes", "-c", "user.email=tes@tes"];
  return execFileSync("git", [...siapa, ...arg], {
    cwd,
    encoding: "utf8",
  }).trim();
}

/** Folder sementara berisi satu episode kanal `a2-cabai`. */
export function createRepository(): string {
  const akar = mkdtempSync(path.join(tmpdir(), "runner-"));
  const skema = "contracts/unit/unit.v1.schema.json";
  cpSync(path.join(AKAR, skema), path.join(akar, skema));
  for (const u of ["a2-cabai", "a2-cabai-shorts"])
    cpSync(
      path.join(AKAR, `unit/${u}.toml`),
      path.join(akar, `unit/${u}.toml`),
    );
  const ep = path.join(akar, "kanal/episodes/cabai");
  write(path.join(ep, "naskah.txt"), "## S1\nSatu.\n");
  write(
    path.join(ep, "cabai.py"),
    "class S1Hook(X):\nclass S10Pustaka(X):\nclass S2Model(X):\nclass ShortsCabai(X):\nclass Thumbnail(X):\n",
  );
  write(path.join(akar, "kanal/tools/postingan.py"), "class PostCabai(X):\n");
  for (const n of ["kartu", "pop", "whoosh"])
    write(path.join(akar, `kanal/sfx/${n}.mp3`), "ID3");
  write(path.join(akar, "media/pyproject.toml"), "");
  mkdirSync(path.join(akar, "media/src"));
  for (const f of ["catatan", "antrean", "kerja"])
    mkdirSync(path.join(akar, f));
  return akar;
}

export interface FakeContext extends Context {
  /** Semua perintah yang dijalankan, sudah digabung. */
  perintah: string[];
  pesan: string[];
}

/** Konteks tiruan: `jawab` menentukan stdout; bawaannya kosong. */
export function createContext(
  akar: string,
  jawab: (perintah: string, opsi: RunOptions) => string | undefined = () =>
    undefined,
): FakeContext {
  const perintah: string[] = [];
  const pesan: string[] = [];
  const run: Run = (program, arg, opsi = {}) => {
    const p = [program, ...arg].join(" ");
    perintah.push(p);
    return jawab(p, opsi) ?? "";
  };
  return {
    config: {
      ...readConfig(akar, {}),
      catatan: path.join(akar, "catatan"),
      antrean: path.join(akar, "antrean"),
      kerja: path.join(akar, "kerja"),
      render: ["render"],
    },
    run,
    kirim: {
      text: async (isi) => void pesan.push(isi),
      media: async (jenis, berkas) =>
        void pesan.push(`${jenis} ${path.basename(berkas)}`),
    },
    kini: () => new Date("2027-01-20T03:00:00Z"),
    kunciVo: "kunci-uji",
    perintah,
    pesan,
  };
}

/** Jawaban `media naskah` untuk episode cabai. */
export function voices(isi: Record<string, [string, number, boolean?]>) {
  return JSON.stringify({
    cabai: Object.fromEntries(
      Object.entries(isi).map(([s, [vo, karakter, take = false]]) => [
        s,
        { sidik: "x", vo, karakter, take },
      ]),
    ),
  });
}
