import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";
import { KOMODITAS, WILAYAH } from "./reference-data.js";
import { komoditas, wilayah } from "./schema.js";

/** Tipe umum: sama untuk node-postgres (produksi) dan PGlite (tes). */
export type LabDataDb = PgDatabase<PgQueryResultHKT, Record<string, never>>;

export const FOLDER_MIGRASI = fileURLToPath(
  new URL("../../migrations/lab-data", import.meta.url),
);

// Angka sembarang tetapi tetap: dua tugas yang mulai bersamaan bergiliran migrasi.
const KUNCI_MIGRASI = 20261216;

/** Isi atau perbarui tabel wilayah dan komoditas dari kode; aman diulang. */
export async function seedReferenceData(db: LabDataDb): Promise<void> {
  await db
    .insert(wilayah)
    .values(WILAYAH)
    .onConflictDoUpdate({
      target: wilayah.kode,
      set: {
        nama: sql`excluded.nama`,
        lintang: sql`excluded.lintang`,
        bujur: sql`excluded.bujur`,
      },
    });
  await db
    .insert(komoditas)
    .values(KOMODITAS)
    .onConflictDoUpdate({
      target: komoditas.kode,
      set: { nama: sql`excluded.nama`, satuan: sql`excluded.satuan` },
    });
}

/** Buka koneksi, terapkan migrasi yang belum ada, dan isi tabel rujukan. */
export async function openLabData(
  url: string,
): Promise<{ db: LabDataDb; close: () => Promise<void> }> {
  // Satu koneksi: tugas berjalan berurutan, dan advisory lock terikat pada koneksinya.
  const pool = new pg.Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: 10_000,
  });
  try {
    const db = drizzle(pool);
    await db.execute(sql`select pg_advisory_lock(${KUNCI_MIGRASI})`);
    try {
      await migrate(db, { migrationsFolder: FOLDER_MIGRASI });
      await seedReferenceData(db as unknown as LabDataDb);
    } finally {
      await db.execute(sql`select pg_advisory_unlock(${KUNCI_MIGRASI})`);
    }
    return {
      db: db as unknown as LabDataDb,
      close: () => pool.end(),
    };
  } catch (galat) {
    await pool.end();
    throw galat;
  }
}
