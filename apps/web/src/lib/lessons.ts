import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { buildLesson, figureName, type Lesson } from "@lab/lesson";
import { createReader, directPrerequisites, type Unit } from "@lab/unit";

import { sortUnits } from "./study-week";

/** Akar monorepo; `next build` dan `next dev` jalan dari apps/web. */
const root = path.join(process.cwd(), "..", "..");

/** Semua unit Belajar aktif, terurut tanggal kirim. Hanya dipakai saat build (portal statis). */
export function studyUnits(): Unit[] {
  const readUnit = createReader(
    path.join(root, "contracts", "unit", "unit.v1.schema.json"),
  );
  const folder = path.join(root, "unit");
  const units = readdirSync(folder)
    .filter((f) => f.endsWith(".toml"))
    .map((f) => {
      const { unit, galat } = readUnit(
        readFileSync(path.join(folder, f), "utf8"),
      );
      if (!unit) throw new Error(`unit/${f}: ${galat.join("; ")}`);
      return unit;
    });
  return sortUnits(
    units.filter((u) => u.pilar === "belajar" && u.status === "aktif"),
  );
}

/** Berkas `.tex` modul; unit boleh terdaftar sebelum modulnya ditulis. */
function texFile(unit: Unit): string {
  const folder = path.join(root, unit.sumber ?? "");
  return path.join(folder, `${path.basename(folder)}.tex`);
}

/** Benar bila modulnya sudah ada, jadi halamannya dibuat. */
export function hasLesson(unit: Unit): boolean {
  return existsSync(texFile(unit));
}

/** Konversi satu modul; galat konversi menggagalkan build. */
export function loadLesson(unit: Unit): Lesson {
  const berkas = texFile(unit);
  return buildLesson({
    unit,
    tex: readFileSync(berkas, "utf8"),
    readSvg: (n) => {
      const svg = path.join(path.dirname(berkas), figureName(n));
      return existsSync(svg) ? readFileSync(svg, "utf8") : undefined;
    },
  });
}

/** Unit prasyarat langsung (reduksi transitif), dalam urutan belajar. */
export function prerequisitesOf(unit: Unit, units: Unit[]): Unit[] {
  const ids = directPrerequisites(units).get(unit.id) ?? [];
  return units.filter((u) => ids.includes(u.id));
}
