import { expect, it } from "vitest";
import { summarizeStatistics } from "../src/jobs/stats-summary.js";
import { PermanentError } from "../src/jobs/types.js";

/** Jalankan penangan langsung, tanpa thread; mencatat tahap yang dilaporkan. */
const runJob = (payload: { n: number; seed: number }) => {
  const tahap: unknown[] = [];
  /** Catat tahapnya saja. */
  const reportProgress = (d: Record<string, unknown>) =>
    void tahap.push(d.tahap);
  return { hasil: summarizeStatistics({ payload, reportProgress }), tahap };
};

it("deterministik terhadap seed dan mendekati N(0, 1)", () => {
  const n = 100_000;
  const a = runJob({ n, seed: 42 });
  expect(a).toEqual(runJob({ n, seed: 42 }));
  expect(a.hasil).not.toEqual(runJob({ n, seed: 43 }).hasil);
  expect(a.tahap).toEqual(["bangkitkan", "hitung"]);
  const { mean, variance } = a.hasil as { mean: number; variance: number };
  expect(Math.abs(mean)).toBeLessThan(5 / Math.sqrt(n));
  expect(Math.abs(variance - 1)).toBeLessThan(5 * Math.sqrt(2 / (n - 1)));
});

it("n = 1 gagal permanen: variansi sampel tidak terdefinisi", () => {
  expect(() => runJob({ n: 1, seed: 1 })).toThrow(PermanentError);
});
