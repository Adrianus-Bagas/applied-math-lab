"""Modul bersama Matematika untuk Indonesia: palet, utilitas layout, dan SceneVO.

Pakai di file episode:
    from manim import *
    from mui import *

    class DbdVO(SceneVO):
        EPISODE = "dbd"      # audio vo/dbd/S1.wav …, timing episodes/dbd/cues.json (hasil jeda_vo.py)
        # CUES = {...}       # opsional: isi manual seperti gempa.py

    class S1Hook(DbdVO):
        KODE = "S1"
        def construct(self):
            self.mulai()
            self.ke(1)                 # tunggu kalimat 1
            self.main(Write(...), rt=1.2)
            self.selesai()

Matikan suara (mis. saat uji layout): MUI_SUARA=0 uv run manim -ql episodes/dbd/dbd.py S1Hook
Cek layar tanpa render: uv run python tools/cek_timing.py <ep> --layar
"""
import json
import os
from pathlib import Path

from manim import *

from . import jalur

# ---------- palet ----------
BG, TXT, MUTED = "#0F172A", "#E2E8F0", "#94A3B8"
BIRU, KUNING, MERAH = "#38BDF8", "#F59E0B", "#EF4444"
HIJAU = "#22C55E"

config.background_color = BG
PORTRAIT = config.pixel_height > config.pixel_width
# Render 9:16 (-r 1080,1920): Manim tidak menyesuaikan lebar frame (T7-D08) → frame 4,5 × 8 satuan.
# Catatan: S5Shorts DBD dibuat sebelum aturan ini (frame lebar 14,2); render ulang akan berbeda.
if PORTRAIT:
    config.frame_width = config.frame_height * config.pixel_width / config.pixel_height
ZONA_BAWAH_PORTRAIT = 0.20  # porsi bawah layar Shorts yang tertutup UI YouTube (T7-D04)
PAKAI_SUARA = os.environ.get("MUI_SUARA", "1") != "0"


# ---------- utilitas layout ----------
def judul(teks, size=34):
    """Judul scene di tepi atas, dipersempit bila terlalu lebar."""
    t = Text(teks, font_size=size, color=TXT)
    if t.width > config.frame_width * 0.9:
        t.scale_to_fit_width(config.frame_width * 0.9)
    return t.to_edge(UP, buff=0.5)


def pas_layar(mob, lebar=0.9, tinggi=0.6):
    """Perkecil objek agar muat dalam porsi layar (lebar, tinggi relatif frame)."""
    if mob.width > config.frame_width * lebar:
        mob.scale_to_fit_width(config.frame_width * lebar)
    if mob.height > config.frame_height * tinggi:
        mob.scale_to_fit_height(config.frame_height * tinggi)
    return mob


def di_atas_zona_bawah(mob, jarak=0.1):
    """Shorts: perkecil objek (bertumpu di tepi atasnya) agar tidak masuk zona 20% bawah layar. Di 16:9 tidak berbuat apa-apa."""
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


# ---------- scene dengan timing VO ----------
class SceneVO(Scene):
    """Animasi mengikuti VO: self.ke(i) menunggu kalimat ke-i, tidak pernah mendahului suara.

    Subclass mengisi EPISODE (nama folder di episodes/ & vo/) dan CUES; scene mengisi KODE ("S1", ...).
    WHOOSH: efek suara whoosh di setiap ganti() (standar sejak T6; DBD & gempa = False).
    """
    EPISODE = ""
    CUES = {}
    KODE = "S1"
    WHOOSH = True

    def cues(self):
        """CUES di kelas (gaya T4), atau vo/<episode>/cues.json hasil jeda_vo.py."""
        if self.CUES:
            return self.CUES[self.KODE]
        data = json.loads(jalur.cues(self.EPISODE).read_text())[self.KODE]
        return data["kalimat"], data["total"]

    def mulai(self):
        self.t = 0.0
        self.kal, self.total = self.cues()
        if PAKAI_SUARA:
            self.add_sound(str(jalur.vo(self.EPISODE) / f"{self.KODE}.wav"))

    def main(self, *anims, rt=1.0, **kw):
        self.play(*anims, run_time=rt, **kw)
        self.t += rt
        self.cek_layar()

    def efek(self, nama, gain=-10):
        """Efek suara pendek dari sfx/. Dilewati bila suara mati atau berkas tidak ada."""
        p = jalur.sfx(nama)
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=None):
        """Transisi tanpa tabrakan: objek lama hilang dulu, baru objek baru muncul."""
        if self.WHOOSH if suara is None else suara:
            self.efek("whoosh", gain=-16)
        self.main(FadeOut(keluar), rt=rt_keluar)
        self.main(*masuk, rt=rt)

    def cek_layar(self, margin=0.05):
        """Cetak PERINGATAN jika ada objek keluar layar; di 9:16 juga jika masuk zona bawah (UI YouTube)."""
        w, h = config.frame_width / 2 - margin, config.frame_height / 2 - margin
        bawah_aman = -config.frame_height / 2 + ZONA_BAWAH_PORTRAIT * config.frame_height
        for m in self.mobjects:
            if m.width == 0 and m.height == 0:
                continue
            nama = getattr(m, "text", None) or type(m).__name__
            if m.get_top()[1] > h or m.get_bottom()[1] < -h or m.get_right()[0] > w or m.get_left()[0] < -w:
                print(f"PERINGATAN {self.KODE} t={self.t:.1f}: '{nama}' keluar layar")
            elif PORTRAIT and m.get_bottom()[1] < bawah_aman:
                print(f"PERINGATAN {self.KODE} t={self.t:.1f}: '{nama}' masuk zona bawah Shorts "
                      f"({ZONA_BAWAH_PORTRAIT:.0%} bawah)")

    def tunggu_sampai(self, target, nama):
        if self.t > target + 0.1:
            print(f"PERINGATAN {self.KODE} {nama}: animasi terlambat {self.t - target:.2f} dtk")
        elif target - self.t > 1 / 60:
            self.wait(target - self.t)
            self.t = target

    def ke(self, i, geser=0.0):
        """Tunggu sampai kalimat ke-i (mulai dari 1) diucapkan, + geser detik."""
        self.tunggu_sampai(self.kal[i - 1] + geser, f"kalimat {i}")

    def selesai(self):
        self.tunggu_sampai(self.total, "akhir")


class SceneDiam(SceneVO):
    """Scene tanpa narasi (mis. daftar pustaka). Audio hening dibuat otomatis agar
    produksi.sh tetap bisa menggabungkan (setiap scene harus punya trek audio)."""
    DURASI = 10.0

    def cues(self):
        return [0.0], self.DURASI

    def mulai(self):
        wav = jalur.vo(self.EPISODE) / f"{self.KODE}.wav"
        if PAKAI_SUARA and not wav.exists():
            import subprocess
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                            "-t", str(self.DURASI), str(wav)], check=True)
        super().mulai()
