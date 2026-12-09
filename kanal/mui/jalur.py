"""Satu tempat untuk semua lokasi berkas. Jalur absolut dari akar repo → aman dijalankan dari folder mana pun
(laptop WSL maupun VPS).

    episodes/<ep>/   <ep>.py, naskah.txt, cues.json, status.yaml, aset/   (di git)
    vo/<ep>/         mentah/<KODE>.mp3 (take terpilih), <KODE>.wav (hasil jeda_vo)   (Drive, bukan git)
    keluaran/<ep>/   render final, Shorts, .srt   (Drive, bukan git)
    media/           cache Manim   (lokal saja)
"""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def episode(ep):
    return ROOT / "episodes" / ep


def kode_episode(ep):
    return episode(ep) / f"{ep}.py"


def naskah(ep):
    return episode(ep) / "naskah.txt"


def cues(ep):
    # VPS (tahap vo, T14): MUI_CUES=vo → vo/<ep>/cues.json (ikut Drive) agar repo VPS tidak kotor;
    # laptop menggabungkannya ke git dengan `tools/arsip.sh vo <ep>`.
    if os.environ.get("MUI_CUES") == "vo":
        return vo(ep) / "cues.json"
    return episode(ep) / "cues.json"


def aset(ep, nama):
    return episode(ep) / "aset" / nama


def vo(ep):
    return ROOT / "vo" / ep


def mentah(ep):
    return vo(ep) / "mentah"


def keluaran(ep):
    return ROOT / "keluaran" / ep


def media(ep, res="1080p60"):
    return ROOT / "media" / "videos" / ep / res


def sfx(nama):
    return ROOT / "sfx" / f"{nama}.mp3"
