"""Rakit audio + cues Shorts dari potongan VO episode.

Pakai:
    uv run --project ../media python tools/gabung_shorts.py dbd S5Shorts SHbuka S5:6-17 SHtutup

Setiap bagian = blok naskah yang sudah diproses `media jeda` (vo/<ep>/<blok>.wav + episodes/<ep>/cues.json).
"S5:6-17" = kalimat 6 sampai 17 dari S5 (dipotong tepat di awal kalimat 6 dan awal kalimat 18,
jadi jeda setelah kalimat 17 ikut terbawa).
Keluaran: vo/<ep>/<nama>.wav dan cues[<nama>] = {kalimat, total, susunan}. "susunan" dipakai
`media srt` untuk menyusun teks subtitle Shorts.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from mui import jalur


def durasi(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))


def main():
    ep, nama, bagian = sys.argv[1], sys.argv[2], sys.argv[3:]
    path_cues = jalur.cues(ep)
    cues = json.loads(path_cues.read_text())
    masukan, filt, kalimat, susunan, jeda, t = [], [], [], [], [], 0.0
    for i, b in enumerate(bagian):
        m = re.fullmatch(r"(\w+?)(?::(\d+)-(\d+))?", b)
        blok, dari, sampai = m.group(1), m.group(2), m.group(3)
        wav = jalur.vo(ep) / f"{blok}.wav"
        c = cues[blok]
        mulai = c["kalimat"]
        if dari:
            dari, sampai = int(dari), int(sampai)
            a = mulai[dari - 1]
            z = mulai[sampai] if sampai < len(mulai) else durasi(wav)
            sel = range(dari - 1, sampai)
        else:
            a, z, sel = 0.0, durasi(wav), range(len(mulai))
        masukan += ["-i", str(wav)]
        filt.append(f"[{i}:a]atrim={a}:{z},asetpts=PTS-STARTPTS[b{i}]")
        kalimat += [round(t + mulai[j] - a, 2) for j in sel]
        jeda += [c.get("jeda", [None] * len(mulai))[j] for j in sel]
        susunan.append([blok, sel.start + 1, sel.stop])
        t += z - a
    filt.append("".join(f"[b{i}]" for i in range(len(bagian))) + f"concat=n={len(bagian)}:v=0:a=1[out]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *masukan, "-filter_complex", ";".join(filt),
                    "-map", "[out]", "-ac", "1", "-ar", "44100", str(jalur.vo(ep) / f"{nama}.wav")], check=True)
    cues[nama] = {"kalimat": kalimat, "total": round(t, 2), "susunan": susunan}
    if None not in jeda:
        cues[nama]["jeda"] = jeda
    path_cues.write_text(json.dumps(cues, indent=1))
    print(f"vo/{ep}/{nama}.wav: {t:.1f} dtk, {len(kalimat)} kalimat")
    for k in kalimat:
        print(f"  {k:6.2f}")


if __name__ == "__main__":
    main()
