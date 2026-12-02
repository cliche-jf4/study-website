#!/bin/sh
set -e
export PATH="$PATH:/c/Users/farza/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin"
HERE=/d/studywebsite/study-lantern
LIB=/c/Users/farza/lemo-opuscar
cd "$LIB"

for SLUG in bio-01-life-process phy-01-forces-and-shape; do
  echo "=== BUILDING $SLUG ==="
  OUT="$HERE/out/$SLUG"
  VID="$HERE/videos/$SLUG"
  mkdir -p "$OUT" "$VID"
  node core/render/events.mjs "$HERE" --q "note=$SLUG" --out "$OUT/events.json"
  node core/render/readcheck.mjs "$HERE" --q "note=$SLUG"
  node core/render/video.mjs "$HERE" --q "note=$SLUG" --fps 30 --workers 3 --out "$OUT/video.mp4"
  sh core/render/mux.sh "$OUT/video.mp4" "$OUT/mix.wav" "$VID/$SLUG.mp4" 30 1
  TP=16.5
  [ "$SLUG" = "phy-01-forces-and-shape" ] && TP=20.2
  node core/render/still.mjs "$HERE" "$TP" --q "note=$SLUG&nosub=1" --prefix "poster_" --out "$OUT"
  mv -f "$OUT/poster_${TP}.jpg" "$VID/poster.jpg"
done
echo "ALL PILOT VIDEOS COMPLETE"
