# shellcheck shell=bash
# Di-source skrip kanal. Manim dan alat VO berasal dari proyek uv media/ di akar monorepo (U05).
KANAL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Jalankan perintah di lingkungan media/. Extra `render` wajib di setiap panggilan: tanpa itu
# `uv run` menganggap Manim tidak dibutuhkan dan mencopotnya.
media_uv() { uv run -q --project "$KANAL/../media" --extra render --locked "$@"; }
