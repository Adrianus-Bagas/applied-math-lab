# mui-anim — Matematika untuk Indonesia

Kode animasi (Manim CE) dan pipeline produksi kanal. Arsip aset ada di Google Drive (`MUI/<ep>/`), bukan di repo.

## Struktur

```
mui/            pustaka bersama: base (palet, SceneVO), komponen, ikon, ekonomi, jalur
docs/           aturan.md (aturan produksi), pipeline.md (VPS + Hermes + Telegram)
pipeline/       jalan.sh (runner VPS) + hermes/ (skill & SOUL)
tools/          jeda_vo, srt_naskah, cek_timing, produksi.sh, postingan, gabung_shorts, buat_srt, cek_latar
episodes/<ep>/  <ep>.py, naskah.txt, cues.json, aset/          (di git)
vo/<ep>/        mentah/ (take terpilih) + *.wav hasil jeda_vo    (Drive, di-.gitignore)
keluaran/<ep>/  render final, Shorts, .srt                       (Drive, di-.gitignore)
media/          cache Manim                                      (lokal)
```

## Perintah (dari akar repo)

```bash
uv sync                                                   # sekali: Manim + paket mui (VPS)
uv sync --extra whisper                                   # laptop: + faster-whisper/CUDA
uv run python tools/jeda_vo.py <ep>                       # audio berjeda + episodes/<ep>/cues.json
uv run python tools/cek_timing.py <ep>                    # cek timing (tanpa render)
uv run python tools/cek_timing.py <ep> --layar            # + cek batas layar (Manim --dry_run)
uv run manim -ql episodes/<ep>/<ep>.py S1Hook             # draf satu scene
tools/produksi.sh episode <ep> "S1Hook S2… S9Pustaka"     # render final + gabung + .srt
tools/produksi.sh shorts <ep> Shorts<Ep>                  # Shorts 9:16
tools/produksi.sh bakar <ep> Shorts<Ep>                   # tanam subtitle Shorts
tools/arsip.sh naik <ep>                                  # aset -> gdrive:MUI/<ep>/ (turun: ambil vo/)
```

Di VPS lewat Telegram: `mui draf <ep> [Scene]`, `mui final <ep>`, `mui status <ep>` — lihat `docs/pipeline.md`.

## Episode baru

```python
from mui import *

class K7VO(SceneVO):
    EPISODE = "sosrobahu"     # folder episodes/sosrobahu & vo/sosrobahu
```

Fungsi bersama (`teks`, `kartu_tag`, `label_pojok`, `sumber`, `chip`, `tag_andai`, ikon, grafik) tersedia
langsung. Fungsi baru yang dipakai ≥2 episode → pindahkan ke `mui/`.
