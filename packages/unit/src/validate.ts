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

/** Aturan untuk satu unit: awalan id, bentuk, anak, tanggal, dan folder sumber. */
function validateOne(unit: Unit, repo: Repo): string[] {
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

  // Tanggal ISO terurut sama dengan urutan teksnya.
  const { tayang, posting, tenggat } = unit;
  if (posting && !(tayang && posting >= tayang))
    galat.push(`posting ${posting} harus pada atau sesudah tayang`);
  const terbit = tayang ?? unit.kirim;
  if (tenggat && terbit && tenggat > terbit)
    galat.push(`tenggat ${tenggat} melewati tanggal terbit ${terbit}`);

  // Modul Belajar ikut publik, jadi bacaan pendampingnya dicatat sebelum dikirim (ADR-016 §4).
  const adaBuku = (unit.rujukan ?? []).some((r) => r.jenis !== "data");
  if (pilar === "belajar" && unit.status === "aktif" && unit.kirim && !adaBuku)
    galat.push("materi yang dikirim wajib punya rujukan buku atau artikel");

  const { sumber } = unit;
  if (!sumber) {
    if (pilar !== "lab") galat.push(`sumber wajib untuk pilar ${pilar}`);
    return galat;
  }
  if (!sumber.startsWith(`${pilar}/`))
    galat.push(`sumber harus di dalam ${pilar}/`);
  // Unit belajar didaftarkan sebelum modulnya pindah; aturan folder aktif begitu belajar/ ada (U08c).
  if (pilar === "belajar" && !repo.hasFolder("belajar")) return galat;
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
  }
  return galat;
}

/**
 * Satu siklus di graf prasyarat, atau `undefined` bila urutan belajarnya sah (graf tanpa siklus).
 *
 * Algoritma Kahn: ambil berulang-ulang unit yang semua prasyaratnya sudah diambil. Bila ada yang
 * tersisa, tiap sisa punya prasyarat yang juga tersisa, jadi berjalan mundur pasti mengulang satu
 * unit; lintasan di antara dua kunjungannya adalah siklus.
 */
export function findPrerequisiteCycle(daftar: Unit[]): string[] | undefined {
  const sisa = new Map(daftar.map((u) => [u.id, u.prasyarat]));
  /** Prasyarat yang belum diambil; id yang tidak ada dilaporkan aturan lain. */
  const pending = (id: string) => sisa.get(id)!.find((p) => sisa.has(p));
  for (let maju = true; maju;) {
    maju = false;
    for (const id of [...sisa.keys()])
      if (pending(id) === undefined) maju = sisa.delete(id);
  }
  const jalur: string[] = [];
  let kini = sisa.keys().next().value;
  if (kini === undefined) return undefined;
  while (!jalur.includes(kini)) {
    jalur.push(kini);
    kini = pending(kini)!;
  }
  // Dibalik supaya terbaca prasyarat → unit yang membutuhkannya.
  return [...jalur.slice(jalur.indexOf(kini)), kini].reverse();
}

/**
 * Aturan yang melibatkan lebih dari satu berkas (LAB-ADR-016 §5.3).
 *
 * @param idLama id unit dan anak pada commit dasar; tidak satu pun boleh hilang.
 */
export function validateUnits(
  daftar: { berkas: string; unit: Unit }[],
  repo: Repo,
  idLama: string[] = [],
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
    galat.push(...validateOne(unit, repo).map((g) => `${berkas}: ${g}`));
  }
  const siklus = findPrerequisiteCycle(daftar.map(({ unit }) => unit));
  if (siklus) galat.push(`prasyarat melingkar: ${siklus.join(" → ")}`);
  for (const id of idLama) {
    if (!pemilik.has(id))
      galat.push(`id permanen hilang: ${id} (pakai status = "pensiun")`);
  }
  return galat;
}
