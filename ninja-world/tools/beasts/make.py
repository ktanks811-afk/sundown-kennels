# python3 tools/beasts/make.py [name ...]   makes ninja-world/beasts/<race>.glb, one giant beast for each race. Needs numpy, scipy, scikit-image, fast-simplification.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from sculpt import Beast, A, rot
from parts import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'beasts'); MAKE = {}
def beast(f): MAKE[f.__name__] = f; return f

@beast
def kitsora():                     # a long-legged fox; its tails are drawn by the game, one for each step
    b = Beast('kitsora'); f, r = quad(b, slim=.86, chest=.285, belly=.20, hip=.235, paw=.95, neck=(0, 1.20, .60), head=(0, 1.58, .86)); H = A([0, 1.60, .90])
    b.ell('head', H + [0, .02, -.02], (.185, .165, .20), k=.06); b.cap('head', H + [0, -.03, .10], H + [0, -.075, .44], .105, .046, k=.07); b.ell('head', H + [.10, -.05, .04], (.10, .095, .12), k=.06, mirror=True); b.ell('head', H + [0, -.052, .475], (.034, .028, .028), pal=2, k=.01)
    b.bone('jaw', 'head', H + [0, -.09, .08]); b.cap('jaw', H + [0, -.115, .08], H + [0, -.135, .37], .070, .030, pal=1, k=.05, g='jaw', flat=(1.05, .62, 1)); b.info['mouth'] = [0, 1.49, 1.30]
    b.paint['jaw'] = lambda p, n, q, w: np.where((n[:, 1] > .55) & (np.abs(p[:, 0]) < .055), 5, 1)
    teeth(b, 'head', [H + [.030, -.105, .44], H + [.052, -.105, .32], H + [.075, -.10, .18]], 6, .034, big=(1,)); teeth(b, 'jaw', [H + [.022, -.125, .36], H + [.042, -.120, .24]], 4, .028, down=False, big=(0,))
    eye(b, H + [.125, .035, .115], 1.12, out=.62)
    for s, p, m in ((1, 0, 0), (.80, 1, .016)):       # tall ears, light inside, black at the tips
        G = [[(.055 + .125 * v * s + .075 * u + .045 * (1 - s), 1.70 + .40 * u * s + .02 + m, .86 - .10 * u + .05 * np.cos((v - .5) * 3) * (1 - u) + m * 2.2) for v in np.linspace(0, 1, 5) for u in [t]] for t in np.linspace(0, 1, 7)]
        G = A(G); mid = G.mean(1, keepdims=True); t = np.linspace(0, 1, 7)[:, None, None]; G = mid + (G - mid) * (1 - t ** 1.7) * 1.25; b.sheet('head', G, pal=(lambda u, v: 2 if u > .62 else 0) if p == 0 else 1, thick=.026 if p == 0 else .01, mirror=True)
    # cheeks, chest ruff, elbows and back
    tufts(b, 'head', 5, lambda u: H + [.135, .03 - .17 * u, -.02 + .07 * u], lambda u: (.8, -.35 - .5 * u, -.9), .25, .085, pal=lambda i: 1 if i > 1 else 0, mirror=True, flat=.55)
    for j, z in enumerate((0, .05)): tufts(b, 'neck', 5, lambda u: (.03 + .17 * np.sin(u * 2.6), 1.40 - .36 * u - z * 3, .80 - .06 * u + z), lambda u: (.25, -1, .38), .36, .12, pal=1, mirror=True, bend=(0, -.1, -.22), flat=.6)
    for j in range(2): tufts(b, 'neck', 5, lambda u: (.09 * j, 1.70 - .40 * u - .03 * j, .72 - .42 * u), lambda u: (.3 * j, .55, -1), .30, .11, mirror=j == 1, bend=(0, -.05, -.1), flat=.6)
    tufts(b, 'chest', 4, lambda u: (.17, 1.22 - .10 * u, .44 - .34 * u), lambda u: (.3, .2, -1), .26, .10, mirror=True, flat=.5)
    tufts(b, 'LB', 2, lambda u: (.23, .70 - .12 * u, .40), lambda u: (.1, -.3, -1), .17, .06, flat=.6); tufts(b, 'LT', 3, lambda u: (.24, .95 - .24 * u, -.76 + .05 * u), lambda u: (.2, -.6, -.9), .22, .085, flat=.6); tufts(b, 'body', 4, lambda u: (.10, .84 + .02 * u, .30 - .5 * u), lambda u: (.15, -.6, -.9), .20, .08, pal=1, mirror=True, flat=.6)
    b.paint['body'] = lambda p, n, q, w: np.where((p[:, 1] < 1.0 - .10 * np.abs(p[:, 2])) & (np.abs(p[:, 0]) < .13) & (n[:, 1] < -.25) | (p[:, 2] > .70) & (p[:, 1] < 1.52) & (np.abs(p[:, 0]) < .17) & (n[:, 1] < .15) & (n[:, 2] > -.1) & (p[:, 1] > .9) | (np.isin(w, ['head'])) & (p[:, 1] < H[1] - .035 - .05 * (p[:, 2] - .95)) & (q != 2), 1, q)
    return b

def jaw(b, H, w=.07, long=.29, y=-.115, tip=.032, pal=1, z=.08, flat=.62):
    b.bone('jaw', 'head', H + [0, y + .025, z]); b.cap('jaw', H + [0, y, z], H + [0, y - .02, z + long], w, tip, pal=pal, k=.05, g='jaw', flat=(1.05, flat, 1)); b.paint['jaw'] = lambda p, n, q, k: np.where((n[:, 1] > .55) & (np.abs(p[:, 0]) < w * .8), 5, pal)
def ears(b, base, size=(.125, .34), lean=(.05, 0, -.10), inner=1, tip=2, bone='head', cut=.62):
    for s, p, m in ((1, 0, 0), (.80, 1, .016)):
        t = np.linspace(0, 1, 7); G = A([[A(base) + A([(v - .5) * size[0] * s, size[1] * u * s + .02 + m, .05 * np.cos((v - .5) * 3) * (1 - u) + m * 2.2]) + A(lean) * u for v in np.linspace(0, 1, 5)] for u in t]); mid = G.mean(1, keepdims=True); G = mid + (G - mid) * (1 - t[:, None, None] ** 1.7) * 1.25
        b.sheet(bone, G, pal=(lambda u, v: tip if u > cut else 0) if p == 0 else inner, thick=.026 if p == 0 else .01, mirror=True)

@beast
def volfen():                      # a heavy wolf with a mane of lightning
    b = Beast('volfen'); f, r = quad(b, slim=1.06, chest=.345, belly=.235, hip=.255, paw=1.18, wide=.225, neck=(0, 1.20, .60), head=(0, 1.50, .92), dark=False); H = A([0, 1.51, .97])
    b.ell('head', H + [0, .02, -.03], (.205, .175, .21), k=.06); b.cap('head', H + [0, -.015, .10], H + [0, -.055, .40], .118, .066, k=.07); b.ell('head', H + [.115, -.05, .03], (.11, .10, .13), k=.06, mirror=True); b.ell('head', H + [0, -.022, .455], (.046, .036, .034), pal=2, k=.01); b.cap('head', H + [.05, .10, .10], H + [.155, .115, -.01], .038, .03, k=.04, mirror=True)
    jaw(b, H, .085, .29, -.125, .046); teeth(b, 'head', [H + [.042, -.095, .42], H + [.070, -.10, .30], H + [.092, -.095, .16]], 6, .040, big=(1,)); teeth(b, 'jaw', [H + [.034, -.13, .34], H + [.060, -.12, .20]], 4, .034, down=False, big=(0,))
    eye(b, H + [.135, .045, .125], 1.05, out=.62, slit=False); ears(b, (.115, 1.63, .92), (.135, .25), (.055, 0, -.08), tip=0)
    tufts(b, 'head', 6, lambda u: H + [.150, .06 - .22 * u, -.04 + .08 * u], lambda u: (.9, -.2 - .6 * u, -.9), .28, .10, pal=lambda i: 1 if i > 2 else 0, mirror=True, flat=.55)
    for z in (0, .06): tufts(b, 'neck', 6, lambda u: (.03 + .20 * np.sin(u * 2.6), 1.32 - .34 * u - z * 3, .86 - .10 * u + z), lambda u: (.3, -1, .3), .34, .13, pal=1, mirror=True, bend=(0, -.1, -.22), flat=.6)
    for j in range(3): tufts(b, 'neck' if j < 2 else 'chest', 6, lambda u: (.10 * j, 1.68 - .42 * u - .05 * j, .78 - .50 * u), lambda u: (.34 * j, .75, -1), lambda u: .42 - .10 * u, .12, pal=lambda i: 4 if (i + j) % 2 else 0, mirror=j > 0, bend=(0, .02, -.1), flat=.5)
    tufts(b, 'body', 5, lambda u: (0, 1.27, .02 - .55 * u), lambda u: (0, .7, -1), .26, .09, pal=lambda i: 4 if i % 2 else 0, flat=.5); tufts(b, 'chest', 4, lambda u: (.20, 1.18 - .12 * u, .44 - .36 * u), lambda u: (.3, .1, -1), .28, .11, mirror=True, flat=.5)
    tufts(b, 'LB', 3, lambda u: (.255, .74 - .22 * u, .38), lambda u: (.1, -.3, -1), .20, .075, flat=.6); tufts(b, 'LT', 4, lambda u: (.25, .98 - .30 * u, -.78 + .06 * u), lambda u: (.2, -.6, -.9), .26, .10, flat=.6); tufts(b, 'body', 5, lambda u: (.12, .80 + .02 * u, .32 - .6 * u), lambda u: (.15, -.6, -.9), .22, .09, pal=1, mirror=True, flat=.6)
    b.paint['body'] = lambda p, n, q, w: np.where((p[:, 1] < .96 - .1 * np.abs(p[:, 2])) & (np.abs(p[:, 0]) < .16) & (n[:, 1] < -.25) | (p[:, 1] < .30) | (p[:, 2] > .72) & (p[:, 1] < 1.42) & (p[:, 1] > .8) & (n[:, 2] > -.1) & (n[:, 1] < .15) | (w == 'head') & (p[:, 1] < H[1] - .03 - .05 * (p[:, 2] - 1)) & (q != 2), 1, q)
    return b

@beast
def novan():                       # a lion made of night sky, with a sun for a mane
    b = Beast('novan'); f, r = quad(b, slim=1.18, chest=.35, belly=.25, hip=.27, paw=1.32, wide=.235, neck=(0, 1.20, .58), head=(0, 1.50, .86), dark=False); H = A([0, 1.51, .92])
    b.ell('head', H + [0, .01, -.02], (.22, .20, .20), k=.06); b.cap('head', H + [0, -.03, .10], H + [0, -.05, .30], .135, .098, k=.07); b.ell('head', H + [.055, -.075, .33], (.075, .062, .070), pal=1, k=.03, mirror=True); b.ell('head', H + [0, -.005, .395], (.055, .036, .034), pal=4, k=.01); b.cap('head', H + [0, .07, .12], H + [0, .03, .36], .062, .046, k=.04); b.cap('head', H + [.045, .115, .12], H + [.17, .11, .01], .045, .034, k=.04, mirror=True)
    jaw(b, H, .098, .24, -.150, .060); b.info['beard'] = 1; tufts(b, 'jaw', 3, lambda u: (.05 * (u * 2 - 1), 1.33, 1.17), lambda u: (0, -1, .15), .20, .06, pal=6)
    teeth(b, 'head', [H + [.050, -.12, .375], H + [.088, -.12, .28], H + [.105, -.115, .17]], 5, .040, big=(1,)); teeth(b, 'jaw', [H + [.040, -.145, .29], H + [.070, -.14, .18]], 4, .034, down=False, big=(0,)); eye(b, H + [.125, .048, .135], 1.1, out=.55, slit=False)
    ears(b, (.165, 1.64, .84), (.13, .15), (.05, 0, -.03), inner=6, tip=0)
    for j, (n, R0, L, z, pl) in enumerate(((17, .235, .36, .02, 4), (19, .30, .50, -.10, 6), (21, .33, .62, -.24, 4))):       # three rings of flame
        for i in range(n):
            a = (i + .5 * (j % 2)) / n * 2 * np.pi; d = A([np.sin(a), np.cos(a), 0]); c = A([0, 1.50 - .05 * j, .88 + z]); l = L * (1.0 + .28 * (i % 2)) * (.78 if d[1] < -.4 else 1); p = c + d * R0 * .8; b.spike('head' if j == 0 else 'neck', [p, p + d * l * .5 + [0, 0, -.06], p + d * l + A([d[1] * .12, .06, -.22 - .1 * j])], .085, pal=pl, sides=6, seg=6, flat=.5, up=(0, 0, 1), power=1.6, tip=(.6, 1))
    b.spike('head', [H + [0, .17, .14], H + [0, .30, .20], H + [0, .44, .10]], .045, pal=4, sides=4, flat=.5)
    tufts(b, 'LB', 3, lambda u: (.265, .70 - .26 * u, .38), lambda u: (.1, .3, -1), .26, .075, pal=4, flat=.5, bend=(0, .3, 0)); tufts(b, 'LH', 3, lambda u: (.24, .36 - .14 * u, -.80), lambda u: (.1, .4, -1), .24, .065, pal=4, flat=.5, bend=(0, .3, 0)); tufts(b, 'body', 5, lambda u: (0, 1.27, .05 - .6 * u), lambda u: (0, .8, -1), .24, .08, pal=4, flat=.45, bend=(0, .2, 0))
    st = np.random.default_rng(9); S = st.normal(size=(60, 3)) * [.3, .3, .8] + [0, 1.0, 0]
    b.paint['body'] = lambda p, n, q, w: np.where((np.linalg.norm(p[:, None] - S[None], axis=2).min(1) < .026) & (q == 0) | (p[:, 1] < .135) & (q == 0) & (n[:, 1] > .2) & False, 4, np.where((w == 'head') & (p[:, 1] < H[1] - .055) & (p[:, 2] > 1.12) & (q == 0), 1, q))
    return b

@beast
def ryuuka():                      # a dragon with a long neck, antlers, wings and a river of a tail
    b = Beast('ryuuka'); f, r = quad(b, slim=1.12, chest=.33, belly=.27, hip=.28, paw=1.25, wide=.255, neck=(0, 1.22, .52), head=(0, 1.86, 1.04), dark=False); H = A([0, 1.87, 1.10])
    b.bone('neck2', 'neck', (0, 1.58, .84)); b.bones['head'] = ('neck2', b.bones['head'][1]); b.order.remove('head'); b.order.append('head'); b.soft = [q for q in b.soft if q['bone'] != 'neck']
    b.cap('neck', (0, 1.14, .50), (0, 1.58, .84), .255, .165, k=.10); b.cap('neck2', (0, 1.58, .84), (0, 1.86, 1.02), .165, .135, k=.08)
    b.ell('head', H + [0, .015, -.02], (.165, .135, .20), k=.06); b.cap('head', H + [0, -.01, .12], H + [0, -.045, .44], .108, .070, k=.06, flat=(1.1, .85, 1)); b.ell('head', H + [.045, .005, .46], (.040, .036, .045), k=.03, mirror=True); b.cap('head', H + [.05, .085, .16], H + [.15, .125, -.06], .040, .045, k=.03, mirror=True); b.ell('head', H + [.12, -.055, .02], (.07, .08, .13), k=.05, mirror=True)
    jaw(b, H, .088, .33, -.120, .046, flat=.7); teeth(b, 'head', [H + [.045, -.085, .49], H + [.080, -.085, .34], H + [.098, -.085, .14]], 8, .036, big=(1, 4)); teeth(b, 'jaw', [H + [.036, -.115, .40], H + [.066, -.11, .22]], 5, .032, down=False, big=(0,)); eye(b, H + [.118, .055, .135], 1.0, out=.72)
    b.spike('head', [H + [.085, .10, -.08], H + [.16, .36, -.18], H + [.34, .42, -.46], H + [.30, .62, -.62]], .046, seg=11, mirror=True, rings=1, power=1.6); b.spike('head', [H + [.165, .28, -.20], H + [.20, .42, -.14], H + [.17, .52, -.10]], .026, mirror=True); b.spike('head', [H + [.255, .40, -.40], H + [.34, .50, -.36], H + [.40, .60, -.38]], .022, mirror=True)
    tufts(b, 'head', 6, lambda u: H + [.13, .08 - .20 * u, -.10 + .10 * u], lambda u: (.75, .15 - .6 * u, -1), .30, .075, pal=1, mirror=True, flat=.4)
    for x, l in ((.05, .62),): b.spike('head', [H + [x, -.01, .50], H + [.24, .10, .66], H + [.42, -.12, .52], H + [.62, -.02, .30]], .018, pal=1, seg=12, sides=5, mirror=True, power=2)
    tufts(b, 'jaw', 3, lambda u: H + [.04 * (u * 2 - 1), -.17, .30 - .05 * abs(u * 2 - 1)], lambda u: (0, -1, -.25), .20, .04, pal=1)
    line = lambda u: A([0, 1.98 - .75 * u ** .8 if u < .6 else 1.36 - .10 * (u - .6) / .4, .98 - 1.55 * u + (.08 if u > .3 else 0)])
    for bone, z in (('neck2', [(0, 1.97, .95), (0, 1.84, .82)]), ('neck', [(0, 1.72, .72), (0, 1.58, .60), (0, 1.45, .48)]), ('chest', [(0, 1.40, .32), (0, 1.36, .16)]), ('body', [(0, 1.32, 0), (0, 1.31, -.15)]), ('hips', [(0, 1.31, -.32), (0, 1.30, -.49), (0, 1.24, -.66)])):
        for q in z: q = A(q); b.spike(bone, [q - [0, .08, 0], q + [0, .12, -.07], q + [0, .20, -.22]], .075, pal=1, sides=6, flat=.35, up=(1, 0, 0), seg=5)
    def wing(bone, root, tips, k): m = len(tips)
    b.bone('LWA', 'chest', (.16, 1.30, .28)); b.bone('LWB', 'LWA', (.72, 1.84, .02)); E, W0 = A([.72, 1.84, .02]), A([.16, 1.30, .28]); tip = [A(q) for q in ((1.62, 2.44, -.18), (1.72, 1.86, -.46), (1.44, 1.36, -.66), (1.02, 1.02, -.74))]
    b.cap('LWA', W0, E, .070, .046, k=.05); b.spike('LWB', [E, E + [.03, .12, .06], E + [-.02, .24, .10]], .034)
    for q in tip: b.spike('LWB', [E, (E + q) / 2 + [0, .10, .03], q], .034, pal=0, seg=8, sides=6, power=2.2)
    def web(p, q, o, bone, sag=.18, m=7, pal=6):
        G = []
        for i in range(m):
            u = i / (m - 1); row = []
            for j in range(m): v = j / (m - 1); e0, e1 = o + (p - o) * u, o + (q - o) * u; d = 1 - sag * np.sin(v * np.pi) * u; c = e0 + (e1 - e0) * v; row.append(o + (c - o) * d + A([0, .10 * np.sin(u * np.pi) * (1 - .4 * np.sin(v * np.pi)), .03 * np.sin(u * np.pi)]))
            G.append(row)
        b.sheet(bone, G, pal=pal, thick=.010)
    for i in range(3): web(tip[i], tip[i + 1], E, 'LWB')
    web(tip[3], A([.20, 1.12, -.42]), E, 'LWA', .15); web(A([.20, 1.12, -.42]), W0, E, 'LWA', 0)
    tufts(b, 'LB', 2, lambda u: (.285, .70 - .14 * u, .36), lambda u: (.2, .1, -1), .20, .055, pal=1, flat=.4); tufts(b, 'LT', 2, lambda u: (.28, .74 - .10 * u, -.40), lambda u: (.3, -.1, 1), .12, .05, pal=3, flat=.7, bend=(0, .2, 0))
    b.paint['body'] = lambda p, n, q, w: np.where((q == 0) & (np.abs(p[:, 0]) < .15) & (((w == 'body') | (w == 'hips') | (w == 'chest')) & (n[:, 1] < -.35) | ((w == 'neck') | (w == 'neck2') | (w == 'chest')) & (n[:, 2] - .8 * n[:, 1] > .72)), np.where((np.floor((p[:, 1] * .7 - p[:, 2]) * 13) % 2) == 0, 1, 1), np.where((q == 0) & (n[:, 1] > .2) & (np.sin(p[:, 2] * 24) * np.sin(p[:, 0] * 24 + 1.5) > .72), 6, q))
    return b

@beast
def onikai():                      # a hunched demon lord
    b = Beast('onikai'); biped(b, sh=(.47, 1.58, .06), el=(.68, 1.13, -.02), ha=(.66, .66, .20), neck=(0, 1.68, .16), head=(0, 1.78, .30), chest=(0, 1.38, .06), m=1.12, arm=1.25, legs=1.12, belly=.27); H = A([0, 1.80, .34]); hand(b, 'LC', (.66, .66, .20), 1.32, claw=.20); foot(b, 'LP', (.29, .085, .04), 1.35, 0, claw=.11)
    b.ell('head', H + [0, .03, -.02], (.150, .160, .160), k=.05); b.cap('head', H + [0, -.05, .05], H + [0, -.07, .12], .115, .105, k=.05); b.cap('head', H + [.03, .068, .135], H + [.135, .105, .07], .038, .032, k=.025, mirror=True); b.ell('head', H + [0, .005, .175], (.032, .040, .036), k=.02); b.ell('head', H + [.115, -.05, .05], (.05, .07, .08), k=.04, mirror=True)
    jaw(b, H, .110, .10, -.155, .092, pal=0, z=.05, flat=.6); teeth(b, 'head', [H + [.020, -.112, .205], H + [.060, -.112, .19], H + [.098, -.11, .13]], 5, .036); teeth(b, 'jaw', [H + [.018, -.15, .195], H + [.072, -.15, .165], H + [.105, -.145, .10]], 5, .036, down=False, big=(2,)); eye(b, H + [.068, .038, .148], .95, out=.36, slit=False, tilt=.5)
    b.spike('head', [H + [.085, .13, .05], H + [.25, .22, .10], H + [.33, .42, .05], H + [.24, .62, -.06]], .062, seg=11, sides=9, mirror=True, rings=1, power=1.5, tip=(.62, 4)); b.spike('head', [H + [.045, .15, .10], H + [.08, .26, .16], H + [.06, .36, .12]], .032, mirror=True, tip=(.5, 4))
    for j in range(4): tufts(b, 'head' if j < 2 else 'neck', 8, lambda u: H + [(u * 2 - 1) * (.13 + .03 * j), .14 - .07 * j - .10 * abs(u * 2 - 1), -.07 - .04 * j], lambda u: ((u * 2 - 1) * 1.1, .45 - .4 * j, -1), .42 + .06 * j, .085, pal=2, bend=(0, -.35, 0), flat=.6, tip=(.72, 6))
    for q, l in (((.40, 1.74, .02), .26), ((.54, 1.72, .02), .30), ((.63, 1.58, .02), .22)): q = A(q); d = (q - A([.42, 1.5, .05])); d /= np.linalg.norm(d); b.spike('LA', [q - d * .06, q + d * l * .5, q + d * l + [.02, .06, -.05]], .058, sides=7, tip=(.7, 4))
    tufts(b, 'LB', 3, lambda u: (.71 - .02 * u, 1.10 - .26 * u, -.07 + .06 * u), lambda u: (.5, .35, -1), .18, .045, pal=3, flat=.8, bend=(0, .3, 0)); tufts(b, 'chest', 5, lambda u: (0, 1.66 - .46 * u, -.20 - .06 * np.sin(u * 3)), lambda u: (0, .35, -1), .22, .06, pal=3, flat=.8, bend=(0, .25, 0), tip=(.6, 4)); b.spike('LS', [(.28, .52, .18), (.29, .60, .28), (.29, .70, .30)], .055, tip=(.7, 4))
    for i, x in enumerate((-.17, 0, .17)): b.sheet('hips', [[(x + (v - .5) * (.20 + .03 * u), .90 - .42 * u * (1.15 if i == 1 else .85) + (.05 if (j + k) % 2 and u == 1 else 0), .255 + .03 * u - .10 * abs(x)) for k, v in enumerate(np.linspace(0, 1, 5))] for j, u in enumerate(np.linspace(0, 1, 6))], pal=6 if i == 1 else 2, thick=.02)
    b.sheet('hips', [[(x * 1.0, .90 - .40 * u + (.06 if k % 2 and u == 1 else 0), -.24 - .05 * u + .06 * abs(x) * 4) for k, x in enumerate(np.linspace(-.27, .27, 9))] for u in np.linspace(0, 1, 5)], pal=2, thick=.02)
    for i in range(18): a = i / 18 * 2 * np.pi; b.ball('hips', (np.sin(a) * .305, .925 + .012 * np.cos(a), np.cos(a) * .255), .052, pal=3 if i % 3 else 4, n=5)
    def paint(p, n, q, w):
        x = np.abs(p[:, 0]); s = np.abs(np.sin(p[:, 1] * 9 + np.sin(p[:, 0] * 7) * 1.2 + p[:, 2] * 5)); m = (s < .15) & (q == 0) & (np.isin(w, ['LA', 'RA', 'LB', 'RB', 'LT', 'RT', 'LS', 'RS']) | (w == 'chest') & (x > .10)); return np.where(m, 4, q)
    b.paint['body'] = paint; b.info['mouth'] = [0, 1.68, .52]; return b
onikai.tris = 15000

@beast
def gorum():                       # a mountain that got up, with fire in the cracks
    b = Beast('gorum'); biped(b, hip=.80, waist=1.02, sh=(.56, 1.52, .06), el=(.78, 1.04, .02), ha=(.74, .52, .16), neck=(0, 1.55, .20), head=(0, 1.62, .30), chest=(0, 1.32, .06), m=.98, arm=.95, leg=.25, knee=(.31, .44, .08), foot_=(.31, .13, 0), legs=.90, belly=.25); s = [0]
    def rk(bone, c, r, **k): s[0] += 1; b.rock(bone, c, A(r) * 1.13, seed=s[0] * 7, **k)
    b.paint['body'] = lambda p, n, q, w: np.full(len(p), 4)       # everything soft is lava; stone lies over it
    for c, r in (((.20, 1.44, .22), (.22, .20, .16)), ((.0, 1.30, .28), (.13, .17, .11)), ((.24, 1.20, .16), (.17, .13, .15)), ((.22, 1.50, -.12), (.25, .24, .20)), ((.21, 1.22, -.16), (.21, .18, .15)), ((.0, 1.44, -.28), (.15, .26, .12)), ((.36, 1.42, .14), (.13, .19, .16)), ((.10, 1.52, .20), (.13, .11, .13))): rk('chest', c, r, mirror=c[0] > 0, top=1)
    for c, r in (((.15, 1.03, .17), (.15, .09, .11)), ((.17, 1.02, -.12), (.16, .11, .13)), ((.0, .97, .22), (.09, .10, .07)), ((.26, 1.06, .04), (.08, .13, .16))): rk('body', c, r, mirror=c[0] > 0)
    for c, r in (((.0, .80, .22), (.17, .13, .10)), ((.21, .82, .02), (.16, .14, .22)), ((0, .80, -.2), (.2, .15, .12))): rk('hips', c, r, mirror=c[0] > 0)
    for bone, L in {'LA': (((.60, 1.62, .04), (.28, .23, .27)), ((.70, 1.40, .06), (.18, .17, .19)), ((.75, 1.19, .03), (.155, .13, .165))), 'LB': (((.79, 1.00, .04), (.19, .15, .20)), ((.79, .80, .09), (.23, .16, .23)), ((.77, .63, .13), (.20, .11, .20))), 'LC': (((.74, .42, .17), (.21, .17, .20)), ((.68, .27, .30), (.075, .10, .08)), ((.79, .26, .29), (.075, .10, .08)), ((.88, .29, .24), (.07, .10, .08)), ((.60, .38, .28), (.06, .09, .09))), 'LT': (((.29, .64, .04), (.21, .20, .22)), ((.35, .74, .04), (.13, .14, .20))), 'LS': (((.31, .42, .11), (.18, .13, .17)), ((.32, .25, .02), (.19, .13, .20))), 'LP': (((.32, .09, .07), (.22, .10, .29)), ((.23, .06, .33), (.08, .07, .08)), ((.33, .06, .37), (.08, .07, .08)), ((.42, .06, .32), (.07, .07, .08)))}.items():
        for i, (c, r) in enumerate(L): rk(bone, c, r, mirror=False, top=1 if i == 0 and bone in ('LA', 'LB') else None)
    H = A([0, 1.66, .36]); rk('head', H + [0, .05, -.04], (.18, .16, .19)); rk('head', H + [0, .105, .09], (.17, .05, .09)); rk('head', H + [.10, -.03, .10], (.07, .10, .08), mirror=True); rk('head', H + [0, -.01, .145], (.045, .07, .05)); b.bone('jaw', 'head', H + [0, -.06, .02]); rk('jaw', H + [0, -.135, .08], (.15, .07, .14)); b.ell('head', H + [0, .0, .03], (.13, .12, .12), pal=4, k=.04)
    for x in (.072,): b.ball('head', H + [x, .048, .148], (.045, .022, .03), pal=7, mirror=True, turn=(0, .2, .25))
    b.spike('head', [H + [.12, .12, .02], H + [.34, .20, -.02], H + [.36, -.02, .16], H + [.24, -.06, .30]], .075, seg=11, sides=8, mirror=True, rings=1, power=1.6)
    for q, d, l, r in (((.10, 1.70, -.20), (.15, 1, -.45), .46, .085), ((.30, 1.66, -.20), (.45, .9, -.5), .36, .075), ((.0, 1.50, -.36), (0, .8, -.9), .40, .08), ((.20, 1.42, -.30), (.4, .6, -.9), .30, .065), ((.62, 1.78, .0), (.45, 1, -.2), .32, .075), ((.78, 1.70, -.04), (.9, .7, -.3), .24, .06)):
        d = A(d, float); d /= np.linalg.norm(d); q = A(q); b.spike('LA' if q[0] > .5 else 'chest', [q - d * .05, q + d * l * .5, q + d * l], r, pal=6, sides=5, seg=3, power=2.4, mirror=0 < q[0] < .5, base=1, tip=(.66, 1))
    b.info['mouth'] = [0, 1.55, .52]; return b
gorum.tris = 5000

@beast
def abyssan():                     # something from the bottom of the sea: a soft head, a beard of arms, a shell on its shoulders
    b = Beast('abyssan'); biped(b, hip=.86, waist=1.08, sh=(.45, 1.50, .04), el=(.66, 1.08, .0), ha=(.68, .62, .22), neck=(0, 1.60, .16), head=(0, 1.74, .26), chest=(0, 1.32, .05), m=1.08, arm=1.12, legs=1.15, knee=(.29, .48, .11), foot_=(.29, .11, -.02), belly=.30); H = A([0, 1.80, .28]); hand(b, 'LC', (.68, .62, .22), 1.35, claw=.15, cp=1); foot(b, 'LP', (.30, .085, .06), 1.45, 0, claw=.09, toes=3)
    b.ell('head', H + [0, .15, -.16], (.235, .27, .34), (-.55, 0, 0), k=.08); b.ell('head', H + [0, .0, .02], (.185, .15, .17), k=.07); b.cap('head', H + [.06, .055, .13], H + [.185, .085, .01], .044, .05, k=.03, mirror=True); eye(b, H + [.112, .010, .130], 1.45, out=.62, tilt=.30)
    b.bone('jaw', 'head', H + [0, -.08, .06]); b.ell('jaw', H + [0, -.10, .10], (.12, .07, .08), pal=5, k=.03, g='jaw')
    for i in range(9):                                    # the beard: thick arms, light underneath
        u = i / 8 * 2 - 1; p = H + [u * .145, -.075 - .02 * (1 - u * u), .125 - .07 * u * u]; l = .50 + .12 * (i % 2) - .10 * u * u; q = [p, p + A([u * .10, -l * .35, .13]), p + A([u * .20, -l * .75, .02]), p + A([u * .12 + .06 * (-1) ** i, -l, .16])]; b.spike('jaw' if i % 2 else 'head', q, .050, pal=0, seg=11, sides=8, power=1.5, tip=(.55, 1)); 
    for side, z, l in ((1, -.10, .52), (1, .02, .34)):
        b.sheet('head', [[H + A([.16 + (.10 + .34 * v) * np.cos(t) * l * 1.9, .04 + .55 * l * np.sin(t) * 1.7 * (.25 + .75 * v) * (1 - .12 * (k % 2) * (v > .9)), z - .22 * v]) for v in np.linspace(0, 1, 5)] for k, t in enumerate(np.linspace(-.5, 1.25, 9))], pal=lambda u, v: 6 if int(u * 8) % 2 else 1, thick=.012, mirror=True)
    tufts(b, 'head', 5, lambda u: H + [0, .38 - .30 * u, .02 - .44 * u], lambda u: (0, .8, -.8), .24, .10, pal=6, flat=.25, tip=(.7, 1))
    for i, (c, r) in enumerate((((.53, 1.56, .02), .25), ((.62, 1.42, .04), .20), ((.68, 1.29, .03), .155))):       # shell plates
        c = A(c); b.sheet('LA', [[c + A([np.cos(a) * np.cos(e) * .75 + .18, np.sin(a) * 1.0, np.cos(a) * np.sin(e)]) * r * 1.25 for e in np.linspace(-1.75, 1.75, 11)] for a in np.linspace(-.35, 1.35, 6)], pal=lambda u, v: 3 if u < .25 else 6, thick=.035)
        if i < 2: 
            for e in (-.7, 0, .7): d = A([.8 * np.cos(e), .7, .8 * np.sin(e)]); d /= np.linalg.norm(d); q = c + d * r * 1.1; b.spike('LA', [q - d * .03, q + d * .08, q + d * .17], .040, pal=3, sides=6, seg=4)
    tufts(b, 'LB', 4, lambda u: (.70 + .01 * u, 1.08 - .36 * u, -.06 + .16 * u), lambda u: (.35, .25, -1), .25, .075, pal=6, flat=.22, bend=(0, -.1, 0), tip=(.7, 1)); tufts(b, 'LS', 3, lambda u: (.31, .48 - .26 * u, -.06), lambda u: (.3, .2, -1), .20, .06, pal=6, flat=.22, tip=(.7, 1)); tufts(b, 'chest', 5, lambda u: (0, 1.62 - .5 * u, -.22 - .04 * u), lambda u: (0, .4, -1), .30, .11, pal=6, flat=.22, tip=(.7, 1))
    b.paint['body'] = lambda p, n, q, w: np.where((q == 0) & (((w == 'chest') | (w == 'body') | (w == 'hips')) & (np.abs(p[:, 0]) < .20) & (n[:, 2] > .55)), 1, np.where((q == 0) & (np.sin(p[:, 0] * 31 + 1) * np.sin(p[:, 1] * 29) * np.sin(p[:, 2] * 27 + 1) > .50), 4, q)); b.info.update(mouth=[0, 1.68, .50], arms=[0, 1.40, -.20]); return b
abyssan.tris = 13000

@beast
def yureth():                      # half a skeleton in a torn robe, floating; the dead of the family burn round it
    b = Beast('yureth'); sh, el, ha = (.45, 1.62, .02), (.70, 1.18, -.04), (.70, .74, .26); b.info.update(plan='biped', float=1, tail=[0, .95, -.05], back=[0, 1.5, -.18], mouth=[0, 1.74, .55])
    b.bone('body', None, (0, 1.0, 0)); b.bone('hips', 'body', (0, .95, 0)); b.bone('chest', 'body', (0, 1.12, -.02)); b.bone('neck', 'chest', (0, 1.68, .06)); b.bone('head', 'neck', (0, 1.84, .18)); b.bone('LA', 'chest', sh); b.bone('LB', 'LA', el); b.bone('LC', 'LB', ha); H = A([0, 1.88, .24]); k = .03
    for i in range(9): y = .92 + i * .095; b.ell('chest' if y > 1.1 else 'body', (0, y, -.10 + .05 * np.sin(i * .5)), (.055, .042, .062), pal=3, k=.02)
    b.cap('neck', (0, 1.62, -.03), (0, 1.86, .14), .052, .058, pal=3, k=k); b.ell('hips', (0, .92, -.06), (.19, .10, .11), pal=3, k=.04)
    for i in range(6):
        y = 1.58 - i * .092; w = .30 - .018 * abs(i - 2) - .02 * i * .5; a = np.linspace(-2.75, -.35, 9); P = [A([np.sin(t) * w, y - .05 * (1 + np.cos(t)), -.02 - np.cos(t + np.pi) * .24]) for t in np.linspace(.15, 2.75, 8)]
        for p, q in zip(P[:-1], P[1:]): b.cap('chest', p * [1, 1, -1], q * [1, 1, -1], .026, .026, pal=3, k=.012, mirror=True)
    b.cap('chest', (0, 1.58, .20), (0, 1.20, .23), .034, .022, pal=3, k=.02); b.cap('chest', (0, 1.62, .16), sh, .034, .040, pal=3, k=.02, mirror=True); b.ell('chest', (.24, 1.50, -.20), (.13, .16, .03), (0, .3, .2), pal=3, k=.02, mirror=True); b.ell('chest', (0, 1.38, .04), (.10, .13, .09), pal=4, k=.01, g='heart')
    b.ell('LA', sh, (.095, .09, .09), pal=3, k=.03); b.cap('LA', sh, el, .046, .040, pal=3, k=.03); b.ell('LB', el, (.070, .066, .066), pal=3, k=.03); b.cap('LB', A(el) + [.022, 0, 0], A(ha) + [.022, .02, 0], .033, .030, pal=3, k=.02); b.cap('LB', A(el) - [.025, 0, 0], A(ha) - [.025, -.02, 0], .027, .026, pal=3, k=.02)
    x, y, z = ha; b.ell('LC', (x, y - .06, z + .02), (.085, .085, .055), pal=3, k=.03)
    for i in range(4):
        u = i / 3 * 2 - 1; p = A([x + .005, y - .11, z + .02 + .075 * u])
        for d, r in (((.03, -.13, .03 * u + .02), .027), ((-.02, -.12, .035), .024), ((-.06, -.09, .03), .02)): q = p + A(d); b.cap('LC', p, q, r, r * .8, pal=3, k=.012); b.ell('LC', q, (r * 1.15,) * 3, pal=3, k=.01); p = q
        b.spike('LC', [p, p + [-.03, -.06, .01], p + [-.09, -.10, .02]], .022, pal=2, sides=5, seg=4)
    b.cap('LC', (x - .05, y - .05, z + .06), (x - .11, y - .13, z + .13), .026, .022, pal=3, k=.02); b.spike('LC', [(x - .11, y - .13, z + .13), (x - .14, y - .19, z + .16), (x - .13, y - .26, z + .18)], .022, pal=2, sides=5, seg=4)
    b.ell('head', H + [0, .055, -.05], (.180, .175, .205), pal=3, k=.05); b.ell('head', H + [0, -.05, .09], (.115, .09, .09), pal=3, k=.05); b.cap('head', H + [.05, .055, .135], H + [.15, .035, .05], .032, .03, pal=3, k=.03, mirror=True); b.ell('head', H + [.115, -.045, .06], (.045, .035, .07), pal=3, k=.03, mirror=True)
    b.ball('head', H + [.070, -.003, .125], (.054, .044, .035), pal=2, mirror=True, turn=(0, .35, .28)); b.ball('head', H + [.072, -.003, .148], (.024, .022, .020), pal=7, mirror=True); b.spike('head', [H + [0, -.020, .160], H + [0, -.050, .178], H + [0, -.080, .172]], .026, pal=2, sides=4, seg=3)
    b.bone('jaw', 'head', H + [0, -.09, .0]); b.cap('jaw', H + [.095, -.10, .0], H + [.045, -.165, .125], .028, .034, pal=3, k=.03, g='jaw', mirror=True); b.cap('jaw', H + [-.05, -.165, .125], H + [.05, -.165, .125], .034, .034, pal=3, k=.03, g='jaw')
    teeth(b, 'head', [H + [.012, -.105, .172], H + [.055, -.105, .155], H + [.095, -.10, .10]], 5, .040); teeth(b, 'jaw', [H + [.012, -.135, .158], H + [.050, -.135, .145], H + [.085, -.125, .08]], 5, .036, down=False)
    b.spike('head', [H + [.12, .16, .0], H + [.24, .30, .03], H + [.20, .52, -.02]], .036, pal=4, mirror=True, sides=6)
    for j in range(3): tufts(b, 'head', 9, lambda u: H + [(u * 2 - 1) * .175, .16 - .06 * j - .12 * abs(u * 2 - 1), -.10 - .05 * j], lambda u: ((u * 2 - 1) * .8, -.5 - .3 * j, -.7), .62, .065, pal=2, bend=(0, -.5, 0), flat=.5, tip=(.75, 6))
    # the robe: collar, sleeves and a torn skirt that ends in the air
    hem = lambda k: .16 * ((k * 7) % 5) / 4
    b.sheet('hips', [[(np.sin(t) * (.24 + .24 * u), 1.02 - .74 * u + (hem(k) if u == 1 else 0), np.cos(t) * (.19 + .20 * u) - .06 - .16 * u) for k, t in enumerate(np.linspace(.32, 2 * np.pi - .32, 25))] for u in np.linspace(0, 1, 8)], pal=lambda u, v: 6 if u > .72 else 0, thick=.02)
    b.sheet('chest', [[(np.sin(t) * (.17 + .32 * u ** .8), 1.76 - .26 * u - .03 * np.cos(t * 2), np.cos(t) * (.16 + .20 * u) - .03) for t in np.linspace(.75, 2 * np.pi - .75, 21)] for u in np.linspace(0, 1, 6)], pal=lambda u, v: 6 if u < .25 else 0, thick=.028)
    S, E, D = A(sh), A(el), A(ha)
    b.sheet('LA', [[S + (E - S) * u * 1.02 + A([np.cos(t) * (.15 + .03 * u), 0, np.sin(t) * (.16 + .03 * u)]) + A([0, -.12 * u * (np.sin(t) < 0), 0]) for t in np.linspace(0, 2 * np.pi, 13)] for u in np.linspace(-.1, 1, 5)], pal=0, thick=.02)
    b.sheet('LB', [[E + (D - E) * u * .78 + A([np.cos(t) * (.16 + .06 * u), -(.30 * u + (.10 * (k % 2) if u == 1 else 0)) * max(0, -np.sin(t)), np.sin(t) * (.17 + .09 * u)]) for k, t in enumerate(np.linspace(0, 2 * np.pi, 15))] for u in np.linspace(-.12, 1, 6)], pal=lambda u, v: 6 if u > .72 else 0, thick=.02)
    return b
yureth.tris = 13000

@beast
def tengari():                     # a crow with three legs and up to six wings
    b = Beast('tengari'); b.info.update(plan='bird', tail=[0, 1.10, -.62], mouth=[0, 1.72, 1.0]); H = A([0, 1.76, .52])
    b.bone('body', None, (0, 1.12, -.02)); b.bone('chest', 'body', (0, 1.16, .02)); b.bone('hips', 'body', (0, 1.06, -.16)); b.bone('neck', 'chest', (0, 1.42, .28)); b.bone('head', 'neck', (0, 1.68, .44))
    b.ell('chest', (0, 1.24, .12), (.30, .34, .36), (.5, 0, 0), k=.12); b.ell('hips', (0, 1.12, -.30), (.24, .24, .36), (.25, 0, 0), k=.12); b.cap('neck', (0, 1.38, .22), H - [0, .04, .06], .21, .15, k=.10); b.ell('head', H + [0, .0, 0], (.155, .15, .185), k=.06)
    b.spike('head', [H + [0, .02, .10], H + [0, .06, .34], H + [0, .01, .54], H + [0, -.13, .60]], .105, pal=6, sides=8, seg=9, power=1.5, flat=.9); b.bone('jaw', 'head', H + [0, -.05, .10]); b.spike('jaw', [H + [0, -.055, .08], H + [0, -.06, .28], H + [0, -.075, .46]], .070, pal=6, sides=8, seg=6, flat=.6); b.ball('jaw', H + [0, -.036, .22], (.035, .012, .12), pal=5)
    eye(b, H + [.118, .035, .085], 1.12, out=.95, slit=False); b.ball('head', H + [0, .115, .125], (.032, .050, .026), pal=7, turn=(-.5, 0, 0))
    tufts(b, 'head', 7, lambda u: H + [(u * 2 - 1) * .10, .13 - .03 * abs(u * 2 - 1), -.05 - .06 * (1 - abs(u * 2 - 1))], lambda u: ((u * 2 - 1) * .8, 1, -1), .34, .07, bend=(0, .1, -.1), flat=.4, tip=(.6, 1))
    for j in range(5): tufts(b, 'neck' if j < 3 else 'chest', 7, lambda u: (np.sin((u - .5) * 4.4) * (.17 + .035 * j), 1.60 - .10 * j - .05 * np.cos((u - .5) * 4), .38 - .05 * j + np.cos((u - .5) * 4.4) * (.15 + .035 * j)), lambda u: (np.sin((u - .5) * 4.4) * .5, -1, np.cos((u - .5) * 4.4) * .35), .25, .085, pal=lambda i: 0 if (i + j) % 3 else 1, bend=(0, -.1, -.1), flat=.35)
    def feather(bone, p, q, w, pal, tip=1, bow=.05, **k): p, q = A(p, float), A(q, float); m = (p + q) / 2 + A([0, bow, 0]); b.spike(bone, [p, m, q], w, pal=pal, sides=6, seg=6, flat=.22, up=(0, 1, 0), power=3.2, tip=(.74, tip), **k)
    for i in range(7): u = i / 6 * 2 - 1; feather('hips', (u * .10, 1.12 - .02 * abs(u), -.52), (u * .42, .92 - .02 * abs(u), -1.32 + .16 * u * u), .085, 0 if i % 2 else 2)
    # wings half open: arm, fore-arm, hand; long feathers on the last two
    W0, W1, W2, W3 = A([.22, 1.42, .16]), A([.62, 1.72, -.02]), A([1.05, 1.98, .12]), A([1.42, 2.02, -.02]); b.bone('LWA', 'chest', W0); b.bone('LWB', 'LWA', W1); b.bone('LWC', 'LWB', W2)
    b.cap('LWA', W0, W1, .11, .075, k=.06); b.cap('LWB', W1, W2, .075, .055, k=.05); b.cap('LWC', W2, W3, .055, .025, k=.04)
    for j, (n, l, c, y) in enumerate(((9, 1.0, 0, 0), (9, .62, 2, .022), (8, .34, 1, .044))):
        for i in range(n):
            u = i / (n - 1); p = W2 + (W3 - W2) * (1 - u) + [0, y, 0]; a = .20 + 1.05 * u; d = A([np.cos(a), .16 - .30 * u, -np.sin(a)]); feather('LWC', p, p + d * (.98 - .16 * u) * l, .062, c, 1 if j < 2 else 6, .07)
        for i in range(n - 1): u = i / (n - 2); p = W2 + (W1 - W2) * u + [0, y, 0]; a = 1.28 + .30 * u; d = A([np.cos(a), -.20 - .10 * u, -np.sin(a)]); feather('LWB', p, p + d * (.80 - .10 * u) * l, .070, c, 1 if j < 2 else 6, .05)
        for i in range(4): u = i / 3; p = W1 + (W0 - W1) * u + [0, y, 0]; feather('LWA', p, p + A([.05, -.18, -1]) * (.62 - .08 * u) * l, .075, c, 0, .04)
    for side, x, z in (('L', .16, .02), ('M', 0, -.16)):      # two strong legs and the third behind
        n = (lambda q: q) if side == 'L' else (lambda q: 'M' + q[1:]); b.bone(n('LT'), 'hips', (x, .98, z)); b.bone(n('LS'), n('LT'), (x + (.03 if x else 0), .70, z + .16)); b.bone(n('LP'), n('LS'), (x + (.04 if x else 0), .16, z - .02)); X = x + (.04 if x else 0)
        b.ell(n('LT'), (x + (.01 if x else 0), .86, z + .07), (.13, .22, .15), (-.4, 0, 0), k=.08); b.cap(n('LS'), (x + (.03 if x else 0), .70, z + .16), (X, .16, z - .02), .052, .036, pal=6, k=.03); tufts(b, n('LT'), 5, lambda u: (X + np.sin(u * 6.28) * .08, .76, z + .12 + np.cos(u * 6.28) * .08), lambda u: (np.sin(u * 6.28) * .3, -1, np.cos(u * 6.28) * .3 - .1), .17, .06, flat=.4)
        for a, l in ((-.5, .26), (0, .30), (.5, .26), (3.14, .20)):
            d = A([np.sin(a), 0, np.cos(a)]); p = A([X, .085, z]); q = p + d * l * .55 + [0, .012, 0]; e = p + d * l - [0, .045, 0]; b.cap(n('LP'), (X, .15, z - .02), p + d * .03, .038, .036, pal=6, k=.02); b.cap(n('LP'), p, q, .036, .030, pal=6, k=.02); b.cap(n('LP'), q, e, .030, .026, pal=6, k=.02); b.spike(n('LP'), [e - d * .01, e + d * .08 + [0, .025, 0], e + d * .14 - [0, .055, 0]], .028, pal=3, sides=6, seg=5)
    b.paint['body'] = lambda p, n, q, w: q; return b
tengari.tris = 11000

@beast
def kumora():                      # a spider with a silk-marked back and too many eyes
    b = Beast('kumora'); b.info.update(plan='spider', tail=[0, 1.02, -1.50], mouth=[0, .98, .92], legs=[]); b.bone('body', None, (0, 1.05, 0)); b.bone('chest', 'body', (0, 1.05, .10)); b.bone('hips', 'body', (0, 1.12, -.24)); b.bone('head', 'chest', (0, 1.06, .46)); H = A([0, 1.08, .56])
    b.ell('chest', (0, 1.05, .14), (.30, .20, .38), k=.10); b.ell('hips', (0, 1.13, -.30), (.09, .09, .12), k=.05); b.ell('hips', (0, 1.32, -.92), (.50, .48, .66), (-.22, 0, 0), k=.10); b.ell('head', H + [0, .02, .05], (.23, .17, .20), k=.07); b.spike('hips', [(0, 1.18, -1.50), (0, 1.10, -1.64), (0, 1.02, -1.72)], .09, pal=2, sides=7, seg=4)
    for i, (x, y, z, r) in enumerate(((.062, .075, .225, .052), (.150, .085, .165, .040), (.055, .150, .160, .032), (.120, .155, .100, .026), (.185, .030, .160, .026))): b.ball('head', H + [x, y, z], r * 1.22, pal=2, mirror=True, n=6); b.ball('head', H + A([x, y, z]) + A([x * .25, .012, .026]), r, pal=7, mirror=True, n=6)
    b.bone('LJ', 'head', H + [.08, -.06, .20]); b.cap('LJ', H + [.08, -.05, .18], H + [.085, -.17, .30], .072, .056, k=.03); b.spike('LJ', [H + [.085, -.17, .30], H + [.10, -.34, .40], H + [.03, -.46, .32]], .046, pal=3, sides=7, seg=8, tip=(.6, 4)); b.cap('head', H + [.16, -.06, .10], H + [.24, -.13, .36], .036, .026, k=.03, mirror=True)
    tufts(b, 'head', 6, lambda u: H + [(u * 2 - 1) * .19, .13 - .04 * abs(u * 2 - 1), -.06], lambda u: ((u * 2 - 1) * .7, 1, -.35), .26, .05, pal=2, bend=(0, .1, -.1), flat=.7, tip=(.55, 4)); tufts(b, 'chest', 9, lambda u: (np.sin((u - .5) * 3.6) * .27, 1.16, -.02 - .06 * np.cos((u - .5) * 3.6)), lambda u: (np.sin((u - .5) * 3) * .8, .7, -1), .28, .07, pal=2, flat=.6)
    for i, (ang, reach, lift) in enumerate(((.62, 1.52, .62), (.16, 1.42, .72), (-.32, 1.46, .74), (-.80, 1.66, .66))):
        d = A([np.cos(ang), 0, np.sin(ang)]); r0 = A([.20, 1.04, .30 - .15 * i]); kn = r0 + d * reach * .42 + [0, lift, 0]; an = r0 + d * reach * .84 + [0, -.38, 0]; ft = r0 + d * reach; ft[1] = .02; n = str(i + 1)
        b.bone(f'L{n}A', 'chest', r0); b.bone(f'L{n}B', f'L{n}A', kn); b.bone(f'L{n}C', f'L{n}B', an); b.cap(f'L{n}A', r0, kn, .088, .062, k=.05); b.ell(f'L{n}B', kn, (.076,) * 3, pal=6, k=.03); b.cap(f'L{n}B', kn, an, .064, .046, k=.03); b.ell(f'L{n}C', an, (.052,) * 3, pal=6, k=.02); b.spike(f'L{n}C', [an, (an + ft) / 2 + d * .03, ft], .044, pal=3, sides=7, seg=6, power=2.2, tip=(.55, 4)); b.info['legs'].append([f'{n}', [round(float(x), 3) for x in ft]])
        for bone, p, q in ((f'L{n}A', r0, kn), (f'L{n}B', kn, an)):
            for t in (.35, .6, .85): c = p + (q - p) * t; b.spike(bone, [c, c + A([0, .10, 0]) + d * .02, c + A([0, .17, 0]) + d * .07], .022, pal=2, sides=5, seg=3)
    def paint(p, n, q, w):
        y = p - [0, 1.32, -.92]; a = np.arctan2(y[:, 0], y[:, 1] + .0); r = np.hypot(p[:, 0] / .50, (p[:, 2] + .92) / .66); ab = (w == 'hips') & (p[:, 2] < -.42) & (n[:, 1] > .15)
        web = ab & ((np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2] + .92) * 4)) < .16) | (np.abs((r * 3.6) % 1 - .5) < .10)); core = ab & (r < .24); band = np.isin(w, [s + str(i) + 'B' for s in 'LR' for i in range(1, 5)]) & (np.sin((p[:, 1] + np.abs(p[:, 0])) * 26) > .55); return np.where(core, 4, np.where(web, 1, np.where(band, 6, q)))
    b.paint['body'] = paint; return b
kumora.tris = 17000


if __name__ == '__main__':
    for n in sys.argv[1:] or MAKE: MAKE[n]().build(MAKE[n].__dict__.get('tris', 13000)).save(os.path.join(OUT, n + '.glb'))
