"""python3 tools/lobby/seals.py <a Japanese font file>   draws the seals that float on the loading screen: art/seal-1.svg to seal-4.svg. The signs become outlines, so no phone needs the font. Needs fonttools."""
import sys
from math import cos, sin, pi
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
art = Path(__file__).resolve().parent.parent.parent / 'art'; font = TTFont(sys.argv[1], fontNumber=0); cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
def sign(ch, x, y, size, turn=0):
    g = glyphs[cmap[ord(ch)]]; b = BoundsPen(glyphs); g.draw(b); x0, y0, x1, y1 = b.bounds; k = size / max(x1 - x0, y1 - y0); c, s = cos(turn) * k, sin(turn) * k; mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    p = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); g.draw(TransformPen(p, (c, s, s, -c, x - c * mx - s * my, y - s * mx + c * my))); return f'<path d="{p.getCommands()}" fill="currentColor" stroke="none"/>'
P = lambda r, a: (r * sin(a), -r * cos(a)); poly = lambda r, n, t=0: '<path d="M' + 'L'.join('%.1f %.1f' % P(r, t + i / n * 2 * pi) for i in range(n)) + 'Z"/>'; ring = lambda r, w=0: f'<circle r="{r}"' + (f' stroke-width="{w}"' if w else '') + '/>'
ticks = lambda r, q, n: '<path d="' + ''.join('M%.1f %.1fL%.1f %.1f' % (*P(r, i / n * 2 * pi), *P(q, i / n * 2 * pi)) for i in range(n)) + '"/>'; dots = lambda r, n, s, t=0: ''.join('<circle cx="%.1f" cy="%.1f" r="%s" fill="currentColor"/>' % (*P(r, t + i / n * 2 * pi), s) for i in range(n))
def save(i, colour, light, body, w=2.4):
    (art / f'seal-{i}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220"><g fill="none" stroke-linejoin="round" stroke-linecap="round"><g color="{colour}" stroke="{colour}" stroke-width="{w * 3.4:.1f}" opacity=".22">{body}</g><g color="{light}" stroke="{light}" stroke-width="{w}">{body}</g></g></svg>')
# 1 the great circle behind the throne: two triangles in rings, with the signs for fire, water, wood, metal, earth, soul, blood and trap round it
save(1, '#a531f0', '#e3b8ff', ring(104) + ring(100, .7) + ring(80) + ''.join(sign(c, *P(90, i / 8 * 2 * pi), 12, i / 8 * 2 * pi) for i, c in enumerate('火水木金土魂血罠')) + ''.join('<path d="M%.1f %.1fL%.1f %.1f"/>' % (*P(82, (i + .5) / 8 * 2 * pi), *P(98, (i + .5) / 8 * 2 * pi)) for i in range(8)) + poly(80, 3) + poly(80, 3, pi) + ring(40) + ring(36, .7) + dots(80, 6, 2.6), 1.1)
# 2 the sign of the game: a triangle with three small rings, as in its name
save(2, '#e08a1e', '#ffdf8a', ring(100) + ring(92, 1) + poly(92, 3) + ring(45) + poly(45, 3, pi) + dots(100, 3, 7) + dots(0, 1, 6) + ticks(92, 84, 24))
# 3 the seal: 封 in a ring with eight marks
save(3, '#c23cff', '#f1c9ff', ring(100) + ring(64) + sign('封', 0, 0, 74) + ticks(70, 94, 8) + dots(82, 8, 3.4, pi / 8), 2.6)
# 4 the trap: 罠 in two crossed squares
save(4, '#18b9c9', '#b4fbff', poly(102, 4) + poly(102, 4, pi / 4) + ring(60) + sign('罠', 0, 0, 66) + dots(102, 8, 4), 2.6)
