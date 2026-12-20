# Keputusan MealOps MO-1.1 – MO-3.1

Dipindah utuh dari `PROJECT_CONTEXT` v1 §5.1 di U09 (20 Des 2026). **Matematikanya tetap berlaku.** Catatan implementasi (paket Python `mealops`, core Rust, Go API, "pembagian lapisan" di akhir) berlaku sampai port ke TypeScript di U15 (LAB-ADR-018 §5); Go dan Rust sudah dihapus dari repo (tag `lab-v1`).

Rujukan model: `PROJECT_CONTEXT` MealOps v3.1 (dulu _MBG v3.1_), akan disimpan sebagai `v3.1.md` di folder ini setelah dipindah dari Claude project lama (U09). Spesifikasi yang dipakai kode: [`model.md`](model.md), [`notasi.md`](notasi.md), [`generator.md`](generator.md), fixture di [`README.md`](README.md).

**Glosarium istilah dokumen lama (MealOps v3.1, dulu MBG v3.1):**

| Istilah lama               | Istilah umum                                    |
| -------------------------- | ----------------------------------------------- |
| Program MBG                | Program layanan makan massal (contoh penerapan) |
| SPPG                       | Dapur massal / dapur produksi                   |
| Sekolah / penerima manfaat | Titik layanan / pelanggan                       |
| Porsi MBG                  | Porsi / demand                                  |
| Waktu makan sekolah `m_i`  | Waktu konsumsi terencana di titik layanan       |
| Buffer sekolah `δ_i`       | Buffer serah-terima internal titik layanan      |
| Ompreng                    | Wadah porsi; kapasitas dihitung dalam porsi     |
| `MBG-n`                    | `MO-n`                                          |
| `M<n>.<k>` (roadmap v3.1)  | `MO-<n>.<k>`; M0 → L0; rincian di §7            |

**Notasi:** glosarium §8.1 MealOps v3.1 adalah notasi kanonik model (misalnya `τ_ij` waktu tempuh, `a_j` paling awal menerima, `d_j` deadline, `T_j` mulai layanan). Notasi tambahan yang diperkenalkan sejak MO-1 dicatat di `docs/mathematics/mealops/model.md` (sejauh ini `A_j` waktu tiba, `W_j` lama menunggu, `V` dan `𝒜` himpunan node dan arc Model A, `a'_j` dan `d'_j` jendela efektif, `T*_j` mulai layanan pada jadwal tercepat, `X_ij` arc dipakai trip mana pun, `Δ_j` dan `Δ` durasi tanpa menunggu, `E*` jam pulang jadwal tercepat, `S^max` jam berangkat paling lambat, `M^S_j`, `M^E_i`, `M^λ` Big-M Model B, `θ^c` dan `θ^p` durasi masak dan packing yang dibulatkan, `Q̄ = min(Q, D^max)`, `|B|` jumlah slot batch, `b(j)` batch milik node `j`, `ℓ_j` holding minimum node, `𝓕_j = [L_j, U_j]` jendela selesai masak node; daftar lengkap di `docs/mathematics/mealops/notasi.md`, `β*` jumlah batch minimum dari jendela, `M^R` dan `M^h_j` Big-M Model D, `t^cepat` dan `t^lambat` jadwal tercepat dan paling lambat).

**Keputusan MO-1.1** (rincian dan contoh hitung di `model.md` §1):

- **Satuan:** waktu = menit bulat sejak 00:00 hari operasi, semua di `[0, 1440)`; demand dalam porsi; jarak dalam meter. Durasi turunan (misalnya `s_j = s⁰ + η q_j`) dibulatkan **ke atas** sekali saat instans dibuat, sehingga validator dan core hanya membandingkan bilangan bulat.
- **Jam di rute:** `A_j = T_i + s_i + τ_ij`, `T_j = max(A_j, a_j)`, `W_j = T_j − A_j`; layak bila `T_j ≤ d_j` (jendela keras, konvensi Solomon).
- **Holding:** `h_j = m_σ(j) − f_b`; seluruh batch selesai pada satu saat `f_b`, jam berhenti di waktu konsumsi terencana. Batas `H^max` memberi batas bawah `f_b`, rute memberi batas atasnya.
- **Asumsi baru:** `δ_σ(j) ≥ s_j` (bongkar selesai sebelum waktu konsumsi) dan ketaksamaan segitiga `τ_ij ≤ τ_ik + τ_kj`; instans yang melanggar ditolak saat validasi input (MO-2.1, MO-3.2).

**Keputusan MO-1.2** (rincian, bukti, dan contoh di `model.md` §2):

- **Model A:** graf dengan dua salinan dapur (`0` berangkat, `n+1` kembali), `n(n+1)` arc; variabel `x_ij` tanpa indeks kendaraan (armada homogen), `T_j`, `u_j`; objektif total jarak, jumlah kendaraan hanya dibatasi `|K|`.
- **Demand:** `q_j` bilangan bulat ≥ 1; node tanpa demand ditolak saat validasi instans. Ini yang membuat propagasi muatan menghapus subtour tanpa syarat; propagasi waktu hanya penjamin kedua (bisa gagal bila `s + τ = 0` di antara node pecahan).
- **Jam dapur dilebur ke node:** `a'_j = max(a_j, e_0 + τ_0j)`, `d'_j = min(d_j, l_0 − s_j − τ_j,n+1)`; sah karena ketaksamaan segitiga. `a'_j > d'_j` berarti instans tidak layak (bukan input tidak valid).
- **Big-M terkecil:** `M = Q` untuk muatan, `M_ij = max{0, d'_i + s_i + τ_ij − a'_j}` untuk waktu. `M` yang terlalu kecil membuang solusi layak.
- **Pemeriksaan satu rute** (setara dengan constraint muatan dan waktu): jumlah demand ≤ `Q`, lalu satu lintasan maju jadwal tercepat `T*_j1 = a'_j1`, `T*_next = max(T*_i + s_i + τ_ij, a'_j)`, gagal bila `T* > d'`. Ini yang diimplementasikan validator (MO-3.2) dan evaluator core.
- **Praproses arc mustahil:** `a'_i + s_i + τ_ij > d'_j` atau `q_i + q_j > Q` → `x_ij = 0` (MO-5, MO-6.2).

**Keputusan MO-1.3** (contoh hitung tangan di `model.md` §3):

- **Tiga tingkat kegagalan, dilaporkan terpisah:** _input tidak valid_ (data melanggar pemeriksaan instans, ditolak saat validasi), _instans tidak layak_ (data sah tetapi tidak ada solusi; cukup satu saksi untuk membuktikan layak, perlu argumen atas semua solusi untuk membuktikan tidak layak), dan _solusi tidak layak_ (satu solusi tertentu melanggar struktur, armada, kapasitas, atau jendela waktu).
- **Fixture hitung tangan:** instans H5 (`n = 5`, `|K| = 2`, `Q = 100`; 9 solusi layak, optimum unik 32) dan varian tidak layak V1–V4 menjadi fixture di MO-2.3; nilai harapannya adalah angka di `model.md` §3.
- **Batas bawah jumlah kendaraan:** yang terbesar dari `⌈Σq/Q⌉` dan ukuran kelompok node yang berpasangan tidak bisa serute (arc mustahil di kedua arah, atau `q_i + q_j > Q`); dipakai di MO-6.3.

**Keputusan MO-1.4** (rincian, bukti, dan contoh di `model.md` §4):

- **Pemecahan demand "penuh dulu":** `k = ⌈q/Q⌉` potongan, `k − 1` berukuran `Q` dan sisa `r = q − (k−1)Q` (terbukti `1 ≤ r ≤ Q`); potongan mewarisi jendela, `m`, dan `δ` titik asalnya, `τ = 0` antar-potongan, `s_j` dihitung ulang per potongan. Potongan penuh selalu sendirian di tripnya bila `D^max ≥ Q` (sejak MO-1.6). Ini aproksimasi split delivery: ada instans yang butuh lebih banyak trip daripada pemecahan bebas.
- **Multi-trip:** trip pertama setiap kendaraan tidak dikenai `λ` (muat trip pertama diatur Model D lewat release date); `S^{k,r+1} ≥ E^{kr} + λ`. Akibatnya Model B dengan `ρ = 1` sama dengan Model A.
- **Satu trip sebagai fungsi jam berangkat:** `T_j(S) = max(S + Δ_j, T*_j)` dan `E(S) = max(S + Δ, E*)` untuk `S ≥ e_0`; trip layak bila `T*_j ≤ d'_j` di semua node dan `S ≤ S^max = min_j(d'_j − Δ_j)`. Satu trip cukup diringkas `(Δ, E*, S^max)`.
- **Pemeriksaan satu kendaraan:** untuk urutan trip yang ditentukan, berangkat secepat mungkin (terbukti tidak pernah merugikan): `S ← e_0`; per trip gagal bila `S > S^max`, `E = max(S + Δ, E*)`, `S ← E + λ`. Urutan trip ikut menentukan kelayakan.
- **Formulasi G0–G10:** v3.1 §8.6 ditambah propagasi muatan (subtour bisa lolos lewat propagasi waktu bila `τ = s = 0`) dan urutan trip bersyarat (slot kosong tidak boleh terikat jam). Big-M terkecil per baris: `Q`, `M^S_j = l_0 + τ_0j − a'_j`, `M_ij`, `M^E_i = d'_i + s_i + τ_i,n+1 − e_0`, `M^λ = l_0 − e_0 + λ`.
- **Batas bawah dalam satuan trip:** `⌈Σq/Q⌉ ≤ |K| ρ`; kelompok node saling tak serute kini membatasi jumlah trip, bukan kendaraan.
- **Notasi `Δ`**, bukan `D`, karena `D_b` dan `D^max` berarti ukuran batch di v3.1.
- **Fixture:** instans H5-S (H5 dengan titik 2 berdemand 120 → node 2 dan 6; `|K| = 2`, `ρ = 2`, `λ = 10`: 8 solusi layak, optimum 46), solusi M1 dan M2, tabel enumerasi, dan V5 (satu kendaraan tidak layak berapa pun `ρ`, `λ`) menjadi fixture MO-2.3.

**Keputusan MO-1.5** (rincian, bukti, dan contoh di `model.md` §5–§7):

- **Model C (P1–P8):** satu lini masak dan satu lini packing, batch diproses sesuai urutan indeks; setiap node dimasak di tepat satu batch; `D_b ≤ D^max o_b`. Durasi P4/P5 memakai "≥" dengan waktu bulat, sehingga durasi efektif `θ^c(D) = ⌈φ^c_0 + φ^c_1 D⌉` dan `θ^p(D)` dibulatkan ke atas; kelonggaran "≥" setara dengan mulai lebih telat. `v_jb ≤ o_b` tersirat dari `q_j ≥ 1`.
- **Pemecahan demand memakai `Q̄ = min(Q, D^max)`:** §1.7 nomor 6 menjadi `1 ≤ q_j ≤ Q̄`; node yang tidak muat di batch mana pun adalah input tidak valid. Bila `D^max ≥ Q`, sama dengan MO-1.4.
- **Model D:** Model B + Model C + I1 (release `S^kr ≥ p_b + λ − M^R(2 − v_jb − y^kr_j)`), I2 (`p_b ≤ l_0 − λ`, sehingga `M^R = l_0 − e_0`), I3–I4 (`h_j ≥ m_σ(j) − f_b − M^h_j(1 − v_jb)`, `0 ≤ h_j ≤ H^max`, `M^h_j = m_σ(j) − e_dapur`). Satu trip boleh membawa porsi dari beberapa batch: release `= max_b p_b + λ`, satu `λ` per trip termasuk trip pertama. Objektif leksikografis (jarak, `Σ q_j h_j`); tingkat keterlambatan v3.1 gugur karena jendela keras.
- **Lower bound holding:** `ℓ_j = (m_σ(j) − d'_j) + θ^p(q_j) + λ + τ_0j` (setiap suku dekomposisi holding diganti nilai terkecilnya); `Σ q_j h_j ≥ Σ q_j ℓ_j`. Jendela selesai masak `𝓕_j = [max(m_σ(j) − H^max, e_dapur + θ^c(q_j)), m_σ(j) − ℓ_j]`, kosong berarti instans tidak layak. Syarat perlu, bukan cukup.
- **Batas bawah jumlah batch:** `|B| ≥ max(⌈Σq/D^max⌉, β*)`; sekelompok node bisa satu batch (dari sisi waktu) iff setiap pasang jendelanya beririsan (Helly 1D); `β*` dihitung greedy piercing (urut ujung kanan, titik di ujung kanan), terbukti optimal dan memberi saksi interval saling lepas.
- **Jadwal paling lambat:** untuk rencana diskret tetap (rute, trip per kendaraan, pembagian dan urutan batch), semua aturan berupa kendala selisih; maksimum dan minimum dua jadwal layak tetap layak (lattice), sehingga `t^lambat` memaksimalkan semua `f_b` sekaligus dan holding minimum `h_j = m_σ(j) − f^lambat_b(j)` tidak bergantung bobot. Dihitung dengan lintasan mundur; rencana layak iff `t^cepat ≤ t^lambat` di setiap jam. Ini dasar decoder produksi (MO-13.1).
- **Fixture:** instans H5-P (H5 + `δ = 20`, `e_dapur = 300`, `D^max = 100`, `φ = (30; 0,2)` dan `(10; 0,1)`, `|K| = 2`, `ρ = 2`, `|B| = 3`, `λ = 10`, `H^max = 120`: 13 rencana layak, optimum unik D1 jarak 38 holding 12395), contoh S1 dengan `H^max = 200` (holding minimum 19260, `H^max` terkecil 186), tabel enumerasi, dan V6 (`H^max = 90`, `β* = 4 > 3`) menjadi fixture MO-2.3.

**Keputusan MO-1.6** (review, `model.md` §3.1 dan §8):

- **Tiga tingkat kegagalan dengan batas tegas.** _Input tidak valid_: hanya syarat §1.7 yang dibaca dari data mentah tanpa besaran turunan; pemeriksaan berhenti di sini. _Instans tidak layak_: data valid tetapi himpunan solusi kosong; dibuktikan dengan uji §7.6 (`a'_j > d'_j`, `⌈Σq/Q⌉ > |K|ρ`, kelompok saling tak serute `> |K|ρ`, `L_j > U_j`, `max(⌈Σq/D^max⌉, β*) > |B|`) atau solver exact; lolos semua uji belum berarti layak. _Solusi tidak layak_: satu solusi melanggar satu baris model (struktur, armada, kapasitas, `T*_j ≤ d'_j`, `S ≤ S^max`, batch, release, holding, atau `t^cepat ≤ t^lambat`). "Valid" hanya untuk input, "layak" untuk instans dan solusi.
- **Validasi input** bertambah nomor 8: `Q, |K|, ρ ≥ 1` bulat, `e_0 ≤ l_0`, `c_ii = 0` dan `c = 0` antar-potongan selokasi.
- **Fixture MO-2.3** beserta nilai harapannya dikumpulkan di `docs/mathematics/mealops/README.md`; semua sudah diverifikasi dua kali.

**Keputusan MO-2.1** (MO-ADR-009):

- **Satu dokumen instans sesudah pemecahan demand** (`mealops.instance.v1`): `kitchen` (`e_0`, `l_0`), `fleet` (`|K|`, `Q`, `ρ`, `λ`), `points` (titik layanan: `a`, `m`, `δ`; `d = m − δ` diturunkan), `nodes` (`σ(j)`, `q_j`, `s_j` sudah dibulatkan), matriks `travel_time` dan `distance` per **lokasi** (0 = dapur), dan `production` opsional (`e_dapur`, `D^max`, `|B|`, `φ₀`, `φ₁` sebagai menit per 1000 porsi, `H^max`). Pemecahan demand dan `s⁰ + η q` adalah tugas generator (MO-2.2).
- **Tingkat 1 = dua lapis.** Struktur (skema, Python dan Go) dan antar-field (`mealops.checks.check_input`, Python): bentuk matriks, rujukan titik, `d ≥ 0`, `a ≤ d`, `s ≤ δ`, diagonal nol, segitiga `τ`, `q ≤ Q̄`, `e_0 ≤ l_0`. Semua pelanggaran dikumpulkan dengan `IssueCode` dan jalur JSON. Tidak ada besaran turunan; instans H5 dengan `e_0 = 530` lolos (tingkat 2, MO-6.3).
- **Durasi batch eksak:** `θ(D) = φ₀ + ⌈φ₁·D/1000⌉` dengan aritmetika bulat; float memberi `⌈0,07 × 100⌉ = 8`.

**Keputusan MO-2.2** (distribusi dan jaminan di `docs/mathematics/mealops/generator.md`):

- **G1 Jaminan:** generator menjamin tingkat 1 dan dua uji tingkat 2 (`a'_j ≤ d'_j`, `⌈Σq/Q⌉ ≤ |K|ρ`; plus `⌈Σq/D^max⌉ ≤ |B|`) secara konstruksi. Kelompok saling tak serute, `L_j ≤ U_j`, dan `β*` **tidak** dijamin: yang pertama masalah clique, dua lainnya bergantung pada `H^max` yang merupakan parameter kebijakan dan tidak boleh diubah generator. Kelayakan penuh tidak dijamin.
- **G2 Aliran bernama:** `PCG64(SeedSequence(seed, spawn_key=(k,)))`, `LOKASI` 0, `DEMAND` 1, `JENDELA` 2, nomor tidak boleh diubah; urutan tarikan tetap. Seed `[0, 2⁵³ − 1]`.
- **G3 Aritmetika bulat:** `c = ⌈⌈√(a²n)⌉/b⌉` (`isqrt`), `τ = ⌈c/v⌉`, `s = s⁰ + ⌈η₁₀₀₀ q/1000⌉`; `⌈·⌉` monoton dan subaditif sehingga segitiga terjaga; float melanggar (`1.08 · 225`).
- **Jendela:** `δ = s^maks_i + δ⁺`, `m = max(m̃, e_0 + τ_0i + δ)` (disensor dari bawah), `a = max(0, d − w)`, `l_0` dinaikkan bila perlu; skenario sintetis (`m`, `l_0`, `|K|`, `|B|`) boleh disesuaikan, aturan kebijakan (`H^max`) tidak.
- **G4 Identitas:** `name = syn-<tipe><n>-<sidik parameter>-s<seed>`; manifest `*.gen.json` (`generator`, `seed`, `numpy`, `instance_sha256`, `params`); JSON kanonik; perubahan keluaran yang disengaja menaikkan `VERSI_GENERATOR` + golden hash.
- **G5 Data:** `datasets/mealops/synthetic/` diabaikan git dan prettier (dibuat ulang dari seed); fixture hitung tangan di `fixtures/` tetap di-commit.
- **Tes:** tes sifat (valid, jendela tidak kosong, aliran stabil) dan tes nilai (hitung tangan, jejak, golden hash) saling melengkapi; bug "sah tapi salah" hanya tertangkap tes nilai.

**Keputusan MO-2.3a** (status fixture di `docs/mathematics/mealops/README.md`):

- **Oracle Model A** `mealops.testing.oracle_model_a`: membaca dict hasil `json.load` (independen dari model Pydantic), jendela efektif, pemeriksaan rute §2.7, partisi lewat _restricted growth string_ (tepat sekali per partisi; kendaraan tak berlabel), enumerasi partisi × permutasi tiap blok (aturan perkalian; sah karena rute Model A tidak saling memengaruhi). Subpaket `mealops.testing` tidak boleh diimpor kode produksi.
- **Nilai harapan hanya dari hitung tangan** di `model.md`, tidak pernah dari keluaran kode yang diuji (prinsip L0.10). Angka yang hanya dihitung oracle tidak dicatat sebagai nilai harapan.
- **Varian = patch** JSON (`replace`, RFC 6902/6901) terhadap fixture dasar, gagal keras untuk path yang tidak ada, induk skalar, dan indeks negatif. Tes `check_input` dua arah: varian input tidak valid harus melaporkan tepat `IssueCode` + path-nya, semua varian lain (termasuk instans tidak layak) lolos.
- **Fixture Model B/D** (`expected.model-bd.json`) disimpan sebagai data sampai oracle-nya ada (MO-11, MO-13, MO-6.3); tes penjaga hanya memeriksa patch valid dan setiap rencana memuat setiap node tepat sekali. Model B dengan `ρ = 1` dibuktikan oracle Model A (J2).
- **Prettier:** `datasets/` diganti `datasets/**/raw/` (data unduhan harus identik dengan sumbernya); `datasets/mealops/synthetic/` tetap diabaikan.

**Keputusan MO-2.3b** (data dan sumber di `datasets/mealops/solomon/README.md`):

- **Solomon tipe sendiri** (`mealops.solomon.SolomonInstance`), tidak dikonversi ke `mealops.instance.v1`: horizon C2 (3390) melewati `[0, 1440)`, jaraknya irasional, dan tidak ada `m` maupun `δ`. Format yang dibaca core Rust diputuskan di MO-4.1. `rows[k]` = pelanggan bernomor k (indeks = nomor Solomon); file dengan nomor meloncat ditolak.
- **Penskalaan bulat:** `c_ij = ⌈S·d_ij⌉ = ⌈√(S²·D_ij)⌉` lewat `math.isqrt`, tanpa float. `⌈·⌉` monoton dan subaditif sehingga segitiga terjaga (`round` dan `floor` tidak); galat per arc di `[0, 1/S)`, jam tiba kelebihan `< m/S` setelah `m` arc. Kecepatan 1, jadi jarak dan **semua jam** dikali `S` bersama; demand tidak. `S` adalah parameter, bawaannya 10 000 (rute C2 ~35 arc: kelebihan < 0,0035; horizon ≈ 3,4·10⁷, jauh di bawah batas i32).
- **Biaya untuk BKS dihitung float dari rute** (`solution_distance`), bukan total bulat ÷ `S`: C101 punya 110 arc, sehingga total bulat bisa kelebihan sampai 110/`S`, melebihi 0,005 (setengah presisi tabel) untuk `S` < 22 000.
- **Objektif BKS hierarkis** `(k, D)` leksikografis (tuple Python), berbeda dari objektif Model A (jarak saja, C5). Gap jarak `(D − D*)/D*` hanya bila `k = k*`; `k > k*` dilaporkan "+(k − k*) kendaraan"; `k < k*` ditandai untuk diperiksa ulang validator.
- **Data:** 56 instans dan solusi detail C101 di `raw/` di-commit (pengecualian aturan `raw/`), dijaga `SHA256SUMS` dan `.gitattributes` `datasets/**/raw/** -text`; `bks.csv` disalin dari tabel SINTEF pada 10 Des 2026, dengan koreksi r111, r205, rc101. Tes membuktikan solusi BKS C101 layak di `S = 10⁴` dan berbiaya float 828,94.
- **Fixture `n4.instance.json`** (§2.9; konvensi `δ = 20` karena §2.9 hanya memberi `d_j`) dibuktikan oracle Model A: 8 solusi, optimum 2500 m (dua solusi), berikutnya 2800 m.

**Keputusan MO-3.1** (kontrak `mealops.solution.v1`, `mealops.decode`):

- **Representasi kendaraan → trip → node:** `vehicles[k-1].trips[r-1]` = trip `(k, r)` Model B; dapur tidak ditulis (setiap trip `0 → … → n+1`, keduanya lokasi 0); angka = nomor node `j`, lokasi lewat `σ(j)` untuk `τ` dan `c`, sedangkan `q_j` dan `s_j` per node. Skema hanya memeriksa bentuk (trip tidak kosong karena arc `0 → n+1` tidak ada, node ≥ 1, strict); node ganda/hilang, `|K|`, `ρ`, kapasitas, dan jendela adalah urusan validator (MO-3.2). Model A = setiap kendaraan ≤ 1 trip. Giant tour (GA) bukan format kontrak; Split mengubahnya ke bentuk ini. Pembagian batch (Model D) ditambahkan sebagai field opsional di MO-13.
- **Decoder menghitung, tidak menilai:** §1.4 di dalam trip (`A_j`, `T_j = max(A_j, a_j)`, `W_j`, jam pulang), §4.4 antar-trip (`S¹ = e_0`, `S^{r+1} = E^r + λ`); juga muatan dan jarak per trip. Tidak membaca `d_j`, `Q`, `|K|`, `ρ`, `l_0`; jam boleh melewati 1440. Satu-satunya error: nomor node di luar `1..n` (`DecodeError`).
- **`a_j` mentah**, bukan `a'_j`: untuk `S ≥ e_0` sama dengan `T*` (§4.3, B6); dibuktikan tes terhadap oracle Model A dan rumus tertutup `T_j(S) = max(S + Δ_j, T*_j)`.
- **Kontrak:** `mealops.schema` menulis dan memeriksa `instance.v1` dan `solution.v1`; tes Go untuk skema solusi ditunda ke MO-4.1/MO-WS.

**Rujukan utama:** `PROJECT_CONTEXT` MealOps v3.1. Bagian berikut **tetap berlaku**: §1–4 (masalah, batasan, pengguna, strategi rilis), §8 (model matematis A → D dan Monte Carlo), §9 (algoritma ALNS dan GA memetic), §10 (eksperimen), §11 (AI hanya LLM), §12–14 (model data, API, dashboard), §19 (standar), §21 (deliverable). ADR-002, 005, 006, 007, dan 008 juga tetap berlaku.

**Digantikan oleh `PROJECT_CONTEXT` (nomor bagian v1; padanannya kini di [`PROJECT_CONTEXT.md`](../../../PROJECT_CONTEXT.md) v2, stack mengikuti LAB-ADR-018):**

| Bagian MealOps v3.1                    | Pengganti                                  |
| -------------------------------------- | ------------------------------------------ |
| §5 Stack dan ADR-001 (Go satu-satunya) | §2 PROJECT_CONTEXT v1; LAB-ADR-001         |
| ADR-003 (api + worker satu binary Go)  | LAB-ADR-003 (Go API + Python worker)       |
| ADR-004 (`internal/optimizer` di Go)   | LAB-ADR-004 (crate `mealops-core` di Rust) |
| §6 Arsitektur dan struktur repo        | §2.2 dan §3 PROJECT_CONTEXT v1             |
| §7 Deployment dan spesifikasi VPS      | §4 PROJECT_CONTEXT v1                      |
| §15–16 Roadmap dan timeline            | §7–8 PROJECT_CONTEXT v1                    |
| §17–18 Alur thread dan kolaborasi      | §6 PROJECT_CONTEXT v1                      |
| §22 Konteks singkat                    | §10 PROJECT_CONTEXT v1                     |

**Pembagian lapisan MealOps:**

- **Rust (`mealops-core`):** model instans/solusi, evaluator cepat dengan forward time slack, konstruktif, local search, ALNS, GA memetic (paralel dengan rayon, RNG per thread diturunkan dari seed utama), solver exact enumerasi + branch-and-bound, decoder produksi, dan simulator eksekusi Monte Carlo.
- **Python:** generator data sintetis, loader Solomon + BKS, **validator independen**, harness benchmark, statistik (Wilcoxon diimplementasikan sendiri lalu diverifikasi terhadap SciPy), dan analisis Monte Carlo (interval Wilson, common random numbers).
- **Go:** API domain, snapshot skenario, pengajuan run dan simulasi, AI gateway.
- **Next.js:** peta rute, Gantt produksi, robustness, perbandingan, asisten what-if.
