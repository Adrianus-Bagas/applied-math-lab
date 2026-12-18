---
name: bmt-pipeline
description: WAJIB dimuat untuk setiap pesan yang diawali kata "bmt" (mis. "bmt pdf P1-M1", "bmt vo mg03_proyeksi S1", "bmt video mg03_proyeksi S2Garis", "bmt rencana", "bmt catatan Mg04-M1 …", "bmt status"). Menjalankan pipeline materi "Belajar Matematika Terapan" lewat pipeline/jalan.sh. Kata setelah perintah adalah KODE materi (P1-M1, cek-cepat-P) atau NAMA VIDEO (mg03_proyeksi), bukan kata biasa.
version: 1.4.0
requires_toolsets: [terminal]
---
# BMT Pipeline

Sumber skill: repo `belajar-matematika-terapan/pipeline/hermes/bmt-pipeline/SKILL.md` (T04). Logika ada di skrip, bukan di agen. v1.2.0 (T05): email terjadwal (`rencana`, `kirim`, `uji-email`). v1.3.0 (T05b): voice over (`vo`). v1.4.0 (T-OTO): siklus otomatis (`status`, `catatan`, `setuju`, `lapor`, `qa`).

## Satu-satunya perintah yang boleh dijalankan

```
sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh <perintah> [arg] [arg2]
```

Pesan user berbentuk `bmt <perintah> [arg] [arg2]`. Buang kata `bmt`, lalu teruskan sisanya apa adanya ke `jalan.sh`.

| Pesan user | Perintah |
|---|---|
| "bmt pdf P1-M1" | `pdf P1-M1` |
| "bmt pdf cek-cepat-P" | `pdf cek-cepat-P` |
| "bmt vo mg03_proyeksi" (rekam VO scene yang belum direkam) | `vo mg03_proyeksi` |
| "bmt vo mg03_proyeksi S1" (rekam/ulang VO satu scene) | `vo mg03_proyeksi S1` |
| "bmt video mg03_proyeksi" (draf semua scene) | `video mg03_proyeksi` |
| "bmt video mg03_proyeksi S3Bidang" | `video mg03_proyeksi S3Bidang` |
| "bmt cek mg03_proyeksi" (cek tata letak tanpa render) | `cek mg03_proyeksi` |
| "bmt cek mg03_proyeksi S3Bidang" | `cek mg03_proyeksi S3Bidang` |
| "bmt final mg03_proyeksi" | `final mg03_proyeksi` |
| "bmt daftar" | `daftar` |
| "bmt rencana" (jadwal email ke depan + kesiapan) | `rencana` |
| "bmt uji-email" / "bmt uji-email P1-M1" (email [UJI], tidak dicatat) | `uji-email` / `uji-email P1-M1` |
| "bmt kirim P1-M1" (kirim email materi sekarang) | `kirim P1-M1` |
| "bmt status" | `status` |
| "bmt catatan Mg04-M1 Soal 3 kuncinya kurang langkah" | `catatan Mg04-M1 'Soal 3 kuncinya kurang langkah'` |
| "bmt catatan mg03_proyeksi S2 panahnya terlalu cepat" | `catatan mg03_proyeksi 'S2 panahnya terlalu cepat'` |
| "bmt setuju Mg04-M1" | `setuju Mg04-M1` |
| "bmt lapor P1: BBRBSB, P2: BBBBBB, P3: BRBBBB" | `lapor 'P1: BBRBSB, P2: BBBBBB, P3: BRBBBB'` |
| "bmt qa mg03_proyeksi" | `qa mg03_proyeksi` |

## Aturan

1. Jangan menjalankan perintah lain sebagai `bmt`, jangan membaca `/home/bmt`, jangan mengubah repo. Pipeline sendiri yang mengirim PDF, klip, dan pesan ke Telegram.
2. `pdf`, `vo`, `video`, `cek`, dan `final` jalan di latar. Balas dengan baris "Dimulai: ..." lalu berhenti; jangan menunggu atau polling log.
3. `final` hanya bila user menulis "bmt final <vid>" secara eksplisit (render 1080p60 memakan ±10–20 menit CPU VPS).
4. Bila keluaran berisi "DITOLAK", sampaikan apa adanya dan tanyakan maksud user. Jangan mencoba variasi lain.
5. Langsung jalankan perintah yang diminta. Validasi kode/nama video/scene dilakukan `jalan.sh`. Tanya hanya bila pesan user sendiri tidak jelas.
6. `daftar` dan `rencana` jalan langsung; teruskan keluarannya apa adanya.
7. Pesan berawalan "mui" milik skill lain (`mui-pipeline`); jangan dicampur.
8. Email Senin & Kamis 05.30 WIB dikirim cron, bukan agen. `kirim <KODE>` hanya bila user menulis "bmt kirim <KODE>" secara eksplisit (mengirim email sungguhan); `kirim` dan `uji-email` jalan di latar seperti aturan 2.
9. `vo` memakai kredit ElevenLabs berbayar: jalankan hanya bila user menulis "bmt vo <vid> [S<n>]" secara eksplisit. Scene VO ditulis `S1`, `S2`, … (bukan nama kelas seperti `S1Masalah`); bila user menulis nama kelas, pakai bagian `S<n>`-nya saja.
10. (T-OTO) `catatan` dan `lapor`: semua kata setelah KODE (untuk `lapor`: setelah kata `lapor`) adalah **satu argumen teks**. Bungkus teks dengan kutip tunggal persis seperti contoh; bila teks memuat kutip tunggal `'`, ganti dengan `’` dulu. Jangan meringkas, menerjemahkan, atau memperbaiki teks user. Baris baru boleh dipertahankan.
11. (T-OTO) `status`, `catatan`, `setuju`, `lapor`, `qa` jalan langsung (bukan di latar) dan selesai dalam hitungan detik; teruskan keluarannya apa adanya. Perintah ini menulis ke repo lewat `jalan.sh` sendiri — itu diizinkan; aturan 1 tetap berlaku untuk agen.
12. (T-OTO) `qa <vid>` hanya bila user menulis "bmt qa <vid>" secara eksplisit (memicu render final otomatis H-1).
