import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { timeStamp } from "./notes.js";

export interface Job {
  versi: 1;
  jenis:
    | "vo"
    | "draf"
    | "final"
    | "pdf"
    | "kirim"
    | "ujiemail"
    | "precek"
    | "ulang"
    | "ujiulang";
  unit: string;
  scene?: string;
  /** Diantre `segarkan` tanpa perintah manusia (VO dan final otomatis Belajar, U08d D8). */
  otomatis?: true;
  waktu: string;
}

/** `siap` dikerjakan segera, `malam` menunggu 23.07, `jalan` sedang dikerjakan. */
type Place = "siap" | "malam" | "jalan";

/**
 * Antrean berkas: satu job = satu berkas. Pindah keadaan = `rename`, yang atomik, jadi tidak ada
 * job yang terbaca setengah jadi atau diambil dua kali.
 */
export class JobQueue {
  constructor(private readonly akar: string) {
    for (const t of ["siap", "malam", "jalan"])
      mkdirSync(path.join(akar, t), { recursive: true });
  }

  /** Nama berkas job di satu tempat, yang lama dulu. */
  private names(tempat: Place): string[] {
    return readdirSync(path.join(this.akar, tempat))
      .filter((b) => b.endsWith(".json"))
      .sort();
  }

  /** Baca satu job. */
  private read(tempat: Place, nama: string): Job {
    return JSON.parse(
      readFileSync(path.join(this.akar, tempat, nama), "utf8"),
    ) as Job;
  }

  /** Isi satu tempat, urut waktu. */
  list(tempat: Place): Job[] {
    return this.names(tempat).map((n) => this.read(tempat, n));
  }

  /** Benar bila job jenis itu untuk unit itu sedang menunggu atau berjalan di mana pun. */
  pending(jenis: Job["jenis"], unit: string): boolean {
    return (["siap", "malam", "jalan"] as const).some((t) =>
      this.list(t).some((j) => j.jenis === jenis && j.unit === unit),
    );
  }

  /** Masukkan job; `false` bila job yang sama sudah menunggu. */
  add(job: Job, tempat: "siap" | "malam"): boolean {
    const sama = this.list(tempat).some(
      (j) =>
        j.jenis === job.jenis && j.unit === job.unit && j.scene === job.scene,
    );
    if (sama) return false;
    const nama = `${[timeStamp(job.waktu), job.jenis, job.unit, job.scene].filter(Boolean).join("__")}.json`;
    const sementara = path.join(this.akar, `${nama}.tmp`);
    writeFileSync(sementara, JSON.stringify(job));
    renameSync(sementara, path.join(this.akar, tempat, nama));
    return true;
  }

  /** Keluarkan semua job satu unit yang belum berjalan; mengembalikan jumlahnya. */
  cancel(unit: string): number {
    let n = 0;
    for (const tempat of ["siap", "malam"] as const)
      for (const nama of this.names(tempat))
        if (this.read(tempat, nama).unit === unit) {
          rmSync(path.join(this.akar, tempat, nama), { force: true });
          n++;
        }
    return n;
  }

  /** Pukul 23.07: job malam menjadi siap dikerjakan. */
  releaseNight(): number {
    const nama = this.names("malam");
    for (const n of nama)
      renameSync(
        path.join(this.akar, "malam", n),
        path.join(this.akar, "siap", n),
      );
    return nama.length;
  }

  /**
   * Ambil job berikutnya. Email terjadwal paling dulu karena punya jam; final paling akhir. Draf dan
   * VO di tengah, karena ditunggu orang.
   */
  take(): { job: Job; done: () => void } | undefined {
    /** Urutan: kirim → lainnya → final. */
    const rank = (n: string) =>
      /__(kirim|ulang)__/.test(n) ? 0 : n.includes("__final__") ? 2 : 1;
    const nama = this.names("siap").sort((a, b) => rank(a) - rank(b))[0];
    if (!nama) return undefined;
    const tujuan = path.join(this.akar, "jalan", nama);
    renameSync(path.join(this.akar, "siap", nama), tujuan);
    return {
      job: this.read("jalan", nama),
      done: () => rmSync(tujuan, { force: true }),
    };
  }

  /**
   * Job yang tertinggal karena proses mati di tengah jalan. Dikeluarkan dan dilaporkan, tidak
   * diulang: rekaman VO yang diulang membayar kredit dua kali.
   */
  takeAbandoned(): Job[] {
    const job = this.list("jalan");
    for (const n of this.names("jalan"))
      rmSync(path.join(this.akar, "jalan", n));
    return job;
  }
}

/** Nama job untuk pesan: `draf a2-cabai S3Model`. */
export function describeJob(job: Job): string {
  return [job.jenis, job.unit, job.scene, job.otomatis && "(otomatis)"]
    .filter(Boolean)
    .join(" ");
}
