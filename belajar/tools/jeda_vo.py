"""Sisipkan jeda di akhir kalimat VO (kecepatan bicara tidak diubah) dan catat waktu mulai tiap kalimat.
Port dari mui-anim (T05b), tanpa Whisper: timestamp kata wajib dari vo_api.py (mentah/S<n>.kata.json).

Pakai:
    python3 tools/jeda_vo.py mg03_proyeksi          # semua scene yang sudah direkam
    python3 tools/jeda_vo.py mg03_proyeksi S1 S3    # scene tertentu saja
    python3 tools/jeda_vo.py mg03_proyeksi --db -30 # ambang hening lebih longgar

Masukan:
    video/<vid>/naskah.txt   blok "## S1" berisi naskah VO. Penanda [+1.0] setelah kalimat
                             = jeda khusus (detik). Tanpa penanda: 0,3 dtk; kalimat tanya 0,6 dtk;
                             kalimat terakhir (ekor) 1,0 dtk.
    vo/<vid>/mentah/S1.mp3 + S1.kata.json   take ElevenLabs + timestamp per kata (vo_api.py).
Keluaran:
    vo/<vid>/S1.wav …        audio berjeda (Drive)
    video/<vid>/cues.json    waktu mulai tiap kalimat; dibaca SceneBMT (mode VO) dan tools/cek_timing.py
                             (BMT_CUES=vo -> vo/<vid>/cues.json, dipakai runner VPS)

Batas kalimat: kata naskah dicocokkan dengan kata bertimestamp (difflib), lalu potongan diletakkan di tengah
hening (silencedetect) di sela kalimat. Hanya pustaka standar + ffmpeg.
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jalur  # noqa: E402

HEAD, BAWAAN, TANYA, EKOR = 0.3, 0.3, 0.6, 1.0
SR = 44100
POLA = re.compile(r"([^.?!\[\]]+[.?!])\s*(?:\[\+(\d+(?:[.,]\d+)?)\])?")


def baca_naskah(path):
    blok, kode = {}, None
    for baris in Path(path).read_text(encoding="utf-8").splitlines():
        baris = baris.strip()
        if baris.startswith("## "):
            kode = baris[3:].split()[0]
            blok[kode] = ""
        elif kode and baris and not baris.startswith("#"):
            blok[kode] += " " + baris
    hasil = {}
    for kode, teks in blok.items():
        kal = []
        for kalimat, khusus in POLA.findall(teks):
            kalimat = kalimat.strip()
            if khusus:
                jeda = float(khusus.replace(",", "."))
            else:
                jeda = TANYA if kalimat.endswith("?") else BAWAAN
            kal.append([kalimat, jeda])
        if kal and not re.search(r"\[\+[\d.,]+\]\s*$", teks.strip()):
            kal[-1][1] = EKOR
        hasil[kode] = kal
    return hasil


def durasi(src):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)])
    return float(out)


def cari_hening(src, db, d):
    log = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af",
         f"silencedetect=noise={db}dB:d={d}", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    mulai = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    akhir = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return list(zip(mulai, akhir))


def norm(w):
    w = re.sub(r"[^\w]", "", w.lower())
    return "er" if w == "r" else w


def kata_api(src):
    """Timestamp per kata dari vo_api.py (mentah/<S>.kata.json)."""
    cache = src.with_suffix(".kata.json")
    if not cache.exists():
        sys.exit(f"{cache.name} tidak ada: rekam scene ini lewat tools/vo_api.py (timestamp dari ElevenLabs)")
    return json.loads(cache.read_text())


def batas_kalimat(kal, kata):
    """Cocokkan kata naskah dengan kata Whisper → (akhir kalimat i−1, awal kalimat i) per batas."""
    naskah, awal_kal = [], []
    for teks, _ in kal:
        awal_kal.append(len(naskah))
        naskah += [norm(w) for w in teks.split() if norm(w)]
    dengar = [norm(w) for w, _, _ in kata]
    peta = {}
    for blok in difflib.SequenceMatcher(None, naskah, dengar, autojunk=False).get_matching_blocks():
        for k in range(blok.size):
            peta[blok.a + k] = blok.b + k

    def cari(i, arah):  # kata naskah terdekat yang cocok
        while 0 <= i < len(naskah) and i not in peta:
            i += arah
        return peta.get(i)

    hasil = []
    for i in awal_kal[1:]:
        j_awal, j_akhir = cari(i, +1), cari(i - 1, -1)
        if j_awal is None or j_akhir is None:
            hasil.append(None)
        else:
            hasil.append((kata[j_akhir][2], kata[j_awal][1]))
    return hasil


def proses(ep, kode, kal, db, d, paksa=False):
    mentah = sorted(p for p in jalur.mentah(ep).glob(f"{kode}.*") if not p.name.endswith(".json"))
    if not mentah:
        sys.exit(f"{kode}: berkas vo/{ep}/mentah/{kode}.mp3 tidak ada")
    src = mentah[0]
    dur = durasi(src)
    n = len(kal)
    hening = [(a, b) for a, b in cari_hening(src, db, d) if a > 0.05 and b < dur - 0.05]
    kal = [list(k) for k in kal]
    batas = batas_kalimat(kal, kata_api(src))
    potong, catatan = [0.0], []
    for i, bt in enumerate(batas, start=2):
        if bt is None:
            sys.exit(f"{kode}: batas kalimat {i} tidak ditemukan — cek apakah take sesuai naskah")
        akhir, awal = bt
        # hening yang beririsan dengan sela antar-kata (toleransi 0,15 dtk) → potong di tengahnya
        cocok = [(a, b) for a, b in hening if a < awal + 0.15 and b > akhir - 0.15]
        if not cocok:  # coba ambang lebih longgar & hening sangat pendek di sela kata itu saja
            longgar = cari_hening(src, db + 8, 0.03)
            cocok = [(a, b) for a, b in longgar if a < awal + 0.15 and b > akhir - 0.15]
        if not cocok:  # timestamp bisa meleset ±0,3 dtk pada bicara cepat → toleransi lebih lebar
            cocok = [(a, b) for a, b in hening if a < awal + 0.4 and b > akhir - 0.4 and b - a >= 0.15]
        if cocok:
            a, b = max(cocok, key=lambda h: h[1] - h[0])
            potong.append((a + b) / 2)
        else:
            potong.append((akhir + awal) / 2)
            catatan.append(i)
            if not paksa:
                kal[i - 2] = [kal[i - 2][0], 0.0]  # bicara mengalir: jangan sisipkan jeda (mencegah tersendat)
    potong.append(dur)
    if any(b <= a for a, b in zip(potong, potong[1:])):
        sys.exit(f"{kode}: urutan potong tidak valid {potong} — cek take")

    filt = [f"anullsrc=r={SR}:cl=mono,atrim=0:{HEAD}[h]"]
    label, t, mulai = ["[h]"], HEAD, []
    for i, (a, b) in enumerate(zip(potong[:-1], potong[1:])):
        mulai.append(round(t, 2))
        filt.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS[s{i}]")
        label.append(f"[s{i}]")
        t += b - a
        if kal[i][1] > 0:
            filt.append(f"anullsrc=r={SR}:cl=mono,atrim=0:{kal[i][1]}[p{i}]")
            label.append(f"[p{i}]")
            t += kal[i][1]
    filt.append("".join(label) + f"concat=n={len(label)}:v=0:a=1[out]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-filter_complex", ";".join(filt),
                    "-map", "[out]", "-ac", "1", "-ar", str(SR), str(jalur.vo(ep) / f"{kode}.wav")], check=True)

    print(f"\n{kode}: {dur:.2f} → {t:.2f} dtk · {n} kalimat")
    for i, (teks, jeda) in enumerate(kal):
        print(f"  {i + 1:>2}  {mulai[i]:6.2f}  +{jeda:.1f}  {teks[:55]}")
    if catatan:
        print(f"  (kalimat {catatan}: bicara mengalir tanpa hening — dipotong di sela kata, jeda sebelumnya = 0)")
    return {"kalimat": mulai, "total": round(t, 2), "asli": round(dur, 2), "jeda": [j for _, j in kal]}


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("scene", nargs="*", help="mis. S1 S5 (kosong = semua)")
    p.add_argument("--db", type=float, default=-35, help="ambang hening dB (bawaan -35)")
    p.add_argument("--d", type=float, default=0.08, help="durasi hening minimum, detik (bawaan 0.08)")
    p.add_argument("--paksa", action="store_true", help="tetap sisipkan jeda naskah walau bicara mengalir tanpa hening")
    a = p.parse_args()
    vid = jalur.sah(a.video)

    naskah = baca_naskah(jalur.naskah(vid))
    target = a.scene or list(naskah)
    path_cues = jalur.cues(vid)
    cues = json.loads(path_cues.read_text()) if path_cues.exists() else {}
    for kode in target:
        ada = [p for p in jalur.mentah(vid).glob(f"{kode}.*") if not p.name.endswith(".json")]
        if not a.scene and not ada:
            print(f"\n{kode}: dilewati (belum ada vo/{vid}/mentah/{kode}.mp3)")
            continue
        cues[kode] = proses(vid, kode, naskah[kode], a.db, a.d, a.paksa)
    path_cues.parent.mkdir(parents=True, exist_ok=True)
    path_cues.write_text(json.dumps(cues, indent=1))
    print(f"\nTersimpan: {jalur.vo(vid)}/*.wav + {path_cues}")


if __name__ == "__main__":
    main()
