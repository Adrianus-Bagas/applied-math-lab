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

- **Halaman web (U14).** Modul juga dikonversi menjadi HTML untuk portal oleh `packages/lesson`, jadi hanya LaTeX yang sudah dipakai modul lain yang boleh ada di luar rumus: kotak `bmt.cls`, `\section`, `\subsection`, `itemize`, `enumerate` (label `(\alph*)`, `(\roman*)`, `(\arabic*)`, `\textbf{\arabic*.}`), `tabular` booktabs, `center`, `tikzpicture`, `\textbf`, `\emph`, `\textit`, `\texttt`, `\small`, `\ref` ke soal. Perintah lain ditolak dengan nomor barisnya; bila memang perlu, tambahkan ke `packages/lesson` lewat lajur Kode.
- **Gambar TikZ** menjadi `gambar-<n>.svg` di folder modul lewat `just gambar-modul <KODE>` (sudah termasuk di `just cek-modul`). SVG ikut di-commit; CI menolak SVG yang tidak cocok dengan TikZ-nya.
- **Jawaban** harus berjudul persis `KERJAKAN <n>` atau `Soal \ref{soal:<n>}`, satu untuk tiap KERJAKAN dan soal, supaya bisa dipasang di bawah soalnya.

## Latihan bertingkat (bab akhir PDF yang sama)

- 8–10 soal, `\begin{soal}{L}{menit}` dengan L = 1 mekanis, 2 konseptual, 3 bukti singkat, 4 pemodelan konteks Indonesia.
- Hitungan tangan skala kecil: 3–10 titik data, matriks 2×2 atau 3×3.
- Minimal satu soal L4 per materi; M2 minimal dua.

## Kunci

- Di akhir PDF yang sama, didahului halaman BERHENTI (`\bagiankunci`).
- Semua KERJAKAN dan semua soal latihan. Kunci menunjukkan langkah, bukan hanya angka; jebakan umum disebut.
- Setiap angka di kunci dicek ulang dengan skrip sebelum push.
- **Mulai materi yang dikirim 1 Mar 2027 (Mg 6), wajib `kunci.ts`** (U08d). Angka hasil hitungan di KERJAKAN dan kunci ditulis lewat `\kunci{nama}{tampil}`. `bmt.cls` hanya mencetak `tampil`. `materi/<KODE>/kunci.ts` menghitung nilainya secara eksak dan mengekspor teks yang sama:

  ```ts
  import { decimal, mean, q } from "@lab/matematika/pecahan";

  const y = [50, 60, 72].map((v) => q(v));
  export default {
    rerata: decimal(mean(y), 2), // \kunci{rerata}{60{,}67}
  };
  ```

  - Satu-satunya impor yang boleh: `@lab/matematika/pecahan` (`q`, `sum`, `mean`, `roundTo`, dan format `decimal`, `integer`, `percent`, `frac`). Fungsi lain `@lab/matematika` dilarang, supaya fixture tidak menguji kode dengan dirinya sendiri.
  - Desimal ditulis sebagai teks (`q("12.5")`), tidak sebagai `number` pecahan. Pembulatan setengah menjauhi nol; pemisah ribuan bawaan `.` (`integer(q(12500))` → `12.500`).
  - Cek: `node otomasi/dist/main.js kunci <KODE>` → setiap `\kunci` sama persis dengan `kunci.ts`, setiap kunci dipakai minimal sekali. CI menjalankannya untuk semua modul. Tidak pernah dijalankan di VPS.
  - Angka yang bukan hasil hitungan (data soal, nomor, tahun) tidak perlu `\kunci`.

## Cek Cepat

- **Tidak dipakai lagi** (keputusan user 13 Des 2026): minggu prasyarat P1–P3 langsung dipelajari penuh.
- `cek-cepat/cek-cepat-P.tex` disimpan sebagai arsip; jangan dijadwalkan dan jangan dirujuk dari materi baru.

## Video Manim

- Hanya materi bertanda 🎬 di KURIKULUM-V2. Satu konsep per video, 3–5 menit, 16:9 1080p60.
- Pustaka `bmt_anim` (shim di `media/src/bmt_anim` → `media.animasi.belajar`; palet sama dengan PDF versi gelap). Sejak T05b semua video **ber-VO** (suara ElevenLabs sama dengan kanal MUI); keterangan bawah (`self.ket`) hanya kata kunci. Mode lama tanpa VO masih jalan untuk scene yang tidak memanggil `self.mulai()`.
- Berkas `video/<vid>/<vid>.py`; nama scene berprefiks `S<n>` (urutan gabung). Satu data dipakai di semua scene.
- **Tata letak (tidak ada elemen saling menimpa):**
  - Layar dibagi tiga zona tetap: pita judul (atas 1,0), area konten, pita keterangan (bawah 0,95). Konstanta di `bmt_anim`: `KONTEN_ATAS`, `KONTEN_BAWAH`.
  - Setiap grup besar dimasukkan lewat `self.area(...)`; grafik + rumus berdampingan lewat `self.kolom_kiri(...)` / `self.kolom_kanan(...)`. Jangan memakai `to_edge`/`to_corner`/`shift` mentah untuk konten.
  - Objek lama hilang dulu sebelum objek baru muncul di tempat yang sama (pola `ganti()` mui).
  - 3D: kamera digerakkan dengan `move_camera` (bukan rotasi ambient) dan batasnya dihitung dulu dengan rumus proyeksi `ThreeDCamera`, supaya objek tetap di area konten sepanjang putaran.
  - 3D: **jangan** memakai `frame_center` atau `zoom` kamera; keduanya ikut menggeser objek `fixed_in_frame` (judul, keterangan, kotak rumus). Geser dan skalakan objek 3D-nya. Ingat `ThreeDAxes` menaruh titik (0,0,0) di tengah layar.
  - `cek_layar()` jalan setelah setiap `play()`: keluar layar, masuk pita judul/keterangan, teks menimpa teks (termasuk angka sumbu), objek 3D hasil proyeksi.
- QA: `mui draf <vid>` (laporan cek timing + layar, lalu draf -ql) → revisi → `mui final <vid>` (= lolos QA; render 23.07 WIB, hasil ke Drive BMT `video/`, tautannya masuk email). Target: "Timing OK" dan "Layar OK" sebelum final.

### Voice over (T05b)

Urutan: **naskah → `mui vo` → dengar → animasi → `mui draf` → QA → `mui final`.** Animasi ditulis setelah VO, karena waktunya mengikuti suara.

- **Naskah** `video/<vid>/naskah.txt`: blok `## S1`, `## S2`, … sesuai prefiks kelas scene (`S3Bidang` = `## S3`). Baris berawalan `#` = komentar. Teks = persis yang diucapkan.
  - Satu kalimat = satu ketukan animasi (`self.ke(i)`); kalimat diakhiri `.`, `?`, atau `!`. Jangan memakai titik di tengah kalimat (singkatan, desimal).
  - Jeda: bawaan 0,3 dtk, kalimat tanya 0,6, kalimat terakhir 1,0. Jeda khusus: `[+0.8]` setelah kalimat (mis. sebelum rumus penting atau setelah pertanyaan "coba tebak").
  - **Rumus dieja**, angka ditulis dengan huruf: "a transpos a, x topi, sama dengan a transpos b"; "b sama dengan satu, lima, tiga"; "dua pertiga"; "nol koma lima". Vektor/matriks diucapkan dengan nama huruf ("vektor b", "matriks A"). Simbol yang tidak lazim diberi nama sekali ("x topi, yaitu taksiran terbaik").
  - Tempo belajar: kalimat pendek, satu gagasan per kalimat, ±130 kata/menit. Target ±3.500 karakter per video 4 menit. VO menjelaskan "kenapa"; definisi formal lengkap tetap di PDF.
- **Rekam**: `mui vo <vid>` (scene yang naskahnya belum direkam) atau `mui vo <vid> S<n>` (ulang satu scene, kredit terpakai lagi). Audio per scene dikirim ke Telegram; `cues.json` di-push VPS ke branch `vps/hasil`, lalu Claude memindahkannya ke `main`. Uji dulu satu scene untuk video baru (pelafalan istilah).
- **Animasi mode VO**: baris pertama `construct()` = `self.mulai()`; `self.ke(i)` menunggu kalimat ke-i; `self.ket("kata kunci")` 2–6 kata tanpa tahan; `self.tutup()` menunggu akhir VO. **Selalu beri `run_time=`** pada `self.play()` agar `media cek` menghitung tepat. Animasi untuk kalimat i dimulai setelah `self.ke(i)` dan harus selesai sebelum kalimat i+1 ("ruang tersempit" ≥ 0).
- **Cek sebelum push** (Claude, di cloud, tanpa Manim): `uv run --project media media cek belajar <vid>` → "Timing OK". Modul: `uv run --project media media tex <KODE>` → "OK".
- Berkas audio (`vo/<vid>/`) hanya di Drive `gdrive:BMT/vo/<vid>/` (tidak di git). Render draf/final mengambilnya otomatis; final menolak scene tanpa audio dan menyamakan kenyaringan (−14 LUFS).
