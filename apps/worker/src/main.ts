#!/usr/bin/env node
import "reflect-metadata";
import { openLab } from "@lab/db/lab";
import { Contracts } from "@lab/jobqueue";
import { Logger, Module, type OnApplicationShutdown } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { PEKERJAAN } from "./jobs/index.js";
import { Worker } from "./worker.js";

/** Pool database worker; ditutup saat aplikasi berhenti. */
class LabConnection implements OnApplicationShutdown {
  readonly buka = openLab(requireEnv("DATABASE_URL"), {
    maks: 2,
    namaAplikasi: "lab-worker",
  });
  /** Dipanggil Nest saat aplikasi berhenti. */
  onApplicationShutdown = () => this.buka.close();
}

/** Nilai variabel lingkungan; melempar bila kosong. */
function requireEnv(nama: string): string {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`variabel lingkungan ${nama} wajib diisi`);
  return nilai;
}

/** Rakitan worker: pool database dan pengendali job. */
@Module({
  providers: [
    { provide: LabConnection, useFactory: () => new LabConnection() },
    {
      provide: Worker,
      inject: [LabConnection],
      useFactory: (koneksi: LabConnection) =>
        new Worker(
          {
            databaseUrl: requireEnv("DATABASE_URL"),
            kinds: Object.keys(PEKERJAAN),
            berkasThread: new URL("./compute.js", import.meta.url),
          },
          koneksi.buka.db,
          Contracts.fromDefault(),
          new Logger("worker"),
        ),
    },
  ],
})
class WorkerModule {}

// `versi`: dipakai smoke test CI. Semua modul sudah dimuat saat sampai di sini.
if (process.argv[2] === "versi") {
  console.log(process.env.LAB_VERSION ?? "dev");
} else {
  const log = new Logger("worker");
  const henti = new AbortController();
  for (const sinyal of ["SIGTERM", "SIGINT"] as const) {
    process.once(sinyal, () => {
      log.log(`${sinyal} diterima, berhenti setelah job berjalan selesai`);
      henti.abort();
    });
  }
  try {
    const app = await NestFactory.createApplicationContext(WorkerModule, {
      logger: ["log", "warn", "error"],
      abortOnError: false,
    });
    try {
      await app.get(Worker).run(henti.signal);
    } finally {
      await app.close();
    }
  } catch (galat) {
    log.error(galat);
    process.exit(1); // crash-only: Docker menyalakan ulang, reaper mengambil alih job
  }
}
