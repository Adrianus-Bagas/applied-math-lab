"""Video contoh T04 — Mg 3: proyeksi b ke ruang kolom A (uji format).

Satu data dipakai di semua scene supaya 2D dan 3D bertemu:
  harga beras 3 bulan (ILUSTRASI, kenaikan dalam ratus Rp/kg di atas harga dasar): b = (1, 2, 2) pada t = 1, 2, 3.
  Model garis y = c + m t  ->  A = [[1,1],[1,2],[1,3]], x = (c, m).
  A^T A = [[3,6],[6,14]], A^T b = (5, 11)  ->  x̂ = (2/3, 1/2)
  p = A x̂ = (7/6, 5/3, 13/6),  e = b - p = (-1/6, 1/3, -1/6),  A^T e = 0,  ||e||² = 1/6.
Scene 1D (S2) memakai a = (3, 1), b = (1, 2): p = ½ a = (1,5; 0,5), e = (-0,5; 1,5).

Draf satu scene : PYTHONPATH=video uv run manim -ql video/mg03_proyeksi/mg03_proyeksi.py S2Garis
Mode VO (T05b)  : S1 sudah (naskah.txt + cues.json); S2–S5 masih mode lama sampai VO-nya direkam (setelah 4 Jan 2027).
Lewat Telegram  : bmt video mg03_proyeksi [S2Garis]   ·   final: bmt final mg03_proyeksi
Urutan scene    : S1Masalah S2Garis S3Bidang S4Data S5Ringkas (prefiks S<n> menentukan urutan gabung)
"""
import numpy as np
from manim import *

from bmt_anim import *

A1 = np.array([1.0, 1.0, 1.0])
A2 = np.array([1.0, 2.0, 3.0])
B = np.array([1.0, 2.0, 2.0])
XHAT = np.array([2 / 3, 1 / 2])
P = XHAT[0] * A1 + XHAT[1] * A2           # (7/6, 5/3, 13/6)
E = B - P                                 # (-1/6, 1/3, -1/6)
GESER_3D = np.array([1.863, 3.024, 1.242])   # S3: geseran dunia 3D (lihat komentar di S3Bidang)
BATAS_S2 = 1.3                            # S2: bidang di kiri, rumus di kanan garis x = 1,3


def bidang_data(t_max=4.2, y_max=3.2):
    ax = Axes(x_range=[0, t_max, 1], y_range=[0, y_max, 1], x_length=7.5, y_length=4.2,
              axis_config={"color": MUTED, "include_numbers": True, "font_size": 24},
              tips=False)
    lx = teks("bulan t", 22, MUTED).next_to(ax.x_axis, DOWN, buff=0.35).align_to(ax.x_axis, RIGHT)
    ly = teks("kenaikan (ratus Rp/kg)", 22, MUTED).next_to(ax.y_axis, UP, buff=0.15).align_to(ax.y_axis, LEFT)
    return ax, VGroup(lx, ly)


# =====================================================================
class S1Masalah(SceneBMT):
    """Mode VO (T05b): 12 kalimat naskah ## S1. Nomor di komentar = kalimat di naskah.txt."""

    def construct(self):
        self.mulai()
        self.judul("Kenapa proyeksi?")                       # 1 mencatat harga beras tiga bulan
        ax, lab = bidang_data()
        ilus = teks("data ilustrasi", 18, MUTED).next_to(ax, RIGHT, buff=0.3).align_to(ax, UP)
        self.area(VGroup(ax, lab, ilus))
        titik = VGroup(*[Dot(ax.c2p(t, y), color=KUNING, radius=0.08) for t, y in zip([1, 2, 3], B)])
        self.play(Create(ax), FadeIn(lab), FadeIn(ilus), run_time=1.2)

        self.ke(2)                                            # naik satu, dua, dua
        self.play(LaggedStart(*[GrowFromCenter(d) for d in titik], lag_ratio=0.5), run_time=1.5)
        self.ket("Data: 1, 2, 2")

        self.ke(3)                                            # garis tren y = c + m t
        self.ket("Tren: y = c + mt")

        # garis dipotong agar tidak melewati batas atas sumbu (y ≤ 3): y = t berhenti di t = 3
        self.ke(4)                                            # lewat titik 1 dan 2, meleset di titik 3
        garis = ax.plot(lambda t: 0 + 1 * t, x_range=[0, 3], color=MERAH, stroke_width=3)
        self.play(Create(garis), run_time=1.0)
        self.ket("Meleset di titik 3")

        self.ke(5)                                            # garis lain meleset di titik lain
        g2 = ax.plot(lambda t: 1 + 0.5 * t, x_range=[0, 4], color=MERAH, stroke_width=3)
        self.play(Transform(garis, g2), run_time=0.8)
        self.ket("Meleset di titik lain")

        self.ke(6)                                            # tidak ada garis yang lewat ketiganya
        self.ket("Tidak ada garis yang pas", warna=MERAH)

        sistem = rumus(r"\begin{aligned} c + 1m &= 1\\ c + 2m &= 2\\ c + 3m &= 2 \end{aligned}", 36)
        mat = rumus(r"\underbrace{\begin{bmatrix}1&1\\1&2\\1&3\end{bmatrix}}_{A}"
                    r"\begin{bmatrix}c\\m\end{bmatrix}=\underbrace{\begin{bmatrix}1\\2\\2\end{bmatrix}}_{\mathbf b}", 36)
        grup = VGroup(sistem, mat).arrange(RIGHT, buff=1.0)
        tanya = teks("Lalu x mana yang paling dekat?", 30, KUNING).next_to(grup, DOWN, buff=0.7)
        self.area(VGroup(grup, tanya))

        self.ke(7)                                            # tiga persamaan, dua bilangan
        self.play(FadeOut(VGroup(ax, lab, titik, garis, ilus)), run_time=0.5)
        self.play(Write(sistem), run_time=1.2)
        self.ket("3 persamaan, 2 bilangan")

        self.ke(8)                                            # bentuk matriks A x = b
        self.play(Write(mat), run_time=1.2)
        self.ket("Ax = b")

        self.ke(9)                                            # tidak punya solusi
        self.ket("Tidak ada solusi", warna=MERAH)

        self.ke(10)                                           # x mana yang paling dekat?
        self.play(FadeIn(tanya, shift=UP * 0.2), run_time=0.6)

        self.ke(11)                                           # ganti b dengan titik terdekat yang tercapai
        self.ket("Ganti b dengan titik terdekat")

        self.ke(12)                                           # itulah proyeksi
        self.ket("Proyeksi", warna=KUNING)
        self.tutup()


# =====================================================================
class S2Garis(SceneBMT):
    """Proyeksi ke satu vektor di R²: p meminimumkan jarak, galat tegak lurus."""

    def construct(self):
        self.judul("Proyeksi ke satu arah")
        bid = NumberPlane(x_range=[-1, 4.5, 1], y_range=[-1, 3, 1], x_length=7.5, y_length=5.45,
                          background_line_style={"stroke_color": MUTED, "stroke_opacity": 0.25},
                          axis_config={"stroke_color": MUTED})
        self.kolom_kiri(bid, batas=BATAS_S2)
        a = np.array([3.0, 1.0]); b = np.array([1.0, 2.0]); p = 0.5 * a
        c2 = lambda v: bid.c2p(v[0], v[1])
        garis = Line(c2(-0.3 * a), c2(1.4 * a), color=MUTED, stroke_width=2)
        va = Arrow(c2([0, 0]), c2(a), buff=0, color=BIRU, stroke_width=5)
        vb = Arrow(c2([0, 0]), c2(b), buff=0, color=KUNING, stroke_width=5)
        la = rumus(r"\mathbf a", 34, BIRU).next_to(va.get_end(), DR, buff=0.1)
        lb = rumus(r"\mathbf b", 34, KUNING).next_to(vb.get_end(), UL, buff=0.1)
        self.play(Create(bid), run_time=0.8)
        self.play(GrowArrow(va), FadeIn(la), Create(garis), run_time=1.0)
        self.play(GrowArrow(vb), FadeIn(lb), run_time=0.8)
        self.ket("Di garis searah a, titik mana yang paling dekat ke b?")

        # titik kandidat y = s·a bergerak; jarak ||b - y|| dicatat
        s = ValueTracker(1.2)
        titik = always_redraw(lambda: Dot(c2(s.get_value() * a), color=UNGU, radius=0.09))
        tali = always_redraw(lambda: DashedLine(c2(s.get_value() * a), c2(b), color=UNGU, stroke_width=3))
        # angka berubah tiap frame: pakai Text (Pango, murah), bukan MathTex (kompilasi LaTeX per frame)
        kiri = rumus(r"\lVert \mathbf b - s\mathbf a\rVert =", 32, UNGU)
        kiri.move_to([BATAS_S2 + 0.4 + kiri.width / 2, KONTEN_ATAS - 0.5, 0])
        koma = lambda v: f"{v:.2f}".replace(".", ",")
        jarak = VGroup(kiri, always_redraw(lambda: teks(koma(np.linalg.norm(b - s.get_value() * a)), 30, UNGU)
                                           .next_to(kiri, RIGHT, buff=0.2)))
        nilai_s = always_redraw(lambda: teks("s = " + koma(s.get_value()), 28, MUTED)
                                .next_to(kiri, DOWN, aligned_edge=LEFT, buff=0.3))
        self.play(FadeIn(titik), Create(tali), FadeIn(jarak), FadeIn(nilai_s), run_time=0.8)
        self.play(s.animate.set_value(-0.1), run_time=2.5, rate_func=smooth)
        self.play(s.animate.set_value(0.5), run_time=1.8, rate_func=smooth)
        self.ket("Jarak terkecil di s = 0,5. Perhatikan sudut di titik itu.", tahan=2.4)

        siku = RightAngle(Line(c2(p), c2(1.3 * a)), Line(c2(p), c2(b)), length=0.28, color=TXT, quadrant=(1, 1))
        self.play(Create(siku), run_time=0.6)
        self.ket("Galat e = b − p tegak lurus a. Inilah ciri proyeksi ortogonal.", tahan=2.8)

        rumus_p = VGroup(
            rumus(r"\mathbf a\cdot(\mathbf b - s\mathbf a)=0", 34),
            rumus(r"\Rightarrow\ s=\frac{\mathbf a\cdot\mathbf b}{\mathbf a\cdot\mathbf a}=\frac{5}{10}", 34),
            rumus(r"\mathbf p=\tfrac12\mathbf a=(1{,}5;\ 0{,}5)", 34, HIJAU),
        ).arrange(DOWN, aligned_edge=LEFT, buff=0.3)
        self.kolom_kanan(rumus_p, batas=BATAS_S2)
        rumus_p.align_to(kiri, LEFT).next_to(kiri, DOWN, buff=0.9, coor_mask=UP)
        self.play(FadeOut(nilai_s), Write(rumus_p[0]), run_time=1.0)
        self.ket("Syarat tegak lurus: hasil kali titik a dengan galat sama dengan nol.")
        self.play(Write(rumus_p[1]), run_time=1.0)
        self.play(Write(rumus_p[2]), run_time=0.8)

        # bukti visual: Pythagoras
        self.ket("Kenapa minimum? Untuk y lain di garis: ‖b − y‖² = ‖e‖² + ‖p − y‖² ≥ ‖e‖².", tahan=4.0)
        self.play(s.animate.set_value(1.1), run_time=1.2)
        segitiga = Polygon(c2(b), c2(p), c2(1.1 * a), color=HIJAU, stroke_width=2, fill_opacity=0.15, fill_color=HIJAU)
        self.play(FadeIn(segitiga), run_time=0.6)
        self.ket("Sisi miring selalu lebih panjang dari sisi tegak. Itulah buktinya (Pythagoras).", tahan=3.2)
        self.tutup()


# =====================================================================
class S3Bidang(SceneBMT3D):
    """Ruang kolom A = bidang di R³; p = proyeksi b; e tegak lurus bidang."""

    def construct(self):
        sk = 1.035  # skala satuan sumbu (1,15 × 0,9)
        ax = ThreeDAxes(x_range=[0, 3, 1], y_range=[0, 3, 1], z_range=[0, 3, 1],
                        x_length=3 * sk, y_length=3 * sk, z_length=3 * sk,
                        axis_config={"color": MUTED, "stroke_width": 2})
        # Penempatan: kamera TIDAK digeser/di-zoom (frame_center & zoom ikut menggeser judul, keterangan,
        # dan kotak rumus yang fixed_in_frame). Yang digeser adalah dunia 3D-nya.
        # ThreeDAxes menaruh (0,0,0) di ORIGIN; geseran GESER_3D dihitung dengan rumus proyeksi
        # ThreeDCamera (phi 68°, theta -40° -> -10°): objek 3D tetap di x ∈ [-4,0; 0,2], y ∈ [-2,65; 2,5]
        # -> bebas dari pita judul (y > 3,0), pita keterangan (y < -3,05), kolom rumus (x > 1,2).
        ax.shift(-GESER_3D)
        self.set_camera_orientation(phi=68 * DEGREES, theta=-40 * DEGREES)
        c3 = lambda v: ax.c2p(*v)
        self.judul("Ruang kolom: semua A x yang mungkin")

        # bidang = himpunan c·a1 + m·a2 (potongan jajaran genjang)
        # potongan bidang c ∈ [-0,2; 1,3], m ∈ [-0,1; 0,8]: memuat p (c = 2/3, m = 1/2), tidak menjulang ke judul
        sudut = [c3(-0.2 * A1 - 0.1 * A2), c3(1.3 * A1 - 0.1 * A2), c3(1.3 * A1 + 0.8 * A2), c3(-0.2 * A1 + 0.8 * A2)]
        bidang = Polygon(*sudut, stroke_color=BIRU, stroke_width=1, fill_color=BIRU, fill_opacity=0.18)
        v1 = Arrow3D(c3([0, 0, 0]), c3(A1), color=BIRU, thickness=0.015)
        v2 = Arrow3D(c3([0, 0, 0]), c3(A2), color=BIRU, thickness=0.015)
        self.play(Create(ax), run_time=1.0)
        self.play(Create(v1), Create(v2), run_time=1.0)
        self.ket("Dua kolom A: a₁ = (1, 1, 1) dan a₂ = (1, 2, 3).")
        self.play(FadeIn(bidang), run_time=1.0)
        self.ket("Semua c·a₁ + m·a₂ membentuk sebuah bidang: ruang kolom A.")

        vb = Arrow3D(c3([0, 0, 0]), c3(B), color=KUNING, thickness=0.018)
        self.play(Create(vb), run_time=0.8)
        self.ket("b = (1, 2, 2) tidak terletak di bidang itu. Karena itu Ax = b mustahil.")

        # putaran kamera terkendali (bukan ambient), supaya batas layar bisa dihitung di depan
        self.move_camera(theta=-25 * DEGREES, run_time=2.0)
        titik_p = Dot3D(c3(P), color=HIJAU, radius=0.07)
        vp = Arrow3D(c3([0, 0, 0]), c3(P), color=HIJAU, thickness=0.018)
        ve = DashedLine(c3(P), c3(B), color=MERAH, stroke_width=4)
        self.play(Create(vp), FadeIn(titik_p), run_time=1.0)
        self.play(Create(ve), run_time=0.8)
        self.ket("Jatuhkan garis tegak dari b ke bidang. Titik kakinya p = A x̂.", tahan=3.0)
        self.move_camera(theta=-10 * DEGREES, run_time=2.0)
        self.ket("Galat e = b − p tegak lurus SELURUH bidang, jadi tegak lurus setiap kolom.", tahan=3.4)

        persamaan = VGroup(
            rumus(r"\mathbf a_1\cdot\mathbf e=0,\quad \mathbf a_2\cdot\mathbf e=0", 34),
            rumus(r"\iff A^{\top}(\mathbf b-A\hat{\mathbf x})=\mathbf 0", 34),
            rumus(r"\iff A^{\top}A\,\hat{\mathbf x}=A^{\top}\mathbf b", 38, HIJAU),
        ).arrange(DOWN, aligned_edge=LEFT, buff=0.3)
        self.kolom_kanan(persamaan, batas=1.2)
        kotak = SurroundingRectangle(persamaan, color=MUTED, buff=0.2, fill_color=BG, fill_opacity=0.85,
                                     stroke_width=1)
        self.add_fixed_in_frame_mobjects(kotak, persamaan)
        self.remove(kotak, persamaan)
        self.play(FadeIn(kotak), Write(persamaan[0]), run_time=1.0)
        self.play(Write(persamaan[1]), run_time=1.0)
        self.play(Write(persamaan[2]), run_time=1.0)
        self.ket("Itulah persamaan normal. Galat tegak lurus memberi rumus kuadrat terkecil.", tahan=3.4)
        self.wait(2)
        self.tutup()


# =====================================================================
class S4Data(SceneBMT):
    """Kembali ke data: x̂ = (2/3, 1/2), galat = residual vertikal."""

    def construct(self):
        self.judul("Kembali ke harga beras")
        hitung = VGroup(
            rumus(r"A^{\top}A=\begin{bmatrix}3&6\\6&14\end{bmatrix},\quad A^{\top}\mathbf b=\begin{bmatrix}5\\11\end{bmatrix}", 32),
            rumus(r"\hat{\mathbf x}=\begin{bmatrix}\hat c\\ \hat m\end{bmatrix}=\begin{bmatrix}2/3\\1/2\end{bmatrix}", 32, HIJAU),
        ).arrange(DOWN, buff=0.35)
        jk = rumus(r"\lVert\mathbf e\rVert^2=\tfrac1{36}+\tfrac4{36}+\tfrac1{36}=\tfrac16", 32, MERAH)
        jk.next_to(hitung, DOWN, buff=0.5)
        self.kolom_kanan(VGroup(hitung, jk), batas=0.9)
        ax, lab = bidang_data()
        self.kolom_kiri(VGroup(ax, lab), batas=0.9)
        titik = VGroup(*[Dot(ax.c2p(t, y), color=KUNING, radius=0.08) for t, y in zip([1, 2, 3], B)])
        self.play(Create(ax), FadeIn(lab), FadeIn(titik), run_time=1.0)
        self.play(Write(hitung[0]), run_time=1.2)
        self.ket("Hitung A transpos A dan A transpos b dari data.")
        self.play(Write(hitung[1]), run_time=1.0)
        self.ket("Selesaikan sistem 2×2: c = 2/3, m = 1/2.")

        garis = ax.plot(lambda t: 2 / 3 + t / 2, x_range=[0, 4], color=HIJAU, stroke_width=4)
        self.play(Create(garis), run_time=1.0)
        res = VGroup(*[Line(ax.c2p(t, y), ax.c2p(t, 2 / 3 + t / 2), color=MERAH, stroke_width=4)
                       for t, y in zip([1, 2, 3], B)])
        self.play(LaggedStart(*[Create(r) for r in res], lag_ratio=0.3), run_time=1.0)
        self.ket("Garis merah = komponen vektor galat e = (−1/6, 1/3, −1/6).", tahan=3.0)
        self.play(Write(jk), run_time=1.0)
        self.ket("Jumlah kuadrat galat ini adalah yang terkecil di antara SEMUA garis.", tahan=3.0)
        self.ket("Kuadrat terkecil = proyeksi b ke ruang kolom A. Satu gambar, dua bahasa.", tahan=3.2, warna=KUNING)
        self.tutup()


# =====================================================================
class S5Ringkas(SceneBMT):
    def construct(self):
        self.judul("Yang dibawa ke buku catatan")
        k = kartu(
            teks("1.  Ax = b mustahil  →  cari p = A x̂ terdekat ke b.", 28),
            teks("2.  Galat e = b − p tegak lurus ruang kolom:  Aᵀe = 0.", 28),
            teks("3.  Persamaan normal:  AᵀA x̂ = Aᵀb.", 28, HIJAU),
            teks("4.  Minimum karena Pythagoras: ‖b − y‖² = ‖e‖² + ‖p − y‖².", 28),
            teks("Dipakai lagi: regresi (Mg 11), Kalman (Mg 23), GP (Mg 28).", 24, MUTED),
        )
        self.area(k)
        self.play(FadeIn(k[0]), run_time=0.5)
        for baris in k[1]:
            self.play(FadeIn(baris, shift=RIGHT * 0.2), run_time=0.6)
            self.wait(1.6)
        self.wait(3)
        self.tutup()
