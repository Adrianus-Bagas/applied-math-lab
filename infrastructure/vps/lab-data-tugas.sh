#!/usr/bin/env bash
# Jalankan satu tugas ingest L1. Dipasang di /usr/local/bin/lab-data-tugas, dipanggil lab-data@.service.
# Manual: sudo lab-data-tugas tma-jam   atau   sudo lab-data-tugas cli olah-ulang pihps 2026-12-01 2026-12-31
set -euo pipefail

readonly APP_DIR="/opt/applied-math-lab"
readonly MENTAH="/srv/lab-data/raw"

lab_data() {
	docker compose --project-directory "$APP_DIR" -f "$APP_DIR/compose.vps.yaml" --profile ingest \
		run --rm --no-deps -T data-ingest "$@"
}

case "${1:-}" in
pihps-harian) lab_data ambil pihps ;;
pihps-revisi) lab_data ambil pihps 7 ;;
siskaperbapo-harian) lab_data ambil siskaperbapo ;;
tma-jam) lab_data ambil dsda ;;
petabencana) lab_data ambil petabencana ;;
cek-lengkap) lab_data cek-lengkap ;;
salin-drive)
	: "${RCLONE_CONFIG:?isi di /etc/lab-data/salin.env}" "${LAB_DATA_REMOTE:?isi di /etc/lab-data/salin.env}"
	export RCLONE_CONFIG
	# copy, bukan sync: berkas yang hilang di VPS tidak pernah dihapus dari cadangan.
	rclone copy "$MENTAH" "$LAB_DATA_REMOTE" --exclude '*.tmp' --stats-one-line -v
	;;
cli)
	shift
	lab_data "$@"
	;;
*)
	echo "tugas tidak dikenal: ${1:-}" >&2
	exit 2
	;;
esac
