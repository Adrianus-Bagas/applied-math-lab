# PROGRESS — Matematika untuk Indonesia

Terakhir diperbarui: 29 Des 2026 (U15, roadmap Lab 2027). Dokumen kendali tunggal untuk Belajar, Kanal, dan Lab. **Sumber kebenaran: berkas ini di repo** (lajur Konten); salinannya di Claude project "Matematika untuk Indonesia" (`claude/PROGRESS.md`). Konteks tetap: [`PROJECT_CONTEXT.md`](../PROJECT_CONTEXT.md). Riwayat: [`CHANGELOG.md`](CHANGELOG.md).

## Aturan hemat token

1. **Buka** thread dengan satu baris: `Lanjut <ID>`. Jangan menempel konteks.
2. **Baca** hanya dokumen ini + kolom "Baca". `PROJECT_CONTEXT.md` dibaca bila thread mengubah arsitektur, alur kerja, atau roadmap. Dokumen perencanaan Desember 2026 (progress_aml/bmt/mui, CHANNEL_FOUNDATION, CURRICULUM_ARCHITECTURE, RENCANA_TERPADU, PROJECT_CONTEXT v1.26) adalah arsip privat (artifact Docs); buka hanya bila kolom "Baca" menyebutnya.
3. **Satu thread = satu keluaran.** Bila melebar, pecah jadi a/b dan tambahkan baris baru.
4. **Hasil** disimpan sebagai dokumen di Claude project (`claude/<NAMA>.md`) atau berkas repo, tidak ditempel panjang di chat. Diskusi dulu, eksekusi setelah disetujui.
5. **Tutup** thread: ubah Status dan Catatan (≤ 1 kalimat), tambah 1 baris Log (≤ 25 kata) di berkas ini lewat PR `konten/progress-<tanggal>` (merge otomatis), lalu salin ke project dengan `project_write`. Keputusan rinci masuk dokumen keluaran thread.
6. **Jaga ukuran**: ≤ 2 halaman. Log menyimpan 10 baris terakhir; baris yang lebih tua pindah ke tabel thread di `CHANGELOG.md`. Baris thread yang selesai > 4 minggu pindah ke `CHANGELOG.md`.
7. **Perangkat:** kolom Mode memuat 📱 (cukup HP) atau 💻 (perlu laptop: SSH VPS, review PR lajur Kode).

## Keputusan aktif

Rinciannya di `PROJECT_CONTEXT.md`; daftar ini hanya pengingat.

- **Payung** Matematika untuk Indonesia, karya pribadi, tiga pilar Belajar · Kanal · Lab (`FOUNDATION.md`). Aset publik kanal tidak diubah sebelum 9 Jan 2027.
- **Repo** monorepo publik; lajur Kode (PR ditinjau Bagas), Konten (`unit/`, `belajar/`, `kanal/`, PROGRESS, CHANGELOG lewat `konten/*`), Hasil VPS (`vps/hasil`) — LAB-ADR-016.
- **Lab TypeScript penuh** (LAB-ADR-018): portal statis di Pages, NestJS api/worker/ingest, `packages/matematika`, deep learning dari nol. Python hanya di `media/` dan `services/mealops/py` (rujukan sampai MealOps tahap 3).
- **Penamaan kode:** fungsi dan berkas berbahasa Inggris, komentar bahasa Indonesia per fungsi.
- **Halaman Belajar** (LAB-ADR-016 §10): modul yang masuk `main` langsung tayang di `/belajar/<id>`; boleh diindeks sejak U21, dan boleh ditautkan dari Kanal mulai 9 Jan 2027.
- **Rancangan Lab** (U38): empat lab besar (PanganWatch, MealOps ke arah menu bergizi dengan anggaran tetap, Banjir, DengueSim lalu TBC) dan lab kecil (Uji Keputusan, Eksperimen); satu lab besar dalam satu waktu. Urutan 2027: MealOps tahap 1 → PanganWatch v1 → Banjir tahap 1 → DengueSim (`claude/U15-ROADMAP-LAB.md`).
- **Kurikulum v3** (U11, berlaku 29 Des): `claude/KURIKULUM-V3.md`; 88 minggu dan P1–Mg 12 tetap, J1 dibuka program linear, tanpa Transformer.
- **Data L1:** PIHPS harian + TMA DSDA tiap jam di VPS; arsip mentah di VPS + Drive, tidak di git.
- **Otomasi** (OTOMASI_V3): runner `otomasi/`, user VPS `mui` + `mui-render`, awalan Telegram `mui`; data pribadi di repo privat `mui-catatan`; tugas Claude Min 17.09 (produksi), Sen/Rab/Jum 05.23 (harian), Kam 19.38 (bank ide). Video prasyarat P1–P3 tidak dibuat (U14).
- **Prioritas saat bentrok:** tenggat keras (P1 4 Jan, tayang 9 Jan, tayangan Sabtu) → data peka waktu (L1) → migrasi + otomasi → kurikulum v3 → lainnya.

## Daftar thread

Status: Belum · Berjalan · Selesai · Tertunda. Semua thread dibuka di Claude project "Matematika untuk Indonesia".

### Fase 0 — Fondasi terpadu (14–31 Des 2026)

| ID   | Thread                                                                         | Mode          | Tenggat | Status  | Baca | Keluaran                                                                                                                                |
| ---- | ------------------------------------------------------------------------------ | ------------- | ------- | ------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------- |
| U00  | MuI T18 lanjutan: jadwalkan trailer, A1, K1; `mui final cabai`                 | Tuntun        | 27 Des  | Selesai | —    | 17 Des: Shorts A2 final; trailer, A1, K1 terjadwal di Studio                                                                            |
| U01  | Foundation v2                                                                  | Diskusi       | 20 Des  | Selesai | —    | `docs/FOUNDATION.md` (v2.2 sejak U30)                                                                                                   |
| U02  | Arsitektur monorepo + skema unit                                               | Diskusi → ADR | 22 Des  | Selesai | —    | LAB-ADR-016                                                                                                                             |
| U03a | L1 riset sumber + desain                                                       | Diskusi 📱    | 20 Des  | Selesai | —    | `claude/L1-DESAIN.md` rev. 2                                                                                                            |
| U03b | L1 pemasangan                                                                  | Tuntun + K 💻 | 27 Des  | Selesai | —    | 17 Des: PIHPS + TMA di VPS, cadangan Drive, peringatan Telegram (#30, #31)                                                              |
| U04  | Toolkit `media/`                                                               | K 💻          | 31 Des  | Selesai | —    | 16 Des: `media/README.md`                                                                                                               |
| U05  | Migrasi mui-anim ke monorepo                                                   | Tuntun 💻     | 3 Jan   | Selesai | —    | 17 Des: `kanal/`, auto-merge `konten/*` (#32–#37)                                                                                       |
| U06  | Bank ide ITB, UI, UGM, IPB, TU Delft, ITS + Teknik Elektro + masalah Indonesia | Tuntun        | 29 Des  | Selesai | —    | `claude/BANK_IDE_V2.md`, `claude/BANK_IDE_MASALAH.md`, `bank-ide/bank-ide-gabungan.xlsx`: 213 ide, 211 berskor, dengan kode masalah U30 |

### Fase 1 — Otomasi dan kurikulum (4 Jan – 28 Feb 2027)

| ID   | Thread                                                                               | Mode           | Tenggat                         | Status   | Baca                                                   | Keluaran                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------ | -------------- | ------------------------------- | -------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| U07  | Otomasi v3: rancangan                                                                | Diskusi 📱     | 10 Jan                          | Selesai  | —                                                      | `claude/OTOMASI_V3.md`                                                                                                                               |
| U17  | Walking skeleton v2                                                                  | Tuntun + K 💻  | 17 Jan                          | Selesai  | —                                                      | 17 Des: stack TypeScript di produksi (#38–#40)                                                                                                       |
| U19  | Penamaan Inggris + komentar Indonesia                                                | K 💻           | —                               | Selesai  | —                                                      | 17 Des: #41                                                                                                                                          |
| U08a | Otomasi v3: data dan nilai                                                           | Tuntun + K 💻  | 24 Jan                          | Selesai  | —                                                      | 17 Des: #42; `mui-catatan` aktif                                                                                                                     |
| U08b | Otomasi v3: runner, kanal beralih                                                    | Tuntun + K 💻  | 7 Feb                           | Selesai  | —                                                      | 18 Des: #43–#49; skill `mui-otomasi`                                                                                                                 |
| U08c | Otomasi v3: peralihan BMT                                                            | Tuntun 💻      | email 8 Jan; tutup ≥ 14 Jan     | Berjalan | `claude/U08c-PINDAH-BMT.md`                            | 18 Des: #50–#54 + VPS 1 lolos; menunggu peralihan email 8 Jan (§5) dan penutup ≥ 14 Jan                                                              |
| U08d | Otomasi v3: tugas Claude, `kunci.ts`, "Ulang soal", VO otomatis Belajar              | Tuntun + K 💻  | 14 Feb                          | Berjalan | `claude/U08d-TUGAS-CLAUDE.md`                          | 23 Des: #55, #56 di-merge; PR 3 draf #79 (merge ≥ 14 Jan); tugas harian dibuat mati, gladi 8–10 Jan, aktif 11 Jan; produksi 21 Feb                   |
| U18  | Video `mg03_proyeksi` S1–S5 lewat runner v3                                          | Tuntun         | 5–31 Jan (kirim 8 Feb)          | Belum    | OTOMASI_V3 §7; U08c §3                                 | VO S1–S5 (setelah kredit 4 Jan; S1 direkam ulang karena data diganti di U21), animasi mode VO, final di Drive                                        |
| U09  | Konsolidasi dokumen + satu Claude project                                            | Diskusi 📱 → K | 14 Feb                          | Selesai  | `claude/U09-KONSOLIDASI.md`                            | 20 Des: PROJECT_CONTEXT v2, CHANGELOG, PROGRESS di repo (lajur Konten), satu Claude project; bank ide Kanal dipindah ke project ini                  |
| U10  | Mini-lab ML.1 kalkulator siklus                                                      | K              | 20 Feb                          | Selesai  | —                                                      | 19 Des: `/coba/siklus` (#57)                                                                                                                         |
| U11  | Kurikulum v3: jalur dari bank ide gabungan                                           | Diskusi 📱     | 28 Feb                          | Selesai  | —                                                      | 29 Des: `claude/KURIKULUM-V3.md` berlaku, D1–D6 disetujui: program linear Mg 13, Transformer diganti keputusan saat harga tak pasti, 88 minggu tetap |
| U12  | MuI T16 produksi #9 TKA (episode pertama di monorepo)                                | Produksi       | 24 Apr                          | Berjalan | `claude/U12-NASKAH-TKA.md`                             | 24 Des: fakta dicek, naskah v1.1, unit `a9-tka`; berikutnya VO (setelah kredit 4 Jan), animasi, paket unggah                                         |
| U20  | Serial baru Laboratorium Matematika + K2 Kilas Balik algoritma                       | Diskusi 📱     | 20 Mar                          | Selesai  | —                                                      | 21 Des: `claude/U20-SERIAL-LAB.md`; Lab = video pendamping ≤ 10 menit; aktif sejak 27 Des (U34), tayang Minggu 09.00 mulai 7 Feb                     |
| U22  | Lab #1: naskah pendamping A5 cicilan                                                 | Diskusi 📱     | 20 Mar                          | Selesai  | —                                                      | 21 Des: `kanal/episodes/labcicilan/naskah.txt` (#73); tayang 18 Apr (U34), unit, VO, dan render belum                                                |
| U23  | Pengembangan Belajar, Kanal, Lab: serial Produk Matematika dan ide lain              | Diskusi 📱     | 20 Mar                          | Berjalan | `claude/U23-PENGEMBANGAN.md`                           | 26 Des: `/coba` dan halaman depan dua pintu live (#97), lembar weton live (#96), promosi 9 Jan siap; Produk Matematika menunggu U16                  |
| U24  | Serial cerita bermusim: konsep, tokoh, musim, uji coba                               | Diskusi 📱     | — (prioritas terakhir)          | Selesai  | —                                                      | 22 Des: `claude/U24-SERIAL-CERITA.md`; "Coba, Salah, Ulang, Bisa", 4 musim × 6 episode, komik bergerak dengan Remotion (bersyarat uji)               |
| U25  | Cerita tertulis episode 1 "Papan Tulis"                                              | Diskusi 📱     | — (prioritas terakhir)          | Selesai  | —                                                      | 22 Des: `claude/U25-PAPAN-TULIS.md`; cerita ±900 kata disetujui, sebelum pilot satu orang membaca dan menceritakan ulang                             |
| U26  | Mini-lab DBD (pendamping A1)                                                         | K              | 9 Jan (tidak wajib)             | Selesai  | —                                                      | 23 Des: `/coba/dbd` live (#81), 4 hitung tangan jadi tes                                                                                             |
| U27  | Permainan Matematika: paradoks Braess `/coba/braess` (pasangan #10, Lab #3)          | Diskusi 📱 → K | 27 Mar (bahan U16, tidak wajib) | Selesai  | —                                                      | 24 Des: `/coba/braess` live (#86), 4 hitung tangan jadi tes; tautan dari Kanal setelah #10 atau keputusan U16                                        |
| U28  | Mini-lab cabai (pendamping A2)                                                       | Diskusi 📱 → K | 13 Feb (tidak wajib)            | Selesai  | —                                                      | 24 Des: `/coba/cabai` live (#89), 4 hitung tangan jadi tes; tautan masuk deskripsi A2 saat dijadwalkan di Studio                                     |
| U29  | Permainan Matematika: congklak melawan algoritma                                     | Diskusi 📱 → K | — (setelah U16)                 | Belum    | `claude/U29-PERMAINAN-CONGKLAK.md`                     | Rancangan, lalu halaman permainan                                                                                                                    |
| U30  | Masa depan Indonesia, peran MuI, dan simulator negara                                | Diskusi 📱     | —                               | Selesai  | —                                                      | 26 Des: arah jangka panjang di FOUNDATION v2.2 (#99), peta masalah di `claude/U30-MASA-DEPAN-INDONESIA.md`; usul simulator ditahan                   |
| U31  | Mini-lab uji aturan belanja pegawai daerah maksimal 30%                              | Diskusi 📱 → K | 7 Feb                           | Belum    | `claude/U30-MASA-DEPAN-INDONESIA.md` §8                | Rancangan dan hitung tangan 30–31 Jan, tayang 6–7 Feb                                                                                                |
| U32  | Pola tetap Lembar Kegiatan: tebak, hitung, coba, jelaskan                            | Diskusi 📱 → K | 23 Jan                          | Berjalan | `claude/U32-POLA-LEMBAR.md`                            | 27 Des: lembar weton live (#96), kunci cocok; dibagikan 23 Jan tanpa uji ke anak, laporan form dibaca 30 Jan                                         |
| U33  | Form laporan lembar kegiatan di portal, hasilnya ke Google Spreadsheet               | K 💻           | 23 Jan                          | Selesai  | `claude/U32-POLA-LEMBAR.md` §4                         | 27 Des: `/lembar/weton/lapor` live (#102, #96); form feedback konten menyusul setelah 23 Jan                                                         |
| U34  | Jadwal konten Sabtu dan Minggu, dengan episode mini-lab                              | Diskusi 📱     | 9 Jan                           | Selesai  | —                                                      | 27 Des: `claude/JADWAL-2027.md` §4; lima episode mini-lab 7 Feb – 18 Apr, story tidak dipakai                                                        |
| U35  | Produksi episode mini-lab: DBD, cabai, weton, macet, cicilan                         | Produksi       | 31 Jan (DBD final)              | Berjalan | `claude/U20-SERIAL-LAB.md`; `claude/JADWAL-2027.md` §4 | 27 Des: naskah DBD selesai (#107); berikutnya unit, VO, animasi                                                                                      |
| U36  | Identitas publik v2: banner, deskripsi kanal, bio, template caption                  | Diskusi 📱 → K | 9 Jan                           | Berjalan | `claude/T17-IDENTITAS-V2.md`                           | 27 Des: teks disetujui, banner di-merge (#106); render VPS sebelum 9 Jan, dipasang 9 Jan pagi                                                        |
| U37  | Mini-lab sensor banjir: kapan alarm harus berbunyi, dengan Linux di emulator browser | Diskusi 📱 → K | 18 Jul                          | Belum    | `claude/U37-MINILAB-SENSOR-BANJIR.md`                  | 29 Des: rancangan ditulis, D1–D9 disetujui (sensor: Go); pengerjaan 5–18 Jul 2027                                                                    |
| U38  | Rancangan ulang lab besar dan lab kecil dari masalah Indonesia dan bank ide          | Diskusi 📱     | —                               | Selesai  | —                                                      | 29 Des: `claude/U38-PETA-LAB.md`, D1–D4 disetujui: empat lab besar, sepuluh lab kecil; masukan U11, U15, U16                                         |

### Fase 2 — Produk pertama (1 Mar – 18 Apr 2027)

| ID  | Thread                                     | Mode           | Tenggat      | Status  | Baca                                                                                                                                                     | Keluaran                                                                             |
| --- | ------------------------------------------ | -------------- | ------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| U13 | Mini-lab ML.2 NaSch + ML.3 simulator bunga | K              | 6 Mar; 3 Apr | Selesai | —                                                                                                                                                        | 20 Des: `/coba/macet`, `/coba/cicilan` (#58, #59)                                    |
| U14 | Platform belajar MVP: halaman per unit     | K 💻           | 11 Apr       | Selesai | —                                                                                                                                                        | 21 Des: `/belajar`, 16 modul, terbit otomatis dari `konten/*` (#62–#65); ADR-016 §10 |
| U15 | Roadmap Lab 2027                           | Diskusi 📱     | 11 Apr       | Selesai | —                                                                                                                                                        | 29 Des: `claude/U15-ROADMAP-LAB.md`, D1–D8 disetujui; daftar thread di Fase 3        |
| U16 | MuI T9b review pilot                       | Diskusi 📱     | ±27 Mar      | Belum   | progress_mui (arsip) §Catatan T9b; `claude/U20-SERIAL-LAB.md`; `claude/U23-PENGEMBANGAN.md`; `claude/U32-POLA-LEMBAR.md` §4; `claude/U38-PETA-LAB.md` §7 | Serial baru, topik #9+, frekuensi                                                    |
| U21 | Audit hak cipta modul Belajar              | Diskusi 📱 → K | 11 Apr       | Selesai | —                                                                                                                                                        | 21 Des: `claude/U21-HAK-CIPTA.md`; dua contoh diganti, `noindex` dilepas (#67, #68)  |

### Fase 3 — Lab 2027 (dari U15)

Semua berstatus Belum. Rincian per akhir pekan dan urutan potong bila terlambat: `claude/U15-ROADMAP-LAB.md` §3. U31 ada di Fase 1; U37 dikerjakan 10–18 Jul.

| ID  | Thread                                                                | Mode           | Tenggat | Status | Baca                                                                                         | Keluaran                                                 |
| --- | --------------------------------------------------------------------- | -------------- | ------- | ------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| U39 | Surat izin menampilkan data: PIHPS (BI), TMA (DSDA), komposisi pangan | Diskusi 📱     | 17 Jan  | Belum  | `claude/U15-ROADMAP-LAB.md` §5                                                               | Surat terkirim; bila tidak dijawab, pakai jalan cadangan |
| U40 | Mini-lab utang: kapan utang membesar sendiri?                         | Diskusi 📱 → K | 21 Mar  | Belum  | `claude/U38-PETA-LAB.md` §4                                                                  | Hitung tangan 27–28 Feb, tayang 20–21 Mar                |
| U41 | API harga dan penanda hari libur                                      | K 💻           | 11 Apr  | Belum  | `claude/U15-ROADMAP-LAB.md` §3, §5; `claude/L1-DESAIN.md` §7a                                | API dengan token, dipakai MealOps dan PanganWatch        |
| U42 | MealOps tahap 1: spesifikasi, simpleks, harga bayangan                | M              | 2 Mei   | Belum  | `claude/U15-ROADMAP-LAB.md` §3; `claude/U38-PETA-LAB.md` §3; `claude/U23-PENGEMBANGAN.md` §3 | Spesifikasi menu; solver lolos 🧪 Mg 13                  |
| U43 | MealOps tahap 1: data dan halaman menu                                | K 💻           | 30 Mei  | Belum  | `claude/U15-ROADMAP-LAB.md` §3, §5                                                           | Halaman menu tayang                                      |
| U44 | Evaluasi ramalan, naive, ACF                                          | K 💻           | 6 Jun   | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Modul di `packages/matematika`                           |
| U45 | Halaman Topik: Harga pangan                                           | Diskusi 📱 → K | 13 Jun  | Belum  | `claude/U15-ROADMAP-LAB.md` §4                                                               | `/topik/harga-pangan`                                    |
| U46 | Penjelasan jeda panen                                                 | K              | 20 Jun  | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Lanjutan `/coba/cabai`                                   |
| U47 | VAR, GSTAR, dan peta harga                                            | K 💻           | 4 Jul   | Belum  | `claude/U15-ROADMAP-LAB.md` §3, §5                                                           | Peta harga; bentuk tampilan data diputuskan              |
| U48 | Kalman inti                                                           | K 💻           | 11 Jul  | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Modul Kalman                                             |
| U49 | Pengisi data hilang                                                   | K 💻           | 25 Jul  | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Smoother dan interval                                    |
| U50 | Ramalan ruang-waktu dan pitanya                                       | K 💻           | 1 Agu   | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Ramalan mingguan mulai disimpan                          |
| U51 | Deteksi penyimpangan                                                  | K 💻           | 8 Agu   | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Daerah yang menyimpang                                   |
| U52 | Mini-lab Benford                                                      | Diskusi 📱 → K | 15 Agu  | Belum  | `claude/U38-PETA-LAB.md` §4, §9                                                              | Halaman mini-lab                                         |
| U53 | ARIMA lewat Kalman                                                    | K 💻           | 22 Agu  | Belum  | `claude/U15-ROADMAP-LAB.md` §3; LAB-ADR-018 §2                                               | Model pembanding                                         |
| U54 | Dasbor dan rapor ramalan                                              | K 💻           | 5 Sep   | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Dasbor PanganWatch                                       |
| U55 | Autodiff, MLP, dan optimizer dari nol                                 | K 💻           | 19 Sep  | Belum  | LAB-ADR-018 §3                                                                               | `packages/matematika/autodiff`                           |
| U56 | LSTM pembanding                                                       | K 💻           | 26 Sep  | Belum  | LAB-ADR-018 §3                                                                               | Dipotong lebih dulu bila terlambat                       |
| U57 | PanganWatch v1                                                        | K 💻           | 10 Okt  | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Semua model diuji pada data yang sama; v1 tayang         |
| U58 | Banjir: arsip TMA, data hilang, bacaan salah                          | K 💻           | 31 Okt  | Belum  | `claude/U15-ROADMAP-LAB.md` §3                                                               | Data TMA yang layak uji                                  |
| U59 | Banjir: uji aturan alarm dan halaman hasil                            | K 💻           | 21 Nov  | Belum  | `claude/U15-ROADMAP-LAB.md` §3; `claude/U37-MINILAB-SENSOR-BANJIR.md`                        | Banjir tahap 1 tayang                                    |
| U60 | Roadmap DengueSim                                                     | Diskusi 📱     | 14 Nov  | Belum  | KURIKULUM-V3 §7                                                                              | Rincian thread J2                                        |
| U61 | DengueSim: RK4, SIR/SEIR, manusia–nyamuk, R₀                          | K 💻           | 19 Des  | Belum  | Hasil U60                                                                                    | Simulator bagian awal                                    |

## Tenggat keras dan pembekuan

| Tanggal                     | Peristiwa                                | Yang harus aman                                                         |
| --------------------------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| 4 Jan 2027 05.30            | Email P1-M1 (BMT)                        | Pipeline BMT lama tidak diubah (begitu juga P1-M2 7 Jan)                |
| 8 Jan 2027 malam            | Email BMT pindah ke runner v3            | U08c §5; kiriman pertama P2-M1 11 Jan, cron lama cadangan sampai 14 Jan |
| 9 Jan 2027 15.30            | Trailer + A1 tayang                      | ✅ Terjadwal di Studio                                                  |
| 8 Feb 2027                  | Mg03-M1 dengan video `mg03_proyeksi`     | U18                                                                     |
| 13 Feb 2027                 | A2 cabai tayang                          | Jadwalkan di Studio (final siap), tautan `/coba/cabai` di deskripsi     |
| 21 Feb 2027                 | Tugas Minggu pertama menulis naskah Mg 6 | U08c dan U08d selesai                                                   |
| 27 Feb, 13 Mar, 10 Apr 2027 | K6, A6, A5 tayang                        | Tautan mini-lab masuk deskripsi                                         |
| 19 Apr 2027                 | Jalur pertama Kurikulum v3 mulai         | U41 (API harga) dan hasil wawancara katering                            |

**Dibekukan sampai peralihan selesai:** pipeline BMT lama hanya diperbaiki bila rusak, tanpa fitur baru. Kode rute MealOps berhenti di MO-3.1 sampai tahap 3.

## Langkah berikutnya

- [ ] Bagas 📱: arsipkan Claude project AML, BMT, MuI setelah 9 Jan (sisa U09)
- [ ] Sebelum 9 Jan (Bagas 📱): tautan `/coba` di bio Instagram kanal, dua isian di `claude/U23-TEKS-PROMOSI.md`, dan cek fitur lanjutan YouTube (U23 §2b)
- [ ] Sebelum 9 Jan (Bagas 💻): render banner di VPS, `tools/identitas.sh` (U36)
- [ ] Sab 9 Jan pagi (Bagas 📱): pasang identitas di YouTube, Instagram, TikTok (`claude/T17-IDENTITAS-V2.md` §7)
- [ ] Setelah A1 tayang 9 Jan (Bagas 📱): tautan `/coba/dbd` masuk deskripsi A1
- [ ] Min 7 Feb (Bagas 📱): tambahkan Laboratorium Matematika ke deskripsi kanal (`claude/T17-IDENTITAS-V2.md` §6)
- [ ] 30 Jan (Bagas 📱): `Lanjut U32`, tempel isi spreadsheet laporan lembar weton
- [ ] Saat menjadwalkan A2 di Studio (Bagas 📱, paling lambat 6 Feb): tautan `/coba/cabai` masuk deskripsi
- [ ] **Berikutnya, 2–4 Jan (Bagas): wawancara usaha katering** (U23 §3, termasuk tiga pertanyaan soal menu dan harga dari U38 §8), lalu `Lanjut U23` untuk mencatat hasilnya; syarat mulai MealOps 24 Apr (U15 §3)
- [ ] Prasyarat U18 dan U08c (Bagas): dua key ElevenLabs setelah kredit terisi 4 Jan
- [x] **Paling lambat 10 Jan: `Lanjut U35`** → setujui naskah episode mini-lab DBD (tayang Min 7 Feb 09.00) ✅ 27 Des (#107)
- [ ] Produksi `labcicilan` (naskah selesai): final 11 Apr, tayang Min 18 Apr 09.00
- [ ] Mulai 9 Jan (Bagas 📱): `/belajar` boleh ditautkan dari Kanal
- [ ] Saat menjadwalkan K6, A6, A5 di Studio: tautan `/coba/siklus`, `/coba/macet`, `/coba/cicilan` masuk deskripsi
- [ ] 16–17 Jan (Bagas 📱): `Lanjut U39` → baca dan kirim surat izin data
- [ ] 30–31 Jan (Bagas 📱): `Lanjut U31` → rancangan dan hitung tangan
- [ ] **8–10 Jan: `Lanjut U08d`** → gladi _Run now_ tugas harian (sudah dibuat, mati), nyalakan untuk Sen 11 Jan
- [ ] **≥ 14 Jan, setelah penutup U08c (Bagas 💻):** tinjau dan merge PR 3 draf #79, lalu VPS 3 (`claude/U08d-TUGAS-CLAUDE.md` §6)
- [ ] **Jum 8 Jan malam (Bagas 💻): `Lanjut U08c` → peralihan email**; penutup setelah P2-M2 terkirim 14 Jan
- [ ] Mulai 4 Jan (Bagas): nilai belajar lewat `mui nilai <id> <kode>`; impor `p1-m1.txt` dari `dek-anki.zip` setelah mempelajari P1-M1
- [ ] Lanjutan L1 (tidak mendesak): BPS + data.go.id bulanan, sumber gabah harian, riwayat TMA BPBD, penanda hari libur PIHPS sebelum Mg 14 (usulan: `claude/L1-DESAIN.md` §7a)
- [ ] 5–11 Jul (Bagas 📱): `Lanjut U37` → hitung tangan mini-lab sensor banjir; tinjau dan merge 17–18 Jul

## Log

| Tanggal     | Thread | Catatan                                                                                                                                                         |
| ----------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 29 Des 2026 | U15    | Selesai: roadmap Lab 2027; MealOps, PanganWatch, Banjir, lalu DengueSim; ARIMA masuk, rekomendasi kebijakan keluar; izin data diurus Januari.                   |
| 29 Des 2026 | U11    | Selesai: Kurikulum v3 berlaku (D1–D6); program linear di Mg 13, rantai Markov, input-output, dan TBC masuk, Transformer keluar; berikutnya U15.                 |
| 29 Des 2026 | U38    | Selesai: Lab dirancang ulang dari masalah Indonesia; MealOps diarahkan ke menu bergizi, Banjir menjadi lab resmi; jadwal dan kurikulum menyusul di U11 dan U15. |
| 29 Des 2026 | U06    | Tambahan: 60 ide dari peta masalah U30 (anggaran, tata kelola, pendidikan, kemiskinan, energi); bahan rancang ulang Lab.                                        |
| 29 Des 2026 | U06    | Selesai: bank ide tuntas sehari, ditambah riset sensor Teknik Elektro; tugas panen terjadwal dimatikan; jalur dipilih di U11.                                   |
| 29 Des 2026 | U37    | Thread baru: rancangan mini-lab sensor banjir ditulis; Linux di browser (v86) sudah dicoba, pengerjaan Juli 2027.                                               |
| 28 Des 2026 | U03b   | Alert TMA: pos bertanggal kosong membatalkan satu berkas; diperbaiki dan arsip diolah ulang (#108). PIHPS Surabaya dan nasional menunggu pengambilan 29 Des.    |
| 27 Des 2026 | U35    | Naskah `labdbd` selesai (#107): fogging menghentikan atau menunda wabah; VO menunggu kredit 4 Jan.                                                              |
| 27 Des 2026 | U36    | Identitas publik v2 disetujui; banner tanpa jadwal di-merge (#106), dipasang 9 Jan pagi.                                                                        |
| 27 Des 2026 | U34    | Konten terbit Sabtu dan Minggu; lima episode mini-lab mulai 7 Feb tanpa menunggu U16; story dihapus; U35 dibuka untuk produksinya.                              |
