"""python3 tools/panels.py <folder with stills>   makes the manga panels of the home screen (art/*.jpg) from pictures of the game: two inks, hard contrast and printed dots."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps, ImageFilter
root = Path(__file__).resolve().parent.parent
src = Path(sys.argv[1])
# name: picture, crop (left, top, right, bottom as shares), size, dark ink, middle, paper
JOBS = {
    'world': (src / 'art-fly2.jpg', (.02, .0, .98, .97), (760, 420), ('#0b0813', '#e07b00', '#fff0b8')),
    'story': (root / 'story/trapcover.jpg', (.22, .10, .80, .80), (560, 420), ('#0b0813', '#c0392b', '#fff1dc')),
    'online': (src / 'art-duel3.jpg', (.16, .02, .84, 1), (560, 300), ('#0b0813', '#1c7fd6', '#eafaff')),
    'waves': (root / 'story/trap1.jpg', (.28, .10, .72, .74), (520, 300), ('#0b0813', '#7a1fd0', '#ffe3f4')),
}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
for name, (path, crop, size, inks) in JOBS.items():
    im = Image.open(path).convert('RGB'); w, h = im.size
    im = ImageOps.fit(im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h))), size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 140, 2))
    g = np.asarray(ImageOps.autocontrast(im.convert('L'), 2), float) / 255
    y, x = np.mgrid[0:size[1], 0:size[0]]; cell = 5.0; u, v = (x + y) / 1.414, (x - y) / 1.414
    dots = (np.cos(2 * np.pi * u / cell) + np.cos(2 * np.pi * v / cell)) / 4 + .5
    a, b, c = map(rgb, inks); k = np.clip(g + (dots - .5) * .34, 0, 1)[..., None]
    out = np.where(k < .5, a + (b - a) * np.clip((k - .16) / .22, 0, 1), b + (c - b) * np.clip((k - .56) / .14, 0, 1))
    Image.fromarray(out.clip(0, 255).astype('uint8')).save(root / f'art/{name}.jpg', quality=74, optimize=True, progressive=True)
