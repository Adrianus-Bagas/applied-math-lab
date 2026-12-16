#!/usr/bin/env bash
# Kirim peringatan Telegram untuk tugas ingest yang gagal (L1-DESAIN §4).
# Dipasang di /usr/local/bin/lab-data-lapor, dipanggil lab-data-lapor@.service.
set -euo pipefail

tugas="${1:?nama tugas}"
: "${TELEGRAM_BOT_TOKEN:?}" "${TELEGRAM_CHAT_ID:?}"
readonly JEDA_DETIK=21600 # tugas yang sama dilaporkan paling sering tiap 6 jam

tanda="${STATE_DIRECTORY:-/var/lib/lab-data}/lapor-${tugas}"
if [[ -e "$tanda" ]] && (($(date +%s) - $(stat -c %Y "$tanda") < JEDA_DETIK)); then
	echo "sudah dilaporkan kurang dari 6 jam lalu"
	exit 0
fi

# systemd mengisi MONITOR_INVOCATION_ID: hanya log dari proses yang gagal ini.
if [[ -n "${MONITOR_INVOCATION_ID:-}" ]]; then
	log="$(journalctl -o cat --no-pager -n 20 "_SYSTEMD_INVOCATION_ID=${MONITOR_INVOCATION_ID}")"
else
	log="$(journalctl -o cat --no-pager -n 20 -u "lab-data@${tugas}.service")"
fi

# Batas pesan Telegram 4096 karakter; galat ada di akhir log.
if ((${#log} > 3500)); then log="${log: -3500}"; fi

# URL berisi token, jadi dikirim lewat stdin supaya tidak terlihat di daftar proses.
curl -fsS --max-time 30 --retry 3 --config - -o /dev/null \
	--data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" \
	--data-urlencode "text=⚠️ lab-data ${tugas} gagal di $(hostname)
${log}" <<<"url = \"https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage\""
touch "$tanda"
