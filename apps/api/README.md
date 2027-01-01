# api — API Lab

Satu aplikasi NestJS untuk seluruh Lab, satu modul per proyek (LAB-ADR-018). Tidak pernah menghitung hal berat: job dimasukkan ke antrean dan dikerjakan `apps/worker`.

| Rute                         | Isi                                                            |
| ---------------------------- | -------------------------------------------------------------- |
| `GET /healthz`               | Proses hidup, versi image; tanpa menyentuh database            |
| `GET /readyz`                | 503 bila database tidak terjangkau; untuk monitor eksternal    |
| `POST /hello/jobs`           | Ajukan `lab.stats.summary`; 202 + `Location`, 422 bila ditolak |
| `GET /hello/jobs/:id`        | Keadaan terkini satu job                                       |
| `GET /hello/jobs/:id/events` | SSE: snapshot lengkap setiap perubahan, ditutup saat terminal  |
| `POST /belajar/entries`      | Simpan nilai dan catatan belajar; id yang sama dilewati        |
| `GET /belajar/entries`       | Kiriman setelah `?after=<posisi>`, 500 per halaman             |

Dua rute `/belajar` hanya untuk pemilik situs: wajib `Authorization: Bearer <LAB_BELAJAR_KODE>`. Tanpa variabel itu keduanya membalas 503 dan rute lain tetap jalan.

Galat selalu berbentuk `{"error": "..."}`.

| Variabel            | Arti                                                            |
| ------------------- | --------------------------------------------------------------- |
| `DATABASE_URL`      | Database antrean (wajib)                                        |
| `LAB_WEB_ORIGINS`   | Origin portal untuk CORS, dipisah koma; bawaan `localhost:3000` |
| `PORT`              | Bawaan 8080                                                     |
| `LAB_CONTRACTS_DIR` | Folder skema payload; bawaan dicari ke atas dari cwd            |
| `LAB_BELAJAR_KODE`  | Kode pribadi pembuka `/belajar/entries`, minimal 20 karakter    |

```bash
just db-up && just migrasi
just api      # terminal 1
just worker   # terminal 2
id=$(curl -s localhost:8080/hello/jobs -H 'content-type: application/json' -d '{"n":1000000,"seed":42}' | jq -r .id)
curl -N localhost:8080/hello/jobs/$id/events
```

Migrasi (`dist/migrate.js`) adalah langkah terpisah sebelum api dan worker dimulai.
