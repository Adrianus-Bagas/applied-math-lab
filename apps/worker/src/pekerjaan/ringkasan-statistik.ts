import { buatAcak, rataVariansi, sampelNormal } from "@lab/matematika";
import { GalatPermanen, type Penangan } from "./tipe.js";

/** lab.stats.summary v1: n sampel N(0, 1) dari seed → rata-rata dan variansi sampel. */
export const ringkasanStatistik: Penangan = ({ payload, progres }) => {
  // Bentuknya sudah dijamin contracts/jobs/lab.stats.summary.v1.schema.json.
  const { n, seed } = payload as { n: number; seed: number };

  progres({ tahap: "bangkitkan", n });
  const xs = sampelNormal(buatAcak(seed), n);

  progres({ tahap: "hitung" });
  const r = rataVariansi(xs, 1);
  if (!r) {
    throw new GalatPermanen(
      `variansi sampel tidak terdefinisi untuk n=${n} (butuh n >= 2)`,
    );
  }
  return { n, seed, ddof: 1, mean: r.rata, variance: r.variansi };
};
