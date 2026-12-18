import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { Commands } from "../src/commands.js";
import {
  creditPeriodStart,
  JATAH,
  recordUsage,
  usedCredit,
} from "../src/credit.js";
import { pushCues } from "../src/cues-branch.js";
import { syncNotes } from "../src/notes.js";
import { type Job, JobQueue } from "../src/queue.js";
import { listScenes, RenderWorkspace } from "../src/render.js";
import { runCommand } from "../src/run.js";
import { findVideo } from "../src/units.js";
import {
  createContext,
  createRepository,
  git,
  voices,
  write,
} from "./helpers.js";

let akar: string;
beforeEach(() => {
  akar = createRepository();
});

describe("antrean", () => {
  /** Job contoh; menit menentukan urutannya. */
  const job = (jenis: Job["jenis"], menit: number, scene?: string): Job => ({
    versi: 1,
    jenis,
    unit: "a2-cabai",
    ...(scene ? { scene } : {}),
    waktu: `2027-01-20T03:${String(menit).padStart(2, "0")}:00.000Z`,
  });

  it("mendahulukan draf dan VO, menolak duplikat, dan menahan job malam", () => {
    const q = new JobQueue(path.join(akar, "antrean"));
    expect(q.add(job("final", 0), "malam")).toBe(true);
    expect(q.take()).toBeUndefined();
    expect(q.releaseNight()).toBe(1);
    expect(q.add(job("draf", 1, "S1Hook"), "siap")).toBe(true);
    expect(q.add(job("draf", 2, "S1Hook"), "siap")).toBe(false);
    expect(q.take()!.job.jenis).toBe("draf");
    expect(q.take()!.job.jenis).toBe("final");
    // keduanya belum `done`: proses dianggap mati di tengah jalan
    expect(q.takeAbandoned()).toHaveLength(2);
    expect(q.takeAbandoned()).toHaveLength(0);
  });
});

describe("buku kredit", () => {
  it("periode berganti tanggal 4 WIB", () => {
    expect(creditPeriodStart(new Date("2027-01-03T16:59:00Z"))).toBe(
      "2026-12-04",
    );
    expect(creditPeriodStart(new Date("2027-01-03T17:00:00Z"))).toBe(
      "2027-01-04",
    );
  });

  it("menjumlah per pilar pada periode berjalan", () => {
    const f = path.join(akar, "catatan");
    recordUsage(f, "kanal", "a", "S1", 500, new Date("2027-01-02T00:00:00Z"));
    recordUsage(f, "kanal", "a", "S1", 70, new Date("2027-01-05T00:00:00Z"));
    recordUsage(f, "belajar", "a", "S1", 9, new Date("2027-01-05T00:00:00Z"));
    expect(usedCredit(f, "kanal", new Date("2027-01-20T00:00:00Z"))).toBe(70);
  });
});

describe("mui vo", () => {
  /** Jalankan `vo` sampai antrean kosong dengan keadaan suara tertentu. */
  const record = async (
    isi: Parameters<typeof voices>[0],
    scene?: string,
    gagal?: string,
  ) => {
    const kunci: (string | undefined)[] = [];
    const k = createContext(akar, (p, o) => {
      if (p.includes(" media naskah ")) return voices(isi);
      if (p.includes(" media vo ")) {
        kunci.push(o.env?.ELEVENLABS_API_KEY);
        if (gagal && p.endsWith(gagal)) throw new Error("HTTP 500");
      } else if (o.env?.ELEVENLABS_API_KEY) throw new Error("kunci bocor");
      return undefined;
    });
    const c = new Commands(k);
    c.voiceover("cabai", scene);
    await c.work();
    const vo = k.perintah.flatMap(
      (p) => / media vo kanal (.*)/.exec(p)?.[1] ?? [],
    );
    const jeda = k.perintah.flatMap(
      (p) => / media jeda kanal (.*)/.exec(p)?.[1] ?? [],
    );
    return { k, vo, jeda, kunci };
  };

  it("merekam yang berubah saja; take yang sudah dibayar cukup diproses ulang", async () => {
    const h = await record({
      S1: ["cocok", 100],
      S2: ["beda", 200],
      S3: ["belum", 300, true],
    });
    expect(h.vo).toEqual(["cabai S2"]);
    expect(h.jeda.sort()).toEqual(["cabai S2", "cabai S3"]);
    expect(h.kunci).toEqual(["kunci-uji"]);
    expect(usedCredit(h.k.config.catatan, "kanal", h.k.kini())).toBe(200);
  });

  it("scene yang disebut selalu direkam ulang", async () => {
    const h = await record({ S1: ["cocok", 100, true] }, "s1");
    expect(h.vo).toEqual(["cabai S1"]);
  });

  it("gagal: berhenti, tidak mengulang, tetap tercatat, yang berhasil diselesaikan", async () => {
    const h = await record(
      { S1: ["belum", 10], S2: ["belum", 20], S3: ["belum", 40] },
      undefined,
      "S2",
    );
    expect(h.vo).toEqual(["cabai S1", "cabai S2"]);
    expect(h.jeda).toEqual(["cabai S1"]);
    expect(usedCredit(h.k.config.catatan, "kanal", h.k.kini())).toBe(30);
    expect(h.k.pesan.at(-1)).toContain("HTTP 500");
  });

  it("menolak sebelum merekam bila jatah atau batas sekali jalan terlampaui", async () => {
    expect((await record({ S1: ["belum", 15_001] })).vo).toEqual([]);
    const kini = new Date("2027-01-10T00:00:00Z");
    recordUsage(
      path.join(akar, "catatan"),
      "kanal",
      "x",
      "S1",
      JATAH.kanal - 5,
      kini,
    );
    const h = await record({ S1: ["belum", 6] });
    expect(h.vo).toEqual([]);
    expect(h.k.pesan.at(-1)).toContain("jatah kanal tidak cukup");
  });
});

describe("perintah", () => {
  /** Perintah dengan satu keadaan suara untuk S1. */
  const commands = (vo: string) => {
    const k = createContext(akar, (p) =>
      p.includes(" media naskah ") ? voices({ S1: [vo, 10] }) : undefined,
    );
    return { k, c: new Commands(k) };
  };

  it("final menolak VO basi dan cues yang belum di main; yang lolos tercatat sebagai QA", () => {
    expect(() => commands("beda").c.final("cabai")).toThrow("tidak cocok");
    expect(() => commands("menunggu").c.final("cabai")).toThrow("vps/hasil");
    const { c } = commands("cocok");
    expect(c.final("a2-cabai")).toContain("23.07");
    expect(c.status("cabai")).not.toContain("QA");
    expect(c.cancel("cabai")).toContain("1 job");
  });

  it("draf menerima kode scene dan menolak yang tidak ada", () => {
    const { c } = commands("cocok");
    expect(c.draft("cabai", "s1")).toContain("S1Hook");
    expect(c.draft("CABAI", "s10")).toContain("S10Pustaka");
    expect(() => c.draft("cabai", "S3; rm -rf /")).toThrow("scene tidak ada");
    expect(() => c.draft("../../etc")).toThrow("episode tidak ada");
  });

  it("teks bebas disimpan apa adanya", () => {
    const { k, c } = commands("cocok");
    c.feedback('soal 3 "$(whoami)"\n');
    const folder = path.join(k.config.catatan, "umpan");
    const [berkas] = readdirSync(folder);
    expect(
      JSON.parse(readFileSync(path.join(folder, berkas!), "utf8")).teks,
    ).toBe('soal 3 "$(whoami)"');
    expect(() => c.feedback("  ")).toThrow("kosong");
  });

  it("satu job gagal tidak menghentikan job berikutnya", async () => {
    const { k, c } = commands("menunggu");
    c.draft("cabai", "S1");
    c.draft("cabai", "S2");
    await c.work();
    expect(k.pesan).toHaveLength(2);
    expect(k.pesan.every((p) => p.startsWith("❌"))).toBe(true);
    expect(c.queue()).toContain("antrean kosong");
  });
});

describe("folder kerja render", () => {
  it("mengenali scene, Shorts, dan urutannya", () => {
    const kode = readFileSync(
      path.join(akar, "kanal/episodes/cabai/cabai.py"),
      "utf8",
    );
    expect(listScenes(kode)).toMatchObject({
      utama: ["S1Hook", "S2Model", "S10Pustaka"],
      shorts: ["ShortsCabai"],
    });
  });

  it("menolak tautan simbolik yang ditinggalkan kode animasi", () => {
    const rahasia = path.join(akar, "rahasia");
    writeFileSync(rahasia, "token");
    const k = createContext(akar, (p) => {
      if (p !== "render") return undefined;
      const f = path.join(akar, "kerja/kanal/media/videos/cabai/480p15");
      if (existsSync(f)) return undefined;
      mkdirSync(f, { recursive: true });
      symlinkSync(rahasia, path.join(f, "S1Hook.mp4"));
      return undefined;
    });
    const r = new RenderWorkspace(k, findVideo(akar, "cabai"));
    r.prepare();
    expect(() => r.video("S1Hook", "-ql")).toThrow("tidak ada setelah render");
    expect(readFileSync(path.join(akar, "kerja/tugas.txt"), "utf8")).toBe(
      "manim\n-ql\n--progress_bar\nnone\n-v\nWARNING\nepisodes/cabai/cabai.py\nS1Hook\n",
    );
    // tugas berikutnya tidak boleh menulis menembus tautan di tempat tugas.txt
    rmSync(path.join(akar, "kerja/tugas.txt"));
    symlinkSync(rahasia, path.join(akar, "kerja/tugas.txt"));
    r.image("episode", "Thumbnail");
    r.clear();
    expect(readdirSync(path.join(akar, "kerja"))).toEqual([]);
    expect(readFileSync(rahasia, "utf8")).toBe("token");
  });
});

describe("git", () => {
  /** Repo bare dengan satu commit dari `akar`. */
  const createRemote = (folder: string) => {
    const asal = mkdtempSync(path.join(tmpdir(), "asal-"));
    git(asal, "init", "-q", "--bare", "-b", "main");
    git(folder, "init", "-q", "-b", "main");
    git(folder, "add", "-A");
    git(folder, "commit", "-q", "--allow-empty", "-m", "awal");
    git(folder, "remote", "add", "origin", asal);
    git(folder, "push", "-q", "-u", "origin", "main");
    return asal;
  };

  it("cues dikirim ke vps/hasil tanpa menyentuh salinan kerja", () => {
    const asal = createRemote(akar);
    const isi = ['{"S1": 1}', '{"S1": 2}', '{"S1": 2}'];
    const k = createContext(akar);
    k.run = (program, arg, opsi) => {
      if (program !== "uv") return runCommand(program, arg, opsi);
      writeFileSync(arg.at(-1)!, isi.shift()!); // tiruan `media gabung`
      return "";
    };
    expect(pushCues(k, findVideo(akar, "cabai"), "pertama")).toContain(
      "vps/hasil",
    );
    expect(pushCues(k, findVideo(akar, "cabai"), "kedua")).toContain(
      "vps/hasil",
    );
    expect(pushCues(k, findVideo(akar, "cabai"), "ketiga")).toBe(
      "cues tidak berubah",
    );
    expect(git(asal, "log", "--format=%s", "vps/hasil").split("\n")).toEqual([
      "kedua",
      "pertama",
      "awal",
    ]);
    expect(git(asal, "diff", "--name-only", "main", "vps/hasil")).toBe(
      "kanal/episodes/cabai/cues.json",
    );
    expect(git(akar, "status", "--porcelain")).toBe("");
    // Claude menggabungkan lalu menghapus branch: mulai lagi dari main
    git(asal, "branch", "-D", "vps/hasil");
    isi.push('{"S1": 3}');
    pushCues(k, findVideo(akar, "cabai"), "baru");
    expect(git(asal, "log", "--format=%s", "vps/hasil")).toBe("baru\nawal");
  });

  it("catatan VPS dan Claude tergabung; jaringan putus tidak membuang catatan", () => {
    const vps = path.join(akar, "catatan");
    const asal = createRemote(vps);
    const claude = mkdtempSync(path.join(tmpdir(), "claude-"));
    git(claude, "clone", "-q", asal, ".");
    write(path.join(claude, "nilai/a.json"), "{}");
    git(claude, "add", "-A");
    git(claude, "commit", "-qm", "dari claude");
    git(claude, "push", "-q");

    write(path.join(vps, "nilai/b.json"), "{}");
    git(vps, "remote", "set-url", "origin", "/tidak/ada");
    expect(syncNotes(runCommand, vps, "nilai b")).toBe(false);
    git(vps, "remote", "set-url", "origin", asal);
    expect(syncNotes(runCommand, vps, "sinkron")).toBe(true);
    expect(git(asal, "ls-tree", "-r", "--name-only", "main")).toBe(
      "nilai/a.json\nnilai/b.json",
    );
    expect(existsSync(path.join(vps, "nilai/a.json"))).toBe(true);
  });
});

it("proses anak tidak menerima token", () => {
  process.env.TELEGRAM_BOT_TOKEN = "rahasia";
  process.env.ELEVENLABS_API_KEY = "rahasia";
  try {
    expect(runCommand("env", [])).not.toContain("rahasia");
    expect(() => runCommand("sh", ["-c", "echo sebab >&2; exit 3"])).toThrow(
      /kode 3[\s\S]*sebab/,
    );
  } finally {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.ELEVENLABS_API_KEY;
  }
});
