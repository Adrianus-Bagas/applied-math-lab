import { summarizeStatistics } from "./stats-summary.js";
import type { JobHandler } from "./types.js";

/** Semua jenis job Lab. Kuncinya harus punya kontrak di contracts/jobs. */
export const PEKERJAAN: Record<string, JobHandler> = {
  "lab.stats.summary": summarizeStatistics,
};
