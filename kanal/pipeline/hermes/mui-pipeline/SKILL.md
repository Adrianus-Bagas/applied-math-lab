---
name: mui-pipeline
description: Jalankan pipeline produksi video "Matematika untuk Indonesia" (status, draf, final, antrean) lewat pipeline/jalan.sh. Pakai bila user menyebut episode, draf, render, final, QA, status, antrean, atau nama episode (dbd, snow, cabai, weton, macet, sosrobahu, ...).
version: 1.0.0
requires_toolsets: [terminal]
---
# MUI Pipeline

Sumber skill: repo `mui-anim/pipeline/hermes/mui-pipeline/SKILL.md` (T10c). Logika ada di skrip, bukan di agen.

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u mui /home/mui/mui-anim/pipeline/jalan.sh <perintah> [ep] [arg]
```

| Maksud user (contoh) | Perintah |
|---|---|
| "status macet" | `status macet` |
| "draf macet" (semua scene) | `draf macet` |
| "draf macet S3Model" | `draf macet S3Model` |
| "qa lolos macet" / "final macet" | `final macet` |
| "batal final macet" | `batal macet` |
| "antrean" | `antrean` |
| "tandai macet naskah" (gerbang manual) | `tandai macet naskah` |

Tahap sah untuk `tandai`: ide, lds, naskah, verifikasi, vo, animasi, render_draf, qa, render_final, paket, unggah.

## Aturan

1. Jangan menjalankan perintah lain sebagai `mui`, jangan membaca `/home/mui`, jangan mengubah repo. Pipeline sendiri yang mengirim klip, pesan, dan tautan Drive ke Telegram.
2. `draf` jalan di latar (±2–3 mnt per episode, ±20 dtk per scene). Balas dengan baris "Dimulai: ..." lalu berhenti — jangan menunggu atau polling log.
3. `final` adalah gerbang manual: jalankan hanya bila user menulis "final <ep>" atau "qa lolos <ep>" secara eksplisit. Render final berjalan pukul 23:07 (cron); beri tahu user.
4. Bila keluaran berisi "DITOLAK", sampaikan apa adanya dan tanyakan maksud user. Jangan mencoba variasi lain.
5. Bila nama episode/scene tidak jelas, tanya; jangan menebak.
6. Gerbang yang tidak pernah dijalankan agen: verifikasi sumber, pilih take VO, unggah ke YouTube.
