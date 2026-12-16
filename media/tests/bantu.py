"""Pembantu tes."""

import json
from pathlib import Path


def tulis(p: Path, isi: str | dict) -> Path:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(isi if isinstance(isi, str) else json.dumps(isi), encoding="utf-8")
    return p
