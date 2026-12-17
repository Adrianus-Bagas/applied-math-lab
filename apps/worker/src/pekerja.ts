import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { Worker as Thread } from "node:worker_threads";
import type { LabDb } from "@lab/db/lab";
import {
  ambilAlihBasi,
  detak,
  gagalkan,
  jedaRetry,
  type JobDiklaim,
  KANAL_JOB,
  KindTidakDikenal,
  klaim,
  type Kontrak,
  laporProgres,
  PayloadTidakSah,
  selesaikan,
} from "@lab/jobqueue";
import pg from "pg";
import type { DataThread, Pesan } from "./thread.js";

export interface OpsiPekerja {
  databaseUrl: string;
  kinds: string[];
  /** Berkas .js thread komputasi. */
  berkasThread: URL;
  workerId?: string;
  /** Polling cadangan bila NOTIFY terlewat. */
  pollMs?: number;
  detakMs?: number;
  /** Lease dianggap basi setelah ±3 detak. */
  basiMs?: number;
  reaperMs?: number;
  retry?: { dasar: number; maks: number };
}

export interface Pencatat {
  log(pesan: string): void;
  warn(pesan: string): void;
  error(pesan: string): void;
}

/** Akhir satu thread komputasi. */
type Akhir =
  | Exclude<Pesan, { jenis: "progres" }>
  | { jenis: "timeout" }
  | { jenis: "hilang" };

/**
 * Pengendali worker, concurrency 1 (LAB-ADR-010, LAB-ADR-018).
 *
 * Komputasi berjalan di thread terpisah. Loop sinkron memblokir event loop thread-nya sendiri,
 * sehingga tanpa pemisahan ini heartbeat ikut berhenti, reaper mengira worker mati, dan job yang
 * sama dijalankan dua kali. Thread juga bisa dihentikan paksa di tengah loop saat timeout.
 *
 * Crash-only: database putus → `jalan` melempar → proses keluar → Docker menyalakannya lagi →
 * reaper mengambil alih job yang tertinggal.
 */
export class Pekerja {
  private readonly id: string;
  private readonly o: Required<Omit<OpsiPekerja, "workerId">>;

  constructor(
    opsi: OpsiPekerja,
    private readonly db: LabDb,
    private readonly kontrak: Kontrak,
    private readonly catat: Pencatat,
  ) {
    const tanpa = opsi.kinds.filter((k) => !kontrak.punyaKind(k));
    if (tanpa.length) throw new Error(`job tanpa kontrak: ${tanpa.join(", ")}`);
    this.id =
      opsi.workerId ??
      `${hostname()}:${process.pid}:${randomUUID().slice(0, 8)}`;
    this.o = {
      pollMs: 30_000,
      detakMs: 5_000,
      basiMs: 15_000,
      reaperMs: 30_000,
      retry: { dasar: 5, maks: 300 },
      ...opsi,
    };
  }

  /** Jalan sampai `henti` dipicu; job yang sedang berjalan diselesaikan dulu. */
  async jalan(henti: AbortSignal): Promise<void> {
    const pendengar = new pg.Client({
      connectionString: this.o.databaseUrl,
      application_name: "lab-worker-dengar",
      keepAlive: true,
    });
    let putus: Error | undefined;
    let adaKabar = false;
    let bangunkan = () => {};
    const kabari = () => {
      adaKabar = true;
      bangunkan();
    };
    const gagal = (galat: Error) => {
      putus ??= galat;
      kabari();
    };
    pendengar.on("error", gagal);
    pendengar.on("end", () => gagal(new Error("koneksi LISTEN ditutup")));
    pendengar.on("notification", kabari);
    henti.addEventListener("abort", kabari, { once: true });

    try {
      await pendengar.connect();
      // LISTEN dipasang sebelum klaim pertama, supaya tidak ada job yang terlewat.
      await pendengar.query(`LISTEN ${pg.escapeIdentifier(KANAL_JOB)}`);
      this.catat.log(`${this.id} siap: ${this.o.kinds.join(", ")}`);

      let reaperBerikut = 0;
      while (!henti.aborted) {
        if (putus) throw putus;
        if (performance.now() >= reaperBerikut) {
          const basi = await ambilAlihBasi(this.db, this.o.basiMs / 1000);
          for (const j of basi) {
            this.catat.warn(`lease basi: job ${j.id} → ${j.status}`);
          }
          reaperBerikut = performance.now() + this.o.reaperMs;
        }

        // Dinolkan SEBELUM klaim: kabar yang datang saat klaim berjalan tidak hilang.
        adaKabar = false;
        const job = await klaim(this.db, this.id, this.o.kinds);
        if (job) {
          await this.proses(job);
          continue; // kosongkan antrean sebelum menunggu
        }
        if (adaKabar) continue;
        const tunggu = Math.min(
          this.o.pollMs,
          Math.max(0, reaperBerikut - performance.now()),
        );
        await new Promise<void>((lanjut) => {
          const t = setTimeout(lanjut, tunggu);
          bangunkan = () => {
            clearTimeout(t);
            lanjut();
          };
        });
      }
      this.catat.log(`${this.id} berhenti`);
    } finally {
      henti.removeEventListener("abort", kabari);
      await pendengar.end().catch(() => undefined);
    }
  }

  private async proses(job: JobDiklaim): Promise<void> {
    try {
      this.kontrak.periksa(job.kind, job.schemaVersion, job.payload);
    } catch (galat) {
      if (!(
        galat instanceof PayloadTidakSah || galat instanceof KindTidakDikenal
      )) {
        throw galat;
      }
      this.catat.error(`job ${job.id}: ${galat.message}`);
      const isi = { kind: "invalid_payload", message: galat.message };
      await gagalkan(this.db, job, isi, undefined);
      return;
    }

    const mulai = performance.now();
    const akhir = await this.hitung(job);
    const lama = `${((performance.now() - mulai) / 1000).toFixed(2)} dtk`;

    switch (akhir.jenis) {
      case "hilang":
        this.catat.warn(`job ${job.id}: lease hilang, hasil dibuang`);
        return;
      case "hasil":
        if (await selesaikan(this.db, job, akhir.data)) {
          this.catat.log(`job ${job.id} (${job.kind}) selesai, ${lama}`);
        } else {
          this.catat.warn(`job ${job.id}: lease hilang, hasil dibuang`);
        }
        return;
      case "timeout": {
        const isi = { kind: "timeout", timeout_s: job.timeoutS };
        const r = await gagalkan(this.db, job, isi, this.jeda(job));
        this.catat.error(`job ${job.id} melewati ${job.timeoutS} dtk → ${r}`);
        return;
      }
      case "galat": {
        const isi = { kind: akhir.nama, message: akhir.pesan };
        const jeda = akhir.permanen ? undefined : this.jeda(job);
        const r = await gagalkan(this.db, job, isi, jeda);
        this.catat.error(
          `job ${job.id} gagal → ${r}: ${akhir.nama}: ${akhir.pesan}`,
        );
      }
    }
  }

  private jeda(job: JobDiklaim): number {
    return jedaRetry(job.attempts, this.o.retry);
  }

  /** Jalankan job di thread baru sambil menjaga lease; selalu membereskan thread-nya. */
  private async hitung(job: JobDiklaim): Promise<Akhir> {
    // Batas heap datang dari --max-old-space-size proses (Dockerfile), yang berlaku per thread dan
    // mengalahkan `resourceLimits`. Float64Array di luar heap itu; batasnya mem_limit container.
    const thread = new Thread(this.o.berkasThread, {
      workerData: {
        kind: job.kind,
        payload: job.payload,
      } satisfies DataThread,
    });

    // Kueri lease berjalan satu per satu, dan progres yang belum sempat ditulis ditimpa yang
    // lebih baru: handler yang cerewet tidak bisa membanjiri database.
    let progresBaru: Record<string, unknown> | undefined;
    let menulis: Promise<void> = Promise.resolve();
    let pengaturDetak: NodeJS.Timeout | undefined;
    let pengaturBatas: NodeJS.Timeout | undefined;

    try {
      return await new Promise<Akhir>((selesai, tolak) => {
        const antre = (kueri: () => Promise<boolean>) => {
          menulis = menulis.then(async () => {
            if (!(await kueri())) selesai({ jenis: "hilang" });
          });
          menulis.catch(tolak); // database putus: crash-only
        };

        pengaturDetak = setInterval(
          () => antre(() => detak(this.db, job)),
          this.o.detakMs,
        );
        pengaturBatas = setTimeout(
          () => selesai({ jenis: "timeout" }),
          job.timeoutS * 1000,
        );

        thread.on("message", (p: Pesan) => {
          if (p.jenis !== "progres") return selesai(p);
          const sudahAntre = progresBaru !== undefined;
          progresBaru = p.data;
          if (sudahAntre) return;
          antre(() => {
            const data = progresBaru;
            progresBaru = undefined;
            return laporProgres(this.db, job, data);
          });
        });
        thread.on("error", (galat: Error & { code?: string }) =>
          selesai({
            jenis: "galat",
            nama: galat.code ?? galat.name,
            pesan: galat.message,
            // Job deterministik yang kehabisan heap akan kehabisan heap lagi.
            permanen: galat.code === "ERR_WORKER_OUT_OF_MEMORY",
          }),
        );
        thread.on("exit", (kode) =>
          selesai({
            jenis: "galat",
            nama: "ThreadBerhenti",
            pesan: `thread komputasi keluar (${kode}) tanpa hasil`,
            permanen: false,
          }),
        );
      });
    } finally {
      clearInterval(pengaturDetak);
      clearTimeout(pengaturBatas);
      await thread.terminate();
      // Tulisan terakhir harus mendarat sebelum status akhir; galatnya sudah lewat `tolak`.
      await menulis.catch(() => undefined);
    }
  }
}
