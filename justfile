set dotenv-load
# Applied Math Lab: semua perintah pengembangan.
# Jalankan `just` tanpa argumen untuk melihat daftar resep.

set shell := ["bash", "-euo", "pipefail", "-c"]

default:
    @just --list

# ---------- setup ----------

# Pasang dependensi Node dan Python persis sesuai lockfile
setup: setup-node setup-mealops setup-media

# Dependensi Node
setup-node:
    pnpm install --frozen-lockfile

# ---------- format (mengubah file) ----------

# Rapikan format TypeScript, Markdown, JSON, YAML, dan Python MealOps
fmt:
    pnpm format
    {{ mealops }} ruff format services/mealops/py
    {{ mealops }} ruff check --select I --fix services/mealops/py

# ---------- lint (read-only, dipakai CI) ----------

# Periksa format dan lint semua bagian tanpa mengubah file
lint: lint-web lint-ts lint-konten lint-mealops lint-media lint-misc

# Portal membaca tipe @lab/matematika dari dist-nya
build-web-deps:
    pnpm --filter "web^..." build

lint-web: build-web-deps
    pnpm --filter web lint
    pnpm --filter web typecheck

# Aplikasi TypeScript Lab selain portal, beserta paket @lab/* yang dipakainya
ts := "--filter ingest... --filter api... --filter worker..."

# Paket saling membaca tipe dari dist, jadi build mendahului typecheck dan test
build-ts:
    pnpm {{ ts }} build

lint-ts: build-ts
    pnpm {{ ts }} typecheck

# Prettier untuk Markdown, JSON, YAML, dan TS di seluruh repo
lint-misc:
    pnpm format:check

# ---------- test ----------

# Jalankan semua test
test: test-web test-ts test-konten test-mealops test-media

test-web: build-web-deps
    pnpm --filter web test

# Situs statis di apps/web/out, sama dengan yang dikirim ke GitHub Pages
build-web: build-web-deps
    pnpm --filter web build

# Butuh Docker (Postgres sekali pakai) atau LAB_TES_PG_URL
test-ts: build-ts
    pnpm {{ ts }} test

# ---------- CI per bahasa ----------
# Gabungan semua resep ci-* HARUS sama dengan `check`.
# Setiap job GitHub Actions memanggil tepat satu resep ini.

ci-web: lint-web lint-misc test-web

ci-ts: lint-ts lint-misc test-ts

# unit/*.toml, paket pemeriksanya, dan otomasi/ (LAB-ADR-016 §3)
ci-konten: lint-konten lint-misc test-konten periksa-unit periksa-kunci periksa-modul

# services/mealops/py
ci-mealops: lint-mealops test-mealops

# toolkit media/ (proyek uv sendiri, LAB-ADR-016 §1)
ci-media: lint-media test-media

# ---------- gabungan ----------

# Semua pemeriksaan yang juga dijalankan CI
check: lint test periksa-unit periksa-kunci periksa-modul

# ---------- Postgres dev ----------

compose_dev := "docker compose -f infrastructure/compose.dev.yaml"

# Nyalakan Postgres dev dan tunggu sampai sehat
db-up:
    {{ compose_dev }} up -d --wait

# Matikan Postgres dev (data tetap ada di volume)
db-down:
    {{ compose_dev }} down

# Hapus total, termasuk data
db-reset:
    {{ compose_dev }} down -v

# Shell psql ke DB dev
db-psql:
    {{ compose_dev }} exec postgres psql -U lab -d lab_dev

# ---------- ingest L1 (U03b) ----------

# CLI ingest di laptop, misalnya: just lab-data ambil dsda (butuh `just db-up`)
[positional-arguments]
lab-data *args: build-ts
    {{ compose_dev }} exec postgres psql -U lab -d lab_dev -tAc "select 1 from pg_database where datname='lab_data'" | grep -q 1 || {{ compose_dev }} exec postgres createdb -U lab lab_data
    LAB_DATA_DIR="$PWD/.lab-data" LAB_DATA_DATABASE_URL=postgres://lab:lab@127.0.0.1:5432/lab_data node apps/ingest/dist/main.js "$@"

# ---------- API + worker TypeScript (U17) ----------

# Terapkan migrasi antrean ke DB dev (butuh `just db-up`)
migrasi: build-ts
    node apps/api/dist/migrate.js

# API Lab di :8080
api: build-ts
    node apps/api/dist/main.js

# Worker komputasi (Ctrl+C: menunggu job berjalan selesai)
worker: build-ts
    node --max-old-space-size=1024 apps/worker/dist/main.js

# ---------- portal ----------

# Portal di :3000, memanggil API di :8080 (`just api` + `just worker`)
dev-web: build-web-deps
    pnpm --filter web dev

# ---------- Stack Docker lokal (L0.6) ----------

compose := "docker compose -f infrastructure/compose.yaml"

# Bangun image api + worker lalu jalankan stack, API di :8080
stack-up:
    {{ compose }} up -d --build

# Hentikan stack (data Postgres tetap ada di volume)
stack-down:
    {{ compose }} down

# Status container dan healthcheck
stack-ps:
    {{ compose }} ps -a

# Ikuti log, misalnya: just stack-logs worker
stack-logs *services:
    {{ compose }} logs -f {{ services }}

# ---------- MealOps Python (rujukan untuk port U15; proyek uv sendiri) ----------

# Dijalankan dari root repo: mealops.schema membaca dan menulis contracts/ relatif terhadap cwd
mealops := "uv run --project services/mealops/py"

setup-mealops:
    uv sync --project services/mealops/py --locked

lint-mealops:
    {{ mealops }} ruff format --check services/mealops/py
    {{ mealops }} ruff check services/mealops/py
    {{ mealops }} mypy --config-file services/mealops/py/pyproject.toml services/mealops/py/src
    {{ mealops }} python -m mealops.schema --check

test-mealops:
    {{ mealops }} pytest services/mealops/py

# Generate ulang JSON Schema instans dan solusi dari model Pydantic (MO-ADR-009)
schema:
    {{ mealops }} python -m mealops.schema

# Instans sintetis MealOps: just gen 42  atau  just gen 42 --params p.json
gen seed *args:
    {{ mealops }} python -m mealops.generator --seed {{ seed }} {{ args }}

# ---------- unit (U05) dan otomasi (U08) ----------

konten := '--filter "@lab/otomasi..." --filter "@lab/lesson..."'

# otomasi/ dan packages/lesson membaca tipe @lab/unit dari dist-nya
build-konten:
    pnpm {{ konten }} build

lint-konten: build-konten
    pnpm {{ konten }} typecheck

test-konten: build-konten
    pnpm {{ konten }} test

# \kunci di modul Belajar vs kunci.ts (U08d); menjalankan kode konten, jadi tidak pernah di VPS
periksa-kunci *KODE: build-konten
    node otomasi/dist/main.js kunci {{ KODE }}

# Modul Belajar → HTML untuk portal (U14): perintah LaTeX tak dikenal, kunci atau SVG yang kurang
periksa-modul *KODE: build-konten
    node packages/lesson/dist/main.js periksa {{ KODE }}

# TikZ di modul → gambar-<n>.svg di foldernya; butuh TeX Live dan poppler (pdftocairo)
gambar-modul *KODE: build-konten
    node packages/lesson/dist/main.js gambar {{ KODE }}

# Cek mesin satu modul sebelum push: kompilasi + struktur (media tex), unit, kunci, dan konversi HTML
cek-modul KODE: periksa-unit (periksa-kunci KODE) (gambar-modul KODE) (periksa-modul KODE)
    uv run -q --locked --project media media tex {{ KODE }}

# Periksa unit/*.toml; KONTEN_DASAR = SHA pembanding supaya id permanen tidak hilang
periksa-unit:
    pnpm --filter @lab/unit build
    node packages/unit/dist/main.js --dasar "${KONTEN_DASAR:-}"

# ---------- toolkit media/ (U04) ----------

# Dependensi media/ tanpa Manim (cukup untuk tes dan cek timing)
setup-media:
    uv sync --project media --locked

lint-media:
    uv run --project media ruff format --check media
    uv run --project media ruff check media

test-media:
    uv run --project media pytest media

# Cek timing episode/video tanpa render: just media cek kanal cabai
media *args:
    uv run --project media media {{ args }}
