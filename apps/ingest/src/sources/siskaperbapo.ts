import { KOMODITAS } from "@lab/db/lab-data";
import { shiftDays } from "../time.js";
import type { ParseResult, Source, SourceRequest } from "./types.js";

// SISKAPERBAPO (Disperindag Jawa Timur): tabel harga konsumen, satu wilayah dan satu tanggal per
// permintaan. Cadangan PIHPS, disimpan sebagai sumber terpisah (SISKAPERBAPO-DESAIN).
const DASAR = "https://siskaperbapo.jatimprov.go.id/harga";
const PENANDA = "NAMA BAHAN POKOK";

/** Kode Kemendagri → pilihan `kabkota` di formulir; kosong = seluruh provinsi. */
const DAERAH: Record<string, string> = {
  "35": "",
  "3509": "jemberkab",
  "3510": "banyuwangikab",
  "3529": "sumenepkab",
  "3571": "kedirikota",
  "3572": "blitarkota",
  "3573": "malangkota",
  "3574": "probolinggokota",
  "3577": "madiunkota",
  "3578": "surabayakota",
};

/**
 * Nama di situs → satuan di situs dan kode komoditas. Kode PIHPS dipakai ulang hanya bila barang
 * dan satuannya sama. Baris yang tidak ada di sini (susu, barang per ekor, …) tetap di arsip.
 */
export const BARANG: Record<string, [satuan: string, kode: string]> = {
  "Beras Premium": ["kg", "beras-premium"],
  "Beras Medium": ["kg", "beras-medium"],
  "Gula Kristal Putih": ["kg", "gula-kristal-putih"],
  "Minyak Goreng Curah": ["kg", "minyak-goreng-curah-kg"],
  "Minyak Goreng Kemasan Premium": ["1 liter", "minyak-goreng-premium"],
  "Minyak Goreng Kemasan Sederhana": ["1 liter", "minyak-goreng-sederhana"],
  "Minyak Goreng MINYAKITA": ["1 liter", "minyakita"],
  "Daging Sapi Paha Belakang": ["kg", "daging-sapi-paha-belakang"],
  "Daging Ayam Ras": ["kg", "daging-ayam-ras"],
  "Telur Ayam Ras": ["kg", "telur-ayam-ras"],
  "Telur Ayam Kampung": ["kg", "telur-ayam-kampung"],
  "Cabe Merah Keriting": ["kg", "cabai-merah-keriting"],
  "Cabe Merah Besar": ["kg", "cabai-merah-besar"],
  "Cabe Rawit Merah": ["kg", "cabai-rawit-merah"],
  "Bawang Merah": ["kg", "bawang-merah"],
  "Jagung Pipilan Kering": ["kg", "jagung-pipilan"],
  Halus: ["kg", "garam-halus"],
  "Terigu Protein Sedang (Kemasan)": ["kg", "terigu-protein-sedang"],
  "Kedelai Impor": ["kg", "kedelai-impor"],
  "Kedelai Lokal": ["kg", "kedelai-lokal"],
  "Bawang Putih Sinco/Honan": ["kg", "bawang-putih-honan"],
  "Ikan Asin Teri": ["kg", "ikan-asin-teri"],
  "KACANG HIJAU": ["kg", "kacang-hijau"],
  "KACANG TANAH": ["kg", "kacang-tanah"],
  "KETELA POHON": ["kg", "ketela-pohon"],
  "KOL/KUBIS": ["kg", "kol"],
  KENTANG: ["kg", "kentang"],
  "Tomat Merah": ["kg", "tomat-merah"],
  WORTEL: ["kg", "wortel"],
  BUNCIS: ["kg", "buncis"],
  "Ikan Bandeng": ["kg", "ikan-bandeng"],
  "Ikan Kembung": ["kg", "ikan-kembung"],
  "Ikan Tuna": ["kg", "ikan-tuna"],
  "Ikan Tongkol": ["kg", "ikan-tongkol"],
  "Ikan Cakalang": ["kg", "ikan-cakalang"],
};

const satuanKode = new Map(KOMODITAS.map((k) => [k.kode, k.satuan]));
const HARGA = /^[1-9]\d{0,2}(\.\d{3})*$/;

/** Tabel HTML → sel yang berisi teks untuk setiap baris. */
function readRows(html: string): string[][] {
  return html
    .split(/<tr\b/i)
    .slice(1)
    .map((b) =>
      `<tr${b}`
        .replace(/<[^>]*>/g, "|")
        .replaceAll("&nbsp;", " ")
        .replaceAll("&amp;", "&")
        .replace(/\s+/g, " ")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean),
    );
}

export const siskaperbapo: Source = {
  nama: "siskaperbapo",
  berentang: true,
  // Hari ini + kemarin: laporan yang terlambat masih terbaca pada pengambilan berikutnya.
  hariBawaan: 2,
  formulir: { url: `${DASAR}/tabel`, penanda: PENANDA },

  /** Satu permintaan per tanggal per wilayah. */
  buildRequests({ dari, sampai }) {
    const daftar: SourceRequest[] = [];
    for (
      let tanggal = dari;
      tanggal <= sampai;
      tanggal = shiftDays(tanggal, 1)
    ) {
      for (const [wilayah, kabkota] of Object.entries(DAERAH)) {
        daftar.push({
          kunci: `konsumen-${wilayah}-${tanggal}`,
          url: `${DASAR}/tabel.nodesign`,
          isian: { tanggal, kabkota, pasar: "" },
          param: { wilayah, tingkat: "konsumen", tanggal },
        });
      }
    }
    return daftar;
  },

  /** Tabel satu hari → satu baris per komoditas; harga 0 berarti tidak dilaporkan. */
  parse(mentah, { param }) {
    const hasil: Required<Pick<ParseResult, "harga" | "ditolak">> = {
      harga: [],
      ditolak: [],
    };
    const { wilayah = "", tingkat = "", tanggal = "" } = param;
    const belum = new Set(Object.keys(BARANG));
    for (const sel of readRows(new TextDecoder().decode(mentah))) {
      // Baris barang: "- Nama", satuan, harga kemarin, harga sekarang, perubahan. Lainnya judul.
      // Barang tanpa kelompok (jagung, kacang, …) diawali nomor urutnya.
      if (/^\d+$/.test(sel[0] ?? "")) sel.shift();
      const nama = /^-\s*(\S.*)$/.exec(sel[0] ?? "")?.[1];
      const barang = nama !== undefined ? BARANG[nama] : undefined;
      if (nama === undefined || !barang) continue;
      const [satuanSitus, kode] = barang;
      const [, satuan = "", , teks = ""] = sel;
      const kosong = teks === "0" || teks === "-";
      if (
        !belum.delete(nama) ||
        satuan.toLowerCase() !== satuanSitus ||
        !(kosong || HARGA.test(teks))
      ) {
        hasil.ditolak.push(`${nama}: "${teks}" per "${satuan}"`);
        continue;
      }
      hasil.harga.push({
        tanggal,
        wilayahKode: wilayah,
        komoditas: kode,
        tingkat,
        harga: kosong ? null : teks.replaceAll(".", ""),
        satuan: satuanKode.get(kode) ?? satuanSitus,
      });
    }
    // Nama yang diganti situs muncul di sini, supaya tidak hilang diam-diam.
    for (const nama of belum) hasil.ditolak.push(`tidak ada di tabel: ${nama}`);
    return hasil;
  },
};
