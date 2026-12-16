"""Gambar postingan YouTube (1:1, 1080×1080) — Matematika untuk Indonesia.

Satu kelas = satu gambar. Render (PNG di media/images/postingan/):
    uv run --project ../media --extra render manim -qh -s -r 1080,1080 tools/postingan.py PostDBD

Struktur:
    PostinganBase  → kepala (serial + label), pertanyaan, area isi, kartu jawaban, kaki
    Post<Topik>    → isi atribut teks + override isi() untuk visual khusus topik

Warna & font: samakan dengan media/src/media/animasi/kanal.py bila berbeda (cukup ubah blok TEMA).
"""

from manim import *

# ── Kanvas persegi (lihat T7-D08: -r saja tidak mengubah lebar frame) ──
config.pixel_width = 1080
config.pixel_height = 1080
config.frame_width = 8
config.frame_height = 8

# ── TEMA ──
LATAR = "#0F172A"
PANEL = "#1F2230"
TEKS = "#E2E8F0"
REDUP = "#9AA0AE"
AKSEN = "#F5B841"
MERAH = "#EF4444"
HIJAU = "#22C55E"
BIRU = "#38BDF8"

# Zona vertikal (frame 8 × 8, y = -4 … 4)
Y_KEPALA = 3.45
Y_TANYA = 2.55
ISI_ATAS, ISI_BAWAH = 1.85, -1.25  # sisakan ruang untuk lencana label
Y_JAWAB = -2.25
Y_KAKI = -3.55
LEBAR = 7.2


def t(s, size=26, warna=TEKS, bold=False, maks=LEBAR):
    """Teks satu/multi baris; diperkecil otomatis bila melebihi `maks`."""
    m = Text(
        s,
        font_size=size,
        color=warna,
        weight=BOLD if bold else NORMAL,
        line_spacing=0.9,
    )
    if m.width > maks:
        m.scale_to_fit_width(maks)
    return m


def chip(s, warna=AKSEN, size=20):
    isi = t(s, size, warna, bold=True)
    kotak = RoundedRectangle(
        corner_radius=0.12,
        width=isi.width + 0.35,
        height=isi.height + 0.22,
        stroke_color=warna,
        stroke_width=2,
        fill_color=PANEL,
        fill_opacity=1,
    )
    return VGroup(kotak, isi.move_to(kotak))


class PostinganBase(Scene):
    serial = "ADA MATEMATIKANYA #1"
    label = "JAWABAN"  # JAWABAN · KATA MODEL · TEBAK DULU · KOREKSI
    warna_label = AKSEN
    pertanyaan = "Pertanyaan…"
    jawaban = "Jawaban…"
    catatan = ""  # mis. "Angka ilustrasi"

    def isi(self) -> Mobject:  # override per topik
        return VGroup()

    # ── kerangka ──
    def construct(self):
        self.camera.background_color = LATAR
        self.add(self.kepala(), self.tanya(), self.kartu_jawaban(), self.kaki())
        area = self.isi()
        if len(area) or area.width > 0:
            tinggi = ISI_ATAS - ISI_BAWAH
            if area.height > tinggi:
                area.scale_to_fit_height(tinggi)
            if area.width > LEBAR:
                area.scale_to_fit_width(LEBAR)
            area.move_to([0, (ISI_ATAS + ISI_BAWAH) / 2, 0])
            self.add(area)

    def kepala(self):
        # Hanya nama serial; label pindah ke kartu jawaban (hindari tabrakan)
        return t(self.serial, 20, REDUP, bold=True).move_to([0, Y_KEPALA, 0])

    def tanya(self):
        return t(self.pertanyaan, 26, TEKS, bold=True).move_to([0, Y_TANYA, 0])

    def kartu_jawaban(self):
        isi = t(self.jawaban, 30, LATAR, bold=True, maks=LEBAR - 0.6)
        kotak = RoundedRectangle(
            corner_radius=0.2,
            width=LEBAR,
            height=max(1.1, isi.height + 0.45),
            fill_color=self.warna_label,
            fill_opacity=1,
            stroke_width=0,
        )
        kartu = VGroup(kotak, isi.move_to(kotak)).move_to([0, Y_JAWAB, 0])
        # Label = lencana di tepi atas kartu (ruang kosong antara isi & kartu)
        label = chip(self.label, self.warna_label, 18)
        label[0].set_fill(LATAR, 1)
        label.move_to(kotak.get_top()).align_to(kotak, LEFT).shift(RIGHT * 0.3)
        return VGroup(kartu, label)

    def kaki(self):
        kiri = t("Matematika untuk Indonesia", 18, REDUP).to_edge(LEFT, buff=0.45)
        g = VGroup(kiri)
        if self.catatan:
            # lebar catatan dibatasi agar tidak menabrak nama kanal di kiri
            g.add(t(self.catatan, 18, REDUP, maks=LEBAR - kiri.width - 0.5).to_edge(RIGHT, buff=0.45))
        for m in g:
            m.set_y(Y_KAKI)
        return g


# ══════════════════════ A1 DBD — Sab 16 Jan ══════════════════════
class PostDBD(PostinganBase):
    serial = "ADA MATEMATIKANYA #1 · DBD"
    pertanyaan = "R = 2,4, lalu nyamuk tinggal setengah.\nBerapa R baru? Pasti padam?"
    jawaban = "R = 1,2 — masih di atas 1, wabah belum padam"
    catatan = "Angka ilustrasi"

    def isi(self):
        garis = NumberLine(
            x_range=[0, 2.8, 0.5],
            length=6.4,
            color=REDUP,
            include_numbers=False,
            tick_size=0.06,
        )
        angka = VGroup(
            *[
                t(s, 18, REDUP).next_to(garis.n2p(v), DOWN, 0.15)
                for v, s in [(0, "0"), (1, "1"), (2, "2")]
            ]
        )
        ambang = DashedLine(
            garis.n2p(1) + UP * 0.9,
            garis.n2p(1) + DOWN * 0.1,
            color=MERAH,
            stroke_width=3,
        )
        lbl_ambang = t("ambang R = 1", 18, MERAH).next_to(ambang, UP, 0.08)
        lama = Dot(garis.n2p(2.4), radius=0.12, color=REDUP)
        baru = Dot(garis.n2p(1.2), radius=0.14, color=AKSEN)
        t_lama = t("2,4", 22, REDUP, bold=True).next_to(lama, DOWN, 0.2)
        t_baru = t("1,2", 22, AKSEN, bold=True).next_to(baru, DOWN, 0.2)
        panah = CurvedArrow(
            lama.get_top() + UP * 0.05,
            baru.get_top() + UP * 0.05,
            angle=PI / 3,
            color=AKSEN,
            stroke_width=3,
        )
        lbl_panah = t("× ½ nyamuk", 20, AKSEN).next_to(panah, UP, 0.08)
        skala = VGroup(
            garis,
            angka,
            ambang,
            lbl_ambang,
            lama,
            baru,
            t_lama,
            t_baru,
            panah,
            lbl_panah,
        )
        # hindari tumpang-tindih label ambang & panah: geser label ambang ke kiri
        lbl_ambang.next_to(ambang.get_top(), LEFT, 0.12)

        judul_bonus = t("Supaya R < 1, cukup salah satu:", 20, TEKS)
        bonus = VGroup(
            chip("nyamuk −58%", HIJAU, 18),
            chip("gigitan −35%", HIJAU, 18),
            chip("½ nyamuk + gigitan −9%", HIJAU, 18),
        ).arrange(RIGHT, buff=0.18)
        blok_bonus = VGroup(judul_bonus, bonus).arrange(DOWN, buff=0.18)
        return VGroup(skala, blok_bonus).arrange(DOWN, buff=0.45)


# ══════════════════════ K1 Snow — Sab 30 Jan ══════════════════════
class PostSnow(PostinganBase):
    serial = "KILAS BALIK MATEMATIKA #1 · JOHN SNOW"
    pertanyaan = "A: 50 kasus dari 20.000 penduduk\nB: 30 kasus dari 6.000 penduduk. Mana lebih berisiko?"
    jawaban = "B — risikonya 2× lipat, walau kasusnya lebih sedikit"
    catatan = "Angka ilustrasi"

    def isi(self):
        skala = 4.6 / 500  # lebar per 1 kasus per 100.000
        baris = VGroup()
        for nama, hit, laju, warna in [
            ("A", "50 ÷ 20.000", 250, BIRU),
            ("B", "30 ÷ 6.000", 500, AKSEN),
        ]:
            label = t(nama, 30, warna, bold=True)
            batang = Rectangle(
                width=laju * skala,
                height=0.55,
                fill_color=warna,
                fill_opacity=1,
                stroke_width=0,
            )
            nilai = t(f"{laju}", 26, warna, bold=True)
            hitung = t(hit + " × 100.000", 18, REDUP)
            atas = VGroup(label, batang, nilai).arrange(RIGHT, buff=0.25)
            batang.align_to(label.get_right() + RIGHT * 0.25, LEFT)
            nilai.next_to(batang, RIGHT, 0.2)
            hitung.next_to(batang, DOWN, 0.1).align_to(batang, LEFT)
            baris.add(VGroup(atas, hitung))
        baris.arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        satuan = t("kasus per 100.000 penduduk", 20, REDUP)
        snow = t(
            "Cara yang sama dipakai Snow (1855): 315 vs 37 per 10.000 rumah", 18, REDUP
        )
        return VGroup(satuan, baris, snow).arrange(DOWN, buff=0.35)


# ══════════════════════ A2 Cabai — Sab 20 Feb ══════════════════════
class PostCabai(PostinganBase):
    serial = "ADA MATEMATIKANYA #2 · HARGA CABAI"
    label = "KATA MODEL"
    warna_label = MERAH
    pertanyaan = "Harga cabai tinggi. Kalau semua petani\nmenanam lebih banyak, apa yang terjadi?"
    jawaban = "Panen serentak → harga anjlok → harga berayun"
    catatan = "Ilustrasi, bukan data asli"

    def isi(self):
        ax = Axes(
            x_range=[0, 8, 1],
            y_range=[0, 9, 1],
            x_length=3.6,
            y_length=3.0,
            axis_config={
                "color": REDUP,
                "include_ticks": False,
                "stroke_width": 2,
                "tip_width": 0.14,
                "tip_height": 0.14,
            },
        )
        lx = t("jumlah", 16, REDUP).next_to(ax.x_axis, DOWN, 0.25)
        ly = t("harga", 16, REDUP).next_to(ax.y_axis, UP, 0.25)
        a, b, c, d = (
            10,
            1.3,
            0,
            1,
        )  # P = a − bQ ; Q_t = c + d·P_{t−1}  (bd > 1 → melebar)
        tawar = ax.plot(lambda q: (q - c) / d, x_range=[0.5, 7.0], color=BIRU)
        # garis minta dipendekkan agar ujungnya jauh dari sumbu x & label tidak menempel
        minta = ax.plot(lambda q: a - b * q, x_range=[1.3, 6.6], color=HIJAU)
        lt = t("tawar", 16, BIRU).next_to(ax.c2p(7.0, 7.0), RIGHT, 0.3)
        lm = t("minta", 16, HIJAU).next_to(ax.c2p(6.6, a - b * 6.6), RIGHT, 0.3)
        p, titik = 5.0, []
        for _ in range(4):
            q = c + d * p
            titik += [ax.c2p(q, p), ax.c2p(q, a - b * q)]
            p = a - b * q
        jaring = VMobject(color=AKSEN, stroke_width=4).set_points_as_corners(titik)
        grafik = VGroup(ax, lx, ly, tawar, minta, lt, lm, jaring)

        langkah = VGroup(
            *[
                t(s, 20, w)
                for s, w in [
                    ("1. Semua menanam lebih banyak", TEKS),
                    ("2. ±3 bulan kemudian panen serentak", TEKS),
                    ("3. Pasokan melimpah → harga anjlok", MERAH),
                    ("4. Banyak beralih tanaman → harga naik lagi", AKSEN),
                ]
            ]
        ).arrange(DOWN, buff=0.22, aligned_edge=LEFT)
        langkah.scale_to_fit_width(min(langkah.width, 3.4))
        return VGroup(grafik, langkah).arrange(RIGHT, buff=0.8)


# ══════════════════════ K6 Weton — Sab 6 Mar ══════════════════════
class PostWeton(PostinganBase):
    serial = "KILAS BALIK MATEMATIKA #2 · WETON"
    pertanyaan = "Video tayang Sabtu Kliwon (27 Feb 2027).\nHari ke-100 setelahnya jatuh pada weton apa?"
    jawaban = "Senin Kliwon — 7 Juni 2027"

    def isi(self):
        def baris(siklus, hasil, warna, sisa, nama):
            r1 = t(f"100 = {hasil} × {siklus} + {sisa}", 28, TEKS, bold=True)
            r2 = t(nama, 22, warna)
            return VGroup(r1, r2).arrange(DOWN, buff=0.12)

        hari = baris(7, 14, BIRU, 2, "sisa 2 → Sabtu maju 2 hari = Senin")
        pasaran = baris(5, 20, AKSEN, 0, "sisa 0 → pasaran tetap Kliwon")
        kunci = t("Yang penting hanya sisa pembagiannya (modulo)", 20, REDUP)
        return VGroup(hari, pasaran, kunci).arrange(DOWN, buff=0.4)


# ══════════════════════ A6 Macet — Sab 20 Mar ══════════════════════
class PostMacet(PostinganBase):
    serial = "ADA MATEMATIKANYA #3 · MACET"
    pertanyaan = "A: 40 mobil/km, 50 km/jam · B: 80 mobil/km, 20 km/jam.\nRuas mana yang meloloskan lebih banyak mobil per jam?"
    jawaban = "A — 2.000 vs 1.600 mobil/jam, walau B lebih padat"
    catatan = "Angka ilustrasi"

    def isi(self):
        rumus = t("arus = kepadatan × kecepatan", 26, TEKS, bold=True)
        skala = 4.6 / 2000  # lebar per 1 mobil/jam
        baris = VGroup()
        for nama, hit, arus, warna in [("A", "40 × 50", 2000, HIJAU), ("B", "80 × 20", 1600, MERAH)]:
            label = t(nama, 30, warna, bold=True)
            batang = Rectangle(width=arus * skala, height=0.55, fill_color=warna, fill_opacity=1, stroke_width=0)
            nilai = t(f"{arus:,}".replace(",", "."), 26, warna, bold=True)
            hitung = t(hit + " = mobil per jam", 18, REDUP)
            atas = VGroup(label, batang, nilai).arrange(RIGHT, buff=0.25)
            hitung.next_to(batang, DOWN, 0.1).align_to(batang, LEFT)
            baris.add(VGroup(atas, hitung))
        baris.arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        kunci = t("Lewat kepadatan kritis, jalan lebih penuh justru mengalirkan lebih sedikit", 18, REDUP)
        return VGroup(rumus, baris, kunci).arrange(DOWN, buff=0.35)


class PostSosrobahu(PostinganBase):
    serial = "KILAS BALIK MATEMATIKA #3 · SOSROBAHU"
    pertanyaan = "Diameter piringan dibuat dua kali lipat (Ø 160 cm).\nBerapa tekanan oli untuk lengan beton yang sama?"
    jawaban = "Seperempatnya: ±88 → ±22 kgf/cm²"
    catatan = "Hitungan kasar; beban uji 440 ton"

    def isi(self):
        kecil = Circle(radius=0.6, fill_color=REDUP, fill_opacity=0.35, stroke_color=REDUP)
        besar = Circle(radius=1.2, fill_color=HIJAU, fill_opacity=0.35, stroke_color=HIJAU)
        lk = t("Ø 80 cm\nA ≈ 5.027 cm²", 18, REDUP)
        lb = t("Ø 160 cm\nA ≈ 20.106 cm²", 18, HIJAU)
        kiri = VGroup(kecil, lk).arrange(DOWN, buff=0.2)
        kanan = VGroup(besar, lb).arrange(DOWN, buff=0.2)
        gambar = VGroup(kiri, kanan).arrange(RIGHT, buff=0.9, aligned_edge=DOWN)
        langkah = VGroup(
            t("jari-jari × 2 → luas × 4 (luas = π r²)", 22, TEKS, bold=True),
            t("P = F ÷ A → tekanan ÷ 4:  440.000 ÷ 20.106 ≈ 22 kgf/cm²", 20, AKSEN),
        ).arrange(DOWN, buff=0.2)
        return VGroup(gambar, langkah).arrange(DOWN, buff=0.35)


class PostCicilan(PostinganBase):
    serial = "ADA MATEMATIKANYA #4 · CICILAN"
    pertanyaan = "Pinjam Rp5 juta, 12 bulan. A: flat 1,5%/bulan · B: efektif 2,5%/bulan.\nMana yang total bayarnya lebih kecil?"
    jawaban = "B — Rp5,85 jt vs Rp5,90 jt, walau bunganya tampak lebih besar"
    catatan = "Ilustrasi · bukan nasihat keuangan"

    def isi(self):
        skala = 4.4 / 5_900_000  # lebar per rupiah
        baris = VGroup()
        for nama, total, hit, warna in [
            ("A", 5_900_000, "5 jt + 1,5% × 5 jt × 12 = 5.900.000", AKSEN),
            ("B", 5_849_228, "12 × 487.436 (anuitas 2,5%) = 5.849.228", HIJAU),
        ]:
            label = t(nama, 30, warna, bold=True)
            batang = Rectangle(width=total * skala, height=0.55, fill_color=warna, fill_opacity=1, stroke_width=0)
            nilai = t(f"Rp{total / 1e6:.2f} jt".replace(".", ","), 24, warna, bold=True)
            hitung = t(hit, 18, REDUP)
            atas = VGroup(label, batang, nilai).arrange(RIGHT, buff=0.25)
            hitung.next_to(batang, DOWN, 0.1).align_to(batang, LEFT)
            baris.add(VGroup(atas, hitung))
        baris.arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        kunci = t("flat 1,5% ≈ efektif 2,6% — jadi efektif 2,5% sedikit lebih murah", 20, TEKS, bold=True)
        return VGroup(baris, kunci).arrange(DOWN, buff=0.35)


class PostMangsa(PostinganBase):
    serial = "KILAS BALIK MATEMATIKA #4 · PRANATA MANGSA"
    pertanyaan = "Tongkat 1 m di Surakarta → bayangan ±60 cm (22 Juni).\nDi Pontianak, tanggal yang sama: berapa panjangnya?"
    jawaban = "±43 cm, jatuh ke selatan"
    catatan = "Tengah hari · Pontianak ≈ 0°"

    def isi(self):
        import numpy as np

        def tongkat(nama, sudut, warna):
            h = 1.3
            bay = np.tan(np.radians(sudut))
            puncak = UP * h
            ujung = LEFT * h * bay
            arah = (puncak - ujung) / np.linalg.norm(puncak - ujung)
            mh = Circle(radius=0.14, color=AKSEN, fill_opacity=1, stroke_width=0).move_to(puncak + arah * 0.75)
            g = VGroup(Line(LEFT * 1.1, RIGHT * 0.6, color=REDUP, stroke_width=3),
                       Line(ORIGIN, ujung, color=warna, stroke_width=8),
                       Line(ORIGIN, puncak, color=TEKS, stroke_width=6),
                       DashedLine(mh.get_center(), ujung, color=AKSEN, stroke_width=2, dash_length=0.08), mh)
            lab = t(f"{nama}\n{sudut:.1f}° dari zenit → {bay * 100:.0f} cm".replace(".", ","), 18, warna)
            return VGroup(g, lab.next_to(g, DOWN, buff=0.15))

        gambar = VGroup(tongkat("Surakarta (7,6° LS)", 31.0, REDUP),
                        tongkat("Pontianak (≈ 0°)", 23.4, HIJAU)).arrange(RIGHT, buff=0.9, aligned_edge=DOWN)
        langkah = VGroup(
            t("bayangan = 1 m × tan(sudut Matahari dari zenit)", 22, TEKS, bold=True),
            t("Pontianak: Matahari 23,4° di utara → tan 23,4° ≈ 0,43 → ±43 cm", 20, AKSEN),
        ).arrange(DOWN, buff=0.2)
        return VGroup(gambar, langkah).arrange(DOWN, buff=0.35)
