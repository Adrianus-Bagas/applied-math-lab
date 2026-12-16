# Pipeline VPS + Hermes + Telegram (T10c; monorepo sejak U05)

Python dan Manim berasal dari proyek uv `media/` di akar repo (`tools/lingkungan.sh`), bukan dari `kanal/`.

## Peran

| User VPS | Pegang | Boleh |
|---|---|---|
| `adrianus` | sudo (admin) | semua; akses dari WSL: `ssh lab-vps` |
| `mui` | repo `~/applied-math-lab`, `media/.venv`, `kanal/.env` (Telegram, ElevenLabs), `kanal/sfx/`, `rclone.conf`, deploy key **tulis** | menjalankan pipeline; push hanya `cues.json` ke branch `vps/hasil` lewat `mui vo`; `main` dilindungi ruleset |
| `hermes` | Hermes Agent + gateway Telegram (`~/.hermes`), OAuth Anthropic | hanya `sudo -u mui /home/mui/applied-math-lab/kanal/pipeline/jalan.sh ...` (`/etc/sudoers.d/hermes-mui`) |

Dari WSL: `ssh lab-vps` (admin) · `hermes-vps` (= `ssh -t lab-vps sudo -iu hermes`).

## Perintah Telegram (awalan `mui`)

| Pesan | Efek |
|---|---|
| `mui status <ep>` | isi `~mui/status/<ep>.yaml` |
| `mui tandai <ep> <tahap>` | gerbang manual: ide · lds · naskah · verifikasi · vo · animasi · render_draf · qa · render_final · paket · unggah |
| `mui vo <ep> [S<n>]` | (T14) `media vo` → ElevenLabs `/with-timestamps` (Bilqis, `eleven_v4`, 1 take/scene; tanpa S<n> hanya scene yang belum direkam) → `media jeda` dari timestamp API (tanpa Whisper) → `cues.json` di `vo/<ep>/` → Drive → audio per scene ke Telegram → gabung ke `cues.json` → branch `vps/hasil`. Cek sisa kredit, rem 15.000 karakter/jalan |
| `mui draf <ep> [Scene]` | git pull + VO dari Drive → `media cek --layar` → `-ql` per scene → klip ke Telegram |
| `mui final <ep>` | masuk antrean; cron mui 23:07 WIB → `-qh` + Shorts + bakar + thumbnail + gambar postingan (`Post<ep>` di `tools/postingan.py`, bila ada) → `arsip.sh naik` → tautan Drive → hapus cache |
| `mui batal <ep>` · `mui antrean` | kelola antrean malam |
| `mui jadwal` | (T15c) jadwal tayang + postingan + tahap + sisa hari tiap episode, dari `docs/jadwal.yaml` (diperbarui Claude) + `~mui/status`. ⚠ bila tayang ≤ 14 hari dan tahap belum `unggah` |
| `mui bersih <ep>` | hapus cache/keluaran/VO episode di VPS (setelah final gagal) |

## Alur VO (T14)

1. Naskah dikunci + di-push → Telegram `mui vo <ep> S1` (uji scene pertama/nama sulit) → dengar → `mui vo <ep>` (sisanya).
2. Scene kurang pas → `mui vo <ep> S<n>` (menimpa; kredit terpakai lagi).
3. `cues.json` otomatis di branch `vps/hasil` (commit "cues <ep>: …" oleh MUI VPS); Claude memindahkannya ke `main` lalu menghapus branch itu. Lolos → Claude (sesi cloud) menarik repo, menulis `<ep>.py` + `media cek kanal <ep>` → push. Laptop opsional (`tools/arsip.sh vo <ep>` masih ada).
4. Rahasia: `ELEVENLABS_API_KEY` di `/home/mui/applied-math-lab/kanal/.env` (kunci terbatas: Text to Speech + User baca, batas kredit per kunci).

Take manual (web/MCP) tetap bisa: taruh di `vo/<ep>/mentah/` lalu `media jeda kanal <ep> --whisper small` di laptop (`uv sync --project media --extra whisper`).

## Berkas

- `pipeline/jalan.sh` — runner; argumen divalidasi; job berat di latar, satu per satu (`flock`); log `~mui/log/`.
- `pipeline/hermes/mui-pipeline/SKILL.md` — skill Hermes. Pasang/ubah (sebagai adrianus):
  `sudo install -o hermes -g hermes -m 644 /home/mui/applied-math-lab/kanal/pipeline/hermes/mui-pipeline/SKILL.md /home/hermes/.hermes/skills/mui/mui-pipeline/SKILL.md && sudo -iu hermes hermes gateway restart`
- `pipeline/hermes/SOUL_mui.md` — aturan yang ditambahkan ke `~hermes/.hermes/SOUL.md`.
- Status: `~mui/status/<ep>.yaml` + salinan `gdrive:MUI/<ep>/status.yaml` (di luar git).
- Cron (`sudo -u mui crontab -l`): `7 16 * * * /home/mui/applied-math-lab/kanal/pipeline/jalan.sh _malam >> /home/mui/log/malam.log 2>&1` (VPS memakai UTC: 16:07 UTC = 23:07 WIB) · (T15c) `13 0 * * 1 /home/mui/applied-math-lab/kanal/pipeline/jalan.sh _pengingat >> /home/mui/log/pengingat.log 2>&1` (Senin 07:13 WIB; tanpa pesan bila tidak ada yang perlu tindakan)
- Jadwal: `docs/jadwal.yaml`. Setelah unggahan dijadwalkan di YouTube Studio → `mui tandai <ep> unggah` (hilang dari pengingat).

## Siapa yang push (T15b)

| Pihak | Cara | Isi |
|---|---|---|
| Claude (sesi cloud, atas nama Bagas) | branch `konten/*` → PR → merge otomatis setelah `ci-ok` (LAB-ADR-016 §2) | naskah, `<ep>.py`, `postingan.py`, jadwal, `unit/`, `cues.json` dari `vps/hasil` |
| VPS `mui` (deploy key tulis) | `kirim_cues` di `jalan.sh` → branch `vps/hasil` | hanya `kanal/episodes/<ep>/cues.json` |
| Bagas (laptop) | PR | `kanal/pipeline/`, `kanal/tools/*.sh`, `media/`, dan semua kode Lab |

Pengaman: QA lewat Telegram + `git revert`. Akses Claude dicabut di GitHub → Settings → Applications. Hermes tidak bisa membaca kunci `mui`.

## Alur QA dari HP

1. Claude menulis/merevisi `<ep>.py` → push (`--layar` dijalankan otomatis oleh `mui draf`).
2. Telegram: `mui draf <ep>` → tonton klip; revisi → ulangi atau `mui draf <ep> <Scene>`.
3. Lolos QA: `mui final <ep>` → pagi berikutnya tautan Drive.

## Catatan

- Skrip `.sh` baru: catat bit eksekusi di git (`git update-index --chmod=+x <file>`); dari sesi cloud Claude cukup `chmod +x`.
- Episode tanpa `naskah.txt` tidak bisa dirender final di VPS (fallback whisper tidak terpasang).
- Hermes memakai OAuth akun Claude (bukan API key Console) → pemakaian ikut batas akun; tanpa tagihan API.
- Efek suara `sfx/{kartu,pop,whoosh}.mp3` tidak di git (hasil ElevenLabs tidak boleh dibagikan lepas). Sumbernya `gdrive:MUI/sfx`; runner mengambilnya otomatis dan menolak render bila tidak lengkap.
