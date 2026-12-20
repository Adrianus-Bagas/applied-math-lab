#!/usr/bin/env bash
# Penjaga lajur perubahan main (LAB-ADR-016 §2).
#
#   jaga-lajur.sh asal-pr <sha>            cetak "true" bila commit berasal dari PR yang di-merge ke main
#   jaga-lajur.sh periksa <before> <sha>   gagal bila ada commit yang masuk tanpa PR
#   jaga-lajur.sh konten <dasar> <sha>     gagal bila perubahan keluar dari lajur Konten
#
# asal-pr dan periksa butuh GH_TOKEN (pull-requests: read) dan GITHUB_REPOSITORY.
set -euo pipefail

# PROGRESS dan CHANGELOG ikut lajur Konten supaya thread bisa ditutup tanpa laptop (U09).
readonly POLA_KONTEN='^((unit|belajar|kanal)/|docs/(PROGRESS|CHANGELOG)\.md$)'
# Dijalankan VPS atau mengatur repo, jadi tetap lewat PR yang ditinjau.
readonly POLA_RUNNER='^(kanal|belajar)/((pipeline|tools)/|(.*/)?\.gitignore$|.*\.sh$)'

asal_pr() {
  local jumlah
  # GitHub kadang terlambat mengaitkan commit dengan PR-nya, jadi "tidak ada" dicoba ulang.
  for coba in 1 2 3 4; do
    jumlah=$(gh api "repos/${GITHUB_REPOSITORY}/commits/$1/pulls" \
      --jq '[.[] | select(.merged_at != null and .base.ref == "main")] | length')
    if ((jumlah > 0)); then
      echo true
      return
    fi
    ((coba == 4)) || sleep "${JEDA:-10}"
  done
  echo false
}

# Semua perubahan main lewat PR; commit tanpa PR berarti ruleset dilewati atau nonaktif.
periksa() {
  local sebelum="$1" sesudah="$2" commit gagal=0
  # --first-parent: riwayat yang dibawa merge commit dinilai lewat merge commit-nya.
  for commit in $(git rev-list --reverse --first-parent "${sebelum}..${sesudah}"); do
    if [[ "$(asal_pr "$commit")" == true ]]; then
      echo "OK ${commit:0:7}: lewat PR"
    else
      echo "GAGAL ${commit:0:7}: masuk main tanpa PR"
      gagal=1
    fi
  done
  return "$gagal"
}

# PR dari branch konten/* di-merge otomatis tanpa ditinjau, jadi isinya dibatasi.
konten() {
  local berkas luar=()
  # -z: nama berkas apa adanya. --no-renames: memindahkan kode ke folder konten tetap terlihat.
  while IFS= read -r -d '' berkas; do
    if [[ "$berkas" == kanal/tools/postingan.py ]]; then continue; fi
    if [[ ! "$berkas" =~ $POLA_KONTEN || "$berkas" =~ $POLA_RUNNER ]]; then luar+=("$berkas"); fi
  done < <(git diff -z --no-renames --name-only "$1" "$2")
  if ((${#luar[@]} > 0)); then
    echo "GAGAL: branch konten/* hanya boleh menyentuh konten. Pakai branch lain untuk:"
    printf '  %s\n' "${luar[@]}"
    return 1
  fi
  echo "OK: hanya konten"
}

case "${1:-}" in
asal-pr) asal_pr "${2:?sha}" ;;
periksa) periksa "${2:?before}" "${3:?sha}" ;;
konten) konten "${2:?dasar}" "${3:?sha}" ;;
*)
  echo "pakai: $0 asal-pr <sha> | periksa <before> <sha> | konten <dasar> <sha>" >&2
  exit 2
  ;;
esac
