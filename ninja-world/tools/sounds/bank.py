# Mixes the game's hit sounds out of public domain recordings. python3 bank.py <folder with sources> <out folder>
#   Writes hits.bin (16 bit mono, 32000 Hz, one sound after the other), index.json (their lengths, for SIZES in hits.js) and wavs to look at.
#   Example: python3 tools/sounds/bank.py tools/sounds/recordings /tmp/hits && cp /tmp/hits/hits.bin .
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SRC, OUT = sys.argv[1:3]; SR = 44100; R = np.random.default_rng(7); kept = {}
def load(n):
    if n not in kept:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{n}.flac', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float); kept[n] = x / np.abs(x).max()
    return kept[n].copy()
def on(x, lead=0.001, level=0.12):                       # starts where the sound itself starts
    i = np.argmax(np.abs(x) > level * np.abs(x).max()); return x[max(0, i - int(lead * SR)):]
def cut(x, a, b): return x[int(a * SR):int(b * SR)]
def pitch(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)
def band(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'low', fs=SR, output='sos'), x)
    return x
def fade(x, a=0.0005, tail=0.03, decay=None):
    x = x.copy(); n = max(1, int(a * SR)); x[:n] *= np.linspace(0, 1, n)[:len(x)]; m = min(len(x), int(tail * SR)); x[-m:] *= np.linspace(1, 0, m) ** 2
    if decay: x *= np.exp(-np.arange(len(x)) / SR / decay)
    return x
def one(x): return x / (np.abs(x).max() + 1e-9)
def mix(*L):                                             # each layer: (sound, level, seconds late)
    n = max(len(x) + int(d * SR) for x, _, d in L); y = np.zeros(n)
    for x, g, d in L: i = int(d * SR); y[i:i + len(x)] += one(x) * g
    return y
def drive(x, k): return np.tanh(one(x) * k) / np.tanh(k)  # flesh and air saturate, which also makes it carry on a phone's speaker
u = lambda a, b: R.uniform(a, b)
pick = lambda *a: a[R.integers(len(a))]
last = {}
def turn(key, *a): last[key] = last.get(key, int(R.integers(len(a)))) + 1; return a[last[key] % len(a)]

slap = lambda k, lo=350, hi=9000: fade(band(cut(on(load('k028')), 0, 0.09), lo, hi), decay=0.03) if k == 1 else fade(band(pitch(cut(on(load('k028')), 0, 0.09), k), lo, hi), decay=0.03 / k)
body = lambda k, d=0.05: fade(band(pitch(on(load(turn('body', 'k025', 'k026', 'k027')), level=0.25), k), 75), tail=0.08, decay=d)
thump = lambda k, d=0.07: fade(band(pitch(on(load(turn('thump', 'k019', 'k020')), level=0.2), k), 45, 900), tail=0.1, decay=d)
melon = lambda k: fade(pitch(cut(on(load(turn('melon', 'k098', 'k099'))), 0, 0.12), k), decay=0.05)
cloth = lambda k, lo=900: fade(band(pitch(on(load(turn('cloth', 'k009', 'k001', 'k002')))[:int(0.14 * SR)], k), lo, 9000), a=0.004, tail=0.05)
crack = lambda k: fade(pitch(on(load(f'bo{turn("crack", *range(10))}'), level=0.3), k), tail=0.01)
joint = lambda k: fade(pitch(on(cut(load('knu'), *pick((0.055, 0.09), (0.155, 0.19), (0.225, 0.27))), level=0.3), k), decay=0.012)
wet = lambda k, a=0.045, b=0.24: fade(pitch(cut(load(f'kf{turn("wet", *range(9))}'), a, b), k), a=0.003, tail=0.07)
knock = lambda k: fade(pitch(on(load(turn('knock', 'k158', 'k159'))), k), tail=0.05)
thunk = lambda k: fade(pitch(on(load('k021')), k), decay=0.12)
squish = lambda k: fade(band(pitch(on(load(f'gr{turn("squish", *range(10))}'), level=0.2), k)[:int(0.2 * SR)], 180, 2400), a=0.006, tail=0.12)
grit = lambda k: fade(pitch(on(load(f'gr{turn("grit", *range(10))}'), level=0.2), k)[:int(0.24 * SR)], a=0.002, tail=0.1)

def blade(f0, ring, bright=1.0, both=True):              # steel: the way a long thin bar rings, struck by a recorded scrape of a real blade
    n = int(min(1.1, ring * 3) * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for base in ([f0, f0 * u(1.17, 1.38)] if both else [f0]):
        for i, m in enumerate([1, 2.756, 5.404, 8.933, 13.34, 18.64]):
            f = base * m * u(0.985, 1.015)
            if f > 15000: break
            for d in (0, u(1.5, 6)): y += np.sin(2 * np.pi * (f + d) * t + u(0, 6.3)) * np.exp(-t / (ring / (1 + 0.42 * i))) * (0.55 if i == 0 else 1) * bright ** i / (1 + 0.35 * i)
    hit = fade(band(cut(on(load('ksw')), 0, 0.02), 1500), decay=0.005); return one(fftconvolve(y, hit)[:n])

def punch(i): return drive(mix((slap(u(0.85, 1.2)), 1.0, 0), (body(u(1.05, 1.4), 0.04), 0.75, 0.002), (melon(u(1.1, 1.5)), 0.45, 0.001), (thump(u(1.3, 1.7)), 0.35, 0.002), (joint(u(0.9, 1.2)), 0.13, 0.001), (cloth(u(0.9, 1.2)), 0.10, 0.008)), 1.7)
def kick(i): return drive(mix((slap(u(0.6, 0.78), 250, 6500), 1.0, 0), (body(u(0.78, 0.95), 0.055), 0.85, 0.002), (melon(u(0.75, 0.95)), 0.5, 0.002), (thump(u(1.0, 1.25)), 0.55, 0.003), (cloth(u(0.6, 0.75), 500), 0.22, 0.004)), 2.0)
def heavy(i): return drive(mix((slap(u(0.55, 0.7), 220, 8000), 1.15, 0), (body(u(0.62, 0.78), 0.085), 0.95, 0.002), (fade(band(pitch(on(load('perc_impact1'))[:int(0.45 * SR)], u(0.85, 1.05)), 110, 5000), tail=0.2, decay=0.10), 0.7, 0.004), (thump(u(0.85, 1.0)), 0.7, 0.004), (crack(u(0.65, 0.85)), 0.22, 0.006), (joint(0.7), 0.2, 0.002), (cloth(0.6, 500), 0.2, 0.01)), 2.4)
def block(i): return drive(mix((band(slap(u(0.7, 0.9), 200), None, 2600), 0.6, 0), (fade(band(body(u(1.25, 1.6)), 120, 1500), decay=0.06), 0.9, 0.001), (melon(u(1.3, 1.7)), 0.5, 0), (joint(u(0.7, 0.9)), 0.16, 0.001), (cloth(u(0.8, 1), 700), 0.18, 0.004)), 1.6)
def slice_(i): return drive(mix((band(wet(u(0.95, 1.2)), 900), 0.85, 0), (slap(u(0.9, 1.2), 500), 0.35, 0.004), (body(u(1.05, 1.3)), 0.6, 0.006), (squish(u(0.5, 0.7)), 0.4, 0.02)), 1.6)
def cleave(i): return drive(mix((band(wet(u(0.68, 0.82), 0.04), 500), 0.85, 0), (heavy(i), 0.9, 0.006), (squish(u(0.4, 0.5)), 0.5, 0.04), (crack(u(0.7, 0.9)), 0.2, 0.02)), 1.7)
def stick(i): return drive(mix((knock(u(1.15, 1.6)), 0.9, 0), (fade(band(load('perc_snap2')[:int(0.03 * SR)], 900, 7000), decay=0.006), 0.25, 0), (body(u(1.0, 1.25)), 0.75, 0.002), (slap(u(0.8, 1.0)), 0.4, 0.001), (thunk(u(1.2, 1.5)), 0.35, 0.001)), 1.7)
def club(i): return drive(mix((thunk(u(0.6, 0.75)), 0.9, 0), (heavy(i), 1.0, 0.002), (knock(u(0.65, 0.8)), 0.6, 0), (fade(band(blade(u(210, 260), 0.10, 0.8, False), 300), tail=0.1), 0.10, 0)), 2.2)
def clang(i): return mix((blade(u(480, 760), u(0.20, 0.32)), 0.8, 0), (fade(band(wet(u(1.1, 1.4), 0.03, 0.2), 2500), tail=0.1), 0.5, 0), (fade(band(knock(1.5), 200), decay=0.03), 0.4, 0), (fade(band(load('ksw'), 2500), a=0.01, tail=0.1), 0.14, 0.012))
def wood(i): return drive(mix((knock(u(1.2, 1.7)), 1, 0), (knock(u(1.7, 2.2)), 0.5, 0.001), (thunk(u(1.1, 1.5)), 0.6, 0), (fade(band(load('perc_snap2')[:int(0.03 * SR)], 800, 8000), decay=0.005), 0.4, 0)), 1.5)
def swing(i): return fade(band(pitch(load(['k001', 'k002', 'k003', 'k009', 'k001'][i])[:int(0.3 * SR)], u(0.8, 1.02) if i != 3 else 0.62), 180), a=0.004, tail=0.1)
def bigswing(i): return fade(mix((pitch(load(['k003', 'k002', 'msw', 'perc_swash'][i])[:int(0.3 * SR)], [0.55, 0.5, 0.75, 0.8][i]), 1, 0), (band(pitch(load('k008'), 0.8), 300), 0.35, 0)), a=0.008, tail=0.15)
def slash(i): return mix((fade(pitch(load(['k009', 'k001', 'k002', 'k003'][i])[:int(0.24 * SR)], u(1.05, 1.3)), a=0.003, tail=0.08), 1, 0), (fade(band(load('ksw'), 4500), a=0.02, tail=0.12), 0.12, 0.01), (fade(blade(u(1500, 2100), 0.08, 0.8, False), a=0.012, tail=0.1), 0.05, 0.02))
def fall(i): return drive(mix((thump(u(0.75, 0.95)), 1, 0), (body(u(0.6, 0.72)), 0.8, 0), (grit(u(0.7, 0.9)), 0.35, 0.004), (cloth(0.5, 300), 0.3, 0), (thump(u(1.2, 1.5)), 0.45, u(0.07, 0.11)), (knock(u(0.7, 0.9)), 0.25, u(0.07, 0.11))), 1.8)
def straw(i): return drive(mix((band(grit(u(1.3, 1.7)), 1400), 0.42, 0), (thunk(u(0.95, 1.25)), 0.9, 0.001), (band(body(u(0.9, 1.15)), 60, 1200), 0.7, 0.001), (slap(u(0.6, 0.8), 300, 4000), 0.35, 0), (knock(u(0.6, 0.8)), 0.3, 0.012)), 1.6)
def strawbig(i): return drive(mix((band(grit(u(0.95, 1.2)), 900), 0.55, 0), (thunk(u(0.65, 0.8)), 1, 0.001), (body(u(0.6, 0.75)), 0.9, 0.001), (slap(0.55, 250, 4000), 0.4, 0), (knock(u(0.5, 0.6)), 0.5, 0.02), (crack(0.6), 0.2, 0.04)), 2.0)
def strawcut(i): return drive(mix((band(wet(u(1.1, 1.35)), 1500), 0.6, 0), (band(grit(u(1.3, 1.8)), 1400), 0.7, 0.004), (thunk(u(1.1, 1.4)), 0.7, 0.012), (knock(u(1.0, 1.2)), 0.35, 0.012)), 1.5)
def bone(i): return drive(mix((crack(u(0.55, 0.7)), 1.2, 0), (fade(pitch(on(load('perc_snap')), u(0.5, 0.62))[:int(0.12 * SR)], decay=0.02), 0.7, 0), (joint(0.6), 0.6, 0.014), *[(crack(u(0.6, 1.1)), 0.75 * 0.8 ** j, 0.03 + 0.027 * j * u(0.8, 1.25)) for j in range(6)], (thump(0.9), 0.8, 0), (melon(0.7), 0.45, 0.002), (squish(0.5), 0.3, 0.05)), 2.0)
def gush(i): return drive(mix((band(wet(0.6, 0.05, 0.2), 200, 1800), 0.35, 0), *[(squish(u(0.38, 0.7)), 0.9 * 0.74 ** j, 0.07 * j * u(0.8, 1.2)) for j in range(6)], *[(fade(band(pitch(load('k028')[:int(0.05 * SR)], u(0.8, 1.6)), 400, 3000), decay=0.01), 0.35, u(0.12, 0.4)) for _ in range(5)]), 1.5)
def palm(i): return drive(mix((slap(u(0.75, 0.95), 250), 1, 0), (body(u(1.1, 1.3)), 0.7, 0.001), (cloth(0.8, 700), 0.2, 0.006)), 1.8)
def links(i): return mix((fade(band(pitch(load('k104')[int(0.03 * SR):int(0.42 * SR)], u(0.8, 1.05)), 900), tail=0.1), 1, 0), (fade(band(pitch(load('k173'), u(0.8, 1)), 900), tail=0.1), 0.7, 0.02), (cloth(0.9, 400), 0.5, 0))

# kind: how many, longest, loudness. Loudness is the loudest 60 ms as an ear (and a phone's small speaker) hears it
KINDS = dict(punch=(punch, 6, .30, -13), kick=(kick, 5, .38, -12), heavy=(heavy, 5, .55, -10), block=(block, 5, .24, -16), slice=(slice_, 6, .34, -14), cleave=(cleave, 4, .55, -10), stick=(stick, 5, .32, -13), club=(club, 4, .55, -10), clang=(clang, 6, .75, -14), wood=(wood, 4, .26, -14),
  swing=(swing, 5, .30, -23), bigswing=(bigswing, 4, .48, -23), slash=(slash, 4, .28, -22), fall=(fall, 4, .50, -14), straw=(straw, 5, .32, -14), strawbig=(strawbig, 4, .50, -11), strawcut=(strawcut, 4, .34, -13), bone=(bone, 4, .50, -10), gush=(gush, 3, .60, -19), palm=(palm, 3, .28, -13), links=(links, 3, .40, -20))
def ear(x): y = band(x, 300, None, 2); n = int(0.06 * SR); p = np.convolve(y ** 2, np.ones(n) / n, 'full'); return 10 * np.log10(p.max() + 1e-12)
os.makedirs(OUT, exist_ok=True); data, at, index, rows = [], 0, {}, []
for name, (make, count, long, loud) in KINDS.items():
    index[name] = []
    for i in range(count):
        x = band(make(i), 40)[:int(long * SR)]; x = fade(x, a=0.0004, tail=0.06); e = np.abs(x) > 0.003 * np.abs(x).max(); x = x[:len(e) - int(np.argmax(e[::-1]))]; x = fade(x, a=0.0002, tail=0.02)
        x *= 10 ** ((loud - 4 - ear(x)) / 20); top = np.abs(x).max()
        if top > 0.98: x = np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.28 * np.tanh((np.abs(x) - 0.7) / 0.28)), x)     # rounds the very tips
        y = resample_poly(x, 320, 441); y = np.clip(y, -1, 1); q = np.round(y * 32767).astype('<i2'); data.append(q); index[name].append([at, len(q)]); at += len(q)
        wavfile.write(f'{OUT}/{name}{i}.wav', 32000, q); rows.append((name, i, round(len(q) / 32000, 2), round(ear(x), 1), round(float(top), 2)))
np.concatenate(data).tofile(f'{OUT}/hits.bin')
open(f'{OUT}/index.json', 'w').write(json.dumps({k: [n for _, n in v] for k, v in index.items()}, separators=(',', ':')))
print(f'{at * 2 / 1e6:.2f} MB, {len(rows)} sounds'); print([(r[0], r[1], r[2], r[4]) for r in rows if r[4] > 1 or r[2] < 0.12])
