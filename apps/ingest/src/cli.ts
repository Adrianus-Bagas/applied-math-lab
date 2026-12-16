import type { Tugas } from "./tugas.js";
import { tanggalSah } from "./waktu.js";

export const BANTUAN = `pemakaian: lab-data <perintah>
  ambil <sumber> [hari]                 ambil data terbaru (bawaan: pihps 4 hari, lainnya 1)
  isi-mundur <sumber> <dari> <sampai>   isi riwayat; aman diulang bila terputus
  olah-ulang <sumber> <dari> <sampai>   arsip → tabel tanpa jaringan (rentang = tanggal ambil)
  cek-lengkap                           gagal (kode 1) bila ada data yang bolong
sumber: pihps | dsda | petabencana; tanggal: YYYY-MM-DD (WIB)`;

export class SalahPakai extends Error {}

/** Terjemahkan argumen menjadi pekerjaan; salah pakai ketahuan sebelum apa pun dijalankan. */
export function bacaArgumen(argv: string[]): (t: Tugas) => Promise<void> {
  const [perintah, sumber, a, b] = argv;
  const harusJumlah = (min: number, maks = min) => {
    if (argv.length < min || argv.length > maks) throw new SalahPakai(BANTUAN);
  };
  const rentang = () => {
    harusJumlah(4);
    if (!a || !b || !tanggalSah(a) || !tanggalSah(b) || a > b) {
      throw new SalahPakai(`rentang tidak sah: ${a} ${b}\n${BANTUAN}`);
    }
    return { dari: a, sampai: b };
  };
  switch (perintah) {
    case "ambil": {
      harusJumlah(2, 3);
      if (a === undefined) return (t) => t.ambilTerbaru(sumber!);
      const hari = Number(a);
      if (!Number.isInteger(hari) || hari < 1 || hari > 31) {
        throw new SalahPakai(`hari harus 1-31: ${a}`);
      }
      return (t) => t.ambilTerbaru(sumber!, hari);
    }
    case "isi-mundur": {
      const r = rentang();
      return (t) => t.isiMundur(sumber!, r);
    }
    case "olah-ulang": {
      const r = rentang();
      return (t) => t.olahUlang(sumber!, r);
    }
    case "cek-lengkap":
      harusJumlah(1);
      return (t) => t.cekLengkap();
    default:
      throw new SalahPakai(BANTUAN);
  }
}
