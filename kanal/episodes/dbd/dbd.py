"""T5 — Ada Matematikanya #1: Kenapa DBD melonjak saat musim hujan? (S1–S8)

Audio & timing : vo/dbd/S1.wav … S8.wav + episodes/dbd/cues.json (hasil jeda_vo.py dbd)
Draf           : uv run manim -ql episodes/dbd/dbd.py S1Hook            (480p15, suara ikut)
Episode        : tools/produksi.sh episode dbd "S1Hook S2Rantai S3AmbangR S4Faktor S5Hujan S6Batas S7PetaMateri S8Penutup S9Pustaka"
Shorts         : tools/produksi.sh shorts dbd S5Hujan

Komentar di samping self.ke(i) = awal kalimat ke-i di episodes/dbd/naskah.txt.
"""
from manim import *
import numpy as np

from mui import *


class DbdVO(SceneVO):
    EPISODE = "dbd"
    WHOOSH = False


# ---------- utilitas episode ----------
def teks(s, size=30, color=TXT, lebar=0.9):
    return pas_layar(Text(s, font_size=size, color=color), lebar=lebar)


def rumus(s, size=48, color=TXT):
    return pas_layar(MathTex(s, font_size=size, color=color))


def orang(color=BIRU, s=1.0):
    kepala = Circle(radius=0.22 * s, color=color, fill_opacity=1, stroke_width=0)
    badan = RoundedRectangle(corner_radius=0.15 * s, width=0.55 * s, height=0.7 * s,
                             color=color, fill_opacity=1, stroke_width=0)
    return VGroup(kepala, badan).arrange(DOWN, buff=0.06 * s)


def nyamuk(s=1.0, color=MUTED):
    badan = Ellipse(width=0.9 * s, height=0.22 * s, color=color, fill_opacity=1, stroke_width=0)
    sayap = VGroup(
        Ellipse(width=0.5 * s, height=0.22 * s, color=TXT, fill_opacity=0.35, stroke_width=1).rotate(0.6),
        Ellipse(width=0.5 * s, height=0.22 * s, color=TXT, fill_opacity=0.35, stroke_width=1).rotate(-0.6),
    ).arrange(RIGHT, buff=-0.15 * s).next_to(badan, UP, buff=-0.08 * s)
    kaki = VGroup(*[Line(ORIGIN, DOWN * 0.3 * s + RIGHT * 0.1 * s * d, color=color, stroke_width=2)
                    for d in (-1, 0, 1)]).arrange(RIGHT, buff=0.12 * s).next_to(badan, DOWN, buff=0)
    return VGroup(sayap, badan, kaki)


def jam_pasir(s=1.0, color=KUNING):
    atas = Triangle(color=color).scale(0.3 * s).rotate(PI)
    bawah = Triangle(color=color).scale(0.3 * s)
    return VGroup(atas, bawah).arrange(DOWN, buff=0)


def kartu(s, w=3.0, h=1.3, color=BIRU, size=26):
    kotak = RoundedRectangle(corner_radius=0.15, width=w, height=h, color=color, stroke_width=3)
    isi = Text(s, font_size=size, color=TXT)
    isi.scale_to_fit_width(min(isi.width, w * 0.85))
    return VGroup(kotak, isi.move_to(kotak))


def kartu_faktor():
    """4 faktor R (dipakai S4 & S8)."""
    nama = [("nyamuk per orang", BIRU), ("gigitan²", KUNING), ("peluang selamat", HIJAU), ("lama menular", MERAH)]
    k = [kartu(n, w=2.6, h=1.1, color=c, size=24) for n, c in nama]
    kali = [Text("×", font_size=36, color=MUTED) for _ in range(3)]
    baris = VGroup(k[0], kali[0], k[1], kali[1], k[2], kali[2], k[3]).arrange(RIGHT, buff=0.15)
    if PORTRAIT:
        baris = VGroup(k[0], kali[0], k[1], kali[1], k[2], kali[2], k[3]).arrange(DOWN, buff=0.1)
    pas_layar(baris, lebar=0.95, tinggi=0.7)
    return baris, k, kali


# ---------- scene ----------
class S1Hook(DbdVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        bulan = VGroup(*[
            VGroup(Square(0.7, color=MERAH if i < 3 else MUTED, fill_opacity=0.5 if i < 3 else 0.1),
                   Text(b, font_size=18, color=TXT))
            for i, b in enumerate("Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split())
        ])
        for b in bulan:
            b[1].move_to(b[0])
        bulan.arrange(RIGHT, buff=0.08)
        pas_layar(bulan, lebar=0.9).to_edge(UP, buff=0.6)

        skala = 3.2 / 247
        batang = VGroup()
        for th, n, c, lbl in [("2023", 114.72, MUTED, "114.720 kasus"), ("2024", 247, MERAH, "±247.000 kasus")]:
            r = Rectangle(width=1.6, height=n * skala, fill_color=c, fill_opacity=1, stroke_width=0)
            batang.add(VGroup(r, Text(lbl, font_size=26, color=TXT).next_to(r, UP, buff=0.15),
                              Text(th, font_size=30, color=c).next_to(r, DOWN, buff=0.15)))
        batang.arrange(RIGHT, buff=2.2, aligned_edge=DOWN)
        pas_layar(batang, tinggi=0.6).next_to(bulan, DOWN, buff=0.4)
        sumber = teks("Kemenkes", 20, MUTED).to_corner(DR, buff=0.3)
        lipat = teks("lebih dari 2×", 34, KUNING).next_to(batang, RIGHT, buff=0.3)
        if lipat.get_right()[0] > config.frame_width / 2 - 0.2:
            lipat.next_to(batang, DOWN, buff=0.2)
        tanya = teks("Kenapa DBD melonjak saat musim hujan?", 40)
        tanya2 = teks("…dan kenapa secepat itu?", 32, MUTED).next_to(tanya, DOWN, buff=0.4)
        hitung = teks("jawabannya bisa dihitung", 30, BIRU).next_to(tanya2, DOWN, buff=0.6)
        tagline = Text("Ada Matematikanya", font_size=56, color=KUNING)

        self.ke(1)  # Setiap awal tahun, ... melonjak.
        self.main(LaggedStart(*[FadeIn(b) for b in bulan], lag_ratio=0.08), rt=1.8)
        self.main(*[Indicate(b) for b in bulan[:3]], rt=1.0)
        self.ke(2)  # Tahun 2024, Kemenkes mencatat ...
        self.main(GrowFromEdge(batang[0][0], DOWN), FadeIn(batang[0][1:]), FadeIn(sumber), rt=1.2)
        self.main(GrowFromEdge(batang[1][0], DOWN), FadeIn(batang[1][1:]), rt=1.5)
        self.ke(3)  # Lebih dari dua kali lipat tahun sebelumnya.
        self.main(Write(lipat), rt=1.0)
        self.ke(4)  # Kenapa lonjakannya datang bersama musim hujan?
        self.ganti(VGroup(bulan, batang, lipat, sumber), Write(tanya), rt=1.2)
        self.ke(5)  # Dan kenapa naiknya bisa secepat itu?
        self.main(FadeIn(tanya2, shift=UP * 0.2), rt=0.8)
        self.ke(6)  # Ternyata jawabannya bisa dihitung.
        self.main(FadeIn(hitung), rt=0.8)
        self.ke(7)  # Ada matematikanya.
        self.ganti(VGroup(tanya, tanya2, hitung), FadeIn(tagline, scale=0.8), rt=0.8)
        self.selesai()


class S2Rantai(DbdVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        t = judul("Virus dengue butuh perantara")
        sakit, sehat = orang(MERAH, 1.4), orang(BIRU, 1.4)
        lbl_sakit = Text("sakit", font_size=24, color=MERAH)
        lbl_sehat = Text("sehat", font_size=24, color=BIRU)
        nym = nyamuk(1.3)
        baris = VGroup(sakit, nym, sehat).arrange(RIGHT, buff=2.6)
        pas_layar(baris, lebar=0.8).move_to(DOWN * 0.3)
        lbl_sakit.next_to(sakit, DOWN, buff=0.2)
        lbl_sehat.next_to(sehat, DOWN, buff=0.2)
        langsung = DashedLine(sakit.get_right(), sehat.get_left(), color=MUTED).shift(UP * 1.4)
        silang = Cross(scale_factor=0.3).move_to(langsung)
        info = teks("Aedes aegypti betina · menggigit siang hari", 24, MUTED).next_to(nym, UP, buff=0.5)
        p1 = Arrow(sakit.get_right(), nym.get_left(), buff=0.2, color=MERAH)
        p2 = Arrow(nym.get_right(), sehat.get_left(), buff=0.2, color=MERAH)
        virus = Dot(radius=0.09, color=MERAH).move_to(nym[1])
        belum = teks("belum bisa menular", 22, KUNING).next_to(nym, DOWN, buff=0.5)
        jam = jam_pasir(0.9).next_to(nym, DOWN, buff=0.4)
        tunggu = teks("masa tunggu ±1–2 minggu (tergantung suhu)", 22, KUNING).next_to(jam, DOWN, buff=0.2)
        rantai = teks("orang → nyamuk → orang", 34, TXT).to_edge(DOWN, buff=0.5)
        if rantai.get_top()[1] > tunggu.get_bottom()[1] - 0.15:
            rantai.next_to(tunggu, DOWN, buff=0.25)
        putus = VGroup(*[Cross(scale_factor=0.18, stroke_width=4).move_to(p) for p in (p1, p2)])

        self.ke(1)  # Virus dengue tidak menular langsung dari orang ke orang.
        self.main(Write(t), FadeIn(sakit), FadeIn(sehat), FadeIn(lbl_sakit), FadeIn(lbl_sehat), rt=1.2)
        self.main(Create(langsung), FadeIn(silang), rt=1.0)
        self.ke(2)  # Ia butuh perantara: nyamuk Aedes aegypti betina, ...
        self.ganti(VGroup(langsung, silang), FadeIn(nym, shift=DOWN * 0.3), FadeIn(info), rt=1.2)
        # kalimat 3 (Ceritanya begini.): layar diam
        self.ke(4)  # Nyamuk menggigit orang yang sedang sakit, lalu ikut membawa virus.
        self.main(GrowArrow(p1), rt=1.0)
        self.main(FadeIn(virus, scale=2), rt=0.6)
        self.ke(5)  # Tapi nyamuk itu belum bisa langsung menularkan.
        self.main(FadeIn(belum), rt=0.6)
        self.ke(6)  # Virus perlu waktu ... satu sampai dua minggu, tergantung suhu.
        self.ganti(belum, FadeIn(jam), FadeIn(tunggu), rt_keluar=0.3, rt=0.6)
        self.main(Rotate(jam, PI), rt=1.0)
        self.ke(7)  # Kalau nyamuk itu masih hidup ..., setiap gigitannya bisa menularkan ...
        self.main(GrowArrow(p2), rt=1.0)
        self.main(sehat.animate.set_color(MERAH), lbl_sehat.animate.set_color(MERAH), rt=0.8)
        self.ke(8)  # Jadi penularan adalah sebuah rantai: orang, nyamuk, orang lagi.
        self.main(Write(rantai), rt=1.2)
        self.ke(9)  # Dan setiap mata rantai punya peluang untuk putus.
        self.main(LaggedStart(*[Create(c) for c in putus], lag_ratio=0.5), rt=1.2)
        self.selesai()


class S3AmbangR(DbdVO):
    KODE = "S3"

    def pohon(self, jumlah, color, lebar):
        lapis = VGroup()
        for n in jumlah:
            lapis.add(VGroup(*[Dot(radius=0.09, color=color) for _ in range(n)]).arrange(RIGHT, buff=0.12))
        lapis.arrange(DOWN, buff=0.5)
        pas_layar(lapis, lebar=lebar, tinggi=0.5)
        return lapis

    def construct(self):
        self.mulai()
        r_besar = MathTex("R", font_size=120, color=KUNING)
        nama = teks("angka reproduksi", 36).next_to(r_besar, DOWN, buff=0.3)
        arti = teks("1 orang sakit → rata-rata menulari R orang (lewat nyamuk)", 30, MUTED)
        arti.next_to(nama, DOWN, buff=0.5)

        kiri = self.pohon([1, 2, 4, 8, 16], MERAH, 0.42)
        kanan = self.pohon([4, 2, 1], HIJAU, 0.3)
        h_kiri = MathTex("R = 2", font_size=44, color=MERAH)
        h_kanan = MathTex("R = 0{,}5", font_size=44, color=HIJAU)
        kolom_k = VGroup(h_kiri, kiri).arrange(DOWN, buff=0.4)
        kolom_n = VGroup(h_kanan, kanan).arrange(DOWN, buff=0.4)
        VGroup(kolom_k, kolom_n).arrange(RIGHT, buff=1.5).move_to(DOWN * 0.2)
        if PORTRAIT:
            VGroup(kolom_k, kolom_n).arrange(DOWN, buff=0.6).move_to(ORIGIN)
        deret = teks("1, 2, 4, 8, 16, 32 …", 28, MERAH).next_to(kolom_k, DOWN, buff=0.3)
        lipat = teks("kasus berlipat", 26, MERAH).next_to(deret, DOWN, buff=0.15)
        putus = teks("putus sendiri", 26, HIJAU).next_to(kolom_n, DOWN, buff=0.3)

        garis = NumberLine(x_range=[0, 3, 0.5], length=9, include_numbers=True, font_size=32, color=MUTED)
        pas_layar(garis).move_to(DOWN * 0.5)
        satu = garis.n2p(1)
        tumbuh = Rectangle(width=garis.n2p(3)[0] - satu[0], height=0.5, fill_color=MERAH,
                           fill_opacity=0.35, stroke_width=0).move_to(satu, aligned_edge=LEFT)
        padam = Rectangle(width=satu[0] - garis.n2p(0)[0], height=0.5, fill_color=HIJAU,
                          fill_opacity=0.35, stroke_width=0).move_to(satu, aligned_edge=RIGHT)
        l_tumbuh = Text("R > 1: tumbuh", font_size=26, color=MERAH).next_to(tumbuh, UP, buff=0.2)
        l_padam = Text("R < 1: padam", font_size=26, color=HIJAU).next_to(padam, UP, buff=0.2)
        ambang = VGroup(Line(satu + DOWN * 0.6, satu + UP * 1.4, color=KUNING, stroke_width=6),
                        Text("ambang", font_size=28, color=KUNING).next_to(satu + UP * 1.4, UP, buff=0.1))
        pas_layar(VGroup(garis, tumbuh, padam, l_tumbuh, l_padam, ambang), tinggi=0.6)

        self.ke(1)  # Para ahli epidemiologi meringkas ... angka reproduksi, ditulis er.
        self.main(Write(r_besar), FadeIn(nama), rt=1.5)
        self.ke(2)  # Artinya sederhana: satu orang sakit, rata-rata menularkan ke ...
        self.main(FadeIn(arti), rt=1.0)
        self.ke(3)  # Coba kita lihat dua kemungkinan.
        self.ganti(VGroup(r_besar, nama, arti), FadeIn(h_kiri), FadeIn(h_kanan), rt=0.8)
        self.ke(4)  # Kalau er sama dengan dua, satu orang menularkan ke dua orang.
        self.main(FadeIn(kiri[0]), rt=0.5)
        self.main(LaggedStart(*[FadeIn(d, scale=0.5) for d in kiri[1]], lag_ratio=0.3), rt=0.8)
        self.ke(5)  # Dua orang itu menularkan ke empat.
        self.main(LaggedStart(*[FadeIn(d, scale=0.5) for d in kiri[2]], lag_ratio=0.2), rt=0.8)
        self.ke(6)  # Lalu delapan, enam belas, tiga puluh dua.
        self.main(LaggedStart(*[FadeIn(d, scale=0.5) for d in kiri[3]], lag_ratio=0.1), rt=0.8)
        self.main(LaggedStart(*[FadeIn(d, scale=0.5) for d in kiri[4]], lag_ratio=0.05), FadeIn(deret), rt=1.0)
        self.ke(7)  # Kasus terus berlipat.
        self.main(FadeIn(lipat), rt=0.6)
        self.ke(8)  # Kalau er sama dengan setengah, ... satu kasus baru.
        self.main(FadeIn(kanan[0]), rt=0.6)
        self.main(FadeIn(kanan[1]), rt=0.6)
        self.main(FadeIn(kanan[2]), rt=0.6)
        self.ke(9)  # Rantainya makin pendek, lalu putus sendiri.
        self.main(kanan[2].animate.set_opacity(0.15), FadeIn(putus), rt=1.0)
        self.ke(10)  # Perhatikan: yang menentukan ... apakah er lebih dari satu.
        self.ganti(VGroup(kolom_k, kolom_n, deret, lipat, putus), Create(garis), rt=1.0)
        self.main(Create(ambang[0]), rt=0.6)
        self.ke(11)  # Di atas satu, wabah tumbuh.
        self.main(FadeIn(tumbuh), FadeIn(l_tumbuh), rt=0.8)
        self.ke(12)  # Di bawah satu, wabah padam.
        self.main(FadeIn(padam), FadeIn(l_padam), rt=0.8)
        self.ke(13)  # Angka satu inilah ambang batasnya.
        self.main(FadeIn(ambang[1]), Indicate(ambang[0]), rt=1.2)
        self.selesai()


class S4Faktor(DbdVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        t = judul("Dari mana angka R berasal?")
        ross = teks("Ronald Ross — model penularan malaria (awal 1900-an)", 28).next_to(t, DOWN, buff=0.8)
        mac = teks("George Macdonald — menyempurnakannya (1950-an)", 28).next_to(ross, DOWN, buff=0.4)
        dbd = teks("→ juga dipakai untuk demam berdarah", 28, KUNING).next_to(mac, DOWN, buff=0.4)
        t2 = judul("R = sebuah perkalian")
        baris, k, kali = kartu_faktor()
        baris.next_to(t2, DOWN, buff=0.6)
        dua = teks("2 gigitan: sekali tertular, sekali menularkan", 24, KUNING).next_to(baris, DOWN, buff=0.35)
        harian = MathTex(r"\text{peluang hidup sehari} = 0{,}9", font_size=40, color=HIJAU)
        deret = MathTex(r"\underbrace{0{,}9 \times 0{,}9 \times \cdots \times 0{,}9}_{10\ \text{kali}}",
                        font_size=44, color=TXT)
        hasil = MathTex(r"0{,}9^{10} \approx 0{,}35", font_size=52, color=HIJAU)
        hasil2 = MathTex(r"0{,}85^{10} \approx 0{,}20", font_size=52, color=MERAH)
        blok = VGroup(harian, deret, VGroup(hasil, hasil2).arrange(RIGHT, buff=1.2)).arrange(DOWN, buff=0.4)
        if PORTRAIT:
            blok = VGroup(harian, deret, VGroup(hasil, hasil2).arrange(DOWN, buff=0.3)).arrange(DOWN, buff=0.4)
        pas_layar(blok, tinggi=0.45)
        pesan = teks("perubahan kecil, setelah dipangkatkan → perubahan besar", 28, KUNING).to_edge(DOWN, buff=0.4)

        self.ke(1)  # Lalu, dari mana angka er berasal?
        self.main(Write(t), rt=1.2)
        self.ke(2)  # Lebih dari seratus tahun lalu, Ronald Ross ...
        self.main(FadeIn(ross, shift=RIGHT * 0.3), rt=1.0)
        self.ke(3)  # Puluhan tahun kemudian, George Macdonald ...
        self.main(FadeIn(mac, shift=RIGHT * 0.3), rt=1.0)
        self.ke(4)  # Model yang sama juga dipakai untuk demam berdarah.
        self.main(FadeIn(dbd), rt=0.8)
        self.ke(5)  # Versi sederhananya adalah sebuah perkalian.
        self.ganti(VGroup(ross, mac, dbd), ReplacementTransform(t, t2), rt=0.8)
        self.ke(6)  # Pertama, berapa banyak nyamuk untuk setiap orang.
        self.main(FadeIn(k[0]), rt=0.8)
        self.ke(7)  # Kedua, seberapa sering nyamuk menggigit.
        self.main(FadeIn(kali[0]), FadeIn(k[1]), rt=0.8)
        self.ke(8)  # Faktor ini muncul dua kali, ...
        self.main(Indicate(k[1], color=KUNING), FadeIn(dua), rt=1.2)
        self.ke(9)  # Ketiga, peluang nyamuk tetap hidup selama masa tunggu virus.
        self.main(FadeIn(kali[1]), FadeIn(k[2]), rt=0.8)
        self.ke(10)  # Keempat, berapa lama orang dan nyamuk bisa menularkan.
        self.main(FadeIn(kali[2]), FadeIn(k[3]), rt=0.8)
        self.ke(11)  # Faktor ketiga ini menarik.
        self.main(FadeOut(dua), *[m.animate.set_opacity(0.3) for m in (k[0], k[1], k[3], *kali)], rt=0.8)
        blok.next_to(baris, DOWN, buff=0.4)
        self.ke(12)  # Misalkan peluang nyamuk bertahan hidup dalam sehari sembilan puluh persen.
        self.main(FadeIn(harian), rt=0.8)
        self.ke(13)  # Untuk bertahan sepuluh hari, peluang itu dikalikan ... sepuluh kali.
        self.main(Write(deret), rt=1.5)
        self.ke(14)  # Hasilnya tinggal sekitar tiga puluh lima persen.
        self.main(FadeIn(hasil, shift=UP * 0.2), rt=0.8)
        self.ke(15)  # Kalau peluang hariannya delapan puluh lima persen, ...
        self.main(FadeIn(hasil2, shift=UP * 0.2), rt=0.8)
        self.ke(16)  # Perubahan kecil pada peluang harian, ...
        self.main(FadeIn(pesan), rt=1.0)
        self.selesai()


class S5Hujan(DbdVO):
    """MOMEN AHA. Bagian angka (kalimat 6–17) dipakai ulang oleh S5Shorts."""
    KODE = "S5"
    GESER = 0  # S5Shorts: nomor kalimat bergeser karena ada pembuka sendiri

    def k(self, i, geser=0.0):
        self.ke(i + self.GESER, geser)

    def wadah(self, nama, bentuk):
        air = bentuk.copy().set_fill(BIRU, 0.6).set_stroke(width=0).scale(0.6).align_to(bentuk, DOWN)
        return VGroup(bentuk, air, Text(nama, font_size=22, color=TXT).next_to(bentuk, DOWN, buff=0.15))

    def siapkan(self):
        o = self.o = type("Objek", (), {})()
        o.t = judul("Musim hujan datang", size=30 if PORTRAIT else 34)
        o.wadah = VGroup(
            self.wadah("ember", Polygon([-0.4, 0.4, 0], [0.4, 0.4, 0], [0.3, -0.4, 0], [-0.3, -0.4, 0], color=TXT)),
            self.wadah("ban bekas", Annulus(inner_radius=0.2, outer_radius=0.42, color=TXT, fill_opacity=0.2)),
            self.wadah("pot", Polygon([-0.35, 0.3, 0], [0.35, 0.3, 0], [0.25, -0.35, 0], [-0.25, -0.35, 0], color=TXT)),
            self.wadah("talang", Rectangle(width=1.0, height=0.3, color=TXT)),
        ).arrange(RIGHT, buff=0.6)
        if PORTRAIT:
            o.wadah.arrange_in_grid(2, 2, buff=0.5)
        pas_layar(o.wadah, tinggi=0.3).next_to(o.t, DOWN, buff=0.6)
        o.siklus = teks("telur → nyamuk dewasa: ±7–10 hari", 26, KUNING).next_to(o.wadah, DOWN, buff=0.4)
        o.banyak = VGroup(*[Dot(radius=0.05, color=MUTED) for _ in range(60)]).arrange_in_grid(4, 15, buff=0.18)
        pas_layar(o.banyak, lebar=0.7, tinggi=0.15).next_to(o.siklus, DOWN, buff=0.35)
        o.lembap = teks("udara lembap → nyamuk hidup lebih lama", 26, BIRU).next_to(o.banyak, DOWN, buff=0.35)

        o.label = Text("angka ilustrasi", font_size=20, color=MUTED).to_corner(UR, buff=0.25)
        o.garis = NumberLine(x_range=[0, 3, 0.5], length=8, include_numbers=True, font_size=28, color=MUTED)
        pas_layar(o.garis, lebar=0.85).to_edge(DOWN, buff=0.8)
        o.satu = Line(o.garis.n2p(1) + DOWN * 0.3, o.garis.n2p(1) + UP * 0.6, color=KUNING, stroke_width=5)
        o.penanda = Triangle(color=TXT, fill_opacity=1).scale(0.15).rotate(PI).next_to(o.garis.n2p(0.6), UP, buff=0.05)
        o.kemarau = MathTex(r"\text{Kemarau: } R = 0{,}6", font_size=52, color=HIJAU)
        o.padam = teks("padam sendiri", 28, HIJAU)
        o.hujan = teks("Musim hujan:", 32, TXT)
        o.f1 = MathTex(r"\times 2 \ \text{(nyamuk)}", font_size=40, color=BIRU)
        o.f2 = MathTex(r"\times 2 \ \text{(nyamuk hidup cukup lama)}", font_size=40, color=BIRU)
        o.hasil = MathTex(r"0{,}6 \times 2 \times 2 = 2{,}4", font_size=60, color=MERAH)
        o.susun = VGroup(o.kemarau, o.padam, o.hujan, o.f1, o.f2, o.hasil).arrange(DOWN, buff=0.28)
        # zona aman: di bawah label pojok, di atas garis bilangan + ruang untuk "ambang terlewati!"
        atas = o.label.get_bottom()[1] - 0.2
        bawah = o.garis.get_top()[1] + 1.1
        pas_layar(o.susun, lebar=0.85, tinggi=(atas - bawah) / config.frame_height)
        o.susun.move_to([0, (atas + bawah) / 2, 0])
        o.terlewati = teks("ambang terlewati!", 30, MERAH).next_to(o.satu, UP, buff=0.1)

        o.tanya = teks("Apa artinya?", 40).to_edge(UP, buff=0.7)
        o.mulai = teks("mulai dari 100 kasus → putaran ke-5:", 30).next_to(o.tanya, DOWN, buff=0.4)
        s = 0.06
        sedikit = VGroup(*[Square(s, fill_color=HIJAU, fill_opacity=1, stroke_width=0) for _ in range(8)])
        sedikit.arrange_in_grid(2, 4, buff=0.02)
        o.besar = Rectangle(width=100 * s * 0.9, height=80 * s * 0.9, fill_color=MERAH, fill_opacity=1, stroke_width=0)
        o.k_sedikit = VGroup(sedikit, MathTex(r"R = 0{,}6:\ \pm 8", font_size=40, color=HIJAU)).arrange(DOWN, buff=0.3)
        o.k_besar = VGroup(o.besar, MathTex(r"R = 2{,}4:\ \pm 8.000", font_size=40, color=MERAH)).arrange(DOWN, buff=0.3)
        o.banding = VGroup(o.k_sedikit, o.k_besar).arrange(RIGHT, buff=1.2, aligned_edge=DOWN)
        if PORTRAIT:
            o.banding.arrange(DOWN, buff=0.5)
        # zona aman: di bawah teks "mulai", di atas tepi bawah layar
        atas = o.mulai.get_bottom()[1] - 0.4
        bawah = -config.frame_height / 2 + 0.4
        pas_layar(o.banding, lebar=0.85, tinggi=(atas - bawah) / config.frame_height)
        o.banding.move_to([0, (atas + bawah) / 2, 0])
        o.seribu = teks("×1.000", 34, TXT).move_to(o.besar)
        o.ganas = teks("Hujan tidak membuat virus lebih ganas.", 30, MUTED)
        o.kenop = teks("Hujan memutar beberapa kenop sekaligus —\nperkalian membuat efeknya berlipat.", 30, KUNING)
        VGroup(o.ganas, o.kenop).arrange(DOWN, buff=0.5)

    def bagian_angka(self, bersihkan):
        """Kalimat 6–17: angka ilustrasi R 0,6 → 2,4, lalu 100 kasus → ±8 vs ±8.000."""
        o = self.o
        self.k(6)  # Mari pakai angka ilustrasi.
        self.ganti(bersihkan, FadeIn(o.label), rt=0.5)
        self.k(7)  # Misalkan di musim kemarau, er sebuah kota sekitar nol koma enam.
        self.main(FadeIn(o.kemarau), Create(o.garis), rt=1.2)
        self.main(Create(o.satu), FadeIn(o.penanda), rt=0.6)
        self.k(8)  # Wabah padam sendiri.
        self.main(FadeIn(o.padam), rt=0.6)
        self.k(9)  # Lalu musim hujan datang.
        self.main(FadeIn(o.hujan), rt=0.6)
        self.k(10)  # Jumlah nyamuk menjadi dua kali.
        self.main(FadeIn(o.f1, shift=LEFT * 0.3), o.penanda.animate.next_to(o.garis.n2p(1.2), UP, buff=0.05), rt=0.8)
        self.k(11)  # Peluang nyamuk bertahan cukup lama juga menjadi dua kali.
        self.main(FadeIn(o.f2, shift=LEFT * 0.3), rt=0.8)
        self.k(12)  # Karena er adalah perkalian, ... dua koma empat.
        self.main(Write(o.hasil), rt=1.5)
        self.main(o.penanda.animate.next_to(o.garis.n2p(2.4), UP, buff=0.05), rt=1.0)
        self.k(13)  # Ambang satu terlewati.
        self.main(Indicate(o.satu, color=MERAH), FadeIn(o.terlewati), rt=1.0)
        self.k(14)  # Apa artinya?
        self.ganti(VGroup(o.susun, o.garis, o.satu, o.penanda, o.terlewati), FadeIn(o.tanya), rt=0.6)
        self.k(15)  # Mulai dari seratus kasus.
        self.main(FadeIn(o.mulai), rt=0.8)
        self.k(16)  # Dengan er nol koma enam, ... sekitar delapan.
        self.main(FadeIn(o.k_sedikit), rt=1.0)
        self.k(17)  # Dengan er dua koma empat, menjadi sekitar delapan ribu.
        self.main(GrowFromEdge(o.besar, DOWN), FadeIn(o.k_besar[1]), rt=1.5)
        self.main(FadeIn(o.seribu), rt=0.6)

    def construct(self):
        self.mulai()
        self.siapkan()
        o = self.o
        self.k(1)  # Sekarang kita masukkan musim hujan.
        self.main(Write(o.t), rt=1.0)
        self.k(2)  # Hujan meninggalkan genangan di ember, ban bekas, pot, dan talang.
        self.main(LaggedStart(*[FadeIn(w, shift=UP * 0.2) for w in o.wadah], lag_ratio=0.3), rt=1.8)
        self.k(3)  # Nyamuk Aedes cukup butuh sedikit air ... tujuh sampai sepuluh hari.
        self.main(FadeIn(o.siklus), rt=0.8)
        self.k(4)  # Jumlah nyamuk melonjak.
        self.main(LaggedStart(*[FadeIn(d, scale=0.3) for d in o.banyak], lag_ratio=0.03), rt=1.5)
        self.k(5)  # Udara yang lembap juga membantu nyamuk hidup lebih lama.
        self.main(FadeIn(o.lembap), rt=0.8)
        self.bagian_angka(VGroup(o.t, o.wadah, o.siklus, o.banyak, o.lembap))
        self.k(18)  # Hujan tidak membuat virusnya lebih ganas.
        self.ganti(VGroup(o.tanya, o.mulai, o.banding, o.seribu), FadeIn(o.ganas), rt=0.8)
        self.k(19)  # Hujan memutar beberapa kenop sekaligus, ...
        self.main(Write(o.kenop), rt=1.5)
        self.selesai()


class S5Shorts(S5Hujan):
    """Shorts 9:16: pembuka baru (2 kalimat) + S5 kalimat 6–17 + penutup pertanyaan (2 kalimat).
    Audio & cues dari gabung_shorts.py. Render: tools/produksi.sh shorts dbd S5Shorts"""
    KODE = "S5Shorts"
    GESER = -3  # kalimat S5 ke-6 = kalimat ke-3 Shorts

    def construct(self):
        self.mulai()
        self.siapkan()
        o = self.o
        tanya = teks("Kenapa DBD melonjak saat musim hujan?", 40)
        jawab = teks("Jawabannya: perkalian.", 36, KUNING).next_to(tanya, DOWN, buff=0.5)
        pembuka = VGroup(tanya, jawab)
        akhir = VGroup(
            teks("Bagaimana memutar kenopnya ke arah sebaliknya?", 36),
            teks("Tonton video lengkapnya", 30, KUNING),
            Text("Ada Matematikanya", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.5)
        pas_layar(akhir, tinggi=0.6)

        self.ke(1)  # Kenapa DBD melonjak saat musim hujan?
        self.main(Write(tanya), rt=1.2)
        self.ke(2)  # Jawabannya ada di perkalian.
        self.main(FadeIn(jawab, shift=UP * 0.2), rt=0.6)
        self.bagian_angka(pembuka)
        n = len(self.kal)
        self.ke(n - 1)  # Lalu, bagaimana cara memutar kenopnya ke arah sebaliknya?
        self.ganti(VGroup(o.tanya, o.mulai, o.banding, o.seribu), FadeIn(akhir[0]), rt=0.8)
        self.ke(n)  # Tonton video lengkapnya.
        self.main(FadeIn(akhir[1]), FadeIn(akhir[2]), rt=0.8)
        self.selesai()


class S6Batas(DbdVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        awas = teks("Tapi hati-hati.", 48, MERAH)
        ilustrasi = teks("angka tadi = ilustrasi, bukan hitungan kota tertentu", 28, MUTED).next_to(awas, DOWN, buff=0.4)
        t = judul("Batas model")
        kosong = VGroup(*[RoundedRectangle(corner_radius=0.15, width=6.2, height=2.6, color=MUTED, stroke_width=2)
                          for _ in range(4)]).arrange_in_grid(2, 2, buff=0.3)
        if PORTRAIT:
            kosong.arrange(DOWN, buff=0.25)
        pas_layar(kosong, tinggi=0.78).next_to(t, DOWN, buff=0.3)

        def isi(i, s, color):
            j = Text(s, font_size=26, color=color)
            j.scale_to_fit_width(min(j.width, kosong[i].width * 0.85))
            return j.move_to(kosong[i].get_top() + DOWN * 0.35)

        j1, j2 = isi(0, "1. R adalah rata-rata", KUNING), isi(1, "2. Ada 4 jenis virus dengue", KUNING)
        j3, j4 = isi(2, "3. Tidak semua tercatat", KUNING), isi(3, "4. Bukan hanya hujan", KUNING)

        def ruang(i, judul_):  # area isi di bawah judul kartu
            return kosong[i].get_center() + DOWN * 0.25, kosong[i].width * 0.8, kosong[i].height * 0.55

        c, w, h = ruang(0, j1)
        kampung = VGroup(*[Square(0.45, fill_color=cl, fill_opacity=0.8, stroke_width=0)
                           for cl in (HIJAU, KUNING, MERAH, HIJAU, KUNING)]).arrange(RIGHT, buff=0.15)
        kampung.scale_to_fit_width(min(kampung.width, w)).move_to(c)

        c, w, h = ruang(1, j2)
        kebal = Text("sembuh → kebal terhadap jenis yang sama", font_size=20, color=TXT)
        kebal.scale_to_fit_width(min(kebal.width, w)).move_to(c + UP * h * 0.3)
        ax = Axes(x_range=[0, 10, 5], y_range=[0, 1, 1], x_length=w * 0.8, y_length=h * 0.45,
                  axis_config={"color": MUTED, "include_ticks": False}).move_to(c + DOWN * h * 0.2)
        kurva = ax.plot(lambda x: 1 / (1 + np.exp(-(x - 4))), color=MERAH)
        tak = Text("kasus tidak naik tanpa batas", font_size=18, color=MUTED).next_to(ax, DOWN, buff=0.05)

        c, w, h = ruang(2, j3)
        # gunung es di sepertiga kiri kartu, label di dua pertiga kanan (tetap di dalam kotak)
        es = Triangle(color=TXT, fill_opacity=0.3).stretch_to_fit_height(h * 0.85).stretch_to_fit_width(w * 0.28)
        es.move_to(c + LEFT * w * 0.3)
        laut = Line(es.get_left() + LEFT * 0.15, es.get_right() + RIGHT * 0.15, color=BIRU).shift(UP * h * 0.15)
        l_es = VGroup(Text("tercatat", font_size=18, color=TXT),
                      Text("tidak bergejala / ringan", font_size=18, color=BIRU)).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        l_es.scale_to_fit_width(min(l_es.width, w * 0.55))
        l_es.next_to(laut, RIGHT, buff=0.2).align_to(laut, UP).shift(UP * 0.25)

        c, w, h = ruang(3, j4)
        faktor = Text("suhu · perpindahan orang · El Niño", font_size=22, color=TXT)
        faktor.scale_to_fit_width(min(faktor.width, w)).move_to(c + UP * h * 0.15)
        kemenkes = Text("Kemenkes: lonjakan 2024 dikaitkan El Niño", font_size=18, color=MUTED)
        kemenkes.scale_to_fit_width(min(kemenkes.width, w)).next_to(faktor, DOWN, buff=0.25)

        self.ke(1)  # Tapi hati-hati.
        self.main(FadeIn(awas, scale=1.1), rt=0.8)
        self.ke(2)  # Angka tadi hanyalah ilustrasi, ...
        self.main(FadeIn(ilustrasi), rt=0.8)
        self.ke(3)  # Model sederhana ini juga punya batas.
        self.ganti(VGroup(awas, ilustrasi), FadeIn(t), Create(kosong), rt=1.0)
        self.ke(4)  # Pertama, er adalah rata-rata.
        self.main(FadeIn(j1), rt=0.6)
        self.ke(5)  # Satu kampung dengan banyak genangan ...
        self.main(LaggedStart(*[FadeIn(k) for k in kampung], lag_ratio=0.2), rt=1.0)
        self.ke(6)  # Kedua, ada empat jenis virus dengue.
        self.main(FadeIn(j2), rt=0.6)
        self.ke(7)  # Orang yang pernah sembuh menjadi kebal terhadap jenis yang sama.
        self.main(FadeIn(kebal), rt=0.8)
        self.ke(8)  # Semakin banyak yang kebal, ... wabah mereda.
        self.main(Create(ax), rt=0.6)
        self.main(Create(kurva), rt=1.5)
        self.ke(9)  # Karena itu kasus tidak naik tanpa batas.
        self.main(FadeIn(tak), rt=0.6)
        self.ke(10)  # Ketiga, tidak semua infeksi tercatat.
        self.main(FadeIn(j3), rt=0.6)
        self.ke(11)  # Sebagian besar orang yang terinfeksi tidak bergejala ...
        self.main(FadeIn(es), Create(laut), FadeIn(l_es), rt=1.2)
        self.ke(12)  # Keempat, hujan bukan satu-satunya faktor.
        self.main(FadeIn(j4), rt=0.6)
        self.ke(13)  # Suhu, perpindahan orang, dan ... El Nino juga berperan.
        self.main(FadeIn(faktor), rt=0.8)
        self.ke(14)  # Kementerian Kesehatan mengaitkan lonjakan ... El Nino.
        self.main(FadeIn(kemenkes), rt=0.8)
        self.selesai()


class S7PetaMateri(DbdVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD", HIJAU), ("SMP", BIRU), ("SMA", KUNING), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=2.0, height=0.7 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=26, color=TXT).next_to(kotak, UP, buff=0.1)))
        anak.arrange(RIGHT, buff=0.05, aligned_edge=DOWN)
        pas_layar(anak, lebar=0.45, tinggi=0.5).to_edge(LEFT, buff=0.6).shift(DOWN * 0.6)
        kanan_x = float(anak.get_right()[0]) + 0.5

        def ket(s, ref, color=TXT, size=26, buff=0.15):
            m = Text(s, font_size=size, color=color)
            maks = config.frame_width / 2 - 0.4 - kanan_x
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m.next_to(ref, DOWN, buff=buff).align_to(np.array([kanan_x, 0, 0]), LEFT)

        y0 = Dot().move_to([kanan_x, t.get_bottom()[1] - 0.3, 0]).set_opacity(0)
        sd = ket("SD: perkalian desimal & persen", y0, HIJAU)
        sd2 = MathTex(r"0{,}6 \times 2 \times 2 = 2{,}4", font_size=36, color=TXT).next_to(sd, DOWN, buff=0.1).align_to(sd, LEFT)
        smp = ket("SMP: bilangan berpangkat & peluang", sd2, BIRU, buff=0.3)
        smp2 = MathTex(r"0{,}9^{10} \approx 0{,}35", font_size=36, color=TXT).next_to(smp, DOWN, buff=0.1).align_to(smp, LEFT)
        sma = ket("SMA: barisan & deret geometri", smp2, KUNING, buff=0.3)
        sma2 = MathTex(r"1, 2, 4, 8, \ldots \ (\text{rasio } R)", font_size=36, color=TXT).next_to(sma, DOWN, buff=0.1).align_to(sma, LEFT)
        daftar = VGroup(sd, sd2, smp, smp2, sma, sma2)
        if PORTRAIT or daftar.get_bottom()[1] < -config.frame_height / 2 + 0.2:
            pas_layar(daftar, lebar=0.5, tinggi=0.7)

        syarat = rumus(r"\text{deret geometri tak hingga punya jumlah terbatas} \iff |r| < 1", 40, TXT)
        d1 = rumus(r"R = 0{,}6:\ 100 + 60 + 36 + \cdots = 250", 46, HIJAU)
        d2 = rumus(r"R = 2{,}4:\ 100 + 240 + 576 + \cdots \to \infty", 46, MERAH)
        kunci = rumus(r"|r| < 1 \iff R < 1", 64, KUNING)
        kotak = SurroundingRectangle(kunci, color=KUNING, buff=0.25)
        grup = VGroup(syarat, d1, d2, VGroup(kunci, kotak)).arrange(DOWN, buff=0.45)
        pas_layar(grup, tinggi=0.7).next_to(t, DOWN, buff=0.4)
        kuliah = VGroup(Text("Kuliah: persamaan diferensial", font_size=28, color=MERAH),
                        MathTex(r"\frac{dI}{dt} = \cdots", font_size=40, color=TXT)).arrange(RIGHT, buff=0.4)
        pas_layar(kuliah).to_edge(DOWN, buff=0.4)

        self.ke(1)  # Sebelum kita tutup, coba perhatikan matematika apa saja ...
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD, kamu belajar perkalian desimal dan persen.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Itulah yang kita pakai untuk menghitung er: ...
        self.main(FadeIn(sd2), rt=0.8)
        self.ke(4)  # Di SMP, kamu belajar bilangan berpangkat dan peluang.
        self.main(Indicate(anak[1]), FadeIn(smp), rt=0.8)
        self.ke(5)  # Itulah peluang nyamuk bertahan sepuluh hari: ...
        self.main(FadeIn(smp2), rt=0.8)
        self.ke(6)  # Di SMA, ada barisan dan deret geometri.
        self.main(Indicate(anak[2]), FadeIn(sma), rt=0.8)
        self.ke(7)  # Satu, dua, empat, delapan adalah barisan geometri dengan rasio er.
        self.main(FadeIn(sma2), rt=0.8)
        self.ke(8)  # Dan ini menariknya.
        self.main(FadeOut(VGroup(anak, daftar)), rt=0.6)
        self.ke(9)  # Deret geometri tak hingga hanya punya jumlah yang terbatas ...
        self.main(Write(syarat), rt=1.5)
        self.ke(10)  # Dengan er nol koma enam, ... total sekitar dua ratus lima puluh ...
        self.main(Write(d1), rt=1.5)
        self.ke(11)  # Dengan er dua koma empat, jumlahnya terus membesar, ...
        self.main(Write(d2), rt=1.5)
        self.ke(12)  # Jadi ambang er sama dengan satu adalah syarat yang sama ...
        self.main(Write(kunci), Create(kotak), rt=1.2)
        self.ke(13)  # Di bangku kuliah, model ini ditulis sebagai persamaan diferensial, ...
        self.main(FadeIn(kuliah, shift=UP * 0.2), rt=1.0)
        self.selesai()


class S9Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga jadi latar end screen YouTube."""
    EPISODE = "dbd"
    KODE = "S9"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Kementerian Kesehatan RI (2024–2025). Data kasus DBD 2023–2024.",
            "WHO. Dengue and severe dengue (fact sheet).",
            "CDC. Life Cycle of Aedes Mosquitoes.",
            "CDC (2021). Dengue Vaccine: Recommendations of the ACIP. MMWR 70(6).",
            "Chan & Johansson (2012). The Incubation Periods of Dengue Viruses. PLoS ONE.",
            "Smith dkk. (2012). Ross, Macdonald, and a Theory for the Dynamics and Control\n"
            "    of Mosquito-Transmitted Pathogens. PLoS Pathogens.",
            "Schmidt dkk. (2018). Effects of desiccation stress on adult female longevity\n"
            "    in Aedes aegypti and Ae. albopictus. Parasites & Vectors.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.22)
        catatan = VGroup(
            Text("Angka R 0,6 → 2,4 di video ini adalah ilustrasi, bukan estimasi untuk kota tertentu.", font_size=18, color=MUTED),
            Text("Narasi menggunakan suara AI · tautan lengkap di deskripsi", font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.4)
        pas_layar(isi, lebar=0.9, tinggi=0.78).next_to(t, DOWN, buff=0.35)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.15), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


class S8Penutup(DbdVO):
    KODE = "S8"

    def construct(self):
        self.mulai()
        t = judul("Melawan DBD = memperkecil R")
        baris, k, kali = kartu_faktor()
        baris.next_to(t, DOWN, buff=0.6)
        m3 = teks("3M: kuras · tutup · daur ulang", 28, BIRU).next_to(baris, DOWN, buff=0.5)
        kel = teks("kelambu · losion antinyamuk", 28, KUNING).next_to(m3, DOWN, buff=0.3)
        kuadrat = rumus(r"\text{gigitan } \tfrac{1}{2} \ \Rightarrow\ R \times \tfrac{1}{4}", 44, KUNING)
        kuadrat.next_to(kel, DOWN, buff=0.35)
        kecil = teks("setiap langkah kecil ikut mengalikan R menjadi lebih kecil", 26, MUTED).to_edge(DOWN, buff=0.4)
        if kecil.get_top()[1] > kuadrat.get_bottom()[1] - 0.1:
            kecil.next_to(kuadrat, DOWN, buff=0.25)
        tanya = VGroup(
            Text("Giliranmu:", font_size=36, color=MUTED),
            MathTex(r"R = 2{,}4,\ \text{nyamuk tinggal } \tfrac{1}{2}", font_size=52, color=KUNING),
            MathTex(r"R_{\text{baru}} = \ ?", font_size=60, color=TXT),
            Text("Apakah wabah pasti padam?", font_size=36, color=TXT),
            Text("Tulis di kolom komentar", font_size=28, color=MUTED),
        ).arrange(DOWN, buff=0.35)
        pas_layar(tanya, tinggi=0.8)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Ada Matematikanya", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Model ini juga menjelaskan cara melawan DBD.
        self.main(Write(t), FadeIn(baris), rt=1.5)
        self.ke(2)  # Menguras, menutup, dan mendaur ulang ... memangkas jumlah nyamuk.
        self.main(FadeIn(m3), k[0].animate.scale(0.75), rt=1.2)
        self.ke(3)  # Kelambu dan losion antinyamuk memangkas gigitan.
        self.main(FadeIn(kel), k[1].animate.scale(0.75), rt=1.2)
        self.ke(4)  # Ingat, faktor gigitan muncul dua kali: ... seperempatnya.
        self.main(Write(kuadrat), rt=1.5)
        self.ke(5)  # Setiap langkah kecil ikut mengalikan er menjadi lebih kecil.
        self.main(FadeIn(kecil), rt=0.8)
        self.ke(6)  # Sekarang giliranmu.
        self.ganti(VGroup(t, baris, m3, kel, kuadrat, kecil), FadeIn(tanya[0]), rt=0.6)
        self.ke(7)  # Kalau er sebuah kota dua koma empat, ... berapa er yang baru?
        self.main(FadeIn(tanya[1]), rt=1.0)
        self.main(FadeIn(tanya[2]), rt=0.6)
        self.ke(8)  # Apakah wabahnya sudah pasti padam?
        self.main(FadeIn(tanya[3]), rt=0.8)
        self.ke(9)  # Tulis jawabanmu di kolom komentar.
        self.main(FadeIn(tanya[4]), rt=0.8)
        self.ke(10)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua episode)
        self.ganti(tanya, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


class Thumbnail(Scene):
    """Thumbnail 16:9. Render gambar diam: uv run manim -qh -s episodes/dbd/dbd.py Thumbnail
    → media/images/dbd/Thumbnail_ManimCE_*.png (1920×1080; YouTube menerima ≥1280×720)."""

    def construct(self):
        nym = nyamuk(4.0).set_color(MUTED)
        nym[1].set_color(MERAH)
        nym.to_edge(LEFT, buff=0.8).shift(UP * 0.4)
        r = MathTex(r"R > 1", font_size=170, color=KUNING)
        musim = Text("DBD × musim hujan", font_size=64, color=TXT)
        kanan = VGroup(r, musim).arrange(DOWN, buff=0.4, aligned_edge=LEFT)
        kanan.next_to(nym, RIGHT, buff=1.0)
        pas_layar(VGroup(nym, kanan), lebar=0.92, tinggi=0.7).move_to(UP * 0.3)
        merek = Text("Ada Matematikanya", font_size=40, color=KUNING).to_corner(DR, buff=0.5)
        tetes = VGroup(*[Line(UP * 0.25, ORIGIN, color=BIRU, stroke_width=4).move_to([x, y, 0])
                         for x, y in [(-6.2, 3.3), (-4.5, 3.6), (-2.8, 3.2), (3.5, 3.5), (5.2, 3.2), (6.4, 3.6)]])
        self.add(tetes, nym, kanan, merek)
