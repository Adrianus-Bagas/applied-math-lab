"""Ikon geometri bersama (asal: cabai.py T7; dipakai trailer)."""

import numpy as np
from manim import *

from .kanal import *


def cabai_ikon(s=1.0, tegak=True):
    """Cabai merah: badan meruncing & melengkung, kilap, kelopak & tangkai hijau.
    tegak=True: tangkai di atas, ujung runcing ke bawah (tinggi ±2 × s); False: mendatar (lebar ±2 × s)."""
    t = np.linspace(0, 1, 60)
    c = np.stack([2.2 * t, -0.75 * t**2.3], axis=1)  # garis tengah melengkung ke bawah
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    n = np.stack([-d[:, 1], d[:, 0]], axis=1)
    w = 0.30 * np.clip(t / 0.06, 0, 1) ** 0.5 * (1 - t) ** 0.75 + 0.012  # bahu membulat → ujung runcing
    tepi = np.vstack([c + n * w[:, None], (c - n * w[:, None])[::-1]])
    titik = [np.array([x, y, 0.0]) for x, y in tepi]
    badan = Polygon(*titik, color=MERAH, fill_opacity=1, stroke_color="#B91C1C", stroke_width=3 * s)
    k = slice(8, 35)
    kilap = VMobject(stroke_color=WHITE, stroke_opacity=0.4, stroke_width=5 * s)
    kilap.set_points_smoothly([np.array([x, y, 0.0]) for x, y in c[k] + n[k] * w[k, None] * 0.45])
    tutup = Ellipse(width=0.22, height=0.66, color=HIJAU, fill_opacity=1, stroke_width=0).move_to([-0.03, 0, 0])
    kelopak = VGroup(
        *[
            Polygon(
                [-0.02, a + 0.09, 0],
                [0.22, a * 0.6, 0],
                [-0.02, a - 0.09, 0],
                color="#16A34A",
                fill_opacity=1,
                stroke_width=0,
            )
            for a in (0.22, 0.0, -0.22)
        ]
    )
    tangkai = CubicBezier(
        [-0.1, 0, 0], [-0.4, 0.05, 0], [-0.45, 0.35, 0], [-0.3, 0.55, 0], color=HIJAU, stroke_width=10 * s
    )
    g = VGroup(tangkai, badan, kilap, tutup, kelopak)
    if tegak:
        g.rotate(-PI / 2, about_point=ORIGIN)
    return g.scale(0.7 * s).move_to(ORIGIN)


def bibit_ikon(s=1.0):
    batang = Line(DOWN * 0.45 * s, UP * 0.2 * s, color=HIJAU, stroke_width=6 * s)
    d1 = Ellipse(width=0.5 * s, height=0.22 * s, color=HIJAU, fill_opacity=1, stroke_width=0).rotate(0.5)
    d2 = d1.copy().rotate(-1.0)
    d1.move_to(UP * 0.25 * s + LEFT * 0.2 * s)
    d2.move_to(UP * 0.25 * s + RIGHT * 0.2 * s)
    return VGroup(batang, d1, d2)


def hujan_ikon(s=1.0):
    awan = VGroup(
        Circle(0.35 * s).shift(LEFT * 0.38 * s),
        Circle(0.45 * s).shift(UP * 0.15 * s),
        Circle(0.35 * s).shift(RIGHT * 0.4 * s),
    )
    awan.set_fill(MUTED, 1).set_stroke(width=0)
    tetes = VGroup(
        *[
            Line(UP * 0.15 * s, DOWN * 0.15 * s, color=BIRU, stroke_width=5).move_to([x * s, -0.62 * s, 0])
            for x in (-0.4, 0.0, 0.4)
        ]
    )
    return VGroup(awan, tetes)


def bulan_ikon(s=1.0):
    return Difference(
        Circle(radius=0.5 * s),
        Circle(radius=0.45 * s).shift(RIGHT * 0.28 * s + UP * 0.12 * s),
        color=KUNING,
        fill_opacity=1,
        stroke_width=0,
    )
