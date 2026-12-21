import katex from "katex";

/** Makro notasi `bmt.cls` (bagian "notasi" dan `\kunci`). Makro lain di modul = galat KaTeX. */
const MACROS: Record<string, string> = {
  "\\R": "\\mathbb{R}",
  "\\N": "\\mathbb{N}",
  "\\Z": "\\mathbb{Z}",
  "\\Q": "\\mathbb{Q}",
  "\\xbar": "\\bar{x}",
  "\\Var": "\\operatorname{Var}",
  "\\med": "\\operatorname{med}",
  "\\abs": "\\left\\lvert #1\\right\\rvert",
  "\\set": "\\left\\{ #1 \\right\\}",
  // KaTeX menghitung argumen mulai dari #1, jadi "#2" saja tidak dikenali.
  "\\kunci": "\\@secondoftwo",
};

/** Rumus LaTeX → HTML + MathML (MathML untuk pembaca layar). Melempar bila KaTeX tidak mengenalnya. */
export function renderMath(tex: string, display: boolean): string {
  return katex.renderToString(tex, {
    displayMode: display,
    output: "htmlAndMathml",
    throwOnError: true,
    trust: false,
    // Karakter tanpa metrik huruf tampil rusak; kelonggaran sintaks lain sama dengan LaTeX.
    strict: (kode: string) => (kode === "unknownSymbol" ? "error" : "ignore"),
    // Salinan baru: \def di satu rumus tidak boleh bocor ke rumus berikutnya.
    macros: { ...MACROS },
  });
}
