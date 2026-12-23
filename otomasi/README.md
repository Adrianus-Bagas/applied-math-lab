# otomasi

Runner VPS untuk Belajar dan Kanal (rancangan: U07, OTOMASI_V3). Perintahnya datang dari Telegram lewat Hermes. PDF dan email Belajar pindah ke sini di U08c (peralihan 8 Jan 2027); sampai itu email dikirim pipeline BMT lama. Rekam VO otomatis Belajar menyusul di U08d.

## Perintah

| Perintah                             | Guna                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------- |
| `status <id>` · `jadwal` · `antrean` | tahap episode, jadwal dari `unit/`, job dan jatah VO                      |
| `vo <id> [S<n>]`                     | rekam scene yang naskahnya berubah, atau satu scene; = naskah disetujui   |
| `draf <id> [Scene]`                  | cek timing + layar, klip mutu rendah ke Telegram                          |
| `final <id>`                         | antre render 23.07 WIB; = lolos QA                                        |
| `batal <id>`                         | keluarkan dari antrean                                                    |
| `tandai <id> naskah\|qa\|unggah`     | keputusan manusia                                                         |
| `nilai <id> <kode>`                  | nilai belajar                                                             |
| `lapor` · `catatan <id>`             | teks bebas, dibaca dari **stdin** supaya isinya tidak pernah diurai shell |
| `pdf <id>`                           | PDF draf materi Belajar ke Telegram dan Drive `draf/`                     |
| `kirim <id>` · `ujiemail <id>`       | email materi sekarang (dicatat terkirim) · email `[UJI]` (tidak dicatat)  |

`<id>` untuk episode boleh id unit (`a2-cabai`) atau nama foldernya (`cabai`). Video Belajar boleh namanya (`mg03_proyeksi`), id anaknya (`f1-mg03-m1-v1`), atau id/kode materinya bila materi itu punya satu video (`f1-mg03-m1`, `Mg03-M1`). Perintah berawalan `_` hanya untuk unit systemd.

Alat di laptop atau sesi Claude:

```bash
just build-konten
node otomasi/dist/main.js nilai p1-m1 'bbsxb-?' --catatan ~/mui-catatan   # tanpa push otomatis
node otomasi/dist/main.js impor <repo BMT>/umpan/lapor --catatan ~/mui-catatan
node otomasi/dist/main.js dek ~/dek p1-m1 --catatan ~/mui-catatan   # modul dibaca dari belajar/
node otomasi/dist/main.js impor-terkirim /home/bmt/log/terkirim.tsv          # sekali, saat peralihan U08c
MUI_RENDER=<skrip render lokal> node otomasi/dist/main.js surel p1-m1 --simpan /tmp/eml   # PDF + .eml, tanpa kirim
```

Kode di sampul PDF juga diterima: `mg03-m1` = `f1-mg03-m1`.

## Tahap

`rencana → naskah → vo → animasi → final → terbit`. Tahap dihitung dari bukti setiap kali ditanya (`src/stage.ts`), tidak disimpan. Yang disimpan hanya keputusan manusia, di `mui-catatan/keputusan/`. Bukti VO adalah hash naskah di `cues.json`, yang ditulis `media vo` dari teks yang benar-benar direkam.

## Antrean

Satu job = satu berkas di `siap/`, `malam/`, atau `jalan/`, dan berpindah dengan `rename`. Draf dan VO mendahului final. Job yang tertinggal di `jalan/` berarti prosesnya mati; job itu dilaporkan dan **tidak diulang**, karena rekaman VO yang diulang membayar dua kali. Pemakaian VO dicatat di `kredit.tsv` sebelum merekam, dengan jatah 60.000 karakter per periode (mulai tanggal 4) dan 15.000 per perintah.

## Render

Kode animasi di-merge tanpa ditinjau, jadi dijalankan user `mui-render` yang tidak memegang rahasia. Runner menyalin satu episode ke folder kerja, menulis argumen ke `tugas.txt`, lalu menyalakan satu service tanpa argumen yang menjalankan `vps/mui-render.sh`. Skrip itu memegang kunci `flock` bersama job berat worker selama satu scene saja.

| Variabel             | Bawaan                       |
| -------------------- | ---------------------------- |
| `MUI_CATATAN`        | `~/mui-catatan`              |
| `MUI_ANTREAN`        | `~/antrean-v3`               |
| `MUI_KERJA`          | `/srv/mui-render/kerja`      |
| `MUI_VENV`           | bawaan uv (`media/.venv`)    |
| `MUI_KUNCI`          | `/srv/lab-kunci/berat.lock`  |
| `MUI_REMOTE`         | `gdrive:MUI`                 |
| `MUI_REMOTE_BELAJAR` | `bmt-drive:BMT`              |
| `MUI_KELUARAN`       | `~/keluaran-belajar`         |
| `MUI_RENDER`         | `systemctl start mui-render` |

Rahasia (`TELEGRAM_*`, `ELEVENLABS_API_KEY`, `SMTP_*`) tidak diwariskan ke proses anak, kecuali key ElevenLabs ke `media vo`.

## Belajar: PDF dan email

Modul Belajar juga masuk ke `main` tanpa ditinjau, jadi LaTeX dijalankan `mui-render` dengan `latexmk -norc -no-shell-escape`, sama seperti render video. Satu `\input` ke `.env` akan mencetak token ke PDF yang lalu dikirim lewat email. Runner menyalin `belajar/latex` dan folder modul ke folder kerja, menulis `rujukan.tex` dari `[[rujukan]]` unit (dicetak hook di akhir `bmt.cls`), lalu mengambil PDF-nya. PDF yang tidak memuat bagian Rujukan ditolak.

| Kapan (WIB)                     | Unit systemd         | Isi                                                                           |
| ------------------------------- | -------------------- | ----------------------------------------------------------------------------- |
| Minggu, Rabu 19.00              | `mui-precek.timer`   | PDF kiriman besok + video di Drive; modul 10 hari ke depan yang belum ada     |
| Senin, Kamis 05.30, ulang 06.30 | `mui-kirim.timer`    | email kiriman hari ini yang belum ada di `terkirim.tsv`                       |
| tiap 30 menit                   | `mui-segarkan.timer` | modul yang berubah di `main` → PDF draf (lebih dari 4 sekaligus: hanya kabar) |

**Video Belajar** memakai `vo`, `draf`, dan `final` yang sama dengan kanal, dengan perbedaan berikut. Folder kerjanya salinan `belajar/` (baris pertama `tugas.txt` = `belajar`). VO disimpan di `<remote Belajar>/vo/<nama>/`, pola pipeline BMT lama, supaya take yang sudah dibayar tetap terbaca. Key-nya `ELEVENLABS_API_KEY_BELAJAR` dengan jatah sendiri di `kredit.tsv`. Final tanpa Shorts, thumbnail, atau efek suara: scene utama digabung, suara dinormalkan −14 LUFS, dan semua scene wajib bersuara. Hasilnya diunggah ke `<remote Belajar>/video/<nama>.mp4`, tempat email mengambil tautannya.

Kerja berat (LaTeX, email) selalu lewat antrean, karena folder kerja dipakai bersama render. Email terjadwal mendahului job lain. Isi email sama dengan `tools/kirim.py` lama (uji banding U08c: 16 dari 16 identik). SMTP dibaca dari `SMTP_USER`, `SMTP_PASS`, `EMAIL_KE`, `SMTP_HOST`, `SMTP_PORT`. Semua rahasia Belajar (SMTP, `ELEVENLABS_API_KEY_BELAJAR`) ditulis di `.env` yang sama dengan kanal (`kanal/.env` milik `mui`).

## Belajar otomatis (U08d)

**Modul belum ditulis pada hari kirim.** Pukul 05.30 runner mengirim email **"Ulang soal"**: paling banyak 6 soal L1–L3 yang nilai terakhirnya `x`/`s`, dari materi yang dikirim 21 hari terakhir, dengan kunci di bagian bawah, tanpa lampiran. `terkirim.tsv` mendapat penanda `<id>#ulang`, dan penanda itu juga dicatat bila tidak ada soal untuk diulang. Selama penanda itu ada, `segarkan` mengirim modulnya begitu masuk `main`, sampai 21.00; sesudahnya `mui kirim <id>`. Tanpa penanda, `segarkan` tidak pernah mengirim email. Uji: `mui ujiulang <id>` (tidak dicatat).

**Video Belajar** (materi belum terkirim, dikirim ≤ 21 hari lagi; kanal tidak tersentuh):

| Pemicu                                                                                      | Yang terjadi                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Naskah scene berubah atau baru                                                              | Job `vo … (otomatis)` per scene, kirim terdekat dulu. Maksimal 15 ribu karakter per jalan dan sisa jatah Belajar; sisanya ditunda (satu peringatan per naskah). Satu scene maksimal 2 rekaman otomatis per periode (kolom `cara` di `kredit.tsv`). Gagal → penanda di `<antrean>/vo-otomatis/`, tidak diulang sampai naskahnya berubah. |
| `.py` berubah di `main`                                                                     | Cek timing + tata letak dan klip draf ke Telegram (sama dengan `mui draf`).                                                                                                                                                                                                                                                             |
| Semua scene `cocok`, semua kelas memakai `self.ke` sebanyak kalimat cues, `media cek` lolos | Final antre malam (23.07), sekali per isi folder video (hash tree git, `<antrean>/final-otomatis/`). Jalan pertama hanya mencatat. `mui batal <nama>` membatalkan.                                                                                                                                                                      |

## VPS

| Berkas di `vps/`                                         | Guna                                                                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `mui.sh`                                                 | pintu masuk sebagai user `mui`; membangun ulang `dist/` bila sumbernya berubah, lalu memuat `.env` |
| `pasang.sh`                                              | bagian yang butuh root: user `mui-render`, folder, kunci, sudoers, unit systemd; aman diulang      |
| `mui-render.sh`, `mui-render.service`                    | satu tugas render: tanpa jaringan, tanpa akses `/home`, memori 2 GB, hanya menulis di folder kerja |
| `mui-antrean.path` → `.service`                          | job masuk `siap/` → antrean dikerjakan; runner mati = render ikut dihentikan                       |
| `mui-malam.timer`, `-segarkan.timer`, `-pengingat.timer` | 23.07 · tiap 30 menit · Senin 07.13 (WIB)                                                          |
| `mui-precek.timer`, `mui-kirim.timer`                    | email Belajar (lihat bagian Belajar)                                                               |

`pasang.sh` dijalankan dari clone milik admin, bukan dari `/home/mui`: isi folder itu bisa diubah user `mui`, sedangkan skripnya berjalan sebagai root. Perubahan di `vps/systemd/`, `vps/sudoers/`, atau `mui-render.sh` baru berlaku setelah `pasang.sh` dijalankan lagi. Unit yang gagal dilaporkan lewat `lab-data-lapor@` (L1).

Skill Hermes ada di `hermes/`: `mui-otomasi`, dan `bmt-alias` yang menerjemahkan perintah `bmt` lama (dipasang saat peralihan U08c 8 Jan 2027, dicopot setelah 31 Mar 2027). Setelah diubah, pasang dari clone admin:

```bash
sudo install -D -o hermes -g hermes -m 644 otomasi/hermes/mui-otomasi/SKILL.md /home/hermes/.hermes/skills/mui/mui-otomasi/SKILL.md
sudo install -D -o hermes -g hermes -m 644 otomasi/hermes/bmt-alias/SKILL.md /home/hermes/.hermes/skills/mui/bmt-alias/SKILL.md   # saat peralihan
sudo -iu hermes hermes gateway restart
```

```bash
journalctl -u mui-antrean -u mui-render -e     # log runner
systemctl list-timers 'mui-*'
```

## Nilai

Satu huruf per soal, menurut urutan `[[latihan]]` di `unit/<id>.toml`: `b` benar, `s` sebagian, `x` salah, `-` tidak dikerjakan, `?` curiga kunci salah. Skor = Σ w·v / Σ w dengan w = 1–4 untuk L1–L4 dan v = 1, ½, 0; soal `-` dan `?` tidak dihitung.

| Keadaan                    | Putusan       |
| -------------------------- | ------------- |
| bobot soal `-` > 1/3 total | `kurang-data` |
| skor < 70%                 | `remedial`    |
| selain itu                 | `lanjut`      |

## Kunci jawaban (cek mesin, U08d)

Mulai materi yang dikirim 1 Mar 2027, angka di KERJAKAN dan kunci ditulis `\kunci{nama}{tampil}`, dan folder modul punya `kunci.ts` yang menghitungnya secara eksak (aturan menulis: `belajar/docs/format.md` § Kunci).

```bash
just periksa-kunci              # semua modul; bagian dari ci-konten
just cek-modul Mg06-M1          # sebelum push: unit + kunci + media tex (kompilasi, struktur)
```

`kunci.ts` masuk lewat lajur Konten tanpa ditinjau, jadi hanya dijalankan CI dan sesi Claude. `mui.sh` menyetel `MUI_VPS=1`, dan `kunci` menolak jalan bila penanda itu ada. Berkas itu dijalankan di proses Node terpisah dengan lingkungan kosong (hanya `PATH`), dan satu-satunya impor yang diterima adalah `@lab/matematika/pecahan` (aturan anti-melingkar, OTOMASI_V3 §9).

## Repo privat `mui-catatan`

Nilai, umpan, dan keputusan tidak pernah masuk repo publik ini. Satu kejadian = satu berkas baru, sehingga push dari VPS dan Claude tidak bentrok; nilai terakhir diperoleh dengan melipat kejadian menurut waktu.

```text
mui-catatan/
├── nilai/<waktu UTC>__<id unit>.json
├── umpan/
├── keputusan/
├── selesai/<waktu UTC>__<nama>.json   ← ditulis tugas Claude (U08d)
├── tugas-claude.txt                   ← ditulis VPS setiap segarkan (U08d)
├── terkirim.tsv
└── kredit.tsv
```

## Tugas Claude (U08d)

Dua tugas terjadwal Claude bekerja dari instruksi di `otomasi/tugas/`. Prompt tugasnya hanya menunjuk berkas ini, jadi cara kerjanya diubah lewat PR.

| Tugas    | Jadwal (WIB)        | Instruksi           |
| -------- | ------------------- | ------------------- |
| Harian   | Sen, Rab, Jum 05.23 | `tugas/harian.md`   |
| Produksi | Min 17.09           | `tugas/produksi.md` |

- **Daftar kerja.** `segarkan` menyusun `tugas-claude.txt` dari bukti: modul yang belum ditulis padahal dikirim ≤ 3 hari lagi (`TERLAMBAT`), cues di `vps/hasil` (`CUES`), nilai `?` (`ERRATA`), catatan unit Belajar dan laporan tanpa `selesai` (`CATATAN`, `LAPOR`), skor < 70% dengan materi berikut yang sudah ditulis (`REMEDIAL`), dan scene bersuara yang animasinya belum mode VO (`ANIMASI`). Berkas hanya ditulis ulang bila isinya berubah. Bila isinya `KOSONG`, tugas harian berhenti tanpa memasang apa pun.
- **Selesai.** Tugas Claude menulis `selesai/<waktu>__<nama>.json` (`versi`, `waktu`, `sasaran`, `tanggapan`, `commit`). Sasarannya `umpan/<berkas>`, `errata/<id latihan>`, atau `remedial/<id unit>`. Berkas umpan aslinya tidak diubah. `segarkan` mengirim `tanggapan` ke Telegram sekali saja; daftar yang sudah dikirim disimpan di folder antrean VPS (`selesai-terkirim`), dan jalan pertama hanya mencatat yang sudah ada.
- Catatan untuk unit kanal tidak masuk daftar kerja: naskah kanal tetap disetujui Bagas di thread Project.

## Impor laporan

Sebelum runner ini aktif, nilai dikirim lewat `bmt lapor nilai <id> <kode>`. `impor` mengambil baris `nilai …` dari laporan itu dengan waktu laporannya, sehingga boleh dijalankan berulang dan tidak menimpa nilai yang lebih baru.

## Id latihan

`<id unit>-l<level>-<nn>` dengan `nn` = **nomor soal di modul**, jadi `p1-m1-l3-06` adalah Soal 6. Id ini permanen. `review = false` pada soal L1–L2 berarti soalnya butuh data dari bagian lain modul, sehingga tidak bisa berdiri sendiri sebagai kartu.

## Dek Anki

Kartu dibuat dari soal dan jawaban di `.tex`. `dek` menolak unit yang jumlah, level, atau nomor soalnya berbeda dengan modul. GUID = `id` latihan, jadi impor ulang memperbarui kartu tanpa mengubah jadwal review-nya. Soal bernilai `s` atau `x` diberi tag `ulang`.
