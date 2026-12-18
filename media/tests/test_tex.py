"""media tex: aturan nomor teorema, struktur, dan log (tanpa LaTeX)."""

from media.cek import tex


def test_nomor_judul_harus_sama_dengan_nomor_kotak():
    t = tex.tanpa_komentar(
        "\\section{A}\n\\begin{catat}[Teorema 1.1]\n\\begin{catat}[Lema 1.3]\n"
        "\\section*{Tanpa nomor}\n\\section{B}\n\\begin{catat}[Definisi 2.1] % Teorema 9.9 di komentar\n"
    )
    masalah, _ = tex.cek_nomor(t)
    assert masalah == [
        'kotak catat 1.2: judul menulis "Lema 1.3"',
        '"Lema 1.3" tidak ada di dokumen ini (kotak catat: 1.1, 1.2, 2.1)',
    ]


def test_rujukan_ke_materi_lain_hanya_peringatan():
    t = "\\section{A}\n\\begin{catat}[Teorema 1.1]\nLihat Teorema 4.2 di Mg 3.\n"
    masalah, peringatan = tex.cek_nomor(t)
    assert masalah == []
    assert len(peringatan) == 1


def test_struktur_dan_log():
    assert tex.cek_struktur("\\bagianlatihan \\bagiankunci \\begin{ringkasan} \\begin{soal}{4}", False) == []
    assert tex.cek_struktur("", False) == [
        "tidak ada \\bagianlatihan",
        "tidak ada \\bagiankunci",
        "tidak ada ringkasan",
        "tidak ada soal L4",
    ]
    assert tex.cek_struktur("", True) == []
    log = "Overfull \\hbox (0.5pt too wide)\nOverfull \\hbox (12.3pt too wide)\nLaTeX Warning: Reference `x' undefined"
    assert tex.cek_log(log) == ["1× Overfull \\hbox ≥ 1pt", "1× rujukan tak terdefinisi"]
