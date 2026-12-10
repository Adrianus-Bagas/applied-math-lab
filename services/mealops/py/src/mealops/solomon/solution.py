"""Parser solusi detail Solomon (format SINTEF) dan biaya float-nya.

Contoh file::

    Instance name : c101
    Authors       : Geir Hasle, Oddvar Kloster
    ...
    Solution
    Route  1 : 81 78 76 71 70 73 77 79 80
    Route  2 : 57 55 54 53 56 58 60 59

Isi rute adalah NOMOR pelanggan Solomon (1..n); depot tidak ditulis, tetapi
setiap rute berangkat dari dan kembali ke depot. Rute dengan k pelanggan
punya k + 1 arc (soal cek MO-2.3b).
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from itertools import pairwise
from pathlib import Path

from mealops.solomon.instance import SolomonFormatError, SolomonInstance

_RE_NAMA = re.compile(r"^Instance name\s*:\s*(\S+)", re.IGNORECASE)
_RE_RUTE = re.compile(r"^Route\s+(\d+)\s*:(.*)$", re.IGNORECASE)


@dataclass(frozen=True, slots=True)
class SolomonSolution:
    """Solusi: nama instans dan rute berisi nomor pelanggan (tanpa depot)."""

    instance: str
    routes: tuple[tuple[int, ...], ...]

    @property
    def vehicles(self) -> int:
        """Jumlah kendaraan = jumlah rute (Model A: satu rute per kendaraan)."""
        return len(self.routes)


def parse_solomon_solution(text: str) -> SolomonSolution:
    """Membaca solusi detail. Rute wajib bernomor 1, 2, 3, … dan tidak kosong."""
    name: str | None = None
    routes: list[tuple[int, ...]] = []
    for lineno, raw in enumerate(text.splitlines(), start=1):
        line = raw.strip()
        if m := _RE_NAMA.match(line):
            name = m.group(1).lower()
        elif m := _RE_RUTE.match(line):
            if int(m.group(1)) != len(routes) + 1:
                raise SolomonFormatError(
                    f"baris {lineno}: rute {m.group(1)}, diharapkan {len(routes) + 1}"
                )
            try:
                route = tuple(int(tok) for tok in m.group(2).split())
            except ValueError as exc:
                raise SolomonFormatError(f"baris {lineno}: isi rute bukan bilangan bulat") from exc
            if not route:
                raise SolomonFormatError(f"baris {lineno}: rute kosong")
            routes.append(route)
    if name is None:
        raise SolomonFormatError("baris 'Instance name' tidak ditemukan")
    if not routes:
        raise SolomonFormatError("tidak ada baris 'Route'")
    return SolomonSolution(instance=name, routes=tuple(routes))


def load_solomon_solution(path: Path) -> SolomonSolution:
    """Membaca solusi detail dari disk."""
    return parse_solomon_solution(path.read_text(encoding="ascii"))


def check_covers_all(solution: SolomonSolution, n: int) -> None:
    """Struktur (F1–F2): setiap pelanggan 1..n muncul tepat sekali.

    Melempar ``ValueError`` yang menyebut nomor yang hilang, ganda, atau di luar
    rentang (termasuk 0 = depot).
    """
    seen: dict[int, int] = {}
    for route in solution.routes:
        for c in route:
            seen[c] = seen.get(c, 0) + 1
    hilang = sorted(set(range(1, n + 1)) - seen.keys())
    ganda = sorted(c for c, k in seen.items() if k > 1)
    asing = sorted(c for c in seen if not 1 <= c <= n)
    if hilang or ganda or asing:
        raise ValueError(f"hilang={hilang} ganda={ganda} di luar 1..{n}={asing}")


def euclid(inst: SolomonInstance, i: int, j: int) -> float:
    """Jarak Euclid asli antara nomor Solomon i dan j (presisi double)."""
    a, b = inst.rows[i], inst.rows[j]
    return math.hypot(a.x - b.x, a.y - b.y)


def route_distance(inst: SolomonInstance, route: tuple[int, ...]) -> float:
    """Jarak float satu rute: depot → … → depot (len(route) + 1 arc)."""
    stops = (0, *route, 0)
    return math.fsum(euclid(inst, i, j) for i, j in pairwise(stops))


def solution_distance(inst: SolomonInstance, solution: SolomonSolution) -> float:
    """Total jarak float untuk dibandingkan dengan BKS.

    Dihitung dari rute dengan jarak asli, BUKAN dari matriks bulat berskala:
    total bulat ÷ S bisa kelebihan sampai (jumlah arc)/S, misalnya 0,11 untuk
    C101 dengan S = 1000, sedangkan BKS ditulis dengan presisi 0,01.
    """
    return math.fsum(route_distance(inst, r) for r in solution.routes)
