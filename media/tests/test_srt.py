import pytest

from bantu import tulis
from media import srt


@pytest.mark.parametrize(
    ("vo", "layar"),
    [
        ("naik tiga puluh lima persen", "naik 35%"),
        ("nol koma enam", "0,6"),
        ("pada Februari dua ribu dua puluh enam", "pada Februari 2026"),
        ("delapan ribu rupiah", "8.000 rupiah"),
        ("dua, kali tiga, kali lima, kali tujuh", "2 × 3 × 5 × 7"),
        ("tiga ekor ayam", "tiga ekor ayam"),
        ("model er nol", "model R nol"),
    ],
)
def test_layar(vo, layar):
    assert srt.layar(vo) == layar


def test_buat_dari_cues_tanpa_render(proyek_kanal, tmp_path):
    p = proyek_kanal
    tulis(p.naskah("uji"), "## S1\nSatu dua. Tiga empat.\n")
    tulis(p.cues("uji"), {"S1": {"kalimat": [0.3, 2.0], "total": 4.0, "jeda": [0.3, 1.0]}})
    keluar = tmp_path / "uji.srt"
    assert srt.buat(p, "uji", ["S1Hook", "S9Pustaka"], keluar) == 2
    assert keluar.read_text().splitlines()[:3] == ["1", "00:00:00,300 --> 00:00:01,650", "Satu dua."]
