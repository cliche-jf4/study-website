"""Original Paper-cut Lightbox score + frame-locked paper/light foley + voice mix -> out/<slug>/mix.wav."""
import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve

LIB = Path(os.environ.get("LIB", r"C:\Users\farza\lemo-opuscar"))
sys.path.insert(0, str(LIB))
from core.audio.sfx import SR, add, bp, env_exp, hp, limit, lp, noise, brown, norm, t_, thump


def db(x):
    return 10 ** (x / 20.0)


def rms(x):
    return float(np.sqrt(np.mean(x ** 2) + 1e-12))


def midi_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


NOTE_MAP = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def n_hz(pitch: str) -> float:
    oct_i = int(pitch[-1])
    semi = NOTE_MAP[pitch[:-1]]
    midi = 12 * (oct_i + 1) + semi
    return midi_hz(max(48, midi))  # enforce floor >= MIDI 48 per TECHNIQUE.md §5


# ---------- Procedural acoustic paper-and-light instruments ----------

def felt_piano(pitch: str, dur: float, vel: float = 0.65) -> np.ndarray:
    f = n_hz(pitch)
    d = dur + 0.65
    tt = t_(d)
    sig = (
        1.0 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / (0.85 * dur + 0.35))
        + 0.32 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / 0.45)
        + 0.08 * np.sin(2 * np.pi * 3 * f * tt) * np.exp(-tt / 0.20)
    )
    hammer = lp(noise(min(0.04, d)), 450) * np.exp(-t_(min(0.04, d)) / 0.008) * 0.22
    sig[:len(hammer)] += hammer
    fade_out = np.where(tt > dur, np.exp(-(tt - dur) / 0.16), 1.0)
    atk = np.minimum(1.0, tt / 0.008)
    return lp(sig * fade_out * atk, 1750) * vel * 0.42


def celesta(pitch: str, dur: float, vel: float = 0.6) -> np.ndarray:
    f = n_hz(pitch)
    d = dur + 0.8
    tt = t_(d)
    sig = (
        1.0 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / (0.65 * dur + 0.25))
        + 0.28 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / 0.28)
        + 0.09 * np.sin(2 * np.pi * 4 * f * tt) * np.exp(-tt / 0.10)
    )
    atk = np.minimum(1.0, tt / 0.005)
    return sig * atk * vel * 0.36


def music_box(pitch: str, dur: float, vel: float = 0.6) -> np.ndarray:
    f = n_hz(pitch)
    d = dur + 0.7
    tt = t_(d)
    sig = (
        1.0 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / (0.45 * dur + 0.2))
        + 0.22 * np.sin(2 * np.pi * (f * 6.27) * tt) * np.exp(-tt / 0.06)
        + 0.15 * np.sin(2 * np.pi * (f * 1.002) * tt) * np.exp(-tt / 0.35)
    )
    atk = np.minimum(1.0, tt / 0.002)
    return lp(sig * atk, 5500) * vel * 0.34


def harp_pluck(pitch: str, dur: float, vel: float = 0.65) -> np.ndarray:
    f = n_hz(pitch)
    d = dur + 0.55
    N = int(round(d * SR))
    period = max(2, int(round(SR / f)))
    rng = np.random.default_rng(int(f * 100) % 9973)
    buf = rng.uniform(-0.8, 0.8, period).astype(np.float64)
    out = np.zeros(N, dtype=np.float32)
    idx = 0
    damp = 0.9965
    for i in range(N):
        nxt = (idx + 1) % period
        out[i] = buf[idx]
        buf[idx] = 0.5 * (buf[idx] + buf[nxt]) * damp
        idx = nxt
    tt = t_(d)
    fade_out = np.where(tt > dur, np.exp(-(tt - dur) / 0.14), 1.0)
    return lp(out * fade_out, 3200) * vel * 0.55


def bamboo_flute(pitch: str, dur: float, vel: float = 0.5) -> np.ndarray:
    f = n_hz(pitch)
    d = dur + 0.25
    tt = t_(d)
    vib = 1.0 + 0.004 * np.sin(2 * np.pi * 4.8 * tt) * np.minimum(1.0, tt / 0.35)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    tone = 0.85 * np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    breath = bp(noise(d), 900, 3200) * 0.11
    env = np.minimum(1.0, tt / 0.09) * np.where(tt > dur, np.exp(-(tt - dur) / 0.10), 1.0)
    return (tone + breath) * env * vel * 0.32


def woodblock(f=920.0, v=0.6) -> np.ndarray:
    d = 0.11
    tt = t_(d)
    s = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.018) + 0.45 * np.sin(2 * np.pi * (f * 2.15) * tt) * np.exp(-tt / 0.008)
    s += hp(noise(d), 2200) * np.exp(-tt / 0.003) * 0.25
    return norm(s) * v * 0.35


def room_reverb(stereo: np.ndarray, rt=1.1, wet=0.18) -> np.ndarray:
    rng = np.random.default_rng(19)
    n_ir = int(rt * SR)
    t_ir = np.arange(n_ir) / SR
    ir_l = lp(rng.standard_normal(n_ir), 2600) * np.exp(-t_ir / (rt * 0.32))
    ir_r = lp(rng.standard_normal(n_ir), 2600) * np.exp(-t_ir / (rt * 0.32))
    ir_l[0] = ir_r[0] = 0.0
    ir_l /= np.sqrt(np.sum(ir_l ** 2) + 1e-12)
    ir_r /= np.sqrt(np.sum(ir_r ** 2) + 1e-12)
    wl = fftconvolve(stereo[:, 0], ir_l)[:len(stereo)]
    wr = fftconvolve(stereo[:, 1], ir_r)[:len(stereo)]
    return stereo * (1 - wet) + np.stack([wl, wr], 1) * wet


# ---------- Paper & Light Foley Synthesizers ----------

def foley_switch_click(v=0.8):
    d = 0.09
    tt = t_(d)
    s = hp(noise(d), 2400) * env_exp(d, 0.003) * 0.8 + np.sin(2 * np.pi * 1950 * tt) * env_exp(d, 0.008) * 0.45 + thump(0.5, 110)[:len(tt)]
    return norm(s) * v


def foley_shimmer(d=0.95, f0=1550, v=0.55):
    tt = t_(d)
    s = sum(np.sin(2 * np.pi * f0 * m * tt) / m for m in (1, 1.5, 2.0)) * np.sin(np.pi * tt / d) ** 2 * np.exp(-tt / (d * 0.65))
    return norm(s) * v


def foley_paper_slide(d=0.45, v=0.6):
    tt = t_(d)
    s = bp(noise(d), 900, 5200) * (np.sin(np.pi * tt / d) ** 1.4)
    return norm(s) * v


def foley_weight_clink(v=0.7):
    d = 0.16
    tt = t_(d)
    s = (
        np.sin(2 * np.pi * 2450 * tt) * env_exp(d, 0.024) * 0.7
        + np.sin(2 * np.pi * 3920 * tt) * env_exp(d, 0.015) * 0.4
        + bp(noise(d), 800, 3400) * env_exp(d, 0.006) * 0.35
    )
    return norm(s) * v


def foley_atp_spark(v=0.75):
    d = 0.25
    tt = t_(d)
    s = hp(noise(d), 2800) * env_exp(d, 0.008) * 0.7 + np.sin(2 * np.pi * 1760 * tt) * env_exp(d, 0.045) * 0.6
    return norm(s) * v


# ---------- Subject Scores ----------

def compose_bio(N: int, dur: float, events: list) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float32)
    B = 60.0 / 84.0
    # Warm D Dorian progression: Dm7 -> G7 -> Fmaj7 -> Am7
    chords = [
        ["D4", "F4", "A4", "C5"],
        ["G3", "B3", "D4", "F4"],
        ["F4", "A4", "C5", "E5"],
        ["A3", "C4", "E4", "G4"],
    ]
    # Shot 1 & 2 warm felt piano pulse + harp arp
    t = 0.8
    bar = 0
    while t < 22.8:
        ch = chords[bar % 4]
        add(buf, felt_piano(ch[0], 2.4 * B, 0.52), t, 1.0, -0.18)
        for k, p in enumerate(ch[1:]):
            add(buf, celesta(p, 1.4, 0.28), t + (k + 0.5) * B, 0.75, -0.25 + k * 0.22)
        bar += 1
        t += 4 * B

    # Shot 2 flute melody (9.6..22.2)
    flute_notes = [("A4", 1.5), ("G4", 0.5), ("F4", 1.0), ("E4", 1.0), ("D4", 2.0), ("F4", 1.0), ("A4", 1.0), ("C5", 2.0), ("A4", 2.0)]
    tf = 9.8
    for p, beats in flute_notes:
        if tf + beats * B < 22.8:
            add(buf, bamboo_flute(p, beats * B * 0.92, 0.45), tf, 0.85, 0.18)
        tf += beats * B

    # Shot 3 turn (24.3..34.8) after Silence #1
    t = 24.4
    for step_idx, p in enumerate(["D4", "E4", "F4", "A4", "C5", "A4", "F4", "D4"]):
        if t < 34.6:
            add(buf, harp_pluck(p, 1.2, 0.55), t, 0.9, -0.2 + (step_idx % 2) * 0.4)
            add(buf, woodblock(960 if step_idx % 2 == 0 else 780, 0.4), t, 0.45, 0.12)
        t += 1.25

    # Shot 4 keepsake resolution (36.2..dur-0.5)
    t = 36.2
    for idx, ch in enumerate([["D4", "A4", "E5"], ["F4", "C5", "A5"], ["D4", "F4", "A4", "E5"]]):
        for k, p in enumerate(ch):
            add(buf, felt_piano(p, 3.2, 0.48), t + k * 0.08, 0.9, -0.2 + k * 0.18)
        t += 3.6
    return buf


def compose_phy(N: int, dur: float, events: list) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float32)
    B = 60.0 / 92.0
    # Drafting A minor -> C major -> Fmaj7 -> Em7 arpeggiated harp & music box
    chords = [
        ["A3", "E4", "A4", "C5"],
        ["C4", "G4", "B4", "E5"],
        ["F4", "A4", "C5", "E5"],
        ["E4", "G4", "B4", "D5"],
    ]
    t = 0.6
    bar = 0
    while t < 23.2:
        ch = chords[bar % 4]
        add(buf, felt_piano(ch[0], 2.2 * B, 0.52), t, 0.9, -0.2)
        for k in range(4):
            pt = t + k * B
            if pt < 23.2:
                add(buf, harp_pluck(ch[k % 4], 1.1, 0.5), pt, 0.85, -0.22 + 0.14 * k)
        bar += 1
        t += 4 * B

    # Hooke's Law weight-step ascending chimes
    for p, wt in [("E5", 11.5), ("G5", 13.8), ("A5", 16.2), ("C6", 19.0)]:
        add(buf, music_box(p, 1.8, 0.65), wt, 1.0, -0.15)

    # Shot 3 turn after Silence #1 (24.8..34.8): low piano tension + hysteresis flute
    add(buf, felt_piano("F3", 3.5, 0.7), 25.0, 1.0, 0.0)
    add(buf, felt_piano("C4", 3.5, 0.55), 25.05, 0.9, -0.2)
    for k, p in enumerate(["E5", "D5", "C5", "A4"]):
        add(buf, music_box(p, 1.4, 0.5), 26.2 + k * 0.9, 0.85, 0.2)
    for k, p in enumerate(["G4", "A4", "C5", "E5"]):
        add(buf, bamboo_flute(p, 0.95, 0.42), 31.3 + k * 0.78, 0.8, 0.15)

    # Shot 4 keepsake resolve (36.0..dur-0.4)
    for idx, ch in enumerate([["C4", "E4", "G4", "B4"], ["A3", "E4", "A4", "E5"]]):
        base_t = 36.1 + idx * 4.0
        for k, p in enumerate(ch):
            add(buf, harp_pluck(p, 3.2, 0.52), base_t + k * 0.09, 0.9, -0.25 + k * 0.18)
    add(buf, celesta("A5", 2.8, 0.45), 42.8, 0.85, 0.2)
    return buf


def mix_note(spec_path: Path, project_root: Path):
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    slug = spec["slug"]
    subject = spec["subject"]
    dur = float(spec["dur"])
    events = spec.get("soundEvents", [])
    narration = spec["narration"]

    out_dir = project_root / "out" / slug
    voices_dir = out_dir / "voices"
    N = int(round(dur * SR))
    tt = np.arange(N) / SR

    # 1. Music score + room reverb
    raw_music = compose_bio(N, dur, events) if subject == "biology" else compose_phy(N, dur, events)
    music = room_reverb(raw_music, rt=1.05, wet=0.22)[:N]

    # Enforce true silences around silence_in events
    sil_mask = np.ones(N, dtype=np.float32)
    sil_windows = [(ev["t"], ev["t"] + ev.get("dur", 1.1)) for ev in events if ev["type"] == "silence_in"]
    for a, b in sil_windows:
        ramp_dn = np.clip((a + 0.12 - tt) / 0.12, 0.0, 1.0)
        ramp_up = np.clip((tt - b + 0.12) / 0.12, 0.0, 1.0)
        win = np.where((tt >= a) & (tt <= b), np.maximum(ramp_dn, ramp_up), 1.0)
        sil_mask *= win
    music *= sil_mask[:, None]

    # Low-end balance verification (20-120 Hz vs full-band RMS per TECHNIQUE.md §5)
    low_band = bp(music[:, 0], 20, 120)
    full_rms = rms(music)
    low_ratio_db = 20 * np.log10((rms(low_band) + 1e-12) / (full_rms + 1e-12))

    # 2. Paper & Light Foley layer
    fx = np.zeros((N, 2), dtype=np.float32)
    room_bed = lp(brown(dur + 0.5), 180)[:N] * db(-43)
    add(fx, room_bed, 0.0, 1.0, 0.0)

    for ev in events:
        t = float(ev["t"])
        tp = ev["type"]
        g = float(ev.get("gain", 0.6))
        if tp == "switch_click":
            add(fx, foley_switch_click(g), t, db(-22), 0.25)
            add(fx, foley_shimmer(0.9, 1550, g), t + 0.06, db(-32), 0.1)
        elif tp in ("paper_pivot", "shutter_open", "curtain_wipe"):
            add(fx, foley_paper_slide(0.55, g), t, db(-25), -0.15)
        elif tp == "window_chime":
            add(fx, celesta(ev.get("pitch", "E5"), 1.2, 0.55), t, db(-22), 0.2)
        elif tp == "weight_drop":
            add(fx, foley_weight_clink(g), t, db(-21), -0.25)
            add(fx, thump(0.6, 85), t + 0.01, db(-24), -0.25)
        elif tp == "overload_thud":
            add(fx, foley_weight_clink(0.9), t, db(-19), -0.2)
            add(fx, thump(0.9, 62), t + 0.01, db(-18), -0.1)
        elif tp == "atp_spark":
            add(fx, foley_atp_spark(g), t, db(-20), -0.15)
        elif tp == "lock_click":
            add(fx, woodblock(1120, g), t, db(-20), 0.25)
    fx *= sil_mask[:, None]

    # 3. Narration track: hp 80 Hz -> compress -> normalize to -18 dB active RMS
    vo = np.zeros(N, dtype=np.float32)
    for item in narration:
        w, sr = sf.read(voices_dir / f"{item['id']}.wav", dtype="float32")
        if w.ndim > 1:
            w = w.mean(1)
        w = soxr.resample(w, sr, SR)
        s = int(round(item["t0"] * SR))
        if s < N:
            vo[s:min(N, s + len(w))] += w[:N - s]
    vo = hp(vo, 80)

    def comp(x, thr_db=-24.0, ratio=3.0):
        e = np.sqrt(uniform_filter1d(x ** 2, int(0.02 * SR)) + 1e-12)
        ed = 20 * np.log10(e)
        gdb = np.where(ed > thr_db, (thr_db - ed) * (1.0 - 1.0 / ratio), 0.0)
        gdb = uniform_filter1d(gdb, int(0.01 * SR))
        return x * db(gdb)

    vo = comp(vo)
    act = np.abs(vo) > 1e-4
    if np.any(act):
        vo *= db(-18.0) / rms(vo[act])

    # Normalize music bed to ~-27 dB & duck by 5.5 dB + presence carve under voice
    if rms(music) > 1e-6:
        music *= db(-27.0) / rms(music)
    speak = uniform_filter1d(maximum_filter1d(act.astype(float), int(0.24 * SR)), int(0.24 * SR))
    mid_pres = np.stack([bp(music[:, c], 300, 4000) for c in (0, 1)], 1)
    music = music * db(-5.5 * speak)[:, None] - mid_pres * (1.0 - db(-3.0)) * speak[:, None]

    # End safety fade out 0.3s
    tail = min(N, int(0.3 * SR))
    music[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None]
    fx[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None]

    mix = music + fx + vo[:, None]
    mix = np.stack([limit(mix[:, c], 0.89) for c in (0, 1)], 1)
    sf.write(out_dir / "mix.wav", mix.astype(np.float32), SR)
    print(f"mix.wav written ({dur:.1f}s) · low_20_120Hz_rel={low_ratio_db:.1f} dB · silences={len(sil_windows)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True, type=Path)
    args = ap.parse_args()
    mix_note(args.spec.resolve(), args.spec.resolve().parent.parent)
