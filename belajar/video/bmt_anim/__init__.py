"""Pustaka bersama video Belajar Matematika Terapan (Manim CE).

Video belajar berbeda dari kanal MUI: tanpa VO (pilot T04), narasi berupa keterangan di bawah layar,
tempo lambat, satu konsep per video. Di berkas video:

    from bmt_anim import *

    class S1Masalah(SceneBMT):
        def construct(self):
            self.judul("Kenapa proyeksi?")
            self.ket("Tiga titik data tidak segaris.")
            ...
            self.tutup()

Draf: uv run manim -ql video/mg03_proyeksi/mg03_proyeksi.py S1Masalah  (dari akar repo, PYTHONPATH=video)
"""
from manim import *

# ---------- palet (selaras kelas LaTeX bmt.cls, versi gelap) ----------
BG, TXT, MUTED = "#0F172A", "#E2E8F0", "#94A3B8"
BIRU, KUNING, MERAH, HIJAU = "#38BDF8", "#F59E0B", "#EF4444", "#22C55E"
UNGU = "#A78BFA"

config.background_color = BG
Tex.set_default(color=TXT)
MathTex.set_default(color=TXT)

DETIK_PER_KATA = 0.38   # waktu baca keterangan (tanpa VO)


def teks(s, size=30, warna=TXT, **kw):
    return Text(s, font_size=size, color=warna, **kw)


def rumus(s, size=40, warna=TXT):
    return MathTex(s, font_size=size, color=warna)


def kartu(*baris, lebar=10.5, warna=BIRU):
    """Kotak ringkasan: beberapa baris teks/rumus di dalam bingkai."""
    isi = VGroup(*baris).arrange(DOWN, aligned_edge=LEFT, buff=0.3)
    if isi.width > config.frame_width * 0.85:
        isi.scale_to_fit_width(config.frame_width * 0.85)
    bingkai = RoundedRectangle(corner_radius=0.15, width=max(lebar, isi.width + 0.8),
                               height=isi.height + 0.7, stroke_color=warna, stroke_width=2,
                               fill_color=BG, fill_opacity=0.9)
    isi.move_to(bingkai)
    return VGroup(bingkai, isi)


class _Keterangan:
    """Mixin: judul di atas, keterangan (pengganti VO) di bawah layar."""

    def judul(self, s):
        t = teks(s, 36, BIRU).to_edge(UP, buff=0.4)
        if t.width > config.frame_width * 0.9:
            t.scale_to_fit_width(config.frame_width * 0.9)
        self._tetap(t)
        self.play(FadeIn(t, shift=DOWN * 0.2), run_time=0.6)
        self._judul = t
        return t

    def ket(self, s, tahan=None, warna=TXT):
        """Ganti keterangan bawah; tahan = detik baca (default dari jumlah kata)."""
        baru = teks(s, 26, warna)
        if baru.width > config.frame_width * 0.9:
            baru.scale_to_fit_width(config.frame_width * 0.9)
        baru.to_edge(DOWN, buff=0.35)
        self._tetap(baru)
        lama = getattr(self, "_ket", None)
        if lama is not None:
            self.play(FadeOut(lama, run_time=0.25))
        self.play(FadeIn(baru, run_time=0.35))
        self._ket = baru
        self.wait(tahan if tahan is not None else max(1.5, DETIK_PER_KATA * len(s.split())))
        return baru

    def tutup(self, jeda=1.0):
        self.wait(jeda)
        self.play(*[FadeOut(m) for m in self.mobjects], run_time=0.6)

    def _tetap(self, m):  # di ThreeDScene, teks harus menempel di layar
        if isinstance(self, ThreeDScene):
            self.add_fixed_in_frame_mobjects(m)
            self.remove(m)


class SceneBMT(_Keterangan, Scene):
    pass


class SceneBMT3D(_Keterangan, ThreeDScene):
    pass
