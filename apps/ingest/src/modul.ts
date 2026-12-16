import { bukaLabData } from "@lab/db/lab-data";
import { Logger, Module, type OnApplicationShutdown } from "@nestjs/common";
import { Arsip } from "./arsip.js";
import { Tugas } from "./tugas.js";

function wajib(nama: string): string {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`variabel lingkungan ${nama} wajib diisi`);
  return nilai;
}

/** Koneksi malas: dibuka sekali, galatnya diingat supaya tidak menunggu timeout berulang kali. */
export class KoneksiLabData implements OnApplicationShutdown {
  private janji?: ReturnType<typeof bukaLabData>;

  ambil = async () => {
    this.janji ??= bukaLabData(wajib("LAB_DATA_DATABASE_URL"));
    return (await this.janji).db;
  };

  async onApplicationShutdown(): Promise<void> {
    const terbuka = await this.janji?.catch(() => undefined);
    await terbuka?.tutup();
  }
}

// Provider memakai useFactory + inject eksplisit, jadi tidak bergantung pada emitDecoratorMetadata.
@Module({
  providers: [
    { provide: KoneksiLabData, useFactory: () => new KoneksiLabData() },
    {
      provide: Tugas,
      inject: [KoneksiLabData],
      useFactory: (koneksi: KoneksiLabData) => {
        const log = new Logger("lab-data");
        return new Tugas({
          arsip: new Arsip(process.env.LAB_DATA_DIR ?? "/srv/lab-data/raw"),
          db: koneksi.ambil,
          catat: (p) => log.log(p),
        });
      },
    },
  ],
})
export class ModulIngest {}
