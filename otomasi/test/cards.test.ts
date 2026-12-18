import type { Unit } from "@lab/unit";
import { describe, expect, it } from "vitest";
import { buildCards } from "../src/cards.js";
import { texToHtml } from "../src/tex.js";

describe("LaTeX ke HTML", () => {
  it.each([
    ["\\emph{baris} ``cukup''; 60\\% S--K", "<em>baris</em> “cukup”; 60% S–K"],
    [String.raw`$a<b$ & $\R$`, String.raw`\(a&lt;b\) &amp; \(\mathbb{R}\)`],
    [
      String.raw`$\abs{\mathcal P(\set{1,2})}$`,
      String.raw`\(\left\lvert \mathcal P(\left\{ 1,2\right\} )\right\rvert \)`,
    ],
    [
      String.raw`$h\abs h+\abs\lambda$`,
      String.raw`\(h\left\lvert h\right\rvert +\left\lvert \lambda\right\rvert \)`,
    ],
    [String.raw`$p\Rightarrow q$`, String.raw`\(p\Rightarrow q\)`],
    ["(a) satu.\\\\\n(b) dua", "(a) satu.\n(b) dua"],
    [
      String.raw`$\bar y = \kunci{rerata}{60{,}67}$; selisih \kunci{d} {22}`,
      String.raw`\(\bar y = 60{,}67\); selisih 22`,
    ],
  ])("%s", (tex, html) => {
    expect(texToHtml(tex)).toBe(html);
  });

  it("menolak perintah yang belum dikenal", () => {
    expect(() => texToHtml(String.raw`\includegraphics{a}`)).toThrow(
      "belum didukung",
    );
  });
});

const MODUL = String.raw`
\begin{soal}{1}{5}\label{soal:1}
Hitung $1+1$.
\end{soal}
\begin{soal}{3}{5}\label{soal:2}
Buktikan.
\end{soal}
\begin{jawab}{KERJAKAN 1}
bukan latihan
\end{jawab}
\begin{jawab}{Soal \ref{soal:1}}
$2$
\end{jawab}
\begin{jawab}{Soal \ref{soal:2}}
Jelas.
\end{jawab}`;

/** Unit dengan latihan ber-id tertentu; hanya L1 yang berkartu. */
function buildUnit(...id: string[]): Unit {
  return {
    id: "p1-m1",
    sumber: "belajar/materi/P1-M1",
    latihan: id.map((x) => ({
      id: `p1-m1-${x}`,
      level: x.slice(0, 2).toUpperCase(),
      review: x.startsWith("l1"),
      fixture: false,
    })),
  } as Unit;
}

describe("kartu", () => {
  it("hanya untuk latihan berkartu", () => {
    expect(buildCards(buildUnit("l1-01", "l3-02"), MODUL)).toEqual([
      {
        id: "p1-m1-l1-01",
        depan: "<small>P1-M1 · Soal 1</small>\nHitung \\(1+1\\).",
        belakang: "\\(2\\)",
        tag: ["p1-m1", "L1"],
      },
    ]);
  });

  it.each([
    ["jumlah", ["l1-01"], "2 soal di modul"],
    ["level", ["l1-01", "l2-02"], "tidak cocok"],
    ["nomor", ["l1-01", "l3-03"], "tidak cocok"],
  ])("menolak unit yang %s soalnya berbeda", (_, id, petunjuk) => {
    expect(() => buildCards(buildUnit(...id), MODUL)).toThrow(petunjuk);
  });
});
