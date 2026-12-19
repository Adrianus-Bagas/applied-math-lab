#!/usr/bin/env bash
# Pintu masuk runner v3 di VPS, dijalankan sebagai user `mui` oleh Hermes (lewat sudo) dan systemd:
#   sudo -u mui /home/mui/applied-math-lab/otomasi/vps/mui.sh status cabai
# Argumen diteruskan apa adanya; validasinya di otomasi/src.
set -euo pipefail
umask 077

# sudo dari Hermes tidak membawa lingkungan yang benar untuk `mui`.
export HOME=/home/mui PATH=/home/mui/.local/bin:/usr/local/bin:/usr/bin:/bin
export MUI_VENV=/srv/mui-render/venv UV_PYTHON_INSTALL_DIR=/srv/mui-render/python
# Tanpa ini uv memakai Python pertama di PATH, yaitu ~/.local/bin milik `mui`, yang tidak bisa dibuka
# `mui-render` karena /home tertutup baginya.
export UV_PYTHON_PREFERENCE=only-managed
# Penanda VPS: perintah yang menjalankan kode konten tak ditinjau (kunci.ts) menolak jalan di sini (U08d D1).
export MUI_VPS=1
REPO="$HOME/applied-math-lab"
cd "$REPO"

# Sidik sumber runner. Bila berubah sejak build terakhir, runner dibangun ulang sebelum dipakai,
# jadi `git pull` oleh siapa pun tidak pernah meninggalkan dist/ yang usang.
sidik() { git rev-parse HEAD:otomasi HEAD:packages/unit HEAD:packages/matematika HEAD:contracts/unit HEAD:pnpm-lock.yaml; }
VERSI="otomasi/node_modules/.versi-dist"
usang() { [[ "$(sidik)" != "$(cat "$VERSI" 2>/dev/null)" ]]; }
if usang; then
  exec 8>.git/otomasi-build.lock
  flock 8
  if usang; then
    {
      pnpm install --frozen-lockfile --filter "@lab/otomasi..."
      pnpm --filter "@lab/otomasi..." build
    } >&2
    sidik >"$VERSI"
  fi
  exec 8>&-
fi

# Rahasia dimuat setelah build, supaya skrip paket pihak ketiga tidak pernah melihatnya.
set -a
# shellcheck disable=SC1091
source kanal/.env
set +a

exec node otomasi/dist/main.js "$@"
