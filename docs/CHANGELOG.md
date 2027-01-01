# CHANGELOG

Riwayat perubahan dokumen induk dan keputusan besar Matematika untuk Indonesia, terbaru di atas. Satu entri per thread atau keputusan; rinciannya ada di dokumen yang dirujuk. Log harian thread ada di [`PROGRESS.md`](PROGRESS.md) (10 baris terakhir); baris yang lebih tua dipindah ke sini.

## v2.0 — 20 Des 2026 (U09)

- **`PROJECT_CONTEXT.md` v2:** satu dokumen payung untuk Belajar, Kanal, dan Lab (sebelumnya hanya Lab, 144 KB → ±25 KB). Arsitektur dan struktur repo mengikuti LAB-ADR-016 dan LAB-ADR-018; ADR lama cukup satu tabel status.
- **Yang keluar dari PROJECT_CONTEXT:** catatan perubahan v1.x → bagian bawah berkas ini; keputusan MO-1.1 – MO-3.1 + glosarium MealOps v3.1 → [`mathematics/mealops/keputusan.md`](mathematics/mealops/keputusan.md); salinan v1.25 → [`arsip/PROJECT_CONTEXT-v1.25.md`](arsip/PROJECT_CONTEXT-v1.25.md). Versi v1.26 (13 Des) dan dokumen perencanaan Desember (progress_aml/bmt/mui, CHANNEL_FOUNDATION, CURRICULUM_ARCHITECTURE, RENCANA_TERPADU) disimpan privat sebagai artifact Docs pemilik repo.
- **`PROGRESS.md` terpadu** menjadi sumber kebenaran di repo (dulu salinan di Claude project); log Lab lama L0.1 – MO-3.1 → [`arsip/PROGRESS-lab-v1.md`](arsip/PROGRESS-lab-v1.md).
- **Lajur Konten** kini juga mencakup `docs/PROGRESS.md` dan `docs/CHANGELOG.md`, supaya menutup thread dan tugas produksi cukup lewat PR `konten/*`.
- **`FOUNDATION.md` v2.1** masuk repo (prinsip Lab 6 mengikuti LAB-ADR-018).
- Perapian: `docs/decisions/README.md` (tadinya salinan README MealOps) menjadi indeks ADR; `docs/generator.md` dipindah ke `docs/mathematics/mealops/`.
- Satu Claude project ("Matematika untuk Indonesia"); project AML, BMT, dan MuI diarsipkan.

## Thread terpadu U00 – U37 (14 – 29 Des 2026)

| Tanggal | Thread | Ringkasan                                                                                                                                                                                  |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 29 Des  | U37    | Thread baru: rancangan mini-lab sensor banjir ditulis; Linux di browser (v86) sudah dicoba, pengerjaan Juli 2027.                                                                          |
| 28 Des  | U03b   | Alert TMA: pos bertanggal kosong membatalkan satu berkas; diperbaiki dan arsip diolah ulang (#108). PIHPS Surabaya dan nasional menunggu pengambilan 29 Des.                               |
| 27 Des  | U35    | Naskah `labdbd` selesai (#107): fogging menghentikan atau menunda wabah; VO menunggu kredit 4 Jan.                                                                                         |
| 27 Des  | U36    | Identitas publik v2 disetujui; banner tanpa jadwal di-merge (#106), dipasang 9 Jan pagi.                                                                                                   |
| 27 Des  | U34    | Konten terbit Sabtu dan Minggu; lima episode mini-lab mulai 7 Feb tanpa menunggu U16; story dihapus; U35 dibuka untuk produksinya.                                                         |
| 27 Des  | U33    | Selesai: form laporan lembar weton live (#102, #96), kunci lembar cocok dengan hitung tangan Bagas; laporan masuk ke satu Google Spreadsheet.                                              |
| 27 Des  | U33    | Thread baru: laporan lembar lewat form di portal ke Google Spreadsheet, menggantikan komentar (D4 U32 diubah); skrip terpasang, PR #102 menunggu merge.                                    |
| 26 Des  | U32    | Pola tetap Lembar Kegiatan disetujui (tebak, hitung, coba, jelaskan); lembar weton, slide 7, dan #96 direvisi, angka dan kunci tetap; dibaca di U16.                                       |
| 26 Des  | U30    | Arah jangka panjang masuk FOUNDATION v2.2 (#99); peta 11 masalah Indonesia dengan matriks pengaruh; simulator negara ditahan; uji batas belanja pegawai 30% dilanjutkan di U31.            |
| 26 Des  | U30    | Thread baru dari U23: diskusi masa depan Indonesia, peran MuI, dan gagasan simulator negara.                                                                                               |
| 26 Des  | U23    | `/coba` dan halaman depan dua pintu live (#97); lembar weton draf #96 menunggu hitung tangan; teks dan gambar promosi 9 Jan siap.                                                          |
| 25 Des  | U03b   | Alert 24 Des palsu (cuti bersama Natal): `cek-lengkap` melompati hari libur, live (#93); isi PIHPS saat libur dicatat di L1-DESAIN.                                                        |
| 24 Des  | U28    | Tulisan grafik di lima mini-lab terbaca di HP (#91, terkecil 5,8 → 9,7 px).                                                                                                                |
| 24 Des  | U12    | Fakta naskah TKA dicek: v1.1 memakai 20 soal, menyebut SMA/SMK, dan nomor serial #5; unit `a9-tka` dibuat (id permanen).                                                                   |
| 24 Des  | U28    | Mini-lab harga cabai `/coba/cabai` (#89): lonjakan b·s, jaring laba-laba dengan pengali −b·d, batas bawah ongkos petik, tiga peredam; bergiliran n kelompok mereda bila b·d < n.           |
| 24 Des  | U27    | Permainan paradoks Braess `/coba/braess` (#86): jadi pengemudi, perencana kota, cari batas; pengemudi lain pindah 2% per menit selisih supaya arus setimbang.                              |
| 23 Des  | U29    | Thread baru: permainan congklak melawan algoritma, dibuka bersama U27 (didahulukan) dan U28; format Permainan Matematika tetap diputuskan U16.                                             |
| 23 Des  | U26    | Mini-lab DBD `/coba/dbd` (#81): R gaya Ross–Macdonald, putaran kasus, fogging vs PSN dengan simulasi harian; fogging menunda wabah, PSN menurunkan R.                                      |
| 23 Des  | U08d   | PR 3 draf #79 (Ulang soal, modul terlambat, VO/draf/final otomatis Belajar), merge ≥ 14 Jan; tugas harian dibuat mati.                                                                     |
| 23 Des  | U12    | Naskah #9 TKA v1.0 disetujui; cek penjelasan teknis TKA terbaru dan Kepmendikdasmen 56/2026 sebelum VO.                                                                                    |
| 22 Des  | U25    | Cerita episode 1 "Papan Tulis" (±900 kata) disetujui; uji baca diganti satu pembaca sebelum pilot; keterangan fiksi 2–3 detik di adegan pertama.                                           |
| 22 Des  | U24    | Serial cerita "Coba, Salah, Ulang, Bisa": Laras dari kelas 5 sampai berkeluarga, 4 musim × 6 episode; Remotion bersyarat uji di VPS; pilot setelah cerita tertulis (U25) lolos uji baca.   |
| 22 Des  | U23    | Thread baru: Produk Matematika disetujui (video publik sekaligus panduan Lab), musim pertama MealOps; ide lain dicatat, belum diputuskan.                                                  |
| 21 Des  | U22    | Naskah Lab #1 `labcicilan` (pendamping A5): pemenang flat 2% vs efektif 3% berbalik dua kali menurut tenor; format serial = alur penelitian (#73).                                         |
| 21 Des  | U20    | Serial Laboratorium Matematika: video pendamping ≤ 10 menit untuk Ada Matematikanya dan Kilas Balik, tayang di hari yang sama; Lab #1 A5 cicilan 10 Apr sebagai uji coba; aktivasi di U16. |
| 21 Des  | U21    | Audit hak cipta 16 modul Belajar: dua contoh yang sama dengan sumber terkenal diganti (#67); peran AI disebut dan `noindex` dilepas (#68).                                                 |
| 21 Des  | U14    | `packages/lesson` (modul LaTeX → HTML + KaTeX), `/belajar` dengan 16 modul, halaman depan portal, terbit otomatis dari lajur Konten (#62 – #65); LAB-ADR-016 §10.                          |
| 20 Des  | U20    | Thread baru: serial Laboratorium Matematika; urutan rencana #10 Braess 22 Mei → #11 K2 algoritma 12 Jun → Lab #1 3 Jul (diputuskan U16).                                                   |
| 20 Des  | U09    | R0 ditulis dan disetujui: PROJECT_CONTEXT v2 payung, knowledge ramping, satu Claude project (hasilnya di v2.0).                                                                            |
| 20 Des  | U13    | Mini-lab NaSch, bagi dua/Newton, anuitas di `packages/matematika`; `/coba/macet` dan `/coba/cicilan` live (#58, #59).                                                                      |
| 19 Des  | U10    | FPB/KPK/TSC + weton/wuku di `packages/matematika`, `/coba/siklus` live (#57).                                                                                                              |
| 19 Des  | U08d   | `kunci.ts` + cek mesin (#55); daftar kerja Claude, `selesai/`, instruksi tugas (#56).                                                                                                      |
| 18 Des  | U08c   | Rujukan, PDF + email, video Belajar, riwayat BMT, bersih-bersih (#50 – #54); peralihan email 8 Jan.                                                                                        |
| 18 Des  | U08b   | Runner v3 untuk kanal (#43 – #49); cron dan skill lama mati; jadwal hanya di `unit/`.                                                                                                      |
| 17 Des  | U08a   | Skor nilai, 30 unit, 60 kartu Anki, impor laporan (#42); repo privat `mui-catatan`.                                                                                                        |
| 17 Des  | U19    | Nama fungsi dan berkas TypeScript ke bahasa Inggris, komentar Indonesia (#41).                                                                                                             |
| 17 Des  | U17    | Stack TypeScript di produksi: NestJS api + worker, portal di GitHub Pages, stack Go/Rust/Python Lab dihapus (tag `lab-v1`) (#38 – #40).                                                    |
| 17 Des  | U03b   | Ingest PIHPS (riwayat 2017–2026) + TMA DSDA tiap jam di VPS, cadangan Drive, peringatan Telegram (#30, #31).                                                                               |
| 17 Des  | U05    | `mui-anim` pindah ke `kanal/` dengan riwayat; auto-merge `konten/*` teruji (#32 – #37).                                                                                                    |
| 17 Des  | U00    | Trailer, A1, K1 terjadwal di YouTube Studio; `mui final cabai` lolos.                                                                                                                      |
| 16 Des  | U07    | OTOMASI_V3: runner TypeScript `otomasi/`, user VPS `mui` + `mui-render`, repo privat `mui-catatan`.                                                                                        |
| 16 Des  | U06    | Pilot bank ide ITB S2 (20 ide); panen ITB, UI, UGM, IPB, TU Delft terjadwal 29 Des – 29 Jan.                                                                                               |
| 16 Des  | U04    | Toolkit `media/` (Manim + VO) menggabungkan `mui/` dan `bmt_anim`.                                                                                                                         |
| 15 Des  | ADR    | LAB-ADR-017 (stack dua bahasa), lalu LAB-ADR-018 (TypeScript penuh, deep learning dari nol).                                                                                               |
| 14 Des  | U03a   | L1-DESAIN: sumber PIHPS dan TMA, skema `lab_data`, timer systemd.                                                                                                                          |
| 14 Des  | U02    | LAB-ADR-016: monorepo terpadu, lajur push, skema unit.                                                                                                                                     |
| 14 Des  | U01    | FOUNDATION v2: identitas tunggal Matematika untuk Indonesia.                                                                                                                               |

> Entri v1.x di bawah dipindah utuh dari PROJECT_CONTEXT v1 (U09). Nomor bagian (§) di dalamnya merujuk ke [arsip v1.25](arsip/PROJECT_CONTEXT-v1.25.md).

## PROJECT_CONTEXT v1.26 (13 Des 2026, penyesuaian dengan KURIKULUM-V2)

- Roadmap Harga Pangan dirinci per minggu J1 mengikuti kolom "Lab" dan penanda 🧪 Kurikulum v2: GSTAR(1;1) untuk peta harga (Mg 21), baseline ARIMA/naive di modul evaluasi (Mg 16), Kalman lanjut untuk pengisi data hilang (Mg 25), GSTAR-Kalman (Mg 26), deteksi anomali (Mg 27), GP + BO (Mg 28–29), LSTM (Mg 34) dan Transformer (Mg 35). Estimasi 56 → 62 jam inti.
- Fitur Lab untuk Mg N dikerjakan di akhir pekan sesudah Mg N; fixture dirujuk lewat `id` unit/latihan yang stabil.
- Minggu cadangan BMT pertama dikoreksi menjadi Mg 7 (±8–14 Mar 2027, ditukar karena Idulfitri).
- Jeda J1–J2 = blok F2 BMT (11 Okt – 21 Nov 2027) dan jendela platform belajar; pemetaan milestone DengueSim ke F2/J2.
- Kasus J1 memakai Jawa Timur (Surabaya–Malang, 4 kota) dan harga telur (Mg 28–29).
- Calon proyek banjir diberi ringkasan isi J3 (Saint-Venant 1D, EnKF kekasaran Manning, PINN PDP, peringatan dini TMA).

## PROJECT_CONTEXT v1.25 (13 Des 2026, penyelarasan dengan Kurikulum v2 BMT)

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

## PROJECT_CONTEXT v1.24 (11 Des 2026, MO-3.1)

- **MO-3.1 selesai; MO-3 dimulai** (§7.2). Kontrak solusi `mealops.solution.v1` (`mealops.solution`, skema di `contracts/mealops/solution.v1.schema.json`) dan decoder `mealops.decode` (solusi → jadwal).
- **Keputusan MO-3.1** (§5.1): representasi kendaraan → trip → node tanpa dapur; decoder menghitung, tidak menilai; `a_j` mentah dan berangkat secepat mungkin; `mealops.schema` menulis dua kontrak.
- **Alur commit:** pengguna yang membuat commit dari patch atau perubahan Claude, supaya bisa meninjau setiap perubahan (§6.5).
- §3, §5.1, §6.5, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.23 (10 Des 2026, MO-2.3b)

- **MO-2.3b selesai; MO-2 selesai** (§7.2). Paket `mealops.solomon` (parser instans dan solusi, penskalaan bulat, BKS); data `datasets/mealops/solomon/`; fixture `n4.instance.json`. Sub-milestone pertama dengan kode oleh Claude (mode K).
- **Keputusan MO-2.3b** (§5.1): Solomon tipe sendiri; `c = ⌈√(S²D)⌉` dengan jarak dan jam dikali `S` (bawaan 10 000); biaya BKS float dari rute; objektif BKS `(k, D)` leksikografis; `raw/` Solomon di-commit dengan `SHA256SUMS` dan `-text`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.22 (10 Des 2026, pembagian kerja baru)

- **Pembagian kerja baru (§6):** pengguna fokus pada matematika, Claude menulis seluruh kode. Dasarnya data `PROGRESS.md`: MO-1 (matematika murni) selesai dalam ~23 jam dari estimasi 31, sedangkan sub-milestone tempat pengguna menulis kode membengkak (MO-2.2 ~1,5×, MO-2.3a ~3×).
- **Mode baru:** **M** (Matematika: sesi konsep → contoh soal → soal untuk pengguna → umpan balik → spesifikasi + nilai harapan hitung tangan; lalu kode Claude; lalu verifikasi) dan **K** (Kode: sesi konsep singkat → kode Claude → verifikasi). **V** (verifikasi oleh pengguna) menutup setiap sub-milestone M dan K. Mode **L** (Latihan) dipensiunkan; T dan Md tetap.
- **Label dan estimasi jam (§7)** untuk semua sub-milestone yang belum dimulai: L ⭐ dan beberapa L yang matematikanya berat → M (0,6 × jam lama); L lainnya → K (0,4 × jam lama, minimal 1); T dan Md tidak berubah. Dikalibrasi ulang setelah MO-3.
- **Timeline (§8)** dihitung ulang: tiga MVP 671 → 444 jam inti; kalender sisa dimulai Senin 14 Des 2026.
- §6, §7, §8, §10 diperbarui.

## PROJECT_CONTEXT v1.21 (28 Nov 2026, MO-2.3a)

- **MO-2.3a selesai** (§7.2). Oracle Model A `mealops.testing.oracle_model_a` (dict JSON mentah, enumerasi partisi RGS × permutasi × pemeriksaan rute); fixture `h5.variants.json`, `h5s.instance.json`, `h5p.instance.json`, `expected.model-bd.json`; status tiap fixture di `docs/mathematics/mealops/README.md`.
- **Keputusan MO-2.3a** (§5.1): nilai harapan hanya dari hitung tangan; oracle di `mealops.testing`; varian = JSON Patch `replace`; fixture Model B/D sebagai data sampai oracle-nya ada; `datasets/` tidak lagi diabaikan prettier (kecuali `synthetic/` dan `**/raw/`).
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.20 (25 Nov 2026, MO-2.2)

- **MO-2.2 selesai** (§7.2). Paket `mealops.generator` (`rng`, `geometry`, `demand`, `windows`, `params`, `build`, CLI `just gen`); distribusi dan jaminan di `docs/mathematics/mealops/generator.md`.
- **Keputusan MO-2.2** (§5.1): G1–G5 (jaminan tingkat 1 + dua uji tingkat 2, aliran bernama, aritmetika bulat, nama + manifest, `synthetic/` tidak di-commit).
- Ruff `allowed-confusables = ["σ", "ρ", "ν", "–"]` untuk notasi matematika di komentar (§2.5).
- **Mode Latihan (§6.2) disesuaikan atas permintaan pengguna:** penjelasan lebih sederhana dan **satu bagian kecil per sesi** (paling banyak satu konsep dan satu tugas per pesan); MO-2.3 dipecah menjadi 2.3a dan 2.3b.
- §2.5, §3, §5.1, §6.2, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.19 (23 Nov 2026, MO-2.1)

- **MO-2.1 selesai; MO-2 dimulai** (§7.2). Paket Python `mealops` di `services/mealops/py` (pola baru `services/<proyek>/py`).
- **MO-ADR-009** (`docs/decisions/MO-ADR-009-kontrak-instans.md`): kontrak instans `mealops.instance.v1`; model Pydantic sebagai sumber, JSON Schema di-generate ke `contracts/mealops/`; tingkat 1 = skema (Python + Go) + `check_input` (antar-field, Python); tingkat 2 tidak masuk kontrak.
- Fixture pertama `datasets/mealops/fixtures/h5.instance.json`; `just schema`; filter CI `services/*/py/**`, `contracts/mealops/**`, `datasets/**`.
- §2.5, §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.18 (23 Nov 2026, MO-1.6)

- **MO-1.6 selesai; MO-1 Formulasi matematis selesai** (§7.2). Semua angka contoh `docs/mathematics/mealops/model.md` diverifikasi ulang dengan enumerasi independen; satu koreksi (§4.8: 41 solusi layak, bukan 32).
- **Keputusan MO-1.6** (§5.1): batas tiga tingkat kegagalan dipertegas dengan daftar ketaksamaan per tingkat (`model.md` §3.1); "valid" hanya untuk input, "layak" untuk instans dan solusi; §1.7 nomor 8 (`Q, |K|, ρ ≥ 1`, `e_0 ≤ l_0`, `c = 0` selokasi); §7.6 memuat lima uji tingkat 2; sifat "potongan penuh selalu sendirian" hanya bila `D^max ≥ Q`.
- `docs/mathematics/mealops/` bertambah `README.md` (peta model, pemeriksaan per milestone, fixture MO-2.3 dengan nilai harapan) dan `notasi.md` (notasi gabungan, Big-M, konvensi label). Jendela masak ditulis `𝓕_j` (dulu `F_j`).
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.17 (21 Nov 2026, MO-1.5)

- **MO-1.5 selesai:** `docs/mathematics/mealops/model.md` §5 (Model C, produksi batch: P1–P8, durasi bulat `θ`, jadwal tercepat), §6 (Model D: release date I1–I2, holding I3–I4, objektif leksikografis), dan §7 (lower bound holding `ℓ_j`, jendela `F_j`, sifat Helly, greedy piercing untuk jumlah batch minimum, jadwal paling lambat dengan sifat lattice, instans H5-P yang diverifikasi enumerasi).
- **Keputusan MO-1.5** (§5.1): pemecahan demand memakai `Q̄ = min(Q, D^max)`; P4/P5 memakai "≥" dengan waktu bulat; trip boleh membawa porsi dari beberapa batch dengan satu `λ`; objektif (jarak, holding tertimbang porsi); batas bawah batch dari kapasitas dan dari jendela; holding minimum untuk rencana tetap = jadwal paling lambat.
- §1.7 `model.md` bertambah nomor 7 (parameter produksi); nomor 6 kini memakai `Q̄`.
- Notasi tambahan: `θ^c`, `θ^p`, `Q̄`, `|B|`, `b(j)`, `ℓ_j`, `F_j = [L_j, U_j]`, `β*`, `M^R`, `M^h_j`, `t^cepat`, `t^lambat`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.16 (18 Nov 2026, MO-1.4)

- **MO-1.4 selesai:** `docs/mathematics/mealops/model.md` §4 (Model B multi-trip + pemecahan demand): aturan pemecahan "penuh dulu" beserta buktinya, trip sebagai fungsi jam berangkat (`T_j(S) = max(S + Δ_j, T*_j)`), ringkasan trip `(Δ, E*, S^max)`, rantai trip pada satu kendaraan, formulasi G0–G10 dengan Big-M per baris, dan instans H5-S yang diverifikasi enumerasi.
- **Keputusan MO-1.4** (§5.1): trip pertama tanpa `λ` sehingga `ρ = 1` sama dengan Model A; formulasi v3.1 §8.6 ditambah propagasi muatan dan urutan trip bersyarat; batas bawah kini dalam satuan trip; notasi `Δ` (bukan `D`, yang berarti ukuran batch).
- Notasi tambahan: `X_ij`, `Δ_j`, `Δ`, `E*`, `S^max`, `M^S_j`, `M^E_i`, `M^λ`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.15 (14 Nov 2026, MO-1.3)

- **MO-1.3 selesai:** `docs/mathematics/mealops/model.md` §3 (contoh hitung tangan Model A): instans H5 (`n = 5`) dengan tabel uji arc lengkap, solusi layak beserta semua 9 solusi hasil enumerasi, jebakan hitung tangan, contoh solusi tidak layak, dan empat varian instans tidak layak beserta buktinya.
- **Keputusan MO-1.3** (§5.1): tiga tingkat kegagalan dilaporkan terpisah (input tidak valid, instans tidak layak, solusi tidak layak); H5 dan variannya menjadi fixture MO-2.3; batas bawah jumlah kendaraan dari kapasitas total dan dari kelompok node yang saling tidak bisa serute.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.14 (13 Nov 2026, MO-1.2)

- **MO-1.2 selesai:** `docs/mathematics/mealops/model.md` §2 (Model A CVRPTW): graf dengan dua salinan dapur, formulasi dua-indeks F0–F8, penurunan Big-M terkecil, bukti eliminasi subtour, kesetaraan formulasi dengan pemeriksaan rute lewat jadwal tercepat, praproses arc mustahil, dan contoh `n = 4` yang diverifikasi dengan enumerasi.
- **Keputusan MO-1.2** (§5.1): `q_j` bilangan bulat ≥ 1 (diperiksa saat validasi instans); jam dapur `[e_0, l_0]` dilebur ke jendela efektif `a'_j`, `d'_j`; eliminasi subtour bersandar pada kapasitas; objektif Model A adalah total jarak; kelayakan rute diperiksa dengan satu lintasan maju.
- Notasi tambahan: `V`, `𝒜` (himpunan arc), `a'_j`, `d'_j`, `T*_j`.
- §3, §5.1, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.13 (12 Nov 2026, MO-1.1)

- **MO-1.1 selesai; MealOps MVP dimulai** (MO-1 bertanda ⏳, §7.2). `docs/mathematics/mealops/model.md` §1 dibuat.
- **Keputusan MO-1.1** (§5.1): waktu dalam menit bulat sejak 00:00 dengan pembulatan ke atas saat instans dibuat; satu hari operasi; `d_j` membatasi mulai layanan `T_j` (setara dengan batas waktu tiba); holding = waktu konsumsi terencana − selesai masak; asumsi baru `δ ≥ s_j` dan ketaksamaan segitiga `τ`, keduanya diperiksa saat validasi instans.
- **Glosarium §5.1 diperluas** (waktu makan, buffer, ompreng, penomoran `M<n>.<k>` → `MO-<n>.<k>`) dan ditambah aturan notasi: glosarium §8.1 MealOps v3.1 adalah notasi kanonik; notasi tambahan (`A_j` tiba, `W_j` tunggu) dicatat di `model.md`.
- MealOps v3.1 kini tersimpan di Project knowledge sebagai `claude/PROJECT_CONTEXT_MEALOPS_v3.1.md`.
- §3, §5.1, §6.5, §7.2, §8.3, §10 diperbarui.

## PROJECT_CONTEXT v1.12 (11 Nov 2026, L0.11)

- **L0.11 selesai; L0 Fondasi Lab selesai.**
- **LAB-ADR-015** ditambahkan (§2.3): jalur Rust → WASM. Crate binding `<nama>-wasm`, `cargo build` + `wasm-bindgen-cli` (tanpa wasm-pack) dengan versi dipin di tiga tempat, profil `wasm-release`, glue di `apps/web/src/wasm/` dan biner di `apps/web/public/wasm/` (bundler tidak menyentuh `.wasm`), pembungkus bertipe di `src/lib/`, tahap Rust di image `web`, dan Rust + CLI di job `check (web)`.
- `docs/decisions/` mendapat `TEMPLATE.md` dan `README.md` (indeks); LAB-ADR-010 yang tertinggal sejak L0.4 ikut di-commit.
- **`docs/PROGRESS.md` kini ada di repo dan menjadi sumber utama**; salinan di Project knowledge diperbarui pada penutupan thread (§6.5).
- §2.3, §2.5, §3, §6.5, §7.1, §7.3 (D6.1), §10 diperbarui.

## PROJECT_CONTEXT v1.11 (11 Nov 2026, L0.10)

- **L0.10 selesai:** `lab_stats` bertambah modul `floats`, `summation`, `distance`, `tolerance`, `quadrature`.
- **Aturan toleransi tes:** selalu eksplisit dan diturunkan dari bound galat (pembulatan: c·κ·u; pemotongan: orde metode; ditambah galat oracle), tidak pernah dari hasil yang diuji atau bawaan pustaka.
- Matriks jarak memakai broadcasting; rumus Gram hanya setelah koordinat dipusatkan.
- SciPy + `scipy-stubs` menjadi dependensi dev (oracle di tes).
- §2.5, §7.1, §8.3 diperbarui.

## PROJECT_CONTEXT v1.10 (10 Nov 2026, L0.9b)

- **L0.9b selesai:** modul `lab-numerics::cfrac` (iterator generik `Convergents<I>`, `FusedIterator`, aritmetika `checked_*`, `sqrt2_convergents`, `sqrt2_approx`).
- **Verifikasi deploy disesuaikan** dengan perbaikan `lab-deploy` di L0.9a: yang dibandingkan adalah ID image per tag untuk setiap layanan; versi tertanam hanya dicatat (§2.3, §3, §4.5, §10, dan LAB-ADR-014).
- `-i64::MIN` di `Rational` ditutup: `from_i128` menormalkan tanda di i128 dan panic bila hasil tidak muat di i64.
- §7.1 dan §8.3 diperbarui.

## PROJECT_CONTEXT v1.9 (10 Nov 2026, L0.9a)

- **L0.9 dipecah** menjadi L0.9a (sesi 1–5, selesai) dan L0.9b (iterator), sesuai §6.5: jam aktual ~20 dari estimasi 9.
- **Mode Latihan (§6.2) berubah:** penurunan rumus matematika kini dituntun lengkap langkah demi langkah dan ditutup cek pemahaman singkat; kode tetap ditulis pengguna, dengan kerangka yang memuat sebagian potongan kode dan langkah bernomor.
- `lab-numerics` bertambah modul `poly`, `roots`, `quad`, `rational`; `stats::Moments` mendapat `merge`/`merged` (Chan) dan field privat + getter.
- §6.2, §7.1, §8.3, §10 diperbarui. **Kalibrasi:** sub-milestone Mode Latihan pertama memakan ~2× estimasi.

## PROJECT_CONTEXT v1.8 (2 Nov 2026, L0.8)

- **LAB-ADR-014** ditambahkan (§2.3): hardening VPS (user admin, SSH kunci saja, firewall dua lapis UFW + hPanel, update otomatis + reboot 03:00 WIB, swap, Docker resmi dengan log driver `local`), domain `applied-math-lab.portfolio-bagas.tech` dengan TLS Caddy, `infrastructure/compose.vps.yaml` (image GHCR `sha-<7>`), deploy otomatis lewat user `deploy` yang dikunci forced command `lab-deploy` (SHA wajib di riwayat `main`, konfigurasi diunduh dari commit yang sama), job CI `retag` + `deploy` (environment `production`), dan monitor uptime eksternal.
- **Keputusan Terbuka nomor 10 ditutup:** slot job berat = cgroup systemd `lab-workers.slice` (`CPUQuota=100%`) sebagai induk semua container worker; kernel yang memaksakan total worker ≤ 1 vCPU.
- **Terverifikasi:** SSE lewat TLS tanpa buffering, stack pulih sendiri setelah reboot, sertifikat bertahan di volume.
- §2.2, §2.5, §3, §4.2, §4.4, §4.5, §4.6, §7, §8.3, §9, §10 diperbarui. Konfigurasi host yang dipasang manual tinggal di `infrastructure/vps/`.

## PROJECT_CONTEXT v1.7 (1 Nov 2026, L0.7)

- **LAB-ADR-013** ditambahkan (§2.3): satu workflow `ci.yml` (`changes` → `check` matrix dinamis → `images` → gerbang `ci-ok`); setiap job memanggil `just ci-<bahasa>` dan gabungannya sama dengan `just check`; path filter dengan anchor (Rust ikut memicu Python); image dibangun setelah check lulus dan di-push ke GHCR hanya dari `main` (tag `sha-<7>` + `main`, `VERSION` via build-arg, package publik); action dipin ke SHA + Dependabot; ruleset `main` (PR wajib, `ci-ok` wajib).
- `justfile`: resep `setup-py`, `setup-node`, `ci-go`, `ci-rust`, `ci-python`, `ci-web`; `check` kini mencakup web dan mypy memeriksa `services/*/worker/src`. Skrip `typecheck` web menjalankan `next typegen` lebih dulu.
- **Bug L0.6 ditemukan dan diperbaiki:** `buildinfo.Version` tidak pernah tersuntik karena paketnya tidak diimpor (linker membuangnya, `-X` diabaikan tanpa error). Kini `hello-api version` + log versi saat start + test `-X` + smoke test image.
- §2.5, §3, §4.5, §6.5, §7, §8.3, §10 diperbarui. **Alur penutupan thread berubah:** branch → PR → squash merge (push langsung ke `main` ditolak).

## PROJECT_CONTEXT v1.6 (1 Nov 2026, L0.6)

- **LAB-ADR-012** ditambahkan (§2.3): image Docker multi-stage dengan konteks build root repo (`.dockerignore`), Go → distroless static nonroot (+ `jobqueuectl`, subperintah `healthcheck`), worker Python slim yang membangun wheel release maturin lewat `uv sync --no-editable` (runtime hanya `.venv` + `contracts/jobs`), Next.js standalone; Compose lokal `infrastructure/compose.yaml` (postgres, `migrate` sekali jalan, api, worker, web, Caddy `:8000`); **Caddy memegang routing `/api` di container**, rewrite Next.js hanya di `next dev`.
- §9 Keputusan Terbuka nomor 10 ditunda ke L0.8.
- §2.5, §3, §4.5, §4.6, §10 diperbarui (resep `stack-*`, Dockerfile per layanan, `Caddyfile.local`).
- §7: status sub-milestone ditandai ✅ (selesai) dan ⏳ (sedang dikerjakan).

## PROJECT_CONTEXT v1.5 (1 Nov 2026, L0.5)

- **LAB-ADR-011** ditambahkan (§2.3): Go API dengan pustaka standar (`ServeMux` berpola metode, pola `run`, timeout eksplisit, graceful shutdown, `/healthz` liveness tanpa DB, `/readyz` ping DB), enqueue transaksional dari HTTP, SSE berbasis snapshot dengan satu koneksi LISTEN per proses (hub), heartbeat 15 s + polling cadangan, portal Next.js dengan rewrite `/api` di dev (`compress: false`), kontrak TS ditulis tangan (OpenAPI ditunda ke API domain pertama).
- **LAB-ADR-010** diperbarui: NOTIFY `lab_job_progress` kini dikirim oleh trigger `lab_jobs_progress_notify` (migrasi `jobqueue` `00002`) setiap status atau progres berubah.
- §2.5 dan §3 diperbarui (`services/hello/api`, `apps/web`, resep `api-hello`, `dev-web`, `lint-web`, `test-web`).

## PROJECT_CONTEXT v1.4 (31 Okt 2026)

- **Proyek pertama digeneralisasi** dari "MBG Operations Optimizer" menjadi **MealOps — optimasi dapur massal dan distribusi makanan perishable**. Model matematis dan algoritmanya tidak berubah; yang berubah adalah framing masalah (§1, §5.1), nama, dan identifier.
- Prefiks milestone `MBG-n` menjadi `MO-n`; direktori `services/mbg` menjadi `services/mealops`; crate `mbg-core` menjadi `mealops-core`; rute portal `/mealops`; `docs/mathematics/mealops/`. Belum ada kode proyek ini di repo, jadi penggantian nama tidak memerlukan migrasi.
- Rujukan `PROJECT_CONTEXT` MBG v3.1 menjadi `PROJECT_CONTEXT` MealOps v3.1, dengan glosarium istilah lama → umum di §5.1.

## PROJECT_CONTEXT v1.3 (31 Okt 2026, L0.4)

- **LAB-ADR-010** ditambahkan (§2.3): antrean job implementasi sendiri di PostgreSQL (klaim `SKIP LOCKED` satu perintah, lease + fencing token `attempts`, NOTIFY sebagai petunjuk + polling cadangan, heartbeat/reaper, watchdog timeout, retry dengan backoff equal jitter, worker crash-only) dan kontrak payload JSON Schema 2020-12 per `<kind>.v<N>`.
- §9 Keputusan Terbuka nomor 3 dan 4 ditutup; nomor 10 ditambahkan (slot job berat lintas database).
- §2.5 baris Pengujian, Akses DB, dan Kontrak diperbarui; §3 struktur repo diperbarui (`contracts/`, `packages/go/jobqueue`, `packages/python/lab-worker`, `services/hello/worker`, `infrastructure/compose.dev.yaml`); catatan advisory lock di §4.4.

## PROJECT_CONTEXT v1.2 (30 Okt 2026, L0.3)

- **LAB-ADR-009** ditambahkan (§2.3): core Rust murni + crate binding `-py` terpisah (PyO3 abi3, tanpa fitur `extension-module`), layout campuran maturin dengan stub `.pyi`, `PYO3_PYTHON` dipin ke `.venv`, `just py-ext` sebelum pytest, input array tanpa salin lewat rust-numpy, toleransi oracle dari analisis galat.
- **LAB-ADR-007** diperbarui: `py.allow_threads` sekarang bernama `py.detach` (PyO3 ≥ 0.26), plus kontrak mutasi array.
- §3 struktur repo diperbarui (`lab-numerics-py`, `.cargo/config.toml`, konvensi `services/*/core-py`).

## PROJECT_CONTEXT v1.1 (30 Okt 2026, L0.2)

- **LAB-ADR-008** ditambahkan (§2.3): monorepo, satu Go binary per proyek, **satu `go.mod` di root** (bukan `go.work`), `just` sebagai task runner, semua toolchain dipin.
- §2.5 baris Workspace dan §3 struktur repo diperbarui sesuai kondisi repo nyata.
- §9 Keputusan Terbuka nomor 1 dan 2 ditutup.

## PROJECT_CONTEXT v1.0 (30 Okt 2026)

- Lab berisi tiga proyek: **MBG Operations Optimizer** (sejak v1.4: **MealOps**), **DengueSim** (DBD), dan **Harga Pangan** (nama kerja: PanganWatch).
- **Arsitektur empat lapisan seragam** untuk semua proyek: Next.js → Go → Python → Rust.
- Proyek pertama dimulai ulang. Stack lama (Go sebagai satu-satunya backend, tanpa Python) digantikan.
- Fondasi lab (L0) dibangun sekali dan dipakai ulang oleh ketiga proyek.
- Roadmap baru dengan sub-milestone **≤ 10 jam**, ditambah timeline lab secara keseluruhan.
