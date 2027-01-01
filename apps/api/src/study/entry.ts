/** Satu nilai atau satu catatan dari portal. Bentuknya sama di apps/web dan otomasi. */
export type StudyEntry = {
  id: string;
  unit: string;
  /** ISO 8601 UTC menurut jam perangkat. */
  waktu: string;
} &
  /** `nilai` kosong = nilai sebelumnya dibatalkan. */
  (
    | {
        jenis: "nilai";
        latihan: string;
        nilai: "b" | "s" | "x" | "-" | "?" | "";
      }
    | { jenis: "catatan"; teks: string }
  );

/** Kiriman terbanyak dalam satu permintaan. */
export const MAX_ENTRIES = 50;
const MAX_TEXT = 4000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const UNIT = /^[a-z0-9]+(-[a-z0-9]+){1,5}$/;

/** Benar bila teks adalah waktu dalam bentuk persis keluaran `Date.toISOString()`. */
function isTimestamp(x: unknown): x is string {
  return (
    typeof x === "string" &&
    /^\d{4}-/.test(x) &&
    !Number.isNaN(Date.parse(x)) &&
    new Date(x).toISOString() === x
  );
}

/**
 * Periksa satu kiriman dan ambil hanya field yang dikenal; `undefined` bila bentuknya salah.
 * Apakah unit dan latihannya benar-benar ada diperiksa `otomasi`, yang memegang daftar unit.
 */
export function parseEntry(x: unknown): StudyEntry | undefined {
  if (typeof x !== "object" || x === null) return undefined;
  const { id, unit, waktu, jenis, latihan, nilai, teks } = x as Record<
    string,
    unknown
  >;
  if (typeof id !== "string" || !UUID.test(id)) return undefined;
  if (typeof unit !== "string" || unit.length > 60 || !UNIT.test(unit))
    return undefined;
  if (!isTimestamp(waktu)) return undefined;
  const dasar = { id, unit, waktu };

  if (jenis === "nilai") {
    if (typeof latihan !== "string" || !latihan.startsWith(`${unit}-`))
      return undefined;
    if (!/^-l[1-4]-\d{2}$/.test(latihan.slice(unit.length))) return undefined;
    if (typeof nilai !== "string" || !/^[bsx?-]?$/.test(nilai))
      return undefined;
    return {
      ...dasar,
      jenis,
      latihan,
      nilai: nilai as "b" | "s" | "x" | "-" | "?" | "",
    };
  }
  if (jenis === "catatan") {
    // Postgres menolak karakter NUL di jsonb.
    if (typeof teks !== "string" || teks.includes("\0")) return undefined;
    if (!teks.trim() || teks.length > MAX_TEXT) return undefined;
    return { ...dasar, jenis, teks };
  }
  return undefined;
}
