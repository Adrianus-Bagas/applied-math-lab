"""Decoder: solusi -> jadwal lengkap (MO-3.1).

Decoder "menjalankan rencana di atas kertas" dengan aturan `model.md`:

- Di dalam satu trip (§1.4), node j dikunjungi sesudah node i:
      A_j = T_i + s_i + tau[sigma(i)][sigma(j)]    (jam tiba)
      T_j = max(A_j, a_j)                          (jam mulai layanan)
      W_j = T_j - A_j                              (lama menunggu)
  Untuk node pertama, T_i + s_i diganti jam berangkat S dan sigma(i) diganti lokasi 0.
  Jam pulang: E = T_last + s_last + tau[sigma(last)][0].
- Antar-trip pada satu kendaraan (§4.4, berangkat secepat mungkin):
      S^(k,1) = e_0,   S^(k,r+1) = E^(k,r) + lambda.

Prinsip: decoder MENGHITUNG, tidak MENILAI. Ia tidak membaca d_j, Q, |K|, rho, maupun
l_0, dan tetap menghitung jam meskipun rencananya terlambat. Penilaian adalah tugas
validator (MO-3.2), yang membaca jadwal ini. Satu-satunya alasan decoder berhenti adalah
data yang tidak bisa dihitung sama sekali: nomor node di luar 1..n.

Decoder memakai a_j mentah, bukan a'_j. Untuk S >= e_0 hasilnya sama dengan jadwal
tercepat T* (§4.3 langkah 1 dan 3, bersandar pada ketaksamaan segitiga B6), dan untuk
trip pertama (S = e_0) persis sama dengan pemeriksaan rute §2.7.

Semua angka bilangan bulat (menit, porsi, meter). Jam boleh melewati 1440 pada rencana
yang sangat terlambat; decoder tidak memotongnya.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from mealops.instance import Instance
from mealops.solution import Solution

DEPOT = 0  # lokasi dapur: node 0 dan node n+1 sama-sama di sini


class DecodeError(ValueError):
    """Solusi tidak bisa dihitung sama sekali (misalnya nomor node tidak ada)."""


@dataclass(frozen=True, slots=True)
class Visit:
    """Kunjungan ke satu node dalam satu trip."""

    node: int  # j, 1..n
    location: int  # sigma(j), baris/kolom matriks
    arrive: int  # A_j
    start: int  # T_j
    wait: int  # W_j = T_j - A_j
    leave: int  # T_j + s_j: jam kendaraan meninggalkan node


@dataclass(frozen=True, slots=True)
class TripSchedule:
    """Jadwal satu trip (k, r)."""

    vehicle: int  # k, mulai dari 1
    trip: int  # r, mulai dari 1
    depart: int  # S^(k,r)
    back: int  # E^(k,r)
    load: int  # sum q_j di trip ini (porsi)
    distance: int  # sum c_ij sepanjang 0 -> ... -> n+1 (meter)
    visits: tuple[Visit, ...]


@dataclass(frozen=True, slots=True)
class Schedule:
    """Jadwal seluruh solusi, trip diurutkan menurut (k, r)."""

    trips: tuple[TripSchedule, ...]

    def visits_of(self, node: int) -> list[tuple[TripSchedule, Visit]]:
        """Semua kunjungan ke `node`. Pada solusi yang benar panjangnya tepat 1;
        validator (MO-3.2) memakai ini untuk mendeteksi node ganda atau hilang."""
        return [(t, v) for t in self.trips for v in t.visits if v.node == node]


def decode_trip(
    instance: Instance,
    nodes: Sequence[int],
    depart: int,
    *,
    vehicle: int = 1,
    trip: int = 1,
) -> TripSchedule:
    """Jadwal satu trip yang berangkat pukul `depart` (§1.4).

    `nodes` adalah nomor node tanpa dapur, misalnya [4, 2, 1].
    """
    n = len(instance.nodes)
    for j in nodes:
        if not 1 <= j <= n:
            raise DecodeError(f"kendaraan {vehicle} trip {trip}: node {j} tidak ada (n = {n})")

    tau = instance.travel_time
    c = instance.distance
    visits: list[Visit] = []
    load = 0
    distance = 0

    # Keadaan "node sebelumnya": mula-mula dapur, kendaraan pergi tepat pukul `depart`.
    prev_loc = DEPOT
    prev_leave = depart

    for j in nodes:
        node = instance.nodes[j - 1]
        loc = node.point  # sigma(j): node -> lokasi untuk membaca matriks
        ready = instance.points[loc - 1].ready  # a_j diwarisi dari titik asal

        arrive = prev_leave + tau[prev_loc][loc]  # A_j = T_i + s_i + tau
        start = max(arrive, ready)  # T_j = max(A_j, a_j)
        leave = start + node.service  # s_j milik node ini, dipakai di arc berikutnya
        visits.append(Visit(j, loc, arrive, start, start - arrive, leave))

        load += node.demand
        distance += c[prev_loc][loc]
        prev_loc, prev_leave = loc, leave

    # Pulang: E = T_last + s_last + tau[sigma(last)][0]. Dapur tidak punya jendela.
    back = prev_leave + tau[prev_loc][DEPOT]
    distance += c[prev_loc][DEPOT]
    return TripSchedule(vehicle, trip, depart, back, load, distance, tuple(visits))


def decode(instance: Instance, solution: Solution) -> Schedule:
    """Jadwal seluruh solusi: setiap kendaraan berangkat secepat mungkin (§4.4)."""
    e0 = instance.kitchen.open
    lam = instance.fleet.load_time
    trips: list[TripSchedule] = []

    for k, plan in enumerate(solution.vehicles, start=1):
        depart = e0  # trip pertama tanpa lambda (J1)
        for r, nodes in enumerate(plan.trips, start=1):
            ts = decode_trip(instance, nodes, depart, vehicle=k, trip=r)
            trips.append(ts)
            depart = ts.back + lam  # S^(k,r+1) = E^(k,r) + lambda
    return Schedule(tuple(trips))
