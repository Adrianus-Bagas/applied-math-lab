"""Grafik penawaran–permintaan & cobweb (asal: cabai.py T7; untuk episode pangan)."""

from manim import *

from .kanal import *
from .komponen import *


def grafik(x_len=6.0, y_len=5.2, size=20):
    ax = Axes(
        x_range=[0, 10, 1],
        y_range=[0, 10, 1],
        x_length=x_len,
        y_length=y_len,
        axis_config={"color": MUTED, "include_ticks": False},
    )
    lx = (
        Text("jumlah cabai", font_size=size, color=MUTED).next_to(ax.x_axis, DOWN, buff=0.15).align_to(ax.x_axis, RIGHT)
    )
    ly = Text("harga", font_size=size, color=MUTED).next_to(ax.y_axis, UP, buff=0.1).align_to(ax.y_axis, LEFT)
    return ax, VGroup(lx, ly)


def penawaran(ax, s=0.9, geser=0.0, color=BIRU):
    """Garis penawaran P = s·Q + geser (geser > 0 = pasokan berkurang, garis ke kiri)."""
    q_maks = min(10.0, (10.0 - geser) / s)
    return ax.plot(lambda q: s * q + geser, x_range=[0, q_maks], color=color, stroke_width=4)


def permintaan(ax, a=10.0, b=1.0, color=HIJAU):
    """Garis permintaan P = a − b·Q, dipotong agar tetap di dalam sumbu."""
    q0, q1 = max(0.0, (a - 10.0) / b), min(10.0, a / b)
    return ax.plot(lambda q: a - b * q, x_range=[q0, q1], color=color, stroke_width=4)


def garis_harga(ax, q, p, color):
    return VGroup(
        DashedLine(ax.c2p(0, p), ax.c2p(q, p), color=color, stroke_width=2), Dot(ax.c2p(q, p), color=color, radius=0.08)
    )


def jaring(ax, a, b, s, p0, n, color=KUNING, sw=3):
    """Langkah cobweb: harga P → petani menanam → panen Q = P/s (garis penawaran)
    → harga baru P' = a − bQ (garis permintaan). Mengembalikan [(mendatar, tegak), ...]."""
    seg, p, q_lalu = [], p0, (a - p0) / b
    for _ in range(n):
        q = p / s
        p_baru = a - b * q
        h = Line(ax.c2p(q_lalu, p), ax.c2p(q, p), color=color, stroke_width=sw)
        v = Line(ax.c2p(q, p), ax.c2p(q, p_baru), color=color, stroke_width=sw)
        seg.append((h, v))
        p, q_lalu = p_baru, q
    return seg


def panel_jaring(a, b, s, p0, n, x_len, y_len, warna_d):
    ax, lab = grafik(x_len, y_len, size=16)
    S = penawaran(ax, s)
    D = permintaan(ax, a, b, warna_d)
    seg = jaring(ax, a, b, s, p0, n)
    jar = VGroup(*[m for hv in seg for m in hv])
    return VGroup(ax, lab, S, D), jar
