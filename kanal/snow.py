"""T6 — Kilas Balik Matematika #1: John Snow & peta kolera 1854 (S1–S11)

Audio & timing : vo/snow/S1.wav … S10.wav + vo/snow/cues.json (hasil jeda_vo.py snow)
Aset           : aset/snow/peta_snow.jpg (Wikimedia "Snow-cholera-map-1.jpg", domain publik; versi ±2000 px)
                 sfx/pop.mp3, sfx/whoosh.mp3, sfx/kartu.mp3 (opsional; dilewati bila tidak ada)
Draf           : uv run manim -ql snow.py S4Voronoi
Episode        : ./produksi.sh episode snow "S1Hook S2Miasma S3Soho S4Voronoi S5Laju S6Legenda S7Berantai S8Andai S9PetaMateri S10Penutup S11Pustaka"
Thumbnail      : uv run manim -qh -s snow.py Thumbnail

Komentar di samping self.ke(i) = awal kalimat ke-i di naskah/snow.txt.
Peta di S3–S4 = skema ILUSTRASI (posisi pompa & kematian bukan data asli; berlabel di layar).
"""
from pathlib import Path

from manim import *
import numpy as np

from mui_base import *


class SnowVO(SceneVO):
    EPISODE = "snow"

    def efek(self, nama, gain=-10):
        """Efek suara pendek (uji T6). Dilewati bila suara mati atau berkas tidak ada."""
        p = Path("sfx", f"{nama}.mp3")
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=True):
        if suara:
            self.efek("whoosh", gain=-16)
        super().ganti(keluar, *masuk, rt_keluar=rt_keluar, rt=rt)


# ---------- utilitas episode ----------
def teks(s, size=28, color=TXT, lebar=0.9):
    return pas_layar(Text(s, font_size=size, color=color), lebar=lebar)


def rumus(s, size=44, color=TXT):
    return pas_layar(MathTex(s, font_size=size, color=color))


def kartu_tag(tag, isi, color, w=10.0, size=28):
    """Kartu berlabel (LEGENDA / FAKTA / PENDAPAT / ANDAI-ANDAI)."""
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


def pompa(color=BIRU, s=1.0, gagang=True):
    badan = Rectangle(width=0.22 * s, height=0.55 * s, color=color, fill_opacity=1, stroke_width=0)
    kepala = Rectangle(width=0.34 * s, height=0.12 * s, color=color, fill_opacity=1, stroke_width=0)
    kepala.next_to(badan, UP, buff=0)
    mulut = Rectangle(width=0.18 * s, height=0.07 * s, color=color, fill_opacity=1, stroke_width=0)
    mulut.next_to(badan, RIGHT, buff=0).shift(UP * 0.12 * s)
    g = VGroup(badan, kepala, mulut)
    if gagang:
        g.add(Line(kepala.get_left(), kepala.get_left() + np.array([-0.3, 0.22, 0]) * s,
                   color=color, stroke_width=4 * s))
    return g


def kupu(s=1.0, color=KUNING):
    sayap = VGroup(*[Ellipse(width=0.9 * s * k, height=0.6 * s * k, color=color, fill_opacity=0.5, stroke_width=2)
                     .rotate(a).shift(np.array([dx, dy, 0]) * s)
                     for k, a, dx, dy in [(1, 0.5, -0.4, 0.2), (1, -0.5, 0.4, 0.2),
                                           (0.7, -0.4, -0.3, -0.3), (0.7, 0.4, 0.3, -0.3)]])
    badan = Line(UP * 0.5 * s, DOWN * 0.5 * s, color=TXT, stroke_width=4)
    return VGroup(sayap, badan)


def tetes(s=1.0, color=BIRU):
    bulat = Circle(radius=0.35 * s, color=color, fill_opacity=0.8, stroke_width=0)
    ujung = Triangle(color=color, fill_opacity=0.8, stroke_width=0).scale(0.33 * s)
    ujung.next_to(bulat, UP, buff=-0.17 * s)
    return VGroup(bulat, ujung)


def udara(s=1.0, color=MUTED):
    return VGroup(*[FunctionGraph(lambda x: 0.12 * s * np.sin(4 * x / s), x_range=[-0.8 * s, 0.8 * s],
                                  color=color, stroke_width=4).shift(UP * dy * s)
                    for dy in (0.3, 0, -0.3)])


def peta_asli(tinggi=6.4):
    """Peta Snow 1854 (domain publik). Placeholder bila berkas belum ada."""
    p = Path("aset", "snow", "peta_snow.jpg")
    if p.exists():
        img = ImageMobject(str(p))
        img.height = tinggi
        return img
    print("PERINGATAN: aset/snow/peta_snow.jpg belum ada — memakai placeholder")
    kotak = Rectangle(width=tinggi * 1.07, height=tinggi, color=MUTED, fill_opacity=0.15)
    return Group(kotak, Text("peta Snow 1854 (aset belum ada)", font_size=24, color=MUTED).move_to(kotak))


# ---------- peta skema (ILUSTRASI) ----------
POMPA = [(-0.6, 0.2), (-3.4, 1.9), (0.9, 2.1), (3.3, 1.4), (3.5, -1.3), (1.2, -2.5), (-2.4, -2.4), (-4.0, -0.3)]
BROAD = 0           # indeks pompa Broad Street
TETANGGA = 2        # pompa pembanding untuk garis sumbu (S4)
KOTAK = [(-4.5, -3.2), (4.5, -3.2), (4.5, 2.6), (-4.5, 2.6)]
SKALA, PUSAT = 0.82, np.array([0.0, -0.4, 0.0])


def P(x, y):
    return PUSAT + SKALA * np.array([x, y, 0.0])


def potong(poly, p, q):
    """Sutherland–Hodgman: sisakan bagian poligon yang lebih dekat ke p daripada q."""
    p, q = np.array(p), np.array(q)
    m, n = (p + q) / 2, q - p

    def f(v):
        return float(np.dot(np.array(v) - m, n))

    hasil = []
    for k in range(len(poly)):
        a, b = np.array(poly[k]), np.array(poly[(k + 1) % len(poly)])
        fa, fb = f(a), f(b)
        if fa <= 0:
            hasil.append(tuple(a))
        if fa * fb < 0:
            hasil.append(tuple(a + fa / (fa - fb) * (b - a)))
    return hasil


def sel_voronoi(i):
    poly = list(KOTAK)
    for j, q in enumerate(POMPA):
        if j != i:
            poly = potong(poly, POMPA[i], q)
    return poly


def poligon(titik, color, opacity=0.0, stroke=2):
    return Polygon(*[P(*v) for v in titik], color=color, fill_opacity=opacity, stroke_width=stroke)


def data_kematian():
    """Rumah (x, y, jumlah kematian) — ILUSTRASI, mengumpul di sekitar pompa Broad Street."""
    rng = np.random.default_rng(1854)
    titik = []
    while len(titik) < 92:
        x, y = rng.normal(POMPA[BROAD], 0.75)
        if -4.3 < x < 4.3 and -3.0 < y < 2.4:
            titik.append((x, y))
    for _ in range(14):
        titik.append((rng.uniform(-4.2, 4.2), rng.uniform(-2.9, 2.3)))
    rumah = {}
    for x, y in titik:
        k = (round(x / 0.3), round(y / 0.3))
        rumah[k] = rumah.get(k, 0) + 1
    return [(kx * 0.3, ky * 0.3, n) for (kx, ky), n in rumah.items()]


def batang_kematian(color=MERAH):
    g = VGroup()
    for x, y, n in data_kematian():
        for k in range(n):
            g.add(Rectangle(width=0.13, height=0.035, color=color, fill_opacity=1, stroke_width=0)
                  .move_to(P(x, y) + UP * k * 0.055))
    return g


def peta_skema():
    """Jalan (grid) + bingkai + pompa. Mengembalikan (jalan, bingkai, pompa-pompa)."""
    x0, y0, x1, y1 = -4.5, -3.2, 4.5, 2.6
    jalan = VGroup(
        *[Line(P(x, y0), P(x, y1), color=MUTED, stroke_width=1.5, stroke_opacity=0.35) for x in np.linspace(x0, x1, 11)],
        *[Line(P(x0, y), P(x1, y), color=MUTED, stroke_width=1.5, stroke_opacity=0.35) for y in np.linspace(y0, y1, 9)],
    )
    bingkai = poligon(KOTAK, MUTED, 0.0, 2)
    pp = VGroup(*[pompa(BIRU, 0.55).move_to(P(*xy)) for xy in POMPA])
    pp[BROAD].set_color(KUNING)
    return jalan, bingkai, pp


# ---------- scene ----------
class S1Hook(SnowVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        # tata letak dua kolom: peta di kanan, teks di kiri (tidak saling menimpa)
        img = peta_asli(5.4).to_edge(RIGHT, buff=0.6).shift(DOWN * 0.2)
        if isinstance(img, ImageMobject):
            img.set_opacity(0.9)
        kiri_maks = img.get_left()[0] - 0.5 + config.frame_width / 2 - 0.5  # lebar kolom kiri

        def kol(s, size, color):
            m = Text(s, font_size=size, color=color, line_spacing=0.8)
            if m.width > kiri_maks:
                m.scale_to_fit_width(kiri_maks)
            return m

        tahun = kol("London, 1854", 44, KUNING)
        mati = kol("ratusan warga Soho\nmeninggal karena kolera", 32, TXT)
        kuman = kol("penyebabnya: belum diketahui", 28, MUTED)
        miasma = kol("dugaan umum: udara busuk", 28, MUTED)
        kolom = VGroup(tahun, mati, kuman, miasma).arrange(DOWN, aligned_edge=LEFT, buff=0.45)
        kolom.to_edge(LEFT, buff=0.5).set_y(img.get_y())
        tanya = teks("Bagaimana melacak sumber wabah,\nkalau kumannya belum dikenal?", 42)
        jawab = teks("John Snow: peta + hitungan", 32, KUNING).next_to(tanya, DOWN, buff=0.6)
        seri = Text("Kilas Balik Matematika", font_size=28, color=MUTED).to_edge(DOWN, buff=0.5)

        self.ke(1)  # London, akhir Agustus tahun 1854.
        self.main(FadeIn(img), FadeIn(tahun), rt=1.5)
        self.main(img.animate.scale(1.04), rt=2.5)  # zoom halus, tetap di kolom kanan
        self.ke(2)  # Dalam beberapa hari, ratusan warga ... meninggal karena kolera.
        self.main(FadeIn(mati, shift=UP * 0.2), rt=1.0)
        self.ke(3)  # Saat itu belum ada yang tahu kuman penyebabnya.
        self.main(FadeIn(kuman), rt=0.8)
        self.ke(4)  # Hampir semua dokter yakin, ... udara busuk.
        self.main(FadeIn(miasma), rt=0.8)
        self.ke(5)  # Lalu, bagaimana caranya melacak sumber wabah, ...?
        self.ganti(Group(img, tahun, mati, kuman, miasma), Write(tanya), rt=1.5)
        self.ke(6)  # Seorang dokter bernama John Snow menjawabnya dengan peta dan hitungan.
        self.main(FadeIn(jawab, shift=UP * 0.2), rt=1.0)
        self.main(FadeIn(seri), rt=0.8)
        self.selesai()


class S2Miasma(SnowVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        t = judul("Kolera")
        gejala = teks("diare hebat → kehilangan cairan", 32).next_to(t, DOWN, buff=0.8)
        jam = teks("bisa meninggal dalam hitungan jam", 30, MERAH).next_to(gejala, DOWN, buff=0.4)

        kiri = VGroup(udara(1.4), Text("Miasma", font_size=34, color=MUTED),
                      Text("udara busuk dari\nsampah & selokan", font_size=24, color=MUTED, line_spacing=0.8)
                      ).arrange(DOWN, buff=0.35)
        kanan = VGroup(tetes(1.3), Text("John Snow", font_size=34, color=BIRU),
                       Text("air tercemar\nkotoran penderita", font_size=24, color=BIRU, line_spacing=0.8)
                       ).arrange(DOWN, buff=0.35)
        VGroup(kiri, kanan).arrange(RIGHT, buff=3.0).move_to(UP * 0.2)
        vs = Text("vs", font_size=36, color=MUTED).move_to(VGroup(kiri, kanan).get_center())
        sejak = teks("ahli pembiusan · berpendapat sejak 1849", 22, MUTED).next_to(kanan, DOWN, buff=0.35)
        bukti = teks("dugaan butuh bukti", 36, KUNING).to_edge(DOWN, buff=0.6)

        self.ke(1)  # Kolera menyerang usus.
        self.main(Write(t), FadeIn(gejala), rt=1.0)
        self.ke(2)  # Penderitanya diare hebat, ... hitungan jam.
        self.main(FadeIn(jam), rt=0.8)
        self.ke(3)  # Teori yang paling dipercaya saat itu disebut miasma: ...
        self.ganti(VGroup(gejala, jam), FadeIn(kiri), rt=1.0)
        self.ke(4)  # John Snow, dokter yang dikenal sebagai ahli pembiusan, punya dugaan lain.
        self.main(FadeIn(vs), FadeIn(kanan), rt=1.0)
        self.ke(5)  # Sejak 1849, ia berpendapat kolera menular lewat air ...
        self.main(FadeIn(sejak), rt=0.8)
        self.ke(6)  # Masalahnya, dugaan butuh bukti.
        self.main(FadeIn(bukti, shift=UP * 0.2), rt=0.8)
        self.selesai()


class S3Soho(SnowVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        t = judul("Soho, London · 1854")
        jalan, bingkai, pp = peta_skema()
        mati = batang_kematian()
        tgl = Text("wabah meledak: 31 Agustus", font_size=24, color=KUNING).to_corner(UL, buff=0.3).shift(DOWN * 0.7)
        ilus = label_pojok("skema ilustrasi")
        # label di luar peta (tidak menimpa batang kematian), ditunjuk dengan panah
        l_broad = Text("pompa\nBroad Street", font_size=22, color=KUNING, line_spacing=0.8)
        l_broad.next_to(bingkai, RIGHT, buff=0.25).match_y(pp[BROAD])
        lingkar = Circle(radius=1.1, color=KUNING, stroke_width=3).move_to(pp[BROAD])
        p_broad = Arrow(l_broad.get_left(), lingkar.get_right(), buff=0.1, color=KUNING, stroke_width=3)
        l_broad = VGroup(l_broad, p_broad)
        peta = VGroup(jalan, bingkai, mati, pp, l_broad, lingkar)

        t2 = judul("Yang lebih meyakinkan: pengecualiannya")
        w = 6.4
        k1 = kartu_tag("PENGECUALIAN 1", "Rumah penampungan orang miskin\n535 penghuni → hanya 5 meninggal", HIJAU, w, 26)
        k1b = Text("punya sumur sendiri", font_size=22, color=HIJAU)
        k2 = kartu_tag("PENGECUALIAN 2", "Pekerja pabrik bir di Broad Street\ntidak ada yang terserang parah", HIJAU, w, 26)
        k2b = Text("minum bir / air sumur pabrik", font_size=22, color=HIJAU)
        k3 = kartu_tag("PENGECUALIAN 3", "Janda di Hampstead (jauh dari Soho)\nmeninggal karena kolera", MERAH, w, 26)
        k3b = Text("air Broad Street diantar setiap hari", font_size=22, color=MERAH)
        kolom = VGroup(VGroup(k1, k1b).arrange(DOWN, buff=0.1), VGroup(k2, k2b).arrange(DOWN, buff=0.1),
                       VGroup(k3, k3b).arrange(DOWN, buff=0.1)).arrange(DOWN, buff=0.25)
        pas_layar(kolom, lebar=0.47, tinggi=0.8)
        kolom.to_edge(RIGHT, buff=0.35).shift(DOWN * 0.35)

        self.ke(1)  # Wabah Soho memberi kesempatan itu.
        self.main(Write(t), Create(jalan), Create(bingkai), FadeIn(ilus), rt=1.5)
        self.ke(2)  # Wabah meledak pada 31 Agustus.
        self.main(FadeIn(tgl), rt=0.6)
        self.ke(3)  # Snow mengumpulkan alamat orang-orang yang meninggal, ...
        self.efek("pop")
        self.main(LaggedStart(*[FadeIn(b, scale=0.5) for b in mati], lag_ratio=0.02), rt=3.0)
        self.ke(4)  # Hampir semua kematian terjadi tidak jauh dari satu pompa ... Broad Street.
        self.main(FadeIn(pp), rt=0.8)
        self.main(Create(lingkar), FadeIn(l_broad), rt=1.0)
        self.ke(5)  # Yang lebih meyakinkan justru pengecualiannya.
        self.main(FadeOut(tgl), peta.animate.scale(0.58).to_edge(LEFT, buff=0.3).shift(DOWN * 0.3),
                  ReplacementTransform(t, t2), rt=1.2)
        self.ke(6)  # Di sebuah rumah penampungan ... hanya lima orang meninggal.
        self.main(FadeIn(k1), rt=0.8)
        self.ke(7)  # Rumah itu punya sumur sendiri.
        self.main(FadeIn(k1b), rt=0.6)
        self.ke(8)  # Para pekerja pabrik bir ... tidak ada yang terserang parah.
        self.main(FadeIn(k2), rt=0.8)
        self.ke(9)  # Mereka minum bir, atau air dari sumur pabrik.
        self.main(FadeIn(k2b), rt=0.6)
        self.ke(10)  # Sebaliknya, seorang janda di Hampstead, ... meninggal karena kolera.
        self.main(FadeIn(k3), rt=0.8)
        self.ke(11)  # Ternyata ia menyukai rasa air Broad Street, ...
        panah = CurvedArrow(pp[BROAD].get_right() + RIGHT * 0.1, k3.get_left() + LEFT * 0.05,
                            angle=-0.6, color=MERAH, stroke_width=3)
        self.main(Create(panah), FadeIn(k3b), rt=1.2)
        self.selesai()


class S4Voronoi(SnowVO):
    """MOMEN AHA 1: garis sumbu → wilayah pompa terdekat."""
    KODE = "S4"

    def construct(self):
        self.mulai()
        jalan, bingkai, pp = peta_skema()
        mati = batang_kematian()
        ilus = label_pojok("skema ilustrasi · jarak garis lurus")
        tanya = teks("Untuk setiap rumah: pompa mana yang paling dekat?", 30, KUNING).to_edge(DOWN, buff=0.2)
        tanya.add_background_rectangle(color=BG, opacity=0.8)

        A, B = np.array(POMPA[BROAD]), np.array(POMPA[TETANGGA])
        ruas = DashedLine(P(*A), P(*B), color=TXT, stroke_width=2)
        m = (A + B) / 2
        d = np.array([-(B - A)[1], (B - A)[0]])
        d = d / np.linalg.norm(d)
        sumbu = Line(P(*(m - 1.6 * d)), P(*(m + 1.6 * d)), color=KUNING, stroke_width=5)
        l_sumbu = Text("garis sumbu", font_size=24, color=KUNING).next_to(sumbu.get_end(), UP, buff=0.1)
        l_sumbu.add_background_rectangle(color=BG, opacity=0.7)
        Q = m + 0.8 * d
        sama = VGroup(DashedLine(P(*Q), P(*A), color=KUNING, stroke_width=2),
                      DashedLine(P(*Q), P(*B), color=KUNING, stroke_width=2),
                      Dot(P(*Q), color=KUNING, radius=0.06))
        sisi_a = poligon(potong(list(KOTAK), A, B), KUNING, 0.15, 0)
        sisi_b = poligon(potong(list(KOTAK), B, A), BIRU, 0.15, 0)

        sel = VGroup(*[poligon(sel_voronoi(i), TXT, 0.0, 2.5) for i in range(len(POMPA))])
        sel_broad = poligon(sel_voronoi(BROAD), KUNING, 0.25, 5)
        hasil = teks("sebagian besar kematian: di wilayah pompa Broad Street", 28, KUNING).to_edge(DOWN, buff=0.2)
        hasil.add_background_rectangle(color=BG, opacity=0.8)
        nama = Text("diagram Voronoi", font_size=34, color=TXT).to_corner(UL, buff=0.3).shift(DOWN * 0.8)
        nama.add_background_rectangle(color=BG, opacity=0.8)
        catatan = teks("Snow: jarak jalan kaki menyusuri jalan · animasi: garis lurus", 22, MUTED)
        catatan.next_to(nama, DOWN, buff=0.15).align_to(nama, LEFT)
        catatan.add_background_rectangle(color=BG, opacity=0.8)

        self.ke(1)  # Snow lalu menggambar datanya di peta.
        self.main(FadeIn(jalan), FadeIn(bingkai), FadeIn(pp), FadeIn(ilus), rt=1.0)
        self.ke(2)  # Setiap kematian menjadi satu garis kecil di depan rumah korban.
        self.efek("pop")
        self.main(LaggedStart(*[FadeIn(b) for b in mati], lag_ratio=0.01), rt=1.5)
        self.ke(3)  # Rumah dengan banyak korban punya tumpukan garis.
        self.main(Indicate(mati, color=KUNING, scale_factor=1.03), rt=1.0)
        self.ke(4)  # Sekarang coba ajukan satu pertanyaan: ... paling dekat?
        self.main(FadeIn(tanya), mati.animate.set_opacity(0.15), rt=1.0)
        self.ke(5)  # Ambil dua pompa.
        self.main(Indicate(pp[BROAD]), Indicate(pp[TETANGGA]), Create(ruas), rt=1.0)
        self.ke(6)  # Semua titik yang jaraknya sama ke kedua pompa ... garis sumbu.
        self.main(Create(sumbu), rt=1.2)
        self.main(Create(sama), FadeIn(l_sumbu), rt=1.2)
        self.ke(7)  # Di satu sisi garis, pompa pertama lebih dekat.
        self.main(FadeIn(sisi_a), rt=0.8)
        self.ke(8)  # Di sisi lain, pompa kedua.
        self.main(FadeIn(sisi_b), rt=0.8)
        self.ke(9)  # Lakukan untuk semua pompa, dan peta terbagi menjadi wilayah-wilayah.
        self.ganti(VGroup(ruas, sumbu, l_sumbu, sama, sisi_a, sisi_b), Create(sel), rt=2.0)
        self.ke(10)  # Setiap wilayah berisi rumah-rumah yang paling dekat ke satu pompa.
        self.main(LaggedStart(*[Indicate(p) for p in pp], lag_ratio=0.1), rt=1.5)
        self.ke(11)  # Sekarang lihat di mana tumpukan garis kematian berada.
        self.main(mati.animate.set_opacity(1), FadeOut(tanya), rt=1.0)
        self.ke(12)  # Sebagian besar ada di dalam wilayah pompa Broad Street.
        self.main(FadeIn(sel_broad), FadeIn(hasil), rt=1.2)
        self.ke(13)  # Hari ini, pembagian seperti ini disebut diagram Voronoi.
        self.main(FadeIn(nama), rt=0.8)
        self.ke(14)  # Snow sendiri memakai jarak jalan kaki menyusuri jalan, bukan garis lurus.
        self.main(FadeIn(catatan), rt=0.8)
        self.selesai()


class S5Laju(SnowVO):
    """MOMEN AHA 2: laju, bukan jumlah (315 vs 37 per 10.000 rumah)."""
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Peta saja belum cukup")
        kritik = teks("miasma: “mungkin udara di sekitar pompa memang lebih busuk”", 28, MUTED)
        t2 = judul("Bukti dari London selatan")
        sungai = FunctionGraph(lambda x: 0.12 * np.sin(2 * x), x_range=[-6.5, 6.5], color=BIRU, stroke_width=10)
        sungai.next_to(t2, DOWN, buff=0.5)
        l_sungai = Text("Sungai Thames", font_size=22, color=BIRU).next_to(sungai, DOWN, buff=0.1)
        p1 = VGroup(Text("Perusahaan 1", font_size=30, color=MERAH),
                    Text("Southwark & Vauxhall\nambil air di hilir: tercemar limbah", font_size=20,
                         color=MUTED, line_spacing=0.8)).arrange(DOWN, buff=0.1)
        p2 = VGroup(Text("Perusahaan 2", font_size=30, color=HIJAU),
                    Text("Lambeth\nambil air di hulu: lebih bersih", font_size=20,
                         color=MUTED, line_spacing=0.8)).arrange(DOWN, buff=0.1)
        VGroup(p1, p2).arrange(RIGHT, buff=2.5).next_to(l_sungai, DOWN, buff=0.4)
        a1 = Arrow(sungai.get_center() + LEFT * 3.0, p1.get_top(), buff=0.1, color=MERAH)
        a2 = Arrow(sungai.get_center() + RIGHT * 3.0, p2.get_top(), buff=0.1, color=HIJAU)

        def rumah(c):
            badan = Square(0.45, color=c, fill_opacity=0.6, stroke_width=0)
            atap = Triangle(color=c, fill_opacity=0.9, stroke_width=0).stretch_to_fit_width(0.55).stretch_to_fit_height(0.25)
            return VGroup(atap.next_to(badan, UP, buff=0), badan)

        deret = VGroup(*[rumah(MERAH if i % 3 != 1 else HIJAU) for i in range(14)]).arrange(RIGHT, buff=0.18)
        pas_layar(deret, lebar=0.85).next_to(VGroup(p1, p2), DOWN, buff=0.45)
        l_deret = Text("satu jalan, dua perusahaan — bahkan rumah bersebelahan", font_size=20, color=MUTED)
        l_deret.next_to(deret, DOWN, buff=0.1)
        sama = VGroup(Text("udara sama", font_size=26, color=TXT),
                      Text("warga sama (kaya & miskin bercampur)", font_size=26, color=TXT),
                      Text("beda hanya: AIR", font_size=28, color=KUNING)).arrange(RIGHT, buff=0.6)
        pas_layar(sama, lebar=0.92).to_edge(DOWN, buff=0.35)

        # tabel
        t3 = judul("7 minggu pertama wabah (Snow, 1855)")
        sel = [["", "kematian", "rumah", "per 10.000 rumah"],
               ["Perusahaan 1", "1.263", "40.046", "315"],
               ["Perusahaan 2", "98", "26.107", "37"]]
        warna = [MUTED, MERAH, HIJAU]
        tab = VGroup(*[Text(s, font_size=28 if r else 24, color=warna[r] if (c == 0 or c == 3) else TXT)
                       for r, baris in enumerate(sel) for c, s in enumerate(baris)])
        tab.arrange_in_grid(rows=3, cols=4, buff=(0.8, 0.35), col_alignments="lrrr")
        pas_layar(tab, lebar=0.85).next_to(t3, DOWN, buff=0.4)
        cell = lambda r, c: tab[r * 4 + c]
        rumus_laju = rumus(r"\text{laju} = \frac{\text{kematian}}{\text{rumah}} \times 10{.}000", 40, TXT)
        rumus_laju.next_to(tab, DOWN, buff=0.35)
        lebar_maks = 6.0
        b1 = Rectangle(width=lebar_maks, height=0.4, color=MERAH, fill_opacity=0.9, stroke_width=0)
        b2 = Rectangle(width=lebar_maks * 37 / 315, height=0.4, color=HIJAU, fill_opacity=0.9, stroke_width=0)
        VGroup(b1, b2).arrange(DOWN, buff=0.2, aligned_edge=LEFT).next_to(rumus_laju, DOWN, buff=0.35)
        VGroup(b1, b2).shift(LEFT * (VGroup(b1, b2).get_left()[0] + 3.5))
        n1 = Text("315", font_size=26, color=MERAH).next_to(b1, RIGHT, buff=0.15)
        n2 = Text("37", font_size=26, color=HIJAU).next_to(b2, RIGHT, buff=0.15)
        kali = Text("> 8×", font_size=44, color=KUNING).next_to(n1, RIGHT, buff=0.5)
        pesan = teks("bandingkan dua kelompok yang mirip, yang hanya berbeda di satu hal", 26, KUNING)
        pesan.to_edge(DOWN, buff=0.25)
        if pesan.get_top()[1] > b2.get_bottom()[1] - 0.1:
            pesan.next_to(b2, DOWN, buff=0.15)

        self.ke(1)  # Tapi peta saja belum cukup.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Penganut teori miasma bisa berkata: ...
        self.main(FadeIn(kritik), rt=0.8)
        self.ke(3)  # Bukti yang lebih kuat datang dari selatan London.
        self.ganti(VGroup(kritik), ReplacementTransform(t, t2), Create(sungai), FadeIn(l_sungai), rt=1.0)
        self.ke(4)  # Di sana, dua perusahaan air melayani jalan-jalan yang sama, ...
        self.main(LaggedStart(*[FadeIn(r, shift=UP * 0.1) for r in deret], lag_ratio=0.08), FadeIn(l_deret), rt=1.2)
        self.ke(5)  # Perusahaan pertama mengambil air ... tercemar limbah kota.
        self.main(GrowArrow(a1), FadeIn(p1), rt=1.0)
        self.ke(6)  # Perusahaan kedua sudah memindahkan ... ke hulu, ...
        self.main(GrowArrow(a2), FadeIn(p2), rt=1.0)
        self.ke(7)  # Udaranya sama.
        self.main(FadeIn(sama[0]), rt=0.5)
        self.ke(8)  # Warganya sama, kaya dan miskin bercampur.
        self.main(FadeIn(sama[1]), rt=0.5)
        self.ke(9)  # Yang berbeda hanya airnya.
        self.main(FadeIn(sama[2], scale=1.2), rt=0.6)
        self.ke(10)  # Dalam tujuh minggu pertama wabah, ... seribu dua ratus enam puluh tiga kematian.
        self.ganti(VGroup(t2, sungai, l_sungai, p1, p2, a1, a2, deret, l_deret, sama),
                   FadeIn(t3), FadeIn(cell(0, 1)), FadeIn(cell(1, 0)), FadeIn(cell(2, 0)), FadeIn(cell(1, 1)), rt=1.2)
        self.ke(11)  # Perusahaan kedua, sembilan puluh delapan.
        self.main(FadeIn(cell(2, 1)), rt=0.6)
        self.ke(12)  # Tapi jangan langsung membandingkan jumlahnya.
        self.main(Indicate(VGroup(cell(1, 1), cell(2, 1)), color=KUNING), rt=0.8)
        self.ke(13)  # Perusahaan pertama punya lebih banyak pelanggan: ...
        self.main(FadeIn(cell(0, 2)), FadeIn(cell(1, 2)), FadeIn(cell(2, 2)), rt=1.0)
        self.ke(14)  # Jadi Snow menghitung laju: kematian untuk setiap sepuluh ribu rumah.
        self.main(Write(rumus_laju), FadeIn(cell(0, 3)), rt=1.2)
        self.ke(15)  # Perusahaan pertama, tiga ratus lima belas.
        self.main(FadeIn(cell(1, 3)), GrowFromEdge(b1, LEFT), FadeIn(n1), rt=1.0)
        self.ke(16)  # Perusahaan kedua, tiga puluh tujuh.
        self.main(FadeIn(cell(2, 3)), GrowFromEdge(b2, LEFT), FadeIn(n2), rt=1.0)
        self.ke(17)  # Lebih dari delapan kali lipat.
        self.efek("pop", gain=-8)
        self.main(FadeIn(kali, scale=1.3), rt=0.8)
        self.ke(18)  # Membandingkan dua kelompok yang mirip, ...
        self.main(FadeIn(pesan), rt=1.0)
        self.selesai()


class S6Legenda(SnowVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Fakta atau legenda?")
        tag_l = Text("LEGENDA", font_size=40, color=MERAH, weight=BOLD)
        tag_f = Text("FAKTA", font_size=40, color=HIJAU, weight=BOLD)
        VGroup(tag_l, tag_f).arrange(RIGHT, buff=2.0)
        w = 11.0

        def pasangan(leg, fak):
            l = kartu_tag("LEGENDA", leg, MERAH, w, 28)
            f = kartu_tag("FAKTA", fak, HIJAU, w, 28)
            VGroup(l, f).arrange(DOWN, buff=0.3).next_to(t, DOWN, buff=0.45)
            return l, f

        l1, f1 = pasangan("Snow menemukan pompa itu karena membuat peta",
                          "Ia sudah mencurigai pompa Broad Street sejak awal wabah")
        f1b = teks("peta terbit beberapa bulan kemudian — untuk meyakinkan orang lain", 24, HIJAU)
        f1b.next_to(f1, DOWN, buff=0.25)
        l2, f2 = pasangan("Snow sendiri yang mencabut gagang pompa",
                          "Dewan paroki setempat yang mencabutnya — 8 September 1854")
        l3, f3 = pasangan("Gagang dicabut → wabah langsung berhenti",
                          "Kasus baru sudah menurun beberapa hari sebelumnya (catatan Snow)")

        ax = Axes(x_range=[0, 13, 1], y_range=[0, 1.1, 1], x_length=8, y_length=1.7,
                  axis_config={"color": MUTED, "include_ticks": False})
        ax.next_to(f3, DOWN, buff=0.35)
        kurva = ax.plot(lambda x: (x / 4) ** 2 * np.exp(2 * (1 - x / 4)), x_range=[0, 13], color=MERAH)
        puncak = VGroup(DashedLine(ax.c2p(4, 0), ax.c2p(4, 1), color=MERAH),
                        Text("±1 Sep: puncak", font_size=20, color=MERAH).next_to(ax.c2p(4, 1), UP, buff=0.1))
        cabut = VGroup(Line(ax.c2p(11, 0), ax.c2p(11, 0.9), color=KUNING, stroke_width=4),
                       Text("8 Sep: gagang dicabut", font_size=20, color=KUNING).next_to(ax.c2p(11, 0.9), UP, buff=0.05))
        bentuk = Text("bentuk kurva: ilustrasi", font_size=16, color=MUTED).next_to(ax, DOWN, buff=0.05).align_to(ax, RIGHT)
        grafik = VGroup(ax, kurva, puncak, cabut, bentuk)
        pendapat = kartu_tag("PENDAPAT", "Henry Whitehead (pendeta setempat):\npencabutan mungkin mencegah gelombang kedua",
                             KUNING, w, 26).next_to(f3, DOWN, buff=0.35)

        t_bayi = Text("Kasus pertama (temuan Whitehead)", font_size=30, color=TXT).next_to(t, DOWN, buff=0.5)
        rumah = VGroup(Square(1.4, color=TXT, stroke_width=3),
                       Text("40 Broad Street\nbayi, kasus pertama", font_size=20, color=TXT, line_spacing=0.8))
        rumah[1].next_to(rumah[0], DOWN, buff=0.15)
        lubang = VGroup(Circle(radius=0.6, color=MERAH, fill_opacity=0.3),
                        Text("lubang kotoran", font_size=20, color=MERAH))
        lubang[1].next_to(lubang[0], DOWN, buff=0.15)
        sumur = VGroup(pompa(BIRU, 1.6), Text("sumur pompa", font_size=20, color=BIRU))
        sumur[1].next_to(sumur[0], DOWN, buff=0.15)
        skema = VGroup(rumah, lubang, sumur).arrange(RIGHT, buff=2.0, aligned_edge=DOWN).next_to(t_bayi, DOWN, buff=0.7)
        p_a = Arrow(rumah[0].get_right(), lubang[0].get_left(), buff=0.1, color=MERAH)
        l_a = Text("air cucian popok", font_size=20, color=MERAH).next_to(p_a, UP, buff=0.1)
        p_b = DashedVMobject(Arrow(lubang[0].get_right(), sumur[0].get_left(), buff=0.1, color=MERAH))
        l_b = Text("tidak jauh dari sumur", font_size=20, color=MERAH).next_to(p_b, UP, buff=0.1)

        pompa_lagi = pompa(BIRU, 2.2, gagang=False).move_to(UP * 0.3)
        gagang = pompa(BIRU, 2.2)[3].move_to(pompa_lagi[1].get_left() + np.array([-0.33, 0.24, 0]))
        lagi = teks("setelah wabah reda: gagang dipasang kembali", 30, TXT).next_to(pompa_lagi, DOWN, buff=0.6)
        belum = teks("teori Snow belum diterima", 30, MUTED).next_to(lagi, DOWN, buff=0.3)

        self.ke(1)  # Kisah John Snow sering diceritakan lebih rapi daripada kenyataannya.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Mari pisahkan fakta dan legenda.
        self.main(FadeIn(tag_l, shift=RIGHT * 0.2), FadeIn(tag_f, shift=LEFT * 0.2), rt=0.8)
        self.ke(3)  # Legenda pertama: Snow menemukan pompa itu karena membuat peta.
        self.ganti(VGroup(tag_l, tag_f), FadeIn(l1), rt=0.8)
        self.ke(4)  # Faktanya, ia sudah mencurigai pompa Broad Street sejak awal wabah.
        self.efek("kartu")
        self.main(FadeIn(f1, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Petanya terbit beberapa bulan kemudian, ...
        self.main(FadeIn(f1b), rt=0.8)
        self.ke(6)  # Legenda kedua: Snow sendiri yang mencabut gagang pompa.
        self.ganti(VGroup(l1, f1, f1b), FadeIn(l2), rt=0.8)
        self.ke(7)  # Faktanya, ia meyakinkan dewan paroki setempat, ...
        self.efek("kartu")
        self.main(FadeIn(f2, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Legenda ketiga: begitu gagang dicabut, wabah langsung berhenti.
        self.ganti(VGroup(l2, f2), FadeIn(l3), rt=0.8)
        self.ke(9)  # Faktanya, menurut catatan Snow sendiri, kasus baru sudah menurun ...
        self.efek("kartu")
        self.main(FadeIn(f3, shift=UP * 0.2), rt=0.8)
        self.main(Create(ax), Create(kurva), FadeIn(bentuk), rt=1.2)
        self.main(FadeIn(puncak), FadeIn(cabut), rt=0.8)
        self.ke(10)  # Meski begitu, Henry Whitehead, ... mencegah gelombang kedua.
        self.ganti(grafik, FadeIn(pendapat), rt=0.8, suara=False)
        self.ke(11)  # Whitehead juga menemukan kasus pertamanya: seorang bayi di rumah dekat pompa.
        self.ganti(VGroup(l3, f3, pendapat), FadeIn(t_bayi), FadeIn(rumah), FadeIn(sumur), rt=1.0)
        self.ke(12)  # Air cucian popoknya dibuang ke lubang kotoran ..., tidak jauh dari sumur.
        self.main(GrowArrow(p_a), FadeIn(l_a), FadeIn(lubang), rt=1.0)
        self.main(Create(p_b), FadeIn(l_b), rt=0.8)
        self.ke(13)  # Dan satu fakta yang pahit: setelah wabah reda, gagang pompa dipasang kembali.
        self.ganti(VGroup(t_bayi, skema, p_a, l_a, p_b, l_b), FadeIn(pompa_lagi), rt=0.8)
        self.main(FadeIn(gagang, shift=DOWN * 0.2), FadeIn(lagi), rt=0.8)
        self.ke(14)  # Teori Snow belum diterima.
        self.main(FadeIn(belum), rt=0.8)
        self.selesai()


class S7Berantai(SnowVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        kp = kupu(1.6).move_to(UP * 1.2)
        efek_k = teks("“efek kupu-kupu”: hal kecil → berujung besar", 32).next_to(kp, DOWN, buff=0.5)
        chaos = teks("istilah aslinya dari matematika: teori chaos (arti lebih khusus)", 26, MUTED)
        chaos.next_to(efek_k, DOWN, buff=0.35)
        nanti = teks("→ episode lain", 24, KUNING).next_to(chaos, DOWN, buff=0.25)

        t = judul("Efek berantai")
        data = [
            ("1854", [("mencatat alamat, lalu membandingkan dengan adil", 26, TXT)]),
            ("1858", [("John Snow wafat", 26, TXT), ("teorinya masih ditolak", 22, MUTED)]),
            ("1858", [("The Great Stink — “Bau Besar” di Sungai Thames", 26, TXT)]),
            ("1858–1875", [("jaringan selokan Joseph Bazalgette", 26, TXT),
                           ("dibangun untuk mengusir udara busuk (alasan keliru)", 22, MUTED),
                           ("limbah jauh dari air minum → kolera surut", 22, HIJAU)]),
            ("1866", [("kolera terakhir di London — kawasan timur, belum tersambung selokan", 26, TXT),
                      ("William Farr menelusuri angka kematian: sumbernya air satu perusahaan", 22, MUTED),
                      ("teori air mulai diterima kalangan resmi", 22, HIJAU)]),
            ("Hari ini", [("Kemenkes melaporkan DBD sebagai laju per 100.000 penduduk", 26, TXT),
                          ("2024 (s.d. minggu ke-51): 82,33 per 100.000", 22, KUNING)]),
        ]
        x0 = -3.0
        maks = config.frame_width / 2 - 0.3 - x0
        baris, y = [], 0.0
        for thn, isi in data:
            tl = VGroup()
            for s, sz, c in isi:
                m = Text(s, font_size=sz, color=c)
                if m.width > maks:
                    m.scale_to_fit_width(maks)
                tl.add(m)
            tl.arrange(DOWN, aligned_edge=LEFT, buff=0.08).move_to([x0, y, 0], aligned_edge=UL)
            th = Text(thn, font_size=24, color=KUNING)
            th.move_to([x0 - 0.35, tl[0].get_center()[1], 0], aligned_edge=RIGHT)
            baris.append((th, tl))
            y = tl.get_bottom()[1] - 0.28
        semua = VGroup(*[VGroup(th, tl) for th, tl in baris])
        pas_layar(semua, lebar=0.95, tinggi=0.8).next_to(t, DOWN, buff=0.35)
        semua.set_x(0)
        rel = Line(semua.get_top() + UP * 0.05, semua.get_bottom(), color=MUTED, stroke_width=2)
        rel.set_x((baris[0][0].get_right()[0] + baris[0][1].get_left()[0]) / 2)
        (th1, b1), (th2, b2), (th3, b3), (th4, b4), (th5, b5), (th6, b6) = baris

        def muncul(th, m):
            return [FadeIn(th), FadeIn(m, shift=RIGHT * 0.2)]

        self.ke(1)  # Dalam bahasa sehari-hari, ... efek kupu-kupu: hal kecil yang berujung besar.
        self.main(DrawBorderThenFill(kp), FadeIn(efek_k), rt=1.5)
        self.ke(2)  # Istilah itu sebenarnya lahir dari matematika, dari teori chaos, ...
        self.main(FadeIn(chaos), rt=0.8)
        self.ke(3)  # Itu cerita untuk episode lain.
        self.main(FadeIn(nanti), rt=0.5)
        self.ke(4)  # Rantai Snow berawal dari hal sederhana: ...
        self.ganti(VGroup(kp, efek_k, chaos, nanti), Write(t), Create(rel), *muncul(th1, b1), rt=1.2)
        self.ke(5)  # Snow meninggal tahun 1858.
        self.main(*muncul(th2, b2[0]), rt=0.8)
        self.ke(6)  # Teorinya masih ditolak.
        self.main(FadeIn(b2[1]), rt=0.5)
        self.ke(7)  # Di tahun yang sama, musim panas yang terik membuat Sungai Thames berbau ...
        self.main(*muncul(th3, b3[0]), rt=0.8)
        self.ke(8)  # Peristiwa ini dikenal sebagai Bau Besar.
        self.main(Indicate(b3[0], color=KUNING, scale_factor=1.05), rt=0.8)
        self.ke(9)  # Parlemen akhirnya membiayai jaringan selokan raksasa, ...
        self.main(*muncul(th4, b4[0]), rt=0.8)
        self.ke(10)  # Ironisnya, selokan itu dibangun untuk mengusir udara busuk.
        self.main(FadeIn(b4[1]), rt=0.6)
        self.ke(11)  # Alasannya keliru, tapi ... kolera ikut surut.
        self.main(FadeIn(b4[2]), rt=0.8)
        self.ke(12)  # Tahun 1866, kolera datang lagi, untuk terakhir kalinya di London, ...
        self.main(*muncul(th5, b5[0]), rt=0.8)
        self.ke(13)  # William Farr, ... menemukan sumbernya: air dari satu perusahaan.
        self.main(FadeIn(b5[1]), rt=0.8)
        self.ke(14)  # Sejak itu, teori air mulai diterima kalangan resmi.
        self.main(FadeIn(b5[2]), rt=0.8)
        self.ke(15)  # Hari ini, cara berpikir yang sama dipakai di mana-mana.
        self.main(FadeIn(th6), rt=0.8)
        self.ke(16)  # Saat Kementerian Kesehatan melaporkan demam berdarah, ...
        self.main(FadeIn(b6[0], shift=RIGHT * 0.2), rt=0.8)
        self.ke(17)  # Untuk tahun 2024, angkanya sekitar delapan puluh dua.
        self.main(FadeIn(b6[1]), rt=0.8)
        self.selesai()


class S8Andai(SnowVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        tag = VGroup(Text("ANDAI-ANDAI", font_size=24, color=KUNING, weight=BOLD))
        tag.add(SurroundingRectangle(tag[0], color=KUNING, buff=0.12, corner_radius=0.08))
        tag.to_corner(UR, buff=0.3)
        tanya = teks("Bagaimana jika Snow tidak pernah menyelidikinya?", 36).to_edge(UP, buff=1.1)
        tak = teks("tidak bisa dipastikan", 28, MUTED).next_to(tanya, DOWN, buff=0.5)
        sekali = teks("sejarah hanya terjadi satu kali", 28, MUTED).next_to(tak, DOWN, buff=0.25)
        mungkin = teks("mungkin: kuman kolera tetap ditemukan (Robert Koch, 1883–1884)", 26, TXT)
        mungkin.next_to(sekali, DOWN, buff=0.6)
        tapi = teks("tapi: dunia bisa kehilangan contoh awal melacak penyebab penyakit dari data", 26, KUNING)
        tapi.next_to(mungkin, DOWN, buff=0.3)

        t = judul("“Bagaimana jika tidak?” = inti metode Snow")

        def dunia(nama, ket, angka, c):
            kotak = RoundedRectangle(corner_radius=0.2, width=5.6, height=3.4, color=c, stroke_width=3)
            isi = VGroup(Text(nama, font_size=30, color=c), Text(ket, font_size=22, color=MUTED),
                         Text(angka, font_size=48, color=c),
                         Text("kematian per 10.000 rumah", font_size=20, color=MUTED)).arrange(DOWN, buff=0.2)
            return VGroup(kotak, isi.move_to(kotak))

        d1 = dunia("Dunia nyata", "air tercemar (Perusahaan 1)", "315", MERAH)
        d2 = dunia("Dunia andai", "air bersih (Perusahaan 2)", "37", HIJAU)
        dd = VGroup(d1, d2).arrange(RIGHT, buff=0.8)
        pas_layar(dd, lebar=0.9, tinggi=0.5).next_to(t, DOWN, buff=0.5)
        selisih = teks("selisihnya = jawaban “bagaimana jika airnya bersih?”", 28, KUNING).next_to(dd, DOWN, buff=0.4)

        t2 = judul("Pelajaran dari John Snow")
        pel = VGroup(*[Text(s, font_size=38, color=c) for s, c in
                       [("catat dengan teliti", BIRU), ("bandingkan dengan adil", HIJAU),
                        ("jujur pada batas buktimu", KUNING)]]).arrange(DOWN, buff=0.45)
        pel.next_to(t2, DOWN, buff=0.7)
        kutip = teks("Snow sendiri mencatat: wabah sudah menurun sebelum gagang dicabut", 24, MUTED)
        kutip.next_to(pel, DOWN, buff=0.6)

        self.ke(1)  # Lalu, bagaimana jadinya kalau John Snow tidak pernah melakukan penyelidikan itu?
        self.main(FadeIn(tag), Write(tanya), rt=1.5)
        self.ke(2)  # Kita tidak bisa memastikannya.
        self.main(FadeIn(tak), rt=0.6)
        self.ke(3)  # Sejarah hanya terjadi satu kali.
        self.main(FadeIn(sekali), rt=0.6)
        self.ke(4)  # Kuman kolera mungkin tetap ditemukan, ... Robert Koch.
        self.main(FadeIn(mungkin), rt=0.8)
        self.ke(5)  # Tapi dunia bisa kehilangan salah satu contoh paling awal ...
        self.main(FadeIn(tapi), rt=0.8)
        self.ke(6)  # Menariknya, pertanyaan "bagaimana jika tidak" adalah inti metode Snow sendiri.
        self.ganti(VGroup(tag, tanya, tak, sekali, mungkin, tapi), Write(t), rt=1.0)
        self.ke(7)  # Rumah pelanggan perusahaan kedua berperan sebagai dunia andai ...
        self.main(FadeIn(d1, shift=RIGHT * 0.2), FadeIn(d2, shift=LEFT * 0.2), rt=1.2)
        self.ke(8)  # Selisih antara 315 dan 37, itulah jawabannya.
        self.main(Indicate(d1[1][2]), Indicate(d2[1][2]), FadeIn(selisih), rt=1.0)
        self.ke(9)  # Pelajarannya?
        self.ganti(VGroup(t, dd, selisih), Write(t2), rt_keluar=0.3, rt=0.6)
        self.ke(10)  # Catat dengan teliti, bandingkan dengan adil, dan jujur pada batas buktimu.
        self.main(LaggedStart(*[FadeIn(p, shift=UP * 0.2) for p in pel], lag_ratio=0.5), rt=2.0)
        self.ke(11)  # Snow sendiri yang menulis bahwa wabah sudah menurun ...
        self.main(FadeIn(kutip), rt=0.8)
        self.selesai()


class S9PetaMateri(SnowVO):
    KODE = "S9"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD", HIJAU), ("SMP", BIRU), ("SMA", KUNING), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=2.0, height=0.7 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=26, color=TXT).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.4, tinggi=0.5).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        kanan_x = float(anak.get_right()[0]) + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def kiri_rata(m, ref, buff):
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m.next_to(ref, DOWN, buff=buff).align_to(np.array([kanan_x, 0, 0]), LEFT)

        y0 = Dot().move_to([kanan_x, t.get_bottom()[1] - 0.2, 0]).set_opacity(0)
        sd = kiri_rata(Text("SD: perbandingan & pecahan", font_size=26, color=HIJAU), y0, 0.15)
        sd2 = kiri_rata(MathTex(r"\frac{1{.}263}{40{.}046} \times 10{.}000 \approx 315", font_size=36, color=TXT), sd, 0.12)
        smp = kiri_rata(Text("SMP: garis sumbu", font_size=26, color=BIRU), sd2, 0.3)
        A, B = np.array([0, 0, 0]), np.array([2.2, 0, 0])
        dA, dB = Dot(A, color=BIRU), Dot(B, color=BIRU)
        ruas = Line(A, B, color=TXT, stroke_width=2)
        sumbu = Line(np.array([1.1, -0.7, 0]), np.array([1.1, 0.9, 0]), color=KUNING, stroke_width=4)
        Pt = np.array([1.1, 0.7, 0])
        sama = VGroup(DashedLine(Pt, A, color=KUNING), DashedLine(Pt, B, color=KUNING), Dot(Pt, color=KUNING))
        l_sama = MathTex(r"PA = PB", font_size=30, color=KUNING).next_to(Pt, RIGHT, buff=0.6)
        diag = VGroup(dA, dB, ruas, sumbu, sama, l_sama)
        kiri_rata(diag, smp, 0.2)
        batas = Text("= batas antara dua pompa", font_size=22, color=KUNING).next_to(diag, RIGHT, buff=0.3)
        if batas.get_right()[0] > config.frame_width / 2 - 0.3:
            batas.next_to(diag, DOWN, buff=0.1).align_to(diag, LEFT)
        sma = kiri_rata(Text("SMA & kuliah: statistika · epidemiologi · geometri komputasi", font_size=26, color=KUNING),
                        VGroup(diag, batas), 0.35)
        daftar = VGroup(sd, sd2, smp, diag, batas, sma)
        if daftar.get_bottom()[1] < -config.frame_height / 2 + 0.3:
            daftar.shift(UP * (-config.frame_height / 2 + 0.3 - daftar.get_bottom()[1]))

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, kamu belajar perbandingan dan pecahan.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Itulah laju kematian: 315 per 10.000 rumah.
        self.main(FadeIn(sd2), rt=1.0)
        self.ke(4)  # Di SMP, kamu bertemu garis sumbu: ...
        self.main(Indicate(anak[1]), FadeIn(smp), rt=0.8)
        self.main(FadeIn(dA), FadeIn(dB), Create(ruas), rt=0.6)
        self.main(Create(sumbu), rt=0.8)
        self.ke(5)  # Setiap titik di garis itu berjarak sama ke kedua ujungnya.
        self.main(Create(sama), FadeIn(l_sama), rt=1.0)
        self.ke(6)  # Itulah batas antara dua pompa.
        self.main(FadeIn(batas), rt=0.6)
        self.ke(7)  # Di SMA dan kuliah, ide-ide ini berkembang menjadi ...
        self.main(Indicate(anak[2]), Indicate(anak[3]), FadeIn(sma), rt=1.0)
        self.selesai()


class S10Penutup(SnowVO):
    KODE = "S10"

    def construct(self):
        self.mulai()
        a = teks("John Snow tidak pernah melihat kuman kolera.", 34)
        b = teks("mencatat · menggambar · membandingkan secara adil", 30, KUNING).next_to(a, DOWN, buff=0.5)
        VGroup(a, b).move_to(ORIGIN)
        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("Kecamatan A: 50 kasus dari 20.000 penduduk", font_size=34, color=BIRU),
            Text("Kecamatan B: 30 kasus dari 6.000 penduduk", font_size=34, color=HIJAU),
            Text("Mana yang lebih berisiko?", font_size=40, color=TXT),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.4)
        pas_layar(tanya, tinggi=0.8)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Kilas Balik Matematika", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # John Snow tidak pernah melihat kuman kolera.
        self.main(FadeIn(a), rt=1.0)
        self.ke(2)  # Tapi dengan mencatat, menggambar, dan membandingkan secara adil, ...
        self.main(FadeIn(b, shift=UP * 0.2), rt=1.0)
        self.ke(3)  # Sekarang giliranmu.
        self.ganti(VGroup(a, b), FadeIn(tanya[0]), rt=0.6)
        self.ke(4)  # Di kecamatan A ada lima puluh kasus dari dua puluh ribu penduduk.
        self.main(FadeIn(tanya[1]), rt=0.8)
        self.ke(5)  # Di kecamatan B, tiga puluh kasus dari enam ribu penduduk.
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.ke(6)  # Mana yang lebih berisiko?
        self.main(FadeIn(tanya[3]), rt=0.8)
        self.ke(7)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[4]), rt=0.6)
        self.ke(8)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua episode)
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


class S11Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "snow"
    KODE = "S11"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Snow, J. (1855). On the Mode of Communication of Cholera (ed. 2). London: John Churchill.",
            "CDC (2004). 150th Anniversary of John Snow and the Pump Handle. MMWR 53(34).",
            "UCLA Fielding School of Public Health. John Snow (epi-snow.ph.ucla.edu).",
            "Michigan State University. John Snow Archive and Research Companion.",
            "McLeod, K. S. (2000). Our sense of Snow: the myth of John Snow in medical geography.\n"
            "    Social Science & Medicine.",
            "Halliday, S. (2001). Death and miasma in Victorian London: an obstinate belief. BMJ.",
            "Bynum, W. F. (2013). In retrospect: On the Mode of Communication of Cholera. Nature 495.",
            "Kementerian Kesehatan RI (2025). Surat Edaran kewaspadaan DBD (data 2024).",
            "Peta: John Snow (1854–1855), domain publik, via Wikimedia Commons.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        catatan = VGroup(
            Text("Posisi pompa & kematian pada animasi peta adalah ilustrasi, bukan data asli.", font_size=18, color=MUTED),
            Text("Narasi menggunakan suara AI · tautan lengkap di deskripsi", font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.35)
        pas_layar(isi, lebar=0.92, tinggi=0.8).next_to(t, DOWN, buff=0.3)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.12), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s snow.py Thumbnail"""

    def construct(self):
        # dua kolom tanpa tumpang tindih: peta/pompa di kiri, teks di kanan
        img = peta_asli(7.4).to_edge(LEFT, buff=0.2)
        if not isinstance(img, ImageMobject):
            img = pompa(KUNING, 4.0).move_to(LEFT * 3.6)
        tahun = Text("1854", font_size=110, color=KUNING)
        judul_ = Text("Melacak wabah\ntanpa tahu kumannya", font_size=60, color=TXT, line_spacing=0.8)
        kanan = VGroup(tahun, judul_).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.6 - (img.get_right()[0] + 0.5)
        kanan.scale_to_fit_width(min(kanan.width, lebar)).to_edge(RIGHT, buff=0.6).shift(UP * 0.4)
        merek = Text("Kilas Balik Matematika", font_size=36, color=KUNING)
        merek.scale_to_fit_width(min(merek.width, lebar)).to_corner(DR, buff=0.5)
        self.add(img, kanan, merek)
