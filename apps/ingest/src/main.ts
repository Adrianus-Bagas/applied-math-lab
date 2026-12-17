#!/usr/bin/env node
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { parseArguments, UsageError } from "./cli.js";
import { IngestModule } from "./ingest.module.js";
import { errorMessage, Tasks } from "./tasks.js";

// Kode keluar: 0 berhasil, 1 tugas gagal (memicu OnFailure systemd), 2 salah pakai.
try {
  const runCommand = parseArguments(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(IngestModule, {
    logger: ["log", "warn", "error"],
    abortOnError: false,
  });
  try {
    await runCommand(app.get(Tasks));
  } finally {
    await app.close();
  }
} catch (galat) {
  console.error(`GAGAL: ${errorMessage(galat)}`);
  process.exitCode = galat instanceof UsageError ? 2 : 1;
}
