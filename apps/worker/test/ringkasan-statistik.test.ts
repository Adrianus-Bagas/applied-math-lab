import { expect, it } from "vitest";
import { ringkasanStatistik } from "../src/pekerjaan/ringkasan-statistik.js";
import { GalatPermanen } from "../src/pekerjaan/tipe.js";

const jalankan = (payload: { n: number; seed: number }) => {
  const tahap: unknown[] = [];
  const progres = (d: Record<string, unknown>) => void tahap.push(d.tahap);
  return { hasil: ringkasanStatistik({ payload, progres }), tahap };
};

it("deterministik terhadap seed dan mendekati N(0, 1)", () => {
  const n = 100_000;
  const a = jalankan({ n, seed: 42 });
  expect(a).toEqual(jalankan({ n, seed: 42 }));
  expect(a.hasil).not.toEqual(jalankan({ n, seed: 43 }).hasil);
  expect(a.tahap).toEqual(["bangkitkan", "hitung"]);
  const { mean, variance } = a.hasil as { mean: number; variance: number };
  expect(Math.abs(mean)).toBeLessThan(5 / Math.sqrt(n));
  expect(Math.abs(variance - 1)).toBeLessThan(5 * Math.sqrt(2 / (n - 1)));
});

it("n = 1 gagal permanen: variansi sampel tidak terdefinisi", () => {
  expect(() => jalankan({ n: 1, seed: 1 })).toThrow(GalatPermanen);
});
