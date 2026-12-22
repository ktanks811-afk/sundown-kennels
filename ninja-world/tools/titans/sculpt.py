"""Sculpts the four titans and writes ../../titans.bin.   python3 tools/titans/sculpt.py   (numpy scikit-image fast-simplification)
Every piece is a distance field turned into triangles. A bone's piece starts at its joint and runs down -y; z is forward, +x the titan's left.
Materials: 0 rock body, 1 armour, 2 trim, 3 glowing, 4 horn or crystal, 5 dark joints, 6 leaves or snow.
File: length of the JSON (uint32), JSON, then for each piece positions (int16 x3 + material + shade as two uint8), normals (int8 x4), index (uint16)."""
import json, struct, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from skimage.measure import marching_cubes
import fast_simplification as fs
A = np.array
def L(p): return np.sqrt((p * p).sum(-1))
def ball(p, c, r): return L(p - A(c, 'f')) - r
def egg(p, c, r):
    r = A(r, 'f'); q = p - A(c, 'f'); k0 = L(q / r); k1 = L(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb):
    a, b = A(a, 'f'), A(b, 'f'); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); return L(p - a - h[..., None] * d) - (ra + (rb - ra) * h)
def rot(p, c, rx=0, ry=0, rz=0):
    q = p - A(c, 'f')
    for ang, (i, j) in ((rz, (0, 1)), (ry, (2, 0)), (rx, (1, 2))):
        if ang: s, k = np.sin(ang), np.cos(ang); u, v = q[..., i] * k + q[..., j] * s, -q[..., i] * s + q[..., j] * k; q = q.copy(); q[..., i], q[..., j] = u, v
    return q
def box(p, c, h, r=.6, rx=0, ry=0, rz=0):
    q = np.abs(rot(p, c, rx, ry, rz)) - (A(h, 'f') - r); return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def ring(p, c, R, r, ax=1, sq=1.):
    q = p - A(c, 'f'); o = [i for i in range(3) if i != ax]; return np.sqrt((np.sqrt(q[..., o[0]] ** 2 + q[..., o[1]] ** 2) - R) ** 2 + (q[..., ax] / sq) ** 2) - r
def drum(p, c, r, h, ax=1, e=.4):
    q = p - A(c, 'f'); o = [i for i in range(3) if i != ax]; a = np.sqrt(q[..., o[0]] ** 2 + q[..., o[1]] ** 2) - r + e; b = np.abs(q[..., ax]) - h + e; return np.minimum(np.maximum(a, b), 0) + np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) - e
def U(*d):
    o = d[0]
    for e in d[1:]: o = np.minimum(o, e)
    return o
def S(k, *d):
    o = d[0]
    for e in d[1:]: h = np.clip(.5 + .5 * (e - o) / k, 0, 1); o = e * (1 - h) + o * h - k * h * (1 - h)
    return o
def cut(a, b): return np.maximum(a, -b)
def shard(p, a, b, r, seed=0, n=6):
    """a crystal: a six-sided prism with a point"""
    a, b = A(a, 'f'), A(b, 'f'); d = b - a; l = np.linalg.norm(d); d = d / l; u = np.cross(d, [.31, .2, .93]); u /= np.linalg.norm(u); v = np.cross(d, u); q = p - a; t = q @ d; x, y = q @ u, q @ v; g = np.random.default_rng(seed); o = -t
    for i in range(n): w = i / n * 6.2832 + seed; k = r * g.uniform(.8, 1.1); side = x * np.cos(w) + y * np.sin(w); o = np.maximum(o, np.maximum(side - k * (.72 + .28 * np.clip(t / (l * .5), 0, 1)), (side * .9 + (t - l) * (r / (l * .42))) * .8))
    return o
def horn(p, pts, r0, r1, n=14, twist=0):
    P = A(pts, 'f'); t = np.linspace(0, 1, n); k = len(P) - 1
    def at(u):
        o = P.copy()
        for _ in range(k): o = o[:-1] * (1 - u) + o[1:] * u
        return o[0]
    Q = [at(u) for u in t]; rr = [r0 + (r1 - r0) * u ** .85 + (twist * (i % 2)) * (1 - u) for i, u in enumerate(t)]; return S(.35, *[cone(p, Q[i], Q[i + 1], rr[i], rr[i + 1]) for i in range(n - 1)])
def chip(p, d, seed, n, r, c=(0, 0, 0)):
    """flat faces struck off a rock"""
    g = np.random.default_rng(seed); v = g.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; q = p - A(c, 'f')
    for i in range(n): d = np.maximum(d, q @ v[i].astype('f') - r * g.uniform(.82, 1.08))
    return d
def plates(p, d, seed, size, depth, wide=.32):
    """the rock is split into blocks: grooves along the borders of random cells, and every block sits a little higher or lower"""
    lo, hi = p.reshape(-1, 3).min(0), p.reshape(-1, 3).max(0); g = np.random.default_rng(seed); near = np.abs(d) < size * .8 + depth; q = p[near]
    if not len(q): return d
    N = np.ceil((hi - lo) / size).astype(int) + 3; P = np.stack(np.meshgrid(*[np.arange(n) for n in N], indexing='ij'), -1).reshape(-1, 3); P = (P - 1 + g.uniform(.12, .88, P.shape)) * size + lo; h = g.uniform(-1, 1, len(P)).astype('f')
    from scipy.spatial import cKDTree
    dd, ii = cKDTree(P).query(q, k=2); a, b = P[ii[:, 0]], P[ii[:, 1]]; m = (((a + b) / 2 - q) * (b - a)).sum(-1) / np.linalg.norm(b - a, axis=1); e = np.clip(m / wide, 0, 1); e = e * e * (3 - 2 * e)
    d = d.copy(); d[near] += (depth * (1 - e) + h[ii[:, 0]] * depth * .45 * e).astype('f'); return d

def piece(f, lo, hi, tris, mat, res=None):
    lo, hi = A(lo, 'f'), A(hi, 'f'); res = res or max((np.prod(hi - lo) / 1.9e6) ** (1 / 3), .1); ax = [np.arange(l, h + res, res, dtype='f') for l, h in zip(lo, hi)]; p = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(p).astype('f')
    v, t, _, _ = marching_cubes(d, 0, spacing=(res,) * 3, gradient_direction='ascent'); v = v + lo
    for agg in (4, 5, 6, 7, 8, 9):
        if len(t) > tris * 1.1: v, t = fs.simplify(v.astype('f'), t.astype('i4'), target_count=int(tris), agg=agg)
    e = res * .8; n = np.stack([f(v + A(o, 'f') * e) - f(v - A(o, 'f') * e) for o in np.eye(3)], -1); n /= np.maximum(L(n), 1e-6)[:, None]
    # turn every triangle outwards
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); 
    if (fn * n[t].mean(1)).sum() < 0: t = t[:, ::-1]
    # shade: how deep in a hollow this spot is
    o = np.zeros(len(v), 'f')
    for s in (.8, 1.8, 3.6): o += np.clip(1 - f(v + n * s) / s, 0, 1) / 3
    return v, n, t, np.full(len(v), mat), 1 - np.clip(o * 1.25, 0, 1)

B = {}   # name -> list of (sdf, lo, hi, triangles, material)
def bone(name, *L_): B[name] = L_
both = lambda p: np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)

# ---------- the body all titans share
bone('thigh',
  (lambda p: plates(p, chip(p, S(3, cone(p, (0, 0, 0), (0, -23, 0), 9.2, 6.2), egg(p, (1.2, -8, 2), (8.6, 10.5, 8.4))), 3, 9, 12.5, (0, -10, 0)), 11, 6.5, .75), (-12, -31, -12), (13, 11, 13), 1500, 0),
  (lambda p: plates(p, cut(cut(egg(p, (2.6, -8.5, .8), (9.6, 13, 9.8)), egg(p, (.6, -8.5, .6), (8.8, 14, 9.0))), box(p, (-9, -8, 0), (7, 30, 20))), 21, 9, .55), (-6, -24, -12), (14, 7, 13), 900, 1))
bone('shin',
  (lambda p: plates(p, S(2.5, cone(p, (0, 0, 0), (0, -21, 0), 6.4, 5.4), egg(p, (0, -7.5, -2.6), (6.4, 9.5, 6.2))), 12, 6, .7), (-10, -28, -12), (10, 9, 10), 1100, 0),
  (lambda p: chip(p, cut(S(1.5, cone(p, (0, -4, 1.5), (0, -20, 1.8), 7.0, 8.8), box(p, (0, -12, 7.8), (2.2, 9, 2.6), 1)), np.maximum(-(p[..., 1] + 4.5 - .35 * np.abs(p[..., 0])), -1e3)), 5, 7, 12, (0, -12, 1)), (-11, -30, -10), (11, 0, 13), 1000, 1),
  (lambda p: U(ring(p, (0, -20.5, 1.6), 8.6, 1.3), ring(p, (0, -6.6, 1.2), 7.6, .8)), (-12, -23, -10), (12, -5, 13), 700, 2))
bone('foot',
  (lambda p: plates(p, np.maximum(S(1.6, egg(p, (0, -1.5, -1.5), (8.4, 6.5, 8.6)), box(p, (0, -3, 5), (7.4, 3.4, 8), 2.2), *[box(p, (x, -4, 13.6), (2.5, 2.6, 4), 1.5, ry=x * .03) for x in (-5, 0, 5)]), -(p[..., 1] + 6)), 14, 6, .5), (-11, -7, -12), (11, 7, 20), 1300, 0),
  (lambda p: U(*[box(p, (x, -4.2, 17.4), (1.7, 1.5, 2.2), .7, rx=.25) for x in (-5.2, 0, 5.2)]), (-9, -7, 13), (9, -1, 21), 420, 4),
  (lambda p: chip(p, cut(egg(p, (0, -1, 3), (8.6, 6.2, 9.4)), egg(p, (0, -3, 3), (7.8, 6.2, 9.0))), 8, 6, 9.5, (0, 0, 3)), (-10, -4, -8), (10, 7, 14), 520, 1))
bone('pelvis',
  (lambda p: plates(p, S(3, egg(p, (0, 1, 0), (14, 8, 10)), ball(p, (10, -2, 0), 8), ball(p, (-10, -2, 0), 8)), 15, 7, .7), (-20, -12, -13), (20, 11, 13), 1300, 5),
  (lambda p: U(ring(p * A([.74, 1, 1.02], 'f'), (0, 4, 0), 10.8, 1.9), box(p, (0, 3.6, 11.2), (4.6, 3.8, 1.6), 1)), (-19, -1, -14), (19, 9, 15), 1100, 2),
  (lambda p: U(*[box(p, (x * 1., -7.5 - .5 * (3 - abs(i - 1.5)), z), (3.9, 9.5, 1), .6, rx=rx, ry=ry) for i, (x, z, rx, ry) in enumerate([(-12.4, 7.5, -.16, -.75), (-4.6, 11.4, -.16, -.15), (4.6, 11.4, -.16, .15), (12.4, 7.5, -.16, .75)])], *[box(p, (x, -6.5, z), (4.2, 8.5, 1), .6, rx=.16, ry=ry) for x, z, ry in [(-10, -8.6, .6), (0, -11.2, 0), (10, -8.6, -.6)]]), (-19, -21, -15), (19, 5, 16), 3000, 1))
bone('torso',   # from the waist up; shoulders at (+-22, 27, 0), neck at (0, 35, 2)
  (lambda p: plates(p, S(3.5, cone(p, (0, 0, 0), (0, 12, 0), 9.6, 11), *[egg(p, (x, 22.5, 4.6), (10.8, 8.8, 9.2)) for x in (-9, 9)], *[egg(p, (x, 19, -5), (11.5, 14, 9)) for x in (-9.5, 9.5)], *[cone(p, (x * .2, 34, -2), (x, 28, -1), 7.4, 7) for x in (-19, 19)], egg(p, (0, 31, 0), (9, 9, 9))), 16, 7, .8), (-29, -11, -19), (29, 45, 19), 4200, 0),
  (lambda p: U(*[box(both(p), (4.3, y, 9.4 + .16 * y), (4.1, 2.7, 2.2), 1.6, ry=.28) for y in (0, 5.6, 11.2)]), (-10, -4, 5), (10, 15, 15), 900, 5),
  (lambda p: ring(p, (0, 22, 13.3), 6.3, 1.5, 2), (-9, 13, 10), (9, 31, 17), 800, 2),
  (lambda p: cut(ring(p * A([.70, 1, 1.05], 'f'), (0, 37.2, 0), 9.6, 2.5, 1, 1.5), box(p, (0, 37, 13), (4, 9, 8))), (-20, 30, -14), (20, 44, 14), 1100, 1))
bone('core', (lambda p: chip(p, ball(p, (0, 22, 12.6), 5.2), 4, 26, 4.8, (0, 22, 12.6)), (-7, 15, 6), (7, 29, 20), 420, 3))
bone('chest',   # covers the core until the titan is furious
  (lambda p: plates(p, cut(U(*[egg(p, (x, 22.8, 6), (11.6, 9.6, 10.6)) for x in (-7.6, 7.6)]), U(*[egg(p, (x, 22.8, 5.2), (11, 11.5, 10)) for x in (-7.6, 7.6)], box(p, (0, 22, -4), (40, 40, 12)))), 23, 10, .5), (-21, 11, 5), (21, 34, 19), 1700, 1),
  (lambda p: U(drum(p, (0, 22.4, 16.4), 5.4, 1.4, 2), *[box(p, (0, 22.4, 17), (8.4, 1.1, .9), .4, rz=a) for a in (.78, -.78)]), (-9, 14, 13), (9, 31, 20), 800, 2))
bone('upper',
  (lambda p: plates(p, S(2.5, ball(p, (0, 0, 0), 9.4), cone(p, (0, -4, 0), (0, -21, 0), 7.4, 5.6), egg(p, (0, -10.5, 2), (6.6, 8, 7.2))), 17, 6.5, .7), (-12, -28, -12), (12, 11, 12), 1500, 0),
  (lambda p: U(ring(p, (0, -15.6, .4), 7.4, 1.2), ring(p, (0, -18.4, .3), 6.9, .9)), (-10, -21, -10), (10, -13, 10), 560, 2))
bone('fore',
  (lambda p: plates(p, S(2, cone(p, (0, 0, 0), (0, -21, 0), 6.2, 6.2), egg(p, (.8, -8, 0), (8, 9.5, 7.6))), 18, 6, .7), (-10, -28, -10), (11, 8, 10), 1100, 0),
  (lambda p: chip(p, np.maximum(cone(p, (0, -7, 0), (0, -19.5, 0), 8.3, 9.8), np.maximum(p[..., 1] + 4.6, -21.5 - p[..., 1])), 6, 9, 13, (0, -13, 0)), (-13, -31, -13), (13, 3, 13), 1100, 1),
  (lambda p: U(ring(p, (0, -20, 0), 9.4, 1.4), ring(p, (0, -5.4, 0), 8.2, 1.1), *[chip(p, cone(p, (np.sin(a) * 8.5, -12.5, np.cos(a) * 8.5), (np.sin(a) * 14, -8.5, np.cos(a) * 14), 1.8, .2), 9, 4, 30) for a in (1.0, 1.75, 2.5)]), (-13, -23, -14), (16, -3, 13), 1100, 2),
  (lambda p: ball(p, (0, 0, 0), 6.6), (-7.5, -7.5, -7.5), (7.5, 7.5, 7.5), 260, 5))
def fist(p):   # knuckles down, thumb towards the front
    k = box(p, (0, -6.6, 0), (6.2, 6, 7.4), 2.2)
    for i, z in enumerate((-5.7, -1.9, 1.9, 5.7)): k = np.minimum(k, S(.5, box(p, (-1.4, -10.6 + .3 * abs(z) * .5, z), (5.4, 3.4, 1.85), 1.3), box(p, (-6.4, -7.6, z), (1.9, 3.6, 1.75), 1.2)))
    return S(.8, k, cone(p, (-2, -3.6, 8), (-7, -7.6, 7), 2.6, 2.1), ball(p, (0, -1, 0), 6.2))
bone('fist',
  (lambda p: plates(p, fist(p), 19, 6, .4), (-11, -17, -11), (9, 7, 13), 2000, 0),
  (lambda p: chip(p, U(*[box(p, (1.4, -11.4 + .15 * abs(z), z), (4.4, 3.4, 1.6), .7) for z in (-5.7, -1.9, 1.9, 5.7)], box(p, (5.6, -6, 0), (1.5, 4.6, 7), .8)), 5, 5, 14, (0, -7, 0)), (-4, -17, -9), (9, 0, 9), 1000, 1))
bone('knee',
  (lambda p: chip(p, cut(S(1.5, egg(p, (0, 0, 5.5), (7.6, 8.2, 5.8)), cone(p, (0, 3, 8), (0, 12, 10.4), 4, .7)), box(p, (0, 0, -2), (20, 20, 6))), 31, 12, 9.4, (0, 1.4, 5)), (-9, -10, 2), (9, 14, 15), 900, 1),
  (lambda p: U(shard(p, (0, -1, 9), (0, -.6, 14.6), 3.2, 2)), (-5, -6, 7), (5, 5, 16), 160, 3))

# ---------- what makes each titan its own: head, crown, eyes, jaw, shoulder and back
def pair(p): return both(p)
def face(p, brow, k): return S(k, egg(p, (0, 7, 1), (8.4, 9.6, 9.4)), box(both(p), (4.4, 9.2 + brow, 8.2), (5, 1.7, 3), 1, rz=-.22, ry=.32), egg(p, (0, 3, 6.5), (5.6, 4.6, 5.4)))
def sockets(p, d): return cut(d, U(*[box(p, (x * 3.8, 7.2, 10), (2.7, 1.05, 3), .5, rz=x * .2) for x in (-1, 1)]))
def head(i, *body): bone(f'head{i}', *body, (lambda p: U(*[box(p, (x * 3.8, 7.2, 7.7), (2.9, 1.3, 1), .4, rz=x * .2) for x in (-1, 1)]), (-8, 4, 5), (8, 11, 10), 160, 3))
def jaw(i, *b): bone(f'jaw{i}', *b)      # turns at (0, 1, 1) of the head
# 0 Gorogan: a mountain with a helmet of slabs, tusks from below, a wood and a small gate on the back
head(0, (lambda p: sockets(p, plates(p, face(p, .6, 1.6), 41, 5.5, .6)), (-12, -5, -11), (12, 19, 15), 2300, 0),
  (lambda p: chip(p, cut(S(1, egg(p, (0, 9.5, -.6), (10.2, 10, 10.6)), box(p, (0, 11.4, 9.6), (8.6, 1.9, 2.8), .7, rx=.2)), U(box(p, (0, 0, 0), (20, 7.6, 20)), box(p, (0, 4, 14), (7.6, 6.6, 8)))), 7, 12, 11.2, (0, 8, 0)), (-12, 6, -13), (12, 21, 14), 1300, 1))
jaw(0, (lambda p: plates(p, cut(S(1.4, box(p, (0, -2.6, 6), (6.4, 2.9, 5.4), 1.8), box(both(p), (5.6, -.4, 2), (1.8, 3, 4), 1)), box(p, (0, .6, 6.5), (4.6, 1.4, 5), .5)), 42, 5, .4), (-9, -7, -4), (9, 4, 13), 900, 1),
  (lambda p: horn(both(p), [(4.6, -1, 9.4), (6.4, 1, 13), (5.8, 7, 13.4)], 1.7, .3, 8), (-9, -4, 6), (9, 10, 17), 420, 4))
bone('crown0', (lambda p: chip(p, U(*[box(p, (x, 19 + h, z), (2.6, 4.6 + h, 2.4), .5, rz=-x * .06, rx=-.12) for x, h, z in [(-6.4, 0, 1), (0, 2.4, 2.4), (6.4, 0, 1), (-3.4, 0, -5), (3.4, 0, -5)]]), 3, 8, 15, (0, 17, 0)), (-11, 12, -9), (11, 30, 7), 900, 1), (lambda p: shard(p, (0, 17.5, 4.4), (0, 19.8, 8.6), 2.3, 1), (-4, 14, 3), (4, 23, 10), 120, 3))
bone('shoulder0', (lambda p: chip(p, U(box(p, (3, 5.4, 0), (10.6, 5, 11.6), 1.4, rz=-.42), box(p, (8, -1, 0), (4, 7.6, 10), 1.2, rz=-.2), box(p, (1, 10.6, -1), (7, 3.6, 7.6), 1.2, rz=-.35)), 51, 14, 14.2, (3, 4, 0)), (-12, -11, -14), (17, 18, 14), 1500, 1), (lambda p: shard(p, (10, 5, 0), (14.6, 7.6, 0), 3.4, 3), (6, 0, -5), (17, 12, 5), 140, 3),
  (lambda p: U(*[ball(p, c, r) for c, r in (((0, 13.6, 2), 3.4), ((-4, 13.8, -3), 2.8), ((3, 11.8, -5), 2.6))]), (-8, 9, -9), (5, 18, 7), 330, 6))
def tier(p, x, y, z, r, h, turn):      # one ring of a pine: a cone with a ragged, pointed skirt
    q = p - np.array([x, y, z]); a = np.arctan2(q[..., 2], q[..., 0]) * 3.5 + turn; edge = np.abs(np.arcsin(np.sin(a))) / (np.pi / 2); up = q[..., 1]
    return np.maximum((np.hypot(q[..., 0], q[..., 2]) - r * np.clip(1 - up / h, 0, 2) * (.74 + .3 * edge)) * h / np.hypot(h, r), -up - .5 * edge) * .8
def tree(p, x, y, z, s): return U(*[tier(p, x, y + s * (1.5 + 1.9 * i), z, s * (2.7 - .6 * i), s * (3.7 - .3 * i), i * 1.7) for i in range(3)], cone(p, (x, y - s, z), (x, y + s * 2, z), .6 * s, .5 * s))
bone('back0', (lambda p: plates(p, chip(p, S(4, cone(p, (0, 12, -10), (0, 35, -15), 15, 6), cone(p, (-9, 16, -10), (-12, 34, -13), 8, 3.4), cone(p, (10, 14, -11), (13, 29, -15), 8, 4)), 61, 22, 17.5, (0, 22, -12)), 24, 7, .7), (-25, 0, -32), (25, 46, -2), 2300, 0),
  (lambda p: U(tree(p, -9, 34, -13, 1.25), tree(p, -13, 30, -16, 1.0), tree(p, 12, 29.5, -16, 1.3), tree(p, 9, 30, -20, .9), tree(p, -3, 38, -19, 1.0), egg(p, (0, 40, -15), (6.4, 1.4, 5.6))), (-19, 26, -26), (19, 50, -8), 3200, 6),
  (lambda p: U(*[cone(p, (x, 39, -13), (x * .92, 47.5, -13), .62, .55) for x in (-3.2, 3.2)], box(p, (0, 45.2, -13), (4.6, .45, .5), .2), box(p, (0, 47.6, -13), (5.6, .62, .8), .25)), (-7, 38, -15), (7, 50, -11), 420, 2), (lambda p: shard(p, (0, 21, -25), (0, 23, -32), 5, 8), (-7, 14, -34), (7, 30, -23), 160, 3))
# 1 Magmaruk: a furnace demon with ram horns, fangs, spikes and chimneys
head(1, (lambda p: sockets(p, plates(p, S(1.4, face(p, 1.2, 1.4), box(both(p), (6.4, 3.4, 5.4), (2, 4.4, 4), 1.2, ry=.3)), 43, 4.6, .55)), (-12, -5, -11), (12, 19, 15), 2300, 0),
  (lambda p: chip(p, cut(U(cut(egg(p, (0, 8, 2), (9.8, 10.6, 9.6)), box(p, (0, 6.6, 12), (7.4, 2.2, 8), .8)), box(p, (0, 12, 10), (1.6, 6, 2), .6, rx=-.3)), box(p, (0, 0, -4), (20, 40, 9))), 9, 9, 12, (0, 7, 2)), (-12, -5, 3), (12, 21, 15), 1200, 1), (lambda p: U(*[cone(both(p), (x, 1.6, 10.6), (x, -1.6, 11.6), .95, .12) for x in (1.3, 4)]), (-6, -3, 9), (6, 3, 13), 260, 4))
jaw(1, (lambda p: chip(p, cut(S(1.4, box(p, (0, -3, 6), (6, 2.6, 5.6), 1.6, rx=-.1), cone(p, (0, -4, 10), (0, -8.6, 12.4), 2.6, .6), box(both(p), (5.6, -.6, 1.6), (1.6, 3, 4), .8)), box(p, (0, .4, 6.5), (4.4, 1.6, 5), .5)), 4, 6, 12, (0, -3, 5)), (-9, -11, -4), (9, 4, 15), 900, 1), (lambda p: U(*[cone(both(p), (x, -1.4, 10), (x, 2.6, 10.8), .95, .12) for x in (1.2, 4.2)]), (-6, -3, 8), (6, 4, 13), 260, 4))
bone('crown1', (lambda p: horn(both(p), [(6, 13, 0), (17, 21, -3), (24, 14, 4), (18, 22, 14), (15, 32, 10)], 3.8, .35, 20, .45), (-24, 7, -7), (24, 36, 15), 2000, 4), (lambda p: ring(both(p), (8.4, 15, -.4), 3.7, .9, 0), (-13, 9, -6), (13, 21, 6), 500, 2))
bone('shoulder1', (lambda p: chip(p, cut(S(1, egg(p, (3, 2.6, 0), (12.6, 11, 13)), box(p, (6, 7, 0), (6, 4, 4), 1.4, rz=-.5)), egg(p, (0, -3, 0), (10.6, 11, 11))), 52, 12, 13.4, (2, 2, 0)), (-12, -11, -15), (18, 16, 15), 1300, 1), (lambda p: U(*[horn(p, [a, tuple(A(a) * 1.35 + A([0, 1.5, 0])), b], 2.7, .25, 8) for a, b in (((6, 9, 0), (14, 24, 0)), ((9, 5.4, 6.4), (19.6, 14, 10)), ((9, 5.4, -6.4), (19.6, 14, -10)))]), (2, 2, -13), (22, 27, 13), 900, 4), (lambda p: ring(p, (4.4, 0, 0), 10.8, 1, 0), (0, -13, -13), (9, 13, 13), 420, 3))
bone('back1', (lambda p: chip(p, cut(U(*[cone(p, (x, 14, -10), (x * 1.35, h, -19), 6.2, 4.4) for x, h in ((-9, 38), (0, 46), (9, 38))], S(3, egg(p, (0, 18, -11), (16, 13, 8)))), U(*[cone(p, (x * 1.3, h - 7, -18), (x * 1.42, h + 9, -21), 3, 3.4) for x, h in ((-9, 38), (0, 46), (9, 38))])), 62, 14, 22, (0, 26, -12)), (-22, 2, -27), (22, 53, -2), 2300, 1), (lambda p: U(*[ball(p, (x * 1.32, h - 1.6, -18.6), 3.4) for x, h in ((-9, 38), (0, 46), (9, 38))], *[box(p, (x, 18, -18.8), (1, 5.6, 1.6), .5) for x in (-8, -4, 0, 4, 8)]), (-17, 11, -24), (17, 49, -13), 700, 3), (lambda p: U(*[ring(p, (x * 1.33, h - 3.4, -18.4), 4.9, .9) for x, h in ((-9, 38), (0, 46), (9, 38))]), (-19, 32, -26), (19, 46, -11), 700, 2))
# 2 Yukimora: a calm white mask under antlers of ice, crystals on the shoulders and a fan of ice on the back
head(2, (lambda p: plates(p, S(1.4, egg(p, (0, 7, -.6), (8.6, 9.8, 9.4)), egg(p, (0, 2, 4), (5.4, 4.6, 5))), 44, 5, .5), (-11, -5, -12), (11, 19, 12), 1300, 0),
  (lambda p: sockets(p, cut(cut(S(1.2, egg(p, (0, 6.4, 3), (8.2, 11, 8.6)), cone(p, (0, 10, 11), (0, 3.4, 12.6), .8, 1.5)), egg(p, (0, 6.4, 1.4), (8, 10.8, 8))), box(p, (0, 6, -4), (20, 30, 7)))), (-10, -6, 2), (10, 19, 16), 1500, 1), (lambda p: U(*[box(both(p), (3.8, 10.4, 10.2), (2.6, .5, .8), .3, rz=.34), cone(both(p), (5.6, 4, 9.2), (4.8, -.6, 9.6), .6, .2)], egg(p, (0, 13.4, 10), (1, 1.8, .8))), (-8, -3, 7), (8, 17, 13), 420, 2))
jaw(2, (lambda p: chip(p, cut(S(1, egg(p, (0, -2, 5.4), (5.4, 3.8, 5.8)), cone(p, (0, -4, 8), (0, -12, 8.4), 2.4, .4)), box(p, (0, 1.4, 5), (4, 1.8, 5), .5)), 5, 6, 12, (0, -3, 5)), (-8, -14, -2), (8, 3, 13), 700, 1))
def antler(p):
    q = both(p); return U(horn(q, [(4.6, 14, 0), (11, 18, -4), (17, 26, 0), (15, 38, 5)], 2.1, .3, 14), horn(q, [(9.4, 19.4, -2), (12, 22, 6), (10, 28, 9)], 1.4, .25, 7), horn(q, [(13.6, 25, -1), (21, 27, -2), (24, 34, 1)], 1.4, .25, 7), horn(q, [(14.8, 30, 1), (10, 34, 1), (8.4, 40, 0)], 1.1, .2, 7))
bone('crown2', (lambda p: chip(p, antler(p), 2, 1, 60), (-27, 10, -8), (27, 43, 12), 2200, 4), (lambda p: U(ring(p, (0, 13.4, 0), 9, 1.2), shard(p, (0, 13, 8), (0, 24, 10.4), 2.4, 4), *[shard(both(p), (4.4, 13, 7), (6.2, 20, 9.4), 1.7, 5)]), (-11, 11, -11), (11, 26, 13), 700, 2))
ICE = [((4, 5, 0), (16, 26, 0), 4), ((6, 3, 6), (20, 14, 12), 3.2), ((6, 3, -6), (20, 15, -12), 3.2), ((0, 7, 5), (4, 21, 11), 2.8), ((0, 7, -5), (4, 22, -11), 2.8), ((9, 0, 0), (23, 6, 1), 2.6)]
bone('shoulder2', (lambda p: chip(p, cut(egg(p, (3, 2, 0), (12.4, 10.6, 12.6)), egg(p, (0, -3.4, 0), (10.6, 11, 11))), 53, 10, 13, (2, 2, 0)), (-12, -11, -15), (17, 14, 15), 900, 1), (lambda p: U(*[shard(p, a, b, r, i) for i, (a, b, r) in enumerate(ICE)]), (-4, -4, -16), (26, 29, 16), 900, 4), (lambda p: ring(p, (4, 0, 0), 10.8, 1, 0), (0, -13, -13), (8, 13, 13), 420, 3))
FAN = [((0, 20, -11), (a * 1., 0, 0), h, r) for a, h, r in ((-1.15, 30, 3), (-.75, 36, 3.8), (-.36, 42, 4.4), (0, 47, 5), (.36, 42, 4.4), (.75, 36, 3.8), (1.15, 30, 3))]
bone('back2', (lambda p: chip(p, S(2, egg(p, (0, 19, -10), (14, 13, 8.6))), 63, 14, 15, (0, 19, -10)), (-17, 4, -21), (17, 34, 0), 900, 1), (lambda p: U(*[shard(p, c, (np.sin(a[0]) * h * .86, 20 + np.cos(a[0]) * h * .74, -20 - h * .08), r, i + 3) for i, (c, a, h, r) in enumerate(FAN)]), (-32, 8, -28), (32, 60, -7), 1300, 4), (lambda p: shard(p, (0, 19, -17), (0, 19, -24), 5, 7), (-7, 12, -26), (7, 26, -15), 160, 3))
# 3 Raigorn: a storm hawk with a crest of bolts, drums on the shoulders and a great ring of drums behind
head(3, (lambda p: sockets(p, plates(p, S(1.5, face(p, .9, 1.4), cone(p, (0, 6, 9), (0, 1.6, 18), 4, 1)), 45, 5, .5)), (-12, -5, -11), (12, 19, 20), 2000, 0),
  (lambda p: chip(p, cut(cut(U(egg(p, (0, 8.6, 0), (9.8, 10.4, 10.4)), cut(cone(p, (0, 9, 8), (0, 1, 21), 4.6, .5), box(p, (0, -4, 12), (9, 4.6, 14)))), box(both(p), (6, 7, 10.4), (4.4, 2, 5), .6, rz=.2)), box(p, (0, -6, 0), (20, 9, 12))), 10, 9, 13, (0, 8, 2)), (-12, 0, -12), (12, 21, 23), 1600, 1))
jaw(3, (lambda p: chip(p, cut(S(1.2, cone(p, (0, -2, 3), (0, -2.8, 14), 4.4, .8), box(both(p), (5, -.6, 1.6), (1.6, 3, 4), .8)), box(p, (0, 1.2, 8), (3, 2, 8), .4)), 5, 5, 13, (0, -3, 5)), (-8, -8, -4), (8, 4, 17), 800, 1))
def bolt(p, pts, t):
    o = None
    for (a, b, ra, rb) in pts: d = cone(p * A([1 / t, 1, 1], 'f'), a, b, ra, rb) ; o = d if o is None else np.minimum(o, d)
    return o * min(1, t)
bone('crown3', (lambda p: U(bolt(p, [((0, 17, 6), (0, 25, 0), 2.2, 2.6), ((0, 25, 0), (0, 24, -5), 2.6, 2.4), ((0, 24, -5), (0, 37, -13), 2.3, .2)], .6), *[horn(both(p), [(8, 9, 0), (15, 12 + k * 5, -4), (17 - k * 2, 21 + 7 * k, -11)], 2.4 - .4 * k, .2, 9) for k in (0, 1)]), (-20, 6, -16), (20, 40, 9), 1700, 2), (lambda p: shard(p, (0, 15.6, 8.4), (0, 17.6, 12.2), 2.3, 1), (-4, 12, 6), (4, 21, 14), 120, 3))
def dr(p, c, r, h, ax): return drum(p, c, r, h, ax, .8)
bone('shoulder3', (lambda p: chip(p, cut(egg(p, (2, 2, 0), (12, 10.6, 12.6)), egg(p, (0, -3.4, 0), (10.6, 11, 11))), 54, 10, 13, (2, 2, 0)), (-12, -11, -15), (16, 14, 15), 900, 1), (lambda p: dr(p, (11.4, 4, 0), 8, 5, 0), (5, -6, -10), (18, 14, 10), 520, 1), (lambda p: U(ring(p, (7.4, 4, 0), 8.1, 1.2, 0), ring(p, (15.6, 4, 0), 8.1, 1.2, 0)), (5, -7, -11), (18, 15, 11), 900, 2), (lambda p: U(drum(p, (16.8, 4, 0), 4.6, .6, 0, .3)), (15, -2, -6), (18.6, 10, 6), 160, 3))
RD = [(np.sin(a) * 29, 27 + np.cos(a) * 29) for a in np.linspace(-2.05, 2.05, 7)]
bone('back3', (lambda p: U(ring(p, (0, 27, -17), 29, 1.6, 2), *[cone(p, (x * 5, 20, -8), (x * 22, 27 + s * 18, -17), 2.6, 1.6) for x in (-1, 1) for s in (-.3, 1)]), (-32, -5, -21), (32, 59, -5), 1700, 2), (lambda p: U(*[dr(p, (x, y, -17), 6, 4, 2) for x, y in RD]), (-37, 3, -22), (37, 64, -12), 1500, 1), (lambda p: U(*[drum(p, (x, y, -17), 3.7, 4.8, 2, .3) for x, y in RD]), (-37, 3, -23), (37, 64, -11), 800, 3), (lambda p: chip(p, egg(p, (0, 20, -10), (12, 11, 7.4)), 64, 12, 13, (0, 20, -10)), (-14, 6, -19), (14, 33, -1), 700, 1))

def job(k):
    name, i = k
    try: return piece(*B[name][i])
    except Exception as e: raise RuntimeError(f'{name} {i}: {e}')
if __name__ == '__main__':
    only = sys.argv[1:]; todo = [(n, i) for n in B for i in range(len(B[n])) if not only or n in only]
    with ProcessPoolExecutor(4) as ex: done = dict(zip(todo, ex.map(job, todo)))
    head_, blob = [], b''; total = 0
    for n in B:
        parts = [done[k] for k in todo if k[0] == n]
        if not parts: continue
        v = np.concatenate([q[0] for q in parts]); nn = np.concatenate([q[1] for q in parts]); m = np.concatenate([q[3] for q in parts]); o = np.concatenate([q[4] for q in parts]); off = np.cumsum([0] + [len(q[0]) for q in parts]); t = np.concatenate([q[2] + off[i] for i, q in enumerate(parts)]); assert len(v) < 65536
        rec = np.zeros(len(v), dtype=[('p', '<i2', 3), ('m', 'u1'), ('o', 'u1')]); rec['p'] = np.round(v * 400); rec['m'] = m; rec['o'] = np.round(o * 255); nb = np.zeros((len(v), 4), 'i1'); nb[:, :3] = np.round(nn * 127); b = rec.tobytes() + nb.tobytes() + t.astype('<u2').tobytes(); b += b'\0' * (-len(b) % 4)
        head_.append([n, len(v), len(t)]); blob += b; total += len(t); print(n, len(v), len(t), v.min(0).round(1), v.max(0).round(1))
    h = json.dumps(head_).encode(); h += b' ' * (-(len(h) + 4) % 4); open(sys.path[0] + '/../../titans.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); print(total, 'triangles', len(blob) // 1024, 'KB')
