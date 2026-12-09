"""T12 — Ada Matematikanya #4: Cicilan & bunga majemuk (S1–S10 + Shorts + Thumbnail)

Audio & timing : vo/cicilan/S1.wav … S9.wav + episodes/cicilan/cues.json (hasil jeda_vo.py cicilan)
Draf           : uv run manim -ql episodes/cicilan/cicilan.py S3Flat
Episode        : tools/produksi.sh episode cicilan "S1Hook S2Intuisi S3Flat S4Efektif S5Setara S6Artinya S7Batas S8PetaMateri S9Penutup S10Pustaka"
Shorts (9:16)  : uv run manim -qh -r 1080,1920 episodes/cicilan/cicilan.py ShortsCicilan   (audio dipotong otomatis dari S1)
Thumbnail      : uv run manim -qh -s episodes/cicilan/cicilan.py Thumbnail

Komentar di samping self.ke(i) = awal kalimat ke-i di episodes/cicilan/naskah.txt.
Semua angka rupiah = ILUSTRASI (label di layar); hitungan dicek Python 8 Des 2026 (T12_CICILAN.md §2).
"""
import json
import subprocess

from manim import *
import numpy as np

from mui import *


class CicilanVO(SceneVO):
    EPISODE = "cicilan"


# ---------- hitungan ----------
P0, N = 6_000_000, 12


def anuitas(P, r, n):
    return P * r / (1 - (1 + r) ** -n)


def jadwal_flat(P=P0, f=0.02, n=N):
    """[(sisa awal bulan, bunga)] untuk bunga flat."""
    return [(P - k * P / n, P * f) for k in range(n)]


def jadwal_efektif(P=P0, r=0.03, n=N):
    """[(sisa awal bulan, bunga)] untuk bunga efektif (anuitas)."""
    A, s, out = anuitas(P, r, n), P, []
    for _ in range(n):
        b = s * r
        out.append((s, b))
        s -= A - b
    return out


def rp(x):
    return "Rp" + f"{x:,.0f}".replace(",", ".")


def rb(x):
    return f"{x / 1000:,.0f} rb".replace(",", ".")


def label_ilustrasi():
    return Text("angka ilustrasi", font_size=18, color=MUTED).to_corner(UR, buff=0.25)


# ---------- komponen gambar ----------
def ponsel(h=1.3, color=MUTED):
    badan = RoundedRectangle(corner_radius=0.12, width=h * 0.52, height=h, color=color, stroke_width=3)
    layar = RoundedRectangle(corner_radius=0.05, width=h * 0.42, height=h * 0.72, color=color, stroke_width=1.5,
                             fill_color=color, fill_opacity=0.15).move_to(badan).shift(UP * h * 0.04)
    tombol = Dot(badan.get_bottom() + UP * h * 0.08, radius=h * 0.03, color=color)
    return VGroup(badan, layar, tombol)


def kartu_tawaran(nama, bunga, color, w=4.6, size_b=56):
    k = RoundedRectangle(corner_radius=0.2, width=w, height=2.6, color=color, stroke_width=4)
    n = Text(nama, font_size=26, color=MUTED).move_to(k.get_top() + DOWN * 0.45)
    b = Text(bunga, font_size=size_b, color=color, weight=BOLD).move_to(k).shift(DOWN * 0.05)
    s = Text("per bulan", font_size=24, color=TXT).next_to(b, DOWN, buff=0.2)
    return VGroup(k, n, b, s)


def panel_utang(jadwal, warna_bunga, x0=-6.4, lebar=0.46, buff=0.14, skala_s=0.36e-6, skala_b=1.35 / 180_000):
    """Dua baris batang: sisa utang awal bulan (atas) & bunga bulan itu (bawah), 12 bulan."""
    atas, bawah, nomor = VGroup(), VGroup(), VGroup()
    for k, (s, b) in enumerate(jadwal):
        x = x0 + lebar / 2 + k * (lebar + buff)
        ra = Rectangle(width=lebar, height=max(s * skala_s, 0.02), fill_color=BIRU, fill_opacity=0.8, stroke_width=0)
        ra.move_to([x, 0.15, 0], aligned_edge=DOWN)
        rb_ = Rectangle(width=lebar, height=max(b * skala_b, 0.02), fill_color=warna_bunga, fill_opacity=0.85,
                        stroke_width=0)
        rb_.move_to([x, -2.75, 0], aligned_edge=DOWN)
        atas.add(ra)
        bawah.add(rb_)
        nomor.add(Text(str(k + 1), font_size=16, color=MUTED).next_to(rb_, DOWN, buff=0.08).set_y(-2.95))
    la = Text("sisa utang (awal bulan)", font_size=20, color=BIRU).move_to([x0, 2.85, 0], aligned_edge=LEFT)
    lb = Text("bunga bulan itu", font_size=20, color=warna_bunga).move_to([x0, -0.45, 0], aligned_edge=LEFT)
    lbln = Text("bulan ke-", font_size=16, color=MUTED).next_to(nomor, DOWN, buff=0.1).align_to(nomor, LEFT)
    return atas, bawah, VGroup(la, lb, nomor, lbln)


def kolom_kanan(*baris, x=1.6, y=2.4, buff=0.3):
    """Tumpukan baris teks di sisi kanan (mulai x, rata kiri)."""
    g = VGroup(*baris).arrange(DOWN, aligned_edge=LEFT, buff=buff)
    maks = config.frame_width / 2 - 0.35 - x
    if g.width > maks:
        g.scale_to_fit_width(maks)
    return g.move_to([x, y, 0], aligned_edge=UL)


def baris_teks(s, color=TXT, size=26):
    return Text(s, font_size=size, color=color)


# ---------- S1 ----------
class S1Hook(CicilanVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        hp = ponsel(1.3, TXT)
        info = VGroup(Text("Ponsel Rp6 juta", font_size=34, color=TXT),
                      Text("dicicil 12 bulan", font_size=28, color=MUTED)).arrange(DOWN, aligned_edge=LEFT, buff=0.15)
        atas = VGroup(hp, info).arrange(RIGHT, buff=0.4).to_edge(UP, buff=0.45)
        ilu = label_ilustrasi()
        A = kartu_tawaran("Tawaran 1", "2%", KUNING)
        B = kartu_tawaran("Tawaran 2", "3%", BIRU)
        AB = VGroup(A, B).arrange(RIGHT, buff=1.2).next_to(atas, DOWN, buff=0.5)
        tanya = Text("Mana yang lebih murah?", font_size=36, color=TXT).next_to(AB, DOWN, buff=0.45)
        pilih = chip("pilihan banyak orang", KUNING, 24).next_to(A, DOWN, buff=0.3)
        kecil = Text("angkanya lebih kecil → pasti lebih hemat?", font_size=26, color=MUTED).next_to(pilih, DOWN, buff=0.2)
        kecil.align_to(pilih, LEFT)
        hitung = Text("total yang dibayar", font_size=28, color=MUTED).next_to(AB, DOWN, buff=0.4)
        tA = Text(rp(7_440_000), font_size=40, color=TXT).next_to(hitung, DOWN, buff=0.25).set_x(A.get_x())
        tB = Text(rp(7_233_270), font_size=40, color=TXT).next_to(hitung, DOWN, buff=0.25).set_x(B.get_x())
        murah = chip("lebih murah ±Rp207 rb", HIJAU, 26).next_to(tB, DOWN, buff=0.25)
        fA = chip("flat", KUNING, 30).move_to(A[1])
        fB = chip("efektif", BIRU, 30).move_to(B[1])
        tanya2 = teks("Bagaimana bisa?", 52).shift(UP * 0.4)
        seri = Text("Ada Matematikanya", font_size=34, color=KUNING).next_to(tanya2, DOWN, buff=0.7)

        self.ke(1)  # Kamu ingin membeli ponsel seharga 6 juta, dicicil 12 bulan.
        self.main(FadeIn(hp, shift=UP * 0.2), Write(info), FadeIn(ilu), rt=1.2)
        self.ke(2)  # Ada dua tawaran.
        self.ke(3)  # Tawaran pertama: bunga 2% per bulan.
        self.main(FadeIn(A, shift=UP * 0.2), rt=0.8)
        self.ke(4)  # Tawaran kedua: bunga 3% per bulan.
        self.main(FadeIn(B, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Mana yang lebih murah?
        self.main(FadeIn(tanya), rt=0.6)
        self.ke(6)  # Banyak orang langsung memilih yang 2%.
        self.main(FadeOut(tanya), FadeIn(pilih, shift=UP * 0.15), Indicate(A[2], color=KUNING), rt=0.8)
        self.ke(7)  # Angkanya lebih kecil, jadi pasti lebih hemat.
        self.main(FadeIn(kecil), rt=0.6)
        self.ke(8)  # Tapi coba kita hitung total yang dibayar.
        self.main(FadeOut(VGroup(pilih, kecil)), FadeIn(hitung), rt=0.6)
        self.ke(9)  # Tawaran 2%: 7.440.000.
        self.main(FadeIn(tA, shift=UP * 0.15), rt=0.6)
        self.ke(10)  # Tawaran 3%: sekitar 7.233.000.
        self.main(FadeIn(tB, shift=UP * 0.15), rt=0.6)
        self.ke(11)  # Yang 3% justru lebih murah, ...
        self.efek("pop")
        self.main(tB.animate.set_color(HIJAU), FadeIn(murah, scale=1.2), B[0].animate.set_color(HIJAU), rt=0.8)
        self.ke(12)  # Bedanya ada pada satu kata kecil ...: flat, atau efektif.
        self.main(FadeOut(A[1]), FadeOut(B[1]), FadeIn(fA, scale=1.2), FadeIn(fB, scale=1.2), rt=0.8)
        self.ke(13)  # Bagaimana bisa?
        self.ganti(VGroup(atas, ilu, A[0], A[2:], B[0], B[2:], fA, fB, hitung, tA, tB, murah), Write(tanya2), rt=1.0)
        self.ke(14)  # Ternyata, ada matematikanya.
        self.main(FadeIn(seri, shift=UP * 0.2), rt=0.8)
        self.selesai()


# ---------- S2 ----------
class S2Intuisi(CicilanVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        sewa = VGroup(Text("Bunga", font_size=48, color=KUNING), Text("=", font_size=48, color=TXT),
                      Text("harga sewa uang", font_size=48, color=TXT)).arrange(RIGHT, buff=0.3).shift(UP * 0.6)
        sewa2 = teks("memakai uang orang lain → bayar sewa selama dipakai", 28, MUTED).next_to(sewa, DOWN, buff=0.5)
        dua = Text("dua cara menghitung sewa", font_size=34, color=TXT).to_edge(UP, buff=0.4)

        ax = Axes(x_range=[0, 26, 6], y_range=[1.0, 2.4, 0.2], x_length=7.2, y_length=4.6,
                  axis_config={"color": MUTED, "include_ticks": True, "tick_size": 0.06})
        ax.to_edge(LEFT, buff=0.9).shift(DOWN * 0.35)
        xl = VGroup(*[Text(str(v), font_size=18, color=MUTED).next_to(ax.c2p(v, 1.0), DOWN, buff=0.15)
                      for v in (0, 6, 12, 18, 24)])
        yl = VGroup(*[Text(f"{v:.1f}".replace(".", ","), font_size=18, color=MUTED).next_to(ax.c2p(0, v), LEFT, buff=0.15)
                      for v in (1.0, 1.4, 1.8, 2.2)])
        lx = Text("bulan", font_size=20, color=MUTED).next_to(ax.x_axis, DOWN, buff=0.45).align_to(ax.x_axis, RIGHT)
        ly = Text("utang (juta rupiah)", font_size=20, color=MUTED).next_to(ax.y_axis, UP, buff=0.1).align_to(ax.y_axis, LEFT)
        sumbu = VGroup(ax, xl, yl, lx, ly)
        garis = ax.plot(lambda t: 1 + 0.03 * t, x_range=[0, 24], color=BIRU, stroke_width=5)
        kurva = ax.plot(lambda t: 1.03 ** t, x_range=[0, 24], color=KUNING, stroke_width=5)
        tA = Dot(ax.c2p(24, 1.72), color=BIRU)
        tB = Dot(ax.c2p(24, 1.03 ** 24), color=KUNING)

        x_k = ax.get_right()[0] + 0.7
        sed = kolom_kanan(baris_teks("Bunga sederhana", BIRU, 30),
                          baris_teks("bunga selalu dari pinjaman awal", MUTED, 22),
                          MathTex(r"\text{Rp}1\,\text{jt} \times 3\% = \text{Rp}30\,\text{rb / bulan}", font_size=32, color=TXT),
                          baris_teks("24 bulan → Rp1.720.000", BIRU, 26), x=x_k, y=2.6, buff=0.2)
        maj = kolom_kanan(baris_teks("Bunga majemuk", KUNING, 30),
                          baris_teks("bunga ikut dikenai bunga", MUTED, 22),
                          baris_teks("bulan 1: Rp1.030.000", TXT, 24),
                          baris_teks("bulan 2: 3% dari Rp1.030.000", TXT, 24),
                          MathTex(r"\times\,1{,}03 \text{ setiap bulan}", font_size=34, color=KUNING),
                          baris_teks("24 bulan → Rp2.032.794", KUNING, 26), x=x_k, y=-0.2, buff=0.17)
        eks = chip("pertumbuhan eksponensial", KUNING, 24).next_to(kurva.get_end(), LEFT, buff=0.3).shift(UP * 0.3)

        a72 = Text("Aturan 72", font_size=44, color=KUNING).to_edge(UP, buff=0.6)
        r72 = MathTex(r"\text{waktu jadi } 2\times \;\approx\; \frac{72}{\text{bunga per periode (\%)}}",
                      font_size=46, color=TXT).next_to(a72, DOWN, buff=0.6)
        h72 = MathTex(r"\frac{72}{3} = 24 \text{ bulan}", font_size=54, color=TXT).next_to(r72, DOWN, buff=0.6)
        tepat = Text("hitungan tepat: 23,4 bulan · cukup dekat", font_size=30, color=HIJAU).next_to(h72, DOWN, buff=0.5)
        ilu = label_ilustrasi()

        self.ke(1)  # Mari mulai dari dasar.
        self.ke(2)  # Bunga adalah harga sewa uang.
        self.main(FadeIn(sewa, shift=UP * 0.2), rt=1.0)
        self.ke(3)  # Kalau kamu memakai uang orang lain, ...
        self.main(FadeIn(sewa2), rt=0.8)
        self.ke(4)  # Ada dua cara menghitung sewa itu.
        self.ganti(VGroup(sewa, sewa2), FadeIn(dua), Create(ax), FadeIn(VGroup(xl, yl, lx, ly)), FadeIn(ilu), rt=1.2)
        self.ke(5)  # Cara pertama, bunga sederhana.
        self.main(FadeOut(dua), FadeIn(sed[0]), rt=0.6)
        self.ke(6)  # Bunga selalu dihitung dari pinjaman awal.
        self.main(FadeIn(sed[1]), rt=0.6)
        self.ke(7)  # Pinjam 1 juta, 3% per bulan → 30 ribu.
        self.main(Write(sed[2]), rt=1.0)
        self.ke(8)  # Setelah 24 bulan, 1.720.000.
        self.main(Create(garis), rt=2.0)
        self.main(FadeIn(tA), FadeIn(sed[3]), rt=0.6)
        self.ke(9)  # Kalau digambar, garis lurus.
        self.main(Indicate(garis, color=BIRU), rt=1.0)
        self.ke(10)  # Cara kedua, bunga majemuk.
        self.main(FadeIn(maj[0]), rt=0.6)
        self.ke(11)  # Bunga bulan ini ditambahkan ke utang, ...
        self.ke(12)  # Bunga berbunga.
        self.main(FadeIn(maj[1]), rt=0.6)
        self.ke(13)  # Bulan pertama, 1.030.000.
        self.main(FadeIn(maj[2]), rt=0.6)
        self.ke(14)  # Bulan kedua, 3% dari 1.030.000 ...
        self.main(FadeIn(maj[3]), rt=0.6)
        self.ke(15)  # Artinya, setiap bulan dikali 1,03.
        self.main(Write(maj[4]), rt=0.8)
        self.ke(16)  # Setelah 24 bulan, lebih dari 2 juta.
        self.main(Create(kurva), rt=2.0)
        self.main(FadeIn(tB), FadeIn(maj[5]), rt=0.6)
        self.ke(17)  # Grafiknya bukan garis lurus lagi, ...
        self.main(Indicate(kurva, color=KUNING), rt=1.0)
        self.ke(18)  # Inilah pertumbuhan eksponensial.
        self.main(FadeIn(eks, shift=UP * 0.15), rt=0.6)
        self.ke(19)  # Ada cara cepat ... aturan 72.
        self.ganti(VGroup(sumbu, garis, kurva, tA, tB, sed, maj, eks, ilu), Write(a72), rt=0.8)
        self.ke(20)  # Bagi 72 dengan persentase bunga per periode.
        self.main(Write(r72), rt=1.2)
        self.ke(22)  # 72 dibagi 3 = 24 bulan.
        self.main(Write(h72), rt=1.0)
        self.ke(23)  # Hitungan tepatnya 23,4 bulan.
        self.main(FadeIn(tepat, shift=UP * 0.15), rt=0.8)
        self.selesai()


# ---------- S3 ----------
class S3Flat(CicilanVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        t = judul("Tawaran 1 · bunga flat 2% per bulan")
        ilu = label_ilustrasi()
        defin = teks("bunga selalu dihitung dari pinjaman awal: Rp6 juta", 32, KUNING).next_to(t, DOWN, buff=0.5)
        atas, bawah, lab = panel_utang(jadwal_flat(), KUNING)
        kan = kolom_kanan(
            MathTex(r"2\% \times 6\,\text{jt} = 120\,\text{rb}", font_size=36, color=TXT),
            MathTex(r"120\,\text{rb} \times 12 = 1{,}44\,\text{jt}", font_size=36, color=TXT),
            MathTex(r"6\,\text{jt} \div 12 = 500\,\text{rb}", font_size=36, color=TXT),
            VGroup(Text("cicilan", font_size=28, color=MUTED), Text("Rp620.000 / bulan", font_size=30, color=KUNING)
                   ).arrange(RIGHT, buff=0.25),
            x=1.7, y=2.3, buff=0.35)
        ket = [Text("bunga", font_size=20, color=MUTED), Text("total bunga", font_size=20, color=MUTED),
               Text("pokok per bulan", font_size=20, color=MUTED)]
        for k_, b_ in zip(ket, kan[:3]):
            k_.next_to(b_, UP, buff=0.06).align_to(b_, LEFT)
        turun = Arrow(atas[1].get_top() + UP * 0.12, atas[-1].get_top() + UP * 0.45, buff=0,
                      color=BIRU, stroke_width=4)
        tetap = DashedLine(bawah[0].get_top() + UP * 0.12, bawah[-1].get_top() + UP * 0.12, color=KUNING)
        ttp = Text("tetap 120 rb", font_size=22, color=KUNING).next_to(tetap, UP, buff=0.1)
        akhir = VGroup(SurroundingRectangle(VGroup(atas[-1], bawah[-1]), color=MERAH, buff=0.1))
        persen = kolom_kanan(baris_teks("bulan ke-12", MUTED, 26),
                             baris_teks("sisa utang Rp500 rb", BIRU, 28),
                             baris_teks("bunga tetap Rp120 rb", KUNING, 28),
                             MathTex(r"\frac{120}{500} = 24\% \text{ dalam sebulan}", font_size=40, color=MERAH),
                             x=1.7, y=1.0, buff=0.25)
        sewa = teks("bayar sewa untuk uang\nyang sudah dikembalikan", 34, MERAH)
        sewa.move_to([4.2, -2.3, 0])
        pas_layar(sewa, lebar=0.36)

        self.ke(1)  # Sekarang kembali ke ponsel 6 juta tadi.
        self.ke(2)  # Tawaran pertama: flat 2% per bulan.
        self.main(Write(t), FadeIn(ilu), rt=1.0)
        self.ke(3)  # Flat artinya bunga selalu dari pinjaman awal, ...
        self.main(FadeIn(defin), rt=0.8)
        self.ke(4)  # 2% dari 6 juta = 120 ribu.
        self.main(FadeOut(defin), FadeIn(ket[0]), Write(kan[0]), rt=1.0)
        self.ke(5)  # Dikali 12 bulan, total bunganya 1,44 juta.
        self.main(FadeIn(ket[1]), Write(kan[1]), rt=1.0)
        self.ke(6)  # Pokok dibagi rata, 500 ribu per bulan.
        self.main(FadeIn(ket[2]), Write(kan[2]), rt=1.0)
        self.ke(7)  # Jadi cicilannya 620 ribu per bulan.
        self.main(FadeIn(kan[3], shift=UP * 0.15), rt=0.8)
        self.ke(8)  # Sekarang perhatikan sisa utangnya.
        self.main(FadeIn(lab[0]), LaggedStart(*[GrowFromEdge(b, DOWN) for b in atas], lag_ratio=0.12), rt=2.0)
        self.ke(9)  # Setiap bulan mengembalikan 500 ribu, utang berkurang.
        self.main(GrowArrow(turun), rt=0.8)
        self.ke(10)  # Tapi bunganya tetap 120 ribu.
        self.main(FadeIn(lab[1:]), LaggedStart(*[GrowFromEdge(b, DOWN) for b in bawah], lag_ratio=0.12), rt=2.0)
        self.main(Create(tetap), FadeIn(ttp), rt=0.6)
        self.ke(11)  # Di bulan terakhir, sisa 500 ribu, bunga masih 120 ribu.
        self.main(FadeOut(VGroup(kan, *ket)), Create(akhir), FadeIn(persen[:3]), rt=1.0)
        self.ke(12)  # Itu 24% dari sisa utang, dalam satu bulan.
        self.main(Write(persen[3]), rt=1.0)
        self.ke(13)  # Kamu tetap membayar sewa untuk uang yang sudah kamu kembalikan.
        self.main(FadeIn(sewa, shift=UP * 0.15), rt=0.8)
        self.selesai()


# ---------- S4 ----------
class S4Efektif(CicilanVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        jd = jadwal_efektif()
        A = anuitas(P0, 0.03, N)
        t = judul("Tawaran 2 · bunga efektif 3% per bulan")
        ilu = label_ilustrasi()
        defin = teks("bunga dihitung dari sisa utang", 32, BIRU).next_to(t, DOWN, buff=0.5)
        atas, bawah, lab = panel_utang(jd, BIRU)
        for b in bawah:
            b.set_fill(HIJAU)
        lab[1].set_color(HIJAU)
        b1 = kolom_kanan(baris_teks("bulan 1 · utang Rp6 juta", MUTED, 24),
                         MathTex(r"3\% \times 6\,\text{jt} = 180\,\text{rb}", font_size=36, color=HIJAU),
                         baris_teks("(lebih besar dari flat: 120 rb)", MUTED, 20),
                         VGroup(Text("cicilan tetap", font_size=24, color=MUTED),
                                Text("±Rp603 rb", font_size=30, color=BIRU)).arrange(RIGHT, buff=0.25),
                         baris_teks("603 − 180 = 423 rb → mengurangi utang", TXT, 22),
                         x=1.7, y=2.3, buff=0.22)
        b2 = kolom_kanan(baris_teks("bulan 2 · utang ±Rp5,6 juta", MUTED, 24),
                         baris_teks("bunga turun → porsi pokok naik", TXT, 24),
                         baris_teks("bulan 6 · bunga ±113 rb", HIJAU, 24),
                         baris_teks("bulan 12 · bunga ±18 rb", HIJAU, 24),
                         x=1.7, y=0.1, buff=0.2)
        anu = chip("cicilan tetap = anuitas", KUNING, 30).move_to([4.2, -2.2, 0])
        pas_layar(anu, lebar=0.36)
        tanya = Text("Dari mana angka Rp602.773?", font_size=38, color=KUNING).to_edge(UP, buff=0.5)

        # nilai sekarang: 12 cicilan di garis waktu, masing-masing dibagi 1,03^k
        gw = NumberLine(x_range=[0, 12, 1], length=11.0, color=MUTED, include_numbers=False).shift(DOWN * 0.6)
        angka = VGroup(*[Text(str(k), font_size=18, color=MUTED).next_to(gw.n2p(k), DOWN, buff=0.15) for k in range(13)])
        hari = Text("hari ini", font_size=20, color=HIJAU).next_to(angka[0], DOWN, buff=0.1)
        tinggi = 2.0
        cic = VGroup(*[Rectangle(width=0.5, height=tinggi, fill_color=BIRU, fill_opacity=0.35, stroke_color=BIRU,
                                 stroke_width=2).move_to(gw.n2p(k), aligned_edge=DOWN).shift(UP * 0.05)
                       for k in range(1, 13)])
        nilai = VGroup(*[Rectangle(width=0.5, height=tinggi / 1.03 ** k, fill_color=HIJAU, fill_opacity=0.85,
                                   stroke_width=0).move_to(gw.n2p(k), aligned_edge=DOWN).shift(UP * 0.05)
                         for k in range(1, 13)])
        lab_c = Text("cicilan A setiap bulan", font_size=22, color=BIRU).next_to(cic, UP, buff=0.25).set_x(gw.n2p(6.5)[0])
        f1 = MathTex(r"\frac{A}{1{,}03}", font_size=34, color=HIJAU).next_to(cic[0], UP, buff=0.2)
        f2 = MathTex(r"\frac{A}{1{,}03^{2}}", font_size=34, color=HIJAU).next_to(cic[1], UP, buff=0.2).shift(RIGHT * 0.35)
        f12 = MathTex(r"\frac{A}{1{,}03^{12}}", font_size=34, color=HIJAU).next_to(cic[11], UP, buff=0.2)
        lab_n = Text("nilainya hari ini", font_size=22, color=HIJAU).next_to(gw, UP, buff=0.05).shift(DOWN * 1.15)
        lab_n.next_to(angka, DOWN, buff=0.55)
        jum = MathTex(r"\frac{A}{1{,}03} + \frac{A}{1{,}03^{2}} + \cdots + \frac{A}{1{,}03^{12}} = 6\,\text{jt}",
                      font_size=44, color=TXT).to_edge(UP, buff=1.4)
        deret = Text("deret geometri: setiap suku dikali 1/1,03", font_size=28, color=KUNING).next_to(jum, DOWN, buff=0.45)
        rumus = MathTex(r"A = \frac{P \cdot r}{1 - (1+r)^{-n}}", font_size=60, color=TXT).next_to(deret, DOWN, buff=0.5)
        isi = MathTex(r"= \frac{6\,000\,000 \times 0{,}03}{1 - 1{,}03^{-12}} \approx 602\,773",
                      font_size=44, color=BIRU).next_to(rumus, DOWN, buff=0.45)
        tot = Text("12 × Rp602.773 = Rp7.233.270", font_size=34, color=HIJAU).next_to(isi, DOWN, buff=0.45)

        self.ke(1)  # Tawaran kedua: efektif 3% per bulan.
        self.main(Write(t), FadeIn(ilu), rt=1.0)
        self.ke(2)  # Efektif artinya bunga dihitung dari sisa utang.
        self.main(FadeIn(defin), rt=0.8)
        self.ke(3)  # Bulan pertama, utangmu 6 juta.
        self.main(FadeOut(defin), FadeIn(lab[0]), GrowFromEdge(atas[0], DOWN), FadeIn(b1[0]), rt=0.8)
        self.ke(4)  # 3% = 180 ribu, lebih besar dari flat.
        self.main(FadeIn(lab[1:]), GrowFromEdge(bawah[0], DOWN), Write(b1[1]), FadeIn(b1[2]), rt=1.0)
        self.ke(5)  # Cicilan tetap, ±603 ribu.
        self.main(FadeIn(b1[3]), rt=0.6)
        self.ke(6)  # Sisanya 423 ribu mengurangi utang.
        self.main(FadeIn(b1[4]), rt=0.6)
        self.ke(7)  # Bulan kedua, utang ±5,6 juta.
        self.main(GrowFromEdge(atas[1], DOWN), GrowFromEdge(bawah[1], DOWN), FadeIn(b2[0]), rt=0.8)
        self.ke(8)  # Bunganya ikut turun, porsi pokok makin besar.
        self.main(FadeIn(b2[1]), rt=0.6)
        self.ke(9)  # Begitu terus.
        self.main(LaggedStart(*[AnimationGroup(GrowFromEdge(a, DOWN), GrowFromEdge(b, DOWN))
                                for a, b in zip(atas[2:], bawah[2:])], lag_ratio=0.15), rt=1.3)
        self.ke(10)  # Bulan keenam, bunga ±113 ribu.
        self.main(FadeIn(b2[2]), Indicate(bawah[5], color=HIJAU), rt=0.8)
        self.ke(11)  # Bulan terakhir, ±18 ribu.
        self.main(FadeIn(b2[3]), Indicate(bawah[11], color=HIJAU), rt=0.8)
        self.ke(12)  # Cicilan tetap seperti ini disebut anuitas.
        self.main(FadeIn(anu, scale=1.1), rt=0.6)
        self.ke(13)  # Tapi dari mana angka 603 ribu itu?
        self.ganti(VGroup(t, ilu, atas, bawah, lab, b1, b2, anu), Write(tanya), rt=0.8)
        self.ke(15)  # Setiap cicilan dibayar pada waktu yang berbeda.
        self.main(Create(gw), FadeIn(angka), FadeIn(hari),
                  LaggedStart(*[FadeIn(c, shift=UP * 0.1) for c in cic], lag_ratio=0.08), FadeIn(lab_c), rt=1.6)
        self.ke(16)  # ... satu bulan lagi = uang hari ini ÷ 1,03.
        self.main(FadeIn(nilai[0]), Write(f1), FadeIn(lab_n), rt=1.0)
        self.ke(17)  # ... dua bulan lagi, ÷ 1,03 dua kali.
        self.main(FadeIn(nilai[1]), Write(f2), rt=1.0)
        self.ke(18)  # Begitu seterusnya.
        self.main(LaggedStart(*[FadeIn(n) for n in nilai[2:]], lag_ratio=0.1), Write(f12), rt=1.5)
        self.ke(19)  # Jumlah semua, dinilai ke hari ini = 6 juta.
        self.main(FadeOut(VGroup(tanya, gw, angka, hari, cic, nilai, lab_c, f1, f2, f12, lab_n)), rt=0.5)
        self.main(Write(jum), rt=1.2)
        self.ke(20)  # Penjumlahan itu adalah deret geometri, ...
        self.main(FadeIn(deret), rt=0.6)
        self.ke(21)  # Deret geometri punya rumus jumlah yang rapi.
        self.ke(22)  # Hasilnya: A = P·r / (1 − 1,03^−12).
        self.main(Write(rumus), rt=1.5)
        self.ke(23)  # Masukkan angkanya → 602.773.
        self.main(Write(isi), rt=1.2)
        self.ke(24)  # 12 kali cicilan = 7.233.000.
        self.main(FadeIn(tot, shift=UP * 0.15), rt=0.8)
        self.selesai()


# ---------- S5 ----------
class S5Setara(CicilanVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        tanya = Text("flat 2% = efektif berapa?", font_size=44, color=KUNING).to_edge(UP, buff=0.5)
        ax = Axes(x_range=[2.5, 4.75, 0.5], y_range=[580, 670, 20], x_length=7.6, y_length=4.6,
                  axis_config={"color": MUTED, "include_ticks": True, "tick_size": 0.06})
        ax.to_edge(LEFT, buff=1.1).shift(DOWN * 0.5)
        xl = VGroup(*[Text(f"{v:g}%".replace(".", ","), font_size=18, color=MUTED).next_to(ax.c2p(v, 580), DOWN, buff=0.15)
                      for v in (2.5, 3.0, 3.5, 4.0, 4.5)])
        yl = VGroup(*[Text(f"{v} rb", font_size=18, color=MUTED).next_to(ax.c2p(2.5, v), LEFT, buff=0.15)
                      for v in (580, 600, 620, 640, 660)])
        lx = Text("bunga efektif / bulan", font_size=20, color=MUTED).next_to(xl, DOWN, buff=0.2).align_to(ax.x_axis, RIGHT)
        ly = Text("cicilan anuitas (6 jt, 12 bln)", font_size=20, color=MUTED).next_to(ax.y_axis, UP, buff=0.1).align_to(ax.y_axis, LEFT)
        f = lambda r: anuitas(P0, r / 100, N) / 1000
        kurva = ax.plot(f, x_range=[2.5, 4.5], color=BIRU, stroke_width=4)
        target = DashedLine(ax.c2p(2.5, 620), ax.c2p(4.5, 620), color=KUNING)
        tl = Text("620 rb (cicilan flat 2%)", font_size=20, color=KUNING).next_to(target, UP, buff=0.08).align_to(target, RIGHT)
        sumbu = VGroup(ax, xl, yl, lx, ly)
        susah = teks("tidak bisa diselesaikan\ndengan memindahkan ruas", 26, MUTED).move_to([4.4, 1.6, 0])
        pas_layar(susah, lebar=0.32)
        tebak = Text("tebak → perbaiki", font_size=30, color=TXT).next_to(susah, DOWN, buff=0.35)

        def titik(r, c):
            return Dot(ax.c2p(r, f(r)), color=c, radius=0.09)

        x_k = 2.2
        maks_k = config.frame_width / 2 - 0.35 - x_k
        log = VGroup()
        isi_log = [("3%  → 603 rb", "terlalu kecil", HIJAU), ("4%  → 639 rb", "terlalu besar", MERAH),
                   ("3,5% → 621 rb", "sedikit besar", MERAH)]
        for a, b, c in isi_log:
            log.add(VGroup(Text(a, font_size=24, color=TXT), Text(b, font_size=22, color=c)).arrange(RIGHT, buff=0.3))
        log.arrange(DOWN, aligned_edge=LEFT, buff=0.22)
        if log.width > maks_k:
            log.scale_to_fit_width(maks_k)
        log.move_to([x_k, 0.3, 0], aligned_edge=LEFT)
        d3, d4, d35 = titik(3.0, HIJAU), titik(4.0, MERAH), titik(3.5, MERAH)
        selang = Line(ax.c2p(3.0, 582), ax.c2p(4.0, 582), color=KUNING, stroke_width=8)
        selang2 = Line(ax.c2p(3.0, 582), ax.c2p(3.5, 582), color=KUNING, stroke_width=8)
        selang3 = Line(ax.c2p(3.45, 582), ax.c2p(3.5, 582), color=KUNING, stroke_width=8)
        jaw = titik(3.475, KUNING).scale(1.3)
        jawt = Text("3,48% per bulan", font_size=32, color=KUNING).next_to(log, DOWN, buff=0.45).align_to(log, LEFT)
        bagi = chip("metode bagi dua", KUNING, 26).next_to(jawt, DOWN, buff=0.35).align_to(log, LEFT)
        komp = Text("kalkulator & komputer: cara serupa, versi lebih cepat", font_size=20, color=MUTED)
        if komp.width > maks_k:
            komp.scale_to_fit_width(maks_k)
        komp.next_to(bagi, DOWN, buff=0.2).align_to(log, LEFT)

        setara = VGroup(chip("flat 2%", KUNING, 40), MathTex(r"\approx", font_size=60, color=TXT),
                        chip("efektif 3,48%", MERAH, 40)).arrange(RIGHT, buff=0.4).shift(UP * 1.4)
        vs = VGroup(chip("efektif 3%", HIJAU, 40), Text("lebih murah ✓", font_size=34, color=HIJAU)).arrange(RIGHT, buff=0.4)
        vs.next_to(setara, DOWN, buff=0.6)
        kasar = MathTex(r"\text{efektif} \approx 1{,}7 \times \text{flat}", font_size=52, color=TXT).next_to(vs, DOWN, buff=0.7)
        kk = Text("(cicilan 12 bulan; flat 1–3% → 1,69–1,79×)", font_size=22, color=MUTED).next_to(kasar, DOWN, buff=0.2)
        ilusi = Text("angka flat selalu terlihat lebih kecil dari biaya sebenarnya", font_size=28, color=KUNING)
        pas_layar(ilusi, lebar=0.9).next_to(kk, DOWN, buff=0.45)

        self.ke(1)  # Flat 2% setara efektif berapa?
        self.main(Write(tanya), rt=1.0)
        self.ke(2)  # Cari bunga efektif yang membuat cicilan = 620 ribu.
        self.main(Create(ax), FadeIn(VGroup(xl, yl, lx, ly)), rt=1.0)
        self.main(Create(kurva), Create(target), FadeIn(tl), rt=1.5)
        self.ke(3)  # Tidak bisa diselesaikan dengan memindahkan ruas.
        self.main(FadeIn(susah), rt=0.6)
        self.ke(4)  # Tapi kita bisa menebak, lalu memperbaiki.
        self.main(FadeIn(tebak), rt=0.6)
        self.ke(5)  # Coba 3%: 603 ribu.
        self.main(FadeOut(VGroup(susah, tebak)), FadeIn(d3, scale=1.5), FadeIn(log[0][0]), rt=0.8)
        self.ke(6)  # Terlalu kecil.
        self.main(FadeIn(log[0][1]), rt=0.5)
        self.ke(7)  # Coba 4%: 639 ribu.
        self.main(FadeIn(d4, scale=1.5), FadeIn(log[1][0]), rt=0.8)
        self.ke(8)  # Terlalu besar.
        self.main(FadeIn(log[1][1]), rt=0.5)
        self.ke(9)  # Jawabannya di antara keduanya.
        self.main(Create(selang), rt=0.6)
        self.ke(10)  # Ambil tengahnya, 3,5%: 621 ribu.
        self.main(FadeIn(d35, scale=1.5), FadeIn(log[2][0]), rt=0.8)
        self.ke(11)  # Sedikit terlalu besar.
        self.main(FadeIn(log[2][1]), Transform(selang, selang2), rt=0.6)
        self.ke(12)  # Terus bagi dua → 3,48%.
        self.main(Transform(selang, selang3), rt=0.8)
        self.main(FadeIn(jaw, scale=1.5), FadeIn(jawt), rt=0.8)
        self.ke(13)  # Cara ini disebut metode bagi dua.
        self.main(FadeIn(bagi), rt=0.6)
        self.ke(14)  # Kalkulator & komputer ...
        self.main(FadeIn(komp), rt=0.6)
        self.ke(15)  # Flat 2% sama mahalnya dengan efektif hampir 3,5%.
        self.ganti(VGroup(tanya, sumbu, kurva, target, tl, d3, d4, d35, selang, jaw, log, jawt, bagi, komp),
                   FadeIn(setara), rt=0.8)
        self.ke(16)  # Wajar kalau efektif 3% lebih murah.
        self.main(FadeIn(vs, shift=UP * 0.15), rt=0.8)
        self.ke(17)  # Untuk setahun, efektif ≈ 1,7 × flat.
        self.main(Write(kasar), FadeIn(kk), rt=1.2)
        self.ke(18)  # Angka flat selalu terlihat lebih kecil ...
        self.main(FadeIn(ilusi), rt=0.8)
        self.selesai()


# ---------- S6 ----------
class S6Artinya(CicilanVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Saat membaca tawaran: cek 3 hal")
        c1 = kartu_tag("CEK 1", "total yang dibayar = cicilan × jumlah bulan → bandingkan dengan pinjaman awal", HIJAU, 11.0, 26)
        c2 = kartu_tag("CEK 2", "jenis bunga: flat atau efektif → bandingkan yang sejenis", KUNING, 11.0, 26)
        c3 = kartu_tag("CEK 3", "biaya di luar bunga: administrasi, asuransi", BIRU, 11.0, 26)
        cs = VGroup(c1, c2, c3).arrange(DOWN, buff=0.65)
        pas_layar(cs, lebar=0.9, tinggi=0.62).next_to(t, DOWN, buff=0.45)
        mudah = Text("paling sederhana, paling sulit dikelabui", font_size=22, color=HIJAU).next_to(c1, DOWN, buff=0.15)
        mudah.align_to(c1, RIGHT)

        t2 = judul("Pinjaman daring legal: batas dari OJK")
        hdr = VGroup(Text("Pinjaman konsumtif", font_size=26, color=MUTED), Text("batas per hari", font_size=26, color=MUTED))
        r1 = VGroup(Text("tenor ≤ 6 bulan", font_size=32, color=TXT), Text("0,3%", font_size=40, color=KUNING))
        r2 = VGroup(Text("tenor > 6 bulan", font_size=32, color=TXT), Text("0,2%", font_size=40, color=KUNING))
        tabel = VGroup(hdr, r1, r2)
        for r in tabel:
            r[0].move_to([-4.2, 0, 0], aligned_edge=LEFT)
            r[1].move_to([3.0, 0, 0])
        tabel.arrange(DOWN, buff=0.35, aligned_edge=LEFT).next_to(t2, DOWN, buff=0.5)
        garis = Line(LEFT * 5, RIGHT * 5, color=MUTED, stroke_width=1).next_to(hdr, DOWN, buff=0.15)
        masuk = VGroup(chip("termasuk biaya administrasi ✓", HIJAU, 24),
                       chip("belum termasuk denda", MERAH, 24)).arrange(RIGHT, buff=0.4).next_to(tabel, DOWN, buff=0.45)
        src = sumber("Sumber: SEOJK 19/SEOJK.06/2025; siaran pers OJK SP-214/2024 & SP 76/2025 · aturan per Des 2026")
        pas_layar(src, lebar=0.95).to_corner(DR, buff=0.25)

        h1 = MathTex(r"0{,}3\% \times 30 \text{ hari} = 9\%", font_size=50, color=TXT).shift(UP * 1.8)
        h2 = MathTex(r"\text{Rp}1\,\text{jt} \;\to\; \text{maks. Rp}1{,}09\,\text{jt dalam sebulan}", font_size=42,
                     color=KUNING).next_to(h1, DOWN, buff=0.5)
        h3 = MathTex(r"0{,}3\% \times 365 \approx 109\% \text{ setahun}", font_size=42, color=MERAH).next_to(h2, DOWN, buff=0.5)
        bts = kartu_tag("BATAS LAIN", "seluruh bunga + biaya + denda ≤ 100% pinjaman awal", BIRU, 11.0, 28)
        pas_layar(bts, lebar=0.85).next_to(h3, DOWN, buff=0.5)
        ilegal = VGroup(Text("Pinjaman ilegal tidak mengikuti aturan ini", font_size=34, color=MERAH),
                        Text("cek dulu: terdaftar & berizin di OJK (ojk.go.id)", font_size=30, color=TXT)
                        ).arrange(DOWN, buff=0.35)

        self.ke(1)  # Apa artinya untuk kita?
        self.main(Write(t), rt=1.0)
        self.ke(3)  # Pertama, total yang dibayar.
        self.main(FadeIn(c1, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Paling sederhana, paling sulit dikelabui.
        self.main(FadeIn(mudah), rt=0.6)
        self.ke(6)  # Kedua, jenis bunga.
        self.main(FadeIn(c2, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Ketiga, biaya di luar bunga.
        self.main(FadeIn(c3, shift=UP * 0.2), rt=0.8)
        self.ke(9)  # Sekarang, pinjaman daring.
        self.ganti(VGroup(t, cs, mudah), Write(t2), rt=0.8)
        self.ke(10)  # OJK menetapkan batas.
        self.main(FadeIn(hdr), Create(garis), FadeIn(src), rt=0.8)
        self.ke(11)  # ≤ 6 bulan: 0,3% per hari.
        self.main(FadeIn(r1, shift=UP * 0.15), rt=0.8)
        self.ke(12)  # > 6 bulan: 0,2% per hari.
        self.main(FadeIn(r2, shift=UP * 0.15), rt=0.8)
        self.ke(13)  # Sudah termasuk biaya admin, belum termasuk denda.
        self.main(LaggedStart(*[FadeIn(m, shift=UP * 0.1) for m in masuk], lag_ratio=0.4), rt=1.0)
        self.ke(14)  # 0,3% per hari terdengar kecil.
        self.ganti(VGroup(t2, tabel, garis, masuk), Indicate(src, scale_factor=1.0), rt=0.4)
        self.ke(15)  # Dalam 30 hari = 9%.
        self.main(Write(h1), rt=1.0)
        self.ke(16)  # Pinjam 1 juta → sampai 1,09 juta.
        self.main(Write(h2), rt=1.0)
        self.ke(17)  # Setahun, lebih dari 100%.
        self.main(Write(h3), rt=1.0)
        self.ke(18)  # Batas lain: total ≤ 100% pinjaman awal.
        self.main(FadeIn(bts, shift=UP * 0.2), rt=0.8)
        self.ke(19)  # Pinjaman ilegal tidak mengikuti aturan ini.
        self.ganti(VGroup(h1, h2, h3, bts, src), FadeIn(ilegal[0]), rt=0.8)
        self.ke(20)  # Pastikan terdaftar & berizin di OJK.
        self.main(FadeIn(ilegal[1], shift=UP * 0.15), rt=0.8)
        self.selesai()


# ---------- S7 ----------
class S7Batas(CicilanVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Batas model kita")
        b1 = kartu_tag("BATAS 1", "hanya bunga — biaya administrasi, asuransi, denda bisa mengubah perbandingan", MERAH, 11.5, 24)
        b2 = kartu_tag("BATAS 2", "bunga dianggap tetap — kredit jangka panjang bisa ikut suku bunga pasar", MERAH, 11.5, 24)
        b3 = kartu_tag("BATAS 3", "dibayar tepat waktu sampai lunas — pelunasan cepat/terlambat mengubah total", MERAH, 11.5, 24)
        b4 = kartu_tag("BATAS 4", "tanpa inflasi — Rp1 juta tahun depan ≠ Rp1 juta hari ini", MERAH, 11.5, 24)
        bs = VGroup(b1, b2, b3, b4).arrange(DOWN, buff=0.28)
        pas_layar(bs, lebar=0.92, tinggi=0.7).next_to(t, DOWN, buff=0.4)
        bukan = VGroup(Text("Video ini bukan nasihat keuangan.", font_size=44, color=KUNING),
                       Text("Matematika membantu membaca penawaran dengan jernih.", font_size=30, color=TXT),
                       Text("Keputusan tetap di tangan kita: sesuai kebutuhan & kemampuan membayar.", font_size=26,
                            color=MUTED)).arrange(DOWN, buff=0.45)
        pas_layar(bukan, lebar=0.9)

        self.ke(1)  # Tapi model kita tadi juga disederhanakan.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Pertama, hanya bunga.
        self.main(FadeIn(b1, shift=UP * 0.2), rt=0.8)
        self.ke(4)  # Kedua, bunga tetap.
        self.main(FadeIn(b2, shift=UP * 0.2), rt=0.8)
        self.ke(6)  # Ketiga, tepat waktu sampai lunas.
        self.main(FadeIn(b3, shift=UP * 0.2), rt=0.8)
        self.ke(8)  # Keempat, inflasi.
        self.main(FadeIn(b4, shift=UP * 0.2), rt=0.8)
        self.ke(10)  # Video ini bukan nasihat keuangan.
        self.ganti(VGroup(t, bs), FadeIn(bukan[0]), rt=0.8)
        self.ke(11)  # Matematika membantu membaca penawaran ...
        self.main(FadeIn(bukan[1]), rt=0.8)
        self.ke(12)  # Keputusan tetap di tangan kita ...
        self.main(FadeIn(bukan[2]), rt=0.8)
        self.selesai()


# ---------- S8 ----------
class S8PetaMateri(CicilanVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD", HIJAU), ("SMP", BIRU), ("SMA", KUNING), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=1.5, height=0.7 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=24, color=TXT).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.32, tinggi=0.45).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        kanan_x = float(anak.get_right()[0]) + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def baris(m, ref, buff):
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m.next_to(ref, DOWN, buff=buff).align_to(np.array([kanan_x, 0, 0]), LEFT)

        def pasang(rumus, ket, c=MUTED):
            return VGroup(rumus, Text(ket, font_size=22, color=c)).arrange(RIGHT, buff=0.3)

        y0 = Dot().move_to([kanan_x, t.get_bottom()[1] - 0.2, 0]).set_opacity(0)
        sd = baris(Text("SD: persen", font_size=26, color=HIJAU), y0, 0.15)
        sd2 = baris(pasang(MathTex(r"2\% \times 6\,\text{jt}", font_size=36, color=TXT), "dasar setiap bunga"), sd, 0.12)
        smp = baris(Text("SMP: aritmetika sosial — bunga tunggal", font_size=26, color=BIRU), sd2, 0.3)
        smp2 = baris(pasang(MathTex(r"B = M \cdot i \cdot t", font_size=36, color=TXT), "selalu dari modal awal"), smp, 0.12)
        sma = baris(Text("SMA: barisan & deret geometri", font_size=26, color=KUNING), smp2, 0.3)
        sma2 = baris(pasang(MathTex(r"M_t = M(1+i)^t", font_size=36, color=TXT), "bunga majemuk & anuitas"), sma, 0.12)
        kul = baris(Text("Kuliah: matematika keuangan, nilai waktu dari uang", font_size=26, color=MERAH), sma2, 0.3)
        kul2 = baris(pasang(MathTex(r"f(r) = 0", font_size=36, color=TXT),
                            "metode numerik: bagi dua, Newton"), kul, 0.12)
        daftar = VGroup(sd, sd2, smp, smp2, sma, sma2, kul, kul2)
        if daftar.get_bottom()[1] < -config.frame_height / 2 + 0.3:
            daftar.shift(UP * (-config.frame_height / 2 + 0.3 - daftar.get_bottom()[1]))

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, persen.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Dasar setiap bunga.
        self.main(FadeIn(sd2), rt=0.8)
        self.ke(4)  # SMP: aritmetika sosial, bunga tunggal.
        self.main(Indicate(anak[1]), FadeIn(smp), rt=0.8)
        self.main(FadeIn(smp2), rt=0.8)
        self.ke(5)  # SMA: barisan & deret geometri.
        self.main(Indicate(anak[2]), FadeIn(sma), rt=0.8)
        self.ke(6)  # Bunga majemuk & anuitas.
        self.main(FadeIn(sma2), rt=0.8)
        self.ke(7)  # Kuliah: matematika keuangan.
        self.main(Indicate(anak[3]), FadeIn(kul), rt=0.8)
        self.ke(8)  # Metode numerik: bagi dua & Newton.
        self.main(FadeIn(kul2), rt=0.8)
        self.selesai()


# ---------- S9 ----------
class S9Penutup(CicilanVO):
    KODE = "S9"

    def construct(self):
        self.mulai()
        inti = VGroup(Text("Angka bunga lebih kecil", font_size=40, color=TXT),
                      Text("≠ pasti lebih murah", font_size=40, color=KUNING)).arrange(DOWN, buff=0.3).shift(UP * 1.0)
        dua = VGroup(chip("dari mana bunga dihitung?", TXT, 28), chip("berapa total yang dibayar?", TXT, 28)
                     ).arrange(RIGHT, buff=0.5).next_to(inti, DOWN, buff=0.7)
        pas_layar(dua, lebar=0.9)
        gil = Text("Giliranmu:", font_size=36, color=MUTED).to_edge(UP, buff=0.5)
        info = Text("Pinjam Rp5 juta · 12 bulan", font_size=34, color=TXT).next_to(gil, DOWN, buff=0.35)
        A = kartu_tawaran("Tawaran A", "flat 1,5%", KUNING, w=5.0, size_b=44)
        B = kartu_tawaran("Tawaran B", "efektif 2,5%", BIRU, w=5.0, size_b=44)
        AB = VGroup(A, B).arrange(RIGHT, buff=1.0).next_to(info, DOWN, buff=0.45)
        pas_layar(AB, lebar=0.85)
        tanya = Text("Mana yang total bayarnya lebih kecil?", font_size=34, color=KUNING).next_to(AB, DOWN, buff=0.4)
        tulis = Text("Tulis jawaban & caramu di kolom komentar", font_size=26, color=MUTED).next_to(tanya, DOWN, buff=0.25)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Ada Matematikanya", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Angka bunga yang lebih kecil belum tentu lebih murah.
        self.main(FadeIn(inti, shift=UP * 0.2), rt=1.0)
        self.ke(2)  # Yang menentukan: dari mana dihitung, total yang dibayar.
        self.main(LaggedStart(*[FadeIn(c, shift=UP * 0.15) for c in dua], lag_ratio=0.4), rt=1.2)
        self.ke(3)  # Sekarang giliranmu.
        self.ganti(VGroup(inti, dua), FadeIn(gil), rt=0.6)
        self.ke(4)  # Pinjam 5 juta, 12 bulan.
        self.main(FadeIn(info), rt=0.8)
        self.ke(5)  # A: flat 1,5%.
        self.main(FadeIn(A, shift=UP * 0.2), rt=0.8)
        self.ke(6)  # B: efektif 2,5%.
        self.main(FadeIn(B, shift=UP * 0.2), rt=0.8)
        self.ke(7)  # Mana yang total bayarnya lebih kecil?
        self.main(FadeIn(tanya), rt=0.8)
        self.ke(8)  # Tulis jawaban dan caramu di kolom komentar.
        self.main(FadeIn(tulis), rt=0.6)
        self.ke(9)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua episode)
        self.ganti(VGroup(gil, info, AB, tanya, tulis), FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


# ---------- S10 ----------
class S10Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "cicilan"
    KODE = "S10"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Otoritas Jasa Keuangan (2025). SEOJK No. 19/SEOJK.06/2025 tentang Penyelenggaraan Layanan Pendanaan\n"
            "    Bersama Berbasis Teknologi Informasi (abstrak & FAQ), ojk.go.id.",
            "OJK (2024). Siaran Pers SP-214/GKPB/OJK/XII/2024: Penyesuaian batasan manfaat ekonomi LPBBTI.",
            "OJK (2025). Siaran Pers SP 76/OJK/GKPB/V/2025: Pengaturan bunga pinjaman daring untuk lindungi konsumen.",
            "Baker McKenzie (2025). Indonesia: OJK issues SEOJK 19/2025 — Sharpening P2P oversight.",
            "Kellison, S. G. (2009). The Theory of Interest, edisi ke-3. McGraw-Hill.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=22, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.25)
        catatan = VGroup(
            Text("Angka cicilan Rp6 juta & Rp5 juta = ilustrasi, tanpa merek/toko/aplikasi. Aturan OJK per Desember 2026.",
                 font_size=18, color=MUTED),
            Text("Bukan nasihat keuangan. Narasi menggunakan suara AI · tautan di deskripsi", font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.4)
        pas_layar(isi, lebar=0.92, tinggi=0.8).next_to(t, DOWN, buff=0.35)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.12), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


# ---------- Shorts ----------
class ShortsCicilan(CicilanVO):
    """Shorts 9:16 = VO S1 kalimat 1–12, lalu kartu penutup tanpa VO (T12-D06).
    Render: uv run manim -qh -r 1080,1920 episodes/cicilan/cicilan.py ShortsCicilan"""
    KODE = "SHORTS"
    EKOR = 4.0

    def cues(self):
        p = jalur.cues(self.EPISODE)
        d = json.loads(p.read_text())
        s1 = d["S1"]
        a1 = s1["kalimat"][12]
        self.potong = (0.0, a1)
        kal = s1["kalimat"][:12]
        d["ShortsCicilan"] = {"susunan": [["S1", 1, 12]], "kalimat": kal, "total": round(a1, 2), "jeda": s1["jeda"][:12]}
        p.write_text(json.dumps(d, indent=1))
        return kal, a1

    def mulai(self):
        self.t = 0.0
        self.kal, self.total = self.cues()
        if PAKAI_SUARA:
            vo = jalur.vo(self.EPISODE)
            out = vo / "SHORTS.wav"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(vo / "S1.wav"), "-t", str(self.potong[1]),
                            str(out)], check=True)
            self.add_sound(str(out))

    def construct(self):
        self.mulai()
        hp = ponsel(0.9, TXT)
        info = VGroup(Text("Ponsel Rp6 juta", font_size=30, color=TXT),
                      Text("dicicil 12 bulan", font_size=24, color=MUTED)).arrange(DOWN, aligned_edge=LEFT, buff=0.1)
        atas = VGroup(hp, info).arrange(RIGHT, buff=0.3)
        pas_layar(atas, lebar=0.85).to_edge(UP, buff=0.5)
        ilu = Text("angka ilustrasi", font_size=16, color=MUTED).next_to(atas, DOWN, buff=0.15)
        A = kartu_tawaran("Tawaran 1", "2%", KUNING, w=3.6, size_b=52)
        B = kartu_tawaran("Tawaran 2", "3%", BIRU, w=3.6, size_b=52)
        AB = VGroup(A, B).arrange(DOWN, buff=0.35)
        pas_layar(AB, lebar=0.8, tinggi=0.42).next_to(ilu, DOWN, buff=0.3)
        tA = Text(rp(7_440_000), font_size=28, color=TXT)
        tB = Text(rp(7_233_270), font_size=28, color=TXT)
        tot = VGroup(VGroup(Text("total 2%:", font_size=22, color=MUTED), tA).arrange(RIGHT, buff=0.2),
                     VGroup(Text("total 3%:", font_size=22, color=MUTED), tB).arrange(RIGHT, buff=0.2)
                     ).arrange(DOWN, buff=0.2, aligned_edge=LEFT)
        pas_layar(tot, lebar=0.85).next_to(AB, DOWN, buff=0.3)
        di_atas_zona_bawah(tot)
        tanya = Text("Mana yang\nlebih murah?", font_size=34, color=TXT, line_spacing=0.8).next_to(AB, DOWN, buff=0.3)
        di_atas_zona_bawah(tanya)
        fA = chip("flat", KUNING, 26).move_to(A[1])
        fB = chip("efektif", BIRU, 26).move_to(B[1])
        akhir = VGroup(Text("2% bisa lebih\nmahal dari 3%.", font_size=40, color=TXT, line_spacing=0.8),
                       Text("Apa bedanya flat\ndan efektif?", font_size=36, color=KUNING, line_spacing=0.8),
                       Text("Video lengkap:\nAda Matematikanya #4", font_size=26, color=MUTED, line_spacing=0.8)
                       ).arrange(DOWN, buff=0.6)
        pas_layar(akhir, lebar=0.9)

        self.ke(1)  # Ponsel 6 juta, 12 bulan.
        self.main(FadeIn(atas), FadeIn(ilu), rt=0.8)
        self.ke(3)  # 2% per bulan.
        self.main(FadeIn(A, shift=UP * 0.2), rt=0.6)
        self.ke(4)  # 3% per bulan.
        self.main(FadeIn(B, shift=UP * 0.2), rt=0.6)
        self.ke(5)  # Mana yang lebih murah?
        self.main(FadeIn(tanya), rt=0.5)
        self.ke(6)  # Banyak orang memilih 2%.
        self.main(Indicate(A[2], color=KUNING), rt=0.8)
        self.ke(8)  # Hitung total yang dibayar.
        self.main(FadeOut(tanya), rt=0.4)
        self.ke(9)  # 2%: 7.440.000.
        self.main(FadeIn(tot[0]), rt=0.6)
        self.ke(10)  # 3%: ±7.233.000.
        self.main(FadeIn(tot[1]), rt=0.6)
        self.ke(11)  # 3% justru lebih murah.
        self.efek("pop")
        self.main(tB.animate.set_color(HIJAU), B[0].animate.set_color(HIJAU), rt=0.6)
        self.ke(12)  # flat, atau efektif.
        self.main(FadeOut(A[1]), FadeOut(B[1]), FadeIn(fA, scale=1.2), FadeIn(fB, scale=1.2), rt=0.8)
        self.selesai()
        self.main(FadeOut(VGroup(atas, ilu, A[0], A[2:], B[0], B[2:], fA, fB, tot)), FadeIn(akhir), rt=0.8)
        self.wait(self.EKOR - 0.8)


# ---------- Thumbnail ----------
class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s episodes/cicilan/cicilan.py Thumbnail"""

    def construct(self):
        a = Text("2%", font_size=150, color=KUNING, weight=BOLD)
        gt = Text(">", font_size=130, color=TXT)
        b = Text("3%", font_size=150, color=BIRU, weight=BOLD)
        baris_ = VGroup(a, gt, b).arrange(RIGHT, buff=0.5).shift(UP * 0.9)
        la = Text("flat", font_size=40, color=KUNING).next_to(a, DOWN, buff=0.2)
        lb = Text("efektif", font_size=40, color=BIRU).next_to(b, DOWN, buff=0.2)
        tanya = Text("Bunga lebih kecil, cicilan lebih mahal?", font_size=48, color=TXT)
        pas_layar(tanya, lebar=0.9).next_to(VGroup(la, lb), DOWN, buff=0.7)
        merek = Text("Ada Matematikanya", font_size=36, color=KUNING).to_corner(DR, buff=0.5)
        self.add(baris_, la, lb, tanya, merek)
