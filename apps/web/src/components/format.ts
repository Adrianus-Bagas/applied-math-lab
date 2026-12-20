/** Angka gaya Indonesia (koma desimal, titik ribuan) dengan banyak desimal tetap. */
export function fmt(x: number, digits = 0): string {
  return x.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Rupiah dibulatkan: Rp7.233.270. */
export function rp(x: number): string {
  return `Rp${fmt(Math.round(x) || 0)}`;
}

/** Pecahan sebagai persen: 0,0347 → "3,47%". */
export function pct(x: number, digits = 2): string {
  return `${fmt(x * 100, digits)}%`;
}
