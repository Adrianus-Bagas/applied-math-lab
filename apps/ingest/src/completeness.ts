import {
  hargaHarian,
  type LabDataDb,
  pengambilan,
  tma,
} from "@lab/db/lab-data";
import {
  and,
  asc,
  count,
  eq,
  gte,
  isNotNull,
  max,
  min,
  sum,
} from "drizzle-orm";
import { WILAYAH_PIHPS } from "./sources/pihps.js";
import { isWeekday, previousWorkday, toWibDate } from "./time.js";

const JAM = 3_600_000;
const BOLONG_MAKS = 3 * JAM;

/** Jeda terpanjang antara titik-titik waktu yang berurutan (ms). */
export function longestGap(titik: number[]): number {
  return titik.reduce(
    (m, t, i) => (i === 0 ? 0 : Math.max(m, t - (titik[i - 1] ?? t))),
    0,
  );
}

/**
 * Cek kelengkapan harian. Menangkap yang tidak terlihat oleh OnFailure: timer yang tidak pernah
 * jalan, sumber yang membeku, dan baris yang ditolak parser. Daftar kosong = lengkap.
 */
export async function checkCompleteness(
  db: LabDataDb,
  kini: Date,
): Promise<string[]> {
  const masalah: string[] = [];
  const hariIni = toWibDate(kini);
  const sejak = new Date(kini.getTime() - 24 * JAM);

  // Yang dicek hari kerja SEBELUMNYA: data hari yang sama wajar belum lengkap sampai malam. Hari
  // libur dilompati: isinya hanya salinan harga hari kerja terakhir, atau kosong di sebagian kota.
  if (isWeekday(hariIni)) {
    const tanggal = previousWorkday(hariIni);
    const ada = await db
      .select({ wilayah: hargaHarian.wilayahKode })
      .from(hargaHarian)
      .where(
        and(
          eq(hargaHarian.sumber, "pihps"),
          eq(hargaHarian.tanggal, tanggal),
          isNotNull(hargaHarian.harga),
        ),
      )
      .groupBy(hargaHarian.wilayahKode);
    const punya = new Set(ada.map((a) => a.wilayah));
    const kurang = WILAYAH_PIHPS.filter((w) => !punya.has(w));
    if (kurang.length > 0) {
      masalah.push(
        `PIHPS ${tanggal} kosong untuk wilayah ${kurang.join(", ")}`,
      );
    }
  }

  const [awal] = await db
    .select({ t: min(pengambilan.diambilPada) })
    .from(pengambilan)
    .where(eq(pengambilan.sumber, "dsda"));
  if (!awal?.t) {
    masalah.push("TMA DSDA belum pernah diambil");
  } else {
    const ambil = await db
      .select({ t: pengambilan.diambilPada })
      .from(pengambilan)
      .where(
        and(
          eq(pengambilan.sumber, "dsda"),
          gte(pengambilan.diambilPada, sejak),
        ),
      )
      .orderBy(asc(pengambilan.diambilPada));
    const jeda = longestGap([
      Math.max(sejak.getTime(), awal.t.getTime()),
      ...ambil.map((a) => a.t.getTime()),
      kini.getTime(),
    ]);
    if (jeda > BOLONG_MAKS) {
      masalah.push(`TMA DSDA bolong ${(jeda / JAM).toFixed(1)} jam`);
    }
    const [baru] = await db
      .select({ t: max(tma.waktu) })
      .from(tma)
      .where(eq(tma.sumber, "dsda"));
    if (!baru?.t || kini.getTime() - baru.t.getTime() > BOLONG_MAKS) {
      masalah.push(
        `TMA DSDA membeku: bacaan terbaru ${baru?.t?.toISOString() ?? "tidak ada"}`,
      );
    }
  }

  const tolak = await db
    .select({
      sumber: pengambilan.sumber,
      n: sum(pengambilan.ditolak).mapWith(Number),
      berkas: count(),
    })
    .from(pengambilan)
    .where(gte(pengambilan.diambilPada, sejak))
    .groupBy(pengambilan.sumber);
  for (const t of tolak) {
    if (t.n > 0) {
      masalah.push(
        `${t.sumber}: ${t.n} baris ditolak parser dalam ${t.berkas} berkas 24 jam terakhir`,
      );
    }
  }
  return masalah;
}
