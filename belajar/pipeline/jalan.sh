#!/usr/bin/env bash
# Runner pipeline Belajar Matematika Terapan (T04). Satu-satunya pintu masuk untuk Hermes:
#   sudo -u bmt /home/bmt/belajar-matematika-terapan/pipeline/jalan.sh <perintah> [arg] [arg2]
#
#   pdf    <KODE>            git pull -> latexmk -> PDF ke Telegram      (P1-M1, cek-cepat-P, ...)
#   video  <vid> [Scene]     git pull -> Manim -ql per scene -> klip ke Telegram (draf, QA)
#   cek    <vid> [Scene]     git pull -> tools/cek_layar.py (Manim --dry_run, tanpa render) -> laporan ke Telegram
#   final  <vid>             git pull -> Manim -qh semua scene + gabung -> video ke Telegram
#   daftar                   daftar materi (KODE) dan video yang ada di repo
#   rencana                  (T05) kiriman email 3 minggu ke depan + kesiapan (tex, video di Drive, terkirim)
#   kirim  <KODE>            (T05) kirim email materi SEKARANG (susulan/manual), dicatat terkirim
#   uji-email [KODE]         (T05) email [UJI] (bawaan cek-cepat-P), tidak dicatat
#   _pdf / _video / _final   tahap latar (dipanggil runner sendiri)
#   _siapkan / _kirim        (T05) cron: H-1 19.00 WIB buat PDF + cek + render final video qa = true yang belum di Drive;
#                            Senin & Kamis 05.30 WIB kirim (pipeline/cron.bmt)
#
# Semua argumen divalidasi (daftar putih). Job berat jalan di latar, satu per satu (flock).
# Rahasia di /home/bmt/belajar-matematika-terapan/.env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
#   SMTP_USER, SMTP_PASS (app password Gmail), EMAIL_KE (opsional). Drive: remote rclone "gdrive" milik bmt.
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
tarik() { git pull --ff-only -q; uv sync -q; }
kunci() { exec 9>"$KUNCI"; flock -n 9 || { tg_pesan "⏳ Ada job lain berjalan; $CMD $A1 dibatalkan."; exit 1; }; }
# Email terjadwal menunggu job lain (render final ±20 menit) alih-alih batal.
kunci_tunggu() { exec 9>"$KUNCI"; flock -w 2400 9 || { tg_pesan "❌ $CMD: kunci pipeline tertahan >40 menit."; exit 1; }; }
kirim_py() { uv run --no-sync python tools/kirim.py "$@"; }
# render final + arsip Drive + Telegram (dipakai `bmt final` dan render otomatis H-1 untuk video qa = true)
render_final() {
  local v="$1" hasil
  hasil=$(nice -n 19 tools/video.sh final "$v" | tail -1)
  # Drive dulu (tautan email diambil dari sini), baru Telegram (batas bot 50 MB)
  rclone copyto "keluaran/$v/$v.mp4" "${BMT_REMOTE:-gdrive:BMT}/video/$v.mp4" -q
  tg_video "keluaran/$v/$v.mp4" "🎬 $v final 1080p60 · $(git log -1 --format=%h)" \
    || tg_pesan "Video $v tidak terkirim ke Telegram (>50 MB?); ada di Drive BMT/video."
  tg_pesan "✅ Final $v: $hasil · Drive BMT/video/$v.mp4 (tautan otomatis masuk email)"
  rm -rf "media/videos/$v"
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
  video) cek_vid; latar video ;;
  cek) cek_vid; latar cek ;;
  final) cek_vid; [[ -z "$A2" ]] || tolak "final tanpa scene"; latar final ;;
  daftar)
    git pull --ff-only -q || true
    echo "Materi:"; ls -1 materi 2>/dev/null | sed 's/^/  /'
    echo "Cek Cepat:"; ls -1 cek-cepat/*.tex 2>/dev/null | xargs -rn1 basename | sed 's/\.tex$//; s/^/  /'
    echo "Video:"; for d in video/*/; do n=$(basename "$d"); [[ -f "$d/$n.py" ]] && echo "  $n: $(tools/video.sh scene "$n" | tr '\n' ' ')"; done ;;
  rencana) git pull --ff-only -q || true; kirim_py rencana ;;
  kirim) cek_kode; latar kirim_manual ;;
  uji-email) A1="${A1:-cek-cepat-P}"; cek_kode; A2=uji; latar kirim_manual ;;

  _pdf)
    cek_kode; trap 'gagal $LINENO' ERR; kunci; tarik
    hasil=$(tools/pdf.sh "$A1")
    tg_dok "keluaran/$A1.pdf" "📄 $A1 · $(git log -1 --format=%h) · $hasil" ;;
  _cek)
    cek_vid; trap 'gagal $LINENO' ERR; kunci; tarik
    tg_pesan "🔎 cek_layar $A1 ${A2}:
$(uv run python tools/cek_layar.py "$A1" $A2 2>&1 | tail -n 40 || true)" ;;
  _video)
    cek_vid; trap 'gagal $LINENO' ERR; kunci; tarik
    tg_pesan "🔎 cek_layar $A1 ${A2}:
$(uv run python tools/cek_layar.py "$A1" $A2 2>&1 | tail -n 40 || true)"
    for f in $(tools/video.sh draf "$A1" $A2); do tg_video "$f" "🎬 $A1 · $(basename "$f" .mp4) (draf -ql)"; done
    tg_pesan "✅ Draf $A1 selesai. Revisi → minta Claude, lalu 'bmt video $A1 <Scene>'. Lolos → 'bmt final $A1'." ;;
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
  *) tolak "perintah: pdf <KODE> | video <vid> [Scene] | cek <vid> [Scene] | final <vid> | daftar | rencana | kirim <KODE> | uji-email [KODE]" ;;
esac
