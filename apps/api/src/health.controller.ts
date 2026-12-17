import {
  Controller,
  Get,
  Inject,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { sql } from "drizzle-orm";
import { setTimeout as sleep } from "node:timers/promises";
import { LabConnection } from "./jobqueue/connection.js";
import { KONFIGURASI } from "./token.js";
import type { Config } from "./config.js";

/** Rute pemeriksaan kesehatan untuk Docker dan monitor eksternal. */
@Controller()
export class HealthController {
  private readonly log = new Logger("kesehatan");

  constructor(
    @Inject(LabConnection) private readonly koneksi: LabConnection,
    @Inject(KONFIGURASI) private readonly konf: Config,
  ) {}

  /** Proses hidup. Sengaja tanpa database, supaya gangguan DB tidak memicu restart berantai. */
  @Get("healthz")
  live() {
    return { status: "ok", version: this.konf.versi };
  }

  /** Siap melayani: database terjangkau dalam 2 detik. Dipakai monitor eksternal. */
  @Get("readyz")
  async ready() {
    const batas = new AbortController();
    try {
      await Promise.race([
        this.koneksi.db.execute(sql`select 1`),
        sleep(2000, undefined, { signal: batas.signal }).then(() => {
          throw new Error("database tidak menjawab dalam 2 detik");
        }),
      ]);
      return { status: "ready" };
    } catch (galat) {
      this.log.warn(`database tidak siap: ${String(galat)}`);
      throw new ServiceUnavailableException("database tidak siap");
    } finally {
      batas.abort();
    }
  }
}
