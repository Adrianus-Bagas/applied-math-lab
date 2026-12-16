from bantu import tulis
from media import naskah

NASKAH = """# komentar di luar blok
## S1 Pembuka
Harga cabai naik. Kenapa begitu?
[warmly] Mari kita lihat. [+1,5]
## S2
Satu kalimat saja.
# komentar di dalam blok
"""


def test_baca_jeda_bawaan_tanya_khusus_dan_ekor(tmp_path):
    f = tulis(tmp_path / "naskah.txt", NASKAH)
    d = naskah.baca(f)
    assert list(d) == ["S1", "S2"]
    assert d["S1"] == [["Harga cabai naik.", 0.3], ["Kenapa begitu?", 0.6], ["Mari kita lihat.", 1.5]]
    # kalimat terakhir tanpa [+x] → ekor 1,0
    assert d["S2"] == [["Satu kalimat saja.", 1.0]]


def test_teks_vo_tanpa_penanda_jeda_dengan_tag_suara(tmp_path):
    f = tulis(tmp_path / "naskah.txt", NASKAH)
    assert naskah.teks_vo(f)["S1"] == "Harga cabai naik. Kenapa begitu? [warmly] Mari kita lihat."
