import { KOMODITAS } from "@lab/db/lab-data";
import { z } from "zod";
import { parseJson, type ParseResult, type Source } from "./types.js";

// PIHPS Nasional (Bank Indonesia): JSON internal tabel "Berdasarkan Daerah" (L1-DESAIN §7a).
const DASAR =
  "https://www.bi.go.id/hargapangan/WebSite/TabelHarga/GetGridDataDaerah";

/** Kode Kemendagri → (province_id, regency_id) milik PIHPS. */
const DAERAH: Record<string, [provinsi: string, kota: string]> = {
  "00": ["", ""],
  "35": ["16", ""],
  "3578": ["16", "42"],
  "3573": ["16", "43"],
  "3571": ["16", "44"],
  "3509": ["16", "45"],
  "3510": ["16", "46"],
  "3577": ["16", "47"],
  "3574": ["16", "48"],
  "3529": ["16", "49"],
  "3572": ["16", "135"],
};
export const WILAYAH_PIHPS = Object.keys(DAERAH);

const perNama = new Map(KOMODITAS.map((k) => [k.nama, k]));
const Respons = z.object({
  data: z.array(
    z
      .object({ name: z.string(), level: z.number() })
      .catchall(z.union([z.string(), z.number(), z.null()])),
  ),
});
const KOLOM_TANGGAL = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const HARGA = /^[1-9]\d{0,2}(,\d{3})*$/;

export const pihps: Source = {
  nama: "pihps",
  berentang: true,
  // Sebagian kota baru melapor setelah pengambilan sore (16 Des 2026: 5 dari 9 kota Jatim), dan
  // rata-rata provinsi ikut berubah. 4 hari: pengambilan Senin masih menjangkau Jumat.
  hariBawaan: 4,

  /** Satu permintaan per wilayah untuk seluruh rentang tanggal. */
  buildRequests({ dari, sampai }) {
    return Object.entries(DAERAH).map(([wilayah, [provinsi, kota]]) => ({
      kunci: `konsumen-${wilayah}-${dari}-${sampai}`,
      url: `${DASAR}?${new URLSearchParams({
        price_type_id: "1", // 1 = pasar tradisional
        comcat_id: "",
        province_id: provinsi,
        regency_id: kota,
        showKota: String(kota !== ""),
        showPasar: "false",
        tipe_laporan: "1", // 1 = harian
        start_date: dari,
        end_date: sampai,
      })}`,
      param: { wilayah, tingkat: "konsumen-tradisional", dari, sampai },
    }));
  },

  /** Tabel harga (satu kolom per tanggal) → satu baris per komoditas per tanggal. */
  parse(mentah, { param }) {
    const hasil: Required<Pick<ParseResult, "harga" | "ditolak">> = {
      harga: [],
      ditolak: [],
    };
    const { wilayah = "", tingkat = "", dari = "", sampai = "" } = param;
    for (const baris of Respons.parse(parseJson(mentah)).data) {
      if (baris.level !== 2) continue; // level 1 = rata-rata kelompok, bisa dihitung ulang
      const nama = baris.name.trim();
      const k = perNama.get(nama);
      if (!k) {
        hasil.ditolak.push(`komoditas tidak dikenal: ${nama}`);
        continue;
      }
      for (const [kolom, nilai] of Object.entries(baris)) {
        const cocok = KOLOM_TANGGAL.exec(kolom);
        if (!cocok) continue;
        const tanggal = `${cocok[3]}-${cocok[2]}-${cocok[1]}`;
        const teks = String(nilai ?? "").trim();
        const kosong = teks === "" || teks === "-";
        if (
          tanggal < dari ||
          tanggal > sampai ||
          !(kosong || HARGA.test(teks))
        ) {
          hasil.ditolak.push(`${nama} ${kolom}: "${teks}"`);
          continue;
        }
        hasil.harga.push({
          tanggal,
          wilayahKode: wilayah,
          komoditas: k.kode,
          tingkat,
          harga: kosong ? null : teks.replaceAll(",", ""),
          satuan: k.satuan,
        });
      }
    }
    return hasil;
  },
};
