# belajar-matematika-terapan

Materi program belajar mandiri matematika terapan (kurikulum v2): modul PDF LaTeX, Cek Cepat, video Manim, dan pipeline render di VPS (Hermes + Telegram). Rencana dan progres ada di dokumen Project claude.ai "Belajar Matematika Terapan" (`claude/PROGRESS.md`, `claude/KURIKULUM-V2.md`).

## Struktur

```
latex/bmt.cls          kelas dokumen (CATAT / BACA / KERJAKAN, latihan L1–L4, kunci)
templat/materi.tex     templat modul baru
materi/<KODE>/         modul per materi (P1-M1, P1-M2, ...)
cek-cepat/             tes diagnostik (cek-cepat-P = P1–P3)
video/bmt_anim/        pustaka Manim bersama (palet, keterangan bawah)
video/<vid>/<vid>.py   video per konsep (mg03_proyeksi, ...)
tools/pdf.sh           kompilasi -> keluaran/<KODE>.pdf
tools/video.sh         render draf/final -> keluaran/<vid>/
pipeline/              jalan.sh (runner VPS) + hermes/ (skill & SOUL)
docs/                  format.md (aturan materi), pipeline.md (setup VPS)
```

## Perintah (dari akar repo)

```bash
tools/pdf.sh P1-M1                      # PDF
uv sync                                 # sekali: Manim
tools/video.sh draf mg03_proyeksi S2Garis
tools/video.sh final mg03_proyeksi
```

Lewat Telegram: `bmt pdf P1-M1`, `bmt video mg03_proyeksi [Scene]`, `bmt final mg03_proyeksi`, `bmt daftar` (lihat `docs/pipeline.md`).
