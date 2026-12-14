#!/usr/bin/env python3
"""Status siklus produksi (T-OTO). Pustaka standar saja; dipakai VPS (Telegram) dan tugas terjadwal Claude.

Status TIDAK disimpan di berkas tersendiri: dihitung dari repo, supaya hanya ada satu sumber kebenaran.
  docs/jadwal.toml            tanggal kirim, video, qa
  materi/<KODE>/<KODE>.tex    ada = draf
  umpan/catatan/<KODE>__<waktu>.md   catatan user yang belum diproses (terbuka)
  umpan/selesai/...           catatan yang sudah diproses (dipindah tugas harian, berisi commit perbaikan)
  umpan/setuju/<KODE>         persetujuan eksplisit (bmt setuju)
  umpan/lapor/<waktu>.md      laporan hasil belajar (bmt lapor); baris "diproses:" ditambahkan Claude
  ~/log/terkirim.tsv          (VPS) materi yang sudah terkirim

Siklus per KODE: belum ditulis → draf → (catatan terbuka → revisi) → siap → terkirim.
  siap = sudah lewat batas H-3 tanpa catatan terbuka, atau ada umpan/setuju/<KODE>.
  Gerbang: diam = setuju. Catatan yang masuk sebelum batas diproses dulu; yang belum selesai saat kirim
  → email tetap terkirim + "revisi menyusul" (keputusan T-OTO).

Perintah tulis (dipanggil jalan.sh di VPS; mencetak jalur berkas yang ditulis di baris terakhir):
  catat <KODE|vid> <teks…>   setuju <KODE>   lapor <teks…>   qa <vid>
Perintah baca:
  status [--hari 28]     ringkasan untuk Telegram (bmt status)
  pengingat              teks pengingat harian (kosong = diam)
  antrean                pekerjaan tugas harian Claude: CATATAN / LAPOR / ANIMASI / KOSONG
  horison                pekerjaan tugas produksi (mingguan): CUKUP, atau MINGGU/ENTRI yang harus ditulis.
                         Produksi hanya bila penyangga < 24 hari, lalu menulis sampai +38 hari (±2 minggu per putaran)
  keterangan <KODE>      satu baris keterangan draf PDF (dipakai _pantau)
  naskah <vid>           jumlah karakter naskah per scene + scene yang belum direkam
Uji tanggal: BMT_HARI_INI=2027-02-20 python3 tools/status.py status
"""
from __future__ import annotations

import argparse
import ast
import datetime as dt
import json
import re
import sys
import tomllib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kirim  # noqa: E402  (jadwal, sumber_tex, terkirim, hari_ini, tgl, judul)

AKAR = kirim.AKAR
UMPAN = AKAR / "umpan"
WIB = kirim.WIB
MG1 = dt.date(2027, 1, 25)  # Senin Fondasi I Mg 1 (KURIKULUM-V2)
KODE_RE = r"[A-Za-z0-9-]{2,40}"
VID_RE = r"[a-z0-9_]{2,40}"
BATAS_TEKS = 4000


# ---------- dasar ----------

def sekarang() -> dt.datetime:
    h = kirim.hari_ini()
    n = dt.datetime.now(WIB)
    return n if n.date() == h else dt.datetime.combine(h, dt.time(12, 0), WIB)


def batas(e: dict) -> dt.date:
    """Batas diam = setuju: H-3 (Senin → Jumat, Kamis → Senin)."""
    return e["tanggal"] - dt.timedelta(days=3)


def tgl_pendek(d: dt.date) -> str:
    return f"{kirim.HARI[d.weekday()][:3]} {d.day} {kirim.BULAN[d.month - 1]}"


def entri(kode: str) -> dict | None:
    return next((e for e in kirim.jadwal() if e["kode"] == kode), None)


def catatan_terbuka(kode: str | None = None) -> list[Path]:
    d = UMPAN / "catatan"
    pola = f"{kode}__*.md" if kode else "*__*.md"
    return sorted(d.glob(pola)) if d.is_dir() else []


def disetujui(kode: str) -> bool:
    return (UMPAN / "setuju" / kode).is_file()


def lapor_belum() -> list[Path]:
    d = UMPAN / "lapor"
    if not d.is_dir():
        return []
    return [p for p in sorted(d.glob("*.md")) if not re.search(r"^diproses:", p.read_text(encoding="utf-8"), re.M)]


def keadaan(e: dict, sudah: dict[str, str], hari: dt.date) -> str:
    k = e["kode"]
    if k in sudah:
        n = len(catatan_terbuka(k))
        return f"✅ terkirim {sudah[k]}" + (f" · 📝 {n} catatan → revisi menyusul" if n else "")
    if not kirim.sumber_tex(k):
        return "⬜ belum ditulis"
    if e["tanggal"] < hari:
        return "⚠️ lewat, belum tercatat terkirim → bmt kirim " + k
    n = len(catatan_terbuka(k))
    if n:
        return f"📝 {n} catatan terbuka (diproses tugas harian Sen/Rab/Jum 05.23)"
    if disetujui(k):
        return "👍 disetujui"
    if hari > batas(e):
        return "🟢 siap (diam = setuju)"
    return f"📄 draf · diam = setuju setelah {tgl_pendek(batas(e))}"


# ---------- video ----------

def scene_naskah(vid: str) -> dict[str, int]:
    p = AKAR / "video" / vid / "naskah.txt"
    if not p.is_file():
        return {}
    hasil, cur = {}, None
    for b in p.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^## (S\d+)\b", b)
        if m:
            cur = m.group(1)
            hasil[cur] = 0
        elif cur and b.strip() and not b.lstrip().startswith("#"):
            hasil[cur] += len(re.sub(r"\[\+[\d.]+\]", "", b).strip()) + 1
    return hasil


def scene_cues(vid: str) -> set[str]:
    p = AKAR / "video" / vid / "cues.json"
    try:
        return set(json.loads(p.read_text(encoding="utf-8")))
    except (OSError, ValueError):
        return set()


def scene_animasi_vo(vid: str) -> set[str]:
    """Prefiks S<n> dari kelas scene yang sudah mode VO (memanggil self.mulai())."""
    p = AKAR / "video" / vid / f"{vid}.py"
    if not p.is_file():
        return set()
    hasil = set()
    for n in ast.walk(ast.parse(p.read_text(encoding="utf-8"))):
        m = re.match(r"(S\d+)", n.name) if isinstance(n, ast.ClassDef) else None
        if m and any(isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute) and c.func.attr == "mulai"
                     for c in ast.walk(n)):
            hasil.add(m.group(1))
    return hasil


def keadaan_video(vid: str, e: dict | None) -> str:
    nk, cu, an = scene_naskah(vid), scene_cues(vid), scene_animasi_vo(vid)
    if not nk:
        return "naskah belum ada"
    belum_vo = [s for s in nk if s not in cu]
    belum_an = [s for s in nk if s in cu and s not in an]
    if belum_vo:
        n = f"{sum(nk[s] for s in belum_vo):,}".replace(",", ".")
        return f"🎙️ menunggu bmt vo {vid} ({', '.join(belum_vo)}, ±{n} karakter)"
    if belum_an:
        return f"✍️ animasi {', '.join(belum_an)} ditulis tugas harian"
    if e and e.get("qa") is True:
        return "🎬 QA ✓ → final otomatis H-1"
    return f"👀 menunggu QA: bmt video {vid} lalu bmt qa {vid}"


def semua_video() -> list[str]:
    return sorted(p.name for p in (AKAR / "video").iterdir()
                  if p.is_dir() and re.fullmatch(VID_RE, p.name) and p.name != "bmt_anim")


# ---------- perintah tulis (VPS) ----------

def _waktu() -> str:
    return dt.datetime.now(WIB).strftime("%Y%m%d-%H%M%S")


def _teks(a) -> str:
    t = " ".join(a.teks).strip()
    if not t:
        raise SystemExit("DITOLAK: teks kosong")
    if len(t) > BATAS_TEKS:
        raise SystemExit(f"DITOLAK: teks lebih dari {BATAS_TEKS} karakter")
    return t


def cmd_catat(a) -> int:
    k, t = a.kode, _teks(a)
    e = entri(k)
    video = re.fullmatch(VID_RE, k) and (AKAR / "video" / k / f"{k}.py").is_file()
    if not (e or kirim.sumber_tex(k) or video):
        raise SystemExit(f"DITOLAK: {k} bukan KODE materi maupun nama video di repo")
    p = UMPAN / "catatan" / f"{k}__{_waktu()}.md"
    p.parent.mkdir(parents=True, exist_ok=True)
    sudah = kirim.terkirim()
    p.write_text(f"kode: {k}\nmasuk: {dt.datetime.now(WIB):%Y-%m-%d %H:%M} WIB\n"
                 + (f"kirim: {e['tanggal']}\n" if e else "") + f"\n{t}\n", encoding="utf-8")
    if video:
        info = "revisi animasi oleh tugas harian (Sen/Rab/Jum 05.23 WIB); draf video baru dikirim ke Telegram"
    elif e and (k in sudah or e["tanggal"] <= kirim.hari_ini()):
        info = "materi sudah terkirim → PDF revisi menyusul lewat Telegram + Drive"
    elif e and kirim.hari_ini() > batas(e):
        info = f"lewat batas {tgl_pendek(batas(e))}; diusahakan sebelum kirim, bila belum selesai → revisi menyusul"
    else:
        info = "diproses tugas harian berikutnya (Sen/Rab/Jum 05.23 WIB); draf baru dikirim ke Telegram"
    print(f"📝 Catatan {k} disimpan: {info}")
    print(p.relative_to(AKAR))
    return 0


def cmd_setuju(a) -> int:
    k = a.kode
    if not kirim.sumber_tex(k):
        raise SystemExit(f"DITOLAK: {k}.tex belum ada")
    p = UMPAN / "setuju" / k
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(f"{dt.datetime.now(WIB):%Y-%m-%d %H:%M} WIB\n", encoding="utf-8")
    n = len(catatan_terbuka(k))
    print(f"👍 {k} disetujui" + (f" (⚠️ {n} catatan masih terbuka dan tetap diproses)" if n else ""))
    print(p.relative_to(AKAR))
    return 0


def cmd_lapor(a) -> int:
    t = _teks(a)
    p = UMPAN / "lapor" / f"{_waktu()}.md"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(f"masuk: {dt.datetime.now(WIB):%Y-%m-%d %H:%M} WIB\n\n{t}\n", encoding="utf-8")
    print("📊 Laporan disimpan; dipakai tugas harian untuk menyesuaikan materi yang belum terkirim")
    print(p.relative_to(AKAR))
    return 0


def cmd_qa(a) -> int:
    v = a.vid
    if not (AKAR / "video" / v / f"{v}.py").is_file():
        raise SystemExit(f"DITOLAK: video/{v}/{v}.py tidak ada")
    j = AKAR / "docs" / "jadwal.toml"
    baris = j.read_text(encoding="utf-8").split("\n")
    # blok [[kirim]]: dari baris "[[kirim]]" sampai sebelum "[[kirim]]" berikutnya
    awal = [i for i, b in enumerate(baris) if b.strip() == "[[kirim]]"] + [len(baris)]
    sisip, sudah = [], []
    for i0, i1 in zip(awal, awal[1:]):
        blok = baris[i0:i1]
        iv = next((i0 + n for n, b in enumerate(blok) if re.match(r"\s*video\s*=", b) and f'"{v}"' in b), None)
        if iv is None:
            continue
        kode = next((re.search(r'"(.+)"', b).group(1) for b in blok if re.match(r"\s*kode\s*=", b)), "?")
        if any(re.match(r"\s*qa\s*=\s*true", b) for b in blok):
            sudah.append(kode)
        else:
            sisip.append((iv, kode))
    if not sisip and not sudah:
        raise SystemExit(f"DITOLAK: {v} belum tercantum di video = [...] entri jadwal mana pun")
    for iv, _ in sorted(sisip, reverse=True):
        baris.insert(iv + 1, "qa = true")
    baru = "\n".join(baris)
    tomllib.loads(baru)  # harus tetap TOML sah
    j.write_text(baru, encoding="utf-8")
    kodes = [k for _, k in sisip]
    print(f"🎬 {v} lolos QA → qa = true di {', '.join(kodes) or '-'}"
          + (f" (sudah sebelumnya: {', '.join(sudah)})" if sudah else "") + "; final dirender otomatis H-1")
    print("docs/jadwal.toml")
    return 0


# ---------- perintah baca ----------

def cmd_status(a) -> int:
    hari, sudah = kirim.hari_ini(), kirim.terkirim()
    akhir = hari + dt.timedelta(days=a.hari)
    out = [f"📋 Status BMT · {kirim.tgl(hari)}"]
    for e in kirim.jadwal():
        if hari - dt.timedelta(days=7) <= e["tanggal"] <= akhir:
            out.append(f"{tgl_pendek(e['tanggal'])} · {e['kode']}: {keadaan(e, sudah, hari)}")
            for v in e.get("video", []):
                out.append(f"    🎬 {v}: {keadaan_video(v, e)}")
    ditulis = [e["tanggal"] for e in kirim.jadwal() if kirim.sumber_tex(e["kode"])]
    if ditulis:
        out.append(f"Penyangga: materi tertulis sampai {kirim.tgl(max(ditulis))} "
                   f"({(max(ditulis) - hari).days} hari ke depan; target ≥ 21)")
    for v in semua_video():
        if not any(v in e.get("video", []) for e in kirim.jadwal()):
            out.append(f"🎬 {v} (belum di jadwal): {keadaan_video(v, None)}")
    lp = lapor_belum()
    if lp:
        out.append(f"📊 {len(lp)} laporan belum diproses")
    print("\n".join(out))
    return 0


def cmd_pengingat(a) -> int:
    hari, sudah = kirim.hari_ini(), kirim.terkirim()
    out = []
    for e in kirim.jadwal():
        k = e["kode"]
        if k in sudah or e["tanggal"] < hari:
            continue
        cat = catatan_terbuka(k)
        if cat and batas(e) <= hari + dt.timedelta(days=1):
            out.append(f"📝 {k} (kirim {tgl_pendek(e['tanggal'])}): {len(cat)} catatan belum selesai diproses")
        elif kirim.sumber_tex(k) and not cat and not disetujui(k) and batas(e) == hari + dt.timedelta(days=1):
            out.append(f"⏳ Besok batas {k} (kirim {tgl_pendek(e['tanggal'])}): ada masukan? "
                       f"bmt catatan {k} <teks>; diam = setuju")
        if not kirim.sumber_tex(k) and e["tanggal"] <= hari + dt.timedelta(days=21):
            out.append(f"⚠️ {k} (kirim {tgl_pendek(e['tanggal'])}) belum ditulis; penyangga 3 minggu jebol")
        if e["tanggal"] <= hari + dt.timedelta(days=21):
            for v in e.get("video", []):
                s = keadaan_video(v, e)
                if s.startswith(("🎙️", "👀")):
                    out.append(f"🎬 {v} (untuk {k}, {tgl_pendek(e['tanggal'])}): {s}")
    ditulis = [e["tanggal"] for e in kirim.jadwal() if kirim.sumber_tex(e["kode"])]
    if ditulis and max(ditulis) < hari + dt.timedelta(days=21):
        out.append(f"⚠️ Penyangga tinggal {(max(ditulis) - hari).days} hari (materi tertulis sampai "
                   f"{tgl_pendek(max(ditulis))}); cek tugas terjadwal produksi")
    batas_lama = dt.datetime.now(WIB) - dt.timedelta(days=4)
    for p in catatan_terbuka():
        m = re.search(r"__(\d{8}-\d{6})\.md$", p.name)
        if m and dt.datetime.strptime(m.group(1), "%Y%m%d-%H%M%S").replace(tzinfo=WIB) < batas_lama:
            out.append(f"⚠️ {p.name} terbuka > 4 hari: cek tugas terjadwal harian")
    if out:
        print("🔔 Pengingat BMT\n" + "\n".join(dict.fromkeys(out)))
    return 0


def cmd_antrean(a) -> int:
    out = [f"CATATAN {p.name.split('__')[0]} {p.relative_to(AKAR)}" for p in catatan_terbuka()]
    out += [f"LAPOR {p.relative_to(AKAR)}" for p in lapor_belum()]
    for v in semua_video():
        nk, cu, an = scene_naskah(v), scene_cues(v), scene_animasi_vo(v)
        out += [f"ANIMASI {v} {s}" for s in nk if s in cu and s not in an]
    print("\n".join(out) if out else "KOSONG")
    return 0


def cmd_horison(a) -> int:
    """Minggu Mg yang harus ditulis. Dijalankan tiap Sabtu; ambang 24 / target 38 hari membuat produksi
    terjadi ±2 minggu sekali, 2 minggu materi per putaran, dan penyangga tidak pernah < 3 minggu."""
    hari = kirim.hari_ini()
    target = hari + dt.timedelta(days=a.target)
    j = kirim.jadwal()
    ditulis = [e["tanggal"] for e in j if kirim.sumber_tex(e["kode"])]
    ujung = max(ditulis) if ditulis else hari
    print(f"Hari ini {kirim.tgl(hari)}; materi tertulis sampai {kirim.tgl(ujung)}; target {kirim.tgl(target)}")
    kosong = [e for e in j if not kirim.sumber_tex(e["kode"]) and e["tanggal"] <= target]
    if not kosong and ujung >= hari + dt.timedelta(days=a.ambang):
        print(f"CUKUP (penyangga {(ujung - hari).days} hari ≥ {a.ambang})")
        return 0
    for e in kosong:
        print(f"ENTRI-TANPA-TEX {e['kode']} {e['tanggal']}")
    senin = ujung - dt.timedelta(days=ujung.weekday()) + dt.timedelta(weeks=1)
    adaj = {e["tanggal"] for e in j}
    while senin <= target:
        mg = (senin - MG1).days // 7 + 1
        kamis = senin + dt.timedelta(days=3)
        if senin not in adaj and kamis not in adaj:
            print(f"MINGGU Mg{mg:02d} {senin} {kamis}")
        senin += dt.timedelta(weeks=1)

    return 0


def cmd_keterangan(a) -> int:
    k, e = a.kode, entri(a.kode)
    if not e:
        print(f"📄 {k} (tidak ada di jadwal)")
        return 0
    hari = kirim.hari_ini()
    if k in kirim.terkirim() or e["tanggal"] <= hari:
        print(f"🔁 Revisi {k} (sudah terkirim {tgl_pendek(e['tanggal'])}) · {kirim.judul(e)}")
    else:
        b = batas(e)
        print(f"📄 Draf {k} · {kirim.judul(e)} · kirim {tgl_pendek(e['tanggal'])} · "
              + (f"diam = setuju setelah {tgl_pendek(b)} · masukan: bmt catatan {k} <teks>" if hari <= b
                 else "lewat batas H-3 (perbaikan terakhir tetap ikut saat kirim)"))
    return 0


def cmd_naskah(a) -> int:
    nk, cu = scene_naskah(a.vid), scene_cues(a.vid)
    if not nk:
        raise SystemExit(f"DITOLAK: video/{a.vid}/naskah.txt tidak ada")
    belum = [s for s in nk if s not in cu]
    print(f"📝 Naskah {a.vid}: {len(nk)} scene, ±{sum(nk.values())} karakter"
          + (f"; belum direkam {', '.join(belum)} (±{sum(nk[s] for s in belum)} karakter) → bmt vo {a.vid}"
             if belum else "; semua scene sudah direkam"))
    return 0


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    for n in ("catat", "setuju", "keterangan"):
        s = sp.add_parser(n)
        s.add_argument("kode")
        if n == "catat":
            s.add_argument("teks", nargs="+")
    sp.add_parser("lapor").add_argument("teks", nargs="+")
    for n in ("qa", "naskah"):
        sp.add_parser(n).add_argument("vid")
    sp.add_parser("status").add_argument("--hari", type=int, default=28)
    sp.add_parser("pengingat")
    sp.add_parser("antrean")
    h = sp.add_parser("horison")
    h.add_argument("--ambang", type=int, default=24, help="produksi bila penyangga < ambang hari")
    h.add_argument("--target", type=int, default=38, help="tulis sampai hari ini + target hari")
    a = p.parse_args()
    if getattr(a, "kode", None) and not (re.fullmatch(KODE_RE, a.kode) or a.cmd == "catat" and re.fullmatch(VID_RE, a.kode)):
        raise SystemExit("DITOLAK: kode tidak sah")
    if getattr(a, "vid", None) and not re.fullmatch(VID_RE, a.vid):
        raise SystemExit("DITOLAK: nama video tidak sah")
    return {"catat": cmd_catat, "setuju": cmd_setuju, "lapor": cmd_lapor, "qa": cmd_qa, "status": cmd_status,
            "pengingat": cmd_pengingat, "antrean": cmd_antrean, "horison": cmd_horison,
            "keterangan": cmd_keterangan, "naskah": cmd_naskah}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
