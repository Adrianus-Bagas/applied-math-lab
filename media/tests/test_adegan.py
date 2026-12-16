"""Garis waktu scene (media.animasi) dengan Manim palsu: tanpa render, cukup mencatat play() dan add_sound().

Meniru perilaku Manim CE yang penting di sini: wait(d) berjalan lewat play(Wait(run_time=d)).
"""

import importlib
import json
import sys
import types

import numpy as np
import pytest

from bantu import tulis


def _manim_palsu():
    m = types.ModuleType("manim")

    class Konfig:
        frame_width, frame_height, pixel_width, pixel_height, frame_rate = 14.222, 8.0, 1920, 1080, 60
        background_color = None

    class Benda:
        def __init__(self, *a, **k):
            self.width = self.height = 0.0
            self.submobjects = []

        @classmethod
        def set_default(cls, **k):
            pass

    class Animasi:
        def __init__(self, *mob, run_time=1.0, **k):
            self.run_time = run_time

        def get_run_time(self):
            return self.run_time

    class Scene:
        def __init__(self):
            self.mobjects, self.rekaman, self.suara = [], [], []

        def play(self, *anims, run_time=None, **k):
            self.rekaman.append(run_time if run_time is not None else max(a.get_run_time() for a in anims))

        def wait(self, duration=1.0, **k):
            self.play(m.Wait(run_time=duration))

        def add_sound(self, path, **k):
            self.suara.append(path)

    class ThreeDScene(Scene):
        pass

    m.config, m.Scene, m.ThreeDScene, m.DEFAULT_WAIT_TIME = Konfig(), Scene, ThreeDScene, 1.0
    for nama in (
        "Text",
        "MarkupText",
        "Paragraph",
        "MathTex",
        "Tex",
        "SingleStringMathTex",
        "DecimalNumber",
        "Integer",
        "VMobject",
        "ImageMobject",
        "VGroup",
        "RoundedRectangle",
    ):
        setattr(m, nama, type(nama, (Benda,), {}))
    for nama in ("Wait", "FadeIn", "FadeOut"):
        setattr(m, nama, type(nama, (Animasi,), {}))
    for nama, v in {"UP": (0, 1, 0), "DOWN": (0, -1, 0), "LEFT": (-1, 0, 0), "RIGHT": (1, 0, 0)}.items():
        setattr(m, nama, np.array(v, dtype=float))
    m.__all__ = [n for n in vars(m) if not n.startswith("_")]
    anim = types.ModuleType("manim.animation")
    anim2 = types.ModuleType("manim.animation.animation")
    anim2.prepare_animation = lambda a: a
    return {"manim": m, "manim.animation": anim, "manim.animation.animation": anim2}


@pytest.fixture
def animasi(monkeypatch, tmp_path):
    for nama, mod in _manim_palsu().items():
        monkeypatch.setitem(sys.modules, nama, mod)
    for k in ("MEDIA_SUARA", "MUI_SUARA", "BMT_SUARA", "MEDIA_CUES", "MUI_CUES", "BMT_CUES"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("MEDIA_AKAR", str(tmp_path))
    for nama in [n for n in sys.modules if n.startswith("media.animasi")]:
        monkeypatch.delitem(sys.modules, nama)
    kanal = importlib.import_module("media.animasi.kanal")
    belajar = importlib.import_module("media.animasi.belajar")
    return types.SimpleNamespace(kanal=kanal, belajar=belajar, akar=tmp_path)


def test_kanal_play_wait_dan_ke(animasi, capsys):
    k = animasi.kanal

    class S1Hook(k.SceneVO):
        EPISODE, KODE = "dbd", "S1"
        CUES = {"S1": ([0.3, 2.5, 3.0], 5.0)}  # noqa: RUF012

        def construct(self):
            self.mulai()
            self.main(k.FadeIn(), rt=1.0)  # t = 1,0
            self.ke(2)  # tunggu 1,5 → 2,5
            self.play(k.FadeIn(), run_time=0.5)  # play langsung ikut terhitung → 3,0
            self.wait(0.5)  # lewat play(Wait): dihitung sekali → 3,5
            self.ke(3)  # sudah lewat 0,5 dtk → PERINGATAN
            self.selesai()  # tunggu 1,5 → 5,0

    s = S1Hook()
    s.construct()
    assert s.t == pytest.approx(5.0)
    assert sum(s.rekaman) == pytest.approx(5.0)  # durasi video = panjang audio
    assert s.suara == [str(animasi.akar / "vo" / "dbd" / "S1.wav")]
    assert "S1 kalimat 3: animasi terlambat 0.50 dtk" in capsys.readouterr().out


def test_kanal_ke_di_luar_naskah(animasi):
    class S1(animasi.kanal.SceneVO):
        CUES = {"S1": ([0.3], 1.0)}  # noqa: RUF012

    s = S1()
    s.mulai()
    with pytest.raises(SystemExit, match="ke\\(2\\)"):
        s.ke(2)


def test_belajar_mode_vo_dan_tutup(animasi, monkeypatch):
    b = animasi.belajar
    p = b.proyek()
    tulis(p.cues("mg03_proyeksi"), {"S2": {"kalimat": [0.3, 2.0], "total": 4.0}})
    tulis(p.vo("mg03_proyeksi") / "S2.wav", "")

    class S2Bidang(b.SceneBMT):
        def nama_video(self):  # kelas ini tidak tinggal di video/mg03_proyeksi/mg03_proyeksi.py
            return "mg03_proyeksi"

        def construct(self):
            self.mulai()
            self.play(b.FadeIn(), run_time=1.0)
            self.ke(2)
            self.tutup()  # tunggu sampai 4,0 − 0,6 lalu memudar 0,6

    s = S2Bidang()
    s.construct()
    assert s.kode() == "S2"
    assert s.t == pytest.approx(4.0)
    assert sum(s.rekaman) == pytest.approx(4.0)


def test_belajar_menolak_render_vo_tanpa_suara(animasi):
    b = animasi.belajar
    tulis(b.proyek().cues("mg03_proyeksi"), json.dumps({"S1": {"kalimat": [0.3], "total": 1.0}}))

    class S1Masalah(b.SceneBMT):
        def nama_video(self):
            return "mg03_proyeksi"

    with pytest.raises(SystemExit, match=r"S1\.wav tidak ada"):
        S1Masalah().mulai()


def test_shim_mui_dan_bmt_anim(animasi):
    mui = importlib.import_module("mui")
    importlib.reload(mui)
    assert mui.SceneVO is not None
    assert mui.jalur.cues("dbd") == animasi.akar / "episodes" / "dbd" / "cues.json"
    akar = mui.jalur.ROOT
    assert akar == animasi.akar
    bmt = importlib.reload(importlib.import_module("bmt_anim"))
    atas = bmt.KONTEN_ATAS
    assert atas == pytest.approx(3.0)
