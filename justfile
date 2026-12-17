set dotenv-load
# Applied Math Lab: perintah lintas bahasa.
# Jalankan `just` tanpa argumen untuk melihat daftar resep.

set shell := ["bash", "-euo", "pipefail", "-c"]

default:
    @just --list

# ---------- setup ----------

# Pasang dependensi Python dan Node persis sesuai lockfile
setup: setup-py setup-node setup-media

# Dependensi Python (juga wajib sebelum clippy: PYO3_PYTHON menunjuk ke .venv)
setup-py:
    uv sync --all-packages --locked

# Dependensi Node
setup-node:
    pnpm install --frozen-lockfile

# ---------- format (mengubah file) ----------

# Rapikan format semua bahasa
fmt: fmt-rust fmt-go fmt-py fmt-misc

fmt-rust:
    cargo fmt --all

fmt-go:
    golangci-lint fmt ./...

fmt-py:
    uv run ruff format
    uv run ruff check --select I --fix

fmt-misc:
    pnpm format

# ---------- lint (read-only, dipakai CI) ----------

# Periksa format dan lint semua bahasa tanpa mengubah file
lint: lint-rust lint-go lint-py lint-web lint-ts lint-konten lint-media lint-misc

lint-rust:
    cargo fmt --all --check
    cargo clippy --workspace --all-targets -- -D warnings

lint-go:
    go vet ./...
    golangci-lint run ./...

lint-py:
    uv run ruff format --check
    uv run ruff check
    uv run mypy packages/python/*/src packages/rust/*/python services/*/worker/src services/*/py/src
    uv run python -m mealops.schema --check

# Generate ulang JSON Schema instans MealOps dari model Pydantic (MO-ADR-009)
schema:
    uv run python -m mealops.schema

lint-web: wasm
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

# Bangun ulang extension module PyO3 ke .venv (debug, inkremental)
py-ext:
    uv run maturin develop --uv -m packages/rust/lab-numerics-py/Cargo.toml

# Jalankan semua test
test: test-rust test-go test-py test-web test-ts test-konten test-media

test-rust:
    cargo test --workspace

test-go:
    go test -race -timeout 3m ./...

test-py: py-ext
    uv run pytest

test-web: wasm
    pnpm --filter web test

# Butuh Docker (Postgres sekali pakai) atau LAB_TES_PG_URL
test-ts: build-ts
    pnpm {{ ts }} test

# ---------- WASM (L0.11) ----------

# Harus sama persis dengan wasm-bindgen di Cargo.toml.
wasm_bindgen_version := "0.2.130"
wasm_glue := "apps/web/src/wasm/lab-numerics"
wasm_bin := "apps/web/public/wasm"

# Pasang wasm-bindgen-cli dengan versi yang dipin
wasm-tools:
    cargo install wasm-bindgen-cli --version {{ wasm_bindgen_version }} --locked

# Bangun lab-numerics-wasm: glue JS/TS ke src/wasm, biner .wasm ke public/wasm
wasm:
    cargo build -p lab-numerics-wasm --target wasm32-unknown-unknown --profile wasm-release
    rm -rf {{ wasm_glue }}
    wasm-bindgen target/wasm32-unknown-unknown/wasm-release/lab_numerics_wasm.wasm --target web --omit-default-module-path --out-dir {{ wasm_glue }} --out-name lab_numerics
    mkdir -p {{ wasm_bin }}
    mv {{ wasm_glue }}/lab_numerics_bg.wasm {{ wasm_bin }}/

# ---------- CI per bahasa ----------
# Gabungan semua resep ci-* HARUS sama dengan `check`.
# Setiap job GitHub Actions memanggil tepat satu resep ini.

ci-rust: lint-rust test-rust

ci-go: lint-go test-go

ci-python: lint-py test-py

ci-web: lint-web lint-misc test-web

ci-ts: lint-ts lint-misc test-ts

# unit/*.toml + paket pemeriksanya (LAB-ADR-016 §3)
ci-konten: lint-konten lint-misc test-konten periksa-unit

# toolkit media/ (proyek uv sendiri, LAB-ADR-016 §1)
ci-media: lint-media test-media

# ---------- gabungan ----------

# Semua pemeriksaan yang juga dijalankan CI
check: lint test periksa-unit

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

# Alat dev antrean: just jobq <migrate|status|enqueue ...|show ...>
[positional-arguments]
jobq *args:
    go run ./packages/go/jobqueue/cmd/jobqueuectl "$@"

# ---------- ingest L1 (U03b) ----------

# CLI ingest di laptop, misalnya: just lab-data ambil dsda (butuh `just db-up`)
[positional-arguments]
lab-data *args: build-ts
    {{ compose_dev }} exec postgres psql -U lab -d lab_dev -tAc "select 1 from pg_database where datname='lab_data'" | grep -q 1 || {{ compose_dev }} exec postgres createdb -U lab lab_data
    LAB_DATA_DIR="$PWD/.lab-data" LAB_DATA_DATABASE_URL=postgres://lab:lab@127.0.0.1:5432/lab_data node apps/ingest/dist/main.js "$@"

# ---------- API + worker TypeScript (U17) ----------

# Terapkan migrasi antrean ke DB dev (butuh `just db-up`)
migrasi: build-ts
    node apps/api/dist/migrasi.js

# API Lab di :8080
api: build-ts
    node apps/api/dist/main.js

# Worker komputasi (Ctrl+C: menunggu job berjalan selesai)
worker: build-ts
    node --max-old-space-size=1024 apps/worker/dist/main.js

# ---------- walking skeleton dev (Go + Python, dihapus di akhir U17) ----------

# Jalankan worker hello (Ctrl+C untuk berhenti rapi)
worker-hello:
    uv run python -m hello_worker

# Jalankan hello-api di :8080 (butuh `just db-up`)
api-hello:
    go run ./services/hello/api

# Jalankan lab portal di :3000 (rewrite /api/hello → hello-api :8080)
dev-web: wasm
    pnpm --filter web dev

# ---------- Stack Docker lokal (L0.6) ----------

compose := "docker compose -f infrastructure/compose.yaml"

# Bangun semua image lalu jalankan seluruh stack di :8000
stack-up:
    {{ compose }} up -d --build

# Hentikan stack (data Postgres tetap ada di volume)
stack-down:
    {{ compose }} down

# Status container dan healthcheck
stack-ps:
    {{ compose }} ps -a

# Ikuti log, misalnya: just stack-logs hello-worker
stack-logs *services:
    {{ compose }} logs -f {{ services }}

# Instans sintetis MealOps: just gen 42  atau  just gen 42 --params p.json
gen seed *args:
    uv run python -m mealops.generator --seed {{ seed }} {{ args }}

# ---------- unit (U05) ----------

lint-konten:
    pnpm --filter @lab/unit typecheck

test-konten:
    pnpm --filter @lab/unit test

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
