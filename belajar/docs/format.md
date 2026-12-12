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
- Pustaka `video/bmt_anim` (palet sama dengan PDF versi gelap). Sejak T05b semua video **ber-VO** (suara ElevenLabs sama dengan kanal MUI); keterangan bawah (`self.ket`) hanya kata kunci. Mode lama tanpa VO masih jalan untuk scene yang tidak memanggil `self.mulai()`.
- Berkas `video/<vid>/<vid>.py`; nama scene berprefiks `S<n>` (urutan gabung). Satu data dipakai di semua scene.
- **Tata letak (tidak ada elemen saling menimpa):**
  - Layar dibagi tiga zona tetap: pita judul (atas 1,0), area konten, pita keterangan (bawah 0,95). Konstanta di `bmt_anim`: `KONTEN_ATAS`, `KONTEN_BAWAH`.
  - Setiap grup besar dimasukkan lewat `self.area(...)`; grafik + rumus berdampingan lewat `self.kolom_kiri(...)` / `self.kolom_kanan(...)`. Jangan memakai `to_edge`/`to_corner`/`shift` mentah untuk konten.
  - Objek lama hilang dulu sebelum objek baru muncul di tempat yang sama (pola `ganti()` mui).
  - 3D: kamera digerakkan dengan `move_camera` (bukan rotasi ambient) dan batasnya dihitung dulu dengan rumus proyeksi `ThreeDCamera`, supaya objek tetap di area konten sepanjang putaran.
  - 3D: **jangan** memakai `frame_center` atau `zoom` kamera; keduanya ikut menggeser objek `fixed_in_frame` (judul, keterangan, kotak rumus). Geser dan skalakan objek 3D-nya. Ingat `ThreeDAxes` menaruh titik (0,0,0) di tengah layar.
  - `cek_layar()` jalan setelah setiap `play()`: keluar layar, masuk pita judul/keterangan, teks menimpa teks (termasuk angka sumbu), objek 3D hasil proyeksi.
- QA: `bmt cek <vid>` (tanpa render, ±1 menit) → `bmt video <vid>` (laporan cek + draf -ql) → revisi → `qa = true` di `docs/jadwal.toml` (final otomatis H-1) atau `bmt final <vid>`. Target: "Timing OK" dan "Layar OK" sebelum final.

### Voice over (T05b)

Urutan: **naskah → `bmt vo` → dengar → animasi → `bmt video` → QA → final.** Animasi ditulis setelah VO, karena waktunya mengikuti suara.

- **Naskah** `video/<vid>/naskah.txt`: blok `## S1`, `## S2`, … sesuai prefiks kelas scene (`S3Bidang` = `## S3`). Baris berawalan `#` = komentar. Teks = persis yang diucapkan.
  - Satu kalimat = satu ketukan animasi (`self.ke(i)`); kalimat diakhiri `.`, `?`, atau `!`. Jangan memakai titik di tengah kalimat (singkatan, desimal).
  - Jeda: bawaan 0,3 dtk, kalimat tanya 0,6, kalimat terakhir 1,0. Jeda khusus: `[+0.8]` setelah kalimat (mis. sebelum rumus penting atau setelah pertanyaan "coba tebak").
  - **Rumus dieja**, angka ditulis dengan huruf: "a transpos a, x topi, sama dengan a transpos b"; "b sama dengan satu, dua, dua"; "dua pertiga"; "nol koma lima". Vektor/matriks diucapkan dengan nama huruf ("vektor b", "matriks A"). Simbol yang tidak lazim diberi nama sekali ("x topi, yaitu taksiran terbaik").
  - Tempo belajar: kalimat pendek, satu gagasan per kalimat, ±130 kata/menit. Target ±3.500 karakter per video 4 menit. VO menjelaskan "kenapa"; definisi formal lengkap tetap di PDF.
- **Rekam**: `bmt vo <vid>` (scene yang belum direkam) atau `bmt vo <vid> S<n>` (ulang satu scene, kredit terpakai lagi). Audio per scene dikirim ke Telegram; `video/<vid>/cues.json` di-push otomatis oleh VPS. Uji dulu satu scene untuk video baru (pelafalan istilah).
- **Animasi mode VO**: baris pertama `construct()` = `self.mulai()`; `self.ke(i)` menunggu kalimat ke-i; `self.ket("kata kunci")` 2–6 kata tanpa tahan; `self.tutup()` menunggu akhir VO. **Selalu beri `run_time=`** pada `self.play()` agar `tools/cek_timing.py` menghitung tepat. Animasi untuk kalimat i dimulai setelah `self.ke(i)` dan harus selesai sebelum kalimat i+1 ("ruang tersempit" ≥ 0).
- **Cek sebelum push** (Claude, di cloud, tanpa Manim): `python3 tools/cek_timing.py <vid>` → "Timing OK".
- Berkas audio (`vo/<vid>/`) hanya di Drive `gdrive:BMT/vo/<vid>/` (tidak di git). Render draf/final mengambilnya otomatis; final menolak scene tanpa audio dan menyamakan kenyaringan (−14 LUFS).
