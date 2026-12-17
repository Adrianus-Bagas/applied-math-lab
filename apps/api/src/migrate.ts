#!/usr/bin/env node
// Sekali jalan, sebelum api dan worker mulai (service `migrate` di Compose).
import { migrateLab } from "@lab/db/lab";
import { readConfig } from "./config.js";

await migrateLab(readConfig().databaseUrl);
console.log("migrasi database Lab selesai");
