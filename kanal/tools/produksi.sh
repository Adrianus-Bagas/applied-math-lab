#!/usr/bin/env bash
# Pipeline produksi Matematika untuk Indonesia. Jalankan dari mana saja (laptop WSL atau VPS).
#
# Pakai:
#   tools/produksi.sh episode gempa "S1Hook S2Tangga S3Energi S4Frekuensi S5Batas S6Penutup"
#       → render 16:9, gabung, normalisasi suara (−14 LUFS), buat .srt mentah
#   tools/produksi.sh shorts gempa S3Energi
#       → render 9:16 + .srt mentah
#   tools/produksi.sh bakar gempa S3Energi
#       → tanam subtitle (setelah .srt dikoreksi) ke video Shorts
#
# Hasil di keluaran/<modul>/. Butuh: uv (Manim dari ../media), ffmpeg (apt install ffmpeg).
set -euo pipefail

MODE=${1:?mode: episode | shorts | bakar}
MODUL=${2:?nama episode (folder episodes/<ep>)}
SCENES=${3:?daftar scene (pisahkan spasi, dalam tanda kutip)}
cd "$(dirname "$0")/.."   # akar repo: media/ & keluaran/ selalu di sini
source tools/lingkungan.sh
PY="episodes/$MODUL/$MODUL.py"
OUT="keluaran/$MODUL"
mkdir -p "$OUT"

# Sesuaikan jika argumen buat_srt.py berbeda (masukan: file video/audio, keluaran: .srt).
# buat_srt.py hanya menerima 1 argumen; .srt dicari di samping file masukan atau di folder kerja.
buat_srt() {
  uv run --project ../media --extra render --extra whisper python tools/buat_srt.py "$1"
  local nama; nama="$(basename "${1%.*}").srt"
  if [[ ! -f "$2" && -f "$nama" ]]; then mv "$nama" "$2"; fi
  [[ -f "$2" ]] || { echo "buat_srt: $2 tidak ditemukan — cek lokasi keluaran buat_srt.py"; exit 1; }
}

case "$MODE" in
  episode)
    media_uv manim -qh "$PY" $SCENES
    SRC="media/videos/$MODUL/1080p60"
    : > "$OUT/daftar.txt"
    for s in $SCENES; do echo "file '$PWD/$SRC/$s.mp4'" >> "$OUT/daftar.txt"; done
    ffmpeg -y -loglevel error -f concat -safe 0 -i "$OUT/daftar.txt" -c copy "$OUT/gabung.mp4"
    ffmpeg -y -loglevel error -i "$OUT/gabung.mp4" -c:v copy \
      -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k "$OUT/$MODUL.mp4"
    rm "$OUT/gabung.mp4"
    if [[ -f "episodes/$MODUL/naskah.txt" ]]; then
      media_uv media srt kanal "$MODUL" "$SCENES" "$OUT/$MODUL.srt"
    else
      buat_srt "$OUT/$MODUL.mp4" "$OUT/$MODUL.srt"
    fi
    echo "Selesai: $OUT/$MODUL.mp4 + $OUT/$MODUL.srt (koreksi .srt terhadap naskah sebelum upload)"
    ;;
  shorts)
    S=$SCENES
    media_uv manim -qh -r 1080,1920 "$PY" "$S"
    ffmpeg -y -loglevel error -i "media/videos/$MODUL/1920p60/$S.mp4" -c:v copy \
      -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k "$OUT/${S}_shorts.mp4"
    if [[ -f "episodes/$MODUL/naskah.txt" ]]; then
      media_uv media srt kanal "$MODUL" "$S" "$OUT/${S}_shorts.srt" --res 1920p60
    else
      buat_srt "$OUT/${S}_shorts.mp4" "$OUT/${S}_shorts.srt"
    fi
    echo "Selesai: $OUT/${S}_shorts.mp4 — koreksi .srt, lalu jalankan mode bakar"
    ;;
  bakar)
    S=$SCENES
    ffmpeg -y -loglevel error -i "$OUT/${S}_shorts.mp4" \
      -vf "subtitles=$OUT/${S}_shorts.srt:force_style='FontSize=14,Alignment=2,MarginV=60,Outline=2'" \
      -c:v libx264 -crf 18 -preset veryfast -c:a copy "$OUT/${S}_shorts_final.mp4"
    echo "Selesai: $OUT/${S}_shorts_final.mp4"
    ;;
  *) echo "mode tidak dikenal: $MODE"; exit 1 ;;
esac
