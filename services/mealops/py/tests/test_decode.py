"""Tes decoder (MO-3.1): solusi -> jadwal.

Nilai harapan dari hitung tangan:
- `model.md` §4.3 (trip (4, 2, 1) di H5: Δ_j, T*_j, E*),
- `model.md` §4.4 (tabel rantai trip, λ = 10),
- soal cek MO-3.1 (trip [[2, 1], [3]] dan trip [6, 3] di H5-S).
Tes konsistensi dengan oracle Model A hanya pembanding tambahan, bukan sumber nilai harapan.
"""

from __future__ import annotations

import json
from itertools import pairwise, permutations
from pathlib import Path
from typing import Any

import pytest

from mealops import (
    DecodeError,
    Instance,
    Solution,
    decode,
    decode_trip,
    parse_instance,
)
from mealops.testing.oracle_model_a import check_route, enumerate_solutions

FIXTURES = Path(__file__).resolve().parents[4] / "datasets" / "mealops" / "fixtures"


def load_raw(name: str) -> dict[str, Any]:
    data: dict[str, Any] = json.loads((FIXTURES / name).read_text(encoding="utf-8"))
    return data


def h5(*, load_time: int = 0, max_trips: int = 1) -> Instance:
    """H5 (§3.3); §4.4 memakai H5 yang sama dengan ρ = 2, λ = 10."""
    raw = load_raw("h5.instance.json")
    raw["fleet"]["load_time"] = load_time
    raw["fleet"]["max_trips"] = max_trips
    return parse_instance(json.dumps(raw))


def solution(*vehicles: list[list[int]], instance: str = "H5") -> Solution:
    return Solution.model_validate(
        {
            "schema_version": "mealops.solution.v1",
            "instance": instance,
            "vehicles": [{"trips": trips} for trips in vehicles],
        }
    )


# --- §4.3: satu trip -------------------------------------------------------------------


def test_trip_421_berangkat_e0() -> None:
    # §4.3: A_4 = 480 + 20 = 500; A_2 = 500 + 5 + 40 = 545; A_1 = 545 + 15 + 15 = 575;
    # tidak ada yang menunggu; E = 575 + 10 + 15 = 600 = E*.
    t = decode_trip(h5(), [4, 2, 1], 480)
    assert [v.arrive for v in t.visits] == [500, 545, 575]
    assert [v.start for v in t.visits] == [500, 545, 575]
    assert [v.wait for v in t.visits] == [0, 0, 0]
    assert t.back == 600


# §4.3, tabel trip (4, 2, 1): Δ_j dan T*_j; Δ = 120, E* = 600.
DELTA = (20, 65, 95)
T_STAR = (500, 545, 575)


@pytest.mark.parametrize("depart", [480, 490, 500, 505, 506, 530, 600, 645])
def test_trip_421_rumus_tertutup(depart: int) -> None:
    # §4.3 proposisi: T_j(S) = max(S + Δ_j, T*_j), E(S) = max(S + Δ, E*).
    # Decoder menghitung langkah demi langkah; hasilnya harus sama dengan rumus tertutup.
    t = decode_trip(h5(), [4, 2, 1], depart)
    expected = [max(depart + d, ts) for d, ts in zip(DELTA, T_STAR, strict=True)]
    assert [v.start for v in t.visits] == expected
    assert t.back == max(depart + 120, 600)


# --- §4.4: rantai trip pada satu kendaraan (λ = 10) ------------------------------------


def test_soal_cek_2_trip_21_lalu_3() -> None:
    # Soal cek 2: A_2 = 480 + 30 = 510, T_2 = 510, W_2 = 0;
    # A_1 = 510 + 15 + 15 = 540, T_1 = max(540, 560) = 560, W_1 = 20; E = 560 + 10 + 15 = 585.
    # Trip 2: S = 585 + 10 = 595; E = max(595 + 60, 635) = 655 (§4.4 baris 3).
    sched = decode(h5(load_time=10, max_trips=2), solution([[2, 1], [3]]))
    t1, t2 = sched.trips
    assert [(v.node, v.arrive, v.start, v.wait) for v in t1.visits] == [
        (2, 510, 510, 0),
        (1, 540, 560, 20),
    ]
    assert (t1.depart, t1.back) == (480, 585)
    assert (t2.vehicle, t2.trip, t2.depart, t2.back) == (1, 2, 595, 655)


def test_rantai_421_lalu_3() -> None:
    # §4.4 baris 1: trip 1 480 -> 600; trip 2 S = 610, E = max(670, 635) = 670.
    t1, t2 = decode(h5(load_time=10, max_trips=2), solution([[4, 2, 1], [3]])).trips
    assert (t1.depart, t1.back) == (480, 600)
    assert (t2.depart, t2.back) == (610, 670)


def test_rantai_3_lalu_421_tetap_dihitung() -> None:
    # §4.4 baris 2: trip 1 480 -> 635, S = 645 > S^max = 505, jadi rencana ini gagal.
    # Decoder tidak menilai: tetap mengeluarkan jam (dari §4.3 dengan S = 645):
    # T = (665, 710, 740), E = max(645 + 120, 600) = 765.
    t1, t2 = decode(h5(load_time=10, max_trips=2), solution([[3], [4, 2, 1]])).trips
    assert (t1.depart, t1.back) == (480, 635)
    assert t2.depart == 645
    assert [v.start for v in t2.visits] == [665, 710, 740]
    assert t2.back == 765


# --- node vs lokasi (H5-S) -------------------------------------------------------------


def test_h5s_node_6_memakai_lokasi_2() -> None:
    # Soal cek 1: trip [6, 3] memakai τ[0][2], τ[2][3], τ[3][0] dan s_6 (bukan s_2).
    # A_6 = 480 + τ[0][2] = 480 + 30 = 510, T_6 = max(510, a = 510) = 510;
    # A_3 = 510 + s_6 + τ[2][3] = 510 + 10 + 25 = 545, T_3 = max(545, 600) = 600, W_3 = 55;
    # E = 600 + 10 + τ[3][0] = 600 + 10 + 25 = 635.
    # Jarak c[0][2] + c[2][3] + c[3][0] = 600 + 500 + 500 = 1600; muatan 20 + 20 = 40.
    inst = parse_instance(json.dumps(load_raw("h5s.instance.json")))
    t = decode_trip(inst, [6, 3], 480)
    assert [(v.node, v.location) for v in t.visits] == [(6, 2), (3, 3)]
    assert [(v.arrive, v.start, v.wait) for v in t.visits] == [(510, 510, 0), (545, 600, 55)]
    assert t.visits[0].leave == 520  # 510 + s_6 = 510 + 10
    assert (t.back, t.distance, t.load) == (635, 1600, 40)


# --- decoder menghitung, tidak menilai -------------------------------------------------


def test_rencana_tidak_layak_tetap_didekode() -> None:
    # Satu trip berisi semua node: muatan 25 + 40 + 20 + 35 + 15 = 135 > Q = 100, dan
    # memakai 1 trip dari |K| = 2. Decoder tidak membaca Q maupun d_j.
    raw = load_raw("h5.instance.json")
    t = decode_trip(h5(), [1, 2, 3, 4, 5], 480)
    assert t.load == sum(node["demand"] for node in raw["nodes"]) == 135
    assert [v.node for v in t.visits] == [1, 2, 3, 4, 5]


def test_kendaraan_tanpa_trip_dan_kendaraan_berlebih() -> None:
    # Tiga kendaraan padahal |K| = 2, kendaraan 2 kosong: tetap didekode, penilaian di MO-3.2.
    sched = decode(h5(), solution([[4, 2, 1]], [], [[3], [5]]))
    assert [(t.vehicle, t.trip) for t in sched.trips] == [(1, 1), (3, 1), (3, 2)]


def test_node_ganda_terlihat_lewat_visits_of() -> None:
    sched = decode(h5(), solution([[1, 2]], [[2]]))
    assert len(sched.visits_of(2)) == 2
    assert sched.visits_of(3) == []


def test_node_tidak_ada_menolak() -> None:
    with pytest.raises(DecodeError, match="node 6 tidak ada"):
        decode(h5(), solution([[1, 6]]))


# --- identitas dan konsistensi ---------------------------------------------------------


@pytest.mark.parametrize("route", list(permutations([1, 2, 3, 4, 5], 3)))
def test_identitas_durasi_trip(route: tuple[int, ...]) -> None:
    # Dari definisi §1.4: E - S = Σ τ (semua arc) + Σ s_j + Σ W_j.
    inst = h5()
    t = decode_trip(inst, list(route), 480)
    locs = [0, *(inst.nodes[j - 1].point for j in route), 0]
    sum_tau = sum(inst.travel_time[u][v] for u, v in pairwise(locs))
    sum_s = sum(inst.nodes[j - 1].service for j in route)
    sum_w = sum(v.wait for v in t.visits)
    assert t.back - t.depart == sum_tau + sum_s + sum_w


def test_sama_dengan_oracle_untuk_semua_solusi_layak_h5() -> None:
    # Untuk S = e_0, decoder (a_j mentah) = pemeriksaan rute §2.7 (a'_j): §4.3 langkah 1 dan 3.
    raw = load_raw("h5.instance.json")
    inst = parse_instance(json.dumps(raw))
    for sol in enumerate_solutions(raw):
        for route in sol.routes:
            ref = check_route(raw, list(route))
            t = decode_trip(inst, list(route), 480)
            assert tuple(v.start for v in t.visits) == ref.starts
            assert (t.back, t.distance, t.load) == (ref.back, ref.cost, ref.load)
