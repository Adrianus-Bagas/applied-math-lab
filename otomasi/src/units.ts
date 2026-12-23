import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createReader, type Unit } from "@lab/unit";
import type { Exercise } from "./score.js";

/** Nama berkas unit tanpa `.toml`. */
function listUnitIds(akar: string): string[] {
  return readdirSync(path.join(akar, "unit"))
    .filter((b) => b.endsWith(".toml"))
    .map((b) => b.slice(0, -".toml".length))
    .sort();
}

/** Baca dan periksa satu `unit/<id>.toml`. */
function readUnit(akar: string, id: string): Unit {
  const { unit, galat } = createReader(
    path.join(akar, "contracts/unit/unit.v1.schema.json"),
  )(readFileSync(path.join(akar, "unit", `${id}.toml`), "utf8"));
  if (!unit) throw new Error(`${id}.toml: ${galat.join("; ")}`);
  return unit;
}

/** Semua unit belajar aktif yang punya latihan. */
export function listStudyUnits(akar: string): Unit[] {
  return listUnitIds(akar)
    .map((id) => readUnit(akar, id))
    .filter(
      (u) => u.pilar === "belajar" && u.status === "aktif" && u.latihan?.length,
    );
}

/**
 * Semua materi Belajar aktif yang bertanggal kirim, termasuk yang baru didaftarkan tanpa latihan
 * (tugas produksi mendaftarkan minggu depan lebih dulu, U08d). Dipakai pra-cek, kiriman, dan daftar
 * kerja Claude, supaya modul yang ditunggu terlihat sebelum ditulis.
 */
export function listDatedMaterials(akar: string): Unit[] {
  return listUnitIds(akar)
    .map((id) => readUnit(akar, id))
    .filter((u) => u.pilar === "belajar" && u.status === "aktif" && u.kirim);
}

/** Unit kanal aktif yang menjadi satu video utuh (bukan Shorts, yang dibuat bersama episodenya). */
export function listEpisodes(akar: string): Unit[] {
  return listUnitIds(akar)
    .map((id) => readUnit(akar, id))
    .filter(
      (u) =>
        u.pilar === "kanal" && u.status === "aktif" && u.bentuk !== "shorts",
    );
}

/** Nama folder episode: `kanal/episodes/cabai` → `cabai`. */
export function episodeName(unit: Unit): string {
  return path.basename(unit.sumber ?? "");
}

/** Cari episode dari id unit (`a2-cabai`) atau nama foldernya (`cabai`). */
export function findEpisode(akar: string, id: string): Unit {
  const cari = id.toLowerCase();
  const unit = listEpisodes(akar).find(
    (u) => u.id === cari || episodeName(u) === cari,
  );
  if (!unit)
    throw new Error(`episode tidak ada di unit/: ${id} (sudah di-merge?)`);
  return unit;
}

/** Cocokkan id unit, atau kode di sampul PDF (`mg03-m1` untuk `f1-mg03-m1`). */
function matchUnit(akar: string, id: string): Unit {
  const cocok = listUnitIds(akar).filter(
    (u) => u === id || (/^mg\d/.test(id) && u.endsWith(`-${id}`)),
  );
  if (cocok.length !== 1) throw new Error(`unit tidak ada: ${id}`);
  return readUnit(akar, cocok[0]!);
}

/** Cari unit apa saja: id, kode sampul PDF, atau nama episode. */
export function findAnyUnit(akar: string, id: string): Unit {
  const cari = id.toLowerCase();
  return (
    listEpisodes(akar).find((u) => episodeName(u) === cari) ??
    matchUnit(akar, cari)
  );
}

/**
 * Cari unit dan latihan yang dimaksud. `id` boleh id unit, id latihan, atau kode di sampul PDF
 * (`mg03-m1` untuk `f1-mg03-m1`).
 *
 * Nama berkas diambil dari isi folder, bukan dari masukan, karena masukan datang dari Telegram.
 */
export function findUnit(
  akar: string,
  id: string,
): { unit: Unit; latihan: Exercise[] } {
  const anak = /-l\d-\d{2}$/.exec(id)?.[0] ?? "";
  const idUnit = id.slice(0, id.length - anak.length);
  const unit = matchUnit(akar, idUnit);
  const semua = unit.latihan ?? [];
  const latihan = anak ? semua.filter((l) => l.id === unit.id + anak) : semua;
  if (latihan.length === 0) throw new Error(`tidak ada latihan untuk ${id}`);
  return { unit, latihan };
}

/** Satu video yang dirender runner: episode kanal, atau video di dalam materi Belajar. */
export interface Video {
  pilar: "kanal" | "belajar";
  unit: Unit;
  /** Nama folder: `cabai`, `mg03_proyeksi`. */
  nama: string;
  /** Folder di repo: `kanal/episodes/cabai`, `belajar/video/mg03_proyeksi`. */
  folder: string;
  /** Kunci job: id unit episode, atau id anak video Belajar (`f1-mg03-m1-v1`). */
  kunci: string;
}

/** Video dari unit episode kanal. */
export function episodeVideo(unit: Unit): Video {
  const nama = episodeName(unit);
  return {
    pilar: "kanal",
    unit,
    nama,
    folder: `kanal/episodes/${nama}`,
    kunci: unit.id,
  };
}

/** Semua video Belajar yang terdaftar di unit materi aktif, termasuk unit yang belum punya latihan. */
export function listStudyVideos(akar: string): Video[] {
  // Unit minggu depan didaftarkan tugas produksi tanpa latihan, tetapi naskah videonya sudah ada.
  const unit = new Map(
    [...listStudyUnits(akar), ...listDatedMaterials(akar)].map((u) => [
      u.id,
      u,
    ]),
  );
  return [...unit.values()].flatMap((unit) =>
    (unit.video ?? [])
      .filter((v) => /^[a-z0-9_]{2,40}$/.test(v.nama))
      .map((v) => ({
        pilar: "belajar" as const,
        unit,
        nama: v.nama,
        folder: `belajar/video/${v.nama}`,
        kunci: v.id,
      })),
  );
}

/**
 * Cari video dari masukan Telegram: id atau nama folder episode (`a2-cabai`, `cabai`), atau video
 * Belajar lewat id anaknya (`f1-mg03-m1-v1`), namanya (`mg03_proyeksi`), atau id materi bila materi
 * itu punya tepat satu video (`f1-mg03-m1`, `mg03-m1`).
 */
export function findVideo(akar: string, id: string): Video {
  const cari = id.toLowerCase();
  const belajar = listStudyVideos(akar).filter(
    (v) =>
      v.kunci === cari ||
      v.nama === cari ||
      v.unit.id === cari ||
      (/^mg\d/.test(cari) && v.unit.id.endsWith(`-${cari}`)),
  );
  if (belajar.length === 1) return belajar[0]!;
  if (belajar.length > 1)
    throw new Error(
      `${id} punya beberapa video: ${belajar.map((v) => v.nama).join(", ")}`,
    );
  return episodeVideo(findEpisode(akar, id));
}
