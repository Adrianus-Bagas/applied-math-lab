"""Cek tata letak video tanpa render (pola tools/cek_timing.py --layar di mui-anim).

Menjalankan Manim --dry_run: construct() dijalankan penuh, cek_layar() di bmt_anim aktif setelah setiap
play(), tetapi tidak ada video yang ditulis. Mengumpulkan semua baris PERINGATAN:
  - objek keluar layar,
  - objek masuk pita judul (atas) atau pita keterangan (bawah),
  - dua teks/rumus saling menimpa (termasuk angka sumbu),
  - objek 3D (hasil proyeksi kamera) yang menyentuh pita.

    uv run python tools/cek_layar.py mg03_proyeksi            # semua scene
    uv run python tools/cek_layar.py mg03_proyeksi S3Bidang   # satu scene
Kode keluar 1 bila ada peringatan.
"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) < 2 or not re.fullmatch(r"[a-z0-9_]{2,40}", sys.argv[1]):
        sys.exit("pakai: tools/cek_layar.py <vid> [Scene ...]")
    vid = sys.argv[1]
    py = ROOT / "video" / vid / f"{vid}.py"
    if not py.exists():
        sys.exit(f"DITOLAK: {py} tidak ada")
    semua = re.findall(r"^class (S\d+\w*)\(", py.read_text(), flags=re.M)
    pilih = sys.argv[2:] or sorted(semua, key=lambda s: int(re.match(r"S(\d+)", s).group(1)))
    # BMT_SUARA=0: scene mode VO tetap membaca cues.json, tetapi tidak memasang audio
    env = {**os.environ, "BMT_SUARA": "0", "PYTHONPATH": f"{ROOT / 'video'}:{os.environ.get('PYTHONPATH', '')}"}
    masalah = 0
    for sc in pilih:
        r = subprocess.run(["uv", "run", "manim", "--dry_run", "-ql", "--progress_bar", "none", str(py), sc],
                           cwd=ROOT, env=env, capture_output=True, text=True)
        keluar = r.stdout + r.stderr
        # satu peringatan per (objek, jenis): t berbeda untuk objek yang sama cukup sekali
        baris, lihat = [], set()
        for l in keluar.splitlines():
            if "PERINGATAN" not in l:
                continue
            l = re.sub(r"\s+", " ", l.strip())
            kunci = re.sub(r" t=[\d.]+", "", l)
            if kunci not in lihat:
                lihat.add(kunci)
                baris.append(l)
        if r.returncode != 0:
            baris.append("GAGAL menjalankan Manim: " + " | ".join(keluar.strip().splitlines()[-6:]))
        print(f"{sc}: " + ("OK" if not baris else f"{len(baris)} peringatan"))
        for b in baris:
            print("  " + b)
        masalah += len(baris)
    print("Layar OK" if masalah == 0 else f"Layar: {masalah} peringatan")
    sys.exit(1 if masalah else 0)


if __name__ == "__main__":
    main()
