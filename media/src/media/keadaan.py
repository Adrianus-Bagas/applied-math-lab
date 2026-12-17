"""Keadaan VO tiap scene, dihitung dari bukti (OTOMASI_V3 §2), dan penggabungan cues dari VPS."""

from __future__ import annotations

import json
from pathlib import Path

from . import naskah
from .jalur import GalatMedia, Proyek


def _baca(f: Path) -> dict:
    return json.loads(f.read_text()) if f.exists() else {}


def vo(p: Proyek, id_: str) -> dict[str, dict]:
    """{kode: {sidik, karakter, vo, take}} untuk scene yang punya teks; kosong bila naskah belum ada.

    vo = "cocok" (cues di git dibuat dari teks naskah ini), "menunggu" (cues yang cocok baru ada di vo/<id>/,
    branch vps/hasil belum digabung), "beda" (naskah berubah atau asal cues tidak diketahui), "belum" (tanpa
    cues). take = audio mentah untuk teks ini sudah ada, jadi tidak perlu membayar rekaman lagi.
    """
    if not p.naskah(id_).exists():
        return {}
    git, rekaman = _baca(p.folder(id_) / "cues.json"), _baca(p.vo(id_) / "cues.json")
    hasil = {}
    for kode, teks in naskah.teks_vo(p.naskah(id_)).items():
        if not teks:  # mis. blok SHORTS yang hanya berisi komentar
            continue
        sidik = naskah.sidik(teks)
        if git.get(kode, {}).get("naskah") == sidik:
            keadaan = "cocok"
        elif rekaman.get(kode, {}).get("naskah") == sidik:
            keadaan = "menunggu"
        else:
            keadaan = "beda" if kode in git or kode in rekaman else "belum"
        mentah = p.mentah(id_)
        take = (mentah / f"{kode}.mp3").exists() and _baca(mentah / f"{kode}.naskah.json").get("naskah") == sidik
        hasil[kode] = {"sidik": sidik, "karakter": len(teks), "vo": keadaan, "take": take}
    return hasil


def gabung(p: Proyek, id_: str, tujuan: str | Path) -> list[str]:
    """Timpa scene di `tujuan` dengan vo/<id>/cues.json; kunci lain (mis. "susunan" Shorts) tetap."""
    baru = _baca(p.vo(id_) / "cues.json")
    if not baru:
        raise GalatMedia(f"vo/{id_}/cues.json tidak ada")
    tujuan = Path(tujuan)
    lama = _baca(tujuan)
    for kode, c in baru.items():  # arsip Drive dari sebelum ada hash: isinya sama, hash di git tetap berlaku
        a = lama.get(kode, {})
        if "naskah" in a and "naskah" not in c and (a["kalimat"], a["total"]) == (c["kalimat"], c["total"]):
            c["naskah"] = a["naskah"]
    tujuan.write_text(json.dumps(lama | baru, indent=1))
    return list(baru)
