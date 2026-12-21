import type { Unit } from "@lab/unit";

/** Nama blok kurikulum menurut awalan id unit (KURIKULUM-V2 §2). */
const BLOCKS: Record<string, string> = {
  f1: "Fondasi I",
  j1: "Harga pangan",
  f2: "Fondasi II",
  j2: "Epidemi",
  f3: "Fondasi III",
  j3: "Banjir",
};

export interface StudyWeek {
  name: string;
  units: Unit[];
}

/** Minggu belajar dari id: `p1-m1` → "Prasyarat 1", `f1-mg03-m2` → "Fondasi I · Minggu 3". */
export function weekName(id: string): string {
  const prasyarat = /^p(\d+)-m\d$/.exec(id);
  if (prasyarat) return `Prasyarat ${prasyarat[1]}`;
  const minggu = /^([a-z]\d+)-mg0*(\d+)-m\d$/.exec(id);
  if (!minggu) throw new Error(`id unit belajar tidak dikenal: ${id}`);
  const [, blok, nomor] = minggu;
  return `${BLOCKS[blok] ?? blok.toUpperCase()} · Minggu ${nomor}`;
}

/** Unit terurut tanggal kirim lalu id; unit tanpa tanggal di akhir. */
export function sortUnits(units: Unit[]): Unit[] {
  const key = (u: Unit) => `${u.kirim ?? "9999"} ${u.id}`;
  return [...units].sort((a, b) => (key(a) < key(b) ? -1 : 1));
}

/** Kelompok per minggu, mengikuti urutan `sortUnits`. */
export function groupByWeek(units: Unit[]): StudyWeek[] {
  const weeks = new Map<string, Unit[]>();
  for (const u of sortUnits(units)) {
    const name = weekName(u.id);
    weeks.set(name, [...(weeks.get(name) ?? []), u]);
  }
  return [...weeks].map(([name, isi]) => ({ name, units: isi }));
}

/** "2027-01-04" → "Senin, 4 Januari 2027". */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}
