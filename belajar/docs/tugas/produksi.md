# Tugas terjadwal produksi BMT (T-OTO)

Dijalankan setiap Sabtu ±13.20 WIB oleh tugas terjadwal Claude (sesi cloud baru, tanpa ingatan). Menjaga
**penyangga 3 minggu**: materi yang dikirim ≤ 3 minggu ke depan harus sudah ada di repo. Biasanya hanya bekerja
±2 minggu sekali (lihat `tools/status.py horison`), menulis ±2 minggu materi per putaran.

Aturan umum: bahasa Indonesia; kerjakan sendiri tanpa bertanya; jangan membuat/mengubah tugas terjadwal; jangan
mengubah tanggal entri yang sudah ada; jangan menyentuh VPS. Kualitas sama dengan thread manual T06–T07.

## 0. Perlu produksi?

```bash
python3 tools/status.py horison
```

- `CUKUP …` → selesai tanpa commit dan tanpa menulis dokumen Project. Hasil: satu baris.
- Selain itu: baris `MINGGU MgNN <senin> <kamis>` = minggu yang harus ditulis; `ENTRI-TANPA-TEX <KODE>` = entri
  jadwal yang sudah ada tetapi `.tex`-nya belum.

## 1. Bahan (baca seperlunya)

- Dokumen Project lewat Projects tool: `claude/KURIKULUM-V2.md` (tabel blok yang sedang berjalan + §1 aturan,
  §2 libur, §9 video, §10 referensi, §11 checkpoint) dan dari `claude/PROGRESS.md` cukup bagian "Keputusan T07"
  dan "Langkah berikutnya" (`project_search` boleh).
- Repo: `docs/format.md`, `templat/materi.tex`, `latex/bmt.cls` (lingkungan), `docs/jadwal.toml`, dan **dua
  materi terakhir** sebagai contoh gaya dan benang merah kasus (cabai/beras untuk F1).
- `umpan/lapor/*` yang belum diproses: topik lemah user → beri porsi "Ingat dulu"/soal L1–L2 di materi baru.

## 2. Pemetaan minggu → isi

- Mg dihitung dari Mg 1 = Senin 25 Jan 2027. M1 = Senin (teori), M2 = Kamis (penerapan). KODE `MgNN-M1/M2`.
- **Pertukaran libur (KURIKULUM-V2 §2):** Mg 6 berisi baris "Mg 7" tabel F1 (OPT, GD, Newton, kestabilan
  iterasi; 🎬 lintasan GD); **Mg 7 = cadangan**. Rujukan di modul memakai "Mg 6" untuk materi OPT (keputusan T07).
  Idulfitri 2028 (±Mg 57–58) ditukar dengan cadangan Mg 61 — putuskan saat batch J2.C dan tulis di catatan.
- **Minggu cadangan (C):** satu email Senin, KODE `MgNN-C`, isi = set soal checkpoint blok terakhir 60–90 menit
  (KURIKULUM-V2 §11), kunci di akhir, plus petunjuk: "nilai < 80 → minggu C berikutnya untuk remedial". Tidak ada
  kiriman Kamis. Tulis di `materi/MgNN-C/MgNN-C.tex` dengan kelas yang sama (sampul, tanpa CATAT baru; latihan
  + kunci). Entri jadwal diberi `catatan` yang menjelaskan minggu cadangan.

## 3. Tulis setiap materi

Ikuti `docs/format.md` persis. Cara kerja wajib (pelajaran T06–T07):
1. Rancang data ilustrasi dulu dengan skrip supaya angkanya bersih (beri label "data ilustrasi").
2. Tulis `.tex` (10–15 hlm): prasyarat → target → isi (CATAT/BACA/KERJAKAN, bukti dengan ide) → ringkasan →
   latihan 8–10 soal L1–L4 (M1 ≥ 1 soal L4, M2 ≥ 2) → kunci lengkap dengan langkah.
3. **Setiap angka** di KERJAKAN dan kunci dicek dengan skrip (pecahan eksak `fractions.Fraction`; numpy/scipy ada;
   sympy dan pip tidak ada). Simpan skrip cek di luar repo.
4. `python3 tools/cek_tex.py <KODE>` → `OK` (kompilasi, overfull ≥ 1 pt, rujukan, nomor teorema = nomor CATAT,
   struktur). Lihat juga peringatan rujukan luar.
5. Pratinjau: `pdftoppm -r 50 -png keluaran/<KODE>.pdf /tmp/<KODE>` lalu lihat halaman bergambar/TikZ.
6. Sambungan: rujukan ke minggu lain memakai nomor Mg yang benar (ingat pertukaran Mg 6/7).

## 4. Jadwal

Tambahkan entri `[[kirim]]` ke `docs/jadwal.toml` (urut tanggal, komentar blok seperti yang ada):
- `tanggal`, `kode`; `judul` eksplisit bila `\judulmateri` memuat LaTeX/simbol.
- `video = ["mgNN_nama"]` untuk materi 🎬 (lihat §5). Jangan menambah `qa`.
- `catatan` hanya bila perlu (awal blok baru, minggu cadangan, video menyusul).
Cek: `python3 tools/kirim.py rencana --hari 60` (semua materi baru ✓ tex) dan
`BMT_HARI_INI=<senin-1> python3 tools/kirim.py kirim --simpan /tmp/eml` untuk satu tanggal (subjek benar, PDF ada).

## 5. Video 🎬 di batch ini

Untuk setiap materi 🎬 (KURIKULUM-V2 §5–6), tulis **naskah saja** di `video/<vid>/naskah.txt` (aturan
`docs/format.md` § Voice over: blok `## S<n>`, rumus dieja, angka dengan huruf, ±3.500 karakter, data sama dengan
modul). Jangan menulis animasi (ditulis tugas harian setelah user merekam VO). `python3 tools/status.py naskah <vid>`
untuk jumlah karakter. Nama video: `mgNN_<konsep>` huruf kecil.

Kredit VO terbatas (dipakai bersama MUI): bila naskah batch ini membuat antrean VO > 15.000 karakter
(`python3 tools/status.py status` baris 🎙️), tulis naskah hanya untuk video prioritas KURIKULUM-V2 §9 dan catat sisanya
di hasil akhir.

## 6. Commit dan catatan

```bash
git add materi docs/jadwal.toml video
git commit -m "produksi: MgNN-M1 … MgMM-M2 + jadwal (+ naskah <vid>)"
git pull --rebase && git push
```

VPS otomatis mengirim PDF draf ke Telegram + Drive `BMT/draf/` dengan batas diam = setuju (H-3).

Lalu **satu baris** di dokumen Project `claude/PROGRESS.md`: `project_read`, tambahkan di akhir bagian `## Log`
(sebelum `## Langkah berikutnya`) baris
`- **<tanggal> (produksi otomatis):** <KODE…> di repo (<commit>); video naskah: <…>; catatan: <…>.`
lalu `project_write` isi lengkap ke jalur yang sama **tanpa mengubah baris lain**. Bila Projects tool tidak
tersedia, lewati dan sebut di hasil akhir.

Hasil akhir (≤ 6 baris): materi yang ditulis, commit, naskah video, temuan saat cek, hal yang perlu keputusan user.
