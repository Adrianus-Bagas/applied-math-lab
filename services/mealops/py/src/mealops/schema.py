"""Generate JSON Schema kontrak MealOps (`mealops.instance.v1`, `mealops.solution.v1`).

Model Pydantic adalah sumber kebenaran; file skema di `contracts/` adalah hasil generate
yang di-commit supaya Go (dan pembaca manusia) bisa memakainya tanpa Python.

Pemakaian (dari root repo):
    uv run python -m mealops.schema           # tulis ulang semua file skema
    uv run python -m mealops.schema --check   # gagal bila ada file di repo yang basi (dipakai CI)
"""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Callable
from pathlib import Path
from typing import Any

from pydantic import BaseModel

from mealops.instance import SCHEMA_VERSION, Instance
from mealops.solution import SOLUTION_SCHEMA_VERSION, Solution

_ID_PREFIX = "https://applied-math-lab.portfolio-bagas.tech/contracts/"
SCHEMA_ID = f"{_ID_PREFIX}{SCHEMA_VERSION}.schema.json"
DEFAULT_PATH = Path("contracts/mealops/instance.v1.schema.json")
SOLUTION_SCHEMA_ID = f"{_ID_PREFIX}{SOLUTION_SCHEMA_VERSION}.schema.json"
SOLUTION_PATH = Path("contracts/mealops/solution.v1.schema.json")


def _schema(model: type[BaseModel], schema_id: str) -> dict[str, Any]:
    """Skema sebagai dict. `$schema` dan `$id` ditaruh paling atas supaya mudah dibaca."""
    body = model.model_json_schema(mode="validation")
    return {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": schema_id,
        **body,
    }


def instance_schema() -> dict[str, Any]:
    return _schema(Instance, SCHEMA_ID)


def solution_schema() -> dict[str, Any]:
    return _schema(Solution, SOLUTION_SCHEMA_ID)


def _dump(schema: dict[str, Any]) -> str:
    # indent=2 + newline di akhir: sama dengan gaya prettier, jadi `just fmt` tidak mengubahnya.
    return json.dumps(schema, indent=2, ensure_ascii=False) + "\n"


def render() -> str:
    return _dump(instance_schema())


def render_solution() -> str:
    return _dump(solution_schema())


# Setiap file skema beserta isinya yang seharusnya.
TARGETS: list[tuple[Path, Callable[[], str]]] = [
    (DEFAULT_PATH, render),
    (SOLUTION_PATH, render_solution),
]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="hanya bandingkan, jangan tulis")
    args = parser.parse_args(argv)

    stale = 0
    for path, renderer in TARGETS:
        expected = renderer()
        if args.check:
            current = path.read_text(encoding="utf-8") if path.exists() else ""
            if current != expected:
                print(f"{path} basi; jalankan: uv run python -m mealops.schema", file=sys.stderr)
                stale += 1
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(expected, encoding="utf-8")
        print(f"ditulis: {path}")
    return 1 if stale else 0


if __name__ == "__main__":
    raise SystemExit(main())
