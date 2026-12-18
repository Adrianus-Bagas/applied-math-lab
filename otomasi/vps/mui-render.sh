#!/usr/bin/env bash
# Jalankan satu tugas di folder kerja render, sebagai user tanpa rahasia (OTOMASI_V3 §5, §10).
# Dipasang di /usr/local/bin/mui-render, dipanggil mui-render.service. Tugasnya ada di tugas.txt, satu argumen
# per baris; skrip ini sengaja tidak menerima argumen.
#
#   manim … | media …   Python di salinan kanal/ (render, cek layar)
#   latexmk <KODE>      PDF modul Belajar di salinan belajar/materi/<KODE>/ (U08c)
set -euo pipefail
umask 007

KERJA="${MUI_KERJA:-/srv/mui-render/kerja}"
PYTHON="${MUI_VENV:-/srv/mui-render/venv}/bin/python"
KUNCI="${MUI_KUNCI:-/srv/lab-kunci/berat.lock}"
BATAS="${MUI_BATAS:-60m}"

mapfile -t tugas <"$KERJA/tugas.txt"
case "${tugas[0]:-}" in
manim | media)
  cd "$KERJA/kanal"
  # Kode media/ dibaca dari salinan di folder kerja: instalasi di venv menunjuk ke rumah `mui` yang tertutup.
  export MEDIA_REPO="$KERJA" MEDIA_AKAR="$KERJA/kanal" PYTHONPATH="$KERJA/media/src" PYTHONDONTWRITEBYTECODE=1
  export PYTHONWARNINGS=ignore::SyntaxWarning # pydub; memenuhi log galat yang dikirim ke Telegram
  perintah=("$PYTHON" -m "${tugas[@]}")
  ;;
latexmk)
  kode="${tugas[1]:-}"
  if [[ ${#tugas[@]} -ne 2 || ! "$kode" =~ ^[A-Za-z0-9-]{2,40}$ ]]; then
    echo "tugas latexmk tidak sah" >&2
    exit 2
  fi
  # Modul masuk tanpa ditinjau: tanpa shell escape, tanpa berkas rc (latexmkrc adalah kode Perl).
  cd "$KERJA/belajar/materi/$kode"
  export TEXINPUTS="$KERJA/belajar/latex//:" TEXMFVAR="${HOME:-/tmp}/texmf-var"
  perintah=(latexmk -norc -pdf -interaction=nonstopmode -halt-on-error -no-shell-escape -outdir=build "$kode.tex")
  BATAS="${MUI_BATAS_PDF:-5m}"
  ;;
*)
  echo "modul tidak dikenal: ${tugas[0]:-}" >&2
  exit 2
  ;;
esac

# Batas waktu baru dihitung setelah kunci didapat. Descriptor kunci diwarisi proses anak, jadi kunci bertahan
# selama prosesnya hidup dan lepas sendiri saat proses mati, termasuk terbunuh karena memori.
exec flock "$KUNCI" timeout --kill-after=30 "$BATAS" nice -n 19 "${perintah[@]}" >"$KERJA/keluar.log" 2>&1
