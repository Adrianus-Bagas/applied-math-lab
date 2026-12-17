import type { openLab } from "@lab/db/lab";
import type { OnApplicationShutdown } from "@nestjs/common";

/** Pool database; ditutup paling akhir, setelah semua permintaan HTTP selesai. */
export class LabConnection implements OnApplicationShutdown {
  constructor(private readonly buka: ReturnType<typeof openLab>) {}

  /** Klien Drizzle di atas pool ini. */
  get db() {
    return this.buka.db;
  }

  /** Dipanggil Nest saat aplikasi berhenti. */
  onApplicationShutdown(): Promise<void> {
    return this.buka.close();
  }
}
