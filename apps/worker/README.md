# worker — komputasi Lab

Mengerjakan job dari tabel `lab_jobs`, satu per satu (LAB-ADR-010, LAB-ADR-018).

- `src/pekerja.ts` — pengendali: klaim, heartbeat, timeout, retry, reaper.
- `src/komputasi.ts` + `src/thread.ts` — thread tempat job dihitung. Job boleh memblokir tanpa mengganggu heartbeat.
- `src/pekerjaan/` — satu berkas per jenis job. Matematikanya di `packages/matematika`, bukan di sini.

Menambah jenis job:

1. Skema payload di `contracts/jobs/<kind>.v1.schema.json`.
2. Penangan di `src/pekerjaan/`, daftarkan di `index.ts`. Hasilnya harus deterministik terhadap payload, karena job bisa dijalankan lebih dari sekali.
3. Lempar `GalatPermanen` untuk kegagalan yang tidak akan sembuh bila diulang.
