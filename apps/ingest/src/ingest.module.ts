import { openLabData } from "@lab/db/lab-data";
import { Logger, Module, type OnApplicationShutdown } from "@nestjs/common";
import { Archive } from "./archive.js";
import { Tasks } from "./tasks.js";

/** Nilai variabel lingkungan; melempar bila kosong. */
function requireEnv(nama: string): string {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`variabel lingkungan ${nama} wajib diisi`);
  return nilai;
}

/** Koneksi malas: dibuka sekali, galatnya diingat supaya tidak menunggu timeout berulang kali. */
export class LabDataConnection implements OnApplicationShutdown {
  private janji?: ReturnType<typeof openLabData>;

  /** Database `lab_data`; panggilan pertama membuka koneksi dan menerapkan migrasi. */
  get = async () => {
    this.janji ??= openLabData(requireEnv("LAB_DATA_DATABASE_URL"));
    return (await this.janji).db;
  };

  /** Tutup koneksi bila sempat terbuka. */
  async onApplicationShutdown(): Promise<void> {
    const terbuka = await this.janji?.catch(() => undefined);
    await terbuka?.close();
  }
}

// Provider memakai useFactory + inject eksplisit, jadi tidak bergantung pada emitDecoratorMetadata.
@Module({
  providers: [
    { provide: LabDataConnection, useFactory: () => new LabDataConnection() },
    {
      provide: Tasks,
      inject: [LabDataConnection],
      useFactory: (koneksi: LabDataConnection) => {
        const log = new Logger("lab-data");
        return new Tasks({
          arsip: new Archive(process.env.LAB_DATA_DIR ?? "/srv/lab-data/raw"),
          db: koneksi.get,
          log: (p) => log.log(p),
        });
      },
    },
  ],
})
export class IngestModule {}
