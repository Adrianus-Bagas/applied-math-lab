#!/usr/bin/env python3
"""Cek mutu satu materi sebelum push (T-OTO; meneruskan cara kerja T06–T07). Pustaka standar + latexmk.

  python3 tools/cek_tex.py <KODE> [<KODE> ...]

Untuk tiap KODE:
  1. kompilasi (tools/pdf.sh) harus berhasil;
  2. log: 0 "Overfull \\hbox" ≥ 1 pt, 0 rujukan/sitasi tak terdefinisi, 0 label ganda;
  3. penomoran: angka "Teorema/Lema/Akibat/Definisi/Proposisi X.Y" di judul kotak catat = nomor kotak itu
     sendiri (\\thesection.\\arabic{catat}, dihitung ulang dari \\section dan \\begin{catat});
  4. rujukan teks "Teorema X.Y" di luar judul harus menunjuk nomor yang ada di dokumen ini
     (kecuali diikuti/diawali "Mg", "P1-", dst. = rujukan ke materi lain → hanya diperingatkan);
  5. struktur: ada \\bagianlatihan, \\bagiankunci, lingkungan ringkasan, minimal satu soal L4.
Keluar 0 bila semua OK; baris "OK <KODE> (n hlm)" atau daftar masalah.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
JENIS = r"(Teorema|Lema|Akibat|Definisi|Proposisi)"


def sumber(kode: str) -> Path:
    for p in (AKAR / "materi" / kode / f"{kode}.tex", AKAR / "cek-cepat" / f"{kode}.tex"):
        if p.is_file():
            return p
    raise SystemExit(f"{kode}.tex tidak ada")


def tanpa_komentar(t: str) -> str:
    return "\n".join(re.sub(r"(?<!\\)%.*", "", b) for b in t.splitlines())


def cek_nomor(t: str) -> tuple[list[str], list[str]]:
    masalah, peringatan = [], []
    sec, n, ada = 0, 0, set()
    for m in re.finditer(r"\\section\*?\{|\\begin\{catat\}(\[[^\n]*)?", t):
        s = m.group(0)
        if s.startswith("\\section"):
            if not s.startswith("\\section*"):
                sec, n = sec + 1, 0
            continue
        n += 1
        nomor = f"{sec}.{n}"
        ada.add(nomor)
        judul = m.group(1) or ""
        for j, x in re.findall(JENIS + r"~?\s*(\d+\.\d+)", judul):
            if x != nomor:
                masalah.append(f"kotak catat {nomor}: judul menulis \"{j} {x}\"")
    for m in re.finditer(JENIS + r"~?\s*(\d+\.\d+)", t):
        x = m.group(2)
        konteks = t[t.rfind("\n", 0, m.start()) + 1:m.end() + 25]  # baris yang sama sampai rujukan
        if x in ada or re.search(r"\bMg\s*~?\d|\bP\d-M\d|minggu", konteks, re.I):
            if x not in ada:
                peringatan.append(f"rujukan luar? \"{m.group(0)}\" (…{' '.join(konteks.split())[:70]}…)")
            continue
        masalah.append(f"\"{m.group(0)}\" tidak ada di dokumen ini (kotak catat: {', '.join(sorted(ada)) or '-'})")
    return masalah, peringatan


def cek(kode: str) -> bool:
    src = sumber(kode)
    t = tanpa_komentar(src.read_text(encoding="utf-8"))
    masalah, peringatan = cek_nomor(t)
    for perlu, pola in (("\\bagianlatihan", r"\\bagianlatihan"), ("\\bagiankunci", r"\\bagiankunci"),
                        ("ringkasan", r"\\begin\{ringkasan\}")):
        if not re.search(pola, t) and src.parent.name != "cek-cepat":
            masalah.append(f"tidak ada {perlu}")
    if src.parent.name != "cek-cepat" and not re.search(r"\\begin\{soal\}\{4\}", t):
        masalah.append("tidak ada soal L4")
    r = subprocess.run([str(AKAR / "tools" / "pdf.sh"), kode], cwd=AKAR, capture_output=True, text=True)
    hlm = r.stdout.strip().rsplit("(", 1)[-1].rstrip(")") if r.returncode == 0 else "?"
    if r.returncode:
        masalah.append("kompilasi gagal:\n" + r.stderr.strip()[-1200:])
    else:
        log = (AKAR / "build" / kode / f"{src.stem}.log").read_text(encoding="utf-8", errors="replace")
        for nama, pola in (("Overfull \\hbox ≥ 1pt", r"Overfull \\hbox \((?:[1-9]\d*)\.\d+pt"), ("rujukan tak terdefinisi", r"Reference .* undefined"),
                           ("sitasi tak terdefinisi", r"Citation .* undefined"), ("label ganda", r"multiply defined")):
            k = len(re.findall(pola, log))
            if k:
                masalah.append(f"{k}× {nama}")
    if masalah:
        print(f"MASALAH {kode}:\n  - " + "\n  - ".join(masalah))
    else:
        print(f"OK {kode} ({hlm})")
    for p in peringatan:
        print(f"  peringatan: {p}")
    return not masalah


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    sys.exit(0 if all([cek(k) for k in sys.argv[1:]]) else 1)
