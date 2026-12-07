"""T8d — Ada Matematikanya #3: Kenapa macet bisa muncul tanpa sebab? (S1–S8 + Shorts + Thumbnail)

Audio & timing : vo/macet/S1.wav … S7.wav + vo/macet/cues.json (hasil jeda_vo.py macet)
Efek suara     : sfx/pop.mp3, sfx/whoosh.mp3 (opsional)
Draf           : uv run manim -ql macet.py S3Model
Episode        : ./produksi.sh episode macet "S1Hook S2Lingkaran S3Model S4Kritis S5Batas S6PetaMateri S7Penutup S8Pustaka"
Shorts (9:16)  : uv run manim -qh -r 1080,1920 macet.py ShortsMacet   (audio dipotong otomatis dari S2)
Thumbnail      : uv run manim -qh -s macet.py Thumbnail

Komentar di samping self.ke(i) = awal kalimat ke-i di naskah/macet.txt.
Simulasi (semua berlabel di layar):
  - lingkaran S2/Shorts : model kecepatan optimal (Bando dkk. 1995), 22 mobil, keliling 230 m — ILUSTRASI percobaan
    Sugiyama dkk. (2008), bukan rekaman data asli.
  - kotak S3/S4         : model Nagel–Schreckenberg (1992), seed tetap → hasil selalu sama.
"""
import json
import subprocess
from pathlib import Path

from manim import *
import numpy as np

from mui_base import *
from cabai import teks, kartu_tag, label_pojok, sumber
from weton import chip

if PORTRAIT:
    config.frame_width = config.frame_height * config.pixel_width / config.pixel_height


class MacetVO(SceneVO):
    EPISODE = "macet"

    def efek(self, nama, gain=-10):
        p = Path("sfx", f"{nama}.mp3")
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=True):
        if suara:
            self.efek("whoosh", gain=-16)
        super().ganti(keluar, *masuk, rt_keluar=rt_keluar, rt=rt)


# ---------- simulasi ----------
def sim_lingkaran(N=22, L=230.0, T=90.0, dt=0.05, t_ganggu=20.0):
    """Model kecepatan optimal di jalan lingkaran. Kembalikan (posisi[m], kecepatan[m/s]) per langkah dt.
    Parameter dipilih agar kecepatan awal ±32 km/jam dan gumpalan macet merambat mundur ±17 km/jam."""
    a, vmax, hc, w, lo = 1.5, 18.0, 10.5, 2.0, 5.0

    def V(h):
        return np.maximum(vmax * (np.tanh((h - hc) / w) + np.tanh((hc - lo) / w)) / (1 + np.tanh((hc - lo) / w)), 0)

    x = np.arange(N) * L / N
    v = np.full(N, V(L / N))
    X, Vs = [], []
    for k in range(int(T / dt) + 1):
        X.append(x.copy())
        Vs.append(v.copy())
        t = k * dt
        h = (np.roll(x, -1) - x) % L
        acc = a * (V(h) - v)
        if t_ganggu <= t < t_ganggu + 1.0:      # satu mobil (indeks 0) sedikit mengerem
            acc[0] = -2.0
        v = np.clip(v + acc * dt, 0, np.maximum(h - 4.0, 0) / 0.3)
        x = x + v * dt
    return np.array(X), np.array(Vs), dt, L


RING = sim_lingkaran()


def warna_laju(v):
    """Hijau (lancar) → kuning → merah (berhenti)."""
    r = float(np.clip(v / 8.0, 0, 1))
    return interpolate_color(ManimColor(MERAH), ManimColor(KUNING), r * 2) if r < 0.5 else \
        interpolate_color(ManimColor(KUNING), ManimColor(HIJAU), (r - 0.5) * 2)


def lingkaran_mobil(ts, r=2.3, sorot=False):
    """Jalan lingkaran + 22 mobil mengikuti ValueTracker ts (detik simulasi)."""
    X, Vs, dt, L = RING
    jalan = Circle(radius=r, color=MUTED, stroke_width=26, stroke_opacity=0.35)
    acuan = Circle(radius=r, stroke_opacity=0)

    def buat():
        k = int(np.clip(round(ts.get_value() / dt), 0, len(X) - 1))
        c, rr = acuan.get_center(), acuan.width / 2
        g = VGroup()
        for i, (x, v) in enumerate(zip(X[k], Vs[k])):
            a = PI / 2 - TAU * (x % L) / L
            d = Dot(c + rr * np.array([np.cos(a), np.sin(a), 0]), radius=0.11 * rr / 2.3, color=warna_laju(v))
            if sorot and i == 0:
                d.set_stroke(TXT, width=3)
            g.add(d)
        return g

    return VGroup(jalan, acuan), always_redraw(buat)


def nasch(L, rho, T, vmax=5, p=0.25, seed=1, warm=200):
    """Model Nagel–Schreckenberg di jalan melingkar. Baris = langkah waktu; -1 = kosong, ≥0 = kecepatan mobil."""
    rng = np.random.default_rng(seed)
    n = int(round(rho * L))
    pos = np.sort(rng.choice(L, n, replace=False))
    v = np.zeros(n, int)
    hist = []
    for t in range(warm + T):
        gap = (np.roll(pos, -1) - pos - 1) % L
        v = np.minimum(v + 1, vmax)                                   # 1. percepat
        v = np.minimum(v, gap)                                        # 2. jangan menabrak
        v = np.where(rng.random(n) < p, np.maximum(v - 1, 0), v)      # 3. rem acak
        pos = (pos + v) % L                                           # 4. maju
        o = np.argsort(pos)
        pos, v = pos[o], v[o]
        if t >= warm:
            row = -np.ones(L, int)
            row[pos] = v
            hist.append(row)
    return np.array(hist)


def gambar_ruang_waktu(rho, L=100, T=90, tinggi=4.6, seed=3):
    """Diagram ruang–waktu sebagai gambar piksel: biru = bergerak, merah = berhenti."""
    h = nasch(L, rho, T, seed=seed)
    img = np.zeros((T, L, 3), dtype=np.uint8)
    img[:] = [0x1E, 0x29, 0x3B]
    img[h > 0] = [0x38, 0xBD, 0xF8]
    img[h == 0] = [0xEF, 0x44, 0x44]
    im = ImageMobject(img)
    im.set_resampling_algorithm(RESAMPLING_ALGORITHMS["nearest"])
    return im.scale_to_fit_height(tinggi)


def diagram_fundamental():
    """Arus rata-rata (mobil per kotak per langkah) vs kepadatan, dari simulasi NaSch."""
    rho = np.array([0.02, 0.05, 0.08, 0.11, 0.13, 0.15, 0.18, 0.22, 0.27, 0.33, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9])
    q = []
    for r in rho:   # rata-rata 3 seed agar kurva halus
        q.append(np.mean([np.clip(h, 0, None).sum() / h.size for h in (nasch(800, r, 400, seed=s) for s in (1, 2, 3))]))
    return rho, np.array(q)


FD = diagram_fundamental()


def mobil_ikon(color=BIRU, s=1.0):
    badan = RoundedRectangle(corner_radius=0.06, width=0.55 * s, height=0.26 * s, color=color,
                             fill_color=color, fill_opacity=0.9, stroke_width=0)
    kaca = Rectangle(width=0.12 * s, height=0.18 * s, fill_color=BG, fill_opacity=0.8, stroke_width=0)
    return VGroup(badan, kaca.move_to(badan).shift(RIGHT * 0.13 * s))


# ---------- scene ----------
class S1Hook(MacetVO):
    KODE = "S1"

    def construct(self):
        self.mulai()
        tgl = Text("Selasa, 24 Maret 2026 · puncak arus balik", font_size=34, color=TXT).to_edge(UP, buff=0.5)
        data = [("2024", 266_173, MUTED, "±266 rb*"), ("2025", 275_685, MUTED, "275,7 rb"),
                ("2026", 256_338, KUNING, "256,3 rb")]
        skala = 3.6 / 300_000
        batang = VGroup(*[Rectangle(width=1.5, height=v * skala, color=c, fill_opacity=0.85, stroke_width=0)
                          for _, v, c, _ in data]).arrange(RIGHT, buff=1.0, aligned_edge=DOWN)
        batang.shift(UP * (-2.5 - batang.get_bottom()[1])).to_edge(LEFT, buff=1.2)
        angka = VGroup(*[Text(s, font_size=28, color=TXT).next_to(b, UP, buff=0.12) for b, (_, _, _, s) in zip(batang, data)])
        tahun = VGroup(*[Text(t, font_size=26, color=MUTED).next_to(b, DOWN, buff=0.12) for b, (t, _, _, _) in zip(batang, data)])
        ket = Text("kendaraan kembali ke Jabotabek\nlewat 4 gerbang tol utama,\npada hari tersibuk arus balik",
                   font_size=24, color=MUTED, line_spacing=0.8)
        ket.scale_to_fit_width(min(ket.width, config.frame_width / 2 - 0.5 - (batang.get_right()[0] + 0.8)))
        ket.next_to(batang, RIGHT, buff=0.8).align_to(batang, UP)
        dua = Text("≈ 2× hari biasa", font_size=40, color=KUNING).next_to(ket, DOWN, buff=0.5).align_to(ket, LEFT)
        src = sumber("Sumber: Jasa Marga (via Bisnis.com, InfoPublik, MerahPutih) · *2024 dihitung dari selisih dua rilis kumulatif")
        pas_layar(src, lebar=0.95).to_corner(DR, buff=0.25)

        nas_j = Text("Pergerakan orang selama masa Lebaran (Kemenhub)", font_size=30, color=TXT)
        nas = VGroup(chip("2024: 162,2 juta", TXT, 30), chip("2025: 154 juta", TXT, 30),
                     chip("2026: 147,55 juta", KUNING, 30)).arrange(RIGHT, buff=0.4)
        nas_g = VGroup(nas_j, nas).arrange(DOWN, buff=0.5).move_to(ORIGIN)
        src2 = sumber("Sumber: Kemenhub, penutupan Posko Angkutan Lebaran 2025 & 2026 · metode dapat berbeda antartahun")
        pas_layar(src2, lebar=0.95).to_corner(DR, buff=0.25)

        jalan = Rectangle(width=12, height=1.0, fill_color="#1E293B", fill_opacity=1, stroke_width=0).shift(DOWN * 0.3)
        marka = DashedLine(jalan.get_left(), jalan.get_right(), color=MUTED, dash_length=0.3).move_to(jalan)
        mobil = VGroup(*[mobil_ikon(BIRU) for _ in range(9)]).arrange(RIGHT, buff=0.55).move_to(jalan).shift(LEFT * 1.5)
        rapat = mobil.copy().arrange(RIGHT, buff=0.08).move_to(jalan).shift(LEFT * 0.5)
        for m in rapat:
            m[0].set_fill(MERAH).set_color(MERAH)
        tanya = chip("kecelakaan di depan?", MUTED, 28).next_to(jalan, UP, buff=0.6).shift(RIGHT * 3.6)
        lepas = mobil.copy().arrange(RIGHT, buff=0.55).move_to(jalan).shift(RIGHT * 1.2)
        tidak = VGroup(chip("✗ kecelakaan", MERAH, 28), chip("✗ jalan menyempit", MERAH, 28)).arrange(RIGHT, buff=0.5)
        tidak.next_to(jalan, DOWN, buff=0.6)
        kosong = Text("(ilustrasi)", font_size=18, color=MUTED).next_to(jalan, UP, buff=0.1).align_to(jalan, LEFT)
        tanya2 = teks("Jadi, dari mana datangnya macet itu?", 46).shift(UP * 0.4)
        seri = Text("Ada Matematikanya", font_size=34, color=KUNING).next_to(tanya2, DOWN, buff=0.7)

        self.ke(1)  # Selasa, 24 Maret 2026.
        self.main(Write(tgl), rt=1.2)
        self.ke(2)  # Hari itu, lebih dari 250 ribu kendaraan masuk kembali ke Jabotabek ...
        self.main(GrowFromEdge(batang[2], DOWN), FadeIn(tahun[2]), FadeIn(ket), FadeIn(src), rt=1.2)
        self.main(FadeIn(angka[2]), rt=0.6)
        self.ke(3)  # Hampir dua kali lalu lintas hari biasa.
        self.efek("pop")
        self.main(FadeIn(dua, scale=1.3), rt=0.8)
        self.ke(4)  # Ini bukan kejadian sekali.
        self.main(Indicate(batang[2], color=KUNING), rt=0.8)
        self.ke(5)  # Puncak arus balik 2024 dan 2025 juga ...
        self.main(GrowFromEdge(batang[0], DOWN), GrowFromEdge(batang[1], DOWN), FadeIn(tahun[:2]), rt=1.2)
        self.main(FadeIn(angka[:2]), rt=0.6)
        self.ke(6)  # Secara nasional, Kemenhub mencatat sekitar 150 juta orang ...
        self.ganti(VGroup(tgl, batang, angka, tahun, ket, dua, src), FadeIn(nas_j), FadeIn(src2), rt=0.8)
        self.main(LaggedStart(*[FadeIn(c, shift=UP * 0.2) for c in nas], lag_ratio=0.3), rt=1.5)
        self.ke(7)  # Mungkin kamu pernah mengalaminya.
        self.ganti(VGroup(nas_g, src2), FadeIn(jalan), FadeIn(marka), FadeIn(mobil), FadeIn(kosong), rt=0.8)
        self.ke(8)  # Mobil merayap, lalu berhenti.
        self.main(Transform(mobil, rapat), rt=2.0)
        self.ke(9)  # Kamu menunggu, menebak ada kecelakaan di depan.
        self.main(FadeIn(tanya, shift=DOWN * 0.2), rt=0.8)
        self.ke(10)  # Lalu jalan lancar lagi, dan tidak ada apa-apa.
        self.main(Transform(mobil, lepas), FadeOut(tanya), rt=2.0)
        self.ke(11)  # Tidak ada kecelakaan, tidak ada jalan yang menyempit.
        self.main(LaggedStart(*[FadeIn(c, shift=UP * 0.2) for c in tidak], lag_ratio=0.4), rt=1.0)
        self.ke(12)  # Jadi, dari mana datangnya macet itu?
        self.ganti(VGroup(jalan, marka, mobil, kosong, tidak), Write(tanya2), rt=1.4)
        self.ke(13)  # Ternyata, ada matematikanya.
        self.main(FadeIn(seri, shift=UP * 0.2), rt=0.8)
        self.selesai()


class S2Lingkaran(MacetVO):
    KODE = "S2"

    def construct(self):
        self.mulai()
        ts = ValueTracker(0)
        jalan, mobil = lingkaran_mobil(ts, sorot=True)
        ring = VGroup(jalan, mobil)
        ring.to_edge(LEFT, buff=1.2).shift(DOWN * 0.2)
        jepang = label_pojok("Sugiyama dkk. (2008), Jepang · animasi = simulasi ilustrasi")
        x0 = ring.get_right()[0] + 0.9
        maks = config.frame_width / 2 - 0.4 - x0

        def baris(s, size=28, color=TXT):
            m = Text(s, font_size=size, color=color, line_spacing=0.8)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        ket = VGroup(baris("keliling 230 m"), baris("22 mobil"), baris("±30 km/jam, jaga jarak aman")
                     ).arrange(DOWN, buff=0.3, aligned_edge=LEFT)
        ket.move_to([x0 + ket.width / 2, 1.6, 0])
        bebas = VGroup(baris("✗ lampu merah", 26, MUTED), baris("✗ persimpangan", 26, MUTED),
                       baris("✗ jalan menyempit", 26, MUTED)).arrange(DOWN, buff=0.2, aligned_edge=LEFT)
        bebas.next_to(ket, DOWN, buff=0.5).align_to(ket, LEFT)
        harus = baris("seharusnya: tidak ada macet", 30, HIJAU).next_to(bebas, DOWN, buff=0.45).align_to(ket, LEFT)
        legenda = VGroup(*[VGroup(Dot(color=c, radius=0.1), Text(s, font_size=20, color=MUTED)).arrange(RIGHT, buff=0.15)
                           for c, s in [(HIJAU, "lancar"), (KUNING, "melambat"), (MERAH, "berhenti")]]
                         ).arrange(RIGHT, buff=0.4).next_to(ring, DOWN, buff=0.35)
        satu = baris("satu mobil sedikit melambat …", 28, KUNING)
        rantai = baris("… yang di belakangnya mengerem lebih kuat …", 26, KUNING)
        henti = baris("… sampai ada yang berhenti", 28, MERAH)
        bag2 = VGroup(satu, rantai, henti).arrange(DOWN, buff=0.35, aligned_edge=LEFT)
        bag2.move_to([x0 + bag2.width / 2, 1.0, 0])
        gumpal = baris("gumpalan macet —\ndi jalan tanpa hambatan", 30, MERAH).next_to(bag2, DOWN, buff=0.6).align_to(bag2, LEFT)
        simpul = kartu_tag("KESIMPULAN", "Jalan cukup padat → macet muncul sendiri.\nHambatan hanya pemicu.", KUNING,
                           w=min(maks + 0.3, 6.4), size=26)
        simpul.move_to([x0 + simpul.width / 2 - 0.15, 0.3, 0])

        self.ke(1)  # Tahun 2008, sekelompok peneliti di Jepang membuat percobaan sederhana.
        self.main(FadeIn(jepang), rt=0.8)
        self.ke(2)  # Mereka menyiapkan jalan berbentuk lingkaran, kelilingnya 230 meter.
        self.main(Create(jalan[0]), FadeIn(ket[0]), rt=1.2)
        self.ke(3)  # 22 mobil diminta melaju sekitar 30 km/jam, dengan jarak aman ...
        self.add(jalan[1])
        self.main(FadeIn(mobil), FadeIn(ket[1:]), FadeIn(legenda), rt=1.0)
        self.main(ts.animate.set_value(4.0), rate_func=linear, rt=4.0)
        self.ke(4)  # Tidak ada lampu merah, tidak ada persimpangan, tidak ada jalan yang menyempit.
        self.main(ts.animate.set_value(9.0), FadeIn(bebas), rate_func=linear, rt=4.0)
        self.ke(5)  # Kalau macet selalu butuh penyebab, di sini seharusnya tidak akan ada macet.
        self.main(ts.animate.set_value(14.0), FadeIn(harus), rate_func=linear, rt=4.0)
        self.ke(6)  # Awalnya semua lancar.
        self.main(ts.animate.set_value(17.0), rate_func=linear, rt=2.2)
        self.ke(7)  # Tapi tidak ada pengemudi yang bisa menjaga kecepatan persis sama.
        self.main(ts.animate.set_value(20.0), FadeOut(VGroup(ket, bebas, harus)), rate_func=linear, rt=4.2)
        self.ke(8)  # Satu mobil sedikit melambat.
        self.main(ts.animate.set_value(24.0), FadeIn(satu), rate_func=linear, rt=2.3)
        self.ke(9)  # Mobil di belakangnya mengerem, sedikit lebih kuat.
        self.main(ts.animate.set_value(28.0), FadeIn(rantai), rate_func=linear, rt=3.0)
        self.ke(10)  # Mobil berikutnya mengerem lebih kuat lagi.
        self.main(ts.animate.set_value(33.0), rate_func=linear, rt=3.0)
        self.ke(11)  # Gangguan kecil itu tumbuh, sampai ada mobil yang berhenti.
        self.main(ts.animate.set_value(38.0), FadeIn(henti), rate_func=linear, rt=4.0)
        self.ke(12)  # Terbentuklah gumpalan macet, di jalan yang sama sekali tidak terhalang.
        self.main(ts.animate.set_value(44.0), FadeIn(gumpal), rate_func=linear, rt=5.0)
        self.ke(13)  # Para peneliti menyimpulkan: kalau jalan cukup padat, macet bisa muncul dengan sendirinya.
        self.main(ts.animate.set_value(46.0), FadeOut(VGroup(bag2, gumpal)), rate_func=linear, rt=1.0)
        self.main(ts.animate.set_value(50.0), FadeIn(simpul), rate_func=linear, rt=4.4)
        self.ke(14)  # Hambatan di jalan hanyalah pemicu, bukan penyebab utamanya.
        self.main(ts.animate.set_value(58.0), Circumscribe(simpul[0], color=KUNING, buff=0.05), rate_func=linear, rt=4.5)
        self.selesai()


class S3Model(MacetVO):
    KODE = "S3"

    def construct(self):
        self.mulai()
        t = judul("Model kotak: Nagel & Schreckenberg (1992)")
        n = 16
        sel = VGroup(*[Square(0.62, stroke_color=MUTED, stroke_width=2) for _ in range(n)]).arrange(RIGHT, buff=0)
        sel.next_to(t, DOWN, buff=0.6)
        isi = {1: 2, 4: 1, 6: 0, 7: 0, 11: 3}
        mobil = VGroup()
        for i, v in isi.items():
            c = MERAH if v == 0 else BIRU
            m = VGroup(Square(0.5, fill_color=c, fill_opacity=0.9, stroke_width=0),
                       Text(str(v), font_size=24, color=BG, weight=BOLD)).move_to(sel[i])
            mobil.add(m)
        ket_v = Text("angka = kecepatan (kotak per langkah)", font_size=22, color=MUTED).next_to(sel, DOWN, buff=0.2)
        aturan = VGroup(
            kartu_tag("ATURAN 1", "belum mencapai batas → kecepatan + 1", HIJAU, 6.2, 24),
            kartu_tag("ATURAN 2", "jangan menabrak: kecepatan ≤ jarak ke depan", KUNING, 6.2, 24),
            kartu_tag("ATURAN 3", "dengan peluang kecil p: kecepatan − 1", MERAH, 6.2, 24),
            kartu_tag("ATURAN 4", "maju sesuai kecepatan", BIRU, 6.2, 24),
        ).arrange_in_grid(rows=2, cols=2, buff=(0.35, 0.3))
        pas_layar(aturan, lebar=0.95, tinggi=0.42).next_to(ket_v, DOWN, buff=0.4)
        jarak = Brace(VGroup(sel[5]), DOWN, buff=0.05, color=KUNING)
        ragu = Text("ragu · lengah · rem berlebihan", font_size=20, color=MERAH).next_to(aturan[2], DOWN, buff=0.1)
        hanya = teks("Hanya itu. Tanpa kecelakaan, tanpa jalan menyempit.", 30, HIJAU).to_edge(DOWN, buff=0.35)

        # diagram ruang–waktu
        sepi = gambar_ruang_waktu(0.08, tinggi=4.0)
        padat = gambar_ruang_waktu(0.30, tinggi=4.0)
        Group(sepi, padat).arrange(RIGHT, buff=1.3).shift(DOWN * 0.3)
        tutup = VGroup(*[Rectangle(width=im.width + 0.02, height=im.height + 0.02, fill_color=BG, fill_opacity=1,
                                   stroke_width=0).move_to(im) for im in (sepi, padat)])
        lab = VGroup(Text("jalan sepi", font_size=26, color=HIJAU).next_to(sepi, UP, buff=0.15),
                     Text("jalan padat", font_size=26, color=MERAH).next_to(padat, UP, buff=0.15))
        posisi = Text("posisi →", font_size=20, color=MUTED).next_to(sepi, DOWN, buff=0.1).align_to(sepi, LEFT)
        waktu = Text("waktu\n↓", font_size=20, color=MUTED, line_spacing=0.8).next_to(sepi, LEFT, buff=0.12, aligned_edge=UP)
        sim_lab = Text("hasil simulasi model kotak (Nagel–Schreckenberg)", font_size=20, color=MUTED).to_edge(UP, buff=0.3)
        c0 = padat.get_center()
        maju = Arrow(c0 + LEFT * 1.6 + UP * 1.2, c0 + RIGHT * 0.4 + UP * 0.8, buff=0, color=BIRU, stroke_width=6)
        l_maju = Text("mobil: maju →", font_size=24, color=BIRU)
        mundur = Arrow(c0 + RIGHT * 0.9 + DOWN * 0.2, c0 + LEFT * 0.3 + DOWN * 1.6, buff=0, color=KUNING, stroke_width=7)
        l_mundur = Text("macet: mundur ←", font_size=24, color=KUNING)
        VGroup(l_maju, l_mundur).arrange(RIGHT, buff=0.5).next_to(padat, DOWN, buff=0.15)
        uji = Text("Percobaan Sugiyama dkk. (2008): gumpalan juga merambat mundur, seperti di jalan tol",
                   font_size=20, color=MUTED)
        pas_layar(uji, lebar=0.94).to_edge(UP, buff=0.3)
        inti = teks("pemicunya sudah lama hilang — macetnya masih ada", 30, KUNING).to_edge(DOWN, buff=0.3)

        self.ke(1)  # Bagaimana menangkap ini dengan matematika?
        self.main(Write(t), rt=1.2)
        self.ke(2)  # Salah satu caranya sangat sederhana, diperkenalkan dua fisikawan Jerman pada tahun 1992.
        self.main(Indicate(t, color=KUNING), rt=0.8)
        self.ke(3)  # Bayangkan jalan sebagai deretan kotak.
        self.main(LaggedStart(*[Create(s) for s in sel], lag_ratio=0.05), rt=1.2)
        self.ke(4)  # Setiap kotak kosong, atau berisi satu mobil.
        self.main(LaggedStart(*[FadeIn(m[0], scale=0.6) for m in mobil], lag_ratio=0.2), rt=1.0)
        self.ke(5)  # Kecepatan mobil adalah jumlah kotak yang dilompati dalam satu langkah waktu.
        self.main(LaggedStart(*[FadeIn(m[1]) for m in mobil], lag_ratio=0.2), FadeIn(ket_v), rt=1.0)
        self.ke(6)  # Setiap langkah, semua mobil mengikuti empat aturan.
        self.main(Indicate(mobil, color=KUNING), rt=0.8)
        self.ke(7)  # Satu: kalau belum mencapai batas kecepatan, tambah kecepatan satu.
        self.efek("pop", gain=-14)
        self.main(FadeIn(aturan[0], shift=UP * 0.2), rt=0.7)
        self.ke(8)  # Dua: jangan menabrak.
        self.efek("pop", gain=-14)
        self.main(FadeIn(aturan[1], shift=UP * 0.2), rt=0.7)
        self.ke(9)  # Kalau jarak ke mobil di depan lebih pendek dari kecepatanmu, turunkan ...
        self.main(GrowFromCenter(jarak), Indicate(mobil[1], color=KUNING), rt=1.0)
        self.main(FadeOut(jarak), rt=0.4)
        self.ke(10)  # Tiga: dengan peluang kecil, kurangi kecepatan satu, tanpa alasan.
        self.efek("pop", gain=-14)
        self.main(FadeIn(aturan[2], shift=UP * 0.2), rt=0.7)
        self.ke(11)  # Ini mewakili pengemudi yang sesekali ragu, lengah, atau mengerem berlebihan.
        self.main(FadeIn(ragu), rt=0.6)
        self.ke(12)  # Empat: maju sesuai kecepatan.
        self.efek("pop", gain=-14)
        self.main(FadeIn(aturan[3], shift=UP * 0.2), rt=0.7)
        self.main(mobil[0].animate.shift(RIGHT * 0.62 * 2), mobil[4].animate.shift(RIGHT * 0.62 * 3), rt=0.8)
        self.ke(13)  # Hanya itu.
        self.ke(14)  # Tidak ada kecelakaan, tidak ada jalan yang menyempit.
        self.main(FadeIn(hanya), rt=0.6)
        self.ke(15)  # Sekarang kita gambar hasilnya dengan cara khusus.
        self.efek("whoosh", gain=-16)
        self.main(FadeOut(VGroup(t, sel, mobil, ket_v, aturan, ragu, hanya)), rt=0.6)
        self.add(sepi, padat, tutup)   # gambar langsung tertutup → terungkap baris demi baris
        self.main(FadeIn(sim_lab), rt=0.6)
        self.ke(16)  # Setiap baris adalah keadaan jalan pada satu langkah waktu, ...
        self.main(FadeIn(posisi, shift=RIGHT * 0.2), rt=0.8)
        self.ke(16, geser=3.6)  # ... dan baris berikutnya kita letakkan di bawahnya.
        self.main(FadeIn(waktu, shift=DOWN * 0.2), rt=0.8)
        self.ke(17)  # Kalau jalan sepi, mobil-mobil membentuk garis miring yang rapi.
        self.main(FadeIn(lab[0]), rt=0.5)
        self.main(tutup[0].animate.stretch(0.001, 1, about_edge=DOWN), rate_func=linear, rt=3.0)
        self.ke(18)  # Semua lancar.
        self.main(Indicate(lab[0]), rt=0.8)
        self.ke(19)  # Tapi tambahkan mobil, dan pola lain muncul.
        self.main(FadeIn(lab[1]), rt=0.5)
        self.main(tutup[1].animate.stretch(0.001, 1, about_edge=DOWN), rate_func=linear, rt=3.0)
        self.ke(20)  # Pita-pita gelap, tempat mobil berhenti, miring ke arah yang berlawanan.
        self.main(Indicate(lab[1], color=MERAH), rt=0.8)
        self.ke(21)  # Mobil bergerak maju, tapi macetnya bergerak mundur.
        self.main(GrowArrow(maju), FadeIn(l_maju), rt=0.9)
        self.main(GrowArrow(mundur), FadeIn(l_mundur), rt=0.9)
        self.ke(22)  # Setiap mobil masuk ke pita macet dari belakang, ... pitanya terus bergeser ke belakang.
        self.main(Indicate(mundur, color=KUNING, scale_factor=1.15), rt=1.0)
        self.ke(23)  # Dalam percobaan di Jepang tadi, gumpalan macet juga merambat mundur ...
        self.main(FadeOut(sim_lab), FadeIn(uji), rt=0.8)
        self.ke(24)  # Inilah sebabnya kamu bisa terjebak macet, padahal pemicunya sudah lama hilang ...
        self.main(FadeIn(inti, shift=UP * 0.2), rt=0.8)
        self.selesai()


class S4Kritis(MacetVO):
    KODE = "S4"

    def construct(self):
        self.mulai()
        rumus = VGroup(Text("arus", font_size=40, color=BIRU), MathTex(r"=", font_size=48, color=TXT),
                       Text("kepadatan", font_size=40, color=KUNING), MathTex(r"\times", font_size=48, color=TXT),
                       Text("kecepatan", font_size=40, color=HIJAU)).arrange(RIGHT, buff=0.3).to_edge(UP, buff=0.5)
        d_arus = Text("arus = mobil yang lewat satu titik per jam", font_size=22, color=BIRU)
        d_pad = Text("kepadatan = mobil per km jalan", font_size=22, color=KUNING)
        VGroup(d_arus, d_pad).arrange(RIGHT, buff=0.8).next_to(rumus, DOWN, buff=0.25)

        rho, q = FD
        ax = Axes(x_range=[0, 0.95, 0.1], y_range=[0, 0.6, 0.1], x_length=7.0, y_length=4.2,
                  axis_config={"color": MUTED, "include_ticks": False}, tips=True)
        ax.to_edge(LEFT, buff=1.0).shift(DOWN * 1.0)
        lx = Text("kepadatan", font_size=24, color=KUNING).next_to(ax.x_axis, DOWN, buff=0.15).align_to(ax.x_axis, RIGHT)
        ly = Text("arus", font_size=24, color=BIRU).next_to(ax.y_axis.get_top(), LEFT, buff=0.15)
        kurva = VMobject(color=BIRU, stroke_width=5).set_points_smoothly([ax.c2p(r, v) for r, v in zip(rho, q)])
        sim = Text("hasil simulasi model kotak", font_size=18, color=MUTED).next_to(ax, UP, buff=0.1).align_to(ax, RIGHT)
        ik = int(np.argmax(q))
        kritis = DashedLine(ax.c2p(rho[ik], 0), ax.c2p(rho[ik], q[ik] + 0.05), color=KUNING)
        l_kritis = Text("kepadatan kritis", font_size=22, color=KUNING).next_to(kritis.get_top(), RIGHT, buff=0.15)
        titik = Dot(ax.c2p(rho[0], q[0]), color=TXT, radius=0.1)
        kanan_x = ax.get_right()[0] + 0.6
        maks = config.frame_width / 2 - 0.4 - kanan_x

        def baris(s, size=26, color=TXT):
            m = Text(s, font_size=size, color=color, line_spacing=0.8)
            if m.width > maks:
                m.scale_to_fit_width(maks)
            return m

        k1 = baris("sepi: tambah mobil → arus naik", 26, HIJAU)
        k2 = baris("lewat titik kritis:\ngangguan kecil membesar,\narus justru turun", 26, MERAH)
        k3 = baris("jalan paling penuh ≠\njalan paling banyak\nmengalirkan mobil", 28, KUNING)
        kol = VGroup(k1, k2, k3).arrange(DOWN, buff=0.5, aligned_edge=LEFT)
        kol.move_to([kanan_x + kol.width / 2, ax.get_center()[1], 0])

        biasa = Dot(ax.c2p(0.06, np.interp(0.06, rho, q)), color=HIJAU, radius=0.12)
        l_biasa = Text("hari biasa", font_size=22, color=HIJAU).move_to(ax.c2p(0.33, 0.2))  # di bawah kurva
        l_biasa = VGroup(l_biasa, Line(l_biasa.get_left() + LEFT * 0.05, biasa.get_center() + RIGHT * 0.12,
                                       color=HIJAU, stroke_width=2))
        puncak = Dot(ax.c2p(0.32, np.interp(0.32, rho, q)), color=MERAH, radius=0.12)
        l_puncak = Text("puncak arus balik\n(±2× kendaraan)", font_size=22, color=MERAH, line_spacing=0.8)
        l_puncak.move_to(ax.c2p(0.64, 0.47))   # di atas kurva, di bawah label kepadatan kritis
        l_puncak = VGroup(l_puncak, Line(l_puncak.get_corner(DL) + DOWN * 0.02, puncak.get_center() + UR * 0.1,
                                         color=MERAH, stroke_width=2))
        ilus = Text("posisi titik = ilustrasi", font_size=18, color=MUTED).next_to(sim, DOWN, buff=0.05).align_to(sim, RIGHT)

        rek_j = teks("Rekayasa arus balik, pada intinya: mengatur kepadatan", 32).to_edge(UP, buff=0.6)
        rek1 = kartu_tag("TAMBAH RUANG", "sistem satu arah · lajur lawan arah\n→ kendaraan sama, ruang lebih luas", BIRU, 6.0, 24)
        rek2 = kartu_tag("SEBAR WAKTU", "kerja fleksibel · diskon tarif tol\n→ perjalanan tersebar ke lebih banyak hari", HIJAU, 6.0, 24)
        rek = VGroup(rek1, rek2).arrange(RIGHT, buff=0.4)
        pas_layar(rek, lebar=0.94).next_to(rek_j, DOWN, buff=0.5)
        kita = kartu_tag("BAGIAN KITA", "jaga jarak · jaga kecepatan tetap stabil", KUNING, 8.0, 28)
        kita.next_to(rek, DOWN, buff=0.5)
        stern = teks("Percobaan di AS (dilaporkan 2017): 1 mobil yang melaju tenang\n"
                     "di antara ±20 mobil lain meredam gelombang macet di lintasan lingkaran", 24, TXT)
        stern.next_to(kita, DOWN, buff=0.35)
        src = sumber("Stern dkk. (2018), Transportation Research Part C 89 · arXiv 1705.01693")
        batas = VGroup(chip("meredam gelombang ✓", HIJAU, 28), chip("menghapus macet saat jalan terlalu penuh ✗", MERAH, 28)
                       ).arrange(RIGHT, buff=0.4)
        pas_layar(batas, lebar=0.94).next_to(stern, DOWN, buff=0.35)

        def ke_titik(r):
            return titik.animate.move_to(ax.c2p(r, np.interp(r, rho, q)))

        self.ke(1)  # Kapan macet seperti ini muncul?
        self.ke(2)  # Kita butuh satu rumus.
        self.main(FadeIn(rumus[0]), FadeIn(rumus[1]), rt=0.6)
        self.ke(3)  # Arus, yaitu banyaknya mobil ..., sama dengan kepadatan, kali kecepatan.
        self.main(FadeIn(d_arus), rt=0.6)
        self.main(FadeIn(rumus[2:]), rt=1.0)
        self.ke(4)  # Kepadatan adalah banyaknya mobil di setiap kilometer jalan.
        self.main(FadeIn(d_pad), rt=0.6)
        self.ke(5)  # Saat jalan sepi, menambah mobil menambah arus.
        self.main(Create(ax), FadeIn(lx), FadeIn(ly), FadeIn(sim), FadeIn(titik), FadeIn(k1), rt=1.2)
        self.main(Create(kurva, rate_func=linear), MoveAlongPath(titik, VMobject().set_points_smoothly(
            [ax.c2p(r, v) for r, v in zip(rho[:ik + 1], q[:ik + 1])]), rate_func=linear), rt=2.0)
        self.ke(6)  # Semua masih bisa melaju kencang.
        self.ke(7)  # Tapi ada batasnya.
        self.main(Create(kritis), FadeIn(l_kritis), rt=1.0)
        self.ke(8)  # Lewat kepadatan tertentu, yang disebut kepadatan kritis, jarak antarmobil terlalu pendek.
        self.main(Indicate(l_kritis), rt=0.8)
        self.ke(9)  # Gangguan kecil tidak lagi mereda, tapi membesar.
        self.main(FadeIn(k2), rt=0.8)
        self.ke(10)  # Kecepatan turun lebih cepat daripada kepadatan naik, dan arus justru berkurang.
        self.main(ke_titik(0.6), rt=2.5)
        self.ke(11)  # Kalau digambar, arus naik, mencapai puncak, lalu turun.
        self.main(Indicate(kurva, color=KUNING), rt=1.2)
        self.ke(12)  # Jalan yang paling penuh bukan jalan yang paling banyak mengalirkan mobil.
        self.main(FadeIn(k3), FadeOut(titik), rt=0.8)
        self.ke(13)  # Sekarang kembali ke arus balik.
        self.main(FadeOut(kol), rt=0.5)
        self.ke(14)  # Ketika kendaraan yang masuk hampir 2× lipat hari biasa, ... melewati kepadatan kritis.
        self.main(FadeIn(biasa, scale=1.5), FadeIn(l_biasa), FadeIn(ilus), rt=0.8)
        self.main(FadeIn(puncak, scale=1.5), FadeIn(l_puncak), rt=0.8)
        self.ke(15)  # Itu sebabnya banyak rekayasa lalu lintas saat Lebaran, pada intinya, mengatur kepadatan.
        self.ganti(VGroup(rumus, d_arus, d_pad, ax, lx, ly, kurva, sim, kritis, l_kritis, biasa, l_biasa, puncak,
                          l_puncak, ilus), FadeIn(rek_j), rt=0.8)
        self.ke(16)  # Sistem satu arah dan lajur lawan arah menambah ruang ...
        self.main(FadeIn(rek1, shift=UP * 0.2), rt=0.8)
        self.ke(17)  # Pengaturan kerja fleksibel dan diskon tarif tol ...
        self.main(FadeIn(rek2, shift=UP * 0.2), rt=0.8)
        self.ke(18)  # Dan ada bagian yang bisa kita lakukan sendiri.
        self.main(FadeIn(kita, shift=UP * 0.2), rt=0.8)
        self.ke(19)  # Menjaga jarak, dan menjaga kecepatan tetap stabil, ...
        self.main(Indicate(kita[2], color=KUNING), rt=1.0)
        self.ke(20)  # Sebuah percobaan di Amerika Serikat, ...
        self.main(FadeIn(stern), FadeIn(src), rt=1.0)
        self.ke(21)  # Ini tidak menghapus macet saat jalan memang terlalu penuh.
        self.main(FadeIn(batas[1]), rt=0.8)
        self.ke(22)  # Tapi gelombangnya bisa lebih kecil, dan perjalanan lebih aman.
        self.main(FadeIn(batas[0]), rt=0.8)
        self.selesai()


class S5Batas(MacetVO):
    KODE = "S5"

    def construct(self):
        self.mulai()
        t = judul("Batas model kotak")
        b1 = kartu_tag("BATAS 1", "hanya satu lajur — di jalan tol, pindah lajur ikut memicu gangguan", MERAH, 11.0, 26)
        b2 = kartu_tag("BATAS 2", "semua pengemudi sama — padahal ada truk, bus, pengemudi yang lelah", MERAH, 11.0, 26)
        b3 = kartu_tag("BATAS 3", "tanpa hambatan — padahal ada gerbang tol, rest area, jalan menyempit", MERAH, 11.0, 26)
        bs = VGroup(b1, b2, b3).arrange(DOWN, buff=0.35)
        pas_layar(bs, lebar=0.92, tinggi=0.62).next_to(t, DOWN, buff=0.45)
        kritis = Text("→ di titik-titik itulah kepadatan kritis paling mudah terlewati", font_size=24, color=KUNING)
        pas_layar(kritis, lebar=0.9).next_to(bs, DOWN, buff=0.3)
        pola = VGroup(chip("menjelaskan pola ✓", HIJAU, 30), chip("meramal km macet ✗", MERAH, 30)).arrange(RIGHT, buff=0.6)
        pola.move_to(UP * 0.8)
        data = teks("untuk meramal: data lalu lintas sungguhan + model yang jauh lebih rumit", 26, MUTED).next_to(pola, DOWN, buff=0.5)
        salah = VGroup(Text("SALAH PAHAM", font_size=22, color=MERAH, weight=BOLD),
                       Text("macet = sebuah tempat", font_size=40, color=TXT)).arrange(DOWN, buff=0.2).move_to(UP * 1.6)
        coret = Line(salah[1].get_left(), salah[1].get_right(), color=MERAH, stroke_width=6)
        benar = Text("macet = gelombang", font_size=48, color=KUNING).next_to(salah, DOWN, buff=0.7)
        gel = FunctionGraph(lambda x: 0.45 * np.exp(-(x + 3) ** 2), x_range=[-6, 6], color=KUNING, stroke_width=6)
        gel.next_to(benar, DOWN, buff=0.6)
        ger = VGroup(Text("bergerak", font_size=28, color=TXT), Text("tumbuh", font_size=28, color=TXT),
                     Text("bisa menghilang", font_size=28, color=TXT)).arrange(RIGHT, buff=0.8).next_to(gel, DOWN, buff=0.4)
        gel2 = FunctionGraph(lambda x: 0.8 * np.exp(-(x - 1) ** 2 / 1.5), x_range=[-6, 6], color=KUNING, stroke_width=6).move_to(gel, DOWN)
        gel3 = FunctionGraph(lambda x: 0.02 * np.exp(-(x - 4) ** 2), x_range=[-6, 6], color=KUNING, stroke_width=6).move_to(gel, DOWN)

        self.ke(1)  # Tapi model kotak-kotak ini sangat disederhanakan.
        self.main(Write(t), rt=1.0)
        self.ke(2)  # Pertama, jalannya hanya satu lajur.
        self.main(FadeIn(b1, shift=UP * 0.2), rt=0.8)
        self.ke(3)  # Di jalan tol, mobil berpindah lajur, ...
        self.ke(4)  # Kedua, semua pengemudi dianggap sama.
        self.main(FadeIn(b2, shift=UP * 0.2), rt=0.8)
        self.ke(5)  # Kenyataannya, ada truk yang lambat di tanjakan, ...
        self.ke(6)  # Ketiga, model ini sengaja dibuat tanpa hambatan.
        self.main(FadeIn(b3, shift=UP * 0.2), rt=0.8)
        self.ke(7)  # Padahal saat arus balik, gerbang tol, pintu keluar rest area, ...
        self.main(Indicate(b3[2], color=KUNING), rt=1.0)
        self.ke(8)  # Di titik-titik itulah kepadatan kritis paling mudah terlewati.
        self.main(FadeIn(kritis), rt=0.8)
        self.ke(9)  # Jadi model ini menjelaskan pola, bukan meramal ...
        self.ganti(VGroup(t, bs, kritis), FadeIn(pola), rt=0.8)
        self.ke(10)  # Untuk itu, dibutuhkan data lalu lintas sungguhan ...
        self.main(FadeIn(data), rt=0.8)
        self.ke(11)  # Satu salah paham yang sering muncul: macet adalah sebuah tempat.
        self.ganti(VGroup(pola, data), FadeIn(salah), rt=0.8)
        self.main(Create(coret), rt=0.6)
        self.ke(12)  # Padahal, macet lebih mirip gelombang.
        self.main(FadeIn(benar, shift=UP * 0.2), Create(gel), rt=1.0)
        self.ke(13)  # Ia bergerak, tumbuh, dan bisa menghilang.
        self.main(Transform(gel, gel2), FadeIn(ger[0]), FadeIn(ger[1]), rt=1.2)
        self.main(Transform(gel, gel3), FadeIn(ger[2]), rt=1.2)
        self.selesai()


class S6PetaMateri(MacetVO):
    KODE = "S6"

    def construct(self):
        self.mulai()
        t = judul("Matematika di balik video ini")
        nama = [("SD–SMP", HIJAU), ("SMA", KUNING), ("Kuliah", MERAH)]
        anak = VGroup()
        for i, (n, c) in enumerate(nama):
            kotak = Rectangle(width=2.0, height=0.8 * (i + 1), fill_color=c, fill_opacity=0.35, stroke_color=c)
            anak.add(VGroup(kotak, Text(n, font_size=26, color=TXT).next_to(kotak, UP, buff=0.1)))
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
        sd = baris(Text("SD–SMP: kecepatan = jarak ÷ waktu", font_size=26, color=HIJAU), y0, 0.15)
        sd2 = baris(pasang(MathTex(r"v = \frac{s}{t}", font_size=36, color=TXT), "= kotak per langkah"), sd, 0.12)
        smp = baris(Text("SMP–SMA: fungsi & grafiknya", font_size=26, color=BIRU), sd2, 0.3)
        smp2 = baris(pasang(MathTex(r"q = \rho \cdot v", font_size=36, color=TXT), "arus vs kepadatan: naik, lalu turun"), smp, 0.12)
        sma = baris(Text("SMA: peluang", font_size=26, color=KUNING), smp2, 0.3)
        sma2 = baris(Text("aturan 3: mengerem tanpa alasan, dengan peluang p", font_size=22, color=MUTED), sma, 0.12)
        kul = baris(Text("Kuliah: persamaan diferensial parsial", font_size=26, color=MERAH), sma2, 0.3)
        kul2 = baris(pasang(MathTex(r"\frac{\partial \rho}{\partial t} + \frac{\partial (\rho v)}{\partial x} = 0",
                                    font_size=34, color=TXT), "lalu lintas seperti aliran zat cair"), kul, 0.12)
        lwr = baris(Text("model LWR: Lighthill & Whitham (1955), Richards (1956)", font_size=22, color=MUTED), kul2, 0.12)
        oto = baris(Text("Otomata seluler + simulasi komputer: Nagel & Schreckenberg (1992)", font_size=24, color=MUTED), lwr, 0.3)
        daftar = VGroup(sd, sd2, smp, smp2, sma, sma2, kul, kul2, lwr, oto)
        if daftar.get_bottom()[1] < -config.frame_height / 2 + 0.3:
            daftar.shift(UP * (-config.frame_height / 2 + 0.3 - daftar.get_bottom()[1]))

        self.ke(1)  # Matematika apa saja yang tadi kita pakai?
        self.main(Write(t), LaggedStart(*[FadeIn(a, shift=UP * 0.2) for a in anak], lag_ratio=0.2), rt=1.5)
        self.ke(2)  # Di SD dan SMP, kamu belajar kecepatan sebagai jarak dibagi waktu.
        self.main(Indicate(anak[0]), FadeIn(sd), rt=0.8)
        self.ke(3)  # Itulah dasar setiap langkah mobil di kotak-kotak tadi.
        self.main(FadeIn(sd2), rt=0.8)
        self.ke(4)  # Di SMP dan SMA, kamu belajar fungsi dan grafiknya.
        self.main(FadeIn(smp), rt=0.8)
        self.ke(5)  # Hubungan arus dan kepadatan adalah fungsi yang naik, lalu turun.
        self.main(FadeIn(smp2), rt=0.8)
        self.ke(6)  # Di SMA, kamu juga belajar peluang.
        self.main(Indicate(anak[1]), FadeIn(sma), rt=0.8)
        self.ke(7)  # Itulah aturan ketiga, mengerem tanpa alasan.
        self.main(FadeIn(sma2), rt=0.8)
        self.ke(8)  # Di kuliah, kepadatan lalu lintas bisa diperlakukan seperti aliran zat cair, ...
        self.main(Indicate(anak[2]), FadeIn(kul), rt=0.8)
        self.main(FadeIn(kul2), rt=1.0)
        self.ke(9)  # Model klasiknya dikembangkan pada tahun 1950-an.
        self.main(FadeIn(lwr), rt=0.8)
        self.ke(10)  # Sedangkan model kotak-kotak tadi termasuk otomata seluler, ...
        self.main(FadeIn(oto), rt=0.8)
        self.selesai()


class S7Penutup(MacetVO):
    KODE = "S7"

    def construct(self):
        self.mulai()
        rantai = VGroup(chip("terlalu banyak mobil", TXT, 26), chip("jarak terlalu rapat", TXT, 26),
                        chip("gangguan kecil membesar", KUNING, 26), chip("gelombang merambat mundur", MERAH, 26))
        rantai.arrange(DOWN, buff=0.45)
        panah = VGroup(*[Arrow(rantai[i].get_bottom(), rantai[i + 1].get_top(), buff=0.05, color=MUTED, stroke_width=3)
                         for i in range(3)])
        ring = VGroup(rantai, panah).move_to(ORIGIN)
        gil = Text("Giliranmu:", font_size=36, color=MUTED).to_edge(UP, buff=0.5)

        def ruas(nama, n, ket, c):
            jalan = Rectangle(width=9.0, height=0.7, fill_color="#1E293B", fill_opacity=1, stroke_width=0)
            xs = np.linspace(-4.35, 4.35, n)
            titik = VGroup(*[Dot([x, 0, 0], radius=0.045, color=c) for x in xs]).move_to(jalan)
            lab = Text(nama, font_size=34, color=c, weight=BOLD).next_to(jalan, LEFT, buff=0.3)
            k = Text(ket, font_size=26, color=TXT).next_to(jalan, DOWN, buff=0.15)
            return VGroup(lab, jalan, titik, k)

        A = ruas("A", 40, "1 km · 40 mobil · 50 km/jam", HIJAU)
        B = ruas("B", 80, "1 km · 80 mobil · 20 km/jam", MERAH)
        AB = VGroup(A, B).arrange(DOWN, buff=0.6).next_to(gil, DOWN, buff=0.5)
        pas_layar(AB, lebar=0.9)
        tanya = Text("Ruas mana yang meloloskan lebih banyak mobil setiap jam?", font_size=32, color=KUNING)
        pas_layar(tanya, lebar=0.92).next_to(AB, DOWN, buff=0.45)
        tulis = Text("Tulis jawaban & caramu di kolom komentar", font_size=26, color=MUTED).next_to(tanya, DOWN, buff=0.3)
        salam = teks("Selamat kembali ke rumah,\nhati-hati di jalan.", 44, TXT)
        tagline = VGroup(Text("Matematika ada di mana-mana.", font_size=52, color=TXT),
                         Text("Ada Matematikanya", font_size=34, color=KUNING)).arrange(DOWN, buff=0.5)
        pas_layar(tagline)

        self.ke(1)  # Macet yang muncul tanpa sebab ternyata punya sebab: ...
        urut = [rantai[0], panah[0], rantai[1], panah[1], rantai[2], panah[2], rantai[3]]
        self.main(LaggedStart(*[FadeIn(m, shift=DOWN * 0.15) for m in urut], lag_ratio=0.35), rt=4.0)
        self.ke(2)  # Sekarang giliranmu.
        self.ganti(ring, FadeIn(gil), rt=0.6)
        self.ke(3)  # Ruas jalan A sepanjang 1 km berisi 40 mobil, yang melaju 50 km/jam.
        self.main(FadeIn(A), rt=1.0)
        self.ke(4)  # Ruas B, sama panjangnya, berisi 80 mobil, yang melaju 20 km/jam.
        self.main(FadeIn(B), rt=1.0)
        self.ke(5)  # Ruas mana yang meloloskan lebih banyak mobil setiap jam?
        self.main(FadeIn(tanya), rt=0.8)
        self.ke(6)  # Tulis jawaban dan caramu di kolom komentar.
        self.main(FadeIn(tulis), rt=0.6)
        self.ke(7)  # Selamat kembali ke rumah, dan hati-hati di jalan.
        self.ganti(VGroup(gil, AB, tanya, tulis), FadeIn(salam), rt=0.8)
        self.ke(8)  # Ingat, matematika ada di mana-mana.  (penutup tetap semua episode)
        self.ganti(salam, FadeIn(tagline[0], scale=0.9), rt=0.8)
        self.main(FadeIn(tagline[1]), rt=0.6)
        self.selesai()


class S8Pustaka(SceneDiam):
    """Daftar pustaka tanpa narasi (±10 dtk); juga latar end screen YouTube."""
    EPISODE = "macet"
    KODE = "S8"
    DURASI = 10.0

    def construct(self):
        self.mulai()
        t = judul("Daftar Pustaka")
        rujukan = [
            "Kemenhub: penutupan Posko Angkutan Lebaran 2025 (via iNews, 12 Apr 2025) & 2026 (via kumparan, 30 Mar 2026).",
            "Jasa Marga: arus balik 2024 (via Bisnis.com, Metrotvnews, MerahPutih), 2025 (via InfoPublik), 2026 (via Bisnis.com).",
            "Sugiyama, Y. dkk. (2008). Traffic jams without bottlenecks. New Journal of Physics 10, 033001.",
            "Nagel, K. & Schreckenberg, M. (1992). A cellular automaton model for freeway traffic. J. Phys. I France 2, 2221.",
            "Bando, M. dkk. (1995). Dynamical model of traffic congestion and numerical simulation. Phys. Rev. E 51, 1035.",
            "Stern, R. E. dkk. (2018). Dissipation of stop-and-go waves via control of autonomous vehicles.\n"
            "    Transportation Research Part C 89, 205–221.",
            "Lighthill, M. J. & Whitham, G. B. (1955). On kinematic waves II. Proc. Royal Society A 229, 317–345.",
            "Richards, P. I. (1956). Shock waves on the highway. Operations Research 4(1), 42–51.",
        ]
        daftar = VGroup(*[Text(f"{i}. {r}", font_size=20, color=TXT, line_spacing=0.8)
                          for i, r in enumerate(rujukan, 1)]).arrange(DOWN, aligned_edge=LEFT, buff=0.2)
        catatan = VGroup(
            Text("Lingkaran & diagram = simulasi (model kecepatan optimal, Nagel–Schreckenberg), bukan rekaman data asli.",
                 font_size=18, color=MUTED),
            Text("Puncak 2024 dihitung dari selisih dua rilis kumulatif. Narasi menggunakan suara AI · tautan di deskripsi",
                 font_size=18, color=MUTED),
        ).arrange(DOWN, buff=0.12)
        isi = VGroup(daftar, catatan).arrange(DOWN, buff=0.35)
        pas_layar(isi, lebar=0.92, tinggi=0.8).next_to(t, DOWN, buff=0.3)

        self.ke(1)
        self.main(Write(t), LaggedStart(*[FadeIn(d, shift=UP * 0.1) for d in daftar], lag_ratio=0.12), rt=2.0)
        self.main(FadeIn(catatan), rt=0.6)
        self.selesai()


class ShortsMacet(MacetVO):
    """Shorts 9:16 = VO S2 kalimat 1–12, lalu kartu penutup tanpa VO.
    Render: uv run manim -qh -r 1080,1920 macet.py ShortsMacet"""
    KODE = "SHORTS"
    EKOR = 4.0

    def cues(self):
        p = Path("vo", self.EPISODE, "cues.json")
        d = json.loads(p.read_text())
        s2 = d["S2"]
        a0, a1 = 0.0, s2["kalimat"][12]
        self.potong = (a0, a1)
        kal = s2["kalimat"][:12]
        d["ShortsMacet"] = {"susunan": [["S2", 1, 12]], "kalimat": kal, "total": round(a1, 2), "jeda": s2["jeda"][:12]}
        p.write_text(json.dumps(d, indent=1))
        return kal, a1

    def mulai(self):
        self.t = 0.0
        self.kal, self.total = self.cues()
        if PAKAI_SUARA:
            vo = Path("vo", self.EPISODE)
            out = vo / "SHORTS.wav"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(vo / "S2.wav"), "-t", str(self.potong[1]),
                            str(out)], check=True)
            self.add_sound(str(out))

    def construct(self):
        self.mulai()
        ts = ValueTracker(0)
        jalan, mobil = lingkaran_mobil(ts, r=1.55, sorot=True)   # lebar frame portrait hanya 4,5
        ring = VGroup(jalan, mobil)
        tanya = Text("Macet tanpa sebab?", font_size=46, color=TXT)
        pas_layar(tanya, lebar=0.9).to_edge(UP, buff=0.6)
        seri = Text("Ada Matematikanya", font_size=26, color=KUNING).next_to(tanya, DOWN, buff=0.2)
        ring.move_to(UP * 0.1)
        cap_y = ring.get_bottom()[1] - 0.45   # keterangan tetap di atas ±20% bawah layar (UI Shorts)

        def cap(s, c=TXT):
            m = Text(s, font_size=28, color=c, line_spacing=0.8)
            pas_layar(m, lebar=0.9)
            return m.move_to([0, cap_y - m.height / 2, 0])

        caps = [cap("Jepang, 2008"), cap("lingkaran 230 m"), cap("22 mobil · ±30 km/jam"), cap("tanpa hambatan apa pun", HIJAU),
                cap("seharusnya tidak macet", HIJAU), cap("awalnya lancar", HIJAU), cap("tidak ada yang bisa\npersis sama cepat"),
                cap("satu mobil melambat", KUNING), cap("di belakangnya\nmengerem lebih kuat", KUNING),
                cap("… lebih kuat lagi", KUNING), cap("sampai ada yang berhenti", MERAH), cap("gumpalan macet!", MERAH)]
        sim = Text("simulasi ilustrasi", font_size=18, color=MUTED).next_to(ring, UP, buff=0.35).align_to(ring, RIGHT)
        akhir = VGroup(Text("Anehnya, macetnya\njustru bergerak\nmundur. Kenapa?", font_size=40, color=TXT, line_spacing=0.8),
                       Text("Video lengkap:\nAda Matematikanya #3", font_size=28, color=KUNING, line_spacing=0.8)
                       ).arrange(DOWN, buff=0.8)
        pas_layar(akhir, lebar=0.9)

        def tukar(lama, baru, rt, d=0.4):
            """Ganti keterangan cepat (lama hilang d dtk, baru muncul d dtk) walau animasi lingkaran berjalan rt dtk."""
            k = rt / d
            return [FadeOut(lama, rate_func=lambda t: smooth(min(1.0, t * k))),
                    FadeIn(baru, rate_func=lambda t: smooth(min(1.0, max(0.0, t * k - 1))))]

        self.add(tanya, seri)
        self.ke(1)  # Tahun 2008, ...
        self.main(FadeIn(caps[0]), rt=0.6)
        self.ke(2)  # ... lingkaran, 230 meter.
        self.main(Create(jalan[0]), *tukar(caps[0], caps[1], 1.0), rt=1.0)
        self.ke(3)  # 22 mobil ...
        self.add(jalan[1])
        self.main(FadeIn(mobil), FadeIn(sim), *tukar(caps[1], caps[2], 1.0), rt=1.0)
        self.main(ts.animate.set_value(4.0), rate_func=linear, rt=4.0)
        self.ke(4)  # Tidak ada lampu merah, ...
        self.main(ts.animate(rate_func=linear).set_value(9.0), *tukar(caps[2], caps[3], 4.0), rt=4.0)
        self.ke(5)  # ... seharusnya tidak akan ada macet.
        self.main(ts.animate(rate_func=linear).set_value(14.0), *tukar(caps[3], caps[4], 4.0), rt=4.0)
        self.ke(6)  # Awalnya semua lancar.
        self.main(ts.animate(rate_func=linear).set_value(17.0), *tukar(caps[4], caps[5], 2.0), rt=2.0)
        self.ke(7)  # Tapi tidak ada pengemudi yang bisa menjaga kecepatan persis sama.
        self.main(ts.animate(rate_func=linear).set_value(20.0), *tukar(caps[5], caps[6], 4.0), rt=4.0)
        self.ke(8)  # Satu mobil sedikit melambat.
        self.main(ts.animate(rate_func=linear).set_value(24.0), *tukar(caps[6], caps[7], 2.3), rt=2.3)
        self.ke(9)  # Mobil di belakangnya mengerem, sedikit lebih kuat.
        self.main(ts.animate(rate_func=linear).set_value(28.0), *tukar(caps[7], caps[8], 3.0), rt=3.0)
        self.ke(10)  # Mobil berikutnya mengerem lebih kuat lagi.
        self.main(ts.animate(rate_func=linear).set_value(33.0), *tukar(caps[8], caps[9], 3.0), rt=3.0)
        self.ke(11)  # Gangguan kecil itu tumbuh, sampai ada mobil yang berhenti.
        self.main(ts.animate(rate_func=linear).set_value(38.0), *tukar(caps[9], caps[10], 4.0), rt=4.0)
        self.ke(12)  # Terbentuklah gumpalan macet, ...
        self.main(ts.animate(rate_func=linear).set_value(44.0), *tukar(caps[10], caps[11], 5.0), rt=5.0)
        self.selesai()
        self.main(FadeOut(VGroup(ring, sim, caps[11])), FadeIn(akhir), rt=0.8)
        self.wait(self.EKOR - 0.8)


class Thumbnail(Scene):
    """Render gambar diam: uv run manim -qh -s macet.py Thumbnail"""

    def construct(self):
        im = gambar_ruang_waktu(0.30, tinggi=6.6)
        im.to_edge(LEFT, buff=0.5)
        c0 = im.get_center()
        mundur = Arrow(c0 + RIGHT * 1.4 + UP * 0.6, c0 + LEFT * 0.4 + DOWN * 2.0, buff=0, color=KUNING, stroke_width=12)
        judul_ = Text("Macet\ntanpa sebab?", font_size=78, color=TXT, line_spacing=0.8)
        sub = Text("mobil maju,\nmacetnya mundur", font_size=46, color=KUNING, line_spacing=0.8)
        kanan = VGroup(judul_, sub).arrange(DOWN, buff=0.5, aligned_edge=LEFT)
        lebar = config.frame_width / 2 - 0.5 - (im.get_right()[0] + 0.6)
        kanan.scale_to_fit_width(min(kanan.width, lebar)).to_edge(RIGHT, buff=0.5).shift(UP * 0.3)
        merek = Text("Ada Matematikanya", font_size=36, color=KUNING)
        merek.scale_to_fit_width(min(merek.width, lebar)).to_corner(DR, buff=0.5)
        self.add(im, mundur, kanan, merek)
