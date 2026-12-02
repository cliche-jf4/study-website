"""Voice post-processing: out/raw/<id>.wav -> voices/<id>.wav (48k) + voices/dur.json + voices/lips.json"""
import json, os, numpy as np, soundfile as sf, soxr
from scipy.signal import lfilter, stft

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
L = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
os.makedirs(os.path.join(HERE, 'voices'), exist_ok=True)
dur, lips = {}, {}

def peq(x, f, gain_db, q=1.0):
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]
    a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

for l in L:
    y, sr = sf.read(os.path.join(HERE, 'out', 'raw', l['id'] + '.wav'))
    if y.ndim > 1:
        y = y.mean(1)
    y = soxr.resample(y.astype(np.float32), sr, SR)
    y = y / (np.abs(y).max() + 1e-9) * 0.9
    if l['who'] == 'MARGO':
        sat = np.tanh(y * 2.2) / np.tanh(2.2)
        y = 0.75 * y + 0.25 * sat
        y = peq(y, 180, 2.5, 0.8)
        y = peq(y, 2900, -1.2, 1.0)
    elif l['who'] == 'PIP':
        y = peq(y, 3200, 2.2, 0.9)
    y = y / (np.abs(y).max() + 1e-9) * 0.9
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y.astype(np.float32), SR)
    dur[l['id']] = round(len(y) / SR, 3)

    hop = SR // 24
    win = int(0.05 * SR)
    freqs, _, Zxx = stft(y, fs=SR, nperseg=win, noverlap=win - hop, nfft=4096)
    S = np.abs(Zxx)
    rms = np.sqrt((S ** 2).mean(0))
    p = np.percentile(rms, 95) + 1e-9
    cen = (S * freqs[:, None]).sum(0) / (S.sum(0) + 1e-9)
    o, b = [], []
    for i in range(len(rms)):
        o.append(round(float(np.clip((rms[i] / p - 0.1) / 0.8, 0, 1)), 2))
        b.append(round(float(np.clip((cen[i] - 1200) / 2600, 0, 1)), 2))
    lips[l['id']] = {'o': o, 'b': b}
    print(l['id'], dur[l['id']])

json.dump(dur, open(os.path.join(HERE, 'voices', 'dur.json'), 'w', encoding='utf-8'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'voices', 'lips.json'), 'w', encoding='utf-8'))
