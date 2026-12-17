#!/usr/bin/env node
import "reflect-metadata";
import { bukaLab } from "@lab/db/lab";
import { Kontrak } from "@lab/jobqueue";
import { Logger, Module, type OnApplicationShutdown } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { PEKERJAAN } from "./pekerjaan/index.js";
import { Pekerja } from "./pekerja.js";

class KoneksiLab implements OnApplicationShutdown {
  readonly buka = bukaLab(wajib("DATABASE_URL"), {
    maks: 2,
    namaAplikasi: "lab-worker",
  });
  onApplicationShutdown = () => this.buka.tutup();
}

function wajib(nama: string): string {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`variabel lingkungan ${nama} wajib diisi`);
  return nilai;
}

@Module({
  providers: [
    { provide: KoneksiLab, useFactory: () => new KoneksiLab() },
    {
      provide: Pekerja,
      inject: [KoneksiLab],
      useFactory: (koneksi: KoneksiLab) =>
        new Pekerja(
          {
            databaseUrl: wajib("DATABASE_URL"),
            kinds: Object.keys(PEKERJAAN),
            berkasThread: new URL("./komputasi.js", import.meta.url),
          },
          koneksi.buka.db,
          Kontrak.bawaan(),
          new Logger("worker"),
        ),
    },
  ],
})
class ModulWorker {}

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
    const app = await NestFactory.createApplicationContext(ModulWorker, {
      logger: ["log", "warn", "error"],
      abortOnError: false,
    });
    try {
      await app.get(Pekerja).jalan(henti.signal);
    } finally {
      await app.close();
    }
  } catch (galat) {
    log.error(galat);
    process.exit(1); // crash-only: Docker menyalakan ulang, reaper mengambil alih job
  }
}
