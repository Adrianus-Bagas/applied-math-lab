# Instans Solomon VRPTW (100 pelanggan)

Data pembanding dari literatur untuk MealOps (MO-2.3b). Kode pembacanya ada di `services/mealops/py/src/mealops/solomon/`.

| Path                     | Isi                                                                   |
| ------------------------ | --------------------------------------------------------------------- |
| `raw/*.txt`              | 56 instans (C1, C2, R1, R2, RC1, RC2), byte persis seperti unduhan    |
| `raw/solutions/c101.txt` | Solusi detail BKS C101 (SINTEF, Hasle & Kloster)                      |
| `SHA256SUMS`             | Sidik jari semua file di `raw/`; diperiksa tes                        |
| `bks.csv`                | Tabel BKS: `instance`, `vehicles`, `distance`, `reference` (56 baris) |

## Sumber

- Instans dan solusi detail: SINTEF, _VRPTW benchmark, 100 customers_, <https://www.sintef.no/projectweb/top/vrptw/100-customers/> (zip cadangan definisi instans). Diunduh 2026-12-10.
- `bks.csv` disalin dari tabel yang sama pada 2026-12-10. Objektif hierarkis: (1) jumlah kendaraan, (2) total jarak; jarak Euclid presisi double, total dibulatkan ke 2 desimal.
- Catatan SINTEF yang sudah diterapkan di `bks.csv`: r111 = 1096.73 (bukan 1096.72); r205 = 994.43 dan rc101 = 1696.95 (nilai lama 994.42 dan 1696.94 dianggap salah bulat). Sufiks `b` di nama tabel SINTEF dibuang.

## Aturan

- `raw/` tidak boleh diubah, termasuk akhir baris. `.gitattributes` menandai `datasets/**/raw/**` sebagai `-text`, dan prettier mengabaikan `**/raw/`. Bila ada file yang sengaja diganti, buat ulang `SHA256SUMS` dari folder ini: `find raw -type f | sort | xargs sha256sum > SHA256SUMS`.
- Penskalaan ke bilangan bulat (`c = ⌈S·d⌉`, jam dikali `S`, bawaan `S = 10 000`) dan alasannya: docstring `scaling.py` dan `PROGRESS.md` (MO-2.3b).
- BKS bisa berubah bila ada rekor baru. Bila `bks.csv` diperbarui, catat tanggal dan sumbernya di sini.
