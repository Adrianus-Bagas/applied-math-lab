"""
Uji pipeline T3 — Matematika untuk Indonesia
Scene kecil bertema A4 (gempa & logaritma) untuk mengecek:
1) Manim berjalan, 2) LaTeX (MiKTeX) terbaca, 3) teks Bahasa Indonesia, 4) ekspor 16:9 dan 9:16.

Render horizontal (preview cepat):   uv run manim -pql uji_manim.py UjiGempa
Render horizontal 1080p:             uv run manim -pqh uji_manim.py UjiGempa
Render vertikal Shorts 1080x1920:    uv run manim -pqh -r 1080,1920 uji_manim.py UjiGempa
"""
from manim import *


class UjiGempa(Scene):
    def construct(self):
        # Menyesuaikan tata letak dengan rasio layar (horizontal vs vertikal)
        vertikal = config.pixel_height > config.pixel_width
        skala = 0.75 if vertikal else 1.0

        judul = Text("Kenapa M7 jauh lebih dahsyat dari M6?", font_size=36 * skala)
        if judul.width > config.frame_width - 0.6:  # layar vertikal lebih sempit
            judul.scale_to_fit_width(config.frame_width - 0.6)
        judul.to_edge(UP)
        self.play(Write(judul))

        # Rumus kunci: setiap naik 1 magnitudo, energi ~ 10^{1,5} ≈ 32 kali
        rumus = MathTex(
            r"\frac{E_{M+1}}{E_{M}} = 10^{1{,}5} \approx 32",
            font_size=48 * skala,
        ).next_to(judul, DOWN, buff=0.6)
        self.play(Write(rumus))

        # Batang perbandingan energi (tinggi M7 = 32 kali M6, diskalakan agar muat)
        unit = 0.1 * skala
        batang_m6 = Rectangle(width=0.8 * skala, height=unit, color=BLUE, fill_opacity=0.8)
        batang_m7 = Rectangle(width=0.8 * skala, height=unit * 32, color=RED, fill_opacity=0.8)
        grup = VGroup(batang_m6, batang_m7).arrange(RIGHT, buff=1.5 * skala, aligned_edge=DOWN)
        grup.next_to(rumus, DOWN, buff=0.5)
        label_m6 = Text("M6", font_size=28 * skala).next_to(batang_m6, DOWN)
        label_m7 = Text("M7", font_size=28 * skala).next_to(batang_m7, DOWN)

        self.play(GrowFromEdge(batang_m6, DOWN), FadeIn(label_m6))
        self.play(GrowFromEdge(batang_m7, DOWN), FadeIn(label_m7), run_time=2)
        self.wait(1)
