# PROJECT_CONTEXT — Matematika untuk Indonesia

> **Versi:** 2.0 (20 Des 2026, U09). Dokumen induk untuk tiga pilar: Belajar, Kanal, Lab.
> **Kendali kerja:** [`docs/PROGRESS.md`](docs/PROGRESS.md) (thread, tenggat, log). **Riwayat:** [`docs/CHANGELOG.md`](docs/CHANGELOG.md). **Versi lama (Lab saja, Go/Python/Rust):** [`docs/arsip/PROJECT_CONTEXT-v1.25.md`](docs/arsip/PROJECT_CONTEXT-v1.25.md).
> **Aturan dokumen:** bila dokumen ini dan sebuah ADR berbeda, ADR yang terbaru benar; dokumen ini diperbaiki di thread berikutnya.

## 1. Identitas

Matematika untuk Indonesia adalah karya pribadi Adrianus Bagas Tantyo Dananjaya (sarjana matematika, software engineer). Tagline: _Matematika Ada di Mana-Mana._ Tiga pilar dikerjakan di satu monorepo publik:

| Pilar       | Kata kerja  | Isi                                                                                                                 | Folder                            |
| ----------- | ----------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| **Belajar** | Memahami    | Kurikulum (v2, lalu v3), modul M1 (teori) dan M2 (kasus Indonesia, hitung tangan), video konsep, halaman `/belajar` | `belajar/`, `unit/`               |
| **Kanal**   | Menjelajahi | YouTube: Ada Matematikanya, Kilas Balik, Shorts, postingan (tayang Sabtu 16.00 WIB)                                 | `kanal/`, `unit/`                 |
| **Lab**     | Menerapkan  | MealOps, PanganWatch, DengueSim, mini-lab "Coba sendiri"                                                            | `apps/`, `packages/`, `services/` |

**Aliran:** hitungan tangan M2 Belajar → fixture tes Lab → produk Lab → diceritakan Kanal dengan tautan "Coba sendiri". Satuan bersamanya adalah **unit** dengan `id` stabil. Visi, misi, nilai CV01–CV09, audiens, level, dan aturan konteks: [`docs/FOUNDATION.md`](docs/FOUNDATION.md).

## 2. Arsitektur

### 2.1 Stack (LAB-ADR-018, sejak 15 Des 2026)

| Bagian     | Teknologi                                                         | Catatan                                                                                                            |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Portal     | Next.js `output: "export"` di GitHub Pages                        | Halaman statis, `/belajar/<id>` dari modul, mini-lab di browser (ADR-016 §10, ADR-017 §3)                          |
| API        | NestJS `apps/api` di `api.applied-math-lab.portfolio-bagas.tech`  | Auth, CRUD, enqueue job, SSE, AI gateway. CORS hanya untuk origin portal                                           |
| Laporan    | Google Apps Script `apps/web/apps-script` → Google Spreadsheet    | Laporan lembar kegiatan tanpa identitas, dikirim langsung dari browser; dipasang manual di akun Google Bagas (U33) |
| Worker     | NestJS standalone `apps/worker`                                   | Konsumsi `lab_jobs`, concurrency 1. **Komputasi berat tidak pernah di proses API**                                 |
| Ingest     | NestJS standalone `apps/ingest`                                   | Container sekali jalan, dipicu timer systemd (L1)                                                                  |
| Matematika | `packages/matematika`                                             | TypeScript murni, tanpa I/O, deterministik (seed eksplisit), `Float64Array`; dipakai worker **dan** browser        |
| Antrean    | `packages/jobqueue`                                               | PostgreSQL `SKIP LOCKED` + `LISTEN/NOTIFY` (LAB-ADR-003, 010)                                                      |
| Database   | PostgreSQL 18 + Drizzle (`packages/db`)                           | Database Lab dan `lab_data` (L1)                                                                                   |
| Kontrak    | JSON Schema `contracts/` → tipe TS; OpenAPI dari dekorator NestJS |                                                                                                                    |
| Media      | `media/` (Python, uv)                                             | Manim + voice over ElevenLabs untuk Kanal dan Belajar; satu-satunya Python baru di repo                            |
| Otomasi    | `otomasi/` (TypeScript)                                           | Runner VPS dan tugas terjadwal Claude (OTOMASI_V3)                                                                 |
| Lama       | `services/mealops/py`                                             | Paket Python MealOps, rujukan sampai port TypeScript (tahap 3). Go, Rust, WASM hanya di tag `lab-v1`               |

**Pustaka matematika:** yang menjadi materi kurikulum ditulis sendiri (ARIMA, Kalman/EKF/EnKF, RK4/RK45, GSTAR, GP, BO, MCMC, ALNS/GA/B&B, Wilcoxon, interval Wilson), termasuk **deep learning dari nol** di `packages/matematika/autodiff` mulai Mg 32 (±Agt 2027) sampai PINN di J2. Pustaka hanya untuk fondasi numerik dan pembanding: `@stdlib/*`, `ml-matrix`, HiGHS WebAssembly. Rincian: LAB-ADR-018 §2–§3.

### 2.2 Topologi

```text
Pengunjung ──► GitHub Pages (portal statis + mini-lab di browser)
                     │ fetch / SSE
                     ▼
        api.applied-math-lab.portfolio-bagas.tech
VPS ─── Caddy (TLS) ─► apps/api ──► PostgreSQL (lab_jobs, lab_data) ◄── apps/worker (1 job sekaligus)
  │                                        ▲
  │      timer systemd ─► apps/ingest ─────┘   arsip mentah /srv/lab-data/raw + salinan Drive
  │
  └─ Telegram ─► Hermes ─► otomasi (user mui) ─► render Manim (user mui-render) ─► Drive
                    satu kunci flock: render, cek layar, dan job worker berat tidak berjalan bersamaan
```

### 2.3 Status ADR

Rincian setiap ADR di [`docs/decisions/`](docs/decisions/README.md).

| ADR                                                 | Isi                                                              | Status                                               |
| --------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- |
| LAB-ADR-001, 002, 004, 006, 007, 009, 011 (Go), 015 | Empat lapis Next.js → Go → Python → Rust, PyO3, WASM             | Digantikan LAB-ADR-018                               |
| LAB-ADR-003, 010                                    | Antrean job PostgreSQL, kontrak payload JSON Schema              | Berlaku (implementasi TypeScript)                    |
| LAB-ADR-005                                         | LLM mengusulkan dan menjelaskan; solver dan validator memutuskan | Berlaku                                              |
| LAB-ADR-008                                         | Monorepo, toolchain dipin, `just check` = CI                     | Berlaku (workspace tinggal pnpm + uv untuk `media/`) |
| LAB-ADR-011                                         | Pola SSE berbasis snapshot, satu koneksi LISTEN per proses       | Berlaku (implementasi `apps/api`)                    |
| LAB-ADR-012                                         | Docker multi-stage, Compose                                      | Sebagian (image Go/Python/web dihapus)               |
| LAB-ADR-013                                         | CI GitHub Actions + GHCR, gerbang `ci-ok`                        | Berlaku                                              |
| LAB-ADR-014                                         | VPS, deploy otomatis lewat forced command `lab-deploy`           | Berlaku                                              |
| LAB-ADR-016                                         | Monorepo terpadu, lajur push, skema unit                         | Berlaku                                              |
| LAB-ADR-017                                         | Stack dua bahasa                                                 | Digantikan LAB-ADR-018 kecuali §3 (frontend statis)  |
| LAB-ADR-018                                         | Lab TypeScript penuh, Python hanya untuk media                   | Berlaku                                              |
| MO-ADR-009                                          | Kontrak instans `mealops.instance.v1`                            | Berlaku (port di tahap 3)                            |

## 3. Repo dan alur perubahan

### 3.1 Struktur

| Path                      | Isi                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `unit/<id>.toml`          | Registri unit terpusat (materi, episode, fitur Lab): jadwal kirim/tayang, sumber, latihan, rujukan (LAB-ADR-016 §5) |
| `belajar/`                | Modul LaTeX (`materi/`), video Belajar, templat; aturan `belajar/docs/format.md`                                    |
| `kanal/`                  | Episode (`episodes/<ep>/`), alat postingan; aturan `kanal/docs/aturan.md`, `kanal/docs/pipeline.md`                 |
| `media/`                  | Toolkit animasi + VO bersama (proyek uv sendiri)                                                                    |
| `otomasi/`                | Runner VPS (`vps/`), skill Hermes (`hermes/`), instruksi tugas terjadwal Claude (`tugas/`)                          |
| `apps/`                   | `web`, `api`, `worker`, `ingest`                                                                                    |
| `packages/`               | `matematika`, `jobqueue`, `db`, `unit` (pemeriksa `unit/*.toml`), `lesson` (modul LaTeX → HTML)                     |
| `services/mealops/py`     | MealOps Python (sampai tahap 3)                                                                                     |
| `contracts/`, `datasets/` | Kontrak JSON Schema; fixture (di-commit) dan data sintetis (tidak)                                                  |
| `infrastructure/`         | Compose dev/lokal/VPS, Caddyfile, `vps/` (lab-deploy, slice, timer L1)                                              |
| `docs/`                   | `PROGRESS.md`, `CHANGELOG.md`, `FOUNDATION.md`, `decisions/`, `mathematics/<proyek>/`, `arsip/`                     |

### 3.2 Lajur push (LAB-ADR-016 §2)

| Lajur         | Path                                                                                                                                                                | Alur                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Kode**      | semua yang bukan Konten: `apps/`, `packages/`, `services/`, `media/`, `otomasi/`, `infrastructure/`, `.github/`, `docs/` (kecuali dua berkas di bawah), berkas root | Branch → PR → `ci-ok` → Bagas meninjau dan squash merge                                             |
| **Konten**    | `unit/`, `belajar/`, `kanal/` (kecuali runner), `docs/PROGRESS.md`, `docs/CHANGELOG.md`                                                                             | Branch `konten/*` → PR → merge otomatis setelah `ci-ok`                                             |
| **Hasil VPS** | `cues.json` dan keluaran mesin                                                                                                                                      | Deploy key VPS hanya ke branch `vps/hasil`; Claude memasukkannya ke `main` bersama commit kontennya |

`main` dilindungi ruleset tanpa bypass; workflow `jaga-lajur` membuka issue bila ada commit tanpa PR. Deploy VPS hanya dari commit `main` yang terkait PR.

### 3.3 Data pribadi

Umpan, laporan dan nilai belajar, status episode, dan isi `.env` tidak pernah masuk repo publik. Tempatnya: repo privat `mui-catatan`, state VPS (termasuk tabel `study_entries` milik API), dan Drive. Arsip mentah PIHPS/DSDA tidak masuk git (tanpa lisensi).

## 4. VPS dan operasi

Hostinger Ubuntu 24.04, 2 vCPU, 8 GB RAM (+ swap 2 GB), 100 GB NVMe. Domain `applied-math-lab.portfolio-bagas.tech` (portal di Pages), API di subdomain `api.`.

| User         | Peran                                                                         |
| ------------ | ----------------------------------------------------------------------------- |
| `adrianus`   | Admin (SSH kunci, `sudo`); alias WSL `lab-vps`                                |
| `deploy`     | CI; satu kunci dengan forced command `lab-deploy`                             |
| `mui`        | Runner `otomasi` (Telegram, jadwal, email Belajar sejak peralihan 8 Jan 2027) |
| `mui-render` | Render Manim tanpa jaringan, batas 2 GB, hanya melihat folder kerja           |
| `hermes`     | Hermes + gateway Telegram (OAuth akun Claude)                                 |
| `bmt`        | Pipeline BMT lama, cadangan sampai penutup U08c (≥ 14 Jan 2027)               |

**Memori (LAB-ADR-018 §4):** biasa ±3,1 GB, puncak teoretis ±7,1 GB bila semua puncak bersamaan. `mem_limit` di `compose.vps.yaml`: Postgres 1,5 GB, api 384 MB (heap 256), worker 1,5 GB (heap 1024 + `Float64Array`), ingest 384 MB, Caddy 128 MB. Terukur 17 Des 2026 saat diam: seluruh VPS 1,2 GB. `shared_buffers` masih 256 MB (tabel ADR menulis 512 MB). Batas utama tetap CPU: komputasi berat lewat antrean, simulasi interaktif di browser, build hanya di CI.

**Jadwal mesin:**

| Kapan (WIB)                       | Apa                                                     |
| --------------------------------- | ------------------------------------------------------- |
| Tiap jam menit 17                 | TMA DSDA (L1)                                           |
| Sen–Jum 15.30, Min 10.00 (revisi) | PIHPS harian (L1)                                       |
| 07.40 · 18.00 · 23.30             | PetaBencana · cek kelengkapan L1 · salin arsip ke Drive |
| 23.07                             | Antrean render final `mui final`                        |
| Sen & Kam 05.30                   | Email materi Belajar                                    |
| Min 17.09                         | Tugas Claude **produksi** Belajar (aktif 21 Feb 2027)   |
| Sen/Rab/Jum 05.23                 | Tugas Claude **harian** (aktif 11 Jan 2027)             |
| Kam 19.38                         | Tugas Claude **bank ide** Kanal                         |

**Antarmuka:** Telegram dengan awalan `mui` (alias `bmt` untuk perintah Belajar): `status`, `jadwal`, `vo`, `draf`, `final`, `tandai`, `nilai`, `lapor`, `catatan`, `pdf`, `kirim`. Daftar lengkap: `otomasi/README.md`. Kredit ElevenLabs dibagi Kanal ±60 rb / Belajar ±60 rb per periode (mulai tanggal 4), dijaga batas tiap API key.

## 5. Pilar dan proyek

### 5.1 Belajar

- **Kurikulum v3** (berlaku 29 Des 2026, U11; `claude/KURIKULUM-V3.md`): 10 jam/minggu, M1 dikirim Senin dan M2 Kamis; P1–P3 mulai 4 Jan 2027, F1 25 Jan, J1 harga pangan dan keputusan 19 Apr – 10 Okt 2027 (dibuka program linear), F2, J2 DBD lalu TBC 22 Nov 2027 – 7 Mei 2028, F3, J3 banjir Jun–Sep 2028. Jalur optimasi menyusup di Mg 6, 13, 29, 35, 62–64. Minggu cadangan tiap ±6 minggu (Mg 7 dan Mg 17 mengikuti libur).
- Produksi otomatis: tugas Minggu menulis M1 + M2 minggu depan dan naskah video dua minggu ke depan; cek mesin (`kunci.ts`, kompilasi, nomor teorema) menggantikan review manusia; errata lewat nilai `?`. Evaluasi: tombol nilai di `/belajar/<id>` (ADR-016 §11), cadangannya `mui nilai <id> <kode>` (skor berbobot L1–L4, remedial < 70%), dek Anki dari soal L1–L2.
- **Halaman web:** `/belajar/<id>` memuat isi modul penuh dengan jawaban tertutup, dan terbit otomatis saat modul masuk `main` (LAB-ADR-016 §10). Boleh diindeks sejak audit hak cipta U21; contoh terkenal tidak dipakai tanpa menyebut sumber.
- M2 bertanda 🧪 menjadi fixture tes Lab setelah dicocokkan dengan kunci (LAB-ADR-016 §5.4).

### 5.2 Kanal

- Pilot 8 episode + trailer terjadwal 9 Jan – 24 Apr 2027 (trailer + A1 DBD 9 Jan, K1 Snow 23 Jan, A2 cabai 13 Feb, K6 weton 27 Feb, A6 macet 13 Mar, K7 Sosrobahu 27 Mar, A5 cicilan 10 Apr, K9 Pranata Mangsa 24 Apr). #9 TKA (U12) episode pertama yang diproduksi di monorepo.
- Waktu manusia ±1 jam/minggu (Jumat 13–14) + QA dari HP. Alur: ide (bank ide Kamis) → naskah Claude → `mui vo` → animasi Claude → `mui draf` → QA → `mui final` → unggah di Studio → `mui tandai <ep> unggah`.
- Review pilot dan serial baru (Laboratorium Matematika, U20) diputuskan di U16 (±27 Mar 2027).

### 5.3 Lab

Prinsip: pendukung keputusan, bukan sistem resmi; spesifikasi di `docs/mathematics/<proyek>/` adalah sumber; nilai harapan tes hanya dari hitung tangan; data ilustrasi diberi label.

| Proyek                         | Masalah                                                                                                                         | Matematika inti                                                                             | Status                                                                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MealOps**                    | Menu dapur massal yang memenuhi gizi dengan anggaran tetap saat harga berubah, lalu produksi dan distribusinya (arah baru, U38) | Program linear, pemrograman stokastik; tahap akhir CVRPTW, multi-trip, batch produksi, ALNS | Model MO-1 selesai dan menjadi tahap akhir; Python sampai MO-3.1; port menunggu tahap 3. Tahap 1 (menu, harga hari ini) 24 Apr – 30 Mei 2027 (U15). Keputusan: `docs/mathematics/mealops/keputusan.md` |
| **PanganWatch** (Harga Pangan) | Gejolak harga cabai, beras, gabah, telur di Jawa Timur                                                                          | ARIMA, GSTAR, state-space + Kalman, deteksi anomali, LSTM pembanding                        | Data L1 berjalan sejak 17 Des 2026; fitur 5 Jun – 10 Okt 2027, satu per akhir pekan sesudah minggu Belajar-nya (U15)                                                                                   |
| **DengueSim**                  | Wabah DBD musiman dan intervensi                                                                                                | SEIR–SEI, R₀, EKF/EnKF, PINN, kontrol optimal                                               | Mengikuti J2 (22 Nov 2027 – 7 Mei 2028); produk = simulator skenario, TBC menyusul setelah DBD (U38)                                                                                                   |
| **Banjir**                     | Kapan alarm harus berbunyi dari data TMA                                                                                        | Kalman, peluang; lalu Saint-Venant 1D, EnKF, PINN PDP                                       | Lab resmi sejak 29 Des 2026 (U38); arsip TMA berjalan; tahap 1: 16 Okt – 21 Nov 2027 (U15)                                                                                                             |
| **Mini-lab**                   | "Coba sendiri" untuk episode Kanal                                                                                              | Siklus FPB/KPK + weton, Nagel–Schreckenberg, anuitas + bagi dua/Newton                      | Live: `/coba/siklus`, `/coba/macet`, `/coba/cicilan`                                                                                                                                                   |

**Data L1** (rancangan L1-DESAIN rev. 2): PIHPS harian (riwayat 2017–2026) dan TMA Posko Banjir DSDA tiap jam ke `lab_data`; arsip mentah adalah sumber kebenaran, tabel bisa dibangun ulang. Panel Harga dan BPBD tidak terjangkau dari VPS; BPS dan data.go.id bulanan menyusul.

## 6. Kolaborasi

| Pihak  | Tanggung jawab                                                                                                                |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Bagas  | Pemilik model: asumsi, persamaan, nilai harapan hitung tangan, verifikasi, keputusan, persetujuan tayang, merge PR lajur Kode |
| Claude | Penjelasan, soal dan umpan balik, seluruh kode, tes, naskah dan materi draf, dokumen, PR                                      |

| Mode   | Untuk                                                  | Alur                                                                                                                                       |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **M**  | Matematika berat yang tidak ada di kurikulum (MealOps) | Konsep dituntun → contoh → 3–5 soal (jawaban tidak diberikan sebelum dicoba) → umpan balik → spesifikasi + nilai harapan → kode Claude → V |
| **K**  | Matematika ringan atau sudah dipelajari di Belajar     | Konsep singkat → kode Claude → V                                                                                                           |
| **T**  | Setup, infrastruktur, deploy                           | Claude memberi langkah dan berkas lengkap → Bagas menjalankan → checklist                                                                  |
| **Md** | Frontend                                               | Bagas mengimplementasikan → Claude mereview                                                                                                |
| **V**  | Verifikasi                                             | Bagas menjalankan tes, mencocokkan dengan hitung tangan, menjawab 1–2 pertanyaan tentang kode                                              |

**Aturan kode:** nama fungsi dan berkas dalam bahasa Inggris, komentar bahasa Indonesia untuk setiap fungsi dan merujuk ke bagian spesifikasi (`// model.md §2.7`); toleransi tes diturunkan dari bound galat, tidak dari hasil; oracle brute force sederhana dan tidak diimpor kode produksi; satu konsep dan satu tugas per pesan, contoh angka dulu.

## 7. Alur thread

- Satu thread = satu keluaran, dibuka dengan `Lanjut <ID>` di Claude project **Matematika untuk Indonesia**. Claude membaca `docs/PROGRESS.md` (salinannya di project) lalu hanya dokumen di kolom "Baca".
- Diskusi dulu, eksekusi setelah disetujui. Keputusan rinci masuk dokumen keluaran thread (`claude/<NAMA>.md` di project, atau berkas repo).
- Menutup thread: ubah Status + Catatan (≤ 1 kalimat) dan tambah satu baris Log di `docs/PROGRESS.md` lewat PR `konten/progress-<tanggal>`, lalu salin ke project. Log menyimpan 10 baris; yang lebih tua masuk `docs/CHANGELOG.md`.
- ID thread: `U<nn>` untuk pekerjaan lintas pilar sampai 18 Apr 2027; setelah itu satu thread per fitur Lab dengan nomor U yang berlanjut (U39–U61, U15). Thread yang melebar dipecah a/b.

## 8. Roadmap ringkas

| Kapan                    | Tonggak                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------- |
| 4 Jan 2027               | P1-M1 terkirim; nilai lewat `/belajar`                                                 |
| 8 Jan                    | Email Belajar pindah ke runner v3 (U08c)                                               |
| 9 Jan                    | Trailer + A1 tayang                                                                    |
| 11 Jan · 21 Feb          | Tugas Claude harian aktif · tugas produksi Belajar pertama (U08d)                      |
| 14 Feb                   | U09 tenggat; U08d selesai                                                              |
| 29 Des 2026              | Kurikulum v3 berlaku (U11, selesai)                                                    |
| ±27 Mar                  | Review pilot Kanal (U16)                                                               |
| 11 Apr                   | Platform belajar MVP (U14, selesai Des 2026); roadmap Lab 2027 (U15, selesai Des 2026) |
| 19 Apr                   | Jalur J1 Kurikulum v3 mulai                                                            |
| 24 Apr – 30 Mei          | MealOps tahap 1                                                                        |
| 5 Jun                    | Fitur PanganWatch pertama                                                              |
| 10 Okt 2027              | PanganWatch v1 (capstone J1)                                                           |
| 16 Okt – 21 Nov 2027     | Banjir tahap 1                                                                         |
| 22 Nov 2027 – 7 Mei 2028 | DengueSim (J2)                                                                         |

Rincian Lab per akhir pekan: `claude/U15-ROADMAP-LAB.md` dan tabel Fase 3 di `docs/PROGRESS.md`; versi lama ada di arsip v1.25 §7–§8.

## 9. Keputusan terbuka

1. Penyedia LLM dan batas biaya bulanan untuk AI gateway.
2. Nama final PanganWatch.
3. Wilayah studi DengueSim dan nasib MCMC (D4) — saat revisi roadmap J2 (±Nov 2027).
4. Fisika aliran (Saint-Venant) di lab Banjir — ±awal 2028; tahap 1 sudah dijadwalkan (U15).
5. Bentuk tampilan harga PIHPS dan TMA bila izin tidak didapat — U39, paling lambat U47 (peta harga).
6. Lanjutan L1: BPS + data.go.id bulanan (kunci API BPS), sumber gabah harian, riwayat TMA lewat permohonan data BPBD, penanda hari libur PIHPS sebelum Mg 14.
7. Lisensi repo publik (kode dan materi); sekarang belum ada berkas LICENSE — belum dijadwalkan (U21 K5).

## 10. Konteks singkat

> Matematika untuk Indonesia: karya pribadi Bagas dengan tiga pilar di satu monorepo publik `Adrianus-Bagas/applied-math-lab`. **Belajar** (Kurikulum v3, 10 jam/minggu, modul M1/M2 dikirim email, produksi oleh tugas terjadwal Claude) memasok hitungan tangan M2 sebagai fixture **Lab** (TypeScript penuh: portal Next.js statis di GitHub Pages, NestJS api + worker + ingest, antrean PostgreSQL, `packages/matematika` dipakai worker dan browser; deep learning ditulis dari nol). **Kanal** YouTube (tayang Sabtu 16.00, pilot 9 Jan – 24 Apr 2027) menautkan mini-lab "Coba sendiri". Proyek Lab: MealOps (VRP + produksi, menu bergizi mulai 24 Apr 2027; rute di tahap 3), PanganWatch (data L1 sejak Des 2026, fitur mulai 5 Jun 2027), DengueSim (J2), calon banjir. Otomasi: Telegram awalan `mui` → Hermes → runner `otomasi/` di VPS; render Manim terkunci `flock`. Lajur push: Kode lewat PR yang ditinjau Bagas, Konten (`unit/`, `belajar/`, `kanal/`, PROGRESS, CHANGELOG) lewat `konten/*` merge otomatis, VPS hanya ke `vps/hasil`. Data pribadi di `mui-catatan` (privat). Kode: nama Inggris, komentar Indonesia; nilai harapan hanya dari hitung tangan. Kendali kerja: `docs/PROGRESS.md`.
