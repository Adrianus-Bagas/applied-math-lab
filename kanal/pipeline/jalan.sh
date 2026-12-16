#!/usr/bin/env bash
# Runner pipeline MUI (T10c). Satu-satunya pintu masuk untuk Hermes:
#   sudo -u mui /home/mui/applied-math-lab/kanal/pipeline/jalan.sh <perintah> [ep] [arg]
#
#   status  <ep>             tampilkan ~/status/<ep>.yaml
#   tandai  <ep> <tahap>     set tahap mesin status (gerbang manual)
#   vo      <ep> [S<n>]      (T14) rekam VO via API ElevenLabs -> media jeda -> Drive -> audio ke Telegram
#                            tanpa S<n>: hanya scene yang belum direkam; dengan S<n>: rekam ulang scene itu
#                            lalu gabung cues -> push HANYA episodes/<ep>/cues.json ke branch vps/hasil (LAB-ADR-016 §2)
#   draf    <ep> [Scene]     git pull + VO dari Drive -> media cek --layar -> -ql per scene -> klip ke Telegram
#   final   <ep>             antrekan render final (diproses cron _malam)
#   batal   <ep>             keluarkan dari antrean
#   antrean                  daftar antrean malam
#   jadwal                   (T15c) jadwal tayang + tahap tiap episode (docs/jadwal.yaml + ~/status)
#   _pengingat               (cron Senin 00:13 UTC = 07:13 WIB) yang perlu tindakan 14 hari ke depan -> Telegram
#   bersih  <ep>             hapus cache render, keluaran & VO episode di VPS (arsip Drive tidak tersentuh)
#   _malam                   (cron 16:07 UTC = 23:07 WIB) -qh + Shorts + thumbnail + postingan -> Drive -> tautan ke Telegram -> bersihkan
#
# Semua argumen divalidasi (daftar putih). Job berat jalan di latar, satu per satu (flock).
# Rahasia di /home/mui/applied-math-lab/kanal/.env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, ELEVENLABS_API_KEY.
set -euo pipefail
umask 077
export HOME=/home/mui TZ=Asia/Jakarta
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
REPO="$HOME/applied-math-lab/kanal"; STATUS="$HOME/status"; ANTRE="$HOME/antrean"; LOG="$HOME/log"
KUNCI="$HOME/.pipeline.lock"
TAHAP_SAH="ide lds naskah verifikasi vo animasi render_draf qa render_final paket unggah"
CABANG_HASIL="vps/hasil"
mkdir -p "$STATUS" "$ANTRE" "$LOG"
cd "$REPO"
source tools/lingkungan.sh   # media_uv: Python + Manim dari ../media
[[ -f .env ]] && { set -a; source .env; set +a; }

# ---------- validasi ----------
tolak() { echo "DITOLAK: $*" >&2; exit 2; }
CMD="${1:-}"; EP="${2:-}"; ARG="${3:-}"
cek_ep() {
  [[ "$EP" =~ ^[a-z][a-z0-9_]{1,30}$ ]] || tolak "nama episode tidak sah"
  # episode baru: berkas mungkin baru di-push, tarik repo dulu sebelum menolak
  [[ -f "episodes/$EP/$EP.py" ]] || git pull --ff-only -q || true
  [[ -f "episodes/$EP/$EP.py" ]] || tolak "episodes/$EP/$EP.py tidak ada (sudah di-push?)"
  PY="episodes/$EP/$EP.py"
}
cek_naskah() {  # tahap vo: <ep>.py belum ada, cukup naskah.txt
  [[ "$EP" =~ ^[a-z][a-z0-9_]{1,30}$ ]] || tolak "nama episode tidak sah"
  [[ -f "episodes/$EP/naskah.txt" ]] || git pull --ff-only -q || true
  [[ -f "episodes/$EP/naskah.txt" ]] || tolak "episodes/$EP/naskah.txt tidak ada (sudah di-push?)"
}
cek_sfx() {  # SceneVO.efek() melewati berkas yang hilang tanpa pesan, jadi harus dicek sebelum render
  local n
  for n in kartu pop whoosh; do [[ -s "sfx/$n.mp3" ]] || return 1; done
}
daftar_scene() { grep -oP '^class \KS[0-9]+\w*(?=\()' "$PY" | grep -v Shorts | sort -t S -k2,2n || true; }
daftar_shorts() { grep -oP '^class \K\w*Shorts\w*(?=\()' "$PY" || true; }

# ---------- Telegram & status ----------
tg() { curl -sS --max-time 300 -o /dev/null "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN:?}/$@"; }
tg_pesan() { tg sendMessage --form-string "chat_id=${TELEGRAM_CHAT_ID:?}" --form-string "text=$1"; }
tg_audio() { tg sendAudio --form-string "chat_id=$TELEGRAM_CHAT_ID" --form-string "caption=$2" -F "audio=@$1"; }
tg_video() { tg sendVideo --form-string "chat_id=$TELEGRAM_CHAT_ID" --form-string "caption=$2" \
  --form-string supports_streaming=true -F "video=@$1"; }
status_set() {
  local f="$STATUS/$EP.yaml"
  printf 'episode: %s\ntahap: %s\ndiperbarui: %s\ncatatan: "%s"\n' \
    "$EP" "$1" "$(date -Iseconds)" "${2:-}" > "$f"
  rclone copyto "$f" "gdrive:MUI/$EP/status.yaml" -q || true
}
gagal() {
  tg_pesan "❌ $CMD $EP gagal (baris $1). Potongan log:
$(tail -n 25 "${MUI_LOG:-/dev/null}" 2>/dev/null)" || true
}
latar() {  # lepas dari sesi Hermes; hasil dikirim ke Telegram
  local log="$LOG/$(date +%Y%m%d-%H%M%S)-$1-$EP.log"
  MUI_LOG="$log" setsid nohup "$0" "_$1" "$EP" "$ARG" > "$log" 2>&1 < /dev/null &
  echo "Dimulai: $1 $EP ${ARG} — hasil dikirim ke Telegram (log $log)"
}
tarik() {
  git pull --ff-only -q
  media_uv true   # samakan lingkungan dengan media/uv.lock
  cek_sfx || tools/arsip.sh sfx
  cek_sfx || { echo "efek suara di sfx/ tidak lengkap (cek gdrive:MUI/sfx)"; return 1; }
  tools/arsip.sh turun "$EP"
}
drive_url() {  # ID folder diambil dari daftar isi induknya (--stat tidak memuat ID folder di Drive)
  rclone lsjson --dirs-only "gdrive:MUI/$EP" 2>/dev/null | python3 -c '
import json,sys
d=[x for x in json.load(sys.stdin) if x.get("Name")==sys.argv[1] and x.get("ID")]
print("https://drive.google.com/drive/folders/"+d[0]["ID"] if d else "")' "$1" || true
}
kirim_cues() {  # satu-satunya push dari VPS: cues.json ke branch vps/hasil, tanpa menyentuh salinan kerja
  # Dikerjakan langsung di objek git (indeks sementara): main di VPS tetap bersih, jadi `git pull --ff-only` aman.
  # Claude memindahkan isinya ke main lalu menghapus branch-nya; push berikutnya mulai lagi dari main.
  local f="kanal/episodes/$EP/cues.json" tmp induk blob pohon baru
  tmp=$(mktemp -d) || return 1
  (
    trap 'rm -rf "$tmp"' EXIT
    git fetch -q --prune origin || exit 1
    induk=$(git rev-parse -q --verify "refs/remotes/origin/$CABANG_HASIL") ||
      induk=$(git rev-parse --verify origin/main) || exit 1
    if git cat-file -e "$induk:$f" 2>/dev/null; then git show "$induk:$f" > "$tmp/cues.json" || exit 1; fi
    tools/arsip.sh gabung "$EP" "$tmp/cues.json" > /dev/null || exit 1
    export GIT_INDEX_FILE="$tmp/indeks"
    git read-tree "$induk" || exit 1
    blob=$(git hash-object -w "$tmp/cues.json") || exit 1
    git update-index --add --cacheinfo "100644,$blob,$f" || exit 1
    pohon=$(git write-tree) || exit 1
    [[ "$pohon" != "$(git rev-parse "$induk^{tree}")" ]] || { echo "cues $EP tidak berubah"; exit 0; }
    baru=$(git -c user.name="MUI VPS" -c user.email="mui-vps@users.noreply.github.com" \
      commit-tree "$pohon" -p "$induk" -m "cues $EP: VO ${ARG:-semua} (mui vo)") || exit 1
    git push -q origin "$baru:refs/heads/$CABANG_HASIL" || exit 1
    echo "cues $EP di-push ke $CABANG_HASIL (${baru:0:7})"
  )
}
bersih() { rm -rf "media/videos/$EP" "media/images/$EP" "keluaran/$EP" "vo/$EP"; }

# ---------- tahap ----------
case "$CMD" in
  status) cek_ep; cat "$STATUS/$EP.yaml" 2>/dev/null || echo "belum ada status untuk $EP" ;;
  tandai)
    cek_ep; [[ " $TAHAP_SAH " == *" $ARG "* ]] || tolak "tahap: $TAHAP_SAH"
    status_set "$ARG" "ditandai manual"; echo "$EP -> $ARG" ;;
  vo)
    cek_naskah
    if [[ -n "$ARG" ]]; then
      [[ "$ARG" =~ ^S[0-9]{1,2}$ ]] && grep -q "^## $ARG\b" "episodes/$EP/naskah.txt" || tolak "scene $ARG tidak ada di naskah"
    fi
    latar vo ;;
  draf)
    cek_ep
    if [[ -n "$ARG" ]]; then
      [[ "$ARG" =~ ^[A-Za-z][A-Za-z0-9_]{1,40}$ ]] && grep -q "^class $ARG(" "$PY" || tolak "scene tidak ada di $PY"
    fi
    latar draf ;;
  final)
    cek_ep
    cek_sfx || tools/arsip.sh sfx > /dev/null 2>&1 || true
    cek_sfx || tolak "efek suara di sfx/ tidak lengkap (cek gdrive:MUI/sfx)"
    touch "$ANTRE/$EP"; status_set render_final "antre malam"; echo "$EP masuk antrean malam" ;;
  batal) cek_ep; rm -f "$ANTRE/$EP"; echo "$EP keluar dari antrean" ;;
  antrean) ls -1 "$ANTRE" 2>/dev/null || true ;;
  jadwal) git pull --ff-only -q || true; python3 tools/jadwal.py --status "$STATUS" ;;
  _pengingat)
    git pull --ff-only -q || true
    p=$(python3 tools/jadwal.py --status "$STATUS" --pengingat)
    [[ -n "$p" ]] && tg_pesan "$p" || true ;;
  bersih)
    cek_ep; exec 9>"$KUNCI"; flock -n 9 || tolak "ada job berjalan"
    bersih; echo "cache $EP dihapus" ;;

  _draf)
    cek_ep; trap 'gagal $LINENO' ERR
    exec 9>"$KUNCI"; flock -n 9 || { tg_pesan "⏳ Ada job lain berjalan; draf $EP dibatalkan."; exit 1; }
    status_set render_draf "$ARG"
    tarik
    if [[ -z "$ARG" ]]; then
      tg_pesan "🔎 media cek $EP --layar:
$(media_uv media cek kanal "$EP" --layar 2>&1 | tail -n 30)"
      SC=$(daftar_scene)
    else SC="$ARG"; fi
    for s in $SC; do
      media_uv manim -ql --progress_bar none "$PY" "$s"
      f=$(ls -t media/videos/"$EP"/*/"$s".mp4 | head -1)
      tg_video "$f" "$EP · $s (draf -ql)"
    done
    status_set qa
    tg_pesan "✅ Draf $EP selesai. Revisi → minta Claude, lalu 'draf $EP <Scene>'. Lolos QA → 'final $EP'." ;;

  _vo)
    cek_naskah; trap 'gagal $LINENO' ERR
    exec 9>"$KUNCI"; flock -n 9 || { tg_pesan "⏳ Ada job lain berjalan; vo $EP dibatalkan."; exit 1; }
    export MUI_CUES=vo   # cues.json ke vo/<ep>/ (Drive), repo VPS tetap bersih
    status_set vo "rekam ${ARG:-semua}"
    git pull --ff-only -q; media_uv true
    tools/arsip.sh turun "$EP" || true   # episode baru: folder Drive belum ada
    rek=$(media_uv media vo kanal "$EP" $ARG 2>&1) || { tg_pesan "❌ vo $EP:
$rek"; exit 1; }
    tg_pesan "🎙️ $rek"
    if [[ -n "$ARG" ]]; then SC="$ARG"
    else SC=$(grep -oP '^## \KS[0-9]+' "episodes/$EP/naskah.txt"); fi
    jv=$(media_uv media jeda kanal "$EP" $ARG 2>&1) || { tg_pesan "❌ media jeda $EP:
$(echo "$jv" | tail -n 15)"; exit 1; }
    tools/arsip.sh naik "$EP" > /dev/null
    tg_pesan "⏱️ media jeda $EP:
$(echo "$jv" | grep -E '^S[0-9]+:|mengalir' )"
    for s in $SC; do
      [[ -f "vo/$EP/$s.wav" ]] || continue
      ffmpeg -y -loglevel error -i "vo/$EP/$s.wav" -b:a 96k "$LOG/$EP-$s.mp3"
      tg_audio "$LOG/$EP-$s.mp3" "$EP · $s"; rm -f "$LOG/$EP-$s.mp3"
    done
    cs=$(kirim_cues 2>&1) || cs="❌ push cues gagal: $(echo "$cs" | tail -n 5)"
    status_set vo "take siap ${ARG:-semua}"
    tg_pesan "✅ VO $EP di Drive · $cs
Ulang satu scene: 'mui vo $EP S<n>'. Lolos → minta Claude menulis animasi $EP." ;;

  _malam)
    exec 9>"$KUNCI"; flock 9
    for f in "$ANTRE"/*; do
      [[ -e "$f" ]] || continue
      e=$(basename "$f"); rm -f "$f"
      l="$LOG/$(date +%Y%m%d-%H%M%S)-final-$e.log"
      MUI_LOG="$l" nice -n 19 "$0" _final "$e" > "$l" 2>&1 || true
    done ;;
  _final)
    cek_ep; trap 'gagal $LINENO' ERR
    tg_pesan "🌙 Render final $EP dimulai."
    tarik
    tools/produksi.sh episode "$EP" "$(daftar_scene | tr '\n' ' ')"
    for s in $(daftar_shorts); do
      tools/produksi.sh shorts "$EP" "$s"
      tools/produksi.sh bakar "$EP" "$s"
    done
    grep -q '^class Thumbnail(' "$PY" && media_uv manim -qh -s --progress_bar none "$PY" Thumbnail
    # gambar postingan jawaban (1:1) bila ada kelas Post<ep> di tools/postingan.py (nama tanpa peka huruf besar)
    post=$(grep -oiP "^class \KPost${EP}(?=\()" tools/postingan.py | head -1 || true)
    [[ -n "$post" ]] && media_uv manim -qh -s -r 1080,1080 --progress_bar none tools/postingan.py "$post"
    dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "keluaran/$EP/$EP.mp4" | awk '{printf "%d:%02d", $1/60, $1%60}')
    tools/arsip.sh naik "$EP"
    url=$(drive_url render); [[ -n "$url" ]] || url="gdrive:MUI/$EP/render (tautan gagal dibuat)"
    bersih
    status_set paket "final $dur"
    tg_pesan "✅ Final $EP ($dur) + Shorts + thumbnail${post:+ + postingan} di Drive:
$url
Berikutnya: paket unggah + postingan." ;;

  *) tolak "perintah: status|tandai|vo|draf|final|batal|antrean|bersih|jadwal" ;;
esac
