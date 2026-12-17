import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

export type LabDb = NodePgDatabase;

export const FOLDER_MIGRASI_LAB = fileURLToPath(
  new URL("../../migrations/lab", import.meta.url),
);

const KUNCI_MIGRASI = 20261217;

/** Buka pool koneksi tanpa menyentuh skema; migrasi adalah langkah terpisah. */
export function bukaLab(
  url: string,
  opsi: { maks: number; namaAplikasi?: string },
): { db: LabDb; pool: pg.Pool; tutup: () => Promise<void> } {
  const pool = new pg.Pool({
    connectionString: url,
    max: opsi.maks,
    connectionTimeoutMillis: 10_000,
    application_name: opsi.namaAplikasi,
  });
  // Tanpa pendengar ini, koneksi diam yang putus menjatuhkan seluruh proses Node.
  // Kueri berikutnya tetap melaporkan galatnya sendiri.
  pool.on("error", () => undefined);
  return { db: drizzle(pool), pool, tutup: () => pool.end() };
}

/** Terapkan migrasi yang belum ada. Aman dijalankan ulang dan bersamaan. */
export async function migrasiLab(url: string): Promise<void> {
  // Satu koneksi, karena advisory lock terikat pada koneksinya.
  const { db, tutup } = bukaLab(url, { maks: 1, namaAplikasi: "lab-migrasi" });
  try {
    await db.execute(sql`select pg_advisory_lock(${KUNCI_MIGRASI})`);
    await migrate(db, { migrationsFolder: FOLDER_MIGRASI_LAB });
  } finally {
    await tutup(); // menutup koneksi sekaligus melepas advisory lock
  }
}
