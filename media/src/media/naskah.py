"""Parser naskah VO: satu sumber untuk vo.api (teks yang dikirim), vo.jeda (kalimat + jeda), dan srt.

Format naskah.txt:

    ## S1 judul bebas
    Kalimat pertama. Kalimat kedua? [+1.0]
    # baris komentar diabaikan

- Satu kalimat diakhiri . ? atau ! ; penanda [+x] sesudahnya = jeda khusus x detik.
- Jeda bawaan 0,3 dtk, sesudah tanya 0,6 dtk, kalimat terakhir scene 1,0 dtk (kecuali diberi [+x]).
- Tag suara seperti [warmly] ikut dikirim ke ElevenLabs dan ikut teks kalimat.
"""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

HEAD, BAWAAN, TANYA, EKOR = 0.3, 0.3, 0.6, 1.0
POLA_KALIMAT = re.compile(r"([^.?!\[\]]+[.?!])\s*(?:\[\+(\d+(?:[.,]\d+)?)\])?")
POLA_JEDA = re.compile(r"\[\+[\d.,]+\]")


def blok(path: str | Path) -> dict[str, list[str]]:
    """{kode: [baris isi]} per blok '## S<n>'."""
    hasil: dict[str, list[str]] = {}
    kode = None
    for baris in Path(path).read_text(encoding="utf-8").splitlines():
        b = baris.strip()
        if b.startswith("## "):
            kode = b[3:].split()[0]
            hasil[kode] = []
        elif kode and b and not b.startswith("#"):
            hasil[kode].append(b)
    return hasil


def baca(path: str | Path) -> dict[str, list[list]]:
    """{kode: [[kalimat, jeda], ...]} — dipakai jeda dan srt."""
    hasil = {}
    for kode, baris in blok(path).items():
        teks = "".join(" " + b for b in baris)
        kal = []
        for kalimat, khusus in POLA_KALIMAT.findall(teks):
            kalimat = kalimat.strip()
            jeda = float(khusus.replace(",", ".")) if khusus else (TANYA if kalimat.endswith("?") else BAWAAN)
            kal.append([kalimat, jeda])
        if kal and not re.search(r"\[\+[\d.,]+\]\s*$", teks.strip()):
            kal[-1][1] = EKOR
        hasil[kode] = kal
    return hasil


def teks_vo(path: str | Path) -> dict[str, str]:
    """{kode: teks} persis seperti yang dikirim ke ElevenLabs (tanpa penanda [+x])."""
    return {k: re.sub(r"\s+", " ", POLA_JEDA.sub(" ", " ".join(v))).strip() for k, v in blok(path).items()}


def sidik(teks: str) -> str:
    """Hash pendek teks VO. Mengubah jeda [+x] atau komentar tidak mengubahnya, karena suaranya sama."""
    return hashlib.sha256(teks.encode()).hexdigest()[:16]
