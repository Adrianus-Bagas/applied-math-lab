"""Rekam VO lewat API ElevenLabs (asal: mui-anim T14, BMT T05b). Satu take per scene.

Teks = blok "## S<n>" di naskah.txt tanpa penanda [+x]. Endpoint /with-timestamps memberi waktu per karakter
→ mentah/S<n>.kata.json → vo.jeda memotong di sela kalimat tanpa Whisper.

Rahasia: ELEVENLABS_API_KEY di .env pengguna VPS. Kunci dibatasi per proyek (Text to Speech + User baca,
batas kredit per kunci di dasbor), sehingga jatah kanal dan belajar terpisah.
"""

from __future__ import annotations

import base64
import json
import os
import urllib.error
import urllib.request
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Any

from .. import naskah
from ..jalur import GalatMedia, Proyek

API = "https://api.elevenlabs.io/v1"
SUARA = "2VE0JIz5RaSILHCaAfav"  # Bilqis (standar VO kanal dan belajar)
MODEL = "eleven_v4"
FORMAT = "mp3_44100_128"
BATAS_JALAN = 15000  # karakter maksimum per pemanggilan (rem darurat)

Panggil = Callable[[str, dict | None], Any]


def panggil_http(path: str, data: dict | None = None) -> Any:
    kunci = os.environ.get("ELEVENLABS_API_KEY")
    if not kunci:
        raise GalatMedia("ELEVENLABS_API_KEY tidak ada di .env")
    req = urllib.request.Request(
        API + path,
        headers={"xi-api-key": kunci, "Content-Type": "application/json"},
        data=json.dumps(data).encode() if data is not None else None,
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code} {path}: {e.read().decode(errors='replace')[:300]}") from None


def sisa_kredit(panggil: Panggil = panggil_http) -> int | None:
    """Sisa kredit akun (bukan jatah kunci). None bila kunci tidak punya izin User."""
    try:
        s = panggil("/user/subscription", None)
        return s["character_limit"] - s["character_count"]
    except RuntimeError as e:
        print(f"(sisa kredit tidak terbaca: {e})")
        return None


def kata_dari_alignment(al: dict) -> list[list]:
    """Waktu per karakter → [[kata, mulai, akhir], ...] (dipisah spasi). Format sama dengan cache Whisper."""
    kata: list[list] = []
    buf, t0, t1 = "", 0.0, 0.0
    for c, a, b in zip(
        al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"], strict=True
    ):
        if c.isspace():
            if buf:
                kata.append([buf, round(t0, 3), round(t1, 3)])
            buf = ""
            continue
        if not buf:
            t0 = a
        buf += c
        t1 = b
    if buf:
        kata.append([buf, round(t0, 3), round(t1, 3)])
    return kata


def rekam(p: Proyek, id_: str, kode: str, teks: str, panggil: Panggil = panggil_http) -> Path:
    r = panggil(f"/text-to-speech/{SUARA}/with-timestamps?output_format={FORMAT}", {"text": teks, "model_id": MODEL})
    al = r.get("alignment") or r.get("normalized_alignment")
    if not al:
        raise GalatMedia(f"{kode}: respons tanpa alignment (model {MODEL} tidak mendukung timestamp?)")
    d = p.mentah(id_)
    d.mkdir(parents=True, exist_ok=True)
    mp3 = d / f"{kode}.mp3"
    mp3.write_bytes(base64.b64decode(r["audio_base64"]))
    # cache ditulis SETELAH mp3 → vo.jeda menganggapnya segar (mtime cache ≥ mtime audio)
    (d / f"{kode}.kata.json").write_text(json.dumps(kata_dari_alignment(al), ensure_ascii=False))
    # teks yang benar-benar direkam; vo.jeda menyalinnya ke cues.json (tahap `vo`, OTOMASI_V3 §2)
    (d / f"{kode}.naskah.json").write_text(json.dumps({"naskah": naskah.sidik(teks)}))
    return mp3


def jalankan(
    p: Proyek, id_: str, scene: Iterable[str] = (), cek: bool = False, panggil: Panggil = panggil_http
) -> list[str]:
    """Rekam scene yang diminta (kosong = semua yang belum punya take). Mengembalikan kode yang direkam."""
    f = p.naskah(id_)
    if not f.exists():
        raise GalatMedia(f"{f} tidak ada")
    semua = naskah.teks_vo(f)
    scene = list(scene)
    if scene:
        salah = [s for s in scene if s not in semua]
        if salah:
            raise GalatMedia(f"scene tidak ada di naskah: {salah}")
        target = scene
    else:
        target = [k for k, t in semua.items() if t and not (p.mentah(id_) / f"{k}.mp3").exists()]
    if not target:
        print("Semua scene sudah punya take. Rekam ulang: sebut scene-nya.")
        return []
    perlu = sum(len(semua[k]) for k in target)
    print(f"{id_}: {', '.join(target)} · {perlu} karakter (≈ kredit)")
    if cek:  # tanpa merekam; endpoint baca tidak memakai kredit
        if os.environ.get("ELEVENLABS_API_KEY") or panggil is not panggil_http:
            print(f"Sisa kredit: {sisa_kredit(panggil)}")
        return []
    if perlu > BATAS_JALAN:
        raise GalatMedia(f"DITOLAK: {perlu} > batas {BATAS_JALAN} karakter per jalan")
    sisa = sisa_kredit(panggil)
    if sisa is not None:
        print(f"Sisa kredit: {sisa}")
        if perlu > sisa:
            raise GalatMedia(f"DITOLAK: kredit kurang ({perlu} > {sisa})")
    for k in target:
        mp3 = rekam(p, id_, k, semua[k], panggil)
        print(f"  {k}: {mp3.stat().st_size // 1024} KB")
    if sisa is not None:
        print(f"Sisa kredit setelah rekam: {sisa_kredit(panggil)}")
    return target
