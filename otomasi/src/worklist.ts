import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import type { Context } from "./context.js";
import { daysBetween } from "./dates.js";
import type { GradeEvent } from "./grade-store.js";
import { computeScore, type Grade } from "./score.js";

/**
 * Daftar kerja tugas Claude (U08d D4).
 *
 * VPS menulis `mui-catatan/tugas-claude.txt` setiap `segarkan`; tugas harian Claude membacanya dulu
 * dan berhenti bila isinya `KOSONG`, tanpa memasang Node, TeX, atau uv. Setiap baris dihitung dari
 * bukti (berkas, nilai, umpan, branch `vps/hasil`), jadi baris hilang sendiri begitu pekerjaannya
 * masuk `main` atau ditandai di `selesai/`.
 */

/** Nama berkas daftar kerja di mui-catatan. */
export const BERKAS_DAFTAR = "tugas-claude.txt";
/** Modul yang belum ditulis dan dikirim dalam sekian hari dianggap terlambat. */
export const HARI_TERLAMBAT = 3;

/** Jenis baris, urut prioritas: yang mengancam kiriman lebih dulu. */
export const JENIS = [
  "TERLAMBAT",
  "CUES",
  "ERRATA",
  "CATATAN",
  "LAPOR",
  "REMEDIAL",
  "ANIMASI",
] as const;
export type WorkKind = (typeof JENIS)[number];

/** Satu baris daftar kerja. */
export interface WorkItem {
  jenis: WorkKind;
  /** Yang dikerjakan: id unit, id latihan, jalur umpan, folder video. */
  sasaran: string;
  /** Keterangan singkat untuk manusia. */
  ket?: string;
}

/** Satu materi Belajar bertanggal kirim, dengan bukti yang relevan. */
export interface MaterialState {
  unit: Unit;
  tex: boolean;
  terkirim: boolean;
}

/** Nilai terakhir satu latihan beserta waktunya (ISO). */
export interface GradeAt {
  nilai: Grade;
  waktu: string;
}

/** Satu umpan dari Telegram (`mui catatan`, `mui lapor`). */
export interface FeedbackItem {
  /** Jalur relatif di mui-catatan: `umpan/<berkas>`. */
  jalur: string;
  jenis: "catatan" | "lapor";
  unit?: string;
  waktu: string;
}

/** Video Belajar yang animasinya perlu menyesuaikan cues terbaru. */
export interface AnimationNeed {
  folder: string;
  unit: string;
  scene: string[];
}

/** Semua bukti untuk menyusun daftar kerja; diisi `collectWorklist`, dibuat langsung di tes. */
export interface WorklistInput {
  /** Hari ini, `YYYY-MM-DD` WIB. */
  hari: string;
  /** Materi bertanggal kirim, urut tanggal. */
  materi: MaterialState[];
  /** id unit → id latihan → nilai terakhir. */
  nilai: Map<string, Map<string, GradeAt>>;
  umpan: FeedbackItem[];
  /** Unit Belajar (catatan unit kanal tidak masuk daftar: naskah kanal disetujui Bagas). */
  unitBelajar: ReadonlySet<string>;
  /** sasaran → waktu `selesai` terakhir (ISO). */
  selesai: ReadonlyMap<string, string>;
  /** `cues.json` yang di `vps/hasil` berbeda dari `main`. */
  cues: string[];
  animasi: AnimationNeed[];
}

/** Sasaran `selesai/` untuk satu baris; baris berbukti berkas tidak butuh penanda. */
export function doneKey(item: WorkItem): string | undefined {
  if (item.jenis === "CATATAN" || item.jenis === "LAPOR") return item.sasaran;
  if (item.jenis === "ERRATA") return `errata/${item.sasaran}`;
  if (item.jenis === "REMEDIAL") return `remedial/${item.sasaran}`;
  return undefined;
}

/** Benar bila ada penanda selesai yang lebih baru dari kejadian `waktu`. */
function doneAfter(
  selesai: ReadonlyMap<string, string>,
  kunci: string,
  waktu: string,
): boolean {
  const t = selesai.get(kunci);
  return t !== undefined && Date.parse(t) >= Date.parse(waktu);
}

/** Susun daftar kerja dari bukti. Fungsi murni: bukti yang sama selalu memberi daftar yang sama. */
export function buildWorklist(b: WorklistInput): WorkItem[] {
  const hasil: WorkItem[] = [];

  for (const m of b.materi) {
    const kirim = m.unit.kirim!;
    if (!m.tex && !m.terkirim && daysBetween(b.hari, kirim) <= HARI_TERLAMBAT)
      hasil.push({
        jenis: "TERLAMBAT",
        sasaran: m.unit.id,
        ket: `kirim ${kirim}`,
      });
  }

  for (const f of b.cues) hasil.push({ jenis: "CUES", sasaran: f });

  for (const [, latihan] of [...b.nilai].sort(([a], [c]) => a.localeCompare(c)))
    for (const [id, n] of [...latihan].sort(([a], [c]) => a.localeCompare(c)))
      if (n.nilai === "?" && !doneAfter(b.selesai, `errata/${id}`, n.waktu))
        hasil.push({ jenis: "ERRATA", sasaran: id });

  for (const u of [...b.umpan].sort((a, c) => a.jalur.localeCompare(c.jalur))) {
    if (b.selesai.has(u.jalur)) continue;
    if (u.jenis === "lapor") hasil.push({ jenis: "LAPOR", sasaran: u.jalur });
    else if (u.unit && b.unitBelajar.has(u.unit))
      hasil.push({ jenis: "CATATAN", sasaran: u.jalur, ket: u.unit });
  }

  b.materi.forEach((m, i) => {
    const nilai = b.nilai.get(m.unit.id);
    const berikut = b.materi[i + 1];
    if (!nilai || !berikut || !berikut.tex || berikut.terkirim) return;
    const skor = computeScore(
      m.unit.latihan ?? [],
      new Map([...nilai].map(([id, n]) => [id, n.nilai])),
    );
    const terakhir = [...nilai.values()]
      .map((n) => n.waktu)
      .sort()
      .at(-1)!;
    if (
      skor.putusan === "remedial" &&
      !doneAfter(b.selesai, `remedial/${m.unit.id}`, terakhir)
    )
      hasil.push({
        jenis: "REMEDIAL",
        sasaran: m.unit.id,
        ket: `→ ${berikut.unit.id}`,
      });
  });

  for (const a of b.animasi)
    hasil.push({
      jenis: "ANIMASI",
      sasaran: a.folder,
      ket: `${a.scene.join(",")} ${a.unit}`,
    });

  return hasil;
}

const KEPALA = [
  "# Daftar kerja tugas Claude (U08d). Ditulis VPS setiap segarkan; jangan diedit.",
  "# Format baris: JENIS sasaran [keterangan]. Aturannya: otomasi/tugas/harian.md.",
];

/** Isi berkas: kepala, waktu, lalu satu baris per pekerjaan atau `KOSONG`. */
export function formatWorklist(
  item: readonly WorkItem[],
  diperbarui: string,
): string {
  const badan = item.length
    ? item.map((i) => [i.jenis, i.sasaran, i.ket].filter(Boolean).join(" "))
    : ["KOSONG"];
  return [...KEPALA, `# diperbarui ${diperbarui}`, ...badan, ""].join("\n");
}

/** Baris pekerjaan saja (tanpa komentar), untuk membandingkan isi lama dan baru. */
function body(isi: string): string {
  return isi
    .split("\n")
    .filter((b) => b && !b.startsWith("#"))
    .join("\n");
}

/**
 * Tulis daftar kerja bila isinya berubah. Waktu di kepala hanya diperbarui bersama isinya, supaya
 * `segarkan` tiap 30 menit tidak membuat commit kosong di mui-catatan.
 *
 * @returns `true` bila berkas ditulis.
 */
export function saveWorklist(
  catatan: string,
  item: readonly WorkItem[],
  diperbarui: string,
): boolean {
  const berkas = path.join(catatan, BERKAS_DAFTAR);
  const baru = formatWorklist(item, diperbarui);
  if (existsSync(berkas) && body(readFileSync(berkas, "utf8")) === body(baru))
    return false;
  writeFileSync(berkas, baru);
  return true;
}

/** Berkas JSON di satu folder mui-catatan, urut nama (= urut waktu). */
function readEvents<T>(catatan: string, folder: string): [string, T][] {
  const tempat = path.join(catatan, folder);
  if (!existsSync(tempat)) return [];
  return readdirSync(tempat)
    .filter((b) => b.endsWith(".json"))
    .sort()
    .flatMap((b): [string, T][] => {
      try {
        return [
          [b, JSON.parse(readFileSync(path.join(tempat, b), "utf8")) as T],
        ];
      } catch {
        console.error(`${folder}/${b}: bukan JSON, dilewati`);
        return [];
      }
    });
}

/** Nilai terakhir tiap latihan semua unit, beserta waktunya. */
export function loadGradeHistory(
  catatan: string,
): Map<string, Map<string, GradeAt>> {
  const hasil = new Map<string, Map<string, GradeAt>>();
  const kejadian = readEvents<GradeEvent>(catatan, "nilai")
    .map(([, k]) => k)
    .sort((a, b) => Date.parse(a.waktu) - Date.parse(b.waktu));
  for (const k of kejadian) {
    const unit = hasil.get(k.unit) ?? new Map<string, GradeAt>();
    for (const [id, nilai] of Object.entries(k.hasil))
      unit.set(id, { nilai, waktu: k.waktu });
    hasil.set(k.unit, unit);
  }
  return hasil;
}

/** Umpan `mui catatan` dan `mui lapor`. */
export function loadFeedback(catatan: string): FeedbackItem[] {
  return readEvents<{ jenis?: string; unit?: string; waktu: string }>(
    catatan,
    "umpan",
  ).flatMap(([b, k]) =>
    k.jenis === "catatan" || k.jenis === "lapor"
      ? [
          {
            jalur: `umpan/${b}`,
            jenis: k.jenis,
            ...(k.unit ? { unit: k.unit } : {}),
            waktu: k.waktu,
          },
        ]
      : [],
  );
}

/** Penanda selesai yang ditulis tugas Claude di `selesai/` (U08d D5). */
export interface DoneEvent {
  versi: 1;
  waktu: string;
  /** Yang diselesaikan: `umpan/<berkas>`, `errata/<id latihan>`, `remedial/<id unit>`. */
  sasaran: string[];
  /** Untuk Bagas, dikirim VPS ke Telegram sekali. */
  tanggapan: string;
  /** PR atau commit yang memuat perubahannya, bila ada. */
  commit?: string;
}

/** Periksa bentuk penanda; teksnya ditulis sesi Claude, jadi tetap diperiksa. */
function isDoneEvent(k: unknown): k is DoneEvent {
  const e = k as Partial<DoneEvent>;
  return (
    e?.versi === 1 &&
    typeof e.waktu === "string" &&
    !Number.isNaN(Date.parse(e.waktu)) &&
    Array.isArray(e.sasaran) &&
    e.sasaran.every((s) => typeof s === "string") &&
    typeof e.tanggapan === "string"
  );
}

/** Semua penanda selesai yang sah, `[nama berkas, isi]`. */
export function loadDone(catatan: string): [string, DoneEvent][] {
  return readEvents<unknown>(catatan, "selesai").filter(
    (x): x is [string, DoneEvent] => {
      if (isDoneEvent(x[1])) return true;
      console.error(`selesai/${x[0]}: bentuk tidak sah, dilewati`);
      return false;
    },
  );
}

/** sasaran → waktu selesai terakhir. */
export function doneTimes(selesai: [string, DoneEvent][]): Map<string, string> {
  const hasil = new Map<string, string>();
  for (const [, k] of selesai)
    for (const s of k.sasaran) {
      const lama = hasil.get(s);
      if (!lama || Date.parse(k.waktu) > Date.parse(lama))
        hasil.set(s, k.waktu);
    }
  return hasil;
}

/**
 * `cues.json` di `vps/hasil` yang isinya berbeda dari `main` (OTOMASI_V3 §3): perlu dipindahkan
 * Claude. Branch yang tidak ada atau tidak terjangkau = tidak ada pekerjaan.
 */
export function pendingCues(k: Context): string[] {
  const { akar } = k.config;
  const git = (...arg: string[]) => k.run("git", arg, { cwd: akar }).trim();
  const cabang = "refs/remotes/origin/vps/hasil";
  try {
    git("fetch", "-q", "--prune", "origin");
    if (!git("rev-parse", "--verify", "-q", cabang)) return [];
  } catch {
    return [];
  }
  return git("diff", "--name-only", `HEAD...${cabang}`)
    .split("\n")
    .filter((f) => f.endsWith("/cues.json"))
    .filter((f) => {
      try {
        return (
          git("rev-parse", `${cabang}:${f}`) !== git("rev-parse", `HEAD:${f}`)
        );
      } catch {
        return true;
      }
    })
    .map((f) => path.dirname(f));
}

/** Kelas scene `S<n>…` di berkas animasi: kode scene → isi kelas. */
function sceneClasses(py: string): Map<string, string> {
  const hasil = new Map<string, string>();
  const kepala = [...py.matchAll(/^class\s+(S\d+)[A-Za-z0-9_]*\s*\(/gm)];
  kepala.forEach((m, i) => {
    const akhir = kepala[i + 1]?.index ?? py.length;
    if (!hasil.has(m[1]!)) hasil.set(m[1]!, py.slice(m.index, akhir));
  });
  return hasil;
}

/**
 * Scene yang sudah punya cues tetapi animasinya belum mengikuti VO: kelasnya belum ada, belum
 * memakai `self.ke(i)`, atau indeks `ke` terbesar tidak sama dengan jumlah kalimat di cues (naskah
 * direkam ulang dengan jumlah kalimat lain). Pola mode VO: `S1Masalah` di `mg03_proyeksi.py`.
 */
export function scenesNeedingAnimation(
  cues: Record<string, { kalimat?: unknown[] }>,
  py: string,
): string[] {
  const kelas = sceneClasses(py);
  return Object.keys(cues)
    .filter((s) => /^S\d+$/.test(s))
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
    .filter((s) => {
      const isi = kelas.get(s);
      const ke = [...(isi ?? "").matchAll(/self\.ke\(\s*(\d+)\s*\)/g)].map(
        (m) => Number(m[1]),
      );
      return (
        ke.length === 0 || Math.max(...ke) !== (cues[s]!.kalimat?.length ?? 0)
      );
    });
}

/**
 * Video Belajar yang scene-nya sudah bersuara tetapi animasinya belum mode VO. Hanya materi yang
 * belum dikirim; video yang sudah terkirim tidak diubah diam-diam.
 */
export function animationNeeds(
  akar: string,
  video: { folder: string; nama: string; unit: Unit }[],
  hari: string,
): AnimationNeed[] {
  return video
    .filter((v) => !v.unit.kirim || v.unit.kirim >= hari)
    .flatMap((v) => {
      const cues = path.join(akar, v.folder, "cues.json");
      if (!existsSync(cues)) return [];
      const py = path.join(akar, v.folder, `${v.nama}.py`);
      const scene = scenesNeedingAnimation(
        JSON.parse(readFileSync(cues, "utf8")) as Record<
          string,
          { kalimat?: unknown[] }
        >,
        existsSync(py) ? readFileSync(py, "utf8") : "",
      );
      return scene.length ? [{ folder: v.folder, unit: v.unit.id, scene }] : [];
    });
}
