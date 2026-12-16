"""Aturan waktu scene ber-VO, tanpa Manim: dipakai animasi (saat render) dan cek.timing (tanpa render).

Garis waktu scene adalah rekurensi max-plus:
    animasi berdurasi d     : t ← t + d
    ke(i), kalimat mulai c_i: t ← max(t, c_i),  terlambat ℓ_i = max(0, t − c_i)
Karena tidak ada tunggu negatif, keterlambatan menjalar ke ketukan berikutnya.
"""

from __future__ import annotations

# durasi tetap pita belajar (judul, keterangan, tutup)
RT_JUDUL, RT_KET, RT_TUTUP = 0.6, 0.6, 0.6
# selisih di bawah ini tidak dilaporkan sebagai terlambat
TOLERANSI = 0.1


def tunggu(t: float, target: float) -> tuple[float, float]:
    """(t baru, lama tunggu). Tunggu 0 bila animasi sudah melewati target."""
    if target > t:
        return target, target - t
    return t, 0.0


def terlambat(t: float, target: float) -> float:
    """Keterlambatan yang perlu dilaporkan (0 bila masih dalam toleransi)."""
    return t - target if t > target + TOLERANSI else 0.0
