"""T4 — Video uji A4 gempa: scene S1–S6, timing mengikuti VO.

Audio    : vo/gempa/S1.wav … S6.wav (hasil jeda_vo.py)
Render   : tools/produksi.sh episode gempa "S1Hook S2Tangga S3Energi S4Frekuensi S5Batas S6Penutup"
Shorts   : tools/produksi.sh shorts gempa S3Energi
Draf     : uv run manim -ql episodes/gempa/gempa.py S1Hook  (480p15, suara ikut)

Timing, palet, dan SceneVO ada di mui/base.py.
"""
from manim import *
import numpy as np

from mui import *

M6C, M7C, M8C = BIRU, KUNING, MERAH

CUES = {  # detik mulai kalimat; angka kedua = panjang audio
    "S1": ([0.3, 3.45, 5.67, 11.74, 13.43, 17.25], 19.83),
    "S2": ([0.3, 1.89, 5.78, 9.55, 14.78, 18.42, 20.8, 25.01, 27.99, 31.06], 37.26),
    "S3": ([0.3, 5.21, 8.12, 12.96, 15.42, 16.82, 20.66, 24.57, 26.61, 32.11, 36.86, 39.7], 46.93),
    "S4": ([0.3, 3.72, 10.61, 13.99, 23.5], 26.74),
    "S5": ([0.3, 2.14, 8.3, 13.06, 21.49, 24.32, 29.8, 33.58], 35.84),
    "S6": ([0.3, 2.87, 9.79, 11.57, 15.52, 18.62], 22.31),
}


class GempaVO(SceneVO):
    EPISODE = "gempa"
    WHOOSH = False
    CUES = CUES


def seismogram(amp, lebar=2.2, color=M6C):
    return FunctionGraph(
        lambda x: amp * np.sin(14 * x) * np.exp(-6 * x * x / lebar**2),
        x_range=[-lebar / 2, lebar / 2, 0.005], color=color, stroke_width=3,
    )


# ---------- scene ----------
class S1Hook(GempaVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        kiri = VGroup(Text("M6", font_size=48, color=M6C), seismogram(0.25, lebar=4, color=M6C))
        kanan = VGroup(Text("M7", font_size=48, color=M7C), seismogram(2.5, lebar=4, color=M7C))
        for g in (kiri, kanan):
            g.arrange(DOWN, buff=0.5)
        pas_layar(VGroup(kiri, kanan).arrange(RIGHT, buff=1.2), tinggi=0.55).move_to(DOWN * 0.2)
        klaim = pas_layar(Text("Beda 1 angka → energi ±32×", font_size=40, color=M8C)).to_edge(DOWN, buff=0.6)
        tanya = pas_layar(Text("Kenapa gempa M7 jauh lebih dahsyat dari M6?", font_size=36, color=TXT)).to_edge(UP, buff=0.5)
        tagline = Text("Ada Matematikanya", font_size=56, color=M7C)

        self.ke(1)  # Gempa magnitudo enam dan magnitudo tujuh.
        self.main(FadeIn(kiri[0]), Create(kiri[1]), rt=1.4)
        self.main(FadeIn(kanan[0]), Create(kanan[1]), rt=1.4)
        self.ke(2)  # Angkanya cuma beda satu.
        self.main(Indicate(kiri[0]), Indicate(kanan[0]), rt=1.2)
        self.ke(3, 1.0)  # Tapi energi ... tiga puluh dua kali lebih besar.
        self.main(Write(klaim), rt=1.5)
        self.ke(4)  # Kok bisa?
        self.main(Write(tanya), rt=1.2)
        self.ke(6)  # Ada matematikanya.
        self.main(FadeOut(VGroup(kiri, kanan, klaim)), FadeIn(tagline, scale=0.8), rt=1.0)
        self.selesai()


class S2Tangga(GempaVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        # Susun dari bawah: teks "×100" menempel tepi bawah, garis bilangan di atasnya.
        total = Text("6 → 8: ×100", font_size=34, color=M8C).to_edge(DOWN, buff=0.4)
        garis = NumberLine(x_range=[6, 8, 1], length=8, include_numbers=True,
                           font_size=40, color=MUTED).next_to(total, UP, buff=0.3)
        sumber = Text("magnitudo dihitung dari tinggi gelombang", font_size=28, color=MUTED)
        jutaan = Text("gempa kecil vs besar: beda jutaan kali", font_size=28, color=MUTED)
        for x in (sumber, jutaan):
            pas_layar(x).to_edge(UP, buff=0.6)
        t = judul("Setiap naik 1 angka: tinggi gelombang ×10")
        panah = VGroup()
        for a, b in [(6, 7), (7, 8)]:
            ar = CurvedArrow(garis.n2p(a) + UP * 0.5, garis.n2p(b) + UP * 0.5, angle=-PI / 2, color=TXT)
            panah.add(VGroup(ar, Text("×10", font_size=30, color=TXT).next_to(ar, UP, buff=0.1)))
        log = pas_layar(Text("naik dengan dikali, bukan ditambah = skala logaritma",
                             font_size=30, color=TXT)).next_to(t, DOWN, buff=0.3)

        # Zona gelombang: di bawah teks paling bawah, di atas panah ×10 (jarak aman 0.25).
        _, _, tengah_y, tinggi = zona(log, panah)
        amp_maks = tinggi / 2
        gel = VGroup(*[
            seismogram(amp_maks * f, color=c).move_to([garis.n2p(m)[0], tengah_y, 0])
            for m, f, c in zip([6, 7, 8], [0.01, 0.1, 1.0], [M6C, M7C, M8C])
        ])

        self.ke(1)  # Bayangkan seismograf, ...
        self.main(Create(garis), rt=1.2)
        self.main(Create(gel[0]), rt=2.0)
        self.ke(3)  # Magnitudo awalnya dihitung dari tinggi gelombang itu.
        self.main(FadeIn(sumber), rt=0.8)
        self.ke(4)  # ... berbeda jutaan kali lipat.
        self.main(ReplacementTransform(sumber, jutaan), rt=0.8)
        self.ke(6)  # Maka para ahli memakai trik:
        self.main(FadeOut(jutaan), rt=0.5)
        self.ke(7)  # setiap naik satu angka, ... dikali sepuluh.
        self.main(Write(t), rt=1.5)
        self.ke(8)  # Dari enam ke tujuh, sepuluh kali.
        self.main(Create(panah[0][0]), FadeIn(panah[0][1]), Create(gel[1]), rt=1.5)
        self.ke(9)  # Dari enam ke delapan, seratus kali.
        self.main(Create(panah[1][0]), FadeIn(panah[1][1]), Create(gel[2]), rt=1.5)
        self.main(FadeIn(total, shift=UP), rt=0.8)
        self.ke(10)  # ... disebut skala logaritma.
        self.main(Write(log), rt=2.0)
        self.selesai()


class S3Energi(GempaVO):
    """MOMEN AHA · kandidat Shorts (render ulang 1080×1920)."""
    KODE = "S3"

    def construct(self):
        self.mulai()
        s = 28 if PORTRAIT else 34
        t1 = judul("Yang merobohkan bangunan: energi", size=s)
        t2 = judul("Energi: ×32 setiap naik 1 angka", size=s)
        pangkat = MathTex(r"\times\, 10^{1{,}5}", font_size=80, color=M7C)
        hampir = MathTex(r"\times\, 10^{1{,}5} \approx 32", font_size=80, color=M7C)

        kotak = Square(0.18, fill_color=M6C, fill_opacity=1, stroke_width=0)
        blok7 = VGroup(*[kotak.copy().set_fill(M7C) for _ in range(32)]).arrange_in_grid(4, 8, buff=0.04)
        blok8 = VGroup(*[blok7.copy() for _ in range(32)]).arrange_in_grid(4, 8, buff=0.12)
        pas_layar(blok8, tinggi=0.55).move_to(DOWN * 0.3)
        blok7.scale(2.2).move_to(DOWN * 0.3)
        m6 = kotak.copy().scale(3).move_to(DOWN * 0.3)
        lbl6 = Text("M6 = 1 kotak", font_size=36, color=M6C).to_edge(DOWN, buff=0.7)
        lbl7 = Text("M7 = 32 kotak", font_size=36, color=M7C).move_to(lbl6)
        lbl8q = Text("M8 = ?", font_size=36, color=M8C).move_to(lbl6)
        lbl8 = pas_layar(Text("M8 = 32 × 32 = 1.024 kotak", font_size=36, color=M8C)).move_to(lbl6)
        seribu = pas_layar(Text("naik 2 angka ≈ 1.000× energi", font_size=34, color=TXT)).next_to(t2, DOWN, buff=0.3)
        rumus = pas_layar(MathTex(r"\log E = 1{,}5\,M + \text{konstanta}", font_size=56, color=TXT))

        self.ke(1)  # Tapi yang merobohkan bangunan adalah energi, ...
        self.main(Write(t1), rt=1.5)
        self.ke(3)  # Setiap naik satu magnitudo, ... sepuluh pangkat satu koma lima,
        self.main(Write(pangkat), rt=1.5)
        self.ke(4)  # kurang lebih tiga puluh dua.
        self.main(TransformMatchingTex(pangkat, hampir), rt=1.0)
        self.ke(5)  # Coba kita lihat.
        self.main(FadeOut(hampir), ReplacementTransform(t1, t2), rt=0.8)
        self.ke(6)  # Satu kotak ini adalah energi gempa M6.
        self.main(GrowFromCenter(m6), FadeIn(lbl6), rt=1.0)
        self.ke(7)  # Gempa M7 setara tiga puluh dua kotak.
        self.main(ReplacementTransform(m6, blok7[0]), ReplacementTransform(lbl6, lbl7), rt=0.8)
        self.main(LaggedStart(*[FadeIn(k, scale=0.5) for k in blok7[1:]], lag_ratio=0.08), rt=2.0)
        self.ke(8)  # Lalu M8?
        self.main(ReplacementTransform(lbl7, lbl8q), rt=0.6)
        self.ke(9)  # Tiga puluh dua kali tiga puluh dua: seribu dua puluh empat kotak.
        self.main(Transform(blok7, blok8[0]), ReplacementTransform(lbl8q, lbl8), rt=1.0)
        self.main(LaggedStart(*[FadeIn(g) for g in blok8[1:]], lag_ratio=0.1), rt=2.5)
        self.ke(10)  # Naik dua angka saja, energinya sekitar seribu kali lipat.
        self.main(blok7.animate.set_fill(M8C), blok8[1:].animate.set_fill(M8C), Write(seribu), rt=1.5)
        self.ke(11)  # Para ahli merangkumnya dalam satu hubungan:
        self.main(FadeOut(VGroup(blok7, blok8[1:], lbl8, seribu)), rt=0.8)
        self.ke(12)  # logaritma energi sama dengan ...
        self.main(Write(rumus), rt=3.0)
        self.selesai()


class S4Frekuensi(GempaVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        t = judul("Makin besar, makin langka")
        bmkg = VGroup(
            Text("29.869", font_size=72, color=M6C),
            Text("gempa tercatat di Indonesia, 2024 (BMKG)", font_size=28, color=MUTED),
        ).arrange(DOWN)
        kecil = Text("sebagian besar terlalu kecil untuk dirasakan", font_size=28, color=TXT)
        kecil.next_to(bmkg, DOWN, buff=0.5)
        batang = VGroup()
        for nama, n, c in [("M6", 134, M6C), ("M7", 15, M7C)]:
            r = Rectangle(width=1.6, height=n * 0.03, fill_color=c, fill_opacity=1, stroke_width=0)
            batang.add(VGroup(r, Text(f"±{n}/tahun", font_size=30, color=TXT).next_to(r, UP),
                              Text(nama, font_size=34, color=c).next_to(r, DOWN)))
        batang.arrange(RIGHT, buff=2, aligned_edge=DOWN).move_to(DOWN * 0.5)
        sumber = Text("rata-rata dunia (USGS)", font_size=24, color=MUTED).to_edge(DOWN, buff=0.4)

        self.ke(1)  # Untungnya, gempa besar jauh lebih jarang.
        self.main(Write(t), rt=1.2)
        self.ke(2)  # Sepanjang tahun 2024, BMKG mencatat hampir tiga puluh ribu gempa ...
        self.main(FadeIn(bmkg, shift=UP), rt=1.0)
        self.ke(3)  # Sebagian besar terlalu kecil untuk kita rasakan.
        self.main(FadeIn(kecil), rt=0.8)
        self.ke(4)  # Di seluruh dunia, ... seratus tiga puluh gempa M6 ...
        self.main(FadeOut(bmkg), FadeOut(kecil), FadeIn(sumber), rt=0.6)
        self.main(GrowFromEdge(batang[0][0], DOWN), FadeIn(batang[0][1:]), rt=1.2)
        self.ke(4, 5.0)  # ... tetapi hanya sekitar lima belas gempa M7.
        self.main(GrowFromEdge(batang[1][0], DOWN), FadeIn(batang[1][1:]), rt=1.2)
        self.ke(5)  # Makin besar, makin langka.
        self.main(Indicate(t), rt=1.2)
        self.selesai()


class S5Batas(GempaVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Batas model: magnitudo ≠ kerusakan")
        beda = VGroup(
            Text("Magnitudo = energi di sumber", font_size=30, color=M7C),
            Text("Intensitas = guncangan di lokasi", font_size=30, color=M6C),
        ).arrange(DOWN, aligned_edge=LEFT)
        pas_layar(beda).next_to(t, DOWN, buff=0.4)

        tanah = Rectangle(width=11, height=3, fill_color="#78350F", fill_opacity=0.6, stroke_width=0).shift(DOWN * 2)
        permukaan = Line(tanah.get_corner(UL), tanah.get_corner(UR), color="#A16207", stroke_width=4)
        rumah = VGroup(*[
            VGroup(Square(0.4, color=TXT, fill_opacity=0.2), Triangle(color=TXT).scale(0.28).shift(UP * 0.32))
            for _ in range(5)
        ]).arrange(RIGHT, buff=0.3).next_to(permukaan, UP, buff=0)
        pusat = Star(5, outer_radius=0.25, color=M8C, fill_opacity=1).move_to(tanah.get_center() + DOWN * 0.3)
        kedalaman = DoubleArrow(permukaan.get_center(), pusat.get_center(), buff=0.25,
                                color=TXT, stroke_width=3, tip_length=0.2).shift(RIGHT * 1.8)
        lbl_d = Text("±10 km", font_size=26, color=TXT).next_to(kedalaman, RIGHT)
        penampang = pas_layar(VGroup(tanah, permukaan, rumah, pusat, kedalaman, lbl_d), tinggi=0.45)
        penampang.to_edge(DOWN, buff=0.9)
        info = pas_layar(Text("Cianjur 2022 · M5,6 · gempa darat, dangkal", font_size=28, color=M8C))
        info.next_to(penampang, DOWN, buff=0.2)
        gelombang = [Circle(radius=r, color=M8C, stroke_width=2).move_to(pusat) for r in (0.6, 1.2, 1.8)]
        faktor = pas_layar(Text("kedalaman · jarak · jenis tanah · bangunan", font_size=28, color=TXT))
        faktor.next_to(beda[0], DOWN, buff=0.5)

        self.ke(1)  # Tapi hati-hati.
        self.main(Write(t), rt=1.2)
        self.ke(2)  # Magnitudo mengukur energi di sumber gempa, ...
        self.main(FadeIn(beda[0], shift=RIGHT), rt=1.0)
        self.ke(3)  # Gempa Cianjur tahun 2022 bermagnitudo lima koma enam.
        self.main(FadeIn(tanah), Create(permukaan), FadeIn(rumah), FadeIn(info), rt=1.2)
        self.ke(4)  # Tetapi pusatnya dangkal, sekitar sepuluh kilometer, ...
        self.main(GrowFromCenter(pusat), GrowFromCenter(kedalaman), FadeIn(lbl_d), rt=1.2)
        self.ke(4, 3.5)  # ... di darat dan dekat permukiman, ... tidak tahan gempa.
        self.main(LaggedStart(*[Create(c) for c in gelombang], lag_ratio=0.4), rt=2.0)
        self.main(rumah.animate.rotate(0.08).set_color(M8C), rate_func=there_and_back, rt=1.0)
        # kalimat 5 (Ratusan orang meninggal.): layar diam, beri jeda.
        self.ke(6)  # Kedalaman, jarak, jenis tanah, dan kualitas bangunan ...
        self.main(Write(faktor), rt=1.5)
        self.ke(7)  # Untuk dampak di lokasi, para ahli memakai ukuran lain:
        self.main(FadeOut(faktor), rt=0.6)
        self.ke(8)  # intensitas.
        self.main(FadeIn(beda[1], shift=RIGHT), rt=0.8)
        self.selesai()


class S6Penutup(GempaVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Skala logaritma ada di mana-mana")
        contoh = pas_layar(VGroup(
            Text("Gempa: magnitudo", font_size=32, color=M7C),
            Text("Kebisingan: desibel", font_size=32, color=M6C),
            Text("Keasaman: pH", font_size=32, color=TXT),
        ).arrange(DOWN, buff=0.4, aligned_edge=LEFT))
        tanya = pas_layar(VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("M6,5 vs M6", font_size=60, color=M7C),
            Text("berapa kali energinya?", font_size=40, color=TXT),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.35))

        self.ke(1)  # Logaritma bukan cuma milik gempa.
        self.main(Write(t), FadeIn(contoh[0], shift=RIGHT), rt=1.2)
        self.ke(2)  # Kebisingan dalam desibel ...
        self.main(FadeIn(contoh[1], shift=RIGHT), rt=0.8)
        self.ke(2, 2.5)  # ... dan keasaman dalam pH ...
        self.main(FadeIn(contoh[2], shift=RIGHT), rt=0.8)
        self.ke(3)  # Sekarang giliranmu:
        self.main(FadeOut(contoh), FadeOut(t), FadeIn(tanya[0]), rt=0.8)
        self.ke(4)  # gempa magnitudo enam koma lima dibandingkan magnitudo enam,
        self.main(Write(tanya[1]), rt=1.0)
        self.ke(5)  # kira-kira berapa kali lipat energinya?
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.ke(6)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[3]), rt=0.8)
        self.selesai()
