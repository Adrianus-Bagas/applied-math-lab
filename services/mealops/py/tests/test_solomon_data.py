"""Tes terhadap data Solomon yang di-commit (datasets/mealops/solomon/)."""

import hashlib
import math
from itertools import pairwise
from pathlib import Path

import numpy as np
import pytest

from mealops.solomon import (
    DEFAULT_SCALE,
    BksStatus,
    check_covers_all,
    compare_to_bks,
    distance_matrix,
    load_bks,
    load_solomon,
    load_solomon_solution,
    scale_instance,
    solution_distance,
)
from mealops.solomon.scaling import ScaledSolomon
from mealops.testing.oracle_model_a import effective_window

SOLOMON = Path(__file__).resolve().parents[4] / "datasets" / "mealops" / "solomon"
RAW = SOLOMON / "raw"

# 56 instans 100 pelanggan: C1 9, C2 8, R1 12, R2 11, RC1 8, RC2 8
NAMA = (
    [f"c1{i:02d}" for i in range(1, 10)]
    + [f"c2{i:02d}" for i in range(1, 9)]
    + [f"r1{i:02d}" for i in range(1, 13)]
    + [f"r2{i:02d}" for i in range(1, 12)]
    + [f"rc1{i:02d}" for i in range(1, 9)]
    + [f"rc2{i:02d}" for i in range(1, 9)]
)


def test_daftar_nama_56() -> None:
    assert len(NAMA) == len(set(NAMA)) == 56


def test_sha256_cocok_dengan_manifest() -> None:
    # Setiap file di raw/ tercatat, dan isinya byte-per-byte sama dengan saat diunduh
    tercatat: dict[str, str] = {}
    for baris in (SOLOMON / "SHA256SUMS").read_text(encoding="ascii").splitlines():
        sidik, path = baris.split(maxsplit=1)
        tercatat[path.lstrip("*")] = sidik
    ada = {p.relative_to(SOLOMON).as_posix() for p in RAW.rglob("*") if p.is_file()}
    assert ada == set(tercatat), "file di raw/ tidak sama dengan daftar SHA256SUMS"
    for path, sidik in tercatat.items():
        assert hashlib.sha256((SOLOMON / path).read_bytes()).hexdigest() == sidik, path


@pytest.mark.parametrize("nama", NAMA)
def test_instans_terbaca(nama: str) -> None:
    inst = load_solomon(RAW / f"{nama}.txt")
    assert inst.name == nama
    assert inst.n == 100
    assert inst.depot.demand == 0
    assert inst.depot.service == 0
    assert all(1 <= r.demand <= inst.capacity for r in inst.rows[1:])
    assert all(r.ready <= r.due for r in inst.rows)  # a_j ≤ d_j (§1.7 nomor 2)


def test_bks_lengkap() -> None:
    bks = load_bks(SOLOMON / "bks.csv")
    assert sorted(bks) == sorted(NAMA)
    # Catatan SINTEF yang diterapkan (README)
    assert bks["r111"].distance == 1096.73
    assert bks["r205"].distance == 994.43
    assert bks["rc101"].distance == 1696.95
    assert (bks["c101"].vehicles, bks["c101"].distance) == (10, 828.94)


@pytest.mark.parametrize("nama", ["c101", "r101", "rc201"])
def test_segitiga_seluruh_matriks(nama: str) -> None:
    # B6 dijaga ⌈·⌉ (monoton + subaditif): c[i,j] ≤ c[i,k] + c[k,j] untuk semua i, j, k.
    # Broadcasting: jalan[i,k,j] = c[i,k] + c[k,j]; dibandingkan dengan c[i,j].
    c = distance_matrix(load_solomon(RAW / f"{nama}.txt"), DEFAULT_SCALE)
    jalan = c[:, :, None] + c[None, :, :]
    assert (c[:, None, :] <= jalan).all()


def test_galat_per_arc_kurang_dari_satu() -> None:
    # 0 ≤ ⌈S·d⌉ - S·d < 1. S·d dihitung float (nilai ≤ ~10⁶, galat pembulatan ~10⁻¹⁰),
    # jadi toleransi 10⁻⁶ jauh di atas galat float dan jauh di bawah lebar selang [0, 1).
    inst = load_solomon(RAW / "c101.txt")
    c = distance_matrix(inst, DEFAULT_SCALE)
    xy = np.array([(r.x, r.y) for r in inst.rows], dtype=np.float64)
    d = np.sqrt(((xy[:, None, :] - xy[None, :, :]) ** 2).sum(axis=2))
    sisa = c - DEFAULT_SCALE * d
    assert sisa.min() >= -1e-6
    assert sisa.max() < 1 + 1e-6


def _cek_rute(sc: ScaledSolomon, rute: tuple[int, ...]) -> int:
    """Pemeriksaan satu rute model.md §2.7 (jadwal tercepat). Mengembalikan jam pulang.

    Gagal (AssertionError) bila muatan > Q atau T* > d'. Ditulis di tes, bukan
    memakai validator MO-3.2 yang belum ada.
    """
    jendela = {
        j: effective_window(
            a=int(sc.a[j]),
            d=int(sc.d[j]),
            s=int(sc.s[j]),
            tau_from_depot=int(sc.tau[0, j]),
            tau_to_depot=int(sc.tau[j, 0]),
            e0=sc.e0,
            l0=sc.l0,
        )
        for j in rute
    }
    assert int(sc.q[list(rute)].sum()) <= sc.capacity
    t = jendela[rute[0]][0]  # T*_{j1} = a'_{j1}
    assert t <= jendela[rute[0]][1], rute[0]
    for i, j in pairwise(rute):
        t = max(t + int(sc.s[i]) + int(sc.tau[i, j]), jendela[j][0])
        assert t <= jendela[j][1], f"node {j}: T* = {t} > d' = {jendela[j][1]}"
    pulang = t + int(sc.s[rute[-1]]) + int(sc.tau[rute[-1], 0])
    assert pulang <= sc.l0
    return pulang


def test_solusi_bks_c101() -> None:
    inst = load_solomon(RAW / "c101.txt")
    sol = load_solomon_solution(RAW / "solutions" / "c101.txt")
    bks = load_bks(SOLOMON / "bks.csv")["c101"]

    # Struktur: nama cocok, 100 pelanggan tepat sekali, 10 rute = 10 kendaraan
    assert sol.instance == "c101"
    check_covers_all(sol, inst.n)
    assert sol.vehicles == bks.vehicles == 10

    # Biaya float dari rute, dibandingkan pada presisi tabel (2 desimal)
    jarak = solution_distance(inst, sol)
    assert round(jarak, 2) == bks.distance
    r = compare_to_bks(sol.vehicles, jarak, bks)
    assert r.status is BksStatus.SETARA
    assert r.gap_percent is not None
    assert abs(r.gap_percent) < 0.005 / 828.94 * 100

    # Kelayakan di aritmetika bulat S = 10 000: pesimisme ⌈·⌉ tidak boleh menolak BKS
    sc = scale_instance(inst, DEFAULT_SCALE)
    for rute in sol.routes:
        _cek_rute(sc, rute)


def test_total_arc_dan_batas_galat_c101() -> None:
    # Soal cek konsep 2: 10 rute, 100 pelanggan → 110 arc; total bulat ÷ S kelebihan < 110/S
    inst = load_solomon(RAW / "c101.txt")
    sol = load_solomon_solution(RAW / "solutions" / "c101.txt")
    arc = sum(len(r) + 1 for r in sol.routes)
    assert arc == 110
    for s in (10, 1000, DEFAULT_SCALE):
        c = distance_matrix(inst, s)
        total_bulat = sum(
            int(c[i, j]) for r in sol.routes for i, j in zip((0, *r), (*r, 0), strict=True)
        )
        lebih = total_bulat / s - solution_distance(inst, sol)
        assert -1e-9 <= lebih < arc / s
    # Dengan S = 10 kelebihannya nyata, bukan sekadar teori: angka bulat tak layak untuk BKS
    c10 = distance_matrix(inst, 10)
    total10 = sum(int(c10[i, j]) for r in sol.routes for i, j in zip((0, *r), (*r, 0), strict=True))
    assert not math.isclose(total10 / 10, 828.94, abs_tol=0.005)
