#!/usr/bin/env python3
"""Pengiriman email materi terjadwal (T05). Hanya pustaka standar + rclone (tautan video di Drive).

  python tools/kirim.py rencana [--hari 21]          daftar kiriman ke depan + kesiapan
  python tools/kirim.py siapkan                       (cron H-1 19:00 WIB) buat PDF kiriman besok, cek video,
                                                      peringatkan entri 10 hari ke depan yang .tex-nya belum ada
  python tools/kirim.py perlu-final                   (cron H-1) nama video kiriman besok yang qa = true tapi belum di Drive
  python tools/kirim.py kirim [--kode K] [--uji] [--simpan DIR]
        tanpa --kode : kiriman bertanggal hari ini (WIB); sudah terkirim -> dilewati (aman diulang cron)
        --kode K     : kirim K sekarang (manual/susulan), dicatat terkirim
        --uji        : subjek [UJI], tidak dicatat
        --simpan DIR : tulis .eml ke DIR, tidak mengirim (uji tanpa jaringan)

Rahasia di .env (dimuat jalan.sh): SMTP_USER, SMTP_PASS (app password Gmail), EMAIL_KE (bawaan = SMTP_USER).
Opsional: SMTP_HOST (smtp.gmail.com), SMTP_PORT (465), BMT_REMOTE (gdrive:BMT), BMT_STATE (~/log/terkirim.tsv).
Keluaran baris terakhir = ringkasan satu baris untuk Telegram. Kode keluar 0 = beres/tidak ada kiriman, 1 = gagal.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import re
import smtplib
import subprocess
import sys
import tomllib
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from pathlib import Path
from zoneinfo import ZoneInfo

AKAR = Path(__file__).resolve().parent.parent
WIB = ZoneInfo("Asia/Jakarta")
HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
REMOTE = os.environ.get("BMT_REMOTE", "gdrive:BMT")
STATE = Path(os.environ.get("BMT_STATE", Path.home() / "log" / "terkirim.tsv"))


def tgl(d: dt.date) -> str:
    return f"{HARI[d.weekday()]} {d.day} {BULAN[d.month - 1]} {d.year}"


def hari_ini() -> dt.date:
    uji = os.environ.get("BMT_HARI_INI")  # uji: BMT_HARI_INI=2027-01-04 python tools/kirim.py kirim --simpan /tmp/x
    return dt.date.fromisoformat(uji) if uji else dt.datetime.now(WIB).date()


# ---------- jadwal & materi ----------

def jadwal() -> list[dict]:
    with open(AKAR / "docs" / "jadwal.toml", "rb") as f:
        isi = tomllib.load(f).get("kirim", [])
    kode_ada = set()
    for e in isi:
        if not isinstance(e.get("tanggal"), dt.date) or not re.fullmatch(r"[A-Za-z0-9-]{2,40}", e.get("kode", "")):
            raise SystemExit(f"jadwal.toml: entri tidak sah: {e}")
        if e["kode"] in kode_ada:
            raise SystemExit(f"jadwal.toml: kode {e['kode']} ganda")
        kode_ada.add(e["kode"])
        for v in e.get("video", []):
            if not re.fullmatch(r"[a-z0-9_]{2,40}", v):
                raise SystemExit(f"jadwal.toml: nama video tidak sah: {v}")
    return sorted(isi, key=lambda e: e["tanggal"])


def sumber_tex(kode: str) -> Path | None:
    for p in (AKAR / "materi" / kode / f"{kode}.tex", AKAR / "cek-cepat" / f"{kode}.tex"):
        if p.is_file():
            return p
    return None


def catatan_terbuka(kode: str) -> int:
    """(T-OTO) jumlah catatan user untuk KODE yang belum selesai diproses (umpan/catatan/<KODE>__*.md)."""
    d = AKAR / "umpan" / "catatan"
    return len(list(d.glob(f"{kode}__*.md"))) if d.is_dir() else 0


REVISI = ("Catatanmu untuk materi ini masih diproses. PDF ini versi terakhir; PDF revisi menyusul lewat "
          "Telegram dan Drive (BMT/draf).")


def isi_kurung(teks: str, perintah: str) -> str | None:
    i = teks.find("\\" + perintah + "{")
    if i < 0:
        return None
    i += len(perintah) + 2
    dalam, j = 1, i
    while j < len(teks) and dalam:
        dalam += {"{": 1, "}": -1}.get(teks[j], 0)
        j += 1
    return teks[i:j - 1]


LATEX_KE_TEKS = [(r"\$\\Sigma\$", "Σ"), (r"\\Sigma", "Σ"), (r"---", "—"), (r"--", "–"), (r"\\,", " "),
                 (r"~", " "), (r"\$", ""), (r"\\textbf\{([^}]*)\}", r"\1"), (r"\\emph\{([^}]*)\}", r"\1")]


def judul(e: dict) -> str:
    if e.get("judul"):
        return e["judul"]
    src = sumber_tex(e["kode"])
    j = isi_kurung(src.read_text(encoding="utf-8"), "judulmateri") if src else None
    if not j:
        return e.get("topik", "(judul belum ada)")
    for pola, ganti in LATEX_KE_TEKS:
        j = re.sub(pola, ganti, j)
    return " ".join(j.split())


def buat_pdf(kode: str) -> tuple[Path, str]:
    r = subprocess.run([str(AKAR / "tools" / "pdf.sh"), kode], cwd=AKAR, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"PDF {kode} gagal:\n{r.stderr.strip()[-1500:]}")
    return AKAR / "keluaran" / f"{kode}.pdf", r.stdout.strip().split("(")[-1].rstrip(")")


# ---------- Drive (rclone) ----------

def video_drive() -> dict[str, str] | None:
    """nama video -> tautan file Drive. None bila rclone/remote tidak bisa dihubungi."""
    try:
        r = subprocess.run(["rclone", "lsjson", "--files-only", f"{REMOTE}/video"],
                           capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired):
        return None
    if r.returncode:
        return {} if "directory not found" in r.stderr else None
    return {f["Name"].removesuffix(".mp4"): f"https://drive.google.com/file/d/{f['ID']}/view"
            for f in json.loads(r.stdout or "[]") if f["Name"].endswith(".mp4")}


def arsip_pdf(pdf: Path) -> None:
    subprocess.run(["rclone", "copyto", str(pdf), f"{REMOTE}/pdf/{pdf.name}", "-q"],
                   capture_output=True, timeout=300)


# ---------- catatan terkirim ----------

def terkirim() -> dict[str, str]:
    if not STATE.is_file():
        return {}
    out = {}
    for baris in STATE.read_text(encoding="utf-8").splitlines():
        b = baris.split("\t")
        if len(b) >= 2:
            out[b[0]] = b[1]
    return out


def catat(kode: str) -> None:
    STATE.parent.mkdir(parents=True, exist_ok=True)
    with STATE.open("a", encoding="utf-8") as f:
        f.write(f"{kode}\t{dt.datetime.now(WIB):%Y-%m-%d %H:%M}\n")


# ---------- isi email ----------

def susun(e: dict, pdf: Path, info_pdf: str, tautan: dict[str, str], uji: bool) -> EmailMessage:
    kode, jd = e["kode"], judul(e)
    vids = e.get("video", [])
    ada = [(v, tautan.get(v)) for v in vids]
    langkah = []
    if vids:
        langkah.append("Tonton video intuisi (tanpa mencatat).")
    langkah += [f"Baca PDF terlampir ({pdf.name}, {info_pdf}): kerjakan kotak KERJAKAN, salin kotak CATAT.",
                "Tutup PDF, tulis Ringkasan di buku catatan dari ingatan.",
                "Kerjakan latihan L1–L4 sampai halaman BERHENTI, baru cocokkan dengan kunci di akhir PDF."]
    if vids:
        langkah.append("Tonton ulang video: sekarang semestinya setiap langkah terasa \"kenapa\"-nya.")
    if kode.startswith("cek-cepat"):
        langkah = [f"Buka PDF terlampir ({pdf.name}, {info_pdf}) dan ikuti petunjuk di dalamnya."]

    subj = f"{'[UJI] ' if uji else ''}[BMT] {kode} · {jd}"
    teks = [f"{kode} — {jd}", f"Jadwal: {tgl(e['tanggal'])}", ""]
    if ada:
        teks.append("Video:")
        teks += [f"  {v}: {u or 'menyusul (belum ada di Drive)'}" for v, u in ada]
        teks.append("")
    teks.append("Alur:")
    teks += [f"  {i}. {s}" for i, s in enumerate(langkah, 1)]
    if e.get("catatan"):
        teks += ["", e["catatan"].strip()]
    revisi = not uji and catatan_terbuka(kode) > 0
    if revisi:
        teks += ["", REVISI]
    teks += ["", "Pertanyaan atau laporan hasil latihan: bawa ke Project \"Belajar Matematika Terapan\" di Claude.",
             "— dikirim otomatis oleh pipeline bmt"]

    h = html.escape
    bagian_video = "".join(
        f'<li><a href="{h(u)}">{h(v)}</a></li>' if u else f"<li>{h(v)}: menyusul (belum ada di Drive)</li>"
        for v, u in ada)
    catatan = "".join(f"<p>{h(p.strip())}</p>".replace("\n", "<br>")
                      for p in e.get("catatan", "").strip().split("\n\n") if p.strip())
    isi_html = f"""<div style="font-family:Georgia,serif;max-width:560px;line-height:1.5;color:#1f2937">
<p style="font-size:12px;color:#6b7280;margin:0">{h(tgl(e['tanggal']))} · Belajar Matematika Terapan</p>
<h2 style="margin:4px 0 16px">{h(kode)} — {h(jd)}</h2>
{f'<p><b>Video</b></p><ul>{bagian_video}</ul>' if ada else ''}
<p><b>Alur</b></p><ol>{''.join(f'<li>{h(s)}</li>' for s in langkah)}</ol>
{catatan}
{f'<p><i>{h(REVISI)}</i></p>' if revisi else ''}
<p style="font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:8px">
Pertanyaan atau laporan hasil latihan: bawa ke Project “Belajar Matematika Terapan” di Claude.<br>
Dikirim otomatis oleh pipeline bmt.</p></div>"""

    user = os.environ.get("SMTP_USER", "bmt@localhost")
    m = EmailMessage()
    m["Subject"] = subj
    m["From"] = formataddr(("Belajar Matematika Terapan", user))
    m["To"] = os.environ.get("EMAIL_KE") or user
    m["Message-ID"] = make_msgid(domain="bmt.local")
    m.set_content("\n".join(teks))
    m.add_alternative(isi_html, subtype="html")
    m.add_attachment(pdf.read_bytes(), maintype="application", subtype="pdf", filename=pdf.name)
    return m


def kirim_smtp(m: EmailMessage) -> None:
    user, sandi = os.environ.get("SMTP_USER"), os.environ.get("SMTP_PASS")
    if not (user and sandi):
        raise RuntimeError("SMTP_USER/SMTP_PASS belum ada di .env")
    with smtplib.SMTP_SSL(os.environ.get("SMTP_HOST", "smtp.gmail.com"),
                          int(os.environ.get("SMTP_PORT", "465")), timeout=60) as s:
        s.login(user, sandi.replace(" ", ""))
        s.send_message(m)


# ---------- perintah ----------

def cmd_rencana(a) -> int:
    hari, sudah, vd = hari_ini(), terkirim(), video_drive()
    batas = hari + dt.timedelta(days=a.hari)
    baris = []
    for e in jadwal():
        if e["kode"] in sudah and e["tanggal"] < hari:
            continue
        if e["tanggal"] > batas:
            break
        tanda = []
        if e["kode"] in sudah:
            tanda.append(f"✅ terkirim {sudah[e['kode']]}")
        else:
            tanda.append("tex ✓" if sumber_tex(e["kode"]) else "⚠️ tex belum ada")
            for v in e.get("video", []):
                tanda.append(f"🎬 {v} " + ("✓" if vd and v in vd else "?" if vd is None
                                             else "belum di Drive, QA ✓ → final otomatis H-1" if e.get("qa") is True
                                             else "⚠️ belum di Drive, belum QA"))
            if e["tanggal"].weekday() not in (0, 3):
                tanda.append("⚠️ bukan Senin/Kamis (cron tidak mengirim)")
            if e["tanggal"] < hari:
                tanda.append("⚠️ lewat, belum terkirim → bmt kirim " + e["kode"])
        baris.append(f"{tgl(e['tanggal'])} · {e['kode']} — {judul(e)}\n    " + " · ".join(tanda))
    print("\n".join(baris) if baris else f"Tidak ada kiriman sampai {tgl(batas)}.")
    sisa = [e for e in jadwal() if e["tanggal"] > batas]
    print(f"(jadwal berlanjut: {len(sisa)} entri sesudah {tgl(batas)}; terakhir {tgl(jadwal()[-1]['tanggal'])})"
          if sisa else f"(jadwal habis setelah {tgl(jadwal()[-1]['tanggal'])} — tambah entri di batch produksi)")
    return 0


def cmd_siapkan(a) -> int:
    besok = hari_ini() + dt.timedelta(days=1)
    sudah, laporan, ok = terkirim(), [], True
    for e in jadwal():
        if e["tanggal"] == besok and e["kode"] not in sudah and sumber_tex(e["kode"]):
            try:
                _, info = buat_pdf(e["kode"])
                laporan.append(f"📬 Besok 05.30: {e['kode']} — {judul(e)} · PDF ✓ {info}")
                if catatan_terbuka(e["kode"]):
                    laporan.append(f"   📝 {catatan_terbuka(e['kode'])} catatan belum selesai → email tetap terkirim"
                                   " + 'revisi menyusul'")
            except Exception as x:  # noqa: BLE001
                ok = False
                laporan.append(f"❌ Besok {e['kode']}: {x}")
            vd = video_drive() if e.get("video") else {}
            for v in e.get("video", []):
                if vd is None:
                    laporan.append(f"   🎬 {v}: Drive tidak bisa dicek")
                elif v not in vd and e.get("qa") is True:
                    laporan.append(f"   🎬 {v} belum di Drive, sudah lolos QA → render final otomatis sekarang")
                elif v not in vd:
                    laporan.append(f"   ⚠️ 🎬 {v} belum di Drive dan belum qa = true → QA draf lalu bmt final {v}"
                                   " (email tetap terkirim, video 'menyusul')")
    kurang = [e for e in jadwal() if hari_ini() < e["tanggal"] <= hari_ini() + dt.timedelta(days=10)
              and not sumber_tex(e["kode"])]
    for e in kurang:
        ok = ok and e["tanggal"] != besok
        laporan.append(f"⚠️ {e['kode']} ({tgl(e['tanggal'])}) belum ditulis — buka thread produksi")
    if not laporan:
        return 0  # tidak ada kiriman besok dan semua siap: diam
    print("\n".join(laporan))
    return 0 if ok else 1


def cmd_perlu_final(a) -> int:
    """Satu nama per baris: video kiriman besok yang sudah lolos QA (qa = true) tapi belum ada di Drive."""
    besok = hari_ini() + dt.timedelta(days=1)
    calon = [v for e in jadwal() if e["tanggal"] == besok and e.get("qa") is True for v in e.get("video", [])]
    if not calon:
        return 0
    vd = video_drive()
    if vd is None:
        print("Drive tidak bisa dicek", file=sys.stderr)
        return 1
    for v in calon:
        if v not in vd and (AKAR / "video" / v / f"{v}.py").is_file():
            print(v)
    return 0


def cmd_kirim(a) -> int:
    sudah = terkirim()
    if a.kode:
        cocok = [e for e in jadwal() if e["kode"] == a.kode]
        e = cocok[0] if cocok else {"kode": a.kode, "tanggal": hari_ini()}
        if not sumber_tex(a.kode):
            print(f"❌ {a.kode}.tex tidak ada")
            return 1
        daftar = [e]
    else:
        daftar = [e for e in jadwal() if e["tanggal"] == hari_ini() and (a.uji or e["kode"] not in sudah)]
        if not daftar:
            print(f"Tidak ada kiriman untuk {tgl(hari_ini())}.")
            return 0
    hasil, gagal = [], False
    for e in daftar:
        try:
            pdf, info = buat_pdf(e["kode"])
            tautan = video_drive() if e.get("video") else {}
            m = susun(e, pdf, info, tautan or {}, a.uji)
            if a.simpan:
                Path(a.simpan).mkdir(parents=True, exist_ok=True)
                (Path(a.simpan) / f"{e['kode']}.eml").write_bytes(bytes(m))
                hasil.append(f"💾 {e['kode']} → {a.simpan}/{e['kode']}.eml")
                continue
            kirim_smtp(m)
            if not a.uji:
                catat(e["kode"])
                arsip_pdf(pdf)
            hilang = [v for v in e.get("video", []) if not (tautan or {}).get(v)]
            hasil.append(f"✉️ {'UJI ' if a.uji else ''}{e['kode']} terkirim ke {m['To']} ({info})"
                         + (f" · video menyusul: {', '.join(hilang)}" if hilang else ""))
        except Exception as x:  # noqa: BLE001
            gagal = True
            hasil.append(f"❌ {e['kode']} gagal: {x}")
    print("\n".join(hasil))
    return 1 if gagal else 0


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    r = sp.add_parser("rencana")
    r.add_argument("--hari", type=int, default=21)
    sp.add_parser("siapkan")
    sp.add_parser("perlu-final")
    k = sp.add_parser("kirim")
    k.add_argument("--kode")
    k.add_argument("--uji", action="store_true")
    k.add_argument("--simpan")
    a = p.parse_args()
    if getattr(a, "kode", None) and not re.fullmatch(r"[A-Za-z0-9-]{2,40}", a.kode):
        raise SystemExit("DITOLAK: kode tidak sah")
    return {"rencana": cmd_rencana, "siapkan": cmd_siapkan, "perlu-final": cmd_perlu_final,
            "kirim": cmd_kirim}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
