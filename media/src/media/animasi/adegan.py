"""Inti scene ber-VO untuk kanal dan belajar: hitung waktu, tunggu kalimat, cek layar.

AdeganVO adalah mixin; dipasang bersama Scene atau ThreeDScene oleh media.animasi.kanal (SceneVO) dan
media.animasi.belajar (SceneBMT). Aturan waktunya sama dengan media.waktu dan media.cek.timing:

    setiap play() (termasuk wait(), yang di Manim CE lewat play(Wait)) : t ← t + run_time
    ke(i)                                                          : t ← max(t, c_i)

cek_layar() setelah setiap play(), dengan pemeriksaan:
    - keluar layar (semua),
    - zona 20% bawah di 9:16 (Shorts),
    - pita judul/keterangan (bila scene memakainya),
    - teks menimpa teks (bila CEK_TABRAKAN = True; bawaan belajar, opsional kanal).
"""

import itertools
import os

import numpy as np
from manim import *
from manim.animation.animation import prepare_animation

from .. import waktu
from .tata import *


def suara_aktif():
    """MEDIA_SUARA=0 (atau MUI_SUARA=0 / BMT_SUARA=0 lama) mematikan audio, mis. saat cek tata letak."""
    return all(os.environ.get(k, "1") != "0" for k in ("MEDIA_SUARA", "MUI_SUARA", "BMT_SUARA"))


PAKAI_SUARA = suara_aktif()
TEKS_JENIS = (Text, MarkupText, Paragraph, MathTex, Tex, SingleStringMathTex, DecimalNumber, Integer)


class AdeganVO:
    CEK_TABRAKAN = False
    t = 0.0  # waktu scene (detik), dihitung sendiri dari run_time setiap play()
    kal: list = []  # noqa: RUF012  (diganti per instans oleh mulai())
    total = 0.0
    _vo = False
    _judul = None
    _ket = None
    _keluar = ()
    # batas area konten bila scene memakai pita (diisi belajar); None = tanpa pita
    KONTEN_ATAS = None
    KONTEN_BAWAH = None

    # ----- label di pesan -----
    def label(self):
        return type(self).__name__

    # ----- waktu -----
    def pasang_vo(self, kal, total, wav=None):
        """Mulai garis waktu ber-VO: kal = detik mulai tiap kalimat, total = panjang audio."""
        self.kal, self.total = list(kal), total
        self._vo = True
        self.t = 0.0
        if wav is not None and PAKAI_SUARA:
            self.add_sound(str(wav))

    def play(self, *args, **kwargs):
        anims = [prepare_animation(a) for a in args]
        rt = kwargs.get("run_time")
        if rt is None:
            rt = max((a.get_run_time() for a in anims), default=0.0)
        super().play(*anims, **kwargs)
        self.t += rt
        try:
            self.cek_layar()
        except Exception as e:  # pemeriksa tidak boleh menggagalkan render
            print(f"PERINGATAN {self.label()}: cek_layar gagal ({type(e).__name__}: {e})")

    def wait(self, duration=DEFAULT_WAIT_TIME, *args, **kwargs):
        t0 = self.t
        super().wait(duration, *args, **kwargs)
        if self.t == t0:  # versi Manim yang wait()-nya tidak lewat play()
            self.t += duration

    def tunggu_sampai(self, target, nama):
        lambat = waktu.terlambat(self.t, target)
        if lambat:
            print(f"PERINGATAN {self.label()} {nama}: animasi terlambat {lambat:.2f} dtk")
        elif target - self.t >= 1 / config.frame_rate:  # lebih pendek dari 1 frame: lewati
            self.wait(target - self.t)
        self.t = max(self.t, target)

    def ke(self, i, geser=0.0):
        """Tunggu sampai kalimat ke-i (mulai dari 1) diucapkan, + geser detik."""
        if not self.kal:
            raise SystemExit(f"{self.label()}: ke() butuh waktu kalimat; panggil self.mulai() dulu")
        if not 1 <= i <= len(self.kal):
            raise SystemExit(f"{self.label()}: ke({i}) padahal naskah hanya {len(self.kal)} kalimat")
        self.tunggu_sampai(self.kal[i - 1] + geser, f"kalimat {i}")

    # ----- cek layar -----
    def _kotak(self, m):
        """Kotak pembatas di layar (x0, y0, x1, y1). Objek 3D diproyeksikan lewat kamera."""
        if isinstance(self, ThreeDScene) and m not in self.renderer.camera.fixed_in_frame_mobjects:
            pts = m.get_all_points()
            if len(pts) == 0:
                return None
            cam = self.renderer.camera
            # --dry_run tidak memanggil capture_mobjects(): perbarui rotation_matrix dari phi/theta/gamma terkini
            if hasattr(cam, "reset_rotation_matrix"):
                cam.reset_rotation_matrix()
            pts = cam.project_points(pts)
            return (pts[:, 0].min(), pts[:, 1].min(), pts[:, 0].max(), pts[:, 1].max())
        if m.width == 0 and m.height == 0:
            return None
        return (m.get_left()[0], m.get_bottom()[1], m.get_right()[0], m.get_top()[1])

    @staticmethod
    def _iris(a, b, jarak=0.0):
        return a[0] < b[2] - jarak and b[0] < a[2] - jarak and a[1] < b[3] - jarak and b[1] < a[3] - jarak

    @staticmethod
    def _nama(m):
        s = getattr(m, "text", None) or getattr(m, "tex_string", None) or type(m).__name__
        return " ".join(str(s).split())[:40]

    def _daun_teks(self, m):
        if isinstance(m, TEKS_JENIS):
            return [m]
        return [d for s in m.submobjects for d in self._daun_teks(s)]

    @staticmethod
    def _terlihat(m):
        """Terlihat bila ada VMobject dalam keluarganya yang punya isi/garis tak transparan; gambar terlihat."""
        for s in m.get_family():
            if isinstance(s, VMobject):
                if s.get_fill_opacity() > 0 or s.get_stroke_opacity() > 0:
                    return True
            elif isinstance(s, ImageMobject):
                return True
        return False

    def cek_layar(self, margin=0.05):
        w, h = config.frame_width / 2 - margin, config.frame_height / 2 - margin
        lb, t = self.label(), self.t
        bawah_shorts = -config.frame_height / 2 + ZONA_BAWAH_PORTRAIT * config.frame_height
        if isinstance(self, ThreeDScene):
            cam = self.renderer.camera
            if np.linalg.norm(cam.frame_center) > 1e-6 or abs(cam.get_zoom() - 1) > 1e-6:
                print(
                    f"PERINGATAN {lb} t={t:.1f}: kamera 3D memakai frame_center/zoom; ini ikut menggeser "
                    "judul/keterangan (fixed_in_frame). Geser/skala objek 3D-nya, bukan kamera"
                )
        tampak = [m for m in self.mobjects if self._terlihat(m)]
        tetap = [x for x in (self._judul, self._ket, *self._keluar) if x is not None]
        for m in tampak:
            k = self._kotak(m)
            if k is None:
                continue
            nama = self._nama(m)
            if k[0] < -w or k[2] > w or k[1] < -h or k[3] > h:
                print(f"PERINGATAN {lb} t={t:.1f}: '{nama}' keluar layar")
            elif PORTRAIT and k[1] < bawah_shorts:
                print(f"PERINGATAN {lb} t={t:.1f}: '{nama}' masuk zona bawah Shorts ({ZONA_BAWAH_PORTRAIT:.0%} bawah)")
            if m in tetap:
                continue
            if self._judul is not None and k[3] > self.KONTEN_ATAS + 0.02:
                print(
                    f"PERINGATAN {lb} t={t:.1f}: '{nama}' masuk pita JUDUL (atas {k[3]:.2f} > {self.KONTEN_ATAS:.2f})"
                )
            if self._ket is not None and k[1] < self.KONTEN_BAWAH - 0.02:
                print(
                    f"PERINGATAN {lb} t={t:.1f}: '{nama}' masuk pita KETERANGAN "
                    f"(bawah {k[1]:.2f} < {self.KONTEN_BAWAH:.2f})"
                )
        if not self.CEK_TABRAKAN:
            return
        daun = []  # teks vs teks (daun Text/MathTex), termasuk angka & label sumbu di dalam Axes
        for m in tampak:
            for d in self._daun_teks(m):
                if self._terlihat(d):
                    k = self._kotak(d)
                    if k is not None:
                        daun.append((d, k))
        for (a, ka), (b, kb) in itertools.combinations(daun, 2):
            if self._iris(ka, kb, jarak=0.02):
                print(f"PERINGATAN {lb} t={t:.1f}: teks '{self._nama(a)}' menimpa '{self._nama(b)}'")
