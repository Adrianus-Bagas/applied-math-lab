import { renderMath } from "./math.js";
import type { Answer, Block, BoxKind, Inline, Marker } from "./nodes.js";
import { LessonError } from "./scanner.js";

/** Yang dibutuhkan perender dari luar pohon modul. */
export interface RenderContext {
  /** id jangkar soal ke-n = id permanen latihannya. */
  exerciseId(number: number): string;
  /** Jawaban KERJAKAN atau soal ke-n. */
  answer(target: Answer["target"], number: number): Answer | undefined;
  /** `\label` → nomor soal. */
  labels: Map<string, number>;
  /** Alamat dan ukuran gambar ke-n. */
  figure(index: number): { src: string; width: number; height: number };
}

const BOX_NAMES: Record<BoxKind, string> = {
  catat: "Catat",
  baca: "Baca",
  kerjakan: "Kerjakan",
  bukti: "Bukti",
  prasyarat: "Cek prasyarat (5 menit)",
  target: "Target: setelah materi ini kamu bisa, tanpa melihat modul…",
  ringkasan: "Ringkasan untuk buku catatan",
};

const LEVEL_NAMES = ["", "mekanis", "konseptual", "bukti", "pemodelan"];

/** Jenis angka `<ol type>`; penanda berkurung diberi kelas supaya CSS menambah kurungnya. */
const OL_TYPES: Record<Exclude<Marker, "bullet">, string> = {
  number: "1",
  "number-bold": "1",
  "number-paren": "1",
  alpha: "a",
  roman: "i",
};

const TAGS = { strong: "strong", em: "em", code: "code", small: "small" };

/** Teks aman untuk isi dan atribut HTML. */
export function escapeHtml(teks: string): string {
  return teks
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Potongan sebaris → HTML. */
export function renderInline(daftar: Inline[], ctx: RenderContext): string {
  return daftar
    .map((x) => {
      switch (x.type) {
        case "text":
          return escapeHtml(x.text);
        case "break":
          return "<br>";
        case "math":
          try {
            return renderMath(x.tex, x.display);
          } catch (e) {
            const pesan = (e as Error).message.replace(/\s+/g, " ");
            throw new LessonError(`rumus: ${pesan}`, x.line);
          }
        case "style": {
          const isi = renderInline(x.children, ctx);
          if (x.style === "plain") return isi;
          return `<${TAGS[x.style]}>${isi}</${TAGS[x.style]}>`;
        }
        case "ref": {
          const n = ctx.labels.get(x.label);
          if (n === undefined)
            throw new LessonError(`\\ref tanpa label: ${x.label}`, x.line);
          return `<a href="#${escapeHtml(ctx.exerciseId(n))}">${n}</a>`;
        }
      }
    })
    .join("");
}

/** Deretan blok → HTML. */
export function renderBlocks(daftar: Block[], ctx: RenderContext): string {
  return daftar.map((b) => renderBlock(b, ctx)).join("\n");
}

/** Satu blok → HTML; kelasnya `lesson-*`, gayanya milik portal. */
function renderBlock(b: Block, ctx: RenderContext): string {
  switch (b.type) {
    case "paragraph":
      return `<p>${renderInline(b.children, ctx)}</p>`;
    case "heading":
      return `<h${b.level} id="bagian-${b.number.replace(".", "-")}"><span class="lesson-number">${b.number}</span> ${renderInline(b.title, ctx)}</h${b.level}>`;
    case "list": {
      const isi = b.items
        .map((x) => `<li>${renderItem(x, ctx)}</li>`)
        .join("\n");
      if (b.marker === "bullet") return `<ul>\n${isi}\n</ul>`;
      return `<ol type="${OL_TYPES[b.marker]}" class="lesson-list-${b.marker}">\n${isi}\n</ol>`;
    }
    case "table":
      return renderTable(b, ctx);
    case "center":
      return `<div class="lesson-center">${renderBlocks(b.children, ctx)}</div>`;
    case "figure": {
      const { src, width, height } = ctx.figure(b.index);
      const alt = `Gambar ${b.index}${b.caption ? `: ${b.caption}` : ""}`;
      return `<img class="lesson-figure" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}">`;
    }
    case "box":
      return renderBox(b, ctx);
    case "exercise": {
      const id = escapeHtml(ctx.exerciseId(b.number));
      return `<article class="lesson-exercise" id="${id}">
<h3><a href="#${id}">Soal ${b.number}</a> <span class="lesson-level lesson-level-${b.level}">L${b.level} ${LEVEL_NAMES[b.level]}</span> <span class="lesson-minutes">±${b.minutes} menit</span></h3>
${renderBlocks(b.children, ctx)}
${renderAnswer("soal", b.number, ctx)}
</article>`;
    }
  }
}

/** Butir daftar satu paragraf ditulis tanpa `<p>` supaya jaraknya rapat. */
function renderItem(isi: Block[], ctx: RenderContext): string {
  const [pertama, ...sisa] = isi;
  if (pertama?.type !== "paragraph") return renderBlocks(isi, ctx);
  return [
    renderInline(pertama.children, ctx),
    ...sisa.map((b) => renderBlock(b, ctx)),
  ].join("\n");
}

/** Tabel di dalam pembungkus yang bisa digeser di layar sempit. */
function renderTable(
  b: Extract<Block, { type: "table" }>,
  ctx: RenderContext,
): string {
  /** Satu baris sel dengan perataan kolomnya. */
  const row = (sel: Inline[][], tag: "th" | "td") =>
    `<tr>${sel
      .map((isi, i) => {
        const { align, border } = b.columns[i]!;
        const kelas = `lesson-${align}${border ? " lesson-border" : ""}`;
        return `<${tag} class="${kelas}">${renderInline(isi, ctx)}</${tag}>`;
      })
      .join("")}</tr>`;
  const kepala =
    b.head.length > 0
      ? `<thead>${b.head.map((r) => row(r, "th")).join("")}</thead>`
      : "";
  return `<div class="lesson-table"><table>${kepala}<tbody>${b.body.map((r) => row(r, "td")).join("")}</tbody></table></div>`;
}

/** Kotak bernama; KERJAKAN membawa jawabannya sendiri. */
function renderBox(
  b: Extract<Block, { type: "box" }>,
  ctx: RenderContext,
): string {
  const id = b.number ? ` id="${b.kind}-${b.number.replace(".", "-")}"` : "";
  const nama = `${BOX_NAMES[b.kind]}${b.number ? ` ${b.number}` : ""}`;
  const judul =
    b.title.length > 0
      ? ` <span class="lesson-box-title">${b.kind === "bukti" ? "Ide: " : ""}${renderInline(b.title, ctx)}</span>`
      : "";
  return `<section class="lesson-box lesson-${b.kind}"${id}>
<p class="lesson-box-name"><strong>${nama}</strong>${judul}</p>
${renderBlocks(b.children, ctx)}${b.kind === "bukti" ? '\n<p class="lesson-qed">∎</p>' : ""}${b.kind === "kerjakan" ? `\n${renderAnswer("kerjakan", Number(b.number), ctx)}` : ""}
</section>`;
}

/** Jawaban tertutup di bawah soalnya; `<details>` jalan tanpa JavaScript. */
function renderAnswer(
  target: Answer["target"],
  number: number,
  ctx: RenderContext,
): string {
  const jawaban = ctx.answer(target, number);
  if (!jawaban) return "";
  return `<details class="lesson-answer"><summary>Buka jawaban (setelah kamu kerjakan di kertas)</summary>
${renderBlocks(jawaban.children, ctx)}
</details>`;
}
