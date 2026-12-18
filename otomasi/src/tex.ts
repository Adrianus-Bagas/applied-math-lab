/** Makro latex/bmt.cls yang tidak dikenal MathJax. */
const MACROS: [RegExp, string][] = [
  [/\\([RNZQ])(?![a-zA-Z])/g, "\\mathbb{$1}"],
  [/\\xbar(?![a-zA-Z])/g, "\\bar{x}"],
  [/\\(Var|med)(?![a-zA-Z])/g, "\\operatorname{$1}"],
];

/** Panjang argumen pertama: satu grup `{…}` (boleh bersarang), atau satu token seperti `h` dan `\lambda`. */
function measureArgument(teks: string): number {
  if (teks[0] !== "{") return /^(\\[a-zA-Z]+|\\?.)/.exec(teks)?.[0].length ?? 0;
  let dalam = 0;
  for (let i = 0; i < teks.length; i++) {
    if (teks[i] === "\\") i++;
    else if (teks[i] === "{") dalam++;
    else if (teks[i] === "}" && --dalam === 0) return i + 1;
  }
  throw new Error(`kurung tidak tertutup: ${teks.slice(0, 20)}`);
}

/** Ganti makro satu argumen `\nama{isi}` atau `\nama h` menjadi `buka isi tutup`. */
function expandDelimiters(
  teks: string,
  nama: string,
  buka: string,
  tutup: string,
): string {
  const cocok = new RegExp(`\\\\${nama}(?![a-zA-Z])\\s*`).exec(teks);
  if (!cocok) return teks;
  const sisa = teks.slice(cocok.index + cocok[0].length);
  const n = measureArgument(sisa);
  const isi = sisa.slice(0, n).replace(/^\{([\s\S]*)\}$/, "$1");
  return expandDelimiters(
    `${teks.slice(0, cocok.index)}${buka}${isi}${tutup}${sisa.slice(n)}`,
    nama,
    buka,
    tutup,
  );
}

/** `\kunci{nama}{tampil}` (U08d) → `tampil`, seperti yang dicetak `bmt.cls`. */
function expandKeys(teks: string): string {
  const cocok = /\\kunci(?![a-zA-Z@])\s*/.exec(teks);
  if (!cocok) return teks;
  const sisa = teks.slice(cocok.index + cocok[0].length);
  const n = measureArgument(sisa);
  const kedua = sisa.slice(n).replace(/^\s*/, "");
  const m = measureArgument(kedua);
  const tampil = kedua.slice(0, m).replace(/^\{([\s\S]*)\}$/, "$1");
  return expandKeys(`${teks.slice(0, cocok.index)}${tampil}${kedua.slice(m)}`);
}

/** Karakter khusus HTML; di dalam rumus juga perlu, karena Anki membaca kartu sebagai HTML dulu. */
function escapeHtml(teks: string): string {
  return teks
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/** Rumus LaTeX → MathJax. */
function convertMath(rumus: string): string {
  let hasil = expandDelimiters(
    rumus,
    "abs",
    "\\left\\lvert ",
    "\\right\\rvert ",
  );
  hasil = expandDelimiters(hasil, "set", "\\left\\{ ", "\\right\\} ");
  for (const [pola, ganti] of MACROS) hasil = hasil.replace(pola, ganti);
  return escapeHtml(hasil.replace(/\s*\n\s*/g, " "));
}

/**
 * Isi soal atau jawaban modul → HTML kartu Anki.
 *
 * Hanya perintah yang dipakai soal L1–L2 yang dikenal. Perintah lain adalah galat, supaya kartu
 * tidak pernah memuat LaTeX mentah tanpa diketahui.
 */
export function texToHtml(tex: string): string {
  const rumus: string[] = [];
  const teks = expandKeys(tex)
    .replace(/\\label\{[^}]*\}/g, "")
    .replace(
      /(?<!\\)\$((?:\\.|[^$\\])*)\$|\\\[([\s\S]*?)\\\]/g,
      (_, sebaris: string | undefined, blok: string | undefined) => {
        rumus.push(
          sebaris !== undefined
            ? `\\(${convertMath(sebaris)}\\)`
            : `\\[${convertMath(blok ?? "")}\\]`,
        );
        return `\u0000${rumus.length - 1}\u0000`;
      },
    );
  const hasil = escapeHtml(teks)
    .replace(/\\emph\{([^{}]*)\}/g, "<em>$1</em>")
    .replace(/\\ref\{soal:(\d+)\}/g, "$1")
    .replace(/\\\\\s*/g, "\n")
    .replace(/\\quad\s*/g, " ")
    .replace(/\\dots(?![a-zA-Z])/g, "…")
    .replace(/\\([%&,])/g, (_, c: string) => (c === "," ? " " : c))
    .replaceAll("``", "“")
    .replaceAll("''", "”")
    .replaceAll("--", "–")
    .replaceAll("~", " ")
    .trim();
  const asing = /\\[a-zA-Z]+|\\.|[${}]/.exec(hasil);
  if (asing) throw new Error(`LaTeX belum didukung di kartu Anki: ${asing[0]}`);
  return hasil.replace(/\u0000(\d+)\u0000/g, (_, i: string) => rumus[+i]!);
}
