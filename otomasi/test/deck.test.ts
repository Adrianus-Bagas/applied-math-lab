import { expect, it } from "vitest";
import { renderDeck } from "../src/deck.js";

it("menulis GUID, kutip, baris baru, dan tag ulang", () => {
  const kartu = [
    {
      id: "p1-m1-l1-01",
      depan: 'Apa arti "himpunan"?\n\\(A\\subset B\\)',
      belakang: "kolom\tbertab",
      tag: ["p1-m1", "L1"],
    },
  ];
  const baris = renderDeck(kartu, new Set(["p1-m1-l1-01"])).split("\n");
  expect(baris).toContain("#guid column:1");
  expect(baris.at(-2)).toBe(
    '"p1-m1-l1-01"\t"Apa arti ""himpunan""?<br>\\(A\\subset B\\)"\t"kolom\tbertab"\t"p1-m1 L1 ulang"',
  );
});
