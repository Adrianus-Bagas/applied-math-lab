# ingest — data L1

Container sekali jalan yang mengarsipkan data harga pangan dan tinggi muka air (TMA), lalu menurunkannya ke database `lab_data`. Rancangan: L1-DESAIN.

| Sumber         | Isi                                                                 | Jadwal (WIB)                                |
| -------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| `pihps`        | Harga konsumen 21 varian: 9 kota Jatim, provinsi, nasional          | Sen–Jum 15.30; ulang 7 hari tiap Ming 10.00 |
| `siskaperbapo` | Harga konsumen Jatim: 9 kota/kabupaten dan provinsi; cadangan PIHPS | Sen–Sab 16.30                               |
| `dsda`         | TMA pos pantau DKI Jakarta dan hulunya                              | Tiap jam, menit 17                          |
| `petabencana`  | Hanya memantau kapan API-nya berisi lagi                            | 07.40                                       |

PIHPS sore hari belum lengkap: sebagian kota melapor belakangan. Karena itu pengambilan harian selalu mencakup 4 hari terakhir, dan `cek-lengkap` memeriksa hari kerja sebelumnya. Angka hari ini bersifat sementara.

Pada tanggal merah dan cuti bersama, PIHPS berisi salinan harga hari kerja terakhir atau tetap kosong, tergantung kotanya. Angkanya bukan pengamatan baru, jadi `cek-lengkap` melompati tanggal di `src/holidays.ts`. Tambahkan satu tahun penuh ke daftar itu setiap SKB libur baru terbit (sekitar September).

`siskaperbapo` menjawab satu wilayah dan satu tanggal per permintaan, lewat formulir yang memakai cookie dan `csrf_token`. Token yang kedaluwarsa dijawab 403; sesi dibuka ulang satu kali, dan 403 berikutnya dianggap penolakan. Mutu barang dan sebagian satuannya berbeda dari PIHPS, jadi kedua deret tidak boleh disambung sebelum lulus uji banding (SISKAPERBAPO-DESAIN §6). Harga 0 di situs berarti tidak dilaporkan dan disimpan sebagai NULL. Datanya untuk pemakaian internal sampai izin dari Disperindag Jatim ada.

Pos DSDA yang belum punya bacaan dikirim sumber dengan tanggal `0001-01-01`. Keterangan posnya tetap disimpan, tetapi tidak ada baris TMA dan tidak dihitung sebagai ditolak.

Urutan setiap tugas: ambil → **arsip mentah** (`/srv/lab-data/raw`) → parser → tabel. Arsip adalah sumber kebenaran; tabel selalu bisa dibangun ulang dengan `olah-ulang`. Arsip tidak boleh masuk git atau dibagikan (PIHPS, SISKAPERBAPO, dan DSDA tanpa lisensi). Bila sumber menolak (401/403, CAPTCHA, atau isi yang tidak dikenali), tugas berhenti dan tidak mencoba mengakalinya.

## Di laptop

```bash
just db-up
just lab-data ambil dsda
just ci-ts
```

Mengubah skema: edit `packages/db/src/lab-data/schema.ts`, lalu `pnpm --filter @lab/db generate --name <nama>`. Migrasi diterapkan otomatis saat tugas berikutnya jalan.

## Pemasangan di VPS (sekali)

Dari laptop, di root repo:

```bash
ssh lab-vps mkdir -p l1
scp infrastructure/vps/lab-data-*.sh infrastructure/vps/systemd/* lab-vps:l1/
```

Di VPS:

```bash
cd ~/l1
sudo install -m 755 lab-data-tugas.sh /usr/local/bin/lab-data-tugas
sudo install -m 755 lab-data-lapor.sh /usr/local/bin/lab-data-lapor
sudo install -m 644 ./*.service ./*.timer /etc/systemd/system/
sudo install -d -o 1000 -g 1000 -m 750 /srv/lab-data /srv/lab-data/raw # 1000 = user node di image
sudo install -d -m 700 /etc/lab-data
sudo install -m 600 /dev/null /etc/lab-data/telegram.env
sudoedit /etc/lab-data/telegram.env # TELEGRAM_BOT_TOKEN=... dan TELEGRAM_CHAT_ID=...
cd /opt/applied-math-lab
sudo docker compose -f compose.vps.yaml exec postgres createdb -U lab lab_data
sudo systemctl daemon-reload
```

Cadangan Drive: salin `rclone.conf` yang sudah ada ke `/etc/lab-data/rclone.conf` (mode 600), lalu isi `/etc/lab-data/salin.env`:

```bash
RCLONE_CONFIG=/etc/lab-data/rclone.conf
LAB_DATA_REMOTE=<remote>:lab-data/raw
```

## Operasi

```bash
systemctl list-timers 'lab-data-*'
journalctl -u 'lab-data@*' --since today
sudo lab-data-tugas cli olah-ulang pihps 2026-12-01 2026-12-31 # rentang = tanggal ambil
```
