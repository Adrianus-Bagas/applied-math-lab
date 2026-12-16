"""Komponen teks & kartu bersama (asal: cabai.py T7, weton.py T8c)."""
from manim import *
import numpy as np

from .base import *


def teks(s, size=28, color=TXT, lebar=0.9):
    return pas_layar(Text(s, font_size=size, color=color, line_spacing=0.8), lebar=lebar)


def kartu_tag(tag, isi, color, w=10.0, size=28):
    isi_t = Text(isi, font_size=size, color=TXT, line_spacing=0.8)
    if isi_t.width > w * 0.9:
        isi_t.scale_to_fit_width(w * 0.9)
    kotak = RoundedRectangle(corner_radius=0.15, width=w, height=isi_t.height + 0.85,
                             color=color, stroke_width=3)
    tag_t = Text(tag, font_size=18, color=color, weight=BOLD)
    tag_t.move_to(kotak.get_corner(UL) + np.array([tag_t.width / 2 + 0.2, -0.22, 0]))
    isi_t.move_to(kotak).shift(DOWN * 0.12)
    return VGroup(kotak, tag_t, isi_t)


def label_pojok(s, color=MUTED, size=20):
    return Text(s, font_size=size, color=color).to_corner(UR, buff=0.25)


def sumber(s, size=18):
    return Text(s, font_size=size, color=MUTED).to_corner(DR, buff=0.25)


def chip(s, color=TXT, size=24):
    t = Text(s, font_size=size, color=color)
    return VGroup(RoundedRectangle(corner_radius=0.12, width=t.width + 0.4, height=t.height + 0.3,
                                   color=color, stroke_width=2), t)


def tag_andai():
    tag = VGroup(Text("ANDAI-ANDAI", font_size=24, color=KUNING, weight=BOLD))
    tag.add(SurroundingRectangle(tag[0], color=KUNING, buff=0.12, corner_radius=0.08))
    return tag.to_corner(UR, buff=0.3)
