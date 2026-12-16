# kanal/ — Matematika untuk Indonesia

Episode dan pipeline produksi kanal YouTube (asal: repo mui-anim, digabung di U05 beserta riwayatnya). Toolkit animasi dan VO ada di [`media/`](../media/README.md). Aset besar diarsipkan di Google Drive (`MUI/<ep>/`), bukan di repo.

## Struktur

```
docs/           aturan.md (aturan produksi), pipeline.md (VPS + Hermes + Telegram), jadwal.yaml
pipeline/       jalan.sh (runner VPS) + hermes/ (skill & SOUL)
tools/          produksi.sh, arsip.sh, postingan, identitas, gabung_shorts, buat_srt, cek_latar, jadwal
episodes/<ep>/  <ep>.py, naskah.txt, cues.json, aset/          (di git)
sfx/            efek suara                                       (Drive + VPS, di-.gitignore)
vo/<ep>/        mentah/ (take terpilih) + *.wav hasil media jeda (Drive, di-.gitignore)
keluaran/<ep>/  render final, Shorts, .srt                       (Drive, di-.gitignore)
media/          cache Manim                                      (lokal, di-.gitignore)
```

Metadata tiap episode ada di `unit/<id>.toml` di akar repo (LAB-ADR-016 §5).

## Perintah

Dari akar repo:

```bash
uv sync --project media                                   # cek timing, VO, subtitle
uv sync --project media --extra render                    # + Manim
uv run --project media media cek kanal <ep>               # cek timing (tanpa render)
uv run --project media --extra render media cek kanal <ep> --layar
```

Dari `kanal/`:

```bash
uv run --project ../media --extra render manim -ql episodes/<ep>/<ep>.py S1Hook
tools/produksi.sh episode <ep> "S1Hook S2… S9Pustaka"     # render final + gabung + .srt
tools/produksi.sh shorts <ep> Shorts<Ep>                  # Shorts 9:16
tools/produksi.sh bakar <ep> Shorts<Ep>                   # tanam subtitle Shorts
tools/arsip.sh naik <ep>                                  # aset -> gdrive:MUI/<ep>/ (turun: ambil vo/)
tools/arsip.sh sfx                                        # ambil efek suara dari Drive
```

Di VPS lewat Telegram: `mui draf <ep> [Scene]`, `mui final <ep>`, `mui status <ep>`; lihat `docs/pipeline.md`.

## Episode baru

```python
from mui import *

class K7VO(SceneVO):
    EPISODE = "sosrobahu"     # folder episodes/sosrobahu & vo/sosrobahu
```

`mui` adalah nama lama untuk `media.animasi.kanal`. Fungsi baru yang dipakai ≥ 2 episode dipindahkan ke `media/src/media/animasi/`.
