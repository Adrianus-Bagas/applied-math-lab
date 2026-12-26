# FOUNDATION v2.2 — Matematika untuk Indonesia

**Status:** Berlaku sejak 14 Des 2026 (U01); v2.1 (20 Des 2026, U09) memindahkan dokumen ini ke repo dan menyesuaikan prinsip Lab 6 dengan LAB-ADR-018; v2.2 (26 Des 2026, U30) menambahkan arah jangka panjang di §1. Dokumen ini menggantikan CHANNEL_FOUNDATION v1.0 §0.1–§0.5, PROJECT_CONTEXT v1 §1, dan KURIKULUM-V2 §1a. Bagian lain dokumen tersebut tetap berlaku (lihat §11).

**Tagline:** Matematika Ada di Mana-Mana. · **Esensi:** Memahami · Menjelajahi · Menerapkan

## 1. Identitas

Matematika untuk Indonesia adalah **karya pribadi Adrianus Bagas Tantyo Dananjaya**, sarjana matematika dan software engineer. Karya ini terdiri atas tiga pilar: **Belajar**, **Kanal**, dan **Lab**, yang dikerjakan dalam satu repositori publik.

- **Suara:** README, portal, Lab, dan tulisan memakai orang pertama tunggal ("saya"). Narasi video tetap memakai narator kanal dan nada kanal. Teks publik kanal (About, deskripsi) baru diselaraskan setelah 9 Jan 2027.
- **Peran AI terbuka:** Claude menulis kode, draf naskah, dan draf materi. Keputusan model, verifikasi, dan persetujuan akhir selalu dilakukan Bagas. Peran ini disebut terbuka di README dan portal.
- **Karya pribadi, bukan lembaga:** tidak mewakili institusi atau pemerintah, dan tidak berpihak secara politik.
- **Arah jangka panjang:** membuat warga bisa mencoba dan menguji keputusan publik dengan matematika, tanpa menyarankan kebijakan tertentu. Hasilnya berupa produk matematika yang bisa dicoba dan diperiksa siapa pun.

## 2. Tujuan

Membangun hubungan yang lebih positif antara masyarakat Indonesia, khususnya generasi muda, dan matematika: dari takut menjadi ingin tahu, dari hafalan menjadi pemahaman, dari "pelajaran sekolah" menjadi bagian kehidupan. Matematika punya nilai **intrinsik** (keindahan, sejarah, cara berpikir) dan **praktis** (alat untuk memahami dan memperbaiki dunia). Ketiga pilar menjaga keduanya.

## 3. Visi

Generasi Indonesia yang **mengapresiasi** matematika, mampu **berpikir secara matematis**, dan **memanfaatkan** matematika untuk memahami dunia serta berkontribusi bagi kemajuan bangsa.

## 4. Misi

| ID  | Misi                                                                                                                       | Pilar          |
| --- | -------------------------------------------------------------------------------------------------------------------------- | -------------- |
| M01 | Mengubah persepsi: mengurangi stigma bahwa matematika menakutkan, membosankan, atau hanya untuk orang tertentu             | Kanal          |
| M02 | Membangun pemahaman konseptual yang sistematis, intuitif, dan bertanggung jawab secara akademis                            | Belajar, Kanal |
| M03 | Mendekatkan matematika dengan kehidupan, alam, budaya, sains, dan teknologi                                                | Kanal          |
| M04 | Menumbuhkan rasa ingin tahu dan **apresiasi**: keindahan, sejarah, tokoh dari mana pun, teka-teki, dan fenomena matematika | Kanal, Belajar |
| M05 | Mengembangkan kemampuan berpikir logis, kritis, kreatif, dan sistematis                                                    | Belajar        |
| M06 | Memperluas akses: materi inti berbahasa Indonesia yang berkualitas dan gratis                                              | Belajar, Kanal |
| M07 | Berkontribusi bagi Indonesia: matematika terapan untuk memahami dan mencari solusi masalah nyata                           | Lab            |
| M08 | **Belajar di depan umum:** mempelajari matematika terapan setingkat magister dan membuka jalur, materi, serta hasilnya     | Belajar        |

## 5. Tiga pilar

| Pilar       | Kata kerja  | Isi                                                                     | Audiens utama                         | Level                         |
| ----------- | ----------- | ----------------------------------------------------------------------- | ------------------------------------- | ----------------------------- |
| **Belajar** | Memahami    | Kurikulum (v2, lalu v3), modul M1/M2, video konsep, platform `/belajar` | Bagas, lalu A04                       | L4–L5                         |
| **Kanal**   | Menjelajahi | Episode, Shorts, Kilas Balik, postingan                                 | A02, A03, A05 (fokus), lintas jenjang | L0 saat pilot; L3–L5 menyusul |
| **Lab**     | Menerapkan  | MealOps, PanganWatch, DengueSim, mini-lab "Coba sendiri"                | A04, A05, A07                         | L5                            |

**Aliran:** Belajar menghasilkan hitungan tangan M2. Lab memakainya sebagai fixture tes dan menjadi produk. Kanal menceritakan keduanya dan menautkan "Coba sendiri" ke Lab. Pertanyaan penonton dan bank ide kembali menjadi topik Belajar dan Lab. Satuan bersamanya adalah **unit** dengan `id` stabil.

## 6. Nilai

| ID   | Nilai                          | Arti                                                                                                                                    | Penerapan lintas pilar                                                                                                                                                            |
| ---- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CV01 | Integritas akademis            | Benar, tepat, jujur secara intelektual; tunda rilis bila keliru                                                                         | Batas model wajib disebut; data ilustrasi diberi label; fakta, legenda, dan perdebatan dibedakan; data asli menyebut sumber dan tanggal; draf AI belum terverifikasi sampai dicek |
| CV02 | Pemahaman dulu                 | Jelaskan bagaimana dan mengapa                                                                                                          | Nilai harapan tes Lab hanya dari hitungan tangan; kode harus bisa dibaca dan dijelaskan                                                                                           |
| CV03 | Rasa ingin tahu dan eksplorasi | Dorong pertanyaan, eksperimen, penemuan                                                                                                 | Mini-lab interaktif; setiap episode dibuka dengan pertanyaan                                                                                                                      |
| CV04 | Akses dan inklusif             | Hormati beda kemampuan, latar, dan kecepatan                                                                                            | Bahasa Indonesia natural; materi inti gratis; level dan prasyarat selalu ditulis                                                                                                  |
| CV05 | Empati dan hormat              | Tidak mempermalukan pembelajar; kesalahan bagian dari belajar                                                                           | Kunci menyebut jebakan umum tanpa menghakimi; komentar dijawab dengan hormat                                                                                                      |
| CV06 | Kreativitas dan inovasi        | Animasi, cerita, komputasi, dan AI melayani pendidikan                                                                                  | Otomasi boleh, persetujuan manusia tetap wajib                                                                                                                                    |
| CV07 | Relevansi dan kontribusi       | Hubungkan matematika dengan kehidupan; Indonesia sebagai rumah utama penerapannya                                                       | Unit penerapan wajib berkonteks Indonesia (§7); Lab = pendukung keputusan, bukan sistem resmi; netral politik                                                                     |
| CV08 | Dampak berkelanjutan           | Seimbangkan manfaat pendidikan, kesejahteraan pembuat, dan finansial                                                                    | Komersial hanya yang etis dan transparan; materi gratis tidak sengaja dibuat tidak lengkap                                                                                        |
| CV09 | **Apresiasi matematika**       | Matematika dihargai karena keindahan, sejarah, tokoh, dan cara berpikirnya, bukan hanya karena kegunaannya; ilmu ini milik semua bangsa | Kilas Balik dan apresiasi tokoh dari mana pun; bukti dan ide indah boleh menjadi pokok unit; tidak semua topik dipaksa punya penerapan sehari-hari                                |

**Hierarki:** tingkat 1 (tidak bisa ditawar) CV01, CV05 · tingkat 2 (identitas pendidikan) CV02, CV03, CV04, CV07, CV09 · tingkat 3 (pendukung) CV06, CV08. Tolak sponsor yang bertentangan dengan nilai; akui dan koreksi kesalahan; judul menarik harus tetap jujur.

## 7. Aturan konteks

Konteks boleh dari mana saja. "Untuk Indonesia" berarti untuk pembelajar Indonesia, bukan hanya tentang Indonesia.

| Jenis unit                                                                                    | Konteks Indonesia                                                                                                                 | Contoh                         |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| **Penerapan**: M2 Belajar, fitur dan mini-lab Lab, episode Ada Matematikanya                  | **Wajib**: data, kasus, atau masalah Indonesia                                                                                    | Harga cabai, DBD, cicilan      |
| **Teori, sejarah, tokoh, apresiasi**: M1 Belajar, video konsep, Kilas Balik, Shorts apresiasi | **Tidak wajib**; konteks dan tokoh luar Indonesia boleh sepenuhnya. Jembatan ke Indonesia dianjurkan bila wajar, tidak dipaksakan | Euler, John Snow, Al-Khwarizmi |

- **Bahasa Indonesia wajib** untuk semua unit, apa pun konteksnya.
- Metadata unit memuat jenis unit (penerapan atau teori/apresiasi) dan asal konteks (Indonesia, luar, campuran). Skemanya: LAB-ADR-016 §5.
- Tokoh dari mana pun diperlakukan setara dalam apresiasi (aturan T11-D01 tetap berlaku).

## 8. Audiens dan level

| Segmen                          | Prioritas          | Pilar               |
| ------------------------------- | ------------------ | ------------------- |
| A01 SD (±6–12)                  | Utama, belum aktif | Kanal               |
| A02 SMP (12–15)                 | Utama, fokus awal  | Kanal               |
| A03 SMA (15–18)                 | Utama, fokus awal  | Kanal               |
| A04 Mahasiswa/pembelajar lanjut | Sekunder           | Belajar, Lab, Kanal |
| A05 Masyarakat umum             | Sekunder           | Kanal, Lab          |
| A06 Guru dan orang tua          | Pendukung          | Kanal, Belajar      |
| A07 Praktisi, analis, perekrut  | Sekunder           | Lab (portofolio)    |

| Level                       | Kedalaman                               |
| --------------------------- | --------------------------------------- |
| L0 Universal                | Tanpa prasyarat khusus                  |
| L1 Foundational             | Bilangan, operasi, intuisi              |
| L2 Intermediate             | Aljabar, geometri, penalaran dasar      |
| L3 Advanced School          | Fungsi, trigonometri, abstraksi SMA     |
| L4 Undergraduate Foundation | Kalkulus dan fondasi perguruan tinggi   |
| L5 Applied & Extended       | Pemodelan, komputasi, eksplorasi lanjut |

Level ditentukan oleh prasyarat dan kedalaman, bukan usia atau topik. Usia bukan batas akses. Setiap unit menyebut satu audiens dan satu level.

## 9. Prinsip Lab

1. **Satu masalah Indonesia per proyek**, masing-masing mewakili cabang matematika berbeda. Metode dan data pembanding (misalnya benchmark Solomon) boleh dari luar Indonesia.
2. **Pendukung keputusan, bukan sistem resmi.** Asumsi, nilai ilustratif, dan hasil model diberi label. Tidak ada klaim yang melampaui apa yang dibuktikan model.
3. **Spesifikasi dulu.** `docs/mathematics/<proyek>/` adalah sumber; bila kode dan dokumen berbeda, dokumen yang benar sampai ada keputusan baru.
4. **Nilai harapan dari hitungan tangan.** M2 Belajar menjadi fixture; tidak dari keluaran kode yang diuji.
5. **Pembagian peran.** Bagas pemilik model dan verifikator; Claude menulis kode, tes, dan draf.
6. **Arsitektur seragam (LAB-ADR-018):** portal Next.js statis → API NestJS → antrean PostgreSQL → worker NestJS; matematika di `packages/matematika` (TypeScript murni, dipakai worker dan browser).
7. **Terbuka.** Kode, model, dan data publik berada di monorepo publik, dengan sumber dan lisensi data dicatat.
8. **Bisa dicoba.** Setiap proyek punya halaman atau mini-lab "Coba sendiri" yang bisa ditautkan Kanal.

## 10. Prinsip Belajar dan Kanal (ringkas)

- **Belajar:** M1 teori (konteks bebas), M2 kasus Indonesia dengan hitungan tangan dan data kecil; soal, gambar, dan contoh ditulis sendiri; buku acuan dicatat di bagian Rujukan.
- **Kanal:** urutan prioritas desain = kebenaran matematika → efektivitas belajar → akses dan relevansi → daya tarik. Konten menarik tetapi salah tidak dipublikasikan. Quality gate dan persetujuan manusia wajib sebelum tayang.

## 11. Dokumen yang tetap berlaku

| Dokumen                 | Bagian yang tetap                                                                                                 | Letak                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| CHANNEL_FOUNDATION v1.0 | §0.5 positioning dan UVP, §0.6 filosofi pendidikan, keberlanjutan finansial, scorecard, North Star, roadmap kanal | Arsip privat (artifact Docs); aturan produksi: `kanal/docs/aturan.md` |
| CURRICULUM_ARCHITECTURE | Seluruhnya (CD01–CD10, hierarki prioritas, serial)                                                                | Arsip privat (artifact Docs)                                          |
| PROJECT_CONTEXT         | v2 seluruhnya                                                                                                     | [`PROJECT_CONTEXT.md`](../PROJECT_CONTEXT.md)                         |
| KURIKULUM-V2            | Seluruhnya kecuali §1a, sampai digantikan Kurikulum v3 (U11)                                                      | Claude project                                                        |
