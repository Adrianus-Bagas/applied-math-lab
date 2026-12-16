"""Lokasi berkas per proyek. Tanpa Manim, jadi dipakai semua alat (cloud, CI, VPS).

Dua profil, struktur folder dipertahankan apa adanya dari repo lama (LAB-ADR-016 §1):

    kanal/   (asal mui-anim)                 belajar/   (asal belajar-matematika-terapan)
      episodes/<id>/  <id>.py, naskah.txt,     video/<id>/   <id>.py, naskah.txt, cues.json
                      cues.json, aset/
      vo/<id>/        mentah/S<n>.mp3 + S<n>.kata.json, S<n>.wav, [cues.json]   (Drive, bukan git)
      keluaran/<id>/  render final, Shorts, .srt                                (Drive, bukan git)
      media/          cache Manim                                               (lokal)
      sfx/            efek suara (kanal)

Akar proyek: argumen `akar`, atau env MEDIA_AKAR, atau <akar repo>/<nama>. Akar repo: env MEDIA_REPO,
atau folder pertama (dari folder kerja ke atas, lalu dari lokasi paket ini) yang berisi media/pyproject.toml.
`akar` eksplisit juga dipakai untuk menunjuk repo lama (mui-anim, BMT) saat uji regresi.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from pathlib import Path

POLA_ID = re.compile(r"[a-z0-9_]{2,40}")

# nama profil → (folder konten, env lama yang memindahkan cues.json ke vo/<id>/)
PROFIL = {"kanal": ("episodes", "MUI_CUES"), "belajar": ("video", "BMT_CUES")}


class GalatMedia(Exception):
    """Galat yang pesannya ditujukan ke pengguna (CLI mencetaknya tanpa traceback)."""


def sah(id_: str) -> str:
    if not POLA_ID.fullmatch(id_):
        raise GalatMedia(f"DITOLAK: nama episode/video tidak sah: {id_!r}")
    return id_


def akar_repo() -> Path:
    if os.environ.get("MEDIA_REPO"):
        return Path(os.environ["MEDIA_REPO"]).resolve()
    for awal in (Path.cwd(), Path(__file__).resolve()):
        for p in (awal, *awal.parents):
            if (p / "media" / "pyproject.toml").is_file():
                return p
    raise GalatMedia("akar repo tidak ditemukan: set MEDIA_REPO atau jalankan dari dalam monorepo")


@dataclass(frozen=True)
class Proyek:
    nama: str
    akar: Path
    konten: str
    env_cues: str

    def folder(self, id_: str) -> Path:
        return self.akar / self.konten / id_

    def kode(self, id_: str) -> Path:
        return self.folder(id_) / f"{id_}.py"

    def naskah(self, id_: str) -> Path:
        return self.folder(id_) / "naskah.txt"

    def cues(self, id_: str) -> Path:
        # VPS (tahap vo): cues.json ditulis di vo/<id>/ supaya salinan repo VPS tetap bersih;
        # runner yang memasukkannya ke git (branch vps/hasil, LAB-ADR-016 §2).
        if "vo" in (os.environ.get("MEDIA_CUES"), os.environ.get(self.env_cues)):
            return self.vo(id_) / "cues.json"
        return self.folder(id_) / "cues.json"

    def aset(self, id_: str, nama: str) -> Path:
        return self.folder(id_) / "aset" / nama

    def vo(self, id_: str) -> Path:
        return self.akar / "vo" / id_

    def mentah(self, id_: str) -> Path:
        return self.vo(id_) / "mentah"

    def keluaran(self, id_: str) -> Path:
        return self.akar / "keluaran" / id_

    def render(self, id_: str, res: str = "1080p60") -> Path:
        return self.akar / "media" / "videos" / id_ / res

    def sfx(self, nama: str) -> Path:
        return self.akar / "sfx" / f"{nama}.mp3"


def proyek(nama: str, akar: str | Path | None = None) -> Proyek:
    if nama not in PROFIL:
        raise GalatMedia(f"proyek tidak dikenal: {nama!r} (pilihan: {', '.join(PROFIL)})")
    konten, env = PROFIL[nama]
    if akar is None:
        akar = os.environ.get("MEDIA_AKAR") or akar_repo() / nama
    return Proyek(nama, Path(akar).resolve(), konten, env)
