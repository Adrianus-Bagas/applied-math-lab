#!/usr/bin/env bash
# Runner pipeline Belajar Matematika Terapan (T04). Satu-satunya pintu masuk untuk Hermes:
#   sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh <perintah> [arg] [arg2]
#
#   pdf    <KODE>            git pull -> latexmk -> PDF ke Telegram      (P1-M1, cek-cepat-P, ...)
#   vo     <vid> [S<n>]      (T05b) naskah -> ElevenLabs (vo_api) -> jeda_vo -> Drive BMT/vo/<vid>/ -> audio ke Telegram
#                            -> commit + push HANYA video/<vid>/cues.json. Tanpa S<n>: scene yang belum direkam;
#                            dengan S<n>: rekam ulang scene itu (kredit terpakai lagi)
#   video  <vid> [Scene]     git pull + VO dari Drive -> cek timing + layar -> Manim -ql per scene -> klip ke Telegram (draf, QA)
#   cek    <vid> [Scene]     git pull -> tools/cek_timing.py + tools/cek_layar.py (tanpa render) -> laporan ke Telegram
#   final  <vid>             git pull + VO dari Drive -> Manim -qh semua scene + gabung (+ loudnorm bila ber-VO) -> Drive + Telegram
#   daftar                   daftar materi (KODE) dan video yang ada di repo
#   rencana                  (T05) kiriman email 3 minggu ke depan + kesiapan (tex, video di Drive, terkirim)
#   kirim  <KODE>            (T05) kirim email materi SEKARANG (susulan/manual), dicatat terkirim
#   uji-email [KODE]         (T05) email [UJI] (bawaan cek-cepat-P), tidak dicatat
#   status                   (T-OTO) status siklus: draf / catatan / siap / terkirim + video, penyangga
#   catatan <KODE|vid> <teks…> (T-OTO) simpan catatan materi/video -> umpan/catatan/, push; diproses tugas harian Claude ±21.40
#   setuju  <KODE>           (T-OTO) setujui draf sebelum batas H-3 (opsional; diam = setuju)
#   lapor   <teks…>          (T-OTO) laporan hasil belajar (mis. Cek Cepat) -> umpan/lapor/, push
#   qa      <vid>            (T-OTO) draf video lolos QA -> qa = true di docs/jadwal.toml, push (final otomatis H-1)
#   _pdf / _video / _final   tahap latar (dipanggil runner sendiri)
#   _pantau                  (T-OTO) cron 30 menit: commit baru di materi/ -> PDF draf ke Drive BMT/draf + Telegram;
#                            naskah.txt baru -> kabar bmt vo; <vid>.py berubah -> draf video ke Telegram
#   _pengingat               (T-OTO) cron harian 19.30 WIB: batas H-3, catatan terbuka, VO/QA tertunda, penyangga
#   _siapkan / _kirim        (T05) cron: H-1 19.00 WIB buat PDF + cek + render final video qa = true yang belum di Drive;
#                            Senin & Kamis 05.30 WIB kirim (pipeline/cron.bmt)
#
# Semua argumen divalidasi (daftar putih). Job berat jalan di latar, satu per satu (flock).
# Rahasia di /home/bmt/belajar-matematika-terapan/.env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
#   SMTP_USER, SMTP_PASS (app password Gmail), EMAIL_KE (opsional), ELEVENLABS_API_KEY (T05b, kunci khusus BMT).
#   Drive: remote rclone "gdrive" milik bmt. Push: deploy key TULIS, dipakai kirim_cues (T05b) dan perintah umpan
#   T-OTO (umpan/**, docs/jadwal.toml untuk qa). Semua urutan git tulis memakai kunci ~/.git.lock.
set -euo pipefail
umask 077
export HOME=/home/bmt TZ=Asia/Jakarta
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
REPO="$HOME/belajar-matematika-terapan"; LOG="$HOME/log"; KUNCI="$HOME/.pipeline.lock"
mkdir -p "$LOG"
cd "$REPO"
[[ -f .env ]] && { set -a; source .env; set +a; }

tolak() { echo "DITOLAK: $*" >&2; exit 2; }
CMD="${1:-}"; A1="${2:-}"; A2="${3:-}"

tg() { curl -sS --max-time 300 -o /dev/null "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN:?}/$@"; }
tg_pesan() { tg sendMessage --form-string "chat_id=${TELEGRAM_CHAT_ID:?}" --form-string "text=$1"; }
tg_audio() { tg sendAudio --form-string "chat_id=$TELEGRAM_CHAT_ID" --form-string "caption=$2" -F "audio=@$1"; }
tg_dok() { tg sendDocument --form-string "chat_id=$TELEGRAM_CHAT_ID" --form-string "caption=$2" -F "document=@$1"; }
tg_video() { tg sendVideo --form-string "chat_id=$TELEGRAM_CHAT_ID" --form-string "caption=$2" \
  --form-string supports_streaming=true -F "video=@$1"; }
gagal() { tg_pesan "❌ bmt $CMD $A1 gagal (baris $1). Potongan log:
$(tail -n 25 "${BMT_LOG:-/dev/null}" 2>/dev/null)" || true; }
latar() {
  local log="$LOG/$(date +%Y%m%d-%H%M%S)-$1-$A1.log"
  BMT_LOG="$log" setsid nohup "$0" "_$1" "$A1" "$A2" > "$log" 2>&1 < /dev/null &
  echo "Dimulai: $1 $A1 ${A2} — hasil dikirim ke Telegram (log $log)"
}
GITKUNCI="$HOME/.git.lock"
# git pull (rebase: commit lokal VPS yang belum ter-push ikut dinaikkan lalu di-push); di bawah kunci git
tarik_git() {
  ( flock -w 120 8 || { echo "kunci git tertahan" >&2; exit 1; }
    git pull --rebase -q || { git rebase --abort 2>/dev/null || true; exit 1; }
    [[ -z "$(git rev-list '@{u}..HEAD' 2>/dev/null)" ]] || git push -q || true
  ) 8>"$GITKUNCI"
}
tarik() { tarik_git; uv sync -q; }
# komit_dorong "<pesan>" <berkas…>: commit berkas itu saja lalu push (deploy key tulis), di bawah kunci git
komit_dorong() {
  local m="$1"; shift
  ( flock -w 120 8 || exit 1
    git add -- "$@"
    git diff --cached --quiet -- "$@" && { echo "tidak berubah"; exit 0; }
    git -c user.name="BMT VPS" -c user.email="bmt-vps@users.noreply.github.com" commit -q -m "$m" -- "$@"
    git pull --rebase -q || { git rebase --abort 2>/dev/null || true; exit 1; }
    git push -q
  ) 8>"$GITKUNCI"
}
# perintah umpan T-OTO: tools/status.py menulis berkas (baris terakhir keluaran = jalurnya), lalu commit + push
umpan() {
  local pesan="$1" out; shift
  tarik_git || echo "⚠️ git pull gagal; memakai salinan lokal"
  out=$(python3 tools/status.py "$@" 2>&1) || { echo "$out"; exit 2; }
  sed '$d' <<<"$out"
  if komit_dorong "$pesan" "$(tail -n1 <<<"$out")" >/dev/null 2>&1; then echo "✓ di repo ($(git rev-parse --short HEAD))"
  else echo "⚠️ tersimpan di VPS, push gagal; dicoba lagi otomatis pada git pull berikutnya"; fi
}
kunci() { exec 9>"$KUNCI"; flock -n 9 || { tg_pesan "⏳ Ada job lain berjalan; $CMD $A1 dibatalkan."; exit 1; }; }
# Email terjadwal menunggu job lain (render final ±20 menit) alih-alih batal.
kunci_tunggu() { exec 9>"$KUNCI"; flock -w 2400 9 || { tg_pesan "❌ $CMD: kunci pipeline tertahan >40 menit."; exit 1; }; }
kirim_py() { uv run --no-sync python tools/kirim.py "$@"; }
DRIVE="${BMT_REMOTE:-gdrive:BMT}"
OPS_RC=(--filter '- *:Zone.Identifier' -q)
# VO (T05b): audio berjeda (*.wav) dari Drive untuk render. Video tanpa naskah.txt tidak butuh apa-apa.
ambil_vo() {
  local v="$1"
  [[ -f "video/$v/naskah.txt" ]] || return 0
  mkdir -p "vo/$v"
  rclone copy "$DRIVE/vo/$v" "vo/$v" --include '*.wav' "${OPS_RC[@]}"
}
# satu-satunya push dari VPS: gabung vo/<vid>/cues.json ke video/<vid>/cues.json, commit, push (deploy key tulis)
kirim_cues() {
  local v="$1" f="video/$1/cues.json"
  python3 - "vo/$v/cues.json" "$f" <<'PY' || return 1
import json, sys
from pathlib import Path
baru, git = Path(sys.argv[1]), Path(sys.argv[2])
c = json.loads(git.read_text()) if git.exists() else {}
c.update(json.loads(baru.read_text()))          # per scene: VO baru menimpa
git.write_text(json.dumps(c, indent=1))
PY
  komit_dorong "cues $v: VO ${A2:-semua} (bmt vo)" "$f" || return 1
  echo "cues $v di-push ($(git rev-parse --short HEAD))"
}
cek_naskah() {  # tahap vo: <vid>.py boleh belum ada, cukup naskah.txt
  [[ "$A1" =~ ^[a-z0-9_]{2,40}$ ]] || tolak "nama video tidak sah"
  [[ -f "video/$A1/naskah.txt" ]] || git pull --ff-only -q || true
  [[ -f "video/$A1/naskah.txt" ]] || tolak "video/$A1/naskah.txt tidak ada (sudah di-push?)"
  if [[ -n "$A2" ]]; then
    [[ "$A2" =~ ^S[0-9]{1,2}$ ]] && grep -q "^## $A2\b" "video/$A1/naskah.txt" || tolak "scene $A2 tidak ada di naskah"
  fi
}
laporan_cek() {  # cek timing (tanpa Manim) + layar (--dry_run) untuk Telegram
  local sc="${2:-}"
  echo "⏱️ cek_timing:"; python3 tools/cek_timing.py "$1" $sc 2>&1 | tail -n 25 || true
  echo; echo "🔎 cek_layar:"; uv run --no-sync python tools/cek_layar.py "$1" $sc 2>&1 | tail -n 30 || true
}
# render final + arsip Drive + Telegram (dipakai `bmt final` dan render otomatis H-1 untuk video qa = true)
render_final() {
  local v="$1" hasil
  ambil_vo "$v"
  hasil=$(nice -n 19 tools/video.sh final "$v" | tail -1)
  # Drive dulu (tautan email diambil dari sini), baru Telegram (batas bot 50 MB)
  rclone copyto "keluaran/$v/$v.mp4" "${BMT_REMOTE:-gdrive:BMT}/video/$v.mp4" -q
  tg_video "keluaran/$v/$v.mp4" "🎬 $v final 1080p60 · $(git log -1 --format=%h)" \
    || tg_pesan "Video $v tidak terkirim ke Telegram (>50 MB?); ada di Drive BMT/video."
  tg_pesan "✅ Final $v: $hasil · Drive BMT/video/$v.mp4 (tautan otomatis masuk email)"
  rm -rf "media/videos/$v" "vo/$v"
}
# draf video -ql semua scene (atau satu) -> Telegram; dipakai `bmt video` dan _pantau
draf_video() {
  local v="$1" sc="${2:-}"
  tg_pesan "$v ${sc}
$(laporan_cek "$v" "$sc")"
  ambil_vo "$v" || tg_pesan "⚠️ VO $v tidak bisa diambil dari Drive; scene mode VO akan gagal (jalankan 'bmt vo $v')."
  for f in $(tools/video.sh draf "$v" $sc); do tg_video "$f" "🎬 $v · $(basename "$f" .mp4) (draf -ql)"; done
  rm -rf "vo/$v"
  tg_pesan "✅ Draf $v selesai. Revisi → 'bmt catatan $v <S<n>: masukan>'. Lolos → 'bmt qa $v' (final otomatis H-1)."
}
cek_kode() {
  [[ "$A1" =~ ^[A-Za-z0-9-]{2,40}$ ]] || tolak "kode tidak sah"
  [[ -f "materi/$A1/$A1.tex" || -f "cek-cepat/$A1.tex" ]] || git pull --ff-only -q || true
  [[ -f "materi/$A1/$A1.tex" || -f "cek-cepat/$A1.tex" ]] || tolak "$A1.tex tidak ada (sudah di-push?)"
}
cek_vid() {
  [[ "$A1" =~ ^[a-z0-9_]{2,40}$ ]] || tolak "nama video tidak sah"
  [[ -f "video/$A1/$A1.py" ]] || git pull --ff-only -q || true
  [[ -f "video/$A1/$A1.py" ]] || tolak "video/$A1/$A1.py tidak ada (sudah di-push?)"
  if [[ -n "$A2" ]]; then
    [[ "$A2" =~ ^[A-Za-z][A-Za-z0-9_]{1,40}$ ]] && grep -q "^class $A2(" "video/$A1/$A1.py" || tolak "scene $A2 tidak ada"
  fi
}

case "$CMD" in
  pdf) cek_kode; latar pdf ;;
  vo) cek_naskah; latar vo ;;
  video) cek_vid; latar video ;;
  cek) cek_vid; latar cek ;;
  final) cek_vid; [[ -z "$A2" ]] || tolak "final tanpa scene"; latar final ;;
  daftar)
    git pull --ff-only -q || true
    echo "Materi:"; ls -1 materi 2>/dev/null | sed 's/^/  /'
    echo "Cek Cepat:"; ls -1 cek-cepat/*.tex 2>/dev/null | xargs -rn1 basename | sed 's/\.tex$//; s/^/  /'
    echo "Video:"; for d in video/*/; do n=$(basename "$d"); [[ -f "$d/$n.py" ]] && echo "  $n: $(tools/video.sh scene "$n" | tr '\n' ' ')"; done ;;
  rencana) git pull --ff-only -q || true; kirim_py rencana ;;
  status) tarik_git >/dev/null 2>&1 || echo "⚠️ git pull gagal; status dari salinan lokal"; python3 tools/status.py status ;;
  catatan)
    [[ "$A1" =~ ^[A-Za-z0-9_-]{2,40}$ ]] || tolak "kode/nama video tidak sah"; [[ $# -ge 3 ]] || tolak "pakai: catatan <KODE|vid> <teks>"
    umpan "umpan: catatan $A1 (bmt catatan)" catat "$A1" "${@:3}" ;;
  setuju) [[ "$A1" =~ ^[A-Za-z0-9-]{2,40}$ ]] || tolak "kode tidak sah"; umpan "umpan: setuju $A1 (bmt setuju)" setuju "$A1" ;;
  lapor) [[ $# -ge 2 ]] || tolak "pakai: lapor <teks>"; umpan "umpan: laporan belajar (bmt lapor)" lapor "${@:2}" ;;
  qa) [[ "$A1" =~ ^[a-z0-9_]{2,40}$ ]] || tolak "nama video tidak sah"; umpan "jadwal: qa = true untuk $A1 (bmt qa)" qa "$A1" ;;
  kirim) cek_kode; latar kirim_manual ;;
  uji-email) A1="${A1:-cek-cepat-P}"; cek_kode; A2=uji; latar kirim_manual ;;

  _pdf)
    cek_kode; trap 'gagal $LINENO' ERR; kunci; tarik
    hasil=$(tools/pdf.sh "$A1")
    tg_dok "keluaran/$A1.pdf" "📄 $A1 · $(git log -1 --format=%h) · $hasil" ;;
  _cek)
    cek_vid; trap 'gagal $LINENO' ERR; kunci; tarik
    tg_pesan "$A1 ${A2}
$(laporan_cek "$A1" "$A2")" ;;
  _video)
    cek_vid; trap 'gagal $LINENO' ERR; kunci; tarik
    draf_video "$A1" "$A2" ;;
  _vo)
    cek_naskah; trap 'gagal $LINENO' ERR; kunci; tarik
    export BMT_CUES=vo   # cues ke vo/<vid>/ dulu, lalu kirim_cues menggabungkannya ke git
    mkdir -p "vo/$A1"
    rclone copy "$DRIVE/vo/$A1" "vo/$A1" "${OPS_RC[@]}" || true   # take lama (video baru: folder belum ada)
    rek=$(python3 tools/vo_api.py "$A1" $A2 2>&1) || { tg_pesan "❌ vo $A1:
$rek"; exit 1; }
    tg_pesan "🎙️ $rek"
    if [[ -n "$A2" ]]; then SC="$A2"; else SC=$(grep -oP '^## \KS[0-9]+' "video/$A1/naskah.txt"); fi
    jv=$(python3 tools/jeda_vo.py "$A1" $A2 2>&1) || { tg_pesan "❌ jeda_vo $A1:
$(echo "$jv" | tail -n 15)"; exit 1; }
    rclone copy "vo/$A1" "$DRIVE/vo/$A1" "${OPS_RC[@]}"
    tg_pesan "⏱️ jeda_vo $A1:
$(echo "$jv" | grep -E '^S[0-9]+:|mengalir')"
    for s in $SC; do
      [[ -f "vo/$A1/$s.wav" ]] || continue
      ffmpeg -y -loglevel error -i "vo/$A1/$s.wav" -b:a 96k "$LOG/$A1-$s.mp3"
      tg_audio "$LOG/$A1-$s.mp3" "$A1 · $s"; rm -f "$LOG/$A1-$s.mp3"
    done
    cs=$(kirim_cues "$A1" 2>&1) || cs="❌ push cues gagal: $(echo "$cs" | tail -n 5)"
    rm -rf "vo/$A1"
    tg_pesan "✅ VO $A1 di Drive BMT/vo/$A1 · $cs
Ulang satu scene: 'bmt vo $A1 S<n>'. Lolos → minta Claude menulis/menyesuaikan animasi $A1." ;;
  _final)
    cek_vid; trap 'gagal $LINENO' ERR; kunci; tarik
    render_final "$A1" ;;

  _kirim_manual)
    cek_kode; trap 'gagal $LINENO' ERR; kunci_tunggu; tarik
    if [[ "$A2" == uji ]]; then tg_pesan "$(kirim_py kirim --kode "$A1" --uji 2>&1 | tail -n 15)"
    else tg_pesan "$(kirim_py kirim --kode "$A1" 2>&1 | tail -n 15)"; fi ;;
  _siapkan|_kirim)
    # dari cron (pipeline/cron.bmt): log bulanan, kabar ke Telegram hanya bila ada yang perlu dilihat
    BMT_LOG="$LOG/kirim-$(date +%Y%m).log"; exec >> "$BMT_LOG" 2>&1
    echo "== $(date '+%F %T') $CMD"
    trap 'gagal $LINENO' ERR; kunci_tunggu
    tarik || echo "git pull/uv sync gagal; pakai salinan repo lokal"   # email tetap jalan walau GitHub bermasalah
    if [[ "$CMD" == _siapkan ]]; then out=$(kirim_py siapkan 2>&1) && rc=0 || rc=$?
    else out=$(kirim_py kirim 2>&1) && rc=0 || rc=$?; fi
    echo "$out"
    [[ "$out" == "Tidak ada kiriman"* || -z "$out" ]] || tg_pesan "$out"
    if [[ "$CMD" == _siapkan ]]; then
      # video kiriman besok yang lolos QA (qa = true di jadwal.toml) tapi belum di Drive -> render final sekarang
      for v in $(kirim_py perlu-final 2>/dev/null || true); do
        [[ "$v" =~ ^[a-z0-9_]{2,40}$ ]] || continue
        A1="$v"; render_final "$v" || { tg_pesan "❌ render otomatis $v gagal; email besok menulis 'menyusul'."; rc=1; }
      done
    fi
    exit "$rc" ;;
  _pantau)
    # cron tiap 30 menit: kabar draf dari commit baru (tugas terjadwal Claude). Job berat jalan → coba lagi nanti.
    BMT_LOG="$LOG/pantau-$(date +%Y%m).log"; exec >> "$BMT_LOG" 2>&1
    exec 9>"$KUNCI"; flock -n 9 || exit 0
    SHA="$HOME/.pantau.sha"; lama=$(cat "$SHA" 2>/dev/null || true)
    tarik || { echo "$(date '+%F %T') git pull/uv sync gagal"; exit 0; }
    baru=$(git rev-parse HEAD)
    [[ -n "$lama" ]] || { echo "$baru" > "$SHA"; echo "pantau mulai di $baru"; exit 0; }
    [[ "$lama" != "$baru" ]] || exit 0
    echo "== $(date '+%F %T') pantau $lama..$baru"
    echo "$baru" > "$SHA"   # dicatat dulu: kegagalan dilaporkan sekali, tidak diulang tiap 30 menit
    trap 'gagal $LINENO' ERR
    git cat-file -e "$lama^{commit}" 2>/dev/null || { tg_pesan "⚠️ pantau: commit $lama tidak dikenal, dilewati"; exit 0; }
    ubah=$(git diff --name-only "$lama" "$baru")
    for k in $(grep -oP '^materi/\K[A-Za-z0-9-]+(?=/)|^cek-cepat/\K[A-Za-z0-9-]+(?=\.tex$)' <<<"$ubah" | sort -u); do
      [[ -f "materi/$k/$k.tex" || -f "cek-cepat/$k.tex" ]] || continue
      if hasil=$(tools/pdf.sh "$k" 2>&1); then
        rclone copyto "keluaran/$k.pdf" "$DRIVE/draf/$k.pdf" -q || hasil="$hasil · ⚠️ Drive gagal"
        tg_dok "keluaran/$k.pdf" "$(python3 tools/status.py keterangan "$k") · $(git log -1 --format=%h -- "materi/$k" "cek-cepat/$k.tex") · ${hasil#* }"
      else
        tg_pesan "❌ PDF draf $k gagal: $(tail -n 8 <<<"$hasil")"
      fi
    done
    # tanggapan Claude atas catatan/laporan (umpan/selesai/*.md baru): bagian "## Tanggapan" ke Telegram
    for f in $(git diff --name-only --diff-filter=A "$lama" "$baru" -- umpan/selesai/); do
      [[ -f "$f" ]] && tg_pesan "✅ $(basename "$f" .md) diproses:
$(awk '/^## Tanggapan/{t=1;next} t' "$f" | head -c 1500)"
    done
    for v in $(grep -oP '^video/\K[a-z0-9_]+(?=/naskah\.txt$)' <<<"$ubah" | sort -u); do
      tg_pesan "$(python3 tools/status.py naskah "$v" 2>&1)"
    done
    for v in $(grep -P '^video/([a-z0-9_]+)/\1\.py$' <<<"$ubah" | cut -d/ -f2 | sort -u); do
      [[ -f "video/$v/$v.py" ]] && draf_video "$v" ""
    done
    exit 0 ;;
  _pengingat)
    BMT_LOG="$LOG/kirim-$(date +%Y%m).log"; exec >> "$BMT_LOG" 2>&1
    echo "== $(date '+%F %T') pengingat"
    tarik_git || echo "git pull gagal; pakai salinan lokal"
    out=$(python3 tools/status.py pengingat 2>&1) || true
    echo "$out"
    [[ -z "$out" ]] || tg_pesan "$out" ;;
  *) tolak "perintah: pdf <KODE> | vo <vid> [S<n>] | video <vid> [Scene] | cek <vid> [Scene] | final <vid> | daftar | rencana | kirim <KODE> | uji-email [KODE] | status | catatan <KODE> <teks> | setuju <KODE> | lapor <teks> | qa <vid>" ;;
esac
