"""Tes kontrak solusi `mealops.solution.v1` (MO-3.1): bentuk saja, bukan kelayakan."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import jsonschema
import pytest
from pydantic import ValidationError

from mealops import Solution
from mealops.schema import SOLUTION_PATH, render_solution, solution_schema

ROOT = Path(__file__).resolve().parents[4]


def doc(vehicles: Any) -> dict[str, Any]:
    return {"schema_version": "mealops.solution.v1", "instance": "H5", "vehicles": vehicles}


def test_contoh_valid_di_pydantic_dan_json_schema() -> None:
    raw = doc([{"trips": [[4, 2, 1], [3]]}, {"trips": [[5]]}, {"trips": []}])
    sol = Solution.model_validate(raw)
    assert sol.vehicles[0].trips == [[4, 2, 1], [3]]
    assert sol.vehicles[2].trips == []  # kendaraan tidak dipakai
    jsonschema.Draft202012Validator(solution_schema()).validate(raw)


@pytest.mark.parametrize(
    "vehicles",
    [
        [{"trips": [[]]}],  # trip kosong: arc 0 -> n+1 tidak ada (§2.1)
        [{"trips": [[0]]}],  # node mulai dari 1; dapur tidak ditulis
        [{"trips": [["1"]]}],  # strict: string bukan int
        [{"trips": [[1]], "driver": "x"}],  # field asing
    ],
)
def test_bentuk_salah_ditolak(vehicles: Any) -> None:
    raw = doc(vehicles)
    with pytest.raises(ValidationError):
        Solution.model_validate(raw)
    with pytest.raises(jsonschema.ValidationError):
        jsonschema.Draft202012Validator(solution_schema()).validate(raw)


def test_file_skema_tidak_basi() -> None:
    assert (ROOT / SOLUTION_PATH).read_text(encoding="utf-8") == render_solution(), (
        "jalankan: uv run python -m mealops.schema"
    )


def test_skema_sah() -> None:
    jsonschema.Draft202012Validator.check_schema(solution_schema())
