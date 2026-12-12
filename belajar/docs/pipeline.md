# Pipeline VPS + Hermes + Telegram (T04)

Pola sama dengan `mui-anim` (docs/pipeline.md di sana): Claude menulis LaTeX/Manim dan push ke `main`; VPS
merender; Hermes hanya meneruskan perintah Telegram ke `pipeline/jalan.sh`. Email terjadwal = T05.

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

## Catatan

- `/home/bmt` harus bisa dibaca `bmt` saja; Hermes tidak membaca `.env`.
- Batas unggah bot Telegram 50 MB. Video belajar tanpa suara 3–5 menit 1080p60 biasanya 10–30 MB; bila lewat, final perlu diarsipkan ke Drive seperti mui (belum dibuat).
- Render final ±10–20 menit di 2 vCPU (scene 3D paling berat); jalan dengan `nice -n 19`. Job mui dan bmt memakai kunci terpisah, jadi hindari menjalankan `bmt final` bersamaan dengan render malam mui (23:07 WIB).
- Bit eksekusi skrip sudah dicatat di git (`git update-index --chmod=+x`).
