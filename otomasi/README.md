# otomasi

Runner VPS untuk Belajar dan Kanal (rancangan: U07). Dibangun bertahap; saat ini baru berisi nilai belajar (U08a). Antrean, timer, dan skill Hermes menyusul di U08b.

## Nilai

```bash
just build-konten
node otomasi/dist/main.js nilai p1-m1 'bbsxb-?' --catatan ~/mui-catatan
node otomasi/dist/main.js nilai p1-m1-l3-01 b --catatan ~/mui-catatan   # satu soal, dikerjakan ulang
```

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

## Dek Anki

`renderDeck` menulis berkas teks impor Anki dengan GUID = `id` latihan, jadi impor ulang memperbarui kartu tanpa mengubah jadwal review-nya.
