"""Mix: procedural foley (events.json) + dialogue (voices/) + ducked score (music/score.wav) + ambience -> out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, clack, whoosh, pop, ding, thump, compress, limit, add

E = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = E['dur']
N = int(DUR * SR)
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))}
rng = np.random.default_rng(7)
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

def nz(d): return rng.standard_normal(int(d * SR))
def brown_(d):
    w = np.cumsum(nz(d))
    w -= np.linspace(w[0], w[-1], len(w))
    return norm(hp(w, 20))
def sweep(f0, f1, d, curve=1.0):
    tt = t_(d)
    f = f0 * (f1 / f0) ** ((tt / d) ** curve)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=0.005, r=0.02):
    n = len(x); x = x.copy()
    A, R = min(n, int(a * SR)), min(n, int(r * SR))
    x[:A] *= np.linspace(0, 1, A)
    x[n - R:] *= np.linspace(1, 0, R)
    return x
def bpsweep(x, f0, f1, q=0.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480):
        f = f0 * (f1 / f0) ** (i / n)
        s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000))
        out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out

# Procedural cartoon foley
def plip():
    d = 0.16
    x = sweep(700, 2400, 0.07) * env_exp(0.07, 0.025)
    y = np.zeros(int(d * SR)); y[:len(x)] += x
    y += bp(nz(d), 1400, 4500) * env_exp(d, 0.02) * 0.35
    return norm(y)
def rclick():
    x = click(0.8)
    b = np.sin(2 * np.pi * 1380 * t_(0.06)) * env_exp(0.06, 0.02) * 0.45
    y = np.zeros(int(0.1 * SR)); y[:len(x)] += x; y[int(0.02 * SR):int(0.02 * SR) + len(b)] += b
    return norm(y)
def portal_open():
    d = 1.4; tt = t_(d)
    boom = np.sin(2 * np.pi * np.cumsum(42 + 62 * np.exp(-tt / 0.12)) / SR) * env_exp(d, 0.42)
    down = bpsweep(nz(d), 5500, 320, 0.4) * env_exp(d, 0.48)
    swirl = np.sin(2 * np.pi * np.cumsum(260 + 480 * (tt / d) + 110 * np.sin(2 * np.pi * 7 * tt)) / SR) * np.sin(np.pi * np.minimum(tt / d, 1)) * 0.35
    return norm(boom + down * 0.7 + swirl)
def portal_hum(d):
    tt = t_(d); lfo = np.sin(2 * np.pi * 0.9 * tt)
    x = np.sin(2 * np.pi * 65 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * 0.55 + bp(nz(d), 320, 920) * (0.45 + 0.3 * lfo) * 0.5
    return fade(norm(x), 0.25, 0.3)
def portal_whoosh():
    d = 0.4
    x = bpsweep(nz(d), 420, 3800, 0.3) * np.sin(np.pi * t_(d) / d) ** 2
    return norm(x + np.sin(2 * np.pi * np.cumsum(np.linspace(220, 920, len(x))) / SR) * np.sin(np.pi * t_(d) / d) * 0.3)
def suck():
    d = 0.35
    x = bpsweep(nz(d), 2800, 280, 0.4) * np.linspace(0.3, 1, int(d * SR))
    return norm(np.concatenate([x, pop(0.8)[:int(0.12 * SR)] * 0.6]))
def boing():
    d = 0.65; tt = t_(d)
    f = 185 * (1 + 0.35 * np.sin(2 * np.pi * 16 * tt) * np.exp(-tt / 0.24)) * (1 + 0.55 * np.exp(-tt / 0.04))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.2))
def squish(): return norm(bpsweep(nz(0.18), 600, 2400, 0.5) * env_exp(0.18, 0.05))
def bloop(): return norm(sweep(280, 920, 0.08, 0.8) * np.sin(np.pi * t_(0.08) / 0.08))
def blip(): d = 0.05; return norm(np.sin(2 * np.pi * 1680 * t_(d)) * np.sin(np.pi * t_(d) / d))
def smack():
    a = thump(1.0, 120)[:int(0.15 * SR)].copy()
    b = clack(1.2)
    a[:min(len(a), len(b))] += b[:len(a)] * 0.7
    return norm(a)
def clang():
    d = 0.4; tt = t_(d)
    return norm(sum(np.sin(2 * np.pi * f * tt) for f in (880, 1340, 2110)) * env_exp(d, 0.1))
def scratch(d):
    return fade(norm(bp(nz(d), 1400, 4200) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 6 * t_(d))))), 0.05, 0.08) * 0.25
def bell():
    d = 0.9; tt = t_(d)
    hit = (np.sin(2 * np.pi * 920 * tt) + 0.5 * np.sin(2 * np.pi * 1840 * tt)) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * tt))
    return norm(hit * env_exp(d, 0.35))
def toast_pop():
    y = np.zeros(int(0.45 * SR))
    a = clack(1.1); b = ding(0.9)
    y[:len(a)] += a * 0.7
    s = int(0.06 * SR); y[s:s + min(len(b), len(y) - s)] += b[:len(y) - s] * 0.8
    return norm(y)
def slam():
    d = 0.7; tt = t_(d)
    boom = np.sin(2 * np.pi * np.cumsum(48 + 80 * np.exp(-tt / 0.05)) / SR) * env_exp(d, 0.25)
    return norm(boom + bp(nz(d), 900, 5000) * env_exp(d, 0.05) * 0.5)

FX = {
    'plip': (plip, 0.55), 'click': (rclick, 0.45), 'portalOpen': (portal_open, 0.65),
    'portalWhoosh': (portal_whoosh, 0.45), 'suck': (suck, 0.4), 'pop': (lambda: pop(1), 0.35),
    'boing': (boing, 0.4), 'squish': (squish, 0.4), 'bloop': (bloop, 0.45),
    'blip': (blip, 0.32), 'smack': (smack, 0.5), 'whoosh': (lambda: whoosh(0.35), 0.45),
    'clang': (clang, 0.4), 'ding': (lambda: ding(1), 0.45), 'bell': (bell, 0.65),
    'toastPop': (toast_pop, 0.65), 'slam': (slam, 0.6),
}

for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX:
        f, gdb = FX[ty]
        add(sfxb, f() * v, t, gdb, float(rng.uniform(-0.2, 0.2)))
    elif ty == 'portalHum':
        add(sfxb, portal_hum(e['d']) * v, t, 0.16)
    elif ty == 'scratch':
        add(sfxb, scratch(e['d']) * v, t, 0.35)

# Ambience beds per universe (+ J-cut & L-cut transitions)
def amb_room(d, tick=True):
    tt = t_(d)
    hum = (np.sin(2 * np.pi * 60 * tt) * 0.4 + np.sin(2 * np.pi * 120 * tt) * 0.25) * 0.025 + lp(brown_(d), 300) * 0.025
    if tick:
        for k in range(int(d)):
            s = int(k * SR)
            tk = hp(nz(0.025), 2500) * env_exp(0.025, 0.003) * (0.09 if k % 2 else 0.07)
            hum[s:s + len(tk)] += tk[:len(hum) - s]
    return hum
def amb_trench(d):
    out = lp(brown_(d), 480) * 0.035
    for k in range(int(d * 4)):
        b = sweep(200 + rng.random() * 260, 520 + rng.random() * 400, 0.06, 0.8) * np.sin(np.pi * t_(0.06) / 0.06) * 0.045
        s = int(rng.random() * max(0.01, d - 0.1) * SR)
        out[s:s + len(b)] += b[:len(out) - s]
    return out
def amb_steam(d): return bp(nz(d), 900, 3800) * 0.022 + lp(brown_(d), 500) * 0.02
def amb_piston(d): return (np.sin(2 * np.pi * 82 * t_(d)) * 0.02 + lp(brown_(d), 380) * 0.03)

for e in E['ev']:
    if e['type'] != 'amb': continue
    t, d, w = e['t'], e['d'], e['w']
    if w == 'storeroom': add(amb, fade(amb_room(d, True), 0.05, 0.05), t, 1.0)
    elif w == 'trench': add(amb, fade(amb_trench(d + 0.35), 0.25, 0.15), max(0, t - 0.35), 1.0)   # J-cut early
    elif w == 'plateau': add(amb, fade(amb_steam(d + 0.35), 0.05, 0.25), t, 1.0)                 # L-cut tail
    elif w == 'piston': add(amb, fade(amb_piston(d), 0.05, 0.05), t, 1.0)
    elif w == 'exam': add(amb, fade(amb_room(d, True), 0.05, 0.05), t, 1.15)

# Dialogue + room early reflections
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / (np.abs(y).max() + 1e-9), 0.28, 3.2)
    y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * 0.12
    who = LINES[e['id']]['who']
    pan = {'MARGO': 0.10, 'PIP': -0.10}[who]
    add(vob, y, e['t'], {'MARGO': 1.0, 'PIP': 0.94}[who], pan)

er = np.zeros(int(0.08 * SR)); er[0] = 1.0
for dly, gdb in [(0.011, 0.22), (0.019, 0.15), (0.031, 0.10), (0.047, 0.06)]:
    er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# Duck score under dialogue (~ -7 dB)
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > 0.01).astype(float)
duck = 1.0 - 0.55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(0.28 * SR)), int(0.14 * SR)), 0, 1)

mix = mus * 0.42 * duck[:, None] + sfxb * 0.8 + vob * 1.0 + amb * 0.9
for c in range(2):
    mix[:, c] = limit(mix[:, c], 0.95)

os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f  rms %.1f dB | voice %.1f  music %.1f  sfx %.1f  amb %.1f' % (
    np.abs(mix).max(), db(mix), db(vob), db(mus * 0.42 * duck[:, None]), db(sfxb * 0.8), db(amb)))
