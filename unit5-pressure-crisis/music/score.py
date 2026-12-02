"""Original synthesized score -> music/score.wav (48k stereo)"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
E = json.load(open(os.path.join(ROOT, 'events.json'), encoding='utf-8'))
DUR = E['dur']
CUE = {e['name']: e for e in E['ev'] if e['type'] == 'cue'}
SR = 48000
N = int(DUR * SR)
BEAT = 60.0 / 132.0
rng = np.random.default_rng(42)

NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def M(s):
    n, o = (s[:2], s[2:]) if len(s) > 2 and s[1] in '#b' else (s[:1], s[1:])
    return 12 * (int(o) + 1) + NOTE[n]

def mf(m): return 440.0 * 2.0 ** ((m - 69.0) / 12.0)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def saw(ph): return 2.0 * (ph % 1.0) - 1.0
def sq(ph, w=0.5): return np.where(ph % 1.0 < w, 1.0, -1.0)

def adsr(n, a=0.005, d=0.1, s=0.6, r=0.1, hold=None):
    A, D, R = max(1, int(a * SR)), max(1, int(d * SR)), max(1, int(r * SR))
    H = max(1, n - R if hold is None else int(hold * SR))
    i = np.arange(n)
    e = np.where(i < A, i / A, np.where(i < A + D, 1.0 - (1.0 - s) * (i - A) / D, s))
    rel = np.clip(1.0 - (i - H) / R, 0.0, 1.0)
    return np.where(i >= H, e[min(H, n - 1)] * rel, e)

class Bus:
    def __init__(self, name):
        self.name = name
        self.b = np.zeros((N, 2))
    def add(self, x, at, g=1.0, pan=0.0):
        st = int(round(at * SR))
        if x.ndim == 1:
            l = np.cos((pan + 1.0) * np.pi / 4.0) * 1.414
            r = np.sin((pan + 1.0) * np.pi / 4.0) * 1.414
            x = np.stack([x * l, x * r], 1)
        if st < 0:
            x = x[-st:]
            st = 0
        e = min(N, st + len(x))
        if e > st:
            self.b[st:e] += x[:e - st] * g
    def cut(self, t0, t1, fade=0.008):
        a, b = max(0, int(t0 * SR)), min(N, int(t1 * SR))
        f = int(fade * SR)
        self.b[a:b] = 0.0
        if a - f > 0:
            self.b[a - f:a] *= np.linspace(1.0, 0.0, f)[:, None]

BUS = {k: Bus(k) for k in ['drums', 'bass', 'lead', 'harm', 'fx']}
D, L, H, B, F = BUS['drums'], BUS['lead'], BUS['harm'], BUS['bass'], BUS['fx']

def theremin(notes, glide=0.07, vib=0.30, rate=5.6, bright=0.16, v=1.0):
    t0 = notes[0][0]
    t1 = max(t + d for t, d, _ in notes) + 0.2
    n = max(1, int((t1 - t0) * SR))
    target = np.full(n, float(notes[0][2]))
    amp = np.zeros(n)
    vib_env = np.zeros(n)
    for t, d, m in notes:
        a = max(0, int((t - t0) * SR))
        b = min(n, int((t + d - t0) * SR))
        target[a:] = m
        env = adsr(max(1, b - a + int(0.1 * SR)), 0.03, 0.08, 0.85, 0.1, hold=d)
        amp[a:a + len(env)] = np.maximum(amp[a:a + len(env)], env[:n - a])
        Llen = min(n - a, int((d + 0.1) * SR))
        vib_env[a:a + Llen] = np.maximum(vib_env[a:a + Llen], np.clip((np.arange(Llen) / SR - 0.15) / 0.22, 0.0, 1.0))
    k = 1.0 - np.exp(-1.0 / (glide * SR))
    mid = lfilter([k], [1.0, -(1.0 - k)], target, zi=[target[0] * (1.0 - k)])[0]
    ph_v = np.arange(n) / SR * rate * 2.0 * np.pi
    f = mf(mid + vib * vib_env * np.sin(ph_v))
    ph = np.cumsum(f) / SR
    x = np.sin(2.0 * np.pi * ph) + bright * np.sin(4.0 * np.pi * ph) + 0.06 * np.sin(6.0 * np.pi * ph)
    return t0, lp(x * amp, 4800) * v

def bass(d, m, v=1.0, cut=1100):
    m = max(m, 48)
    n = max(1, int((d + 0.05) * SR))
    ph = np.cumsum(np.full(n, mf(m))) / SR
    x = 0.65 * saw(ph) + 0.5 * np.sin(2.0 * np.pi * ph) + 0.25 * np.sin(4.0 * np.pi * ph)
    return lp(x * adsr(n, 0.004, 0.12, 0.55, 0.04, hold=d), cut) * v

def pluck(d, m, v=1.0, w=0.32, cut=3200):
    n = max(1, int((d + 0.12) * SR))
    ph = np.cumsum(np.full(n, mf(m))) / SR
    return lp(sq(ph, w) * adsr(n, 0.002, 0.08, 0.25, 0.08, hold=d), cut) * v

def ks(m, d=0.9, v=1.0, bright=0.55):
    n = int(d * SR)
    f = mf(m)
    P = max(2, int(SR / f))
    buf = lp(rng.standard_normal(P), 1800 + 4200 * bright)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % P]
        buf[i % P] = 0.5 * (buf[i % P] + buf[(i + 1) % P]) * 0.995
    return out * v

def rhodes(d, m, v=1.0):
    n = int((d + 0.5) * SR)
    tn = np.arange(n) / SR
    f = mf(m)
    x = np.sin(2 * np.pi * f * tn) * np.exp(-tn / 1.4) + 0.3 * np.sin(4 * np.pi * f * tn) * np.exp(-tn / 0.3)
    return x * adsr(n, 0.003, 0.2, 0.8, 0.25, hold=d) * v

def kick(v=1.0):
    n = int(0.32 * SR); tn = np.arange(n) / SR
    f = 52 + 88 * np.exp(-tn / 0.035)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tn / 0.14) + 0.25 * hp(rng.standard_normal(n), 2200) * np.exp(-tn / 0.003)) * v

def snare(v=1.0):
    n = int(0.24 * SR); tn = np.arange(n) / SR
    return (bp(rng.standard_normal(n), 1300, 6800) * np.exp(-tn / 0.06) * 0.75 + np.sin(2 * np.pi * 185 * tn) * np.exp(-tn / 0.04) * 0.55) * v

def hat(v=1.0):
    n = int(0.06 * SR); tn = np.arange(n) / SR
    return lp(hp(rng.standard_normal(n), 6000), 11000) * np.exp(-tn / 0.015) * v

def rim(v=1.0):
    n = int(0.06 * SR); tn = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1650 * tn) * np.exp(-tn / 0.01) + bp(rng.standard_normal(n), 2000, 5800) * np.exp(-tn / 0.004)) * v

def crash(v=1.0):
    n = int(1.6 * SR); tn = np.arange(n) / SR
    return lp(hp(rng.standard_normal(n), 3400), 10500) * np.exp(-tn / 0.55) * v

# 1. Storeroom (0.4 - 8.2 s)
c = CUE['storeroom']
t = c['t0']
store_bass = ['E3', 'G3', 'B3', 'Bb3', 'A3', 'G3', 'F#3', 'B2']
for i in range(18):
    tb = t + i * BEAT
    if tb >= c['t1']: break
    B.add(bass(BEAT * 0.85, M(store_bass[i % len(store_bass)]), 0.55), tb)
    if i % 2 == 0: D.add(kick(0.7), tb)
    else: D.add(rim(0.5), tb)
    D.add(hat(0.25), tb + BEAT * 0.5)
t0, th = theremin([
    (t, BEAT * 1.5, M('E5')), (t + BEAT * 1.5, BEAT, M('G5')), (t + BEAT * 2.5, BEAT, M('F#5')),
    (t + BEAT * 3.5, BEAT * 1.5, M('D#5')), (t + BEAT * 5.0, BEAT * 2.0, M('E5')),
    (t + BEAT * 7.5, BEAT, M('B4')), (t + BEAT * 8.5, BEAT, M('C5')), (t + BEAT * 9.5, BEAT * 2.0, M('E5')),
    (t + BEAT * 11.5, BEAT * 2.5, M('B5')),
], glide=0.08, vib=0.35)
L.add(th, t0, 0.42, pan=-0.1)

# 2. Abyssal Trench (8.8 - 26.8 s)
c = CUE['trench']
D.add(crash(0.45), c['t0'])
surf_seq = ['A2', 'A2', 'C3', 'E3', 'G3', 'E3', 'C3', 'A2', 'F2', 'F2', 'A2', 'C3', 'E2', 'G#2', 'B2', 'E3']
for i in range(42):
    tb = c['t0'] + i * BEAT
    if tb >= c['t1'] - 0.1: break
    m = M(surf_seq[i % len(surf_seq)])
    B.add(ks(m + 12, 0.42, 0.55, 0.65), tb, pan=-0.2)
    B.add(bass(BEAT * 0.45, m, 0.45), tb)
    H.add(pluck(BEAT * 0.35, m + 24, 0.18), tb + BEAT * 0.5, pan=0.25)
    D.add(kick(0.75) if i % 2 == 0 else snare(0.5), tb)
t0, th = theremin([
    (c['t0'] + 0.5, BEAT * 2, M('A4')), (c['t0'] + 0.5 + BEAT * 2, BEAT, M('C5')),
    (c['t0'] + 0.5 + BEAT * 3, BEAT * 2, M('E5')), (c['t0'] + 0.5 + BEAT * 5, BEAT * 2, M('D#5')),
    (c['t0'] + 0.5 + BEAT * 7, BEAT * 3, M('E5')),
    (c['t0'] + 9.0, BEAT * 2, M('F5')), (c['t0'] + 9.0 + BEAT * 2, BEAT * 2, M('E5')), (c['t0'] + 9.0 + BEAT * 4, BEAT * 2, M('C5')),
], glide=0.06)
L.add(th, t0, 0.35, pan=0.1)

# 3. Phase-Change Plateau (26.8 - 42.4 s)
c = CUE['plateau']
D.add(crash(0.45), c['t0'])
polka_bass = ['D3', 'A2', 'D3', 'A2', 'G2', 'D3', 'A2', 'E3']
for i in range(36):
    tb = c['t0'] + i * BEAT
    if tb >= c['t1'] - 0.1: break
    B.add(bass(BEAT * 0.4, M(polka_bass[i % len(polka_bass)]), 0.5), tb)
    H.add(pluck(BEAT * 0.25, M('F#5') if i % 2 == 0 else M('A5'), 0.2), tb + BEAT * 0.5, pan=-0.25 if i % 2 else 0.25)
    D.add(kick(0.7) if i % 2 == 0 else snare(0.55), tb)
    D.add(hat(0.22), tb + BEAT * 0.5)
t0, th = theremin([
    (c['t0'] + 1.0, BEAT, M('D5')), (c['t0'] + 1.0 + BEAT, BEAT, M('F#5')), (c['t0'] + 1.0 + BEAT * 2, BEAT * 2, M('A5')),
    (c['t0'] + 1.0 + BEAT * 4, BEAT * 2, M('G5')), (c['t0'] + 1.0 + BEAT * 6, BEAT * 2, M('E5')),
    (c['t0'] + 8.5, BEAT * 2, M('D5')), (c['t0'] + 8.5 + BEAT * 2, BEAT, M('A4')), (c['t0'] + 8.5 + BEAT * 3, BEAT * 3, M('D5')),
])
L.add(th, t0, 0.34)

# 4. Piston Chamber Machine-Gun Escalation (42.4 - 55.9 s)
c = CUE['piston']
for h in c.get('hits', []):
    D.add(crash(0.55), h)
    D.add(kick(0.95), h)
notes_p = ['E3', 'E3', 'G3', 'A3', 'Bb3', 'B3', 'D4', 'E4']
for i in range(62):
    tb = c['t0'] + i * (BEAT * 0.5)
    if tb >= c['t1'] - 0.05: break
    m = M(notes_p[i % len(notes_p)])
    B.add(bass(BEAT * 0.3, m, 0.58, 1600), tb)
    H.add(pluck(BEAT * 0.2, m + 24, 0.24), tb, pan=0.3 if i % 2 else -0.3)
    if i % 2 == 0: D.add(kick(0.85), tb)
    else: D.add(snare(0.65), tb)
t0, th = theremin([(53.5, 0.3, M('E5')), (53.8, 0.4, M('B5')), (54.2, 1.4, M('E6'))], glide=0.05, vib=0.5)
L.add(th, t0, 0.45)

# 5. Exam Hall (57.5 - 61.8 s): minimal Rhodes hum
c = CUE['exam']
for i, m in enumerate(['F3', 'A3', 'C4', 'E4']):
    H.add(rhodes(3.8, M(m), 0.22), c['t0'] + i * 0.12)

# 6. Finale (63.6 - 69.5 s): deadpan low bass cadence + final sting
c = CUE['finale']
B.add(bass(1.2, M('E3'), 0.55, 700), 63.7)
B.add(bass(1.2, M('Eb3'), 0.55, 700), 65.0)
t0, th = theremin([(68.1, 0.25, M('B4')), (68.35, 0.65, M('E5'))], glide=0.06)
L.add(th, t0, 0.45)
B.add(bass(0.9, M('E3'), 0.65), 68.35)
D.add(snare(0.55), 68.35)

# Gentle room reverb ONLY on lead/harm, then enforce HARD CUTS (reverb tails cut!)
ir = np.exp(-np.arange(int(0.45 * SR)) / (0.14 * SR)) * rng.standard_normal(int(0.45 * SR)) * 0.04
ir[0] = 1.0
for bus in (L, H):
    for ch in range(2):
        bus.b[:, ch] = fftconvolve(bus.b[:, ch], ir)[:N]

# Real hard-cut silences (reverb tails cut completely!)
for bus in BUS.values():
    bus.cut(56.35, 57.05, 0.005)
    bus.cut(62.0, 63.6, 0.005)

mix = sum(b.b for b in BUS.values())
pk = np.abs(mix).max()
if pk > 0.9:
    mix = mix / pk * 0.85
sf.write(os.path.join(HERE, 'score.wav'), mix.astype(np.float32), SR)
print('score.wav written:', round(len(mix) / SR, 2), 's, peak:', round(float(np.abs(mix).max()), 3))
