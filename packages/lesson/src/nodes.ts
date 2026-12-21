/** Pohon hasil baca satu modul `bmt.cls`. Teks sudah bersih dari LaTeX; rumus tetap LaTeX. */

export type Inline =
  | { type: "text"; text: string }
  | { type: "math"; tex: string; display: boolean; line: number }
  | {
      type: "style";
      style: "strong" | "em" | "code" | "small" | "plain";
      children: Inline[];
    }
  | { type: "ref"; label: string; line: number }
  | { type: "break" };

/** Penanda butir daftar, sesuai opsi `label=` di LaTeX. */
export type Marker =
  "bullet" | "number" | "number-bold" | "number-paren" | "alpha" | "roman";

export type BoxKind =
  | "catat"
  | "baca"
  | "kerjakan"
  | "bukti"
  | "prasyarat"
  | "target"
  | "ringkasan";

export type Block =
  | { type: "paragraph"; children: Inline[] }
  | { type: "heading"; level: 2 | 3; number: string; title: Inline[] }
  | { type: "list"; marker: Marker; items: Block[][] }
  | { type: "table"; columns: Column[]; head: Inline[][][]; body: Inline[][][] }
  | { type: "center"; children: Block[] }
  | { type: "figure"; index: number; source: string; caption: string }
  | {
      type: "box";
      kind: BoxKind;
      /** Nomor cetak: `3.2` untuk CATAT, `4` untuk KERJAKAN, kosong untuk lainnya. */
      number: string;
      title: Inline[];
      children: Block[];
    }
  | {
      type: "exercise";
      number: number;
      level: number;
      minutes: number;
      children: Block[];
    };

export interface Column {
  align: "left" | "center" | "right";
  /** Ada garis tegak di sebelah kiri kolom ini. */
  border: boolean;
}

/** Jawaban di bagian kunci; dipasangkan ke KERJAKAN atau soal lewat jenis dan nomornya. */
export interface Answer {
  target: "kerjakan" | "soal";
  number: number;
  children: Block[];
  line: number;
}

export interface LessonTree {
  code: string;
  title: Inline[];
  estimate: Inline[];
  usedIn: Inline[];
  body: Block[];
  exercises: Block[];
  answers: Answer[];
  /** `\label` → nomor soal. */
  labels: Map<string, number>;
}
