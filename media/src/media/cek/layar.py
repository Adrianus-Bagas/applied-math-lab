"""Cek tata letak tanpa render: Manim --dry_run menjalankan construct() penuh (cek_layar() aktif setelah
setiap play()) tanpa menulis video, lalu baris PERINGATAN dikumpulkan.

Butuh extra [render]. Scene bernama Shorts* dijalankan dalam 9:16 (frame 4,5 × 8).
"""

from __future__ import annotations

import ast
import os
import re
import signal
import subprocess
import sys
import time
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


# Manim dijalankan lewat pembungkus ini: bila satu scene melewati batas waktu, faulthandler mencetak traceback
# semua thread (letak macetnya) lalu keluar dengan kode ≠ 0, alih-alih menggantung tanpa kabar.
PEMBUNGKUS = (
    "import faulthandler, sys; faulthandler.dump_traceback_later(float(sys.argv[1]), exit=True); "
    "sys.argv = ['manim', *sys.argv[2:]]; from manim.__main__ import main; main()"
)


def _batasi(memori_gb: float):
    """Dijalankan di proses anak sebelum Manim: prioritas CPU terendah + batas memori virtual, supaya cek
    tata letak tidak pernah merebut VPS dari layanan lain (VPS produksi, LAB-ADR-018 §4)."""

    def pasang():  # pragma: no cover - berjalan di proses anak
        import resource

        os.nice(19)
        batas = int(memori_gb * 1024**3)
        resource.setrlimit(resource.RLIMIT_AS, (batas, batas))

    return pasang


def _jalankan(cmd: list[str], cwd, env, memori_gb: float) -> subprocess.CompletedProcess:
    """Manim di grup proses sendiri; Ctrl+C mematikan seluruh grup (bukan hanya proses induk)."""
    proc = subprocess.Popen(
        cmd,
        cwd=cwd,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        start_new_session=True,
        preexec_fn=_batasi(memori_gb),
    )
    try:
        out, err = proc.communicate()
    except KeyboardInterrupt:
        os.killpg(proc.pid, signal.SIGKILL)
        proc.wait()
        raise
    return subprocess.CompletedProcess(cmd, proc.returncode, out, err)


def cek(p: Proyek, id_: str, pilih: Iterable[str] = (), batas_detik: float = 300, memori_gb: float = 2.0) -> int:
    py = p.kode(id_)
    if not py.exists():
        raise GalatMedia(f"DITOLAK: {py} tidak ada")
    semua = scene_render(py.read_text())
    pilih = list(pilih)
    target = [
        s for s in semua if not pilih or s in pilih or (re.match(r"S\d+", s) and re.match(r"S\d+", s).group() in pilih)
    ]  # type: ignore[union-attr]
    # suara mati: scene tetap membaca cues.json tetapi tidak memasang audio.
    # MEDIA_AKAR: scene di dalam Manim mencari cues/vo lewat media.jalur tanpa argumen; tanpa ini akarnya
    # jatuh ke monorepo tempat paket media terpasang, bukan ke --akar yang sedang dicek.
    env = {**os.environ, "MEDIA_SUARA": "0", "MUI_SUARA": "0", "BMT_SUARA": "0", "MEDIA_AKAR": str(p.akar)}
    masalah = 0
    for sc in target:
        portrait = ["-r", "1080,1920"] if sc.startswith("Shorts") else []
        print(f"{sc}: ", end="", flush=True)  # nama scene tampil selagi Manim berjalan
        mulai = time.monotonic()
        cmd = [sys.executable, "-c", PEMBUNGKUS, str(batas_detik), "--dry_run", "-ql", "--progress_bar", "none"]
        r = _jalankan([*cmd, *portrait, str(py), sc], p.akar, env, memori_gb)
        keluar = r.stdout + r.stderr
        lama = time.monotonic() - mulai
        baris = ringkas(keluar)
        if "Timeout (" in keluar:  # pesan faulthandler
            jejak = [b for b in keluar.splitlines() if b.strip().startswith("File ")][:12]
            baris.append(f"MACET: lewat {batas_detik:.0f} dtk; letak terakhir:\n    " + "\n    ".join(jejak))
        elif "MemoryError" in keluar or "Cannot allocate memory" in keluar:
            baris.append(f"GAGAL: melewati batas memori {memori_gb:g} GB (naikkan dengan --batas-memori-gb)")
        elif r.returncode != 0:
            galat = [b for b in keluar.strip().splitlines() if "SyntaxWarning" not in b and "re.match(" not in b]
            baris.append("GAGAL menjalankan Manim: " + " | ".join(galat[-6:]))
        print(("OK" if not baris else f"{len(baris)} peringatan") + f" ({lama:.0f} dtk)")
        for b in baris:
            print("  " + b)
        masalah += len(baris)
    print("Layar OK" if masalah == 0 else f"Layar: {masalah} peringatan")
    return masalah
