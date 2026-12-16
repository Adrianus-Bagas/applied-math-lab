import type { hargaHarian, posTma, tma } from "@lab/db/lab-data";

export interface Permintaan {
  /** Pengenal permintaan; menjadi bagian nama berkas arsip: huruf kecil, angka, dan '-'. */
  kunci: string;
  url: string;
  /** Konteks yang tidak ada di respons tetapi dibutuhkan parser. */
  param: Record<string, string>;
}

export interface Meta extends Permintaan {
  sumber: string;
  /** ISO UTC. */
  diambilPada: string;
  sha256: string;
}

type TanpaAsal<T> = Omit<T, "sumber" | "diambilPada" | "arsip">;

export interface HasilUrai {
  harga?: TanpaAsal<typeof hargaHarian.$inferInsert>[];
  pos?: TanpaAsal<typeof posTma.$inferInsert>[];
  tma?: TanpaAsal<typeof tma.$inferInsert>[];
  /** Alasan setiap baris yang gagal validasi. */
  ditolak: string[];
}

export interface Rentang {
  dari: string;
  sampai: string;
}

export interface Sumber {
  nama: string;
  /** true = bisa diisi mundur dengan rentang tanggal. */
  berentang: boolean;
  /** Jumlah hari (termasuk hari ini) yang diambil bila tidak disebut. */
  hariBawaan: number;
  permintaan(r: Rentang): Permintaan[];
  /** Murni: tanpa jaringan, jam, atau database. */
  urai(mentah: Uint8Array, meta: Meta): HasilUrai;
}

export const bacaJson = (mentah: Uint8Array): unknown =>
  JSON.parse(new TextDecoder().decode(mentah));
