#!/usr/bin/env bash
# Arsip aset episode <-> Google Drive (T9a-D08). Thumbnail & postingan = PNG hasil Manim di media/images/. Butuh remote rclone "gdrive" (scope drive.file).
#
#   tools/arsip.sh naik  <ep>   unggah vo/, keluaran/, naskah, gambar postingan -> gdrive:MUI/<ep>/
#   tools/arsip.sh turun <ep>   ambil vo/<ep>/ dari Drive (untuk render di VPS)
#
# Memakai `rclone copy` (bukan sync): hanya menambah/memperbarui, tidak pernah menghapus di tujuan.
# Ganti remote: MUI_REMOTE=gdrive:MUI_uji tools/arsip.sh naik dbd
set -euo pipefail
cd "$(dirname "$0")/.."

AKSI="${1:?pakai: arsip.sh naik|turun <ep>}"
EP="${2:?pakai: arsip.sh naik|turun <ep>}"
D="${MUI_REMOTE:-gdrive:MUI}/$EP"
OPS=(--filter '- *:Zone.Identifier' --stats-one-line --stats 0 -v)

case "$AKSI" in
  naik)
    [[ -d "vo/$EP" ]]       && rclone copy "vo/$EP" "$D/vo" "${OPS[@]}"
    [[ -d "keluaran/$EP" ]] && rclone copy "keluaran/$EP" "$D/render" --filter '- daftar.txt' "${OPS[@]}"
    for f in naskah.txt lds.md; do
      [[ -f "episodes/$EP/$f" ]] && rclone copyto "episodes/$EP/$f" "$D/naskah/$f" -v
    done
    [[ -d media/images/postingan ]] && rclone copy media/images/postingan "$D/postingan" \
      --ignore-case "${OPS[@]}" --filter "+ Post${EP}_*.png" --filter '- *'
    [[ -d "media/images/$EP" ]] && rclone copy "media/images/$EP" "$D/thumbnail" \
      "${OPS[@]}" --filter '+ Thumbnail*.png' --filter '- *'
    rclone size "$D"
    ;;
  turun)
    rclone copy "$D/vo" "vo/$EP" "${OPS[@]}"
    ;;
  *) echo "aksi tidak dikenal: $AKSI (naik|turun)"; exit 1 ;;
esac
