"""Aset identitas kanal YouTube Matematika untuk Indonesia (T17).

    Logo       foto profil 800×800 (tampil bulat, ±98 px)        -r 800,800
    Banner     2560×1440, isi di area aman tengah 1546×423       -r 2560,1440
    Watermark  150×150, latar transparan                         -t -r 150,150

Render semua + arsip ke gdrive:MUI/identitas (VPS, user mui):  tools/identitas.sh
Manual:  uv run --project ../media --extra render manim -qh -s -r 800,800 tools/identitas.py Logo

Tanda kanal (T17-D02): huruf M berupa garis grafik, titik kuning di tiap sudut
(M = Matematika, grafik = terapan). Palet dari media/src/media/animasi/kanal.py — satu sumber warna.
"""
from manim import *

from media.animasi.kanal import BG, BIRU, KUNING, MUTED, TXT

# Frame mengikuti rasio -r: tinggi 8 satuan, lebar menyesuaikan (1:1 → 8×8, banner → 14,2×8).
config.frame_height = 8
config.frame_width = 8 * config.pixel_width / config.pixel_height
config.background_color = BG

# Sudut M (frame 8×8). Semua titik dalam lingkaran r ≈ 3,5 → aman saat dipotong bulat.
SUDUT_M = [(-2.3, -1.7), (-1.15, 1.7), (0, -0.5), (1.15, 1.7), (2.3, -1.7)]
TEBAL = 34       # ketebalan garis (±0,34 satuan)
R_TITIK = 0.32   # > setengah tebal garis → titik menutup sambungan segmen


def tanda(sumbu=True):
    """Tanda M-grafik. sumbu=True menambah sumbu x–y redup (untuk logo besar)."""
    p = [np.array([x, y, 0.0]) for x, y in SUDUT_M]
    garis = VGroup(*[Line(a, b, stroke_color=BIRU, stroke_width=TEBAL) for a, b in zip(p, p[1:])])
    titik = VGroup(*[Dot(q, radius=R_TITIK, color=KUNING) for q in p])
    g = VGroup(garis, titik)
    if sumbu:
        o = np.array([-2.75, -2.2, 0.0])
        ax = VGroup(
            Line(o, o + 5.5 * RIGHT, stroke_color=MUTED, stroke_width=10, stroke_opacity=0.6),
            Line(o, o + 4.4 * UP, stroke_color=MUTED, stroke_width=10, stroke_opacity=0.6),
        )
        g = VGroup(ax, g)
    return g


class Logo(Scene):
    def construct(self):
        self.add(tanda(sumbu=True))


class Watermark(Scene):
    """Render dengan -t: di luar lingkaran transparan; lingkaran navy agar terbaca di atas video apa pun."""

    def construct(self):
        self.add(Circle(radius=3.95, fill_color=BG, fill_opacity=1, stroke_width=0))
        self.add(tanda(sumbu=False).scale(1.05))


class Banner(Scene):
    # Area aman semua perangkat: 1546×423 px dari 2560×1440 (T17-D03)
    AMAN_W = 1546 / 2560 * config.frame_width   # ±8,59 satuan
    AMAN_H = 423 / 1440 * config.frame_height   # ±2,35 satuan

    def construct(self):
        W, H = config.frame_width, config.frame_height

        # Latar: kisi koordinat redup (penuh di TV, sebagian di desktop/HP)
        kisi = VGroup(
            *[Line([x, -H / 2, 0], [x, H / 2, 0]) for x in np.arange(-8, 8.5, 1)],
            *[Line([-W / 2, y, 0], [W / 2, y, 0]) for y in np.arange(-4, 4.5, 1)],
        ).set_stroke(MUTED, width=1.5, opacity=0.12)
        self.add(kisi)

        # Hiasan kiri–kanan di luar area aman: kurva + titik data (terlihat di strip desktop |y| < 1,17)
        for s in (-1, 1):
            x0, x1 = (4.9, W / 2) if s > 0 else (-W / 2, -4.9)
            f = lambda x: 0.75 * np.sin(1.1 * x)
            kurva = FunctionGraph(f, x_range=[x0, x1], color=BIRU, stroke_width=6, stroke_opacity=0.35)
            xs = np.linspace(x0 + 0.3, x1 - 0.3, 4)
            titik = VGroup(*[Dot([x, f(x), 0], radius=0.09, color=KUNING, fill_opacity=0.55) for x in xs])
            self.add(kurva, titik)

        # Isi di area aman
        judul = Text("Matematika untuk Indonesia", font_size=56, color=TXT, weight=BOLD)
        tagline = Text("Matematika ada di mana-mana.", font_size=40, color=KUNING)
        # Tanpa jadwal: banner tidak perlu dirender ulang saat jadwal berubah (U36)
        ajakan = Text("Tonton videonya, lalu coba sendiri simulatornya.", font_size=28, color=MUTED)
        teks = VGroup(judul, tagline, ajakan).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        m = tanda(sumbu=False)
        skala = teks.height * 0.95 / m.height
        m.scale(skala)
        m[0].set_stroke(width=TEBAL * skala)  # scale() tidak mengubah tebal garis
        isi = VGroup(m, teks).arrange(RIGHT, buff=0.55)
        if isi.width > self.AMAN_W * 0.92:
            isi.scale_to_fit_width(self.AMAN_W * 0.92)
        if isi.height > self.AMAN_H * 0.88:
            isi.scale_to_fit_height(self.AMAN_H * 0.88)
        isi.move_to(ORIGIN)
        self.add(isi)
