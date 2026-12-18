import type { Rujukan, Unit } from "@lab/unit";

/** Kalimat pembuka bagian Rujukan (U08c-PINDAH-BMT §6). */
const PEMBUKA =
  "Soal, contoh, gambar, dan data di modul ini ditulis sendiri; buku di bawah membahas materi yang sama dan bisa dipakai sebagai bacaan lanjutan.";

/** Rentang angka memakai tanda pisah LaTeX: `Bab 1-3` → `Bab 1--3`. */
function dashRange(teks: string): string {
  return teks.replace(/(\d)-(\d)/g, "$1--$2");
}

/**
 * Satu butir daftar. Teks aman dicetak apa adanya: skema unit menolak karakter khusus LaTeX dan
 * membatasi tautan pada karakter yang aman di dalam `\url`.
 */
function formatItem(r: Rujukan): string {
  const bagian: string[] = [];
  if (r.jenis === "data") {
    bagian.push(`${r.penulis ?? ""}. \\emph{${r.judul}}.`.replace(/^\. /, ""));
  } else {
    bagian.push(`${r.penulis} (${r.tahun}). \\emph{${r.judul}}`);
    if (r.edisi) bagian.push(`, ed.~${r.edisi}`);
    bagian.push(r.penerbit ? `. ${r.penerbit}.` : ".");
  }
  if (r.bagian) bagian.push(` ${dashRange(r.bagian)}.`);
  if (r.tautan) bagian.push(` \\url{${r.tautan}}`);
  if (r.catatan) bagian.push(` ${r.catatan}.`);
  return `  \\item ${bagian.join("")}`;
}

/**
 * Isi `rujukan.tex` untuk satu unit, atau `undefined` bila unit tidak punya rujukan.
 * Dicetak oleh hook di `belajar/latex/bmt.cls` sesudah kunci jawaban.
 */
export function renderReferences(unit: Unit): string | undefined {
  const daftar = unit.rujukan ?? [];
  if (daftar.length === 0) return undefined;
  return [
    "% Ditulis runner dari unit/" + unit.id + ".toml; jangan diubah di sini.",
    "\\clearpage",
    "\\section*{Rujukan (bacaan pendamping)}",
    "\\addcontentsline{toc}{section}{Rujukan (bacaan pendamping)}",
    PEMBUKA,
    "\\begin{enumerate}",
    ...daftar.map(formatItem),
    "\\end{enumerate}",
    "",
  ].join("\n");
}
