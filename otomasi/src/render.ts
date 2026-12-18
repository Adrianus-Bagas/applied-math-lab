import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Context } from "./context.js";
import { voiceFolder } from "./drive.js";
import { lastLines } from "./run.js";
import type { Video } from "./units.js";

/** Tanpa bilah kemajuan dan pesan INFO, supaya log hanya berisi peringatan dan galat. */
const TENANG = ["--progress_bar", "none", "-v", "WARNING"];

/** Nama kelas scene di sebuah episode. */
export interface SceneList {
  /** S1, S2, … berurutan menurut nomor. */
  utama: string[];
  shorts: string[];
  semua: string[];
}

/** Baca nama kelas dari kode episode tanpa menjalankannya. */
export function listScenes(kode: string): SceneList {
  const semua = [...kode.matchAll(/^class (\w+)\(/gm)].map(([, n]) => n!);
  /** Nomor scene: `S10Pustaka` → 10. */
  const number = (n: string) => Number(/^S(\d+)/.exec(n)![1]);
  return {
    semua,
    shorts: semua.filter((n) => n.includes("Shorts")),
    utama: semua
      .filter((n) => /^S\d/.test(n) && !n.includes("Shorts"))
      .sort((a, b) => number(a) - number(b)),
  };
}

/** Ekor log tanpa bingkai traceback Manim, sehingga yang tersisa pesan galatnya. */
function summarizeLog(log: string): string {
  const baris = log
    .split("\n")
    .filter((b) => b.trim() && !/^([│╭╰]|Manim Community )/.test(b));
  return lastLines(baris.join("\n"), 12);
}

/**
 * Folder kerja render: salinan satu video yang bisa dibaca `mui-render`.
 *
 * Kode animasi di-merge tanpa ditinjau, jadi dijalankan user tanpa rahasia. User itu tidak bisa
 * membaca rumah `mui`; ia hanya melihat folder ini.
 */
export class RenderWorkspace {
  /** Salinan `kanal/` atau `belajar/`; keluaran Manim berada di `media/` di dalamnya. */
  readonly proyek: string;
  private readonly modul: string;
  private readonly ep: string;

  constructor(
    private readonly k: Context,
    private readonly v: Video,
  ) {
    this.ep = v.nama;
    this.proyek = path.join(k.config.kerja, v.pilar);
    // relatif terhadap akar proyek: episodes/<ep>/<ep>.py atau video/<nama>/<nama>.py
    this.modul = `${path.basename(path.dirname(v.folder))}/${v.nama}/${v.nama}.py`;
  }

  /** Kosongkan lalu isi ulang dari repo, VO, dan (kanal) efek suara. */
  prepare(): void {
    this.clear();
    const { akar, kerja } = this.k.config;
    const { pilar } = this.v;
    const konten = path.dirname(this.v.folder); // kanal/episodes, belajar/video
    const mask = process.umask(0o007); // grup mui-render ikut membaca dan menulis
    try {
      for (const f of [path.basename(konten), "vo", "tools"])
        mkdirSync(path.join(this.proyek, f), { recursive: true });
      mkdirSync(path.join(kerja, "media"));
      /** Salin tanpa membawa hak akses asal, yang tertutup untuk user lain. */
      const copy = (dari: string, ke: string) =>
        this.k.run("cp", [
          "-r",
          "--no-preserve=mode,ownership",
          dari,
          path.join(kerja, ke),
        ]);
      copy(path.join(akar, "media/pyproject.toml"), "media/");
      copy(path.join(akar, "media/src"), "media/");
      copy(path.join(akar, this.v.folder), `${konten}/`);
      if (pilar === "kanal") {
        copy(path.join(akar, "kanal/tools/postingan.py"), "kanal/tools/");
        copy(path.join(akar, "kanal/sfx"), "kanal/");
      }
      if (existsSync(voiceFolder(this.k, this.v)))
        copy(voiceFolder(this.k, this.v), `${pilar}/vo/`);
    } finally {
      process.umask(mask);
    }
  }

  /** Hapus isi folder kerja; foldernya sendiri milik penyiapan VPS. */
  clear(): void {
    const { kerja } = this.k.config;
    for (const n of readdirSync(kerja))
      rmSync(path.join(kerja, n), { recursive: true, force: true });
  }

  /**
   * Jalankan satu perintah Python di user render dan kembalikan keluarannya.
   *
   * Argumen dititipkan lewat berkas, satu per baris, sehingga aturan sudo tidak perlu menerima
   * argumen apa pun. Satu panggilan = satu kali memegang kunci, jadi job lain bisa masuk di antara
   * dua scene.
   */
  private execute(arg: string[]): string {
    if (arg.some((a) => a.includes("\n")))
      throw new Error("argumen render memuat baris baru");
    const { kerja, render } = this.k.config;
    const log = path.join(kerja, "keluar.log");
    const tugas = path.join(kerja, "tugas.txt");
    for (const b of [log, tugas]) rmSync(b, { force: true });
    const mask = process.umask(0o007);
    // `wx`: menolak tautan simbolik yang ditinggalkan kode animasi di tempat berkas ini.
    // Baris pertama "belajar" = jalankan di salinan belajar/; tanpa itu kanal/ (format U08b).
    const isi = this.v.pilar === "belajar" ? ["belajar", ...arg] : arg;
    writeFileSync(tugas, `${isi.join("\n")}\n`, { flag: "wx" });
    process.umask(mask);
    const [program, ...sisa] = render;
    /** Keluaran render sejauh ini. */
    const output = () =>
      existsSync(log) && lstatSync(log).isFile()
        ? readFileSync(log, "utf8")
        : "";
    try {
      this.k.run(program!, sisa);
    } catch (e) {
      throw new Error(
        `${arg.join(" ")}\n${summarizeLog(output()) || `proses render mati tanpa pesan (memori habis, batas waktu, atau dihentikan)\n${(e as Error).message}`}`,
        { cause: e },
      );
    }
    return output();
  }

  /** Render satu scene menjadi video dan kembalikan jalurnya. */
  video(scene: string, mutu: "-ql" | "-qh"): string {
    const tegak = scene.includes("Shorts")
      ? ["-r", mutu === "-qh" ? "1080,1920" : "480,854"]
      : [];
    this.execute(["manim", mutu, ...tegak, ...TENANG, this.modul, scene]);
    return this.output("videos", this.ep, `${scene}.mp4`);
  }

  /** Render satu kelas menjadi gambar diam. */
  image(berkas: "episode" | "postingan", kelas: string, ukuran?: string): void {
    this.execute([
      "manim",
      "-qh",
      "-s",
      ...(ukuran ? ["-r", ukuran] : []),
      ...TENANG,
      berkas === "episode" ? this.modul : "tools/postingan.py",
      kelas,
    ]);
  }

  /** Cek tata letak satu scene; mengembalikan `undefined` bila bersih, atau isi peringatannya. */
  checkLayout(scene: string): string | undefined {
    try {
      this.execute(["media", "cek", this.v.pilar, this.ep, scene, "--layar"]);
      return undefined;
    } catch (e) {
      return lastLines((e as Error).message, 8);
    }
  }

  /**
   * Cari keluaran Manim di `media/<jenis>/<modul>/<resolusi>/`. Hanya berkas biasa yang diterima:
   * tautan simbolik buatan kode animasi bisa menunjuk berkas rahasia milik `mui`.
   */
  private output(jenis: string, modul: string, nama: string): string {
    const induk = path.join(this.proyek, "media", jenis, modul);
    const calon = existsSync(induk)
      ? readdirSync(induk).map((r) => path.join(induk, r, nama))
      : [];
    const berkas = calon.find((b) =>
      lstatSync(b, { throwIfNoEntry: false })?.isFile(),
    );
    if (!berkas) throw new Error(`${nama} tidak ada setelah render`);
    return berkas;
  }
}
