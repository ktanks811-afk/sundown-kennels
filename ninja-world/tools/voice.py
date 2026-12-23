# python3 tools/voice.py <recording> <name>   puts a recorded scene into the game: voice/<name>.m4a, and voice-<name>.js with how far mouths are open.
# Needs ffmpeg and numpy. The recording itself is not changed, only encoded. Two characters for every 1/RATE second: how loud the voice is (0-9) and how wide the mouth is (0 round, 9 wide), from where the sound lies.
import subprocess, sys
import numpy as np
from pathlib import Path

RATE, HZ = 25, 16000
source, name = sys.argv[1:3]
root = Path(__file__).resolve().parent.parent
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', source, '-map', '0:a', '-map_metadata', '-1', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', root / 'voice' / f'{name}.m4a'], check=True)
# deep hum and hiss lie outside what a mouth does
sound = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', source, '-af', 'highpass=f=170:p=2,highpass=f=170:p=2,lowpass=f=3600', '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], check=True, capture_output=True).stdout, np.int16) / 32768
n = HZ // RATE
frames = sound[:len(sound) // n * n].reshape(-1, n)
level = 20 * np.log10(np.sqrt((frames ** 2).mean(1)) + 1e-6)
opened = np.clip((level + 36) / 22, 0, 1)
opened = np.convolve(np.pad(opened, 1, mode='edge'), [.2, .6, .2], 'valid')
power = np.abs(np.fft.rfft(frames * np.hanning(n), axis=1)) ** 2
hertz = np.fft.rfftfreq(n, 1 / HZ)
middle = (power * hertz).sum(1) / (power.sum(1) + 1e-9)
wide = np.clip((middle - 380) / 1100, 0, 1)
text = ''.join(f'{round(a * 9)}{round(b * 9)}' for a, b in zip(opened, wide))
(root / f'voice-{name}.js').write_text(f"// Made by tools/voice.py from the recording: how far mouths are open in voice/{name}.m4a, two characters for every 1/{RATE} second.\nexport const RATE = {RATE}, MOUTH = '{text}';\n")
print(name, round(len(sound) / HZ, 2), 'seconds')
