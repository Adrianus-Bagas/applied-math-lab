import {
  hargaHarian,
  type LabDataDb,
  pengambilan,
  posTma,
  tma,
} from "@lab/db/lab-data";
import { sql } from "drizzle-orm";
import type { Meta, ParseResult } from "./sources/types.js";

// Postgres membatasi 65.535 parameter per perintah; 1.000 baris × 9 kolom masih jauh di bawahnya.
const UKURAN = 1_000;

/** Pecah baris menjadi potongan berisi paling banyak UKURAN. */
function* chunk<T>(baris: T[]): Generator<T[]> {
  for (let i = 0; i < baris.length; i += UKURAN) {
    yield baris.slice(i, i + UKURAN);
  }
}

/**
 * Simpan satu berkas arsip dalam satu transaksi. Baris lama hanya ditimpa oleh pengambilan yang
 * sama baru atau lebih baru, jadi mengolah ulang arsip lama tidak menghapus revisi.
 */
export async function storeResult(
  db: LabDataDb,
  arsip: string,
  meta: Meta,
  hasil: ParseResult,
): Promise<number> {
  const { harga = [], pos = [], tma: bacaan = [], ditolak } = hasil;
  const asal = { sumber: meta.sumber, diambilPada: new Date(meta.diambilPada) };
  const jumlah = harga.length + bacaan.length;

  await db.transaction(async (tx) => {
    for (const b of chunk(harga)) {
      await tx
        .insert(hargaHarian)
        .values(b.map((x) => ({ ...x, ...asal, arsip })))
        .onConflictDoUpdate({
          target: [
            hargaHarian.sumber,
            hargaHarian.wilayahKode,
            hargaHarian.komoditas,
            hargaHarian.tingkat,
            hargaHarian.tanggal,
          ],
          set: {
            harga: sql`excluded.harga`,
            satuan: sql`excluded.satuan`,
            diambilPada: sql`excluded.diambil_pada`,
            arsip: sql`excluded.arsip`,
          },
          setWhere: sql`${hargaHarian.diambilPada} <= excluded.diambil_pada`,
        });
    }
    for (const b of chunk(pos)) {
      await tx
        .insert(posTma)
        .values(b.map((x) => ({ ...x, ...asal })))
        .onConflictDoUpdate({
          target: [posTma.sumber, posTma.posId],
          set: {
            nama: sql`excluded.nama`,
            aliran: sql`excluded.aliran`,
            lintang: sql`excluded.lintang`,
            bujur: sql`excluded.bujur`,
            siaga1Cm: sql`excluded.siaga1_cm`,
            siaga2Cm: sql`excluded.siaga2_cm`,
            siaga3Cm: sql`excluded.siaga3_cm`,
            diambilPada: sql`excluded.diambil_pada`,
          },
          setWhere: sql`${posTma.diambilPada} <= excluded.diambil_pada`,
        });
    }
    for (const b of chunk(bacaan)) {
      await tx
        .insert(tma)
        .values(b.map((x) => ({ ...x, ...asal, arsip })))
        .onConflictDoUpdate({
          target: [tma.sumber, tma.posId, tma.waktu],
          set: {
            tinggiCm: sql`excluded.tinggi_cm`,
            status: sql`excluded.status`,
            diambilPada: sql`excluded.diambil_pada`,
            arsip: sql`excluded.arsip`,
          },
          setWhere: sql`${tma.diambilPada} <= excluded.diambil_pada`,
        });
    }
    const catatan = { baris: jumlah, ditolak: ditolak.length };
    await tx
      .insert(pengambilan)
      .values({ arsip, kunci: meta.kunci, ...asal, ...catatan })
      .onConflictDoUpdate({ target: pengambilan.arsip, set: catatan });
  });
  return jumlah;
}
