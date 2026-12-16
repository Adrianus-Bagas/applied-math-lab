"""Kilas Balik Matematika #4 — Pranata Mangsa (T13).

Render semua:
    tools/produksi.sh episode mangsa "S1Hook S2Konteks S3Kisah S4Bayangan S5Kejutan S6Fakta S7Berantai S8Andai S9PetaMateri S10Penutup S11Pustaka"
Uji satu scene tanpa suara:
    MUI_SUARA=0 uv run manim -ql episodes/mangsa/mangsa.py S4Bayangan
Thumbnail:
    uv run manim -qh -s episodes/mangsa/mangsa.py Thumbnail

Model (T13-D03/D04): ujung bayangan tengah hari tongkat 1 m = tan(lintang − deklinasi), utara positif.
Rentang antara dua titik balik dibagi 6 bagian sama → 12 mangsa. Deklinasi: deret Fourier Spencer (1971).

Utilitas baru yang bisa dipakai ulang (tema astronomi/kalender):
    deklinasi(n), ujung_bayangan(t, lintang), model_mangsa(lintang)
    matahari(r), adegan_bayangan(dek, ...)  — tongkat + Matahari + sinar + bayangan mengikuti ValueTracker `dek`
    cincin_mangsa(r_dalam, r_luar)         — 12 mangsa sebagai cincin, panjang busur ∝ jumlah hari
    grafik_batang(nilai, nama, ...)        — batang + angka + nama miring
"""
from manim import *
import numpy as np

from mui import *

UNGU = "#A78BFA"
MANGSA = ["Kasa", "Karo", "Katelu", "Kapat", "Kalima", "Kanem",
          "Kapitu", "Kawolu", "Kasanga", "Kasadasa", "Desta", "Sadha"]
RESMI = [41, 23, 24, 25, 27, 43, 43, 26, 25, 24, 23, 41]
LINTANG = -7.57          # Surakarta
N0 = 173                 # 22 Juni 2027 = hari ke-173
H = 2.5                  # tinggi tongkat 1 m di layar (satuan Manim)


class MangsaVO(SceneVO):
    EPISODE = "mangsa"


# ---------- model ----------
def deklinasi(n):
    """Deklinasi Matahari (derajat) pada hari ke-n tahun itu (Spencer 1971)."""
    g = 2 * np.pi / 365 * (n - 1)
    return np.degrees(0.006918 - 0.399912 * np.cos(g) + 0.070257 * np.sin(g) - 0.006758 * np.cos(2 * g)
                      + 0.000907 * np.sin(2 * g) - 0.002697 * np.cos(3 * g) + 0.00148 * np.sin(3 * g))


def ujung_bayangan(t, lintang=LINTANG):
    """Posisi ujung bayangan tongkat 1 m (meter, utara +) pada hari ke-t sejak 22 Juni."""
    return np.tan(np.radians(lintang - deklinasi(N0 + t)))


def model_mangsa(lintang=LINTANG, langkah=0.01):
    """→ (panjang 12 mangsa, 13 batas waktu sejak 22 Juni, 7 tingkat bayangan)."""
    t = np.arange(-20, 400, langkah)
    s = ujung_bayangan(t, lintang)
    jendela = (t > -20) & (t < 20)
    i0 = int(np.argmin(np.where(jendela, s, np.inf)))
    i1 = i0 + int(round(365.2422 / langkah))
    seq, ts = s[i0:i1 + 1], t[i0:i1 + 1]
    lo, hi = seq.min(), seq.max()
    tingkat = [lo + (hi - lo) * k / 6 for k in range(7)]
    jm = int(np.argmax(seq))
    batas, j = [ts[0]], 0
    for k in range(1, 6):
        while seq[j] < tingkat[k]:
            j += 1
        batas.append(ts[j])
    batas.append(ts[jm])
    j = jm
    for k in range(5, 0, -1):
        while seq[j] > tingkat[k]:
            j += 1
        batas.append(ts[j])
    batas.append(ts[-1])
    panjang = [batas[i + 1] - batas[i] for i in range(12)]
    return panjang, batas, tingkat


MODEL, BATAS, TINGKAT = model_mangsa()
MODEL_KH = model_mangsa(0.0)[0]
GALAT = float(np.mean(np.abs(np.array(MODEL) - np.array(RESMI))))          # ≈ 2,9 hari
GALAT_RATA = float(np.mean(np.abs(365 / 12 - np.array(RESMI))))            # ≈ 7,7 hari


# ---------- utilitas gambar ----------
def warna_musim(frac):
    """0 = 22 Juni (kemarau, kuning) → 0,5 = 22 Desember (hujan, biru)."""
    return interpolate_color(ManimColor(KUNING), ManimColor(BIRU), (1 - np.cos(TAU * frac)) / 2)


def matahari(r=0.28):
    inti = Circle(radius=r, color=KUNING, fill_opacity=1, stroke_width=0)
    jari = VGroup(*[Line(UP * r * 1.35, UP * r * 1.75, color=KUNING, stroke_width=3).rotate(a, about_point=ORIGIN)
                    for a in np.arange(0, TAU, TAU / 8)])
    return VGroup(jari, inti)


def adegan_bayangan(dek, lintang=LINTANG, dasar=(-3.2, -2.0, 0), h=H, r_mh=1.7, lebar=5.2, arah=True):
    """Tongkat tegak di `dasar`; Matahari, sinar & bayangan digambar ulang mengikuti ValueTracker `dek` (derajat).
    Utara = kanan. Jangan geser/skala grup setelah dibuat (posisi dihitung dari `dasar`)."""
    dasar = np.array(dasar, dtype=float)
    puncak = dasar + UP * h

    def z():
        return np.radians(dek.get_value() - lintang)          # sudut Matahari dari zenit, utara +

    def ujung():
        return dasar + RIGHT * (h * np.tan(np.radians(lintang - dek.get_value())) + 1e-4)

    def pos_mh():
        return puncak + r_mh * np.array([np.sin(z()), np.cos(z()), 0])

    tanah = Line(dasar + LEFT * lebar / 2, dasar + RIGHT * lebar / 2, color=MUTED, stroke_width=3)
    tongkat = Line(dasar, puncak, color=TXT, stroke_width=7)
    bay = always_redraw(lambda: Line(dasar, ujung(), color=BIRU, stroke_width=9))
    sinar = always_redraw(lambda: DashedLine(pos_mh(), ujung(), color=KUNING, stroke_width=2, dash_length=0.12))
    mh = always_redraw(lambda: matahari().move_to(pos_mh()))
    g = VGroup(tanah, bay, tongkat, sinar, mh)
    if arah:
        g.add(Text("S", font_size=22, color=MUTED).next_to(tanah.get_left(), DOWN, buff=0.15),
              Text("U", font_size=22, color=MUTED).next_to(tanah.get_right(), DOWN, buff=0.15))
    g.dasar, g.puncak, g.ujung, g.h = dasar, puncak, ujung, h
    g.titik = lambda d: dasar + RIGHT * h * np.tan(np.radians(lintang - d))
    return g


def cincin_mangsa(r_dalam=1.4, r_luar=2.1, size=18, panjang=RESMI):
    """12 sektor searah jarum jam dari puncak (22 Juni); warna kemarau → hujan."""
    sektor, label = VGroup(), VGroup()
    kum = 0
    for nm, d in zip(MANGSA, panjang):
        sudut = d / 365 * TAU
        awal = PI / 2 - kum / 365 * TAU - sudut
        tengah = (kum + d / 2) / 365
        s = AnnularSector(inner_radius=r_dalam, outer_radius=r_luar, angle=sudut, start_angle=awal,
                          fill_color=warna_musim(tengah), fill_opacity=0.75, stroke_color=BG, stroke_width=3)
        a = awal + sudut / 2
        lab = Text(nm, font_size=size, color=TXT).move_to((r_luar + 0.55) * np.array([np.cos(a), np.sin(a), 0]))
        sektor.add(s)
        label.add(lab)
        kum += d
    return VGroup(sektor, label)


def grafik_batang(nilai, nama, skala=0.075, w=0.62, buff=0.18, size=18, color=BIRU):
    """→ VGroup(batang, angka, nama). Batang bertumpu di y = 0 grup."""
    batang = VGroup(*[Rectangle(width=w, height=v * skala, stroke_color=color, stroke_width=2,
                                fill_color=color, fill_opacity=0.5) for v in nilai])
    batang.arrange(RIGHT, buff=buff, aligned_edge=DOWN)
    angka = VGroup(*[Text(str(v), font_size=size, color=TXT).next_to(b, UP, buff=0.08)
                     for v, b in zip(nilai, batang)])
    lab = VGroup()
    for n, b in zip(nama, batang):
        t = Text(n, font_size=size - 2, color=MUTED).rotate(PI / 4)
        t.move_to(b.get_bottom() + DOWN * 0.15, aligned_edge=UR)
        lab.add(t)
    return VGroup(batang, angka, lab)


def desa(nama, c=MUTED):
    atap = Triangle(color=c, fill_opacity=0.6, stroke_width=2).stretch_to_fit_width(1.0).stretch_to_fit_height(0.5)
    badan = Square(0.75, color=c, fill_opacity=0.25, stroke_width=2)
    rumah = VGroup(atap, badan).arrange(DOWN, buff=0)
    return VGroup(rumah, Text(nama, font_size=20, color=TXT).next_to(rumah, DOWN, buff=0.15))


def kanan(mob, x0=0.5, kanan_buff=0.4):
    """Perkecil agar muat di kolom kanan (x0 … tepi kanan)."""
    maks = config.frame_width / 2 - kanan_buff - x0
    if mob.width > maks:
        mob.scale_to_fit_width(maks)
    return mob


def r1(x):
    return f"{x:.1f}".replace(".", ",")


# ---------- S1 ----------
class S1Hook(MangsaVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        tgl = Text("Sabtu, 24 April 2027", font_size=50, color=TXT).shift(UP * 1.2)
        kartu = kartu_tag("PRANATA MANGSA", "mangsa Desta · hari ke-6", KUNING, w=7.0, size=40)
        kartu.next_to(tgl, DOWN, buff=0.7)

        t = judul("12 mangsa dalam setahun")
        g = grafik_batang(RESMI, MANGSA, skala=0.085, w=0.68)
        g.move_to(DOWN * 0.6)
        batang, angka, lab = g
        pendek = VGroup(batang[1], batang[10])
        panjang = VGroup(batang[5], batang[6])
        rata = DashedLine(batang[0].get_corner(DL) + UP * 30.4 * 0.085 + LEFT * 0.2,
                          batang[-1].get_corner(DR) + UP * 30.4 * 0.085 + RIGHT * 0.2, color=MERAH)
        tanya = Text("Kenapa tidak dibagi rata (±30 hari)?", font_size=30, color=MERAH).next_to(t, DOWN, buff=0.25)

        dek = ValueTracker(15)
        adegan = adegan_bayangan(dek, dasar=(0, -2.3, 0), lebar=6.0, arah=False)
        ket = Text("sebatang tongkat & bayangannya di tengah hari", font_size=30, color=MUTED).to_edge(UP, buff=0.8)

        self.ke(1)  # Hari ini, Sabtu, 24 April 2027.
        self.main(Write(tgl), rt=1.5)
        self.ke(2)  # ... hari keenam mangsa Desta.
        self.main(FadeIn(kartu, shift=UP * 0.2), rt=0.8)
        self.ke(3)  # Kalender ini membagi setahun menjadi dua belas mangsa.
        self.ganti(VGroup(tgl, kartu), Write(t), LaggedStart(*[GrowFromEdge(b, DOWN) for b in batang], lag_ratio=0.08),
                   FadeIn(lab), rt=2.2)
        self.ke(4)  # Tapi panjangnya aneh.
        self.main(LaggedStart(*[FadeIn(a) for a in angka], lag_ratio=0.06), rt=1.0)
        self.ke(5)  # Ada yang hanya 23 hari, ada yang 43 hari.
        self.main(pendek.animate.set_fill(MERAH, 0.7), rt=0.6)
        self.main(panjang.animate.set_fill(KUNING, 0.7), rt=0.6)
        self.ke(6)  # Kenapa tidak dibagi rata saja?
        self.main(Create(rata), FadeIn(tanya), rt=1.0)
        self.ke(7)  # ... sebatang tongkat, dan bayangannya di tengah hari.
        self.ganti(VGroup(t, g, rata, tanya), FadeIn(adegan), FadeIn(ket), rt=1.0)
        self.main(dek.animate.set_value(-15), rt=3.0, rate_func=there_and_back)
        self.selesai()


# ---------- S2 ----------
class S2Konteks(MangsaVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        t = judul("Bagi petani: musim, bukan tanggal")
        kerja = VGroup(chip("membakar jerami", KUNING), chip("mengolah tanah", UNGU),
                       chip("menanam padi", HIJAU)).arrange(RIGHT, buff=0.4).next_to(t, DOWN, buff=1.0)
        ikon = VGroup(matahari(0.35), hujan_ikon(0.9), bibit_ikon(1.6)).arrange(RIGHT, buff=2.2).next_to(kerja, DOWN, buff=0.9)

        t2 = judul("Kalender bulan vs Matahari")
        L = 9.0
        b_mh = Rectangle(width=L, height=0.55, fill_color=KUNING, fill_opacity=0.5, stroke_color=KUNING)
        b_bl = Rectangle(width=L * 354.37 / 365.24, height=0.55, fill_color=BIRU, fill_opacity=0.5, stroke_color=BIRU)
        VGroup(b_mh, b_bl).arrange(DOWN, buff=0.75, aligned_edge=LEFT).shift(UP * 0.5 + RIGHT * 0.8)
        l_mh = Text("Matahari: 365 hari", font_size=24, color=KUNING).next_to(b_mh, UP, buff=0.1, aligned_edge=LEFT)
        l_bl = Text("bulan: 354 hari", font_size=24, color=BIRU).next_to(b_bl, UP, buff=0.1, aligned_edge=LEFT)
        sel = Brace(Line(b_bl.get_right(), b_mh.get_corner(DR) * np.array([1, 0, 0]) + b_bl.get_right() * np.array([0, 1, 0])),
                    DOWN, color=MERAH)
        l_sel = Text("±11 hari / tahun", font_size=24, color=MERAH).next_to(sel, DOWN, buff=0.1)
        pita = NumberLine(x_range=[0, 365, 365], length=L, color=MUTED, include_numbers=False).shift(DOWN * 1.9 + RIGHT * 0.8)
        l_pita = Text("awal tahun bulan", font_size=20, color=BIRU).next_to(pita, LEFT, buff=0.25)
        penanda = Triangle(color=BIRU, fill_opacity=1).scale(0.15).rotate(PI).next_to(pita.n2p(330), UP, buff=0.02)
        geser = [penanda.copy().next_to(pita.n2p(330 - 11 * k), UP, buff=0.02) for k in range(1, 5)]
        ikut = VGroup(Text("Petani butuh kalender yang mengikuti", font_size=30, color=TXT),
                      matahari(0.3)).arrange(RIGHT, buff=0.3).to_edge(DOWN, buff=0.4)

        t3 = Text("Pranata mangsa", font_size=60, color=KUNING).shift(UP * 0.4)
        arti = Text("pranata = aturan · mangsa = musim", font_size=32, color=MUTED).next_to(t3, DOWN, buff=0.4)
        cincin = cincin_mangsa().shift(LEFT * 3.3 + DOWN * 0.2)
        sektor, nama = cincin
        l_kh = Text("22 Juni", font_size=18, color=MUTED).next_to(cincin, UP, buff=0.05)
        x0 = 1.0
        k8 = Text("tanda alam + pekerjaan", font_size=30, color=TXT)
        k9 = kartu_tag("KASA", "membakar sisa jerami", KUNING, w=5.6, size=28)
        k10 = kartu_tag("KAPITU", "hujan lebat · padi mulai ditanam", BIRU, w=5.6, size=28)
        kolom = VGroup(k8, k9, k10).arrange(DOWN, buff=0.5, aligned_edge=LEFT)
        kanan(kolom, x0=x0)
        kolom.move_to([x0 + kolom.width / 2, 0, 0])
        src = sumber("Sumber: Sobirin; skripsi UIN Walisongo (Suruh)")

        self.ke(1)  # Bagi petani, yang paling penting bukan tanggal, tapi musim.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Kapan membakar jerami, kapan mengolah tanah, kapan menanam padi.
        self.main(LaggedStart(*[FadeIn(k, shift=UP * 0.2) for k in kerja], lag_ratio=0.4), rt=1.5)
        self.main(FadeIn(ikon), rt=0.6)
        self.ke(3)  # Masalahnya, kalender bulan ... 354 hari.
        self.ganti(VGroup(t, kerja, ikon), Write(t2), FadeIn(b_mh), FadeIn(l_mh), rt=1.0)
        self.main(GrowFromEdge(b_bl, LEFT), FadeIn(l_bl), rt=1.0)
        self.ke(4)  # Setiap tahun, kalender itu maju sekitar sebelas hari terhadap musim.
        self.main(GrowFromCenter(sel), FadeIn(l_sel), rt=0.8)
        self.main(Create(pita), FadeIn(l_pita), FadeIn(penanda), rt=0.8)
        self.main(Transform(penanda, geser[0]), rt=0.5)
        self.main(Transform(penanda, geser[1]), rt=0.5)
        self.main(Transform(penanda, geser[2]), rt=0.5)
        self.ke(5)  # Petani butuh kalender yang mengikuti Matahari.
        self.main(FadeIn(ikut, shift=UP * 0.2), rt=0.8)
        self.ke(6)  # Itulah pranata mangsa, artinya aturan musim.
        self.ganti(VGroup(t2, b_mh, b_bl, l_mh, l_bl, sel, l_sel, pita, l_pita, penanda, ikut),
                   FadeIn(t3, scale=0.9), rt=0.8)
        self.main(FadeIn(arti), rt=0.6)
        self.ke(7)  # Dua belas mangsanya dinamai ... Desta dan Sadha.
        self.ganti(VGroup(t3, arti), FadeIn(sektor), FadeIn(l_kh), rt=1.2)
        self.main(LaggedStart(*[FadeIn(n) for n in nama], lag_ratio=0.25), rt=4.5)
        self.ke(8)  # Setiap mangsa punya tanda alam dan pekerjaannya sendiri.
        self.main(FadeIn(k8), rt=0.8)
        self.ke(9)  # Di Kasa, petani membakar sisa jerami.
        self.main(Indicate(sektor[0], color=KUNING), FadeIn(k9, shift=UP * 0.2), rt=1.0)
        self.ke(10)  # Di Kapitu, hujan lebat datang, dan padi mulai ditanam.
        self.main(Indicate(sektor[6], color=BIRU), FadeIn(k10, shift=UP * 0.2), FadeIn(src), rt=1.0)
        self.selesai()


# ---------- S3 ----------
class S3Kisah(MangsaVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        t = judul("Diwariskan dari mulut ke mulut")
        desa3 = VGroup(desa("desa A"), desa("desa B"), desa("desa C")).arrange(RIGHT, buff=2.0).shift(DOWN * 0.2)
        beda = VGroup(*[Text("≠?", font_size=34, color=KUNING).move_to((desa3[i].get_center() + desa3[i + 1].get_center()) / 2)
                        for i in range(2)])

        garis = NumberLine(x_range=[1810, 1870, 10], length=11.0, color=MUTED, include_numbers=False).shift(UP * 1.6)
        th = VGroup(*[Text(str(y), font_size=20, color=MUTED).next_to(garis.n2p(y), UP, buff=0.15) for y in (1820, 1855)])
        d1820 = Dot(garis.n2p(1820), color=BIRU, radius=0.12)
        d1855 = Dot(garis.n2p(1855), color=KUNING, radius=0.12)
        c1820 = kartu_tag("1820 · CATATAN JOHN CRAWFURD", "12 mangsa · total 360 hari", BIRU, w=11.0, size=28)
        c1855 = kartu_tag("22 JUNI 1855 · KASUNANAN SURAKARTA", "Pakubuwana VII membakukan\n& mengaitkan dengan kalender Masehi",
                          KUNING, w=11.0, size=28)
        kasa = chip("Kasa mulai setiap 22 Juni", KUNING, 26)
        kab = chip("365 hari · tahun kabisat: Kawolu 26 → 27 hari", HIJAU, 26)
        kolom = VGroup(c1820, c1855, VGroup(kasa, kab).arrange(RIGHT, buff=0.3)).arrange(DOWN, buff=0.35)
        pas_layar(kolom, lebar=0.9, tinggi=0.55).next_to(garis, DOWN, buff=0.4)
        src = sumber("Sumber: Metahumaniora (Unpad); Sobirin; Gislén & Eade 2019")

        tanya = Text("Sebelum ada kalender tercetak?", font_size=40, color=TXT).to_edge(UP, buff=0.8)
        dek = ValueTracker(23.44)
        adegan = adegan_bayangan(dek, dasar=(-2.0, -2.4, 0), lebar=6.0)
        cara = VGroup(chip("tongkat tegak", TXT), chip("telapak kaki (pecak)", MUTED)).arrange(DOWN, buff=0.35)
        cara.move_to([3.6, -0.6, 0])
        src2 = sumber("Sumber: Gislén & Eade 2019; skripsi UIN Walisongo")

        self.ke(1)  # Pengetahuan ini diwariskan dari mulut ke mulut ...
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.2) for d in desa3], lag_ratio=0.3), rt=1.6)
        self.main(FadeIn(beda), rt=0.6)
        self.ke(2)  # Pada tahun 1820, seorang pejabat Inggris mencatat ... 360 hari.
        self.ganti(VGroup(t, desa3, beda), Create(garis), FadeIn(th), rt=1.0)
        self.main(FadeIn(d1820, scale=2), FadeIn(c1820, shift=UP * 0.2), rt=1.0)
        self.ke(3)  # Lalu, pada 22 Juni 1855, Kasunanan Surakarta ...
        self.main(FadeIn(d1855, scale=2), FadeIn(c1855, shift=UP * 0.2), rt=1.0)
        self.ke(4)  # Mangsa Kasa dimulai setiap 22 Juni.
        self.main(FadeIn(kasa, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Panjang setahun menjadi 365 hari ... Kawolu.
        self.main(FadeIn(kab, shift=UP * 0.2), FadeIn(src), rt=0.8)
        self.ke(6)  # Tapi bagaimana menentukan musim sebelum ada kalender tercetak?
        self.ganti(VGroup(garis, th, d1820, d1855, kolom, src), FadeIn(tanya), rt=0.8)
        self.ke(7)  # Salah satu caranya: amati bayangan di tengah hari.
        self.main(FadeIn(adegan), rt=1.0)
        self.main(dek.animate.set_value(-23.44), rt=2.0)
        self.ke(8)  # Ada yang memakai tongkat tegak, ada yang ... telapak kaki.
        self.main(FadeIn(cara[0], shift=LEFT * 0.2), rt=0.6)
        self.main(FadeIn(cara[1], shift=LEFT * 0.2), FadeIn(src2), rt=0.6)
        self.selesai()


# ---------- S4 ----------
class S4Bayangan(MangsaVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        t = judul("Mari kita hitung")
        dek = ValueTracker(10)
        a = adegan_bayangan(dek, dasar=(-3.4, -2.2, 0), lebar=5.6)
        l_tg = Text("1 m", font_size=22, color=TXT).next_to(a.puncak + DOWN * H / 2, LEFT, buff=0.15)
        l_lok = Text("Surakarta ≈ 7,5° LS", font_size=24, color=MUTED).to_corner(UL, buff=0.4).shift(DOWN * 0.8)

        segitiga = always_redraw(lambda: Polygon(a.dasar, a.puncak, a.ujung(), stroke_width=0,
                                                 fill_color=BIRU, fill_opacity=0.25))
        siku = Square(0.22, color=TXT, stroke_width=2).move_to(a.dasar + UP * 0.11 + LEFT * 0.11)
        sudut = always_redraw(lambda: Angle(Line(a.puncak, a.dasar), Line(a.puncak, a.ujung()), radius=0.6,
                                            other_angle=a.ujung()[0] > a.dasar[0], color=KUNING))
        l_sudut = always_redraw(lambda: MathTex(r"\theta", color=KUNING, font_size=34)
                                .move_to(a.puncak + DOWN * 0.95 + RIGHT * (0.28 if a.ujung()[0] > a.dasar[0] else -0.28)))

        x0 = 0.4
        rumus = MathTex(r"\text{bayangan} = h \times \tan\theta", font_size=42, color=TXT)
        dua = VGroup(Text("θ bergantung pada:", font_size=26, color=TXT),
                     Text("• letak kita dari khatulistiwa", font_size=24, color=MUTED),
                     Text("• letak Matahari (utara–selatan)", font_size=24, color=MUTED)).arrange(DOWN, buff=0.15, aligned_edge=LEFT)
        jun = kartu_tag("22 JUNI", "Matahari jauh di utara\nbayangan ≈ 60 cm ke selatan", KUNING, w=6.0, size=26)
        des = kartu_tag("22 DESEMBER", "Matahari di selatan\nbayangan ≈ 28 cm ke utara", BIRU, w=6.0, size=26)
        kolom = VGroup(rumus, dua, jun, des).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        kanan(kolom, x0=x0)
        kolom.move_to([x0 + kolom.width / 2, -0.3, 0])
        terpanjang = Text("terpanjang dalam setahun", font_size=20, color=KUNING)

        p_jun, p_des = a.titik(23.44), a.titik(-23.44)
        d_jun = Dot(p_jun, color=KUNING, radius=0.1)
        d_des = Dot(p_des, color=BIRU, radius=0.1)
        terpanjang.next_to(d_jun, UP, buff=0.25).shift(LEFT * 0.3)
        ticks = VGroup(*[Line(UP * 0.18, DOWN * 0.18, color=TXT, stroke_width=3).move_to(p_jun + (p_des - p_jun) * k / 6)
                         for k in range(7)])
        l6 = Text("6 bagian sama panjang (≈ 15 cm)", font_size=22, color=TXT).next_to(ticks, DOWN, buff=0.55)
        bolak = Text("berangkat 6 + kembali 6", font_size=34, color=TXT).move_to([x0 + 3.0, 0.4, 0])
        dua_belas = Text("= 12 mangsa", font_size=56, color=KUNING).next_to(bolak, DOWN, buff=0.5)

        self.ke(1)  # Mari kita hitung.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Tancapkan tongkat setinggi satu meter di Surakarta ...
        self.main(FadeIn(a), FadeIn(l_tg), FadeIn(l_lok), rt=1.2)
        self.ke(3)  # Tongkat, bayangannya, dan sinar Matahari membentuk segitiga siku-siku.
        self.main(FadeIn(segitiga), Create(siku), rt=1.0)
        self.ke(4)  # Di tengah hari, panjang bayangan = tinggi × tangen sudut ...
        self.main(Create(sudut), FadeIn(l_sudut), rt=0.8)
        self.main(Write(rumus), rt=1.2)
        self.ke(5)  # Sudut itu bergantung pada dua hal ...
        self.main(FadeIn(dua[0]), rt=0.5)
        self.main(FadeIn(dua[1]), rt=0.5)
        self.main(FadeIn(dua[2]), rt=0.5)
        self.main(dek.animate.set_value(-20), rt=2.0)
        self.main(dek.animate.set_value(0), rt=1.5)
        self.ke(6)  # Pada 22 Juni, Matahari berada jauh di utara.
        self.main(dek.animate.set_value(23.44), rt=1.5)
        self.ke(7)  # Bayangan jatuh ke selatan, panjangnya sekitar 60 cm.
        self.main(FadeIn(jun, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Ini bayangan terpanjang dalam setahun.
        self.main(FadeIn(d_jun, scale=2), FadeIn(terpanjang), rt=0.8)
        self.ke(9)  # Pada 22 Desember, Matahari berada di selatan.
        self.main(dek.animate.set_value(-23.44), rt=2.0)
        self.ke(10)  # Bayangan berbalik ke utara, panjangnya sekitar 28 cm.
        self.main(FadeIn(des, shift=UP * 0.2), FadeIn(d_des, scale=2), rt=0.8)
        self.ke(11)  # Setengah tahun, ujung bayangan berjalan ... lalu kembali lagi.
        self.main(FadeOut(terpanjang), FadeOut(segitiga), FadeOut(sudut), FadeOut(l_sudut), FadeOut(siku), rt=0.5)
        self.main(dek.animate.set_value(23.44), rt=2.0)
        self.main(dek.animate.set_value(-23.44), rt=2.0)
        self.ke(12)  # Sekarang, bagi jarak itu menjadi enam bagian yang sama panjang.
        self.main(LaggedStart(*[Create(k) for k in ticks], lag_ratio=0.15), FadeIn(l6), rt=1.5)
        self.ke(13)  # Enam bagian saat berangkat, enam bagian saat kembali.
        self.ganti(VGroup(kolom), FadeIn(bolak), rt=0.6, rt_keluar=0.4)
        self.ke(14)  # Jadilah dua belas mangsa.
        self.main(FadeIn(dua_belas, scale=0.8), rt=0.8)
        self.selesai()


# ---------- S5 ----------
class S5Kejutan(MangsaVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Inilah kejutannya")
        jarak = chip("jarak: sama", HIJAU, 30)
        waktu = chip("waktu: tidak sama", MERAH, 30)
        VGroup(jarak, waktu).arrange(RIGHT, buff=0.6).next_to(t, DOWN, buff=0.6)

        ax = Axes(x_range=[0, 365.25, 365.25 / 2], y_range=[-0.7, 0.4, 0.1], x_length=9.6, y_length=4.4,
                  axis_config={"color": MUTED, "include_ticks": False}).shift(DOWN * 0.55 + RIGHT * 0.6)
        xl = VGroup(*[Text(s, font_size=18, color=MUTED).next_to(ax.c2p(x, -0.7), DOWN, buff=0.15)
                      for s, x in (("22 Jun", 0), ("22 Des", 182.6), ("22 Jun", 365.25))])
        yl = VGroup(Text("utara", font_size=18, color=MUTED).next_to(ax.c2p(0, 0.3), LEFT, buff=0.15),
                    Text("selatan", font_size=18, color=MUTED).next_to(ax.c2p(0, -0.6), LEFT, buff=0.15))
        nol = DashedLine(ax.c2p(0, 0), ax.c2p(365.25, 0), color=MUTED, stroke_width=1.5, dash_length=0.08)
        l_ax = Text("posisi ujung bayangan tengah hari (tongkat 1 m)", font_size=20, color=MUTED).next_to(ax, UP, buff=0.1)
        kurva = ax.plot(lambda x: float(ujung_bayangan(x)), x_range=[0, 365.25, 0.5], color=KUNING, stroke_width=4)
        t2 = judul("Matahari bergeser mengikuti kurva sinus")
        catatan = Text("dimulai 22 Juni → bentuknya ≈ −cos: gelombang sinus yang digeser ¼ tahun "
                       "(bayangan = tan, jadi hampir sinus)", font_size=20, color=MUTED).to_edge(DOWN, buff=0.2)
        pas_layar(catatan, lebar=0.94)

        def lingkar(x, c, r=0.5):
            return Ellipse(width=r * 2.4, height=r * 1.2, color=c, stroke_width=3).move_to(ax.c2p(x, float(ujung_bayangan(x))))

        datar = VGroup(lingkar(1, HIJAU), lingkar(182.6, HIJAU), lingkar(364, HIJAU))
        l_datar = Text("hampir datar", font_size=22, color=HIJAU).next_to(datar[1], DOWN, buff=0.1)
        curam = VGroup(lingkar(91, MERAH, 0.4), lingkar(274, MERAH, 0.4))
        l_curam = Text("paling curam", font_size=22, color=MERAH).next_to(curam[0], UL, buff=0.05)
        henti = Text("Matahari \"berhenti\" sebelum berbalik  ·  solstis: sol + stitium = Matahari berhenti",
                     font_size=20, color=TXT).to_edge(DOWN, buff=0.2)
        pas_layar(henti, lebar=0.94)

        lv = VGroup(*[DashedLine(ax.c2p(0, b), ax.c2p(365.25, b), color=TXT, stroke_width=1.2, dash_length=0.06)
                      for b in TINGKAT])
        vb = VGroup(*[Line(ax.c2p(x, -0.7), ax.c2p(x, 0.4), color=BIRU, stroke_width=1.5, stroke_opacity=0.7)
                      for x in BATAS[1:-1]])
        t_bagi = judul("6 bagian jarak yang sama → waktu yang berbeda")

        def pita(i, c):
            x0, x1 = BATAS[i], BATAS[i + 1]
            r = Rectangle(width=ax.c2p(x1, 0)[0] - ax.c2p(x0, 0)[0], height=ax.y_length, stroke_width=0,
                          fill_color=c, fill_opacity=0.25).move_to(ax.c2p((x0 + x1) / 2, -0.15))
            lab = Text(f"{MODEL[i]:.0f} hari", font_size=20, color=c).move_to(r.get_top() + DOWN * 0.3)
            return VGroup(r, lab)

        p_ujung = pita(0, HIJAU)
        p_tengah = pita(2, MERAH)

        t3 = judul("Model bayangan vs kalender resmi")
        baris = [["mangsa"] + MANGSA, ["model"] + [f"{m:.0f}" for m in MODEL], ["resmi"] + [str(r) for r in RESMI]]
        warna = [MUTED, KUNING, BIRU]
        tabel = VGroup(*[Text(s, font_size=20 if i else 16, color=warna[i]) for i, b in enumerate(baris) for s in b])
        tabel.arrange_in_grid(rows=3, cols=13, buff=(0.32, 0.45), col_alignments="l" + "c" * 12)
        pas_layar(tabel, lebar=0.92).next_to(t3, DOWN, buff=0.8)
        pola = Text("panjang · pendek · pendek · pendek · pendek · panjang", font_size=26, color=TXT).next_to(tabel, DOWN, buff=0.6)
        c_galat = chip(f"rata-rata selisih ≈ {r1(GALAT)} hari", HIJAU, 28)
        c_rata = chip(f"kalau dibagi rata (30,4 hari): ≈ {r1(GALAT_RATA)} hari", MERAH, 28)
        VGroup(c_galat, c_rata).arrange(DOWN, buff=0.3).next_to(pola, DOWN, buff=0.5)

        t4 = judul("Satu kebetulan yang indah")
        dek = ValueTracker(0)
        a = adegan_bayangan(dek, dasar=(-3.4, -2.4, 0), lebar=5.4)
        nol_t = Text("bayangan = 0\nMatahari tepat di atas kepala", font_size=26, color=KUNING, line_spacing=0.8)
        tgl = VGroup(kartu_tag("1 MARET", "awal mangsa Kasanga", BIRU, w=5.6, size=28),
                     kartu_tag("13 OKTOBER", "awal mangsa Kalima", HIJAU, w=5.6, size=28))
        kol = VGroup(nol_t, tgl.arrange(DOWN, buff=0.3)).arrange(DOWN, buff=0.5, aligned_edge=LEFT)
        kanan(kol, x0=0.6)
        kol.move_to([0.6 + kol.width / 2, -0.2, 0])
        batas4 = Text(f"batas ke-4 model: {TINGKAT[4]:+.2f} m ≈ 0", font_size=20, color=MUTED).to_corner(DR, buff=0.3)

        self.ke(1)  # Inilah kejutannya.
        self.main(Write(t), rt=0.8)
        self.ke(2)  # Jaraknya sama, tapi waktunya tidak.
        self.main(FadeIn(jarak, shift=UP * 0.2), rt=0.6)
        self.main(FadeIn(waktu, shift=UP * 0.2), rt=0.6)
        self.ke(3)  # Sepanjang tahun, Matahari bergeser ... kurva sinus.
        self.ganti(VGroup(t, jarak, waktu), Write(t2), Create(ax), FadeIn(xl), FadeIn(yl), FadeIn(nol), FadeIn(l_ax), rt=1.2)
        self.main(Create(kurva), rt=2.5)
        self.main(FadeIn(catatan), rt=0.6)
        self.ke(4)  # Di puncak dan lembah gelombang, kurvanya hampir datar.
        self.main(Create(datar), FadeIn(l_datar), rt=1.0)
        self.ke(5)  # Di tengah, kurvanya paling curam.
        self.main(Create(curam), FadeIn(l_curam), rt=1.0)
        self.ke(6)  # Artinya, di dekat 22 Juni dan 22 Desember, Matahari seakan berhenti ...
        self.main(FadeOut(catatan), FadeIn(henti), rt=0.8)
        self.ke(7)  # Ujung bayangan hampir tidak bergerak.
        self.main(Indicate(datar, color=HIJAU), rt=1.0)
        self.ke(8)  # Karena itu, mangsa di ujung butuh lebih dari 40 hari ...
        self.main(FadeOut(VGroup(datar, l_datar, curam, l_curam, henti)), Transform(t2, t_bagi), rt=0.6)
        self.main(LaggedStart(*[Create(l) for l in lv], lag_ratio=0.1), rt=1.2)
        self.main(LaggedStart(*[Create(v) for v in vb], lag_ratio=0.06), rt=1.2)
        self.main(FadeIn(p_ujung), rt=0.8)
        self.ke(9)  # Di antara keduanya, bayangan bergerak cepat ... tiga minggu.
        self.main(FadeIn(p_tengah), rt=0.8)
        self.ke(10)  # Model sederhana ini memberi panjang mangsa yang berpola sama ...
        self.ganti(VGroup(t2, ax, xl, yl, nol, l_ax, kurva, lv, vb, p_ujung, p_tengah), Write(t3), FadeIn(tabel), rt=1.2)
        self.main(FadeIn(pola), rt=0.8)
        self.ke(11)  # Rata-rata selisihnya sekitar tiga hari.
        self.main(FadeIn(c_galat, shift=UP * 0.2), rt=0.6)
        self.ke(12)  # Kalau setahun dibagi rata, selisihnya hampir delapan hari.
        self.main(FadeIn(c_rata, shift=UP * 0.2), rt=0.6)
        self.ke(13)  # Ada satu kebetulan yang indah.
        self.ganti(VGroup(t3, tabel, pola, c_galat, c_rata), Write(t4), FadeIn(a), rt=1.0)
        self.ke(14)  # Salah satu batas bagian jatuh tepat di titik nol ...
        self.main(dek.animate.set_value(LINTANG), rt=2.5)
        self.main(FadeIn(nol_t), FadeIn(batas4), rt=0.8)
        self.ke(15)  # Di Surakarta, itu terjadi dua kali setahun: 1 Maret dan 13 Oktober.
        self.main(FadeIn(tgl[0][0]), FadeIn(tgl[0][1]), FadeIn(tgl[1][0]), FadeIn(tgl[1][1]), rt=0.8)
        self.ke(16)  # Keduanya adalah hari pertama mangsa Kasanga dan mangsa Kalima.
        self.main(FadeIn(tgl[0][2]), FadeIn(tgl[1][2]), rt=0.8)
        self.selesai()


# ---------- S6 ----------
class S6Fakta(MangsaVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Mana yang pasti, mana yang belum")
        k1 = kartu_tag("TERCATAT", "pembakuan 1855 · 12 mangsa & panjangnya · hari kabisat di Kawolu", HIJAU, w=12.0, size=26)
        k2 = kartu_tag("BELUM PASTI", "\"berusia ribuan tahun\"", MUTED, w=12.0, size=26)
        k2b = Text("catatan tertulis tertua yang kami temukan: 1820", font_size=22, color=MUTED)
        k3 = kartu_tag("PENJELASAN PENELITI", "model bayangan tongkat (Gislén & Eade, 2019)", BIRU, w=12.0, size=26)
        k3b = chip(f"cocok, tapi tidak persis (selisih ±{r1(GALAT)} hari)", BIRU, 22)
        kol = VGroup(k1, VGroup(k2, k2b).arrange(DOWN, buff=0.15), VGroup(k3, k3b).arrange(DOWN, buff=0.15))
        kol.arrange(DOWN, buff=0.35)
        pas_layar(kol, lebar=0.9, tinggi=0.72).next_to(t, DOWN, buff=0.4)

        t2 = judul("Lalu ada tradisi")
        trad = kartu_tag("TRADISI", "watak atau ramalan pada setiap mangsa", KUNING, w=11.0, size=30).shift(UP * 0.4)
        nilai = teks("Bagian dari budaya. Episode ini tidak menilainya.", 30, MUTED).next_to(trad, DOWN, buff=0.6)

        self.ke(1)  # Sekarang, mari pisahkan mana yang pasti dan mana yang belum.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Yang tercatat: pembakuan 1855 ...
        self.main(FadeIn(k1, shift=UP * 0.2), rt=0.8)
        self.ke(3)  # Yang belum pasti: ... berusia ribuan tahun.
        self.main(FadeIn(k2, shift=UP * 0.2), rt=0.8)
        self.ke(4)  # Mungkin saja, tapi catatan tertulisnya jauh lebih muda.
        self.main(FadeIn(k2b), rt=0.6)
        self.ke(5)  # Kaitan dengan bayangan tongkat juga merupakan penjelasan para peneliti ...
        self.main(FadeIn(k3, shift=UP * 0.2), rt=0.8)
        self.ke(6)  # Modelnya cocok, tapi tidak persis.
        self.main(FadeIn(k3b), rt=0.6)
        self.ke(7)  # Lalu ada tradisi.
        self.ganti(VGroup(t, kol), Write(t2), rt=0.8)
        self.ke(8)  # Sebagian masyarakat melekatkan watak atau ramalan ...
        self.main(FadeIn(trad, shift=UP * 0.2), rt=0.8)
        self.ke(9)  # Itu bagian dari budaya, dan episode ini tidak menilainya.
        self.main(FadeIn(nilai), rt=0.8)
        self.selesai()


# ---------- S7 ----------
class S7Berantai(MangsaVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Hari ini: musim ditentukan BMKG")
        bmkg = teks("Badan Meteorologi, Klimatologi, dan Geofisika", 30, MUTED).next_to(t, DOWN, buff=0.4)
        mat = chip("caranya juga matematis", KUNING, 28).next_to(bmkg, DOWN, buff=0.5)

        t2 = judul("Awal musim hujan (kriteria BMKG)")
        bulan = VGroup(*[Rectangle(width=3.2, height=0.6, stroke_color=MUTED) for _ in range(3)]).arrange(RIGHT, buff=0)
        bulan.next_to(t2, DOWN, buff=0.5)
        l_das = VGroup(*[Text(s, font_size=20, color=TXT).move_to(b) for s, b in zip(("1–10", "11–20", "21–akhir"), bulan)])
        l_bulan = Text("1 bulan = 3 dasarian", font_size=22, color=MUTED).next_to(bulan, DOWN, buff=0.15)
        ch = [22, 35, 64, 58, 71]     # ilustrasi (mm per dasarian)
        sk = 0.028
        dasar_y = -2.6
        batang = VGroup(*[Rectangle(width=0.8, height=v * sk, fill_color=BIRU, fill_opacity=0.5, stroke_color=BIRU)
                          for v in ch]).arrange(RIGHT, buff=0.35, aligned_edge=DOWN)
        batang.move_to([-2.0, 0, 0])
        batang.shift(UP * (dasar_y - batang.get_bottom()[1]))
        ambang = DashedLine([batang.get_left()[0] - 0.4, dasar_y + 50 * sk, 0],
                            [batang.get_right()[0] + 0.4, dasar_y + 50 * sk, 0], color=MERAH)
        l_amb = Text("50 mm", font_size=20, color=MERAH).next_to(ambang, RIGHT, buff=0.15)
        panah = Arrow(batang[2].get_top() + UP * 0.9, batang[2].get_top() + UP * 0.1, color=KUNING, buff=0)
        l_awal = Text("awal musim hujan", font_size=22, color=KUNING).next_to(panah, UP, buff=0.05)
        syarat = Text("dasarian ≥ 50 mm,\nlalu 2 dasarian\nberikutnya juga", font_size=24, color=TXT,
                      line_spacing=0.8).move_to([4.6, -1.0, 0])
        l_il = Text("angka hujan: ilustrasi", font_size=18, color=MUTED).to_corner(DL, buff=0.25)
        src = sumber("Sumber: BMKG (Buletin Prakiraan Musim Hujan)")

        tanya = Text("Apakah tanda-tanda pranata mangsa\nmasih cocok dengan musim hari ini?",
                     font_size=36, color=TXT, line_spacing=0.8).to_edge(UP, buff=0.6)
        studi = kartu_tag("STUDI 2023 · YOGYAKARTA", "satu kota, satu tahun", UNGU, w=7.0, size=26).next_to(tanya, DOWN, buff=0.4)

        def kotak12(n, c):
            g = VGroup(*[Square(0.42, stroke_color=c, fill_color=c, fill_opacity=0.7 if i < n else 0, stroke_width=2)
                         for i in range(12)]).arrange(RIGHT, buff=0.08)
            return g

        b1 = VGroup(Text("data periode musim BMKG", font_size=22, color=TXT), kotak12(10, HIJAU),
                    Text("10/12 (83,3%)", font_size=22, color=HIJAU)).arrange(RIGHT, buff=0.3)
        b2 = VGroup(Text("data curah hujan", font_size=22, color=TXT), kotak12(8, KUNING),
                    Text("8/12 (66,7%)", font_size=22, color=KUNING)).arrange(RIGHT, buff=0.3)
        bb = VGroup(b1, b2).arrange(DOWN, buff=0.35, aligned_edge=RIGHT)
        pas_layar(bb, lebar=0.9).next_to(studi, DOWN, buff=0.5)
        hati = teks("1 tahun bisa kebetulan lebih basah atau lebih kering", 24, MUTED).next_to(bb, DOWN, buff=0.4)
        src2 = sumber("Sumber: Lembaran Antropologi (UGM), 2023")

        t3 = judul("Yang dibutuhkan: data puluhan tahun")
        ax = Axes(x_range=[1980, 2030, 10], y_range=[0, 3, 1], x_length=8, y_length=3.4,
                  axis_config={"color": MUTED, "include_ticks": False}).shift(DOWN * 0.4)
        xl = VGroup(*[Text(str(y), font_size=18, color=MUTED).next_to(ax.c2p(y, 0), DOWN, buff=0.15) for y in (1980, 2000, 2020)])
        yl = Text("awal musim hujan", font_size=20, color=MUTED).rotate(PI / 2).next_to(ax, LEFT, buff=0.2)
        tren = VGroup(Arrow(ax.c2p(1985, 1.5), ax.c2p(2025, 2.4), color=MERAH, buff=0),
                      Arrow(ax.c2p(1985, 1.5), ax.c2p(2025, 0.6), color=BIRU, buff=0))
        l_tren = VGroup(Text("mundur?", font_size=22, color=MERAH).next_to(tren[0].get_end(), RIGHT, buff=0.1),
                        Text("maju?", font_size=22, color=BIRU).next_to(tren[1].get_end(), RIGHT, buff=0.1))
        banyak = Text("banyak stasiun × puluhan tahun", font_size=24, color=TXT).next_to(ax, UP, buff=0.2)
        terbuka = chip("pertanyaan ini masih terbuka", KUNING, 30).to_edge(DOWN, buff=0.35)
        il2 = Text("skema, bukan data", font_size=18, color=MUTED).to_corner(DL, buff=0.25)

        self.ke(1)  # Hari ini, tugas menentukan musim dipegang BMKG.
        self.main(Write(t), FadeIn(bmkg), rt=1.2)
        self.ke(2)  # Caranya juga matematis.
        self.main(FadeIn(mat, shift=UP * 0.2), rt=0.6)
        self.ke(3)  # Setiap bulan dibagi menjadi tiga dasarian ...
        self.ganti(VGroup(t, bmkg, mat), Write(t2), FadeIn(bulan), FadeIn(l_das), FadeIn(l_bulan), rt=1.0)
        self.ke(4)  # Musim hujan dimulai pada dasarian pertama ... 50 mm ...
        self.main(LaggedStart(*[GrowFromEdge(b, DOWN) for b in batang], lag_ratio=0.2), FadeIn(l_il), rt=1.5)
        self.main(Create(ambang), FadeIn(l_amb), rt=0.8)
        self.main(GrowArrow(panah), FadeIn(l_awal), rt=0.8)
        self.main(FadeIn(syarat), FadeIn(src), rt=0.8)
        self.ke(5)  # Jadi, pertanyaannya: ... masih cocok dengan musim hari ini?
        self.ganti(VGroup(t2, bulan, l_das, l_bulan, batang, ambang, l_amb, panah, l_awal, syarat, l_il, src),
                   FadeIn(tanya), rt=1.0)
        self.ke(6)  # Sebuah studi tahun 2023 di Yogyakarta ...
        self.main(FadeIn(studi[0]), FadeIn(studi[1]), FadeIn(src2), rt=0.8)
        self.ke(7)  # Dengan data periode musim, 10 dari 12 mangsa dinilai cocok.
        self.main(FadeIn(b1), rt=0.8)
        self.ke(8)  # Dengan data curah hujan, hanya delapan.
        self.main(FadeIn(b2), rt=0.8)
        self.ke(9)  # Tapi itu satu kota, dalam satu tahun.
        self.main(FadeIn(studi[2]), rt=0.6)
        self.ke(10)  # Satu tahun bisa saja kebetulan lebih basah atau lebih kering.
        self.main(FadeIn(hati), rt=0.8)
        self.ke(11)  # Untuk tahu apakah musim benar-benar bergeser ...
        self.ganti(VGroup(tanya, studi, bb, hati, src2), Write(t3), Create(ax), FadeIn(xl), FadeIn(yl), rt=1.2)
        self.main(FadeIn(banyak), FadeIn(il2), rt=0.8)
        self.main(GrowArrow(tren[0]), FadeIn(l_tren[0]), GrowArrow(tren[1]), FadeIn(l_tren[1]), rt=1.2)
        self.ke(12)  # Pertanyaan ini masih terbuka.
        self.main(FadeIn(terbuka, shift=UP * 0.2), rt=0.8)
        self.selesai()


# ---------- S8 ----------
class S8Andai(MangsaVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        tag = tag_andai()

        def judul_andai(s):
            m = judul(s)
            maks = tag.get_left()[0] - 0.4 - (-config.frame_width / 2 + 0.5)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m.to_edge(LEFT, buff=0.5)

        t = judul_andai("Andai 1: Surakarta tepat di khatulistiwa?")
        dek = ValueTracker(23.44)
        a_sk = adegan_bayangan(dek, LINTANG, dasar=(-3.6, -2.4, 0), h=2.0, r_mh=1.3, lebar=4.6)
        a_kh = adegan_bayangan(dek, 0.0, dasar=(3.6, -2.4, 0), h=2.0, r_mh=1.3, lebar=4.6)
        l_sk = Text("Surakarta (7,5° LS)", font_size=24, color=TXT).next_to(a_sk[0], DOWN, buff=0.55)
        l_kh = Text("khatulistiwa (0°)", font_size=24, color=TXT).next_to(a_kh[0], DOWN, buff=0.55)
        ket = Text("Juni = Desember · tanpa bayangan ±20 Maret & 23 September", font_size=24, color=KUNING)
        pas_layar(ket, lebar=0.9)
        ket.next_to(t, DOWN, buff=0.3).set_x(0)

        t2 = judul_andai("Akibat yang lebih halus")
        rows = [("kalender resmi", RESMI[0], RESMI[5], "<", TXT),
                ("model Surakarta", MODEL[0], MODEL[5], "<", HIJAU),
                ("model khatulistiwa", MODEL_KH[0], MODEL_KH[5], ">", MERAH)]
        hdr = VGroup(VectorizedPoint(), Text("Kasa", font_size=24, color=KUNING), VectorizedPoint(),
                     Text("Kanem", font_size=24, color=BIRU))
        sel = [hdr]
        for nm, a_, b_, op, c in rows:
            sel.append(VGroup(Text(nm, font_size=26, color=c), Text(f"{a_:.0f}", font_size=30, color=TXT),
                              Text(op, font_size=30, color=c), Text(f"{b_:.0f}", font_size=30, color=TXT)))
        tabel = VGroup(*[m for r in sel for m in r]).arrange_in_grid(rows=4, cols=4, buff=(0.6, 0.4), col_alignments="lccc")
        tabel.next_to(t2, DOWN, buff=0.6).set_x(0)
        baris = [VGroup(*tabel[4 * i:4 * i + 4]) for i in range(4)]
        jejak = teks("selisih 2 hari → jejak letak Surakarta di peta?", 28, TXT).next_to(tabel, DOWN, buff=0.5)
        mungkin = chip("mungkin", KUNING, 26)
        belum = chip("belum bisa dipastikan", MUTED, 26)
        VGroup(mungkin, belum).arrange(RIGHT, buff=0.4).next_to(jejak, DOWN, buff=0.35)

        t3 = judul_andai("Andai 2: tidak pernah dibakukan?")
        desa3 = VGroup(desa("desa A"), desa("desa B"), desa("desa C")).arrange(RIGHT, buff=2.2).shift(UP * 0.3)
        awal = VGroup(*[Text(s, font_size=22, color=KUNING).next_to(d, DOWN, buff=0.2)
                        for s, d in zip(("Kasa: hari ke-x", "x + beberapa hari", "x − beberapa hari"), desa3)])
        satu = kartu_tag("1855", "satu angka untuk semua → bisa diperiksa hari ini", HIJAU, w=10.5, size=28)
        satu.to_edge(DOWN, buff=0.5)

        self.ke(1)  # Sekarang, mari berandai-andai.
        self.main(FadeIn(tag), rt=0.8)
        self.ke(2)  # Andai pertama: ... khatulistiwa?
        self.main(Write(t), FadeIn(a_sk), FadeIn(a_kh), FadeIn(l_sk), FadeIn(l_kh), rt=1.2)
        self.ke(3)  # Bayangan di bulan Juni dan Desember akan sama panjang ...
        self.main(dek.animate.set_value(-23.44), rt=2.5)
        self.main(dek.animate.set_value(23.44), rt=2.5)
        self.main(FadeIn(ket), rt=0.8)
        self.ke(4)  # Ada akibat yang lebih halus.
        self.ganti(VGroup(t, a_sk, a_kh, l_sk, l_kh, ket), Write(t2), rt=1.0)
        self.ke(5)  # Di kalender resmi, mangsa Kasa 41 hari, ... Kanem 43 hari.
        self.main(FadeIn(baris[0]), FadeIn(baris[1]), rt=0.8)
        self.ke(6)  # Model bayangan di Surakarta memberi urutan yang sama.
        self.main(FadeIn(baris[2]), rt=0.8)
        self.ke(7)  # Di khatulistiwa, urutannya berbalik: Kasa menjadi lebih panjang.
        self.main(FadeIn(baris[3]), rt=0.8)
        self.main(Indicate(baris[3][2], color=MERAH), rt=0.8)
        self.ke(8)  # Jadi, selisih dua hari ... jejak letak Surakarta di peta.
        self.main(FadeIn(jejak), rt=0.8)
        self.ke(9)  # Mungkin.
        self.main(FadeIn(mungkin, scale=0.9), rt=0.5)
        self.ke(10)  # Kita belum bisa memastikannya.
        self.main(FadeIn(belum, scale=0.9), rt=0.5)
        self.ke(11)  # Andai kedua: ... tidak pernah dibakukan?
        self.ganti(VGroup(t2, tabel, jejak, mungkin, belum), Write(t3), rt=1.0)
        self.ke(12)  # Mungkin setiap desa tetap memakai tongkat dan kakinya sendiri ...
        self.main(LaggedStart(*[FadeIn(d, shift=UP * 0.2) for d in desa3], lag_ratio=0.3), rt=1.2)
        self.main(LaggedStart(*[FadeIn(w) for w in awal], lag_ratio=0.3), rt=1.2)
        self.ke(13)  # Pembakuan 1855 membuat semua orang memakai angka yang sama ...
        self.main(FadeIn(satu, shift=UP * 0.2), rt=0.8)
        self.selesai()


# ---------- S9 ----------
class S9PetaMateri(MangsaVO):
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

        sd = baris("SD: mengukur sudut, membaca kalender", HIJAU)
        smp1 = baris("SMP: perbandingan", BIRU)
        smp2 = baris("tongkat : bayangannya = pohon : bayangannya (sebangun)", TXT, 24)
        sma = baris("SMA: tangen & fungsi sinus", UNGU)
        k1 = baris("Kuliah: astronomi bola (posisi Matahari)", MERAH)
        k2 = baris("statistik deret waktu (data hujan puluhan tahun)", TXT, 24)
        daftar = VGroup(sd, smp1, smp2, sma, k1, k2).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        daftar.move_to([x0 + daftar.width / 2, -0.2, 0])

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, kamu belajar mengukur sudut dan membaca kalender.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Di SMP, kamu belajar perbandingan.
        self.main(Indicate(anak[1]), FadeIn(smp1), rt=0.8)
        self.ke(4)  # Bayangan tongkat dan bayangan pohon ... sebangun.
        self.main(FadeIn(smp2), rt=0.8)
        self.ke(5)  # Di SMA, kamu bertemu tangen, dan fungsi sinus ...
        self.main(Indicate(anak[2]), FadeIn(sma), rt=0.8)
        self.ke(6)  # Di kuliah, ... astronomi bola ... statistik deret waktu.
        self.main(Indicate(anak[3]), FadeIn(k1), rt=0.8)
        self.main(FadeIn(k2), rt=0.8)
        self.selesai()


# ---------- S10 ----------
class S10Penutup(MangsaVO):
    KODE = "S10"

    def construct(self):
        self.mulai()
        dek = ValueTracker(23.44)
        a = adegan_bayangan(dek, dasar=(0, -2.3, 0), lebar=6.0)
        ket = teks("sebatang tongkat · kesabaran · pengamatan bertahun-tahun", 30, MUTED).to_edge(UP, buff=0.7)

        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            Text("Surakarta, 22 Juni: tongkat 1 m → bayangan ±60 cm", font_size=32, color=KUNING),
            Text("Pontianak (dekat khatulistiwa), tanggal yang sama:", font_size=34, color=TXT),
            Text("berapa panjang bayangannya?", font_size=40, color=TXT),
            Text("Petunjuk: Matahari ±23,5° di utara khatulistiwa", font_size=30, color=BIRU),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.35)
        pas_layar(tanya, tinggi=0.85)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Kilas Balik Matematika", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Sebatang tongkat, sedikit kesabaran, dan pengamatan bertahun-tahun ...
        self.main(FadeIn(a), FadeIn(ket), rt=1.0)
        self.main(dek.animate.set_value(-23.44), rt=3.0)
        self.main(dek.animate.set_value(23.44), rt=3.0)
        self.ke(2)  # Sekarang giliranmu.
        self.ganti(VGroup(a, ket), FadeIn(tanya[0]), rt=0.6)
        self.ke(3)  # Tongkat 1 m di Surakarta ... 60 cm pada 22 Juni.
        self.main(FadeIn(tanya[1]), rt=0.8)
        self.ke(4)  # Kalau kamu tinggal ... Pontianak, berapa panjang bayangan ...?
        self.main(FadeIn(tanya[2]), rt=0.8)
        self.main(FadeIn(tanya[3]), rt=0.8)
        self.ke(5)  # Petunjuknya: Matahari ... 23,5° di utara khatulistiwa.
        self.main(FadeIn(tanya[4]), rt=0.8)
        self.ke(6)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[5]), rt=0.6)
        self.ke(7)  # Ingat, matematika ada di mana-mana.
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


# ---------- S11 ----------
class S11Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "mangsa"
    KODE = "S11"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Gislén, L. & Eade, J. C. (2019). The Calendars of SE Asia. 4: Malaysia and Indonesia.\n"
            "    Journal of Astronomical History and Heritage, 22(3), 447–457.",
            "Sobirin, S. Pranata Mangsa dan Budaya Kearifan Lingkungan. Jurnal Budaya Nusantara.",
            "Metahumaniora (FIB Unpad). Sistem pengetahuan pranatamangsa (mengutip Crawfurd 1820).",
            "Sistem Pranata Mangsa: Tinjauan Etnosains dan Uji Keakuratan Data Iklim 2023 di Yogyakarta.\n"
            "    Lembaran Antropologi, UGM.",
            "BMKG Stasiun Klimatologi Sulawesi Utara (2024). Buletin Prakiraan Musim Hujan 2024/2025.",
            "Handayani, R. D., Prasetyo, Z. K. & Wilujeng, I. Pranata Mangsa dalam Tinjauan Sains. Penerbit BRIN.",
            "Crawfurd, J. (1820). History of the Indian Archipelago, Vol. 1.",
            "Spencer, J. W. (1971). Fourier series representation of the position of the Sun. Search, 2(5), 172.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        catatan = VGroup(
            Text("Model bayangan & tanggal tanpa bayangan dihitung sendiri (Surakarta 7,57° LS, deklinasi Spencer).",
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
    """Render gambar diam: uv run manim -qh -s episodes/mangsa/mangsa.py Thumbnail"""

    def construct(self):
        dek = ValueTracker(23.44)
        a = adegan_bayangan(dek, dasar=(-3.6, -2.6, 0), h=3.4, r_mh=2.0, lebar=6.0, arah=False)
        p0, p1 = a.titik(23.44), a.titik(-23.44)
        ticks = VGroup(*[Line(UP * 0.22, DOWN * 0.22, color=TXT, stroke_width=4).move_to(p0 + (p1 - p0) * k / 6)
                         for k in range(7)])
        angka = Text("41 · 23 · 43", font_size=90, color=KUNING)
        judul_ = Text("Kenapa mangsa\ntidak sama panjang?", font_size=56, color=TXT, line_spacing=0.8)
        kol = VGroup(angka, judul_).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.6 - 0.2
        kol.scale_to_fit_width(min(kol.width, lebar)).move_to([0.2 + kol.width / 2, 0.5, 0])
        merek = Text("Kilas Balik Matematika", font_size=36, color=KUNING).to_corner(DR, buff=0.5)
        self.add(a, ticks, kol, merek)
