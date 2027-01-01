import { readdirSync, readFileSync } from "node:fs";
import type { Unit } from "@lab/unit";
import { describe, expect, it } from "vitest";
import { figureHash, readFigure } from "../src/figures.js";
import { allBlocks, buildLesson } from "../src/lesson.js";
import { parseLesson } from "../src/parser.js";

const TIKZ = "\\begin{tikzpicture}\\draw (0,0)--(1,1);\\end{tikzpicture}";

/** Modul minimal yang sah; `isi` di badan modul, `kunci` menambah jawaban. */
function buildTex(isi = "", kunci = ""): string {
  return `\\documentclass{bmt}
\\kode{P1-M1}
\\judulmateri{Notasi $\\Sigma$}
\\estimasi{$\\pm$5 jam}
\\begin{document}
\\sampul
\\legenda
${isi}
\\bagianlatihan
\\begin{soal}{2}{12}\\label{soal:1}
Hitung $1+1$.
\\end{soal}
\\bagiankunci
\\subsection*{Latihan}
${kunci}
\\begin{jawab}{Soal \\ref{soal:1}}
Dua.
\\end{jawab}
\\end{document}
`;
}

const unit = {
  id: "p1-m1",
  sumber: "belajar/materi/P1-M1",
  latihan: [{ id: "p1-m1-l2-01", level: "L2", review: true, fixture: false }],
} as Unit;

/** Render modul minimal dengan isi tertentu. */
function build(isi = "", kunci = "", svg?: string) {
  return buildLesson({ tex: buildTex(isi, kunci), unit, readSvg: () => svg });
}

/** HTML tanpa rumus KaTeX, supaya teks di sekitarnya mudah dibandingkan. */
const body = (isi: string) => build(isi).bodyHtml;

describe("teks", () => {
  it("mengubah ligatur, gaya, dan simbol", () => {
    expect(
      body("``Cauchy--Schwarz'' \\textbf{tebal} \\emph{miring} 5\\%"),
    ).toBe("<p>“Cauchy–Schwarz” <strong>tebal</strong> <em>miring</em> 5%</p>");
  });

  it("meng-escape HTML, termasuk di rumus", () => {
    expect(body("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>",
    );
    expect(body("$a<b$ dan $\\text{<img src=x>}$")).not.toContain("<img");
  });

  it("membuang komentar tetapi bukan persen", () => {
    expect(body("naik 8\\% % catatan\nlalu turun")).toBe(
      "<p>naik 8% lalu turun</p>",
    );
  });

  it("memisah paragraf di baris kosong", () => {
    expect(body("satu\n\ndua\ntiga")).toBe("<p>satu</p>\n<p>dua tiga</p>");
  });

  it("menerapkan \\small hanya di grupnya", () => {
    expect(body("a {\\small\\textit{b}} c")).toBe(
      "<p>a <small><em>b</em></small> c</p>",
    );
  });

  it("menampilkan argumen kedua \\kunci, di teks dan di rumus", () => {
    expect(body("hasil \\kunci{rerata}{60} kg")).toBe("<p>hasil 60 kg</p>");
    expect(body("$\\kunci{rerata}{60{,}67}$")).toContain("60{,}67");
  });

  it("membiarkan $ di dalam \\text milik rumusnya", () => {
    expect(body("$x\\text{ bila $y$ genap}$ selesai")).toContain(
      " selesai</p>",
    );
  });
});

describe("kotak dan daftar", () => {
  it("menomori CATAT per bagian seperti bmt.cls", () => {
    const html = body(
      "\\section{A}\\begin{catat}x\\end{catat}\\begin{catat}x\\end{catat}\\section{B}\\begin{catat}x\\end{catat}",
    );
    expect([...html.matchAll(/id="(catat-[\d-]+)"/g)].map((m) => m[1])).toEqual(
      ["catat-1-1", "catat-1-2", "catat-2-1"],
    );
  });

  it("menutup judul tepat di kurung siku", () => {
    expect(body("\\begin{baca}[Peta jalan]\nisi\n\\end{baca}")).toContain(
      '<span class="lesson-box-title">Peta jalan</span>',
    );
  });

  it("mengenali penanda daftar dan daftar bersarang", () => {
    const html = body(
      "\\begin{enumerate}[label=(\\alph*)]\\item satu\\item dua\\begin{itemize}\\item x\\end{itemize}\\end{enumerate}",
    );
    expect(html).toContain('<ol type="a" class="lesson-list-alpha">');
    expect(html).toContain("<li>dua\n<ul>\n<li>x</li>\n</ul></li>");
  });

  it("memisah kepala tabel di \\midrule pertama", () => {
    const html = body(
      "\\begin{tabular}{l*{2}{c}|r}\\toprule a&b&c&d\\\\\\midrule 1&2&3&4\\\\[6pt] 5&&7&8\\\\\\bottomrule\\end{tabular}",
    );
    expect(html.match(/<th /g)).toHaveLength(4);
    expect(html.match(/<td /g)).toHaveLength(8);
    expect(html).toContain('<td class="lesson-right lesson-border">4</td>');
  });
});

it("daftar isi memuat rumus di judul bagian", () => {
  const [bagian] = build("\\section{Notasi $\\Sigma$}").sections;
  expect(bagian).toMatchObject({ id: "bagian-1", number: "1" });
  expect(bagian!.titleHtml).toContain('class="katex"');
});

describe("kunci", () => {
  it("memasang jawaban tertutup di bawah soal dengan id latihan", () => {
    const { exercises } = build();
    expect(exercises.flatMap((x) => x.id ?? [])).toContain("p1-m1-l2-01");
    const exercisesHtml = exercises.map((x) => x.html).join("\n");
    expect(exercisesHtml).toContain('id="p1-m1-l2-01"');
    expect(exercisesHtml).toMatch(/<details [^>]*>[\s\S]*<p>Dua\.<\/p>/);
    expect(exercisesHtml).not.toContain("<details open");
  });

  it("memasang jawaban KERJAKAN di kotaknya", () => {
    const { bodyHtml } = build(
      "\\begin{kerjakan}Coba.\\end{kerjakan}",
      "\\begin{jawab}{KERJAKAN 1}Begini.\\end{jawab}",
    );
    expect(bodyHtml).toMatch(/id="kerjakan-1"[\s\S]*<details[\s\S]*Begini\./);
  });

  it("menautkan \\ref ke soal", () => {
    expect(body("lihat Soal \\ref{soal:1}")).toContain(
      '<a href="#p1-m1-l2-01">1</a>',
    );
  });
});

describe("penolakan", () => {
  it.each([
    ["perintah asing", "\\href{x}{y}", "baris 8: perintah tidak dikenal"],
    ["lingkungan asing", "\\begin{verbatim}\\end{verbatim}", "verbatim"],
    ["rumus rusak", "a\n\n$\\frakk{x}$", "baris 10: rumus"],
    ["lingkungan tak ditutup", "\\begin{baca} x", "belum ditutup"],
    ["& di luar tabel", "a & b", "karakter &"],
    ["\\ref tanpa label", "\\ref{soal:9}", "soal:9"],
    [
      "KERJAKAN tanpa jawaban",
      "\\begin{kerjakan}x\\end{kerjakan}",
      "0 jawaban",
    ],
    ["gambar tanpa SVG", TIKZ, "SVG belum dibuat"],
    ["sel berlebih", "\\begin{tabular}{l}a&b\\\\\\end{tabular}", "2 sel"],
  ])("%s", (_, isi, pesan) => {
    expect(() => build(isi)).toThrow(pesan);
  });

  it("jawaban ganda atau tanpa soal", () => {
    const ganda = "\\begin{jawab}{Soal \\ref{soal:1}}x\\end{jawab}";
    expect(() => build("", ganda)).toThrow("soal 1 punya 2 jawaban");
    const asing = "\\begin{jawab}{KERJAKAN 7}x\\end{jawab}";
    expect(() => build("", asing)).toThrow("kerjakan 7 yang tidak ada");
  });

  it("tingkat soal berbeda dengan [[latihan]]", () => {
    const lain = {
      ...unit,
      latihan: [{ ...unit.latihan![0]!, id: "p1-m1-l1-01" }],
    };
    expect(() =>
      buildLesson({ tex: buildTex(), unit: lain, readSvg: () => undefined }),
    ).toThrow("soal 1 (L2)");
  });
});

describe("gambar", () => {
  /** SVG kecil dengan sidik sumbernya. */
  const buildSvg = (isi = "") =>
    `<!-- tikz:${figureHash(TIKZ)} -->\n<svg width="30pt" height="15pt">${isi}</svg>`;

  it("memasang SVG yang cocok dengan ukuran pikselnya", () => {
    const { bodyHtml } = build(`\\section{Garis}${TIKZ}`, "", buildSvg());
    expect(bodyHtml).toContain('alt="Gambar 1: Garis" width="40" height="20"');
  });

  it("menolak SVG lama setelah TikZ berubah, tetapi tidak karena spasi", () => {
    expect(() => readFigure(buildSvg(), `${TIKZ} `)).not.toThrow();
    expect(() => readFigure(buildSvg(), TIKZ.replace("1,1", "2,1"))).toThrow(
      "tidak sesuai",
    );
  });

  it.each([
    "<script>x</script>",
    '<g onload="x"/>',
    '<image href="https://a.b/c.png"/>',
    '<use xlink:href="https://a.b/c.svg#x"/>',
  ])("menolak isi aktif: %s", (isi) => {
    expect(() => readFigure(buildSvg(isi), TIKZ)).toThrow("isi luar");
  });
});

describe("modul di repo", () => {
  const materi = new URL("../../../belajar/materi/", import.meta.url);
  const modul = readdirSync(materi).flatMap((k) =>
    readdirSync(new URL(`${k}/`, materi)).includes(`${k}.tex`) ? [k] : [],
  );

  /** Hitungan kasar tanpa pengurai: banyak `\\begin{nama}` di sumber tanpa komentar. */
  const count = (tex: string, nama: string) =>
    tex.replace(/(?<!\\)%.*/g, "").split(`\\begin{${nama}}`).length - 1;

  it.each(modul)(
    "%s: jumlah kotak, soal, dan tabel sama dengan sumber",
    (k) => {
      const tex = readFileSync(new URL(`${k}/${k}.tex`, materi), "utf8");
      const blok = allBlocks(parseLesson(tex)).map((b) =>
        b.type === "box" ? b.kind : b.type,
      );
      /** Pasangan nama → jumlah, supaya pesan gagalnya langsung terbaca. */
      const hasil = Object.entries({
        catat: "catat",
        baca: "baca",
        kerjakan: "kerjakan",
        bukti: "bukti",
        soal: "exercise",
        tabular: "table",
        tikzpicture: "figure",
      }).map(([nama, jenis]) => ({
        nama,
        sumber: count(tex, nama),
        pohon: blok.filter((b) => b === jenis).length,
      }));
      expect(hasil.filter((h) => h.sumber !== h.pohon)).toEqual([]);
      expect(blok.length).toBeGreaterThan(50);
    },
  );
});
