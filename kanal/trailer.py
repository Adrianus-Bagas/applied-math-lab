"""T8 — Video pembukaan "Sehari Bersama Matematika" (S1–S7 + Thumbnail)

Audio & timing : vo/trailer/S1.wav … S6.wav + vo/trailer/cues.json (hasil jeda_vo.py trailer)
Efek suara     : sfx/pop.mp3, sfx/whoosh.mp3, sfx/kartu.mp3 (opsional)
Utilitas       : teks, kartu_tag, label_pojok, sumber, ikon & grafik diimpor dari cabai.py (harus satu folder)
Draf           : uv run manim -ql trailer.py S2Pagi
Video          : ./produksi.sh episode trailer "S1Hook S2Pagi S3Siang S4Malam S5Kanal S6Penutup S7Akhir"
Thumbnail      : uv run manim -qh -s trailer.py Thumbnail

Komentar di samping self.ke(i) = awal kalimat ke-i di naskah/trailer.txt (v0.2).
Semua fakta dari episode pilot (lihat T8_TRAILER.md §2). Peta S4 = skema ilustrasi (berlabel).
"""
from pathlib import Path

from manim import *
import numpy as np

from mui_base import *
from cabai import (teks, kartu_tag, label_pojok, sumber, cabai_ikon, bibit_ikon, hujan_ikon, bulan_ikon,
                   grafik, penawaran, permintaan, jaring)


class TrailerVO(SceneVO):
    EPISODE = "trailer"

    def efek(self, nama, gain=-10):
        p = Path("sfx", f"{nama}.mp3")
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=True):
        if suara:
            self.efek("whoosh", gain=-16)
        super().ganti(keluar, *masuk, rt_keluar=rt_keluar, rt=rt)


# ---------- ikon baru (geometri sendiri) ----------
ABU = "#94A3B8"


def nyamuk_ikon(s=1.0):
    """Nyamuk Aedes: badan bergaris putih, sayap transparan, belalai, 3 pasang kaki (lebar ±2 × s)."""
    sayap = VGroup(Ellipse(width=0.9, height=0.3).rotate(0.5).move_to([-0.05, 0.3, 0]),
                   Ellipse(width=0.8, height=0.26).rotate(0.9).move_to([0.12, 0.33, 0]))
    sayap.set_fill(BIRU, 0.35).set_stroke(BIRU, 2)
    kaki = VGroup(*[VMobject(stroke_color=ABU, stroke_width=2.5).set_points_as_corners(
        [[x, -0.08, 0], [x + dx, -0.4, 0], [x + dx * 1.6, -0.62, 0]]) for x, dx in ((-0.4, -0.2), (-0.2, 0.0), (0.0, 0.22))])
    belalai = Line([-0.72, 0, 0], [-1.05, -0.12, 0], color=ABU, stroke_width=3)
    badan = Ellipse(width=1.1, height=0.26, color=ABU, fill_opacity=1, stroke_width=0)
    garis = VGroup(*[Line(UP * 0.11, DOWN * 0.11, color=WHITE, stroke_width=3).move_to([x, 0, 0])
                     for x in (0.05, 0.25, 0.42)])
    kepala = Circle(0.13, color=ABU, fill_opacity=1, stroke_width=0).move_to([-0.62, 0.02, 0])
    return VGroup(sayap, kaki, belalai, badan, garis, kepala).scale(s)


def pin_ikon(s=1.0):
    ujung = Polygon([-0.26, -0.15, 0], [0.26, -0.15, 0], [0, -0.7, 0], color=MERAH, fill_opacity=1, stroke_width=0)
    kepala = Circle(0.3, color=MERAH, fill_opacity=1, stroke_width=0)
    lubang = Circle(0.11, color=BG, fill_opacity=1, stroke_width=0)
    return VGroup(ujung, kepala, lubang).scale(s)


def peta_ikon(s=1.0):
    kotak = Square(1.4, color=MUTED, stroke_width=3)
    jalan = VGroup(*[Line([-0.7, y, 0], [0.7, y, 0]) for y in (-0.3, 0.3)],
                   *[Line([x, -0.7, 0], [x, 0.7, 0]) for x in (-0.25, 0.35)]).set_stroke(MUTED, 2, opacity=0.6)
    pin = pin_ikon(0.75).move_to([0.05, 0.15, 0])
    return VGroup(kotak, jalan, pin).scale(s)


def matahari_ikon(s=1.0):
    inti = Circle(0.25, color=KUNING, fill_opacity=1, stroke_width=0)
    sinar = VGroup(*[Line(ORIGIN, RIGHT * 0.14, color=KUNING, stroke_width=4).shift(RIGHT * 0.34)
                     .rotate(a, about_point=ORIGIN) for a in np.arange(0, TAU, TAU / 8)])
    return VGroup(inti, sinar).scale(s)


def pompa_ikon(s=1.0):
    tiang = Rectangle(width=0.22, height=0.6, color=BIRU, fill_opacity=1, stroke_width=0)
    topi = Rectangle(width=0.34, height=0.08, color=BIRU, fill_opacity=1, stroke_width=0).next_to(tiang, UP, buff=0)
    gagang = Line(topi.get_top() + LEFT * 0.05, topi.get_top() + np.array([0.4, 0.14, 0]), color=BIRU, stroke_width=4)
    corot = Line(tiang.get_left() + UP * 0.12, tiang.get_left() + np.array([-0.2, 0.0, 0]), color=BIRU, stroke_width=4)
    return VGroup(tiang, topi, gagang, corot).scale(s)


def waktu(s, ikon):
    """Penanda waktu di pojok kiri atas (PAGI/SIANG/MALAM); pojok kanan atas dipakai label 'ilustrasi'."""
    return VGroup(ikon, Text(s, font_size=24, color=MUTED, weight=BOLD)).arrange(RIGHT, buff=0.25).to_corner(UL, buff=0.35)


def baris_titik(n, color, x, y):
    return VGroup(*[Dot(radius=0.11, color=color) for _ in range(n)]).arrange(RIGHT, buff=0.12).move_to([x, y, 0])


def kolom_kanan(x0, y0, *baris, buff=0.35):
    """Teks rata kiri mulai (x0, y0), dipersempit agar tidak keluar layar."""
    maks = config.frame_width / 2 - 0.3 - x0
    g = VGroup()
    for s, c, sz in baris:
        m = Text(s, font_size=sz, color=c, line_spacing=0.8)
        if m.width > maks:
            m.scale_to_fit_width(maks)
        g.add(m)
    return g.arrange(DOWN, aligned_edge=LEFT, buff=buff).move_to([x0, y0, 0], aligned_edge=UL)


# ---------- scene ----------
class S1Hook(TrailerVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        ik = [nyamuk_ikon(1.0).scale_to_fit_width(1.9), cabai_ikon(0.6).scale_to_fit_height(1.3),
              peta_ikon(1.0).scale_to_fit_height(1.3)]
        tanya = ["Kenapa demam berdarah\nmelonjak saat musim hujan?", "Kenapa harga cabai\nnaik tajam dalam sebulan?",
                 "Bagaimana melacak sumber wabah\nsebelum kumannya dikenal?"]
        kol = VGroup()
        for x, i, s in zip((-4.6, 0.0, 4.6), ik, tanya):
            t = Text(s, font_size=24, color=TXT, line_spacing=0.8)
            if t.width > 4.2:
                t.scale_to_fit_width(4.2)
            i.move_to([x, 1.3, 0])
            t.move_to([x, -0.2 - t.height / 2, 0])
            kol.add(VGroup(i, t))
        satu = teks("Tiga pertanyaan, satu jawaban yang sama.", 34, MUTED).move_to(DOWN * 2.7)
        aha = Text("Ada matematikanya.", font_size=72, color=KUNING)
        kanal = Text("Matematika untuk Indonesia", font_size=32, color=TXT).next_to(aha, DOWN, buff=0.5)

        for i in range(3):
            self.ke(i + 1)  # pertanyaan 1: DBD · 2: cabai · 3: wabah
            self.efek("pop", gain=-14)
            self.main(FadeIn(kol[i][0], scale=0.7), FadeIn(kol[i][1], shift=UP * 0.2), rt=1.0)
        self.ke(4)  # Tiga pertanyaan, satu jawaban yang sama.
        self.main(kol.animate.set_opacity(0.35), FadeIn(satu), rt=0.8)
        self.ke(5)  # Ada matematikanya.
        self.ganti(VGroup(kol, satu), FadeIn(aha, scale=1.2), rt=0.8)
        self.main(FadeIn(kanal, shift=UP * 0.2), rt=0.6)
        self.selesai()


class S2Pagi(TrailerVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        w = waktu("PAGI", hujan_ikon(0.45))
        rantai = VGroup(Text("musim hujan", font_size=34, color=BIRU), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("genangan", font_size=34, color=BIRU), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("nyamuk", font_size=34, color=TXT)).arrange(RIGHT, buff=0.25).move_to(UP * 1.6)
        pas_layar(rantai)
        genangan = Ellipse(width=4.2, height=0.6, color=BIRU, fill_opacity=0.35, stroke_width=0).move_to([-1.6, -1.9, 0])
        nyamuk = nyamuk_ikon(1.4).move_to([1.8, -0.6, 0])

        angka = VGroup(Text("hampir 250.000", font_size=76, color=MERAH),
                       Text("kasus demam berdarah · 2024", font_size=32, color=TXT)).arrange(DOWN, buff=0.35)
        src = sumber("Sumber: Kementerian Kesehatan RI")

        kartu = kartu_tag("ANGKA REPRODUKSI", "R = rata-rata berapa orang tertular\ndari satu orang sakit",
                          KUNING, 10.0, 28).move_to(UP * 2.0)
        xl, xr = -3.3, 3.3
        l_naik = Text("R = 2", font_size=30, color=MERAH).move_to([xl, 0.75, 0])
        l_turun = Text("R = ½", font_size=30, color=HIJAU).move_to([xr, 0.75, 0])
        ys = [0.1, -0.6, -1.3, -2.0]
        naik = VGroup(*[baris_titik(n, MERAH, xl, y) for n, y in zip((1, 2, 4, 8), ys)])
        turun = VGroup(*[baris_titik(n, HIJAU, xr, y) for n, y in zip((8, 4, 2, 1), ys)])
        c_naik = Text("terus berlipat", font_size=26, color=MERAH).move_to([xl, -2.65, 0])
        c_turun = Text("padam", font_size=26, color=HIJAU).move_to([xr, -2.65, 0])
        ambang = Text("ambang batas:  R = 1", font_size=32, color=KUNING).move_to(DOWN * 3.45)

        self.ke(1)  # Mulai dari pagi yang basah.
        self.main(FadeIn(w, shift=RIGHT * 0.2), rt=0.8)
        self.ke(2)  # Musim hujan berarti genangan, dan genangan berarti nyamuk.
        self.main(LaggedStart(*[FadeIn(m, shift=RIGHT * 0.2) for m in rantai], lag_ratio=0.25),
                  FadeIn(genangan), rt=1.6)
        self.main(FadeIn(nyamuk, shift=UP * 0.3), rt=0.8)
        self.ke(3)  # Tahun 2024, Kementerian Kesehatan mencatat hampir 250 ribu kasus ...
        self.ganti(VGroup(rantai, genangan, nyamuk), FadeIn(angka[0], scale=1.2), FadeIn(src), rt=1.0)
        self.main(FadeIn(angka[1]), rt=0.6)
        self.ke(4)  # Para ahli meringkas penularannya dengan satu angka, R: ...
        self.efek("kartu")
        self.ganti(VGroup(angka, src), FadeIn(kartu, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Kalau R lebih dari satu, kasus terus berlipat.
        self.main(FadeIn(l_naik), LaggedStart(*[FadeIn(b, shift=DOWN * 0.15) for b in naik], lag_ratio=0.5), rt=1.8)
        self.main(FadeIn(c_naik), rt=0.5)
        self.ke(6)  # Kalau kurang dari satu, wabah padam.
        self.main(FadeIn(l_turun), LaggedStart(*[FadeIn(b, shift=DOWN * 0.15) for b in turun], lag_ratio=0.5), rt=1.6)
        self.main(turun[-1].animate.set_opacity(0.2), FadeIn(c_turun), rt=0.6)
        self.ke(7)  # Satu angka, satu ambang batas.
        self.efek("pop")
        self.main(FadeIn(ambang, scale=1.2), rt=0.8)
        self.selesai()


class S3Siang(TrailerVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        w = waktu("SIANG · PASAR", matahari_ikon(0.5))
        kepala = Text("cabai rawit · rata-rata nasional", font_size=30, color=TXT).move_to(UP * 2.5)
        skala = 4.0 / 70000
        data = [("rata-rata\nJanuari 2026", 57492, MUTED), ("pekan ke-2\nFebruari 2026", 67038, MERAH)]
        batang = VGroup(*[Rectangle(width=1.8, height=v * skala, color=c, fill_opacity=0.85, stroke_width=0)
                          for _, v, c in data]).arrange(RIGHT, buff=2.2, aligned_edge=DOWN)
        batang.shift(UP * (-2.5 - batang.get_bottom()[1]) + LEFT * 0.8)
        angka = VGroup(*[Text("Rp" + f"{v:,}".replace(",", "."), font_size=30, color=c if c != MUTED else TXT)
                         .next_to(r, UP, buff=0.15) for r, (_, v, c) in zip(batang, data)])
        label = VGroup(*[Text(l, font_size=22, color=MUTED, line_spacing=0.8).next_to(r, DOWN, buff=0.15)
                         for r, (l, _, _) in zip(batang, data)])
        naik = Text("+16,6%", font_size=48, color=KUNING).next_to(batang[1], RIGHT, buff=0.7).match_y(angka[1])
        src = sumber("Sumber: BPS (Rakor Inflasi 9 & 18 Feb 2026)")
        harga = VGroup(kepala, batang, angka, label, naik, src)

        balik = teks("di musim lain…", 34, MUTED).move_to(UP * 1.0)
        rantai = VGroup(Text("panen raya", font_size=34, color=HIJAU), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("harga anjlok", font_size=34, color=MERAH), Arrow(LEFT * 0.5, RIGHT * 0.5, color=MUTED),
                        Text("petani tidak untung", font_size=34, color=TXT)).arrange(RIGHT, buff=0.25)
        pas_layar(rantai, lebar=0.92).next_to(balik, DOWN, buff=0.7)

        t = judul("Kuncinya: waktu")
        rel = Line(LEFT * 4.5, RIGHT * 4.5, color=MUTED, stroke_width=4).shift(DOWN * 0.6)
        bibit = bibit_ikon(1.3).next_to(rel.get_start(), UP, buff=0.15)
        panen = cabai_ikon(0.6).next_to(rel.get_end(), UP, buff=0.15)
        br = Brace(rel, DOWN, buff=0.3, color=KUNING)
        l_br = Text("±2,5–3 bulan", font_size=30, color=KUNING).next_to(br, DOWN, buff=0.15)
        src2 = sumber("Sumber: Ditjen Hortikultura Kementan (2024)")
        kiri = VGroup(Text("tanam hari ini", font_size=26, color=TXT),
                      Text("pegangan: harga hari ini", font_size=22, color=MUTED)).arrange(DOWN, buff=0.1).next_to(bibit, UP, buff=0.3)
        kanan = VGroup(Text("dijual 3 bulan lagi", font_size=26, color=TXT),
                       Text("harga: ?", font_size=40, color=KUNING)).arrange(DOWN, buff=0.1).next_to(panen, UP, buff=0.3)
        jeda = VGroup(t, rel, bibit, panen, br, l_br, src2, kiri, kanan)

        A, B, S, P0 = 10.0, 1.0, 0.9, 6.0  # ilustrasi, sama dengan cabai.py S5
        ax, lab = grafik(5.6, 4.6)
        VGroup(ax, lab).to_edge(LEFT, buff=0.7).shift(DOWN * 0.5)
        Sg, Dg = penawaran(ax, S), permintaan(ax, A, B, MERAH)
        seg = jaring(ax, A, B, S, P0, 5)
        ilus = label_pojok("ilustrasi")
        k = kolom_kanan(1.4, 1.2, ("panen hari ini  ←  harga kemarin", KUNING, 30),
                        ("harga pun berayun", TXT, 28), ("seperti jaring laba-laba", KUNING, 34), buff=0.45)

        self.ke(1)  # Siang hari, di pasar.
        self.main(FadeIn(w, shift=RIGHT * 0.2), rt=0.8)
        self.ke(2)  # Februari 2026, harga cabai rawit naik hampir 17% dalam sekitar sebulan.
        self.main(FadeIn(kepala), GrowFromEdge(batang[0], DOWN), FadeIn(label[0]), FadeIn(angka[0]), FadeIn(src), rt=1.0)
        self.main(GrowFromEdge(batang[1], DOWN), FadeIn(label[1]), FadeIn(angka[1]), rt=1.0)
        self.efek("pop")
        self.main(FadeIn(naik, scale=1.3), rt=0.6)
        self.ke(3)  # Di musim lain, harganya bisa anjlok sampai petani tidak untung.
        self.ganti(harga, FadeIn(balik), rt=0.6)
        self.main(LaggedStart(*[FadeIn(m, shift=RIGHT * 0.2) for m in rantai], lag_ratio=0.25), rt=1.6)
        self.ke(4)  # Kuncinya ada pada waktu.
        self.ganti(VGroup(balik, rantai), Write(t), rt=0.8)
        self.ke(5)  # Cabai butuh sekitar tiga bulan sampai panen.
        self.main(Create(rel), FadeIn(bibit, shift=UP * 0.2), rt=0.8)
        self.main(FadeIn(panen), GrowFromCenter(br), FadeIn(l_br), FadeIn(src2), rt=1.0)
        self.ke(6)  # Petani menanam dengan berpegang pada harga hari ini, ...
        self.main(FadeIn(kiri, shift=DOWN * 0.2), rt=0.8)
        self.main(FadeIn(kanan[0]), rt=0.6)
        self.main(FadeIn(kanan[1], scale=1.4), rt=0.6)
        self.ke(7)  # Panen hari ini ditentukan oleh harga kemarin, dan harga pun berayun ...
        self.ganti(jeda, Create(ax), FadeIn(lab), Create(Sg), Create(Dg), FadeIn(ilus), FadeIn(k[0]), rt=1.0)
        self.main(Succession(*[Create(m, run_time=0.25) for hv in seg for m in hv]), FadeIn(k[1]), rt=2.5)
        self.main(FadeIn(k[2], scale=1.1), rt=0.6)
        self.selesai()


class S4Malam(TrailerVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        w = waktu("MALAM · LONDON 1854", bulan_ikon(0.45))
        kolera = VGroup(Text("Kolera di Soho", font_size=48, color=TXT),
                        Text("ratusan korban dalam beberapa hari", font_size=30, color=MERAH),
                        Text("kumannya belum dikenal", font_size=30, color=MUTED)).arrange(DOWN, buff=0.35)

        peta = Rectangle(width=6.2, height=5.2, color=MUTED, stroke_width=2).move_to([-3.4, -0.5, 0])
        cx, cy = peta.get_center()[:2]
        jalan = VGroup(*[Line([cx - 3.1, cy + d, 0], [cx + 3.1, cy + d, 0]) for d in (-1.7, -0.55, 0.6, 1.75)],
                       *[Line([cx + d, cy - 2.6, 0], [cx + d, cy + 2.6, 0]) for d in (-2.2, -0.8, 0.7, 2.1)])
        jalan.set_stroke(MUTED, 2, opacity=0.35)
        p = np.array([cx + 0.3, cy + 0.2])
        rng = np.random.default_rng(7)
        dekat = p + rng.normal(0, 0.55, (40, 2))
        jauh = np.column_stack([rng.uniform(cx - 2.8, cx + 2.8, 7), rng.uniform(cy - 2.3, cy + 2.3, 7)])
        titik = np.clip(np.vstack([dekat, jauh]), [cx - 2.9, cy - 2.4], [cx + 2.9, cy + 2.4])
        mati = VGroup(*[Rectangle(width=0.2, height=0.06, color=MERAH, fill_opacity=1, stroke_width=0).move_to([x, y, 0])
                        for x, y in titik])
        pompa = pompa_ikon(1.0).move_to([p[0], p[1], 0])
        lingkar = DashedVMobject(Circle(radius=1.3, color=KUNING, stroke_width=3), num_dashes=30).move_to(pompa)
        ilus = label_pojok("skema ilustrasi")
        x0 = float(peta.get_right()[0]) + 0.5
        k1 = kolom_kanan(x0, 1.6, ("John Snow", TXT, 36), ("1. mencatat alamat setiap korban", MUTED, 26),
                         ("2. menggambarnya di peta", MUTED, 26))
        k2 = kolom_kanan(x0, k1.get_bottom()[1] - 0.5, ("kematian berkumpul di sekitar", TXT, 26),
                         ("satu pompa air", BIRU, 30))
        k3 = kolom_kanan(x0, k2.get_bottom()[1] - 0.5, ("membandingkan secara adil →", MUTED, 26),
                         ("sumbernya: air yang tercemar", KUNING, 30))

        self.ke(1)  # Malam hari, kita mundur ke London, tahun 1854.
        self.main(FadeIn(w, shift=RIGHT * 0.2), rt=0.8)
        self.ke(2)  # Kolera merenggut ratusan warga Soho, dan belum ada yang tahu kumannya.
        self.main(FadeIn(kolera[0]), rt=0.6)
        self.main(FadeIn(kolera[1]), rt=0.6)
        self.main(FadeIn(kolera[2]), rt=0.6)
        self.ke(3)  # Seorang dokter, John Snow, mencatat alamat setiap korban, lalu menggambarnya di peta.
        self.ganti(kolera, Create(peta), Create(jalan), FadeIn(ilus), FadeIn(k1[0]), rt=1.0)
        self.main(FadeIn(k1[1]), rt=0.5)
        self.main(FadeIn(k1[2]), LaggedStart(*[FadeIn(m, scale=0.5) for m in mati], lag_ratio=0.05), rt=2.0)
        self.ke(4)  # Sebagian besar kematian berkumpul di sekitar satu pompa air.
        self.efek("pop", gain=-12)
        self.main(FadeIn(pompa, shift=DOWN * 0.2), Create(lingkar), FadeIn(k2), rt=1.0)
        self.ke(5)  # Dengan mencatat dan membandingkan secara adil, ia menemukan jejak sumbernya: ...
        self.main(FadeIn(k3[0]), rt=0.6)
        self.main(FadeIn(k3[1], shift=UP * 0.2), Indicate(pompa, color=KUNING), rt=1.0)
        self.selesai()


class S5Kanal(TrailerVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        nama = Text("Matematika untuk Indonesia", font_size=60, color=TXT)
        nama_atas = Text("Matematika untuk Indonesia", font_size=40, color=TXT).to_edge(UP, buff=0.5)
        ka = kartu_tag("ADA MATEMATIKANYA", "fenomena di sekitar kita\ndari wabah sampai harga pangan", KUNING, 6.2, 26)
        kb = kartu_tag("KILAS BALIK MATEMATIKA", "kisah di balik ide matematika\ndari penjuru dunia sampai Nusantara", BIRU, 6.2, 26)
        dua = VGroup(ka, kb).arrange(RIGHT, buff=0.5)
        pas_layar(dua, lebar=0.94).next_to(nama_atas, DOWN, buff=0.6)
        poin = VGroup(*[VGroup(Dot(radius=0.09, color=c), Text(s, font_size=28, color=TXT)).arrange(RIGHT, buff=0.25)
                        for s, c in [("intuisi dulu, rumus seperlunya", HIJAU),
                                     ("setiap model punya batas — dan selalu kita sebut", KUNING),
                                     ("semua sumber ada di deskripsi", BIRU)]]).arrange(DOWN, aligned_edge=LEFT, buff=0.4)
        pas_layar(poin, lebar=0.9).next_to(dua, DOWN, buff=0.7)

        q1 = teks("Kalau matematika pernah terasa sulit,\natau bahkan menakutkan,", 38, MUTED).move_to(UP * 0.9)
        q2 = Text("kamu tidak sendiri.", font_size=52, color=KUNING).next_to(q1, DOWN, buff=0.6)

        t = judul("Selangkah demi selangkah")
        sudut = [(-4.5, -2.3), (-3.0, -2.3), (-3.0, -1.5), (-1.5, -1.5), (-1.5, -0.7), (0.0, -0.7),
                 (0.0, 0.1), (1.5, 0.1), (1.5, 0.9), (3.0, 0.9)]
        tangga = VMobject(stroke_color=MUTED, stroke_width=5).set_points_as_corners([[x, y, 0] for x, y in sudut])
        pijak = [(-3.75, -2.3), (-2.25, -1.5), (-0.75, -0.7), (0.75, 0.1), (2.25, 0.9)]
        bola = Dot(radius=0.16, color=KUNING).move_to([pijak[0][0], pijak[0][1] + 0.18, 0])
        bawah = Text("pertanyaan sehari-hari", font_size=26, color=MUTED).move_to([pijak[0][0], -2.85, 0])
        atas = Text("dipahami bersama", font_size=34, color=KUNING).next_to(np.array([2.25, 0.9, 0]), UP, buff=0.6)

        self.ke(1)  # Inilah Matematika untuk Indonesia.
        self.main(Write(nama), rt=1.2)
        self.ke(2)  # Di serial Ada Matematikanya, kita membedah fenomena di sekitar kita, ...
        self.main(ReplacementTransform(nama, nama_atas), rt=0.8)
        self.efek("kartu")
        self.main(FadeIn(ka, shift=UP * 0.2), rt=0.8)
        self.ke(3)  # Di Kilas Balik Matematika, kita menelusuri kisah ..., dari penjuru dunia sampai Nusantara.
        self.efek("kartu")
        self.main(FadeIn(kb, shift=UP * 0.2), rt=0.8)
        for i in range(3):
            self.ke(i + 4)  # 4: intuisi · 5: batas model · 6: sumber
            self.main(FadeIn(poin[i], shift=RIGHT * 0.2), rt=0.7)
        self.ke(7)  # Kalau matematika pernah terasa sulit, atau bahkan menakutkan, kamu tidak sendiri.
        self.ganti(VGroup(nama_atas, dua, poin), FadeIn(q1), rt=1.0)
        self.ke(7, geser=2.6)
        self.main(FadeIn(q2, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Di sini, kita berangkat dari pertanyaan ..., lalu memahaminya bersama, selangkah demi selangkah.
        self.ganti(VGroup(q1, q2), Write(t), Create(tangga), FadeIn(bola), FadeIn(bawah), rt=1.2)
        for x, y in pijak[1:]:
            self.main(bola.animate.move_to([x, y + 0.18, 0]), rt=0.6)
        self.main(FadeIn(atas, shift=UP * 0.2), rt=0.8)
        self.selesai()


class S6Penutup(TrailerVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        ik = nyamuk_ikon(1.2)
        ep = kartu_tag("EPISODE PERTAMA", "Ada Matematikanya #1\nKenapa DBD Selalu Melonjak Saat Musim Hujan?", KUNING, 11.0, 30)
        VGroup(ik, ep).arrange(DOWN, buff=0.5).move_to(ORIGIN)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Matematika untuk Indonesia", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Episode pertamanya sudah menunggu.
        self.efek("kartu")
        self.main(FadeIn(ik, shift=UP * 0.2), FadeIn(ep, shift=UP * 0.2), rt=0.9)
        self.ke(2)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua video)
        self.ganti(VGroup(ik, ep), FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


class S7Akhir(SceneDiam):
    """Latar end screen YouTube tanpa narasi (8 dtk): bagian tengah sengaja kosong untuk elemen end screen."""
    EPISODE = "trailer"
    KODE = "S7"
    DURASI = 8.0

    def construct(self):
        self.mulai()
        t = judul("Mulai dari sini", 40)
        seri = Text("Ada Matematikanya  ·  Kilas Balik Matematika", font_size=24, color=MUTED).to_edge(DOWN, buff=0.5)
        ai = Text("Narasi menggunakan suara AI", font_size=16, color=MUTED).to_corner(DR, buff=0.2)
        self.ke(1)
        self.main(FadeIn(t), FadeIn(seri), FadeIn(ai), rt=0.8)
        self.selesai()


class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s trailer.py Thumbnail"""

    def construct(self):
        ik = VGroup(nyamuk_ikon(1.0).scale_to_fit_width(2.2), cabai_ikon(0.6).scale_to_fit_height(1.6),
                    peta_ikon(1.0).scale_to_fit_height(1.6)).arrange(RIGHT, buff=1.2)
        aha = Text("Ada matematikanya.", font_size=84, color=KUNING)
        kanal = Text("Matematika untuk Indonesia", font_size=44, color=TXT)
        isi = VGroup(ik, aha, kanal).arrange(DOWN, buff=0.6)
        pas_layar(isi, lebar=0.92, tinggi=0.9)
        self.add(isi)
