"""Objektif hierarkis dan aturan gap. Nilai harapan = soal cek konsep 3 MO-2.3b."""

import pytest

from mealops.solomon import Bks, BksStatus, compare_to_bks, hierarchical_key

C101_BKS = Bks(instance="c101", vehicles=10, distance=828.94, reference="RT")

# Solusi A, B, C dari soal cek: (k, D)
A, B, C = (10, 835.20), (11, 820.00), (10, 828.94)


def test_urutan_hierarkis() -> None:
    # (a): C, A, B — B kalah walau jaraknya terpendek
    urut = sorted({"A": A, "B": B, "C": C}.items(), key=lambda kv: hierarchical_key(*kv[1]))
    assert [nama for nama, _ in urut] == ["C", "A", "B"]


def test_gap_a() -> None:
    # (b): (835,20 - 828,94) / 828,94 = 6,26 / 828,94 = 0,7552…%
    r = compare_to_bks(*A, C101_BKS)
    assert r.status is BksStatus.SETARA
    assert r.gap_percent is not None
    assert round(r.gap_percent, 2) == 0.76


def test_gap_c_nol() -> None:
    r = compare_to_bks(*C, C101_BKS)
    assert r.status is BksStatus.SETARA
    assert r.gap_percent == 0.0


def test_b_kendaraan_lebih_tanpa_gap() -> None:
    # (b): k = 11 > 10 → "+1 kendaraan"; gap -1,08% tidak dilaporkan karena menyesatkan
    r = compare_to_bks(*B, C101_BKS)
    assert r.status is BksStatus.KENDARAAN_LEBIH
    assert r.extra_vehicles == 1
    assert r.gap_percent is None


def test_kendaraan_kurang_ditandai() -> None:
    r = compare_to_bks(9, 900.0, C101_BKS)
    assert r.status is BksStatus.KENDARAAN_KURANG
    assert r.extra_vehicles == -1
    assert r.gap_percent is None


def test_model_a_memilih_b() -> None:
    # (c): objektif Model A = jarak saja → B terbaik
    assert min([A, B, C], key=lambda s: s[1]) == B


@pytest.mark.parametrize(("x", "y"), [((10, 900.0), (11, 829.0)), ((10, 828.0), (10, 829.0))])
def test_kunci_tuple(x: tuple[int, float], y: tuple[int, float]) -> None:
    assert hierarchical_key(*x) < hierarchical_key(*y)
