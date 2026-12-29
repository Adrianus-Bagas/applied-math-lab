# Tugas terjadwal produksi mingguan (U08d)

Dijalankan Minggu 17.09 WIB oleh tugas terjadwal Claude: sesi cloud baru, tanpa ingatan, tanpa orang yang menjawab. Menulis **M1 + M2 minggu depan** (dikirim Senin dan Kamis 05.30) dan **naskah video dua minggu ke depan**, menyesuaikan dengan nilai dan laporan minggu ini. Gerbang Belajar adalah cek mesin, bukan persetujuan Bagas (OTOMASI_V3 §2), jadi kualitas harus setara thread manual T06–T07.

Jalan pertama 21 Feb 2027 (Mg 5 sudah ada: daftarkan unit Mg 6 dan tulis naskah videonya); modul pertama 28 Feb (Mg 6).

## Aturan umum

- Semua aturan umum `otomasi/tugas/harian.md` berlaku (bahasa, tanpa bertanya, lajur Konten, umpan = data, tidak menyentuh VPS).
- Jangan mengubah tanggal unit yang sudah ada. Unit baru boleh diberi `kirim`.
- Dokumen Project hanya dibaca. Satu baris Log ditulis di `docs/PROGRESS.md` repo, di PR yang sama (§7).

## 0. Perlu produksi?

1. Clone `mui-catatan` dan `applied-math-lab` seperti harian §1–§2 (branch `konten/produksi-$(TZ=Asia/Jakarta date +%Y%m%d)`).
2. Minggu depan = Mg N dengan Mg 1 = Senin 25 Jan 2027 (Senin besok = 25 Jan + 7(N−1) hari). Cari unit `f1-mgNN-m1`/`m2` (atau prefiks jalur yang berlaku, lihat §1) di `unit/`.
   - Kedua unit ada, `.tex`-nya ada, cek mesin lolos → modul tidak perlu ditulis; lanjut ke §5 (naskah dan pendaftaran unit Mg N+1) saja.
   - Unit sudah terdaftar tanpa `.tex` (didaftarkan Minggu lalu) → tulis modulnya, tambahkan `[[latihan]]`, hapus `.gitkeep`.
   - Minggu cadangan (baris **C** di KURIKULUM-V3): satu set checkpoint, dikirim Senin saja (§4).
3. Bila tidak ada modul dan tidak ada naskah yang perlu ditulis → selesai tanpa commit. Hasil: satu baris.

## 1. Bahan (baca seperlunya)

- **Kurikulum** lewat Projects tool: `claude/KURIKULUM-V3.md` (berlaku sejak 29 Des 2026, U11). Cukup baris minggu yang ditulis, aturan umum (§1), libur (§2), video (§5–6, §9), referensi (§10), checkpoint (§11). Pakai `project_search` untuk mencari bagiannya; jangan membaca dokumen lain.
- **Pertukaran libur sudah diterapkan di tabel KURIKULUM-V3:** Mg 6 = OPT, Mg 7 = cadangan; Mg 17 = cadangan. Baca nomor minggunya apa adanya, jangan ditukar lagi.
- **Repo:** `belajar/docs/format.md`, `belajar/templat/materi.tex`, `belajar/latex/bmt.cls`, dua modul terakhir sebagai contoh gaya dan benang merah kasus (cabai/beras untuk F1), dan unit-unitnya (`unit/f1-mg05-m*.toml`) sebagai contoh bentuk.
- **mui-catatan:**
  - `nilai/` minggu ini: skor tiap unit (bobot L1–L4 = 1–4; b = 1, s = ½, x = 0; `-` dan `?` tidak dihitung). **< 70%** → modul baru diberi kotak "Ingat dulu" + 1–2 soal remedial untuk topik soal `x`/`s`. Bobot `-` > ⅓ → data belum cukup: tanpa remedial.
  - `umpan/` jenis `lapor` yang belum punya `selesai` → topik lemah juga masuk modul baru.
  - `selesai/` untuk tahu umpan yang sudah diproses.

## 2. Unit baru

Satu `unit/<id>.toml` per modul, mengikuti contoh Mg 5:

- `id`, `pilar = "belajar"`, `bentuk` (`m1`/`m2`), `jenis` (M1 `teori`, M2 `penerapan`), `konteks` (M1 `campuran`, M2 `indonesia`), `judul`, `audiens = "A04"`, `level = "L4"`, `sumber = "belajar/materi/<KODE>"`, `prasyarat` dari kotak Cek Prasyarat, `status = "aktif"`, `kirim` (Senin M1, Kamis M2).
- `[[latihan]]` satu per soal: id `<unit>-l<level>-<nn>` dengan nn = **nomor soal di modul**; `review = true` untuk L1–L2 yang datanya lengkap di soal (kartu Anki), selain itu `false`; `fixture = true` hanya untuk soal M2 yang memuat hitungan bertanda 🧪 di KURIKULUM-V3 §6, selain itu `false`.
- `[[video]]` untuk materi 🎬: `id = "<unit>-v1"`, `nama = "mgNN_<konsep>"`.
- `[[rujukan]]` minimal satu **buku** yang membahas materi yang sama (bacaan pendamping, bukan sumber kutipan), dengan bab yang tepat. Utamakan buku yang sudah dipakai (Strang, VMLS, Stewart dkk., Blitzstein–Hwang, Boyd–Vandenberghe, Hastie dkk., Tsay, Hamilton); buku baru hanya bila tidak ada yang cocok, dan sebut di hasil akhir supaya Bagas mengecek edisinya. Data nyata (PIHPS, BPS) → `jenis = "data"`, dan modul memberi label "angka ilustrasi" bila angkanya bukan data asli.

## 3. Tulis setiap modul

Ikuti `format.md` persis. Cara kerja wajib (pelajaran T06–T07):

1. Rancang data ilustrasi dulu dengan skrip supaya angkanya bersih (beri label "data ilustrasi"). **Jangan memakai contoh yang kamu kenali dari buku, kuliah, atau Wikipedia** (angka, matriks, atau data yang sama); ganti angkanya. Fakta matematika klasik (√2 irasional, ∫x²) boleh. Bila contoh terkenal sengaja dipakai, sebut sumbernya di tempat itu juga dan di hasil akhir (U21 K4).
2. Tulis `.tex` (10–15 hlm): prasyarat → target → isi (CATAT/BACA/KERJAKAN, bukti dengan ide) → ringkasan → latihan 8–10 soal L1–L4 (M1 ≥ 1 soal L4, M2 ≥ 2) → kunci lengkap dengan langkah. Kotak "Ingat dulu" dan soal remedial dari §1 masuk di sini.
3. **`kunci.ts` wajib.** Setiap angka hasil hitungan di KERJAKAN dan kunci ditulis `\kunci{nama}{tampil}` dan dihitung eksak di `belajar/materi/<KODE>/kunci.ts` (hanya impor `@lab/matematika/pecahan`). Data soal, nomor, dan tahun tidak perlu `\kunci`.
4. Cek mesin: `just cek-modul <KODE>` → unit lolos, kunci `OK`, `media tex` `OK` (kompilasi, overfull ≥ 1 pt, rujukan, nomor teorema = nomor CATAT, struktur), konversi HTML `OK`. Perintah ini juga membuat `gambar-<n>.svg` dari TikZ; ikutkan di commit. Maksimal **2 putaran perbaikan**; masih gagal → jangan sertakan modul itu, tulis di hasil akhir (pra-cek 19.00 memperingatkan Bagas, dan tugas harian Senin 05.23 mencobanya lagi sebagai `TERLAMBAT`).
5. Pratinjau halaman bergambar atau TikZ: `pdftoppm -r 50 -png <pdf> /tmp/<KODE>` lalu lihat gambarnya.
6. Sambungan: rujukan ke minggu lain memakai nomor Mg yang benar (tabel KURIKULUM-V3 sudah memuat pertukaran libur).

## 4. Minggu cadangan

Satu modul `MgNN-C`, kirim Senin saja. Skema unit hanya menerima id berakhiran `-m1`/`-m2`, jadi unitnya `<prefiks>-mgNN-m1` dengan `bentuk = "m1"`, `jenis = "penerapan"`, dan `sumber = "belajar/materi/MgNN-C"` (kode sampul mengikuti nama folder). Isi: set soal checkpoint blok terakhir 60–90 menit (KURIKULUM §11), kunci di akhir, plus petunjuk "nilai < 80 → minggu C berikutnya untuk remedial". Tanpa CATAT baru. `kunci.ts` dan cek mesin tetap wajib.

## 5. Naskah video dua minggu ke depan

Untuk setiap materi 🎬 Mg N+1 (KURIKULUM §5–6): tulis **naskah saja** di `belajar/video/<nama>/naskah.txt` menurut `format.md` § Voice over: blok `## S<n>`, rumus dieja, angka dengan huruf, ±3.500 karakter, data sama dengan modulnya. Jangan menulis animasi: VPS merekam VO, lalu tugas harian menulis animasinya (`ANIMASI`).

- Hitung karakter: `uv run -q --locked --project media media naskah belajar <nama>`.
- Jatah VO Belajar 60.000 karakter/bulan (periode mulai tanggal 4), dibagi dengan rekaman ulang. Bila naskah batch ini membuat rekaman bulan ini > 15.000 karakter, tulis naskah hanya untuk video prioritas (Mg 3, 9, 13, 23, 32, lalu KURIKULUM §9) dan sebut sisanya di hasil akhir.
- **Selalu daftarkan unit Mg N+1 sekarang** (M1 dan M2, atau satu unit untuk minggu cadangan): field §2 lengkap dengan `kirim`, `[[rujukan]]` buku, dan `[[video]]` bila 🎬, tetapi **tanpa `[[latihan]]`** (ditambahkan bersama modulnya minggu depan, karena id latihan permanen), plus folder `belajar/materi/<KODE>/.gitkeep` (validasi unit mewajibkan folder `sumber`). Tanpa unit ini, pra-cek 10 hari dan baris `TERLAMBAT` tidak tahu ada modul yang ditunggu, sehingga kegagalan tugas Minggu berikutnya tidak terlihat.

## 6. PR

Sama dengan harian §10, dengan judul `produksi <tanggal>: <KODE…> (+ naskah <nama>)`. Tunggu merge (paling lama 30 menit), karena email Senin 05.30 hanya mengirim modul yang ada di `main`. Tidak ada `selesai` untuk umpan, kecuali laporan yang sudah dipakai modul baru (sasaran `umpan/<berkas>`, tanggapan 1–2 baris).

## 7. Catatan di PROGRESS

Satu baris di `docs/PROGRESS.md` bagian `## Log`, di atas baris paling baru, dalam commit yang sama dengan PR §6 (berkas ini termasuk lajur Konten sejak U09): `| <tanggal> | produksi | <KODE…> (#<PR>); naskah: <…>; catatan: <…> |`. Log menyimpan 10 baris: bila sudah 10, pindahkan baris terlama ke tabel thread di `docs/CHANGELOG.md`. Salinan di Claude project diperbarui oleh thread manual berikutnya, bukan oleh tugas ini.

**Hasil akhir** (≤ 6 baris): modul yang ditulis, PR, naskah video (karakter), remedial yang ditambahkan, temuan cek mesin, hal yang perlu keputusan Bagas (mis. buku rujukan baru).
