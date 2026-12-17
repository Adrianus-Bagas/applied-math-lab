import { readFile } from "node:fs/promises";
import pg from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { labJobs, migrateLab, openLab } from "../src/lab/index.js";
import { startTestServer } from "../src/testing/pg.js";

let server: Awaited<ReturnType<typeof startTestServer>>;
beforeAll(async () => {
  server = await startTestServer();
}, 120_000);
afterAll(() => server.stop());

/** Jalankan `f` dengan koneksi yang selalu ditutup. */
async function withClient<T>(url: string, f: (k: pg.Client) => Promise<T>) {
  const klien = new pg.Client({ connectionString: url });
  await klien.connect();
  try {
    return await f(klien);
  } finally {
    await klien.end();
  }
}

/** Semua yang membentuk perilaku tabel, dalam bentuk yang bisa dibandingkan. */
const snapshot = (url: string) =>
  withClient(url, async (k) => {
    const t = `'lab_jobs'::regclass`;
    /** Baris hasil satu kueri katalog. */
    const fetchRows = async (sql: string) =>
      (await k.query(sql)).rows as unknown[];
    return {
      kolom: await fetchRows(
        `select attname, format_type(atttypid, atttypmod) tipe, attnotnull,
                pg_get_expr(adbin, adrelid) bawaan
         from pg_attribute left join pg_attrdef on adrelid = attrelid and adnum = attnum
         where attrelid = ${t} and attnum > 0 order by attnum`,
      ),
      constraint: await fetchRows(
        `select conname, pg_get_constraintdef(oid) def from pg_constraint
         where conrelid = ${t} order by conname`,
      ),
      indeks: await fetchRows(
        `select indexdef from pg_indexes where tablename = 'lab_jobs' order by 1`,
      ),
      trigger: await fetchRows(
        `select pg_get_triggerdef(oid) def from pg_trigger
         where tgrelid = ${t} and not tgisinternal order by 1`,
      ),
    };
  });

test("baseline di database kosong = skema goose produksi", async () => {
  const goose = await readFile(
    new URL("./fixtures/goose-lab-jobs.sql", import.meta.url),
    "utf8",
  );
  const produksi = await server.createDatabase();
  await withClient(produksi, (k) => k.query(goose));
  const baru = await server.createDatabase();
  await migrateLab(baru);
  expect(await snapshot(baru)).toEqual(await snapshot(produksi));

  // Di database produksi, baseline tidak mengubah skema dan tidak menyentuh isinya.
  await withClient(produksi, (k) =>
    k.query(
      `insert into lab_jobs (kind, schema_version, payload) values ('lama', 1, '{"n":1}')`,
    ),
  );
  const sebelum = await snapshot(produksi);
  await migrateLab(produksi);
  expect(await snapshot(produksi)).toEqual(sebelum);
  const { db, close } = openLab(produksi, { maks: 1 });
  try {
    const baris = await db.select().from(labJobs);
    expect(baris).toMatchObject([
      { kind: "lama", payload: { n: 1 }, status: "queued", attempts: 0 },
    ]);
  } finally {
    await close();
  }
});

test("migrasi aman dijalankan bersamaan", async () => {
  const url = await server.createDatabase();
  await Promise.all([migrateLab(url), migrateLab(url), migrateLab(url)]);
  const n = await withClient(url, (k) =>
    k.query(`select count(*)::int n from drizzle.__drizzle_migrations`),
  );
  expect(n.rows).toEqual([{ n: 1 }]);
});
