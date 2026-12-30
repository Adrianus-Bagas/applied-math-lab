# Applied Math Lab

Monorepo Matematika untuk Indonesia. Bagian Lab berisi software portofolio berbasis matematika terapan untuk masalah di Indonesia: **MealOps** (optimasi dapur massal dan distribusi makanan perishable), **Harga Pangan**, dan **DengueSim**.

- Portal: <https://applied-math-lab.portfolio-bagas.tech>
- API: `https://api.applied-math-lab.portfolio-bagas.tech`

Lab ditulis penuh dengan TypeScript (LAB-ADR-018): portal Next.js statis → API NestJS → antrean job PostgreSQL → worker NestJS. Matematikanya ada di satu paket yang dipakai worker dan browser.

**Peran AI:** Claude menulis kode, draf naskah, dan draf materi. Keputusan model, verifikasi, dan persetujuan akhir ada pada pemilik repo ([FOUNDATION](docs/FOUNDATION.md)).

## Prasyarat

- Node 26 (dipin di `.node-version`) dan pnpm
- uv (Python 3.13, untuk `media/` dan MealOps Python)
- Docker dan just

## Perintah

| Perintah                          | Fungsi                                      |
| --------------------------------- | ------------------------------------------- |
| `just setup`                      | Pasang semua dependensi                     |
| `just check`                      | Lint dan test semua bagian (sama dengan CI) |
| `just fmt`                        | Rapikan format                              |
| `just db-up`, lalu `just migrasi` | Postgres dev dan skemanya                   |
| `just api`, `just worker`         | API di :8080 dan worker                     |
| `just dev-web`                    | Portal di :3000                             |
| `just --list`                     | Semua resep                                 |

## Struktur

| Direktori             | Isi                                                              |
| --------------------- | ---------------------------------------------------------------- |
| `apps/web`            | Portal statis di GitHub Pages                                    |
| `apps/api`            | API, satu modul per proyek                                       |
| `apps/worker`         | Komputasi job                                                    |
| `apps/ingest`         | Pengambil data harga pangan dan tinggi muka air                  |
| `packages/matematika` | Matematika murni, dipakai worker dan browser                     |
| `packages/jobqueue`   | Antrean job di PostgreSQL                                        |
| `packages/db`         | Skema dan migrasi Drizzle                                        |
| `packages/unit`       | Pemeriksa `unit/*.toml`                                          |
| `packages/lesson`     | Modul LaTeX Belajar → HTML untuk portal                          |
| `services/mealops/py` | MealOps Python, rujukan sampai port TypeScript (MealOps tahap 3) |
| `media/`              | Toolkit animasi dan VO (Python)                                  |
| `kanal/`, `unit/`     | Episode kanal dan registri unit                                  |
| `belajar/`            | Modul dan video Belajar                                          |
| `otomasi/`            | Runner VPS dan tugas terjadwal Claude                            |
| `docs/decisions/`     | Architecture Decision Records                                    |

Kode Go, Rust, dan Python Lab sebelum Desember 2026 tersimpan di tag `lab-v1`. Konteks proyek: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) · identitas: [docs/FOUNDATION.md](docs/FOUNDATION.md) · kemajuan: [docs/PROGRESS.md](docs/PROGRESS.md) · riwayat: [docs/CHANGELOG.md](docs/CHANGELOG.md) · keputusan: [docs/decisions/](docs/decisions/README.md).
