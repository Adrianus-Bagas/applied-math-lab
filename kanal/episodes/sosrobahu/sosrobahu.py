"""Kilas Balik Matematika #3 — Sosrobahu (T11).

Render semua:
    tools/produksi.sh episode sosrobahu "S1Hook S2Konteks S3Kisah S4Tekanan S5Putar S6Fakta S7Berantai S8Andai S9PetaMateri S10Penutup S11Pustaka"
Uji satu scene tanpa suara:
    MUI_SUARA=0 uv run manim -ql episodes/sosrobahu/sosrobahu.py S4Tekanan
Thumbnail:
    uv run manim -qh -s episodes/sosrobahu/sosrobahu.py Thumbnail

Utilitas baru (dapat dipakai ulang untuk tema teknik & konstruksi):
    jalan_atas(lebar)              — jalan 4 lajur tampak atas + median
    lalu_lintas(lebar, laju)       — mobil bergerak terus (updater); ValueTracker `laju` 0 = berhenti
    mobil_atas(warna) / kepala_tiang() — ikon tampak atas
    penampang()                    — potongan melintang jalan + tiang + kepala tiang
"""
from manim import *
import numpy as np

from mui import *

ASPAL, MEDIAN, BETON, OLI = "#1E293B", "#334155", "#CBD5E1", "#D97706"
ROSA, UNGU = "#F472B6", "#A78BFA"
Y_LAJUR = [0.975, 0.425, -0.425, -0.975]   # dua lajur ke kiri (atas), dua ke kanan (bawah)


class SosrobahuVO(SceneVO):
    EPISODE = "sosrobahu"


# ---------- utilitas ----------
def jalan_atas(lebar=13.0):
    """Jalan 4 lajur tampak atas (tinggi 2,5) dengan median di y = 0."""
    aspal = Rectangle(width=lebar, height=2.5, fill_color=ASPAL, fill_opacity=1, stroke_width=0)
    median = Rectangle(width=lebar, height=0.3, fill_color=MEDIAN, fill_opacity=1, stroke_width=0)
    garis = VGroup(*[DashedLine([-lebar / 2, y, 0], [lebar / 2, y, 0], color=MUTED, stroke_width=2,
                                dash_length=0.25) for y in (0.7, -0.7)])
    tepi = VGroup(*[Line([-lebar / 2, y, 0], [lebar / 2, y, 0], color=TXT, stroke_width=2) for y in (1.25, -1.25)])
    return VGroup(aspal, median, garis, tepi)


def mobil_atas(warna, s=1.0):
    """Mobil tampak atas, menghadap ke kanan."""
    badan = RoundedRectangle(corner_radius=0.08 * s, width=0.7 * s, height=0.34 * s,
                             fill_color=warna, fill_opacity=1, stroke_width=0)
    kaca = Rectangle(width=0.14 * s, height=0.26 * s, fill_color=BG, fill_opacity=0.7, stroke_width=0)
    kaca.move_to(badan.get_center() + RIGHT * 0.15 * s)
    return VGroup(badan, kaca)


def lalu_lintas(lebar, laju, n=12, seed=3):
    """Mobil bergerak terus di 4 lajur (juga saat self.wait). laju = ValueTracker pengali kecepatan."""
    rng = np.random.default_rng(seed)
    warna = [BIRU, HIJAU, KUNING, ROSA, TXT]
    per_lajur = int(np.ceil(n / 4))
    g = VGroup()
    for k in range(n):
        j = k % 4
        arah = -1 if j < 2 else 1
        x = -lebar / 2 + (k // 4 + 0.5 + rng.uniform(-0.25, 0.25)) * lebar / per_lajur
        m = mobil_atas(warna[k % 5]).move_to([x, Y_LAJUR[j], 0])
        if arah < 0:
            m.rotate(PI)
        v = arah * rng.uniform(1.3, 2.0)

        def gerak(mob, dt, v=v):
            mob.shift(RIGHT * v * laju.get_value() * dt)
            x = mob.get_center()[0]
            if x > lebar / 2:
                mob.shift(LEFT * lebar)
            elif x < -lebar / 2:
                mob.shift(RIGHT * lebar)

        m.add_updater(gerak)
        g.add(m)
    return g


def kepala_tiang(panjang=2.9, lebar=0.4):
    """Kepala tiang tampak atas (mendatar = sejajar jalan)."""
    return Rectangle(width=panjang, height=lebar, fill_color=BETON, fill_opacity=1,
                     stroke_color=MUTED, stroke_width=2)


def tiang_atas(x=0.0):
    return Square(0.45, fill_color=MUTED, fill_opacity=1, stroke_width=0).move_to([x, 0, 0])


def penampang():
    """Potongan melintang: tanah + 4 mobil tampak depan + tiang + kepala tiang (T)."""
    tanah = Line([-5.5, -2.6, 0], [5.5, -2.6, 0], color=TXT, stroke_width=3)
    median = Rectangle(width=0.8, height=0.25, fill_color=MEDIAN, fill_opacity=1, stroke_width=0)
    median.move_to([0, -2.475, 0])
    mobil = VGroup()
    for x, c in zip((-3.6, -1.6, 1.6, 3.6), (BIRU, KUNING, HIJAU, ROSA)):
        b = RoundedRectangle(corner_radius=0.1, width=1.0, height=0.55, fill_color=c, fill_opacity=1,
                             stroke_width=0).move_to([x, -2.25, 0])
        mobil.add(b)
    tiang = Rectangle(width=0.6, height=3.0, fill_color=MUTED, fill_opacity=1, stroke_width=0)
    tiang.move_to([0, -1.1, 0])
    kepala = Rectangle(width=8.6, height=0.7, fill_color=BETON, fill_opacity=1, stroke_color=MUTED)
    kepala.move_to([0, 0.75, 0])
    return VGroup(tanah, median, mobil, tiang, kepala)


def piringan_samping(lebar=4.0):
    """Dua piringan saling menangkup (tampak samping) + lapisan oli + segel karet."""
    atas = Rectangle(width=lebar, height=0.4, fill_color=BETON, fill_opacity=1, stroke_color=MUTED)
    bawah = atas.copy()
    oli = Rectangle(width=lebar - 0.3, height=0.14, fill_color=OLI, fill_opacity=0.9, stroke_width=0)
    VGroup(atas, oli, bawah).arrange(DOWN, buff=0.02)
    segel = VGroup(*[Circle(0.09, fill_color="#0B1220", fill_opacity=1, stroke_color=TXT, stroke_width=1)
                     .move_to(oli.get_center() + s * RIGHT * (lebar / 2 - 0.12)) for s in (-1, 1)])
    return VGroup(atas, bawah, oli, segel)


def mobil_besar():
    """Mobil tampak atas (ukuran besar) menghadap ke kanan; roda di 4 sudut."""
    badan = RoundedRectangle(corner_radius=0.3, width=3.2, height=1.4, fill_color=BIRU, fill_opacity=1,
                             stroke_width=0)
    kaca = RoundedRectangle(corner_radius=0.1, width=0.5, height=1.1, fill_color=BG, fill_opacity=0.6,
                            stroke_width=0).move_to(RIGHT * 0.55)
    roda = VGroup(*[RoundedRectangle(corner_radius=0.05, width=0.55, height=0.22, fill_color="#0B1220",
                                     fill_opacity=1, stroke_color=MUTED, stroke_width=1)
                    .move_to([x, y, 0]) for x in (-1.0, 1.0) for y in (0.8, -0.8)])
    return VGroup(roda, badan, kaca)


def kanan_dari(mob, s, c=TXT, size=28, jarak=0.6):
    """Teks rata kiri di sisi kanan mob, dipersempit agar tidak keluar layar."""
    t = Text(s, font_size=size, color=c, line_spacing=0.8)
    x0 = mob.get_right()[0] + jarak
    maks = config.frame_width / 2 - 0.4 - x0
    if t.width > maks:
        t.scale_to_fit_width(maks)
    return t.move_to([x0 + t.width / 2, mob.get_center()[1], 0])


# ---------- S1 ----------
class S1Hook(SosrobahuVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        laju = ValueTracker(1.0)
        jalan = jalan_atas().shift(DOWN * 0.5)
        mobil = lalu_lintas(13.0, laju).shift(DOWN * 0.5)
        t = judul("Jalan tol layang di atas jalan yang ramai")
        tiang = VGroup(*[tiang_atas(x) for x in (-4.5, -1.5, 1.5, 4.5)]).shift(DOWN * 0.5)
        lengan = kepala_tiang().rotate(PI / 2).move_to(tiang[2])
        berat = chip("hampir 500 ton", KUNING).next_to(jalan, DOWN, buff=0.3).shift(RIGHT * 1.5)
        tutup = Rectangle(width=2.4, height=2.5, fill_color=MERAH, fill_opacity=0.35, stroke_color=MERAH)
        tutup.move_to(tiang[2])
        ditutup = Text("cor di tempat → lajur ditutup berbulan-bulan", font_size=28, color=MERAH)
        ditutup.next_to(jalan, DOWN, buff=0.35)
        sejajar = kepala_tiang().move_to(tiang[2])
        ide = Text("cor sejajar jalan, lalu putar 90°", font_size=30, color=HIJAU).next_to(jalan, DOWN, buff=0.35)
        tanya = Text("Bagaimana memutar beton seberat itu?", font_size=36, color=KUNING)
        tanya.next_to(jalan, DOWN, buff=0.35)
        rumus = Text("rumus SMP:  P = F / A", font_size=44, color=TXT).move_to(t)

        self.ke(1)  # Bayangkan salah satu jalan paling sibuk di Jakarta.
        self.main(FadeIn(jalan), rt=0.8)
        self.ke(2)  # Ribuan kendaraan lewat setiap jam.
        self.main(FadeIn(mobil), rt=0.6)
        self.ke(3)  # Tepat di atasnya, kita harus membangun jalan tol layang.
        self.main(Write(t), LaggedStart(*[FadeIn(p, scale=0.5) for p in tiang], lag_ratio=0.2), rt=1.2)
        self.ke(4)  # Masalahnya, setiap tiang butuh lengan beton melintang ...
        self.main(FadeIn(lengan), FadeIn(berat), rt=0.8)
        self.ke(5)  # Kalau dicor di posisinya, jalan di bawahnya harus ditutup berbulan-bulan.
        self.main(FadeIn(tutup), laju.animate.set_value(0), FadeOut(berat), FadeIn(ditutup), rt=1.0)
        self.ke(6)  # ... cor lengannya sejajar jalan, lalu putar sembilan puluh derajat.
        self.main(FadeOut(tutup), FadeOut(lengan), FadeOut(ditutup), laju.animate.set_value(1), rt=0.6)
        self.main(FadeIn(sejajar), FadeIn(ide), rt=0.6)
        self.main(Rotate(sejajar, PI / 2, about_point=tiang[2].get_center()), rt=2.0)
        self.ke(7)  # Tapi bagaimana memutar beton seberat itu?
        self.main(FadeOut(ide), FadeIn(tanya), rt=0.6)
        self.ke(8)  # Jawabannya ada pada satu rumus yang kita pelajari di SMP.
        self.main(FadeOut(t), FadeIn(rumus, scale=0.9), rt=0.8)
        self.selesai()


# ---------- S2 ----------
class S2Konteks(SosrobahuVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        tahun = Text("1987", font_size=96, color=KUNING)
        cawang = Dot([-3.5, -1.8, 0], radius=0.14, color=BIRU)
        priok = Dot([3.0, 2.0, 0], radius=0.14, color=BIRU)
        rute = VMobject(color=KUNING, stroke_width=6).set_points_smoothly(
            [cawang.get_center(), np.array([-2.6, -0.2, 0]), np.array([-0.5, 0.9, 0]), np.array([1.6, 1.3, 0]), priok.get_center()])
        lb_c = Text("Cawang", font_size=28, color=TXT).next_to(cawang, DOWN, buff=0.2)
        lb_p = Text("Tanjung Priok", font_size=28, color=TXT).next_to(priok, UP, buff=0.2)
        lb_r = Text("tol layang di atas Jl. A. Yani (By Pass)", font_size=26, color=KUNING)
        pas_layar(lb_r, lebar=0.5).move_to([2.6, -1.0, 0])
        skema = label_pojok("skema, bukan peta")
        peta = VGroup(cawang, priok, rute, lb_c, lb_p, lb_r)

        p = penampang().shift(DOWN * 0.3)
        tanah, median, mobil, tiang, kepala = p
        lb_tiang = Text("tiang", font_size=24, color=TXT).next_to(tiang, RIGHT, buff=0.2)
        lb_kepala = Text("kepala tiang (pier head)", font_size=26, color=KUNING).next_to(kepala, UP, buff=0.25)
        perancah = VGroup(*[Line([x, -2.6, 0], [x, kepala.get_bottom()[1], 0], color=MUTED, stroke_width=2)
                            for x in np.linspace(-4.2, 4.2, 15) if abs(x) > 0.5])
        perancah.add(*[Line([-4.2, y, 0], [4.2, y, 0], color=MUTED, stroke_width=1.5) for y in (-1.6, -0.6)])
        lb_cara = Text("cara biasa: penyangga + cetakan, lalu cor", font_size=26, color=MUTED).to_edge(UP, buff=0.5)
        silang = VGroup(*[Cross(m, stroke_color=MERAH, stroke_width=4, scale_factor=0.9) for m in mobil])
        tertutup = Text("lajur di bawahnya tertutup", font_size=30, color=MERAH).next_to(lb_cara, DOWN, buff=0.2)

        ikon = VGroup(*[VGroup(Rectangle(width=0.5, height=0.1, fill_color=BETON, fill_opacity=1, stroke_width=0),
                               Rectangle(width=0.1, height=0.3, fill_color=MUTED, fill_opacity=1, stroke_width=0)
                               ).arrange(DOWN, buff=0) for _ in range(85)])
        ikon.arrange_in_grid(rows=5, cols=17, buff=(0.25, 0.3)).shift(DOWN * 0.2)
        jumlah = Text("85 kepala tiang di atas lalu lintas", font_size=36, color=KUNING).to_edge(UP, buff=0.6)
        macet = Text("menutup semuanya = macet panjang di sepanjang koridor", font_size=30, color=MERAH)
        macet.next_to(ikon, DOWN, buff=0.5)

        self.ke(1)  # Tahun 1987.
        self.main(FadeIn(tahun, scale=0.9), rt=0.8)
        self.ke(2)  # Pembangunan jalan tol layang dari Cawang ke Tanjung Priok dimulai, ...
        self.main(tahun.animate.scale(0.5).to_corner(UL, buff=0.4), FadeIn(cawang), FadeIn(lb_c), FadeIn(skema),
                  rt=0.8)
        self.main(Create(rute), FadeIn(priok), FadeIn(lb_p), rt=1.5)
        self.main(FadeIn(lb_r), rt=0.6)
        self.ke(3)  # Jalan layang berdiri di atas tiang.
        self.ganti(VGroup(peta, skema), FadeIn(tanah), FadeIn(median), FadeIn(mobil), FadeIn(tiang), FadeIn(lb_tiang),
                   rt=0.8)
        self.ke(4)  # Di puncak setiap tiang ada lengan beton melintang, disebut kepala tiang, ...
        self.main(FadeIn(kepala, shift=DOWN * 0.2), FadeIn(lb_kepala), rt=0.8)
        self.ke(5)  # Cara biasa membuatnya: pasang penyangga dan cetakan ...
        self.main(FadeOut(lb_kepala), FadeOut(tahun), FadeIn(lb_cara), Create(perancah), rt=1.2)
        self.ke(6)  # Selama itu, lajur di bawahnya tertutup.
        self.main(Create(silang), FadeIn(tertutup), rt=0.8)
        self.ke(7)  # Di proyek ini, ada 85 kepala tiang yang harus dibuat di atas lalu lintas.
        self.ganti(VGroup(p, lb_tiang, perancah, lb_cara, silang, tertutup), FadeIn(jumlah), rt=0.6)
        self.main(LaggedStart(*[FadeIn(i, scale=0.5) for i in ikon], lag_ratio=0.03), rt=2.0)
        self.ke(8)  # Menutup jalan sebanyak itu berarti macet panjang ...
        self.main(ikon.animate.set_color(MERAH), FadeIn(macet), rt=0.8)
        self.selesai()


# ---------- S3 ----------
class S3Kisah(SosrobahuVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        kartu = kartu_tag("PENEMU", "Tjokorda Raka Sukawati\ninsinyur sipil · Ubud, Bali (1931–2014)",
                          KUNING, w=8.0, size=34)
        t = judul("Di garasi")
        mobil = mobil_besar().shift(DOWN * 0.3)
        poros = mobil.get_center() + RIGHT * 1.0
        dongkrak = Dot(poros, radius=0.16, color=KUNING)
        lb_d = Text("dongkrak", font_size=24, color=KUNING).next_to(mobil, RIGHT, buff=0.3)
        genangan = Ellipse(width=2.2, height=2.6, fill_color=OLI, fill_opacity=0.4, stroke_width=0)
        genangan.move_to(mobil.get_center() + LEFT * 1.0)
        lb_o = Text("lantai berminyak", font_size=24, color=OLI).next_to(genangan, LEFT, buff=0.2)
        busur = Arc(radius=2.4, start_angle=PI * 0.75, angle=PI / 4, arc_center=poros, color=HIJAU)
        busur.add_tip(tip_length=0.2)

        ide1 = kartu_tag("IDE 1", "tekanan cairan bisa mengangkat beban berat", BIRU, w=9.5, size=28)
        ide2 = kartu_tag("IDE 2", "tanpa gesekan, benda berat mudah diputar", HIJAU, w=9.5, size=28)
        VGroup(ide1, ide2).arrange(DOWN, buff=0.4).shift(DOWN * 0.4)
        t_ide = judul("Dua ide")

        t_uji = judul("Percobaan awal")
        silinder = Rectangle(width=0.8, height=1.0, fill_color=MUTED, fill_opacity=1, stroke_width=0).shift(DOWN * 1.6)
        balok = Rectangle(width=3.2, height=1.0, fill_color=BETON, fill_opacity=1, stroke_color=MUTED)
        balok.next_to(silinder, UP, buff=0)
        lb_b = Text("80 ton beton", font_size=26, color=BG).move_to(balok)
        lb_s = Text("silinder Ø 20 cm", font_size=24, color=TXT).next_to(silinder, RIGHT, buff=0.3)
        uji = VGroup(silinder, balok, lb_b, lb_s)
        gagal = Text("terangkat & sedikit berputar, tapi tak bisa turun: dongkrak bergeser", font_size=26,
                     color=MERAH).to_edge(DOWN, buff=0.5)

        t_baru = judul("Desain diperbaiki")
        pir = piringan_samping().shift(DOWN * 0.2)
        atas, bawah, oli, segel = pir
        ukur = DoubleArrow(atas.get_corner(UL) + UP * 0.35, atas.get_corner(UR) + UP * 0.35, color=TXT, buff=0,
                           tip_length=0.15)
        lb_u = Text("Ø 80 cm", font_size=26, color=TXT).next_to(ukur, UP, buff=0.1)
        lb_oli = Text("oli dipompa\nke celah", font_size=24, color=OLI, line_spacing=0.8).next_to(pir, LEFT, buff=0.4)
        lb_seg = Text("cincin karet\n(segel)", font_size=24, color=TXT, line_spacing=0.8).next_to(pir, RIGHT, buff=0.4)
        nama = Text("Landasan Putar Bebas Hambatan (LPBH)", font_size=36, color=KUNING).to_edge(DOWN, buff=0.7)

        self.ke(1)  # Jalan keluarnya datang dari seorang insinyur kelahiran Ubud, Bali: ...
        self.main(FadeIn(kartu, scale=0.95), rt=0.8)
        self.ke(2)  # Ceritanya bermula di garasi.
        self.ganti(kartu, Write(t), FadeIn(mobil), rt=0.8)
        self.ke(3)  # Ia mendongkrak mobil Mercedes miliknya, ... lantai yang licin oleh tumpahan oli.
        self.main(FadeIn(dongkrak, scale=0.5), FadeIn(lb_d), rt=0.6)
        self.add(genangan)
        self.bring_to_back(genangan)
        self.main(FadeIn(genangan), FadeIn(lb_o), rt=0.8)
        self.ke(4)  # Ketika badan mobil didorong, mobil itu berputar dengan mudah, berporos pada dongkrak.
        self.main(Create(busur), rt=0.6)
        self.main(Rotate(mobil, -PI / 5, about_point=poros), rt=1.5)
        self.main(Rotate(mobil, PI / 5, about_point=poros), rt=1.2)
        self.ke(5)  # Dari situ ia menangkap dua ide.
        self.ganti(VGroup(t, mobil, dongkrak, lb_d, genangan, lb_o, busur), Write(t_ide), rt=0.6)
        self.ke(6)  # Pertama, beban berat bisa diangkat oleh tekanan cairan, ...
        self.main(FadeIn(ide1, shift=UP * 0.2), rt=0.7)
        self.ke(7)  # Kedua, tanpa gesekan, benda yang sangat berat pun mudah diputar.
        self.main(FadeIn(ide2, shift=UP * 0.2), rt=0.7)
        self.ke(8)  # Percobaan awalnya memakai silinder berdiameter 20 cm dengan beban 80 ton beton.
        self.ganti(VGroup(t_ide, ide1, ide2), Write(t_uji), FadeIn(uji), rt=0.8)
        self.ke(9)  # Beban terangkat dan sedikit berputar, tapi tidak bisa diturunkan kembali ...
        self.main(VGroup(balok, lb_b).animate.shift(UP * 0.3), rt=0.7)
        self.main(Rotate(VGroup(balok, lb_b), PI / 24), rt=0.7)
        self.main(silinder.animate.shift(RIGHT * 0.25).set_color(MERAH), FadeIn(gagal), rt=0.7)
        self.ke(10)  # Desainnya diperbaiki.
        self.ganti(VGroup(t_uji, uji, gagal), Write(t_baru), rt=0.6)
        self.ke(11)  # Hasilnya: dua piringan berdiameter 80 cm yang saling menangkup.
        self.main(FadeIn(atas, shift=DOWN * 0.3), FadeIn(bawah, shift=UP * 0.3), GrowFromCenter(ukur), FadeIn(lb_u),
                  rt=1.0)
        self.ke(12)  # Oli dipompa ke celah di antaranya, dan cincin karet menjaga agar oli tidak bocor.
        self.main(GrowFromCenter(oli), FadeIn(lb_oli), rt=0.8)
        self.main(FadeIn(segel), FadeIn(lb_seg), rt=0.6)
        self.ke(13)  # Alat ini dinamai Landasan Putar Bebas Hambatan.
        self.main(FadeIn(nama, shift=UP * 0.2), rt=0.8)
        self.selesai()


# ---------- S4 ----------
class S4Tekanan(SosrobahuVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        t = judul("Matematikanya")
        rumus = Text("Tekanan = Gaya ÷ Luas", font_size=48, color=KUNING).next_to(t, DOWN, buff=0.4)

        def tumpuan(w, c):
            beban = Square(1.2, fill_color=BETON, fill_opacity=1, stroke_color=MUTED)
            alas = Rectangle(width=w, height=0.15, fill_color=c, fill_opacity=1, stroke_width=0)
            return VGroup(beban, alas).arrange(DOWN, buff=0)

        sempit, lebar = tumpuan(0.5, MERAH), tumpuan(3.0, HIJAU)
        VGroup(sempit, lebar).arrange(RIGHT, buff=2.5).shift(DOWN * 1.0)
        lb1 = Text("luas kecil → tekanan besar", font_size=24, color=MERAH).next_to(sempit, DOWN, buff=0.3)
        lb2 = Text("luas besar → tekanan kecil", font_size=24, color=HIJAU).next_to(lebar, DOWN, buff=0.3)
        banding = VGroup(sempit, lebar, lb1, lb2)

        cakram = Circle(radius=1.6, fill_color=BETON, fill_opacity=0.3, stroke_color=BETON).shift(LEFT * 4 + DOWN * 0.9)
        diam = Line(cakram.get_left(), cakram.get_right(), color=KUNING)
        lb_d = Text("80 cm", font_size=24, color=KUNING).next_to(diam, UP, buff=0.1)
        jari = Line(cakram.get_center(), cakram.get_right(), color=HIJAU, stroke_width=5)
        lb_r = Text("r = 40 cm", font_size=24, color=HIJAU).next_to(jari, DOWN, buff=0.1)
        x0 = cakram.get_right()[0] + 0.8

        def baris(s, c=TXT, size=32):
            m = Text(s, font_size=size, color=c)
            maks = config.frame_width / 2 - 0.4 - x0
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        b_luas = baris("A = π × 40² ≈ 5.027 cm²")
        b_gaya = baris("F = 440 ton = 440.000 kg")
        b_hasil = baris("P = 440.000 ÷ 5.027 ≈ 88 kgf/cm²", KUNING)
        b_catat = baris("tercatat saat uji: 78 kgf/cm²", BIRU)
        b_cocok = baris("kisaran yang sama ✓", HIJAU, 28)
        hitung = VGroup(b_luas, b_gaya, b_hasil, b_catat, b_cocok).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        hitung.move_to([x0 + hitung.width / 2, cakram.get_center()[1], 0])

        t_besar = judul("Seberapa besar?")
        sk = 10.0 / 78
        bar_ban = Rectangle(width=2.2 * sk, height=0.6, fill_color=MUTED, fill_opacity=1, stroke_width=0)
        bar_sos = Rectangle(width=78 * sk, height=0.6, fill_color=KUNING, fill_opacity=1, stroke_width=0)
        VGroup(bar_ban, bar_sos).arrange(DOWN, buff=1.0, aligned_edge=LEFT).move_to(DOWN * 0.2).to_edge(LEFT, buff=1.8)
        lb_ban = Text("ban mobil ±2,2 kgf/cm²", font_size=26, color=MUTED).next_to(bar_ban, UP, buff=0.15,
                                                                                    aligned_edge=LEFT)
        lb_sos = Text("Sosrobahu 78 kgf/cm² ≈ 7,6 MPa", font_size=26, color=KUNING).next_to(bar_sos, UP, buff=0.15,
                                                                                         aligned_edge=LEFT)
        kali = Text("≈ 35×", font_size=40, color=KUNING).next_to(bar_sos, DOWN, buff=0.3, aligned_edge=RIGHT)
        jangkau = Text("besar, tapi masih dalam jangkauan pompa hidrolik", font_size=28, color=TXT)
        jangkau.to_edge(DOWN, buff=0.6)
        batang = VGroup(bar_ban, bar_sos, lb_ban, lb_sos, kali, jangkau)

        t_pascal = judul("Hukum Pascal")
        kecil = Rectangle(width=0.6, height=2.0, stroke_color=TXT).move_to([-3.0, -0.6, 0])
        besar = Rectangle(width=3.0, height=2.0, stroke_color=TXT).move_to([2.0, -0.6, 0])
        saluran = Rectangle(width=4.4, height=0.4, stroke_color=TXT).move_to([-0.4, -1.8, 0])
        isi = VGroup(Rectangle(width=0.6, height=1.4, fill_color=OLI, fill_opacity=0.8, stroke_width=0).move_to([-3.0, -0.9, 0]),
                     Rectangle(width=3.0, height=1.4, fill_color=OLI, fill_opacity=0.8, stroke_width=0).move_to([2.0, -0.9, 0]),
                     Rectangle(width=4.4, height=0.4, fill_color=OLI, fill_opacity=0.8, stroke_width=0).move_to([-0.4, -1.8, 0]))
        pist_k = Rectangle(width=0.6, height=0.15, fill_color=TXT, fill_opacity=1, stroke_width=0).next_to(isi[0], UP, buff=0)
        pist_b = Rectangle(width=3.0, height=0.15, fill_color=TXT, fill_opacity=1, stroke_width=0).next_to(isi[1], UP, buff=0)
        wadah = VGroup(isi, kecil, besar, saluran, pist_k, pist_b)
        teruskan = Text("tekanan diteruskan ke segala arah", font_size=28, color=OLI).next_to(t_pascal, DOWN, buff=0.3)
        panah_k = Arrow(pist_k.get_top() + UP * 1.0, pist_k.get_top(), color=BIRU, buff=0)
        panah_b = Arrow(pist_b.get_top(), pist_b.get_top() + UP * 1.8, color=KUNING, buff=0, stroke_width=12)
        lb_pk = Text("pompa kecil", font_size=24, color=BIRU).next_to(panah_k, LEFT, buff=0.2)
        lb_pb = Text("gaya ratusan ton", font_size=26, color=KUNING).next_to(panah_b, RIGHT, buff=0.2)

        self.ke(1)  # Sekarang, matematikanya.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Tekanan adalah gaya dibagi luas.
        self.main(FadeIn(rumus, scale=0.9), rt=0.8)
        self.ke(3)  # Semakin besar luasnya, semakin kecil tekanan ...
        self.main(FadeIn(sempit), FadeIn(lb1), rt=0.6)
        self.main(FadeIn(lebar), FadeIn(lb2), rt=0.6)
        self.ke(4)  # Piringan Sosrobahu berdiameter 80 cm, jadi jari-jarinya 40.
        self.ganti(banding, FadeIn(cakram), Create(diam), FadeIn(lb_d), rt=0.8)
        self.main(Create(jari), FadeIn(lb_r), rt=0.6)
        self.ke(5)  # Luasnya pi kali empat puluh kuadrat, sekitar 5.027 cm².
        self.main(FadeIn(b_luas), cakram.animate.set_fill(BETON, 0.6), rt=0.8)
        self.ke(6)  # Pada uji coba, beban di atasnya 440 ton ...
        self.main(FadeIn(b_gaya), rt=0.8)
        self.ke(7)  # Bagi dengan luas piringan, ... 88 kgf/cm².
        self.main(FadeIn(b_hasil, scale=0.95), rt=0.8)
        self.ke(8)  # Catatan uji coba menyebut tekanan pompa 78.
        self.main(FadeIn(b_catat), rt=0.8)
        self.ke(9)  # Hitungan kasar kita sudah berada di kisaran yang sama.
        self.main(FadeIn(b_cocok), Indicate(b_hasil, color=KUNING), rt=0.8)
        self.ke(10)  # Seberapa besar itu?
        self.ganti(VGroup(t, rumus, cakram, diam, lb_d, jari, lb_r, hitung), Write(t_besar), rt=0.6)
        self.ke(11)  # Kira-kira 35 kali tekanan ban mobil.
        self.main(GrowFromEdge(bar_ban, LEFT), FadeIn(lb_ban), rt=0.6)
        self.main(GrowFromEdge(bar_sos, LEFT), FadeIn(lb_sos), rt=1.2)
        self.main(FadeIn(kali), rt=0.5)
        self.ke(12)  # Besar, tapi masih dalam jangkauan pompa hidrolik.
        self.main(FadeIn(jangkau), rt=0.6)
        self.ke(13)  # Di sinilah hukum Pascal bekerja: tekanan pada cairan tertutup ...
        self.ganti(VGroup(t_besar, batang), Write(t_pascal), FadeIn(wadah), rt=0.8)
        self.main(FadeIn(teruskan), rt=0.6)
        self.ke(14)  # Pompa kecil yang menekan oli bisa mendorong piringan besar ...
        self.main(GrowArrow(panah_k), FadeIn(lb_pk), pist_k.animate.shift(DOWN * 0.5), rt=0.8)
        self.main(GrowArrow(panah_b), FadeIn(lb_pb), pist_b.animate.shift(UP * 0.1), rt=0.8)
        self.selesai()


# ---------- S5 ----------
class S5Putar(SosrobahuVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Bagaimana lengan itu diputar?")
        pusat = LEFT * 3.2 + DOWN * 0.6
        cakram = Circle(radius=1.4, fill_color=MUTED, fill_opacity=0.6, stroke_color=TXT).move_to(pusat)
        lengan = kepala_tiang(panjang=5.6, lebar=0.5).move_to(pusat).set_fill(opacity=0.35)
        lb_kering = Text("piringan kering", font_size=24, color=MUTED).next_to(cakram, DOWN, buff=0.3)
        gesek = VGroup()
        for rr in (0.5, 1.0):
            for a in np.linspace(0, TAU, 6, endpoint=False) + rr:
                p = pusat + rr * np.array([np.cos(a), np.sin(a), 0])
                arah = np.array([np.sin(a), -np.cos(a), 0]) * 0.35
                gesek.add(Arrow(p, p + arah, color=MERAH, buff=0, stroke_width=4, tip_length=0.12))
        x0 = cakram.get_right()[0] + 1.6

        def baris(s, c=TXT, size=30):
            m = Text(s, font_size=size, color=c)
            maks = config.frame_width / 2 - 0.4 - x0
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        b_rumus = baris("momen gesek = ⅔ · μ · N · R", KUNING, 34)
        b_mu = baris("μ = 0,3–0,5 (asumsi)", MUTED, 26)
        b_nr = baris("N = 440 ton,  R = 0,4 m", TXT, 26)
        b_gaya = baris("dorongan 10 m dari poros ≈ 3,5–6 ton", MERAH)
        b_oli = baris("beban dipikul lapisan oli", OLI)
        b_kecil = baris("gesekan sangat kecil", HIJAU)
        daftar = VGroup(b_rumus, b_mu, b_nr, b_gaya).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        daftar.move_to([x0 + daftar.width / 2, 0.4, 0])
        VGroup(b_oli, b_kecil).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        VGroup(b_oli, b_kecil).move_to([x0 + max(b_oli.width, b_kecil.width) / 2, -1.9, 0])
        ujung = lengan.get_right() + UP * 0.25
        dorong = Arrow(ujung + UP * 0.9, ujung, color=MERAH, buff=0)
        mini = mobil_besar().scale(0.35).to_corner(DR, buff=0.6)
        poros_mini = mini.get_center() + RIGHT * 0.35

        self.ke(1)  # Lalu, bagaimana lengan itu bisa diputar?
        self.main(Write(t), FadeIn(cakram), FadeIn(lengan), rt=0.8)
        self.ke(2)  # Bayangkan dulu piringannya kering, kedua permukaannya saling menekan langsung.
        self.main(FadeIn(lb_kering), rt=0.6)
        self.ke(3)  # Gesekan menahan putaran di seluruh permukaan piringan.
        self.main(LaggedStart(*[GrowArrow(a) for a in gesek], lag_ratio=0.08), rt=1.2)
        self.ke(4)  # Untuk piringan rata, momen gesekannya adalah dua pertiga, ...
        self.main(FadeIn(b_rumus), rt=0.8)
        self.ke(5)  # Ambil koefisien gesek antara 0,3 dan 0,5.
        self.main(FadeIn(b_mu), FadeIn(b_nr), rt=0.8)
        self.ke(6)  # Kalau kita mendorong di titik 10 m dari poros, dibutuhkan gaya sekitar 3,5 sampai 6 ton.
        self.main(GrowArrow(dorong), FadeIn(b_gaya), rt=0.8)
        self.ke(7)  # Sekarang, isi celahnya dengan oli bertekanan.
        self.main(cakram.animate.set_fill(OLI, 0.8), FadeOut(lb_kering), rt=0.8)
        self.ke(8)  # Beban tidak lagi bertumpu pada permukaan yang bergesekan, tapi dipikul lapisan oli.
        self.main(FadeOut(gesek), FadeIn(b_oli), rt=0.8)
        self.ke(9)  # Gesekannya tinggal sangat kecil.
        self.main(FadeIn(b_kecil), dorong.animate.scale(0.4, about_point=ujung).set_color(HIJAU), rt=0.8)
        self.ke(10)  # Persis seperti mobil di lantai berminyak tadi.
        self.main(FadeIn(mini), rt=0.5)
        self.main(Rotate(mini, PI / 5, about_point=poros_mini), rt=1.0)
        self.ke(11)  # Lengan beton ratusan ton pun bisa diputar perlahan 90 derajat, ...
        self.main(FadeOut(dorong), Rotate(lengan, PI / 2, about_point=pusat), rt=3.0)
        self.main(lengan.animate.set_fill(opacity=1), rt=0.5)
        self.selesai()


# ---------- S6 ----------
class S6Fakta(SosrobahuVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Fakta, kisah, dan yang belum pasti")
        sub = Text("kisah penemuan mudah berubah menjadi legenda", font_size=26, color=MUTED).next_to(t, DOWN, buff=0.2)
        k1 = kartu_tag("TERCATAT", "uji 27 Juli 1988, pukul 22.00 · beban 440 ton · tekanan 78 kgf/cm²",
                       HIJAU, w=9.6, size=24)
        k2 = kartu_tag("KISAH PRIBADI", "angka 78 didengar sang penemu sebagai bisikan saat berdoa",
                       KUNING, w=9.6, size=24)
        k3 = kartu_tag("BELUM PASTI", "dipakai di Malaysia, Thailand, Singapura? ada negara ingin membeli paten?",
                       MERAH, w=9.6, size=24)
        k4 = kartu_tag("TERDOKUMENTASI", "tol layang Skyway, Manila (Filipina) · Hutama Karya salah satu kontraktor",
                       BIRU, w=9.6, size=24)
        kartu = VGroup(k1, k2, k3, k4).arrange(DOWN, buff=0.25)
        pas_layar(kartu, lebar=0.7, tinggi=0.68).next_to(sub, DOWN, buff=0.35).to_edge(LEFT, buff=0.5)
        c2 = chip("cek: ±88 kgf/cm² ✓", HIJAU, 22)
        c3 = chip("sumber belum cukup kuat", MERAH, 22)
        for c, k in ((c2, k2), (c3, k3)):
            maks = config.frame_width / 2 - 0.3 - (k.get_right()[0] + 0.3)
            if c.width > maks:
                c.scale_to_fit_width(maks)
            c.next_to(k, RIGHT, buff=0.3)

        self.ke(1)  # Kisah penemuan seperti ini mudah berubah menjadi legenda.
        self.main(Write(t), FadeIn(sub), rt=0.8)
        self.ke(2)  # Jadi, mari kita pisahkan.
        self.main(Indicate(t, color=KUNING), rt=0.6)
        self.ke(3)  # Yang tercatat: uji coba pada 27 Juli 1988, ...
        self.main(FadeIn(k1, shift=RIGHT * 0.2), rt=0.7)
        self.ke(4)  # Yang merupakan kisah pribadi: ... bisikan saat berdoa.
        self.main(FadeIn(k2, shift=RIGHT * 0.2), rt=0.7)
        self.ke(6)  # Tapi matematikanya bisa diperiksa siapa saja, ... sekitar delapan puluh.
        self.main(FadeIn(c2), rt=0.6)
        self.ke(7)  # Yang belum pasti: banyak artikel menyebut ...
        self.main(FadeIn(k3, shift=RIGHT * 0.2), rt=0.7)
        self.ke(8)  # Kami belum menemukan sumber yang cukup kuat untuk klaim itu.
        self.main(FadeIn(c3), rt=0.6)
        self.ke(9)  # Yang terdokumentasi adalah penggunaannya di jalan tol layang Skyway di Manila, ...
        self.main(FadeIn(k4, shift=RIGHT * 0.2), rt=0.7)
        self.selesai()


# ---------- S7 ----------
class S7Berantai(SosrobahuVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Efek berantai")
        acara = [("1987", "tiang pertama", BIRU), ("1988", "uji 440 ton", BIRU),
                 ("1989", "nama Sosrobahu", KUNING), ("1992", "paten Jepang", HIJAU),
                 ("1995", "paten Indonesia", HIJAU), ("2025", "tol Semarang–Demak", KUNING)]
        xs = np.linspace(-5.6, 5.6, len(acara))
        garis = Line([-6.3, 0, 0], [6.3, 0, 0], color=MUTED, stroke_width=3)
        titik, thn, ket = VGroup(), VGroup(), VGroup()
        for x, (th, k, c) in zip(xs, acara):
            titik.add(Dot([x, 0, 0], radius=0.11, color=c))
            thn.add(Text(th, font_size=28, color=c).next_to([x, 0, 0], UP, buff=0.3))
            kk = Text(k, font_size=20, color=TXT)
            if kk.width > 2.0:
                kk.scale_to_fit_width(2.0)
            ket.add(kk.next_to([x, 0, 0], DOWN, buff=0.3))
        skala = label_pojok("tidak berskala")
        nama = VGroup(Text("Sosrobahu = seribu bahu", font_size=34, color=KUNING),
                      Text("dari tokoh wayang Arjuna Sasrabahu (Kartavirya Arjuna) · nama dari Presiden Soeharto, "
                           "Nov 1989, saat kepala tiang ke-85", font_size=20, color=MUTED)).arrange(DOWN, buff=0.15)
        pas_layar(nama, lebar=0.9).next_to(t, DOWN, buff=0.4)
        uu = Text("UU Paten pertama: No. 6/1989", font_size=22, color=HIJAU).next_to(ket[2], DOWN, buff=0.35)
        panah = CurvedArrow(titik[3].get_center() + DOWN * 1.3, titik[4].get_center() + DOWN * 1.3, angle=PI / 3,
                            color=HIJAU)
        lb_jp = Text("Jepang lebih dulu", font_size=22, color=HIJAU).next_to(panah, DOWN, buff=0.15)
        kurung = BraceBetweenPoints(titik[1].get_center() + DOWN * 2.3, titik[5].get_center() + DOWN * 2.3,
                                    direction=DOWN, color=KUNING)
        lb_k = Text("lebih dari 35 tahun: jalan di bawahnya tetap terbuka", font_size=26, color=KUNING)
        lb_k.next_to(kurung, DOWN, buff=0.15)

        self.ke(1)  # Pada November 1989, ... Presiden Soeharto memberi nama teknik ini: Sosrobahu, ...
        self.main(Write(t), Create(garis), FadeIn(skala), rt=0.8)
        self.main(*[FadeIn(VGroup(titik[i], thn[i], ket[i])) for i in range(3)], rt=0.8)
        self.main(FadeIn(nama), Indicate(thn[2]), rt=0.8)
        self.ke(2)  # Ada satu hal menarik soal paten.
        self.main(FadeOut(nama), rt=0.5)
        self.ke(3)  # Indonesia baru memiliki undang-undang paten pada tahun 1989.
        self.main(FadeIn(uu), rt=0.7)
        self.ke(4)  # Paten Sosrobahu terbit lebih dulu di Jepang, 1992, baru kemudian di Indonesia, 1995.
        self.main(FadeIn(VGroup(titik[3], thn[3], ket[3])), rt=0.6)
        self.main(FadeIn(VGroup(titik[4], thn[4], ket[4])), Create(panah), FadeIn(lb_jp), rt=0.8)
        self.ke(5)  # Teknik ini terus dipakai sampai sekarang.
        self.main(Indicate(garis, color=KUNING), rt=0.6)
        self.ke(6)  # Pada tahun 2025, kepala-kepala tiang jalan tol Semarang–Demak masih diputar ...
        self.main(FadeIn(VGroup(titik[5], thn[5], ket[5])), rt=0.7)
        self.ke(7)  # Lebih dari 35 tahun kemudian, ide dari sebuah garasi ...
        self.main(FadeOut(panah), FadeOut(lb_jp), FadeOut(uu), GrowFromCenter(kurung), FadeIn(lb_k), rt=0.8)
        self.selesai()


# ---------- S8 ----------
class S8Andai(SosrobahuVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        tag = tag_andai()
        t = judul("Mari berandai-andai")
        a1 = Text("Andai 1: piringan hanya Ø 40 cm?", font_size=32, color=TXT).next_to(t, DOWN, buff=0.4)
        besar = Circle(radius=1.3, fill_color=BETON, fill_opacity=0.4, stroke_color=BETON)
        kecil = Circle(radius=0.65, fill_color=MERAH, fill_opacity=0.4, stroke_color=MERAH)
        VGroup(besar, kecil).arrange(RIGHT, buff=1.0, aligned_edge=DOWN).to_edge(LEFT, buff=1.0)
        VGroup(besar, kecil).next_to(a1, DOWN, buff=0.5).to_edge(LEFT, buff=1.0)
        lb_b = Text("Ø 80 cm", font_size=22, color=BETON).next_to(besar, DOWN, buff=0.2)
        lb_k = Text("Ø 40 cm", font_size=22, color=MERAH).next_to(kecil, DOWN, buff=0.2)
        lingkar = VGroup(besar, kecil, lb_b, lb_k)
        x0 = kecil.get_right()[0] + 0.8

        def baris(s, c=TXT, size=28):
            m = Text(s, font_size=size, color=c, line_spacing=0.8)
            maks = config.frame_width / 2 - 0.4 - x0
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        q1 = baris("jari-jari ½ → luas ¼  (luas ∝ r²)", KUNING)
        q2 = baris("tekanan ×4 → ±350 kgf/cm²", MERAH)
        q3 = baris("segel harus menahan tekanan jauh lebih besar", MUTED, 24)
        kanan = VGroup(q1, q2, q3).arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        kanan.move_to([x0 + kanan.width / 2, besar.get_center()[1], 0])
        kunci = VGroup(chip("luas besar → tekanan turun", KUNING, 26),
                       chip("oli → gesekan hilang", OLI, 26)).arrange(RIGHT, buff=0.5).to_edge(DOWN, buff=0.5)

        a2 = teks("Andai 2: kalau ia tidak memperhatikan mobil yang berputar itu?", 32).next_to(t, DOWN, buff=0.5)
        tak = teks("tidak bisa dipastikan", 28, MUTED).next_to(a2, DOWN, buff=0.35)
        m1 = teks("mungkin: Cawang–Tanjung Priok dibangun dengan menutup lajur berbulan-bulan", 26, TXT)
        m2 = teks("mungkin juga: ide serupa lahir di tempat lain, oleh orang lain", 26, TXT)
        VGroup(m1, m2).arrange(DOWN, buff=0.3).next_to(tak, DOWN, buff=0.45)
        pasti = teks("yang pasti: ide ini lahir di sini, dari insinyur Indonesia\nyang jeli melihat hal kecil", 30,
                     KUNING).next_to(m2, DOWN, buff=0.6)
        terima = VGroup(Text("Terima kasih, Pak Cokorda.", font_size=54, color=TXT),
                        Text("Tjokorda Raka Sukawati · 1931–2014", font_size=30, color=KUNING)).arrange(DOWN, buff=0.4)
        pas_layar(terima)

        self.ke(1)  # Sekarang, mari berandai-andai.
        self.main(FadeIn(tag), Write(t), rt=0.8)
        self.ke(2)  # Andai pertama: bagaimana kalau piringannya hanya berdiameter 40 cm, setengahnya?
        self.main(FadeIn(a1), FadeIn(besar), FadeIn(lb_b), rt=0.8)
        self.main(FadeIn(kecil, scale=0.5), FadeIn(lb_k), rt=0.6)
        self.ke(3)  # Luasnya bukan tinggal setengah, tapi seperempat, ...
        self.main(FadeIn(q1), rt=0.7)
        self.ke(4)  # Tekanan yang dibutuhkan naik empat kali lipat, ... 350 kgf/cm².
        self.main(FadeIn(q2), Indicate(kecil, color=MERAH), rt=0.8)
        self.ke(5)  # Segel karetnya harus menahan tekanan yang jauh lebih besar.
        self.main(FadeIn(q3), rt=0.6)
        self.ke(6)  # Sosrobahu bekerja karena dua hal sederhana sekaligus: ...
        self.main(LaggedStart(*[FadeIn(k, shift=UP * 0.2) for k in kunci], lag_ratio=0.4), rt=1.0)
        self.ke(7)  # Andai kedua: bagaimana kalau Cokorda Raka Sukawati tidak memperhatikan mobilnya ...
        self.ganti(VGroup(a1, lingkar, kanan, kunci), FadeIn(a2), rt=0.8)
        self.ke(8)  # Kita tidak bisa memastikannya.
        self.main(FadeIn(tak), rt=0.6)
        self.ke(9)  # Mungkin tol Cawang–Tanjung Priok tetap dibangun, ...
        self.main(FadeIn(m1), rt=0.7)
        self.ke(10)  # Mungkin juga ide serupa lahir di tempat lain, oleh orang lain.
        self.main(FadeIn(m2), rt=0.7)
        self.ke(11)  # Yang pasti, ide ini lahir di sini, ...
        self.main(FadeIn(pasti, scale=0.95), rt=0.8)
        self.ke(12)  # Terima kasih, Pak Cokorda.
        self.ganti(VGroup(tag, t, a2, tak, m1, m2, pasti), FadeIn(terima[0], scale=0.95), suara=False, rt=0.8)
        self.main(FadeIn(terima[1]), rt=0.6)
        self.selesai()


# ---------- S9 ----------
class S9PetaMateri(SosrobahuVO):
    KODE = "S9"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD", HIJAU), ("SMP", BIRU), ("SMA", UNGU), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=1.6, height=0.7 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=22, color=TXT).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.33, tinggi=0.5).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        x0 = float(anak.get_right()[0]) + 0.6
        maks = config.frame_width / 2 - 0.4 - x0

        def baris(s, c, size=28):
            m = Text(s, font_size=size, color=c)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        sd = baris("SD: luas lingkaran = π × r²", HIJAU, 30)
        smp = baris("SMP: tekanan P = F ÷ A, hukum Pascal", BIRU)
        sma = baris("SMA: momen gaya & gesekan", UNGU)
        k1 = baris("Kuliah: integral cincin tipis → momen gesek = ⅔ μ N R", MERAH)
        k2 = baris("mekanika fluida: lapisan oli tipis memikul ratusan ton", TXT, 26)
        daftar = VGroup(sd, smp, sma, k1, k2).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        daftar.move_to([x0 + daftar.width / 2, -0.2, 0])

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, kamu belajar luas lingkaran: pi kali jari-jari kuadrat.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Di SMP, kamu bertemu tekanan, gaya dibagi luas, dan hukum Pascal.
        self.main(Indicate(anak[1]), FadeIn(smp), rt=0.8)
        self.ke(4)  # Di SMA, kamu belajar momen gaya dan gesekan, ...
        self.main(Indicate(anak[2]), FadeIn(sma), rt=0.8)
        self.ke(5)  # Di kuliah, rumus dua pertiga tadi diturunkan dengan integral, ...
        self.main(Indicate(anak[3]), FadeIn(k1), rt=0.8)
        self.ke(6)  # Dan di mekanika fluida, ...
        self.main(FadeIn(k2), rt=0.8)
        self.selesai()


# ---------- S10 ----------
class S10Penutup(SosrobahuVO):
    KODE = "S10"

    def construct(self):
        self.mulai()
        laju = ValueTracker(1.0)
        jalan = jalan_atas().shift(DOWN * 0.8)
        mobil = lalu_lintas(13.0, laju, seed=7).shift(DOWN * 0.8)
        tiang = tiang_atas().shift(DOWN * 0.8)
        lengan = kepala_tiang().move_to(tiang)
        tiga = Text("mobil di lantai berminyak · rumus tekanan · sepasang piringan", font_size=28, color=KUNING)
        tiga.to_edge(UP, buff=0.6)
        hasil = Text("jalan layang dibangun tanpa menutup jalan di bawahnya", font_size=28, color=HIJAU)
        hasil.next_to(tiga, DOWN, buff=0.3)

        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("Diameter piringan dibuat dua kali lipat (Ø 160 cm).", font_size=34, color=KUNING),
            Text("Berapa tekanan oli untuk lengan beton yang sama?", font_size=38, color=TXT),
            Text("Petunjuk: apa yang terjadi pada luas lingkaran", font_size=30, color=BIRU),
            Text("ketika jari-jarinya dikali dua?", font_size=30, color=BIRU),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.35)
        pas_layar(tanya, tinggi=0.85)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Kilas Balik Matematika", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Sebuah mobil di lantai berminyak, satu rumus tekanan, dan sepasang piringan.
        self.main(FadeIn(jalan), FadeIn(mobil), FadeIn(tiang), FadeIn(lengan), FadeIn(tiga), rt=0.8)
        self.ke(2)  # Dari situ lahir cara membangun jalan layang tanpa menutup jalan di bawahnya.
        self.main(Rotate(lengan, PI / 2, about_point=tiang.get_center()), FadeIn(hasil), rt=2.5)
        self.ke(3)  # Sekarang giliranmu.
        self.ganti(VGroup(jalan, mobil, tiang, lengan, tiga, hasil), FadeIn(tanya[0]), rt=0.6)
        self.ke(4)  # Kalau diameter piringan Sosrobahu dibuat dua kali lipat, ...
        self.main(FadeIn(tanya[1]), rt=0.8)
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.ke(5)  # Petunjuknya: perhatikan apa yang terjadi pada luas lingkaran ...
        self.main(FadeIn(tanya[3]), FadeIn(tanya[4]), rt=0.8)
        self.ke(6)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[5]), rt=0.6)
        self.ke(7)  # Ingat, matematika ada di mana-mana.
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


# ---------- S11 ----------
class S11Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "sosrobahu"
    KODE = "S11"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "BPJT Kementerian PU. Teknologi Seribu Bahu \"Sosrobahu\" pada pembangunan Tol Ir. Wiyoto Wiyono (sejak 1987).",
            "Wikipedia: Sosrobahu · Tjokorda Raka Sukawati.",
            "Otomotifnet/GridOto. Mercedes-Benz 1974 dan sejarah teknik Sosrobahu.",
            "Good News From Indonesia (2015). Indonesia untuk dunia: teknik Sosrobahu.",
            "Merdeka.com. Tjokorda Raka Sukawati, penemu teknik Sosrobahu di Tol Cawang–Tanjung Priok.",
            "Binus University, Civil Engineering. Sosrobahu Technique.",
            "Undang-Undang RI Nomor 6 Tahun 1989 tentang Paten.",
            "Road Traffic Technology. Metro Manila Skyway.",
            "PwC Indonesia (2025). Progress on Semarang–Demak toll road section 1A (Hutama Karya).",
            "detikFinance (2016). Ini jalan tol di RI yang pakai teknologi Sosrobahu.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT) for i, r in enumerate(rujukan, 1)])
        daftar.arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        catatan = VGroup(
            Text("Hitungan tekanan & gesekan adalah model kasar (koefisien gesek diasumsikan), bukan angka pabrik.",
                 font_size=18, color=MUTED),
            Text("Bagian \"andai-andai\" adalah spekulasi berlabel. Narasi menggunakan suara AI · tautan di deskripsi",
                 font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.35)
        pas_layar(isi, lebar=0.92, tinggi=0.8).next_to(t, DOWN, buff=0.3)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.12), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s episodes/sosrobahu/sosrobahu.py Thumbnail"""

    def construct(self):
        jalan = jalan_atas(lebar=7.0)
        tiang = tiang_atas()
        lengan = kepala_tiang(panjang=3.4, lebar=0.55).rotate(PI / 4).move_to(tiang)
        busur = Arc(radius=1.9, start_angle=0, angle=PI / 2, color=KUNING, stroke_width=8).add_tip(tip_length=0.3)
        mobil = VGroup(*[mobil_atas(c).move_to([x, y, 0]).rotate(PI if y > 0 else 0)
                         for x, y, c in ((-2.6, 0.975, BIRU), (2.2, 0.425, HIJAU), (-1.8, -0.425, ROSA),
                                         (2.8, -0.975, TXT))])
        gambar = VGroup(jalan, mobil, tiang, lengan, busur).scale(1.0).to_edge(LEFT, buff=0.3)
        angka = Text("440 TON", font_size=110, color=KUNING)
        judul_ = Text("diputar 90°\ntanpa menutup jalan", font_size=50, color=TXT, line_spacing=0.8)
        kanan = VGroup(angka, judul_).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.5 - (gambar.get_right()[0] + 0.5)
        kanan.scale_to_fit_width(min(kanan.width, lebar)).to_edge(RIGHT, buff=0.5).shift(UP * 0.5)
        merek = Text("Kilas Balik Matematika · Sosrobahu", font_size=32, color=KUNING)
        merek.scale_to_fit_width(min(merek.width, lebar)).to_corner(DR, buff=0.5)
        self.add(gambar, kanan, merek)
