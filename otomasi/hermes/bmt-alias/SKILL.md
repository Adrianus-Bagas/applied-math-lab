---
name: bmt-alias
description: WAJIB dimuat untuk setiap pesan yang diawali kata "bmt" (mis. "bmt status", "bmt pdf P2-M1", "bmt vo mg03_proyeksi S2", "bmt lapor nilai p1-m1 bbsxb-?"). Menerjemahkan perintah lama Belajar Matematika Terapan ke runner "mui" (otomasi/vps/mui.sh). Berlaku sampai 31 Maret 2027.
version: 1.0.0
requires_toolsets: [terminal]
---

# BMT → MUI (alias peralihan)

Sumber: repo `applied-math-lab`, `otomasi/hermes/bmt-alias/SKILL.md` (U08c). Dipasang saat peralihan 8 Jan 2027, menggantikan skill `bmt-pipeline`. Logika dan validasi ada di runner, bukan di agen.

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u mui /home/mui/applied-math-lab/otomasi/vps/mui.sh <perintah> [argumen]
```

Buang kata `bmt`, terjemahkan perintahnya menurut tabel, lalu teruskan argumennya. Setiap argumen diapit tanda kutip tunggal. Di akhir balasan tambahkan satu baris: "Mulai sekarang pakai: mui <perintah baru>".

| Pesan lama                                        | Argumen ke mui.sh                |
| ------------------------------------------------- | -------------------------------- |
| "bmt status", "bmt rencana", "bmt daftar"         | `jadwal`                         |
| "bmt pdf P2-M1"                                   | `pdf 'P2-M1'`                    |
| "bmt vo mg03_proyeksi", "bmt vo mg03_proyeksi S2" | `vo 'mg03_proyeksi'` (+ `'S2'`)  |
| "bmt video mg03_proyeksi [Scene]", "bmt cek …"    | `draf 'mg03_proyeksi'` (+ scene) |
| "bmt final mg03_proyeksi"                         | `final 'mg03_proyeksi'`          |
| "bmt qa mg03_proyeksi"                            | `tandai 'mg03_proyeksi' 'qa'`    |
| "bmt uji-email P2-M1"                             | `ujiemail 'P2-M1'`               |
| "bmt kirim P2-M1"                                 | `kirim 'P2-M1'`                  |
| "bmt lapor nilai p1-m1 bbsxb-?"                   | `nilai 'p1-m1' 'bbsxb-?'`        |

`bmt uji-email` tanpa kode: minta kodenya, jangan menebak.

## Teks bebas: `lapor` dan `catatan`

"bmt lapor <teks>" (selain `lapor nilai`) dan "bmt catatan <KODE|video> <teks>" memakai `lapor` dan `catatan '<KODE|video>'`. Teks dikirim lewat stdin dengan heredoc berkutip, persis seperti ini, tanpa diringkas atau dikoreksi:

```
sudo -u mui /home/mui/applied-math-lab/otomasi/vps/mui.sh catatan 'Mg04-M1' <<'MUI_TEKS_SELESAI'
<teks user>
MUI_TEKS_SELESAI
```

Jangan pernah menaruh teks user sebagai argumen atau di dalam tanda kutip ganda.

## Aturan

1. "bmt setuju …" tidak dipakai lagi: balas bahwa gerbang naskah Belajar kini cek mesin, tanpa menjalankan apa pun.
2. `vo`, `final`, dan `kirim` dijalankan hanya bila user menulisnya secara eksplisit, satu kali per pesan, dan tidak diulang bila gagal.
3. Bila keluaran berisi "DITOLAK", sampaikan apa adanya. Jangan mencoba variasi lain.
4. Jangan menjalankan perintah lain sebagai `mui`, jangan membaca `/home/mui`, jangan mengubah repo.
5. Setelah 31 Maret 2027 skill ini dicopot; pesan "bmt" dijawab dengan petunjuk memakai "mui".
