import { readFile } from "node:fs/promises";
import pg from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { bukaLab, labJobs, migrasiLab } from "../src/lab/index.js";
import { serverUji } from "../src/uji/pg.js";

let server: Awaited<ReturnType<typeof serverUji>>;
beforeAll(async () => {
  server = await serverUji();
}, 120_000);
afterAll(() => server.berhenti());

async function denganKlien<T>(url: string, f: (k: pg.Client) => Promise<T>) {
  const klien = new pg.Client({ connectionString: url });
  await klien.connect();
  try {
    return await f(klien);
  } finally {
    await klien.end();
  }
}

/** Semua yang membentuk perilaku tabel, dalam bentuk yang bisa dibandingkan. */
const potret = (url: string) =>
  denganKlien(url, async (k) => {
    const t = `'lab_jobs'::regclass`;
    const ambil = async (sql: string) => (await k.query(sql)).rows as unknown[];
    return {
      kolom: await ambil(
        `select attname, format_type(atttypid, atttypmod) tipe, attnotnull,
                pg_get_expr(adbin, adrelid) bawaan
         from pg_attribute left join pg_attrdef on adrelid = attrelid and adnum = attnum
         where attrelid = ${t} and attnum > 0 order by attnum`,
      ),
      constraint: await ambil(
        `select conname, pg_get_constraintdef(oid) def from pg_constraint
         where conrelid = ${t} order by conname`,
      ),
      indeks: await ambil(
        `select indexdef from pg_indexes where tablename = 'lab_jobs' order by 1`,
      ),
      trigger: await ambil(
        `select pg_get_triggerdef(oid) def from pg_trigger
         where tgrelid = ${t} and not tgisinternal order by 1`,
      ),
    };
  });

test("baseline di database kosong = skema goose produksi", async () => {
  const goose = await readFile(
    new URL("./contoh/goose-lab-jobs.sql", import.meta.url),
    "utf8",
  );
  const produksi = await server.databaseBaru();
  await denganKlien(produksi, (k) => k.query(goose));
  const baru = await server.databaseBaru();
  await migrasiLab(baru);
  expect(await potret(baru)).toEqual(await potret(produksi));

  // Di database produksi, baseline tidak mengubah skema dan tidak menyentuh isinya.
  await denganKlien(produksi, (k) =>
    k.query(
      `insert into lab_jobs (kind, schema_version, payload) values ('lama', 1, '{"n":1}')`,
    ),
  );
  const sebelum = await potret(produksi);
  await migrasiLab(produksi);
  expect(await potret(produksi)).toEqual(sebelum);
  const { db, tutup } = bukaLab(produksi, { maks: 1 });
  try {
    const baris = await db.select().from(labJobs);
    expect(baris).toMatchObject([
      { kind: "lama", payload: { n: 1 }, status: "queued", attempts: 0 },
    ]);
  } finally {
    await tutup();
  }
});

test("migrasi aman dijalankan bersamaan", async () => {
  const url = await server.databaseBaru();
  await Promise.all([migrasiLab(url), migrasiLab(url), migrasiLab(url)]);
  const n = await denganKlien(url, (k) =>
    k.query(`select count(*)::int n from drizzle.__drizzle_migrations`),
  );
  expect(n.rows).toEqual([{ n: 1 }]);
});
