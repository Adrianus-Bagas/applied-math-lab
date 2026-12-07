"""Kilas Balik Matematika #2 — Weton & Pawukon (T8c).

Render semua:
    ./produksi.sh episode weton "S1Hook S2Pasaran S3Prasasti S4Roda S5Pawukon S6Fakta S7Berantai S8Andai S9PetaMateri S10Penutup S11Pustaka"
Uji satu scene tanpa suara:
    MUI_SUARA=0 uv run manim -ql weton.py S4Roda
Thumbnail:
    uv run manim -qh -s weton.py Thumbnail

Utilitas baru yang bisa dipakai ulang (mis. K9 Pranata Mangsa):
    roda_siklus(nama, warna, langkah)  — roda berputar mengikuti ValueTracker `langkah`
    tabel_siklus(kolom, baris)         — tabel kombinasi dua siklus + sel_ij()
"""
from pathlib import Path

from manim import *
import numpy as np

from mui_base import *
from cabai import teks, kartu_tag, label_pojok, sumber

HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"]
HARI3 = ["Sab", "Min", "Sen", "Sel", "Rab", "Kam", "Jum"]   # roda mulai dari Sabtu
PAS5 = ["Kliwon", "Legi", "Pahing", "Pon", "Wage"]           # roda mulai dari Kliwon
UNGU = "#A78BFA"


class WetonVO(SceneVO):
    EPISODE = "weton"

    def efek(self, nama, gain=-10):
        p = Path("sfx", f"{nama}.mp3")
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=True):
        if suara:
            self.efek("whoosh", gain=-16)
        super().ganti(keluar, *masuk, rt_keluar=rt_keluar, rt=rt)


# ---------- utilitas (dapat dipakai ulang) ----------
def roda_siklus(nama, warna, langkah, r=1.5, size=22):
    """Roda siklus: item ke-k berada di puncak (ditunjuk segitiga) saat langkah = k (mod n).

    `langkah` = ValueTracker yang sama boleh dipakai beberapa roda → semuanya maju bersama.
    Roda berputar searah jarum jam ketika langkah bertambah.
    Posisi & skala disimpan di lingkaran acuan tak terlihat, jadi arrange()/move_to()/scale()
    pada grup tetap berlaku walau badan roda digambar ulang setiap frame.
    """
    n = len(nama)
    luar = r + 0.22                                  # batas gigi
    acuan = Circle(radius=luar, stroke_opacity=0, fill_opacity=0)

    def buat():
        s = langkah.get_value()
        f = acuan.width / (2 * luar)                 # faktor skala grup
        c = acuan.get_center()
        rr = r * f
        atas = int(round(s)) % n
        g = VGroup(Circle(radius=rr, color=warna, stroke_width=4).move_to(c),
                   Circle(radius=0.12 * f, color=warna, fill_opacity=1).move_to(c))
        for k, nm in enumerate(nama):
            a = PI / 2 + (k - s) * TAU / n
            arah = np.array([np.cos(a), np.sin(a), 0])
            gigi = Square(0.24 * f, color=warna, fill_color=warna, fill_opacity=0.9, stroke_width=0)
            g.add(gigi.rotate(a).move_to(c + arah * (rr + 0.1 * f)))
            g.add(Line(c, c + arah * rr * 0.3, color=warna, stroke_width=1.5, stroke_opacity=0.5))
            g.add(Text(nm, font_size=size, color=KUNING if k == atas else TXT,
                       weight=BOLD if k == atas else NORMAL).scale(f).move_to(c + arah * rr * 0.64))
        return g

    badan = always_redraw(buat)
    penunjuk = Triangle(color=KUNING, fill_opacity=1).scale(0.16).rotate(PI)
    penunjuk.move_to(UP * (r + 0.42))
    return VGroup(acuan, badan, penunjuk)


def tabel_siklus(kolom, baris, w=0.72, h=0.56, size=20, warna_k=BIRU, warna_b=KUNING):
    """Tabel len(baris) × len(kolom) untuk pasangan dua siklus. Sel diakses dengan sel_ij(g, i_kolom, j_baris)."""
    nk = len(kolom)
    sel = VGroup(*[Rectangle(width=w, height=h, stroke_color=MUTED, stroke_width=1.5)
                   for _ in range(nk * len(baris))])
    sel.arrange_in_grid(rows=len(baris), cols=nk, buff=0)
    # Label disejajarkan pada tepi atas huruf kapital (bukan next_to/kotak pembatas): huruf
    # ber-ekor seperti "g" pada "Minggu" tidak lagi menggeser label → satu baris tetap sejajar.
    tinggi_kap = Text("H", font_size=size).height
    y_atas = sel[0].get_top()[1] + 0.12 + tinggi_kap
    lk = VGroup()
    for i, k in enumerate(kolom):
        t = Text(k, font_size=size, color=warna_k)
        t.move_to([sel[i].get_center()[0], 0, 0]).shift(UP * (y_atas - t.get_top()[1]))
        lk.add(t)
    x_b = sel[0].get_left()[0] - 0.15
    lb = VGroup()
    for j, b in enumerate(baris):
        t = Text(b, font_size=size, color=warna_b)
        y_t = sel[j * nk].get_center()[1] + tinggi_kap / 2
        t.move_to([x_b - t.width / 2, 0, 0]).shift(UP * (y_t - t.get_top()[1]))
        lb.add(t)
    g = VGroup(sel, lk, lb)
    g.nk = nk
    return g


def sel_ij(g, i, j):
    return g[0][j * g.nk + i]


def isi_sel(g, i, j, s, color=KUNING, size=20):
    kotak = sel_ij(g, i, j)
    latar = Rectangle(width=kotak.width, height=kotak.height, stroke_width=0,
                      fill_color=color, fill_opacity=0.35).move_to(kotak)
    return VGroup(latar, Text(s, font_size=size, color=TXT).move_to(kotak))


def chip(s, color=TXT, size=24):
    t = Text(s, font_size=size, color=color)
    return VGroup(RoundedRectangle(corner_radius=0.12, width=t.width + 0.4, height=t.height + 0.3,
                                   color=color, stroke_width=2), t)


def deret(nama, sorot, color, size=22, w=1.15):
    """Deret nama hari berkotak; indeks di `sorot` diberi warna."""
    g = VGroup()
    for k, nm in enumerate(nama):
        c = color if k in sorot else MUTED
        kotak = Rectangle(width=w, height=0.6, stroke_color=c, stroke_width=2,
                          fill_color=c, fill_opacity=0.25 if k in sorot else 0)
        g.add(VGroup(kotak, Text(nm, font_size=size, color=TXT if k in sorot else MUTED).move_to(kotak)))
    return g.arrange(RIGHT, buff=0)


def tag_andai():
    tag = VGroup(Text("ANDAI-ANDAI", font_size=24, color=KUNING, weight=BOLD))
    tag.add(SurroundingRectangle(tag[0], color=KUNING, buff=0.12, corner_radius=0.08))
    return tag.to_corner(UR, buff=0.3)


# ---------- S1 ----------
class S1Hook(WetonVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        tgl = Text("Sabtu, 27 Februari 2027", font_size=48, color=TXT).shift(UP * 1.6)
        jawa = kartu_tag("KALENDER JAWA", "Sabtu Kliwon", KUNING, w=5.6, size=40)
        bali = kartu_tag("BALI", "Tumpek Krulut", HIJAU, w=5.6, size=40)
        VGroup(jawa, bali).arrange(RIGHT, buff=0.6).next_to(tgl, DOWN, buff=0.8)

        t = judul("Sabtu Kliwon kembali setiap 35 hari")
        garis = NumberLine(x_range=[0, 105, 35], length=10.5, color=MUTED, include_numbers=False)
        garis.shift(DOWN * 0.4)
        tanggal = ["27 Feb", "3 Apr", "8 Mei", "12 Jun"]
        titik, atas, bawah, busur = VGroup(), VGroup(), VGroup(), VGroup()
        for k in range(4):
            p = garis.n2p(35 * k)
            titik.add(Dot(p, radius=0.12, color=KUNING))
            atas.add(Text("Sabtu Kliwon", font_size=20, color=KUNING).next_to(p, DOWN, buff=0.3))
            bawah.add(Text(tanggal[k] + " 2027", font_size=18, color=MUTED).next_to(atas[-1], DOWN, buff=0.12))
            if k:
                b = ArcBetweenPoints(garis.n2p(35 * (k - 1)), p, angle=-PI / 3, color=BIRU)
                busur.add(VGroup(b, Text("+35 hari", font_size=20, color=BIRU).next_to(b, UP, buff=0.1)))
        tl = VGroup(garis, titik, atas, bawah, busur)

        tanya = Text("Kenapa 35?", font_size=60, color=KUNING)
        l7 = ValueTracker(0)
        r7 = roda_siklus(HARI3, BIRU, l7, r=1.7, size=22)
        r5 = roda_siklus(PAS5, KUNING, l7, r=1.7, size=22)
        roda = VGroup(r7, r5).arrange(RIGHT, buff=2.4).shift(DOWN * 0.3)
        prasasti = teks("jejaknya tercatat di prasasti berusia lebih dari 1.000 tahun", 26, MUTED)
        prasasti.next_to(roda, DOWN, buff=0.35)

        self.ke(1)  # Hari ini, Sabtu, 27 Februari 2027.
        self.main(Write(tgl), rt=1.5)
        self.ke(2)  # Di kalender Jawa, hari ini Sabtu Kliwon.
        self.main(FadeIn(jawa, shift=UP * 0.2), rt=0.8)
        self.ke(3)  # Di Bali, ... Tumpek Krulut.
        self.main(FadeIn(bali, shift=UP * 0.2), rt=0.8)
        self.ke(4)  # Sabtu Kliwon selalu kembali tepat 35 hari sekali.
        self.ganti(VGroup(tgl, jawa, bali), Write(t), rt=0.8)
        self.main(Create(garis), FadeIn(titik[0]), FadeIn(atas[0]), FadeIn(bawah[0]), rt=0.8)
        for k in range(1, 4):
            self.main(Create(busur[k - 1]), FadeIn(titik[k]), FadeIn(atas[k]), FadeIn(bawah[k]), rt=0.7)
        self.ke(5)  # Tidak pernah lebih cepat, tidak pernah lebih lambat.
        self.main(*[Indicate(b[1]) for b in busur], rt=1.0)
        self.ke(6)  # Kenapa 35?
        self.ganti(VGroup(t, tl), FadeIn(tanya, scale=0.8), rt=0.6)
        self.ke(7)  # Jawabannya ada pada dua roda ... prasasti ...
        self.main(tanya.animate.to_edge(UP, buff=0.6).scale(0.7), FadeIn(roda), rt=1.0)
        self.main(l7.animate.set_value(3), rt=2.0)
        self.main(FadeIn(prasasti), rt=0.8)
        self.selesai()


# ---------- S2 ----------
class S2Pasaran(WetonVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        pekan = deret(HARI, range(7), BIRU, size=22, w=1.45)
        l_pekan = Text("pekan 7 hari", font_size=24, color=BIRU)
        pasaran = deret(PASARAN, range(5), KUNING, size=22, w=1.45)
        l_pas = Text("pasaran 5 hari", font_size=24, color=KUNING)
        blok = VGroup(VGroup(l_pekan, pekan).arrange(DOWN, buff=0.2),
                      VGroup(l_pas, pasaran).arrange(DOWN, buff=0.2)).arrange(DOWN, buff=0.6)
        blok.to_edge(UP, buff=0.7)
        pasar = Text("pasaran  ←  pasar", font_size=30, color=TXT).next_to(blok, DOWN, buff=0.5)
        jejak = kartu_tag("JEJAK", "Pasar Legi Kotagede, Yogyakarta: paling ramai setiap Legi", HIJAU, w=10.5, size=26)
        jejak.next_to(pasar, DOWN, buff=0.4)
        src = sumber("Sumber: Museum Sonobudoyo")
        bali = Text("Bali: pancawara (Legi = Umanis)", font_size=22, color=MUTED).next_to(pasaran, RIGHT, buff=0.3)
        if bali.get_right()[0] > config.frame_width / 2 - 0.2:
            bali.next_to(l_pas, RIGHT, buff=0.5)

        weton = VGroup(Text("Jumat", font_size=48, color=BIRU), Text("+", font_size=48, color=TXT),
                       Text("Legi", font_size=48, color=KUNING), Text("=", font_size=48, color=TXT),
                       Text("weton", font_size=48, color=HIJAU)).arrange(RIGHT, buff=0.35).shift(DOWN * 1.2)
        lahir = teks("hari lahir seseorang = wetonnya", 30, MUTED).next_to(weton, DOWN, buff=0.4)

        self.ke(1)  # Kita semua memakai pekan tujuh hari.
        self.main(FadeIn(l_pekan), LaggedStart(*[FadeIn(k) for k in pekan], lag_ratio=0.1), rt=1.2)
        self.ke(2)  # Tapi di Jawa, ada pekan kedua ... Legi, Pahing, Pon, Wagé, Kliwon.
        self.main(FadeIn(l_pas), rt=0.5)
        self.ke(2, geser=5.0)
        self.main(LaggedStart(*[FadeIn(k, shift=DOWN * 0.1) for k in pasaran], lag_ratio=0.35), rt=3.0)
        self.ke(3)  # Namanya pasaran, dari kata pasar.
        self.main(FadeIn(pasar), rt=0.6)
        self.ke(4)  # Dulu, banyak pasar hanya ramai pada hari pasaran tertentu.
        self.main(Indicate(pasaran), rt=1.0)
        self.ke(5)  # Jejaknya masih tersisa, ... Pasar Legi Kotagede ...
        self.main(FadeIn(jejak, shift=UP * 0.2), FadeIn(src), rt=0.8)
        self.main(Indicate(pasaran[0]), rt=0.8)
        self.ke(6)  # Di Bali, ... pancawara.
        self.main(FadeIn(bali), rt=0.6)
        self.ke(7)  # Gabungan hari dan pasaran disebut weton.
        self.ganti(VGroup(pasar, jejak, src, bali),
                   pekan[4][0].animate.set_fill(BIRU, 0.8), pasaran[0][0].animate.set_fill(KUNING, 0.8),
                   pekan[:4].animate.set_opacity(0.3), pekan[5:].animate.set_opacity(0.3),
                   pasaran[1:].animate.set_opacity(0.3), rt=0.8)
        self.main(FadeIn(weton, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Hari lahir seseorang, misalnya Jumat Legi, adalah wetonnya.
        self.main(FadeIn(lahir), rt=0.6)
        self.selesai()


# ---------- S3 ----------
class S3Prasasti(WetonVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        t = judul("Jejak di prasasti Jawa Kuno")
        era = Text("Kerajaan Medang  →  Majapahit", font_size=28, color=MUTED).next_to(t, DOWN, buff=0.35)
        unsur = VGroup(*[chip(s, c, 24) for s, c in [
            ("tahun Saka", TXT), ("bulan", TXT), ("fase bulan", TXT),
            ("siklus 7 hari", BIRU), ("siklus 5 hari", KUNING), ("siklus 6 hari", UNGU)]])
        unsur.arrange_in_grid(rows=2, cols=3, buff=(0.4, 0.35)).next_to(era, DOWN, buff=0.5)

        mkb = Text("Ma  Ka  Bu", font_size=80, color=KUNING).shift(UP * 0.6)
        arti = VGroup(*[Text(s, font_size=28, color=c) for s, c in [
            ("Ma = Mawulu (siklus 6 hari)", UNGU), ("Ka = Kliwon (siklus 5 hari)", KUNING),
            ("Bu = Buda = Rabu (siklus 7 hari)", BIRU)]]).arrange(DOWN, buff=0.25, aligned_edge=LEFT)
        arti.next_to(mkb, DOWN, buff=0.6)
        src1 = sumber("Contoh: hari ke-144 pawukon, wuku Matal")

        kali = Text("5 × 6 × 7 = 210 hari", font_size=48, color=TXT).to_edge(UP, buff=0.6)
        kotak = VGroup(*[Square(0.62, stroke_color=MUTED, stroke_width=1.5) for _ in range(30)])
        kotak.arrange_in_grid(rows=3, cols=10, buff=0.08).next_to(kali, DOWN, buff=0.7)
        l_wuku = Text("30 wuku × 7 hari", font_size=28, color=BIRU).next_to(kotak, DOWN, buff=0.3)
        l_awal = Text("Sinta", font_size=20, color=HIJAU).next_to(kotak[0], UP, buff=0.1)
        l_akhir = Text("Watugunung", font_size=20, color=HIJAU).next_to(kotak[29], DOWN, buff=0.1)
        pawukon = Text("= pawukon", font_size=36, color=KUNING).next_to(l_wuku, DOWN, buff=0.3)
        gal = kartu_tag("BALI HARI INI", "Galungan = Rabu Kliwon wuku Dungulan, setiap 210 hari", HIJAU, w=11.0, size=26)
        gal.to_edge(DOWN, buff=0.85)
        l_dung = Text("Dungulan", font_size=20, color=KUNING).next_to(kotak[10], LEFT, buff=0.12)
        src2 = sumber("Galungan 2027: 13 Januari & 11 Agustus")

        self.ke(1)  # Siklus ini jauh lebih tua daripada kalender Masehi di Indonesia.
        self.main(Write(t), rt=1.2)
        self.ke(2)  # Prasasti Jawa Kuno, sejak masa Kerajaan Medang ...
        self.main(FadeIn(era), rt=0.8)
        self.ke(2, geser=6.0)
        self.main(LaggedStart(*[FadeIn(u, shift=UP * 0.1) for u in unsur], lag_ratio=0.4), rt=4.0)
        self.ke(3)  # Tanggalnya sering ditulis sangat singkat, misalnya Ma Ka Bu.
        self.ganti(VGroup(t, era, unsur), Write(mkb), rt=1.0)
        self.ke(4)  # Artinya: hari Mawulu ..., Kliwon, dan Buda, atau hari Rabu.
        self.main(LaggedStart(*[FadeIn(a, shift=RIGHT * 0.2) for a in arti], lag_ratio=0.7), FadeIn(src1), rt=3.5)
        self.ke(5)  # Gabungan siklus 5, 6, 7 hari baru berulang setelah 210 hari.
        self.ganti(VGroup(mkb, arti, src1), Write(kali), rt=1.2)
        self.ke(6)  # 210 hari itu dibagi menjadi 30 pekan bernama wuku, dari Sinta sampai Watugunung.
        self.main(LaggedStart(*[FadeIn(k) for k in kotak], lag_ratio=0.05), FadeIn(l_wuku), rt=2.0)
        self.main(FadeIn(l_awal), FadeIn(l_akhir), rt=0.6)
        self.ke(7)  # Seluruh putarannya disebut pawukon.
        self.main(FadeIn(pawukon), rt=0.6)
        self.ke(8)  # Hari ini, pawukon paling hidup di Bali.
        self.main(FadeOut(pawukon), rt=0.3)
        self.ke(9)  # Hari raya Galungan ... Rabu Kliwon wuku Dungulan ...
        self.main(kotak[10].animate.set_fill(KUNING, 0.7), FadeIn(l_dung), FadeIn(gal, shift=UP * 0.2),
                  FadeIn(src2), rt=1.0)
        self.selesai()


# ---------- S4 ----------
class S4Roda(WetonVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        lt = ValueTracker(0)
        r7 = roda_siklus(HARI3, BIRU, lt, r=2.0, size=22)
        r5 = roda_siklus(PAS5, KUNING, lt, r=2.0, size=22)
        roda = VGroup(r7, r5).arrange(RIGHT, buff=2.6).shift(UP * 0.2)
        l7 = Text("7 gigi = 7 hari (Sab = Sabtu)", font_size=24, color=BIRU).next_to(r7, UP, buff=0.25)
        l5 = Text("5 gigi = 5 pasaran", font_size=24, color=KUNING).next_to(r5, UP, buff=0.25)
        hitung = always_redraw(lambda: Text(f"hari ke-{int(round(lt.get_value()))}", font_size=28, color=TXT)
                               .move_to(roda.get_center() + UP * 0.3))
        tanya = Text("Kapan Sabtu & Kliwon bertemu lagi?", font_size=30, color=TXT)
        tanya.to_edge(DOWN, buff=0.35)  # di bawah daftar kelipatan, tidak menimpa roda

        k7 = VGroup(*[Text(str(v), font_size=28, color=BIRU) for v in range(7, 36, 7)]).arrange(RIGHT, buff=0.35)
        k5 = VGroup(*[Text(str(v), font_size=28, color=KUNING) for v in range(5, 36, 5)]).arrange(RIGHT, buff=0.3)
        k7.next_to(r7, DOWN, buff=0.35)
        k5.next_to(r5, DOWN, buff=0.35)
        kpk = Text("KPK(7, 5) = 35", font_size=32, color=HIJAU).to_edge(DOWN, buff=0.3)

        tab = tabel_siklus(HARI, PASARAN, w=1.08, h=0.66, size=20)
        tab.to_edge(LEFT, buff=0.5).shift(DOWN * 0.2)
        kanan_x = tab.get_right()[0] + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def kanan(s, c, size=28):
            m = Text(s, font_size=size, color=c, line_spacing=0.8)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        isi = [isi_sel(tab, (5 + d) % 7, (4 + d) % 5, str(d + 1), KUNING, 18) for d in range(35)]
        k1 = kanan("35 kotak:\n7 hari × 5 pasaran", TXT)
        k2 = kanan("tidak ada yang terlewat,\ntidak ada yang dua kali", HIJAU)
        k3 = kanan("FPB(7, 5) = 1", KUNING, 34)
        k4 = kanan("7 dan 5 relatif prima", KUNING)
        k5_ = kanan("setiap weton muncul\ntepat sekali dalam 35 hari", HIJAU, 30)
        kol = VGroup(k1, k2, k3, k4, k5_).arrange(DOWN, buff=0.45, aligned_edge=LEFT)
        kol.move_to([kanan_x + kol.width / 2, tab.get_center()[1], 0])

        self.ke(1)  # Bayangkan dua roda gigi.
        self.main(FadeIn(roda), rt=1.0)
        self.ke(2)  # Roda pertama punya tujuh gigi, ...
        self.main(FadeIn(l7), Indicate(r7[2]), rt=0.8)
        self.ke(3)  # Roda kedua punya lima gigi, ...
        self.main(FadeIn(l5), Indicate(r5[2]), rt=0.8)
        self.ke(4)  # Setiap hari, keduanya maju satu gigi.
        self.add(hitung)
        for v in (1, 2, 3):
            self.main(lt.animate.set_value(v), rt=0.7)
        self.main(lt.animate.set_value(0), rt=0.6)
        self.ke(5)  # Kapan Sabtu dan Kliwon bertemu lagi?
        self.remove(hitung)
        self.main(FadeIn(tanya), rt=0.6)
        self.ke(6)  # Roda tujuh kembali ke Sabtu pada hari ke-7, 14, 21, 28, 35.
        self.main(LaggedStart(*[FadeIn(k, shift=UP * 0.2) for k in k7], lag_ratio=0.8), rt=5.5)
        self.ke(7)  # Roda lima kembali ke Kliwon setiap lima hari.
        self.main(LaggedStart(*[FadeIn(k, shift=UP * 0.2) for k in k5], lag_ratio=0.5), rt=2.5)
        self.ke(8)  # Angka pertama yang muncul di kedua daftar adalah 35.
        self.main(FadeOut(tanya), rt=0.3)
        self.add(hitung)
        self.main(lt.animate.set_value(35), rt=2.5)
        self.main(k7[-1].animate.set_color(HIJAU).scale(1.3), k5[-1].animate.set_color(HIJAU).scale(1.3), rt=0.6)
        self.ke(9)  # Inilah KPK dari tujuh dan lima.
        self.main(Write(kpk), rt=1.0)
        self.ke(10)  # Sekarang lihat tabel ini.
        self.remove(hitung)
        self.ganti(VGroup(roda, l7, l5, k7, k5, kpk), FadeIn(tab), rt=1.0)
        self.ke(11)  # Tujuh hari ke samping, lima pasaran ke bawah, 35 kotak.
        self.main(Indicate(tab[1]), rt=0.8)
        self.main(Indicate(tab[2]), FadeIn(k1), rt=0.8)
        self.ke(12)  # Setiap hari, kita isi satu kotak.
        for d in range(4):
            self.main(FadeIn(isi[d], scale=0.6), rt=0.6)
        self.ke(13)  # Hari demi hari, isinya merayap miring, ... semua kotak terisi.
        self.main(LaggedStart(*[FadeIn(isi[d], scale=0.6) for d in range(4, 35)], lag_ratio=0.25), rt=5.5)
        self.ke(14)  # Tidak ada yang terlewat, tidak ada yang terisi dua kali.
        self.main(FadeIn(k2), rt=0.8)
        self.ke(15)  # Ini terjadi karena tujuh dan lima tidak punya faktor bersama selain satu.
        self.main(FadeIn(k3), rt=0.8)
        self.ke(16)  # Dalam matematika, keduanya disebut relatif prima.
        self.main(FadeIn(k4), rt=0.8)
        self.ke(17)  # Jadi, setiap weton muncul tepat sekali dalam 35 hari.
        self.main(FadeIn(k5_), rt=0.8)
        self.selesai()


# ---------- S5 ----------
CATUR = ["Sri", "Laba", "Jaya", "Jaya", "Jaya", "Menala"]
ASTA = ["Brahma", "Kala", "Kala", "Kala", "Uma", "Sri"]
SANGA = ["Dangu", "Dangu", "Dangu", "Dangu", "Jangur", "Gigis"]


class S5Pawukon(WetonVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Pawukon: sepuluh siklus sekaligus")
        siklus = VGroup(*[chip(str(n), TXT, 30) for n in range(1, 11)]).arrange(RIGHT, buff=0.25)
        siklus.next_to(t, DOWN, buff=0.5)
        l_sik = Text("panjang siklus (hari)", font_size=22, color=MUTED).next_to(siklus, DOWN, buff=0.15)
        faktor = Text("210 = 2 × 3 × 5 × 7", font_size=44, color=TXT).next_to(l_sik, DOWN, buff=0.5)
        pas = [2, 4, 5, 6]          # indeks chip siklus 3, 5, 6, 7
        tidak = [3, 7, 8]           # siklus 4, 8, 9
        l_pas = Text("3, 5, 6, 7: berputar utuh", font_size=28, color=HIJAU)
        l_tdk = Text("4, 8, 9: tidak membagi habis 210", font_size=28, color=MERAH)
        pas_layar(VGroup(l_pas, l_tdk).arrange(RIGHT, buff=1.0), lebar=0.92).next_to(faktor, DOWN, buff=0.4)
        sisa = VGroup(*[Text(s, font_size=30, color=MERAH) for s in
                        ["210 ÷ 4 = 52 sisa 2", "210 ÷ 8 = 26 sisa 2", "210 ÷ 9 = 23 sisa 3"]])
        sisa.arrange(RIGHT, buff=0.8).next_to(VGroup(l_pas, l_tdk), DOWN, buff=0.5)
        pas_layar(sisa, lebar=0.92)

        t2 = judul("Jalan keluarnya: sisipkan hari")

        def baris(label, nama, sorot, c):
            d = deret(nama, sorot, c, size=20, w=1.25)
            lb = Text(label, font_size=22, color=c)
            return VGroup(lb, d).arrange(RIGHT, buff=0.4)

        b4 = baris("siklus 4", CATUR, [2, 3, 4], KUNING)
        b8 = baris("siklus 8", ASTA, [1, 2, 3], KUNING)
        b9 = baris("siklus 9", SANGA, [0, 1, 2, 3], UNGU)
        for b in (b4, b8, b9):
            b[1].set_x(1.0)
            b[0].next_to(b[1], LEFT, buff=0.4)
        grup = VGroup(b4, b8).arrange(DOWN, buff=0.3, aligned_edge=RIGHT)
        dung = Text("wuku Dungulan", font_size=24, color=KUNING)
        blok1 = VGroup(dung, grup).arrange(DOWN, buff=0.25).next_to(t2, DOWN, buff=0.5)
        sinta = Text("awal wuku Sinta", font_size=24, color=UNGU)
        blok2 = VGroup(sinta, b9).arrange(DOWN, buff=0.25).next_to(blok1, DOWN, buff=0.5)
        for b in (b4, b8, b9):
            b[1].align_to(b4[1], LEFT)
            b[0].next_to(b[1], LEFT, buff=0.4)
        sinta.match_x(b9[1])
        dung.match_x(b4[1])
        tiga = Text("× 3", font_size=26, color=KUNING).next_to(grup, RIGHT, buff=0.3)
        empat = Text("× 4", font_size=26, color=UNGU).next_to(b9, RIGHT, buff=0.3)
        bersama = teks("semua siklus kembali ke awal bersama-sama", 28, HIJAU).next_to(blok2, DOWN, buff=0.45)
        kabisat = kartu_tag("MIRIP", "tahun kabisat: 29 Februari menjaga kalender sejalan dengan Matahari",
                            BIRU, w=11.5, size=24).to_edge(DOWN, buff=0.3)
        src = sumber("Sumber: Reingold & Dershowitz, Calendrical Calculations")

        self.ke(1)  # Pawukon di Bali melangkah lebih jauh.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Di sana, sepuluh siklus berjalan bersamaan ...
        self.main(LaggedStart(*[FadeIn(s, shift=UP * 0.1) for s in siklus], lag_ratio=0.15), FadeIn(l_sik), rt=2.0)
        self.ke(3)  # 210 = 2 × 3 × 5 × 7.
        self.main(Write(faktor), rt=1.5)
        self.ke(4)  # Karena itu, siklus 3, 5, 6, dan 7 hari berputar utuh ...
        self.main(*[siklus[i].animate.set_color(HIJAU) for i in pas], FadeIn(l_pas), rt=1.0)
        self.ke(5)  # Tapi 4, 8, dan 9 tidak membagi habis 210.
        self.main(*[siklus[i].animate.set_color(MERAH) for i in tidak], FadeIn(l_tdk), rt=1.0)
        self.ke(6)  # Dibagi empat, sisanya dua.
        self.main(FadeIn(sisa[0]), rt=0.6)
        self.ke(7)  # Dibagi delapan, sisanya juga dua.
        self.main(FadeIn(sisa[1]), rt=0.6)
        self.ke(8)  # Dibagi sembilan, sisanya tiga.
        self.main(FadeIn(sisa[2]), rt=0.6)
        self.ke(9)  # Jalan keluarnya: sisipkan hari.
        self.ganti(VGroup(t, siklus, l_sik, faktor, l_pas, l_tdk, sisa), Write(t2), rt=0.8)
        self.ke(10)  # Pada siklus 4 dan 8 hari, dua hari disisipkan di wuku Dungulan.
        self.main(FadeIn(dung), FadeIn(b4), FadeIn(b8), FadeIn(src), rt=1.2)
        self.ke(11)  # Akibatnya, hari Jaya dan hari Kala muncul tiga kali berturut-turut.
        self.main(Indicate(b4[1][2:5]), Indicate(b8[1][1:4]), FadeIn(tiga), rt=1.2)
        self.ke(12)  # Pada siklus 9 hari, tiga hari disisipkan di awal wuku Sinta ... Dangu empat kali.
        self.main(FadeIn(sinta), FadeIn(b9), rt=1.0)
        self.main(Indicate(b9[1][0:4]), FadeIn(empat), rt=1.0)
        self.ke(13)  # Dengan begitu, semua siklus kembali ke awal ...
        self.main(FadeIn(bersama), rt=0.8)
        self.ke(14)  # Idenya mirip tahun kabisat ...
        self.main(FadeOut(src), FadeIn(kabisat, shift=UP * 0.2), rt=0.8)
        self.selesai()


# ---------- S6 ----------
class S6Fakta(WetonVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Weton dalam primbon")
        neptu = kartu_tag("TRADISI", "neptu: nilai hari + nilai pasaran\n→ memilih hari baik, menimbang kecocokan pasangan",
                          KUNING, w=11.0, size=28).next_to(t, DOWN, buff=0.5)

        def kolom(tag, isi, c):
            k = RoundedRectangle(corner_radius=0.2, width=6.0, height=2.6, color=c, stroke_width=3)
            judul_k = Text(tag, font_size=26, color=c, weight=BOLD)
            if judul_k.width > 5.2:
                judul_k.scale_to_fit_width(5.2)
            isi_t = Text(isi, font_size=26, color=TXT, line_spacing=0.8)
            if isi_t.width > 5.2:
                isi_t.scale_to_fit_width(5.2)
            VGroup(judul_k, isi_t).arrange(DOWN, buff=0.35).move_to(k)
            return VGroup(k, judul_k, isi_t)

        fakta = kolom("FAKTA", "siklus kalender:\nbisa dihitung & diperiksa siapa saja", HIJAU)
        percaya = kolom("TRADISI & KEPERCAYAAN", "makna setiap weton", KUNING)
        dua = VGroup(fakta, percaya).arrange(RIGHT, buff=0.6).next_to(neptu, DOWN, buff=0.5)
        nilai = teks("Matematika tidak bisa membuktikannya. Episode ini tidak menilainya.", 26, MUTED)
        nilai.next_to(dua, DOWN, buff=0.4)

        t2 = judul("Yang belum pasti")
        b1 = kartu_tag("PENJELASAN UMUM", "pasaran ↔ hari pasar (didukung nama-nama pasar)", BIRU, w=11.0, size=26)
        b2 = kartu_tag("BELUM DIKETAHUI", "kapan & bagaimana siklus 5 hari lahir", MUTED, w=11.0, size=26)
        b3 = kartu_tag("DUGAAN AHLI", "pancawara, siklus 6 hari & wuku = unsur asli Jawa, bukan dari India",
                       UNGU, w=11.0, size=26)
        VGroup(b1, b2, b3).arrange(DOWN, buff=0.35).next_to(t2, DOWN, buff=0.5)
        src = sumber("Sumber: Old Javanese calendar (ringkasan epigrafi)")

        self.ke(1)  # Weton juga dipakai dalam primbon.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Sebagian masyarakat menjumlahkan nilai hari dan pasaran ...
        self.main(FadeIn(neptu, shift=UP * 0.2), rt=1.0)
        self.ke(3)  # Di sini kita perlu memisahkan dua hal.
        self.main(FadeIn(fakta[0]), FadeIn(percaya[0]), rt=0.8)
        self.ke(4)  # Siklus kalendernya adalah fakta ...
        self.main(FadeIn(fakta[1:]), rt=0.8)
        self.ke(5)  # Makna yang dilekatkan pada setiap weton adalah tradisi dan kepercayaan.
        self.main(FadeIn(percaya[1:]), rt=0.8)
        self.ke(6)  # Matematika tidak bisa membuktikannya, ...
        self.main(FadeIn(nilai), rt=0.8)
        self.ke(7)  # Ada juga hal yang belum pasti.
        self.ganti(VGroup(t, neptu, dua, nilai), Write(t2), rt=0.8)
        self.ke(8)  # Kaitan pasaran dengan hari pasar ...
        self.main(FadeIn(b1, shift=UP * 0.2), rt=0.8)
        self.ke(9)  # Tapi kapan dan bagaimana siklus lima hari ini lahir ...
        self.main(FadeIn(b2, shift=UP * 0.2), rt=0.8)
        self.ke(10)  # Para ahli menduga ...
        self.main(FadeIn(b3, shift=UP * 0.2), FadeIn(src), rt=0.8)
        self.selesai()


# ---------- S7 ----------
class S7Berantai(WetonVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Siklus hari: alat bantu sejarawan")
        damais = kartu_tag("1952", "L.-Ch. Damais: daftar 290 prasasti bertanggal\n→ dicocokkan dengan kalender Barat",
                           BIRU, w=11.0, size=28).next_to(t, DOWN, buff=0.5)
        src1 = sumber("Damais (1952), BEFEO 46; Nakada (1982)")

        petunjuk = Text("Menebak tanggal dari petunjuk", font_size=32, color=TXT).next_to(damais, DOWN, buff=0.5)
        hari = VGroup(*[Square(0.36, stroke_color=MUTED, stroke_width=1.5) for _ in range(30)])
        hari.arrange(RIGHT, buff=0.04).next_to(petunjuk, DOWN, buff=0.4)
        l_bln = Text("tahun + bulan → ±30 hari", font_size=24, color=BIRU).next_to(hari, DOWN, buff=0.2)
        pilih = 17
        filter_ = VGroup(*[Text(s, font_size=24, color=c) for s, c in
                           [("hari ✓", BIRU), ("pasaran ✓", KUNING), ("siklus 6 ✓", UNGU)]]).arrange(RIGHT, buff=0.6)
        filter_.next_to(l_bln, DOWN, buff=0.3)
        satu = Text("→ tinggal satu hari", font_size=28, color=HIJAU).next_to(filter_, DOWN, buff=0.25)

        t2 = judul("Petunjuk juga menangkap kesalahan")
        alur = VGroup(*[chip(s, c, 26) for s, c in [
            ("tanggal ≠ siklus", MERAH), ("angka tahun keliru?", KUNING), ("usulan perbaikan", HIJAU)]])
        panah = VGroup()
        alur.arrange(RIGHT, buff=0.9).next_to(t2, DOWN, buff=0.8)
        pas_layar(alur, lebar=0.92)
        for a, b in zip(alur[:-1], alur[1:]):
            panah.add(Arrow(a.get_right(), b.get_left(), buff=0.1, color=MUTED, stroke_width=3))
        src2 = sumber("Proudfoot, 'In search of lost time' (catatan Damais 1951–58)")

        kal = RoundedRectangle(corner_radius=0.2, width=5.0, height=3.2, color=TXT, stroke_width=3)
        isi_kal = VGroup(Text("27", font_size=80, color=TXT), Text("Februari 2027", font_size=26, color=MUTED),
                         Text("Sabtu Kliwon", font_size=30, color=KUNING)).arrange(DOWN, buff=0.15).move_to(kal)
        kalender = VGroup(kal, isi_kal)
        lapis = VGroup(*[Text(s, font_size=24, color=c) for s, c in
                         [("Masehi", TXT), ("pasaran Jawa", KUNING), ("Hijriah", HIJAU)]]).arrange(DOWN, buff=0.3)
        VGroup(kalender, lapis).arrange(RIGHT, buff=0.8).next_to(alur, DOWN, buff=0.7)
        l_kal = Text("masih tercetak di kalender kita", font_size=24, color=MUTED).next_to(kalender, DOWN, buff=0.15)

        self.ke(1)  # Siklus-siklus ini ternyata menjadi alat penting bagi sejarawan.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Pada pertengahan abad kedua puluh, seorang ahli prasasti asal Prancis ...
        self.main(FadeIn(damais, shift=UP * 0.2), FadeIn(src1), rt=1.0)
        self.ke(3)  # Caranya mirip menebak tanggal dari beberapa petunjuk.
        self.main(FadeIn(petunjuk), rt=0.6)
        self.ke(4)  # Tahun dan bulan mempersempit pencarian menjadi sekitar 30 hari.
        self.main(LaggedStart(*[FadeIn(h) for h in hari], lag_ratio=0.05), FadeIn(l_bln), rt=1.5)
        self.ke(5)  # Di rentang itu, gabungan hari, pasaran, dan siklus 6 hari hanya cocok untuk satu hari.
        self.main(FadeIn(filter_[0]), *[hari[i].animate.set_stroke(opacity=0.25) for i in range(30) if i % 7 != pilih % 7],
                  rt=0.9)
        self.main(FadeIn(filter_[1]), *[hari[i].animate.set_stroke(opacity=0.25) for i in range(30)
                                        if i % 7 == pilih % 7 and i % 5 != pilih % 5], rt=0.9)
        self.main(FadeIn(filter_[2]), hari[pilih].animate.set_fill(HIJAU, 0.8).set_stroke(HIJAU, opacity=1),
                  FadeIn(satu), rt=0.9)
        self.ke(6)  # Petunjuk ini juga bisa menangkap kesalahan.
        self.ganti(VGroup(t, damais, src1, petunjuk, hari, l_bln, filter_, satu), Write(t2), rt=0.8)
        self.ke(7)  # Kalau tanggal sebuah prasasti tidak cocok dengan siklusnya, ...
        self.main(FadeIn(alur[0]), FadeIn(src2), rt=0.6)
        self.main(GrowArrow(panah[0]), FadeIn(alur[1]), rt=0.8)
        self.main(GrowArrow(panah[1]), FadeIn(alur[2]), rt=0.8)
        self.ke(8)  # Hari ini, siklus yang sama masih tercetak di kalender kita ...
        self.main(FadeIn(kalender, shift=UP * 0.2), FadeIn(l_kal), rt=0.8)
        self.main(LaggedStart(*[FadeIn(l, shift=LEFT * 0.2) for l in lapis], lag_ratio=0.4), rt=1.2)
        self.selesai()


# ---------- S8 ----------
class S8Andai(WetonVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        tag = tag_andai()
        t = judul("Mari berandai-andai")
        a1 = Text("Andai 1: pasaran berisi 6 hari?", font_size=32, color=TXT).next_to(t, DOWN, buff=0.4)

        tab42 = tabel_siklus([str(i) for i in range(1, 8)], [str(i) for i in range(1, 7)], w=0.55, h=0.42, size=16)
        tab42.next_to(a1, DOWN, buff=0.5).to_edge(LEFT, buff=1.6)
        isi42 = [isi_sel(tab42, d % 7, d % 6, "", HIJAU) for d in range(42)]
        kanan_x = tab42.get_right()[0] + 0.7

        def kanan(s, c, ref=None, size=28):
            m = Text(s, font_size=size, color=c, line_spacing=0.8)
            maks = config.frame_width / 2 - 0.4 - kanan_x
            if m.width > maks:
                m.scale_to_fit_width(maks)
            m.move_to([kanan_x + m.width / 2, 0, 0])
            return m

        p1 = kanan("6 dan 7 relatif prima", KUNING)
        p2 = kanan("KPK = 42 hari\nsemua 42 pasangan muncul", HIJAU)
        VGroup(p1, p2).arrange(DOWN, buff=0.5, aligned_edge=LEFT).move_to(
            [kanan_x + max(p1.width, p2.width) / 2, tab42.get_center()[1], 0])

        a1b = Text("Pekan 4 hari, pasaran 6 hari?", font_size=32, color=TXT).next_to(t, DOWN, buff=0.4)
        tab24 = tabel_siklus([str(i) for i in range(1, 5)], [str(i) for i in range(1, 7)], w=0.75, h=0.48, size=18)
        tab24.next_to(a1b, DOWN, buff=0.5).to_edge(LEFT, buff=2.4)
        isi24 = [isi_sel(tab24, d % 4, d % 6, str(d + 1), KUNING, 18) for d in range(12)]
        terisi = {(d % 4, d % 6) for d in range(12)}
        kosong = VGroup(*[sel_ij(tab24, i, j).copy().set_fill(MERAH, 0.3).set_stroke(MERAH, 2)
                          for j in range(6) for i in range(4) if (i, j) not in terisi])
        kanan_x = tab24.get_right()[0] + 0.7
        q1 = kanan("4 dan 6 sama-sama habis dibagi 2", KUNING)
        q2 = kanan("bertemu lagi setelah 12 hari,\npadahal ada 24 pasangan", TXT)
        q3 = kanan("separuhnya tidak pernah muncul", MERAH)
        VGroup(q1, q2, q3).arrange(DOWN, buff=0.45, aligned_edge=LEFT)
        VGroup(q1, q2, q3).move_to([kanan_x + VGroup(q1, q2, q3).width / 2, tab24.get_center()[1], 0])

        a2 = teks("Andai 2: prasasti tanpa siklus hari?", 36).next_to(t, DOWN, buff=0.6)
        tak = teks("tidak bisa dipastikan", 28, MUTED).next_to(a2, DOWN, buff=0.4)
        mungkin = VGroup(teks("mungkin: banyak tanggal hanya bisa ditebak sampai bulannya", 28, TXT),
                         teks("dan angka tahun yang keliru lebih sulit ketahuan", 28, TXT)).arrange(DOWN, buff=0.2)
        mungkin.next_to(tak, DOWN, buff=0.5)
        sidik = teks("siklus hari = sidik jari sebuah tanggal", 40, KUNING).next_to(mungkin, DOWN, buff=0.7)

        self.ke(1)  # Sekarang, mari berandai-andai.
        self.main(FadeIn(tag), Write(t), rt=1.0)
        self.ke(2)  # Andai pertama: bagaimana kalau pasaran berisi enam hari?
        self.main(FadeIn(a1), FadeIn(tab42), rt=1.0)
        self.ke(3)  # Enam dan tujuh juga relatif prima.
        self.main(FadeIn(p1), rt=0.6)
        self.ke(4)  # Weton akan berulang setiap 42 hari, dan semua pasangan tetap muncul.
        self.main(LaggedStart(*[FadeIn(c) for c in isi42], lag_ratio=0.1), rt=3.0)
        self.main(FadeIn(p2), rt=0.6)
        self.ke(5)  # Tapi bagaimana kalau pekannya empat hari dan pasarannya enam hari?
        self.ganti(VGroup(a1, tab42, *isi42, p1, p2), FadeIn(a1b), FadeIn(tab24), rt=0.8)
        self.ke(6)  # Empat dan enam sama-sama habis dibagi dua.
        self.main(FadeIn(q1), rt=0.6)
        self.ke(7)  # Keduanya bertemu lagi setelah 12 hari, padahal ada 24 pasangan.
        self.main(LaggedStart(*[FadeIn(c, scale=0.6) for c in isi24], lag_ratio=0.3), rt=2.5)
        self.main(FadeIn(q2), rt=0.6)
        self.ke(8)  # Separuhnya tidak akan pernah muncul.
        self.main(FadeIn(kosong), FadeIn(q3), rt=0.8)
        self.ke(9)  # Andai kedua: bagaimana kalau para penulis prasasti tidak mencatat siklus hari?
        self.ganti(VGroup(a1b, tab24, *isi24, kosong, q1, q2, q3), FadeIn(a2), rt=0.8)
        self.ke(10)  # Kita tidak bisa memastikannya.
        self.main(FadeIn(tak), rt=0.6)
        self.ke(11)  # Tapi mungkin banyak tanggal hanya bisa ditebak sampai bulannya, ...
        self.main(FadeIn(mungkin[0]), rt=0.8)
        self.main(FadeIn(mungkin[1]), rt=0.8)
        self.ke(12)  # Siklus yang tampak sederhana itu ... sidik jari sebuah tanggal.
        self.main(FadeIn(sidik, scale=0.9), rt=1.0)
        self.selesai()


# ---------- S9 ----------
class S9PetaMateri(WetonVO):
    KODE = "S9"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD", HIJAU), ("Sekolah\nmenengah", BIRU), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=2.0, height=0.9 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=22, color=TXT, line_spacing=0.8).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.33, tinggi=0.5).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        kanan_x = float(anak.get_right()[0]) + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def baris(s, c, size=28):
            m = Text(s, font_size=size, color=c, line_spacing=0.8)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        sd = baris("SD: KPK(5, 7) = 35", HIJAU, 32)
        mn1 = baris("Sekolah menengah: sisa pembagian", BIRU)
        mn2 = baris("aritmetika modular: jam 10 + 5 jam = jam 3", TXT, 26)
        k1 = baris("Kuliah: Teorema Sisa Cina", MERAH)
        k2 = baris("siklus relatif prima → setiap pasangan muncul tepat sekali", TXT, 26)
        k3 = baris("dipakai mempercepat kriptografi (RSA) yang melindungi data internet", MUTED, 24)
        daftar = VGroup(sd, mn1, mn2, k1, k2, k3).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        daftar.move_to([kanan_x + daftar.width / 2, -0.2, 0])

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, kamu belajar KPK.
        self.main(Indicate(anak[0]), rt=0.6)
        self.ke(3)  # 35 adalah KPK dari 5 dan 7.
        self.main(FadeIn(sd), rt=0.8)
        self.ke(4)  # Di sekolah menengah, kamu bertemu sisa pembagian.
        self.main(Indicate(anak[1]), FadeIn(mn1), rt=0.8)
        self.ke(5)  # Bilangan yang berputar kembali seperti jarum jam ...
        self.main(FadeIn(mn2), rt=0.8)
        self.ke(6)  # Di kuliah, ... Teorema Sisa Cina.
        self.main(Indicate(anak[2]), FadeIn(k1), rt=0.8)
        self.main(FadeIn(k2), rt=0.8)
        self.ke(7)  # Ide yang sama dipakai untuk mempercepat perhitungan kriptografi ...
        self.main(FadeIn(k3), rt=0.8)
        self.selesai()


# ---------- S10 ----------
class S10Penutup(WetonVO):
    KODE = "S10"

    def construct(self):
        self.mulai()
        lt = ValueTracker(0)
        r7 = roda_siklus(HARI3, BIRU, lt, r=1.8, size=22)
        r5 = roda_siklus(PAS5, KUNING, lt, r=1.8, size=22)
        roda = VGroup(r7, r5).arrange(RIGHT, buff=2.4).shift(UP * 0.6)
        ket = teks("berputar bersama lebih dari 1.000 tahun", 30, MUTED).next_to(roda, DOWN, buff=0.4)

        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("Video ini tayang Sabtu Kliwon (27 Februari 2027).", font_size=34, color=KUNING),
            Text("Hari ke-100 setelahnya jatuh pada weton apa?", font_size=40, color=TXT),
            Text("Petunjuk: tidak perlu menghitung satu per satu.", font_size=30, color=BIRU),
            Text("Cukup lihat sisa pembagiannya.", font_size=30, color=BIRU),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.35)
        pas_layar(tanya, tinggi=0.85)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Kilas Balik Matematika", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Dua roda kecil, lima dan tujuh, sudah berputar bersama ...
        self.main(FadeIn(roda), rt=0.8)
        self.main(lt.animate.set_value(35), FadeIn(ket), rt=5.0, rate_func=linear)
        self.ke(2)  # Sekarang giliranmu.
        self.ganti(VGroup(roda, ket), FadeIn(tanya[0]), rt=0.6)
        self.ke(3)  # Video ini tayang pada hari Sabtu Kliwon.
        self.main(FadeIn(tanya[1]), rt=0.8)
        self.ke(4)  # Seratus hari setelahnya, jatuh pada weton apa?
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.ke(5)  # Petunjuknya: kamu tidak perlu menghitung satu per satu.
        self.main(FadeIn(tanya[3]), rt=0.6)
        self.ke(6)  # Cukup lihat sisa pembagiannya.
        self.main(FadeIn(tanya[4]), rt=0.6)
        self.ke(7)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[5]), rt=0.6)
        self.ke(8)  # Ingat, matematika ada di mana-mana.
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


# ---------- S11 ----------
class S11Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "weton"
    KODE = "S11"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Damais, L.-Ch. (1952). Études d'épigraphie indonésienne III: Liste des principales inscriptions\n"
            "    datées de l'Indonésie. BEFEO 46.",
            "Nakada, K. (1982). An Inventory of the Dated Inscriptions in Java. Tokyo: Toyo Bunko.",
            "Proudfoot, I. In search of lost time: Javanese and Balinese understandings of the Indic calendar.",
            "Reingold, E. M. & Dershowitz, N. Calendrical Calculations, bab 11: The Balinese Pawukon Calendar.",
            "Wikipedia: Old Javanese calendar · Javanese calendar · Pawukon calendar · Galungan.",
            "Museum Sonobudoyo (Dinas Kebudayaan DIY). Pasar di Jogja yang buka sesuai pasaran Jawa.",
            "NOW! Bali. Tumpek: Saniscara Kliwon setiap 35 hari.",
            "Lansing, J. S. (1983). The Three Worlds of Bali.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        catatan = VGroup(
            Text("Weton 27 Feb 2027 dihitung dari 17 Agustus 1945 (Jumat Legi) dan dicek silang dengan kalender Bali.",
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
    """Render gambar diam: uv run manim -qh -s weton.py Thumbnail"""

    def construct(self):
        lt = ValueTracker(0)
        r7 = roda_siklus(HARI3, BIRU, lt, r=1.8, size=24)
        r5 = roda_siklus(PAS5, KUNING, lt, r=1.8, size=24)
        roda = VGroup(r7, r5).arrange(DOWN, buff=0.5)
        roda.scale_to_fit_height(config.frame_height - 1.0).to_edge(LEFT, buff=0.8)
        angka = Text("35", font_size=150, color=KUNING)
        judul_ = Text("Kenapa weton\nberulang tiap 35 hari?", font_size=56, color=TXT, line_spacing=0.8)
        kanan = VGroup(angka, judul_).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.6 - (roda.get_right()[0] + 0.8)
        kanan.scale_to_fit_width(min(kanan.width, lebar)).to_edge(RIGHT, buff=0.7).shift(UP * 0.4)
        merek = Text("Kilas Balik Matematika", font_size=36, color=KUNING)
        merek.scale_to_fit_width(min(merek.width, lebar)).to_corner(DR, buff=0.5)
        self.add(roda, kanan, merek)
