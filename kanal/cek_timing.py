"""Simulasi timing scene SceneVO tanpa render: baca construct() via AST, hitung waktu
ke()/main()/ganti()/selesai() terhadap cues.json. Pakai: python cek_timing.py snow.py cues.json"""
import ast
import json
import sys

src, cues_path = sys.argv[1], sys.argv[2]
cues = json.load(open(cues_path))
tree = ast.parse(open(src).read())


def kw(call, nama, default):
    for k in call.keywords:
        if k.arg == nama:
            return ast.literal_eval(k.value)
    return default


masalah = 0
for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
    kode = next((ast.literal_eval(s.value) for s in cls.body if isinstance(s, ast.Assign)
                 and getattr(s.targets[0], "id", "") == "KODE"), None)
    if kode not in cues:
        continue
    kal, total = cues[kode]["kalimat"], cues[kode]["total"]
    fn = next(f for f in cls.body if isinstance(f, ast.FunctionDef) and f.name == "construct")
    t, dipakai, sisa_min = 0.0, set(), []
    for st in fn.body:
        if not (isinstance(st, ast.Expr) and isinstance(st.value, ast.Call)):
            continue
        c = st.value
        nama = getattr(c.func, "attr", "")
        if nama == "ke":
            i = ast.literal_eval(c.args[0])
            target = kal[i - 1] + kw(c, "geser", 0.0)
            if t > target + 0.1:
                print(f"  TERLAMBAT {kode} kalimat {i}: {t - target:.2f} dtk"); masalah += 1
            if i > 1 and not kw(c, "geser", 0.0):
                sisa_min.append((target - t, i - 1))
            t = max(t, target)
            dipakai.add(i)
        elif nama == "main":
            t += kw(c, "rt", 1.0)
        elif nama == "ganti":
            t += kw(c, "rt_keluar", 0.4) + kw(c, "rt", 1.0)
        elif nama == "selesai":
            if t > total + 0.1:
                print(f"  TERLAMBAT {kode} akhir: {t - total:.2f} dtk"); masalah += 1
            sisa_min.append((total - t, len(kal)))
    hilang = set(range(1, len(kal) + 1)) - dipakai
    ketat = min(sisa_min)
    print(f"{kode}: {len(kal)} kalimat, total {total:.1f} dtk, ruang tersempit {ketat[0]:.2f} dtk (kalimat {ketat[1]})"
          + (f", kalimat tanpa ke(): {sorted(hilang)}" if hilang else ""))
print("OK — tidak ada animasi terlambat" if masalah == 0 else f"{masalah} masalah")
