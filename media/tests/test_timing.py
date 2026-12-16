import pytest

from bantu import tulis
from media import waktu
from media.cek import timing

# Soal cek U04 no. 1: cues c = [0; 4,0; 6,5], total 9,0
BELAJAR = """
from bmt_anim import *

class S1Contoh(SceneBMT):
    def construct(self):
        self.mulai()
        self.ke(1)
        self.play(Create(a), run_time=2.0)
        self.play(Create(b), run_time=1.5)
        self.ke(2)
        self.play(Create(c), run_time=3.0)
        self.ke(3)
        self.play(Create(d), run_time=1.0)
        self.tutup()
"""


def jalankan(proyek, id_, kode_py, cues, **kw):
    tulis(proyek.kode(id_), kode_py)
    tulis(proyek.cues(id_), cues)
    return timing.cek(proyek, id_, **kw)


def test_rekurensi_max_plus():
    assert waktu.tunggu(3.5, 4.0) == (4.0, 0.5)
    assert waktu.tunggu(7.0, 6.5) == (7.0, 0.0)  # tidak ada tunggu negatif
    assert waktu.terlambat(7.0, 6.5) == pytest.approx(0.5)
    assert waktu.terlambat(6.55, 6.5) == 0.0  # dalam toleransi


def test_soal_cek_1(proyek_belajar, capsys):
    (h,) = jalankan(proyek_belajar, "contoh", BELAJAR, {"S1": {"kalimat": [0.0, 4.0, 6.5], "total": 9.0}})
    s = h.sim
    assert s.masalah == ["TERLAMBAT S1 kalimat 3: 0.50 dtk (baris 12)"]
    # ruang sebelum kalimat 2 = 0,5; sebelum kalimat 3 = −0,5 (terlambat); sebelum tutup: 8,4 − 8,0
    assert dict((b, a) for a, b in s.sisa) == pytest.approx(
        {"sebelum kalimat 2": 0.5, "sebelum kalimat 3": -0.5, "sebelum tutup": 0.4}
    )
    assert s.t == pytest.approx(9.0)  # tutup menunggu sampai 8,4 lalu memudar 0,6
    assert timing.laporan("contoh", [h]) == 1
    assert "TERLAMBAT S1 kalimat 3" in capsys.readouterr().out


KANAL = """
from mui import *

class DbdVO(SceneVO):
    EPISODE = "dbd"

class S1Hook(DbdVO):
    KODE = "S1"
    def construct(self):
        self.mulai()
        for i in range(3):
            self.main(FadeIn(x), rt=0.5)
        self.ke(2)
        if PORTRAIT:
            self.main(FadeIn(y), rt=5.0)
        else:
            self.ganti(x, FadeIn(y), rt=1.0)
        self.selesai()

class S2Pustaka(SceneDiam):
    KODE = "S2"
    def construct(self):
        self.mulai()
        self.wait(10)

class ShortsDbd(DbdVO):
    KODE = "SHORTS"
    def cues(self):
        return [0.0], 5.0
    def construct(self):
        self.mulai()
        self.ke(1)
"""


def test_gaya_kanal_for_if_portrait_dan_lewati(proyek_kanal):
    cues = {"S1": {"kalimat": [0.3, 2.0], "total": 4.0}}
    hasil = jalankan(proyek_kanal, "dbd", KANAL, cues)
    assert [h.nama for h in hasil] == ["S1Hook"]  # SceneDiam dan cues() sendiri dilewati
    s = hasil[0].sim
    assert s.masalah == []
    assert s.t == pytest.approx(4.0)  # 1,5 → tunggu 2,0 → ganti 1,4 = 3,4 → selesai 4,0
    (p,) = jalankan(proyek_kanal, "dbd", KANAL, cues, portrait=True)
    assert p.sim.masalah == ["TERLAMBAT S1 akhir: 3.00 dtk (baris 18)"]


def test_cues_manual_di_kelas_dasar(proyek_kanal):
    src = """
CUES = {"S1": ([0.3, 1.0], 3.0)}

class GempaVO(SceneVO):
    CUES = CUES

class S1Hook(GempaVO):
    KODE = "S1"
    def construct(self):
        self.mulai()
        self.main(FadeIn(x), rt=2.0)
        self.ke(2)
        self.selesai()
"""
    tulis(proyek_kanal.kode("gempa"), src)
    (h,) = timing.cek(proyek_kanal, "gempa")
    assert h.sim.masalah == ["TERLAMBAT S1 kalimat 2: 1.00 dtk (baris 12)"]


def test_tanpa_akhir_dan_ke_di_luar_naskah(proyek_belajar, capsys):
    src = """
class S2Uji(SceneBMT):
    def construct(self):
        self.mulai()
        self.ke(5)
        self.play(FadeIn(x))
"""
    (h,) = jalankan(proyek_belajar, "uji", src, {"S2": {"kalimat": [0.3, 1.0], "total": 3.0}})
    assert h.sim.masalah == ["SALAH S2 ke(5): hanya ada 2 kalimat (baris 5)"]
    assert timing.laporan("uji", [h]) == 2  # + tidak ada tutup()
    out = capsys.readouterr().out
    assert "tidak ada self.selesai()/self.tutup()" in out
    assert "play() tanpa durasi" in out


def test_cues_belum_ada(proyek_belajar):
    (h,) = jalankan(proyek_belajar, "uji", BELAJAR, {})
    assert h.sim is None
    assert timing.laporan("uji", [h]) == 1
