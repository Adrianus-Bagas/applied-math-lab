import type {
  Answer,
  Block,
  BoxKind,
  Column,
  Inline,
  LessonTree,
  Marker,
} from "./nodes.js";
import { Scanner } from "./scanner.js";

const BOXES = new Set<string>(["catat", "baca", "kerjakan", "bukti"]);
/** Kotak yang isinya langsung butir `\item`. */
const LIST_BOXES = new Set<string>(["prasyarat", "target", "ringkasan"]);

const MARKERS: Record<string, Marker> = {
  "label=(\\alph*)": "alpha",
  "label=(\\roman*)": "roman",
  "label=(\\arabic*)": "number-paren",
  "label=\\textbf{\\arabic*.}": "number-bold",
};

const STYLES = {
  textbf: "strong",
  emph: "em",
  textit: "em",
  texttt: "code",
} as const;

/** Perintah yang menjadi teks biasa. */
const SYMBOLS: Record<string, string> = {
  dots: "…",
  ldots: "…",
  quad: "\u2003",
  qquad: "\u2003\u2003",
  ",": "\u202f",
  " ": " ",
  "%": "%",
  _: "_",
  "&": "&",
  "#": "#",
  $: "$",
  "{": "{",
  "}": "}",
};

/** Ligatur TeX, yang panjang lebih dulu. */
const LIGATURES: [string, string][] = [
  ["---", "—"],
  ["--", "–"],
  ["``", "“"],
  ["''", "”"],
  ["`", "‘"],
  ["'", "’"],
  ["~", "\u00a0"],
];

const COLUMNS: Record<string, Column["align"]> = {
  l: "left",
  c: "center",
  r: "right",
  p: "left",
};

/**
 * Baca satu modul `.tex` menjadi pohon.
 *
 * Pengurai turun-rekursif: tiap lingkungan LaTeX dibaca oleh satu fungsi yang memanggil fungsi
 * lain untuk isinya, jadi tumpukan panggilan mengikuti lingkungan yang sedang terbuka. Hanya
 * bagian `bmt.cls` yang dipakai modul yang dikenal; sisanya galat, supaya isi tidak hilang diam-diam.
 */
export function parseLesson(tex: string): LessonTree {
  return new Parser(tex).lesson();
}

class Parser {
  private readonly s: Scanner;
  private readonly labels = new Map<string, number>();
  private readonly answers: Answer[] = [];
  /** Penghitung yang sama dengan `bmt.cls`; `catat` kembali ke 0 di tiap `\section`. */
  private readonly count = {
    section: 0,
    subsection: 0,
    catat: 0,
    kerjakan: 0,
    soal: 0,
    figure: 0,
  };
  /** Judul terdekat, dipakai sebagai keterangan gambar. */
  private caption = "";

  constructor(tex: string) {
    this.s = new Scanner(tex.replaceAll("\r\n", "\n"));
  }

  /** Dokumen utuh: metadata, isi, latihan, lalu kunci. */
  lesson(): LessonTree {
    const meta = this.preamble();
    const body = this.blocks("bagianlatihan");
    this.command("bagianlatihan");
    const exercises = this.blocks("bagiankunci");
    this.command("bagiankunci");
    this.answerSection();
    this.s.skipSpace();
    if (!this.s.done) this.s.fail("ada isi sesudah \\end{document}");
    return {
      ...meta,
      body,
      exercises,
      answers: this.answers,
      labels: this.labels,
    };
  }

  /** `\documentclass` sampai `\legenda`; hanya metadata sampul yang diambil. */
  private preamble() {
    const s: Scanner = this.s;
    const nilai: Record<string, Inline[]> = {};
    s.skipSpace();
    if (!s.take(/\\documentclass\{bmt\}/))
      s.fail("modul harus memakai \\documentclass{bmt}");
    for (;;) {
      s.skipSpace();
      if (s.take(/\\begin\{document\}/)) break;
      const nama = s.take(
        /\\(kode|judulmateri|jenis|jadwal|estimasi|dipakaidi)(?![a-zA-Z])/,
      );
      if (!nama) s.fail("pembukaan modul hanya boleh berisi metadata sampul");
      nilai[nama[1]!] = this.inlineGroup();
    }
    s.skipSpace();
    this.command("sampul");
    s.skipSpace();
    this.command("legenda");
    return {
      code: plainText(nilai["kode"] ?? []),
      title: nilai["judulmateri"] ?? [],
      estimate: nilai["estimasi"] ?? [],
      usedIn: nilai["dipakaidi"] ?? [],
    };
  }

  /** Lewati satu perintah tanpa argumen yang wajib ada di sini. */
  private command(nama: string): void {
    if (!this.s.take(new RegExp(`\\\\${nama}(?![a-zA-Z])`)))
      this.s.fail(`seharusnya \\${nama}`);
  }

  /** Bagian kunci: judul kecil dan `jawab`, sampai akhir dokumen. */
  private answerSection(): void {
    const s: Scanner = this.s;
    for (;;) {
      s.skipSpace();
      if (s.take(/\\end\{document\}/)) return;
      if (s.take(/\\subsection\*/)) {
        s.group();
        continue;
      }
      const awal = s.pos;
      if (!s.take(/\\begin\{jawab\}/))
        s.fail("bagian kunci hanya boleh berisi `jawab`");
      const judul = s.group();
      const cocok = /^(?:KERJAKAN (?<k>\d+)|Soal \\ref\{(?<l>[^}]+)\})$/.exec(
        judul,
      )?.groups;
      const number = cocok?.["k"]
        ? Number(cocok["k"])
        : this.labels.get(cocok?.["l"] ?? "");
      if (number === undefined)
        s.fail(`jawaban tidak menunjuk KERJAKAN atau soal: ${judul}`, awal);
      this.answers.push({
        target: cocok?.["k"] ? "kerjakan" : "soal",
        number,
        line: s.line(awal),
        children: this.environment("jawab"),
      });
    }
  }

  /** Isi lingkungan sampai `\end{nama}`, termasuk penutupnya. */
  private environment(nama: string): Block[] {
    const isi = this.blocks();
    this.end(nama);
    return isi;
  }

  /** `\end{nama}` yang wajib ada di sini. */
  private end(nama: string): void {
    const awal = this.s.pos;
    const cocok = this.s.take(/\\end\{([^}]*)\}/);
    if (cocok?.[1] !== nama)
      this.s.fail(`\\begin{${nama}} belum ditutup`, awal);
  }

  /** Deretan blok sampai `\end`, `\item`, atau perintah `berhenti`; penghentinya tidak dibaca. */
  private blocks(berhenti?: string): Block[] {
    const s: Scanner = this.s;
    const hasil: Block[] = [];
    let paragraf: Inline[] = [];
    /** Tutup paragraf berjalan. */
    const flush = () => {
      const children = trimInline(paragraf);
      if (children.length > 0) hasil.push({ type: "paragraph", children });
      paragraf = [];
    };

    for (;;) {
      if (s.done) s.fail("berkas berakhir sebelum waktunya");
      if (s.skipComment()) continue;
      if (s.take(/[ \t]*\n[ \t]*\n\s*/)) {
        flush();
        continue;
      }
      const nama = s.peekCommand();
      if (nama === "end" || nama === "item" || (nama && nama === berhenti)) {
        flush();
        return hasil;
      }
      if (nama === "bagianlatihan" || nama === "bagiankunci")
        s.fail(`ada lingkungan yang belum ditutup sebelum \\${nama}`);
      if (nama === "section" || nama === "subsection") {
        flush();
        hasil.push(this.heading(nama));
      } else if (nama === "begin" && !s.startsWith("\\begin{align*}")) {
        flush();
        hasil.push(this.begin());
      } else {
        paragraf.push(...this.inline());
      }
    }
  }

  /** `\section` atau `\subsection` bernomor. */
  private heading(nama: "section" | "subsection"): Block {
    const { count } = this;
    this.command(nama);
    const title = this.inlineGroup();
    if (nama === "section") {
      count.section++;
      count.subsection = 0;
      count.catat = 0;
    } else {
      count.subsection++;
    }
    this.caption = plainText(title);
    return {
      type: "heading",
      level: nama === "section" ? 2 : 3,
      number:
        nama === "section"
          ? `${count.section}`
          : `${count.section}.${count.subsection}`,
      title,
    };
  }

  /** Satu `\begin{…} … \end{…}`. */
  private begin(): Block {
    const s: Scanner = this.s;
    const awal = s.pos;
    const nama = s.take(/\\begin\{([^}]*)\}/)?.[1] ?? "";
    if (BOXES.has(nama)) return this.box(nama as BoxKind);
    if (LIST_BOXES.has(nama)) {
      const items = this.items();
      this.end(nama);
      return {
        type: "box",
        kind: nama as BoxKind,
        number: "",
        title: [],
        children: [{ type: "list", marker: "number", items }],
      };
    }
    switch (nama) {
      case "itemize":
      case "enumerate":
        return this.list(nama);
      case "center": {
        const children = this.environment(nama);
        return { type: "center", children };
      }
      case "tabular":
        return this.table();
      case "tikzpicture": {
        s.until("\\end{tikzpicture}");
        return {
          type: "figure",
          index: ++this.count.figure,
          source: s.text.slice(awal, s.pos),
          caption: this.caption,
        };
      }
      case "soal":
        return this.exercise();
      default:
        return s.fail(`lingkungan tidak dikenal: ${nama}`, awal);
    }
  }

  /** Kotak CATAT, BACA, KERJAKAN, atau BUKTI, dengan judul opsional. */
  private box(kind: BoxKind): Block {
    const { count } = this;
    const title = this.option();
    let number = "";
    if (kind === "catat") number = `${count.section}.${++count.catat}`;
    if (kind === "kerjakan") number = `${++count.kerjakan}`;
    const luar = this.caption;
    if (title.length > 0) this.caption = plainText(title);
    const children = this.environment(kind);
    this.caption = luar;
    return { type: "box", kind, number, title, children };
  }

  /** `\begin{soal}{tingkat}{menit}\label{…}`. */
  private exercise(): Block {
    const s: Scanner = this.s;
    const awal = s.pos;
    const level = Number(s.group());
    const minutes = Number(s.group());
    if (!(level >= 1 && level <= 4 && minutes > 0))
      s.fail("soal butuh tingkat 1–4 dan estimasi menit", awal);
    const number = ++this.count.soal;
    s.skipSpace();
    if (s.take(/\\label(?=\{)/)) {
      const label = s.group();
      if (this.labels.has(label)) s.fail(`label ganda: ${label}`, awal);
      this.labels.set(label, number);
    }
    return {
      type: "exercise",
      number,
      level,
      minutes,
      children: this.environment("soal"),
    };
  }

  /** `itemize` atau `enumerate`, dengan penanda dari opsi `label=`. */
  private list(nama: "itemize" | "enumerate"): Block {
    const s: Scanner = this.s;
    const akhir = s.optionEnd();
    let marker: Marker = nama === "itemize" ? "bullet" : "number";
    if (akhir !== undefined) {
      const opsi = s.text.slice(s.pos + 1, akhir);
      const dikenal = MARKERS[opsi];
      if (nama === "itemize" || !dikenal)
        s.fail(`opsi daftar tidak dikenal: ${opsi}`);
      marker = dikenal;
      s.pos = akhir + 1;
    }
    const items = this.items();
    this.end(nama);
    return { type: "list", marker, items };
  }

  /** Butir-butir `\item` sampai `\end`. */
  private items(): Block[][] {
    const s: Scanner = this.s;
    const hasil: Block[][] = [];
    s.skipSpace();
    while (s.take(/\\item(?![a-zA-Z])/)) {
      s.skipSpace();
      hasil.push(this.blocks());
    }
    if (hasil.length === 0) s.fail("daftar tanpa \\item");
    return hasil;
  }

  /** `tabular` dengan garis booktabs; baris sebelum `\midrule` pertama menjadi kepala. */
  private table(): Block {
    const s: Scanner = this.s;
    const awal = s.pos;
    const columns = parseColumns(s.group(), (p) => s.fail(p, awal));
    const rows: Inline[][][] = [];
    let kepala = 0;
    for (;;) {
      s.skipSpace();
      const garis = s.take(/\\(toprule|midrule|bottomrule)(?![a-zA-Z])/)?.[1];
      if (garis === "midrule" && kepala === 0) kepala = rows.length;
      if (garis) continue;
      if (s.startsWith("\\end{")) break;
      const baris = s.pos;
      const sel = this.row();
      if (sel.length > columns.length)
        s.fail(
          `baris tabel punya ${sel.length} sel, kolomnya ${columns.length}`,
          baris,
        );
      rows.push(sel);
    }
    this.end("tabular");
    return {
      type: "table",
      columns,
      head: rows.slice(0, kepala),
      body: rows.slice(kepala),
    };
  }

  /** Satu baris tabel sampai `\\` (dibaca) atau `\end` (tidak dibaca). */
  private row(): Inline[][] {
    const s: Scanner = this.s;
    const sel: Inline[][] = [];
    let isi: Inline[] = [];
    for (;;) {
      if (s.done) s.fail("tabel tidak ditutup");
      const akhir = s.startsWith("\\end{") || this.lineBreak();
      if (akhir || s.take(/&/)) {
        sel.push(trimInline(isi));
        isi = [];
        if (akhir) return sel;
      } else {
        isi.push(...this.inline());
      }
    }
  }

  /** `\\` atau `\\[6pt]`. */
  private lineBreak(): boolean {
    return this.s.take(/\\\\(\s*\[-?[\d.]+(pt|em|ex|mm|cm)\])?/) !== undefined;
  }

  /** Argumen opsional `[…]` sebagai teks sebaris; kosong bila tidak ada. */
  private option(): Inline[] {
    const akhir = this.s.optionEnd();
    if (akhir === undefined) return [];
    this.s.pos++;
    const isi = this.inlineUntil(() => this.s.pos >= akhir);
    if (this.s.pos > akhir)
      this.s.fail("`]` di dalam judul harus dibungkus `{…}`", akhir);
    this.s.pos = akhir + 1;
    return isi;
  }

  /** Argumen `{…}` sebagai teks sebaris. */
  private inlineGroup(): Inline[] {
    const s: Scanner = this.s;
    s.skipSpace();
    const awal = s.pos;
    if (!s.take(/\{/)) s.fail("seharusnya ada `{`");
    const isi = this.inlineUntil(() => {
      if (s.done) s.fail("kurung `{` tidak tertutup", awal);
      return s.startsWith("}");
    });
    s.pos++;
    return isi;
  }

  /** Teks sebaris sampai `selesai()`; `\small` berlaku untuk sisa grupnya. */
  private inlineUntil(selesai: () => boolean): Inline[] {
    const s: Scanner = this.s;
    const hasil: Inline[] = [];
    while (!selesai()) {
      if (s.take(/\\small(?![a-zA-Z])\s*/)) {
        const children = this.inlineUntil(selesai);
        hasil.push({ type: "style", style: "small", children });
      } else {
        hasil.push(...this.inline());
      }
    }
    return trimInline(hasil);
  }

  /** Satu potong teks sebaris di posisi sekarang; larik kosong untuk komentar. */
  private inline(): Inline[] {
    const s: Scanner = this.s;
    const awal = s.pos;
    if (s.skipComment()) return [];
    const spasi = s.take(/\s+/);
    if (spasi) {
      if (/\n\s*\n/.test(spasi[0]))
        s.fail("baris kosong di dalam argumen atau sel tabel", awal);
      return [text(" ")];
    }
    const line = s.line();
    if (s.startsWith("$")) {
      if (s.startsWith("$$")) s.fail("pakai \\[ … \\], bukan $$");
      return [{ type: "math", tex: s.inlineMath(), display: false, line }];
    }
    if (s.take(/\\\[/))
      return [{ type: "math", tex: s.until("\\]"), display: true, line }];
    if (s.startsWith("\\begin{align*}")) {
      s.until("\\end{align*}");
      const tex = s.text.slice(awal, s.pos);
      return [{ type: "math", tex, display: true, line }];
    }
    if (s.startsWith("{"))
      return [{ type: "style", style: "plain", children: this.inlineGroup() }];
    if (s.startsWith("\\")) return this.inlineCommand();
    for (const [asal, hasil] of LIGATURES) {
      if (s.startsWith(asal)) {
        s.pos += asal.length;
        return [text(hasil)];
      }
    }
    const biasa = s.take(/[^\\{}$%&#^_~`'\-\s\]]+|[-\]]/);
    if (!biasa) s.fail(`karakter ${s.text[s.pos]} tidak boleh di luar rumus`);
    return [text(biasa[0])];
  }

  /** Perintah sebaris: gaya huruf, simbol, `\ref`, `\kunci`. */
  private inlineCommand(): Inline[] {
    const s: Scanner = this.s;
    const awal = s.pos;
    if (this.lineBreak()) return [{ type: "break" }];
    const nama = s.peekCommand() ?? "";
    s.pos += nama.length + 1;
    const gaya = STYLES[nama as keyof typeof STYLES] as
      (typeof STYLES)[keyof typeof STYLES] | undefined;
    if (gaya)
      return [{ type: "style", style: gaya, children: this.inlineGroup() }];
    const simbol = SYMBOLS[nama];
    if (simbol !== undefined) {
      // Spasi sesudah nama perintah hanya pemisah; TeX tidak mencetaknya.
      if (/^[a-z]/.test(nama)) s.take(/[ \t]*(\n(?!\s*\n)[ \t]*)?/);
      return [text(simbol)];
    }
    if (nama === "ref")
      return [{ type: "ref", label: s.group(), line: s.line(awal) }];
    if (nama === "kunci") {
      s.group();
      return this.inlineGroup();
    }
    return s.fail(`perintah tidak dikenal di luar rumus: \\${nama}`, awal);
  }
}

/** Simpul teks. */
function text(isi: string): Inline {
  return { type: "text", text: isi };
}

/** Buang spasi di ujung dan gabungkan teks yang bersebelahan. */
function trimInline(daftar: Inline[]): Inline[] {
  const hasil: Inline[] = [];
  for (const x of daftar) {
    const akhir = hasil.at(-1);
    if (x.type === "text" && akhir?.type === "text")
      hasil[hasil.length - 1] = text(akhir.text + x.text);
    else hasil.push(x);
  }
  const pertama = hasil[0];
  if (pertama?.type === "text")
    hasil[0] = text(pertama.text.replace(/^[ \n]+/, ""));
  const terakhir = hasil.at(-1);
  if (terakhir?.type === "text")
    hasil[hasil.length - 1] = text(terakhir.text.replace(/[ \n]+$/, ""));
  return hasil.filter((x) => x.type !== "text" || x.text !== "");
}

/** Teks polos untuk atribut dan keterangan gambar; rumus disederhanakan menjadi hurufnya. */
export function plainText(daftar: Inline[]): string {
  return daftar
    .map((x) => {
      if (x.type === "text") return x.text;
      if (x.type === "style") return plainText(x.children);
      if (x.type === "math")
        return x.tex.replace(/\\[a-zA-Z]+\s*|\\.|[{}]/g, "");
      return " ";
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** Spesifikasi kolom `tabular`: `l c r p{…}`, `*{n}{…}`, `|`, dan `@{…}` (diabaikan). */
export function parseColumns(
  spek: string,
  fail: (pesan: string) => never,
): Column[] {
  const s = new Scanner(spek);
  const hasil: Column[] = [];
  let border = false;
  for (;;) {
    s.take(/\s+/);
    if (s.done) return hasil;
    if (s.take(/\|/)) border = true;
    else if (s.take(/@/)) s.group();
    else if (s.take(/\*/)) {
      const n = Number(s.group());
      const ulang = parseColumns(s.group(), fail);
      for (let i = 0; i < n; i++) hasil.push(...ulang);
    } else {
      const huruf = s.take(/[lcrp]/)?.[0];
      if (!huruf) fail(`kolom tabel tidak dikenal: ${spek}`);
      if (huruf === "p") s.group();
      hasil.push({ align: COLUMNS[huruf]!, border });
      border = false;
    }
  }
}
