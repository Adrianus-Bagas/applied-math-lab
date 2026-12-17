# otomasi

Runner VPS untuk Belajar dan Kanal (rancangan: U07). Dibangun bertahap; saat ini baru berisi nilai belajar (U08a). Antrean, timer, dan skill Hermes menyusul di U08b.

## Perintah

```bash
just build-konten
node otomasi/dist/main.js nilai p1-m1 'bbsxb-?' --catatan ~/mui-catatan
node otomasi/dist/main.js nilai p1-m1-l3-06 b --catatan ~/mui-catatan     # Soal 6 dikerjakan ulang
node otomasi/dist/main.js impor <repo BMT>/umpan/lapor --catatan ~/mui-catatan
node otomasi/dist/main.js dek ~/dek p1-m1 --belajar <repo BMT> --catatan ~/mui-catatan
```

Kode di sampul PDF juga diterima: `mg03-m1` = `f1-mg03-m1`.

## Nilai

Satu huruf per soal, menurut urutan `[[latihan]]` di `unit/<id>.toml`: `b` benar, `s` sebagian, `x` salah, `-` tidak dikerjakan, `?` curiga kunci salah. Skor = Σ w·v / Σ w dengan w = 1–4 untuk L1–L4 dan v = 1, ½, 0; soal `-` dan `?` tidak dihitung.

| Keadaan                    | Putusan       |
| -------------------------- | ------------- |
| bobot soal `-` > 1/3 total | `kurang-data` |
| skor < 70%                 | `remedial`    |
| selain itu                 | `lanjut`      |

## Repo privat `mui-catatan`

Nilai, umpan, dan keputusan tidak pernah masuk repo publik ini. Satu kejadian = satu berkas baru, sehingga push dari VPS dan Claude tidak bentrok; nilai terakhir diperoleh dengan melipat kejadian menurut waktu.

```text
mui-catatan/
├── nilai/<waktu UTC>__<id unit>.json
├── umpan/
├── keputusan/
├── terkirim.tsv
└── kredit.tsv
```

## Impor laporan

Sampai runner baru jalan (U08b), nilai dikirim lewat `bmt lapor nilai <id> <kode>`. `impor` mengambil baris `nilai …` dari laporan itu dengan waktu laporannya, sehingga boleh dijalankan berulang dan tidak menimpa nilai yang lebih baru.

## Id latihan

`<id unit>-l<level>-<nn>` dengan `nn` = **nomor soal di modul**, jadi `p1-m1-l3-06` adalah Soal 6. Id ini permanen. `review = false` pada soal L1–L2 berarti soalnya butuh data dari bagian lain modul, sehingga tidak bisa berdiri sendiri sebagai kartu.

## Dek Anki

Kartu dibuat dari soal dan jawaban di `.tex`. `dek` menolak unit yang jumlah, level, atau nomor soalnya berbeda dengan modul. GUID = `id` latihan, jadi impor ulang memperbarui kartu tanpa mengubah jadwal review-nya. Soal bernilai `s` atau `x` diberi tag `ulang`.
