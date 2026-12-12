#!/usr/bin/env bash
# Render video belajar (Manim CE). Scene diurutkan dari prefiks S<n> di nama kelas.
#   tools/video.sh draf  <vid> [Scene]   -ql per scene  -> keluaran/<vid>/draf/<Scene>.mp4
#   tools/video.sh final <vid>           -qh semua scene + gabung -> keluaran/<vid>/<vid>.mp4
#   tools/video.sh scene <vid>           daftar scene (urut)
set -euo pipefail
cd "$(dirname "$0")/.."
AKSI="${1:?pakai: tools/video.sh draf|final|scene <vid> [Scene]}"
VID="${2:?nama video, mis. mg03_proyeksi}"
[[ "$VID" =~ ^[a-z0-9_]{2,40}$ ]] || { echo "DITOLAK: nama video tidak sah" >&2; exit 2; }
PY="video/$VID/$VID.py"
[[ -f "$PY" ]] || { echo "DITOLAK: $PY tidak ada" >&2; exit 2; }
export PYTHONPATH="$PWD/video${PYTHONPATH:+:$PYTHONPATH}"
scene() { grep -oP '^class \KS[0-9]+\w*(?=\()' "$PY" | sort -t S -k2,2n; }
OUT="keluaran/$VID"; mkdir -p "$OUT"

case "$AKSI" in
  scene) scene ;;
  draf)
    SC="${3:-$(scene)}"
    mkdir -p "$OUT/draf"
    for s in $SC; do
      [[ "$s" =~ ^[A-Za-z][A-Za-z0-9_]{1,40}$ ]] && grep -q "^class $s(" "$PY" || { echo "DITOLAK: scene $s" >&2; exit 2; }
      uv run manim -ql --progress_bar none --media_dir media "$PY" "$s" >&2
      cp "$(ls -t media/videos/"$VID"/480p15/"$s".mp4 | head -1)" "$OUT/draf/$s.mp4"
      echo "$OUT/draf/$s.mp4"
    done ;;
  final)
    : > "$OUT/daftar.txt"
    for s in $(scene); do
      uv run manim -qh --progress_bar none --media_dir media "$PY" "$s" >&2
      echo "file '$PWD/media/videos/$VID/1080p60/$s.mp4'" >> "$OUT/daftar.txt"
    done
    ffmpeg -y -v error -f concat -safe 0 -i "$OUT/daftar.txt" -c copy "$OUT/$VID.mp4"
    echo "$OUT/$VID.mp4 ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$VID.mp4" | awk '{printf "%d:%02d", $1/60, $1%60}'))" ;;
  *) echo "DITOLAK: aksi $AKSI" >&2; exit 2 ;;
esac
