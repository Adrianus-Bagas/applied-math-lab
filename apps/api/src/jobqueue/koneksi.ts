import type { bukaLab } from "@lab/db/lab";
import type { OnApplicationShutdown } from "@nestjs/common";

/** Pool database; ditutup paling akhir, setelah semua permintaan HTTP selesai. */
export class KoneksiLab implements OnApplicationShutdown {
  constructor(private readonly buka: ReturnType<typeof bukaLab>) {}

  get db() {
    return this.buka.db;
  }

  onApplicationShutdown(): Promise<void> {
    return this.buka.tutup();
  }
}
