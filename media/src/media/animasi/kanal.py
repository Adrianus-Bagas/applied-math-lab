"""Scene kanal Matematika untuk Indonesia (asal: mui/base.py). API sama dengan mui lama:

    from mui import *          # atau: from media.animasi.kanal import *

    class DbdVO(SceneVO):
        EPISODE = "dbd"        # audio vo/dbd/S<n>.wav, timing episodes/dbd/cues.json (media jeda)
        # CUES = {...}         # opsional: isi manual seperti gempa.py

    class S1Hook(DbdVO):
        KODE = "S1"
        def construct(self):
            self.mulai()
            self.ke(1)
            self.main(Write(...), rt=1.2)
            self.selesai()

Bedanya dengan mui lama: waktu dihitung di play() (mui lama hanya di main()), jadi self.play()/self.wait()
langsung juga ikut terhitung. Suara mati: MEDIA_SUARA=0 (MUI_SUARA=0 tetap berlaku).
"""

import json
import subprocess

from manim import *

from .. import jalur as _jalur
from .adegan import *
from .tata import *


def proyek():
    return _jalur.proyek("kanal")


def judul(teks, size=34):
    """Judul scene di tepi atas, dipersempit bila terlalu lebar."""
    t = Text(teks, font_size=size, color=TXT)
    if t.width > config.frame_width * 0.9:
        t.scale_to_fit_width(config.frame_width * 0.9)
    return t.to_edge(UP, buff=0.5)


class SceneVO(AdeganVO, Scene):
    """Animasi mengikuti VO: self.ke(i) menunggu kalimat ke-i, tidak pernah mendahului suara.

    Subclass mengisi EPISODE (nama folder di episodes/ & vo/) dan CUES; scene mengisi KODE ("S1", ...).
    WHOOSH: efek suara whoosh di setiap ganti().
    """

    EPISODE = ""
    CUES = {}  # noqa: RUF012
    KODE = "S1"
    WHOOSH = True

    def label(self):
        return self.KODE

    def cues(self):
        """CUES di kelas (gaya T4), atau cues.json hasil media jeda."""
        if self.CUES:
            return self.CUES[self.KODE]
        data = json.loads(proyek().cues(self.EPISODE).read_text())[self.KODE]
        return data["kalimat"], data["total"]

    def mulai(self):
        kal, total = self.cues()
        self.pasang_vo(kal, total, proyek().vo(self.EPISODE) / f"{self.KODE}.wav")

    def main(self, *anims, rt=1.0, **kw):
        self.play(*anims, run_time=rt, **kw)  # waktu + cek_layar di play()

    def efek(self, nama, gain=-10):
        """Efek suara pendek dari sfx/. Dilewati bila suara mati atau berkas tidak ada."""
        p = proyek().sfx(nama)
        if PAKAI_SUARA and p.exists():
            self.add_sound(str(p), gain=gain)

    def ganti(self, keluar, *masuk, rt_keluar=0.4, rt=1.0, suara=None):
        """Transisi tanpa tabrakan: objek lama hilang dulu, baru objek baru muncul."""
        if self.WHOOSH if suara is None else suara:
            self.efek("whoosh", gain=-16)
        self.main(FadeOut(keluar), rt=rt_keluar)
        self.main(*masuk, rt=rt)

    def selesai(self):
        self.tunggu_sampai(self.total, "akhir")


class SceneDiam(SceneVO):
    """Scene tanpa narasi (mis. daftar pustaka). Audio hening dibuat otomatis agar penggabungan tetap jalan
    (setiap scene harus punya trek audio)."""

    DURASI = 10.0

    def cues(self):
        return [0.0], self.DURASI

    def mulai(self):
        wav = proyek().vo(self.EPISODE) / f"{self.KODE}.wav"
        if PAKAI_SUARA and not wav.exists():
            wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-f",
                    "lavfi",
                    "-i",
                    "anullsrc=r=44100:cl=mono",
                    "-t",
                    str(self.DURASI),
                    str(wav),
                ],
                check=True,
            )
        super().mulai()
