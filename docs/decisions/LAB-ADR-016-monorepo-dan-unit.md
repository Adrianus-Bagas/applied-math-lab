# LAB-ADR-016: Monorepo terpadu, lajur push, dan skema unit

- **Status:** Diterima (U02, 2026-12-14); disesuaikan di U05 (§7)
- **Konteks:** FOUNDATION v2 §5 (unit sebagai satuan bersama) dan §7 (jenis unit, asal konteks); `PROJECT_CONTEXT` §2–§3; LAB-ADR-008, 013, 014. Repo yang dilebur ke `applied-math-lab` (publik): `belajar-matematika-terapan` (`materi/`, `video/`, `tools/`, `pipeline/`, `umpan/`, `latex/`, `templat/`, `cek-cepat/`) dan `mui-anim` (`episodes/`, `mui/`, `tools/`, `pipeline/`, `sfx/`).
- **Menggantikan:** pola `id` latihan di KURIKULUM-V2 §1 revisi 5.

## 1. Struktur repo

```text
applied-math-lab/
├── unit/<id>.toml        # registri unit terpusat: satu file = satu unit (§5)
├── belajar/              # isi repo BMT, dipindah apa adanya (filter-repo --to-subdirectory-filter)
├── kanal/                # isi mui-anim, dipindah apa adanya (kecuali sfx/, §7)
├── media/                # toolkit animasi + VO bersama (U04): proyek uv sendiri, lockfile sendiri
├── otomasi/              # runner VPS, skill Hermes, tugas terjadwal (U07–U08)
└── apps/ services/ packages/ contracts/ datasets/ infrastructure/ docs/   # Lab (LAB-ADR-008)
```

- **Metadata terpusat**, bukan di samping konten. Folder konten lama tidak diganti nama (`belajar/materi/Mg03-M1`, `kanal/episodes/cabai`), sehingga perintah `bmt` dan `mui` tetap jalan; field `sumber` menunjuk foldernya. Unit Lab (fitur, mini-lab) tidak butuh folder konten sendiri.
- **`media/` di luar uv workspace Lab**: Manim, LaTeX, dan ffmpeg berat; mypy strict Lab tidak dipaksakan pada kode animasi; `uv.lock` Lab tetap ramping. Lint ringan (ruff) + tes sendiri.
- **Penataan bertahap:** migrasi memindahkan isi apa adanya; tooling lama (`tools/`, `pipeline/` tiap repo) dilebur ke `media/` (U04) dan `otomasi/` (U07–U08).

## 2. Lajur push

| Lajur         | Path                                                                                                                         | Alur                                                                                | Pelaku                                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Kode**      | `apps/`, `services/`, `packages/`, `contracts/`, `datasets/`, `infrastructure/`, `media/`, `otomasi/`, `.github/`, file root | branch → PR → `ci-ok` → squash merge (LAB-ADR-013)                                  | Commit oleh Bagas (`PROJECT_CONTEXT` §6.5)          |
| **Konten**    | `unit/`, `belajar/`, `kanal/` kecuali runner (`pipeline/`, `tools/`, `*.sh`); `kanal/tools/postingan.py` termasuk konten     | branch `konten/*` → PR → merge otomatis setelah `ci-ok`                             | Claude, atas nama Bagas                             |
| **Hasil VPS** | `cues.json` dan keluaran mesin lain                                                                                          | push ke branch `vps/hasil`; Claude memasukkannya ke `main` bersama commit kontennya | Deploy key VPS (hanya bisa ke branch selain `main`) |

- **Penjaga lajur:** job `changes` menolak PR `konten/*` yang keluar dari lajur Konten. Workflow `jaga-lajur` pada setiap push ke `main` gagal dan membuka issue bila ada commit tanpa PR. Ruleset `main` tanpa aktor bypass.
- **Deploy hanya dari PR:** job `deploy` (LAB-ADR-014) diberi syarat tambahan: commit `main` harus terkait PR yang di-merge (API `GET /commits/{sha}/pulls`).
- **Alasan VPS tidak menulis ke `main`:** Hermes di VPS menerima perintah dari Telegram. Akses tulis ke `main` repo publik yang terhubung pipeline deploy membuat satu injeksi perintah cukup untuk menjalankan kode di produksi.
- **Branch `vps/hasil`:** izin bawaan `GITHUB_TOKEN` repo = read; environment `production` tetap dibatasi ke `main`, sehingga workflow yang terpicu dari branch ini tidak menyentuh secret produksi.
- **Pembekuan:** sampai U05 (mui) dan U08 (BMT) selesai, repo lama tetap memakai alur lamanya.

## 3. Filter CI dan deploy

- Path lajur Konten masuk daftar "tidak memicu" di job `changes`: tidak ada build image, tidak ada deploy.
- Pemeriksaan baru **`ci-konten`** (ringan, tanpa TeX/Manim): validasi `unit/*.toml` (§5.3), bagian dari `ci-ok`.
- PDF dan video tetap dirender di VPS (`bmt`, `mui`).
- Perubahan `unit/` dan `belajar/materi/` memicu build portal (§10).

## 4. Data pribadi dan riwayat

- **Tidak masuk repo publik:** `umpan/` (catatan dan laporan belajar), nilai `bmt nilai`, status episode, isi `.env`. Disimpan sebagai state VPS + salinan Drive. Pemindahan `umpan/` BMT dikerjakan di U08.
- **Sebelum filter-repo** (U05, U08): pindai seluruh riwayat repo dengan `gitleaks` dan cari berkas `umpan/` lama; temuan dihapus dari riwayat (`git filter-repo --path ... --invert-paths`) sebelum digabung, karena riwayat ikut menjadi publik.
- **Hak cipta:** modul BMT ikut publik saat U08. Bagian Rujukan dipasang sebelum U08; audit hak cipta platform tetap berlaku sebelum platform dibuka.

## 5. Skema unit

### 5.1 Definisi

**Unit** = satu hal yang punya URL: materi (M1, M2), episode, Shorts, Kilas Balik, fitur Lab, mini-lab. **Anak unit** (video, latihan, fixture) punya `id` stabil sendiri tetapi tidak berdiri sebagai unit.

### 5.2 Berkas `unit/<id>.toml`

```toml
id = "f1-mg03-m1"            # = nama berkas
pilar = "belajar"            # belajar | kanal | lab
bentuk = "m1"                # m1 | m2 | episode | shorts | kilas-balik | fitur | mini-lab
jenis = "teori"              # penerapan | teori   (teori = teori, sejarah, tokoh, apresiasi; FOUNDATION §7)
konteks = "luar"             # indonesia | luar | campuran
judul = "Proyeksi ortogonal"
audiens = "A04"              # satu segmen, FOUNDATION §8
level = "L4"                 # satu level, FOUNDATION §8
sumber = "belajar/materi/Mg03-M1"   # folder konten; kosong untuk unit tanpa folder
prasyarat = ["f1-mg02-m1", "p2-m2"]
terkait = ["a2-cabai"]       # rujukan lintas pilar (episode, fitur, mini-lab)
menggantikan = []            # id lama bila unit ini hasil pecah/gabung
status = "aktif"             # aktif | pensiun

[[video]]
id = "f1-mg03-m1-v1"
nama = "mg03_proyeksi"       # nama video di pipeline

[[latihan]]
id = "f1-mg03-m1-l1-01"
level = "L1"
review = true                # masuk dek Anki
fixture = false              # true = 🧪 (M2 → nilai harapan tes AML)

[[rujukan]]
judul = "..."
penulis = "..."
```

Field opsional per bentuk: `tayang` (tanggal, kanal), `kirim` (tanggal, belajar), `tautan` (Lab: rute portal). Bahasa tidak menjadi field: semua unit berbahasa Indonesia.

### 5.3 Aturan `id` dan validasi (`ci-konten`)

1. **Pola:** `^[a-z0-9]+(-[a-z0-9]+)*$`; nama berkas = `id`.
2. **Awalan per pilar:**
   - Belajar: `p1-m1`, `f1-mg03-m1`, `j1-mg23-m2` (pola KURIKULUM-V2; kode lama `Mg03-M1` hanya dipakai di `sumber`).
   - Kanal: kode playlist + slug: `a1-dbd`, `a2-cabai`, `k1-snow`, `k6-weton`; trailer `t0-trailer`.
   - Lab: `lab-<proyek>` untuk produk (`lab-mealops`); `lab-<kode tanpa titik>-<slug>` untuk fitur dan mini-lab (`lab-ml1-siklus`, `lab-p21-gstar`).
3. **Anak unit:** `<id unit>-v<n>` (video), `<id unit>-l<level>-<nn>` (latihan). Awalan `id` unit mencegah bentrok M1 dan M2 di minggu yang sama.
4. **Stabil selamanya:** `id` unit dan anak tidak pernah diganti nama atau dihapus. Berkas unit tidak boleh dihapus; unit yang dipensiunkan diberi `status = "pensiun"`. Pecah/gabung → unit baru dengan `menggantikan`. CI membandingkan dengan `main` sebelumnya: `id` unit atau anak yang hilang = gagal.
5. **Konteks:** `jenis = "penerapan"` ⇒ `konteks ≠ "luar"`.
6. **Rujukan internal:** setiap `prasyarat`, `terkait`, `menggantikan` menunjuk `id` yang ada; `id` unik di seluruh repo (termasuk anak).
7. **Nilai enum** `pilar`, `bentuk`, `jenis`, `konteks`, `status`, `audiens` (A01–A07), `level` (L0–L5) diperiksa.

Struktur diperiksa dengan `contracts/unit/unit.v1.schema.json`; aturan antarberkas di `packages/unit` (§7).

### 5.4 Fixture 🧪

Latihan `fixture = true` → berkas di `datasets/<proyek>/fixtures/` (pola MealOps) yang mencatat `unit` dan `latihan` asalnya. Berkas fixture masuk lajur Kode (dipakai tes Lab) dan baru di-commit setelah hitungan tangan cocok dengan kunci (`bmt nilai` = `b`). Format rinci ditetapkan di U07.

## 6. Konsekuensi dan tindak lanjut

- **U07–U08:** `otomasi/`, `umpan/` keluar repo, unit BMT P1–Mg 5 dengan `id` latihan baru, Rujukan sebelum publik, format fixture.
- **U14:** portal membaca `unit/` untuk `/belajar/<id>`.
- **Risiko:** PR `konten/*` masuk tanpa ditinjau, dan `episodes/<ep>/<ep>.py` dijalankan Manim di VPS sebagai user `mui`. Batasnya: hanya sesi Claude dan Bagas yang punya akses tulis, user `mui` tanpa sudo, dan QA draf sebelum final.

## 7. Penyesuaian U05 (2026-12-16)

1. **Validator TypeScript, bukan Python:** paket `@lab/unit` (`packages/unit`). LAB-ADR-018 membatasi Python ke `media/`, dan portal (U14) memakai pembaca yang sama.
2. **`kanal/sfx/` tidak ikut pindah** dan dihapus dari riwayat: efek suara ElevenLabs tidak boleh dibagikan sebagai berkas lepas. Salinannya di VPS dan Drive.
3. **Merge commit sekali untuk PR riwayat** (`kanal/`), karena squash akan melebur seluruh riwayatnya. PR lain tetap squash.
4. **Lint Lab tidak menyentuh konten:** ruff dan Prettier mengecualikan `kanal/` dan `belajar/`.
5. **Notifikasi lewat issue.** Email kegagalan GitHub mudah terlewat dan hanya sampai ke pelaku push, jadi kegagalan di `main` membuka issue yang menyebut pemilik repo.
6. **`tayang` unit kanal harus sama dengan `kanal/docs/jadwal.yaml`** sampai U07 menetapkan satu sumber jadwal.
7. **Shorts** adalah unit `<id episode>-shorts`; `nama` videonya `<episode>/<KelasManim>`.
8. **Tanpa bypass ruleset.** Rencana awal memberi GitHub App Claude hak push langsung ke `main`. Push dari sesi Claude ternyata tercatat atas nama pemilik repo, bukan App, sehingga bypass-nya harus diberikan ke pemilik repo dan berlaku untuk semua push. Lajur Konten diganti menjadi PR dengan merge otomatis; `id` unit kini diperiksa sebelum masuk `main`.

## 8. Penyesuaian U07–U08a (2026-12-17)

1. **Data pribadi** (umpan, nilai, keputusan, catatan terkirim) disimpan di repo privat `mui-catatan`, bukan hanya VPS + Drive, supaya tugas Claude di cloud bisa membacanya. Bentuknya: `otomasi/README.md`.
2. **Field jadwal opsional di unit:** `posting` (jawaban refleksi), `tenggat` (produksi), `catatan` (satu baris, ikut publik). Menuju satu sumber jadwal: `kanal/docs/jadwal.yaml` dihapus di U08b saat runner kanal beralih. Sampai saat itu `ci-konten` menolak unit kanal aktif yang jadwalnya berbeda dengan berkas itu (menggantikan §7 no. 6). **Sudah dihapus di U08b (17 Des 2026)** beserta pemeriksaan ini; tanggal hanya ada di `unit/<id>.toml`, dan runner kanal pindah dari `kanal/pipeline/` ke `otomasi/`.
3. **Unit belajar boleh mendahului modulnya.** Folder `sumber` pilar belajar baru diperiksa setelah `belajar/` ada di repo (U08c).
4. **Nomor latihan** (`nn` di `<id unit>-l<level>-<nn>`) = nomor soal di modul, bukan urutan per level, supaya id bisa dibaca langsung dari PDF.

## 9. Penyesuaian U09 (2026-12-20)

1. **`docs/PROGRESS.md` dan `docs/CHANGELOG.md` masuk lajur Konten** (`POLA_KONTEN` di `jaga-lajur.sh`, pengecualian di filter `lajur` `ci.yml`). Repo menjadi sumber kebenaran PROGRESS, jadi menutup thread dan tugas produksi cukup lewat PR `konten/*` tanpa laptop. Dokumen lain di `docs/` tetap lajur Kode.
2. **Pelaku lajur Kode:** Claude menyiapkan branch dan PR; Bagas meninjau dan merge (menggantikan "commit oleh Bagas" di §2).

## 10. Halaman Belajar (U14, 2026-12-21)

1. **`/belajar/<id>` memuat isi modul penuh**, bukan metadata + tautan PDF. `packages/lesson` mengubah subset `bmt.cls` menjadi HTML + KaTeX saat build. LaTeX di luar subset adalah galat, supaya isi tidak hilang diam-diam. Pandoc tidak dipakai: kotak `bmt.cls` tetap harus ditangani sendiri dan alatnya bukan TypeScript.
2. **Hanya unit `pilar = "belajar"` yang aktif** dan modulnya sudah ditulis. Modul yang belum dikirim ikut tampil dengan tanggalnya, karena sumbernya sudah publik di repo.
3. **TikZ di-commit sebagai `gambar-<n>.svg`** bersidik sumbernya; CI dan `pages` tidak butuh TeX.
4. **Pemicu `pages`:** `unit/**`, `belajar/materi/**`, `contracts/unit/**`, `packages/lesson/**`, `packages/unit/**`. `ci-konten` menjalankan konversi yang sama sebelum merge otomatis; build yang tetap gagal di `main` membuka issue dan situs lama tetap tayang.
5. **Akibatnya isi lajur Konten tayang tanpa ditinjau.** Batasnya: teks di-escape, HTML mentah dan skrip dari modul tidak mungkin lolos, SVG diperiksa dan hanya dipasang lewat `<img>`, tautan Rujukan hanya `https`, video hanya YouTube.
6. **Boleh diindeks dan ditautkan dari Kanal** sejak audit hak cipta (§4) selesai di U21 (2026-12-21). Sebelumnya semua halaman Belajar `noindex`. Kalimat Rujukan yang menyebut peran AI sama di PDF dan halaman web (`REFERENCE_NOTE`).
7. **Prasyarat** tidak boleh melingkar (`packages/unit`). Halaman menampilkan prasyarat langsung saja (reduksi transitif); data di unit tidak diubah.
8. **Video prasyarat P1–P3 tidak dibuat.** Baru jadi setelah materinya selesai dipelajari; dibuka lagi per topik bila nilainya lemah. `[[video]]` punya field opsional `tautan` untuk pemutar di halaman.

## 11. Nilai dan catatan lewat portal (U63, 2027-01-01)

1. **Nilai diisi di `/belajar/<id>`**, bukan lagi lewat Telegram. Alurnya: perangkat → `apps/api` (`study_entries`) → `otomasi` → `mui-catatan`. Sumber kebenarannya tetap `mui-catatan` (§4); tabel API adalah tempat singgah yang juga mengisi perangkat lain.
2. **Perangkat menyimpan dulu, baru mengirim.** Setiap isian membawa UUID buatan perangkat, sehingga kiriman ulang aman. Nilai terakhir ditentukan waktu pengisian, bukan waktu tiba.
3. **Satu kode pribadi, tanpa akun.** Hanya ada satu pemakai. Kode dikirim sebagai `Authorization: Bearer` dan disimpan di `localStorage` perangkatnya. Portal tidak memuat skrip pihak ketiga, dan modul tidak bisa memuat HTML mentah (§10 no. 5).
4. **API tidak memegang token GitHub.** VPS yang mengambil dari API, jadi proses yang terbuka ke internet tidak bisa menulis ke repo.
