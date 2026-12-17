import { buatAcak, rataVariansi, sampelNormal } from "@lab/matematika";

import type { Summary } from "./hello-api";

/** Hitungan yang sama dengan job lab.stats.summary di apps/worker, dijalankan di browser. */
export function summarizeInBrowser(n: number, seed: number): Summary | null {
  const r = rataVariansi(sampelNormal(buatAcak(seed), n), 1);
  return r ? { mean: r.rata, variance: r.variansi } : null;
}
