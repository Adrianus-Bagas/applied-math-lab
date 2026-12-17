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
  const cocok = listUnitIds(akar).filter(
    (u) => u === idUnit || (/^mg\d/.test(idUnit) && u.endsWith(`-${idUnit}`)),
  );
  if (cocok.length !== 1) throw new Error(`unit tidak ada: ${idUnit}`);
  const unit = readUnit(akar, cocok[0]!);
  const semua = unit.latihan ?? [];
  const latihan = anak ? semua.filter((l) => l.id === unit.id + anak) : semua;
  if (latihan.length === 0) throw new Error(`tidak ada latihan untuk ${id}`);
  return { unit, latihan };
}
