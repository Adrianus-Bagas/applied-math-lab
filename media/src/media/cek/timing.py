"""Cek waktu animasi terhadap VO tanpa Manim (asal: cek_timing.py mui-anim + BMT, disatukan).

construct() setiap scene ber-VO dibaca lewat AST lalu dijalankan secara simbolik dengan rekurensi di
media.waktu. Satu aturan untuk kedua gaya scene:

    gaya kanal (SceneVO)  : main(rt=), ganti(rt_keluar=, rt=), ke(i), selesai()
    gaya belajar (SceneBMT): play(run_time=), wait(), judul(), ket(), move_camera(), ke(i), tutup()

Laporan per scene: TERLAMBAT (animasi sebelum ke(i) melewati awal kalimat i), ruang tersempit (sisa waktu
terkecil sebelum sebuah ketukan), kalimat tanpa ke(). Mendukung `for` (range/list/enumerate/zip literal) dan
`if PORTRAIT` (landscape bawaan; portrait=True untuk Shorts). Panggilan di dalam method bantu
(self.animasi_x()) tidak dihitung.
"""

from __future__ import annotations

import ast
import json
import re
from collections.abc import Iterable
from dataclasses import dataclass, field

from .. import waktu
from ..jalur import GalatMedia, Proyek

AMAN = {
    "range": range,
    "len": len,
    "enumerate": enumerate,
    "zip": zip,
    "min": min,
    "max": max,
    "abs": abs,
    "round": round,
    "list": list,
    "reversed": reversed,
    "sum": sum,
}
WAKTU = {"ke", "main", "ganti", "selesai", "play", "wait", "judul", "ket", "tutup", "move_camera"}
TANPA_VO = {"SceneDiam"}  # kelas dasar scene tanpa narasi: tidak dicek


class Samar:
    """Nilai yang tidak diketahui tanpa Manim (mis. objek grafis)."""

    def __getattr__(self, _):
        return Samar()

    def __call__(self, *a, **k):
        return Samar()

    def __getitem__(self, _):
        return Samar()

    def __bool__(self):
        raise ValueError("samar")

    def __iter__(self):
        raise ValueError("samar")

    def __len__(self):
        raise ValueError("samar")

    def __float__(self):
        raise ValueError("samar")

    def _samar(self, *a):
        return Samar()

    __add__ = __radd__ = __sub__ = __rsub__ = __mul__ = __rmul__ = __truediv__ = __rtruediv__ = __neg__ = _samar
    __lt__ = __gt__ = __le__ = __ge__ = _samar


class Env(dict):
    """Variabel lokal construct(); nama yang belum dikenal → Samar."""

    def __init__(self, portrait: bool):
        super().__init__()
        self.portrait = portrait

    def __missing__(self, k):
        if k in AMAN:
            return AMAN[k]
        if k == "PORTRAIT":
            return self.portrait
        return Samar()


def berwaktu(node: ast.AST) -> bool:
    return any(
        isinstance(n, ast.Call)
        and isinstance(n.func, ast.Attribute)
        and n.func.attr in WAKTU
        and getattr(n.func.value, "id", "") == "self"
        for n in ast.walk(node)
    )


@dataclass
class Sim:
    kode: str
    kal: list[float]
    total: float
    t: float = 0.0
    dipakai: set[int] = field(default_factory=set)
    sisa: list[tuple[float, str]] = field(default_factory=list)
    masalah: list[str] = field(default_factory=list)
    catatan: list[str] = field(default_factory=list)
    akhir: bool = False  # selesai() atau tutup() dipanggil

    # ----- evaluasi ekspresi -----
    def nilai(self, node, env, default=None, catat=True):
        try:
            v = eval(compile(ast.Expression(node), "<cek>", "eval"), {"__builtins__": {}}, env)
            if isinstance(v, Samar):
                raise ValueError("samar")
            return v
        except Exception:
            if catat:
                ekspr = ast.unparse(node)[:50]
                self.catatan.append(f"baris {node.lineno}: nilai '{ekspr}' tidak diketahui → {default}")
            return default

    def kw(self, call, nama, default, env, posisi=None):
        for k in call.keywords:
            if k.arg == nama:
                return self.nilai(k.value, env, default)
        if posisi is not None and len(call.args) > posisi:
            return self.nilai(call.args[posisi], env, default)
        return default

    # ----- jalan simbolik -----
    def jalan(self, badan, env):
        for st in badan:
            if isinstance(st, ast.Expr) and isinstance(st.value, ast.Call):
                self.panggil(st.value, env)
            elif isinstance(st, ast.Assign) and len(st.targets) == 1:
                if isinstance(st.value, ast.Call):
                    self.panggil(st.value, env)  # mis. t = self.judul("…")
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
        elif isinstance(target, ast.Tuple | ast.List):
            try:
                xs = list(v)
            except Exception:
                xs = [Samar()] * len(target.elts)
            for t, x in zip(target.elts, xs, strict=False):
                self.ikat(t, x, env)

    def tunggu(self, target, nama, baris):
        lambat = waktu.terlambat(self.t, target)
        if lambat:
            self.masalah.append(f"TERLAMBAT {self.kode} {nama}: {lambat:.2f} dtk (baris {baris})")
        self.t, _ = waktu.tunggu(self.t, target)

    def maju(self, rt, c, nama):
        if rt is None:
            rt = 1.0
            self.catatan.append(f"baris {c.lineno}: {nama}() tanpa durasi → dianggap 1 dtk")
        self.t += rt

    def panggil(self, c, env):
        if not (isinstance(c.func, ast.Attribute) and getattr(c.func.value, "id", "") == "self"):
            return
        nama = c.func.attr
        if nama == "mulai":
            self.t = 0.0
        elif nama == "main":
            self.maju(self.kw(c, "rt", 1.0, env), c, nama)
        elif nama == "ganti":
            self.maju(self.kw(c, "rt_keluar", 0.4, env) + self.kw(c, "rt", 1.0, env), c, nama)
        elif nama in ("play", "move_camera"):
            self.maju(self.kw(c, "run_time", None, env), c, nama)
        elif nama == "wait":
            self.t += self.kw(c, "duration", 1.0, env, posisi=0)
        elif nama == "judul":
            self.t += waktu.RT_JUDUL
        elif nama == "ket":
            self.t += waktu.RT_KET + (self.kw(c, "tahan", None, env, posisi=1) or 0.0)
            if c.args and isinstance(c.args[0], ast.Constant) and len(str(c.args[0].value).split()) > 6:
                self.catatan.append(f"baris {c.lineno}: keterangan > 6 kata; mode VO cukup kata kunci")
        elif nama == "ke":
            self.ke(c, env)
        elif nama == "selesai":  # gaya kanal: tunggu akhir VO
            self.sisa.append((self.total - self.t, "sebelum akhir"))
            self.tunggu(self.total, "akhir", c.lineno)
            self.akhir = True
        elif nama == "tutup":  # gaya belajar: tunggu akhir VO − RT_TUTUP, lalu memudar
            target = self.total - waktu.RT_TUTUP
            self.sisa.append((target - self.t, "sebelum tutup"))
            self.tunggu(target, "akhir (tutup)", c.lineno)
            self.t += waktu.RT_TUTUP
            self.akhir = True

    def ke(self, c, env):
        i = self.nilai(c.args[0], env)
        if i is None:
            return
        geser = self.kw(c, "geser", 0.0, env, posisi=1)
        if not 1 <= i <= len(self.kal):
            self.masalah.append(f"SALAH {self.kode} ke({i}): hanya ada {len(self.kal)} kalimat (baris {c.lineno})")
            return
        target = self.kal[i - 1] + geser
        if i > 1 and not geser:
            self.sisa.append((target - self.t, f"sebelum kalimat {i}"))
        self.tunggu(target, f"kalimat {i}", c.lineno)
        self.dipakai.add(i)


def _literal(node: ast.AST, modul: dict[str, ast.AST]):
    if isinstance(node, ast.Name) and node.id in modul:
        node = modul[node.id]
    try:
        return ast.literal_eval(node)
    except ValueError:
        return None


def cues_manual(tree: ast.Module) -> dict[str, dict]:
    """{nama kelas: {KODE: {kalimat, total}}} dari atribut CUES literal (gaya T4, mis. gempa) di kelas
    atau leluhurnya di berkas yang sama. Format CUES: {KODE: ([detik mulai kalimat], total)}."""
    modul = {
        t.id: st.value for st in tree.body if isinstance(st, ast.Assign) for t in st.targets if isinstance(t, ast.Name)
    }
    kelas = {c.name: c for c in tree.body if isinstance(c, ast.ClassDef)}
    hasil: dict[str, dict] = {}
    for nama, cls in kelas.items():
        antre, lihat = [cls], set()
        while antre:
            k = antre.pop(0)
            if k.name in lihat:
                continue
            lihat.add(k.name)
            nilai = next(
                (s.value for s in k.body if isinstance(s, ast.Assign) and getattr(s.targets[0], "id", "") == "CUES"),
                None,
            )
            if nilai is not None:
                d = _literal(nilai, modul)
                if isinstance(d, dict) and d:
                    hasil[nama] = {kode: {"kalimat": list(v[0]), "total": v[1]} for kode, v in d.items()}
                break
            antre += [kelas[b.id] for b in k.bases if isinstance(b, ast.Name) and b.id in kelas]
    return hasil


def scene_vo(tree: ast.Module) -> dict[str, tuple[str, ast.FunctionDef]]:
    """{nama kelas: (KODE, construct)} untuk scene ber-VO.

    Scene = kelas dengan construct() sendiri dan KODE literal (gaya kanal) atau nama S<n>… yang construct()-nya
    memanggil self.mulai() (gaya belajar). Dilewati: turunan SceneDiam (tanpa narasi) dan kelas yang
    menghitung cues sendiri (method cues(), mis. Shorts komposit).
    """
    out = {}
    for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
        fn = next((f for f in cls.body if isinstance(f, ast.FunctionDef) and f.name == "construct"), None)
        if fn is None or any(getattr(b, "id", "") in TANPA_VO for b in cls.bases):
            continue
        if any(isinstance(f, ast.FunctionDef) and f.name == "cues" for f in cls.body):
            continue
        kode = next(
            (
                ast.literal_eval(s.value)
                for s in cls.body
                if isinstance(s, ast.Assign) and getattr(s.targets[0], "id", "") == "KODE"
            ),
            None,
        )
        m = re.match(r"S(\d+)", cls.name)
        memanggil_mulai = any(isinstance(n, ast.Call) and getattr(n.func, "attr", "") == "mulai" for n in ast.walk(fn))
        if kode:
            out[cls.name] = (kode, fn)
        elif m and memanggil_mulai:
            out[cls.name] = (f"S{m.group(1)}", fn)
    return out


def _urut(item):
    m = re.match(r"S(\d+)", item[1][0])
    return (int(m.group(1)) if m else 10**6, item[0])


@dataclass
class Hasil:
    kode: str
    nama: str
    sim: Sim | None  # None = cues belum ada


def cek(p: Proyek, id_: str, pilih: Iterable[str] = (), portrait: bool = False) -> list[Hasil]:
    """Simulasikan setiap scene ber-VO; cetak laporan; kembalikan hasil per scene."""
    py = p.kode(id_)
    if not py.exists():
        raise GalatMedia(f"DITOLAK: {py} tidak ada")
    tree = ast.parse(py.read_text())
    scenes = scene_vo(tree)
    manual = cues_manual(tree)
    pilih = set(pilih)
    f = p.cues(id_)
    cues = json.loads(f.read_text()) if f.exists() else {}
    hasil = []
    for nama, (kode, fn) in sorted(scenes.items(), key=_urut):
        if pilih and nama not in pilih and kode not in pilih:
            continue
        sumber = manual.get(nama, cues)
        if kode not in sumber or "kalimat" not in sumber[kode]:
            hasil.append(Hasil(kode, nama, None))
            continue
        s = Sim(kode, sumber[kode]["kalimat"], sumber[kode]["total"])
        s.jalan(fn.body, Env(portrait))
        hasil.append(Hasil(kode, nama, s))
    return hasil


def laporan(id_: str, hasil: list[Hasil]) -> int:
    """Cetak laporan; kembalikan jumlah masalah."""
    if not hasil:
        print(f"{id_}: tidak ada scene ber-VO — timing dilewati")
        return 0
    masalah = 0
    for h in hasil:
        s = h.sim
        if s is None:
            print(f"{h.kode} ({h.nama}): BELUM ADA cues — rekam dulu (`media vo`, `media jeda`)")
            masalah += 1
            continue
        hilang = sorted(set(range(2, len(s.kal) + 1)) - s.dipakai)
        ketat = min(s.sisa) if s.sisa else (float("nan"), "-")
        print(
            f"{h.kode} ({h.nama}): {len(s.kal)} kalimat, VO {s.total:.1f} dtk, ruang tersempit {ketat[0]:.2f} dtk "
            f"({ketat[1]})" + (f", kalimat tanpa ke(): {hilang}" if hilang else "")
        )
        for m in s.masalah:
            print(f"  {m}")
        if not s.akhir:
            print(f"  SALAH {h.kode}: tidak ada self.selesai()/self.tutup() — video bisa terpotong sebelum VO selesai")
        for c in dict.fromkeys(s.catatan):
            print(f"    catatan: {c}")
        masalah += len(s.masalah) + (not s.akhir)
    print("Timing OK" if masalah == 0 else f"Timing: {masalah} masalah")
    return masalah
