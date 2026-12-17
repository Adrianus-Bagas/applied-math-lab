import {
  date,
  doublePrecision,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Skema database `lab_data` (L1-DESAIN §3). Semua tabel adalah turunan dari arsip mentah:
// boleh dikosongkan lalu dibangun ulang dengan `lab-data olah-ulang`.

const timestamptz = (nama: string) => timestamp(nama, { withTimezone: true });

/** Kode Kemendagri tanpa titik; '00' = nasional. Koordinat = pusat kota (perkiraan), untuk bobot GSTAR. */
export const wilayah = pgTable("wilayah", {
  kode: text("kode").primaryKey(),
  nama: text("nama").notNull(),
  lintang: doublePrecision("lintang"),
  bujur: doublePrecision("bujur"),
});

export const komoditas = pgTable("komoditas", {
  kode: text("kode").primaryKey(),
  nama: text("nama").notNull(),
  satuan: text("satuan", { enum: ["kg", "liter"] }).notNull(),
});

export const hargaHarian = pgTable(
  "harga_harian",
  {
    sumber: text("sumber").notNull(),
    tanggal: date("tanggal").notNull(),
    wilayahKode: text("wilayah_kode")
      .notNull()
      .references(() => wilayah.kode),
    komoditas: text("komoditas")
      .notNull()
      .references(() => komoditas.kode),
    tingkat: text("tingkat").notNull(),
    /** Rp per satuan; NULL = tidak dilaporkan. Driver mengembalikan string. */
    harga: numeric("harga", { precision: 12, scale: 2 }),
    satuan: text("satuan").notNull(),
    diambilPada: timestamptz("diambil_pada").notNull(),
    arsip: text("arsip").notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.sumber, t.wilayahKode, t.komoditas, t.tingkat, t.tanggal],
    }),
    index("harga_harian_tanggal_idx").on(t.sumber, t.tanggal),
  ],
);

/** Keterangan pos TMA versi terakhir. Ambang siaga dalam cm. */
export const posTma = pgTable(
  "pos_tma",
  {
    sumber: text("sumber").notNull(),
    posId: text("pos_id").notNull(),
    nama: text("nama").notNull(),
    aliran: text("aliran"),
    lintang: doublePrecision("lintang"),
    bujur: doublePrecision("bujur"),
    siaga1Cm: numeric("siaga1_cm", { precision: 7, scale: 1 }),
    siaga2Cm: numeric("siaga2_cm", { precision: 7, scale: 1 }),
    siaga3Cm: numeric("siaga3_cm", { precision: 7, scale: 1 }),
    diambilPada: timestamptz("diambil_pada").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sumber, t.posId] })],
);

export const tma = pgTable(
  "tma",
  {
    sumber: text("sumber").notNull(),
    posId: text("pos_id").notNull(),
    waktu: timestamptz("waktu").notNull(),
    tinggiCm: numeric("tinggi_cm", { precision: 7, scale: 1 }),
    status: text("status"),
    diambilPada: timestamptz("diambil_pada").notNull(),
    arsip: text("arsip").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sumber, t.posId, t.waktu] })],
);

/** Satu baris per berkas arsip yang sudah diolah; dipakai cek-lengkap dan melanjutkan isi-mundur. */
export const pengambilan = pgTable(
  "pengambilan",
  {
    arsip: text("arsip").primaryKey(),
    sumber: text("sumber").notNull(),
    kunci: text("kunci").notNull(),
    diambilPada: timestamptz("diambil_pada").notNull(),
    baris: integer("baris").notNull(),
    ditolak: integer("ditolak").notNull(),
  },
  (t) => [index("pengambilan_sumber_idx").on(t.sumber, t.diambilPada)],
);
