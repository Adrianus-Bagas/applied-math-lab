import subprocess

from bantu import tulis
from media.cek import layar


def test_scene_render_dan_ringkas():
    src = (
        "class S2B:\n    def construct(self): pass\nclass S1A:\n    def construct(self): pass\nclass Bantu:\n    pass\n"
    )
    assert layar.scene_render(src) == ["S1A", "S2B"]
    keluar = "PERINGATAN S1 t=1.0: 'x' keluar layar\nPERINGATAN S1 t=2.0: 'x' keluar layar\nlain\n"
    assert layar.ringkas(keluar) == ["PERINGATAN S1 t=1.0: 'x' keluar layar"]


def test_akar_proyek_diteruskan_ke_manim(proyek_belajar, monkeypatch):
    tulis(proyek_belajar.kode("mg03_proyeksi"), "class S1Masalah:\n    def construct(self): pass\n")
    panggilan = []

    def palsu(cmd, cwd, env, memori_gb):
        panggilan.append({"cwd": cwd, "env": env, "memori_gb": memori_gb})
        return subprocess.CompletedProcess(cmd, 0, "", "")

    monkeypatch.setattr(layar, "_jalankan", palsu)
    assert layar.cek(proyek_belajar, "mg03_proyeksi") == 0
    (kw,) = panggilan
    assert kw["env"]["MEDIA_AKAR"] == str(proyek_belajar.akar)
    assert kw["env"]["MEDIA_SUARA"] == "0"
    assert kw["cwd"] == proyek_belajar.akar
    assert kw["memori_gb"] == 2.0


def test_scene_macet_dilaporkan_dengan_letaknya(proyek_belajar, monkeypatch, capsys):
    tulis(proyek_belajar.kode("mg03_proyeksi"), "class S2Garis:\n    def construct(self): pass\n")
    jejak = 'Timeout (0:10:00)!\nThread 0x1 (most recent call first):\n  File "/x/adegan.py", line 9 in cek_layar\n'

    def palsu(cmd, cwd, env, memori_gb):
        return subprocess.CompletedProcess(cmd, 1, "", jejak)

    monkeypatch.setattr(layar, "_jalankan", palsu)
    assert layar.cek(proyek_belajar, "mg03_proyeksi") == 1
    out = capsys.readouterr().out
    assert "S2Garis: 1 peringatan" in out
    assert "MACET: lewat 300 dtk" in out
    assert 'adegan.py", line 9 in cek_layar' in out
