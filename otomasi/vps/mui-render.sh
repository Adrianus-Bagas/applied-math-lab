#!/usr/bin/env bash
# Jalankan satu tugas Python di folder kerja render, sebagai user tanpa rahasia (OTOMASI_V3 §5, §10).
# Dipasang di /usr/local/bin/mui-render, dipanggil mui-render.service. Tugasnya ada di tugas.txt, satu argumen
# per baris; skrip ini sengaja tidak menerima argumen.
set -euo pipefail
umask 007

KERJA="${MUI_KERJA:-/srv/mui-render/kerja}"
PYTHON="${MUI_VENV:-/srv/mui-render/venv}/bin/python"
KUNCI="${MUI_KUNCI:-/srv/lab-kunci/berat.lock}"
BATAS="${MUI_BATAS:-60m}"

cd "$KERJA/kanal"
mapfile -t tugas <../tugas.txt
case "${tugas[0]:-}" in
manim | media) ;;
*)
  echo "modul tidak dikenal: ${tugas[0]:-}" >&2
  exit 2
  ;;
esac

# Kode media/ dibaca dari salinan di folder kerja: instalasi di venv menunjuk ke rumah `mui` yang tertutup.
export MEDIA_REPO="$KERJA" MEDIA_AKAR="$KERJA/kanal" PYTHONPATH="$KERJA/media/src" PYTHONDONTWRITEBYTECODE=1
export PYTHONWARNINGS=ignore::SyntaxWarning # pydub; memenuhi log galat yang dikirim ke Telegram

# Batas waktu baru dihitung setelah kunci didapat. Descriptor kunci diwarisi Manim, jadi kunci bertahan
# selama prosesnya hidup dan lepas sendiri saat proses mati, termasuk terbunuh karena memori.
exec flock "$KUNCI" timeout --kill-after=30 "$BATAS" nice -n 19 "$PYTHON" -m "${tugas[@]}" >../keluar.log 2>&1
