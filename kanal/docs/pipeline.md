# Pipeline VPS + Hermes + Telegram (T10c)

## Peran

| User VPS | Pegang | Boleh |
|---|---|---|
| `adrianus` | sudo (admin) | semua; akses dari WSL: `ssh lab-vps` |
| `mui` | repo `~/mui-anim`, `.venv`, `.env` (Telegram), `rclone.conf`, deploy key baca saja | menjalankan pipeline |
| `hermes` | Hermes Agent + gateway Telegram (`~/.hermes`), OAuth Anthropic | hanya `sudo -u mui /home/mui/mui-anim/pipeline/jalan.sh ...` (`/etc/sudoers.d/hermes-mui`) |

Dari WSL: `ssh lab-vps` (admin) · `hermes-vps` (= `ssh -t lab-vps sudo -iu hermes`).

## Perintah Telegram (awalan `mui`)

| Pesan | Efek |
|---|---|
| `mui status <ep>` | isi `~mui/status/<ep>.yaml` |
| `mui tandai <ep> <tahap>` | gerbang manual: ide · lds · naskah · verifikasi · vo · animasi · render_draf · qa · render_final · paket · unggah |
| `mui vo <ep> [S<n>]` | (T14) `tools/vo_api.py` → ElevenLabs `/with-timestamps` (Bilqis, `eleven_v4`, 1 take/scene; tanpa S<n> hanya scene yang belum direkam) → `jeda_vo.py` dari timestamp API (tanpa Whisper) → `cues.json` di `vo/<ep>/` → Drive → audio per scene ke Telegram. Cek sisa kredit, rem 15.000 karakter/jalan |
| `mui draf <ep> [Scene]` | git pull + VO dari Drive → `cek_timing --layar` → `-ql` per scene → klip ke Telegram |
| `mui final <ep>` | masuk antrean; cron mui 23:07 WIB → `-qh` + Shorts + bakar + thumbnail + gambar postingan (`Post<ep>` di `tools/postingan.py`, bila ada) → `arsip.sh naik` → tautan Drive → hapus cache |
| `mui batal <ep>` · `mui antrean` | kelola antrean malam |
| `mui bersih <ep>` | hapus cache/keluaran/VO episode di VPS (setelah final gagal) |

## Alur VO (T14)

1. Naskah dikunci + di-push → Telegram `mui vo <ep> S1` (uji scene pertama/nama sulit) → dengar → `mui vo <ep>` (sisanya).
2. Scene kurang pas → `mui vo <ep> S<n>` (menimpa; kredit terpakai lagi).
3. Lolos → laptop: `tools/arsip.sh vo <ep>` (unduh VO + gabungkan `cues.json` ke `episodes/<ep>/`) → Claude menulis `<ep>.py` → commit `cues.json` bersama `<ep>.py`.
4. Rahasia: `ELEVENLABS_API_KEY` di `/home/mui/mui-anim/.env` (kunci terbatas: Text to Speech + User baca, batas kredit per kunci).

Take manual (web/MCP) tetap bisa: taruh di `vo/<ep>/mentah/` lalu `jeda_vo.py` di laptop (Whisper, `uv sync --extra whisper`).

## Berkas

- `pipeline/jalan.sh` — runner; argumen divalidasi; job berat di latar, satu per satu (`flock`); log `~mui/log/`.
- `pipeline/hermes/mui-pipeline/SKILL.md` — skill Hermes. Pasang/ubah (sebagai adrianus):
  `sudo install -o hermes -g hermes -m 644 /home/mui/mui-anim/pipeline/hermes/mui-pipeline/SKILL.md /home/hermes/.hermes/skills/mui/mui-pipeline/SKILL.md && sudo -iu hermes hermes gateway restart`
- `pipeline/hermes/SOUL_mui.md` — aturan yang ditambahkan ke `~hermes/.hermes/SOUL.md`.
- Status: `~mui/status/<ep>.yaml` + salinan `gdrive:MUI/<ep>/status.yaml` (di luar git, deploy key tetap baca saja).
- Cron (`sudo -u mui crontab -l`): `7 16 * * * /home/mui/mui-anim/pipeline/jalan.sh _malam >> /home/mui/log/malam.log 2>&1` (VPS memakai UTC: 16:07 UTC = 23:07 WIB)

## Alur QA dari HP

1. Laptop: tulis/revisi `<ep>.py` → commit + push; VO terpilih → `tools/arsip.sh naik <ep>`.
2. Telegram: `mui draf <ep>` → tonton klip; revisi → ulangi atau `mui draf <ep> <Scene>`.
3. Lolos QA: `mui final <ep>` → pagi berikutnya tautan Drive.

## Catatan

- Skrip `.sh` baru: catat bit eksekusi di git dari laptop (`git update-index --chmod=+x <file>`), karena repo di `D:` tidak menyimpan mode berkas.
- Episode tanpa `naskah.txt` tidak bisa dirender final di VPS (fallback whisper tidak terpasang).
- Hermes memakai OAuth akun Claude (bukan API key Console) → pemakaian ikut batas akun; tanpa tagihan API.
