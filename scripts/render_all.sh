#!/usr/bin/env bash
# render_all.sh — render the whole 3:55 hand-drawn MV on this phone and encode it to 24 fps mp4.
#
#   bash scripts/render_all.sh                 # everything: whatever is missing, then encode
#   bash scripts/render_all.sh --status        # only print progress, render nothing
#   bash scripts/render_all.sh --from-shot=7 --to-shot=9     # just S7..S9 (1-based, inclusive)
#   bash scripts/render_all.sh --from-frame=1295 --to-frame=1550   # any [from,to) frame range
#   bash scripts/render_all.sh --no-encode     # frames only
#   bash scripts/render_all.sh --encode-only   # assume frames are there, just run ffmpeg
#
# (called through `bash` on purpose: the file may not have the +x bit on /sdcard.)
# Resumable: a frame that exists in $FRAMES (and is bigger than MIN bytes, so a black frame does not
# count as done) is skipped, so Ctrl-C / a crash / the App being killed costs at most one segment.
# Everything is driven through scripts/shoot.mjs, which closes and reopens the headless page every
# CHUNK frames (default 1) so the software GL renderer cannot accumulate and get us LMK-killed.
#
# Knobs (env): RES=.5 Q=.9 CHUNK=1 SEG=240 GUARD=700 FRAMES=out/frames MP4=out/xihuanni-mv.mp4
set -u -o pipefail
cd "$(dirname "$0")/.." || exit 1

FPS=24
RES="${RES:-1}"             # .5 is NOT usable: p5.brush tears the frame at res<1
NOPLATE="${NOPLATE:-0}"      # 1 = never bake static plates (works around software-GL shader failures)
Q="${Q:-.9}"
CHUNK="${CHUNK:-1}"
SEG="${SEG:-240}"        # frames per shoot.mjs call (each call restarts the browser)
GUARD="${GUARD:-700}"    # MB of MemAvailable we insist on before starting a segment
FRAMES="${FRAMES:-out/frames}"
MP4="${MP4:-out/xihuanni-mv.mp4}"
AUDIO="assets/song.m4a"
MIN=6000                 # bytes; smaller than this is a blank/black JPEG, not a frame
TOTAL=5650               # 235.4 s * 24 fps
DUR=235.4

DO_ENCODE=1
STATUS=0
FROM_SHOT=1
TO_SHOT=14
FROM_FRAME=""
TO_FRAME=""

for a in "$@"; do
  case "$a" in
    --status)      STATUS=1 ;;
    --no-encode)   DO_ENCODE=0 ;;
    --encode-only) DO_ENCODE=2 ;;
    --from-shot=*) FROM_SHOT="${a#*=}" ;;
    --to-shot=*)   TO_SHOT="${a#*=}" ;;
    --from-frame=*) FROM_FRAME="${a#*=}" ;;
    --to-frame=*)   TO_FRAME="${a#*=}" ;;
    -h|--help)     sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown argument: $a"; exit 2 ;;
  esac
done

# Frame-range mode: what the CI matrix uses — one job per shard (see scripts/shards.mjs).
# Half-open [FROM_FRAME, TO_FRAME), same as shoot.mjs --from/--to and missing().
FRAME_MODE=0
if [ -n "$FROM_FRAME" ] || [ -n "$TO_FRAME" ]; then
  FRAME_MODE=1
  FROM_FRAME="${FROM_FRAME:-0}"
  TO_FRAME="${TO_FRAME:-$TOTAL}"
  case "${FROM_FRAME}${TO_FRAME}" in
    *[!0-9]*) echo "--from-frame/--to-frame must be non-negative integers"; exit 2 ;;
  esac
  if [ "$FROM_FRAME" -ge "$TO_FRAME" ] || [ "$TO_FRAME" -gt "$TOTAL" ]; then
    echo "bad frame range $FROM_FRAME-$TO_FRAME (need 0 <= from < to <= $TOTAL)"; exit 2
  fi
fi

# Shot starts, straight out of STORYBOARD.md / the scenes' shots([[t0, ...]]) calls.
SHOTS=(0 12.30 23.99 33.85 53.97 75.40 86.23 106.20 127.74 145.52 161.64 174.01 197.50 218.00 235.42)
NAMES=(S1 S2 S3 S4 S5 S6 S7 S8 S9 S10 S11 S12 S13 S14)
NF=${#NAMES[@]}

sec2f() { awk -v s="$1" -v f="$FPS" 'BEGIN { printf "%d", s * f + 0.5 }'; }
f2t()   { awk -v i="$1" -v f="$FPS" 'BEGIN { printf "%d:%05.2f", int(i / f / 60), i / f - 60 * int(i / f / 60) }'; }
avail() { awk '/MemAvailable/ { printf "%d", $2 / 1024; exit }' /proc/meminfo 2>/dev/null || echo 0; }

# How many frames of [s,e) are still missing (or too small to be a real frame)?
missing() {
  local s=$1 e=$2 i f sz n=0
  for ((i = s; i < e; i++)); do
    f=$(printf '%s/f%05d.jpg' "$FRAMES" "$i")
    sz=$(stat -c '%s' "$f" 2>/dev/null)
    case "$sz" in ''|*[!0-9]*) sz=0 ;; esac
    if [ "$sz" -lt "$MIN" ]; then n=$((n + 1)); fi
  done
  echo "$n"
}

mkdir -p "$FRAMES" out

if [ "$STATUS" = "1" ]; then
  echo "frames in $FRAMES (target $TOTAL, min ${MIN} B)"
  have=0
  for ((k = 0; k < NF; k++)); do
    a=$(sec2f "${SHOTS[$k]}"); b=$(sec2f "${SHOTS[$((k + 1))]}")
    m=$(missing "$a" "$b"); tot=$((b - a)); h=$((tot - m))
    have=$((have + h))
    printf '  %-3s %5d-%5d  %s--%s  %4d/%-4d %s\n' "${NAMES[$k]}" "$a" "$b" \
      "$(f2t "$a")" "$(f2t "$b")" "$h" "$tot" "$([ "$m" -gt 0 ] && echo "($m missing)")"
  done
  printf 'total %d/%d frames (%.1f%%)\n' "$have" "$TOTAL" "$(awk -v h="$have" -v t="$TOTAL" 'BEGIN { print 100 * h / t }')"
  exit 0
fi

encode() {
  if [ ! -f "${FRAMES}/f00000.jpg" ]; then echo "no frames to encode"; exit 1; fi
  local have
  have=$(ls "$FRAMES"/f*.jpg 2>/dev/null | wc -l)
  local audio=()
  if [ -f "$AUDIO" ]; then audio=(-i "$AUDIO" -c:a aac -b:a 192k -shortest); else
    echo "!! $AUDIO missing — encoding video only"
  fi
  echo "encoding $have frames → $MP4"
  ffmpeg -y -hide_banner -loglevel warning -framerate "$FPS" -i "$FRAMES/f%05d.jpg" "${audio[@]}" \
    -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart -t "$DUR" "$MP4" || {
      echo "!! ffmpeg failed (out of memory is the usual reason here: try a shorter range, or encode on a PC)"
      exit 1
    }
  ls -lh "$MP4"
}

if [ "$DO_ENCODE" = "2" ]; then encode; exit 0; fi

# Render [s,e) in SEG-sized slices, retrying a failed slice once.
# 0 = every frame of the slice is there, 1 = gave up (exit 130 on Ctrl-C).
render_span() {
  local s=$1 e=$2 seg_missing av ok rc try w
  seg_missing=$(missing "$s" "$e")
  if [ "$seg_missing" -eq 0 ]; then return 0; fi
  # Do not start a segment when the phone is already tight: that is how the App got killed twice.
  for ((w = 0; w < 30; w++)); do
    av=$(avail)
    if [ "$av" -ge "$GUARD" ]; then break; fi
    echo "   only ${av} MB free (< ${GUARD}) — waiting 15 s"
    sleep 15
  done
  echo "   frames $s-$e ($seg_missing to render)"
  ok=0
  for ((try = 1; try <= 2; try++)); do
    node scripts/shoot.mjs --from="$s" --to="$e" --fps="$FPS" --res="$RES" --q="$Q" \
      --chunk="$CHUNK" --out="$FRAMES" --guard="$GUARD" ${NOPLATE:+$([ "$NOPLATE" != "0" ] && echo --noplate)}
    rc=$?
    if [ "$rc" -eq 0 ]; then ok=1; break; fi
    if [ "$rc" -eq 130 ]; then echo "interrupted"; exit 130; fi
    echo "   shoot.mjs exited $rc (try $try/2) — see ${FRAMES}/failed.txt"
    if [ "$try" -eq 1 ]; then
      echo "   sleeping 30 s, then retrying this segment once"
      sleep 30
    fi
  done
  if [ "$ok" -ne 1 ]; then
    echo "!! segment $s-$e failed twice. Frames already rendered are kept."
    echo "   Check ${FRAMES}/failed.txt, then simply run this script again: it resumes where it stopped."
    echo "   If the failures are all blank frames, the GL context is being lost: lower memory pressure"
    echo "   (close the App's other sessions), try RES=.4, or re-run just that shot with --from-shot."
    return 1
  fi
  return 0
}

# Render every missing frame of [s,e), SEG frames per slice.
render_range() {
  local s i=$1 e=$2
  for ((s = i; s < e; s += SEG)); do
    i=$((s + SEG)); if [ "$i" -gt "$e" ]; then i=$e; fi
    render_span "$s" "$i" || return 1
  done
  return 0
}

t_start=$(date +%s)

if [ "$FRAME_MODE" = "1" ]; then
  m=$(missing "$FROM_FRAME" "$TO_FRAME")
  echo "== frames $FROM_FRAME-$TO_FRAME ($(f2t "$FROM_FRAME")--$(f2t "$TO_FRAME")) — $m missing"
  if [ "$m" -gt 0 ]; then render_range "$FROM_FRAME" "$TO_FRAME" || exit 1; fi
else
  left=$(missing 0 "$TOTAL")
  if [ "$left" -lt "$TOTAL" ]; then echo "resuming: $TOTAL - $left = $((TOTAL - left)) frames already done, $left to go"; fi
  for ((k = 0; k < NF; k++)); do
    n=$((k + 1))
    if [ "$n" -lt "$FROM_SHOT" ] || [ "$n" -gt "$TO_SHOT" ]; then continue; fi
    a=$(sec2f "${SHOTS[$k]}"); b=$(sec2f "${SHOTS[$((k + 1))]}")
    m=$(missing "$a" "$b")
    if [ "$m" -eq 0 ]; then echo "-- ${NAMES[$k]} ($((b - a)) frames) already done, skipping"; continue; fi
    echo "== ${NAMES[$k]} $a-$b ($(f2t "$a")--$(f2t "$b")) — $m missing"
    render_range "$a" "$b" || exit 1
  done
fi

left=$(missing 0 "$TOTAL")
echo "rendered in $(( ($(date +%s) - t_start) / 60 )) min; $left frame(s) still missing"
if [ "$DO_ENCODE" = "1" ]; then
  if [ "$left" -gt 0 ]; then
    echo "!! not every frame is there yet — run this script again, then --encode-only"
    exit 1
  fi
  encode
fi
