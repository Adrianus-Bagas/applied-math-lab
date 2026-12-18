"""Cek mutu modul Belajar sebelum push (asal `tools/cek_tex.py` BMT, T-OTO; pindah ke sini di U08c).

    media tex P1-M1 [Mg03-M1 ...] [--akar DIR]

Untuk tiap KODE (`belajar/materi/<KODE>/<KODE>.tex`, atau `belajar/cek-cepat/<KODE>.tex`):

1. kompilasi `latexmk` harus berhasil (tanpa shell escape, tanpa berkas rc);
2. log: 0 "Overfull \\hbox" ≥ 1 pt, 0 rujukan/sitasi tak terdefinisi, 0 label ganda;
3. penomoran: angka "Teorema/Lema/Akibat/Definisi/Proposisi X.Y" di judul kotak catat = nomor kotak itu
   sendiri (\\thesection.\\arabic{catat}, dihitung ulang dari \\section dan \\begin{catat});
4. rujukan teks "Teorema X.Y" di luar judul harus menunjuk nomor yang ada di dokumen ini
   (kecuali diikuti/diawali "Mg", "P1-", dst. = rujukan ke materi lain → hanya diperingatkan);
5. struktur: ada \\bagianlatihan, \\bagiankunci, lingkungan ringkasan, minimal satu soal L4.

Dipakai Claude di sesi cloud (bukan di VPS: PDF untuk Telegram dan email dibuat runner lewat `mui-render`).
"""

from __future__ import annotations

import os
import re
import subprocess
from pathlib import Path

from ..jalur import GalatMedia, akar_repo

JENIS = r"(Teorema|Lema|Akibat|Definisi|Proposisi)"
POLA_KODE = re.compile(r"[A-Za-z0-9-]{2,40}")


def sumber(akar: Path, kode: str) -> Path:
    """Berkas .tex untuk KODE: modul materi, atau Cek Cepat (arsip)."""
    if not POLA_KODE.fullmatch(kode):
        raise GalatMedia(f"DITOLAK: kode tidak sah: {kode!r}")
    for p in (akar / "materi" / kode / f"{kode}.tex", akar / "cek-cepat" / f"{kode}.tex"):
        if p.is_file():
            return p
    raise GalatMedia(f"{kode}.tex tidak ada di {akar}")


def tanpa_komentar(t: str) -> str:
    """Buang komentar LaTeX (`%` yang tidak didahului `\\`)."""
    return "\n".join(re.sub(r"(?<!\\)%.*", "", b) for b in t.splitlines())


def cek_nomor(t: str) -> tuple[list[str], list[str]]:
    """Nomor di judul kotak catat dan rujukan "Teorema X.Y"; mengembalikan (masalah, peringatan)."""
    masalah: list[str] = []
    peringatan: list[str] = []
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
                masalah.append(f'kotak catat {nomor}: judul menulis "{j} {x}"')
    for m in re.finditer(JENIS + r"~?\s*(\d+\.\d+)", t):
        x = m.group(2)
        konteks = t[t.rfind("\n", 0, m.start()) + 1 : m.end() + 25]  # baris yang sama sampai rujukan
        if x in ada or re.search(r"\bMg\s*~?\d|\bP\d-M\d|minggu", konteks, re.I):
            if x not in ada:
                peringatan.append(f'rujukan luar? "{m.group(0)}" (…{" ".join(konteks.split())[:70]}…)')
            continue
        masalah.append(f'"{m.group(0)}" tidak ada di dokumen ini (kotak catat: {", ".join(sorted(ada)) or "-"})')
    return masalah, peringatan


def cek_struktur(t: str, cek_cepat: bool) -> list[str]:
    """Bagian wajib modul materi (Cek Cepat dikecualikan)."""
    if cek_cepat:
        return []
    masalah = [
        f"tidak ada {perlu}"
        for perlu, pola in (
            ("\\bagianlatihan", r"\\bagianlatihan"),
            ("\\bagiankunci", r"\\bagiankunci"),
            ("ringkasan", r"\\begin\{ringkasan\}"),
        )
        if not re.search(pola, t)
    ]
    if not re.search(r"\\begin\{soal\}\{4\}", t):
        masalah.append("tidak ada soal L4")
    return masalah


def cek_log(log: str) -> list[str]:
    """Peringatan LaTeX yang dianggap masalah."""
    pola = (
        ("Overfull \\hbox ≥ 1pt", r"Overfull \\hbox \((?:[1-9]\d*)\.\d+pt"),
        ("rujukan tak terdefinisi", r"Reference .* undefined"),
        ("sitasi tak terdefinisi", r"Citation .* undefined"),
        ("label ganda", r"multiply defined"),
    )
    return [f"{k}× {nama}" for nama, p in pola if (k := len(re.findall(p, log)))]


def kompilasi(akar: Path, src: Path) -> tuple[str | None, str]:
    """latexmk ke `<folder modul>/build`; mengembalikan (jumlah halaman atau None bila gagal, isi log/galat)."""
    build = src.parent / "build"
    env = os.environ | {"TEXINPUTS": f"{akar / 'latex'}//:"}
    r = subprocess.run(
        [
            "latexmk",
            "-norc",
            "-pdf",
            "-interaction=nonstopmode",
            "-halt-on-error",
            "-no-shell-escape",
            f"-outdir={build}",
            src.name,
        ],
        cwd=src.parent,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    log = build / f"{src.stem}.log"
    isi = log.read_text(encoding="utf-8", errors="replace") if log.is_file() else ""
    if r.returncode:
        baris = isi.splitlines()
        i = next((k for k, b in enumerate(baris) if b.startswith("!")), None)
        return None, "\n".join(baris[i : i + 5]) if i is not None else (r.stdout + r.stderr)[-1200:]
    info = subprocess.run(["pdfinfo", str(build / f"{src.stem}.pdf")], capture_output=True, text=True, check=False)
    hlm = re.search(r"^Pages:\s+(\d+)", info.stdout, re.M)
    return (f"{hlm.group(1)} hlm" if hlm else "PDF"), isi


def cek(kode: str, akar: Path | None = None) -> bool:
    """Cetak "OK <KODE> (n hlm)" atau daftar masalah; True bila tidak ada masalah."""
    akar = akar or akar_repo() / "belajar"
    src = sumber(akar, kode)
    t = tanpa_komentar(src.read_text(encoding="utf-8"))
    masalah, peringatan = cek_nomor(t)
    masalah += cek_struktur(t, src.parent.name == "cek-cepat")
    hlm, log = kompilasi(akar, src)
    if hlm is None:
        masalah.append(f"kompilasi gagal:\n{log}")
    else:
        masalah += cek_log(log)
    if masalah:
        print(f"MASALAH {kode}:\n  - " + "\n  - ".join(masalah))
    else:
        print(f"OK {kode} ({hlm})")
    for p in peringatan:
        print(f"  peringatan: {p}")
    return not masalah
