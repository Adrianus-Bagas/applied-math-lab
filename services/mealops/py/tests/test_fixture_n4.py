"""Fixture contoh n = 4 (model.md §2.9) diperiksa oracle Model A.

Semua nilai harapan dari hitung tangan §2.9. Buffer δ = 20 adalah konvensi
fixture (sama dengan H5): §2.9 hanya memberi d_j, jadi consume = d_j + 20.
"""

import json
from pathlib import Path
from typing import Any

import pytest

from mealops.testing.oracle_model_a import check_route, enumerate_solutions, node_data, route_cost

FIXTURES = Path(__file__).resolve().parents[4] / "datasets" / "mealops" / "fixtures"


@pytest.fixture
def n4() -> dict[str, Any]:
    with (FIXTURES / "n4.instance.json").open(encoding="utf-8") as f:
        data: dict[str, Any] = json.load(f)
    return data


# Tabel §2.9: node -> (a'_j, d'_j); hanya a'_4 yang berubah (480 -> 495)
JENDELA = {1: (510, 560), 2: (520, 570), 3: (540, 600), 4: (495, 540)}


@pytest.mark.parametrize("j", sorted(JENDELA))
def test_jendela_efektif(n4: dict[str, Any], j: int) -> None:
    nd = node_data(n4, j)
    assert (nd.a_eff, nd.d_eff) == JENDELA[j]


@pytest.mark.parametrize("arc", [(1, 4), (2, 4), (3, 4), (3, 1)])
def test_arc_mustahil(n4: dict[str, Any], arc: tuple[int, int]) -> None:
    # §2.8: a'_i + s_i + τ_ij > d'_j, jadi rute dua node ini tidak layak
    assert not check_route(n4, list(arc)).ok


def test_arc_32_lolos_tepat_di_batas(n4: dict[str, Any]) -> None:
    # 540 + 10 + 20 = 570, tidak lebih dari d'_2 = 570
    assert check_route(n4, [3, 2]).ok


def test_solusi_p(n4: dict[str, Any]) -> None:
    # Rute (1, 2) dan (4, 3): biaya (4 + 2 + 5) + (3 + 5 + 6) = 25 ratus meter
    assert check_route(n4, [1, 2]).ok
    assert check_route(n4, [4, 3]).ok
    assert route_cost(n4, [1, 2]) == 1100
    assert route_cost(n4, [4, 3]) == 1400


def test_enumerasi(n4: dict[str, Any]) -> None:
    # §2.9: 8 solusi layak; optimum 2500 m (P dan varian (2, 1)); berikutnya 2800 m
    sols = enumerate_solutions(n4)
    assert len(sols) == 8
    assert [s.cost for s in sols[:3]] == [2500, 2500, 2800]
    assert {s.routes for s in sols[:2]} == {((1, 2), (4, 3)), ((2, 1), (4, 3))}


def test_satu_kendaraan_tidak_layak(n4: dict[str, Any]) -> None:
    # Total demand 140 > Q = 100: ⌈140/100⌉ = 2 kendaraan minimum
    n4["fleet"]["vehicles"] = 1
    assert enumerate_solutions(n4) == []
