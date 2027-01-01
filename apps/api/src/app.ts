import "reflect-metadata";
import { type DynamicModule, type LogLevel, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { ErrorFilter } from "./error-filter.js";
import { StudyController } from "./study/study.controller.js";
import { HelloController } from "./hello/hello.controller.js";
import { JobqueueModule } from "./jobqueue/jobqueue.module.js";
import { HealthController } from "./health.controller.js";
import type { Config } from "./config.js";
import { KONFIGURASI } from "./token.js";

// Satu aplikasi untuk seluruh Lab; setiap proyek kelak menambah satu modul di sini.
@Module({ controllers: [HelloController] })
class HelloModule {}

@Module({ controllers: [StudyController] })
class StudyModule {}

/** Modul akar; dibuat dinamis supaya konfigurasi bisa disuntikkan dari luar (tes, produksi). */
@Module({})
class AppModule {
  /** Rakit modul akar dengan konfigurasi yang diberikan. */
  static forRoot(konf: Config): DynamicModule {
    return {
      module: AppModule,
      imports: [JobqueueModule.forRoot(konf), HelloModule, StudyModule],
      controllers: [HealthController],
      providers: [{ provide: KONFIGURASI, useValue: konf }],
      exports: [KONFIGURASI],
      global: true,
    };
  }
}

/** Rakit aplikasi tanpa membuka port, supaya tes memakai rakitan yang sama dengan produksi. */
export async function createApp(
  konf: Config,
  logger: LogLevel[] = ["log", "warn", "error"],
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(konf),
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
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  return app;
}
