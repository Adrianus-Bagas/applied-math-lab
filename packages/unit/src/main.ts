#!/usr/bin/env node
// Periksa semua unit/*.toml: node dist/main.js [--dasar <commit>] [--akar <folder repo>]
// Kode keluar: 0 lolos, 1 ada pelanggaran, 2 salah pakai.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buatPembaca } from "./baca.js";
import { bacaJadwal } from "./jadwal.js";
import { periksa, type Repo } from "./periksa.js";
import { idMilik, type Unit } from "./tipe.js";

const { dasar, akar } = argumen();
const bacaUnit = buatPembaca(
  fileURLToPath(
    new URL("../../../contracts/unit/unit.v1.schema.json", import.meta.url),
  ),
);

const repo: Repo = {
  adaFolder: (j) =>
    statSync(path.join(akar, j), { throwIfNoEntry: false })?.isDirectory() ??
    false,
  baca: (j) =>
    existsSync(path.join(akar, j))
      ? readFileSync(path.join(akar, j), "utf8")
      : undefined,
};

const galat: string[] = [];
const daftar: { berkas: string; unit: Unit }[] = [];
const isi = repo.adaFolder("unit")
  ? readdirSync(path.join(akar, "unit")).sort()
  : [];
for (const berkas of isi) {
  if (!berkas.endsWith(".toml")) {
    galat.push(`${berkas}: folder unit/ hanya untuk berkas .toml`);
    continue;
  }
  const hasil = bacaUnit(repo.baca(`unit/${berkas}`) ?? "");
  if (hasil.unit) daftar.push({ berkas, unit: hasil.unit });
  galat.push(...hasil.galat.map((g) => `${berkas}: ${g}`));
}

const teksJadwal = repo.baca("kanal/docs/jadwal.yaml");
// Berkas yang strukturnya rusak belum punya id; perbaiki dulu sebelum aturan antarberkas.
if (galat.length === 0) {
  galat.push(
    ...periksa(daftar, repo, {
      ...(teksJadwal === undefined ? {} : { jadwal: bacaJadwal(teksJadwal) }),
      idLama: dasar ? idPada(dasar) : [],
    }),
  );
}

if (galat.length > 0) {
  console.error(galat.map((g) => `GAGAL ${g}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `${daftar.length} unit lolos${dasar ? ` (dibandingkan dengan ${dasar.slice(0, 7)})` : ""}`,
  );
}

function argumen(): { dasar: string | undefined; akar: string } {
  try {
    const { values } = parseArgs({
      options: { dasar: { type: "string" }, akar: { type: "string" } },
    });
    if (values.dasar && !/^[0-9a-f]{7,40}$/.test(values.dasar)) {
      throw new Error("--dasar harus SHA commit");
    }
    return {
      dasar: values.dasar || undefined,
      akar: path.resolve(
        values.akar ?? fileURLToPath(new URL("../../..", import.meta.url)),
      ),
    };
  } catch (e) {
    console.error(`SALAH PAKAI: ${(e as Error).message}`);
    process.exit(2);
  }
}

/** Semua id pada commit dasar. Commit yang tidak terbaca = galat, bukan dianggap kosong. */
function idPada(commit: string): string[] {
  const git = (...arg: string[]) =>
    execFileSync("git", ["-C", akar, ...arg], { encoding: "utf8" });
  return git("ls-tree", "--name-only", commit, "unit/")
    .split("\n")
    .filter((j) => j.endsWith(".toml"))
    .flatMap((j) => {
      const { unit } = bacaUnit(git("show", `${commit}:${j}`));
      return unit ? idMilik(unit) : [path.basename(j, ".toml")];
    });
}
