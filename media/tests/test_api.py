import base64
import json

import pytest

from bantu import tulis
from media.jalur import GalatMedia
from media.vo import api


def alignment(teks, dt=0.1):
    return {
        "characters": list(teks),
        "character_start_times_seconds": [i * dt for i in range(len(teks))],
        "character_end_times_seconds": [(i + 1) * dt for i in range(len(teks))],
    }


def test_kata_dari_alignment():
    assert api.kata_dari_alignment(alignment("ab  cd")) == [["ab", 0.0, 0.2], ["cd", 0.4, 0.6]]


class Palsu:
    def __init__(self, sisa=100_000):
        self.sisa, self.kiriman = sisa, []

    def __call__(self, path, data):
        if path == "/user/subscription":
            return {"character_limit": self.sisa, "character_count": 0}
        self.kiriman.append(data)
        return {"audio_base64": base64.b64encode(b"ID3palsu").decode(), "alignment": alignment(data["text"])}


@pytest.fixture
def naskah(proyek_kanal):
    tulis(proyek_kanal.naskah("dbd"), "## S1\nSatu dua. [+1]\n## S2\nTiga empat.\n")
    return proyek_kanal


def test_rekam_scene_yang_belum_ada(naskah):
    palsu = Palsu()
    assert api.jalankan(naskah, "dbd", panggil=palsu) == ["S1", "S2"]
    assert [k["text"] for k in palsu.kiriman] == ["Satu dua.", "Tiga empat."]
    assert palsu.kiriman[0]["model_id"] == api.MODEL
    m = naskah.mentah("dbd")
    assert (m / "S1.mp3").read_bytes() == b"ID3palsu"
    assert json.loads((m / "S2.kata.json").read_text()) == [["Tiga", 0.0, 0.4], ["empat.", 0.5, 1.1]]
    assert (m / "S1.kata.json").stat().st_mtime >= (m / "S1.mp3").stat().st_mtime
    # jalan kedua: semua sudah punya take
    assert api.jalankan(naskah, "dbd", panggil=palsu) == []


def test_cek_tidak_merekam(naskah):
    palsu = Palsu()
    assert api.jalankan(naskah, "dbd", cek=True, panggil=palsu) == []
    assert palsu.kiriman == []


def test_kredit_kurang_ditolak(naskah):
    with pytest.raises(GalatMedia, match="kredit kurang"):
        api.jalankan(naskah, "dbd", panggil=Palsu(sisa=5))


def test_batas_per_jalan(naskah, monkeypatch):
    monkeypatch.setattr(api, "BATAS_JALAN", 10)
    with pytest.raises(GalatMedia, match="batas"):
        api.jalankan(naskah, "dbd", panggil=Palsu())


def test_scene_tidak_dikenal(naskah):
    with pytest.raises(GalatMedia, match="tidak ada di naskah"):
        api.jalankan(naskah, "dbd", ["S9"], panggil=Palsu())
