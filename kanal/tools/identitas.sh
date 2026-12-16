#!/usr/bin/env bash
# Render aset identitas kanal (T17) lalu arsipkan ke Drive. Jalankan di VPS sebagai mui:
#   sudo -iu mui bash -c 'cd /home/mui/applied-math-lab/kanal && git pull -q && tools/identitas.sh'
# Hasil: media/images/identitas/{Logo,Banner,Watermark}_ManimCE_v*.png -> gdrive:MUI/identitas/
set -euo pipefail
cd "$(dirname "$0")/.."
source tools/lingkungan.sh

R=(media_uv manim -qh -s --progress_bar none tools/identitas.py)
"${R[@]}" -r 800,800 Logo
"${R[@]}" -r 2560,1440 Banner
"${R[@]}" -t -r 150,150 Watermark

D="${MUI_REMOTE:-gdrive:MUI}/identitas"
rclone copy media/images/identitas "$D" --filter '+ *.png' --filter '- *' --stats-one-line --stats 0 -v
ls -l media/images/identitas/*.png
rclone link "${MUI_REMOTE:-gdrive:MUI}/identitas" 2>/dev/null || echo "Tautan: buka Drive -> MUI/identitas"
