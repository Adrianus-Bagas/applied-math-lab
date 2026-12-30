---
name: mui-otomasi
description: WAJIB dimuat untuk setiap pesan yang diawali kata "mui" (mis. "mui status macet", "mui draf macet S3", "mui vo mg03_proyeksi S2", "mui pdf p2-m1", "mui nilai p1-m1 bbsxb-?", "mui lapor ..."). Menjalankan runner "Matematika untuk Indonesia" lewat otomasi/vps/mui.sh. Kata setelah perintah adalah NAMA EPISODE, NAMA VIDEO, KODE MATERI, atau ID UNIT (macet, cabai, mg03_proyeksi, P2-M1, p1-m1, ...), bukan kata biasa.
version: 3.2.0
requires_toolsets: [terminal]
---

# MUI Otomasi

Sumber: repo `applied-math-lab`, `otomasi/hermes/mui-otomasi/SKILL.md`. Logika dan validasi ada di runner, bukan di agen.

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u mui /home/mui/applied-math-lab/otomasi/vps/mui.sh <perintah> [argumen]
```

Buang kata `mui` dari pesan, lalu teruskan sisanya. Setiap argumen diapit tanda kutip tunggal.

| Pesan user                                           | Argumen                             |
| ---------------------------------------------------- | ----------------------------------- |
| "mui jadwal", "mui antrean"                          | `jadwal`, `antrean`                 |
| "mui status macet"                                   | `status 'macet'`                    |
| "mui vo mangsa" (scene yang naskahnya belum direkam) | `vo 'mangsa'`                       |
| "mui vo mangsa S3" (rekam ulang satu scene)          | `vo 'mangsa' 'S3'`                  |
| "mui draf macet", "mui draf macet S3"                | `draf 'macet'`, `draf 'macet' 'S3'` |
| "mui final macet"                                    | `final 'macet'`                     |
| "mui batal macet"                                    | `batal 'macet'`                     |
| "mui tandai macet unggah" (atau `naskah`, `qa`)      | `tandai 'macet' 'unggah'`           |
| "mui nilai p1-m1 bbsxb-?"                            | `nilai 'p1-m1' 'bbsxb-?'`           |
| "mui vo mg03_proyeksi S2" (video Belajar)            | `vo 'mg03_proyeksi' 'S2'`           |
| "mui pdf P2-M1" (PDF draf materi)                    | `pdf 'P2-M1'`                       |
| "mui ujiemail P2-M1" (email [UJI], tidak dicatat)    | `ujiemail 'P2-M1'`                  |
| "mui kirim P2-M1" (email materi sekarang)            | `kirim 'P2-M1'`                     |
| "mui ujiulang P2-M1" (email [UJI] "Ulang soal")      | `ujiulang 'P2-M1'`                  |

## Teks bebas: `lapor` dan `catatan`

Teks dikirim lewat stdin dengan heredoc berkutip, persis seperti ini. Salin teks user apa adanya, tanpa diringkas atau dikoreksi:

```
sudo -u mui /home/mui/applied-math-lab/otomasi/vps/mui.sh lapor <<'MUI_TEKS_SELESAI'
<teks user>
MUI_TEKS_SELESAI
```

"mui catatan p1-m1 <teks>" memakai `catatan 'p1-m1'` dengan cara yang sama. Jangan pernah menaruh teks user sebagai argumen atau di dalam tanda kutip ganda: `$`, tanda kutip, dan backtick di dalamnya akan dijalankan shell.

## Aturan

1. Jangan menjalankan perintah lain sebagai `mui`, jangan membaca `/home/mui`, jangan mengubah repo. Runner sendiri yang mengirim klip, audio, dan tautan Drive ke Telegram.
2. `draf` dan `vo` masuk antrean. Balas dengan keluarannya lalu berhenti; jangan menunggu atau memeriksa log.
3. `vo` memakai kredit ElevenLabs: jalankan hanya bila user menulis "mui vo ..." secara eksplisit, satu kali per pesan, dan jangan diulang bila gagal.
4. `final` berarti user menyatakan lolos QA: jalankan hanya bila user menulis "mui final ..." secara eksplisit. Render berjalan pukul 23.07 WIB.
   4a. `kirim` mengirim email materi dan mencatatnya terkirim: jalankan hanya bila user menulis "mui kirim ..." secara eksplisit, satu kali per pesan.
5. Bila keluaran berisi "DITOLAK", sampaikan apa adanya. Jangan mencoba variasi lain.
6. Langsung jalankan perintah yang diminta, tanpa memeriksa `status` dulu.
7. Teruskan keluaran `jadwal`, `status`, `antrean`, dan `nilai` apa adanya, tanpa diringkas.
8. Yang tidak pernah dilakukan agen: memverifikasi sumber, menyetujui take VO, mengunggah ke YouTube.
9. Pesan yang diawali "bmt" bukan untuk skill ini (sampai peralihan 8 Jan 2027 dilayani `bmt-pipeline`, sesudahnya `bmt-alias`).
