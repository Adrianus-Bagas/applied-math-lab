"""Lokasi berkas video + VO (T05b). Tanpa Manim, jadi bisa dipakai alat mana pun (cloud maupun VPS).

    video/<vid>/   <vid>.py, naskah.txt, cues.json          (di git)
    vo/<vid>/      mentah/S<n>.mp3 + S<n>.kata.json (take ElevenLabs), S<n>.wav (hasil jeda_vo)
                   (Drive gdrive:BMT/vo/<vid>/, bukan git)
"""
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
POLA_VID = re.compile(r"[a-z0-9_]{2,40}")


def sah(vid):
    if not POLA_VID.fullmatch(vid):
        raise SystemExit(f"DITOLAK: nama video tidak sah: {vid}")
    return vid


def video(vid):
    return ROOT / "video" / vid


def kode_video(vid):
    return video(vid) / f"{vid}.py"


def naskah(vid):
    return video(vid) / "naskah.txt"


def vo(vid):
    return ROOT / "vo" / vid


def mentah(vid):
    return vo(vid) / "mentah"


def cues(vid):
    # VPS (tahap vo): BMT_CUES=vo -> vo/<vid>/cues.json, lalu digabung ke git oleh runner (kirim_cues)
    if os.environ.get("BMT_CUES") == "vo":
        return vo(vid) / "cues.json"
    return video(vid) / "cues.json"
