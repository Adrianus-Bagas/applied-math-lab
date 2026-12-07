"""T7 — Ada Matematikanya #2: Harga cabai (S1–S10 + Shorts + Thumbnail)

Audio & timing : vo/cabai/S1.wav … S9.wav + vo/cabai/cues.json (hasil jeda_vo.py cabai)
Efek suara     : sfx/pop.mp3, sfx/whoosh.mp3, sfx/kartu.mp3 (opsional; dilewati bila tidak ada)
Draf           : uv run manim -ql cabai.py S5Cobweb
Episode        : ./produksi.sh episode cabai "S1Hook S2Pasokan S3Kurva S4Jeda S5Cobweb S6Stabil S7Batas S8PetaMateri S9Penutup S10Pustaka"
Shorts (9:16)  : uv run manim -qh -r 1080,1920 cabai.py ShortsCabai   (audio dipotong otomatis dari S4 + S5)
Thumbnail      : uv run manim -qh -s cabai.py Thumbnail

Komentar di samping self.ke(i) = awal kalimat ke-i di naskah/cabai.txt (FINAL v0.2; S3 = 19 kalimat).
Semua kurva & jaring laba-laba = ILUSTRASI (berlabel di layar). Angka harga = BPS (lihat T7_CABAI.md §3).
"""
import json
import subprocess
from pathlib import Path

from manim import *
import numpy as np

from mui_base import *

# Render 9:16 (-r 1080,1920): Manim tidak menyesuaikan lebar frame, jadi disetel di sini (tinggi tetap 8).
if PORTRAIT:
    config.frame_width = config.frame_height * config.pixel_width / config.pixel_height


class CabaiVO(SceneVO):
    EPISODE = "cabai"

    def efek(self, nama, gain=-10):
        p = Path("sfx", f"{nama}.mp3")
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=True):
        if suara:
            self.efek("whoosh", gain=-16)
        super().ganti(keluar, *masuk, rt_keluar=rt_keluar, rt=rt)


# ---------- utilitas episode ----------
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


# ---------- ikon ----------
def cabai_ikon(s=1.0, tegak=True):
    """Cabai merah: badan meruncing & melengkung, kilap, kelopak & tangkai hijau.
    tegak=True: tangkai di atas, ujung runcing ke bawah (tinggi ±2 × s); False: mendatar (lebar ±2 × s)."""
    t = np.linspace(0, 1, 60)
    c = np.stack([2.2 * t, -0.75 * t ** 2.3], axis=1)               # garis tengah melengkung ke bawah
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
    kelopak = VGroup(*[Polygon([-0.02, a + 0.09, 0], [0.22, a * 0.6, 0], [-0.02, a - 0.09, 0],
                               color="#16A34A", fill_opacity=1, stroke_width=0) for a in (0.22, 0.0, -0.22)])
    tangkai = CubicBezier([-0.1, 0, 0], [-0.4, 0.05, 0], [-0.45, 0.35, 0], [-0.3, 0.55, 0],
                          color=HIJAU, stroke_width=10 * s)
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
    awan = VGroup(Circle(0.35 * s).shift(LEFT * 0.38 * s), Circle(0.45 * s).shift(UP * 0.15 * s),
                  Circle(0.35 * s).shift(RIGHT * 0.4 * s))
    awan.set_fill(MUTED, 1).set_stroke(width=0)
    tetes = VGroup(*[Line(UP * 0.15 * s, DOWN * 0.15 * s, color=BIRU, stroke_width=5).move_to([x * s, -0.62 * s, 0])
                     for x in (-0.4, 0.0, 0.4)])
    return VGroup(awan, tetes)


def bulan_ikon(s=1.0):
    return Difference(Circle(radius=0.5 * s), Circle(radius=0.45 * s).shift(RIGHT * 0.28 * s + UP * 0.12 * s),
                      color=KUNING, fill_opacity=1, stroke_width=0)


# ---------- grafik penawaran–permintaan (ILUSTRASI) ----------
def grafik(x_len=6.0, y_len=5.2, size=20):
    ax = Axes(x_range=[0, 10, 1], y_range=[0, 10, 1], x_length=x_len, y_length=y_len,
              axis_config={"color": MUTED, "include_ticks": False})
    lx = Text("jumlah cabai", font_size=size, color=MUTED).next_to(ax.x_axis, DOWN, buff=0.15).align_to(ax.x_axis, RIGHT)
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
    return VGroup(DashedLine(ax.c2p(0, p), ax.c2p(q, p), color=color, stroke_width=2),
                  Dot(ax.c2p(q, p), color=color, radius=0.08))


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


# ---------- scene ----------
class S1Hook(CabaiVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        ikon = cabai_ikon(0.5)
        tgl = Text("Februari 2026 · menjelang Ramadan", font_size=34, color=TXT)
        atas = VGroup(ikon, tgl).arrange(RIGHT, buff=0.5).to_edge(UP, buff=0.6)

        skala = 4.0 / 70000
        data = [("rata-rata\nJanuari", 57492, MUTED), ("pekan ke-2\nFebruari", 67038, MERAH)]
        batang = VGroup(*[Rectangle(width=1.8, height=v * skala, color=c, fill_opacity=0.85, stroke_width=0)
                          for _, v, c in data]).arrange(RIGHT, buff=2.2, aligned_edge=DOWN)
        batang.shift(UP * (-2.4 - batang.get_bottom()[1]) + LEFT * 0.8)
        angka = VGroup(*[Text("Rp" + f"{v:,}".replace(",", "."), font_size=30, color=c if c != MUTED else TXT)
                         .next_to(r, UP, buff=0.15) for r, (_, v, c) in zip(batang, data)])
        label = VGroup(*[Text(l, font_size=22, color=MUTED, line_spacing=0.8).next_to(r, DOWN, buff=0.15)
                         for r, (l, _, _) in zip(batang, data)])
        naik = Text("+16,6%", font_size=48, color=KUNING).next_to(batang[1], RIGHT, buff=0.7).match_y(angka[1])
        src = sumber("Sumber: BPS · rata-rata nasional cabai rawit (Rakor Inflasi 9 & 18 Feb 2026)")

        balik = teks("…tapi ceritanya sering berbalik", 36, MUTED).move_to(UP * 1.2)
        rantai = VGroup(Text("panen raya", font_size=34, color=HIJAU), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("harga jatuh", font_size=34, color=MERAH), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("petani tidak untung", font_size=34, color=TXT)).arrange(RIGHT, buff=0.25)
        pas_layar(rantai, lebar=0.92).next_to(balik, DOWN, buff=0.8)
        tanya = teks("Kenapa harga cabai bisa melonjak\nsecepat itu, lalu anjlok lagi?", 46)
        seri = Text("Ada Matematikanya", font_size=34, color=KUNING).next_to(tanya, DOWN, buff=0.7)

        self.ke(1)  # Februari 2026, menjelang Ramadan.
        self.main(FadeIn(ikon, scale=0.7), Write(tgl), rt=1.2)
        self.ke(2)  # Menurut BPS, harga rata-rata cabai rawit nasional naik dari ... Januari, menjadi ... Februari.
        self.main(GrowFromEdge(batang[0], DOWN), FadeIn(label[0]), FadeIn(src), rt=1.0)
        self.main(FadeIn(angka[0]), rt=0.6)
        self.main(GrowFromEdge(batang[1], DOWN), FadeIn(label[1]), rt=1.2)
        self.main(FadeIn(angka[1]), rt=0.6)
        self.ke(3)  # Naik hampir tujuh belas persen, hanya dalam sekitar sebulan.
        self.efek("pop")
        self.main(FadeIn(naik, scale=1.3), rt=0.8)
        self.ke(4)  # Anehnya, cerita cabai sering berbalik.
        self.ganti(VGroup(atas, batang, angka, label, naik, src), FadeIn(balik), rt=0.8)
        self.ke(5)  # Saat panen raya, harganya bisa jatuh sampai petani tidak untung.
        self.main(LaggedStart(*[FadeIn(m, shift=RIGHT * 0.2) for m in rantai], lag_ratio=0.25), rt=1.8)
        self.ke(6)  # Kenapa harga cabai bisa melonjak secepat itu, lalu anjlok lagi?
        self.ganti(VGroup(balik, rantai), Write(tanya), rt=1.5)
        self.ke(7)  # Ternyata, ada matematikanya.
        self.main(FadeIn(seri, shift=UP * 0.2), rt=0.8)
        self.selesai()


class S2Pasokan(CabaiVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        t = judul("Tarik-menarik")
        alas = -2.6

        def batang(h, c):
            r = Rectangle(width=2.0, height=h, color=c, fill_opacity=0.8, stroke_width=0)
            return r.move_to([0, alas + h / 2, 0])

        bp, bd = batang(2.4, BIRU).set_x(-4), batang(2.4, MERAH).set_x(4)
        lp = Text("pasokan", font_size=28, color=BIRU).next_to(bp, DOWN, buff=0.15)
        ld = Text("permintaan", font_size=28, color=MERAH).next_to(bd, DOWN, buff=0.15)
        lh = Text("harga", font_size=28, color=KUNING).move_to([0, alas - 0.3, 0])
        panah = Arrow([0, alas, 0], [0, alas + 1.0, 0], buff=0, color=KUNING, stroke_width=8)
        panah2 = Arrow([0, alas, 0], [0, alas + 2.0, 0], buff=0, color=KUNING, stroke_width=8)
        panah3 = Arrow([0, alas, 0], [0, alas + 3.4, 0], buff=0, color=KUNING, stroke_width=8)
        awal = Text("awal 2026", font_size=24, color=MUTED).next_to(t, DOWN, buff=0.2)
        hujan = hujan_ikon(0.9).move_to([-4, 1.4, 0])
        bulan = bulan_ikon(0.8).move_to([4, 1.9, 0])
        cap1 = teks("hujan → petani enggan memanen (cabai mudah busuk)", 24, BIRU).to_edge(DOWN, buff=0.15)
        cap2 = teks("Ramadan → permintaan bahan makanan naik", 24, MERAH).to_edge(DOWN, buff=0.15)

        t2 = judul("Cabai tidak bisa disimpan lama")
        beras = VGroup(Text("beras", font_size=34, color=TXT), Text("bisa disimpan lama", font_size=26, color=HIJAU)
                       ).arrange(DOWN, buff=0.2)
        segar = VGroup(Text("cabai segar", font_size=34, color=TXT), Text("cepat busuk", font_size=26, color=MERAH)
                       ).arrange(DOWN, buff=0.2)
        VGroup(beras, segar).arrange(RIGHT, buff=3.0).next_to(t2, DOWN, buff=0.7)
        fakta = kartu_tag("FAKTA · SATU VARIETAS", "Cabai rawit CR 29425: tahan 7–8 hari setelah dipetik\n(suhu 27–31 °C)",
                          HIJAU, 10.5, 28).next_to(VGroup(beras, segar), DOWN, buff=0.6)
        src = sumber("Sumber: Kementan, deskripsi varietas (SK Mentan 2024)")
        stok = teks("stok bulan lalu tidak bisa menutup kekurangan hari ini", 30, KUNING).next_to(fakta, DOWN, buff=0.6)

        self.ke(1)  # Mulai dari yang paling sederhana.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Harga terbentuk dari tarik-menarik dua hal: ...
        self.main(GrowFromEdge(bp, DOWN), FadeIn(lp), GrowFromEdge(bd, DOWN), FadeIn(ld), rt=1.2)
        self.main(GrowArrow(panah), FadeIn(lh), rt=0.8)
        self.ke(3)  # Awal tahun 2026, keduanya bergerak ke arah yang sama buruknya.
        self.main(FadeIn(awal), rt=0.6)
        self.ke(4)  # Hujan deras membuat petani enggan memanen, ...
        self.main(FadeIn(hujan, shift=DOWN * 0.2), FadeIn(cap1), rt=1.0)
        self.ke(5)  # Pasokan berkurang.
        self.main(bp.animate.stretch_to_fit_height(1.2, about_edge=DOWN), Transform(panah, panah2), rt=1.0)
        self.ke(6)  # Di saat yang sama, Ramadan datang, dan permintaan bahan makanan naik.
        self.main(FadeIn(bulan, scale=0.6), ReplacementTransform(cap1, cap2),
                  bd.animate.stretch_to_fit_height(3.4, about_edge=DOWN), Transform(panah, panah3), rt=1.2)
        self.ke(7)  # Cabai juga tidak bisa disimpan lama seperti beras.
        self.ganti(VGroup(t, awal, bp, bd, lp, ld, lh, panah, hujan, bulan, cap2), Write(t2),
                   FadeIn(beras), FadeIn(segar), rt=1.0)
        self.ke(8)  # Satu varietas cabai rawit, misalnya, ... tujuh sampai delapan hari ...
        self.efek("kartu")
        self.main(FadeIn(fakta, shift=UP * 0.2), FadeIn(src), rt=0.8)
        self.ke(9)  # Jadi kekurangan hari ini tidak bisa ditutup dengan stok bulan lalu.
        self.main(FadeIn(stok), rt=0.8)
        self.selesai()


class S3Kurva(CabaiVO):
    """Mekanisme 1: permintaan curam → lonjakan besar."""
    KODE = "S3"

    def construct(self):
        self.mulai()
        ax, lab = grafik(6.0, 5.2)
        VGroup(ax, lab).to_edge(LEFT, buff=0.6).shift(DOWN * 0.35)
        ilus = label_pojok("ilustrasi")
        S0 = penawaran(ax, 0.9)
        S1 = penawaran(ax, 0.9, 2.7)
        DL = permintaan(ax, 6.0, 0.3, HIJAU)
        DC = permintaan(ax, 17.0, 2.5, MERAH)
        l_S0 = Text("penawaran", font_size=20, color=BIRU).next_to(ax.c2p(10, 9), RIGHT, buff=0.1)
        l_S1 = Text("saat hujan", font_size=20, color=BIRU).next_to(ax.c2p(8, 9.9), UP, buff=0.3).shift(LEFT * 0.4)
        l_DL = Text("permintaan", font_size=20, color=HIJAU).next_to(ax.c2p(10, 3), RIGHT, buff=0.1)
        l_DC = Text("permintaan cabai", font_size=20, color=MERAH).next_to(ax.c2p(2.8, 10), RIGHT, buff=0.15)
        E0 = garis_harga(ax, 5, 4.5, TXT)
        EL = garis_harga(ax, 2.75, 5.175, HIJAU)
        EC = garis_harga(ax, 14.3 / 3.4, 0.9 * 14.3 / 3.4 + 2.7, MERAH)
        bL = BraceBetweenPoints(ax.c2p(0, 4.5), ax.c2p(0, 5.175), direction=LEFT, color=HIJAU)
        bC = BraceBetweenPoints(ax.c2p(0, 4.5), ax.c2p(0, 0.9 * 14.3 / 3.4 + 2.7), direction=LEFT, color=MERAH)

        x0 = 1.8  # kolom kanan digeser agar tidak mepet label "penawaran"
        maks = config.frame_width / 2 - 0.3 - x0

        def kol(*baris):
            g = VGroup()
            for s, c, sz in baris:
                m = Text(s, font_size=sz, color=c, line_spacing=0.8)
                if m.width > maks:
                    m.scale_to_fit_width(maks)
                g.add(m)
            g.arrange(DOWN, aligned_edge=LEFT, buff=0.35)
            return g.move_to([x0, 2.3, 0], aligned_edge=UL)

        k1 = kol(("penawaran: harga ↑ → dijual ↑", BIRU, 26), ("permintaan: harga ↑ → dibeli ↓", HIJAU, 26),
                 ("harga pasar = titik potong", TXT, 26))
        hujan = hujan_ikon(0.6)
        k2 = kol(("hujan → pasokan berkurang", BIRU, 26), ("garis penawaran bergeser ke kiri", MUTED, 24),
                 ("seberapa tinggi harga naik?", KUNING, 28), ("tergantung kemiringan permintaan", TXT, 24),
                 ("landai → naik sedikit", HIJAU, 26))
        k2.shift(DOWN * 0.5)
        hujan.next_to(k2[0], UP, buff=0.3).align_to(k2[0], LEFT)  # ikon di atas kolom, jauh dari grafik
        k3 = kol(("cabai:", TXT, 30), ("sambal tetap dibuat, warung tetap memasak", MUTED, 24),
                 ("dikurangi sedikit, tetap dibeli", MUTED, 24), ("→ permintaan curam", MERAH, 26),
                 ("curam → naik banyak", MERAH, 28))
        k4 = kol(("permintaan tidak elastis", KUNING, 30), ("(tidak lentur)", KUNING, 26),
                 ("studi Kota Cirebon (2020):\ninelastis, e = 0,06–0,48", MUTED, 22),
                 ("kurang sedikit → naik banyak", TXT, 32))

        self.ke(1)  # Mari gambarkan dengan dua garis.
        self.main(Create(ax), FadeIn(ilus), rt=1.2)
        self.ke(2)  # Sumbu mendatar adalah jumlah cabai, sumbu tegak adalah harga.
        self.main(FadeIn(lab[0]), rt=0.6)
        self.main(FadeIn(lab[1]), rt=0.6)
        self.ke(3)  # Garis penawaran naik: ...
        self.main(Create(S0), FadeIn(l_S0), FadeIn(k1[0]), rt=1.2)
        self.ke(4)  # Garis permintaan turun: ...
        self.main(Create(DL), FadeIn(l_DL), FadeIn(k1[1]), rt=1.2)
        self.ke(5)  # Harga pasar ada di titik potongnya.
        self.main(Create(E0), FadeIn(k1[2]), rt=1.0)
        self.ke(6)  # Sekarang hujan datang.
        self.ganti(k1, FadeIn(hujan, shift=DOWN * 0.2), FadeIn(k2[0]), rt=0.8)
        self.ke(7)  # Pasokan berkurang, dan garis penawaran bergeser ke kiri.
        self.main(S0.animate.set_stroke(opacity=0.3), Create(S1), FadeIn(l_S1), FadeIn(k2[1]), rt=1.2)
        self.ke(8)  # Titik potongnya naik.
        self.main(Create(EL), GrowFromCenter(bL), rt=1.0)
        self.ke(9)  # Tapi seberapa tinggi?
        self.main(FadeIn(k2[2]), rt=0.6)
        self.ke(10)  # Itu tergantung kemiringan garis permintaan.
        self.main(FadeIn(k2[3]), Indicate(DL, color=KUNING), rt=1.0)
        self.ke(11)  # Kalau orang mudah mengurangi belanja ..., garisnya landai, ...
        self.main(FadeIn(k2[4]), rt=0.8)
        self.ke(12)  # Tapi cabai bukan barang seperti itu.
        self.ganti(VGroup(k2, hujan), FadeIn(k3[0]), rt=0.6)
        self.ke(13)  # Sambal tetap dibuat, warung tetap memasak.
        self.main(FadeIn(k3[1]), rt=0.6)
        self.ke(14)  # Orang mengurangi sedikit, tapi tetap membeli.
        self.main(FadeIn(k3[2]), rt=0.6)
        self.ke(15)  # Garis permintaannya curam.
        self.main(VGroup(DL, l_DL, EL, bL).animate.set_opacity(0.3), Create(DC), FadeIn(l_DC), FadeIn(k3[3]), rt=1.2)
        self.ke(16)  # Dengan garis yang curam, ... lonjakan harga yang jauh lebih tinggi.
        self.efek("pop")
        self.main(Create(EC), GrowFromCenter(bC), FadeIn(k3[4]), rt=1.2)
        self.ke(17)  # Para ekonom menyebutnya permintaan yang tidak elastis, atau tidak lentur.
        self.ganti(k3, FadeIn(k4[0]), FadeIn(k4[1]), rt=0.8)
        self.ke(18)  # Penelitian di beberapa kota di Indonesia juga menemukan sifat ini pada cabai.
        self.main(FadeIn(k4[2]), rt=0.8)
        self.ke(19)  # Inilah mekanisme pertama: kurang sedikit, naik banyak.
        self.main(FadeIn(k4[3], shift=UP * 0.2), Indicate(bC, color=KUNING), rt=1.0)
        self.selesai()


class S4Jeda(CabaiVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        t = judul("Kenapa harga bisa anjlok lagi?")
        sisi = teks("lihat dari sisi petani", 30, MUTED).next_to(t, DOWN, buff=0.3)
        rel = Line(LEFT * 4.5, RIGHT * 4.5, color=MUTED, stroke_width=4).shift(DOWN * 0.3)
        bibit = bibit_ikon(1.3).next_to(rel.get_start(), UP, buff=0.15)
        panen = cabai_ikon(0.6).next_to(rel.get_end(), UP, buff=0.15)
        l_tanam = Text("pindah tanam", font_size=24, color=HIJAU).next_to(rel.get_start(), DOWN, buff=0.25)
        l_panen = Text("mulai panen", font_size=24, color=MERAH).next_to(rel.get_end(), DOWN, buff=0.25)
        br = Brace(rel, DOWN, buff=0.75, color=KUNING)
        l_br = Text("±2,5–3 bulan", font_size=30, color=KUNING).next_to(br, DOWN, buff=0.15)
        src = sumber("Sumber: Ditjen Hortikultura Kementan (2024)")
        kiri = VGroup(Text("hari ini", font_size=26, color=TXT), Text("pegangan: harga hari ini", font_size=22, color=MUTED)
                      ).arrange(DOWN, buff=0.1).next_to(bibit, UP, buff=0.3)
        kanan = VGroup(Text("3 bulan lagi: dijual", font_size=26, color=TXT), Text("harga: ?", font_size=40, color=KUNING)
                       ).arrange(DOWN, buff=0.1).next_to(panen, UP, buff=0.3)

        self.ke(1)  # Lalu kenapa harga bisa anjlok lagi beberapa bulan kemudian?
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Kita perlu melihat dari sisi petani.
        self.main(FadeIn(sisi), rt=0.6)
        self.ke(3)  # Cabai tidak tumbuh dalam semalam.
        self.main(FadeOut(sisi), Create(rel), FadeIn(bibit, shift=UP * 0.2), FadeIn(l_tanam), rt=1.2)
        self.ke(4)  # Dari bibit dipindah ke lahan sampai bisa dipanen, ...
        self.main(FadeIn(panen), FadeIn(l_panen), GrowFromCenter(br), FadeIn(l_br), FadeIn(src), rt=1.2)
        self.ke(5)  # Artinya, petani memutuskan berapa banyak menanam hari ini, ...
        self.main(FadeIn(kiri, shift=DOWN * 0.2), rt=0.8)
        self.ke(6)  # Padahal cabainya baru dijual tiga bulan lagi, ...
        self.main(FadeIn(kanan[0]), rt=0.6)
        self.main(FadeIn(kanan[1], scale=1.4), rt=0.6)
        self.selesai()


class S5Cobweb(CabaiVO):
    """MOMEN AHA: persamaan jeda + jaring laba-laba (kandidat Shorts)."""
    KODE = "S5"
    A, B, S, P0 = 10.0, 1.0, 0.9, 6.0  # ilustrasi: P = 10 − Q, P = 0,9 Q

    def construct(self):
        self.mulai()
        t = judul("Satu persamaan")
        eq = MathTex("Q_t", "=", "c", "+", "d", r"\,P_{t-1}", font_size=84)
        for i, c in [(0, BIRU), (2, MUTED), (4, HIJAU), (5, KUNING)]:
            eq[i].set_color(c)
        eq.next_to(t, DOWN, buff=0.6)

        def baris(sim, c, ket):
            m = MathTex(sim, font_size=44, color=c)
            k = Text(ket, font_size=26, color=TXT)
            return VGroup(m, k)

        arti = VGroup(baris("Q_t", BIRU, "jumlah cabai yang dipanen musim ini"),
                      baris("P_{t-1}", KUNING, "harga musim lalu, saat petani memutuskan menanam"),
                      baris("d", HIJAU, "seberapa peka petani terhadap harga"),
                      baris("c", MUTED, "pasokan dasar yang tetap ada"))
        for b in arti:
            b[1].next_to(b[0], RIGHT, buff=0.4)
        arti.arrange(DOWN, aligned_edge=LEFT, buff=0.3)
        for b in arti:  # rata kolom simbol
            b[1].set_x(arti.get_left()[0] + 1.6 + b[1].width / 2)
        pas_layar(arti, lebar=0.85, tinggi=0.42).next_to(eq, DOWN, buff=0.6)
        kunci = teks("panen hari ini  ←  harga kemarin", 34, KUNING).to_edge(DOWN, buff=0.4)
        kotak_t1 = SurroundingRectangle(eq[5], color=KUNING, buff=0.12)

        # bagian 2: jaring laba-laba
        ax, lab = grafik(6.0, 5.2)
        VGroup(ax, lab).to_edge(LEFT, buff=0.6).shift(DOWN * 0.35)
        ilus = label_pojok("ilustrasi")
        Sg = penawaran(ax, self.S)
        Dg = permintaan(ax, self.A, self.B, MERAH)
        l_S = Text("penawaran", font_size=20, color=BIRU).next_to(ax.c2p(10, 9), RIGHT, buff=0.1)
        l_D = Text("permintaan", font_size=20, color=MERAH).next_to(ax.c2p(10, 0), UR, buff=0.1)
        seg = jaring(ax, self.A, self.B, self.S, self.P0, 5)
        q0 = (self.A - self.P0) / self.B
        mulai_t = Dot(ax.c2p(q0, self.P0), color=KUNING, radius=0.09)
        tinggi = DashedLine(ax.c2p(0, self.P0), ax.c2p(q0, self.P0), color=KUNING, stroke_width=2)
        eq_kecil = eq.copy().scale(0.45).to_corner(UR, buff=0.3).shift(DOWN * 0.45)

        x0 = 1.6
        maks = config.frame_width / 2 - 0.3 - x0
        langkah = VGroup()
        for s, c in [("1. harga tinggi", KUNING), ("2. banyak yang menanam", HIJAU),
                     ("3. ±3 bulan: panen serentak", BIRU), ("    → harga anjlok", MERAH),
                     ("4. tanam dikurangi", HIJAU), ("5. panen sedikit → harga melonjak", KUNING)]:
            m = Text(s, font_size=26, color=c)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            langkah.add(m)
        langkah.arrange(DOWN, aligned_edge=LEFT, buff=0.3).move_to([x0, 1.6, 0], aligned_edge=UL)
        nama = Text("jaring laba-laba", font_size=36, color=KUNING)
        nama2 = Text("model cobweb", font_size=30, color=TXT)
        VGroup(nama, nama2).arrange(DOWN, buff=0.15, aligned_edge=LEFT).next_to(langkah, DOWN, buff=0.5).align_to(langkah, LEFT)

        self.ke(1)  # Ide ini bisa ditulis dalam satu persamaan.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Ki te, sama dengan ce, ditambah de kali pe te minus satu.
        self.main(Write(eq), rt=2.0)
        self.ke(3)  # Ki te adalah jumlah cabai yang dipanen pada musim ini.
        self.main(Indicate(eq[0]), FadeIn(arti[0]), rt=1.0)
        self.ke(4)  # Pe te minus satu adalah harga pada musim sebelumnya, ...
        self.main(Indicate(eq[5]), FadeIn(arti[1]), rt=1.0)
        self.ke(5)  # Huruf de menunjukkan seberapa peka petani terhadap harga: ...
        self.main(Indicate(eq[4]), FadeIn(arti[2]), rt=1.0)
        self.ke(6)  # Sedangkan ce adalah pasokan dasar yang tetap ada.
        self.main(Indicate(eq[2]), FadeIn(arti[3]), rt=1.0)
        self.ke(7)  # Kuncinya ada pada te minus satu.
        self.main(Create(kotak_t1), rt=0.8)
        self.ke(8)  # Panen hari ini ditentukan oleh harga kemarin.
        self.main(FadeIn(kunci, shift=UP * 0.2), rt=0.8)
        self.ke(9)  # Sekarang ikuti apa yang terjadi.
        self.ganti(VGroup(t, arti, kunci, kotak_t1), ReplacementTransform(eq, eq_kecil),
                   Create(ax), FadeIn(lab), Create(Sg), Create(Dg), FadeIn(l_S), FadeIn(l_D), FadeIn(ilus), rt=1.5)
        self.ke(10)  # Harga sedang tinggi.
        self.main(FadeIn(mulai_t, scale=1.5), Create(tinggi), FadeIn(langkah[0]), rt=0.9)
        self.ke(11)  # Banyak petani menanam cabai.
        self.main(Create(seg[0][0]), FadeIn(langkah[1]), rt=1.0)
        self.ke(12)  # Tiga bulan kemudian, panen datang bersamaan.
        self.main(FadeIn(langkah[2]), Indicate(seg[0][0], color=BIRU), rt=1.0)
        self.ke(13)  # Pasokan melimpah, dan harga anjlok.
        self.efek("pop", gain=-12)
        self.main(Create(seg[0][1]), FadeIn(langkah[3]), rt=1.0)
        self.ke(14)  # Melihat harga rendah, petani mengurangi tanaman, ...
        self.main(Create(seg[1][0]), FadeIn(langkah[4]), rt=1.0)
        self.ke(15)  # Tiga bulan kemudian, panen sedikit, dan harga melonjak lagi.
        self.main(Create(seg[1][1]), FadeIn(langkah[5]), rt=1.0)
        self.ke(16)  # Kalau langkah-langkah ini digambar ..., pola seperti jaring laba-laba.
        self.main(Succession(*[Create(m, run_time=0.45) for hv in seg[2:] for m in hv]), rt=2.7)
        self.main(FadeIn(nama, scale=1.2), rt=0.8)
        self.ke(17)  # Para ekonom menyebutnya model jaring laba-laba, atau model cobweb.
        self.main(FadeIn(nama2), rt=0.8)
        self.selesai()


class S6Stabil(CabaiVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Mereda atau makin liar?")
        kiri, jar_k = panel_jaring(10.0, 0.7, 0.9, 7.0, 6, 4.6, 3.6, HIJAU)
        kanan, jar_n = panel_jaring(10.0, 1.15, 0.9, 5.0, 4, 4.6, 3.6, MERAH)
        # jaring ikut dipindah bersama panelnya (dibuat di koordinat sumbu sebelum diatur)
        VGroup(VGroup(kiri, jar_k), VGroup(kanan, jar_n)).arrange(RIGHT, buff=1.6).next_to(t, DOWN, buff=1.7)
        tk = VGroup(Text("petani kurang peka dari pembeli", font_size=22, color=TXT),
                    Text("→ jaring mengerut, harga makin tenang", font_size=22, color=HIJAU)
                    ).arrange(DOWN, buff=0.08).next_to(kiri, UP, buff=0.25)
        tn = VGroup(Text("petani lebih peka dari pembeli", font_size=22, color=TXT),
                    Text("→ jaring melebar, ayunan membesar", font_size=22, color=MERAH)
                    ).arrange(DOWN, buff=0.08).next_to(kanan, UP, buff=0.25)
        bandingkan = teks("bandingkan kemiringan dua garis", 28, KUNING).next_to(t, DOWN, buff=0.25)
        ilus = label_pojok("ilustrasi")
        curam = teks("pembeli cabai tetap membeli → garis permintaan curam", 26, MERAH).to_edge(DOWN, buff=0.3)
        aha = teks("sifat yang membuat lonjakan tinggi = sifat yang membuat jaring melebar", 28, KUNING)
        aha.to_edge(DOWN, buff=0.3)

        t2 = judul("Terlihat di lapangan")
        k1 = kartu_tag("CIAMIS · 2010", "Banyak petani menanam agar bisa panen saat Lebaran\n→ panen bersamaan → harga merosot setelah Lebaran",
                       KUNING, 11.0, 26)
        s1 = Text("Kontan, 20 September 2010", font_size=18, color=MUTED)
        k2 = kartu_tag("KEMENDAG · MARET 2024", "Panen raya → harga cabai di bawah harga acuan\n→ petani tidak mendapat untung yang wajar",
                       MERAH, 11.0, 26)
        s2 = Text("Dirjen PDN Kemendag, via Kontan, 23 Maret 2024", font_size=18, color=MUTED)
        g1, g2 = VGroup(k1, s1).arrange(DOWN, buff=0.1, aligned_edge=RIGHT), VGroup(k2, s2).arrange(DOWN, buff=0.1, aligned_edge=RIGHT)
        VGroup(g1, g2).arrange(DOWN, buff=0.4).next_to(t2, DOWN, buff=0.5)

        t3 = judul("Di mana ayunan bisa diredam?")
        redam = VGroup(*[Text(s, font_size=30, color=c) for s, c in [
            ("informasi: berapa banyak yang sedang ditanam", BIRU),
            ("pola tanam yang bergiliran", HIJAU),
            ("pengeringan cabai saat panen melimpah", KUNING),
            ("distribusi: daerah panen → daerah kekurangan", MERAH)]]).arrange(DOWN, aligned_edge=LEFT, buff=0.45)
        pas_layar(redam, lebar=0.85).next_to(t3, DOWN, buff=0.7)

        self.ke(1)  # Apakah ayunan ini akan mereda, atau makin liar?
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Jawabannya ada pada perbandingan dua kemiringan.
        self.main(FadeIn(bandingkan), FadeIn(ilus), FadeIn(kiri), FadeIn(kanan), rt=1.0)
        self.ke(3)  # Kalau petani kurang peka ..., jaringnya mengerut ke tengah.
        self.main(FadeIn(tk[0]), Succession(*[Create(m, run_time=0.3) for m in jar_k]), rt=3.0)
        self.ke(4)  # Harga berayun, tapi makin lama makin tenang.
        self.main(FadeIn(tk[1]), rt=0.6)
        self.ke(5)  # Kalau sebaliknya, petani lebih peka daripada pembeli, jaringnya melebar.
        self.main(FadeIn(tn[0]), Succession(*[Create(m, run_time=0.4) for m in jar_n]), rt=3.2)
        self.ke(6)  # Ayunannya makin besar dari musim ke musim.
        self.main(FadeIn(tn[1]), rt=0.6)
        self.ke(7)  # Sekarang ingat mekanisme pertama.
        self.main(kiri.animate.set_opacity(0.3), jar_k.animate.set_opacity(0.3), tk.animate.set_opacity(0.3), rt=0.6)
        self.ke(8)  # Pembeli cabai tidak peka terhadap harga, karena tetap membeli.
        self.main(Indicate(kanan[3], color=KUNING), FadeIn(curam), rt=1.0)
        self.ke(9)  # Sifat yang membuat lonjakan harga tinggi, ... cenderung melebar.
        self.efek("pop")
        self.main(ReplacementTransform(curam, aha), Indicate(jar_n, color=KUNING), rt=1.2)
        self.ke(10)  # Pola ini terlihat di lapangan.
        self.ganti(VGroup(t, bandingkan, ilus, kiri, kanan, jar_k, jar_n, tk, tn, aha), Write(t2), rt=0.8)
        self.ke(11)  # Tahun 2010, petani di Ciamis bercerita, ...
        self.efek("kartu")
        self.main(FadeIn(k1, shift=UP * 0.2), FadeIn(s1), rt=0.8)
        self.ke(13)  # Maret 2024, Kementerian Perdagangan menyebut ...
        self.efek("kartu")
        self.main(FadeIn(k2, shift=UP * 0.2), FadeIn(s2), rt=0.8)
        self.ke(14)  # Model ini juga menunjukkan di mana ayunan bisa diredam: ...
        self.ganti(VGroup(t2, g1, g2), Write(t3), rt=0.8)
        self.main(LaggedStart(*[FadeIn(r, shift=RIGHT * 0.2) for r in redam], lag_ratio=0.6), rt=4.0)
        self.selesai()


class S7Batas(CabaiVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Batas model")
        x0 = -6.3
        maks = config.frame_width / 2 - 0.3 - x0

        def bar(s, c, sz=28):
            m = Text(s, font_size=sz, color=c, line_spacing=0.8)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        b1 = bar("1. cuaca tidak ada di dalam persamaan", TXT)
        b1b = bar("lonjakan Februari 2026 dipicu hujan, bukan keputusan tanam", MUTED, 24)
        b2 = bar("2. model menganggap satu harga nasional", TXT)
        hal1 = VGroup(b1, b1b, b2).arrange(DOWN, aligned_edge=LEFT, buff=0.25)
        hal1.move_to([x0, t.get_bottom()[1] - 0.45, 0], aligned_edge=UL)

        skala = 9.0 / 200000
        r1 = Rectangle(width=22500 * skala, height=0.5, color=HIJAU, fill_opacity=0.85, stroke_width=0)
        r2 = Rectangle(width=200000 * skala, height=0.5, color=MERAH, fill_opacity=0.85, stroke_width=0)
        VGroup(r1, r2).arrange(DOWN, buff=0.75, aligned_edge=LEFT).next_to(hal1, DOWN, buff=0.7).align_to(hal1, LEFT)
        n1 = Text("terendah · Rp22.500/kg", font_size=22, color=HIJAU).next_to(r1, UP, buff=0.08).align_to(r1, LEFT)
        n2 = Text("Kab. Nduga, Papua Pegunungan · Rp200.000/kg", font_size=22, color=MERAH).next_to(r2, UP, buff=0.08).align_to(r2, LEFT)
        ket = Text("cabai rawit, s.d. pekan ke-2 Februari 2026", font_size=20, color=MUTED).next_to(r2, DOWN, buff=0.15).align_to(r2, LEFT)
        src = sumber("Sumber: BPS (Rakor Inflasi Daerah, 18 Feb 2026)")
        ongkos = bar("jarak & ongkos angkut ikut menentukan harga", KUNING, 26).next_to(ket, DOWN, buff=0.3).align_to(ket, LEFT)

        b3 = bar("3. petani tidak memutuskan serentak,\n    tidak semua melihat harga yang sama", TXT)
        b3b = bar("cabai bisa dikeringkan · pemerintah bisa menambah pasokan (operasi pasar)", MUTED, 24)
        hal2 = VGroup(b3, b3b).arrange(DOWN, aligned_edge=LEFT, buff=0.3)
        hal2.move_to([x0, t.get_bottom()[1] - 0.45, 0], aligned_edge=UL)

        mis = kartu_tag("SALAH PAHAM", "harga cabai mahal = petani pasti untung besar", MERAH, 11.0, 30)
        belum = Text("Belum tentu.", font_size=40, color=KUNING)
        fakta = kartu_tag("FAKTA", "saat hujan, panen petani juga berkurang\nharga di pasar ≠ harga yang diterima petani", HIJAU, 11.0, 28)
        contoh = Text("contoh Agustus 2021 (cabai keriting): petani Rp4–5 ribu/kg · pasar ±Rp23 ribu/kg — AACI via detikFinance",
                      font_size=18, color=MUTED)
        hal3 = VGroup(mis, belum, fakta, contoh).arrange(DOWN, buff=0.35)
        pas_layar(hal3, lebar=0.92, tinggi=0.72).next_to(t, DOWN, buff=0.45)

        data = teks("data nyata → model deret waktu (mis. ARCH/GARCH, ARIMA)", 30, BIRU).move_to(UP * 0.8)
        inti = VGroup(Text("cerita besarnya tetap sama:", font_size=30, color=MUTED),
                      Text("permintaan tidak lentur  +  panen yang datang terlambat", font_size=34, color=KUNING)
                      ).arrange(DOWN, buff=0.3)
        pas_layar(inti, lebar=0.92).next_to(data, DOWN, buff=0.8)

        self.ke(1)  # Tapi model ini sangat disederhanakan.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Pertama, cuaca tidak ada di dalam persamaan.
        self.main(FadeIn(b1, shift=RIGHT * 0.2), rt=0.6)
        self.ke(3)  # Padahal lonjakan Februari 2026 dipicu hujan, bukan keputusan tanam.
        self.main(FadeIn(b1b), rt=0.6)
        self.ke(4)  # Kedua, model menganggap ada satu harga nasional.
        self.main(FadeIn(b2, shift=RIGHT * 0.2), rt=0.6)
        self.ke(5)  # Kenyataannya, ... terendah ... dua puluh dua ribu lima ratus ..., Nduga ... dua ratus ribu.
        self.main(GrowFromEdge(r1, LEFT), FadeIn(n1), FadeIn(src), rt=0.8)
        self.main(GrowFromEdge(r2, LEFT), FadeIn(n2), FadeIn(ket), rt=1.6)
        self.ke(6)  # Jarak dan ongkos angkut ikut menentukan harga.
        self.main(FadeIn(ongkos), rt=0.6)
        self.ke(7)  # Ketiga, tidak semua petani memutuskan serentak, ...
        self.ganti(VGroup(hal1, r1, r2, n1, n2, ket, src, ongkos), FadeIn(b3, shift=RIGHT * 0.2), rt=0.8)
        self.ke(8)  # Cabai juga bisa dikeringkan, dan pemerintah bisa menambah pasokan lewat operasi pasar.
        self.main(FadeIn(b3b), rt=0.6)
        self.ke(9)  # Satu salah paham yang sering muncul: ...
        self.ganti(hal2, FadeIn(mis), rt=0.8)
        self.ke(10)  # Belum tentu.
        self.main(FadeIn(belum, scale=1.2), rt=0.5)
        self.ke(11)  # Saat hujan, panen petani juga berkurang, ...
        self.efek("kartu")
        self.main(FadeIn(fakta, shift=UP * 0.2), FadeIn(contoh), rt=0.8)
        self.ke(12)  # Untuk membaca data harga yang sesungguhnya, ... model deret waktu ...
        self.ganti(hal3, FadeIn(data), rt=0.8)
        self.ke(13)  # Tapi cerita besarnya tetap sama: ...
        self.main(FadeIn(inti[0]), rt=0.5)
        self.main(FadeIn(inti[1], shift=UP * 0.2), rt=0.8)
        self.selesai()


class S8PetaMateri(CabaiVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SMP", BIRU), ("SMA", KUNING), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=2.0, height=0.8 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=26, color=TXT).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.32, tinggi=0.45).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        kanan_x = float(anak.get_right()[0]) + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def baris(m, ref, buff):
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m.next_to(ref, DOWN, buff=buff).align_to(np.array([kanan_x, 0, 0]), LEFT)

        y0 = Dot().move_to([kanan_x, t.get_bottom()[1] - 0.2, 0]).set_opacity(0)
        smp = baris(Text("SMP: persamaan garis lurus & kemiringannya", font_size=26, color=BIRU), y0, 0.15)
        smp2 = baris(VGroup(MathTex(r"P = a - b\,Q", font_size=38, color=TXT),
                            Text("= garis permintaan", font_size=22, color=MUTED)).arrange(RIGHT, buff=0.3), smp, 0.15)
        sma = baris(Text("SMA: barisan — suku dihitung dari suku sebelumnya", font_size=26, color=KUNING), smp2, 0.35)
        sma2 = baris(VGroup(MathTex(r"P_t = f(P_{t-1})", font_size=38, color=TXT),
                            Text("= harga musim ini dari harga musim lalu", font_size=22, color=MUTED)
                            ).arrange(RIGHT, buff=0.3), sma, 0.15)
        kul = baris(Text("Kuliah: persamaan beda & analisis kestabilan", font_size=26, color=MERAH), sma2, 0.35)
        kul2 = baris(VGroup(MathTex(r"P_t = k - bd\,P_{t-1}", font_size=38, color=TXT),
                            Text("mereda jika bd < 1", font_size=22, color=MERAH)).arrange(RIGHT, buff=0.4), kul, 0.15)
        eko = baris(Text("Ekonomi: elastisitas = kepekaan permintaan terhadap harga", font_size=24, color=MUTED), kul2, 0.35)
        dw = baris(Text("Statistika: deret waktu — memantau & meramalkan harga pangan", font_size=24, color=MUTED), eko, 0.2)
        daftar = VGroup(smp, smp2, sma, sma2, kul, kul2, eko, dw)
        if daftar.get_bottom()[1] < -config.frame_height / 2 + 0.3:
            daftar.shift(UP * (-config.frame_height / 2 + 0.3 - daftar.get_bottom()[1]))

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SMP, kamu belajar persamaan garis lurus dan kemiringannya.
        self.main(Indicate(anak[0]), FadeIn(smp), rt=0.8)
        self.ke(3)  # Itulah garis penawaran dan permintaan.
        self.main(FadeIn(smp2), rt=0.8)
        self.ke(4)  # Di SMA, kamu bertemu barisan, ...
        self.main(Indicate(anak[1]), FadeIn(sma), rt=0.8)
        self.ke(5)  # Itulah harga musim ini yang ditentukan oleh harga musim lalu.
        self.main(FadeIn(sma2), rt=0.8)
        self.ke(6)  # Di kuliah, ide ini berkembang menjadi persamaan beda dan analisis kestabilan: ...
        self.main(Indicate(anak[2]), FadeIn(kul), rt=0.8)
        self.main(FadeIn(kul2), rt=1.0)
        self.ke(7)  # Di ilmu ekonomi, kemiringan permintaan dipelajari sebagai elastisitas.
        self.main(FadeIn(eko), rt=0.8)
        self.ke(8)  # Dan untuk data nyata, ada statistika deret waktu, ...
        self.main(FadeIn(dw), rt=0.8)
        self.selesai()


class S9Penutup(CabaiVO):
    KODE = "S9"

    def construct(self):
        self.mulai()
        a = teks("Harga cabai naik-turun bukan sekadar soal untung dan sial.", 32)
        k1 = kartu_tag("MEKANISME 1", "permintaan tidak lentur\nkurang sedikit → naik banyak", MERAH, 5.6, 26)
        k2 = kartu_tag("MEKANISME 2", "panen datang ±3 bulan kemudian\n→ harga berayun", KUNING, 5.6, 26)
        dua = VGroup(k1, k2).arrange(RIGHT, buff=0.6)
        VGroup(a, dua).arrange(DOWN, buff=0.7).move_to(ORIGIN)
        pas_layar(dua, lebar=0.92)
        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("Kamu petani cabai, dan harga sedang tinggi.", font_size=34, color=TXT),
            Text("Tanam lebih banyak?", font_size=38, color=HIJAU),
            Text("Bagaimana kalau semua petani berpikir sama?", font_size=38, color=KUNING),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.4)
        pas_layar(tanya, tinggi=0.8)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Ada Matematikanya", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Harga cabai yang naik-turun bukan sekadar soal untung dan sial.
        self.main(FadeIn(a), rt=1.0)
        self.ke(2)  # Ada dua mekanisme yang bisa digambar: ...
        self.main(LaggedStart(FadeIn(k1, shift=UP * 0.2), FadeIn(k2, shift=UP * 0.2), lag_ratio=0.5), rt=1.5)
        self.ke(3)  # Sekarang giliranmu.
        self.ganti(VGroup(a, dua), FadeIn(tanya[0]), rt=0.6)
        self.ke(4)  # Bayangkan kamu petani cabai, dan harga sedang tinggi.
        self.main(FadeIn(tanya[1]), rt=0.8)
        self.ke(5)  # Apakah kamu menanam lebih banyak?
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.ke(6)  # Lalu, apa yang terjadi kalau semua petani berpikir sama?
        self.main(FadeIn(tanya[3]), rt=0.8)
        self.ke(7)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[4]), rt=0.6)
        self.ke(8)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua episode)
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


class S10Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "cabai"
    KODE = "S10"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "BPS. Rakor Pengendalian Inflasi Daerah, 9 & 18 Feb 2026 (via Bisnis.com, DDTCNews, Koran Jakarta).",
            "Bank Indonesia (2026). Analisis Inflasi Februari 2026.",
            "Badan Pangan Nasional (Sarwo Edhy), via CNBC Indonesia, 3 Mar 2026.",
            "Kementan. Deskripsi varietas cabai rawit CR 29425 (SK Mentan 606/Kpts/PV.240/D/IX/2024).",
            "Ditjen Hortikultura Kementan (2024). Budidaya Cabe di Perkotaan.",
            "Wachdijono (2020). Sifat elastisitas permintaan cabai rawit ... Kota Cirebon. COMPOSITE 2(1).",
            "Pratama & Yasa. Elastisitas harga cabai ... PKL Kota Denpasar. E-Jurnal EP Unud 7(9).",
            "Ezekiel, M. (1938). The Cobweb Theorem. Quarterly Journal of Economics 52(2).",
            "Kontan (20 Sep 2010). Lebaran usai, harga cabe anjlok.",
            "Kemendag (Isy Karim), via Kontan, 23 Mar 2024.",
            "AACI (Abdul Hamid), via detikFinance, 31 Agu 2021.",
            "Analisis volatilitas harga produsen cabai merah & rawit, Jawa Barat. Agro Ekonomi 28(2), 2017.",
            "UGM: pengeringan cabai (ugm.ac.id) · Kementan: operasi pasar cabai, via Bisnis.com, 10 Mar 2026.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.16)
        catatan = VGroup(
            Text("Garis penawaran–permintaan & jaring laba-laba pada animasi adalah ilustrasi, bukan data asli.",
                 font_size=18, color=MUTED),
            Text("Narasi menggunakan suara AI · tautan lengkap di deskripsi", font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.3)
        pas_layar(isi, lebar=0.92, tinggi=0.8).next_to(t, DOWN, buff=0.3)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.1), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


class ShortsCabai(CabaiVO):
    """Shorts 9:16 (±50 dtk) = potongan VO S4 kalimat 3–6 + S5 kalimat 9–15, lalu kartu penutup tanpa VO.
    Render: uv run manim -qh -r 1080,1920 cabai.py ShortsCabai"""
    KODE = "SHORTS"
    EKOR = 4.0
    A, B, S, P0 = S5Cobweb.A, S5Cobweb.B, S5Cobweb.S, S5Cobweb.P0

    def cues(self):
        d = json.loads(Path("vo", self.EPISODE, "cues.json").read_text())
        s4, s5 = d["S4"], d["S5"]
        a0, a1 = s4["kalimat"][2], s4["total"]
        b0, b1 = s5["kalimat"][8], s5["kalimat"][15]
        self.potong = (a0, a1, b0, b1)
        kal = [k - a0 for k in s4["kalimat"][2:]] + [k - b0 + (a1 - a0) for k in s5["kalimat"][8:15]]
        total = (a1 - a0) + (b1 - b0)
        # entri komposit untuk srt_naskah.py: uv run python srt_naskah.py cabai "ShortsCabai" <out.srt> 1920p60
        p = Path("vo", self.EPISODE, "cues.json")
        d["ShortsCabai"] = {"susunan": [["S4", 3, 6], ["S5", 9, 15]], "kalimat": [round(k, 2) for k in kal],
                            "total": round(total, 2), "jeda": s4["jeda"][2:] + s5["jeda"][8:15]}
        p.write_text(json.dumps(d, indent=1))
        return kal, total

    def mulai(self):
        self.t = 0.0
        self.kal, self.total = self.cues()
        if PAKAI_SUARA:
            a0, a1, b0, b1 = self.potong
            vo = Path("vo", self.EPISODE)
            out = vo / "SHORTS.wav"
            f = (f"[0:a]atrim=start={a0}:end={a1},asetpts=PTS-STARTPTS[x];"
                 f"[1:a]atrim=start={b0}:end={b1},asetpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=0:a=1[o]")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(vo / "S4.wav"), "-i", str(vo / "S5.wav"),
                            "-filter_complex", f, "-map", "[o]", str(out)], check=True)
            self.add_sound(str(out))

    def construct(self):
        self.mulai()
        W = config.frame_width
        tanya = Text("Kenapa harga cabai\nnaik-turun?", font_size=40, color=TXT, line_spacing=0.8)
        pas_layar(tanya, lebar=0.9).to_edge(UP, buff=0.7)
        seri = Text("Ada Matematikanya", font_size=24, color=KUNING).next_to(tanya, DOWN, buff=0.2)

        # bagian 1: jeda tanam–panen
        rel = Line(LEFT * W * 0.38, RIGHT * W * 0.38, color=MUTED, stroke_width=4).shift(UP * 0.6)
        bibit = bibit_ikon(0.9).next_to(rel.get_start(), UP, buff=0.1)
        panen = cabai_ikon(0.4).next_to(rel.get_end(), UP, buff=0.25)
        br = Brace(rel, DOWN, buff=0.2, color=KUNING)
        l_br = Text("±2,5–3 bulan", font_size=30, color=KUNING).next_to(br, DOWN, buff=0.1)
        hari = Text("tanam hari ini:\npegangan harga hari ini", font_size=24, color=TXT, line_spacing=0.8)
        nanti = Text("dijual 3 bulan lagi:\nharga ?", font_size=24, color=KUNING, line_spacing=0.8)
        VGroup(hari, nanti).arrange(DOWN, buff=0.4, aligned_edge=LEFT).next_to(l_br, DOWN, buff=0.6)
        pas_layar(VGroup(hari, nanti), lebar=0.9)
        bag1 = VGroup(rel, bibit, panen, br, l_br, hari, nanti)

        # bagian 2: jaring laba-laba — keterangan di ATAS grafik, grafik di atas zona UI Shorts (bawah ±20%)
        y_cap = seri.get_bottom()[1] - 0.5

        def cap(s, c):
            m = Text(s, font_size=30, color=c)
            pas_layar(m, lebar=0.9)
            return m.move_to([0, y_cap, 0])

        caps = [cap("harga tinggi", KUNING), cap("banyak yang menanam", HIJAU), cap("panen serentak", BIRU),
                cap("harga anjlok", MERAH), cap("tanam dikurangi", HIJAU), cap("harga melonjak lagi", KUNING)]
        ax, lab = grafik(W * 0.75, W * 0.62, size=18)
        VGroup(ax, lab).next_to(caps[0], DOWN, buff=0.45).set_x(0)
        Sg = penawaran(ax, self.S)
        Dg = permintaan(ax, self.A, self.B, MERAH)
        seg = jaring(ax, self.A, self.B, self.S, self.P0, 5)
        q0 = (self.A - self.P0) / self.B
        titik = Dot(ax.c2p(q0, self.P0), color=KUNING, radius=0.08)
        ilus = Text("ilustrasi", font_size=16, color=MUTED).next_to(ax, UP, buff=0.05).align_to(ax, RIGHT)
        akhir = VGroup(Text("Kalau semua petani\nberpikir sama,\napa yang terjadi?", font_size=40, color=TXT, line_spacing=0.8),
                       Text("Video lengkap:\nAda Matematikanya #2", font_size=28, color=KUNING, line_spacing=0.8)
                       ).arrange(DOWN, buff=0.8)
        pas_layar(akhir, lebar=0.9)

        def tukar(lama, baru):
            return [FadeOut(lama), FadeIn(baru)]

        self.add(tanya, seri)
        self.ke(1)  # Cabai tidak tumbuh dalam semalam.
        self.main(Create(rel), FadeIn(bibit, shift=UP * 0.2), rt=1.0)
        self.ke(2)  # Dari bibit dipindah ke lahan sampai bisa dipanen, ...
        self.main(FadeIn(panen), GrowFromCenter(br), FadeIn(l_br), rt=1.0)
        self.ke(3)  # Artinya, petani memutuskan ... harga hari ini sebagai pegangan.
        self.main(FadeIn(hari), rt=0.8)
        self.ke(4)  # Padahal cabainya baru dijual tiga bulan lagi, ...
        self.main(FadeIn(nanti), rt=0.8)
        self.ke(5)  # Sekarang ikuti apa yang terjadi.
        self.ganti(bag1, Create(ax), FadeIn(lab), Create(Sg), Create(Dg), FadeIn(ilus), rt=1.2)
        self.ke(6)  # Harga sedang tinggi.
        self.main(FadeIn(titik, scale=1.5), FadeIn(caps[0]), rt=0.8)
        self.ke(7)  # Banyak petani menanam cabai.
        self.main(Create(seg[0][0]), *tukar(caps[0], caps[1]), rt=1.0)
        self.ke(8)  # Tiga bulan kemudian, panen datang bersamaan.
        self.main(Indicate(seg[0][0], color=BIRU), *tukar(caps[1], caps[2]), rt=1.0)
        self.ke(9)  # Pasokan melimpah, dan harga anjlok.
        self.main(Create(seg[0][1]), *tukar(caps[2], caps[3]), rt=1.0)
        self.ke(10)  # Melihat harga rendah, petani mengurangi tanaman, ...
        self.main(Create(seg[1][0]), *tukar(caps[3], caps[4]), rt=1.0)
        self.ke(11)  # Tiga bulan kemudian, panen sedikit, dan harga melonjak lagi.
        self.main(Create(seg[1][1]), *tukar(caps[4], caps[5]), rt=1.0)
        self.main(Succession(*[Create(m, run_time=0.4) for hv in seg[2:] for m in hv]), rt=2.4)
        self.selesai()
        self.main(FadeOut(VGroup(ax, lab, Sg, Dg, titik, ilus, caps[5], *[m for hv in seg for m in hv])),
                  FadeIn(akhir), rt=0.8)
        self.wait(self.EKOR - 0.8)


class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s cabai.py Thumbnail"""

    def construct(self):
        ax, lab = grafik(6.2, 5.6, size=22)
        VGroup(ax, lab).to_edge(LEFT, buff=0.5).shift(DOWN * 0.2)
        Sg = penawaran(ax, 0.9)
        Dg = permintaan(ax, 10.0, 1.15, MERAH)
        jar = VGroup(*[m for hv in jaring(ax, 10.0, 1.15, 0.9, 5.0, 4, sw=6) for m in hv])
        ikon = cabai_ikon(0.9)
        angka = Text("Rp57 rb → Rp67 rb", font_size=52, color=KUNING)
        judul_ = Text("Kenapa harga\ncabai melonjak?", font_size=64, color=TXT, line_spacing=0.8)
        kanan = VGroup(ikon, angka, judul_).arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.5 - (ax.get_right()[0] + 0.6)
        kanan.scale_to_fit_width(min(kanan.width, lebar)).to_edge(RIGHT, buff=0.5).shift(UP * 0.3)
        merek = Text("Ada Matematikanya", font_size=36, color=KUNING)
        merek.scale_to_fit_width(min(merek.width, lebar)).to_corner(DR, buff=0.5)
        self.add(ax, Sg, Dg, jar, kanan, merek)
