"""Cek waktu animasi terhadap VO tanpa Manim (T05b, port dari mui-anim tools/cek_timing.py).

Membaca construct() setiap scene mode VO (yang memanggil self.mulai()) lewat AST, lalu menghitung waktu
play()/wait()/judul()/ket()/move_camera()/ke()/tutup() terhadap video/<vid>/cues.json:
  - TERLAMBAT : animasi sebelum ke(i) lebih lama dari jarak ke kalimat i -> gambar tertinggal dari suara,
  - ruang tersempit : sisa waktu terkecil sebelum sebuah ke(i) (makin kecil makin padat),
  - kalimat tanpa ke() : kalimat yang tidak ditunggu animasi mana pun (boleh, tapi periksa).
Jalan dengan python biasa (tanpa Manim), jadi bisa dipakai di sesi cloud sebelum push.

    python3 tools/cek_timing.py mg03_proyeksi              # semua scene mode VO
    python3 tools/cek_timing.py mg03_proyeksi S1Masalah S3 # nama kelas atau KODE

Aturan agar terhitung tepat: selalu beri run_time= pada self.play(...) di scene mode VO
(tanpa run_time dianggap 1 dtk + catatan). Panggilan di dalam method bantu (self.animasi_x()) tidak dihitung.
Kode keluar 1 bila ada masalah.
"""
import argparse
import ast
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jalur  # noqa: E402

AMAN = {"range": range, "len": len, "enumerate": enumerate, "zip": zip, "min": min, "max": max,
        "abs": abs, "round": round, "list": list, "reversed": reversed, "sum": sum}
WAKTU = {"ke", "play", "wait", "judul", "ket", "tutup", "move_camera"}


def konstanta_rt():
    """RT_JUDUL, RT_KET, RT_TUTUP dibaca dari bmt_anim (satu sumber)."""
    src = (jalur.ROOT / "video" / "bmt_anim" / "__init__.py").read_text()
    m = re.search(r"^RT_JUDUL, RT_KET, RT_TUTUP = ([\d.]+), ([\d.]+), ([\d.]+)", src, re.M)
    return tuple(float(x) for x in m.groups()) if m else (0.6, 0.6, 0.6)


RT_JUDUL, RT_KET, RT_TUTUP = konstanta_rt()


class Samar:
    """Nilai yang tidak diketahui tanpa Manim (mis. objek grafis)."""
    def __getattr__(self, _): return Samar()
    def __call__(self, *a, **k): return Samar()
    def __getitem__(self, _): return Samar()
    def __bool__(self): raise ValueError("samar")
    def __iter__(self): raise ValueError("samar")
    def __len__(self): raise ValueError("samar")
    def __float__(self): raise ValueError("samar")
    __add__ = __radd__ = __sub__ = __rsub__ = __mul__ = __rmul__ = __truediv__ = __rtruediv__ = __neg__ = \
        __lt__ = __gt__ = __le__ = __ge__ = lambda self, *a: Samar()


class Env(dict):
    def __missing__(self, k):
        return AMAN[k] if k in AMAN else Samar()


def berwaktu(node):
    return any(isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in WAKTU
               and getattr(n.func.value, "id", "") == "self" for n in ast.walk(node))


class Sim:
    def __init__(self, kode, kal, total):
        self.kode, self.kal, self.total = kode, kal, total
        self.t, self.dipakai, self.sisa, self.masalah, self.catatan = 0.0, set(), [], 0, []
        self.tutup = False

    def nilai(self, node, env, default=None, catat=True):
        try:
            v = eval(compile(ast.Expression(node), "<cek>", "eval"), {"__builtins__": {}}, env)
            if isinstance(v, Samar):
                raise ValueError("samar")
            return v
        except Exception:
            if catat:
                self.catatan.append(f"baris {node.lineno}: nilai '{ast.unparse(node)[:50]}' tidak diketahui → {default}")
            return default

    def kw(self, call, nama, default, env, posisi=None):
        for k in call.keywords:
            if k.arg == nama:
                return self.nilai(k.value, env, default)
        if posisi is not None and len(call.args) > posisi:
            return self.nilai(call.args[posisi], env, default)
        return default

    def jalan(self, badan, env):
        for st in badan:
            if isinstance(st, ast.Expr) and isinstance(st.value, ast.Call):
                self.panggil(st.value, env)
            elif isinstance(st, ast.Assign) and len(st.targets) == 1:
                if isinstance(st.value, ast.Call):
                    self.panggil(st.value, env)   # mis. t = self.judul("…")
                self.ikat(st.targets[0], self.nilai(st.value, env, Samar(), catat=False), env)
            elif isinstance(st, ast.For):
                if not berwaktu(st):
                    continue
                try:
                    it = list(self.nilai(st.iter, env, Samar(), catat=False))
                except Exception:
                    self.catatan.append(f"baris {st.lineno}: jumlah putaran 'for' tidak diketahui → dihitung 1 kali")
                    it = [Samar()]
                for v in it:
                    self.ikat(st.target, v, env)
                    self.jalan(st.body, env)
            elif isinstance(st, ast.If):
                if not berwaktu(st):
                    continue
                c = self.nilai(st.test, env, Samar(), catat=False)
                try:
                    c = bool(c)
                except Exception:
                    self.catatan.append(f"baris {st.lineno}: kondisi if tidak diketahui → cabang if diambil")
                    c = True
                self.jalan(st.body if c else st.orelse, env)
            elif isinstance(st, ast.With):
                self.jalan(st.body, env)

    def ikat(self, target, v, env):
        if isinstance(target, ast.Name):
            env[target.id] = v
        elif isinstance(target, (ast.Tuple, ast.List)):
            try:
                xs = list(v)
            except Exception:
                xs = [Samar()] * len(target.elts)
            for t, x in zip(target.elts, xs):
                self.ikat(t, x, env)

    def tunggu(self, target, nama, baris):
        if self.t > target + 0.1:
            print(f"  TERLAMBAT {self.kode} {nama}: {self.t - target:.2f} dtk (baris {baris})")
            self.masalah += 1
        self.t = max(self.t, target)

    def panggil(self, c, env):
        if not (isinstance(c.func, ast.Attribute) and getattr(c.func.value, "id", "") == "self"):
            return
        nama = c.func.attr
        if nama == "mulai":
            self.t = 0.0
        elif nama == "judul":
            self.t += RT_JUDUL
        elif nama == "ket":
            self.t += RT_KET + (self.kw(c, "tahan", None, env, posisi=1) or 0.0)
            if c.args and isinstance(c.args[0], ast.Constant) and len(str(c.args[0].value).split()) > 6:
                self.catatan.append(f"baris {c.lineno}: keterangan > 6 kata; mode VO cukup kata kunci")
        elif nama in ("play", "move_camera"):
            rt = self.kw(c, "run_time", None, env)
            if rt is None:
                rt = 1.0
                self.catatan.append(f"baris {c.lineno}: {nama}() tanpa run_time → dianggap 1 dtk")
            self.t += rt
        elif nama == "wait":
            self.t += self.kw(c, "duration", 1.0, env, posisi=0)
        elif nama == "ke":
            i = self.nilai(c.args[0], env)
            if i is None:
                return
            geser = self.kw(c, "geser", 0.0, env, posisi=1)
            if not 1 <= i <= len(self.kal):
                print(f"  SALAH {self.kode} ke({i}): hanya ada {len(self.kal)} kalimat (baris {c.lineno})")
                self.masalah += 1
                return
            target = self.kal[i - 1] + geser
            if i > 1 and not geser:
                self.sisa.append((target - self.t, f"sebelum kalimat {i}"))
            self.tunggu(target, f"kalimat {i}", c.lineno)
            self.dipakai.add(i)
        elif nama == "tutup":
            target = self.total - RT_TUTUP
            self.sisa.append((target - self.t, "sebelum tutup"))
            self.tunggu(target, "akhir (tutup)", c.lineno)
            self.t += RT_TUTUP
            self.tutup = True


def scene_vo(tree):
    """{nama kelas: (KODE, construct)} untuk kelas S<n>… yang construct()-nya memanggil self.mulai()."""
    out = {}
    for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
        m = re.match(r"S(\d+)", cls.name)
        fn = next((f for f in cls.body if isinstance(f, ast.FunctionDef) and f.name == "construct"), None)
        if not (m and fn):
            continue
        if any(isinstance(n, ast.Call) and getattr(n.func, "attr", "") == "mulai" for n in ast.walk(fn)):
            out[cls.name] = (f"S{m.group(1)}", fn)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("scene", nargs="*", help="nama kelas atau KODE (kosong = semua scene mode VO)")
    a = p.parse_args()
    vid = jalur.sah(a.video)
    py = jalur.kode_video(vid)
    if not py.exists():
        sys.exit(f"DITOLAK: {py} tidak ada")
    scenes = scene_vo(ast.parse(py.read_text()))
    if not scenes:
        print(f"{vid}: tidak ada scene mode VO (self.mulai()) — timing dilewati")
        return
    f = jalur.cues(vid)
    cues = json.loads(f.read_text()) if f.exists() else {}
    masalah = 0
    for nama, (kode, fn) in sorted(scenes.items(), key=lambda x: int(x[1][0][1:])):
        if a.scene and nama not in a.scene and kode not in a.scene:
            continue
        if kode not in cues:
            print(f"{kode} ({nama}): BELUM ADA cues — jalankan `bmt vo {vid} {kode}`")
            masalah += 1
            continue
        s = Sim(kode, cues[kode]["kalimat"], cues[kode]["total"])
        s.jalan(fn.body, Env())
        hilang = sorted(set(range(1, len(s.kal) + 1)) - s.dipakai - {1})
        ketat = min(s.sisa) if s.sisa else (float("nan"), "-")
        print(f"{kode} ({nama}): {len(s.kal)} kalimat, VO {s.total:.1f} dtk, ruang tersempit {ketat[0]:.2f} dtk "
              f"({ketat[1]})" + (f", kalimat tanpa ke(): {hilang}" if hilang else ""))
        if not s.tutup:
            print(f"  SALAH {kode}: tidak ada self.tutup() — video bisa terpotong sebelum VO selesai")
            s.masalah += 1
        for c in dict.fromkeys(s.catatan):
            print(f"    catatan: {c}")
        masalah += s.masalah
    print("Timing OK" if masalah == 0 else f"Timing: {masalah} masalah")
    sys.exit(1 if masalah else 0)


if __name__ == "__main__":
    main()
