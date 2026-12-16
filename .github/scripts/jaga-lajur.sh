#!/usr/bin/env bash
# Penjaga lajur push ke main (LAB-ADR-016 §2).
#
#   jaga-lajur.sh asal-pr <sha>            cetak "true" bila commit berasal dari PR yang di-merge ke main
#   jaga-lajur.sh periksa <before> <sha>   gagal bila ada commit tanpa PR yang keluar dari lajur Konten
#
# Butuh GH_TOKEN (pull-requests: read) dan GITHUB_REPOSITORY; `periksa` butuh riwayat git lengkap.
set -euo pipefail

readonly LAJUR_KONTEN='^(unit|belajar|kanal)/'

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

periksa() {
  local sebelum="$1" sesudah="$2" commit luar dari_pr gagal=0
  # --first-parent: riwayat yang dibawa merge commit dinilai lewat merge commit-nya.
  # quotePath=false: nama berkas non-ASCII tidak diberi tanda kutip, jadi pola tetap cocok.
  for commit in $(git rev-list --reverse --first-parent "${sebelum}..${sesudah}"); do
    luar=$(git -c core.quotePath=false diff --no-renames --name-only "${commit}^1" "$commit" |
      grep -Ev "$LAJUR_KONTEN" || true)
    if [[ -z "$luar" ]]; then
      echo "OK ${commit:0:7}: hanya lajur Konten"
      continue
    fi
    dari_pr=$(asal_pr "$commit")
    if [[ "$dari_pr" == true ]]; then
      echo "OK ${commit:0:7}: lewat PR"
    else
      echo "GAGAL ${commit:0:7}: tanpa PR, menyentuh:"
      sed 's/^/  /' <<<"$luar"
      gagal=1
    fi
  done
  return "$gagal"
}

case "${1:-}" in
asal-pr) asal_pr "${2:?sha}" ;;
periksa) periksa "${2:?before}" "${3:?sha}" ;;
*)
  echo "pakai: $0 asal-pr <sha> | periksa <before> <sha>" >&2
  exit 2
  ;;
esac
