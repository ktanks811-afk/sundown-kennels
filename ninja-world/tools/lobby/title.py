"""python3 tools/lobby/title.py <Kimari's loading picture, 1672 x 941>   cuts the name out of it: art/title.webp, with a dark edge so that it can be read on any sky. Needs scipy."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as N
im = np.asarray(Image.open(sys.argv[1]).convert('RGB').crop((50, 14, 650, 270)), float); H, W = im.shape[:2]; r, b = im[..., 0], im[..., 2]
# the sky behind the letters is dark teal, almost without red; letters, gold and the violet light all carry red
far = ~N.binary_dilation(r > 60, iterations=14); w = N.gaussian_filter(far.astype(float), 25) + 1e-4; bg = np.dstack([N.gaussian_filter(im[..., c] * far, 25) / w for c in range(3)]); d = im - bg
a = np.maximum(np.clip((d[..., 0] - 10) / 70, 0, 1), np.clip((d[..., 2] - 40) / 110, 0, 1) * (r > 40))
# without the bamboo and the cloud in the corners, and without specks
yy, xx = np.mgrid[:H, :W]; a[(xx < 32) & (yy > 185) | (yy > 185) & (xx + (H - yy) < 38) | (xx > 530) & (yy < 60)] = 0
lab, n = N.label(N.binary_dilation(a > .25, iterations=3)); keep = np.append(False, N.sum(np.ones_like(a), lab, range(1, n + 1)) > 500); a *= N.gaussian_filter(N.binary_dilation(keep[lab], iterations=2).astype(float), 1.2)
col = np.where(a[..., None] > .02, (im - bg * (1 - a[..., None])) / np.maximum(a[..., None], .02), im).clip(0, 255)
S = 1.5; size = (int(W * S), int(H * S)); grow = lambda q: N.zoom(q, S, order=3)[:size[1], :size[0]]; al = np.clip(grow(a), 0, 1); up = np.dstack([np.clip(grow(col[..., c] * a), 0, al * 255) for c in range(3)])
solid = N.zoom((a > .6).astype(float), S, order=1)[:size[1], :size[0]]; edge = np.clip(N.gaussian_filter(N.binary_dilation(solid > .5, iterations=6).astype(float), 1.3) * 1.05, 0, 1); soft = N.gaussian_filter(edge, 9) * .7
under = np.maximum(edge * .96, soft); out = al + under * (1 - al); ink = np.array([22, 9, 44.])
rgb = (np.minimum(up * 1.13, al[..., None] * 255) + ink * (under * (1 - al))[..., None]) / np.maximum(out, 1e-3)[..., None]
res = Image.fromarray(np.dstack([rgb, out * 255]).clip(0, 255).astype('uint8'), 'RGBA'); box = Image.fromarray((out * 255).astype('uint8')).point(lambda v: 255 * (v > 10)).getbbox(); res = res.crop(box); print(res.size)
res.save(Path(__file__).resolve().parent.parent.parent / 'art/title.webp', quality=88, method=6)
