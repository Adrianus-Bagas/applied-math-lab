#!/usr/bin/env bash
# Pasang atau perbarui bagian runner v3 yang butuh root. Aman dijalankan berulang.
#
#   sudo otomasi/vps/pasang.sh
#
# Jalankan dari clone milik admin, BUKAN dari /home/mui: isi folder itu bisa diubah user `mui`, dan
# skrip ini berjalan sebagai root. Tidak menyalakan timer apa pun.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "jalankan dengan sudo" >&2; exit 1; }
cd "$(dirname "$(readlink -f "$0")")"
id mui >/dev/null

# User render: tanpa login, tanpa rahasia. `mui` masuk grupnya supaya bisa mengisi folder kerja.
id mui-render >/dev/null 2>&1 ||
  useradd --system --user-group --no-create-home --home-dir /srv/mui-render/rumah --shell /usr/sbin/nologin mui-render
usermod -aG mui-render mui

# Milik `mui`: uv mengganti folder venv seutuhnya saat versi Python berubah, jadi butuh izin di induknya.
install -d -m 755 -o mui -g mui /srv/mui-render
install -d -m 755 -o mui -g mui /srv/mui-render/venv /srv/mui-render/python
install -d -m 2770 -o mui -g mui-render /srv/mui-render/kerja
install -d -m 700 -o mui-render -g mui-render /srv/mui-render/rumah

# Kunci bersama render dan job berat worker. Berkasnya tidak pernah diganti: flock melekat pada inode.
install -d -m 755 /srv/lab-kunci
[[ -e /srv/lab-kunci/berat.lock ]] || install -m 644 /dev/null /srv/lab-kunci/berat.lock

install -m 755 mui-render.sh /usr/local/bin/mui-render
for f in sudoers/*; do
  visudo -cqf "$f" # berkas sudoers yang rusak mematikan sudo untuk semua orang
  install -m 440 "$f" "/etc/sudoers.d/$(basename "$f")"
done
install -m 644 systemd/* /etc/systemd/system/
systemctl daemon-reload
echo "terpasang: user mui-render, /srv/mui-render, /srv/lab-kunci, sudoers, dan $(find systemd -type f | wc -l) unit systemd"
