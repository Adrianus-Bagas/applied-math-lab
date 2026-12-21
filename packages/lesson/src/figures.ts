import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** Gambar siap pasang: isi SVG dan ukuran alaminya dalam piksel CSS. */
export interface Figure {
  svg: string;
  width: number;
  height: number;
}

/** Nama berkas SVG gambar ke-n di folder modul. */
export function figureName(index: number): string {
  return `gambar-${index}.svg`;
}

/** Sidik sumber TikZ; ditulis di SVG supaya gambar yang ketinggalan terdeteksi tanpa TeX. */
export function figureHash(sumber: string): string {
  const rapi = sumber.replace(/\s+/g, " ").trim();
  return createHash("sha256").update(rapi).digest("hex").slice(0, 16);
}

/**
 * Periksa SVG hasil commit: sidiknya cocok, ukurannya terbaca, dan tidak aktif.
 *
 * SVG lewat lajur Konten tanpa ditinjau, jadi skrip, tautan keluar, dan HTML sisipan ditolak.
 */
export function readFigure(svg: string, sumber: string): Figure {
  const sidik = /<!-- tikz:([0-9a-f]{16}) -->/.exec(svg)?.[1];
  if (sidik !== figureHash(sumber))
    throw new Error("SVG tidak sesuai dengan TikZ-nya");
  if (
    /<(script|foreignObject|style|image|a|animate|set)\b|\son\w+\s*=|<!(DOCTYPE|ENTITY)|href\s*=\s*["'](?!#)/i.test(
      svg,
    )
  )
    throw new Error("SVG memuat skrip, tautan, atau isi luar");
  const ukuran =
    /<svg\b[^>]*?\swidth="([\d.]+)(?:pt)?"[^>]*?\sheight="([\d.]+)(?:pt)?"/.exec(
      svg,
    );
  if (!ukuran) throw new Error("ukuran SVG tidak terbaca");
  // 1 pt = 4/3 px CSS.
  return {
    svg,
    width: Math.round((Number(ukuran[1]) * 4) / 3),
    height: Math.round((Number(ukuran[2]) * 4) / 3),
  };
}

/** Kompilasi semua TikZ satu modul menjadi SVG (butuh pdflatex dan pdftocairo). */
export function compileFigures(
  sumber: string[],
  folderLatex: string,
): string[] {
  const kerja = mkdtempSync(path.join(tmpdir(), "gambar-"));
  try {
    // Kelas modul dipakai apa adanya supaya warna, huruf, dan \linewidth sama dengan PDF.
    writeFileSync(
      path.join(kerja, "gambar.tex"),
      [
        "\\documentclass{bmt}",
        "\\usepackage[active,tightpage]{preview}",
        "\\setlength\\PreviewBorder{3pt}",
        "\\begin{document}",
        ...sumber.map((t) => `\\begin{preview}${t}\\end{preview}`),
        "\\end{document}",
      ].join("\n"),
    );
    /** Jalankan satu alat di folder kerja; keluarannya hanya muncul bila gagal. */
    const run = (alat: string, ...arg: string[]) => {
      try {
        execFileSync(alat, arg, {
          cwd: kerja,
          encoding: "utf8",
          stdio: "pipe",
          env: { PATH: process.env["PATH"], TEXINPUTS: `${folderLatex}:` },
        });
      } catch (e) {
        const { stdout, message } = e as { stdout?: string; message: string };
        throw new Error(`${alat} gagal: ${(stdout || message).slice(-1500)}`);
      }
    };
    run(
      "pdflatex",
      "-no-shell-escape",
      "-interaction=nonstopmode",
      "-halt-on-error",
      "gambar.tex",
    );
    return sumber.map((t, i) => {
      const hal = `${i + 1}`;
      run("pdftocairo", "-svg", "-f", hal, "-l", hal, "gambar.pdf", "g.svg");
      const svg = readFileSync(path.join(kerja, "g.svg"), "utf8");
      return svg.replace(/<svg\b/, `<!-- tikz:${figureHash(t)} -->\n<svg`);
    });
  } finally {
    rmSync(kerja, { recursive: true, force: true });
  }
}
