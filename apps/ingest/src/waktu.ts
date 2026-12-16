// Semua tanggal di arsip dan sumber harga memakai WIB (UTC+7, tanpa daylight saving).
const OFFSET_WIB_MS = 7 * 3_600_000;
const HARI_MS = 86_400_000;

/** ISO lokal WIB tanpa offset, misalnya 2026-12-16T15:30:00. */
export function isoWib(t: Date): string {
  return new Date(t.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 19);
}

export const tanggalWib = (t: Date): string => isoWib(t).slice(0, 10);

export function tanggalSah(s: string): boolean {
  const t = new Date(`${s}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(t.getTime()) &&
    t.toISOString().startsWith(s)
  );
}

export function geserHari(tanggal: string, n: number): string {
  const t = Date.parse(`${tanggal}T00:00:00Z`) + n * HARI_MS;
  return new Date(t).toISOString().slice(0, 10);
}

/** Senin sampai Jumat; libur nasional tidak dikenali. */
export function hariKerja(tanggal: string): boolean {
  const h = new Date(`${tanggal}T00:00:00Z`).getUTCDay();
  return h >= 1 && h <= 5;
}

export function hariKerjaSebelum(tanggal: string): string {
  let t = geserHari(tanggal, -1);
  while (!hariKerja(t)) t = geserHari(t, -1);
  return t;
}

/** Pecah rentang menjadi potongan per tahun kalender. */
export function perTahun(dari: string, sampai: string): [string, string][] {
  const hasil: [string, string][] = [];
  for (let y = +dari.slice(0, 4); y <= +sampai.slice(0, 4); y++) {
    const a = `${y}-01-01`;
    const b = `${y}-12-31`;
    hasil.push([dari > a ? dari : a, sampai < b ? sampai : b]);
  }
  return hasil;
}
