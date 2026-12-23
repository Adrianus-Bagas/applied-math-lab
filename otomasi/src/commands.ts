import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import type { Context } from "./context.js";
import {
  autoRecordings,
  JATAH,
  MAKS_OTOMATIS_SCENE,
  usedCredit,
} from "./credit.js";
import { dateInJakarta, daysBetween, shortDate } from "./dates.js";
import { ensureSoundEffects } from "./drive.js";
import { recordGrades } from "./grade.js";
import { pullRepository } from "./jobs/common.js";
import { retryKey } from "./jobs/study.js";
import { autoVoiceFailure } from "./jobs/voiceover.js";
import { drainQueue } from "./jobs/worker.js";
import {
  assertCuesMerged,
  readVoices,
  type SceneVoice,
  runMedia,
  staleScenes,
} from "./media-tool.js";
import {
  type Decision,
  KEPUTUSAN,
  loadDecisions,
  saveDecision,
  saveEvent,
  syncNotes,
} from "./notes.js";
import { materialCode } from "./pdf.js";
import { describeJob, type Job, JobQueue } from "./queue.js";
import { listScenes } from "./render.js";
import { formatReminder, formatSchedule } from "./schedule.js";
import { loadSent } from "./sent-log.js";
import { CommandError } from "./run.js";
import { readStages } from "./stage.js";
import {
  HARI_VO_OTOMATIS,
  planAutoVoice,
  readyForFinal,
} from "./study-auto.js";
import {
  animationNeeds,
  buildWorklist,
  doneTimes,
  loadDone,
  loadFeedback,
  loadGradeHistory,
  pendingCues,
  saveWorklist,
  scenesNeedingAnimation,
} from "./worklist.js";
import {
  findAnyUnit,
  findVideo,
  listDatedMaterials,
  listEpisodes,
  listStudyUnits,
  listStudyVideos,
  type Video,
} from "./units.js";

const DRIVE_PUTUS = "(Drive tidak terjangkau; tahap final belum dicek)";
const MAKS_TEKS = 4000;
/** Lebih dari ini dalam satu tarikan dianggap penataan, bukan modul baru (dua minggu = empat modul). */
const MAKS_DRAF = 4;
/** Batas satu pesan Telegram untuk tanggapan Claude (batas API 4096). */
const MAKS_TANGGAPAN = 3500;
/** Modul terlambat masih dikirim otomatis sampai jam ini (WIB), supaya tidak masuk tengah malam. */
const JAM_BATAS_SUSULAN = 21;

/** Jam sekarang di WIB (0–23). */
function hourInJakarta(kini: Date): number {
  return (kini.getUTCHours() + 7) % 24;
}

/** Perintah dari Telegram dan timer. Setiap metode mengembalikan teks balasan. */
export class Commands {
  private readonly antrean: JobQueue;

  constructor(private readonly k: Context) {
    this.antrean = new JobQueue(k.config.antrean);
  }

  /** Cari video (episode kanal atau video Belajar); bila belum ada, tarik repo dulu. */
  private video(id: string): Video {
    try {
      return findVideo(this.k.config.akar, id);
    } catch {
      pullRepository(this.k);
      return findVideo(this.k.config.akar, id);
    }
  }

  /** Jalur berkas di folder video; melempar bila belum ada di repo. */
  private episodeFile(v: Video, nama: string): string {
    const relatif = path.join(v.folder, nama);
    const berkas = path.join(this.k.config.akar, relatif);
    if (!existsSync(berkas)) pullRepository(this.k);
    if (!existsSync(berkas))
      throw new Error(`${relatif} tidak ada (sudah di-merge?)`);
    return berkas;
  }

  /** Simpan catatan ke GitHub; beri tahu bila baru tersimpan di VPS. */
  private sync(pesan: string, balasan: string): string {
    return syncNotes(this.k.run, this.k.config.catatan, pesan)
      ? balasan
      : `${balasan}\n(tersimpan di VPS, belum terkirim ke GitHub; dicoba lagi otomatis)`;
  }

  /** Catat keputusan bila belum ada. */
  private decide(unit: Unit, keputusan: Decision): void {
    const { catatan } = this.k.config;
    if (loadDecisions(catatan).get(unit.id)?.has(keputusan)) return;
    saveDecision(catatan, unit.id, [keputusan], this.k.kini().toISOString());
    syncNotes(this.k.run, catatan, `${keputusan} ${unit.id}`);
  }

  /** Masukkan job ke antrean; `sasaran` = unit, atau video (kuncinya id anak untuk Belajar). */
  private enqueue(
    jenis: Job["jenis"],
    sasaran: Unit | Video,
    tempat: "siap" | "malam",
    scene?: string,
  ): string {
    const job: Job = {
      versi: 1,
      jenis,
      unit: "kunci" in sasaran ? sasaran.kunci : sasaran.id,
      ...(scene ? { scene } : {}),
      waktu: this.k.kini().toISOString(),
    };
    const nama = describeJob(job);
    if (!this.antrean.add(job, tempat)) return `${nama} sudah ada di antrean`;
    return tempat === "malam"
      ? `${nama} masuk antrean malam (23.07 WIB)`
      : `${nama} masuk antrean; hasil dikirim ke Telegram`;
  }

  /** Materi Belajar dari id unit, kode sampul (`P1-M1`, `mg03-m1`); tarik repo bila belum ada. */
  private material(id: string): Unit {
    const { akar } = this.k.config;
    let unit: Unit;
    try {
      unit = findAnyUnit(akar, id);
    } catch {
      pullRepository(this.k);
      unit = findAnyUnit(akar, id);
    }
    if (unit.pilar !== "belajar")
      throw new Error(`${unit.id} bukan materi Belajar`);
    const tex = path.join(akar, unit.sumber ?? "", `${materialCode(unit)}.tex`);
    if (!existsSync(tex)) pullRepository(this.k);
    if (!existsSync(tex))
      throw new Error(`${unit.id}: modul belum ada di repo`);
    return unit;
  }

  /** `pdf <id>`: PDF draf ke Telegram. */
  pdf(id: string): string {
    return this.enqueue("pdf", this.material(id), "siap");
  }

  /** `kirim <id>`: kirim email materi sekarang (susulan), dicatat terkirim. */
  send(id: string): string {
    const unit = this.material(id);
    const waktu = loadSent(this.k.config.catatan).get(unit.id);
    if (waktu) throw new Error(`${unit.id} sudah terkirim ${waktu}`);
    if (!this.k.smtp) throw new Error("SMTP belum diisi di .env");
    return this.enqueue("kirim", unit, "siap");
  }

  /** `ujiemail <id>`: email [UJI] sekarang, tidak dicatat. */
  testMail(id: string): string {
    if (!this.k.smtp) throw new Error("SMTP belum diisi di .env");
    return this.enqueue("ujiemail", this.material(id), "siap");
  }

  /** `ujiulang <id>`: email [UJI] "Ulang soal" seolah modul itu terlambat; tidak dicatat (U08d). */
  testRetry(id: string): string {
    if (!this.k.smtp) throw new Error("SMTP belum diisi di .env");
    const { akar } = this.k.config;
    let unit: Unit;
    try {
      unit = findAnyUnit(akar, id);
    } catch {
      pullRepository(this.k);
      unit = findAnyUnit(akar, id);
    }
    if (unit.pilar !== "belajar" || !unit.kirim)
      throw new Error(`${unit.id} bukan materi Belajar bertanggal kirim`);
    return this.enqueue("ujiulang", unit, "siap");
  }

  /** Materi aktif yang punya tanggal kirim, termasuk yang belum punya latihan (modul belum ditulis). */
  private materials(): Unit[] {
    return listDatedMaterials(this.k.config.akar);
  }

  /**
   * Minggu dan Rabu 19.00: antre pra-cek kiriman besok, dan peringatkan materi 10 hari ke depan
   * yang modulnya belum ditulis. Diam bila tidak ada keduanya.
   */
  async precheck(): Promise<void> {
    pullRepository(this.k);
    const hari = dateInJakarta(this.k.kini());
    const { akar } = this.k.config;
    const kurang: string[] = [];
    for (const u of this.materials()) {
      const jarak = daysBetween(hari, u.kirim!);
      if (jarak === 1) this.enqueue("precek", u, "siap");
      const tex = path.join(akar, u.sumber ?? "", `${materialCode(u)}.tex`);
      if (jarak >= 1 && jarak <= 10 && !existsSync(tex))
        kurang.push(`${u.id} (kirim ${shortDate(u.kirim!)})`);
    }
    if (kurang.length > 0)
      await this.k.kirim.text(`⚠️ Modul belum ditulis:\n${kurang.join("\n")}`);
  }

  /** Benar bila `.tex` materi itu sudah ada di repo. */
  private written(u: Unit): boolean {
    return existsSync(
      path.join(this.k.config.akar, u.sumber ?? "", `${materialCode(u)}.tex`),
    );
  }

  /**
   * Senin dan Kamis 05.30, ulang 06.30: antre email yang dijadwalkan hari ini dan belum terkirim.
   * Modul yang belum ditulis diganti email "Ulang soal" (U08d D7), sekali per materi.
   */
  sendToday(): string {
    pullRepository(this.k);
    const hari = dateInJakarta(this.k.kini());
    const sudah = loadSent(this.k.config.catatan);
    const hasil = this.materials()
      .filter((u) => u.kirim === hari && !sudah.has(u.id))
      .flatMap((u) => {
        if (this.written(u)) return [this.enqueue("kirim", u, "siap")];
        if (sudah.has(retryKey(u))) return [];
        return [this.enqueue("ulang", u, "siap")];
      });
    return hasil.length > 0 ? hasil.join("\n") : "tidak ada kiriman";
  }

  /**
   * Modul yang pagi ini diganti "Ulang soal" dikirim begitu masuk `main`, sampai 21.00 (U08d D7).
   * Syaratnya penanda `#ulang` hari ini: tanpa penanda itu, `segarkan` tidak pernah mengirim email,
   * jadi kiriman pipeline lama yang belum tercatat di sini tidak bisa terkirim dua kali.
   */
  private sendLateMaterials(): void {
    if (hourInJakarta(this.k.kini()) >= JAM_BATAS_SUSULAN) return;
    const hari = dateInJakarta(this.k.kini());
    const sudah = loadSent(this.k.config.catatan);
    for (const u of this.materials())
      if (
        u.kirim === hari &&
        sudah.has(retryKey(u)) &&
        !sudah.has(u.id) &&
        this.written(u) &&
        !this.antrean.pending("kirim", u.id)
      )
        this.enqueue("kirim", u, "siap");
  }

  /**
   * VO dan final otomatis video Belajar (U08d D8). Hanya video materi yang belum terkirim dan
   * dikirim dalam 21 hari; kanal tidak tersentuh. Kegagalan satu bagian hanya dicatat.
   */
  private async autoStudyVideos(): Promise<void> {
    const { akar, catatan, antrean } = this.k.config;
    const kini = this.k.kini();
    const hari = dateInJakarta(kini);
    const sudah = loadSent(catatan);
    const video = listStudyVideos(akar).filter(
      (v) =>
        v.unit.kirim &&
        v.unit.kirim >= hari &&
        daysBetween(hari, v.unit.kirim) <= HARI_VO_OTOMATIS &&
        !sudah.has(v.unit.id) &&
        existsSync(path.join(akar, v.folder, "naskah.txt")),
    );
    if (video.length === 0) return;
    const suara = readVoices(
      this.k,
      video.map((v) => v.nama),
      "belajar",
    );

    const rencana = planAutoVoice(
      video.map((v) => ({
        kunci: v.kunci,
        nama: v.nama,
        unit: v.unit.id,
        kirim: v.unit.kirim!,
        suara: suara[v.nama] ?? {},
      })),
      {
        sisa: JATAH.belajar - usedCredit(catatan, "belajar", kini),
        autoCount: (u, sc) => autoRecordings(catatan, u, sc, kini),
        failed: (kunci, sc, sidik) =>
          existsSync(autoVoiceFailure(antrean, kunci, sc, sidik)),
        pending: (kunci) => this.antrean.pending("vo", kunci),
        maksPerScene: MAKS_OTOMATIS_SCENE,
      },
    );
    for (const r of rencana.rekam)
      this.antrean.add(
        {
          versi: 1,
          jenis: "vo",
          unit: r.kunci,
          scene: r.scene,
          otomatis: true,
          waktu: kini.toISOString(),
        },
        "siap",
      );
    // Peringatan jatah sekali per naskah scene, bukan tiap 30 menit.
    const baru = rencana.ditunda.filter((d) => {
      const sidik = suara[d.nama]![d.scene]!.sidik;
      const tanda = path.join(
        antrean,
        "vo-otomatis",
        `${d.kunci}__${d.scene}__${sidik}.ditunda`,
      );
      if (existsSync(tanda)) return false;
      mkdirSync(path.dirname(tanda), { recursive: true });
      writeFileSync(tanda, `${kini.toISOString()}\n`);
      return true;
    });
    if (baru.length > 0)
      await this.k.kirim.text(
        `⏸️ VO otomatis ditunda, jatah Belajar tidak cukup: ${baru.map((d) => `${d.nama} ${d.scene} (${d.karakter})`).join(", ")}. Terisi lagi tanggal 4.`,
      );

    await this.autoFinal(video, suara);
  }

  /**
   * Antre final malam untuk video Belajar yang semua scene-nya bersuara dan beranimasi mode VO.
   * Satu kali per isi folder video (hash tree git): perubahan apa pun memicu final baru, sedangkan
   * kegagalan tidak diulang tiap malam. Jalan pertama hanya mencatat, supaya video yang sudah final
   * tidak dirender ulang.
   */
  private async autoFinal(
    video: Video[],
    suara: Record<string, Record<string, SceneVoice>>,
  ): Promise<void> {
    const { akar, antrean } = this.k.config;
    const folder = path.join(antrean, "final-otomatis");
    const pertama = !existsSync(folder);
    mkdirSync(folder, { recursive: true });
    const dijadwalkan: string[] = [];
    for (const v of video) {
      if (
        (["vo", "draf", "final"] as const).some((j) =>
          this.antrean.pending(j, v.kunci),
        )
      )
        continue;
      const py = path.join(akar, v.folder, `${v.nama}.py`);
      const cues = path.join(akar, v.folder, "cues.json");
      if (!existsSync(py) || !existsSync(cues)) continue;
      const kurang = scenesNeedingAnimation(
        JSON.parse(readFileSync(cues, "utf8")) as Record<
          string,
          { kalimat?: unknown[] }
        >,
        readFileSync(py, "utf8"),
      );
      if (!readyForFinal(suara[v.nama] ?? {}, kurang)) continue;
      const hash = this.k
        .run("git", ["rev-parse", `HEAD:${v.folder}`], { cwd: akar })
        .trim();
      const tanda = path.join(folder, v.nama);
      if (existsSync(tanda) && readFileSync(tanda, "utf8").trim() === hash)
        continue;
      writeFileSync(tanda, `${hash}\n`);
      if (pertama) continue;
      try {
        runMedia(this.k, ["cek", "belajar", v.nama]);
      } catch (e) {
        if (!(e instanceof CommandError)) throw e;
        await this.k.kirim.text(
          `⚠️ Final otomatis ${v.nama} tidak dijadwalkan: cek timing belum lolos.\n${e.keluaran.slice(-800)}`,
        );
        continue;
      }
      this.antrean.add(
        {
          versi: 1,
          jenis: "final",
          unit: v.kunci,
          otomatis: true,
          waktu: this.k.kini().toISOString(),
        },
        "malam",
      );
      dijadwalkan.push(v.nama);
    }
    if (dijadwalkan.length > 0)
      await this.k.kirim.text(
        `🌙 Final otomatis malam ini (23.07): ${dijadwalkan.join(", ")}. Batalkan: 'mui batal <nama>'.`,
      );
  }

  /**
   * Modul yang berubah sejak tarikan terakhir mendapat PDF draf (pengganti `_pantau` lama). Tarikan
   * pertama hanya mencatat posisi, supaya peralihan tidak mengirim enam belas PDF sekaligus.
   */
  private draftChangedMaterials(): void {
    const { akar, antrean } = this.k.config;
    const tanda = path.join(antrean, "belajar-terakhir");
    const kini = this.k.run("git", ["rev-parse", "HEAD"], { cwd: akar }).trim();
    const lama = existsSync(tanda) ? readFileSync(tanda, "utf8").trim() : "";
    if (lama && lama !== kini) {
      const berubah = new Set(
        this.k
          .run(
            "git",
            [
              "diff",
              "--name-only",
              lama,
              kini,
              "--",
              "belajar/materi",
              "belajar/video",
            ],
            {
              cwd: akar,
            },
          )
          .split("\n")
          .map((b) => b.split("/").slice(0, 3).join("/"))
          .filter(Boolean),
      );
      const hari = dateInJakarta(this.k.kini());
      const draf = this.materials().filter(
        (u) =>
          u.sumber &&
          berubah.has(u.sumber) &&
          u.kirim! >= hari &&
          existsSync(path.join(akar, u.sumber, `${materialCode(u)}.tex`)),
      );
      // Animasi video Belajar yang berubah: cek + klip draf otomatis (U08d D8).
      const terkirim = loadSent(this.k.config.catatan);
      const animasi = listStudyVideos(akar).filter(
        (v) =>
          berubah.has(v.folder) &&
          v.unit.kirim &&
          v.unit.kirim >= hari &&
          !terkirim.has(v.unit.id) &&
          existsSync(path.join(akar, v.folder, `${v.nama}.py`)),
      );
      // Perpindahan atau penataan besar (mis. riwayat BMT masuk) bukan modul baru.
      if (draf.length + animasi.length > MAKS_DRAF)
        void this.k.kirim.text(
          `ℹ️ ${draf.length + animasi.length} modul/video berubah sekaligus; draf tidak dikirim. Pakai 'mui pdf <id>' atau 'mui draf <video>' bila perlu.`,
        );
      else {
        for (const u of draf) this.enqueue("pdf", u, "siap");
        for (const v of animasi) this.enqueue("draf", v, "siap");
      }
    }
    writeFileSync(tanda, `${kini}\n`);
  }

  /** `status <id>`: tahap satu episode, atau nilai satu unit belajar. */
  status(id: string): string {
    const unit = findAnyUnit(this.k.config.akar, id);
    if (unit.pilar !== "kanal" || unit.bentuk === "shorts")
      return `${unit.id}: ${unit.judul}${unit.kirim ? `\nkirim ${unit.kirim}` : ""}`;
    const { tahap, driveTerbaca } = readStages(this.k, [unit]);
    const t = tahap.get(unit.id)!;
    return [
      `${unit.id} [${t.tahap}]`,
      ...(t.kurang.length > 0 ? [`belum: ${t.kurang.join(", ")}`] : []),
      ...(unit.tayang ? [`tayang ${unit.tayang}`] : []),
      ...(unit.catatan ? [unit.catatan] : []),
      ...(driveTerbaca ? [] : [DRIVE_PUTUS]),
    ].join("\n");
  }

  /** `jadwal`: semua episode bertanggal dan modul belajar terdekat. */
  schedule(): string {
    const { akar } = this.k.config;
    const episode = listEpisodes(akar).filter((u) => u.tayang);
    const { tahap, driveTerbaca } = readStages(this.k, episode);
    const isi = formatSchedule(
      episode,
      listStudyUnits(akar),
      tahap,
      dateInJakarta(this.k.kini()),
    );
    return driveTerbaca ? isi : `${isi}\n${DRIVE_PUTUS}`;
  }

  /** `antrean`: job yang berjalan dan menunggu, plus sisa jatah VO. */
  queue(): string {
    const isi = (
      [
        ["▶", "jalan"],
        ["⏳", "siap"],
        ["🌙", "malam"],
      ] as const
    ).flatMap(([tanda, tempat]) =>
      this.antrean.list(tempat).map((j) => `${tanda} ${describeJob(j)}`),
    );
    const pakai = (p: "kanal" | "belajar") =>
      `VO ${p} periode ini: ${usedCredit(this.k.config.catatan, p, this.k.kini())} dari ${JATAH[p]} karakter`;
    return [
      ...(isi.length > 0 ? isi : ["antrean kosong"]),
      pakai("kanal"),
      pakai("belajar"),
    ].join("\n");
  }

  /** `vo <id> [S<n>]`. Perintah ini sekaligus persetujuan naskah. */
  voiceover(id: string, scene?: string): string {
    const v = this.video(id);
    this.episodeFile(v, "naskah.txt");
    const s = scene?.toUpperCase();
    if (s) {
      const ada = Object.keys(
        readVoices(this.k, [v.nama], v.pilar)[v.nama] ?? {},
      );
      if (!ada.some((x) => x.toUpperCase() === s))
        throw new Error(
          `scene ${scene} tidak ada di naskah: ${ada.join(", ")}`,
        );
      scene = ada.find((x) => x.toUpperCase() === s);
    }
    this.decide(v.unit, "naskah");
    return this.enqueue("vo", v, "siap", scene);
  }

  /** `draf <id> [Scene]`. Nama scene boleh kodenya saja (`S3`). */
  draft(id: string, scene?: string): string {
    const v = this.video(id);
    const berkas = this.episodeFile(v, `${v.nama}.py`);
    if (!scene) return this.enqueue("draf", v, "siap");
    /** Kelas yang dimaksud: nama lengkap, atau kode yang diikuti huruf (`S1` bukan `S10`). */
    const find = () => {
      const { semua, utama } = listScenes(readFileSync(berkas, "utf8"));
      const cari = scene.toLowerCase();
      return (
        semua.find((n) => n.toLowerCase() === cari) ??
        utama.find((n) => /^S\d+/.exec(n)![0].toLowerCase() === cari)
      );
    };
    let kelas = find();
    if (!kelas) {
      pullRepository(this.k);
      kelas = find();
    }
    if (!kelas) throw new Error(`scene tidak ada di ${v.nama}: ${scene}`);
    return this.enqueue("draf", v, "siap", kelas);
  }

  /** `final <id>`. Perintah ini sekaligus pernyataan lolos QA; ditolak bila VO basi. */
  final(id: string): string {
    const v = this.video(id);
    const ep = v.nama;
    pullRepository(this.k);
    this.episodeFile(v, `${ep}.py`);
    this.episodeFile(v, "naskah.txt");
    const suara = readVoices(this.k, [ep], v.pilar)[ep] ?? {};
    const basi = staleScenes(suara);
    if (basi.length > 0)
      throw new Error(
        `VO ${basi.join(", ")} tidak cocok dengan naskah; jalankan 'mui vo ${ep}' dulu`,
      );
    assertCuesMerged(suara);
    if (v.pilar === "kanal") ensureSoundEffects(this.k);
    this.decide(v.unit, "qa");
    return this.enqueue("final", v, "malam");
  }

  /** `batal <id>`: keluarkan job yang belum berjalan. */
  cancel(id: string): string {
    const v = this.video(id);
    const n = this.antrean.cancel(v.kunci);
    return n > 0
      ? `${v.kunci}: ${n} job dikeluarkan dari antrean`
      : `${v.kunci} tidak ada di antrean (job yang sudah berjalan tidak bisa dibatalkan)`;
  }

  /** `tandai <id> naskah|qa|unggah`. */
  mark(id: string, keputusan: string): string {
    const unit = this.video(id).unit;
    const k = keputusan.toLowerCase() as Decision;
    if (!KEPUTUSAN.includes(k))
      throw new Error(`keputusan: ${KEPUTUSAN.join(" | ")}`);
    const { catatan } = this.k.config;
    saveDecision(catatan, unit.id, [k], this.k.kini().toISOString());
    return this.sync(`${k} ${unit.id}`, `${unit.id} ditandai ${k}`);
  }

  /** `nilai <id> <kode>`. */
  grade(id: string, kode: string): string {
    const { akar, catatan } = this.k.config;
    const hasil = recordGrades(akar, catatan, id, kode, this.k.kini());
    return this.sync(`nilai ${id.toLowerCase()}`, hasil);
  }

  /** `lapor` dan `catatan <id>`: teks bebas, dibaca dari stdin supaya tidak lewat shell. */
  feedback(teks: string, id?: string): string {
    const isi = teks.trim();
    if (!isi) throw new Error("teks kosong (kirim lewat stdin)");
    if (isi.length > MAKS_TEKS)
      throw new Error(`teks lebih dari ${MAKS_TEKS} karakter`);
    const unit = id ? findAnyUnit(this.k.config.akar, id).id : undefined;
    const jenis = unit ? "catatan" : "lapor";
    saveEvent(this.k.config.catatan, "umpan", unit ?? "lapor", {
      versi: 1,
      jenis,
      ...(unit ? { unit } : {}),
      waktu: this.k.kini().toISOString(),
      teks: isi,
    } as { waktu: string });
    return this.sync(`${jenis} ${unit ?? ""}`.trim(), `${jenis} tersimpan`);
  }

  /** Dipanggil systemd saat folder `siap` terisi. */
  async work(): Promise<void> {
    await drainQueue(this.k, this.antrean);
  }

  /** 23.07: lepaskan job malam; unit antrean yang mengerjakannya. */
  night(): string {
    return `${this.antrean.releaseNight()} job malam dilepas`;
  }

  /** Senin 07.13: kirim pengingat bila ada yang perlu dikerjakan. */
  async remind(): Promise<void> {
    pullRepository(this.k);
    const episode = listEpisodes(this.k.config.akar).filter((u) => u.tayang);
    const { tahap } = readStages(this.k, episode);
    const isi = formatReminder(episode, tahap, dateInJakarta(this.k.kini()));
    if (isi) await this.k.kirim.text(isi);
  }

  /**
   * Tulis ulang `tugas-claude.txt` di mui-catatan bila isinya berubah (U08d D4). Kegagalan hanya
   * dicatat: daftar kerja tidak boleh menghentikan PDF draf dan sinkron catatan.
   */
  private updateWorklist(): void {
    try {
      const { akar, catatan } = this.k.config;
      const hari = dateInJakarta(this.k.kini());
      const terkirim = loadSent(catatan);
      const belajar = listStudyUnits(akar);
      const materi = this.materials()
        .sort((a, b) => a.kirim!.localeCompare(b.kirim!))
        .map((unit) => ({
          unit,
          tex: existsSync(
            path.join(akar, unit.sumber ?? "", `${materialCode(unit)}.tex`),
          ),
          terkirim: terkirim.has(unit.id),
        }));
      const daftar = buildWorklist({
        hari,
        materi,
        nilai: loadGradeHistory(catatan),
        umpan: loadFeedback(catatan),
        unitBelajar: new Set(
          [...belajar, ...this.materials()].map((u) => u.id),
        ),
        selesai: doneTimes(loadDone(catatan)),
        cues: pendingCues(this.k),
        animasi: animationNeeds(akar, listStudyVideos(akar), hari),
      });
      saveWorklist(
        catatan,
        daftar,
        this.k
          .kini()
          .toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" })
          .slice(0, 16) + " WIB",
      );
    } catch (e) {
      console.error(`daftar kerja Claude: ${(e as Error).message}`);
    }
  }

  /**
   * Kirim tanggapan `selesai/` yang belum pernah dikirim ke Telegram (U08d D5). Daftar yang sudah
   * dikirim disimpan di folder antrean VPS, bukan di mui-catatan, supaya hanya VPS yang menulisnya.
   * Jalan pertama hanya mencatat yang sudah ada.
   */
  private async sendResponses(): Promise<void> {
    const tanda = path.join(this.k.config.antrean, "selesai-terkirim");
    const pertama = !existsSync(tanda);
    const sudah = new Set(
      pertama ? [] : readFileSync(tanda, "utf8").split("\n").filter(Boolean),
    );
    if (pertama) writeFileSync(tanda, "");
    for (const [nama, k] of loadDone(this.k.config.catatan)) {
      if (sudah.has(nama)) continue;
      if (!pertama) {
        const isi = k.tanggapan.trim().slice(0, MAKS_TANGGAPAN);
        await this.k.kirim.text(
          `🤖 Claude: ${isi}${k.commit ? `\n${k.commit}` : ""}`,
        );
      }
      appendFileSync(tanda, `${nama}\n`);
    }
  }

  /**
   * Tiap 30 menit: tarik repo, PDF dan klip draf, modul terlambat, VO dan final otomatis Belajar,
   * daftar kerja Claude, tanggapan, lalu sinkron catatan.
   */
  async refresh(): Promise<void> {
    pullRepository(this.k);
    this.draftChangedMaterials();
    this.sendLateMaterials();
    try {
      await this.autoStudyVideos();
    } catch (e) {
      console.error(`video Belajar otomatis: ${(e as Error).message}`);
    }
    this.updateWorklist();
    try {
      await this.sendResponses();
    } catch (e) {
      console.error(`tanggapan Claude: ${(e as Error).message}`);
    }
    if (!syncNotes(this.k.run, this.k.config.catatan, "sinkron"))
      throw new Error("catatan belum terkirim ke GitHub");
  }
}
