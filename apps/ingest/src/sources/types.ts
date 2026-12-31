import type { hargaHarian, posTma, tma } from "@lab/db/lab-data";

export interface SourceRequest {
  /** Pengenal permintaan; menjadi bagian nama berkas arsip: huruf kecil, angka, dan '-'. */
  kunci: string;
  url: string;
  /** Konteks yang tidak ada di respons tetapi dibutuhkan parser. */
  param: Record<string, string>;
  /** Isian formulir (tanpa token), hanya untuk sumber ber-`formulir`. */
  isian?: Record<string, string>;
}

/** Halaman formulir yang harus dibuka lebih dulu untuk mendapat cookie dan token. */
export interface FormPage {
  url: string;
  /** Teks yang selalu ada di respons yang benar; tanpanya respons dianggap penolakan. */
  penanda: string;
}

export interface Meta extends SourceRequest {
  sumber: string;
  /** ISO UTC. */
  diambilPada: string;
  sha256: string;
}

type WithoutOrigin<T> = Omit<T, "sumber" | "diambilPada" | "arsip">;

export interface ParseResult {
  harga?: WithoutOrigin<typeof hargaHarian.$inferInsert>[];
  pos?: WithoutOrigin<typeof posTma.$inferInsert>[];
  tma?: WithoutOrigin<typeof tma.$inferInsert>[];
  /** Alasan setiap baris yang gagal validasi. */
  ditolak: string[];
}

export interface DateRange {
  dari: string;
  sampai: string;
}

export interface Source {
  nama: string;
  /** true = bisa diisi mundur dengan rentang tanggal. */
  berentang: boolean;
  /** Jumlah hari (termasuk hari ini) yang diambil bila tidak disebut. */
  hariBawaan: number;
  /** Diisi bila sumber menjawab HTML lewat formulir; tanpa ini sumber dibaca sebagai GET JSON. */
  formulir?: FormPage;
  /** Permintaan HTTP yang dibutuhkan untuk satu rentang tanggal. */
  buildRequests(r: DateRange): SourceRequest[];
  /** Murni: tanpa jaringan, jam, atau database. */
  parse(mentah: Uint8Array, meta: Meta): ParseResult;
}

/** Byte UTF-8 → nilai JSON yang belum divalidasi. */
export const parseJson = (mentah: Uint8Array): unknown =>
  JSON.parse(new TextDecoder().decode(mentah));
