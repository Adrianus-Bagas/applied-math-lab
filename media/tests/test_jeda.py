import json
import subprocess
import wave

import pytest

from bantu import tulis
from media.jalur import GalatMedia
from media.vo import jeda

KAL = [["Harga cabai naik.", 0.3], ["Petani senang.", 1.0]]


def test_soal_cek_2_batas_dari_kata_cocok_terdekat():
    dengar = [
        ["harga", 0.0, 0.3],
        ["cabe", 0.35, 0.6],
        ["naik", 0.65, 0.9],
        ["petani", 1.4, 1.8],
        ["senang", 1.85, 2.2],
    ]
    # "cabai" ≠ "cabe" tidak mengganggu: batas diambil dari "naik" (akhir) dan "petani" (awal)
    assert jeda.batas_kalimat(KAL, dengar) == [(0.9, 1.4)]


def test_kata_di_batas_tidak_cocok_mundur_ke_kata_cocok_sebelumnya():
    dengar = [
        ["harga", 0.0, 0.3],
        ["cabe", 0.35, 0.6],
        ["naek", 0.65, 0.9],
        ["petani", 1.4, 1.8],
        ["senang", 1.85, 2.2],
    ]
    assert jeda.batas_kalimat(KAL, dengar) == [(0.3, 1.4)]


def test_batas_tidak_ditemukan():
    assert jeda.batas_kalimat(KAL, [["harga", 0.0, 0.3]]) == [None]


def test_titik_potong_di_tengah_hening_atau_di_sela_kata():
    hening = [(0.92, 1.38)]
    potong, mengalir = jeda.titik_potong([(0.9, 1.4)], hening, lambda: [], 2.4)
    assert potong == pytest.approx([0.0, 1.15, 2.4])
    assert mengalir == []
    potong, mengalir = jeda.titik_potong([(0.9, 1.0)], [], lambda: [], 2.4)
    assert potong == pytest.approx([0.0, 0.95, 2.4])
    assert mengalir == [2]


def test_titik_potong_mundur_ditolak():
    with pytest.raises(GalatMedia):
        jeda.titik_potong([(3.0, 3.1)], [], lambda: [], 2.0)


def _nada(path, potongan):
    """Audio uji: daftar (jenis, detik) dengan jenis 'nada' atau 'hening'."""
    masuk, label = [], []
    for i, (jenis, d) in enumerate(potongan):
        sumber = (
            f"sine=frequency=440:sample_rate=44100:duration={d}"
            if jenis == "nada"
            else f"anullsrc=r=44100:cl=mono,atrim=0:{d}"
        )
        masuk += ["-f", "lavfi", "-i", sumber]
        label.append(f"[{i}:a]")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            *masuk,
            "-filter_complex",
            "".join(label) + f"concat=n={len(label)}:v=0:a=1,aformat=channel_layouts=mono[o]",
            "-map",
            "[o]",
            str(path),
        ],
        check=True,
    )


@pytest.mark.ffmpeg
def test_ujung_ke_ujung_audio_sintetis(proyek_belajar):
    p, vid = proyek_belajar, "uji_jeda"
    tulis(p.naskah(vid), "## S1\nHarga cabai naik. Petani senang? Selesai.\n")
    mentah = p.mentah(vid)
    mentah.mkdir(parents=True)
    _nada(mentah / "S1.wav", [("nada", 1.0), ("hening", 0.5), ("nada", 1.0), ("hening", 0.5), ("nada", 0.8)])
    kata = [
        ["Harga", 0.0, 0.3],
        ["cabai", 0.35, 0.65],
        ["naik.", 0.7, 1.0],
        ["Petani", 1.5, 2.0],
        ["senang?", 2.05, 2.5],
        ["Selesai.", 3.0, 3.8],
    ]
    tulis(mentah / "S1.kata.json", kata)  # ditulis sesudah audio → dianggap segar

    jeda.jalankan(p, vid)

    c = json.loads(p.cues(vid).read_text())["S1"]
    # head 0,3 · potong di tengah hening (1,25 dan 2,75) · jeda 0,3 / 0,6 (tanya) / ekor 1,0
    assert c["kalimat"] == pytest.approx([0.3, 1.85, 3.95], abs=0.03)
    assert c["total"] == pytest.approx(6.0, abs=0.03)
    assert c["jeda"] == [0.3, 0.6, 1.0]
    with wave.open(str(p.vo(vid) / "S1.wav")) as w:
        assert w.getnframes() / w.getframerate() == pytest.approx(c["total"], abs=0.03)


def test_tanpa_kata_json_minta_whisper(tmp_path):
    src = tmp_path / "S1.mp3"
    src.write_bytes(b"")
    with pytest.raises(GalatMedia, match="--whisper"):
        jeda.kata_bertimestamp(src)
