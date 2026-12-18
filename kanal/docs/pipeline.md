# Alur episode: naskah sampai tayang

Runner, perintah, dan pemasangannya di VPS dijelaskan di [`otomasi/README.md`](../../otomasi/README.md). Dokumen ini hanya alur kerjanya.

1. **Unit.** Buat `unit/<id>.toml` dengan `tayang`, `posting`, dan `tenggat` bila sudah ada. Inilah satu-satunya jadwal; `mui jadwal` dan pengingat Senin 07.13 membacanya.
2. **Naskah.** `episodes/<ep>/naskah.txt` masuk `main` setelah disetujui Bagas.
3. **VO.** Telegram `mui vo <ep> S1` untuk menguji suara, lalu `mui vo <ep>` untuk sisanya. Hanya scene yang naskahnya belum direkam yang memakai kredit. Scene kurang pas: `mui vo <ep> S<n>`.
4. **Cues.** Runner mengirim `cues.json` ke branch `vps/hasil`. Claude memindahkannya ke `main` lalu menghapus branch itu. Draf dan final ditolak sebelum ini selesai.
5. **Animasi.** Claude menulis `<ep>.py` dan menjalankan `media cek kanal <ep>`, lalu PR `konten/*`.
6. **QA.** `mui draf <ep>`, atau `mui draf <ep> S<n>` setelah revisi.
7. **Final.** `mui final <ep>` berarti lolos QA. Render 23.07 WIB; tautan Drive datang paginya.
8. **Tayang.** Jadwalkan di YouTube Studio, lalu `mui tandai <ep> unggah`.

## Siapa yang mengubah apa

| Pihak                                             | Cara                                                              | Isi                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Claude (sesi cloud, atas nama Bagas)              | branch `konten/*` → PR → merge otomatis (LAB-ADR-016 §2)          | naskah, `<ep>.py`, `postingan.py`, `unit/`, `cues.json` dari `vps/hasil`  |
| VPS `mui`                                         | branch `vps/hasil`                                                | hanya `kanal/episodes/<ep>/cues.json`                                     |
| Bagas, atau Claude lewat PR yang ditinjau         | PR                                                                | `otomasi/`, `media/`, `kanal/tools/`, dan semua kode Lab                  |

## Catatan

- Take manual (web/MCP): taruh di `vo/<ep>/mentah/`, lalu `media jeda kanal <ep> --whisper small` di laptop (`uv sync --project media --extra whisper`).
- Episode tanpa `naskah.txt` tidak bisa dirender final di VPS, karena subtitle dibuat dari naskah.
- Efek suara `sfx/{kartu,pop,whoosh}.mp3` tidak di git (hasil ElevenLabs tidak boleh dibagikan lepas). Sumbernya `gdrive:MUI/sfx`; runner mengambilnya sendiri dan menolak render bila tidak lengkap.
