"""python3 tools/lobby/wrap.py   makes art/lobby.jpg (what the lobby camera usually sees) and art/lobby-round.jpg (all the way round) from the pictures of shoot.cjs.
Straight ahead the view is squeezed by more than half, so that the great tree and the village fit behind the ninja; behind the camera it is stretched by as much. It also sits a little lower than it was, as from a lookout."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance
root = Path(__file__).resolve().parent.parent.parent; src = root / 'tests/out/lobby'
K, DOWN, FOV = .7, np.radians(3), np.radians(42)      # squeeze, how much lower, lens of the pictures
tiles = {(i, j): np.asarray(Image.open(src / f'{i}-{j}.png').convert('RGB')) for i in range(12) for j in range(4)}
def wrap(w, h, half, lo, hi):
    """half: how far to each side, lo and hi: how far down and up, all in degrees as the lobby sees them"""
    az, el = np.meshgrid(np.radians((np.arange(w) + .5) / w * 2 - 1) * half, np.radians(hi - (np.arange(h) + .5) / h * (hi - lo)))
    a = az + K * np.sin(az); e = np.clip(el * (1 + K * np.cos(az)) + DOWN, np.radians(-62), np.radians(62))
    x, y, z = np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e); sum_, weight = np.zeros((h, w, 3), np.float32), np.zeros((h, w, 1), np.float32); t = np.tan(FOV / 2)
    for (i, j), im in tiles.items():
        n = im.shape[0]; yaw, p = np.radians(i * 30), np.radians(j * 29 - 44); f = x * np.sin(yaw) * np.cos(p) + y * np.sin(p) + z * np.cos(yaw) * np.cos(p); r = x * np.cos(yaw) - z * np.sin(yaw); u = -x * np.sin(yaw) * np.sin(p) + y * np.cos(p) - z * np.cos(yaw) * np.sin(p)
        ok = f > .3; q = np.where(ok, f, 1); X, Y = r / q / t, u / q / t; m = np.where(ok, np.clip((1 - np.maximum(abs(X), abs(Y))) * 9, 0, 1), 0)
        s = m > 0
        if not s.any(): continue
        px, py = np.clip((X[s] + 1) / 2 * n - .5, 0, n - 1.001), np.clip((1 - Y[s]) / 2 * n - .5, 0, n - 1.001); x0, y0 = px.astype(int), py.astype(int); fx, fy = (px - x0)[:, None], (py - y0)[:, None]
        c = (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy; k = (m[s] ** 2)[:, None]; sum_[s] += c * k; weight[s] += k
    return ImageEnhance.Color(Image.fromarray((sum_ / np.maximum(weight, 1e-6)).clip(0, 255).astype('uint8'))).enhance(1.14)
wrap(2600, 1100, 52, -20, 24).save(root / 'art/lobby.jpg', quality=78, optimize=True, progressive=True)
wrap(3584, 896, 180, -40, 40).save(root / 'art/lobby-round.jpg', quality=72, optimize=True, progressive=True)
