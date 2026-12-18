"""Pustaka bersama video Belajar Matematika Terapan (Manim CE).

Video belajar: satu konsep per video, tempo lambat. Dua mode:
  - TANPA VO (pilot T04): keterangan bawah = narasi, ditahan sesuai waktu baca.
  - MODE VO (T05b): scene memanggil self.mulai() di awal. Penjelasan ada di suara (video/<vid>/naskah.txt,
    direkam `bmt vo <vid>`), keterangan bawah hanya KATA KUNCI (2–6 kata) tanpa tahan, dan animasi
    menunggu kalimat dengan self.ke(i). Waktu kalimat dari video/<vid>/cues.json.

    class S1Masalah(SceneBMT):          # KODE "S1" dan nama video diambil otomatis
        def construct(self):
            self.mulai()                 # wajib baris pertama: audio + cues
            self.judul("Kenapa proyeksi?")
            self.ke(2)                   # tunggu kalimat 2 diucapkan
            self.play(Create(ax), run_time=1.2)   # selalu beri run_time (dihitung cek_timing)
            self.ket("Tiga titik, satu garis?")
            self.tutup()                 # menunggu akhir VO, lalu memudar

    Suara mati (uji tata letak): BMT_SUARA=0. Cek waktu tanpa Manim: python3 tools/cek_timing.py <vid>.

TATA LETAK (belajar dari mui-anim: cek_layar() tiap animasi + cek --dry_run sebelum draf;
di sini ditambah cek TABRAKAN dan zona tetap):

    ┌──────────── pita judul (atas, tinggi PITA_ATAS) ────────────┐
    │   AREA KONTEN: y ∈ [KONTEN_BAWAH, KONTEN_ATAS]              │
    │   semua grafik, rumus, objek 3D (hasil proyeksi) di sini    │
    └──────────── pita keterangan (bawah, PITA_BAWAH) ────────────┘

  - self.area(mob)                    : perkecil + geser mob agar muat di area konten.
  - self.kolom_kiri(mob) / kolom_kanan: grafik di kiri, rumus di kanan, tanpa saling tumpang.
  - Setiap play() memanggil cek_layar(): PERINGATAN bila objek (a) keluar layar, (b) masuk pita
    judul/keterangan, (c) dua teks/rumus saling menimpa. Objek 3D dicek dari hasil proyeksi kamera.
  - Cek tanpa render: uv run python tools/cek_layar.py <vid> [Scene] (Manim --dry_run);
    otomatis dijalankan `bmt video` sebelum render draf.

    from bmt_anim import *

    class S1Masalah(SceneBMT):
        def construct(self):
            self.judul("Kenapa proyeksi?")
            grafik = self.area(VGroup(ax, label))
            self.ket("Tiga titik data tidak segaris.")
            ...
            self.tutup()
"""
import inspect
import itertools
import json
import os
import re
from pathlib import Path

import numpy as np

from manim import *
from manim.animation.animation import prepare_animation

# ---------- palet (selaras kelas LaTeX bmt.cls, versi gelap) ----------
BG, TXT, MUTED = "#0F172A", "#E2E8F0", "#94A3B8"
BIRU, KUNING, MERAH, HIJAU = "#38BDF8", "#F59E0B", "#EF4444", "#22C55E"
UNGU = "#A78BFA"

config.background_color = BG
Tex.set_default(color=TXT)
MathTex.set_default(color=TXT)

DETIK_PER_KATA = 0.38   # waktu baca keterangan (tanpa VO)
ROOT = Path(__file__).resolve().parents[2]   # akar repo
PAKAI_SUARA = os.environ.get("BMT_SUARA", "1") != "0"
RT_JUDUL, RT_KET, RT_TUTUP = 0.6, 0.6, 0.6   # durasi tetap (dipakai juga oleh tools/cek_timing.py)

# ---------- zona layar (frame 14,2 × 8) ----------
PITA_ATAS = 1.0          # tinggi pita judul dari tepi atas
PITA_BAWAH = 0.95        # tinggi pita keterangan dari tepi bawah
JARAK = 0.12             # jarak aman antarobjek
KONTEN_ATAS = config.frame_height / 2 - PITA_ATAS          # 3,0
KONTEN_BAWAH = -config.frame_height / 2 + PITA_BAWAH       # -3,05
TEKS_JENIS = (Text, MarkupText, Paragraph, MathTex, Tex, SingleStringMathTex, DecimalNumber, Integer)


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


class _Keterangan:
    """Mixin: judul di atas, keterangan (pengganti VO) di bawah, area konten di tengah, cek tabrakan."""

    _judul = None
    _ket = None
    _vo = False
    t = 0.0          # waktu scene (detik), dihitung sendiri dari run_time setiap play()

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
        vid, kode = self.nama_video(), self.kode()
        f = ROOT / ("vo" if os.environ.get("BMT_CUES") == "vo" else "video") / vid / "cues.json"
        data = json.loads(f.read_text()) if f.exists() else {}
        if kode not in data:
            raise SystemExit(f"{vid} {kode}: waktu kalimat belum ada di {f.relative_to(ROOT)}; jalankan `bmt vo {vid} {kode}`")
        self.kal, self.total = data[kode]["kalimat"], data[kode]["total"]
        self._vo = True
        self.t = 0.0
        if PAKAI_SUARA:
            wav = ROOT / "vo" / vid / f"{kode}.wav"
            if not wav.exists():  # jangan pernah merender video VO tanpa suara
                raise SystemExit(f"{wav.relative_to(ROOT)} tidak ada (ambil dari Drive: gdrive:BMT/vo/{vid}/)")
            self.add_sound(str(wav))

    def tunggu_sampai(self, target, nama):
        if self.t > target + 0.1:
            print(f"PERINGATAN {type(self).__name__} {nama}: animasi terlambat {self.t - target:.2f} dtk")
        elif target - self.t >= 1 / config.frame_rate:   # lebih pendek dari 1 frame: lewati
            self.wait(target - self.t)
            self.t = target

    def ke(self, i, geser=0.0):
        """Mode VO: tunggu sampai kalimat ke-i (mulai dari 1) diucapkan, + geser detik."""
        if not self._vo:
            raise SystemExit("ke() hanya untuk mode VO: panggil self.mulai() dulu")
        if not 1 <= i <= len(self.kal):
            raise SystemExit(f"{self.kode()}: ke({i}) padahal naskah hanya {len(self.kal)} kalimat")
        self.tunggu_sampai(self.kal[i - 1] + geser, f"kalimat {i}")

    # ----- zona -----
    def area(self, mob, lebar=0.92):
        return pas_area(mob, lebar)

    def kolom_kiri(self, mob, batas=0.5):
        """Kolom kiri: dari tepi kiri sampai x = batas."""
        return pas_area(mob, kiri=-config.frame_width / 2 + 0.4, kanan=batas - JARAK)

    def kolom_kanan(self, mob, batas=0.5):
        """Kolom kanan: dari x = batas sampai tepi kanan."""
        return pas_area(mob, kiri=batas + JARAK, kanan=config.frame_width / 2 - 0.4)

    # ----- teks tetap -----
    def judul(self, s):
        t = teks(s, 36, BIRU)
        if t.width > config.frame_width * 0.9:
            t.scale_to_fit_width(config.frame_width * 0.9)
        t.move_to(UP * (config.frame_height / 2 - PITA_ATAS / 2))
        self._tetap(t)
        self._judul = t                      # dicatat dulu: saat FadeIn ia sudah dikenal sebagai teks tetap
        self.play(FadeIn(t, shift=DOWN * 0.2), run_time=RT_JUDUL)
        return t

    def ket(self, s, tahan=None, warna=TXT):
        """Ganti keterangan bawah; tahan = detik baca (default dari jumlah kata).
        Mode VO: s = kata kunci, tidak ditahan (kecuali tahan diberi); durasi tetap RT_KET."""
        baru = teks(s, 26, warna)
        if baru.width > config.frame_width * 0.9:
            baru.scale_to_fit_width(config.frame_width * 0.9)
        baru.move_to(DOWN * (config.frame_height / 2 - PITA_BAWAH / 2))
        self._tetap(baru)
        lama, self._ket = self._ket, baru    # dicatat dulu (lihat judul)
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

    # ----- cek layar & tabrakan (setiap play) -----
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
            print(f"PERINGATAN {type(self).__name__}: cek_layar gagal ({type(e).__name__}: {e})")

    def _kotak(self, m):
        """Kotak pembatas di layar (x0, y0, x1, y1). Objek 3D diproyeksikan lewat kamera."""
        if isinstance(self, ThreeDScene) and m not in self.renderer.camera.fixed_in_frame_mobjects:
            pts = m.get_all_points()
            if len(pts) == 0:
                return None
            cam = self.renderer.camera
            # --dry_run tidak memanggil capture_mobjects(), jadi rotation_matrix kamera masih sudut bawaan
            # (tampak atas). Perbarui dulu dari phi/theta/gamma terkini sebelum memproyeksikan.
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
        """Terlihat bila ada VMobject dalam keluarganya yang punya isi/garis tak transparan.
        Mobject biasa (ValueTracker, Group kosong) tidak punya opasitas: dianggap tak terlihat;
        gambar (ImageMobject) dianggap terlihat."""
        for s in m.get_family():
            if isinstance(s, VMobject):
                if s.get_fill_opacity() > 0 or s.get_stroke_opacity() > 0:
                    return True
            elif isinstance(s, ImageMobject):
                return True
        return False

    def cek_layar(self, margin=0.05):
        w, h = config.frame_width / 2 - margin, config.frame_height / 2 - margin
        t = self.t
        sc = type(self).__name__
        if isinstance(self, ThreeDScene):
            cam = self.renderer.camera
            if np.linalg.norm(cam.frame_center) > 1e-6 or abs(cam.get_zoom() - 1) > 1e-6:
                print(f"PERINGATAN {sc} t={t:.1f}: kamera 3D memakai frame_center/zoom; ini ikut menggeser "
                      "judul/keterangan (fixed_in_frame). Geser/skala objek 3D-nya, bukan kamera")
        tampak = [m for m in self.mobjects if self._terlihat(m)]
        tetap = [x for x in (self._judul, self._ket) if x is not None]
        tetap += [x for x in getattr(self, "_keluar", ()) if x is not None]
        for m in tampak:
            k = self._kotak(m)
            if k is None:
                continue
            if k[0] < -w or k[2] > w or k[1] < -h or k[3] > h:
                print(f"PERINGATAN {sc} t={t:.1f}: '{self._nama(m)}' keluar layar")
            if m in tetap:
                continue
            if self._judul is not None and k[3] > KONTEN_ATAS + 0.02:
                print(f"PERINGATAN {sc} t={t:.1f}: '{self._nama(m)}' masuk pita JUDUL "
                      f"(atas {k[3]:.2f} > {KONTEN_ATAS:.2f})")
            if self._ket is not None and k[1] < KONTEN_BAWAH - 0.02:
                print(f"PERINGATAN {sc} t={t:.1f}: '{self._nama(m)}' masuk pita KETERANGAN "
                      f"(bawah {k[1]:.2f} < {KONTEN_BAWAH:.2f})")
        # teks vs teks (daun Text/MathTex), termasuk angka & label sumbu di dalam Axes
        daun = []
        for m in tampak:
            for d in self._daun_teks(m):
                if self._terlihat(d):
                    k = self._kotak(d)
                    if k is not None:
                        daun.append((d, k))
        for (a, ka), (b, kb) in itertools.combinations(daun, 2):
            if self._iris(ka, kb, jarak=0.02):
                print(f"PERINGATAN {sc} t={t:.1f}: teks '{self._nama(a)}' menimpa '{self._nama(b)}'")


class SceneBMT(_Keterangan, Scene):
    pass


class SceneBMT3D(_Keterangan, ThreeDScene):
    pass
