import { createRandom, meanVariance, sampleNormal } from "@lab/matematika";
import { type JobHandler, PermanentError } from "./types.js";

/** lab.stats.summary v1: n sampel N(0, 1) dari seed → rata-rata dan variansi sampel. */
export const summarizeStatistics: JobHandler = ({
  payload,
  reportProgress,
}) => {
  // Bentuknya sudah dijamin contracts/jobs/lab.stats.summary.v1.schema.json.
  const { n, seed } = payload as { n: number; seed: number };

  reportProgress({ tahap: "bangkitkan", n });
  const xs = sampleNormal(createRandom(seed), n);

  reportProgress({ tahap: "hitung" });
  const r = meanVariance(xs, 1);
  if (!r) {
    throw new PermanentError(
      `variansi sampel tidak terdefinisi untuk n=${n} (butuh n >= 2)`,
    );
  }
  return { n, seed, ddof: 1, mean: r.rata, variance: r.variansi };
};
