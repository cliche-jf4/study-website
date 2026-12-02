#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/c/Users/farza/lemo-opuscar}
export LIB
FFDIR="/c/Users/farza/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin"
[ -d "$FFDIR" ] && export PATH="$FFDIR:$PATH"
PY="$LIB/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$LIB/.venv/bin/python"

SLUGS="${*:-bio-01-life-process phy-01-forces-and-shape}"

for SLUG in $SLUGS; do
  SPEC="$HERE/notes/$SLUG.json"
  OUT="$HERE/out/$SLUG"
  VID="$HERE/videos/$SLUG"
  mkdir -p "$OUT" "$VID"

  "$PY" "$HERE/tools/build_voice.py" --spec "$SPEC"
  "$PY" "$HERE/tools/mix_note.py" --spec "$SPEC"

  cd "$LIB"
  node core/render/events.mjs "$HERE" --q "note=$SLUG" --out "$OUT/events.json"
  node core/render/readcheck.mjs "$HERE" --q "note=$SLUG"
  node core/render/video.mjs "$HERE" --q "note=$SLUG" --fps 30 --workers 3 --out "$OUT/video.mp4"
  sh core/render/mux.sh "$OUT/video.mp4" "$OUT/mix.wav" "$VID/$SLUG.mp4" 30 1

  TPOSTER=16.5
  [ "$SLUG" = "phy-01-forces-and-shape" ] && TPOSTER=20.2
  node core/render/still.mjs "$HERE" "$TPOSTER" --q "note=$SLUG&nosub=1" --prefix "poster_" --out "$OUT"
  mv -f "$OUT/poster_${TPOSTER}.jpg" "$VID/poster.jpg"
done
