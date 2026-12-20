# PROJECT_CONTEXT — Applied Math Lab

> **Versi dokumen:** 1.25
> **Terakhir diperbarui:** 2026-12-13
> **Status:** Dokumen induk lab. Semua proyek dimulai dari nol dengan arsitektur seragam.
> **Dokumen turunan:** `PROJECT_CONTEXT` MealOps v3.1 (dokumen lama berjudul _MBG v3.1_) tetap menjadi rujukan **model matematis dan algoritma MealOps**; istilah khusus program MBG/SPPG di dalamnya dibaca sebagai istilah umum menurut glosarium §5.1. Bagian yang digantikan oleh dokumen ini dicantumkan di §5.1.
> **Rencana lintas proyek:** `RENCANA_TERPADU.md` (AML · Belajar Matematika Terapan · Matematika untuk Indonesia) di Project knowledge. Urutan proyek dan alokasi waktu di dokumen ini mengikutinya (§1.1, §8).

### Perubahan v1.25 (13 Des 2026, penyelarasan dengan Kurikulum v2 BMT)

- **Waktu Lab ±7 jam/minggu di akhir pekan** sejak 4 Jan 2027 (Sabtu 09.30–12.00 + 13.30–15.30, Minggu 09.30–12.00). Hari kerja dipakai BMT (Kurikulum v2, 10 jam/minggu) dan review MuI. Sampai 3 Jan 2027 slot hari kerja masih boleh dipakai Lab (§8.1, §8.3).
- **Siklus AML · BMT · MuI** (§1.1): BMT memasok matematika dan hitungan tangan, AML membangun produk, MuI mendistribusikannya. Rencana lengkap di `RENCANA_TERPADU.md`.
- **MealOps MVP dipecah** (B1): **MealOps-1** = MO-1 sampai MO-8 (ALNS) + MO-WS, sisa ±78 jam inti, target awal April 2027 (paling lambat 18 Apr). **MealOps-2** = MO-9 (GA) dan MO-10 sampai MO-14 (perbandingan, multi-trip, produksi, holding, Monte Carlo), dikerjakan di minggu cadangan BMT dan setelah DengueSim. Konsekuensi: holding time baru menjadi produk di MealOps-2 (§7.3, §7.8).
- **Urutan baru** (B2): L0 → MealOps-1 → Harga Pangan (mengikuti BMT J1, 19 Apr – 10 Okt 2027) → DengueSim (mengikuti BMT J2, 22 Nov 2027 – 7 Mei 2028) → L-Final → MealOps-2 → pasca-MVP (§8).
- **Harga Pangan mengikuti kolom "Lab" BMT J1** (B3): roadmap P1–P8 lama diganti. Matematika dipelajari di BMT (M1/M2); sub-milestone AML bermode K, T, atau Md. Regime switching dan value iteration pindah ke pasca-MVP Harga Pangan (§5.3, §7.5, §7.10).
- **L1 Pipeline data** (B4, mode T, 21–27 Des 2026): ingest PIHPS harian (cabai, beras, gabah) ke TimescaleDB dan arsip TMA banjir, terjadwal di VPS (§7.2).
- **Aturan bersama M2 BMT = fixture AML** (B5, §6.3).
- **Mini-lab WASM untuk MuI** (B6, mode K): kalkulator siklus, Nagel–Schreckenberg, simulator bunga (§7.4).
- **DengueSim mengikuti BMT J2** (B7): roadmap §7.6 menjadi draf yang direvisi ±Nov 2027; produk = simulator skenario (§5.2).
- **Banjir calon proyek ke-4** (B8, BMT J3, Jun–Sep 2028): sekarang hanya arsip TMA; keputusan ±awal 2028 (§5.4, §9).
- **Timeline dihitung ulang** (B9) dengan ±7 jam/minggu dan urutan baru (§8).
- **Penomoran §7 berubah:** 7.1 L0, 7.2 L1, 7.3 MealOps-1, 7.4 Mini-lab MuI, 7.5 Harga Pangan, 7.6 DengueSim, 7.7 L-Final, 7.8 MealOps-2, 7.9 MealOps pasca-MVP, 7.10 Harga Pangan pasca-MVP. Rujukan §7.x di entri perubahan lama memakai penomoran lama.
- §1, §2.4, §3, §4.4, §5, §6, §7, §8, §9, §10 diperbarui.

### Perubahan v1.24 (11 Des 2026, MO-3.1)

- **MO-3.1 selesai; MO-3 dimulai** (§7.2). Kontrak solusi `mealops.solution.v1` (`mealops.solution`, skema di `contracts/mealops/solution.v1.schema.json`) dan decoder `mealops.decode` (solusi → jadwal).
- **Keputusan MO-3.1** (§5.1): representasi kendaraan → trip → node tanpa dapur; decoder menghitung, tidak menilai; `a_j` mentah dan berangkat secepat mungkin; `mealops.schema` menulis dua kontrak.
- **Alur commit:** pengguna yang membuat commit dari patch atau perubahan Claude, supaya bisa meninjau setiap perubahan (§6.5).
- §3, §5.1, §6.5, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.23 (10 Des 2026, MO-2.3b)

- **MO-2.3b selesai; MO-2 selesai** (§7.2). Paket `mealops.solomon` (parser instans dan solusi, penskalaan bulat, BKS); data `datasets/mealops/solomon/`; fixture `n4.instance.json`. Sub-milestone pertama dengan kode oleh Claude (mode K).
- **Keputusan MO-2.3b** (§5.1): Solomon tipe sendiri; `c = ⌈√(S²D)⌉` dengan jarak dan jam dikali `S` (bawaan 10 000); biaya BKS float dari rute; objektif BKS `(k, D)` leksikografis; `raw/` Solomon di-commit dengan `SHA256SUMS` dan `-text`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.22 (10 Des 2026, pembagian kerja baru)

- **Pembagian kerja baru (§6):** pengguna fokus pada matematika, Claude menulis seluruh kode. Dasarnya data `PROGRESS.md`: MO-1 (matematika murni) selesai dalam ~23 jam dari estimasi 31, sedangkan sub-milestone tempat pengguna menulis kode membengkak (MO-2.2 ~1,5×, MO-2.3a ~3×).
- **Mode baru:** **M** (Matematika: sesi konsep → contoh soal → soal untuk pengguna → umpan balik → spesifikasi + nilai harapan hitung tangan; lalu kode Claude; lalu verifikasi) dan **K** (Kode: sesi konsep singkat → kode Claude → verifikasi). **V** (verifikasi oleh pengguna) menutup setiap sub-milestone M dan K. Mode **L** (Latihan) dipensiunkan; T dan Md tetap.
- **Label dan estimasi jam (§7)** untuk semua sub-milestone yang belum dimulai: L ⭐ dan beberapa L yang matematikanya berat → M (0,6 × jam lama); L lainnya → K (0,4 × jam lama, minimal 1); T dan Md tidak berubah. Dikalibrasi ulang setelah MO-3.
- **Timeline (§8)** dihitung ulang: tiga MVP 671 → 444 jam inti; kalender sisa dimulai Senin 14 Des 2026.
- §6, §7, §8, §10 diperbarui.

### Perubahan v1.21 (28 Nov 2026, MO-2.3a)

- **MO-2.3a selesai** (§7.2). Oracle Model A `mealops.testing.oracle_model_a` (dict JSON mentah, enumerasi partisi RGS × permutasi × pemeriksaan rute); fixture `h5.variants.json`, `h5s.instance.json`, `h5p.instance.json`, `expected.model-bd.json`; status tiap fixture di `docs/mathematics/mealops/README.md`.
- **Keputusan MO-2.3a** (§5.1): nilai harapan hanya dari hitung tangan; oracle di `mealops.testing`; varian = JSON Patch `replace`; fixture Model B/D sebagai data sampai oracle-nya ada; `datasets/` tidak lagi diabaikan prettier (kecuali `synthetic/` dan `**/raw/`).
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.20 (25 Nov 2026, MO-2.2)

- **MO-2.2 selesai** (§7.2). Paket `mealops.generator` (`rng`, `geometry`, `demand`, `windows`, `params`, `build`, CLI `just gen`); distribusi dan jaminan di `docs/mathematics/mealops/generator.md`.
- **Keputusan MO-2.2** (§5.1): G1–G5 (jaminan tingkat 1 + dua uji tingkat 2, aliran bernama, aritmetika bulat, nama + manifest, `synthetic/` tidak di-commit).
- Ruff `allowed-confusables = ["σ", "ρ", "ν", "–"]` untuk notasi matematika di komentar (§2.5).
- **Mode Latihan (§6.2) disesuaikan atas permintaan pengguna:** penjelasan lebih sederhana dan **satu bagian kecil per sesi** (paling banyak satu konsep dan satu tugas per pesan); MO-2.3 dipecah menjadi 2.3a dan 2.3b.
- §2.5, §3, §5.1, §6.2, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.19 (23 Nov 2026, MO-2.1)

- **MO-2.1 selesai; MO-2 dimulai** (§7.2). Paket Python `mealops` di `services/mealops/py` (pola baru `services/<proyek>/py`).
- **MO-ADR-009** (`docs/decisions/MO-ADR-009-kontrak-instans.md`): kontrak instans `mealops.instance.v1`; model Pydantic sebagai sumber, JSON Schema di-generate ke `contracts/mealops/`; tingkat 1 = skema (Python + Go) + `check_input` (antar-field, Python); tingkat 2 tidak masuk kontrak.
- Fixture pertama `datasets/mealops/fixtures/h5.instance.json`; `just schema`; filter CI `services/*/py/**`, `contracts/mealops/**`, `datasets/**`.
- §2.5, §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.18 (23 Nov 2026, MO-1.6)

- **MO-1.6 selesai; MO-1 Formulasi matematis selesai** (§7.2). Semua angka contoh `docs/mathematics/mealops/model.md` diverifikasi ulang dengan enumerasi independen; satu koreksi (§4.8: 41 solusi layak, bukan 32).
- **Keputusan MO-1.6** (§5.1): batas tiga tingkat kegagalan dipertegas dengan daftar ketaksamaan per tingkat (`model.md` §3.1); "valid" hanya untuk input, "layak" untuk instans dan solusi; §1.7 nomor 8 (`Q, |K|, ρ ≥ 1`, `e_0 ≤ l_0`, `c = 0` selokasi); §7.6 memuat lima uji tingkat 2; sifat "potongan penuh selalu sendirian" hanya bila `D^max ≥ Q`.
- `docs/mathematics/mealops/` bertambah `README.md` (peta model, pemeriksaan per milestone, fixture MO-2.3 dengan nilai harapan) dan `notasi.md` (notasi gabungan, Big-M, konvensi label). Jendela masak ditulis `𝓕_j` (dulu `F_j`).
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.17 (21 Nov 2026, MO-1.5)

- **MO-1.5 selesai:** `docs/mathematics/mealops/model.md` §5 (Model C, produksi batch: P1–P8, durasi bulat `θ`, jadwal tercepat), §6 (Model D: release date I1–I2, holding I3–I4, objektif leksikografis), dan §7 (lower bound holding `ℓ_j`, jendela `F_j`, sifat Helly, greedy piercing untuk jumlah batch minimum, jadwal paling lambat dengan sifat lattice, instans H5-P yang diverifikasi enumerasi).
- **Keputusan MO-1.5** (§5.1): pemecahan demand memakai `Q̄ = min(Q, D^max)`; P4/P5 memakai "≥" dengan waktu bulat; trip boleh membawa porsi dari beberapa batch dengan satu `λ`; objektif (jarak, holding tertimbang porsi); batas bawah batch dari kapasitas dan dari jendela; holding minimum untuk rencana tetap = jadwal paling lambat.
- §1.7 `model.md` bertambah nomor 7 (parameter produksi); nomor 6 kini memakai `Q̄`.
- Notasi tambahan: `θ^c`, `θ^p`, `Q̄`, `|B|`, `b(j)`, `ℓ_j`, `F_j = [L_j, U_j]`, `β*`, `M^R`, `M^h_j`, `t^cepat`, `t^lambat`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.16 (18 Nov 2026, MO-1.4)

- **MO-1.4 selesai:** `docs/mathematics/mealops/model.md` §4 (Model B multi-trip + pemecahan demand): aturan pemecahan "penuh dulu" beserta buktinya, trip sebagai fungsi jam berangkat (`T_j(S) = max(S + Δ_j, T*_j)`), ringkasan trip `(Δ, E*, S^max)`, rantai trip pada satu kendaraan, formulasi G0–G10 dengan Big-M per baris, dan instans H5-S yang diverifikasi enumerasi.
- **Keputusan MO-1.4** (§5.1): trip pertama tanpa `λ` sehingga `ρ = 1` sama dengan Model A; formulasi v3.1 §8.6 ditambah propagasi muatan dan urutan trip bersyarat; batas bawah kini dalam satuan trip; notasi `Δ` (bukan `D`, yang berarti ukuran batch).
- Notasi tambahan: `X_ij`, `Δ_j`, `Δ`, `E*`, `S^max`, `M^S_j`, `M^E_i`, `M^λ`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.15 (14 Nov 2026, MO-1.3)

- **MO-1.3 selesai:** `docs/mathematics/mealops/model.md` §3 (contoh hitung tangan Model A): instans H5 (`n = 5`) dengan tabel uji arc lengkap, solusi layak beserta semua 9 solusi hasil enumerasi, jebakan hitung tangan, contoh solusi tidak layak, dan empat varian instans tidak layak beserta buktinya.
- **Keputusan MO-1.3** (§5.1): tiga tingkat kegagalan dilaporkan terpisah (input tidak valid, instans tidak layak, solusi tidak layak); H5 dan variannya menjadi fixture MO-2.3; batas bawah jumlah kendaraan dari kapasitas total dan dari kelompok node yang saling tidak bisa serute.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.14 (13 Nov 2026, MO-1.2)

- **MO-1.2 selesai:** `docs/mathematics/mealops/model.md` §2 (Model A CVRPTW): graf dengan dua salinan dapur, formulasi dua-indeks F0–F8, penurunan Big-M terkecil, bukti eliminasi subtour, kesetaraan formulasi dengan pemeriksaan rute lewat jadwal tercepat, praproses arc mustahil, dan contoh `n = 4` yang diverifikasi dengan enumerasi.
- **Keputusan MO-1.2** (§5.1): `q_j` bilangan bulat ≥ 1 (diperiksa saat validasi instans); jam dapur `[e_0, l_0]` dilebur ke jendela efektif `a'_j`, `d'_j`; eliminasi subtour bersandar pada kapasitas; objektif Model A adalah total jarak; kelayakan rute diperiksa dengan satu lintasan maju.
- Notasi tambahan: `V`, `𝒜` (himpunan arc), `a'_j`, `d'_j`, `T*_j`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.13 (12 Nov 2026, MO-1.1)

- **MO-1.1 selesai; MealOps MVP dimulai** (MO-1 bertanda ⏳, §7.2). `docs/mathematics/mealops/model.md` §1 dibuat.
- **Keputusan MO-1.1** (§5.1): waktu dalam menit bulat sejak 00:00 dengan pembulatan ke atas saat instans dibuat; satu hari operasi; `d_j` membatasi mulai layanan `T_j` (setara dengan batas waktu tiba); holding = waktu konsumsi terencana − selesai masak; asumsi baru `δ ≥ s_j` dan ketaksamaan segitiga `τ`, keduanya diperiksa saat validasi instans.
- **Glosarium §5.1 diperluas** (waktu makan, buffer, ompreng, penomoran `M<n>.<k>` → `MO-<n>.<k>`) dan ditambah aturan notasi: glosarium §8.1 MealOps v3.1 adalah notasi kanonik; notasi tambahan (`A_j` tiba, `W_j` tunggu) dicatat di `model.md`.
- MealOps v3.1 kini tersimpan di Project knowledge sebagai `claude/PROJECT_CONTEXT_MEALOPS_v3.1.md`.
- §3, §5.1, §6.5, §7.2, §8.3, §10 diperbarui.

### Perubahan v1.12 (11 Nov 2026, L0.11)

- **L0.11 selesai; L0 Fondasi Lab selesai.**
- **LAB-ADR-015** ditambahkan (§2.3): jalur Rust → WASM. Crate binding `<nama>-wasm`, `cargo build` + `wasm-bindgen-cli` (tanpa wasm-pack) dengan versi dipin di tiga tempat, profil `wasm-release`, glue di `apps/web/src/wasm/` dan biner di `apps/web/public/wasm/` (bundler tidak menyentuh `.wasm`), pembungkus bertipe di `src/lib/`, tahap Rust di image `web`, dan Rust + CLI di job `check (web)`.
- `docs/decisions/` mendapat `TEMPLATE.md` dan `README.md` (indeks); LAB-ADR-010 yang tertinggal sejak L0.4 ikut di-commit.
- **`docs/PROGRESS.md` kini ada di repo dan menjadi sumber utama**; salinan di Project knowledge diperbarui pada penutupan thread (§6.5).
- §2.3, §2.5, §3, §6.5, §7.1, §7.3 (D6.1), §10 diperbarui.

### Perubahan v1.11 (11 Nov 2026, L0.10)

- **L0.10 selesai:** `lab_stats` bertambah modul `floats`, `summation`, `distance`, `tolerance`, `quadrature`.
- **Aturan toleransi tes:** selalu eksplisit dan diturunkan dari bound galat (pembulatan: c·κ·u; pemotongan: orde metode; ditambah galat oracle), tidak pernah dari hasil yang diuji atau bawaan pustaka.
- Matriks jarak memakai broadcasting; rumus Gram hanya setelah koordinat dipusatkan.
- SciPy + `scipy-stubs` menjadi dependensi dev (oracle di tes).
- §2.5, §7.1, §8.3 diperbarui.

### Perubahan v1.10 (10 Nov 2026, L0.9b)

- **L0.9b selesai:** modul `lab-numerics::cfrac` (iterator generik `Convergents<I>`, `FusedIterator`, aritmetika `checked_*`, `sqrt2_convergents`, `sqrt2_approx`).
- **Verifikasi deploy disesuaikan** dengan perbaikan `lab-deploy` di L0.9a: yang dibandingkan adalah ID image per tag untuk setiap layanan; versi tertanam hanya dicatat (§2.3, §3, §4.5, §10, dan LAB-ADR-014).
- `-i64::MIN` di `Rational` ditutup: `from_i128` menormalkan tanda di i128 dan panic bila hasil tidak muat di i64.
- §7.1 dan §8.3 diperbarui.

### Perubahan v1.9 (10 Nov 2026, L0.9a)

- **L0.9 dipecah** menjadi L0.9a (sesi 1–5, selesai) dan L0.9b (iterator), sesuai §6.5: jam aktual ~20 dari estimasi 9.
- **Mode Latihan (§6.2) berubah:** penurunan rumus matematika kini dituntun lengkap langkah demi langkah dan ditutup cek pemahaman singkat; kode tetap ditulis pengguna, dengan kerangka yang memuat sebagian potongan kode dan langkah bernomor.
- `lab-numerics` bertambah modul `poly`, `roots`, `quad`, `rational`; `stats::Moments` mendapat `merge`/`merged` (Chan) dan field privat + getter.
- §6.2, §7.1, §8.3, §10 diperbarui. **Kalibrasi:** sub-milestone Mode Latihan pertama memakan ~2× estimasi.

### Perubahan v1.8 (2 Nov 2026, L0.8)

- **LAB-ADR-014** ditambahkan (§2.3): hardening VPS (user admin, SSH kunci saja, firewall dua lapis UFW + hPanel, update otomatis + reboot 03:00 WIB, swap, Docker resmi dengan log driver `local`), domain `applied-math-lab.portfolio-bagas.tech` dengan TLS Caddy, `infrastructure/compose.vps.yaml` (image GHCR `sha-<7>`), deploy otomatis lewat user `deploy` yang dikunci forced command `lab-deploy` (SHA wajib di riwayat `main`, konfigurasi diunduh dari commit yang sama), job CI `retag` + `deploy` (environment `production`), dan monitor uptime eksternal.
- **Keputusan Terbuka nomor 10 ditutup:** slot job berat = cgroup systemd `lab-workers.slice` (`CPUQuota=100%`) sebagai induk semua container worker; kernel yang memaksakan total worker ≤ 1 vCPU.
- **Terverifikasi:** SSE lewat TLS tanpa buffering, stack pulih sendiri setelah reboot, sertifikat bertahan di volume.
- §2.2, §2.5, §3, §4.2, §4.4, §4.5, §4.6, §7, §8.3, §9, §10 diperbarui. Konfigurasi host yang dipasang manual tinggal di `infrastructure/vps/`.

### Perubahan v1.7 (1 Nov 2026, L0.7)

- **LAB-ADR-013** ditambahkan (§2.3): satu workflow `ci.yml` (`changes` → `check` matrix dinamis → `images` → gerbang `ci-ok`); setiap job memanggil `just ci-<bahasa>` dan gabungannya sama dengan `just check`; path filter dengan anchor (Rust ikut memicu Python); image dibangun setelah check lulus dan di-push ke GHCR hanya dari `main` (tag `sha-<7>` + `main`, `VERSION` via build-arg, package publik); action dipin ke SHA + Dependabot; ruleset `main` (PR wajib, `ci-ok` wajib).
- `justfile`: resep `setup-py`, `setup-node`, `ci-go`, `ci-rust`, `ci-python`, `ci-web`; `check` kini mencakup web dan mypy memeriksa `services/*/worker/src`. Skrip `typecheck` web menjalankan `next typegen` lebih dulu.
- **Bug L0.6 ditemukan dan diperbaiki:** `buildinfo.Version` tidak pernah tersuntik karena paketnya tidak diimpor (linker membuangnya, `-X` diabaikan tanpa error). Kini `hello-api version` + log versi saat start + test `-X` + smoke test image.
- §2.5, §3, §4.5, §6.5, §7, §8.3, §10 diperbarui. **Alur penutupan thread berubah:** branch → PR → squash merge (push langsung ke `main` ditolak).

### Perubahan v1.6 (1 Nov 2026, L0.6)

- **LAB-ADR-012** ditambahkan (§2.3): image Docker multi-stage dengan konteks build root repo (`.dockerignore`), Go → distroless static nonroot (+ `jobqueuectl`, subperintah `healthcheck`), worker Python slim yang membangun wheel release maturin lewat `uv sync --no-editable` (runtime hanya `.venv` + `contracts/jobs`), Next.js standalone; Compose lokal `infrastructure/compose.yaml` (postgres, `migrate` sekali jalan, api, worker, web, Caddy `:8000`); **Caddy memegang routing `/api` di container**, rewrite Next.js hanya di `next dev`.
- §9 Keputusan Terbuka nomor 10 ditunda ke L0.8.
- §2.5, §3, §4.5, §4.6, §10 diperbarui (resep `stack-*`, Dockerfile per layanan, `Caddyfile.local`).
- §7: status sub-milestone ditandai ✅ (selesai) dan ⏳ (sedang dikerjakan).

### Perubahan v1.5 (1 Nov 2026, L0.5)

- **LAB-ADR-011** ditambahkan (§2.3): Go API dengan pustaka standar (`ServeMux` berpola metode, pola `run`, timeout eksplisit, graceful shutdown, `/healthz` liveness tanpa DB, `/readyz` ping DB), enqueue transaksional dari HTTP, SSE berbasis snapshot dengan satu koneksi LISTEN per proses (hub), heartbeat 15 s + polling cadangan, portal Next.js dengan rewrite `/api` di dev (`compress: false`), kontrak TS ditulis tangan (OpenAPI ditunda ke API domain pertama).
- **LAB-ADR-010** diperbarui: NOTIFY `lab_job_progress` kini dikirim oleh trigger `lab_jobs_progress_notify` (migrasi `jobqueue` `00002`) setiap status atau progres berubah.
- §2.5 dan §3 diperbarui (`services/hello/api`, `apps/web`, resep `api-hello`, `dev-web`, `lint-web`, `test-web`).

### Perubahan v1.4 (31 Okt 2026)

- **Proyek pertama digeneralisasi** dari "MBG Operations Optimizer" menjadi **MealOps — optimasi dapur massal dan distribusi makanan perishable**. Model matematis dan algoritmanya tidak berubah; yang berubah adalah framing masalah (§1, §5.1), nama, dan identifier.
- Prefiks milestone `MBG-n` menjadi `MO-n`; direktori `services/mbg` menjadi `services/mealops`; crate `mbg-core` menjadi `mealops-core`; rute portal `/mealops`; `docs/mathematics/mealops/`. Belum ada kode proyek ini di repo, jadi penggantian nama tidak memerlukan migrasi.
- Rujukan `PROJECT_CONTEXT` MBG v3.1 menjadi `PROJECT_CONTEXT` MealOps v3.1, dengan glosarium istilah lama → umum di §5.1.

### Perubahan v1.3 (31 Okt 2026, L0.4)

- **LAB-ADR-010** ditambahkan (§2.3): antrean job implementasi sendiri di PostgreSQL (klaim `SKIP LOCKED` satu perintah, lease + fencing token `attempts`, NOTIFY sebagai petunjuk + polling cadangan, heartbeat/reaper, watchdog timeout, retry dengan backoff equal jitter, worker crash-only) dan kontrak payload JSON Schema 2020-12 per `<kind>.v<N>`.
- §9 Keputusan Terbuka nomor 3 dan 4 ditutup; nomor 10 ditambahkan (slot job berat lintas database).
- §2.5 baris Pengujian, Akses DB, dan Kontrak diperbarui; §3 struktur repo diperbarui (`contracts/`, `packages/go/jobqueue`, `packages/python/lab-worker`, `services/hello/worker`, `infrastructure/compose.dev.yaml`); catatan advisory lock di §4.4.

### Perubahan v1.2 (30 Okt 2026, L0.3)

- **LAB-ADR-009** ditambahkan (§2.3): core Rust murni + crate binding `-py` terpisah (PyO3 abi3, tanpa fitur `extension-module`), layout campuran maturin dengan stub `.pyi`, `PYO3_PYTHON` dipin ke `.venv`, `just py-ext` sebelum pytest, input array tanpa salin lewat rust-numpy, toleransi oracle dari analisis galat.
- **LAB-ADR-007** diperbarui: `py.allow_threads` sekarang bernama `py.detach` (PyO3 ≥ 0.26), plus kontrak mutasi array.
- §3 struktur repo diperbarui (`lab-numerics-py`, `.cargo/config.toml`, konvensi `services/*/core-py`).

### Perubahan v1.1 (30 Okt 2026, L0.2)

- **LAB-ADR-008** ditambahkan (§2.3): monorepo, satu Go binary per proyek, **satu `go.mod` di root** (bukan `go.work`), `just` sebagai task runner, semua toolchain dipin.
- §2.5 baris Workspace dan §3 struktur repo diperbarui sesuai kondisi repo nyata.
- §9 Keputusan Terbuka nomor 1 dan 2 ditutup.

### Perubahan utama (30 Okt 2026)

- Lab berisi tiga proyek: **MBG Operations Optimizer** (sejak v1.4: **MealOps**), **DengueSim** (DBD), dan **Harga Pangan** (nama kerja: PanganWatch).
- **Arsitektur empat lapisan seragam** untuk semua proyek: Next.js → Go → Python → Rust.
- Proyek pertama dimulai ulang. Stack lama (Go sebagai satu-satunya backend, tanpa Python) digantikan.
- Fondasi lab (L0) dibangun sekali dan dipakai ulang oleh ketiga proyek.
- Roadmap baru dengan sub-milestone **≤ 10 jam**, ditambah timeline lab secara keseluruhan.

---

## 1. Visi

Laboratorium portofolio berisi **tiga software** (ditambah satu calon proyek keempat, §5.4) yang intinya adalah implementasi **matematika terapan** (dengan AI sebagai pendukung) untuk masalah nyata di Indonesia. Setiap proyek mewakili **cabang matematika yang berbeda**. Tujuannya ganda: membangun portofolio sekaligus mengulas kembali teori matematika terapan. Karena itu setiap implementasi harus disertai pemahaman konsepnya.

| #   | Proyek                         | Masalah                                                                                                                          | Cabang matematika utama                                                                                                |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | **MealOps**                    | Produksi di dapur massal dan distribusi makanan perishable ke banyak titik layanan dengan jendela waktu dan batas waktu konsumsi | Optimasi kombinatorial, metaheuristik, simulasi Monte Carlo                                                            |
| 2   | **DengueSim**                  | Wabah DBD musiman dan efektivitas intervensi                                                                                     | Sistem dinamik (ODE), asimilasi data (EKF/EnKF), kontrol optimal                                                       |
| 3   | **Harga Pangan** (PanganWatch) | Gejolak harga pangan pokok dan kebijakan stok penyangga                                                                          | Proses stokastik, model state-space, ramalan ruang-waktu, Bayesian optimization (regime switching dan DP di pasca-MVP) |

Urutan pengerjaan: §8. Sejak v1.25 Harga Pangan dikerjakan sebelum DengueSim, karena keduanya mengikuti jadwal BMT (§1.1).

**Prinsip bersama:** sistem pendukung keputusan, bukan sistem resmi pemerintah. Asumsi, nilai ilustratif, dan hasil model selalu diberi label yang jelas. Tidak ada klaim melampaui apa yang dibuktikan model.

### 1.1 Hubungan dengan BMT dan MuI (sejak v1.25)

Lab adalah satu dari tiga proyek yang saling menyuplai. Rinciannya di `RENCANA_TERPADU.md`.

| Proyek                                              | Peran                                                                                  | Waktu                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------- |
| **BMT** — Belajar Matematika Terapan (Kurikulum v2) | Mesin matematika: M1 (teori) dan M2 (kasus Indonesia dengan hitung tangan, data kecil) | 10 jam/minggu, hari kerja       |
| **AML** — dokumen ini                               | Produk: Claude menulis kode, pengguna memverifikasi                                    | ±7 jam/minggu, akhir pekan (§8) |
| **MuI** — Matematika untuk Indonesia                | Distribusi: episode dan Shorts (tayang Sabtu), tautan "Coba sendiri" ke portal AML     | ±1 jam/minggu + QA dari HP      |

**Aliran di antara ketiganya:**

1. **BMT → AML:** hitungan tangan M2 yang terkait fitur Lab menjadi nilai harapan tes AML (aturan di §6.3).
2. **AML → BMT:** data. Pipeline L1 (§7.2) menyediakan potongan data PIHPS untuk M2 sejak Fondasi I Mg 1 (25 Jan 2027).
3. **AML → MuI:** mini-lab WASM (§7.4) dan produk live menjadi tautan "Coba sendiri" di episode MuI.

**MealOps di luar siklus.** Matematikanya (VRP, branch-and-bound, ALNS, Wilcoxon, Monte Carlo) tidak ada di Kurikulum v2, sehingga MealOps tetap satu-satunya tempat belajar optimasi kombinatorial dan sesi mode M-nya tetap di AML. **Harga Pangan dan DengueSim mengikuti jalur BMT:** matematikanya dipelajari di BMT, dan AML tidak mengulangnya.

**Prioritas saat waktu bentrok** (`RENCANA_TERPADU.md` §4): (1) tenggat keras MuI dan keamanan → (2) BMT 10 jam/minggu → (3) AML: data dan PanganWatch → (4) MuI rutin → (5) AML: MealOps.

## 2. Arsitektur Seragam

### 2.1 Stack per lapisan

| Lapisan   | Teknologi                       | Tanggung jawab                                                                                        | Bukan tanggung jawabnya |
| --------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------- |
| Frontend  | **Next.js + TypeScript**        | UI, peta, grafik, simulasi interaktif via WASM                                                        | Logika bisnis           |
| API       | **Go**                          | Auth/RBAC, CRUD, validasi input, orkestrasi job, SSE progres, AI gateway (LLM)                        | Matematika apa pun      |
| Modelling | **Python** (dikelola dengan uv) | Persiapan data, definisi model dan skenario, kalibrasi, validasi, analisis hasil, benchmark, notebook | Loop berat              |
| Komputasi | **Rust**                        | _Hot loop_: solver, sampler, filter, simulasi                                                         | I/O, database, HTTP     |

Aturan praktis: fungsi yang dipanggil jutaan kali dalam satu run masuk ke Rust. Pekerjaan merangkai, menyiapkan, dan menganalisis masuk ke Python. Operasi yang mudah divektorisasi (reduksi, aljabar linear) tetap memakai NumPy; Rust dipakai untuk loop yang tidak bisa divektorisasi (terbukti di L0.3: NumPy mean+var lebih cepat dari Welford Rust).

### 2.2 Topologi

```text
                       Internet (HTTPS :443, HTTP/3)
                                │  applied-math-lab.portfolio-bagas.tech
                       ┌────────▼────────┐
                       │ Caddy           │  TLS otomatis, satu domain lab,
                       └───┬─────────┬───┘  routing per proyek lewat path
                           │         │ /api/<proyek>/*
              ┌────────────▼──┐   ┌──▼──────────────────┐
              │ Next.js       │──►│ Go API (per proyek) │──► API penyedia LLM
              │ lab portal    │   │ auth, CRUD, submit  │
              │ (+ modul WASM)│   └──────────┬──────────┘
              └───────────────┘              │ INSERT job (queued) + NOTIFY
                                  ┌──────────▼──────────┐
                                  │ PostgreSQL          │  data, snapshot,
                                  │ + PostGIS/Timescale │  antrean job
                                  └──────────▲──────────┘
                                             │ FOR UPDATE SKIP LOCKED
                                  ┌──────────┴──────────┐
                                  │ Python worker       │  modelling, validasi,
                                  │  └─ import core     │  analisis
                                  │     (Rust via PyO3) │  komputasi berat
                                  └─────────────────────┘
                                  semua worker di cgroup lab-workers.slice (≤ 1 vCPU gabungan)
```

### 2.3 Prinsip arsitektur (ADR lab)

- **LAB-ADR-001: Empat lapisan seragam.** Pola dipelajari sekali dan dipakai ulang di tiga proyek. Template dibangun di L0. Menggantikan ADR-001 MealOps (Go sebagai satu bahasa backend).
- **LAB-ADR-002: Go tidak memanggil Rust secara langsung.** Tidak ada cgo/FFI. Rust dikompilasi menjadi modul Python lewat **PyO3 + maturin**.
- **LAB-ADR-003: Go ↔ Python hanya lewat antrean job PostgreSQL** (`SKIP LOCKED` + `LISTEN/NOTIFY`), dengan payload JSONB yang divalidasi skema bersama. Menggantikan ADR-003 MealOps (API dan worker dalam satu binary Go). ADR-002 MealOps (Postgres, bukan Redis) tetap berlaku.
- **LAB-ADR-004: Math core murni.** Crate Rust tanpa I/O, deterministik (seed eksplisit, RNG `rand_chacha`), dan bisa diuji tanpa database atau HTTP. Ini setara ADR-004 MealOps, hanya bahasanya yang berubah.
- **LAB-ADR-005: LLM mengusulkan dan menjelaskan; solver dan validator yang memutuskan.** Akses LLM hanya lewat AI gateway di Go. Setiap angka dalam narasi LLM dicek terhadap data sumber.
- **LAB-ADR-006: Satu crate, dua target.** Crate Rust yang sama dapat dikompilasi menjadi modul Python (server) dan WASM (browser) bila perlu. Jalur WASM ditetapkan LAB-ADR-015.
- **LAB-ADR-007: Lepaskan GIL** (`py.detach`, dulu `py.allow_threads`; PyO3 ≥ 0.26) saat Rust menjalankan loop panjang, supaya worker tetap bisa mengirim heartbeat dan progres. Kontrak: array input yang dibaca tanpa salin tidak boleh dimutasi thread lain selama panggilan (dijamin worker concurrency 1).
- **LAB-ADR-008: Monorepo dan tooling lintas bahasa** (L0.2, `docs/decisions/LAB-ADR-008-monorepo-dan-tooling.md`). Satu repositori untuk ketiga proyek; satu Go binary per proyek; **satu modul Go di root** (`github.com/Adrianus-Bagas/applied-math-lab`) dengan direktif `ignore` untuk `node_modules`, bukan multi-modul + `go.work` (yang tidak dianjurkan di-commit dan memaksa `replace` di CI/Docker); workspace Cargo, uv, dan pnpm masing-masing dengan satu lockfile; `just` sebagai task runner (`just check` identik dengan CI); toolchain dipin (`rust-toolchain.toml`, `.python-version`, `.node-version`, direktif `go`, `packageManager` pnpm, prettier versi persis).
- **LAB-ADR-009: Jembatan Rust → Python** (L0.3, `docs/decisions/LAB-ADR-009-jembatan-rust-python.md`). Matematika di core murni tanpa pyo3; crate binding `<nama>-py` (`cdylib`, `test = false`) hanya mengonversi tipe dan melepas GIL. PyO3 + rust-numpy di `[workspace.dependencies]` dengan minor yang sama, fitur `abi3-py313`, **tanpa** `extension-module` (deprecated; maturin ≥ 1.9.4). Layout campuran maturin: `.so` menjadi `<paket>._core` dengan stub `_core.pyi` + `py.typed` untuk mypy strict. `.cargo/config.toml` memin `PYO3_PYTHON` ke `.venv/bin/python` (`uv sync` harus mendahului `cargo clippy`). `just py-ext` (`maturin develop --uv`) dijalankan sebelum pytest karena cache uv tidak memantau crate core. Input array lewat `PyArrayLike1` (contiguous tanpa salin, view berstride disalin sekali). Toleransi test oracle diturunkan dari analisis galat, bukan angka tetap; input identik dibandingkan dengan `==`.
- **LAB-ADR-010: Antrean job dan kontrak payload** (L0.4, `docs/decisions/LAB-ADR-010-antrean-job.md`). Implementasi sendiri (pustaka antrean hanya satu bahasa): paket Go `jobqueue` (migrasi goose embedded dengan tabel versi `jobqueue_goose_version`, `Enqueue` yang menerima `pgx.Tx` untuk enqueue transaksional) dan paket Python `lab_worker`. Tabel `lab_jobs` (`uuidv7()`, status text + CHECK, indeks parsial). Klaim = satu perintah autocommit `FOR UPDATE SKIP LOCKED`; **lock untuk mengklaim, lease untuk menjalankan**; `attempts` naik saat klaim dan menjadi fencing token di setiap tulisan worker. **NOTIFY petunjuk, tabel kebenaran**: kanal `lab_jobs` (payload kind) + polling cadangan 30 s; kanal `lab_job_progress` (payload id) untuk SSE, dikirim oleh trigger `lab_jobs_progress_notify` setiap status atau progres berubah (migrasi `00002`, L0.5). At-least-once: heartbeat 5 s, reaper ambang 15 s, waktu dari `now()` server; handler idempoten. Thread heartbeat merangkap watchdog `timeout_s` (`os._exit(EX_TEMPFAIL)`). Retry dengan backoff equal jitter; `PermanentError` dan payload invalid tanpa retry. Worker crash-only. Kontrak JSON Schema 2020-12 `contracts/jobs/<kind>.v<N>.schema.json`, divalidasi Go saat enqueue dan Python saat klaim; integer yang harus eksak dibatasi 2⁵³ − 1.
- **LAB-ADR-011: Go API, SSE, dan portal** (L0.5, `docs/decisions/LAB-ADR-011-api-hello-dan-sse.md`). Go API memakai pustaka standar: `ServeMux` dengan pola `"METODE /path/{id}"`, `log/slog`, pola `run(ctx, getenv) error`, timeout server eksplisit, graceful shutdown. `/healthz` = liveness tanpa DB, `/readyz` = ping DB. Body `POST` adalah payload job yang divalidasi `Registry` (400 JSON rusak, 413 > 64 KiB, 422 melanggar skema, 500 lainnya); enqueue dalam `pgx.BeginFunc`; sukses `202` + `Location`; error `{"error": "..."}`. **SSE berbasis snapshot**: setiap event `job` berisi status lengkap hasil baca ulang tabel, sehingga reconnect tidak butuh replay. **Satu koneksi LISTEN per proses** (hub, di luar pool) → channel per klien ber-buffer 1 dengan kirim non-blocking; subscribe sebelum snapshot awal; heartbeat 15 s merangkap polling cadangan; deadline baca dihapus dan deadline tulis dipasang per event (`http.ResponseController`); stream ditutup saat status terminal dan klien wajib `EventSource.close()`. Portal `apps/web`: rewrite dev `/api/hello/*` → `HELLO_API_URL` (meniru Caddy, tanpa CORS; sejak LAB-ADR-012 hanya aktif di `next dev`), `compress: false`; kontrak TS ditulis tangan (`HelloApiError` membawa status HTTP) sampai OpenAPI diperkenalkan di API domain pertama; vitest.
- **LAB-ADR-012: Image Docker multi-stage dan Compose lokal** (L0.6, `docs/decisions/LAB-ADR-012-docker-dan-compose-lokal.md`). Konteks build = root repo dengan `.dockerignore` (termasuk `**/*.so` agar wheel dibangun bersih); Dockerfile di samping kodenya; BuildKit cache mount; runtime non-root. **Go:** `golang` → `distroless/static-debian13:nonroot`, `CGO_ENABLED=0`, `-trimpath -buildvcs=false`, `buildinfo.Version` via `ARG VERSION`; image membawa `hello-api` + `jobqueuectl`; subperintah `hello-api healthcheck` untuk `HEALTHCHECK` (distroless tanpa curl). **Worker:** build dan runtime memakai image Python yang sama (`python:3.13-slim-trixie`, symlink venv); build memakai rustup (toolchain dari `rust-toolchain.toml`) + uv; `uv sync --no-install-workspace` lalu `--no-editable --package <worker>` membangun wheel release maturin; runtime hanya `.venv` + `contracts/jobs` (`LAB_CONTRACTS_DIR`). **Web:** Next.js `output: "standalone"` dengan `outputFileTracingRoot` = root monorepo, pnpm via `npm install -g` (Node ≥ 25 tanpa corepack), `HOSTNAME=0.0.0.0`; **rewrite `/api` hanya di `next dev`** karena rewrites dibekukan saat build. **Compose** `infrastructure/compose.yaml` (proyek `lab-local`): postgres → `migrate` sekali jalan (`jobqueuectl migrate`, `service_completed_successfully`) → api + worker (`init`, `stop_grace_period` 30 s, `restart: unless-stopped`); batas CPU/memori §4.2, `GOMEMLIMIT`, rotasi log. **Caddy memegang routing `/api` di container** (`Caddyfile.local`, `127.0.0.1:8000`): `/api/<proyek>/*` tanpa `encode` + `flush_interval -1`, sisanya ke web dengan `encode zstd gzip`.
- **LAB-ADR-013: CI GitHub Actions dan GHCR** (L0.7, `docs/decisions/LAB-ADR-013-ci-github-actions.md`). Satu workflow `.github/workflows/ci.yml`: `changes` (path filter `dorny/paths-filter`) → `check` (**matrix dinamis** berisi bahasa yang berubah; setiap entri menjalankan `just ci-<bahasa>`, gabungannya = `just check`) → `images` → gerbang `ci-ok` (`if: always()`, satu-satunya required check). Anchor YAML: `justfile`/`ci.yml` memicu semua bahasa, perubahan Rust ikut memicu Python, prettier di job `web`. **Image** dibangun setelah check lulus atau di-skip, dengan filter path kedua per Dockerfile; PR hanya build, `main` push ke `ghcr.io/<owner>/applied-math-lab/<image>` dengan tag `sha-<7>` (deploy/rollback) + `main`, `VERSION=sha-<7>`, cache `type=gha`, `linux/amd64`; package publik; versi build diverifikasi berlapis: subperintah `hello-api version`, test Go yang membangun binary dengan `-X` sungguhan (linker diam bila target `-X` tidak ada atau paketnya terbuang), dan smoke test `docker run … version` di job `images`. Toolchain dipin (runner `ubuntu-24.04`, `rust-toolchain.toml`, `go.mod`, `.node-version`, `packageManager`, versi `just`/`uv`/golangci-lint di `env`). **Keamanan:** `permissions` minimal (`packages: write` hanya di `images` dan `retag`), `persist-credentials: false`, nilai ekspresi lewat `env:` (anti-injeksi), action dipin ke commit SHA (`pinact`) + Dependabot `github-actions` mingguan (cooldown 7 hari, satu grup). **Ruleset `main`:** PR wajib, `ci-ok` wajib, tanpa force push/penghapusan/bypass. `typecheck` web = `next typegen && tsc --noEmit`. Diperluas LAB-ADR-014 dengan job `retag` dan `deploy`.
- **LAB-ADR-014: VPS, deploy otomatis, dan slot job berat** (L0.8, `docs/decisions/LAB-ADR-014-vps-dan-deploy.md`). **Host** Ubuntu 24.04: user admin + `sudo`, SSH kunci saja tanpa root (`sshd_config.d/00-hardening.conf`, prefiks `00` karena nilai pertama yang menang), firewall dua lapis UFW + hPanel (port Docker melewati UFW → hanya Caddy yang punya `ports:`), unattended-upgrades + reboot 20:00 UTC, swap 2 GB `swappiness=10`, Docker resmi dengan `log-driver: local` + `live-restore`, admin tidak di grup `docker`. **Domain** `applied-math-lab.portfolio-bagas.tech` (A + CAA; AAAA ditunda). **Compose VPS** `infrastructure/compose.vps.yaml` (proyek `lab`, turunan compose lokal, image GHCR `${IMAGE_TAG}`, `${VAR:?}`, password hex, volume `caddy_data`, Postgres `max_connections=30`), di `/opt/applied-math-lab` dengan `.env` 600. **Caddyfile VPS**: TLS otomatis, HSTS 1 hari (naik setelah stabil), header keamanan, rute `/api/hello/readyz` untuk monitor. **Deploy:** user `deploy` (grup `docker`) dengan satu kunci `restrict,command="/usr/local/bin/lab-deploy"`; skrip milik root `infrastructure/vps/lab-deploy.sh` (`deploy <sha-40>` | `status`): validasi format, **SHA wajib di riwayat `main`** (GitHub API compare; commit fork bisa diakses lewat URL repo induk), unduh `compose.vps.yaml` + `Caddyfile` dari commit yang sama, `config` + `pull` sebelum menyentuh stack, `up -d --wait`, Caddy dibuat ulang bila Caddyfile berubah, verifikasi ID image container terhadap tag `sha-<7>` untuk setiap layanan (`hello-api version` hanya dicatat, karena image hasil `retag` membawa SHA build lama), prune image > 7 hari, `flock`, `deploy.log`; rollback = deploy SHA lama (`sudo -u deploy lab-deploy deploy <sha>`). **CI:** `changes` → `unchanged` + `deploy`; job `retag` (`imagetools create` `main` → `sha-<7>` untuk image yang tidak berubah, sehingga setiap commit `main` punya tiga tag); job `deploy` (environment `production` dibatasi ke `main`, `StrictHostKeyChecking=yes`, `BatchMode=yes`, `permissions: {}`, concurrency tanpa pembatalan, smoke test publik), tidak masuk `ci-ok`. **Slot job berat:** semua worker `cgroup_parent: lab-workers.slice`, slice systemd `CPUQuota=100%` (cgroup `/lab.slice/lab-workers.slice`; tanda hubung = hierarki) → total worker ≤ 1 vCPU dipaksakan kernel. **Monitoring:** uptime dari luar (layanan eksternal) untuk `/` dan `/api/hello/readyz`; metrik container ditunda ke MO-25.
- **LAB-ADR-015: Rust → WASM di portal** (L0.11, `docs/decisions/LAB-ADR-015-rust-wasm-di-portal.md`). Crate binding `<nama>-wasm` (`cdylib`, `test = false`) di samping crate core, sejajar dengan pola `-py`; matematika tetap di core. Build = `cargo build --target wasm32-unknown-unknown --profile wasm-release` + `wasm-bindgen --target web --omit-default-module-path` (resep `just wasm`; CLI lewat `just wasm-tools`), **tanpa wasm-pack**. Versi wasm-bindgen dipin persis (`=0.2.130`) dan harus sama di `[workspace.dependencies]`, `wasm_bindgen_version` di `justfile`, dan `ARG WASM_BINDGEN_VERSION` di `apps/web/Dockerfile`. **Bundler tidak menyentuh `.wasm`:** glue JS + `.d.ts` di `apps/web/src/wasm/<nama>/`, biner di `apps/web/public/wasm/`, URL diberikan eksplisit ke `init({ module_or_path })`; keduanya artefak build (tidak di-commit; dikecualikan dari prettier, eslint, dan konteks Docker). Satu pembungkus bertipe per modul di `apps/web/src/lib/` (muat sekali per tab); komponen tidak mengimpor glue langsung. Perbatasan tipe: `i64` → `BigInt`, slice `&[f64]` disalin sekali, hitungan memakai `u32`/`usize`. Test perbatasan di vitest dengan byte `.wasm` dari disk. `lint-web`, `test-web`, `dev-web` bergantung pada `wasm`; job `check (web)` memasang Rust + CLI dan ikut terpicu perubahan Rust; image `web` mendapat tahap `wasm`; smoke test deploy memeriksa `/wasm-demo` dan file `.wasm`. Rute halaman tidak boleh bernama sama dengan folder di `public/`.

### 2.4 Alur kerja algoritma: Python sebagai "meja laboratorium"

1. **Prototipe di Python/NumPy.** Kode masih dekat dengan notasi matematika, dan divalidasi terhadap referensi (SciPy, statsmodels, benchmark publik, contoh hitung tangan).
2. **Port hot path ke Rust** setelah algoritmanya terbukti benar.
3. **Versi Python dipertahankan sebagai test oracle.** Test otomatis memastikan output Rust sama dengan Python (dalam toleransi numerik) untuk seed yang sama.

Pola ini diterapkan secara selektif supaya tidak menggandakan pekerjaan:

- **MealOps:** validator, evaluator, dan Split ditulis di Python sebagai pemeriksa **independen** terhadap optimizer Rust. Metaheuristik (ALNS, GA) langsung ditulis di Rust, tetapi semua solusinya selalu diperiksa validator Python.
- **Harga Pangan dan DengueSim:** Kalman filter, solver ODE, dan (bila dipertahankan) MCMC, filter Hamilton, serta value iteration diprototipe di Python dan divalidasi terhadap pustaka referensi sebelum diport ke Rust. Nilai harapan hitung tangannya boleh berasal dari latihan M2 BMT (§6.3).

Sejak v1.22 kedua sisi ditulis Claude, sehingga independensi tidak lagi datang dari perbedaan penulis. Penjaganya adalah nilai harapan hitung tangan pengguna dan oracle brute force yang ditulis terpisah (§6.3).

### 2.5 Stack pendukung

| Kebutuhan           | Go                                                                        | Python                                                              | Rust                            | Next.js                                           |
| ------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------- |
| Tooling & lint      | golangci-lint v2 (gofmt, goimports, revive, dll.), go vet                 | ruff, mypy strict                                                   | rustfmt, clippy `-D warnings`   | eslint, `next typegen` + `tsc --noEmit`, prettier |
| Pengujian           | `testing` (`-race`, `-timeout 3m`), testcontainers-go                     | pytest, Hypothesis, testcontainers-python, SciPy (oracle, dev)      | `cargo test`, proptest          | vitest                                            |
| Akses DB            | pgx (pgxpool) + sqlc, migrasi goose (Provider API, embedded)              | psycopg 3                                                           | —                               | —                                                 |
| Kontrak             | OpenAPI (oapi-codegen); JSON Schema job via santhosh-tekuri/jsonschema v6 | JSON Schema (`jsonschema`) / Pydantic (instans MealOps, MO-ADR-009) | serde                           | openapi-typescript (hello: tipe ditulis tangan)   |
| HTTP                | `net/http` + `ServeMux` (LAB-ADR-011)                                     | —                                                                   | —                               | EventSource (SSE)                                 |
| Profiling           | pprof                                                                     | cProfile                                                            | criterion, flamegraph           | —                                                 |
| Workspace           | satu `go.mod` di root (LAB-ADR-008)                                       | uv workspace                                                        | Cargo workspace                 | pnpm workspace                                    |
| Jembatan            | —                                                                         | maturin (build backend)                                             | PyO3 + rust-numpy (LAB-ADR-009) | —                                                 |
| Image (LAB-ADR-012) | distroless static nonroot                                                 | python slim + `.venv`                                               | wheel maturin di tahap build    | Next.js standalone                                |
| CI (LAB-ADR-013)    | `just ci-go`                                                              | `just ci-python`                                                    | `just ci-rust`                  | `just ci-web` (+ prettier)                        |

Prettier di root juga memformat Markdown, JSON, dan YAML. Ruff mengizinkan huruf Yunani notasi (`allowed-confusables`, MO-2.2); nama variabel tetap mengikuti PEP 8. Semua pemeriksaan dijalankan lewat `just` (`just fmt`, `just lint`, `just test`, `just check`); CI menjalankan resep per bahasa `just ci-<bahasa>` yang gabungannya sama dengan `just check`. Postgres dev: `just db-up` (`infrastructure/compose.dev.yaml`, PostgreSQL 18); alat antrean dev: `just jobq <migrate|status|enqueue|show>`. Walking skeleton dev: `just api-hello` (Go :8080), `just worker-hello`, `just dev-web` (Next.js :3000). WASM (LAB-ADR-015): `just wasm-tools` sekali untuk memasang `wasm-bindgen-cli`, lalu `just wasm` (otomatis dijalankan oleh `lint-web`, `test-web`, dan `dev-web`). Stack container lokal: `just stack-up` (semua lapisan di balik Caddy `http://localhost:8000`), `just stack-ps`, `just stack-logs`, `just stack-down`. **Produksi** (LAB-ADR-014): `https://applied-math-lab.portfolio-bagas.tech`, deploy otomatis setiap merge ke `main`; dari VPS: `cd /opt/applied-math-lab && sudo docker compose ps`, `sudo -u deploy lab-deploy status`, rollback `sudo -u deploy lab-deploy deploy <sha>`.

Kontrak dibagi dua: **OpenAPI** untuk Next.js ↔ Go, dan **JSON Schema** untuk payload job Go ↔ Python (diputuskan di L0.4, LAB-ADR-010).

## 3. Struktur Repositori (diputuskan di L0.2, LAB-ADR-008)

```text
applied-math-lab/
├── .github/
│   ├── workflows/ci.yml        # CI ✔: changes → check (matrix) → images (GHCR) → retag → deploy (VPS); ci-ok (LAB-ADR-013/014)
│   └── dependabot.yml          # update SHA action mingguan ✔
├── apps/
│   └── web/                    # Next.js lab portal ✔: /, /hello, /wasm-demo; Dockerfile ✔; nanti /mealops, /pangan, /dengue, mini-lab MuI (§7.4)
├── services/
│   ├── hello/                  # walking skeleton lab (L0.4–L0.8)
│   │   ├── api/                # hello-api ✔: Go, enqueue + status + SSE (LAB-ADR-011); Dockerfile ✔
│   │   └── worker/             # hello-worker: handler lab.stats.summary ✔; Dockerfile ✔
│   ├── mealops/
│   │   ├── py/                 # paket Python mealops ✔: kontrak instans (MO-ADR-009), generator ber-seed ✔ (just gen), oracle tes mealops.testing ✔, loader Solomon + BKS mealops.solomon ✔, kontrak solusi + decoder mealops.solution/decode ✔; nanti validator, benchmark
│   │   ├── api/                # Go (paket main di modul root)
│   │   ├── worker/             # paket Python (anggota uv workspace)
│   │   ├── core/               # crate Rust murni (mealops-core, anggota Cargo workspace)
│   │   └── core-py/            # binding PyO3 (anggota Cargo + uv workspace, LAB-ADR-009)
│   ├── dengue/
│   │   ├── api/ worker/ core/ core-py/
│   └── pangan/
│       ├── api/ worker/ core/ core-py/
├── packages/
│   ├── go/                     # bersama: buildinfo ✔, jobqueue ✔ (+ cmd/jobqueuectl), auth, llmgateway, httpx
│   ├── python/                 # bersama: lab-stats ✔, lab-worker ✔ (klien antrean + loop worker)
│   └── rust/                   # bersama: lab-numerics ✔, lab-numerics-py ✔ (binding), lab-numerics-wasm ✔ (binding WASM), lab-rng
├── contracts/                  # contracts.go (embed) ✔, jobs/ (JSON Schema) ✔, mealops/ (instans, generate dari Pydantic) ✔, openapi/
├── datasets/                   # per proyek: fixtures/ (di-commit, diformat prettier), synthetic/ dan raw/ (tidak di-commit, kecuali instans benchmark kecil: di-commit + SHA256SUMS + -text); mealops/fixtures/{h5,h5s,h5p,n4}.instance.json, h5.variants.json, expected.model-bd.json ✔; mealops/solomon/ (56 instans, solusi C101, bks.csv) ✔
├── experiments/                # konfigurasi dan hasil benchmark
├── infrastructure/
│   ├── compose.dev.yaml        # Postgres dev ✔
│   ├── compose.yaml            # stack lokal ✔ + Caddyfile.local ✔
│   ├── compose.vps.yaml        # stack produksi, image GHCR ✔ (LAB-ADR-014)
│   ├── Caddyfile               # Caddy VPS: TLS, header keamanan, readyz ✔
│   ├── .env.vps.example        # contoh .env VPS ✔
│   ├── vps/                    # konfigurasi host, dipasang manual oleh admin ✔
│   │   ├── lab-deploy.sh       #   → /usr/local/bin/lab-deploy (forced command user deploy)
│   │   └── lab-workers.slice   #   → /etc/systemd/system/ (slot job berat ≤ 1 vCPU)
│   └── backup/                 # nanti (pg_dump off-site)
├── docs/
│   ├── decisions/              # ADR lab dan proyek (LAB-ADR-008 sampai 015 ✔, MO-ADR-009 ✔), TEMPLATE.md ✔, README.md (indeks) ✔
│   ├── mathematics/            # mealops/{model,notasi,generator,README}.md ✔ (model §1–8); nanti pangan/, dengue/
│   └── PROGRESS.md             # log handoff antar-thread ✔ (sumber utama; salinan di Project knowledge)
├── .cargo/config.toml          # PYO3_PYTHON → .venv/bin/python ✔
├── .dockerignore               # konteks build Docker = root repo ✔
├── .env.example                # DATABASE_URL dev ✔ (.env tidak di-commit)
├── go.mod                      # satu modul Go untuk seluruh repo
├── Cargo.toml / Cargo.lock     # Cargo workspace (members: packages/rust/*, services/*/core, services/*/core-py)
├── pyproject.toml / uv.lock    # uv workspace root (package = false) + config ruff/mypy/pytest
├── package.json / pnpm-workspace.yaml / pnpm-lock.yaml   # pnpm workspace (apps/*), satu lockfile
├── justfile                    # setup(-py/-node), fmt, lint, test, ci-*, check, py-ext, wasm, wasm-tools, db-*, jobq, worker-hello, api-hello, dev-web, stack-*
├── rust-toolchain.toml / .python-version / .node-version
├── .golangci.yml / .prettierignore / .editorconfig / .gitattributes / .gitignore
├── README.md
└── PROJECT_CONTEXT.md
```

✔ = sudah ada di repo. Buat direktori hanya ketika sudah ada isi nyatanya (lokasi kode dan data pipeline L1 diputuskan di L1.1). Saat crate atau worker pertama dibuat, tambahkan `services/*/core` dan `services/*/core-py` ke `members` Cargo; `services/*/worker` dan `services/*/core-py` ke `members` uv; path binding baru ke resep `py-ext`, path `python/` binding ke `lint-py` (mypy; `services/*/worker/src` sudah tercakup glob), dan direktori test ke `testpaths` pytest. (Bagian worker sudah dilakukan untuk `services/hello/worker` di L0.4.) API baru memakai pola `services/hello/api` (LAB-ADR-011) dan menambahkan resep `api-<proyek>` serta rewrite dev `/api/<proyek>/*` di `apps/web/next.config.ts`. Untuk container (LAB-ADR-012): Dockerfile API dan worker per proyek, service `migrate` sendiri, entri `/api/<proyek>/*` di Caddyfile, dan manifest anggota workspace baru disalin di tahap dependensi Dockerfile worker. Untuk CI (LAB-ADR-013): path baru masuk filter bahasa di `ci.yml` bila tidak tercakup glob yang ada, setiap image baru mendapat filter image, cabang `case` Dockerfile di job `images`, dan entri di daftar `ALL` job `changes`. Untuk VPS (LAB-ADR-014): service baru di `compose.vps.yaml` (worker dengan `cgroup_parent: lab-workers.slice`), rute `/api/<proyek>/*` dan `readyz` di `infrastructure/Caddyfile`, layanan baru di daftar verifikasi ID image `lab-deploy.sh` (dipasang ulang manual), dan monitor eksternal untuk `readyz` baru. Untuk WASM (LAB-ADR-015): crate `<nama>-wasm`, langkah build-nya di resep `wasm` dan di tahap `wasm` Dockerfile web, serta pembungkus di `apps/web/src/lib/`.

## 4. Infrastruktur dan Deployment

### 4.1 VPS

Hostinger, Ubuntu 24.04 LTS, domain lab `applied-math-lab.portfolio-bagas.tech` (LAB-ADR-014).

| Sumber daya       |           Tersedia |
| ----------------- | -----------------: |
| CPU               |             2 vCPU |
| RAM               | 8 GB (+ swap 2 GB) |
| Disk              |        100 GB NVMe |
| Bandwidth bulanan |               8 TB |

### 4.2 Anggaran sumber daya awal (dikalibrasi lewat pengukuran)

| Container                     | Batas CPU                             | Batas memori         | Catatan                                                                    |
| ----------------------------- | ------------------------------------- | -------------------- | -------------------------------------------------------------------------- |
| caddy                         | 0.25                                  | 128 MB               |                                                                            |
| web (Next.js standalone)      | 0.5                                   | 512 MB               | Satu portal untuk tiga proyek                                              |
| api ×3 (Go)                   | 0.25 masing-masing                    | 128 MB masing-masing | `GOMEMLIMIT` di bawah batas container                                      |
| worker ×3 (Python + Rust)     | 1.0 masing-masing, **gabungan ≤ 1.0** | 768 MB masing-masing | Concurrency 1 job, batas waktu per job; gabungan lewat `lab-workers.slice` |
| postgres                      | 0.5                                   | 1.5 GB               | PostGIS + TimescaleDB, satu database per proyek                            |
| osrm (MealOps, fase lanjutan) | 0.5                                   | 1.5 GB               | Ekstrak satu kota/provinsi                                                 |

Batas CPU per container sengaja _overcommit_, tetapi seluruh worker berada di bawah cgroup induk `lab-workers.slice` (`CPUQuota=100%`), sehingga gabungannya tidak pernah melebihi satu vCPU. Total memori puncak sekitar 5,5 GB. Batas ini dipasang di Compose lokal (L0.6) dan Compose VPS (L0.8).

**Bottleneck pertama yang diperkirakan adalah CPU.** Konsekuensinya:

1. Komputasi berat dilakukan offline di laptop (praproses OSRM, kalibrasi MCMC panjang, matriks jarak); VPS hanya menyimpan hasilnya.
2. Solver selalu dijalankan lewat antrean.
3. Simulasi interaktif dijalankan di klien (WASM).

### 4.3 Kecukupan VPS

| Sumber daya          | Kebutuhan perkiraan                                                                                                                     | Penilaian                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| RAM 8 GB             | ~4 GB tanpa OSRM, ~5,5 GB dengan OSRM                                                                                                   | **Cukup**, dengan sisa untuk page cache Postgres                                             |
| CPU 2 vCPU           | Solver/MCMC bisa memakai 1 core penuh selama menit hingga jam                                                                           | **Batas utama.** Cukup untuk demo, tidak cukup untuk benchmark besar atau banyak job paralel |
| Disk 100 GB NVMe     | OS ~5 GB, image Docker ~5–8 GB, database < 5 GB (Harga Pangan tumbuh paling cepat), backup lokal ~5 GB, data OSRM terproses beberapa GB | **Sangat cukup**                                                                             |
| Bandwidth 8 TB/bulan | Trafik portofolio, pull image saat deploy, backup off-site: jauh di bawah 100 GB/bulan                                                  | **Sangat cukup**                                                                             |

**Kesimpulan:** cukup untuk menjalankan tiga aplikasi sebagai demo portofolio dengan trafik rendah. Tidak cukup (dan tidak perlu) untuk benchmark multi-seed skala penuh, rantai MCMC panjang, praproses OSRM, atau banyak pengguna yang menjalankan solver bersamaan. Pekerjaan itu dilakukan di laptop.

### 4.4 Strategi memaksimalkan VPS

**CPU (prioritas utama)**

1. **Komputasi offline, penyajian online.** Benchmark, kalibrasi MCMC, praproses peta, dan matriks jarak dijalankan di laptop. Hasilnya diunggah ke database sebagai artefak.
2. **Skenario demo diprakomputasi.** Pengunjung portofolio langsung melihat hasil tanpa memicu solver.
3. **Satu slot job berat untuk seluruh lab** (diputuskan di L0.8, LAB-ADR-014). Semua container worker berada di cgroup systemd `lab-workers.slice` dengan `CPUQuota=100%`, sehingga kernel memaksakan total worker ≤ 1 vCPU dan satu core selalu tersisa untuk API, web, dan database. Ini batas sumber daya, bukan mutual exclusion: dua job berat yang berjalan bersamaan berbagi satu core. Advisory lock tidak dipakai karena berlingkup per database.
4. **Batas per job:** batas waktu, ukuran instans maksimum di mode demo, dan rate limit pengajuan job per pengguna.
5. **Memoisasi hasil.** Kombinasi snapshot skenario + algoritma + seed + versi kode yang sama memakai ulang hasil yang sudah ada (hasil bersifat immutable).
6. **Komputasi di browser (WASM)** untuk simulasi interaktif DengueSim, Kalman filter interaktif Harga Pangan, instans MealOps kecil, dan mini-lab MuI (§7.4), sehingga CPU pengunjung yang bekerja.
7. **Build di CI**, tidak pernah di VPS.
8. **Ingest data terjadwal (L1, sejak v1.25)** ringan: unduhan harian beberapa komoditas PIHPS dan arsip TMA. Bentuk penjadwalannya (timer systemd di host, container sekali jalan, atau job antrean) diputuskan di L1.1.

**RAM**

- `GOMEMLIMIT` di setiap Go API; Python worker satu proses dengan import sekali dan menunggu via `LISTEN`, bukan polling.
- PostgreSQL disetel untuk RAM kecil: awal L0.8 `max_connections=30`, `shared_buffers=256MB`, `work_mem=4MB`, `shm_size` 256 MB (dinaikkan ke `shared_buffers` ~1 GB saat database proyek bertambah). Karena itu SSE di Go API memakai satu koneksi LISTEN per proses, bukan per klien (LAB-ADR-011).
- Swap 2 GB di NVMe dengan `vm.swappiness=10` (terpasang di L0.8) sebagai jaring pengaman, bukan memori kerja.
- OSRM hanya dinyalakan bila routing on-demand benar-benar dibutuhkan (MO-21). Alternatifnya, matriks waktu tempuh diprakomputasi di laptop dan disimpan di database, sehingga container OSRM tidak perlu ada.

**Disk**

- `lab-deploy` menjalankan `docker image prune -af --filter until=168h` setelah setiap deploy; versi lama untuk rollback ditarik ulang dari GHCR bila sudah terbuang.
- Kompresi dan retensi TimescaleDB untuk data harga harian.
- Log Docker dengan driver `local` (10 MB × 3 per container, bawaan daemon); retensi backup lokal 7 hari, salinan utama off-site.

**Bandwidth**

- Aset statis di-cache Caddy dan browser; modul WASM dikompresi (brotli).
- Tile peta dari penyedia eksternal, tidak di-host sendiri.

**Ukur sebelum menyetel.** Uptime dipantau dari luar oleh layanan monitor eksternal (L0.8) terhadap `/` dan `/api/hello/readyz`; monitor di mesin yang sama tidak bisa melaporkan mesinnya sendiri mati. Metrik container (observability) ditunda ke MO-25; sampai itu `docker stats` dipakai. Batas container di §4.2 adalah titik awal dan dikalibrasi dari pemakaian nyata.

### 4.5 CI/CD

```text
git push / PR ──► GitHub Actions: .github/workflows/ci.yml (LAB-ADR-013, 014)
                  ├─ changes : path filter → bahasa, image berubah, image tidak berubah, perlu deploy?
                  ├─ check   : matrix dinamis, satu runner per bahasa → just ci-<bahasa>
                  │            (go | rust | python | web; Rust ikut memicu Python)
                  ├─ images  : setelah check lulus; Dockerfile LAB-ADR-012, konteks root repo
                  │            PR: build saja · main: push ke GHCR
                  │            tag sha-<7> + main, VERSION=sha-<7>, cache type=gha
                  ├─ retag   : (main) image tidak berubah: main → sha-<7> tanpa build
                  ├─ ci-ok   : gerbang tunggal (required check di ruleset main)
                  └─ deploy  : (main, environment production) ssh deploy@VPS "deploy <sha-40>"
                                     │       + smoke test publik / dan /hello
                                     ▼
                  VPS: forced command lab-deploy → cek SHA di riwayat main → unduh
                  compose.vps.yaml + Caddyfile dari commit itu → pull → up -d --wait
                  → verifikasi ID image → deploy.log
```

Image di-build di CI, tidak pernah di VPS. Test integrasi Go dan Python memakai Docker (testcontainers) yang sudah tersedia di runner GitHub. Stack lokal (`infrastructure/compose.yaml`) membangun image yang sama dari Dockerfile yang sama; compose VPS (`infrastructure/compose.vps.yaml`) memakai image dari GHCR (`ghcr.io/adrianus-bagas/applied-math-lab/<image>`, publik, tanpa token). Action dipin ke commit SHA dan diperbarui Dependabot; `main` dilindungi ruleset (PR wajib, `ci-ok` wajib). Secret deploy hanya ada di environment `production` yang dibatasi ke `main`; kunci deploy tidak bisa membuka shell.

### 4.6 Kebersihan produksi

- HTTPS lewat Caddy (Let's Encrypt, sertifikat di volume `caddy_data`, HSTS); hanya port 22 (dibatasi), 80, dan 443 (TCP + UDP) yang terbuka, dijaga UFW **dan** firewall hPanel; PostgreSQL dan API tidak publik (terverifikasi dari luar).
- SSH hanya dengan kunci; login root dimatikan; admin memakai `sudo`; CI memakai user `deploy` yang dikunci forced command.
- Patch keamanan otomatis (unattended-upgrades) dengan reboot otomatis 03:00 WIB; stack pulih sendiri setelah reboot (terverifikasi).
- Secret disimpan di `.env` (mode 600) yang tidak di-commit, dengan prinsip _least privilege_.
- `pg_dump` terjadwal ke lokasi off-site, dengan uji restore berkala (MO-25).
- Healthcheck `/healthz` (liveness, tanpa DB; di image distroless lewat `hello-api healthcheck`) dan `/readyz` (ping DB; publik lewat `/api/hello/readyz` untuk monitor eksternal), `restart: unless-stopped` (wajib untuk worker crash-only, LAB-ADR-010), rotasi log.
- Caddy meneruskan `text/event-stream` tanpa buffering dan tanpa kompresi: terverifikasi di Compose lokal (L0.6) dan lewat TLS di VPS (L0.8: heartbeat tiba tiap 15 s, event progres real time).
- Container berjalan sebagai user non-root.
- Hanya data sintetis atau data publik; tidak ada data pribadi yang dikirim ke penyedia LLM.

## 5. Ringkasan Proyek

### 5.1 MealOps — optimasi dapur massal dan distribusi makanan perishable

- **Masalah:** dapur massal (dapur produksi terpusat, katering institusi seperti sekolah, rumah sakit, dan kantor, dapur umum tanggap bencana, cloud kitchen) memasak ribuan porsi dalam beberapa batch dan mengirimkannya ke banyak titik layanan dengan armada terbatas. Makanan siap saji bersifat **perishable**: ada batas waktu sejak selesai dimasak sampai dikonsumsi (_holding time_), sehingga jadwal produksi dan rute pengiriman harus diputuskan **bersama**. Memasak terlalu awal melanggar batas waktu; terlalu lambat melanggar jendela waktu titik layanan.
- **Matematika:** varian VRP dengan jendela waktu dan kapasitas (CVRPTW), multi-trip dan pemecahan demand, penjadwalan batch produksi dengan release date, constraint holding time yang mengikat produksi dan routing, metaheuristik (ALNS, GA memetic), dan simulasi Monte Carlo untuk robustness rencana terhadap ketidakpastian waktu masak dan waktu tempuh.
- **Dua tahap (sejak v1.25):** **MealOps-1** (CVRPTW: validator, harness, baseline, verifikasi exact, local search, ALNS, walking skeleton live di portal) dan **MealOps-2** (GA memetic, perbandingan, multi-trip, produksi, holding time, Monte Carlo). Bagian paling khas MealOps (perishable, holding time) baru menjadi produk di MealOps-2; model matematisnya sudah lengkap di `model.md` sejak MO-1.
- **Konteks Indonesia:** program makan bergizi skala besar, katering institusi, dan dapur umum bencana adalah contoh penerapan. Skenario dan data bersifat **sintetis/ilustratif**; MealOps tidak mewakili, tidak dievaluasi terhadap, dan tidak berafiliasi dengan program atau lembaga mana pun.
- **Batasan:** rencana yang dihasilkan adalah usulan di bawah asumsi model (waktu tempuh, durasi masak, batas holding time sebagai parameter yang dapat diatur), bukan standar keamanan pangan.

**Glosarium istilah dokumen lama (MealOps v3.1, dulu MBG v3.1):**

| Istilah lama               | Istilah umum                                    |
| -------------------------- | ----------------------------------------------- |
| Program MBG                | Program layanan makan massal (contoh penerapan) |
| SPPG                       | Dapur massal / dapur produksi                   |
| Sekolah / penerima manfaat | Titik layanan / pelanggan                       |
| Porsi MBG                  | Porsi / demand                                  |
| Waktu makan sekolah `m_i`  | Waktu konsumsi terencana di titik layanan       |
| Buffer sekolah `δ_i`       | Buffer serah-terima internal titik layanan      |
| Ompreng                    | Wadah porsi; kapasitas dihitung dalam porsi     |
| `MBG-n`                    | `MO-n`                                          |
| `M<n>.<k>` (roadmap v3.1)  | `MO-<n>.<k>`; M0 → L0; rincian di §7            |

**Notasi:** glosarium §8.1 MealOps v3.1 adalah notasi kanonik model (misalnya `τ_ij` waktu tempuh, `a_j` paling awal menerima, `d_j` deadline, `T_j` mulai layanan). Notasi tambahan yang diperkenalkan sejak MO-1 dicatat di `docs/mathematics/mealops/model.md` (sejauh ini `A_j` waktu tiba, `W_j` lama menunggu, `V` dan `𝒜` himpunan node dan arc Model A, `a'_j` dan `d'_j` jendela efektif, `T*_j` mulai layanan pada jadwal tercepat, `X_ij` arc dipakai trip mana pun, `Δ_j` dan `Δ` durasi tanpa menunggu, `E*` jam pulang jadwal tercepat, `S^max` jam berangkat paling lambat, `M^S_j`, `M^E_i`, `M^λ` Big-M Model B, `θ^c` dan `θ^p` durasi masak dan packing yang dibulatkan, `Q̄ = min(Q, D^max)`, `|B|` jumlah slot batch, `b(j)` batch milik node `j`, `ℓ_j` holding minimum node, `𝓕_j = [L_j, U_j]` jendela selesai masak node; daftar lengkap di `docs/mathematics/mealops/notasi.md`, `β*` jumlah batch minimum dari jendela, `M^R` dan `M^h_j` Big-M Model D, `t^cepat` dan `t^lambat` jadwal tercepat dan paling lambat).

**Keputusan MO-1.1** (rincian dan contoh hitung di `model.md` §1):

- **Satuan:** waktu = menit bulat sejak 00:00 hari operasi, semua di `[0, 1440)`; demand dalam porsi; jarak dalam meter. Durasi turunan (misalnya `s_j = s⁰ + η q_j`) dibulatkan **ke atas** sekali saat instans dibuat, sehingga validator dan core hanya membandingkan bilangan bulat.
- **Jam di rute:** `A_j = T_i + s_i + τ_ij`, `T_j = max(A_j, a_j)`, `W_j = T_j − A_j`; layak bila `T_j ≤ d_j` (jendela keras, konvensi Solomon).
- **Holding:** `h_j = m_σ(j) − f_b`; seluruh batch selesai pada satu saat `f_b`, jam berhenti di waktu konsumsi terencana. Batas `H^max` memberi batas bawah `f_b`, rute memberi batas atasnya.
- **Asumsi baru:** `δ_σ(j) ≥ s_j` (bongkar selesai sebelum waktu konsumsi) dan ketaksamaan segitiga `τ_ij ≤ τ_ik + τ_kj`; instans yang melanggar ditolak saat validasi input (MO-2.1, MO-3.2).

**Keputusan MO-1.2** (rincian, bukti, dan contoh di `model.md` §2):

- **Model A:** graf dengan dua salinan dapur (`0` berangkat, `n+1` kembali), `n(n+1)` arc; variabel `x_ij` tanpa indeks kendaraan (armada homogen), `T_j`, `u_j`; objektif total jarak, jumlah kendaraan hanya dibatasi `|K|`.
- **Demand:** `q_j` bilangan bulat ≥ 1; node tanpa demand ditolak saat validasi instans. Ini yang membuat propagasi muatan menghapus subtour tanpa syarat; propagasi waktu hanya penjamin kedua (bisa gagal bila `s + τ = 0` di antara node pecahan).
- **Jam dapur dilebur ke node:** `a'_j = max(a_j, e_0 + τ_0j)`, `d'_j = min(d_j, l_0 − s_j − τ_j,n+1)`; sah karena ketaksamaan segitiga. `a'_j > d'_j` berarti instans tidak layak (bukan input tidak valid).
- **Big-M terkecil:** `M = Q` untuk muatan, `M_ij = max{0, d'_i + s_i + τ_ij − a'_j}` untuk waktu. `M` yang terlalu kecil membuang solusi layak.
- **Pemeriksaan satu rute** (setara dengan constraint muatan dan waktu): jumlah demand ≤ `Q`, lalu satu lintasan maju jadwal tercepat `T*_j1 = a'_j1`, `T*_next = max(T*_i + s_i + τ_ij, a'_j)`, gagal bila `T* > d'`. Ini yang diimplementasikan validator (MO-3.2) dan evaluator core.
- **Praproses arc mustahil:** `a'_i + s_i + τ_ij > d'_j` atau `q_i + q_j > Q` → `x_ij = 0` (MO-5, MO-6.2).

**Keputusan MO-1.3** (contoh hitung tangan di `model.md` §3):

- **Tiga tingkat kegagalan, dilaporkan terpisah:** _input tidak valid_ (data melanggar pemeriksaan instans, ditolak saat validasi), _instans tidak layak_ (data sah tetapi tidak ada solusi; cukup satu saksi untuk membuktikan layak, perlu argumen atas semua solusi untuk membuktikan tidak layak), dan _solusi tidak layak_ (satu solusi tertentu melanggar struktur, armada, kapasitas, atau jendela waktu).
- **Fixture hitung tangan:** instans H5 (`n = 5`, `|K| = 2`, `Q = 100`; 9 solusi layak, optimum unik 32) dan varian tidak layak V1–V4 menjadi fixture di MO-2.3; nilai harapannya adalah angka di `model.md` §3.
- **Batas bawah jumlah kendaraan:** yang terbesar dari `⌈Σq/Q⌉` dan ukuran kelompok node yang berpasangan tidak bisa serute (arc mustahil di kedua arah, atau `q_i + q_j > Q`); dipakai di MO-6.3.

**Keputusan MO-1.4** (rincian, bukti, dan contoh di `model.md` §4):

- **Pemecahan demand "penuh dulu":** `k = ⌈q/Q⌉` potongan, `k − 1` berukuran `Q` dan sisa `r = q − (k−1)Q` (terbukti `1 ≤ r ≤ Q`); potongan mewarisi jendela, `m`, dan `δ` titik asalnya, `τ = 0` antar-potongan, `s_j` dihitung ulang per potongan. Potongan penuh selalu sendirian di tripnya bila `D^max ≥ Q` (sejak MO-1.6). Ini aproksimasi split delivery: ada instans yang butuh lebih banyak trip daripada pemecahan bebas.
- **Multi-trip:** trip pertama setiap kendaraan tidak dikenai `λ` (muat trip pertama diatur Model D lewat release date); `S^{k,r+1} ≥ E^{kr} + λ`. Akibatnya Model B dengan `ρ = 1` sama dengan Model A.
- **Satu trip sebagai fungsi jam berangkat:** `T_j(S) = max(S + Δ_j, T*_j)` dan `E(S) = max(S + Δ, E*)` untuk `S ≥ e_0`; trip layak bila `T*_j ≤ d'_j` di semua node dan `S ≤ S^max = min_j(d'_j − Δ_j)`. Satu trip cukup diringkas `(Δ, E*, S^max)`.
- **Pemeriksaan satu kendaraan:** untuk urutan trip yang ditentukan, berangkat secepat mungkin (terbukti tidak pernah merugikan): `S ← e_0`; per trip gagal bila `S > S^max`, `E = max(S + Δ, E*)`, `S ← E + λ`. Urutan trip ikut menentukan kelayakan.
- **Formulasi G0–G10:** v3.1 §8.6 ditambah propagasi muatan (subtour bisa lolos lewat propagasi waktu bila `τ = s = 0`) dan urutan trip bersyarat (slot kosong tidak boleh terikat jam). Big-M terkecil per baris: `Q`, `M^S_j = l_0 + τ_0j − a'_j`, `M_ij`, `M^E_i = d'_i + s_i + τ_i,n+1 − e_0`, `M^λ = l_0 − e_0 + λ`.
- **Batas bawah dalam satuan trip:** `⌈Σq/Q⌉ ≤ |K| ρ`; kelompok node saling tak serute kini membatasi jumlah trip, bukan kendaraan.
- **Notasi `Δ`**, bukan `D`, karena `D_b` dan `D^max` berarti ukuran batch di v3.1.
- **Fixture:** instans H5-S (H5 dengan titik 2 berdemand 120 → node 2 dan 6; `|K| = 2`, `ρ = 2`, `λ = 10`: 8 solusi layak, optimum 46), solusi M1 dan M2, tabel enumerasi, dan V5 (satu kendaraan tidak layak berapa pun `ρ`, `λ`) menjadi fixture MO-2.3.

**Keputusan MO-1.5** (rincian, bukti, dan contoh di `model.md` §5–§7):

- **Model C (P1–P8):** satu lini masak dan satu lini packing, batch diproses sesuai urutan indeks; setiap node dimasak di tepat satu batch; `D_b ≤ D^max o_b`. Durasi P4/P5 memakai "≥" dengan waktu bulat, sehingga durasi efektif `θ^c(D) = ⌈φ^c_0 + φ^c_1 D⌉` dan `θ^p(D)` dibulatkan ke atas; kelonggaran "≥" setara dengan mulai lebih telat. `v_jb ≤ o_b` tersirat dari `q_j ≥ 1`.
- **Pemecahan demand memakai `Q̄ = min(Q, D^max)`:** §1.7 nomor 6 menjadi `1 ≤ q_j ≤ Q̄`; node yang tidak muat di batch mana pun adalah input tidak valid. Bila `D^max ≥ Q`, sama dengan MO-1.4.
- **Model D:** Model B + Model C + I1 (release `S^kr ≥ p_b + λ − M^R(2 − v_jb − y^kr_j)`), I2 (`p_b ≤ l_0 − λ`, sehingga `M^R = l_0 − e_0`), I3–I4 (`h_j ≥ m_σ(j) − f_b − M^h_j(1 − v_jb)`, `0 ≤ h_j ≤ H^max`, `M^h_j = m_σ(j) − e_dapur`). Satu trip boleh membawa porsi dari beberapa batch: release `= max_b p_b + λ`, satu `λ` per trip termasuk trip pertama. Objektif leksikografis (jarak, `Σ q_j h_j`); tingkat keterlambatan v3.1 gugur karena jendela keras.
- **Lower bound holding:** `ℓ_j = (m_σ(j) − d'_j) + θ^p(q_j) + λ + τ_0j` (setiap suku dekomposisi holding diganti nilai terkecilnya); `Σ q_j h_j ≥ Σ q_j ℓ_j`. Jendela selesai masak `𝓕_j = [max(m_σ(j) − H^max, e_dapur + θ^c(q_j)), m_σ(j) − ℓ_j]`, kosong berarti instans tidak layak. Syarat perlu, bukan cukup.
- **Batas bawah jumlah batch:** `|B| ≥ max(⌈Σq/D^max⌉, β*)`; sekelompok node bisa satu batch (dari sisi waktu) iff setiap pasang jendelanya beririsan (Helly 1D); `β*` dihitung greedy piercing (urut ujung kanan, titik di ujung kanan), terbukti optimal dan memberi saksi interval saling lepas.
- **Jadwal paling lambat:** untuk rencana diskret tetap (rute, trip per kendaraan, pembagian dan urutan batch), semua aturan berupa kendala selisih; maksimum dan minimum dua jadwal layak tetap layak (lattice), sehingga `t^lambat` memaksimalkan semua `f_b` sekaligus dan holding minimum `h_j = m_σ(j) − f^lambat_b(j)` tidak bergantung bobot. Dihitung dengan lintasan mundur; rencana layak iff `t^cepat ≤ t^lambat` di setiap jam. Ini dasar decoder produksi (MO-13.1).
- **Fixture:** instans H5-P (H5 + `δ = 20`, `e_dapur = 300`, `D^max = 100`, `φ = (30; 0,2)` dan `(10; 0,1)`, `|K| = 2`, `ρ = 2`, `|B| = 3`, `λ = 10`, `H^max = 120`: 13 rencana layak, optimum unik D1 jarak 38 holding 12395), contoh S1 dengan `H^max = 200` (holding minimum 19260, `H^max` terkecil 186), tabel enumerasi, dan V6 (`H^max = 90`, `β* = 4 > 3`) menjadi fixture MO-2.3.

**Keputusan MO-1.6** (review, `model.md` §3.1 dan §8):

- **Tiga tingkat kegagalan dengan batas tegas.** _Input tidak valid_: hanya syarat §1.7 yang dibaca dari data mentah tanpa besaran turunan; pemeriksaan berhenti di sini. _Instans tidak layak_: data valid tetapi himpunan solusi kosong; dibuktikan dengan uji §7.6 (`a'_j > d'_j`, `⌈Σq/Q⌉ > |K|ρ`, kelompok saling tak serute `> |K|ρ`, `L_j > U_j`, `max(⌈Σq/D^max⌉, β*) > |B|`) atau solver exact; lolos semua uji belum berarti layak. _Solusi tidak layak_: satu solusi melanggar satu baris model (struktur, armada, kapasitas, `T*_j ≤ d'_j`, `S ≤ S^max`, batch, release, holding, atau `t^cepat ≤ t^lambat`). "Valid" hanya untuk input, "layak" untuk instans dan solusi.
- **Validasi input** bertambah nomor 8: `Q, |K|, ρ ≥ 1` bulat, `e_0 ≤ l_0`, `c_ii = 0` dan `c = 0` antar-potongan selokasi.
- **Fixture MO-2.3** beserta nilai harapannya dikumpulkan di `docs/mathematics/mealops/README.md`; semua sudah diverifikasi dua kali.

**Keputusan MO-2.1** (MO-ADR-009):

- **Satu dokumen instans sesudah pemecahan demand** (`mealops.instance.v1`): `kitchen` (`e_0`, `l_0`), `fleet` (`|K|`, `Q`, `ρ`, `λ`), `points` (titik layanan: `a`, `m`, `δ`; `d = m − δ` diturunkan), `nodes` (`σ(j)`, `q_j`, `s_j` sudah dibulatkan), matriks `travel_time` dan `distance` per **lokasi** (0 = dapur), dan `production` opsional (`e_dapur`, `D^max`, `|B|`, `φ₀`, `φ₁` sebagai menit per 1000 porsi, `H^max`). Pemecahan demand dan `s⁰ + η q` adalah tugas generator (MO-2.2).
- **Tingkat 1 = dua lapis.** Struktur (skema, Python dan Go) dan antar-field (`mealops.checks.check_input`, Python): bentuk matriks, rujukan titik, `d ≥ 0`, `a ≤ d`, `s ≤ δ`, diagonal nol, segitiga `τ`, `q ≤ Q̄`, `e_0 ≤ l_0`. Semua pelanggaran dikumpulkan dengan `IssueCode` dan jalur JSON. Tidak ada besaran turunan; instans H5 dengan `e_0 = 530` lolos (tingkat 2, MO-6.3).
- **Durasi batch eksak:** `θ(D) = φ₀ + ⌈φ₁·D/1000⌉` dengan aritmetika bulat; float memberi `⌈0,07 × 100⌉ = 8`.

**Keputusan MO-2.2** (distribusi dan jaminan di `docs/mathematics/mealops/generator.md`):

- **G1 Jaminan:** generator menjamin tingkat 1 dan dua uji tingkat 2 (`a'_j ≤ d'_j`, `⌈Σq/Q⌉ ≤ |K|ρ`; plus `⌈Σq/D^max⌉ ≤ |B|`) secara konstruksi. Kelompok saling tak serute, `L_j ≤ U_j`, dan `β*` **tidak** dijamin: yang pertama masalah clique, dua lainnya bergantung pada `H^max` yang merupakan parameter kebijakan dan tidak boleh diubah generator. Kelayakan penuh tidak dijamin.
- **G2 Aliran bernama:** `PCG64(SeedSequence(seed, spawn_key=(k,)))`, `LOKASI` 0, `DEMAND` 1, `JENDELA` 2, nomor tidak boleh diubah; urutan tarikan tetap. Seed `[0, 2⁵³ − 1]`.
- **G3 Aritmetika bulat:** `c = ⌈⌈√(a²n)⌉/b⌉` (`isqrt`), `τ = ⌈c/v⌉`, `s = s⁰ + ⌈η₁₀₀₀ q/1000⌉`; `⌈·⌉` monoton dan subaditif sehingga segitiga terjaga; float melanggar (`1.08 · 225`).
- **Jendela:** `δ = s^maks_i + δ⁺`, `m = max(m̃, e_0 + τ_0i + δ)` (disensor dari bawah), `a = max(0, d − w)`, `l_0` dinaikkan bila perlu; skenario sintetis (`m`, `l_0`, `|K|`, `|B|`) boleh disesuaikan, aturan kebijakan (`H^max`) tidak.
- **G4 Identitas:** `name = syn-<tipe><n>-<sidik parameter>-s<seed>`; manifest `*.gen.json` (`generator`, `seed`, `numpy`, `instance_sha256`, `params`); JSON kanonik; perubahan keluaran yang disengaja menaikkan `VERSI_GENERATOR` + golden hash.
- **G5 Data:** `datasets/mealops/synthetic/` diabaikan git dan prettier (dibuat ulang dari seed); fixture hitung tangan di `fixtures/` tetap di-commit.
- **Tes:** tes sifat (valid, jendela tidak kosong, aliran stabil) dan tes nilai (hitung tangan, jejak, golden hash) saling melengkapi; bug "sah tapi salah" hanya tertangkap tes nilai.

**Keputusan MO-2.3a** (status fixture di `docs/mathematics/mealops/README.md`):

- **Oracle Model A** `mealops.testing.oracle_model_a`: membaca dict hasil `json.load` (independen dari model Pydantic), jendela efektif, pemeriksaan rute §2.7, partisi lewat _restricted growth string_ (tepat sekali per partisi; kendaraan tak berlabel), enumerasi partisi × permutasi tiap blok (aturan perkalian; sah karena rute Model A tidak saling memengaruhi). Subpaket `mealops.testing` tidak boleh diimpor kode produksi.
- **Nilai harapan hanya dari hitung tangan** di `model.md`, tidak pernah dari keluaran kode yang diuji (prinsip L0.10). Angka yang hanya dihitung oracle tidak dicatat sebagai nilai harapan.
- **Varian = patch** JSON (`replace`, RFC 6902/6901) terhadap fixture dasar, gagal keras untuk path yang tidak ada, induk skalar, dan indeks negatif. Tes `check_input` dua arah: varian input tidak valid harus melaporkan tepat `IssueCode` + path-nya, semua varian lain (termasuk instans tidak layak) lolos.
- **Fixture Model B/D** (`expected.model-bd.json`) disimpan sebagai data sampai oracle-nya ada (MO-11, MO-13, MO-6.3); tes penjaga hanya memeriksa patch valid dan setiap rencana memuat setiap node tepat sekali. Model B dengan `ρ = 1` dibuktikan oracle Model A (J2).
- **Prettier:** `datasets/` diganti `datasets/**/raw/` (data unduhan harus identik dengan sumbernya); `datasets/mealops/synthetic/` tetap diabaikan.

**Keputusan MO-2.3b** (data dan sumber di `datasets/mealops/solomon/README.md`):

- **Solomon tipe sendiri** (`mealops.solomon.SolomonInstance`), tidak dikonversi ke `mealops.instance.v1`: horizon C2 (3390) melewati `[0, 1440)`, jaraknya irasional, dan tidak ada `m` maupun `δ`. Format yang dibaca core Rust diputuskan di MO-4.1. `rows[k]` = pelanggan bernomor k (indeks = nomor Solomon); file dengan nomor meloncat ditolak.
- **Penskalaan bulat:** `c_ij = ⌈S·d_ij⌉ = ⌈√(S²·D_ij)⌉` lewat `math.isqrt`, tanpa float. `⌈·⌉` monoton dan subaditif sehingga segitiga terjaga (`round` dan `floor` tidak); galat per arc di `[0, 1/S)`, jam tiba kelebihan `< m/S` setelah `m` arc. Kecepatan 1, jadi jarak dan **semua jam** dikali `S` bersama; demand tidak. `S` adalah parameter, bawaannya 10 000 (rute C2 ~35 arc: kelebihan < 0,0035; horizon ≈ 3,4·10⁷, jauh di bawah batas i32).
- **Biaya untuk BKS dihitung float dari rute** (`solution_distance`), bukan total bulat ÷ `S`: C101 punya 110 arc, sehingga total bulat bisa kelebihan sampai 110/`S`, melebihi 0,005 (setengah presisi tabel) untuk `S` < 22 000.
- **Objektif BKS hierarkis** `(k, D)` leksikografis (tuple Python), berbeda dari objektif Model A (jarak saja, C5). Gap jarak `(D − D*)/D*` hanya bila `k = k*`; `k > k*` dilaporkan "+(k − k*) kendaraan"; `k < k*` ditandai untuk diperiksa ulang validator.
- **Data:** 56 instans dan solusi detail C101 di `raw/` di-commit (pengecualian aturan `raw/`), dijaga `SHA256SUMS` dan `.gitattributes` `datasets/**/raw/** -text`; `bks.csv` disalin dari tabel SINTEF pada 10 Des 2026, dengan koreksi r111, r205, rc101. Tes membuktikan solusi BKS C101 layak di `S = 10⁴` dan berbiaya float 828,94.
- **Fixture `n4.instance.json`** (§2.9; konvensi `δ = 20` karena §2.9 hanya memberi `d_j`) dibuktikan oracle Model A: 8 solusi, optimum 2500 m (dua solusi), berikutnya 2800 m.

**Keputusan MO-3.1** (kontrak `mealops.solution.v1`, `mealops.decode`):

- **Representasi kendaraan → trip → node:** `vehicles[k-1].trips[r-1]` = trip `(k, r)` Model B; dapur tidak ditulis (setiap trip `0 → … → n+1`, keduanya lokasi 0); angka = nomor node `j`, lokasi lewat `σ(j)` untuk `τ` dan `c`, sedangkan `q_j` dan `s_j` per node. Skema hanya memeriksa bentuk (trip tidak kosong karena arc `0 → n+1` tidak ada, node ≥ 1, strict); node ganda/hilang, `|K|`, `ρ`, kapasitas, dan jendela adalah urusan validator (MO-3.2). Model A = setiap kendaraan ≤ 1 trip. Giant tour (GA) bukan format kontrak; Split mengubahnya ke bentuk ini. Pembagian batch (Model D) ditambahkan sebagai field opsional di MO-13.
- **Decoder menghitung, tidak menilai:** §1.4 di dalam trip (`A_j`, `T_j = max(A_j, a_j)`, `W_j`, jam pulang), §4.4 antar-trip (`S¹ = e_0`, `S^{r+1} = E^r + λ`); juga muatan dan jarak per trip. Tidak membaca `d_j`, `Q`, `|K|`, `ρ`, `l_0`; jam boleh melewati 1440. Satu-satunya error: nomor node di luar `1..n` (`DecodeError`).
- **`a_j` mentah**, bukan `a'_j`: untuk `S ≥ e_0` sama dengan `T*` (§4.3, B6); dibuktikan tes terhadap oracle Model A dan rumus tertutup `T_j(S) = max(S + Δ_j, T*_j)`.
- **Kontrak:** `mealops.schema` menulis dan memeriksa `instance.v1` dan `solution.v1`; tes Go untuk skema solusi ditunda ke MO-4.1/MO-WS.

**Rujukan utama:** `PROJECT_CONTEXT` MealOps v3.1. Bagian berikut **tetap berlaku**: §1–4 (masalah, batasan, pengguna, strategi rilis), §8 (model matematis A → D dan Monte Carlo), §9 (algoritma ALNS dan GA memetic), §10 (eksperimen), §11 (AI hanya LLM), §12–14 (model data, API, dashboard), §19 (standar), §21 (deliverable). ADR-002, 005, 006, 007, dan 008 juga tetap berlaku.

**Digantikan oleh dokumen ini:**

| Bagian MealOps v3.1                    | Pengganti                                  |
| -------------------------------------- | ------------------------------------------ |
| §5 Stack dan ADR-001 (Go satu-satunya) | §2 dokumen ini; LAB-ADR-001                |
| ADR-003 (api + worker satu binary Go)  | LAB-ADR-003 (Go API + Python worker)       |
| ADR-004 (`internal/optimizer` di Go)   | LAB-ADR-004 (crate `mealops-core` di Rust) |
| §6 Arsitektur dan struktur repo        | §2.2 dan §3 dokumen ini                    |
| §7 Deployment dan spesifikasi VPS      | §4 dokumen ini                             |
| §15–16 Roadmap dan timeline            | §7–8 dokumen ini                           |
| §17–18 Alur thread dan kolaborasi      | §6 dokumen ini                             |
| §22 Konteks singkat                    | §10 dokumen ini                            |

**Pembagian lapisan MealOps:**

- **Rust (`mealops-core`):** model instans/solusi, evaluator cepat dengan forward time slack, konstruktif, local search, ALNS, GA memetic (paralel dengan rayon, RNG per thread diturunkan dari seed utama), solver exact enumerasi + branch-and-bound, decoder produksi, dan simulator eksekusi Monte Carlo.
- **Python:** generator data sintetis, loader Solomon + BKS, **validator independen**, harness benchmark, statistik (Wilcoxon diimplementasikan sendiri lalu diverifikasi terhadap SciPy), dan analisis Monte Carlo (interval Wilson, common random numbers).
- **Go:** API domain, snapshot skenario, pengajuan run dan simulasi, AI gateway.
- **Next.js:** peta rute, Gantt produksi, robustness, perbandingan, asisten what-if.

### 5.2 DengueSim — pemodelan dan intervensi DBD

- **Masalah:** dinas kesehatan perlu memperkirakan lonjakan kasus DBD musiman dan memilih waktu serta intensitas intervensi (fogging, PSN) dengan anggaran terbatas.
- **Mengikuti BMT J2 (sejak v1.25):** dikerjakan 22 Nov 2027 – 7 Mei 2028, bersamaan dengan jalur J2 Kurikulum v2. Matematikanya dipelajari di BMT (M1/M2); AML membangun produknya. Roadmap §7.6 adalah draf yang direvisi ±Nov 2027 mengikuti kolom "Lab" J2.
- **Matematika:** model **SEIR (manusia) – SEI (nyamuk)** dengan parameter yang dipengaruhi iklim; analisis ekuilibrium, kestabilan, dan **R₀ via next-generation matrix**; dari J2: **EKF/EnKF** (Extended dan Ensemble Kalman Filter: memperbarui perkiraan keadaan model ODE setiap kali data baru datang), **PINN** (Physics-Informed Neural Network: jaringan saraf yang dilatih agar juga memenuhi persamaan diferensial model), dan **kontrol optimal** (prinsip maksimum Pontryagin, forward–backward sweep). Kalibrasi **MCMC (Metropolis–Hastings)** dari roadmap lama diputuskan saat J2 (§9 nomor 13).
- **Produk MVP = simulator skenario.** Data DBD mingguan per kabupaten/kota tidak tersedia untuk publik, sehingga kalibrasi ke data nyata tidak menjadi syarat MVP.
- **Lapisan:** Rust (RK4, RK45 adaptif Dormand–Prince, filter, forward–backward sweep, target WASM; MCMC bila dipertahankan); Python (data, definisi model, validasi terhadap `solve_ivp`, PINN); Go (API skenario); Next.js (kurva epidemi, peta risiko, simulator slider).
- **AI:** LLM menjelaskan hasil skenario dalam bahasa awam; PINN adalah bagian model, bukan pengambil keputusan.
- **Data (perlu diverifikasi):** kasus DBD agregat yang publik (Kemenkes/dinkes, Satu Data); iklim harian (BMKG, alternatif NASA POWER).
- **Batasan:** output berupa proyeksi di bawah asumsi model, bukan prediksi pasti dan bukan pengganti surveilans epidemiologi.

### 5.3 Harga Pangan (PanganWatch)

- **Masalah:** harga pangan pokok (beras, cabai, bawang) bergejolak dan berbeda antarwilayah. Pengambil kebijakan perlu deteksi dini serta keputusan kapan dan berapa banyak melepas stok penyangga.
- **Mengikuti BMT J1 (sejak v1.25):** dikerjakan 19 Apr – 10 Okt 2027, bersamaan dengan jalur J1 Kurikulum v2. Kolom "Lab" J1 menjadi roadmap MVP (§7.5) dengan capstone **PanganWatch v1** (Mg 36). Matematikanya dipelajari di BMT (M1/M2); AML tidak mengulangnya dengan sesi mode M.
- **Matematika (MVP):** harga sebagai **proses stokastik**; **model state-space** (local level + musiman, termasuk efek Ramadan/Lebaran yang bergeser mengikuti kalender Hijriah) dengan **Kalman filter/smoother**; **pengisian data hilang**; **ramalan ruang-waktu** dengan pita prediksi; **deteksi anomali**; **rekomendasi kebijakan dengan Bayesian optimization** (BO: mencari parameter kebijakan terbaik ketika setiap evaluasi mahal, dengan model pengganti probabilistik yang memilih titik coba berikutnya); **LSTM dan Transformer** sebagai model pembanding; evaluasi lewat backtesting rolling-origin (MAPE, CRPS, coverage).
- **Pasca-MVP (§7.10):** **Markov regime-switching** (filter Hamilton) untuk deteksi lonjakan dan **pemrograman dinamik stokastik** (persamaan Bellman, value iteration) untuk kebijakan stok penyangga.
- **Lapisan:** Rust (Kalman filter/smoother, generator jalur Monte Carlo); Python (ingest harian, pembersihan, pengisian data hilang, ramalan, BO, model pembanding, validasi terhadap statsmodels, backtesting); Go (API harga dan sinyal, job harian); Next.js (grafik + pita prediksi, peta harga dan disparitas, panel peringatan, simulator kebijakan).
- **AI:** LLM merangkum kondisi harga dan menjelaskan peringatan dini; LSTM dan Transformer hanya pembanding akurasi terhadap model state-space.
- **Data (perlu diverifikasi):** Panel Harga Pangan Badan Pangan Nasional, PIHPS Nasional (Bank Indonesia), BPS. Ingest harian dimulai di L1.1 (Des 2026), karena deret waktu yang tidak diarsipkan sendiri sulit dikumpulkan mundur; ketentuan penggunaan sumber diperiksa di L1.1. Data time series disimpan di TimescaleDB.
- **Batasan:** model kebijakan stok adalah penyederhanaan ilustratif, bukan rekomendasi resmi.

### 5.4 Banjir — calon proyek keempat (sejak v1.25)

- **Status:** calon. Keputusan proyek ±awal 2028, menjelang BMT J3 (Jun–Sep 2028).
- **Yang dikerjakan sekarang:** hanya arsip **TMA** (tinggi muka air) dari DSDA (Dinas Sumber Daya Air) / Pantau Banjir lewat L1.2 (§7.2), karena arsip tidak bisa dibuat mundur dan biayanya hampir nol.
- **Matematika, lapisan, dan roadmap** ditentukan saat keputusan proyek, mengikuti kolom "Lab" J3.

## 6. Alur Kolaborasi

Pengguna adalah sarjana matematika dan software engineer frontend (React/Next.js) berpengalaman 3 tahun. **Sejak v1.22 (10 Des 2026), pengguna fokus pada matematika dan Claude menulis seluruh kode.** Dasarnya data `PROGRESS.md`: MO-1 (matematika murni) selesai dalam ~23 jam dari estimasi 31, sedangkan sub-milestone tempat pengguna menulis kode membengkak (MO-2.2 ~1,5×, MO-2.3a ~3×). Setiap sub-milestone di §7 diberi label mode.

**Sejak v1.25, matematika untuk Harga Pangan dan DengueSim dipelajari di BMT** (M1 teori, M2 kasus Indonesia dengan hitung tangan). Sub-milestone AML untuk kedua proyek itu bermode K, T, atau Md; sesi konsep singkat mode K cukup merujuk materi BMT yang sudah dipelajari. Mode M di AML tetap dipakai untuk MealOps, yang matematikanya tidak ada di Kurikulum v2.

### 6.1 Peran dan mode

| Pihak    | Tanggung jawab                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Pengguna | Pemilik model: asumsi, persamaan, arti parameter, nilai harapan hitung tangan, verifikasi hasil kode, dan keputusan                        |
| Claude   | Penjelasan dan penurunan, contoh soal, soal latihan dan umpan balik, seluruh kode (Python, Rust, Go, infrastruktur), tes, dan draf dokumen |

| Mode   | Untuk                                   | Alur singkat                                                                  |
| ------ | --------------------------------------- | ----------------------------------------------------------------------------- |
| **M**  | Sub-milestone yang matematikanya berat  | Sesi matematika penuh → kode Claude → verifikasi (V)                          |
| **K**  | Sub-milestone yang matematikanya ringan | Sesi konsep singkat → kode Claude → verifikasi (V)                            |
| **T**  | Setup, infrastruktur, deployment        | Claude memberi langkah dan file lengkap → pengguna menjalankan → checklist    |
| **Md** | Frontend Next.js                        | Pengguna mengimplementasikan → Claude mereview dan membantu integrasi         |
| ~~L~~  | Dipensiunkan sejak v1.22                | Label L di sub-milestone yang sudah selesai dibiarkan sebagai catatan sejarah |

### 6.2 Mode M (Matematika)

1. **Konsep dari dasar.** Intuisi dan contoh angka lebih dulu, formalisme sesudahnya. Penurunan rumus dituntun lengkap langkah demi langkah, setiap notasi diberi arti, istilah yang tidak umum dijelaskan saat pertama muncul. Bagian yang perlu dicatat di buku catatan ditandai.
2. **Contoh soal** dibahas langkah demi langkah.
3. **Giliran pengguna:** 3–5 soal dengan tiga tingkat: _mekanik_ (hitungan langsung), _konseptual_ (kenapa, bagaimana jika), dan _pemodelan_ (menyusun persamaan dari situasi). Jawaban tidak diberikan sebelum pengguna mencoba; bila buntu, petunjuk diberikan bertahap (petunjuk 1, 2, 3). Jawaban boleh diketik atau dikirim sebagai foto catatan tulisan tangan.
4. **Umpan balik per langkah**, bukan hanya jawaban akhir; letak kesalahan ditunjukkan.
5. **Hasil sesi:** spesifikasi di `docs/mathematics/<proyek>/` (persamaan, asumsi, parameter) dan nilai harapan hitung tangan untuk tes.
6. Claude menulis kode dari spesifikasi itu (§6.3), lalu pengguna memverifikasi (V).

### 6.3 Mode K, aturan kode Claude, dan verifikasi (V)

**Mode K:** satu-dua konsep dan satu-dua soal cek, lalu Claude menulis kode, lalu V. Dipakai untuk loader, representasi data, benchmark, integrasi, dan perluasan dari matematika yang sudah dibahas (termasuk matematika yang sudah dipelajari di BMT).

**Aturan kode Claude:**

- Mengimplementasikan spesifikasi di `docs/mathematics/`; bila kode dan dokumen berbeda, dokumen yang benar sampai diubah lewat keputusan baru.
- Komentar dan docstring dalam Bahasa Indonesia; setiap fungsi penting merujuk ke bagian atau nomor persamaan dokumen (misalnya `# model.md §2.7`).
- Tes lengkap. **Nilai harapan tetap hanya dari hitung tangan pengguna**, tidak dari keluaran kode yang diuji.
- Diserahkan dalam potongan yang bisa dibaca (per file atau per fungsi), dengan ringkasan bahasa sederhana tentang apa yang dikerjakan setiap bagian.
- Validator Python dan optimizer Rust tetap ditulis terpisah (§2.4); oracle brute force tetap sederhana dan tidak diimpor kode produksi.

**Aturan bersama: M2 BMT = fixture AML (sejak v1.25).** Hitungan tangan latihan M2 BMT yang terkait fitur Lab disimpan sebagai fixture dengan nilai harapan di `datasets/<proyek>/fixtures/`, disertai rujukan ke soal M2 asalnya (modul dan nomor soal). Karena M2 selalu dihitung tangan dengan data kecil (3–6 titik, matriks 2×2/3×3), aturan "nilai harapan hanya dari hitung tangan" terpenuhi tanpa kerja ganda. Bila M2 belum mencakup kasus yang dibutuhkan tes, hitungan tangan tambahan dibuat di sesi K.

**Verifikasi (V), dikerjakan pengguna:**

1. Menjalankan `just check` (atau perintah yang diberikan) dan membandingkan keluaran tes dengan hitungan tangan.
2. Menjawab 1–2 pertanyaan pemahaman tentang kode, misalnya "baris ini mengimplementasikan kendala yang mana?" atau "kenapa metode ini, bukan yang lain?". Pengguna tidak menulis kode, tetapi harus bisa membacanya dan menjelaskan pilihan metodenya.
3. Sub-milestone dianggap selesai setelah keduanya lulus.

### 6.4 Prinsip umum

- **Ukuran langkah (sejak MO-2.2):** setiap thread dibuka dengan penjelasan singkat fungsi thread; satu sesi = satu bagian kecil, paling banyak **satu konsep dan satu tugas atau soal per pesan**; bahasa sederhana dengan contoh angka lebih dulu; setiap jawaban latihan ditutup baris "cek: … ✔".
- **Titik rawan ketelitian** yang tercatat di `PROGRESS.md` (tingkat kegagalan tertukar, arah pembulatan, off-by-one, nomor node vs lokasi, salin `d'_j`) dilatih ulang lewat soal di sesi yang relevan. Pemanasan 5 soal di awal MO-2.3b.
- **Bahasa pemrograman tidak lagi diajarkan secara terstruktur.** Penjelasan kode Go, Python, dan Rust tetap memakai bahasa sederhana (analogi, alasan di balik setiap pola) supaya pengguna bisa membacanya.
- Teori dan komputasi diseimbangkan: setiap ⭐ adalah titik belajar teori yang wajib dipahami, bukan hanya diimplementasikan.
- **Komentar dan docstring di kode ditulis dalam Bahasa Indonesia** (doc comment Go tetap diawali nama identifier). Pesan error runtime boleh berbahasa Inggris.
- Instruksi disesuaikan dengan WSL Ubuntu, Docker Engine langsung di WSL, dan editor Zed. Akses VPS dari WSL lewat alias SSH `lab-vps`.

### 6.5 Alur thread (efisiensi token)

- **Satu sub-milestone = satu thread Claude.** Sub-milestone dibatasi **≤ 10 jam** dan bisa dikerjakan dalam beberapa sesi di thread yang sama.
- Simpan `PROJECT_CONTEXT.md` (lab), `RENCANA_TERPADU.md` (lintas proyek), `PROJECT_CONTEXT` MealOps (`claude/PROJECT_CONTEXT_MEALOPS_v3.1.md`), `docs/PROGRESS.md`, dan `docs/mathematics/<proyek>/model.md` di Project knowledge. Jangan menempelkan ulang konteks di setiap thread.
- **Membuka thread** dengan satu baris: `Thread L0.1 — Lingkungan dev. Status terakhir: lihat PROGRESS.md.`
- **Kerja di branch** (sejak L0.7): setiap thread dikerjakan di branch sendiri, misalnya `l0.9-rust`. `main` dilindungi ruleset (PR wajib, `ci-ok` wajib), jadi push langsung ke `main` ditolak. Sejak L0.8, merge ke `main` otomatis men-deploy ke VPS bila image atau konfigurasi VPS berubah.
- **Commit oleh pengguna** (sejak MO-3.1): Claude menyerahkan perubahan sebagai patch atau file; pengguna meninjau, membuat commit, push, dan membuka PR.
- **Menutup thread** dengan catatan handoff (≤ 150 kata) yang ditambahkan Claude ke `PROGRESS.md` di Project knowledge dan diberikan sebagai file untuk `docs/PROGRESS.md` di repo (sumber utama sejak L0.11), memperbarui tanda status di §7, lalu commit di branch thread, PR, tunggu `ci-ok` hijau, dan **squash merge** ke `main`:

```markdown
## [MO-1.2] Model A CVRPTW — YYYY-MM-DD

- Selesai:
- Keputusan (referensi ADR):
- File yang berubah:
- Pertanyaan terbuka:
- Berikutnya: MO-1.3
- Jam: estimasi X / aktual Y
```

- Jika sub-milestone melebihi estimasi, pecah menjadi a/b alih-alih memperpanjang thread.

## 7. Roadmap

Konvensi: format `nomor Nama (jam, mode)`. ⭐ menandai titik utama belajar teori. Prefiks: **L** = lab (L0 fondasi, L1 pipeline data), **MO** = MealOps, **ML** = mini-lab MuI, **P** = Harga Pangan, **D** = DengueSim, **LF** = L-Final. **Status:** ✅ selesai · ⏳ sedang dikerjakan · tanpa tanda = belum dimulai. Milestone bertanda ⏳ selama ada sub-milestone yang sudah dimulai, dan ✅ setelah semua sub-milestone selesai.

**Mode (§6.1):** **M** matematika berat, **K** matematika ringan + kode Claude, **T** Tuntun, **Md** Mandiri; **L** hanya muncul di sub-milestone yang sudah selesai. **Estimasi v1.22** untuk sub-milestone yang belum dimulai: bekas L yang menjadi M = 0,6 × jam lama; bekas L yang menjadi K = 0,4 × jam lama (minimal 1); T dan Md tidak berubah. Pengecualian: MO-2.3b tetap 2 jam karena memuat pemanasan 5 soal. Dikalibrasi ulang setelah MO-3 (§8.3). **Estimasi v1.25** (L1, ML, P) adalah estimasi awal dan dikalibrasi di awal pekerjaannya.

**Mg** = minggu Kurikulum v2 BMT (Mg 1 = Fondasi I, 25 Jan 2027; Mg 13 = awal J1, 19 Apr 2027). Tanggal persis setiap Mg mengikuti jadwal BMT (minggu cadangan dan libur menggeser kalender).

### 7.1 L0 — Fondasi Lab (~59 jam) ✅

| Sub-milestone (jam, mode)                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------- |
| ✅ L0.1 Lingkungan dev: WSL, Go, rustup, uv (Python), Node + pnpm, Docker Engine, Zed + LSP tiap bahasa (4, T)                    |
| ✅ L0.2 Monorepo: struktur, workspace Go/Cargo/uv/pnpm, lint/format tiap bahasa, Makefile/justfile, ADR struktur repo (5, T)      |
| ✅ L0.3 Jembatan Rust → Python: PyO3 + maturin, fungsi contoh, test oracle dengan pytest (5, T)                                   |
| ✅ L0.4 Antrean job: Go enqueue, Python worker `SKIP LOCKED` + `LISTEN/NOTIFY`, heartbeat, kontrak JSON Schema (6, T)             |
| ✅ L0.5 Kerangka Next.js lab portal + Go API hello (dasar Go: modul, paket, `net/http`) + progres via SSE (4, T)                  |
| ✅ L0.6 Docker multi-stage (wheel maturin), Compose lokal untuk semua lapisan (5, T)                                              |
| ✅ L0.7 CI GitHub Actions: matriks 4 bahasa, path filter, push ke GHCR (4, T)                                                     |
| ✅ L0.8 VPS: hardening, Caddy, deploy pertama end-to-end "hello lab" (6, T)                                                       |
| ✅ L0.9a ⭐ Latihan Rust lewat soal matematika: ownership, borrowing, struct, enum, error, trait, generics, trait operator (9, L) |
| ✅ L0.9b Latihan Rust: iterator lewat pecahan berlanjut √2 (1, L)                                                                 |
| ✅ L0.10 ⭐ Latihan Python numerik: vektorisasi NumPy, SciPy, aritmetika floating-point dan toleransi tes (6, L)                  |
| ✅ L0.11 Template ADR, `PROGRESS.md`, demo Rust → WASM di portal (4, T)                                                           |

### 7.2 L1 — Pipeline data lab (~8 jam, 21–27 Des 2026)

Data deret waktu harus mulai diarsipkan sekarang: BMT memakai potongan data PIHPS sejak Fondasi I Mg 1 (25 Jan 2027), P1.1 membutuhkan scraper yang sudah berjalan di Mg 13 (19 Apr 2027), dan Kurikulum v2 J3 meminta arsip TMA dimulai sekarang.

| Sub-milestone (jam, mode)                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1.1 Ingest PIHPS harian (cabai, beras, gabah) ke TimescaleDB: sumber dan ketentuan penggunaannya, ekstensi TimescaleDB di image Postgres, skema tabel (hypertable), penjadwalan di VPS (§4.4 nomor 8), arsip mentah, dan pemberitahuan bila pengambilan gagal (5, T) |
| L1.2 Arsip TMA banjir (DSDA / Pantau Banjir): unduh terjadwal ke arsip mentah, dengan penjadwalan yang sama seperti L1.1 (3, T)                                                                                                                                       |

### 7.3 MealOps-1 — CVRPTW + ALNS live (~127 jam; sisa ~78) ⏳

Detail matematis setiap milestone mengikuti MealOps v3.1 §8–10. Urutan pengerjaan (B1): MO-3 → MO-4 → MO-5 → MO-6 → MO-7 → MO-8 → MO-WS. Target selesai awal April 2027, paling lambat 18 Apr (sebelum J1).

**Fase 0 — Formulasi dan fondasi data (~73 jam)**

| Milestone                                      | Sub-milestone (jam, mode)                                                                                                                                                                                                                                                                                             | Total |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| ✅ **MO-1** Formulasi matematis                | ✅ 1.1 Skenario, satuan, semantik waktu, asumsi (4, L) · ✅ 1.2 ⭐ Model A CVRPTW (6, L) · ✅ 1.3 Contoh hitung tangan feasible + infeasible (4, L) · ✅ 1.4 ⭐ Model B multi-trip + pemecahan demand (6, L) · ✅ 1.5 ⭐ Model C/D, lower bound holding (8, L) · ✅ 1.6 Review dan `docs/mathematics/mealops/` (3, L) | 31    |
| ✅ **MO-2** Data sintetis dan kontrak (Python) | ✅ 2.1 Skema instans: JSON Schema + Pydantic (5, T) · ✅ 2.2 Generator ber-seed dengan `numpy.random.Generator` (6, L) · ✅ 2.3a Fixture hitung tangan → JSON + tes nilai harapan (3, L) · ✅ 2.3b Pemanasan 5 soal; loader Solomon + BKS: pembulatan yang menjaga segitiga, objektif hierarkis (2, K)                | 16    |
| ⏳ **MO-3** Validator independen (Python)      | ✅ 3.1 Representasi solusi dan decoder (2, K) · 3.2 Feasibility checker dengan laporan pelanggaran terstruktur (5, M) · 3.3 Objektif/metrik + property test dengan Hypothesis (4, M)                                                                                                                                  | 11    |
| **MO-4** Core dan harness benchmark            | 4.1 Crate `mealops-core`: model instans/solusi, serde, binding PyO3 (6, T) · 4.2 Runner multi-seed, anggaran, perekaman environment (5, T) · 4.3 ⭐ Wilcoxon signed-rank: implementasi sendiri, verifikasi terhadap SciPy (4, M)                                                                                      | 15    |

**Fase 1 — Routing dan ALNS di Rust, walking skeleton (~54 jam)**

| Milestone                                  | Sub-milestone (jam, mode)                                                                                                                                                               | Total |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **MO-5** Baseline konstruktif              | 5.1 Nearest neighbor yang sadar jendela waktu (2, K) · 5.2 ⭐ Insertion Solomon I1 dan regret insertion (5, M) · 5.3 Benchmark (1, K)                                                   | 8     |
| **MO-6** Verifikasi tanpa solver eksternal | 6.1 ⭐ Split sebagai shortest path pada DAG: prototipe Python → Rust (4, M) · 6.2 ⭐ Solver exact enumerasi + branch-and-bound (5, M) · 6.3 Lower bound analitis dan Solomon BKS (3, M) | 12    |
| **MO-7** Local search bersama              | 7.1a Operator relocate, swap, 2-opt*, or-opt (2, K) · 7.1b ⭐ Evaluasi delta dengan forward time slack (4, M) · 7.2 VND (2, K)                                                          | 8     |
| **MO-8** ALNS                              | 8.1 ⭐ Operator destroy dan repair (5, M) · 8.2 ⭐ Bobot adaptif dan penerimaan Simulated Annealing: rantai Markov, jadwal pendinginan (5, M) · 8.3 Benchmark dan ablation (2, K)       | 12    |
| **MO-WS** Walking skeleton                 | WS.1 Go API → antrean → Python worker → `mealops-core`, deploy ke VPS (6, T) · WS.2 Peta rute di Next.js (8, Md)                                                                        | 14    |

### 7.4 Mini-lab WASM untuk MuI (~9 jam, Feb – Apr 2027)

Halaman interaktif kecil di portal yang menjadi tautan "Coba sendiri" episode MuI (T8b-D05) sekaligus portofolio. Pola LAB-ADR-015: crate `<nama>-wasm`, pembungkus bertipe di `apps/web/src/lib/`. Setiap mini-lab harus siap sebelum episodenya tayang dan didahulukan dari MealOps bila tenggatnya dekat.

| Sub-milestone (jam, mode)                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ML.1 Kalkulator siklus, untuk episode K6 (tayang 27 Feb 2027) (3, K) · ML.2 Nagel–Schreckenberg (model lalu lintas automata seluler), untuk episode A6 (tayang 13 Mar 2027) (3, K) · ML.3 Simulator bunga, acuan `cicilan.py` di repo `mui-anim`, untuk episode A5 (tayang 10 Apr 2027) (3, K) |

### 7.5 Harga Pangan (PanganWatch) — MVP mengikuti BMT J1 (~56 jam, 19 Apr – 10 Okt 2027)

Menggantikan roadmap P1–P8 v1.24. Setiap sub-milestone mengikuti kolom "Lab" Kurikulum v2 J1 dan dikerjakan setelah materi BMT-nya dipelajari; nilai harapan tes berasal dari M2 BMT (§6.3). Kolom Mg menunjukkan minggu BMT.

| Milestone                           | Sub-milestone (jam, mode)                                                                                                                                                                           | Total |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **P1** Data dan evaluasi            | 1.1 Scraper PIHPS produksi: dari pipeline L1.1 ke job harian yang dipakai aplikasi (Mg 13) (3, T) · 1.2 Modul evaluasi: backtesting rolling-origin, MAPE, CRPS, coverage pita (Mg 16) (3, K)        | 6     |
| **P2** Peta harga                   | 2.1 Go API harga + job harian (6, T) · 2.2 Peta harga dan disparitas antarwilayah di portal (Mg 21) (8, Md)                                                                                         | 14    |
| **P3** Kalman dan data hilang       | 3.1 Kalman filter/smoother inti di Rust + binding PyO3, validasi terhadap statsmodels (Mg 23) (4, K) · 3.2 Pengisi data hilang (Mg 25) (2, K)                                                       | 6     |
| **P4** Ramalan dan peringatan       | 4.1 Ramalan ruang-waktu + pita prediksi (Mg 26) (4, K) · 4.2 Deteksi anomali dan sinyal peringatan dini (Mg 27) (2, K)                                                                              | 6     |
| **P5** Kebijakan                    | 5.1 Rekomendasi kebijakan dengan Bayesian optimization (Mg 29) (4, K)                                                                                                                               | 4     |
| **P6** Pembanding AI                | 6.1 LSTM dan Transformer sebagai pembanding model state-space, dievaluasi dengan modul P1.2 (Mg 34–35) (5, K)                                                                                       | 5     |
| **P7** PanganWatch v1 (capstone J1) | 7.1 Dashboard: grafik + pita, panel peringatan, simulator kebijakan (10, Md) · 7.2 Ringkasan LLM dengan cek kesetiaan angka (2, K) · 7.3 Deploy dan laporan case study (Mg 36, ±10 Okt 2027) (3, T) | 15    |

### 7.6 DengueSim — MVP mengikuti BMT J2 (draf, ~95 jam, 22 Nov 2027 – 7 Mei 2028)

Tabel ini roadmap v1.24, dipertahankan sebagai draf. Revisi ±Nov 2027 mengikuti kolom "Lab" J2: sesi mode M diganti M1/M2 BMT (jamnya turun), EKF/EnKF dan PINN ditambahkan, D4 (MCMC) dipertahankan atau dihapus (§9 nomor 13), dan D1 menyesuaikan data yang tersedia (data DBD mingguan per kab/kota tidak publik; produk = simulator skenario).

| Milestone                 | Sub-milestone (jam, mode)                                                                                                                                                                                                                                                     | Total |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **D1** Riset dan data     | 1.1 ⭐ Literatur: model Ross–Macdonald hingga SEIR–SEI, konteks kebijakan (3, M) · 1.2 Ketersediaan data kasus dan iklim; pilih wilayah studi (2, K) · 1.3 Ingest dan pembersihan data di Python (2, K)                                                                       | 7     |
| **D2** Formulasi model    | 2.1 ⭐ SIR → SEIR → SEIR–SEI: asumsi, satuan, kompartemen (4, M) · 2.2 ⭐ Ekuilibrium, stabilitas, R₀ via next-generation matrix (5, M) · 2.3 Forcing iklim: parameter sebagai fungsi suhu/hujan (3, M) · 2.4 `docs/mathematics/dengue/` (1, M)                               | 13    |
| **D3** Solver ODE         | 3.1 ⭐ Euler dan RK4 di Python: galat dan orde konvergensi; validasi terhadap `solve_ivp` (4, M) · 3.2 ⭐ RK45 adaptif (Dormand–Prince) di Rust (5, M) · 3.3 Binding PyO3, test oracle, uji konservasi populasi (2, K)                                                        | 11    |
| **D4** Kalibrasi Bayesian | 4.1 ⭐ Likelihood (Poisson/Negative Binomial, under-reporting) dan prior (4, M) · 4.2 ⭐ Metropolis–Hastings di Rust (5, M) · 4.3 ⭐ Diagnosa: trace, R-hat, ESS, posterior predictive (ArviZ) (4, M) · 4.4 Identifiabilitas dan parameter recovery pada data sintetis (3, M) | 16    |
| **D5** Kontrol optimal    | 5.1 ⭐ Kalkulus variasi, prinsip maksimum Pontryagin, Hamiltonian, persamaan adjoint (5, M) · 5.2 ⭐ Forward–backward sweep di Rust (5, M) · 5.3 Skenario anggaran dan analisis sensitivitas (2, K)                                                                           | 12    |
| **D6** Simulator WASM     | 6.1 Target WASM dari crate yang sama, pola LAB-ADR-015 (5, T) · 6.2 UI simulator dengan slider parameter (8, Md)                                                                                                                                                              | 13    |
| **D7** Aplikasi           | 7.1 Go API skenario + job kalibrasi/kontrol (6, T) · 7.2 Dashboard: kurva epidemi, peta risiko (10, Md) · 7.3 Deploy (3, T)                                                                                                                                                   | 19    |
| **D8** LLM dan case study | 8.1 Penjelasan skenario dengan cek kesetiaan angka (2, K) · 8.2 Laporan case study (2, K)                                                                                                                                                                                     | 4     |

### 7.7 L-Final — Penutup lab (~5 jam)

| Sub-milestone (jam, mode)                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------ |
| LF.1 Halaman depan lab portal dan indeks case study (4, Md) · LF.2 Review arsitektur lintas proyek dan README lab (1, K) |

### 7.8 MealOps-2 — GA, multi-trip, produksi, holding, Monte Carlo (~72 jam)

Dikerjakan di minggu cadangan BMT (sejak J1) dan setelah L-Final. Detail matematis mengikuti MealOps v3.1 §8–10; MO-10.2 membutuhkan GA (MO-9).

**Fase 1 lanjutan — GA, profiling, multi-trip (~35 jam)**

| Milestone                            | Sub-milestone (jam, mode)                                                                                                                                                                                                                | Total |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **MO-9** GA memetic                  | 9.1 ⭐ Giant tour, Split, crossover OX (5, M) · 9.2 Seleksi, mutasi, local search pada offspring (3, K) · 9.3 Manajemen diversitas ala HGS; penalti vs repair (3, K) · 9.4 Paralelisme rayon yang reprodusibel, tuning, benchmark (2, K) | 13    |
| **MO-10** Profiling dan perbandingan | 10.1 Profiling Rust: criterion, flamegraph, alokasi di hot loop (8, T) · 10.2 ⭐ ALNS vs GA vs baseline: Wilcoxon berpasangan (2, M)                                                                                                     | 10    |
| **MO-11** Multi-trip                 | 11.1 Pembentukan trip (2, K) · 11.2 ⭐ Penjadwalan trip ke kendaraan (6, M) · 11.3 Perluasan validator, ALNS, GA; benchmark (4, K)                                                                                                       | 12    |

**Fase 2 — Produksi, integrasi, dan robustness (~37 jam)**

| Milestone                              | Sub-milestone (jam, mode)                                                                                                                                                                                                                                                              | Total |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **MO-12** Penjadwalan produksi         | 12.1 Model batch satu lini (2, K) · 12.2 Lini paralel, baseline EDD (3, K) · 12.3 ⭐ Penjadwalan eksak instans kecil: programa dinamis/enumerasi (5, M)                                                                                                                                | 10    |
| **MO-13** Integrasi produksi + routing | 13.1 Release date dan decoder produksi (3, K) · 13.2 Constraint holding, lower bound infeasibility (3, K) · 13.3a ⭐ Pendekatan sekuensial vs iteratif (4, M) · 13.3b ⭐ Pendekatan terintegrasi dan perbandingan (4, M) · 13.4 Integrasi ke ALNS dan GA, ablation, laporan MVP (2, K) | 16    |
| **MO-14** Simulasi Monte Carlo         | 14.1 ⭐ Model ketidakpastian; simulator eksekusi rencana di Rust (5, M) · 14.2 ⭐ Estimator, interval Wilson, ukuran sampel, common random numbers di Python (4, M) · 14.3 Pemilihan rencana robust dari solusi elite, laporan (2, K)                                                  | 11    |

### 7.9 MealOps — Pasca-MVP (~153 jam, setelah MealOps-2)

| Fase                           | Milestone (sub-milestone)                                                                                                                                                                                                                                                                                                                                                 | Total    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| **F3** Perencanaan sumber daya | MO-15 Ukuran armada (15.1 armada minimum 2, K · 15.2 kurva biaya vs armada 2, K) · MO-16 Tenaga kerja (16.1 kapasitas 2, K · 16.2 ⭐ shift sebagai set covering 6, M · 16.3 durasi vs jumlah staf 2, K) · MO-17 Optimizer terintegrasi (17.1a/b dekomposisi 2+2, K · 17.2a/b ⭐ front Pareto, NSGA-II 4+4, M)                                                             | 26       |
| **F4** Aplikasi                | MO-18 Backend Go (18.1 domain, pgx + sqlc, goose 10, T · 18.2 auth/RBAC dari paket bersama 8, T · 18.3 snapshot, OpenAPI 8, T) · MO-19 Job lanjutan: cancel, retry, SSE (6, T) · MO-20 Dashboard (20.1 master data 10, Md · 20.2 peta rute 10, Md · 20.3 Gantt 10, Md · 20.4 robustness 8, Md)                                                                            | 70       |
| **F5** Lanjutan                | MO-21 OSRM + waktu tempuh bergantung waktu (10, T · 3, K) · MO-22 Kebijakan dan indikator (2+2, K) · MO-23 What-if dan re-optimasi inkremental (3, K · 2+2, K) · MO-24 LLM (24.1 ⭐ penjelasan 6, M · 24.2a/b ⭐ what-if tool calling 4+4, M · 24.3 ⭐ evaluasi 5, M · 24.4 RAG opsional 10, T) · MO-25 Backup off-site, observability, case study (4, T · 6, T · 2+2, K) | 57 (+10) |

### 7.10 Harga Pangan — Pasca-MVP (~21 jam)

Dipindahkan dari MVP v1.24 (P4 dan P6 lama). Mode M bila matematikanya belum dibahas di BMT, selain itu K; jam di bawah adalah estimasi v1.22.

| Milestone                       | Sub-milestone (jam, mode)                                                                                                                                                                            | Total |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **P8** Regime switching         | 8.1 ⭐ Rantai Markov dan model Markov-switching (3, M) · 8.2 ⭐ Filter Hamilton dan smoother Kim di Rust (5, M) · 8.3 Estimasi, validasi terhadap statsmodels, sinyal peringatan dini (2, K)         | 10    |
| **P9** Kebijakan stok penyangga | 9.1 ⭐ MDP dan persamaan Bellman (4, M) · 9.2 ⭐ Value iteration di Rust, diskretisasi state (5, M) · 9.3 Evaluasi kebijakan via simulasi vs aturan ambang sederhana dan vs rekomendasi BO P5 (2, K) | 11    |

## 8. Timeline

### 8.1 Ringkasan jam

Alokasi: **±7 jam per minggu di akhir pekan** sejak 4 Jan 2027 (sebelumnya 10–15 jam per minggu), dengan buffer 20%. Hari kerja dipakai Belajar Matematika Terapan (Kurikulum v2, 10 jam/minggu). Selama transisi 14 Des 2026 – 3 Jan 2027, slot hari kerja masih boleh dipakai Lab. Pada minggu cadangan BMT (tiap minggu ke-6; pertama 1–7 Mar 2027), blok BMT Minggu 13.30–16.30 boleh dipakai Lab setelah remedial checkpoint (±3 jam tambahan).

| Tahap                    | Jam inti | Sisa inti per 13 Des 2026 | Sisa dengan buffer | Pada ±7 jam/minggu        |
| ------------------------ | -------: | ------------------------: | -----------------: | ------------------------- |
| L0 Fondasi lab ✅        |       59 |                         0 |                  — | selesai                   |
| L1 Pipeline data         |        8 |                         8 |                 10 | transisi (21–27 Des)      |
| MealOps-1                |      127 |                        78 |                 94 | ≈13 minggu (+ transisi)   |
| Mini-lab MuI             |        9 |                         9 |                 11 | ≈2 minggu                 |
| Harga Pangan MVP         |       56 |                        56 |                 67 | mengikuti J1 (±25 minggu) |
| DengueSim MVP (draf)     |      ±95 |                       ±95 |               ±114 | mengikuti J2 (±24 minggu) |
| L-Final                  |        5 |                         5 |                  6 | 1 minggu                  |
| **Total sampai L-Final** | **±359** |                  **±251** |           **±302** |                           |
| MealOps-2                |       72 |                        72 |                 86 | ≈12 minggu                |
| MealOps pasca-MVP        |      153 |                       153 |                184 | ≈26 minggu                |
| Harga Pangan pasca-MVP   |       21 |                        21 |                 25 | ≈4 minggu                 |

Sebelum v1.25, tiga MVP dihitung 444 jam inti (MealOps MVP 199, DengueSim 95, Harga Pangan 86, L-Final 5, L0 59). Perbedaannya: MealOps MVP dipecah (127 + 72), Harga Pangan MVP turun dari 86 ke 56 karena sesi M pindah ke BMT dan P4/P6 pindah ke pasca-MVP, ditambah L1 dan mini-lab MuI.

### 8.2 Kalender (sejak v1.25)

| Tahap                                           | Jendela                                                                           | Catatan                                                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| L0 Fondasi lab ✅                               | 30 Okt – 11 Nov 2026                                                              |                                                                                                                |
| MealOps-1: MO-1 – MO-3.1 ✅                     | 12 Nov – 11 Des 2026                                                              |                                                                                                                |
| Transisi: MO-3.2, MO-3.3, L1                    | 14 Des 2026 – 3 Jan 2027                                                          | Slot hari kerja masih boleh dipakai; L1 dikerjakan 21–27 Des                                                   |
| MealOps-1: MO-4 – MO-WS, diselingi mini-lab MuI | 4 Jan – awal Apr 2027 (paling lambat 18 Apr)                                      | ±94 jam dengan buffer ÷ ±7 jam/minggu ≈ 13–14 minggu; mini-lab sebelum tanggal tayang (27 Feb, 13 Mar, 10 Apr) |
| Harga Pangan (BMT J1)                           | 19 Apr – 10 Okt 2027                                                              | PanganWatch v1 = capstone J1 (Mg 36)                                                                           |
| DengueSim (BMT J2)                              | 22 Nov 2027 – 7 Mei 2028                                                          | Roadmap direvisi ±Nov 2027                                                                                     |
| L-Final                                         | ±Mei 2028                                                                         | ±1 minggu setelah DengueSim                                                                                    |
| MealOps-2                                       | Minggu cadangan BMT sejak J1 (±24 jam); sisanya setelah L-Final (±Mei – Jul 2028) | Bila proyek banjir (J3, Jun–Sep 2028) disetujui, jadwal MealOps-2 dan banjir diatur ulang ±awal 2028           |
| Pasca-MVP (MealOps, Harga Pangan)               | Setelah MealOps-2                                                                 |                                                                                                                |

**Kapasitas yang belum dialokasikan:** selama J1, tugas PanganWatch (±67 jam dengan buffer) hanya memakai sekitar 40% dari ±175 jam akhir pekan; jeda J1–J2 (11 Okt – 21 Nov 2027) menambah ±40 jam. Penggunaannya (misalnya MealOps-2 lebih awal) diputuskan di §9 nomor 11.

Sebelum v1.25, ketiga MVP diperkirakan selesai 4 Jul 2027 (15 jam/minggu) atau 10 Okt 2027 (10 jam/minggu).

**Urutan:** L0 → MealOps-1 → Harga Pangan (BMT J1) → DengueSim (BMT J2) → L-Final → MealOps-2 → pasca-MVP. L1 dan mini-lab MuI disisipkan sesuai tenggatnya. Harga Pangan dan DengueSim mengikuti jadwal BMT supaya matematika yang sama tidak dipelajari dua kali dan produk tidak dibangun sebelum materinya dipelajari.

### 8.3 Ritme mingguan

- Sabtu 09.30–12.00 dan Minggu 09.30–12.00: sesi matematika (Mode M) dan sesi konsep singkat (Mode K).
- Sabtu 13.30–15.30: verifikasi (V), Mode Tuntun, dan frontend (Mode Md).
- Satu sub-milestone biasanya selesai dalam 1–3 akhir pekan.
- Susulan BMT diambil Minggu 16.30–17.30 atau Sabtu sore, tidak dari blok pagi Lab. Rincian jam mingguan semua proyek ada di `claude/jadwal-mingguan.md` (proyek lintas AML · BMT · MuI).
- Setiap 4–6 minggu, bandingkan jam aktual dengan estimasi di `PROGRESS.md` dan kalibrasi ulang timeline. (Catatan per L0.8: L0.1–L0.8 selesai dalam ~20 jam dari estimasi 39 jam. Sub-milestone Mode Tuntun konsisten di bawah estimasi; sub-milestone Mode Latihan berikutnya belum terkalibrasi. Catatan per L0.9a: sub-milestone Mode Latihan pertama memakan ~20 jam dari estimasi 9 (~2×); estimasi Mode Latihan di §7.2–7.4 kemungkinan terlalu rendah dan dikalibrasi ulang setelah L0.10. Catatan per L0.9b: ~1 jam dari estimasi 1. Catatan per L0.10: 6 jam dari estimasi 6; Mode Latihan total 27 jam dari estimasi 16 (~1,7×, terutama dari L0.9a); kalibrasi ulang §7.2 setelah MO-1. Catatan per MO-1.1: 3 jam dari estimasi 4; Mode Latihan total 30 jam dari estimasi 20 (~1,5×). Catatan per MO-1.2: ~4 jam dari estimasi 6; Mode Latihan total 34 jam dari estimasi 26 (~1,3×). Catatan per MO-1.3: ~2 jam dari estimasi 4; Mode Latihan total 36 jam dari estimasi 30 (~1,2×). Catatan per MO-1.4: ~4 jam dari estimasi 6; Mode Latihan total 40 jam dari estimasi 36 (~1,1×). Catatan per MO-1.5: ~7 jam dari estimasi 8; Mode Latihan total 47 jam dari estimasi 44 (~1,07×). Catatan per MO-1.6: ~3 jam dari estimasi 3; MO-1 selesai dalam ~23 jam dari estimasi 31; Mode Latihan total 50 jam dari estimasi 47 (~1,06×), jadi estimasi §7.2 tidak perlu dikalibrasi ulang. Catatan per MO-2.1: ~1 jam dari estimasi 5; Mode Tuntun tetap konsisten di bawah estimasi. Catatan per MO-2.2: ~9 jam dari estimasi 6 (~1,5×); Mode Latihan total 59 jam dari estimasi 53 (~1,1×). Sub-milestone Latihan yang menggabungkan banyak modul kode dipecah lebih kecil mulai MO-2.3. Catatan per MO-2.3a: ~10 jam dari estimasi 3 (~3×); Mode Latihan total ~69 jam dari estimasi 56 (~1,2×). Gaya satu bagian kecil per sesi menambah jumlah putaran review; estimasi sub-milestone Latihan berikutnya ditinjau di awal thread. Catatan per v1.22: Mode Latihan diganti Mode M dan K; semua estimasi yang belum dimulai dihitung ulang dengan aturan §7 (M 0,6×, K 0,4× jam lama). Aturan ini belum terkalibrasi; kalibrasi pertama setelah MO-3. Catatan per MO-2.3b: ~3,5 jam dari estimasi 2 (pemanasan, tiga konsep dengan soal cek, kode, V, dan fixture `n = 4`); MO-2 selesai dalam ~24 jam dari estimasi 16. Catatan per MO-3.1: ~1,5 jam dari estimasi 2 (dua konsep dengan soal cek, kode, V); Mode K pertama sesuai estimasi. Catatan per v1.25: alokasi turun ke ±7 jam/minggu di akhir pekan; kalibrasi setelah MO-3 tetap berlaku dan sekaligus memeriksa apakah target MealOps-1 awal April masih realistis.)

## 9. Keputusan Terbuka

1. ~~**Struktur repo:** monorepo lab vs repo per proyek.~~ **Diputuskan di L0.2: monorepo** (LAB-ADR-008).
2. ~~**Go API:** satu binary per proyek vs satu API untuk seluruh lab.~~ **Diputuskan di L0.2: satu binary per proyek** (LAB-ADR-008).
3. ~~**Kontrak job Go ↔ Python:** JSON Schema vs Protobuf.~~ **Diputuskan di L0.4: JSON Schema 2020-12** per `<kind>.v<N>` (LAB-ADR-010).
4. ~~**Antrean job:** implementasi sendiri vs pustaka siap pakai.~~ **Diputuskan di L0.4: implementasi sendiri** (LAB-ADR-010).
5. **Penyedia LLM** dan batas biaya bulanan.
6. **Wilayah studi DengueSim** dan ketersediaan datanya. Diputuskan saat revisi roadmap J2 (±Nov 2027); produk MVP = simulator skenario.
7. **Komoditas dan wilayah Harga Pangan.** Pipeline awal: cabai, beras, gabah (L1.1). Komoditas dan wilayah final mengikuti BMT J1.
8. **Nama final** proyek Harga Pangan (nama kerja PanganWatch, dipakai untuk capstone J1).
9. Keputusan terbuka MealOps v3.1 §20 nomor 1–7, 10, 11, dan 14 tetap berlaku. Nomor 8–9 dan 12 sudah atau akan diputuskan di L0 (Docker Engine di WSL sudah dipilih). Nomor 13 menjadi dukungan debugger per bahasa di Zed, dievaluasi di L0.1.
10. ~~**Slot job berat lintas proyek** (§4.4 nomor 3).~~ **Diputuskan di L0.8: cgroup systemd `lab-workers.slice` (`CPUQuota=100%`) sebagai induk semua container worker** (LAB-ADR-014); batas sumber daya dipaksakan kernel, tanpa kode koordinasi.
11. **Sisa kapasitas akhir pekan selama J1 dan jeda J1–J2** (±100 jam + ±40 jam, §8.2): MealOps-2 lebih awal, mini-lab tambahan, atau cadangan. Diputuskan di kalibrasi setelah MO-3 atau di awal J1 (±19 Apr 2027).
12. **Proyek banjir** (calon proyek ke-4, BMT J3, §5.4). Diputuskan ±awal 2028.
13. **MCMC DengueSim (D4):** dipertahankan atau dihapus. Diputuskan saat revisi roadmap J2 (±Nov 2027).
14. **Penjadwalan ingest L1** (timer systemd, container sekali jalan, atau job antrean) dan lokasi kodenya di repo. Diputuskan di L1.1.

## 10. Konteks Singkat untuk Sesi Berikutnya

> Kita membangun **Applied Math Lab**: tiga software portofolio berbasis matematika terapan untuk masalah Indonesia, yaitu **MealOps** (optimasi dapur massal dan distribusi makanan perishable: VRP terintegrasi penjadwalan produksi dengan batas holding time; ALNS + GA memetic; Monte Carlo), **Harga Pangan/PanganWatch** (state-space + Kalman, pengisian data hilang, ramalan ruang-waktu dengan pita, deteksi anomali, kebijakan dengan Bayesian optimization, LSTM/Transformer pembanding; regime switching dan value iteration di pasca-MVP), dan **DengueSim** (SEIR–SEI; R₀; EKF/EnKF, PINN, kontrol optimal Pontryagin; produk = simulator skenario), ditambah calon proyek **banjir** (keputusan ±awal 2028). **Siklus lintas proyek (`RENCANA_TERPADU.md`):** BMT (Belajar Matematika Terapan, Kurikulum v2, 10 jam/minggu di hari kerja) memasok matematika dan hitungan tangan M2 (= fixture AML); AML membangun produk; MuI (Matematika untuk Indonesia) mendistribusikannya lewat episode dan mini-lab "Coba sendiri". Harga Pangan mengikuti BMT J1, DengueSim mengikuti BMT J2; MealOps di luar siklus (sesi mode M tetap di AML). **Arsitektur seragam:** Next.js (satu lab portal) → Go API (auth, CRUD, orkestrasi job, AI gateway) → antrean job PostgreSQL (`SKIP LOCKED`) → Python worker (modelling, validasi, analisis) → Rust core via PyO3/maturin (hot loop; bisa juga WASM). Go tidak memanggil Rust secara langsung. **Jembatan (LAB-ADR-009):** core Rust murni + crate binding `-py` (PyO3 abi3, rust-numpy, `py.detach`), stub `.pyi`, `just py-ext` sebelum pytest, toleransi oracle dari analisis galat. **WASM (LAB-ADR-015):** crate binding `-wasm` + `wasm-bindgen-cli` dipin (`just wasm`, tanpa wasm-pack); glue di `apps/web/src/wasm/`, biner di `public/wasm/` di luar bundler; pembungkus bertipe di `src/lib/`; demo `/wasm-demo`. **Antrean (LAB-ADR-010):** implementasi sendiri, `lab_jobs` + paket Go `jobqueue` (`Enqueue` dalam `pgx.Tx`) + paket Python `lab_worker`; lock untuk klaim, lease + fencing `attempts` untuk menjalankan; NOTIFY petunjuk, tabel kebenaran; trigger NOTIFY `lab_job_progress` saat status/progres berubah; heartbeat/reaper at-least-once; watchdog timeout; worker crash-only; kontrak JSON Schema `contracts/jobs/<kind>.v<N>.schema.json`. **API + SSE (LAB-ADR-011):** Go `net/http` + `ServeMux`, pola `run`, healthz (liveness) / readyz (DB); SSE berbasis snapshot dengan satu koneksi LISTEN per proses (hub), heartbeat 15 s + polling cadangan; portal `apps/web` dengan rewrite `/api` hanya di dev; walking skeleton `services/hello/{api,worker}` + halaman `/hello`. **Container (LAB-ADR-012):** Dockerfile multi-stage per layanan dengan konteks root repo (Go → distroless + subperintah `healthcheck`; worker → wheel maturin via `uv sync --no-editable`, runtime hanya `.venv`; web → Next.js standalone); `infrastructure/compose.yaml` dengan service `migrate` sekali jalan dan Caddy pemegang routing `/api` (`just stack-up`, `:8000`). **CI (LAB-ADR-013):** satu workflow `ci.yml` — path filter → matrix dinamis `just ci-<bahasa>` (gabungannya = `just check`) → image ke GHCR dari `main` (tag `sha-<7>` + `main`, package publik) → gerbang `ci-ok`; action dipin ke SHA + Dependabot; `main` dilindungi ruleset (kerja di branch, PR, squash merge). **VPS + deploy (LAB-ADR-014):** Hostinger Ubuntu 24.04, `https://applied-math-lab.portfolio-bagas.tech`; SSH kunci saja tanpa root, UFW + firewall hPanel (hanya Caddy punya `ports:`), unattended-upgrades + reboot 03:00 WIB, swap 2 GB; `infrastructure/compose.vps.yaml` (image GHCR `sha-<7>`) di `/opt/applied-math-lab`; merge ke `main` → job `retag` (tag lengkap untuk image tak berubah) → job `deploy` (environment `production`) → SSH user `deploy` yang dikunci forced command `lab-deploy` (SHA wajib di riwayat `main`, konfigurasi dari commit yang sama, pull → up --wait → verifikasi ID image); rollback = deploy SHA lama; semua worker di `lab-workers.slice` (≤ 1 vCPU gabungan, dipaksakan kernel); uptime dipantau monitor eksternal. Pola algoritma: prototipe di Python → port ke Rust → Python sebagai test oracle; di MealOps, validator Python memeriksa semua solusi Rust secara independen. **Repo:** monorepo `github.com/Adrianus-Bagas/applied-math-lab` (LAB-ADR-008): satu `go.mod` di root, workspace Cargo/uv/pnpm, toolchain dipin, `just check` = pemeriksaan CI. **Infra:** VPS 2 vCPU / 8 GB / 100 GB NVMe / 8 TB bandwidth (CPU adalah batas utama; komputasi berat offline, hasil disajikan online), Docker Compose, Caddy, PostgreSQL 18 + PostGIS + TimescaleDB, CI GitHub Actions → GHCR → deploy otomatis. **Dev:** WSL Ubuntu, Docker Engine di WSL, Zed; alias SSH `lab-vps`. **Model matematis MealOps** mengikuti `PROJECT_CONTEXT` MealOps v3.1 §8–10 (di Project knowledge: `claude/PROJECT_CONTEXT_MEALOPS_v3.1.md`); semantik waktu, satuan, dan asumsi yang sudah ditetapkan ada di `docs/mathematics/mealops/model.md` (waktu menit bulat sejak 00:00, `T_j ≤ d_j`, holding = waktu konsumsi − selesai masak; Model A di §2: formulasi dua-indeks, jendela efektif `a'_j`/`d'_j`, `q_j ≥ 1`, pemeriksaan rute lewat jadwal tercepat; contoh hitung tangan H5 dan batas tegas tiga tingkat kegagalan (input tidak valid / instans tidak layak / solusi tidak layak) di §3; Model B di §4: pemecahan demand "penuh dulu", trip pertama tanpa `λ`, `T_j(S) = max(S + Δ_j, T*_j)`, ringkasan trip `(Δ, E*, S^max)`, rantai trip berangkat secepat mungkin, formulasi G0–G10, instans H5-S; Model C di §5: produksi batch P1–P8 dengan durasi bulat `θ`, pemecahan demand dengan `Q̄ = min(Q, D^max)`; Model D di §6: release I1–I2, holding I3–I4, objektif (jarak, `Σ q h`); §7: lower bound holding `ℓ_j`, jendela `𝓕_j`, lima uji instans sebelum pencarian, Helly + greedy piercing untuk batch minimum, jadwal paling lambat dengan sifat lattice sebagai dasar decoder produksi, instans H5-P) ; notasi gabungan di `notasi.md` dan fixture MO-2.3 di `README.md` direktori yang sama. **Kontrak instans (MO-ADR-009):** `mealops.instance.v1`, model Pydantic di `services/mealops/py` sebagai sumber, JSON Schema di-generate ke `contracts/mealops/` (`just schema`, dijaga `--check`, diabaikan prettier); tingkat 1 = skema (Python + Go) + `check_input` (antar-field, Python); tingkat 2 tidak masuk kontrak. **Generator (MO-2.2):** `mealops.generator`, `just gen <seed>`; aliran bernama per komponen, aritmetika bulat yang menjaga segitiga, menjamin tingkat 1 + `a'_j ≤ d'_j` + uji kapasitas, nama berisi sidik parameter + manifest, golden hash; distribusi di `docs/mathematics/mealops/generator.md`. **Fixture + oracle (MO-2.3a):** `datasets/mealops/fixtures/` (H5, varian sebagai JSON Patch, H5-S, H5-P, nilai harapan Model B/D sebagai data); oracle Model A brute force di `mealops.testing`; nilai harapan hanya dari hitung tangan. **Solusi + decoder (MO-3.1):** `mealops.solution.v1` (kendaraan → trip → node, tanpa dapur, node lewat `σ(j)` ke lokasi); `mealops.decode` menghitung jadwal (§1.4, §4.4, `a_j` mentah, berangkat secepat mungkin) tanpa menilai kelayakan. **Solomon (MO-2.3b):** `mealops.solomon`, tipe sendiri (bukan v1); `c = ⌈√(S²D)⌉` dengan jarak dan jam ×`S` (bawaan 10⁴); biaya BKS float dari rute; objektif BKS `(k, D)` leksikografis, gap hanya bila `k = k*`; data di `datasets/mealops/solomon/` (`raw/` di-commit, `SHA256SUMS`). **Kolaborasi (sejak v1.22):** pengguna fokus pada matematika, Claude menulis seluruh kode. _Mode M_ (matematika berat: konsep dan penurunan dituntun → contoh soal → 3–5 soal mekanik/konseptual/pemodelan untuk pengguna, jawaban tidak diberikan sebelum dicoba, petunjuk bertahap → umpan balik per langkah → spesifikasi + nilai harapan hitung tangan → kode Claude → verifikasi), _Mode K_ (konsep singkat → kode Claude → verifikasi), _verifikasi V_ (pengguna menjalankan tes, mencocokkan dengan hitung tangan, menjawab 1–2 pertanyaan tentang kode), _Tuntun_ (setup environment, proyek, deployment: jelaskan alasan dengan bahasa sederhana, beri langkah dan file lengkap), _Mandiri_ (frontend). Untuk Harga Pangan dan DengueSim, sesi M diganti M1/M2 BMT dan hitungan tangan M2 menjadi fixture (§6.3). Satu konsep + satu tugas per pesan, bahasa sederhana; komentar kode dalam Bahasa Indonesia; status roadmap ditandai ✅/⏳; `PROGRESS.md` diperbarui dan PR di-squash merge di akhir setiap thread; pengguna yang membuat commit. **Waktu (sejak 4 Jan 2027):** ±7 jam/minggu di akhir pekan (Sabtu 09.30–12.00 + 13.30–15.30, Minggu 09.30–12.00); sampai 3 Jan 2027 slot hari kerja masih boleh dipakai. **Roadmap (v1.25):** L0 ✅ → MealOps-1 (MO-1 … MO-8 ALNS + MO-WS; target awal Apr 2027, paling lambat 18 Apr) → Harga Pangan mengikuti BMT J1 (19 Apr – 10 Okt 2027, capstone PanganWatch v1) → DengueSim mengikuti BMT J2 (22 Nov 2027 – 7 Mei 2028) → L-Final → MealOps-2 (GA, multi-trip, produksi, holding, Monte Carlo; juga di minggu cadangan BMT) → pasca-MVP. Sisipan: L1 pipeline data PIHPS + arsip TMA (21–27 Des 2026, mode T) dan mini-lab WASM MuI (ML.1 27 Feb, ML.2 13 Mar, ML.3 10 Apr 2027). Satu sub-milestone (≤ 10 jam) per thread; berikutnya MO-3.2 (feasibility checker dengan laporan pelanggaran terstruktur, mode M), lalu L1.1 (21–27 Des). AI hanya LLM (dan model pembanding di PanganWatch): mengusulkan dan menjelaskan, solver dan validator yang memutuskan.
