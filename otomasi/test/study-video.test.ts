import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { Commands } from "../src/commands.js";
import { usedCredit } from "../src/credit.js";
import { pullVoice } from "../src/drive.js";
import { RenderWorkspace } from "../src/render.js";
import { findVideo } from "../src/units.js";
import { createContext, createRepository, write } from "./helpers.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Repo uji: episode cabai + materi Mg03-M1 dengan video mg03_proyeksi (dua scene). */
function createVideoRepository(): string {
  const akar = createRepository();
  let isi = readFileSync(path.join(AKAR, "unit/f1-mg03-m1.toml"), "utf8");
  isi = isi.replace(/^prasyarat = .*$/m, "prasyarat = []");
  write(path.join(akar, "unit/f1-mg03-m1.toml"), isi);
  const v = path.join(akar, "belajar/video/mg03_proyeksi");
  write(path.join(v, "naskah.txt"), "## S1\nSatu.\n## S2\nDua.\n");
  write(
    path.join(v, "mg03_proyeksi.py"),
    "class S1Masalah(SceneBMT):\nclass S2Garis(SceneBMT):\n",
  );
  return akar;
}

/** Jawaban `media naskah belajar mg03_proyeksi`. */
const voices = (s1: string, s2: string, karakter = 100) =>
  JSON.stringify({
    mg03_proyeksi: {
      S1: { sidik: "x", vo: s1, karakter, take: s1 === "cocok" },
      S2: { sidik: "y", vo: s2, karakter, take: false },
    },
  });

describe("video Belajar", () => {
  let akar: string;
  beforeEach(() => {
    akar = createVideoRepository();
  });

  it("dikenali dari nama, id anak, id materi, atau kode sampul", () => {
    for (const id of [
      "mg03_proyeksi",
      "f1-mg03-m1-v1",
      "f1-mg03-m1",
      "Mg03-M1",
    ]) {
      expect(findVideo(akar, id)).toMatchObject({
        pilar: "belajar",
        nama: "mg03_proyeksi",
        folder: "belajar/video/mg03_proyeksi",
        kunci: "f1-mg03-m1-v1",
      });
    }
    expect(findVideo(akar, "cabai")).toMatchObject({
      pilar: "kanal",
      kunci: "a2-cabai",
    });
  });

  it("VO diambil dari Drive BMT lama, tempat take S1 yang sudah dibayar berada", () => {
    const k = createContext(akar, (p) =>
      p === "rclone lsf --dirs-only bmt-drive:BMT/vo"
        ? "mg03_proyeksi/\n"
        : undefined,
    );
    pullVoice(k, findVideo(akar, "mg03_proyeksi"));
    expect(k.perintah.at(-1)).toMatch(
      new RegExp(
        `^rclone copy bmt-drive:BMT/vo/mg03_proyeksi ${akar}/belajar/vo/mg03_proyeksi `,
      ),
    );
  });

  it("render berjalan di salinan belajar/ tanpa efek suara kanal", () => {
    const k = createContext(akar);
    const r = new RenderWorkspace(k, findVideo(akar, "mg03_proyeksi"));
    r.prepare();
    expect(k.perintah.join("\n")).not.toContain("sfx");
    expect(k.perintah.join("\n")).toContain(
      `${akar}/belajar/video/mg03_proyeksi ${akar}/kerja/belajar/video/`,
    );
    expect(() => r.video("S2Garis", "-ql")).toThrow("tidak ada setelah render");
    expect(readFileSync(path.join(akar, "kerja/tugas.txt"), "utf8")).toBe(
      "belajar\nmanim\n-ql\n--progress_bar\nnone\n-v\nWARNING\nvideo/mg03_proyeksi/mg03_proyeksi.py\nS2Garis\n",
    );
  });

  it("vo memakai key dan jatah Belajar, dan job-nya berkunci id anak", async () => {
    const kunci: (string | undefined)[] = [];
    const k = createContext(akar, (p, o) => {
      if (p.includes(" media naskah belajar ")) return voices("cocok", "belum");
      if (p.includes(" media vo ")) kunci.push(o.env?.ELEVENLABS_API_KEY);
      return undefined;
    });
    k.kunciVoBelajar = "kunci-belajar";
    const c = new Commands(k);
    expect(c.voiceover("mg03_proyeksi")).toContain("vo f1-mg03-m1-v1");
    await c.work();
    expect(k.perintah.join("\n")).toContain(
      " media vo belajar mg03_proyeksi S2",
    );
    expect(kunci).toEqual(["kunci-belajar"]);
    expect(usedCredit(k.config.catatan, "belajar", k.kini())).toBe(100);
    expect(usedCredit(k.config.catatan, "kanal", k.kini())).toBe(0);
  });

  it("vo Belajar tanpa key Belajar ditolak, walau key kanal ada", async () => {
    const k = createContext(akar, (p) =>
      p.includes(" media naskah belajar ") ? voices("belum", "belum") : "",
    );
    const c = new Commands(k);
    c.voiceover("mg03_proyeksi");
    await c.work();
    expect(k.pesan.at(-1)).toContain("ELEVENLABS_API_KEY_BELAJAR");
    expect(k.perintah.join("\n")).not.toContain(" media vo ");
  });

  it("final Belajar menolak scene tanpa VO; yang lengkap diunggah ke Drive video/", async () => {
    let s2 = "belum";
    const k = createContext(akar, (p) => {
      if (p.includes(" media naskah belajar ")) return voices("cocok", s2);
      if (p === "render") {
        const tugas = readFileSync(path.join(akar, "kerja/tugas.txt"), "utf8");
        const scene = tugas.trim().split("\n").at(-1)!;
        write(
          path.join(
            akar,
            `kerja/belajar/media/videos/mg03_proyeksi/1080p60/${scene}.mp4`,
          ),
          "mp4",
        );
      }
      if (p.startsWith("ffprobe")) return "95.2\n";
      return undefined;
    });
    const c = new Commands(k);
    expect(() => c.final("mg03_proyeksi")).toThrow("S2");
    s2 = "cocok";
    expect(c.final("mg03_proyeksi")).toContain("23.07");
    c.night();
    await c.work();
    const semua = k.perintah.join("\n");
    expect(semua).not.toContain("sfx");
    expect(semua).toContain("bmt-drive:BMT/video/mg03_proyeksi.mp4");
    expect(k.pesan.at(-1)).toContain("✅ Final mg03_proyeksi (1:35)");
  });
});
