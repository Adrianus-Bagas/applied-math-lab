# belajar

Materi program belajar mandiri matematika terapan (Kurikulum v2): modul PDF LaTeX dan video Manim. Isi repo `belajar-matematika-terapan` dipindah ke sini apa adanya beserta riwayatnya pada U08c (18 Des 2026), tanpa `umpan/`. Satuan terkecilnya adalah unit `unit/<id>.toml` (LAB-ADR-016 §5): tanggal kirim, latihan, video, dan Rujukan ada di sana, bukan di folder ini.

## Struktur

```
latex/bmt.cls             kelas dokumen (CATAT / BACA / KERJAKAN, latihan L1–L4, kunci, hook Rujukan)
templat/materi.tex        templat modul baru
materi/<KODE>/<KODE>.tex  modul per materi (P1-M1, Mg03-M1, ...); unit-nya: unit/p1-m1.toml, unit/f1-mg03-m1.toml
cek-cepat/                tes diagnostik P1–P3 (arsip, tidak dijadwalkan)
video/<vid>/              <vid>.py (Manim, `from bmt_anim import *`), naskah.txt, cues.json
docs/format.md            aturan penulisan modul dan video
```

## Alat

| Apa | Di mana |
| --- | --- |
| Cek mutu modul sebelum push | `uv run --project media media tex <KODE>` |
| Cek timing video tanpa Manim | `uv run --project media media cek belajar <vid>` |
| PDF draf, email terjadwal, VO, draf dan final video | runner `otomasi/` di VPS: `mui pdf`, `mui vo`, `mui draf`, `mui final`, `mui kirim` (lihat `otomasi/README.md`) |
| Pustaka animasi | `media/src/media/animasi/belajar` (shim `bmt_anim`) |
| Nilai, laporan, catatan belajar | repo privat `mui-catatan` (`mui nilai`, `mui lapor`, `mui catatan`) |

Data pribadi (umpan, nilai, laporan) tidak pernah masuk folder ini, karena repo ini publik.
