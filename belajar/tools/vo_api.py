"""Rekam VO lewat API ElevenLabs (T05b, port dari mui-anim T14). 1 take per scene.

Pakai:
    python3 tools/vo_api.py mg03_proyeksi           # scene yang belum punya vo/<vid>/mentah/<S>.mp3
    python3 tools/vo_api.py mg03_proyeksi S1 S3     # rekam ulang scene tertentu (menimpa)
    python3 tools/vo_api.py mg03_proyeksi --cek     # hitung karakter (+ sisa kredit bila ada kunci), tanpa merekam

Teks = blok "## S<n>" di video/<vid>/naskah.txt tanpa penanda [+x] (tag [warmly]/[serious] ikut dikirim).
Endpoint /with-timestamps -> waktu per karakter dari teks kita sendiri -> vo/<vid>/mentah/<S>.kata.json
-> jeda_vo.py memotong di sela kalimat (tanpa Whisper).

Suara & model sama dengan kanal MUI. Rahasia: ELEVENLABS_API_KEY di .env (VPS: /home/bmt/belajar-matematika-terapan/.env),
kunci khusus BMT: izin Text to Speech + User (baca), dengan batas kredit per kunci di dasbor ElevenLabs.
Hanya pustaka standar.
"""
import argparse
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jalur  # noqa: E402

API = "https://api.elevenlabs.io/v1"
SUARA = "2VE0JIz5RaSILHCaAfav"   # Bilqis (standar VO MUI, dipakai juga di BMT)
MODEL = "eleven_v4"
FORMAT = "mp3_44100_128"
BATAS_JALAN = 15000              # karakter maksimum per pemanggilan skrip (rem darurat)


def teks_scene(ep):
    if not jalur.naskah(ep).exists():
        sys.exit(f"{jalur.naskah(ep)} tidak ada")
    """{kode: teks} persis seperti yang dikirim ke ElevenLabs."""
    blok, kode = {}, None
    for baris in jalur.naskah(ep).read_text(encoding="utf-8").splitlines():
        b = baris.strip()
        if b.startswith("## "):
            kode = b[3:].split()[0]
            blok[kode] = []
        elif kode and b and not b.startswith("#"):
            blok[kode].append(b)
    return {k: re.sub(r"\s+", " ", re.sub(r"\[\+[\d.,]+\]", " ", " ".join(v))).strip()
            for k, v in blok.items()}


def panggil(path, data=None):
    kunci = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("ELEVENLABS_API_KEY tidak ada di .env")
    req = urllib.request.Request(API + path, headers={"xi-api-key": kunci, "Content-Type": "application/json"},
                                 data=json.dumps(data).encode() if data is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code} {path}: {e.read().decode(errors='replace')[:300]}") from None


def sisa_kredit():
    try:
        s = panggil("/user/subscription")
        return s["character_limit"] - s["character_count"]
    except RuntimeError as e:  # kunci tanpa izin User → andalkan batas kredit kunci
        print(f"(sisa kredit tidak terbaca: {e})")
        return None


def kata_dari_alignment(al):
    """Waktu per karakter → [[kata, mulai, akhir], ...] (dipisah spasi)."""
    kata, buf, t0, t1 = [], "", None, None
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if c.isspace():
            if buf:
                kata.append([buf, round(t0, 3), round(t1, 3)])
            buf, t0 = "", None
            continue
        if not buf:
            t0 = a
        buf += c
        t1 = b
    if buf:
        kata.append([buf, round(t0, 3), round(t1, 3)])
    return kata


def rekam(ep, kode, teks):
    r = panggil(f"/text-to-speech/{SUARA}/with-timestamps?output_format={FORMAT}",
                {"text": teks, "model_id": MODEL})
    al = r.get("alignment") or r.get("normalized_alignment")
    if not al:
        raise RuntimeError(f"{kode}: respons tanpa alignment (model {MODEL} tidak mendukung timestamp?)")
    d = jalur.mentah(ep)
    d.mkdir(parents=True, exist_ok=True)
    mp3 = d / f"{kode}.mp3"
    mp3.write_bytes(base64.b64decode(r["audio_base64"]))
    # cache ditulis SETELAH mp3 → jeda_vo.py menganggapnya segar (mtime cache ≥ mtime audio)
    (d / f"{kode}.kata.json").write_text(json.dumps(kata_dari_alignment(al), ensure_ascii=False))
    return mp3


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("scene", nargs="*", help="mis. S1 S5 (kosong = semua scene yang belum direkam)")
    p.add_argument("--cek", action="store_true", help="hitung karakter (+ sisa kredit), tanpa merekam")
    a = p.parse_args()

    semua = teks_scene(jalur.sah(a.video))
    if a.scene:
        salah = [s for s in a.scene if s not in semua]
        if salah:
            sys.exit(f"scene tidak ada di naskah: {salah}")
        target = a.scene
    else:
        target = [k for k in semua if not (jalur.mentah(jalur.sah(a.video)) / f"{k}.mp3").exists()]
    if not target:
        print("Semua scene sudah punya take. Rekam ulang: sebut scene-nya.")
        return
    perlu = sum(len(semua[k]) for k in target)
    print(f"{jalur.sah(a.video)}: {', '.join(target)} · {perlu} karakter (≈ kredit)")
    if a.cek:  # tanpa merekam; sisa kredit dibaca bila kunci ada (endpoint baca, tidak memakai kredit)
        if os.environ.get("ELEVENLABS_API_KEY"):
            print(f"Sisa kredit: {sisa_kredit()}")
        return
    if perlu > BATAS_JALAN:
        sys.exit(f"DITOLAK: {perlu} > batas {BATAS_JALAN} karakter per jalan")
    sisa = sisa_kredit()
    if sisa is not None:
        print(f"Sisa kredit: {sisa}")
        if perlu > sisa:
            sys.exit(f"DITOLAK: kredit kurang ({perlu} > {sisa})")
    for k in target:
        mp3 = rekam(jalur.sah(a.video), k, semua[k])
        print(f"  {k}: {mp3.stat().st_size // 1024} KB")
    if sisa is not None:
        print(f"Sisa kredit setelah rekam: {sisa_kredit()}")


if __name__ == "__main__":
    main()
