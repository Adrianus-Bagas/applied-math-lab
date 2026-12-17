import { randomUUID } from "node:crypto";
import pg from "pg";

// Hanya untuk tes. Klaim konkuren (SKIP LOCKED) dan LISTEN/NOTIFY butuh beberapa koneksi ke
// PostgreSQL sungguhan, jadi PGlite tidak cukup di sini.

/**
 * Server PostgreSQL 18 untuk satu berkas tes: LAB_TES_PG_URL bila diset (server yang sudah
 * jalan, perlu hak CREATE DATABASE), selain itu container sekali pakai.
 */
export async function startTestServer(): Promise<{
  /** Database kosong baru; mengembalikan URL-nya. */
  createDatabase: () => Promise<string>;
  /** Hapus database yang dibuat, lalu hentikan container bila ada. */
  stop: () => Promise<void>;
}> {
  let admin = process.env.LAB_TES_PG_URL;
  /** Hentikan container; kosong bila memakai server yang sudah jalan. */
  let stop = async () => {};
  if (!admin) {
    const { PostgreSqlContainer } = await import("@testcontainers/postgresql");
    const container = await new PostgreSqlContainer("postgres:18").start();
    admin = container.getConnectionUri();
    stop = async () => void (await container.stop());
  }
  const alamat = admin;
  const dibuat: string[] = [];
  /** Jalankan satu perintah SQL di server lewat koneksi tersendiri. */
  const execute = async (sql: string) => {
    const klien = new pg.Client({ connectionString: alamat });
    await klien.connect();
    try {
      await klien.query(sql);
    } finally {
      await klien.end();
    }
  };
  return {
    createDatabase: async () => {
      const nama = `uji_${randomUUID().replaceAll("-", "")}`;
      await execute(`create database ${nama}`);
      dibuat.push(nama);
      const url = new URL(alamat);
      url.pathname = `/${nama}`;
      return url.href;
    },
    stop: async () => {
      for (const nama of dibuat) {
        await execute(`drop database if exists ${nama} with (force)`);
      }
      await stop();
    },
  };
}
