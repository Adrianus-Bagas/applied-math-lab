import type { Tasks } from "./tasks.js";
import { isValidDate } from "./time.js";

export const BANTUAN = `pemakaian: lab-data <perintah>
  ambil <sumber> [hari]                 ambil data terbaru (bawaan: pihps 4 hari, siskaperbapo 2, lainnya 1)
  isi-mundur <sumber> <dari> <sampai>   isi riwayat; aman diulang bila terputus
  olah-ulang <sumber> <dari> <sampai>   arsip → tabel tanpa jaringan (rentang = tanggal ambil)
  cek-lengkap                           gagal (kode 1) bila ada data yang bolong
sumber: pihps | siskaperbapo | dsda | petabencana; tanggal: YYYY-MM-DD (WIB)`;

/** Argumen CLI salah; proses keluar dengan kode 2. */
export class UsageError extends Error {}

/** Terjemahkan argumen menjadi pekerjaan; salah pakai ketahuan sebelum apa pun dijalankan. */
export function parseArguments(argv: string[]): (t: Tasks) => Promise<void> {
  const [perintah, sumber, a, b] = argv;
  /** Tolak jumlah argumen di luar [min, maks]. */
  const requireCount = (min: number, maks = min) => {
    if (argv.length < min || argv.length > maks) throw new UsageError(BANTUAN);
  };
  /** Baca `<dari> <sampai>` dan pastikan keduanya tanggal sah yang berurutan. */
  const parseRange = () => {
    requireCount(4);
    if (!a || !b || !isValidDate(a) || !isValidDate(b) || a > b) {
      throw new UsageError(`rentang tidak sah: ${a} ${b}\n${BANTUAN}`);
    }
    return { dari: a, sampai: b };
  };
  switch (perintah) {
    case "ambil": {
      requireCount(2, 3);
      if (a === undefined) return (t) => t.fetchLatest(sumber!);
      const hari = Number(a);
      if (!Number.isInteger(hari) || hari < 1 || hari > 31) {
        throw new UsageError(`hari harus 1-31: ${a}`);
      }
      return (t) => t.fetchLatest(sumber!, hari);
    }
    case "isi-mundur": {
      const r = parseRange();
      return (t) => t.backfill(sumber!, r);
    }
    case "olah-ulang": {
      const r = parseRange();
      return (t) => t.reprocess(sumber!, r);
    }
    case "cek-lengkap":
      requireCount(1);
      return (t) => t.checkCompleteness();
    default:
      throw new UsageError(BANTUAN);
  }
}
