"""CLI toolkit media. Semua perintah: media <perintah> <kanal|belajar> <id> [opsi].

    media vo     kanal cabai [S1 S3] [--cek]    rekam VO lewat ElevenLabs (scene yang belum ada / yang disebut)
    media jeda   belajar mg03_proyeksi [S1]     audio berjeda + cues.json
    media cek    kanal cabai [S3] [--layar]     timing tanpa Manim; --layar = Manim --dry_run (extra [render])
    media srt    kanal cabai "S1Hook S2Rantai" keluaran/cabai/cabai.srt [--res 1080p60]
    media naskah kanal cabai weton              JSON per scene: hash, karakter, keadaan VO (dibaca otomasi/)
    media gabung kanal cabai BERKAS             gabungkan vo/<id>/cues.json ke BERKAS, scene lain tetap
    media tex    P1-M1 [Mg03-M1 ...]            cek mutu modul Belajar: kompilasi, log, nomor teorema, struktur

Opsi umum --akar DIR: akar proyek selain bawaan (<repo>/kanal, <repo>/belajar), mis. repo lama saat uji.
Kode keluar: 0 OK, 1 ada masalah/galat.
"""

from __future__ import annotations

import argparse
import json
import sys

from . import jalur, keadaan, srt
from .cek import timing
from .jalur import GalatMedia


def _parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="media", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="perintah", required=True)

    def dasar(nama: str, bantuan: str) -> argparse.ArgumentParser:
        s = sub.add_parser(nama, help=bantuan)
        s.add_argument("proyek", choices=sorted(jalur.PROFIL))
        s.add_argument("id", help="nama episode (kanal) atau video (belajar)")
        s.add_argument("--akar", help="akar proyek (bawaan: <repo>/<proyek>)")
        return s

    s = dasar("vo", "rekam VO lewat ElevenLabs")
    s.add_argument("scene", nargs="*", help="mis. S1 S5 (kosong = semua yang belum direkam)")
    s.add_argument("--cek", action="store_true", help="hitung karakter (+ sisa kredit), tanpa merekam")

    s = dasar("jeda", "sisipkan jeda + tulis cues.json")
    s.add_argument("scene", nargs="*", help="mis. S1 S5 (kosong = semua yang sudah direkam)")
    s.add_argument("--db", type=float, default=-35, help="ambang hening dB (bawaan -35)")
    s.add_argument("--d", type=float, default=0.08, help="durasi hening minimum, detik (bawaan 0.08)")
    s.add_argument("--paksa", action="store_true", help="tetap sisipkan jeda walau bicara mengalir tanpa hening")
    s.add_argument("--whisper", metavar="MODEL", help="take manual tanpa kata.json: timestamp dari Whisper")

    s = dasar("cek", "cek timing (dan layar) tanpa render")
    s.add_argument("scene", nargs="*", help="nama kelas atau KODE (kosong = semua)")
    s.add_argument("--portrait", action="store_true", help="timing dengan PORTRAIT=True (cabang if PORTRAIT)")
    s.add_argument("--layar", action="store_true", help="juga Manim --dry_run untuk cek tata letak")
    s.add_argument("--batas-detik", type=float, default=300, help="batas waktu per scene untuk --layar (bawaan 300)")
    s.add_argument("--batas-memori-gb", type=float, default=2.0, help="batas memori Manim untuk --layar (bawaan 2)")

    s = dasar("srt", "subtitle dari naskah + cues")
    s.add_argument("scenes", help='urutan scene dipisah spasi, mis. "S1Hook S2Rantai S9Pustaka"')
    s.add_argument("keluar", help="berkas .srt keluaran")
    s.add_argument("--res", default="1080p60", help="folder resolusi render untuk durasi scene")

    s = sub.add_parser("naskah", help="JSON keadaan VO per scene")
    s.add_argument("proyek", choices=sorted(jalur.PROFIL))
    s.add_argument("id", nargs="+")
    s.add_argument("--akar", help="akar proyek (bawaan: <repo>/<proyek>)")

    s = dasar("gabung", "gabungkan vo/<id>/cues.json ke berkas lain")
    s.add_argument("berkas", help="cues.json tujuan; dibuat bila belum ada")

    s = sub.add_parser("tex", help="cek mutu modul Belajar sebelum push")
    s.add_argument("kode", nargs="+", help="KODE materi, mis. P1-M1 Mg03-M1")
    s.add_argument("--akar", help="akar proyek belajar (bawaan: <repo>/belajar)")
    return p


def jalankan(argv: list[str] | None = None) -> int:
    a = _parser().parse_args(argv)
    if a.perintah == "tex":
        from pathlib import Path

        from .cek import tex

        akar = Path(a.akar).resolve() if a.akar else None
        return 0 if all([tex.cek(k, akar) for k in a.kode]) else 1
    p = jalur.proyek(a.proyek, a.akar)
    if a.perintah == "naskah":
        print(json.dumps({i: keadaan.vo(p, jalur.sah(i)) for i in a.id}))
        return 0
    id_ = jalur.sah(a.id)
    if a.perintah == "gabung":
        print(f"cues digabung: {', '.join(keadaan.gabung(p, id_, a.berkas))}")
        return 0
    if a.perintah == "vo":
        from .vo import api

        api.jalankan(p, id_, a.scene, cek=a.cek)
        return 0
    if a.perintah == "jeda":
        from .vo import jeda

        jeda.jalankan(p, id_, a.scene, db=a.db, d=a.d, paksa=a.paksa, whisper=a.whisper)
        return 0
    if a.perintah == "cek":
        n = timing.laporan(id_, timing.cek(p, id_, a.scene, a.portrait))
        if a.layar:
            from .cek import layar

            print()
            n += layar.cek(p, id_, a.scene, a.batas_detik, a.batas_memori_gb)
        return 1 if n else 0
    if a.perintah == "srt":
        srt.buat(p, id_, a.scenes.split(), a.keluar, a.res)
        return 0
    raise AssertionError(a.perintah)  # pragma: no cover


def main(argv: list[str] | None = None) -> None:
    try:
        sys.exit(jalankan(argv))
    except GalatMedia as e:
        print(e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
