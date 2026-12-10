"""Tabel best-known solution (BKS) Solomon dan perbandingan hierarkis.

Objektif BKS (SINTEF): 1) minimalkan jumlah kendaraan, 2) minimalkan total
jarak, dihitung presisi double dan dibulatkan ke 2 desimal. Ini BERBEDA dari
objektif Model A (total jarak saja, |K| hanya batas atas; model.md C5).

Perbandingan memakai tuple ``(k, D)`` yang diurutkan leksikografis: jarak baru
dilihat bila jumlah kendaraan seri. Gap jarak hanya dihitung bila ``k = k*``.
"""

from __future__ import annotations

import csv
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path


@dataclass(frozen=True, slots=True)
class Bks:
    """Satu baris tabel BKS."""

    instance: str
    vehicles: int
    distance: float
    reference: str


class BksStatus(StrEnum):
    SETARA = "setara"  # k = k*: gap jarak bermakna
    KENDARAAN_LEBIH = "kendaraan_lebih"  # k > k*: dilaporkan "+(k - k*) kendaraan"
    KENDARAAN_KURANG = "kendaraan_kurang"  # k < k*: rekor? periksa ulang dengan validator


@dataclass(frozen=True, slots=True)
class BksComparison:
    status: BksStatus
    extra_vehicles: int  # k - k* (negatif bila lebih sedikit)
    gap_percent: float | None  # hanya bila status SETARA


def hierarchical_key(vehicles: int, distance: float) -> tuple[int, float]:
    """Kunci urut objektif BKS. Python membandingkan tuple leksikografis."""
    return (vehicles, distance)


def compare_to_bks(vehicles: int, distance: float, bks: Bks) -> BksComparison:
    """Laporan terhadap BKS menurut aturan MO-2.3b.

    - ``k = k*``: gap = (D - D*) / D* x 100.
    - ``k > k*``: tanpa gap; jarak tidak sebanding (gap negatif akan menyesatkan).
    - ``k < k*``: tanpa gap; ditandai untuk diperiksa ulang.
    """
    extra = vehicles - bks.vehicles
    if extra == 0:
        gap = (distance - bks.distance) / bks.distance * 100.0
        return BksComparison(BksStatus.SETARA, 0, gap)
    status = BksStatus.KENDARAAN_LEBIH if extra > 0 else BksStatus.KENDARAAN_KURANG
    return BksComparison(status, extra, None)


def load_bks(path: Path) -> dict[str, Bks]:
    """Membaca ``bks.csv`` (kolom: instance, vehicles, distance, reference).

    Nama instans disimpan huruf kecil. Nama ganda ditolak.
    """
    table: dict[str, Bks] = {}
    with path.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            name = row["instance"].strip().lower()
            if name in table:
                raise ValueError(f"instans ganda di {path.name}: {name}")
            table[name] = Bks(
                instance=name,
                vehicles=int(row["vehicles"]),
                distance=float(row["distance"]),
                reference=row["reference"].strip(),
            )
    return table
