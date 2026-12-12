# Format materi (T04, disetujui 12 Des 2026)

Sumber keputusan: dokumen Project `claude/PROGRESS.md` (T00–T04) dan `claude/KURIKULUM-V2.md`. File ini menyalin aturan teknis untuk menulis materi.

## Modul PDF (satu PDF per materi)

- Kelas `latex/bmt.cls`; salin `templat/materi.tex` ke `materi/<KODE>/<KODE>.tex`. KODE: `P1-M1`, `Mg03-M2`, dst.
- Urutan isi: sampul (`\sampul`) → `\legenda` → `prasyarat` → `target` → bagian-bagian → `ringkasan` → `\bagianlatihan` → `\bagiankunci`.
- Penanda:
  - `catat` (biru): definisi, teorema, rumus inti, kerangka bukti. Masuk buku catatan.
  - `baca` (abu): intuisi, motivasi, contoh hitung, sambungan ke minggu lain.
  - `kerjakan` (kuning): soal kecil di tengah bacaan; dikerjakan sebelum lanjut. Jawabannya di kunci.
  - `bukti[ide]`: bukti lengkap, argumen opsional = ide bukti satu kalimat.
- Panjang 10–15 halaman termasuk latihan dan kunci. Estimasi: modul 2–2,5 jam, catatan 0,5 jam, latihan 2–2,5 jam.
- Bahasa Indonesia; desimal pakai koma (`1{,}5` di mode matematika).
- Data: data ilustrasi selalu diberi label. Data asli menyebut sumber dan tanggal.

## Latihan bertingkat (bab akhir PDF yang sama)

- 8–10 soal, `\begin{soal}{L}{menit}` dengan L = 1 mekanis, 2 konseptual, 3 bukti singkat, 4 pemodelan konteks Indonesia.
- Hitungan tangan skala kecil: 3–10 titik data, matriks 2×2 atau 3×3.
- Minimal satu soal L4 per materi; M2 minimal dua.

## Kunci

- Di akhir PDF yang sama, didahului halaman BERHENTI (`\bagiankunci`).
- Semua KERJAKAN dan semua soal latihan. Kunci menunjukkan langkah, bukan hanya angka; jebakan umum disebut.
- Setiap angka di kunci dicek ulang dengan skrip sebelum push.

## Cek Cepat

- Satu PDF per blok prasyarat (`cek-cepat/cek-cepat-P.tex`): bagian per minggu, 6 soal, 15 menit, tanpa catatan.
- Penilaian sendiri B/R/S per soal. Semua B → baca ringkas (CATAT + L2–L3). Ada R atau S → pelajari penuh.
- Hasil dilaporkan ke Claude: `P1: BBBRBB, P2: …, P3: …`.

## Video Manim

- Hanya materi bertanda 🎬 di KURIKULUM-V2. Satu konsep per video, 3–5 menit, 16:9 1080p60.
- Pustaka `video/bmt_anim` (palet sama dengan PDF versi gelap). Pilot tanpa VO: narasi berupa keterangan bawah (`self.ket`).
- Berkas `video/<vid>/<vid>.py`; nama scene berprefiks `S<n>` (urutan gabung). Satu data dipakai di semua scene.
- **Tata letak (tidak ada elemen saling menimpa):**
  - Layar dibagi tiga zona tetap: pita judul (atas 1,0), area konten, pita keterangan (bawah 0,95). Konstanta di `bmt_anim`: `KONTEN_ATAS`, `KONTEN_BAWAH`.
  - Setiap grup besar dimasukkan lewat `self.area(...)`; grafik + rumus berdampingan lewat `self.kolom_kiri(...)` / `self.kolom_kanan(...)`. Jangan memakai `to_edge`/`to_corner`/`shift` mentah untuk konten.
  - Objek lama hilang dulu sebelum objek baru muncul di tempat yang sama (pola `ganti()` mui).
  - 3D: kamera digerakkan dengan `move_camera` (bukan rotasi ambient) dan batasnya dihitung dulu dengan rumus proyeksi `ThreeDCamera`, supaya objek tetap di area konten sepanjang putaran.
  - 3D: **jangan** memakai `frame_center` atau `zoom` kamera; keduanya ikut menggeser objek `fixed_in_frame` (judul, keterangan, kotak rumus). Geser dan skalakan objek 3D-nya. Ingat `ThreeDAxes` menaruh titik (0,0,0) di tengah layar.
  - `cek_layar()` jalan setelah setiap `play()`: keluar layar, masuk pita judul/keterangan, teks menimpa teks (termasuk angka sumbu), objek 3D hasil proyeksi.
- QA: `bmt cek <vid>` (tanpa render, ±1 menit) → `bmt video <vid>` (laporan cek + draf -ql) → revisi → `bmt final <vid>`. Target: laporan cek "Layar OK" sebelum final.
