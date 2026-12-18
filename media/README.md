# media — toolkit animasi + VO bersama

Satu toolkit untuk kanal Matematika untuk Indonesia (`kanal/`, asal mui-anim) dan video Belajar
(`belajar/`, asal belajar-matematika-terapan). Keputusan: LAB-ADR-016 §1. Proyek uv sendiri di luar
workspace Lab: Manim, LaTeX, dan ffmpeg tidak masuk `uv.lock` Lab, dan mypy strict Lab tidak dipaksakan.

## Isi

| Modul                                                                     | Butuh Manim              | Asal                                               |
| ------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------- |
| `media.jalur` — profil `kanal` / `belajar`, lokasi berkas                 | tidak                    | `mui/jalur.py`, `tools/jalur.py` BMT               |
| `media.naskah` — parser `## S<n>` + `[+x]` (satu sumber)                  | tidak                    | `jeda_vo.baca_naskah`, `vo_api.teks_scene`         |
| `media.waktu` — rekurensi max-plus `t ← max(t, c_i)`, konstanta `RT_*`    | tidak                    | baru (dipakai animasi + cek)                       |
| `media.vo.api` — rekam ElevenLabs `/with-timestamps`                      | tidak                    | `tools/vo_api.py`                                  |
| `media.vo.jeda` — jeda antar-kalimat + `cues.json`                        | tidak (Whisper opsional) | `tools/jeda_vo.py`                                 |
| `media.cek.timing` — cek waktu animasi vs VO lewat AST                    | tidak                    | `tools/cek_timing.py` (dua versi disatukan)        |
| `media.srt` — subtitle dari naskah + cues                                 | tidak                    | `tools/srt_naskah.py` mui                          |
| `media.cek.layar` — Manim `--dry_run`, kumpulkan PERINGATAN               | ya                       | `cek_timing --layar` mui, `tools/cek_layar.py` BMT |
| `media.animasi.kanal` — `SceneVO`, `SceneDiam`, komponen, ikon, ekonomi   | ya                       | `mui/`                                             |
| `media.animasi.belajar` — `SceneBMT`, `SceneBMT3D`, pita judul/keterangan | ya                       | `video/bmt_anim`                                   |
| `mui`, `bmt_anim` — shim nama lama                                        | ya                       | —                                                  |

Satu inti untuk kedua gaya scene: `media.animasi.adegan.AdeganVO` (hitung waktu di `play()`, `ke()`,
`cek_layar()`); `media.cek.timing` mensimulasikan aturan yang sama tanpa Manim.

## Pakai

```bash
uv sync --project media                 # inti saja (tes, cek timing, vo, jeda, srt)
uv sync --project media --extra render  # VPS: + Manim untuk render dan cek layar
uv run --project media media cek kanal cabai --layar
uv run --project media media vo belajar mg03_proyeksi S2 --cek
uv run --project media media jeda belajar mg03_proyeksi S2
uv run --project media media naskah kanal cabai          # JSON keadaan VO per scene, dibaca otomasi/
uv run --project media media srt kanal cabai "S1Hook S2Pasokan" kanal/keluaran/cabai/cabai.srt
```

Env: `MEDIA_REPO` (akar repo), `MEDIA_AKAR` (akar proyek), `MEDIA_SUARA=0` (audio mati), `MEDIA_CUES=vo`
(cues ke `vo/<id>/`, untuk runner VPS). Nama lama `MUI_SUARA`, `BMT_SUARA`, `MUI_CUES`, `BMT_CUES` tetap
berlaku.

## Perubahan perilaku dibanding versi lama

- **Waktu scene kanal dihitung di `play()`**, bukan hanya di `main()`. `self.play()`/`self.wait()` langsung
  di episode kanal kini ikut terhitung (dulu tidak, sehingga `ke()` berikutnya menunggu terlalu lama).
  Di semua episode yang ada, panggilan itu hanya muncul setelah `selesai()`, jadi hasilnya sama.
- **Ambang tunggu = 1 frame** (`1/frame_rate`) untuk kedua gaya; mui lama memakai 1/60 dtk.
- **`cek_layar` kanal** memakai filter objek terlihat dari BMT (objek transparan tidak diperiksa); cek
  tabrakan teks hanya untuk belajar (`CEK_TABRAKAN = True`), opsional untuk scene kanal baru.
- **`Tex`/`MathTex` berwarna `TXT` hanya untuk belajar**; kanal tetap bawaan Manim (render lama tidak berubah).
- **Cek timing** kini juga mengecek scene dengan `CUES` manual (gempa), melewati kelas dengan `cues()`
  sendiri (Shorts komposit) dan `SceneDiam`, dan melaporkan scene tanpa `selesai()`/`tutup()`.

## Verifikasi U04

- `just test-media` (tes tanpa Manim; tes ber-`ffmpeg` dilewati bila ffmpeg tidak ada).
- Regresi pada data nyata (14 Des 2026): `cek timing` lama vs baru pada 9 episode kanal (16:9 dan 9:16)
  - `mg03_proyeksi` identik; `.srt` lama vs baru pada 9 episode identik byte per byte.
- U05 (16 Des 2026): gambar akhir 10 scene (dari 9 episode, 480p), logo, dan satu postingan identik
  piksel dengan `kanal/mui/` lama; `.srt` cabai dan snow identik.

## Belum di sini

Render/gabung/loudnorm (`produksi.sh`, `video.sh`), arsip Drive, jadwal → `otomasi/` (U07–U08). Alat khusus
kanal (`postingan.py`, `identitas.py`, `gabung_shorts.py`, `cek_latar.py`) tetap di `kanal/tools/`.

`kanal/` memakai toolkit ini sejak U05: `kanal/mui/` dihapus dan `from mui import *` mengarah ke shim di sini.
`belajar/` juga sejak U08c: `belajar/video/bmt_anim/` dihapus dan `from bmt_anim import *` mengarah ke shim di sini; `cek_tex.py` BMT menjadi `media tex <KODE>`. `.gitignore` di `kanal/` dan `belajar/` memakai pola berakar
(`/media/`, bukan `media/`) supaya folder ini tidak ikut terabaikan.
