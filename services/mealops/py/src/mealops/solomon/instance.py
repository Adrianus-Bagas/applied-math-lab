"""Parser file instans Solomon (VRPTW, 1987).

Format file (contoh C101)::

    C101

    VEHICLE
    NUMBER     CAPACITY
      25         200

    CUSTOMER
    CUST NO.  XCOORD.   YCOORD.    DEMAND   READY TIME  DUE DATE   SERVICE   TIME

        0      40         50          0          0       1236          0
        1      45         68         10        912        967         90

Baris pelanggan 0 adalah depot. Semua angka di file bilangan bulat; yang
irasional hanya jarak Euclid, dan itu urusan ``scaling.py``.

Pemetaan ke notasi model.md: DEMAND = q_j, READY TIME = a_j, DUE DATE = d_j
(batas MULAI layanan, sama dengan B3), SERVICE TIME = s_j; READY/DUE depot =
e_0 / l_0. Solomon tidak punya m_j dan δ_j, jadi instans ini sengaja TIDAK
dikonversi ke kontrak mealops.instance.v1 (keputusan MO-2.3b).
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

# Jumlah kolom angka di setiap baris pelanggan
_KOLOM_PELANGGAN = 7


class SolomonFormatError(ValueError):
    """File tidak sesuai format Solomon."""


@dataclass(frozen=True, slots=True)
class SolomonCustomer:
    """Satu baris pelanggan. ``no`` adalah nomor Solomon (0 = depot)."""

    no: int
    x: int
    y: int
    demand: int
    ready: int
    due: int
    service: int


@dataclass(frozen=True, slots=True)
class SolomonInstance:
    """Instans Solomon persis seperti di file.

    ``rows[k]`` adalah pelanggan bernomor k, jadi ``rows[0]`` = depot dan
    indeks list SAMA DENGAN nomor Solomon. Parser menolak file yang nomornya
    tidak berurutan 0, 1, 2, …, sehingga kesamaan ini selalu terjamin.
    """

    name: str
    vehicles: int
    capacity: int
    rows: tuple[SolomonCustomer, ...]

    @property
    def depot(self) -> SolomonCustomer:
        return self.rows[0]

    @property
    def n(self) -> int:
        """Jumlah pelanggan (tanpa depot)."""
        return len(self.rows) - 1


def _ints(line: str, lineno: int) -> list[int]:
    try:
        return [int(tok) for tok in line.split()]
    except ValueError as exc:
        raise SolomonFormatError(f"baris {lineno}: bukan bilangan bulat: {line!r}") from exc


def parse_solomon(text: str) -> SolomonInstance:
    """Membaca isi file Solomon menjadi ``SolomonInstance``.

    Langkah:
    1. Baris tidak kosong pertama = nama instans (disimpan huruf kecil).
    2. Setelah judul ``VEHICLE`` dan satu baris header: ``NUMBER CAPACITY``.
    3. Setelah judul ``CUSTOMER`` dan satu baris header: semua baris tidak
       kosong adalah pelanggan dengan tepat 7 angka bulat.
    4. Nomor pelanggan wajib 0, 1, 2, … berurutan (mencegah off-by-one).
    """
    lines = [(i + 1, raw.strip()) for i, raw in enumerate(text.splitlines())]
    nonempty = [(no, s) for no, s in lines if s]
    if not nonempty:
        raise SolomonFormatError("file kosong")

    name = nonempty[0][1].lower()

    # Langkah 2: cari judul VEHICLE
    pos = {s.upper(): k for k, (_, s) in enumerate(nonempty)}
    if "VEHICLE" not in pos or "CUSTOMER" not in pos:
        raise SolomonFormatError("judul VEHICLE atau CUSTOMER tidak ditemukan")
    k_veh = pos["VEHICLE"]
    lineno, fleet_line = nonempty[k_veh + 2]  # +1 = header NUMBER CAPACITY
    fleet = _ints(fleet_line, lineno)
    if len(fleet) != 2:
        raise SolomonFormatError(f"baris {lineno}: diharapkan 'NUMBER CAPACITY'")
    vehicles, capacity = fleet

    # Langkah 3: baris pelanggan setelah header CUSTOMER
    k_cus = pos["CUSTOMER"]
    rows: list[SolomonCustomer] = []
    for lineno, s in nonempty[k_cus + 2 :]:
        nums = _ints(s, lineno)
        if len(nums) != _KOLOM_PELANGGAN:
            raise SolomonFormatError(
                f"baris {lineno}: diharapkan {_KOLOM_PELANGGAN} angka, dapat {len(nums)}"
            )
        # Langkah 4: nomor harus sama dengan indeksnya
        if nums[0] != len(rows):
            raise SolomonFormatError(
                f"baris {lineno}: nomor pelanggan {nums[0]}, diharapkan {len(rows)}"
            )
        rows.append(SolomonCustomer(*nums))

    if len(rows) < 2:
        raise SolomonFormatError("butuh depot dan minimal satu pelanggan")
    return SolomonInstance(name=name, vehicles=vehicles, capacity=capacity, rows=tuple(rows))


def load_solomon(path: Path) -> SolomonInstance:
    """Membaca file Solomon dari disk."""
    return parse_solomon(path.read_text(encoding="ascii"))
