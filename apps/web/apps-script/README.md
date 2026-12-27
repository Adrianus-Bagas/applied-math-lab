# Penerima laporan lembar kegiatan

Form di `/lembar/<nama>/lapor` mengirim satu laporan ke skrip Google Apps Script ([`Code.gs`](Code.gs)), lalu skrip menulisnya sebagai satu baris di Google Spreadsheet (U33). Tidak ada database dan tidak ada layanan lain. Isi spreadsheet tidak masuk repo publik (PROJECT_CONTEXT §3.3).

## Memasang (sekali saja, di komputer)

1. Buat spreadsheet kosong di [sheets.new](https://sheets.new). Namanya bebas, dan jangan dibagikan ke siapa pun.
2. Buka **Ekstensi → Apps Script** (_Extensions → Apps Script_). Hapus isi berkas `Code.gs` yang ada di sana, tempel seluruh isi [`Code.gs`](Code.gs), lalu simpan.
3. Buka **Terapkan → Deployment baru** (_Deploy → New deployment_). Di "Pilih jenis" (_Select type_), pilih **Aplikasi web** (_Web app_), lalu isi:
   - Jalankan sebagai (_Execute as_): **Saya** (_Me_)
   - Yang memiliki akses (_Who has access_): **Siapa saja** (_Anyone_), bukan "Siapa saja yang memiliki akun Google"
4. Tekan **Terapkan** (_Deploy_), lalu beri izin dengan akunmu sendiri. Izin yang diminta seharusnya hanya untuk spreadsheet tempat skrip ini dipasang. Kalau yang diminta semua spreadsheet, batalkan: anotasi `@OnlyCurrentDoc` belum ikut tertempel.
5. Salin URL aplikasi web (berakhiran `/exec`) dan buka di jendela penyamaran. Hasilnya harus `{"ok":true}`, dan tab "Laporan lembar" muncul di spreadsheet.
6. Isi `REPORT_URL` di [`worksheet-report.ts`](../src/lib/worksheet-report.ts) dengan URL itu. URL ini bukan rahasia, karena browser setiap pengisi form memang harus mengetahuinya.

## Memperbarui skrip

Tempel `Code.gs` yang baru, lalu **Terapkan → Kelola deployment → Edit → Versi baru → Terapkan** (_Deploy → Manage deployments → Edit → New version → Deploy_). Jangan memakai "Deployment baru", karena alamatnya berubah dan form masih mengirim ke skrip lama.

## Kolom

| Kolom            | Isi                                           |
| ---------------- | --------------------------------------------- |
| Waktu            | Saat laporan diterima, WIB                    |
| Lembar           | Nama lembar, misalnya `weton`                 |
| Kelas            | `4 ke bawah`, `5` sampai `8`, `9 ke atas`     |
| Sebelum, Sesudah | 1–4; kosong berarti anak tidak mengisinya     |
| Langkah terakhir | 1 Tebak, 2 Hitung, 3 Coba, 4 Jelaskan         |
| Penjelasan       | Kalimat anak; kosong berarti tidak dituliskan |

Kolom boleh ditambah di sebelah kanan. Urutan tujuh kolom pertama jangan diubah, karena skrip menulis berdasarkan urutan.

## Penyaring

Alamat skrip terbuka untuk umum, jadi skrip memeriksa ulang semuanya dan tidak percaya pada form:

- pilihan di luar daftar, tautan, email, nomor HP, dan penjelasan di atas 300 huruf ditolak;
- bot yang mengisi kotak tersembunyi mendapat balasan "berhasil", tetapi laporannya dibuang;
- kiriman ulang dengan id yang sama tidak menambah baris;
- paling banyak 100 baris per jam.

Laporan palsu yang isinya wajar tetap bisa lolos. Baca hasilnya sebagai cerita, bukan statistik.

## Menutup form

Kosongkan `REPORT_URL`: ajakan di halaman lembar hilang dan halaman form menampilkan "sedang ditutup". Kalau skripnya sendiri yang dibanjiri kiriman, arsipkan deployment-nya lewat **Kelola deployment**.

## Menambah lembar

Tambahkan namanya ke `WORKSHEETS` di `Code.gs` dan `worksheet-report.ts` (tes gagal kalau keduanya berbeda), buat `app/lembar/<nama>/lapor/page.tsx`, lalu perbarui skrip yang terpasang.

## Kalau bermasalah

| Gejala                                                                        | Yang perlu dicek                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Google belum memverifikasi aplikasi ini" (_Google hasn't verified this app_) | Wajar untuk skrip buatan sendiri. Pastikan akun yang tertulis di sana akunmu, lalu pilih Lanjutan (_Advanced_) untuk meneruskan.                                                                                         |
| "Aplikasi ini diblokir" (_This app is blocked_)                               | Google memblokir skrip yang meminta izin luas dan belum diverifikasi. Pastikan komentar pembuka yang memuat `@OnlyCurrentDoc` ikut tertempel, simpan, lalu ulangi langkah 3.                                             |
| Langkah 5 menampilkan `{"ok":false,"error":"…"}`                              | Skrip tidak bisa membuka spreadsheet. Pastikan skrip dibuat dari menu Ekstensi di spreadsheet itu, bukan dari script.google.com. Kalau sudah benar, skripnya yang perlu disesuaikan: kirim pesan galatnya ke thread U33. |
| Langkah 5 menampilkan halaman masuk Google                                    | Aksesnya belum "Siapa saja". Perbaiki lewat Kelola deployment.                                                                                                                                                           |
| Form selalu menjawab "belum terkirim"                                         | Buka URL `/exec` seperti langkah 5, lalu lihat menu **Eksekusi** (_Executions_) di Apps Script untuk pesan galatnya.                                                                                                     |
