# Pipeline VPS + Hermes + Telegram (T04)

Pola sama dengan `mui-anim` (docs/pipeline.md di sana): Claude menulis LaTeX/Manim dan push ke `main`; VPS
merender; Hermes hanya meneruskan perintah Telegram ke `pipeline/jalan.sh`. Email terjadwal (T05): cron user `bmt` + `tools/kirim.py`, jadwal di `docs/jadwal.toml`.

## Peran

| User VPS | Pegang | Boleh |
|---|---|---|
| `adrianus` | sudo (admin) | semua |
| `bmt` (baru) | repo `~/belajar-matematika-terapan`, `.venv`, `.env` (Telegram), deploy key **baca** | menjalankan pipeline; tidak pernah push |
| `hermes` | Hermes Agent + gateway Telegram | hanya `sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh ...` |

## Perintah Telegram (awalan `bmt`)

| Pesan | Efek |
|---|---|
| `bmt pdf <KODE>` | git pull → `tools/pdf.sh` → PDF ke Telegram (`P1-M1`, `P1-M2`, `cek-cepat-P`) |
| `bmt video <vid> [Scene]` | git pull → Manim `-ql` per scene → klip ke Telegram (QA) |
| `bmt cek <vid> [Scene]` | git pull → `tools/cek_layar.py` (Manim `--dry_run`) → daftar tabrakan/keluar layar ke Telegram; juga dijalankan otomatis sebelum `bmt video` |
| `bmt final <vid>` | git pull → Manim `-qh` semua scene + gabung → video ke Telegram |
| `bmt daftar` | daftar kode materi, Cek Cepat, dan video + scenenya |
| `bmt rencana` | kiriman email 3 minggu ke depan: tex ada?, video di Drive?, sudah terkirim? |
| `bmt uji-email [KODE]` | email `[UJI]` sekarang (bawaan `cek-cepat-P`), tidak dicatat terkirim |
| `bmt kirim <KODE>` | kirim email materi sekarang (susulan bila VPS mati saat jadwal), dicatat terkirim |

## Setup sekali (sebagai `adrianus`, ±20 menit)

```bash
# 1. Paket sistem: LaTeX untuk PDF + MathTex Manim, pustaka render Manim
sudo apt update
sudo apt install -y latexmk texlive-latex-extra texlive-fonts-recommended texlive-lang-other \
  texlive-science texlive-pictures poppler-utils libcairo2-dev libpango1.0-dev ffmpeg
# (texlive-lang-other memuat babel indonesian; mui sudah memasang sebagian paket ini)

# 2. User bmt + uv
sudo adduser --disabled-password --gecos "" bmt
sudo -iu bmt bash -c 'curl -LsSf https://astral.sh/uv/install.sh | sh'

# 3. Deploy key BACA (repo privat)
#    Catatan: jangan pakai `sudo -i` untuk perintah dengan argumen kosong (-N ''): sudo -i
#    menggabungkan argumen jadi satu string sehingga '' hilang ("Too many arguments").
sudo -u bmt -H mkdir -p -m 700 /home/bmt/.ssh
sudo -u bmt -H ssh-keygen -t ed25519 -N '' -f /home/bmt/.ssh/id_ed25519 -C bmt-vps
sudo cat /home/bmt/.ssh/id_ed25519.pub
#    -> GitHub: repo belajar-matematika-terapan → Settings → Deploy keys → Add (JANGAN centang write)
sudo -u bmt -H ssh -o StrictHostKeyChecking=accept-new -T git@github.com   # terima host key + uji
sudo -iu bmt git clone git@github.com:Adrianus-Bagas/belajar-matematika-terapan.git
sudo -iu bmt bash -c 'cd ~/belajar-matematika-terapan && uv sync'

# 4. Telegram: bot & chat yang sama dengan mui (disalin tanpa ditampilkan)
sudo grep -E '^TELEGRAM_(BOT_TOKEN|CHAT_ID)=' /home/mui/mui-anim/.env \
  | sudo -u bmt tee /home/bmt/belajar-matematika-terapan/.env > /dev/null
sudo -u bmt chmod 600 /home/bmt/belajar-matematika-terapan/.env

# 5. Hermes boleh menjalankan runner bmt (dan hanya itu)
echo 'hermes ALL=(bmt) NOPASSWD: /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh' \
  | sudo tee /etc/sudoers.d/hermes-bmt && sudo chmod 440 /etc/sudoers.d/hermes-bmt && sudo visudo -c

# 6. Skill + SOUL Hermes
sudo install -D -o hermes -g hermes -m 644 \
  /home/bmt/belajar-matematika-terapan/pipeline/hermes/bmt-pipeline/SKILL.md \
  /home/hermes/.hermes/skills/bmt/bmt-pipeline/SKILL.md
# (baca lewat sudo cat: /home/bmt privat, redirect `<` dijalankan shell adrianus)
sudo cat /home/bmt/belajar-matematika-terapan/pipeline/hermes/SOUL_bmt.md \
  | sudo -u hermes tee -a /home/hermes/.hermes/SOUL.md > /dev/null
sudo -iu hermes hermes gateway restart

# 7. Uji tanpa Telegram
sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh daftar
```

Lalu dari Telegram: `bmt pdf cek-cepat-P` (uji PDF) dan `bmt video mg03_proyeksi S2Garis` (uji Manim).

## Email terjadwal (T05)

Alur: `docs/jadwal.toml` (tanggal → KODE [+ video]) → cron (`pipeline/cron.bmt`, jam UTC):

| WIB | Tahap | Isi |
|---|---|---|
| Minggu & Rabu 19.00 | `_siapkan` | git pull, buat PDF kiriman besok, cek video di Drive, peringatkan materi 10 hari ke depan yang `.tex`-nya belum ada → Telegram (diam bila semua siap) |
| Senin & Kamis 05.30 | `_kirim` | git pull, buat ulang PDF, email (PDF terlampir + tautan video Drive) via SMTP Gmail, arsip PDF ke `gdrive:BMT/pdf/`, catat `~/log/terkirim.tsv` → Telegram |
| Senin & Kamis 06.30 | `_kirim` | ulangan; yang sudah terkirim dilewati |

Video: `bmt final <vid>` kini mengunggah `keluaran/<vid>/<vid>.mp4` ke `gdrive:BMT/video/` sebelum Telegram; email mengambil
tautan file dari sana (tautan biasa Drive, terbuka untuk akun Google-mu sendiri, tidak dibagikan publik). Video yang belum ada
di Drive ditulis "menyusul" dan email tetap terkirim. Log: `/home/bmt/log/kirim-YYYYMM.log`.

### Setup sekali T05 (sebagai `adrianus`, ±15 menit)

```bash
# 1. App password Gmail (butuh Verifikasi 2 Langkah): myaccount.google.com/apppasswords → nama "bmt-vps" → 16 huruf.
#    Tulis sendiri ke .env (jangan tempel di chat). Tulis TANPA spasi: .env di-source oleh bash, jadi nilai
#    berspasi tanpa kutip membuat jalan.sh berhenti ("command not found").
sudo -u bmt -H nano /home/bmt/belajar-matematika-terapan/.env
#    tambahkan:
#    SMTP_USER=alamat@gmail.com
#    SMTP_PASS=xxxxxxxxxxxxxxxx
#    EMAIL_KE=alamat@gmail.com          # opsional, bawaan = SMTP_USER

# 2. rclone untuk bmt: remote "gdrive" SENDIRI untuk akun Google BMT (berbeda dengan akun mui; jangan salin
#    rclone.conf mui — Drive-nya akan ikut akun mui). Folder harus milik bmt (bukan `install -D` sebagai root).
sudo -u bmt -H mkdir -p /home/bmt/.config/rclone
#    Di laptop, terminal lain (biarkan terbuka): ssh -L 53682:127.0.0.1:53682 lab-vps
sudo -u bmt -H rclone config
#    n → nama gdrive → storage drive → client_id/secret kosong → scope drive.file → service_account kosong
#    → advanced n → web browser y → buka URL 127.0.0.1:53682 di browser laptop, login akun BMT → shared drive n → y → q
sudo -u bmt -H rclone mkdir gdrive:BMT/video && sudo -u bmt -H rclone mkdir gdrive:BMT/pdf
sudo -u bmt -H rclone lsd gdrive:BMT                  # harus menampilkan pdf dan video

# 3. Tarik kode T05 + skill Hermes v1.2.0
sudo -u bmt -H git -C /home/bmt/belajar-matematika-terapan pull --ff-only
sudo install -D -o hermes -g hermes -m 644 \
  /home/bmt/belajar-matematika-terapan/pipeline/hermes/bmt-pipeline/SKILL.md \
  /home/hermes/.hermes/skills/bmt/bmt-pipeline/SKILL.md
sudo -iu hermes hermes gateway restart

# 4. Uji tanpa Telegram
sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh rencana
sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh uji-email   # → cek inbox + Telegram

# 5. Cron (zona VPS harus UTC; bila bukan, sesuaikan jam di cron.bmt)
timedatectl | grep zone
sudo crontab -u bmt /home/bmt/belajar-matematika-terapan/pipeline/cron.bmt && sudo crontab -u bmt -l
```

Bila `cron.bmt` berubah di repo, ulangi perintah `crontab` di langkah 5 (crontab tidak ikut `git pull`).

## Catatan

- `/home/bmt` harus bisa dibaca `bmt` saja; Hermes tidak membaca `.env`.
- Batas unggah bot Telegram 50 MB. Video belajar tanpa suara 3–5 menit 1080p60 biasanya 10–30 MB; video final selalu diarsipkan ke `gdrive:BMT/video/` (T05), jadi video >50 MB tetap aman.
- Render final ±10–20 menit di 2 vCPU (scene 3D paling berat); jalan dengan `nice -n 19`. Job mui dan bmt memakai kunci terpisah, jadi hindari menjalankan `bmt final` bersamaan dengan render malam mui (23:07 WIB).
- Bit eksekusi skrip sudah dicatat di git (`git update-index --chmod=+x`).
