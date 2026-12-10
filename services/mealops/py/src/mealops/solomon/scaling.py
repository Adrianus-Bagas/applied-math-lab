"""Penskalaan instans Solomon ke bilangan bulat (keputusan MO-2.3b).

Aturan:
- ``c_ij = ⌈S · d_ij⌉`` dengan ``d_ij`` jarak Euclid asli dan ``S`` faktor skala.
- Kecepatan Solomon = 1, jadi jarak dan waktu SATU satuan: ``τ_ij = c_ij``,
  dan semua jam (ready, due, service, e_0, l_0) ikut dikali ``S``.
- Pembulatan ke atas menjaga ketaksamaan segitiga (B6) karena ``⌈·⌉`` monoton
  dan subaditif: ``⌈x + y⌉ ≤ ⌈x⌉ + ⌈y⌉``. ``round`` dan ``floor`` tidak.
- Galat per arc: ``0 ≤ c_ij - S·d_ij < 1``, yaitu kurang dari ``1/S`` satuan
  asli; setelah m arc jam tiba paling banyak kelebihan ``m/S`` (pesimis).
- Hanya untuk kelayakan dan pencarian. Biaya untuk BKS dihitung float dari
  rute (``solution.solution_distance``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

from mealops.solomon.instance import SolomonInstance

# S bawaan: rute terpanjang C2 (~35 arc) kelebihan < 0,0035 satuan waktu;
# horizon terbesar 3390 · 10⁴ ≈ 3,4·10⁷ masih jauh di bawah batas i32 dan 2⁵³.
DEFAULT_SCALE = 10_000


def ceil_sqrt(m: int) -> int:
    """⌈√m⌉ untuk bilangan bulat m ≥ 0, tanpa float.

    ``math.isqrt(m)`` = ⌊√m⌋. Bila kuadratnya tepat m, akarnya bulat; bila
    tidak, ⌈√m⌉ = ⌊√m⌋ + 1. Float tidak dipakai karena bisa salah membulatkan
    tepat di bilangan bulat (misalnya 10·√4 menjadi 20,000…04 → 21).
    """
    if m < 0:
        raise ValueError("m harus ≥ 0")
    r = math.isqrt(m)
    return r if r * r == m else r + 1


def scaled_distance(dx: int, dy: int, scale: int) -> int:
    """``⌈S · √(dx² + dy²)⌉ = ⌈√(S² · (dx² + dy²))⌉`` dengan aritmetika bulat."""
    return ceil_sqrt(scale * scale * (dx * dx + dy * dy))


def distance_matrix(inst: SolomonInstance, scale: int = DEFAULT_SCALE) -> npt.NDArray[np.int64]:
    """Matriks ``c`` berukuran (n+1)x(n+1); indeks = nomor Solomon (0 = depot)."""
    if scale < 1:
        raise ValueError("scale harus ≥ 1")
    size = len(inst.rows)
    c = np.zeros((size, size), dtype=np.int64)
    for i, a in enumerate(inst.rows):
        for j in range(i + 1, size):
            b = inst.rows[j]
            c[i, j] = c[j, i] = scaled_distance(a.x - b.x, a.y - b.y, scale)
    return c


@dataclass(frozen=True, slots=True)
class ScaledSolomon:
    """Instans Solomon dalam bilangan bulat berskala; semua array berindeks nomor Solomon.

    Elemen indeks 0 milik depot (q = 0, s = 0, jendela = [e_0, l_0]).
    """

    name: str
    scale: int
    vehicles: int
    capacity: int
    e0: int
    l0: int
    q: npt.NDArray[np.int64]
    a: npt.NDArray[np.int64]
    d: npt.NDArray[np.int64]
    s: npt.NDArray[np.int64]
    tau: npt.NDArray[np.int64]  # sama dengan jarak berskala (kecepatan 1)


def scale_instance(inst: SolomonInstance, scale: int = DEFAULT_SCALE) -> ScaledSolomon:
    """Jarak dan SEMUA jam dikali ``scale`` bersama-sama (soal 5 pemanasan).

    Demand dan kapasitas tidak dikali karena satuannya porsi, bukan waktu.
    """
    c = distance_matrix(inst, scale)

    def col(attr: str, kali: int) -> npt.NDArray[np.int64]:
        return np.array([getattr(r, attr) * kali for r in inst.rows], dtype=np.int64)

    return ScaledSolomon(
        name=inst.name,
        scale=scale,
        vehicles=inst.vehicles,
        capacity=inst.capacity,
        e0=inst.depot.ready * scale,
        l0=inst.depot.due * scale,
        q=col("demand", 1),
        a=col("ready", scale),
        d=col("due", scale),
        s=col("service", scale),
        tau=c,
    )
