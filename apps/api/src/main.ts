#!/usr/bin/env node
import { Logger } from "@nestjs/common";
import { buatAplikasi } from "./aplikasi.js";
import { bacaKonfigurasi } from "./konfigurasi.js";

// `versi`: dipakai smoke test CI. Semua modul sudah dimuat saat sampai di sini.
if (process.argv[2] === "versi") {
  console.log(process.env.LAB_VERSION ?? "dev");
} else {
  const konf = bacaKonfigurasi();
  const app = await buatAplikasi(konf);
  await app.listen(konf.port, "0.0.0.0");
  new Logger("api").log(`mendengarkan di :${konf.port}, versi ${konf.versi}`);
}
