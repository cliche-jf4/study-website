#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/c/Users/farza/lemo-opuscar}
export LIB
FFDIR="/c/Users/farza/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin"
[ -d "$FFDIR" ] && export PATH="$FFDIR:$PATH"
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/out/raw"
"$PY" "$HERE/voice.py"
"$PY" "$HERE/asr.py" "$HERE/lines.json" "$HERE/voices"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/music/score.py"
"$PY" "$HERE/mix.py"
node "$HERE/export_cues.mjs"
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_en.srt"
node core/render/readcheck.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/unit5-pressure-crisis.mp4" 24 0
node core/render/still.mjs "$HERE" 6.85 --q "poster=1" --prefix poster_ --out "$HERE/out"
mv -f "$HERE/out/poster_6.85.jpg" "$HERE/poster.jpg"
