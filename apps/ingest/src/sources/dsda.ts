import { z } from "zod";
import { parseJson, type ParseResult, type Source } from "./types.js";

// Posko Banjir Dinas SDA DKI Jakarta: bacaan terakhir setiap pos, tanpa riwayat (L1-DESAIN §7a).
// Tinggi dan ambang siaga dalam milimeter: dibandingkan dengan tabel BPBD yang memakai cm
// (Karet 16 Des 2026 14.00: 3700 di sini, 370 cm di BPBD).
const URL_TMA = "https://poskobanjir.dsdadki.web.id/datatmalaststatus.json";

const Pos = z.object({
  ID_PINTU_AIR: z.number().int(),
  NAMA_PINTU_AIR: z.string().min(1),
  LOKASI: z.string().nullish(),
  LATITUDE: z.coerce.number().min(-11).max(6),
  LONGITUDE: z.coerce.number().min(95).max(141),
  SIAGA1: z.number(),
  SIAGA2: z.number(),
  SIAGA3: z.number(),
  TINGGI_AIR: z.number().min(-20_000).max(50_000),
  TANGGAL: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/),
  STATUS_SIAGA: z.string().nullish(),
});

// DateTime.MinValue milik .NET: cara sumber menulis "pos belum punya bacaan" (pos 178, 28 Des 2026).
const TANPA_BACAAN = "0001-01-01T00:00:00";
// Tanggal yang lebih tua dari ini pasti rusak, dan tahun 0 menggagalkan seluruh transaksi Postgres.
const WAKTU_MIN = Date.parse("2000-01-01T00:00:00+07:00");

/** Milimeter → sentimeter, satu angka desimal. */
const cm = (mm: number) => (mm / 10).toFixed(1);

export const dsda: Source = {
  nama: "dsda",
  berentang: false,
  hariBawaan: 1,
  /** Satu permintaan: endpoint ini selalu memuat semua pos. */
  buildRequests: () => [{ kunci: "tma", url: URL_TMA, param: {} }],

  /**
   * Bacaan terakhir → keterangan pos dan TMA. Pos yang rusak ditolak satu per satu; pos yang belum
   * punya bacaan hanya disimpan keterangannya.
   */
  parse(mentah, meta) {
    const hasil: Required<Omit<ParseResult, "harga">> = {
      pos: [],
      tma: [],
      ditolak: [],
    };
    for (const isi of z.array(z.unknown()).parse(parseJson(mentah))) {
      const p = Pos.safeParse(isi);
      const tanpaBacaan = p.success && p.data.TANGGAL.startsWith(TANPA_BACAAN);
      const waktu = p.success ? new Date(`${p.data.TANGGAL}+07:00`) : null;
      // Jam pos yang melenceng ke masa depan akan merusak urutan deret.
      const batas = Date.parse(meta.diambilPada) + 3_600_000;
      const ms = waktu?.getTime() ?? NaN;
      const waktuSah = tanpaBacaan || (ms >= WAKTU_MIN && ms <= batas);
      if (!p.success || !waktu || !waktuSah) {
        const id = (isi as { ID_PINTU_AIR?: unknown } | null)?.ID_PINTU_AIR;
        const sebab = p.success
          ? `waktu ${p.data.TANGGAL}`
          : p.error.issues.map((i) => i.path.join(".")).join(", ");
        hasil.ditolak.push(`pos ${String(id)}: ${sebab}`);
        continue;
      }
      const d = p.data;
      const posId = String(d.ID_PINTU_AIR);
      hasil.pos.push({
        posId,
        nama: d.NAMA_PINTU_AIR.trim(),
        aliran: d.LOKASI?.trim() ?? null,
        lintang: d.LATITUDE,
        bujur: d.LONGITUDE,
        siaga1Cm: cm(d.SIAGA1),
        siaga2Cm: cm(d.SIAGA2),
        siaga3Cm: cm(d.SIAGA3),
      });
      if (tanpaBacaan) continue;
      hasil.tma.push({
        posId,
        waktu,
        tinggiCm: cm(d.TINGGI_AIR),
        status: d.STATUS_SIAGA?.replace(/^Status\s*:\s*/, "").trim() ?? null,
      });
    }
    return hasil;
  },
};
