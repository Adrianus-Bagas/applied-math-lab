import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createReader, type Unit } from "@lab/unit";

/**
 * Cari unit dari id unit atau id latihannya.
 *
 * Id datang dari Telegram, jadi polanya diperiksa sebelum dipakai sebagai nama berkas.
 */
export function findUnit(akar: string, id: string): Unit {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    throw new Error("id hanya boleh berisi huruf kecil, angka, dan tanda -");
  }
  const idUnit = id.replace(/-l\d-\d{2}$/, "");
  const berkas = path.join(akar, "unit", `${idUnit}.toml`);
  if (!existsSync(berkas)) throw new Error(`unit tidak ada: ${idUnit}`);
  const readUnit = createReader(
    path.join(akar, "contracts/unit/unit.v1.schema.json"),
  );
  const { unit, galat } = readUnit(readFileSync(berkas, "utf8"));
  if (!unit) throw new Error(`${idUnit}.toml: ${galat.join("; ")}`);
  return unit;
}
