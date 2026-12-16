"""Scene video belajar (asal: bmt_anim). API sama dengan bmt_anim lama:

    from bmt_anim import *     # atau: from media.animasi.belajar import *

    class S1Masalah(SceneBMT):          # KODE "S1" dan nama video diambil otomatis
        def construct(self):
            self.mulai()                 # mode VO: audio + cues (tanpa mulai() = mode keterangan lama)
            self.judul("Kenapa proyeksi?")
            self.ke(2)
            self.play(Create(ax), run_time=1.2)   # selalu beri run_time (dihitung cek timing)
            self.ket("Tiga titik, satu garis?")
            self.tutup()

TATA LETAK: pita judul (atas, PITA_ATAS) · area konten y ∈ [KONTEN_BAWAH, KONTEN_ATAS] · pita keterangan
(bawah, PITA_BAWAH). Konten masuk lewat self.area() / kolom_kiri() / kolom_kanan(). cek_layar() setelah
setiap play() memeriksa keluar layar, masuk pita, teks menimpa teks, dan objek 3D hasil proyeksi.
"""

import inspect
import json
import re
from pathlib import Path

from manim import *

from .. import jalur as _jalur
from ..waktu import RT_JUDUL, RT_KET, RT_TUTUP
from .adegan import *
from .tata import *

Tex.set_default(color=TXT)
MathTex.set_default(color=TXT)

DETIK_PER_KATA = 0.38  # waktu baca keterangan (tanpa VO)

# ---------- zona layar (frame 14,2 × 8) ----------
PITA_ATAS = 1.0
PITA_BAWAH = 0.95
JARAK = 0.12
KONTEN_ATAS = config.frame_height / 2 - PITA_ATAS  # 3,0
KONTEN_BAWAH = -config.frame_height / 2 + PITA_BAWAH  # -3,05


def proyek():
    return _jalur.proyek("belajar")


def teks(s, size=30, warna=TXT, **kw):
    return Text(s, font_size=size, color=warna, **kw)


def rumus(s, size=40, warna=TXT):
    return MathTex(s, font_size=size, color=warna)


def kartu(*baris, lebar=10.5, warna=BIRU):
    """Kotak ringkasan: beberapa baris teks/rumus di dalam bingkai."""
    isi = VGroup(*baris).arrange(DOWN, aligned_edge=LEFT, buff=0.3)
    if isi.width > config.frame_width * 0.85:
        isi.scale_to_fit_width(config.frame_width * 0.85)
    bingkai = RoundedRectangle(
        corner_radius=0.15,
        width=max(lebar, isi.width + 0.8),
        height=isi.height + 0.7,
        stroke_color=warna,
        stroke_width=2,
        fill_color=BG,
        fill_opacity=0.9,
    )
    isi.move_to(bingkai)
    return VGroup(bingkai, isi)


def pas_area(mob, lebar=0.92, kiri=None, kanan=None):
    """Perkecil mob agar muat di area konten, lalu geser ke dalam batas vertikal (dan kolom bila diberi)."""
    tinggi = KONTEN_ATAS - KONTEN_BAWAH - 2 * JARAK
    maks_lebar = config.frame_width * lebar if kiri is None else (kanan - kiri)
    if mob.width > maks_lebar:
        mob.scale_to_fit_width(maks_lebar)
    if mob.height > tinggi:
        mob.scale_to_fit_height(tinggi)
    if mob.get_top()[1] > KONTEN_ATAS - JARAK:
        mob.shift(DOWN * (mob.get_top()[1] - (KONTEN_ATAS - JARAK)))
    if mob.get_bottom()[1] < KONTEN_BAWAH + JARAK:
        mob.shift(UP * ((KONTEN_BAWAH + JARAK) - mob.get_bottom()[1]))
    if kiri is not None:
        mob.shift(RIGHT * ((kiri + kanan) / 2 - mob.get_center()[0]))
    return mob


class _Keterangan(AdeganVO):
    """Mixin: judul di atas, keterangan di bawah, area konten di tengah, cek tabrakan."""

    CEK_TABRAKAN = True
    KONTEN_ATAS = KONTEN_ATAS
    KONTEN_BAWAH = KONTEN_BAWAH

    # ----- mode VO -----
    def nama_video(self):
        return Path(inspect.getfile(type(self))).stem

    def kode(self):
        m = re.match(r"S(\d+)", type(self).__name__)
        if not m:
            raise SystemExit(f"{type(self).__name__}: nama kelas scene harus berawalan S<n>")
        return f"S{m.group(1)}"

    def mulai(self):
        """Aktifkan mode VO: baca waktu kalimat + pasang audio vo/<vid>/S<n>.wav. Panggil di baris pertama."""
        p, vid, kode = proyek(), self.nama_video(), self.kode()
        f = p.cues(vid)
        data = json.loads(f.read_text()) if f.exists() else {}
        if kode not in data:
            raise SystemExit(f"{vid} {kode}: waktu kalimat belum ada di {f}; rekam dulu (media vo, media jeda)")
        wav = p.vo(vid) / f"{kode}.wav"
        if PAKAI_SUARA and not wav.exists():  # jangan pernah merender video VO tanpa suara
            raise SystemExit(f"{wav} tidak ada (ambil dari Drive: gdrive:BMT/vo/{vid}/)")
        self.pasang_vo(data[kode]["kalimat"], data[kode]["total"], wav)

    # ----- zona -----
    def area(self, mob, lebar=0.92):
        return pas_area(mob, lebar)

    def kolom_kiri(self, mob, batas=0.5):
        return pas_area(mob, kiri=-config.frame_width / 2 + 0.4, kanan=batas - JARAK)

    def kolom_kanan(self, mob, batas=0.5):
        return pas_area(mob, kiri=batas + JARAK, kanan=config.frame_width / 2 - 0.4)

    # ----- teks tetap -----
    def judul(self, s):
        t = teks(s, 36, BIRU)
        if t.width > config.frame_width * 0.9:
            t.scale_to_fit_width(config.frame_width * 0.9)
        t.move_to(UP * (config.frame_height / 2 - PITA_ATAS / 2))
        self._tetap(t)
        self._judul = t  # dicatat dulu: saat FadeIn ia sudah dikenal sebagai teks tetap
        self.play(FadeIn(t, shift=DOWN * 0.2), run_time=RT_JUDUL)
        return t

    def ket(self, s, tahan=None, warna=TXT):
        """Ganti keterangan bawah. Mode VO: s = kata kunci, tidak ditahan (kecuali tahan diberi)."""
        baru = teks(s, 26, warna)
        if baru.width > config.frame_width * 0.9:
            baru.scale_to_fit_width(config.frame_width * 0.9)
        baru.move_to(DOWN * (config.frame_height / 2 - PITA_BAWAH / 2))
        self._tetap(baru)
        lama, self._ket = self._ket, baru
        if lama is not None:
            self._keluar = (lama,)
            self.play(FadeOut(lama), run_time=0.25)
            self._keluar = ()
            self.play(FadeIn(baru), run_time=RT_KET - 0.25)
        else:
            self.play(FadeIn(baru), run_time=RT_KET)
        if self._vo:
            if tahan:
                self.wait(tahan)
        else:
            self.wait(tahan if tahan is not None else max(1.5, DETIK_PER_KATA * len(s.split())))
        return baru

    def tutup(self, jeda=1.0):
        """Akhiri scene: semua objek memudar. Mode VO: menunggu sampai VO selesai (jeda diabaikan)."""
        if self._vo:
            self.tunggu_sampai(self.total - RT_TUTUP, "akhir")
        else:
            self.wait(jeda)
        self.play(*[FadeOut(m) for m in self.mobjects], run_time=RT_TUTUP)
        self._judul = self._ket = None

    def _tetap(self, m):  # di ThreeDScene, teks harus menempel di layar
        if isinstance(self, ThreeDScene):
            self.add_fixed_in_frame_mobjects(m)
            self.remove(m)


class SceneBMT(_Keterangan, Scene):
    pass


class SceneBMT3D(_Keterangan, ThreeDScene):
    pass
