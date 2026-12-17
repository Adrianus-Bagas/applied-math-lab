import json

from bantu import tulis
from media import cli, keadaan, naskah
from media.vo import jeda

NASKAH = "## S1\nSatu dua. [+1]\n## S2\nTiga empat.\n## S3\nLima.\n## SHORTS\n# dipotong dari S1\n"


def test_sidik_hanya_bergantung_pada_teks_yang_direkam(tmp_path):
    a = naskah.teks_vo(tulis(tmp_path / "a.txt", "## S1\nSatu dua. [+1]\n"))["S1"]
    b = naskah.teks_vo(tulis(tmp_path / "b.txt", "## S1 judul lain\n# catatan\nSatu   dua. [+2.5]\n"))["S1"]
    assert naskah.sidik(a) == naskah.sidik(b) != naskah.sidik("Satu tiga.")


def test_keadaan_vo(proyek_kanal):
    p = proyek_kanal
    tulis(p.naskah("dbd"), NASKAH)
    tulis(p.folder("dbd") / "cues.json", {"S1": {"naskah": naskah.sidik("Satu dua.")}, "S2": {"total": 1}})
    k = keadaan.vo(p, "dbd")
    assert {s: x["vo"] for s, x in k.items()} == {"S1": "cocok", "S2": "beda", "S3": "belum"}
    # rekaman baru di vo/ belum sampai ke git
    tulis(p.vo("dbd") / "cues.json", {"S2": {"naskah": naskah.sidik("Tiga empat.")}})
    assert keadaan.vo(p, "dbd")["S2"]["vo"] == "menunggu"
    assert keadaan.vo(p, "baru") == {}
    # take ada tetapi jeda gagal: cukup jeda ulang
    tulis(p.mentah("dbd") / "S3.mp3", "ID3")
    tulis(p.mentah("dbd") / "S3.naskah.json", {"naskah": naskah.sidik("Lima.")})
    assert [x["take"] for x in keadaan.vo(p, "dbd").values()] == [False, False, True]


def test_gabung_mempertahankan_hash_bila_isinya_sama(proyek_kanal, tmp_path):
    p = proyek_kanal
    c = {"kalimat": [0.3], "total": 2.0}
    tulis(p.vo("dbd") / "cues.json", {"S1": c, "S2": c | {"total": 3.0}})
    f = tulis(tmp_path / "c.json", {"S1": c | {"naskah": "a"}, "S2": c | {"naskah": "b"}})
    keadaan.gabung(p, "dbd", f)
    hasil = json.loads(f.read_text())
    assert hasil["S1"]["naskah"] == "a"
    assert "naskah" not in hasil["S2"]


def test_gabung_dan_cli(proyek_kanal, tmp_path, capsys):
    p = proyek_kanal
    tulis(p.naskah("dbd"), NASKAH)
    tulis(p.vo("dbd") / "cues.json", {"S2": {"total": 2.0}})
    f = tulis(tmp_path / "cues.json", {"S1": {"total": 1.0}, "S2": {"total": 9.0}, "ShortsDbd": {"susunan": []}})
    assert cli.jalankan(["gabung", "kanal", "dbd", str(f), "--akar", str(tmp_path)]) == 0
    assert json.loads(f.read_text()) == {"S1": {"total": 1.0}, "S2": {"total": 2.0}, "ShortsDbd": {"susunan": []}}
    capsys.readouterr()
    assert cli.jalankan(["naskah", "kanal", "dbd", "baru", "--akar", str(tmp_path)]) == 0
    assert list(json.loads(capsys.readouterr().out)["dbd"]) == ["S1", "S2", "S3"]


def test_jeda_tidak_mengaku_cocok_tanpa_bukti(proyek_kanal):
    p = proyek_kanal
    assert jeda.sidik_take(p, "dbd", "S1", {}, "Satu dua.", None) == {}
    assert jeda.sidik_take(p, "dbd", "S1", {"naskah": "lama"}, "Satu dua.", None) == {"naskah": "lama"}
    assert jeda.sidik_take(p, "dbd", "S1", {}, "Satu dua.", "small") == {"naskah": naskah.sidik("Satu dua.")}
    tulis(p.mentah("dbd") / "S1.naskah.json", {"naskah": "rekaman"})
    assert jeda.sidik_take(p, "dbd", "S1", {"naskah": "lama"}, "Satu dua.", None) == {"naskah": "rekaman"}
