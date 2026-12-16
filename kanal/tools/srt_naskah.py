"""Buat .srt langsung dari naskah + timing VO (tanpa Whisper, tanpa koreksi manual).

Pakai:
    uv run python tools/srt_naskah.py dbd "S1Hook S2Rantai … S9Pustaka" keluaran/dbd/dbd.srt

Sumber:
    episodes/<ep>/naskah.txt   teks kalimat + jeda [+x]
    episodes/<ep>/cues.json    waktu mulai tiap kalimat dalam scene (hasil jeda_vo.py)
    media/videos/<ep>/1080p60/<Scene>.mp4   durasi scene → offset scene di video gabungan
                         (scene yang tidak ada di naskah, mis. S9Pustaka, hanya menambah offset)
Aturan teks layar: "er" → R, angka ≥ 10 / desimal / persen → digit (0,6 · 35% · 8.000 · 2024),
tahun (setelah "tahun" atau nama bulan) tanpa titik ribuan: "Februari 2026", "tahun 2010",
kalimat panjang dipecah per koma/titik dua (maks 2 baris × 42 karakter).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from jeda_vo import baca_naskah  # noqa: E402
from mui import jalur  # noqa: E402

MAKS = 84  # karakter per subtitle (2 baris × 42)
SATUAN = {"nol": 0, "satu": 1, "dua": 2, "tiga": 3, "empat": 4, "lima": 5, "enam": 6, "tujuh": 7,
          "delapan": 8, "sembilan": 9, "sepuluh": 10, "sebelas": 11, "seratus": 100, "seribu": 1000}
GANTI = {"er": "R", "Er": "R", "Nino": "Niño", "Wagé": "Wage", "Cokorda": "Tjokorda"}
# frasa ejaan VO → bentuk tulisan subtitle (diganti sebelum token diurai)
FRASA = {"ka pe ka": "KPK", "dua, kali tiga, kali lima, kali tujuh": "2 × 3 × 5 × 7",
         "kilogram per sentimeter persegi": "kgf/cm²"}
# kata sebelum bilangan yang menandai tahun → ditulis tanpa titik ribuan (2026, bukan 2.026)
PENANDA_TAHUN = {"tahun", "januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus",
                 "september", "oktober", "november", "desember"}


def angka_kata(kata):
    """Urai frasa bilangan Indonesia dari awal daftar kata → (nilai, desimal, jumlah_kata) atau None."""
    total, grup, unit, i, desimal = 0, 0, 0, 0, None
    while i < len(kata):
        w = kata[i].lower()
        if w in ("nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"):
            if unit:
                break
            unit = SATUAN[w]
        elif w == "sepuluh":
            grup += 10
        elif w == "sebelas":
            grup += 11
        elif w == "seratus":
            grup += 100
        elif w == "seribu":
            total += 1000
        elif w == "belas" and unit:
            grup, unit = grup + unit + 10, 0
        elif w == "puluh" and unit:
            grup, unit = grup + unit * 10, 0
        elif w == "ratus" and unit:
            grup, unit = grup + unit * 100, 0
        elif w == "ribu" and (grup or unit):
            total, grup, unit = total + (grup + unit) * 1000, 0, 0
        elif w == "koma" and i and i + 1 < len(kata) and kata[i + 1].lower() in SATUAN:
            desimal = SATUAN[kata[i + 1].lower()]
            i += 2
            break
        else:
            break
        i += 1
    if i == 0:
        return None
    return total + grup + unit, desimal, i


def format_angka(nilai, desimal, tahun):
    if desimal is not None:
        return f"{nilai},{desimal}"
    if tahun or nilai < 1000:
        return str(nilai)
    return f"{nilai:,}".replace(",", ".")


def layar(teks):
    """Teks VO → teks subtitle. Bilangan dalam satu rantai (dipisah koma atau 'kali') diperlakukan
    sama: jika ada yang ≥ 10, desimal, persen, atau rantai ≥ 3 bilangan → semua jadi digit, 'kali' → ×."""
    for asal, jadi in FRASA.items():
        teks = teks.replace(asal, jadi)
    token = re.findall(r"\w+(?:-\w+)*|[^\w\s]", teks)
    item, i = [], 0
    while i < len(token):
        hasil = angka_kata(token[i:])
        if hasil:
            nilai, desimal, n = hasil
            berikut = token[i + n].lower() if i + n < len(token) else ""
            sebelum = token[i - 1].lower() if i else ""
            d = format_angka(nilai, desimal, tahun=(sebelum in PENANDA_TAHUN and 1000 <= nilai <= 2100))
            besar = nilai >= 10 or desimal is not None
            if berikut == "persen":
                d, besar, n = d + "%", True, n + 1
            item.append(["n", " ".join(token[i:i + n]), d, besar])
            i += n
        else:
            item.append(["t", GANTI.get(token[i], token[i])])
            i += 1
    j = 0
    while j < len(item):
        if item[j][0] != "n":
            j += 1
            continue
        rantai, k = [j], j
        while (k + 2 < len(item) and item[k + 1][0] == "t" and item[k + 1][1] in (",", "kali")
               and item[k + 2][0] == "n"):
            k += 2
            rantai.append(k)
        ubah = any(item[r][3] for r in rantai) or len(rantai) >= 3
        for r in rantai:
            item[r] = ["t", item[r][2] if ubah else item[r][1]]
        if ubah:
            for r in rantai[:-1]:
                if item[r + 1][1] == "kali":
                    item[r + 1] = ["t", "×"]
        j = k + 1
    s = " ".join(x[1] for x in item)
    return re.sub(r"\s+([,.:?!])", r"\1", s)


def pecah(teks):
    """Pecah kalimat panjang per koma/titik dua menjadi potongan ≤ MAKS karakter."""
    if len(teks) <= MAKS:
        return [teks]
    bagian = re.split(r"(?<=[,:])\s+", teks)
    hasil, buf = [], ""
    for b in bagian:
        if buf and len(buf) + 1 + len(b) > MAKS:
            hasil.append(buf)
            buf = b
        else:
            buf = f"{buf} {b}".strip()
    hasil.append(buf)
    akhir = []
    for h in hasil:  # potongan masih terlalu panjang → pecah per kata
        while len(h) > MAKS:
            cut = h.rfind(" ", 0, MAKS)
            akhir.append(h[:cut])
            h = h[cut + 1:]
        akhir.append(h)
    return akhir


def dua_baris(s):
    if len(s) <= 42:
        return s
    tengah = len(s) // 2
    kiri, kanan = s.rfind(" ", 0, tengah + 1), s.find(" ", tengah)
    cut = kiri if kanan < 0 or (kiri >= 0 and tengah - kiri <= kanan - tengah) else kanan
    return s[:cut] + "\n" + s[cut + 1:]


def jam(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def durasi(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))


def main():
    ep, scenes, keluar = sys.argv[1], sys.argv[2].split(), sys.argv[3]
    res = sys.argv[4] if len(sys.argv) > 4 else "1080p60"
    naskah = baca_naskah(jalur.naskah(ep))
    cues = json.loads(jalur.cues(ep).read_text())
    baris, offset, no = [], 0.0, 1
    for sc in scenes:
        kode = sc if (sc in naskah or sc in cues) else re.match(r"S\d+", sc).group()
        mp4 = jalur.media(ep, res) / f"{sc}.mp4"
        dur = durasi(mp4) if mp4.exists() else cues.get(kode, {}).get("total", 0.0)
        if kode in cues and "susunan" in cues[kode]:  # komposit (Shorts): rakit dari blok sumber
            naskah[kode] = [k for blok, a, z in cues[kode]["susunan"] for k in naskah[blok][a - 1:z]]
        if kode in naskah and kode in cues:
            kal, mulai, total = naskah[kode], cues[kode]["kalimat"], cues[kode]["total"]
            if "jeda" in cues[kode]:  # jeda yang benar-benar disisipkan jeda_vo.py
                kal = [[k[0], j] for k, j in zip(kal, cues[kode]["jeda"])]
            for j, (teks, jeda) in enumerate(kal):
                a = mulai[j]
                b = (mulai[j + 1] if j + 1 < len(kal) else total) - jeda
                potong = pecah(layar(teks))
                pjg = sum(len(p) for p in potong)
                t = a
                for p in potong:
                    t2 = t + (b - a) * len(p) / pjg
                    baris.append(f"{no}\n{jam(offset + t)} --> {jam(offset + t2 - 0.05)}\n{dua_baris(p)}\n")
                    no += 1
                    t = t2
        offset += dur
    Path(keluar).write_text("\n".join(baris), encoding="utf-8")
    print(f"{keluar}: {no - 1} subtitle, durasi {offset:.1f} dtk")


if __name__ == "__main__":
    main()
