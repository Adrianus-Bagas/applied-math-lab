import { KANAL_PROGRES } from "@lab/jobqueue";
import {
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import pg from "pg";

export interface Subscriber {
  /** Ada perubahan pada job ini: baca ulang tabelnya. */
  onChange: () => void;
  /** Server dimatikan: tutup stream. */
  onStop: () => void;
}

/**
 * Mendengarkan KANAL_PROGRES lewat SATU koneksi untuk semua klien SSE, supaya jumlah
 * pengunjung tidak memakan jatah max_connections. NOTIFY hanya petunjuk; tabel kebenarannya.
 */
export class ProgressListener
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly log = new Logger("pendengar");
  private readonly pelanggan = new Map<string, Set<Subscriber>>();
  private klien?: pg.Client;
  private pengaturUlang?: NodeJS.Timeout;
  private mati = false;

  constructor(
    private readonly url: string,
    private readonly jedaSambungMs = 1000,
  ) {}

  /** API tetap menyala walau database belum siap; /readyz yang melaporkannya. */
  async onApplicationBootstrap(): Promise<void> {
    await this.connect();
  }

  /** Buka koneksi LISTEN; bila putus, menjadwalkan dirinya sendiri lagi setelah jeda. */
  private async connect(): Promise<void> {
    if (this.mati) return;
    const klien = new pg.Client({
      connectionString: this.url,
      application_name: "lab-api-progres",
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });
    let putus = false;
    /** Tutup koneksi yang putus dan jadwalkan sambungan baru, sekali per koneksi. */
    const reconnect = (sebab: unknown) => {
      if (putus) return; // `error` lalu `end` datang berurutan untuk satu putus
      putus = true;
      klien.end().catch(() => undefined);
      if (this.mati) return;
      this.log.warn(`koneksi LISTEN putus, menyambung ulang: ${String(sebab)}`);
      this.pengaturUlang = setTimeout(
        () => void this.connect(),
        this.jedaSambungMs,
      );
    };
    klien.on("error", reconnect);
    klien.on("end", () => reconnect("ditutup server"));
    klien.on("notification", (n) => {
      for (const p of this.pelanggan.get(n.payload ?? "") ?? []) p.onChange();
    });
    this.klien = klien;
    try {
      await klien.connect();
      await klien.query(`LISTEN ${pg.escapeIdentifier(KANAL_PROGRES)}`);
    } catch (galat) {
      reconnect(galat);
      return;
    }
    // Notifikasi selama koneksi mati hilang, jadi semua pelanggan membaca ulang.
    for (const set of this.pelanggan.values()) {
      for (const p of set) p.onChange();
    }
  }

  /** Daftarkan pelanggan untuk satu job; mengembalikan fungsi untuk berhenti berlangganan. */
  subscribe(id: string, p: Subscriber): () => void {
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
      for (const p of [...set]) p.onStop();
    }
    await this.klien?.end().catch(() => undefined);
  }
}
