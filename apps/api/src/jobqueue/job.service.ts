import { type LabDb, labJobs, type StatusJob } from "@lab/db/lab";
import { type JobBaru, type Kontrak, masukkan } from "@lab/jobqueue";
import {
  BadRequestException,
  type MessageEvent,
  NotFoundException,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { Observable } from "rxjs";
import type { PendengarProgres } from "./pendengar.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const TERMINAL: ReadonlySet<StatusJob> = new Set([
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
    private readonly kontrak: Kontrak,
    private readonly pendengar: PendengarProgres,
    private readonly detakMs = 15_000,
  ) {}

  ajukan(job: JobBaru): Promise<string> {
    return this.db.transaction((tx) => masukkan(tx, this.kontrak, job));
  }

  async baca(id: string, kind: string) {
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
  async alirkan(id: string, kind: string): Promise<Observable<MessageEvent>> {
    await this.baca(id, kind); // 400/404 dijawab sebelum stream dimulai

    return new Observable<MessageEvent>((klien) => {
      let terakhir = "";
      let membaca = false;
      let perluUlang = false;

      const kirimTerbaru = async (karenaDetak = false) => {
        // Perubahan beruntun digabung: satu pembacaan lagi sudah memuat yang terbaru.
        if (membaca) {
          perluUlang = true;
          return;
        }
        membaca = true;
        try {
          do {
            perluUlang = false;
            const job = await this.baca(id, kind);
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
      const lepas = this.pendengar.langganan(id, {
        berubah: () => void kirimTerbaru(),
        berhenti: () => klien.complete(),
      });
      // Menjaga koneksi diam tetap hidup, sekaligus cadangan bila NOTIFY terlewat.
      const detak = setInterval(() => void kirimTerbaru(true), this.detakMs);
      void kirimTerbaru();
      return () => {
        lepas();
        clearInterval(detak);
      };
    });
  }
}
