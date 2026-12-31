import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, test } from "vitest";
import {
  FOLDER_MIGRASI,
  komoditas,
  KOMODITAS,
  type LabDataDb,
  seedReferenceData,
  wilayah,
  WILAYAH,
} from "../src/lab-data/index.js";

test("migrasi dan rujukan idempoten", async () => {
  const db = drizzle(new PGlite());
  for (let i = 0; i < 2; i++) {
    await migrate(db, { migrationsFolder: FOLDER_MIGRASI });
    await seedReferenceData(db as unknown as LabDataDb);
  }
  expect(await db.$count(wilayah)).toBe(WILAYAH.length);
  expect(await db.$count(komoditas)).toBe(KOMODITAS.length);
  expect(new Set(KOMODITAS.map((k) => k.nama)).size).toBe(KOMODITAS.length);
});
