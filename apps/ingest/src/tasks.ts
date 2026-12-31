import { setTimeout as sleep } from "node:timers/promises";
import { type LabDataDb, pengambilan } from "@lab/db/lab-data";
import { eq } from "drizzle-orm";
import type { Archive } from "./archive.js";
import { checkCompleteness } from "./completeness.js";
import { fetchJson, FormSession, SourceRejectedError } from "./http.js";
import { storeResult } from "./store.js";
import { dsda } from "./sources/dsda.js";
import { petabencana } from "./sources/petabencana.js";
import { pihps } from "./sources/pihps.js";
import { siskaperbapo } from "./sources/siskaperbapo.js";
import type {
  DateRange,
  FormPage,
  Meta,
  Source,
  SourceRequest,
} from "./sources/types.js";
import { shiftDays, splitByYear, toWibDate } from "./time.js";

const SUMBER = new Map<string, Source>(
  [pihps, siskaperbapo, dsda, petabencana].map((s) => [s.nama, s]),
);

/** Sumber menurut namanya di CLI; melempar bila tidak dikenal. */
export function findSource(nama: string): Source {
  const s = SUMBER.get(nama);
  if (!s) {
    throw new Error(
      `sumber tidak dikenal: ${nama} (ada: ${[...SUMBER.keys()].join(", ")})`,
    );
  }
  return s;
}

export interface TaskEnvironment {
  arsip: Archive;
  /** Dibuka saat pertama dibutuhkan: database mati tidak boleh menggagalkan pengarsipan. */
  db: () => Promise<LabDataDb>;
  /** Catat satu baris ke log. */
  log: (pesan: string) => void;
  fetchJson?: typeof fetchJson;
  /** Pembuka sesi formulir; diganti di tes. */
  openForm?: (halaman: FormPage) => Pick<FormSession, "submit">;
  /** Jam; diganti di tes. */
  now?: () => Date;
  jedaMs?: number;
}

/** Pesan galat berikut penyebabnya (drizzle dan fetch menyimpan sebab asli di `cause`). */
export function errorMessage(g: unknown): string {
  if (!(g instanceof Error)) return String(g);
  // Galat query drizzle memuat semua parameter (ratusan nilai); penyebabnya ada di `cause`.
  if ("query" in g && g.cause) {
    return `query gagal (${String(g.query).slice(0, 40)}…): ${errorMessage(g.cause)}`;
  }
  const kode = (g as NodeJS.ErrnoException).code;
  const pesan = g.message || kode || g.name;
  return g.cause ? `${pesan}: ${errorMessage(g.cause)}` : pesan;
}

/** Pekerjaan di balik setiap perintah CLI `lab-data`. */
export class Tasks {
  private readonly fetchJson;
  private readonly now;

  constructor(private readonly l: TaskEnvironment) {
    this.fetchJson = l.fetchJson ?? fetchJson;
    this.now = l.now ?? (() => new Date());
  }

  /** Ambil `hari` hari terakhir (termasuk hari ini). */
  async fetchLatest(nama: string, hari?: number): Promise<void> {
    const sampai = toWibDate(this.now());
    const s = findSource(nama);
    const dari = shiftDays(sampai, 1 - (hari ?? s.hariBawaan));
    await this.run(s, s.buildRequests({ dari, sampai }));
  }

  /** Isi mundur per tahun kalender. Permintaan yang sudah tersimpan dilewati, jadi bisa dilanjutkan. */
  async backfill(nama: string, r: DateRange): Promise<void> {
    const s = findSource(nama);
    if (!s.berentang) throw new Error(`${nama} tidak punya riwayat`);
    if (r.sampai >= toWibDate(this.now())) {
      throw new Error(
        "isi-mundur hanya sampai kemarin; hari ini milik `ambil`",
      );
    }
    const db = await this.l.db();
    const sudah = new Set(
      (
        await db
          .select({ kunci: pengambilan.kunci })
          .from(pengambilan)
          .where(eq(pengambilan.sumber, nama))
      ).map((p) => p.kunci),
    );
    const semua = splitByYear(r.dari, r.sampai).flatMap(([dari, sampai]) =>
      s.buildRequests({ dari, sampai }),
    );
    const sisa = semua.filter((p) => !sudah.has(p.kunci));
    this.l.log(
      `${semua.length} permintaan, ${semua.length - sisa.length} sudah ada`,
    );
    await this.run(s, sisa);
  }

  /** Bangun ulang baris dari arsip dengan tanggal ambil dalam rentang, tanpa jaringan. */
  async reprocess(nama: string, r: DateRange): Promise<void> {
    const s = findSource(nama);
    const galat: string[] = [];
    let n = 0;
    for await (const arsip of this.l.arsip.list(nama, r.dari, r.sampai)) {
      try {
        const { mentah, meta } = await this.l.arsip.read(arsip);
        await this.processFile(s, arsip, mentah, meta);
        n++;
      } catch (g) {
        galat.push(`${arsip}: ${errorMessage(g)}`);
      }
    }
    this.l.log(`${n} berkas diolah ulang`);
    this.report(galat);
  }

  /** Gagal bila ada data yang bolong, supaya OnFailure systemd mengirim peringatan. */
  async checkCompleteness(): Promise<void> {
    const masalah = await checkCompleteness(await this.l.db(), this.now());
    if (masalah.length === 0) this.l.log("lengkap");
    this.report(masalah);
  }

  // Satu permintaan gagal tidak menghentikan yang lain, kecuali sumber menolak kita.
  private async run(s: Source, daftar: SourceRequest[]): Promise<void> {
    const sesi =
      s.formulir &&
      (this.l.openForm?.(s.formulir) ??
        new FormSession(s.formulir, { jedaMs: this.l.jedaMs }));
    const galat: string[] = [];
    for (const [i, p] of daftar.entries()) {
      if (i > 0) await sleep(this.l.jedaMs ?? 5_000);
      try {
        const mentah = sesi
          ? await sesi.submit(p.url, p.isian ?? {})
          : await this.fetchJson(p.url);
        const { arsip, meta } = await this.l.arsip.save(
          s.nama,
          p,
          mentah,
          this.now(),
          sesi ? "html" : "json",
        );
        await this.processFile(s, arsip, mentah, meta);
      } catch (g) {
        galat.push(`${s.nama} ${p.kunci}: ${errorMessage(g)}`);
        if (g instanceof SourceRejectedError) {
          galat.push(
            `berhenti: ${daftar.length - i - 1} permintaan tidak dikirim`,
          );
          break;
        }
      }
    }
    this.report(galat);
  }

  /** Urai satu berkas arsip, simpan ke tabel, dan catat baris yang ditolak. */
  private async processFile(
    s: Source,
    arsip: string,
    mentah: Uint8Array,
    meta: Meta,
  ) {
    const hasil = s.parse(mentah, meta);
    const n = await storeResult(await this.l.db(), arsip, meta, hasil);
    this.l.log(`${arsip}: ${n} baris, ${hasil.ditolak.length} ditolak`);
    for (const d of hasil.ditolak.slice(0, 5)) this.l.log(`  ditolak: ${d}`);
  }

  /** Lempar satu galat gabungan bila daftarnya tidak kosong. */
  private report(galat: string[]): void {
    if (galat.length > 0) throw new Error(galat.join("\n"));
  }
}
