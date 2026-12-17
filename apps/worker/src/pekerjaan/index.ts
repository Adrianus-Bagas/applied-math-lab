import { ringkasanStatistik } from "./ringkasan-statistik.js";
import type { Penangan } from "./tipe.js";

/** Semua jenis job Lab. Kuncinya harus punya kontrak di contracts/jobs. */
export const PEKERJAAN: Record<string, Penangan> = {
  "lab.stats.summary": ringkasanStatistik,
};
