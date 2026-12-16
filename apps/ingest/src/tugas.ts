import { setTimeout as tidur } from "node:timers/promises";
import { type LabDataDb, pengambilan } from "@lab/db/lab-data";
import { eq } from "drizzle-orm";
import type { Arsip } from "./arsip.js";
import { cekLengkap } from "./cek-lengkap.js";
import { ambilJson, DitolakSumber } from "./http.js";
import { simpanHasil } from "./simpan.js";
import { dsda } from "./sumber/dsda.js";
import { petabencana } from "./sumber/petabencana.js";
import { pihps } from "./sumber/pihps.js";
import type { Meta, Permintaan, Rentang, Sumber } from "./sumber/tipe.js";
import { geserHari, perTahun, tanggalWib } from "./waktu.js";

const SUMBER = new Map<string, Sumber>(
  [pihps, dsda, petabencana].map((s) => [s.nama, s]),
);

export function cariSumber(nama: string): Sumber {
  const s = SUMBER.get(nama);
  if (!s) {
    throw new Error(
      `sumber tidak dikenal: ${nama} (ada: ${[...SUMBER.keys()].join(", ")})`,
    );
  }
  return s;
}

export interface Lingkungan {
  arsip: Arsip;
  /** Dibuka saat pertama dibutuhkan: database mati tidak boleh menggagalkan pengarsipan. */
  db: () => Promise<LabDataDb>;
  catat: (pesan: string) => void;
  ambil?: typeof ambilJson;
  kini?: () => Date;
  jedaMs?: number;
}

/** Pesan galat berikut penyebabnya (drizzle dan fetch menyimpan sebab asli di `cause`). */
export function pesanGalat(g: unknown): string {
  if (!(g instanceof Error)) return String(g);
  const kode = (g as NodeJS.ErrnoException).code;
  const pesan = g.message || kode || g.name;
  return g.cause ? `${pesan}: ${pesanGalat(g.cause)}` : pesan;
}

export class Tugas {
  private readonly ambil;
  private readonly kini;

  constructor(private readonly l: Lingkungan) {
    this.ambil = l.ambil ?? ambilJson;
    this.kini = l.kini ?? (() => new Date());
  }

  /** Ambil `hari` hari terakhir (termasuk hari ini). */
  async ambilTerbaru(nama: string, hari?: number): Promise<void> {
    const sampai = tanggalWib(this.kini());
    const s = cariSumber(nama);
    const dari = geserHari(sampai, 1 - (hari ?? s.hariBawaan));
    await this.jalankan(s, s.permintaan({ dari, sampai }));
  }

  /** Isi mundur per tahun kalender. Permintaan yang sudah tersimpan dilewati, jadi bisa dilanjutkan. */
  async isiMundur(nama: string, r: Rentang): Promise<void> {
    const s = cariSumber(nama);
    if (!s.berentang) throw new Error(`${nama} tidak punya riwayat`);
    if (r.sampai >= tanggalWib(this.kini())) {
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
    const semua = perTahun(r.dari, r.sampai).flatMap(([dari, sampai]) =>
      s.permintaan({ dari, sampai }),
    );
    const sisa = semua.filter((p) => !sudah.has(p.kunci));
    this.l.catat(
      `${semua.length} permintaan, ${semua.length - sisa.length} sudah ada`,
    );
    await this.jalankan(s, sisa);
  }

  /** Bangun ulang baris dari arsip dengan tanggal ambil dalam rentang, tanpa jaringan. */
  async olahUlang(nama: string, r: Rentang): Promise<void> {
    const s = cariSumber(nama);
    const galat: string[] = [];
    let n = 0;
    for await (const arsip of this.l.arsip.daftar(nama, r.dari, r.sampai)) {
      try {
        const { mentah, meta } = await this.l.arsip.baca(arsip);
        await this.olah(s, arsip, mentah, meta);
        n++;
      } catch (g) {
        galat.push(`${arsip}: ${pesanGalat(g)}`);
      }
    }
    this.l.catat(`${n} berkas diolah ulang`);
    this.laporkan(galat);
  }

  async cekLengkap(): Promise<void> {
    const masalah = await cekLengkap(await this.l.db(), this.kini());
    if (masalah.length === 0) this.l.catat("lengkap");
    this.laporkan(masalah);
  }

  // Satu permintaan gagal tidak menghentikan yang lain, kecuali sumber menolak kita.
  private async jalankan(s: Sumber, daftar: Permintaan[]): Promise<void> {
    const galat: string[] = [];
    for (const [i, p] of daftar.entries()) {
      if (i > 0) await tidur(this.l.jedaMs ?? 5_000);
      try {
        const mentah = await this.ambil(p.url);
        const { arsip, meta } = await this.l.arsip.simpan(
          s.nama,
          p,
          mentah,
          this.kini(),
        );
        await this.olah(s, arsip, mentah, meta);
      } catch (g) {
        galat.push(`${s.nama} ${p.kunci}: ${pesanGalat(g)}`);
        if (g instanceof DitolakSumber) {
          galat.push(
            `berhenti: ${daftar.length - i - 1} permintaan tidak dikirim`,
          );
          break;
        }
      }
    }
    this.laporkan(galat);
  }

  private async olah(s: Sumber, arsip: string, mentah: Uint8Array, meta: Meta) {
    const hasil = s.urai(mentah, meta);
    const n = await simpanHasil(await this.l.db(), arsip, meta, hasil);
    this.l.catat(`${arsip}: ${n} baris, ${hasil.ditolak.length} ditolak`);
    for (const d of hasil.ditolak.slice(0, 5)) this.l.catat(`  ditolak: ${d}`);
  }

  private laporkan(galat: string[]): void {
    if (galat.length > 0) throw new Error(galat.join("\n"));
  }
}
