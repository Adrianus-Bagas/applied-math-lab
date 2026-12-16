---
name: mui-pipeline
description: WAJIB dimuat untuk setiap pesan yang diawali kata "mui" (mis. "mui status macet", "mui draf macet S3Model"). Menjalankan pipeline video "Matematika untuk Indonesia" lewat pipeline/jalan.sh. Kata setelah perintah adalah NAMA EPISODE (macet, cabai, weton, ...), bukan kata biasa.
version: 1.6.0
requires_toolsets: [terminal]
---
# MUI Pipeline

Sumber skill: repo `applied-math-lab/kanal/pipeline/hermes/mui-pipeline/SKILL.md` (T10c, U05). Logika ada di skrip, bukan di agen.

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u mui /home/mui/applied-math-lab/kanal/pipeline/jalan.sh <perintah> [ep] [arg]
```

Pesan user berbentuk `mui <perintah> [ep] [arg]`. Buang kata `mui`, lalu teruskan sisanya apa adanya ke `jalan.sh`.

| Pesan user | Perintah |
|---|---|
| "mui status macet" | `status macet` |
| "mui vo mangsa" (rekam semua scene yang belum ada) | `vo mangsa` |
| "mui vo mangsa S3" (rekam ulang satu scene) | `vo mangsa S3` |
| "mui draf macet" (semua scene) | `draf macet` |
| "mui draf macet S3Model" | `draf macet S3Model` |
| "mui final macet" | `final macet` |
| "mui batal macet" | `batal macet` |
| "mui antrean" | `antrean` |
| "mui jadwal" (jadwal tayang + tahap semua episode) | `jadwal` |
| "mui bersih macet" | `bersih macet` |
| "mui tandai macet naskah" (gerbang manual) | `tandai macet naskah` |

Tahap sah untuk `tandai`: ide, lds, naskah, verifikasi, vo, animasi, render_draf, qa, render_final, paket, unggah.

## Aturan

1. Jangan menjalankan perintah lain sebagai `mui`, jangan membaca `/home/mui`, jangan mengubah repo. Pipeline sendiri yang mengirim klip, pesan, dan tautan Drive ke Telegram.
2. `draf` jalan di latar (±2–3 mnt per episode, ±20 dtk per scene). Balas dengan baris "Dimulai: ..." lalu berhenti — jangan menunggu atau polling log.
3. `vo` memakai kredit ElevenLabs: jalankan hanya bila user menulis "mui vo <ep>" secara eksplisit, satu kali per pesan, jangan diulang bila gagal. Jalan di latar (±1–3 mnt); audio per scene dikirim pipeline ke Telegram. Balas baris "Dimulai: ..." lalu berhenti.
4. `final` adalah gerbang manual: jalankan hanya bila user menulis "mui final <ep>" secara eksplisit. Render final berjalan pukul 23:07 WIB (cron); beri tahu user.
5. Bila keluaran berisi "DITOLAK", sampaikan apa adanya dan tanyakan maksud user. Jangan mencoba variasi lain.
6. Langsung jalankan perintah yang diminta. Jangan memeriksa `status` lebih dulu: "belum ada status" itu normal untuk episode yang belum pernah diproses. Validasi nama episode/scene dilakukan `jalan.sh` (keluaran "DITOLAK"). Tanya hanya bila pesan user sendiri tidak jelas.
7. Gerbang yang tidak pernah dijalankan agen: verifikasi sumber, persetujuan take VO, unggah ke YouTube.
8. `jadwal` jalan langsung (tanpa ep); teruskan keluarannya apa adanya, jangan diringkas atau diubah.
9. Pesan final pipeline menyebut gambar postingan bila ada; tidak perlu ditambah agen.
