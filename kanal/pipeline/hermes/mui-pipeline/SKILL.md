---
name: mui-pipeline
description: WAJIB dimuat untuk setiap pesan yang diawali kata "mui" (mis. "mui status macet", "mui draf macet S3Model"). Menjalankan pipeline video "Matematika untuk Indonesia" lewat pipeline/jalan.sh. Kata setelah perintah adalah NAMA EPISODE (macet, cabai, weton, ...), bukan kata biasa.
version: 1.3.0
requires_toolsets: [terminal]
---
# MUI Pipeline

Sumber skill: repo `mui-anim/pipeline/hermes/mui-pipeline/SKILL.md` (T10c). Logika ada di skrip, bukan di agen.

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u mui /home/mui/mui-anim/pipeline/jalan.sh <perintah> [ep] [arg]
```

Pesan user berbentuk `mui <perintah> [ep] [arg]`. Buang kata `mui`, lalu teruskan sisanya apa adanya ke `jalan.sh`.

| Pesan user | Perintah |
|---|---|
| "mui status macet" | `status macet` |
| "mui draf macet" (semua scene) | `draf macet` |
| "mui draf macet S3Model" | `draf macet S3Model` |
| "mui final macet" | `final macet` |
| "mui batal macet" | `batal macet` |
| "mui antrean" | `antrean` |
| "mui bersih macet" | `bersih macet` |
| "mui tandai macet naskah" (gerbang manual) | `tandai macet naskah` |

Tahap sah untuk `tandai`: ide, lds, naskah, verifikasi, vo, animasi, render_draf, qa, render_final, paket, unggah.

## Aturan

1. Jangan menjalankan perintah lain sebagai `mui`, jangan membaca `/home/mui`, jangan mengubah repo. Pipeline sendiri yang mengirim klip, pesan, dan tautan Drive ke Telegram.
2. `draf` jalan di latar (±2–3 mnt per episode, ±20 dtk per scene). Balas dengan baris "Dimulai: ..." lalu berhenti — jangan menunggu atau polling log.
3. `final` adalah gerbang manual: jalankan hanya bila user menulis "mui final <ep>" secara eksplisit. Render final berjalan pukul 23:07 WIB (cron); beri tahu user.
4. Bila keluaran berisi "DITOLAK", sampaikan apa adanya dan tanyakan maksud user. Jangan mencoba variasi lain.
5. Langsung jalankan perintah yang diminta. Jangan memeriksa `status` lebih dulu: "belum ada status" itu normal untuk episode yang belum pernah diproses. Validasi nama episode/scene dilakukan `jalan.sh` (keluaran "DITOLAK"). Tanya hanya bila pesan user sendiri tidak jelas.
6. Gerbang yang tidak pernah dijalankan agen: verifikasi sumber, pilih take VO, unggah ke YouTube.
