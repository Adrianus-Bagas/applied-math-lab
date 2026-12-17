import {
  Controller,
  Get,
  Inject,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { sql } from "drizzle-orm";
import { setTimeout as tidur } from "node:timers/promises";
import { KoneksiLab } from "./jobqueue/koneksi.js";
import { KONFIGURASI } from "./token.js";
import type { Konfigurasi } from "./konfigurasi.js";

@Controller()
export class KesehatanController {
  private readonly log = new Logger("kesehatan");

  constructor(
    @Inject(KoneksiLab) private readonly koneksi: KoneksiLab,
    @Inject(KONFIGURASI) private readonly konf: Konfigurasi,
  ) {}

  /** Proses hidup. Sengaja tanpa database, supaya gangguan DB tidak memicu restart berantai. */
  @Get("healthz")
  hidup() {
    return { status: "ok", version: this.konf.versi };
  }

  /** Siap melayani: database terjangkau dalam 2 detik. Dipakai monitor eksternal. */
  @Get("readyz")
  async siap() {
    const batas = new AbortController();
    try {
      await Promise.race([
        this.koneksi.db.execute(sql`select 1`),
        tidur(2000, undefined, { signal: batas.signal }).then(() => {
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
