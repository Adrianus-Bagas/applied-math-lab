import type { Unit } from "@lab/unit";
import type { Figure } from "./figures.js";
import { readFigure } from "./figures.js";
import type { Block, LessonTree } from "./nodes.js";
import { parseLesson } from "./parser.js";
import { type RenderContext, renderBlocks, renderInline } from "./render.js";

/** Modul siap tampil; semua field `*Html` sudah di-escape. */
export interface Lesson {
  code: string;
  titleHtml: string;
  estimateHtml: string;
  usedInHtml: string;
  bodyHtml: string;
  /** Bagian latihan per blok; `id` hanya ada pada soal (= id permanen latihannya). */
  exercises: { id?: string; html: string }[];
  /** Daftar isi: hanya `\section`. */
  sections: { id: string; number: string; titleHtml: string }[];
}

export interface LessonSource {
  tex: string;
  unit: Unit;
  /** Isi `gambar-<n>.svg` di folder modul; `undefined` bila tidak ada. */
  readSvg(index: number): string | undefined;
  /** Alamat gambar di halaman. Bawaan: data URI, supaya HTML berdiri sendiri. */
  figureSrc?(index: number, figure: Figure): string;
}

/** Semua blok di pohon, termasuk yang bersarang di kotak, daftar, dan jawaban. */
export function allBlocks(tree: LessonTree): Block[] {
  /** Blok itu sendiri lalu isinya. */
  const walk = (b: Block): Block[] => {
    if (b.type === "list") return [b, ...b.items.flat().flatMap(walk)];
    if (b.type === "center" || b.type === "box" || b.type === "exercise")
      return [b, ...b.children.flatMap(walk)];
    return [b];
  };
  return [
    ...tree.body,
    ...tree.exercises,
    ...tree.answers.flatMap((a) => a.children),
  ].flatMap(walk);
}

/** Aturan antara modul, kuncinya, dan unitnya; daftar kosong = lolos. */
export function validateLesson(tree: LessonTree, unit: Unit): string[] {
  const galat: string[] = [];
  const folder = unit.sumber?.split("/").at(-1);
  if (tree.code !== folder)
    galat.push(`\\kode{${tree.code}} berbeda dengan folder ${folder}`);

  const blok = allBlocks(tree);
  const soal = blok.filter((b) => b.type === "exercise");
  const kerjakan = blok.filter(
    (b) => b.type === "box" && b.kind === "kerjakan",
  );
  for (const [target, jumlah] of [
    ["kerjakan", kerjakan.length],
    ["soal", soal.length],
  ] as const) {
    const nomor = tree.answers
      .filter((a) => a.target === target)
      .map((a) => a.number);
    for (let n = 1; n <= jumlah; n++) {
      const banyak = nomor.filter((x) => x === n).length;
      if (banyak !== 1) galat.push(`${target} ${n} punya ${banyak} jawaban`);
    }
    for (const n of nomor)
      if (n > jumlah) galat.push(`jawaban untuk ${target} ${n} yang tidak ada`);
  }

  // Nomor di id latihan = nomor soal di modul (LAB-ADR-016 §8 no. 4).
  const daftar = unit.latihan ?? [];
  if (daftar.length !== soal.length)
    galat.push(
      `modul punya ${soal.length} soal, unit mencatat ${daftar.length} latihan`,
    );
  for (const s of soal) {
    const akhiran = `-l${s.level}-${String(s.number).padStart(2, "0")}`;
    if (!daftar.some((l) => l.id === `${unit.id}${akhiran}`))
      galat.push(`soal ${s.number} (L${s.level}) tidak ada di [[latihan]]`);
  }
  return galat;
}

/** Baca, periksa, dan render satu modul. Melempar `Error` dengan semua pelanggarannya. */
export function buildLesson(source: LessonSource): Lesson {
  const { unit } = source;
  const tree = parseLesson(source.tex);
  const galat = validateLesson(tree, unit);

  const gambar = new Map<number, Figure>();
  for (const b of allBlocks(tree)) {
    if (b.type !== "figure") continue;
    try {
      const svg = source.readSvg(b.index);
      if (svg === undefined) throw new Error("SVG belum dibuat");
      gambar.set(b.index, readFigure(svg, b.source));
    } catch (e) {
      galat.push(`gambar ${b.index}: ${(e as Error).message}`);
    }
  }
  if (galat.length > 0) throw new Error(galat.join("\n"));

  const src = source.figureSrc ?? ((_, f) => dataUri(f.svg));
  const ctx: RenderContext = {
    exerciseId: (n) => {
      const akhiran = `-${String(n).padStart(2, "0")}`;
      return unit.latihan!.find((l) => l.id.endsWith(akhiran))!.id;
    },
    answer: (target, n) =>
      tree.answers.find((a) => a.target === target && a.number === n),
    labels: tree.labels,
    figure: (n) => {
      const f = gambar.get(n)!;
      return { src: src(n, f), width: f.width, height: f.height };
    },
  };
  return {
    code: tree.code,
    titleHtml: renderInline(tree.title, ctx),
    estimateHtml: renderInline(tree.estimate, ctx),
    usedInHtml: renderInline(tree.usedIn, ctx),
    bodyHtml: renderBlocks(tree.body, ctx),
    exercises: tree.exercises.map((b) => ({
      ...(b.type === "exercise" ? { id: ctx.exerciseId(b.number) } : {}),
      html: renderBlocks([b], ctx),
    })),
    sections: tree.body
      .filter((b) => b.type === "heading" && b.level === 2)
      .map((b) => {
        const { number, title } = b as Extract<Block, { type: "heading" }>;
        return {
          id: `bagian-${number}`,
          number,
          titleHtml: renderInline(title, ctx),
        };
      }),
  };
}

/** SVG sebagai alamat gambar; di dalam `<img>` skrip SVG tidak pernah jalan. */
function dataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
