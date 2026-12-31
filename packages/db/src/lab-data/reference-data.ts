import type { komoditas, wilayah } from "./schema.js";

// Tabel rujukan ditulis di kode supaya ikut ter-review dan sama di setiap lingkungan.

export const WILAYAH: (typeof wilayah.$inferInsert)[] = [
  { kode: "00", nama: "Nasional" },
  { kode: "35", nama: "Jawa Timur" },
  { kode: "3509", nama: "Kab. Jember", lintang: -8.172, bujur: 113.7 },
  { kode: "3510", nama: "Kab. Banyuwangi", lintang: -8.219, bujur: 114.369 },
  { kode: "3529", nama: "Kab. Sumenep", lintang: -7.005, bujur: 113.859 },
  { kode: "3571", nama: "Kota Kediri", lintang: -7.848, bujur: 112.018 },
  { kode: "3572", nama: "Kota Blitar", lintang: -8.098, bujur: 112.168 },
  { kode: "3573", nama: "Kota Malang", lintang: -7.967, bujur: 112.633 },
  { kode: "3574", nama: "Kota Probolinggo", lintang: -7.754, bujur: 113.216 },
  { kode: "3577", nama: "Kota Madiun", lintang: -7.63, bujur: 111.524 },
  { kode: "3578", nama: "Kota Surabaya", lintang: -7.257, bujur: 112.752 },
];

/** Satuan 21 komoditas pertama menurut FAQ PIHPS: semua per kg, kecuali minyak goreng per liter. */
export const KOMODITAS: (typeof komoditas.$inferInsert)[] = [
  { kode: "beras-bawah-1", nama: "Beras Kualitas Bawah I", satuan: "kg" },
  { kode: "beras-bawah-2", nama: "Beras Kualitas Bawah II", satuan: "kg" },
  { kode: "beras-medium-1", nama: "Beras Kualitas Medium I", satuan: "kg" },
  { kode: "beras-medium-2", nama: "Beras Kualitas Medium II", satuan: "kg" },
  { kode: "beras-super-1", nama: "Beras Kualitas Super I", satuan: "kg" },
  { kode: "beras-super-2", nama: "Beras Kualitas Super II", satuan: "kg" },
  { kode: "daging-ayam-ras", nama: "Daging Ayam Ras Segar", satuan: "kg" },
  { kode: "daging-sapi-1", nama: "Daging Sapi Kualitas 1", satuan: "kg" },
  { kode: "daging-sapi-2", nama: "Daging Sapi Kualitas 2", satuan: "kg" },
  { kode: "telur-ayam-ras", nama: "Telur Ayam Ras Segar", satuan: "kg" },
  { kode: "bawang-merah", nama: "Bawang Merah Ukuran Sedang", satuan: "kg" },
  { kode: "bawang-putih", nama: "Bawang Putih Ukuran Sedang", satuan: "kg" },
  { kode: "cabai-merah-besar", nama: "Cabai Merah Besar", satuan: "kg" },
  { kode: "cabai-merah-keriting", nama: "Cabai Merah Keriting", satuan: "kg" },
  { kode: "cabai-rawit-hijau", nama: "Cabai Rawit Hijau", satuan: "kg" },
  { kode: "cabai-rawit-merah", nama: "Cabai Rawit Merah", satuan: "kg" },
  { kode: "minyak-goreng-curah", nama: "Minyak Goreng Curah", satuan: "liter" },
  {
    kode: "minyak-goreng-kemasan-1",
    nama: "Minyak Goreng Kemasan Bermerk 1",
    satuan: "liter",
  },
  {
    kode: "minyak-goreng-kemasan-2",
    nama: "Minyak Goreng Kemasan Bermerk 2",
    satuan: "liter",
  },
  { kode: "gula-premium", nama: "Gula Pasir Kualitas Premium", satuan: "kg" },
  { kode: "gula-lokal", nama: "Gula Pasir Lokal", satuan: "kg" },

  // SISKAPERBAPO: barang yang mutu atau satuannya berbeda dari PIHPS, jadi kodenya sendiri.
  { kode: "beras-premium", nama: "Beras Premium", satuan: "kg" },
  { kode: "beras-medium", nama: "Beras Medium", satuan: "kg" },
  { kode: "gula-kristal-putih", nama: "Gula Kristal Putih", satuan: "kg" },
  {
    kode: "minyak-goreng-curah-kg",
    nama: "Minyak Goreng Curah (per kg)",
    satuan: "kg",
  },
  {
    kode: "minyak-goreng-premium",
    nama: "Minyak Goreng Kemasan Premium",
    satuan: "liter",
  },
  {
    kode: "minyak-goreng-sederhana",
    nama: "Minyak Goreng Kemasan Sederhana",
    satuan: "liter",
  },
  { kode: "minyakita", nama: "Minyak Goreng MINYAKITA", satuan: "liter" },
  {
    kode: "daging-sapi-paha-belakang",
    nama: "Daging Sapi Paha Belakang",
    satuan: "kg",
  },
  { kode: "telur-ayam-kampung", nama: "Telur Ayam Kampung", satuan: "kg" },
];
