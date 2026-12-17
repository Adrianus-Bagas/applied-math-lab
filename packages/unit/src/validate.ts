import { ownedIds, type Unit } from "./types.js";

/** Akses ke isi repo; dipisah supaya aturan bisa diuji tanpa menyentuh disk. */
export interface Repo {
  /** Benar bila jalur itu ada dan berupa folder. */
  hasFolder(jalur: string): boolean;
  /** `undefined` bila berkas tidak ada. */
  read(jalur: string): string | undefined;
}

const AWALAN: Record<Unit["pilar"], RegExp> = {
  belajar: /^[a-z]\d+(-mg\d{2,3})?-m[12]$/,
  kanal: /^[a-z]\d+-/,
  lab: /^lab-/,
};

const BENTUK: Record<Unit["pilar"], Unit["bentuk"][]> = {
  belajar: ["m1", "m2"],
  kanal: ["episode", "shorts", "kilas-balik"],
  lab: ["fitur", "mini-lab"],
};

/** Aturan untuk satu unit: awalan id, bentuk, anak, folder sumber, dan jadwal tayang. */
function validateOne(
  unit: Unit,
  repo: Repo,
  jadwal: Map<string, string> | undefined,
): string[] {
  const galat: string[] = [];
  const { id, pilar } = unit;

  if (!AWALAN[pilar].test(id))
    galat.push(`id tidak mengikuti awalan pilar ${pilar} (ADR-016 §5.3)`);
  if (!BENTUK[pilar].includes(unit.bentuk)) {
    galat.push(`bentuk ${unit.bentuk} bukan untuk pilar ${pilar}`);
  }
  for (const v of unit.video ?? []) {
    if (
      !v.id.startsWith(`${id}-v`) ||
      !/^\d+$/.test(v.id.slice(id.length + 2))
    ) {
      galat.push(`id video ${v.id} harus ${id}-v<n>`);
    }
  }
  for (const l of unit.latihan ?? []) {
    const awalan = `${id}-${l.level.toLowerCase()}-`;
    if (
      !l.id.startsWith(awalan) ||
      !/^\d{2}$/.test(l.id.slice(awalan.length))
    ) {
      galat.push(`id latihan ${l.id} harus ${awalan}<nn>`);
    }
  }

  const { sumber } = unit;
  if (!sumber) {
    if (pilar !== "lab") galat.push(`sumber wajib untuk pilar ${pilar}`);
    return galat;
  }
  if (!sumber.startsWith(`${pilar}/`))
    galat.push(`sumber harus di dalam ${pilar}/`);
  if (!repo.hasFolder(sumber)) {
    galat.push(`folder sumber tidak ada: ${sumber}`);
    return galat;
  }
  if (pilar !== "kanal") return galat;

  const ep = sumber.split("/").at(-1) ?? "";
  if (unit.bentuk === "shorts") {
    for (const { nama } of unit.video ?? []) {
      const [episode, kelas] = nama.split("/");
      const kode = repo.read(`${sumber}/${ep}.py`) ?? "";
      if (
        episode !== ep ||
        !kelas ||
        !new RegExp(`^class ${kelas}\\(`, "m").test(kode)
      ) {
        galat.push(`kelas Shorts tidak ditemukan: ${nama}`);
      }
    }
  } else if (
    jadwal &&
    unit.status === "aktif" &&
    jadwal.get(ep) !== unit.tayang
  ) {
    galat.push(
      `tayang ${unit.tayang ?? "(kosong)"} berbeda dengan jadwal.yaml: ${jadwal.get(ep) ?? "(tidak ada)"}`,
    );
  }
  return galat;
}

/**
 * Aturan yang melibatkan lebih dari satu berkas (LAB-ADR-016 §5.3).
 *
 * @param idLama id unit dan anak pada commit dasar; tidak satu pun boleh hilang.
 */
export function validateUnits(
  daftar: { berkas: string; unit: Unit }[],
  repo: Repo,
  opsi: { jadwal?: Map<string, string>; idLama?: string[] } = {},
): string[] {
  const galat: string[] = [];
  const pemilik = new Map<string, string>();
  const idUnit = new Set(daftar.map(({ unit }) => unit.id));

  for (const { berkas, unit } of daftar) {
    if (berkas !== `${unit.id}.toml`)
      galat.push(`${berkas}: nama berkas harus ${unit.id}.toml`);
    for (const id of ownedIds(unit)) {
      const lain = pemilik.get(id);
      if (lain !== undefined)
        galat.push(`${berkas}: id ${id} sudah dipakai di ${lain}`);
      else pemilik.set(id, berkas);
    }
    for (const kunci of ["prasyarat", "terkait", "menggantikan"] as const) {
      for (const tujuan of unit[kunci]) {
        if (!idUnit.has(tujuan))
          galat.push(
            `${berkas}: ${kunci} menunjuk unit yang tidak ada: ${tujuan}`,
          );
        if (tujuan === unit.id)
          galat.push(`${berkas}: ${kunci} menunjuk dirinya sendiri`);
      }
    }
    galat.push(
      ...validateOne(unit, repo, opsi.jadwal).map((g) => `${berkas}: ${g}`),
    );
  }
  for (const id of opsi.idLama ?? []) {
    if (!pemilik.has(id))
      galat.push(`id permanen hilang: ${id} (pakai status = "pensiun")`);
  }
  return galat;
}
