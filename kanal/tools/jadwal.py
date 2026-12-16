"""Jadwal tayang + tahap produksi (T15c). Dipanggil `jalan.sh jadwal` / `_pengingat`.

    python3 tools/jadwal.py                       # episode yang belum lewat (+ yang tayang ≤ 7 hari lalu)
    python3 tools/jadwal.py --semua               # semua episode
    python3 tools/jadwal.py --pengingat [--hari 14]  # hanya yang perlu tindakan; kosong = tidak ada pesan
    --status DIR   folder status (bawaan /home/mui/status)

Tanpa dependensi (python3 biasa); docs/jadwal.yaml dibaca dengan pengurai sederhana.
"""
import argparse
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BULAN = "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split()
SELESAI = {"unggah"}  # sudah dijadwalkan/terunggah di YouTube


def baca_jadwal(p: Path):
    item, cur = [], None
    for baris in p.read_text(encoding="utf-8").splitlines():
        if not baris.strip() or baris.lstrip().startswith("#"):
            continue
        m = re.match(r"^\s*(-\s+)?(\w+):\s*(.*)$", baris)
        if not m:
            continue
        if m.group(1):
            cur = {}
            item.append(cur)
        v = m.group(3).strip()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
            v = v[1:-1]
        cur[m.group(2)] = v
    for it in item:
        for k in ("tayang", "post", "target"):
            if it.get(k):
                it[k] = date.fromisoformat(it[k])
    return sorted(item, key=lambda x: x["tayang"])


def tahap(dir_status: Path, ep: str) -> str:
    f = dir_status / f"{ep}.yaml"
    if not f.exists():
        return "-"
    m = re.search(r"^tahap:\s*(\S+)", f.read_text(), re.M)
    return m.group(1) if m else "-"


def tgl(d: date) -> str:
    return f"{d.day} {BULAN[d.month - 1]}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--semua", action="store_true")
    ap.add_argument("--pengingat", action="store_true")
    ap.add_argument("--hari", type=int, default=14)
    ap.add_argument("--status", default="/home/mui/status")
    ap.add_argument("--berkas", default=str(ROOT / "docs" / "jadwal.yaml"))
    a = ap.parse_args()
    kini = date.today()
    ds = Path(a.status)
    baris = []
    for it in baca_jadwal(Path(a.berkas)):
        ep, t = it["ep"], it["tayang"]
        th = tahap(ds, ep)
        sisa = (t - kini).days
        tanda = []
        if th not in SELESAI and 0 <= sisa <= a.hari:
            tanda.append(f"⚠ belum dijadwalkan di YouTube, tayang {sisa} hr lagi")
        if it.get("target") and th not in SELESAI and (it["target"] - kini).days <= a.hari:
            tanda.append(f"🎯 tenggat {tgl(it['target'])}")
        if it.get("post") and 0 <= (it["post"] - kini).days <= 7:
            tanda.append(f"📝 postingan {tgl(it['post'])}")
        if a.pengingat:
            if tanda:
                baris.append(f"{tgl(t)} · {ep} [{th}]\n  " + "\n  ".join(tanda)
                             + (f"\n  {it['catatan']}" if it.get("catatan") else ""))
            continue
        if not a.semua and sisa < -7:
            continue
        s = f"{tgl(t):>6}  {ep:<10} {th:<12} {sisa:>4} hr"
        if it.get("post"):
            s += f" · post {tgl(it['post'])}"
        if it.get("catatan"):
            s += f"\n        {it['catatan']}"
        for x in tanda:
            s += f"\n        {x}"
        baris.append(s)
    if a.pengingat:
        if baris:
            print(f"📅 Pengingat MUI ({tgl(kini)}, {a.hari} hari ke depan)\n\n" + "\n\n".join(baris))
        return
    print(f"📅 Jadwal MUI per {tgl(kini)} {kini.year} (tahap · sisa hari)\n" + "\n".join(baris))


if __name__ == "__main__":
    main()
