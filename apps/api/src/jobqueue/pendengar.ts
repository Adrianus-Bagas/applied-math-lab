import { KANAL_PROGRES } from "@lab/jobqueue";
import {
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import pg from "pg";

export interface Pelanggan {
  /** Ada perubahan pada job ini: baca ulang tabelnya. */
  berubah: () => void;
  /** Server dimatikan: tutup stream. */
  berhenti: () => void;
}

/**
 * Mendengarkan KANAL_PROGRES lewat SATU koneksi untuk semua klien SSE, supaya jumlah
 * pengunjung tidak memakan jatah max_connections. NOTIFY hanya petunjuk; tabel kebenarannya.
 */
export class PendengarProgres
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly log = new Logger("pendengar");
  private readonly pelanggan = new Map<string, Set<Pelanggan>>();
  private klien?: pg.Client;
  private pengaturUlang?: NodeJS.Timeout;
  private mati = false;

  constructor(
    private readonly url: string,
    private readonly jedaSambungMs = 1000,
  ) {}

  /** API tetap menyala walau database belum siap; /readyz yang melaporkannya. */
  async onApplicationBootstrap(): Promise<void> {
    await this.sambung();
  }

  private async sambung(): Promise<void> {
    if (this.mati) return;
    const klien = new pg.Client({
      connectionString: this.url,
      application_name: "lab-api-progres",
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });
    let putus = false;
    const ulangi = (sebab: unknown) => {
      if (putus) return; // `error` lalu `end` datang berurutan untuk satu putus
      putus = true;
      klien.end().catch(() => undefined);
      if (this.mati) return;
      this.log.warn(`koneksi LISTEN putus, menyambung ulang: ${String(sebab)}`);
      this.pengaturUlang = setTimeout(
        () => void this.sambung(),
        this.jedaSambungMs,
      );
    };
    klien.on("error", ulangi);
    klien.on("end", () => ulangi("ditutup server"));
    klien.on("notification", (n) => {
      for (const p of this.pelanggan.get(n.payload ?? "") ?? []) p.berubah();
    });
    this.klien = klien;
    try {
      await klien.connect();
      await klien.query(`LISTEN ${pg.escapeIdentifier(KANAL_PROGRES)}`);
    } catch (galat) {
      ulangi(galat);
      return;
    }
    // Notifikasi selama koneksi mati hilang, jadi semua pelanggan membaca ulang.
    for (const set of this.pelanggan.values()) {
      for (const p of set) p.berubah();
    }
  }

  langganan(id: string, p: Pelanggan): () => void {
    const set = this.pelanggan.get(id) ?? new Set();
    this.pelanggan.set(id, set.add(p));
    return () => {
      set.delete(p);
      if (set.size === 0 && this.pelanggan.get(id) === set) {
        this.pelanggan.delete(id);
      }
    };
  }

  /** Dipanggil sebelum server HTTP ditutup, supaya stream terbuka tidak menahan shutdown. */
  async onModuleDestroy(): Promise<void> {
    this.mati = true;
    clearTimeout(this.pengaturUlang);
    for (const set of [...this.pelanggan.values()]) {
      for (const p of [...set]) p.berhenti();
    }
    await this.klien?.end().catch(() => undefined);
  }
}
