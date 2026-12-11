"""Model solusi MealOps (kontrak `mealops.solution.v1`, MO-3.1).

Satu solusi = daftar kendaraan; setiap kendaraan = daftar trip berurutan; setiap trip =
daftar nomor node yang dikunjungi berurutan. Bentuk ini meniru indeks trip (k, r) di
Model B (`model.md` §4.2): `vehicles[k-1].trips[r-1]` adalah trip (k, r).

Konvensi:
- Dapur TIDAK ditulis. Setiap trip selalu berangkat dari node 0 dan kembali ke node n+1
  (keduanya lokasi 0), jadi `[4, 2, 1]` berarti 0 -> 4 -> 2 -> 1 -> n+1.
- Angka di dalam trip adalah nomor NODE j = 1..n (sesudah pemecahan demand), bukan nomor
  lokasi. Lokasi node j adalah sigma(j) = `instance.nodes[j-1].point`.
- Model A adalah kasus setiap kendaraan punya paling banyak satu trip (rho = 1, J2).

Modul ini hanya memeriksa BENTUK (tipe, trip tidak kosong). Semua syarat yang
membandingkan solusi dengan instans (node ada, tiap node tepat sekali, jumlah kendaraan,
jumlah trip, kapasitas, jendela waktu) adalah urusan validator (MO-3.2).

Belum ada pembagian batch produksi (Model C/D); itu ditambahkan sebagai field opsional
saat MO-13 sehingga dokumen v1 tetap sah.
"""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field

from mealops.instance import PositiveInt, _Strict

SOLUTION_SCHEMA_VERSION = "mealops.solution.v1"

# Satu trip: minimal satu node. Trip kosong (arc 0 -> n+1) tidak ada di graf (§2.1);
# kendaraan yang tidak dipakai cukup diberi daftar trip kosong.
Trip = Annotated[list[PositiveInt], Field(min_length=1)]


class VehiclePlan(_Strict):
    """Rencana satu kendaraan: trip-tripnya dalam urutan dijalankan (r = 1, 2, ...)."""

    trips: list[Trip] = Field(
        description="Trip berurutan; tiap trip = nomor node yang dikunjungi, tanpa dapur"
    )


class Solution(_Strict):
    """Satu solusi untuk satu instans."""

    schema_version: Literal["mealops.solution.v1"] = Field(
        description="Versi kontrak; naik bila bentuk JSON berubah tidak kompatibel"
    )
    instance: str = Field(min_length=1, description="Nama instans yang diselesaikan (`name`)")
    vehicles: list[VehiclePlan] = Field(
        description="Rencana per kendaraan; vehicles[k-1] adalah kendaraan k"
    )
