import { type JobStatus, type LabDb, labJobs } from "@lab/db/lab";
import { type Contracts, enqueue, type NewJob } from "@lab/jobqueue";
import {
  BadRequestException,
  type MessageEvent,
  NotFoundException,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { Observable } from "rxjs";
import type { ProgressListener } from "./progress-listener.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const TERMINAL: ReadonlySet<JobStatus> = new Set([
  "succeeded",
  "failed",
  "cancelled",
]);

/** Bentuk job untuk klien; kolom internal antrean (worker_id, heartbeat_at, …) tidak ikut. */
const KOLOM = {
  id: labJobs.id,
  kind: labJobs.kind,
  status: labJobs.status,
  attempts: labJobs.attempts,
  max_attempts: labJobs.maxAttempts,
  progress: labJobs.progress,
  result: labJobs.result,
  error: labJobs.error,
  created_at: labJobs.createdAt,
  started_at: labJobs.startedAt,
  finished_at: labJobs.finishedAt,
};

/** Antrean job untuk dipakai modul proyek; `kind` membatasi setiap modul ke job miliknya. */
export class JobService {
  constructor(
    private readonly db: LabDb,
    private readonly kontrak: Contracts,
    private readonly pendengar: ProgressListener,
    private readonly detakMs = 15_000,
  ) {}

  /** Validasi lalu masukkan job ke antrean; mengembalikan id. */
  submit(job: NewJob): Promise<string> {
    return this.db.transaction((tx) => enqueue(tx, this.kontrak, job));
  }

  /** Satu job milik `kind`; 400 bila id bukan UUID, 404 bila tidak ada. */
  async read(id: string, kind: string) {
    if (!UUID.test(id)) throw new BadRequestException("id job bukan UUID");
    const [job] = await this.db
      .select(KOLOM)
      .from(labJobs)
      .where(and(eq(labJobs.id, id), eq(labJobs.kind, kind)));
    if (!job) throw new NotFoundException("job tidak ditemukan");
    return job;
  }

  /**
   * Stream snapshot lengkap sampai status terminal. Karena setiap event berisi keadaan utuh,
   * klien yang menyambung ulang tidak butuh putar ulang event lama.
   */
  async stream(id: string, kind: string): Promise<Observable<MessageEvent>> {
    await this.read(id, kind); // 400/404 dijawab sebelum stream dimulai

    return new Observable<MessageEvent>((klien) => {
      let terakhir = "";
      let membaca = false;
      let perluUlang = false;

      /** Baca job lalu kirim bila isinya berubah; `karenaDetak` = kirim ping bila tidak berubah. */
      const sendLatest = async (karenaDetak = false) => {
        // Perubahan beruntun digabung: satu pembacaan lagi sudah memuat yang terbaru.
        if (membaca) {
          perluUlang = true;
          return;
        }
        membaca = true;
        try {
          do {
            perluUlang = false;
            const job = await this.read(id, kind);
            if (klien.closed) return;
            const data = JSON.stringify(job);
            if (data !== terakhir) {
              klien.next({ type: "job", data, retry: 3000 });
              terakhir = data;
            } else if (karenaDetak) {
              klien.next({ comment: "ping" });
            }
            if (TERMINAL.has(job.status)) klien.complete();
          } while (perluUlang && !klien.closed);
        } catch (galat) {
          klien.error(galat);
        } finally {
          membaca = false;
        }
      };

      // Berlangganan SEBELUM membaca snapshot awal; urutan sebaliknya bisa melewatkan
      // perubahan yang terjadi di antara keduanya.
      const unsubscribe = this.pendengar.subscribe(id, {
        onChange: () => void sendLatest(),
        onStop: () => klien.complete(),
      });
      // Menjaga koneksi diam tetap hidup, sekaligus cadangan bila NOTIFY terlewat.
      const detak = setInterval(() => void sendLatest(true), this.detakMs);
      void sendLatest();
      return () => {
        unsubscribe();
        clearInterval(detak);
      };
    });
  }
}
