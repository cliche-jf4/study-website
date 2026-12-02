"""Padded Whisper ASR check + word timestamps -> voices/words.json"""
import sys, json, re, os, numpy as np, soundfile as sf, soxr
from faster_whisper import WhisperModel

m = WhisperModel('base.en', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^a-z0-9 ]', '', s.lower().replace("'", '').replace('-', ' ')).split()
bad, words = 0, {}
for L in json.load(open(sys.argv[1], encoding='utf-8')):
    y, sr = sf.read(os.path.join(sys.argv[2], L['id'] + '.wav'))
    if y.ndim > 1:
        y = y.mean(1)
    y = soxr.resample(y.astype(np.float32), sr, 16000)
    pad = np.zeros(int(0.6 * 16000), dtype=np.float32)
    segs, _ = m.transcribe(np.concatenate([pad, y, pad]).astype(np.float32), beam_size=5, language='en', word_timestamps=True)
    segs = list(segs)
    got = ' '.join(s.text.strip() for s in segs)
    words[L['id']] = [(w.word.strip(), round(w.start - 0.6, 3), round(w.end - 0.6, 3)) for s in segs for w in (s.words or [])]
    want = L.get('asr', L['text'])
    ok = norm(got) == norm(want)
    bad += not ok
    print(('OK  ' if ok else 'DIFF'), L['id'], '|', want, '->', got)
json.dump(words, open(os.path.join(sys.argv[2], 'words.json'), 'w', encoding='utf-8'), indent=0)
print('mismatches:', bad)
sys.exit(1 if bad else 0)
