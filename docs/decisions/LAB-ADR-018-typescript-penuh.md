# LAB-ADR-018: Lab TypeScript penuh; Python hanya untuk media

- **Status:** Diterima 2026-12-15; catatan implementasi U17 di §6
- **Menggantikan:** LAB-ADR-017 kecuali §3 (frontend statis di GitHub Pages). Melalui 017: LAB-ADR-001, 002, 004 (bagian Rust), 006, 007, 009, 011 (bagian Go), 015.
- **Tetap berlaku:** LAB-ADR-003 dan 010 (antrean Postgres `SKIP LOCKED` + `LISTEN/NOTIFY`), 005 (LLM mengusulkan, solver memutuskan), 008 (monorepo; workspace tinggal pnpm untuk Lab + uv untuk `media/`), 013 (CI), 016 (monorepo terpadu).
- **Prinsip:** matematikanya dikuatkan dengan bahasa yang dikuasai. Pengguna meninjau dan meng-commit setiap patch (`PROJECT_CONTEXT` §6.5), jadi seluruh kode Lab ditulis di TypeScript.

## 1. Keputusan

| Bagian       | Pilihan                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend     | Next.js `output: "export"` di GitHub Pages (LAB-ADR-017 §3)                                                                                           |
| API          | NestJS `apps/api`: auth, CRUD, enqueue job, SSE, AI gateway                                                                                           |
| Worker       | `apps/worker`: entrypoint Nest standalone kedua, konsumsi `lab_jobs`, concurrency 1                                                                   |
| Ingest L1    | `apps/ingest`: perintah Nest standalone, dijalankan timer systemd                                                                                     |
| Matematika   | `packages/matematika`: TypeScript murni, tanpa I/O, deterministik (seed eksplisit), `Float64Array` untuk data numerik; dipakai worker **dan** browser |
| DB + migrasi | PostgreSQL 18; Drizzle (schema TS + migrasi SQL), baseline dari `lab_jobs` yang ada                                                                   |
| Kontrak      | JSON Schema di `contracts/` → tipe TS; OpenAPI dari dekorator NestJS untuk klien web                                                                  |
| Media        | `media/` tetap Python (Manim + VO); **satu-satunya** Python di repo setelah U08                                                                       |

**Aturan wajib:** komputasi berat tidak pernah berjalan di proses API (satu event loop Node). Semua job berat lewat antrean ke `apps/worker`.

## 2. Pustaka matematika

Kebijakan: **tulis sendiri** apa yang menjadi materi kurikulum; pustaka hanya untuk fondasi numerik dan pembanding.

| Kebutuhan                                                                                     | Sumber                                                                                |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Distribusi, fungsi khusus, PRNG berseed                                                       | `@stdlib/*` (paket per fungsi, bukan namespace utuh)                                  |
| Aljabar linear kecil (QR, Cholesky, SVD, eigen)                                               | `ml-matrix`                                                                           |
| LP/MIP exact (pembanding metaheuristik MealOps)                                               | HiGHS WebAssembly (`highs`)                                                           |
| ARIMA/SARIMA                                                                                  | ditulis sendiri (MLE lewat Kalman); paket `arima` (port ctsa) hanya pembanding di tes |
| Kalman/EKF/EnKF, RK4/RK45, GSTAR, GP, BO, MCMC, ALNS/GA/B&B, Split, Wilcoxon, interval Wilson | ditulis sendiri                                                                       |
| Deep learning                                                                                 | ditulis sendiri (§3)                                                                  |

## 3. Deep learning dari nol

Dibangun bertahap di `packages/matematika/autodiff`, mengikuti minggu kurikulum:

| Kapan             | Tambahan                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mg 32 (±Agt 2027) | Tensor di atas `Float64Array`, graf komputasi, backward mode balik, MLP                                                                                            |
| Mg 33             | SGD, momentum, Adam, L-BFGS                                                                                                                                        |
| Mg 34             | Sel RNN/LSTM + BPTT (LSTM pembanding PanganWatch)                                                                                                                  |
| ~~Mg 35~~         | Dibatalkan 29 Des 2026 (U11, Kurikulum v3 D3): Transformer keluar dari kurikulum; LSTM menjadi satu-satunya pembanding deep learning                               |
| J2.C (±Feb 2028)  | Turunan terhadap input untuk PINN: backward yang membangun graf (turunan tingkat dua) **atau** bilangan dual untuk input + mode balik untuk bobot; dipilih saat J2 |

- **Verifikasi:** gradient check beda hingga di setiap operasi; hitungan tangan M2 BMT sebagai fixture (Mg 32 jaringan 2 neuron, Mg 34 satu langkah LSTM).
- **Batas yang diterima:** tanpa GPU dan BLAS; model kecil (LSTM 16–64 unit, PINN 3–5 lapis × 20–50 neuron). Waktu latih ditetapkan dengan benchmark di Mg 32; job berbatas waktu.
- CNN, RL, LLM tetap di luar kurikulum.

## 4. Infrastruktur dan memori VPS (8 GB, 2 vCPU)

Frontend di GitHub Pages; API di `api.applied-math-lab.portfolio-bagas.tech` (Caddy), CORS hanya untuk origin portal, SSE langsung ke subdomain API.

| Komponen                                    | Biasa       | Puncak                                  | `mem_limit` |
| ------------------------------------------- | ----------- | --------------------------------------- | ----------- |
| OS + Docker                                 | 0,6 GB      | 0,6 GB                                  | —           |
| PostgreSQL (shared_buffers 512 MB)          | 0,7 GB      | 1,2 GB                                  | 1,5 GB      |
| Caddy                                       | 0,05 GB     | 0,1 GB                                  | 128 MB      |
| NestJS api (`--max-old-space-size=256`)     | 0,12 GB     | 0,3 GB                                  | 384 MB      |
| NestJS worker (`--max-old-space-size=1024`) | 0,15 GB     | 1,2 GB                                  | 1,5 GB      |
| Ingest L1 (sekali jalan)                    | 0           | 0,2 GB                                  | 384 MB      |
| Hermes + layanan lain                       | 1,5 GB      | 1,5 GB                                  | —           |
| Render Manim (malam)                        | 0           | 2 GB                                    | —           |
| **Total**                                   | **±3,1 GB** | **±7,1 GB bila semua puncak bersamaan** |             |

- Data numerik di `Float64Array` (di luar heap V8, tetap dihitung cgroup), jadi `mem_limit` worker > batas heap.
- Render Manim dan job worker berat tidak berjalan bersamaan (kunci di runner, U08). Swap 2–4 GB. Angka diukur ulang dengan `docker stats` setelah U17.
- **Performa:** loop skalar (ALNS, GA, B&B, simulasi) di V8 jauh lebih cepat dari Python murni; operasi matriks besar lebih lambat dari NumPy, tetapi matriks di Lab kecil. Rust kembali dipertimbangkan hanya lewat ADR baru dengan bukti profiling.

## 5. Konsekuensi dan tindak lanjut

- **U17:** walking skeleton v2; Go, Rust, WASM, `services/hello/worker`, dan uv workspace Lab dihapus setelah produksi beralih.
- **U10, U13:** mini-lab di `packages/matematika`, dipakai langsung oleh portal.
- **U15:** paket Python `services/mealops/py` di-port ke TypeScript; versi Python disimpan sebagai rujukan sampai port lolos tes yang sama, lalu dihapus. **Ditunda 29 Des 2026 (U15 D4):** model rute menjadi MealOps tahap 3 (U38), jadi port dilakukan saat tahap itu dimulai. Tahap 1 ditulis langsung di TypeScript.
- **U11/U15:** kolom Lab Kurikulum v3 memakai §3 untuk lapis AI.
- **U09:** `PROJECT_CONTEXT` §2–§3, §2.5 ditulis ulang mengikuti ADR ini. ✅ `PROJECT_CONTEXT` v2.0 (20 Des 2026).

## 6. Catatan implementasi (U17)

1. **Job dihitung di `worker_threads`, satu thread per job.** Di Python, heartbeat berjalan di thread lain. Di Node, loop sinkron memblokir event loop: heartbeat berhenti, reaper mengira worker mati, dan job dijalankan dua kali. Thread terpisah menjaga lease, dan `terminate()` bisa menghentikan loop yang melewati `timeout_s`, jadi proses tidak perlu dimatikan seperti `os._exit` di LAB-ADR-010 §3.
2. **Batas heap thread datang dari `--max-old-space-size` proses**, yang mengalahkan opsi `resourceLimits` (terukur di Node 26.15). Thread yang kehabisan heap dicatat `ERR_WORKER_OUT_OF_MEMORY` tanpa retry; worker tetap hidup.
3. **Baseline Drizzle idempoten** (`IF NOT EXISTS`, `OR REPLACE`): satu migrasi untuk database kosong dan database produksi. Tes membandingkan katalog Postgres hasil baseline dengan hasil migrasi goose lama.
4. **PRNG:** MT19937 dengan kunci `[32 bit bawah, 21 bit atas]` dari seed, normal lewat ziggurat. Angkanya berbeda dari PCG64 NumPy untuk seed yang sama; golden hash generator MealOps harus ditetapkan ulang saat port (tahap 3).
5. **`packages/jobqueue`** dipakai api dan worker: kontrak payload (Ajv, draft 2020-12), operasi antrean, jeda retry.
6. **Peralihan produksi bertahap.** Stack baru berjalan di samping yang lama dan memakai tabel `lab_jobs` yang sama. Portal lama di VPS sudah memanggil `api.`, sehingga jalur baru terbukti di produksi sebelum DNS portal pindah ke GitHub Pages. Stack lama dihapus sesudahnya.
7. **Kode matematika yang sama di server dan browser.** Halaman `/hello` menghitung ulang hasil job di browser dan membandingkannya sampai bit terakhir. Keduanya V8 saat diuji; mesin JavaScript lain boleh berbeda pada `Math.exp`/`Math.log`, yang tidak dijamin presisinya oleh ECMAScript.
8. **Stack lama dihapus (U17c).** Go, Rust, WASM, `lab_worker`, `lab-stats`, dan image `web` tersimpan di tag `lab-v1`. `services/mealops/py` menjadi proyek uv sendiri dengan lockfile sendiri, sama seperti `media/`, sampai port di MealOps tahap 3.
