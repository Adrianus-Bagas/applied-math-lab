"""Parser Solomon dengan potongan teks kecil (tanpa file data)."""

import pytest

from mealops.solomon import (
    SolomonCustomer,
    SolomonFormatError,
    check_covers_all,
    parse_solomon,
    parse_solomon_solution,
)

# Tiga baris pertama C101, persis seperti yang dikirim pengguna (MO-2.3b)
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

SOLUSI_POTONG = """Instance name : c101
Authors       : Geir Hasle, Oddvar Kloster
Solution
Route  1 : 2 1
Route  2 : 3
"""


def test_header_dan_armada() -> None:
    inst = parse_solomon(C101_POTONG)
    assert inst.name == "c101"
    assert (inst.vehicles, inst.capacity) == (25, 200)
    assert inst.n == 2


def test_indeks_sama_dengan_nomor_solomon() -> None:
    # Soal 2 pemanasan: rows[k] = pelanggan bernomor k, rows[0] = depot
    inst = parse_solomon(C101_POTONG)
    assert inst.depot == SolomonCustomer(0, 40, 50, 0, 0, 1236, 0)
    assert inst.rows[1] == SolomonCustomer(1, 45, 68, 10, 912, 967, 90)
    assert inst.rows[2] == SolomonCustomer(2, 45, 70, 30, 825, 870, 90)
    assert all(r.no == k for k, r in enumerate(inst.rows))


def test_crlf_juga_terbaca() -> None:
    assert parse_solomon(C101_POTONG.replace("\n", "\r\n")) == parse_solomon(C101_POTONG)


def test_nomor_loncat_ditolak() -> None:
    teks = C101_POTONG.replace("\n    2      45", "\n    3      45")
    with pytest.raises(SolomonFormatError, match="nomor pelanggan 3, diharapkan 2"):
        parse_solomon(teks)


def test_kolom_kurang_ditolak() -> None:
    teks = C101_POTONG.replace("825        870         90", "825        870")
    with pytest.raises(SolomonFormatError, match="diharapkan 7 angka"):
        parse_solomon(teks)


def test_bukan_bilangan_bulat_ditolak() -> None:
    with pytest.raises(SolomonFormatError, match="bukan bilangan bulat"):
        parse_solomon(C101_POTONG.replace("912", "912.5"))


def test_tanpa_judul_ditolak() -> None:
    with pytest.raises(SolomonFormatError, match="VEHICLE atau CUSTOMER"):
        parse_solomon(C101_POTONG.replace("VEHICLE", "MOBIL"))


def test_solusi() -> None:
    sol = parse_solomon_solution(SOLUSI_POTONG)
    assert sol.instance == "c101"
    assert sol.routes == ((2, 1), (3,))
    assert sol.vehicles == 2


def test_solusi_nomor_rute_loncat_ditolak() -> None:
    with pytest.raises(SolomonFormatError, match="rute 3, diharapkan 2"):
        parse_solomon_solution(SOLUSI_POTONG.replace("Route  2", "Route  3"))


def test_solusi_rute_kosong_ditolak() -> None:
    with pytest.raises(SolomonFormatError, match="rute kosong"):
        parse_solomon_solution(SOLUSI_POTONG.replace("Route  2 : 3", "Route  2 :"))


def test_cakupan_lengkap_lolos() -> None:
    check_covers_all(parse_solomon_solution(SOLUSI_POTONG), n=3)


@pytest.mark.parametrize(
    ("routes", "pesan"),
    [
        ("Route  1 : 2 1\n", r"hilang=\[3\]"),
        ("Route  1 : 2 1 3\nRoute  2 : 3\n", r"ganda=\[3\]"),
        ("Route  1 : 2 1 3 0\n", r"di luar 1..3=\[0\]"),  # depot bukan pelanggan
    ],
)
def test_cakupan_salah_ditolak(routes: str, pesan: str) -> None:
    sol = parse_solomon_solution("Instance name : c101\n" + routes)
    with pytest.raises(ValueError, match=pesan):
        check_covers_all(sol, n=3)
