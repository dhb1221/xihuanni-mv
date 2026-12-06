#!/usr/bin/env bash
# verify.sh — acceptance check for the deliverable, runnable locally and in CI.
#
#   bash scripts/verify.sh                      # out/frames + out/xihuanni-mv.mp4
#   bash scripts/verify.sh <framesDir> <mp4>
#
# Checks, in this order:
#   1. how many frames exist (target 5650) and how many are suspiciously small
#      (<10 kB is a black / half-painted JPEG; >600 kB is usually a torn frame)
#   2. a 24-tile contact sheet (every ~236th frame = one every ~9.8 s) → out/sheet.jpg
#   3. ffprobe: duration 235.4 s, 1920x1080, 24/1 fps, an audio stream
# Exit code 0 only if every hard check passes.
set -u -o pipefail
cd "$(dirname "$0")/.." || exit 1

FRAMES="${1:-out/frames}"
MP4="${2:-out/xihuanni-mv.mp4}"
TOTAL=5650
DUR=235.4
MIN=6000        # render_all.sh uses this to decide "not rendered yet"
SMALL=10000     # below this a JPEG is black / nearly black
BIG=650000      # above this the tile packing usually broke (torn frame)
FAIL=0

awk_num() { awk -v a="$1" -v b="$2" 'BEGIN { exit !(a < b) }'; }

echo "== frames"
have=$(ls "$FRAMES"/f*.jpg 2>/dev/null | wc -l)
echo "   $have / $TOTAL frames in $FRAMES"
if [ "$have" -lt "$TOTAL" ]; then
  echo "!! $((TOTAL - have)) frame(s) missing"
  node -e '
    const fs = require("fs"), MIN = 6000, d = process.argv[1];
    const bad = [];
    for (let i = 0; i < 5650; i++) {
      const f = d + "/f" + String(i).padStart(5, "0") + ".jpg";
      let sz = 0; try { sz = fs.statSync(f).size; } catch {}
      if (sz < MIN) bad.push(i + (sz ? "(" + sz + "B)" : "(-)"));
      if (bad.length >= 30) break;
    }
    console.log("   first missing/blank: " + bad.join(" "));
  ' "$FRAMES" || true
  FAIL=1
else
  echo "   smallest / largest (kB):"
  ls -l "$FRAMES"/f*.jpg | awk '{ s = $5; if (s < mn || !mn) mn = s; if (s > mx) mx = s; n++; t += s }
    END { printf "   min %d kB  max %d kB  avg %d kB  total %.2f GB\n", mn / 1024, mx / 1024, t / n / 1024, t / 1073741824 }'
  small=$(node -e '
    const fs = require("fs"), SMALL = 10000, d = process.argv[1];
    const bad = [];
    for (let i = 0; i < 5650; i++) {
      const f = d + "/f" + String(i).padStart(5, "0") + ".jpg";
      let sz = 0; try { sz = fs.statSync(f).size; } catch {}
      if (sz > 0 && sz < SMALL) bad.push(i + ":" + (sz / 1024).toFixed(1) + "k");
    }
    console.log(bad.join(" "));
  ' "$FRAMES")
  big=$(node -e '
    const fs = require("fs"), BIG = 650000, d = process.argv[1];
    const bad = [];
    for (let i = 0; i < 5650; i++) {
      const f = d + "/f" + String(i).padStart(5, "0") + ".jpg";
      let sz = 0; try { sz = fs.statSync(f).size; } catch {}
      if (sz > BIG) bad.push(i + ":" + (sz / 1024).toFixed(0) + "k");
    }
    console.log(bad.join(" "));
  ' "$FRAMES")
  if [ -n "$small" ]; then echo "!! black-ish frames (< ${SMALL} B): $small"; FAIL=1; else echo "   no black frames (< ${SMALL} B)"; fi
  if [ -n "$big" ]; then echo "?? unusually large frames (> ${BIG} B), check the sheet: $big"; else echo "   no oversized frames (> ${BIG} B)"; fi
fi

echo "== contact sheet"
mkdir -p out
ffmpeg -y -hide_banner -loglevel warning -framerate 24 -i "$FRAMES/f%05d.jpg" \
  -vf "select='not(mod(n\,236))',scale=480:-1,tile=6x4" -frames:v 1 out/sheet.jpg || {
  echo "!! could not build out/sheet.jpg"; FAIL=1; }
[ -f out/sheet.jpg ] && echo "   out/sheet.jpg ($(stat -c %s out/sheet.jpg) B)"

echo "== mp4"
if [ ! -f "$MP4" ]; then
  echo "!! $MP4 does not exist"
  exit 1
fi
ffprobe -v error -show_entries format=duration,size,bit_rate \
  -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate \
  -of default=noprint_wrappers=1 "$MP4" | sed 's/^/   /'

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$MP4")
audio=$(ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 "$MP4")
wh=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$MP4")
fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$MP4")
if awk -v d="$dur" -v t="$DUR" 'BEGIN { exit !((d < t - 0.4) || (d > t + 0.4)) }'; then
  echo "!! duration ${dur}s is not ${DUR}s"; FAIL=1
else
  echo "   duration ${dur}s OK"
fi
if [ -z "$audio" ]; then echo "!! no audio stream"; FAIL=1; else echo "   audio ${audio} OK"; fi
if [ "$wh" != "1920,1080" ]; then echo "!! video is ${wh}, expected 1920,1080"; FAIL=1; else echo "   size ${wh} OK"; fi
if [ "$fps" != "24/1" ]; then echo "!! fps ${fps}, expected 24/1"; FAIL=1; else echo "   fps ${fps} OK"; fi

echo "== result"
if [ "$FAIL" = "0" ]; then echo "PASS"; else echo "FAIL — see !! lines above"; fi
exit "$FAIL"
