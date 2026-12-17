#!/usr/bin/env node
// Sekali jalan, sebelum api dan worker mulai (service `migrate` di Compose).
import { migrasiLab } from "@lab/db/lab";
import { bacaKonfigurasi } from "./konfigurasi.js";

await migrasiLab(bacaKonfigurasi().databaseUrl);
console.log("migrasi database Lab selesai");
