"""Cek tata letak tanpa render: Manim --dry_run menjalankan construct() penuh (cek_layar() aktif setelah
setiap play()) tanpa menulis video, lalu baris PERINGATAN dikumpulkan.

Butuh extra [render]. Scene bernama Shorts* dijalankan dalam 9:16 (frame 4,5 × 8).
"""

from __future__ import annotations

import ast
import os
import re
import subprocess
import sys
from collections.abc import Iterable

from ..jalur import GalatMedia, Proyek


def scene_render(py_src: str) -> list[str]:
    """Kelas yang bisa dirender: S<n>… dan Shorts…, urut nomor scene."""
    nama = [
        n.name
        for n in ast.parse(py_src).body
        if isinstance(n, ast.ClassDef)
        and re.match(r"(S\d+|Shorts)", n.name)
        and any(isinstance(f, ast.FunctionDef) and f.name == "construct" for f in n.body)
    ]

    def kunci(s: str) -> tuple[int, str]:
        m = re.match(r"S(\d+)", s)
        return (int(m.group(1)) if m else 10**6, s)

    return sorted(nama, key=kunci)


def _kode(scene: str) -> str | None:
    m = re.match(r"S\d+", scene)
    return m.group() if m else None


def ringkas(keluaran: str) -> list[str]:
    """Satu peringatan per (objek, jenis): t berbeda untuk objek yang sama cukup sekali."""
    baris, lihat = [], set()
    for b in keluaran.splitlines():
        if "PERINGATAN" not in b:
            continue
        b = re.sub(r"\s+", " ", b.strip())
        kunci = re.sub(r" t=[\d.]+", "", b)
        if kunci not in lihat:
            lihat.add(kunci)
            baris.append(b)
    return baris


def cek(p: Proyek, id_: str, pilih: Iterable[str] = ()) -> int:
    py = p.kode(id_)
    if not py.exists():
        raise GalatMedia(f"DITOLAK: {py} tidak ada")
    semua = scene_render(py.read_text())
    pilih = list(pilih)
    target = [
        s for s in semua if not pilih or s in pilih or (re.match(r"S\d+", s) and re.match(r"S\d+", s).group() in pilih)
    ]  # type: ignore[union-attr]
    # suara mati: scene tetap membaca cues.json tetapi tidak memasang audio
    env = {**os.environ, "MEDIA_SUARA": "0", "MUI_SUARA": "0", "BMT_SUARA": "0"}
    masalah = 0
    for sc in target:
        portrait = ["-r", "1080,1920"] if sc.startswith("Shorts") else []
        r = subprocess.run(
            [sys.executable, "-m", "manim", "--dry_run", "-ql", "--progress_bar", "none", *portrait, str(py), sc],
            cwd=p.akar,
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        keluar = r.stdout + r.stderr
        baris = ringkas(keluar)
        if r.returncode != 0:
            baris.append("GAGAL menjalankan Manim: " + " | ".join(keluar.strip().splitlines()[-6:]))
        print(f"{sc}: " + ("OK" if not baris else f"{len(baris)} peringatan"))
        for b in baris:
            print("  " + b)
        masalah += len(baris)
    print("Layar OK" if masalah == 0 else f"Layar: {masalah} peringatan")
    return masalah
