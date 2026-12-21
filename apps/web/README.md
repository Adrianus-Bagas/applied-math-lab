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

`NEXT_PUBLIC_API_URL` mengganti alamat API saat build; bawaannya `localhost:8080` di dev dan domain `api.` di produksi.
