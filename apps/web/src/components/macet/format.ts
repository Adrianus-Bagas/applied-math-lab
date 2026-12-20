/** Angka gaya Indonesia (koma desimal, titik ribuan) dengan banyak desimal tetap. */
export function fmt(x: number, digits = 0): string {
  return x.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
