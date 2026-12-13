# belajar-matematika-terapan

Materi program belajar mandiri matematika terapan (kurikulum v2): modul PDF LaTeX, Cek Cepat, video Manim, dan pipeline render di VPS (Hermes + Telegram). Rencana dan progres ada di dokumen Project claude.ai "Belajar Matematika Terapan" (`claude/PROGRESS.md`, `claude/KURIKULUM-V2.md`).

## Struktur

```
latex/bmt.cls          kelas dokumen (CATAT / BACA / KERJAKAN, latihan L1–L4, kunci)
templat/materi.tex     templat modul baru
materi/<KODE>/         modul per materi (P1-M1, P1-M2, ...)
cek-cepat/             tes diagnostik (cek-cepat-P = P1–P3)
video/bmt_anim/        pustaka Manim bersama (palet, keterangan bawah, mode VO)
video/<vid>/<vid>.py   video per konsep (mg03_proyeksi, ...)
video/<vid>/naskah.txt naskah VO per scene (## S1 …) + cues.json (waktu kalimat, ditulis VPS)
tools/pdf.sh           kompilasi -> keluaran/<KODE>.pdf
tools/video.sh         render draf/final -> keluaran/<vid>/
tools/kirim.py         email terjadwal (T05): rencana / siapkan / kirim
tools/status.py        (T-OTO) status siklus, umpan Telegram (catatan/setuju/lapor/qa), antrean & horison tugas terjadwal
tools/cek_tex.py       (T-OTO) cek mutu materi sebelum push (kompilasi, overfull, rujukan, nomor teorema)
umpan/                 (T-OTO) catatan/setuju/lapor dari Telegram (ditulis VPS); selesai/ = sudah diproses
tools/vo_api.py        rekam VO ElevenLabs (T05b); jeda_vo.py: jeda + cues.json; cek_timing.py: animasi vs VO tanpa Manim
pipeline/              jalan.sh (runner VPS), cron.bmt (email Senin & Kamis 05.30 WIB), hermes/ (skill & SOUL)
docs/                  format.md (aturan materi), pipeline.md (setup VPS), jadwal.toml (tanggal kirim email),
                       tugas/ (instruksi tugas terjadwal Claude: produksi.md, harian.md)
```

## Perintah (dari akar repo)

```bash
tools/pdf.sh P1-M1                      # PDF
uv sync                                 # sekali: Manim
tools/video.sh draf mg03_proyeksi S2Garis
tools/video.sh final mg03_proyeksi
python3 tools/kirim.py rencana          # jadwal email ke depan
python3 tools/vo_api.py mg03_proyeksi --cek   # karakter naskah VO (tanpa merekam)
python3 tools/cek_timing.py mg03_proyeksi     # waktu animasi vs VO (tanpa Manim)
BMT_HARI_INI=2027-01-04 python3 tools/kirim.py kirim --simpan /tmp/eml   # pratinjau email (.eml), tanpa kirim
```

Lewat Telegram: `bmt status`, `bmt catatan <KODE|vid> <teks>`, `bmt setuju <KODE>`, `bmt lapor <teks>`, `bmt qa <vid>`, `bmt pdf P1-M1`, `bmt vo mg03_proyeksi [S<n>]`, `bmt video mg03_proyeksi [Scene]`, `bmt final mg03_proyeksi`, `bmt daftar`, `bmt rencana`, `bmt uji-email`, `bmt kirim <KODE>` (lihat `docs/pipeline.md`).
