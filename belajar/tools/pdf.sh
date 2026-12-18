#!/usr/bin/env bash
# Kompilasi satu dokumen ke keluaran/<KODE>.pdf
#   tools/pdf.sh P1-M1            -> materi/P1-M1/P1-M1.tex
#   tools/pdf.sh cek-cepat-P      -> cek-cepat/cek-cepat-P.tex
set -euo pipefail
cd "$(dirname "$0")/.."
KODE="${1:?pakai: tools/pdf.sh <KODE>}"
[[ "$KODE" =~ ^[A-Za-z0-9-]{2,40}$ ]] || { echo "DITOLAK: kode tidak sah" >&2; exit 2; }
if [[ -f "materi/$KODE/$KODE.tex" ]]; then SRC="materi/$KODE/$KODE.tex"
elif [[ -f "cek-cepat/$KODE.tex" ]]; then SRC="cek-cepat/$KODE.tex"
else echo "DITOLAK: $KODE.tex tidak ditemukan" >&2; exit 2; fi
BUILD="build/$KODE"; mkdir -p "$BUILD" keluaran
TEXINPUTS="$PWD/latex//:$PWD/$(dirname "$SRC")//:" \
  latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir="$BUILD" "$SRC" > "$BUILD/latexmk.out" 2>&1 \
  || { grep -E '^!' -A4 "$BUILD/$(basename "${SRC%.tex}").log" | head -20 >&2; exit 1; }
cp "$BUILD/$(basename "${SRC%.tex}").pdf" "keluaran/$KODE.pdf"
echo "keluaran/$KODE.pdf ($(pdfinfo "keluaran/$KODE.pdf" 2>/dev/null | awk '/^Pages/{print $2}') hlm)"
