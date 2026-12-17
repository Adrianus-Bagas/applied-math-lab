"""Penskalaan bulat. Nilai harapan = jawaban pemanasan MO-2.3b (hitung tangan, S = 10)."""

import math

import pytest

from mealops.solomon import (
    ceil_sqrt,
    distance_matrix,
    parse_solomon,
    scale_instance,
    scaled_distance,
)
from mealops.testing.oracle_model_a import effective_window

# Tiga baris pertama C101 (sama dengan test_solomon_parse.py)
C101_POTONG = """C101

VEHICLE
NUMBER     CAPACITY
  25         200

CUSTOMER
CUST NO.  XCOORD.   YCOORD.    DEMAND   READY TIME  DUE DATE   SERVICE   TIME

    0      40         50          0          0       1236          0
    1      45         68         10        912        967         90
    2      45         70         30        825        870         90
"""


def test_soal1_jarak_berskala() -> None:
    # c01 = ⌈10·√349⌉ = ⌈186,81⌉ = 187; c12 = ⌈10·2⌉ = 20; c02 = ⌈10·√425⌉ = ⌈206,16⌉ = 207
    c = distance_matrix(parse_solomon(C101_POTONG), scale=10)
    assert (int(c[0, 1]), int(c[1, 2]), int(c[0, 2])) == (187, 20, 207)


def test_soal1_segitiga_pas() -> None:
    # Kelonggaran asli 0,66 termakan habis oleh ⌈·⌉, tetapi tidak negatif: 207 = 187 + 20
    c = distance_matrix(parse_solomon(C101_POTONG), scale=10)
    assert c[0, 2] == c[0, 1] + c[1, 2]


def test_matriks_simetris_diagonal_nol() -> None:
    c = distance_matrix(parse_solomon(C101_POTONG), scale=10)
    assert (c == c.T).all()
    assert (c.diagonal() == 0).all()


def test_soal4_jendela_efektif_pelanggan2() -> None:
    # Semua jam x10: a = 8250, d = 8700, s = 900, e_0 = 0, l_0 = 12360; τ_02 = τ_20 = 207
    # a'_2 = max(8250, 0 + 207) = 8250; d'_2 = min(8700, 12360 - 900 - 207 = 11253) = 8700
    sc = scale_instance(parse_solomon(C101_POTONG), scale=10)
    assert (sc.e0, sc.l0) == (0, 12360)
    assert (int(sc.a[2]), int(sc.d[2]), int(sc.s[2])) == (8250, 8700, 900)
    got = effective_window(
        a=int(sc.a[2]),
        d=int(sc.d[2]),
        s=int(sc.s[2]),
        tau_from_depot=int(sc.tau[0, 2]),
        tau_to_depot=int(sc.tau[2, 0]),
        e0=sc.e0,
        l0=sc.l0,
    )
    assert got == (8250, 8700)


def test_soal3ii_jendela_kosong_tetap_kosong_setelah_skala() -> None:
    # Pelanggan 1 dengan ready 0, due 15: a'_1 = 187 > d'_1 = 150 (satuan konsisten)
    sc = scale_instance(parse_solomon(C101_POTONG), scale=10)
    got = effective_window(
        a=0, d=150, s=int(sc.s[1]), tau_from_depot=187, tau_to_depot=187, e0=sc.e0, l0=sc.l0
    )
    assert got == (187, 150)


def test_demand_tidak_ikut_diskala() -> None:
    sc = scale_instance(parse_solomon(C101_POTONG), scale=10)
    assert sc.q.tolist() == [0, 10, 30]
    assert sc.capacity == 200


def test_ceil_sqrt_definisi() -> None:
    # Definisi ⌈√m⌉: bilangan bulat r terkecil dengan r² ≥ m; diperiksa untuk semua m < 20 000
    for m in range(20_000):
        r = ceil_sqrt(m)
        assert r * r >= m, m
        assert r == 0 or (r - 1) * (r - 1) < m, m


@pytest.mark.parametrize("m", [10**12, 10**12 + 1, (10**9 + 7) ** 2, (10**9 + 7) ** 2 - 1])
def test_ceil_sqrt_besar(m: int) -> None:
    r = ceil_sqrt(m)
    assert (r - 1) ** 2 < m <= r**2


def test_akar_bulat_tidak_naik() -> None:
    # 10·√4 = 20 tepat; float bisa memberi 20,000…04 lalu ⌈·⌉ = 21
    assert scaled_distance(0, 2, 10) == 20
    assert scaled_distance(3, 4, 10_000) == 50_000


def test_round_merusak_segitiga() -> None:
    # Soal cek konsep 1: round(0,4) + round(0,4) = 0 < round(0,8) = 1
    assert round(0.4) + round(0.4) < round(0.8)
    # ⌈·⌉ subaditif pada contoh yang sama
    assert math.ceil(0.8) <= math.ceil(0.4) + math.ceil(0.4)


def test_skala_tidak_sah_ditolak() -> None:
    with pytest.raises(ValueError, match="scale"):
        distance_matrix(parse_solomon(C101_POTONG), scale=0)
