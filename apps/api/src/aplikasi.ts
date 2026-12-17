import "reflect-metadata";
import { type DynamicModule, type LogLevel, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { SaringanGalat } from "./galat.js";
import { HelloController } from "./hello/hello.controller.js";
import { JobqueueModule } from "./jobqueue/jobqueue.module.js";
import { KesehatanController } from "./kesehatan.controller.js";
import type { Konfigurasi } from "./konfigurasi.js";
import { KONFIGURASI } from "./token.js";

// Satu aplikasi untuk seluruh Lab; setiap proyek kelak menambah satu modul di sini.
@Module({ controllers: [HelloController] })
class HelloModule {}

@Module({})
class AplikasiModule {
  static untuk(konf: Konfigurasi): DynamicModule {
    return {
      module: AplikasiModule,
      imports: [JobqueueModule.untuk(konf), HelloModule],
      controllers: [KesehatanController],
      providers: [{ provide: KONFIGURASI, useValue: konf }],
    };
  }
}

/** Rakit aplikasi tanpa membuka port, supaya tes memakai rakitan yang sama dengan produksi. */
export async function buatAplikasi(
  konf: Konfigurasi,
  logger: LogLevel[] = ["log", "warn", "error"],
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AplikasiModule.untuk(konf),
    { bodyParser: false, abortOnError: false, logger },
  );
  app.disable("x-powered-by");
  // strict: false → nilai JSON selain objek diterima di sini, lalu ditolak skema dengan 422.
  app.useBodyParser("json", { limit: "64kb", strict: false });
  app.enableCors({
    origin: konf.asalWeb,
    methods: ["GET", "POST"],
    exposedHeaders: ["Location"],
    maxAge: 600,
  });
  app.useGlobalFilters(new SaringanGalat());
  app.enableShutdownHooks();
  return app;
}
