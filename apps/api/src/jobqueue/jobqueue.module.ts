import { bukaLab } from "@lab/db/lab";
import { Kontrak } from "@lab/jobqueue";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Konfigurasi } from "../konfigurasi.js";
import { JobService } from "./job.service.js";
import { KoneksiLab } from "./koneksi.js";
import { PendengarProgres } from "./pendengar.js";

// Provider memakai useFactory + inject eksplisit, jadi tidak bergantung pada emitDecoratorMetadata.
@Module({})
export class JobqueueModule {
  static untuk(konf: Konfigurasi): DynamicModule {
    return {
      module: JobqueueModule,
      global: true,
      providers: [
        {
          provide: KoneksiLab,
          useFactory: () =>
            new KoneksiLab(
              bukaLab(konf.databaseUrl, { maks: 5, namaAplikasi: "lab-api" }),
            ),
        },
        {
          provide: PendengarProgres,
          useFactory: () => new PendengarProgres(konf.databaseUrl),
        },
        {
          provide: JobService,
          inject: [KoneksiLab, PendengarProgres],
          useFactory: (koneksi: KoneksiLab, pendengar: PendengarProgres) =>
            new JobService(koneksi.db, Kontrak.bawaan(), pendengar),
        },
      ],
      exports: [JobService, KoneksiLab],
    };
  }
}
