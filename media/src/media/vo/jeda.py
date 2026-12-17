"""Sisipkan jeda antar-kalimat ke take VO dan tulis cues.json (asal: jeda_vo.py mui-anim + BMT).

Masukan   naskah.txt (kalimat + jeda [+x]) dan vo/<id>/mentah/S<n>.mp3 + S<n>.kata.json.
Keluaran  vo/<id>/S<n>.wav (audio berjeda) dan cues.json {kode: {kalimat, total, asli, jeda, naskah}}.

Batas kalimat: kata naskah diselaraskan dengan kata bertimestamp (difflib, Ratcliff–Obershelp); batas
kalimat i = (akhir kata cocok terdekat sebelum, awal kata cocok terdekat sesudah). Potongan diletakkan
di tengah hening (silencedetect) yang beririsan dengan sela itu. Model v4 menjeda koma sepanjang titik,
jadi "hening terpanjang" saja tidak andal.

Timestamp kata: dari vo.api (bawaan). Take manual tanpa kata.json: --whisper MODEL (extra [whisper]).
"""

from __future__ import annotations

import difflib
import itertools
import json
import re
import subprocess
from collections.abc import Iterable
from pathlib import Path

from .. import naskah
from ..jalur import GalatMedia, Proyek
from ..naskah import HEAD

SR = 44100


def durasi(src: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)]
    )
    return float(out)


def cari_hening(src: Path, db: float, d: float) -> list[tuple[float, float]]:
    log = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(src),
            "-af",
            f"silencedetect=noise={db}dB:d={d}",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=False,
    ).stderr
    mulai = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    akhir = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return list(zip(mulai, akhir, strict=False))


def norm(w: str) -> str:
    w = re.sub(r"[^\w]", "", w.lower())
    return "er" if w == "r" else w


def kata_bertimestamp(src: Path, whisper: str | None = None) -> list[list]:
    """[[kata, mulai, akhir], ...] dari cache <src>.kata.json (vo.api), atau Whisper bila diminta."""
    cache = src.with_suffix(".kata.json")
    if cache.exists() and cache.stat().st_mtime >= src.stat().st_mtime:
        return json.loads(cache.read_text())
    if whisper is None:
        raise GalatMedia(
            f"{cache.name} tidak ada atau lebih tua dari audio: rekam lewat `media vo`, "
            "atau untuk take manual pakai --whisper small (extra [whisper])"
        )
    kata = _whisper(src, whisper)
    cache.write_text(json.dumps(kata, ensure_ascii=False))
    return kata


_MODEL: dict[str, object] = {}


def _whisper(src: Path, model: str) -> list[list]:  # pragma: no cover - butuh extra [whisper]
    import numpy as np
    from faster_whisper import WhisperModel

    if model not in _MODEL:
        _MODEL[model] = WhisperModel(model, device="cpu", compute_type="int8")
    # decode lewat ffmpeg (bukan PyAV: versi av baru tidak cocok dengan faster-whisper)
    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(src), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True,
        check=True,
    ).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
    seg, _ = _MODEL[model].transcribe(audio, language="id", word_timestamps=True)  # type: ignore[attr-defined]
    return [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in seg for w in s.words]


def batas_kalimat(kal: list[list], kata: list[list]) -> list[tuple[float, float] | None]:
    """Untuk setiap kalimat ke-2 dst.: (akhir kata cocok sebelum batas, awal kata cocok sesudah batas)."""
    tulis: list[str] = []
    awal_kal = []
    for teks, _ in kal:
        awal_kal.append(len(tulis))
        tulis += [norm(w) for w in teks.split() if norm(w)]
    dengar = [norm(w) for w, _, _ in kata]
    peta = {}
    for b in difflib.SequenceMatcher(None, tulis, dengar, autojunk=False).get_matching_blocks():
        for k in range(b.size):
            peta[b.a + k] = b.b + k

    def cari(i: int, arah: int) -> int | None:  # kata naskah terdekat yang cocok
        while 0 <= i < len(tulis) and i not in peta:
            i += arah
        return peta.get(i)

    hasil: list[tuple[float, float] | None] = []
    for i in awal_kal[1:]:
        j_awal, j_akhir = cari(i, +1), cari(i - 1, -1)
        hasil.append(None if j_awal is None or j_akhir is None else (kata[j_akhir][2], kata[j_awal][1]))
    return hasil


def titik_potong(
    batas: list[tuple[float, float] | None], hening, hening_longgar, dur: float
) -> tuple[list[float], list[int]]:
    """Titik potong [0, p_2, ..., dur] + daftar kalimat yang dipotong tanpa hening (bicara mengalir).

    hening_longgar: fungsi tanpa argumen → hening dengan ambang lebih longgar (dihitung bila perlu).
    """
    potong, mengalir = [0.0], []
    longgar = None
    for i, bt in enumerate(batas, start=2):
        if bt is None:
            raise GalatMedia(f"batas kalimat {i} tidak ditemukan — cek apakah take sesuai naskah")
        akhir, awal = bt
        cocok = [(a, b) for a, b in hening if a < awal + 0.15 and b > akhir - 0.15]
        if not cocok:  # ambang lebih longgar & hening sangat pendek di sela kata itu saja
            longgar = hening_longgar() if longgar is None else longgar
            cocok = [(a, b) for a, b in longgar if a < awal + 0.15 and b > akhir - 0.15]
        if not cocok:  # timestamp bisa meleset ±0,3 dtk pada bicara cepat → toleransi lebih lebar
            cocok = [(a, b) for a, b in hening if a < awal + 0.4 and b > akhir - 0.4 and b - a >= 0.15]
        if cocok:
            a, b = max(cocok, key=lambda h: h[1] - h[0])
            potong.append((a + b) / 2)
        else:
            potong.append((akhir + awal) / 2)
            mengalir.append(i)
    potong.append(dur)
    if any(b <= a for a, b in itertools.pairwise(potong)):
        raise GalatMedia(f"urutan potong tidak valid {potong} — cek take")
    return potong, mengalir


def proses(
    p: Proyek,
    id_: str,
    kode: str,
    kal: list[list],
    db: float,
    d: float,
    paksa: bool = False,
    whisper: str | None = None,
) -> dict:
    srcs = sorted(x for x in p.mentah(id_).glob(f"{kode}.*") if not x.name.endswith(".json"))
    if not srcs:
        raise GalatMedia(f"{kode}: berkas vo/{id_}/mentah/{kode}.mp3 tidak ada")
    src = srcs[0]
    dur = durasi(src)
    n = len(kal)
    hening = [(a, b) for a, b in cari_hening(src, db, d) if a > 0.05 and b < dur - 0.05]
    kal = [list(k) for k in kal]
    try:
        potong, mengalir = titik_potong(
            batas_kalimat(kal, kata_bertimestamp(src, whisper)), hening, lambda: cari_hening(src, db + 8, 0.03), dur
        )
    except GalatMedia as e:
        raise GalatMedia(f"{kode}: {e}") from None
    if not paksa:
        for i in mengalir:
            kal[i - 2] = [kal[i - 2][0], 0.0]  # bicara mengalir: jangan sisipkan jeda (mencegah tersendat)

    filt = [f"anullsrc=r={SR}:cl=mono,atrim=0:{HEAD}[h]"]
    label, t, mulai = ["[h]"], HEAD, []
    for i, (a, b) in enumerate(itertools.pairwise(potong)):
        mulai.append(round(t, 2))
        filt.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS[s{i}]")
        label.append(f"[s{i}]")
        t += b - a
        if kal[i][1] > 0:
            filt.append(f"anullsrc=r={SR}:cl=mono,atrim=0:{kal[i][1]}[p{i}]")
            label.append(f"[p{i}]")
            t += kal[i][1]
    filt.append("".join(label) + f"concat=n={len(label)}:v=0:a=1[out]")
    p.vo(id_).mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(src),
            "-filter_complex",
            ";".join(filt),
            "-map",
            "[out]",
            "-ac",
            "1",
            "-ar",
            str(SR),
            str(p.vo(id_) / f"{kode}.wav"),
        ],
        check=True,
    )
    print(f"\n{kode}: {dur:.2f} → {t:.2f} dtk · {n} kalimat")
    for i, (teks, jeda) in enumerate(kal):
        print(f"  {i + 1:>2}  {mulai[i]:6.2f}  +{jeda:.1f}  {teks[:55]}")
    if mengalir:
        print(f"  (kalimat {mengalir}: bicara mengalir tanpa hening — dipotong di sela kata, jeda sebelumnya = 0)")
    return {"kalimat": mulai, "total": round(t, 2), "asli": round(dur, 2), "jeda": [j for _, j in kal]}


def sidik_take(p: Proyek, id_: str, kode: str, lama: dict, teks: str, whisper: str | None) -> dict[str, str]:
    """{"naskah": hash} dari teks yang direkam. Kosong bila tidak diketahui, supaya tidak mengaku cocok.

    Urutan: catatan vo.api → take manual (--whisper, diselaraskan dengan naskah kini) → nilai lama di cues.
    """
    f = p.mentah(id_) / f"{kode}.naskah.json"
    if f.exists():
        return json.loads(f.read_text())
    if whisper is not None:
        return {"naskah": naskah.sidik(teks)}
    return {"naskah": lama["naskah"]} if "naskah" in lama else {}


def jalankan(
    p: Proyek,
    id_: str,
    scene: Iterable[str] = (),
    db: float = -35,
    d: float = 0.08,
    paksa: bool = False,
    whisper: str | None = None,
) -> Path:
    semua = naskah.baca(p.naskah(id_))
    teks = naskah.teks_vo(p.naskah(id_))
    scene = list(scene)
    path_cues = p.cues(id_)
    cues = json.loads(path_cues.read_text()) if path_cues.exists() else {}
    for kode in scene or list(semua):
        if kode not in semua:
            raise GalatMedia(f"scene tidak ada di naskah: {kode}")
        ada = [x for x in p.mentah(id_).glob(f"{kode}.*") if not x.name.endswith(".json")]
        if not scene and not ada:
            print(f"\n{kode}: dilewati (belum ada vo/{id_}/mentah/{kode}.mp3)")
            continue
        sidik = sidik_take(p, id_, kode, cues.get(kode, {}), teks[kode], whisper)
        cues[kode] = proses(p, id_, kode, semua[kode], db, d, paksa, whisper) | sidik
    path_cues.parent.mkdir(parents=True, exist_ok=True)
    path_cues.write_text(json.dumps(cues, indent=1))
    print(f"\nTersimpan: {p.vo(id_)}/*.wav + {path_cues}")
    return path_cues
