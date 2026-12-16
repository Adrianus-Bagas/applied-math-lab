# Aturan produksi (ringkas, sumber teknis)

Keputusan strategis ada di dokumen Project; file ini menyalin aturan yang dipakai saat menulis kode/naskah.

## Format
- Semua episode **8–10 menit** (T9a-D06); trailer & Shorts dikecualikan. 16:9 1080p60; subtitle Indonesia wajib.
- **Ada Matematikanya:** hook → intuisi → model → apa artinya → batas model (wajib) → Peta Materi (±60 dtk) → penutup & refleksi → tagline → Daftar Pustaka (10 dtk).
- **Kilas Balik:** hook → konteks → kisah → matematika (1–2 ide) → fakta vs legenda → efek berantai → andai & pelajaran (label ANDAI-ANDAI) → Peta Materi singkat → penutup & refleksi → tagline → Daftar Pustaka. Tanpa Shorts selama pilot.
  - **Apresiasi tokoh (T11-D01):** episode dengan tokoh sentral memuat satu andai tentang tokoh (akibat lokal dengan "mungkin" + akui ide bisa lahir di tempat lain + satu fakta pasti), ditutup `[warmly]` "Terima kasih, …" — "Pak/Bu" untuk tokoh Indonesia modern, nama lengkap untuk tokoh asing/masa lampau. Tidak untuk tradisi kolektif.
- Penutup semua video: VO "Ingat, matematika ada di mana-mana." (`[warmly]`) + layar tagline.

## Naskah & VO
- Suara Bilqis (`2VE0JIz5RaSILHCaAfav`), `eleven_v4`; tag hanya `[warmly]` & `[serious]`; 2 take/scene, satu flow per video.
- Naskah layar ≠ naskah suara. Angka, pangkat, desimal, simbol ditulis sebagai kata; perkalian dengan koma; R ditulis `/ɛr/`; nama asing sulit cukup di layar.
- Ejaan VO dipetakan ke ejaan baku di `media/src/media/srt.py` (`GANTI`, `FRASA`).

## Data & sumber
- Angka tahunan ±3 tahun bila tersedia; bandingkan besaran yang sebanding; beda metode dicatat di layar & deskripsi.
- Fakta, legenda, dan perdebatan dibedakan; draf AI belum terverifikasi sampai dicek.

## Animasi
- Transisi `ganti()` (whoosh otomatis; `WHOOSH = False` untuk mematikan). Tidak ada elemen saling menimpa.
- Data ilustrasi berlabel; label titik grafik di ruang kosong + garis penunjuk.
- Keterangan yang berganti selama animasi panjang: `rate_func` cepat (±0,4 dtk). Ruang timing ≥ 0,3 dtk.
- Shorts: frame 4,5 × 8 otomatis; hindari 20% bawah (`di_atas_zona_bawah()`).
- Fungsi dipakai ≥ 2 episode → `media/src/media/animasi/` (lewat PR).
