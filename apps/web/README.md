# web — portal Lab

Next.js statis. Halaman dibangun saat CI dan disajikan GitHub Pages; data diambil browser langsung dari `apps/api` (LAB-ADR-017 §3). Karena itu tidak ada SSR, route handler, middleware, atau rewrite.

```bash
just db-up && just migrasi
just api       # terminal 1
just worker    # terminal 2
just dev-web   # terminal 3, http://localhost:3000
just build-web # situs statis di apps/web/out
```

`/belajar` dan `/belajar/<id>` dibangun dari `unit/*.toml` dan `belajar/materi/` lewat `@lab/lesson` (U14); modul yang tidak bisa dikonversi menggagalkan build. Halamannya boleh diindeks mesin pencari sejak audit hak cipta (U21).

Nilai dan catatan (U63) hanya tampil di perangkat yang kode pribadinya sudah dipasang lewat `/belajar/perangkat`. Isian disimpan di `localStorage` dulu, lalu dikirim ke `apps/api` dan dicoba lagi sampai berhasil (`src/lib/study-log.ts`). Pengunjung biasa tidak melihat apa pun, dan kodenya tidak pernah ikut build.

`/lembar/weton` menyajikan lembar kegiatan (U23). PDF dan gambar pratinjaunya di `public/lembar/` dicetak dari kanvas di Claude, tidak dibangun saat CI; bila isinya berubah, ganti keduanya bersama-sama.

Form laporannya di `/lembar/weton/lapor` (U33) mengirim ke Google Apps Script, bukan ke `apps/api`. Alamat skripnya adalah `REPORT_URL` di `src/lib/worksheet-report.ts`; kalau kosong, form tertutup. Cara memasang skrip dan arti kolomnya: [`apps-script/README.md`](apps-script/README.md).

`NEXT_PUBLIC_API_URL` mengganti alamat API saat build; bawaannya `localhost:8080` di dev dan domain `api.` di produksi. `NEXT_PUBLIC_REPORT_URL` mengganti alamat skrip laporan saat build, untuk mencoba form tanpa mengisi spreadsheet yang asli.
