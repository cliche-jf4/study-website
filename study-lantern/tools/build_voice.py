"""Synthesize Kokoro TTS, resample to 48k, run padded Whisper ASR check, and emit cues.json + subtitles_en.srt."""
import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr
from faster_whisper import WhisperModel

SR = 48000
LIB = Path(os.environ.get("LIB", r"C:\Users\farza\lemo-opuscar"))
PY = sys.executable

VOICE_CAST = {
    "biology": ("bf_emma", "en-gb"),
    "physics": ("bm_lewis", "en-gb"),
}


def norm_words(s: str) -> list[str]:
    return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("'", "").replace("-", " ")).split()


def run_voice(spec_path: Path, project_root: Path):
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    slug = spec["slug"]
    subject = spec["subject"]
    voice, lang = VOICE_CAST.get(subject, ("af_bella", "en-us"))

    out_dir = project_root / "out" / slug
    raw_dir = out_dir / "raw"
    voices_dir = out_dir / "voices"
    vid_dir = project_root / "videos" / slug
    raw_dir.mkdir(parents=True, exist_ok=True)
    voices_dir.mkdir(parents=True, exist_ok=True)
    vid_dir.mkdir(parents=True, exist_ok=True)

    narration = spec["narration"]
    lines = []
    for item in narration:
        lines.append({
            "id": item["id"],
            "text": item["say"],
            "voice": item.get("voice", voice),
            "speed": float(item.get("speed", 0.96)),
            "lang": item.get("lang", lang),
        })

    lines_json = out_dir / "lines.json"
    lines_json.write_text(json.dumps(lines, indent=2), encoding="utf-8")

    # 1. Generate raw 24 kHz WAVs via lemo-opuscar core/tts/tts.py
    subprocess.run([PY, str(LIB / "core/tts/tts.py"), str(lines_json), str(raw_dir)], check=True)

    # 2. Resample to 48 kHz mono float32 & normalize peak to 0.9
    dur = {}
    for item in narration:
        lid = item["id"]
        y, sr = sf.read(raw_dir / f"{lid}.wav", dtype="float32")
        if y.ndim > 1:
            y = y.mean(1)
        y = soxr.resample(y, sr, SR).astype(np.float32)
        pk = float(np.abs(y).max())
        if pk > 1e-6:
            y = y * (0.9 / pk)
        sf.write(voices_dir / f"{lid}.wav", y, SR)
        dur[lid] = round(len(y) / SR, 3)

    (voices_dir / "dur.json").write_text(json.dumps(dur, indent=2), encoding="utf-8")

    # 3. Padded Whisper ASR check & word timestamps (same padded method as core/tts/asr_check.py / unit5)
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    pad = np.zeros(int(0.6 * 16000), dtype=np.float32)
    words = {}
    mismatches = 0
    for item in narration:
        lid = item["id"]
        y, sr = sf.read(voices_dir / f"{lid}.wav", dtype="float32")
        if y.ndim > 1:
            y = y.mean(1)
        y16 = soxr.resample(y, sr, 16000).astype(np.float32)
        segs, _ = model.transcribe(np.concatenate([pad, y16, pad]), beam_size=5, language="en", word_timestamps=True)
        segs = list(segs)
        got = " ".join(s.text.strip() for s in segs)
        words[lid] = [
            (w.word.strip(), round(w.start - 0.6, 3), round(w.end - 0.6, 3))
            for s in segs
            for w in (s.words or [])
        ]
        want = item.get("asr", item["say"])
        ok = norm_words(got) == norm_words(want)
        if not ok:
            mismatches += 1
        print(f"{'OK  ' if ok else 'DIFF'} {lid} (dur={dur[lid]:.2f}s slot={item['t1']-item['t0']:.2f}s) | {want!r} -> {got!r}")

    (voices_dir / "words.json").write_text(json.dumps(words, indent=1), encoding="utf-8")

    # 4. Slot check & cues.json + subtitles_en.srt export
    slot_issues = []
    cues = []
    for idx, item in enumerate(narration):
        lid = item["id"]
        d = dur[lid]
        slot = item["t1"] - item["t0"]
        if d > slot - 0.05:
            slot_issues.append(f"{lid}: audio {d:.2f}s > slot {slot:.2f}s (needs +{d - slot + 0.15:.2f}s or faster speed)")
        cues.append({"t0": item["t0"], "t1": item["t1"], "text": item["sub"]})

    cues_path = out_dir / "cues.json"
    cues_path.write_text(json.dumps(cues, indent=2), encoding="utf-8")
    srt_path = vid_dir / "subtitles_en.srt"
    subprocess.run([PY, str(LIB / "core/render/srt.py"), str(cues_path), str(srt_path)], check=True)

    print(f"\nSummary for {slug}: ASR mismatches={mismatches}, slot_issues={len(slot_issues)}")
    for si in slot_issues:
        print("  SLOT ISSUE:", si)

    if mismatches > 0 or slot_issues:
        sys.exit(1)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True, type=Path)
    args = ap.parse_args()
    project_root = args.spec.resolve().parent.parent
    run_voice(args.spec.resolve(), project_root)
