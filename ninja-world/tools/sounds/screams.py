# Makes screams.bin: short recorded yells, stretched into long ones that can go on for as long as a power up lasts. python3 screams.py <recordings> <out folder>
#   Writes screams.bin (16 bit mono, 32000 Hz) and voices.json (their lengths, for VOICES in scream.js).
#   TO USE A NEW RECORDING, such as Kimari's own scream: put it in recordings/ as any sound file, add a line to TAKES with the loud, steady part of it in seconds,
#   run this, copy screams.bin and the lengths, and name the voice in CAST in scream.js. It is then pitched for every fighter, race and form by itself.
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SRC, OUT = sys.argv[1:3]; SR = 32000; R = np.random.default_rng(3)
# name: file, from, to, seconds long
TAKES = dict(man=('yell-man6.flac', 0.36, 0.86, 2.6), rough=('yell-man4.flac', 0.10, 0.50, 2.6), young=('yell-man7.flac', 0.20, 0.50, 2.4), woman=('yell-woman3.flac', 0.18, 0.60, 2.6), fierce=('yell-woman2.flac', 0.12, 0.92, 2.6))
def load(f):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{f}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(p.stdout, '<f4').astype(float)
def match(a, b): return float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-9))
def even(x):                                               # the same loudness from beginning to end
    n = int(0.06 * SR); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')) + 1e-4; return x / e
def stretch(x, a, b, long):
    x = even(x)[int(a * SR):int(b * SR)]; hop, look = int(0.045 * SR), int(0.009 * SR); w = np.sin(np.linspace(0, np.pi / 2, hop)) ** 2; top = len(x) - 2 * hop - look - 1; n = int(long * SR / hop); at = look; y = np.zeros((n + 2) * hop); y[:2 * hop] = x[at:at + 2 * hop]; way = 1
    for i in range(1, n + 1):                              # small pieces, walking to and fro through the take, each set down where it fits the one before
        goal = at + way * hop * R.uniform(0.5, 1.2)
        if not look < goal < top: way = -way; goal = np.clip(at + way * hop * R.uniform(0.5, 1.2), look, top)
        old = x[at + hop:at + 2 * hop]; best = max(range(int(goal) - look, int(goal) + look, 2), key=lambda k: match(old, x[k:k + hop])); s = i * hop; y[s:s + hop] = old * (1 - w) + x[best:best + hop] * w; y[s + hop:s + 2 * hop] = x[best + hop:best + 2 * hop]; at = best
    y = y[:n * hop]; f = int(0.08 * SR); end = max(range(len(y) - f - 600, len(y) - f, 2), key=lambda k: match(y[k:k + f], y[:f])); z = y[f:end + f].copy(); k = np.sin(np.linspace(0, np.pi / 2, f)) ** 2; z[-f:] = y[end:end + f] * (1 - k) + y[:f] * k; return z      # and round without a seam
os.makedirs(OUT, exist_ok=True); sizes, data = {}, []
for name, (f, a, b, long) in TAKES.items():
    y = stretch(load(f), a, b, long); y = sosfilt(butter(2, 110, 'high', fs=SR, output='sos'), np.concatenate([y[-4000:], y]))[4000:]; y = np.tanh(y / np.sqrt((y * y).mean()) * 0.32); q = np.round(y * 32000).astype('<i2'); data.append(q); sizes[name] = len(q); wavfile.write(f'{OUT}/v-{name}.wav', SR, q)
np.concatenate(data).tofile(f'{OUT}/screams.bin'); open(f'{OUT}/voices.json', 'w').write(json.dumps(sizes)); print(sizes)
