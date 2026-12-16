#!/usr/bin/env node
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { bacaArgumen, SalahPakai } from "./cli.js";
import { ModulIngest } from "./modul.js";
import { pesanGalat, Tugas } from "./tugas.js";

// Kode keluar: 0 berhasil, 1 tugas gagal (memicu OnFailure systemd), 2 salah pakai.
try {
  const kerjakan = bacaArgumen(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(ModulIngest, {
    logger: ["log", "warn", "error"],
    abortOnError: false,
  });
  try {
    await kerjakan(app.get(Tugas));
  } finally {
    await app.close();
  }
} catch (galat) {
  console.error(`GAGAL: ${pesanGalat(galat)}`);
  process.exitCode = galat instanceof SalahPakai ? 2 : 1;
}
