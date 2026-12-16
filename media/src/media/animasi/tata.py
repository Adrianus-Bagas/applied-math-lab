"""Palet, konfigurasi frame, dan utilitas tata letak bersama (asal: mui/base.py + bmt_anim)."""

from manim import *

# ---------- palet (selaras kelas LaTeX bmt.cls, versi gelap) ----------
BG, TXT, MUTED = "#0F172A", "#E2E8F0", "#94A3B8"
BIRU, KUNING, MERAH, HIJAU = "#38BDF8", "#F59E0B", "#EF4444", "#22C55E"
UNGU = "#A78BFA"

config.background_color = BG

# Render 9:16 (-r 1080,1920): Manim tidak menyesuaikan lebar frame → frame 4,5 × 8 satuan (T7-D08 kanal).
PORTRAIT = config.pixel_height > config.pixel_width
if PORTRAIT:
    config.frame_width = config.frame_height * config.pixel_width / config.pixel_height
ZONA_BAWAH_PORTRAIT = 0.20  # porsi bawah layar Shorts yang tertutup UI YouTube (T7-D04)


def pas_layar(mob, lebar=0.9, tinggi=0.6):
    """Perkecil objek agar muat dalam porsi layar (lebar, tinggi relatif frame)."""
    if mob.width > config.frame_width * lebar:
        mob.scale_to_fit_width(config.frame_width * lebar)
    if mob.height > config.frame_height * tinggi:
        mob.scale_to_fit_height(config.frame_height * tinggi)
    return mob


def di_atas_zona_bawah(mob, jarak=0.1):
    """Shorts: perkecil objek (bertumpu di tepi atas) agar tidak masuk zona 20% bawah. Di 16:9 tidak berbuat apa-apa."""
    if not PORTRAIT:
        return mob
    batas = -config.frame_height / 2 + ZONA_BAWAH_PORTRAIT * config.frame_height + jarak
    if mob.get_bottom()[1] < batas < mob.get_top()[1]:
        mob.scale((mob.get_top()[1] - batas) / mob.height, about_edge=UP)
    return mob


def zona(atas_mob, bawah_mob, jarak=0.25):
    """Zona aman vertikal di antara dua objek → (y_atas, y_bawah, y_tengah, tinggi)."""
    atas = atas_mob.get_bottom()[1] - jarak
    bawah = bawah_mob.get_top()[1] + jarak
    return atas, bawah, (atas + bawah) / 2, atas - bawah
