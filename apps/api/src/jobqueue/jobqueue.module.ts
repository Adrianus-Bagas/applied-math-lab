import { openLab } from "@lab/db/lab";
import { Contracts } from "@lab/jobqueue";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Config } from "../config.js";
import { JobService } from "./job.service.js";
import { LabConnection } from "./connection.js";
import { ProgressListener } from "./progress-listener.js";

// Provider memakai useFactory + inject eksplisit, jadi tidak bergantung pada emitDecoratorMetadata.
@Module({})
export class JobqueueModule {
  /** Modul global berisi pool database, pendengar progres, dan layanan job. */
  static forRoot(konf: Config): DynamicModule {
    return {
      module: JobqueueModule,
      global: true,
      providers: [
        {
          provide: LabConnection,
          useFactory: () =>
            new LabConnection(
              openLab(konf.databaseUrl, { maks: 5, namaAplikasi: "lab-api" }),
            ),
        },
        {
          provide: ProgressListener,
          useFactory: () => new ProgressListener(konf.databaseUrl),
        },
        {
          provide: JobService,
          inject: [LabConnection, ProgressListener],
          useFactory: (koneksi: LabConnection, pendengar: ProgressListener) =>
            new JobService(koneksi.db, Contracts.fromDefault(), pendengar),
        },
      ],
      exports: [JobService, LabConnection],
    };
  }
}
