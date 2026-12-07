"""Cek episode tanpa render.

1) Timing (bawaan, cepat, tanpa Manim): baca construct() via AST, hitung waktu ke()/main()/ganti()/selesai()
   terhadap episodes/<ep>/cues.json. Mendukung perulangan `for` (range/list/enumerate/zip literal) dan
   cabang `if PORTRAIT` (landscape bawaan; --portrait untuk Shorts).
2) Layar (--layar): jalankan Manim --dry_run (tanpa menulis video) dan kumpulkan PERINGATAN cek_layar():
   objek keluar layar, dan di 9:16 (frame 4,5 × 8) objek yang masuk zona 20% bawah.

Pakai:
    uv run python tools/cek_timing.py macet                  # timing semua scene
    uv run python tools/cek_timing.py macet S3Model S4Kritis # scene tertentu (nama kelas atau KODE)
    uv run python tools/cek_timing.py macet --layar          # + cek layar 16:9 (Shorts* otomatis 9:16)

Batas: main()/ke() di dalam method bantu (self.animasi_x()) tidak ikut dihitung → beri komentar di kode.
"""
import argparse
import ast
import importlib.util
import json
import os
import re
import subprocess
import sys
from pathlib import Path

# jalur.py dimuat langsung (tanpa mui/__init__ yang butuh Manim) → mode timing jalan dengan python biasa
_spec = importlib.util.spec_from_file_location("jalur", Path(__file__).resolve().parents[1] / "mui" / "jalur.py")
jalur = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(jalur)

AMAN = {"range": range, "len": len, "enumerate": enumerate, "zip": zip, "min": min, "max": max,
        "abs": abs, "round": round, "list": list, "reversed": reversed, "sum": sum}


WAKTU = {"ke", "main", "ganti", "selesai"}


class Samar:
    """Nilai yang tidak diketahui tanpa Manim (mis. objek grafis). Panjang/kebenarannya tidak bisa dihitung."""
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
    """Variabel lokal construct(); nama yang belum dikenal → Samar (fungsi aman & PORTRAIT dikenali)."""
    def __init__(self, portrait):
        super().__init__(); self.portrait = portrait
    def __missing__(self, k):
        if k in AMAN: return AMAN[k]
        if k == "PORTRAIT": return self.portrait
        return Samar()


def berwaktu(node):
    return any(isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in WAKTU
               and getattr(n.func.value, "id", "") == "self" for n in ast.walk(node))


class Sim:
    def __init__(self, kode, kal, total, portrait):
        self.kode, self.kal, self.total, self.portrait = kode, kal, total, portrait
        self.t, self.dipakai, self.sisa, self.masalah, self.catatan = 0.0, set(), [], 0, []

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

    def kw(self, call, nama, default, env):
        for k in call.keywords:
            if k.arg == nama:
                return self.nilai(k.value, env, default)
        return default

    def jalan(self, badan, env):
        for st in badan:
            if isinstance(st, ast.Expr) and isinstance(st.value, ast.Call):
                self.panggil(st.value, env)
            elif isinstance(st, ast.Assign) and len(st.targets) == 1:
                # simpan variabel (daftar berisi objek grafis tetap diketahui panjangnya)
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
            elif isinstance(st, (ast.With,)):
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

    def panggil(self, c, env):
        nama = getattr(c.func, "attr", "")
        if not (isinstance(c.func, ast.Attribute) and getattr(c.func.value, "id", "") == "self"):
            return
        if nama == "ke":
            i = self.nilai(c.args[0], env)
            if i is None:
                return
            geser = self.kw(c, "geser", 0.0, env)
            if not 1 <= i <= len(self.kal):
                print(f"  SALAH {self.kode} ke({i}): hanya ada {len(self.kal)} kalimat"); self.masalah += 1
                return
            target = self.kal[i - 1] + geser
            if self.t > target + 0.1:
                print(f"  TERLAMBAT {self.kode} kalimat {i}: {self.t - target:.2f} dtk (baris {c.lineno})"); self.masalah += 1
            if i > 1 and not geser:
                self.sisa.append((target - self.t, i - 1))
            self.t = max(self.t, target)
            self.dipakai.add(i)
        elif nama == "main":
            self.t += self.kw(c, "rt", 1.0, env)
        elif nama == "ganti":
            self.t += self.kw(c, "rt_keluar", 0.4, env) + self.kw(c, "rt", 1.0, env)
        elif nama == "selesai":
            if self.t > self.total + 0.1:
                print(f"  TERLAMBAT {self.kode} akhir: {self.t - self.total:.2f} dtk"); self.masalah += 1
            self.sisa.append((self.total - self.t, len(self.kal)))


def kelas_scene(tree):
    """{nama kelas: (KODE, node construct)} untuk kelas yang punya KODE & construct sendiri."""
    out = {}
    for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
        kode = next((ast.literal_eval(s.value) for s in cls.body if isinstance(s, ast.Assign)
                     and getattr(s.targets[0], "id", "") == "KODE"), None)
        fn = next((f for f in cls.body if isinstance(f, ast.FunctionDef) and f.name == "construct"), None)
        if kode and fn:
            out[cls.name] = (kode, fn)
    return out


def cek_timing(ep, pilih, portrait):
    cues = json.loads(jalur.cues(ep).read_text())
    scenes = kelas_scene(ast.parse(jalur.kode_episode(ep).read_text()))
    masalah = 0
    for nama, (kode, fn) in scenes.items():
        if pilih and nama not in pilih and kode not in pilih:
            continue
        if kode not in cues or "kalimat" not in cues[kode]:
            continue
        s = Sim(kode, cues[kode]["kalimat"], cues[kode]["total"], portrait)
        s.jalan(fn.body, Env(portrait))
        hilang = set(range(1, len(s.kal) + 1)) - s.dipakai
        ketat = min(s.sisa) if s.sisa else (float("nan"), 0)
        print(f"{kode} ({nama}): {len(s.kal)} kalimat, total {s.total:.1f} dtk, ruang tersempit {ketat[0]:.2f} dtk "
              f"(kalimat {ketat[1]})" + (f", kalimat tanpa ke(): {sorted(hilang)}" if hilang else ""))
        for c in dict.fromkeys(s.catatan):
            print(f"    catatan: {c}")
        masalah += s.masalah
    print("Timing OK — tidak ada animasi terlambat" if masalah == 0 else f"Timing: {masalah} masalah")
    return masalah


def cek_layar(ep, pilih):
    """Manim --dry_run: construct() dijalankan penuh (cek_layar aktif) tanpa menulis video."""
    tree = ast.parse(jalur.kode_episode(ep).read_text())
    scenes = [n for n in kelas_scene(tree) if not pilih or n in pilih or kelas_scene(tree)[n][0] in pilih]
    env = {**os.environ, "MUI_SUARA": "0"}
    masalah = 0
    for portrait, grup in ((False, [s for s in scenes if not s.startswith("Shorts")]),
                           (True, [s for s in scenes if s.startswith("Shorts")])):
        if not grup:
            continue
        cmd = ["uv", "run", "manim", "--dry_run", "-ql"] + (["-r", "1080,1920"] if portrait else []) \
            + [str(jalur.kode_episode(ep))] + grup
        print(f"\n[layar {'9:16' if portrait else '16:9'}] {' '.join(grup)}")
        r = subprocess.run(cmd, cwd=jalur.ROOT, env=env, capture_output=True, text=True)
        keluaran = r.stdout + r.stderr
        baris = sorted(set(l.strip() for l in keluaran.splitlines() if "PERINGATAN" in l))
        for b in baris:
            print("  " + re.sub(r"\s+", " ", b))
        masalah += len(baris)
        if r.returncode != 0:
            print("  GAGAL menjalankan Manim:\n" + "\n".join(keluaran.splitlines()[-15:])); masalah += 1
    print("Layar OK" if masalah == 0 else f"Layar: {masalah} peringatan")
    return masalah


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("episode")
    p.add_argument("scene", nargs="*", help="nama kelas atau KODE (kosong = semua)")
    p.add_argument("--portrait", action="store_true", help="timing dengan PORTRAIT=True (cabang if PORTRAIT)")
    p.add_argument("--layar", action="store_true", help="juga jalankan Manim --dry_run untuk cek batas layar")
    a = p.parse_args()
    n = cek_timing(a.episode, set(a.scene), a.portrait)
    if a.layar:
        n += cek_layar(a.episode, set(a.scene))
    sys.exit(1 if n else 0)


if __name__ == "__main__":
    main()
