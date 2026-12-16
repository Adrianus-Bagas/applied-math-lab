"""Ukur kecerahan latar video per frame (pojok kiri atas & kanan bawah) dan laporkan lonjakannya.

Pakai:  uv run python tools/cek_latar.py keluaran/dbd/dbd.mp4
Latar #0F172A seharusnya stabil (Y ≈ 35–36). Rentang waktu dengan selisih > AMBANG dicetak,
beserta apakah perubahan terjadi bertahap (kompresi) atau mendadak (sambungan scene / kedip).
"""
import re
import subprocess
import sys
from statistics import median

AMBANG = 1.5


def ukur(src, crop):
    log = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", src, "-vf",
         f"crop={crop},signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    t = [float(x) for x in re.findall(r"pts_time:([\d.]+)", log)]
    y = [float(x) for x in re.findall(r"YAVG=([\d.]+)", log)]
    return list(zip(t, y))


def laporan(nama, data):
    if not data:
        print(f"{nama}: tidak ada data")
        return
    acuan = median(y for _, y in data)
    print(f"\n{nama}: Y median {acuan:.2f}, min {min(y for _, y in data):.2f}, max {max(y for _, y in data):.2f}")
    rentang, awal, puncak = [], None, 0
    for t, y in data:
        beda = abs(y - acuan)
        if beda > AMBANG:
            awal = t if awal is None else awal
            puncak = max(puncak, beda)
        elif awal is not None:
            rentang.append((awal, t, puncak))
            awal, puncak = None, 0
    if awal is not None:
        rentang.append((awal, data[-1][0], puncak))
    lompat = [(t2, abs(y2 - y1)) for (t1, y1), (t2, y2) in zip(data, data[1:]) if abs(y2 - y1) > AMBANG]
    for a, b, p in rentang[:40]:
        print(f"  {int(a // 60)}:{a % 60:05.2f} – {int(b // 60)}:{b % 60:05.2f}  selisih maks {p:.1f}")
    if len(rentang) > 40:
        print(f"  … {len(rentang) - 40} rentang lagi")
    print(f"  lompatan mendadak antar-frame: {len(lompat)}"
          + (f" (contoh di {', '.join(f'{t:.2f}s' for t, _ in lompat[:8])})" if lompat else ""))


if __name__ == "__main__":
    src = sys.argv[1]
    laporan("Pojok kiri atas", ukur(src, "32:32:8:8"))
    laporan("Pojok kanan bawah", ukur(src, "32:32:iw-40:ih-40"))
