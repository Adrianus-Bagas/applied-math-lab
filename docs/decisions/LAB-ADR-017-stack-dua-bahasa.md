# LAB-ADR-017: Stack dua bahasa, Next.js (statis) + NestJS + Python

- **Status:** Diterima 2026-12-15; **digantikan LAB-ADR-018 pada hari yang sama**, kecuali §3 (frontend statis di GitHub Pages) yang tetap berlaku
- **Menggantikan:** LAB-ADR-001, 002, 004 (bagian crate Rust), 006, 007, 009, 011 (bagian Go), 015. Bagian frontend LAB-ADR-012/014 (image `web` di VPS) diganti §3.
- **Tetap berlaku:** LAB-ADR-003 dan 010 (antrean job Postgres), 005, 008, 013, 016

Catatan sejarah: bagian yang digantikan LAB-ADR-018 hanya diringkas di sini.

## 1. Konteks

- Empat bahasa (TypeScript, Go, Python, Rust) untuk satu orang yang meninjau dan meng-commit setiap patch, padahal Go dan Rust bukan bahasa sehari-harinya. Rantai alat ikut berlipat: Cargo, maturin, PyO3, wasm-bindgen, golangci, goose, empat job CI.
- Kode Go dan Rust di repo baru kerangka; kode domain MealOps sudah Python dan akan diulang (U15). Ongkos pindah kecil.
- Bottleneck Lab ada di komputasi (satu worker, ρ < 0,7), bukan di lalu lintas API portofolio.

## 2. Keputusan (digantikan LAB-ADR-018)

Next.js statis, **satu** aplikasi NestJS dengan satu modul per proyek, worker Python (NumPy/SciPy), antrean Postgres tanpa Redis, Drizzle. Rust dihapus seluruhnya; kembali dipertimbangkan hanya dengan bukti profiling lewat ADR baru. LAB-ADR-018 mengganti worker Python dengan TypeScript.

## 3. Frontend di GitHub Pages (bukan Vercel)

- **Alasan:** repo sudah publik dan CI sudah di GitHub Actions, jadi tidak ada platform baru. Portal cukup statis: halaman konten (`/belajar/<id>` dari `unit/` saat build), mini-lab di browser, dan dashboard yang mengambil data dari API.
- **Batas yang diterima:** tanpa SSR, route handler, middleware, server action, ISR, atau optimasi gambar (`images.unoptimized`). Rute dinamis wajib `generateStaticParams`; data per run memakai query string (`/mealops/run?id=…`) dan diambil di klien.
- **Kuota:** situs ≤ 1 GB, bandwidth lunak 100 GB/bulan, batas waktu deploy 10 menit. Bukan untuk penggunaan komersial (sesuai: karya pribadi).
- **Domain:** `applied-math-lab.portfolio-bagas.tech` → Pages (CNAME di DNS). API di `api.applied-math-lab.portfolio-bagas.tech` → Caddy di VPS, CORS hanya untuk origin portal; `EventSource` langsung ke subdomain API.
- **Jalan keluar:** bila kelak butuh SSR, pindah ke Vercel Hobby (non-komersial) tanpa mengubah kode aplikasi, hanya menghapus `output: "export"`.
