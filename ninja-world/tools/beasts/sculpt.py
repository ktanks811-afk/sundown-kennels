# Sculpts a giant beast out of soft shapes and writes it as a small GLB. See make.py for the ten beasts.
# Every bone rests without a turn, so a turn in the game is always about the beast's own axes: +Z ahead, +Y up, +X its left. A beast is about 2 units tall.
# Colours are numbers into a palette the game fills in: 0 fur, 1 light, 2 dark, 3 bone, 4 glow, 5 mouth, 6 accent, 7 eye.
import json, struct
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
A = np.array
def rot(x=0, y=0, z=0):
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return A([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ A([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ A([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
flip = lambda p: A([-p[0], p[1], p[2]], float)

class Beast:
    def __init__(s, name, res=0.022):
        s.name, s.res, s.bones, s.order, s.soft, s.hard, s.paint, s.info = name, res, {}, [], [], [], {}, {}
    # ---------- skeleton. 'L' in front of a name makes both sides
    def bone(s, name, parent, at):
        if name[0] == 'L' and name[1].isupper() or name[0] == 'L' and name[1].isdigit():
            for side in 'LR':
                p = side + parent[1:] if parent and 'L' + parent[1:] in s.bones and parent[0] == 'L' else parent
                s.bones[side + name[1:]] = (p, A(at, float) if side == 'L' else flip(at)); s.order.append(side + name[1:])
        else: s.bones[name] = (parent, A(at, float)); s.order.append(name)
    def both(s, bone): return bone[0] == 'L' and 'R' + bone[1:] in s.bones
    # ---------- soft shapes melt into each other; shapes in another group stay apart
    def cap(s, bone, a, b, ra, rb, pal=0, k=0.06, g='body', mirror=False, flat=(1, 1, 1)):
        s.soft.append(dict(t='cap', bone=bone, a=A(a, float), b=A(b, float), ra=ra, rb=rb, pal=pal, k=k, g=g, flat=A(flat, float)))
        if mirror or s.both(bone): s.soft.append(dict(t='cap', bone=('R' + bone[1:]) if s.both(bone) else bone, a=flip(a), b=flip(b), ra=ra, rb=rb, pal=pal, k=k, g=g, flat=A(flat, float)))
    def ell(s, bone, c, r, turn=(0, 0, 0), pal=0, k=0.06, g='body', mirror=False):
        s.soft.append(dict(t='ell', bone=bone, c=A(c, float), r=A(r, float), R=rot(*turn), pal=pal, k=k, g=g))
        if mirror or s.both(bone): s.soft.append(dict(t='ell', bone=('R' + bone[1:]) if s.both(bone) else bone, c=flip(c), r=A(r, float), R=rot(turn[0], -turn[1], -turn[2]), pal=pal, k=k, g=g))
    # ---------- hard shapes with their own edges: horns, claws, teeth, tufts of fur, plates
    def add(s, bone, P, F, pal, mirror=False, smooth=True):
        P = A(P, float); F = A(F, int); O = P.mean(0)
        if np.einsum('ij,ij->', P[F[:, 0]] - O, np.cross(P[F[:, 1]] - O, P[F[:, 2]] - O)) < 0: F = F[:, ::-1]      # always inside out the right way
        s.hard.append((bone, P, F, pal, smooth))
        if mirror or s.both(bone): s.hard.append((('R' + bone[1:]) if s.both(bone) else bone, P * [-1, 1, 1], F[:, ::-1], pal, smooth))
    # a bent spike through points; flat squeezes it into a blade, across the direction `up`
    def spike(s, bone, pts, r, pal=3, sides=7, flat=1.0, up=(0, 1, 0), power=1.25, mirror=False, seg=7, tip=None, base=1.0, rings=0):
        pts = A(pts, float); t = np.linspace(0, 1, seg + 1); n = len(pts) - 1
        C = A([[sum(c * p for c, p in zip(bern(n, u), pts[:, j])) for j in range(3)] for u in t]); P = []; F = []; pals = []
        for i, u in enumerate(t):
            d = C[min(i + 1, seg)] - C[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9; x = np.cross(d, A(up, float)); x = x / np.linalg.norm(x) if np.linalg.norm(x) > 1e-4 else A([1., 0, 0]); y = np.cross(x, d)
            w = r * (base + (1 - base) * min(1, u * 4)) * (1 - u ** power) + r * 0.02
            if rings and i % 2: w *= 1.13
            for q in range(sides): a = q / sides * 2 * np.pi; P.append(C[i] + x * np.cos(a) * w + y * np.sin(a) * w * flat)
        for i in range(seg):
            for q in range(sides):
                a, b = i * sides + q, i * sides + (q + 1) % sides; F += [[a, b, a + sides], [b, b + sides, a + sides]]; pals += [pal if tip is None or (i + .5) / seg < tip[0] else tip[1]] * 2
        P.append(C[0]); F += [[len(P) - 1, (q + 1) % sides, q] for q in range(sides)]; pals += [pal] * sides
        s.add(bone, P, F, pals, mirror)
    # a thin sheet given by a grid of points, with a little thickness
    def sheet(s, bone, G, pal=0, thick=0.012, mirror=False, rim=None):
        G = A(G, float); m, n = G.shape[:2]; du = np.gradient(G, axis=0); dv = np.gradient(G, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        P = np.concatenate([(G + N * thick / 2).reshape(-1, 3), (G - N * thick / 2).reshape(-1, 3)]); F = []; pals = []; o = m * n
        for i in range(m - 1):
            for j in range(n - 1):
                a, b, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j; p = pal(i / (m - 2 or 1), j / (n - 2 or 1)) if callable(pal) else pal
                F += [[a, d, b], [b, d, c], [o + a, o + b, o + d], [o + b, o + c, o + d]]; pals += [p] * 4
        edge = [(0, j, 0, j + 1) for j in range(n - 1)] + [(m - 1, j + 1, m - 1, j) for j in range(n - 1)] + [(i + 1, 0, i, 0) for i in range(m - 1)] + [(i, n - 1, i + 1, n - 1) for i in range(m - 1)]
        for i, j, k, l in edge: a, b = i * n + j, k * n + l; F += [[a, b, o + a], [b, o + b, o + a]]; pals += [rim if rim is not None else (pal(i / (m - 1), j / (n - 1)) if callable(pal) else pal)] * 2
        s.add(bone, P, F, pals, mirror)
    def ball(s, bone, c, r, pal=7, mirror=False, n=8, turn=(0, 0, 0), squash=None):
        P = []; F = []
        for i in range(n + 1):
            for j in range(n * 2): a, b = i / n * np.pi, j / n * np.pi; P.append([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)])
        for i in range(n):
            for j in range(n * 2): a, b = i * n * 2 + j, i * n * 2 + (j + 1) % (n * 2); F += [[a, b, a + n * 2], [b, b + n * 2, a + n * 2]]
        P = A(P) * (A(r, float) if np.ndim(r) else r) @ rot(*turn).T + A(c); s.add(bone, P, F, pal, mirror)
    # a rough lump of stone
    def rock(s, bone, c, r, pal=0, seed=1, mirror=False, top=None, cuts=11):
        rng = np.random.default_rng(seed); from scipy.spatial import ConvexHull
        D = rng.normal(size=(cuts * 2, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); P = D * rng.uniform(.82, 1.08, (len(D), 1)) * A(r, float) + A(c); H = ConvexHull(P); F = H.simplices.copy()
        for i, f in enumerate(F):
            if np.dot(np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]), H.equations[i][:3]) < 0: F[i] = f[::-1]
        pals = [top if top is not None and H.equations[i][1] > .55 else pal for i in range(len(F))]; s.add(bone, P, F, pals, mirror, smooth=False)

    # ---------- from shapes to a mesh
    def field(s, prims, X):
        D = np.empty((len(prims), len(X)), np.float32)
        for i, p in enumerate(prims):
            if p['t'] == 'cap':
                f = p['flat']; x, a, b = X / f, p['a'] / f, p['b'] / f; ab = b - a; h = np.clip(((x - a) @ ab) / (ab @ ab + 1e-12), 0, 1); D[i] = (np.linalg.norm(x - a - h[:, None] * ab, axis=1) - (p['ra'] + (p['rb'] - p['ra']) * h)) * f.min()
            else:
                q = (X - p['c']) @ p['R']; k0 = np.linalg.norm(q / p['r'], axis=1); k1 = np.linalg.norm(q / p['r'] ** 2, axis=1); D[i] = np.where(k0 < 1e-3, -p['r'].min(), k0 * (k0 - 1) / (k1 + 1e-9))
        return D
    @staticmethod
    def melt(D, ks):
        out = D[0].copy()
        for i in range(1, len(D)): k = ks[i]; h = np.maximum(k - np.abs(out - D[i]), 0) / k; out = np.minimum(out, D[i]) - h * h * k * .25
        return out
    def build(s, tris=15000):
        P, N, W, J, Q, F = [], [], [], [], [], []; o = 0; idx = {b: i for i, b in enumerate(s.order)}; groups = {}
        for p in s.soft: groups.setdefault(p['g'], []).append(p)
        total = sum(np.sum([max(p['ra'], p['rb']) if p['t'] == 'cap' else p['r'].mean() for p in L]) for L in groups.values())
        def emit(v, n, w, faces, pal):       # corners are shared only inside one colour, so colours have hard edges
            nonlocal o; faces = A(faces); pal = np.broadcast_to(A(pal), (len(faces),)); key = (faces * 16 + pal[:, None]).ravel(); u, inv = np.unique(key, return_inverse=True); vi = u // 16
            P.append(v[vi]); N.append(n[vi]); Q.append(u % 16); top = np.argsort(-w[vi], axis=1)[:, :4]; ww = np.take_along_axis(w[vi], top, 1); ww /= ww.sum(1, keepdims=True); J.append(top); W.append(ww); F.append(inv.reshape(-1, 3) + o); o += len(u)
        for g, L in groups.items():
            ks = [p['k'] for p in L]; lo = np.min([np.minimum(p['a'] - p['ra'] * p['flat'], p['b'] - p['rb'] * p['flat']) if p['t'] == 'cap' else p['c'] - p['r'].max() for p in L], 0) - .06; hi = np.max([np.maximum(p['a'] + p['ra'] * p['flat'], p['b'] + p['rb'] * p['flat']) if p['t'] == 'cap' else p['c'] + p['r'].max() for p in L], 0) + .06
            r = s.res if g == 'body' else s.res * .6; ax = [np.arange(lo[i], hi[i] + r, r) for i in range(3)]; sh = [len(a) for a in ax]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32)
            val = np.concatenate([s.melt(s.field(L, c), ks) for c in np.array_split(G, max(1, len(G) // 300000))]).reshape(sh)
            v, f, _, _ = marching_cubes(val, 0, spacing=(r,) * 3); v = v + lo; f = f[:, ::-1]; want = int(tris * np.sum([max(p['ra'], p['rb']) if p['t'] == 'cap' else p['r'].mean() for p in L]) / total)
            if len(f) > want: v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=max(want, 800), agg=3)
            e = 2e-3; val = lambda X: s.melt(s.field(L, X), ks); n = np.stack([val(v + e * np.eye(3)[i]) - val(v - e * np.eye(3)[i]) for i in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
            if np.mean(np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), n[f[:, 0]])) < 0: f = f[:, ::-1]
            D = s.field(L, v); w = np.zeros((len(v), len(s.order)))
            for i, p in enumerate(L): w[:, idx[p['bone']]] = np.maximum(w[:, idx[p['bone']]], np.exp(-np.maximum(D[i] - D.min(0), 0) / .035))
            w[w < .04] = 0; c = v[f].mean(1); cn = n[f].mean(1); Dc = s.field(L, c); pal = A([p['pal'] for p in L])[Dc.argmin(0)]
            if g in s.paint: pal = s.paint[g](c, cn, pal, A([p['bone'] for p in L])[Dc.argmin(0)])
            emit(v, n, w, f, pal)
        for bone, p, f, pal, smooth in s.hard:
            pal = np.broadcast_to(A(pal), (len(f),))
            if not smooth: p = p[f].reshape(-1, 3); f = np.arange(len(p)).reshape(-1, 3)
            fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p)
            for i in range(3): np.add.at(n, f[:, i], fn)
            n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; w = np.zeros((len(p), len(s.order))); w[:, idx[bone]] = 1; emit(p, n, w, f, pal)
        s.mesh = [np.concatenate(x) for x in (P, N, J, W, Q, F)]; return s
    def save(s, path):
        P, N, J, W, Q, F = s.mesh; m = np.abs(P).max() / 32000; WB = np.round(W * 255).astype(int); WB[:, 0] += 255 - WB.sum(1); nq = np.concatenate([np.round(N * 127).astype(np.int8), Q[:, None].astype(np.int8)], 1)
        big = len(P) > 65535; parts = [np.concatenate([np.round(P / m).astype(np.int16), np.zeros((len(P), 1), np.int16)], 1), nq, J.astype(np.uint8), WB.astype(np.uint8), F.astype(np.uint32 if big else np.uint16)]; types = [(5122, 'VEC4'), (5120, 'VEC4'), (5121, 'VEC4'), (5121, 'VEC4'), (5125 if big else 5123, 'SCALAR')]
        views, acc, blob = [], [], b''
        for a, (c, t) in zip(parts, types): views.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)); acc.append(dict(bufferView=len(views) - 1, componentType=c, count=int(a.size if t == 'SCALAR' else len(a)), type=t)); blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
        info = dict(name=s.name, unit=m, bones=[[b, s.order.index(s.bones[b][0]) if s.bones[b][0] else -1, *[round(float(x), 4) for x in s.bones[b][1]]] for b in s.order], **s.info)
        j = json.dumps(dict(asset=dict(version='2.0'), buffers=[dict(byteLength=len(blob))], bufferViews=views, accessors=acc, extras=info), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob); print(f'{s.name}: {len(P)} corners, {len(F)} triangles, {28 + len(j) + len(blob):,} bytes, height {P[:, 1].max():.2f}, length {np.ptp(P[:, 2]):.2f}')
def bern(n, u):
    from math import comb
    return [comb(n, i) * u ** i * (1 - u) ** (n - i) for i in range(n + 1)]
