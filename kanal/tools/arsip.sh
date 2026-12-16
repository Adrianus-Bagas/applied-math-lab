#!/usr/bin/env bash
# Arsip aset episode <-> Google Drive (T9a-D08). Thumbnail & postingan = PNG hasil Manim di media/images/. Butuh remote rclone "gdrive" (scope drive.file).
#
#   tools/arsip.sh naik  <ep>   unggah vo/, keluaran/, naskah, gambar postingan -> gdrive:MUI/<ep>/
#   tools/arsip.sh turun <ep>   ambil vo/<ep>/ dari Drive (untuk render di VPS)
#   tools/arsip.sh vo    <ep>   (laptop, opsional) turun + gabung
#   tools/arsip.sh gabung <ep> [berkas]  gabungkan vo/<ep>/cues.json ke episodes/<ep>/cues.json, atau ke [berkas]
#                               (dipakai `mui vo` di VPS, yang tidak boleh mengubah salinan kerja)
#   tools/arsip.sh sfx          ambil efek suara dari gdrive:MUI/sfx (tidak di git, LAB-ADR-016 §7)
#
# Memakai `rclone copy` (bukan sync): hanya menambah/memperbarui, tidak pernah menghapus di tujuan.
# Ganti remote: MUI_REMOTE=gdrive:MUI_uji tools/arsip.sh naik dbd
set -euo pipefail
cd "$(dirname "$0")/.."

AKSI="${1:?pakai: arsip.sh naik|turun|vo|gabung <ep>, atau arsip.sh sfx}"
if [[ "$AKSI" == sfx ]]; then
  exec rclone copy "${MUI_REMOTE:-gdrive:MUI}/sfx" sfx --filter '+ *.mp3' --filter '- *' -v
fi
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
  vo|gabung)
    [[ "$AKSI" == vo ]] && rclone copy "$D/vo" "vo/$EP" "${OPS[@]}"
    [[ -f "vo/$EP/cues.json" ]] || { echo "vo/$EP/cues.json tidak ada di Drive"; exit 1; }
    # per scene: nilai dari VO baru menimpa; kunci lain (mis. "susunan" Shorts) tetap
    python3 - "vo/$EP/cues.json" "${3:-episodes/$EP/cues.json}" <<'PY'
import json, sys
from pathlib import Path
baru, git = Path(sys.argv[1]), Path(sys.argv[2])
c = json.loads(git.read_text()) if git.exists() else {}
b = json.loads(baru.read_text())
c.update(b)
git.write_text(json.dumps(c, indent=1))
print(f"cues digabung: {', '.join(b)} -> {git}")
PY
    ;;
  *) echo "aksi tidak dikenal: $AKSI (naik|turun|vo|gabung)"; exit 1 ;;
esac
