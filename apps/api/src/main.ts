#!/usr/bin/env node
import { Logger } from "@nestjs/common";
import { createApp } from "./app.js";
import { readConfig } from "./config.js";

// `versi`: dipakai smoke test CI. Semua modul sudah dimuat saat sampai di sini.
if (process.argv[2] === "versi") {
  console.log(process.env.LAB_VERSION ?? "dev");
} else {
  const konf = readConfig();
  const app = await createApp(konf);
  await app.listen(konf.port, "0.0.0.0");
  new Logger("api").log(`mendengarkan di :${konf.port}, versi ${konf.versi}`);
}
