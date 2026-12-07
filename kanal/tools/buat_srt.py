"""
Buat subtitle .srt dari voice-over — Matematika untuk Indonesia (T3 Langkah 3a)

Pemakaian:
    uv run python buat_srt.py audio/uji/suara-A.mp3
    uv run python buat_srt.py audio/uji/suara-A.mp3 --model medium   # lebih akurat, lebih lambat
    uv run python buat_srt.py audio/uji/suara-A.mp3 --gpu            # uji GPU (opsional)

Hasil: file .srt di samping audio. Teks tetap dikoreksi manual terhadap naskah VO.
"""
import argparse
from pathlib import Path

import av
import numpy as np
from faster_whisper import WhisperModel

MAKS_KARAKTER = 42  # batas umum satu baris subtitle agar nyaman dibaca


def format_waktu(detik: float) -> str:
    ms = int(round(detik * 1000))
    j, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    d, ms = divmod(ms, 1000)
    return f"{j:02}:{m:02}:{d:02},{ms:03}"


def baca_audio(path: str, rate: int = 16000) -> np.ndarray:
    """Decode audio ke mono float32 16 kHz (format input Whisper).
    Ditulis sendiri agar tidak bergantung pada argumen PyAV yang berubah antarversi."""
    resampler = av.AudioResampler(format="s16", layout="mono", rate=rate)
    potongan = []
    with av.open(path) as container:
        for frame in container.decode(audio=0):
            for f in resampler.resample(frame):
                potongan.append(f.to_ndarray().reshape(-1))
        for f in resampler.resample(None):  # sisa sampel di buffer
            potongan.append(f.to_ndarray().reshape(-1))
    return np.concatenate(potongan).astype(np.float32) / 32768.0


def pecah_per_baris(kata_list):
    """Kelompokkan kata (dengan timestamp) menjadi potongan <= MAKS_KARAKTER."""
    potongan, sekarang = [], []
    for w in kata_list:
        calon = "".join(x.word for x in sekarang + [w]).strip()
        if sekarang and len(calon) > MAKS_KARAKTER:
            potongan.append(sekarang)
            sekarang = [w]
        else:
            sekarang.append(w)
        # akhiri potongan di tanda baca kalimat
        if w.word.strip().endswith((".", "?", "!")):
            potongan.append(sekarang)
            sekarang = []
    if sekarang:
        potongan.append(sekarang)
    return potongan


def main():
    p = argparse.ArgumentParser()
    p.add_argument("audio")
    p.add_argument("--model", default="small", help="small (default) atau medium")
    p.add_argument("--gpu", action="store_true",
                   help="pakai GPU (float32; MX130 tidak mendukung float16/int8)")
    a = p.parse_args()

    device, compute = ("cuda", "float32") if a.gpu else ("cpu", "int8")
    model = WhisperModel(a.model, device=device, compute_type=compute)
    segmen, info = model.transcribe(baca_audio(a.audio), language="id", word_timestamps=True, vad_filter=True)

    blok = []
    for s in segmen:
        for grup in pecah_per_baris(s.words):
            teks = "".join(w.word for w in grup).strip()
            blok.append((grup[0].start, grup[-1].end, teks))

    keluaran = Path(a.audio).with_suffix(".srt")
    with open(keluaran, "w", encoding="utf-8") as f:
        for i, (mulai, selesai, teks) in enumerate(blok, 1):
            f.write(f"{i}\n{format_waktu(mulai)} --> {format_waktu(selesai)}\n{teks}\n\n")
    print(f"Selesai: {keluaran} ({len(blok)} baris, durasi audio {info.duration:.1f} dtk)")


if __name__ == "__main__":
    main()
