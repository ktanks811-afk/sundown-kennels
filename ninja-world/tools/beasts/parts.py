# Pieces most beasts share: four-legged and two-legged builds, paws, eyes, teeth and tufts of fur.
import numpy as np
from sculpt import Beast, A, rot
rng = np.random.default_rng(4)

def quad(b, h=1.0, long=0.55, wide=0.2, slim=1.0, leg=1.0, paw=1.0, k=0.10, neck=(0, 1.22, 0.62), head=(0, 1.55, 0.92), chest=0.31, belly=0.23, hip=0.26, dark=True):
    y = h; f, r = long, -long - .06; w = wide
    b.bone('body', None, (0, y, 0)); b.bone('chest', 'body', (0, y + .04, .12)); b.bone('hips', 'body', (0, y + .04, -.16)); b.bone('neck', 'chest', neck); b.bone('head', 'neck', head)
    b.bone('LA', 'chest', (w, y - .04, f)); b.bone('LB', 'LA', (w + .03, y * .64, f - .13)); b.bone('LC', 'LB', (w + .03, .17, f - .02))
    b.bone('LT', 'hips', (w - .02, y - .02, r)); b.bone('LS', 'LT', (w + .03, y * .62, r + .20)); b.bone('LH', 'LS', (w + .03, y * .33, r - .15)); b.bone('LP', 'LH', (w + .03, .09, r - .05))
    b.ell('chest', (0, y + .02, f - .10), (chest * .92, chest * 1.12, chest * 1.25), k=k); b.ell('body', (0, y + .03, .02), (belly * 1.05, belly * 1.08, .42), k=k); b.ell('hips', (0, y + .03, r + .10), (hip * .92, hip, hip * 1.25), k=k)
    b.cap('neck', (0, y + .10, f + .02), A(head) - A([0, .02, .06]), chest * .80, chest * .56, k=k); s = slim
    b.ell('LA', (w * .98, y - .10, f - .02), (.115 * s, .23, .17 * s), (.25, 0, 0), k=.08); b.cap('LA', (w + .01, y - .18, f - .06), (w + .03, y * .64, f - .13), .105 * s, .085 * s, k=.07)
    lo = 2 if dark else 0; b.cap('LB', (w + .03, y * .64, f - .13), (w + .03, y * .40, f - .07), .088 * s, .066 * s, k=.05); b.cap('LB', (w + .03, y * .40, f - .07), (w + .03, .17, f - .02), .066 * s, .058 * s, pal=lo, k=.04)
    b.ell('LT', (w, y - .10, r + .05), (.13 * s, .28, .22 * s), (-.35, 0, 0), k=.09); b.cap('LT', (w + .02, y - .20, r + .10), (w + .03, y * .62, r + .20), .125 * s, .092 * s, k=.07)
    b.cap('LS', (w + .03, y * .62, r + .20), (w + .03, y * .33, r - .15), .092 * s, .056 * s, k=.05); b.cap('LH', (w + .03, y * .33, r - .15), (w + .03, .10, r - .05), .058 * s, .052 * s, pal=lo, k=.04)
    foot(b, 'LC', (w + .03, .075, f + .05), paw, lo); foot(b, 'LP', (w + .03, .070, r + .02), paw * .92, lo); b.info.update(plan='quad', tail=[0, round(y + .10, 3), round(r - .10, 3)], mouth=None)
    return f, r

def foot(b, bone, at, s=1.0, pal=2, claw=.10, toes=4):
    x, y, z = at; b.ell(bone, (x, y, z), (.095 * s, .072 * s, .12 * s), pal=pal, k=.04)
    for i in range(toes):
        u = i / (toes - 1) * 2 - 1; tx, tz = x + u * .068 * s, z + (.105 - .035 * u * u) * s; b.ell(bone, (tx, y - .018 * s, tz), (.034 * s, .046 * s, .058 * s), pal=pal, k=.02)
        if claw: b.spike(bone, [(tx, y + .005 * s, tz + .035 * s), (tx * 1 + u * .01, y + .02 * s, tz + (.035 + claw * .7) * s), (tx + u * .02, y - .055 * s, tz + (.035 + claw) * s)], .019 * s, sides=5, seg=4)

# an angry slanted eye: a dark rim, a glowing almond and a slit
def eye(b, c, s=1.0, out=1.0, slit=True, tilt=.42, bone='head', pal=7):
    t = (-.15, out, tilt); R = rot(*t); n = R @ A([0, 0, 1.]); c = A(c, float); mk = lambda q: dict(turn=t, n=5, mirror=True)
    b.ball(bone, c - n * .006 * s, (.074 * s, .040 * s, .022 * s), pal=2, **mk(0)); b.ball(bone, c + n * .006 * s, (.057 * s, .025 * s, .020 * s), pal=pal, **mk(0))
    if slit: b.ball(bone, c + n * .020 * s, (.0085 * s, .023 * s, .009 * s), pal=2, turn=t, n=4, mirror=True)

# teeth along a curve of points, pointing up or down; every third one is long
def teeth(b, bone, pts, n, size, down=True, big=(0,), lean=0.0, mirror=True):
    pts = A(pts, float); T = np.linspace(0, len(pts) - 1, n)
    for i, t in enumerate(T):
        a = int(min(t, len(pts) - 2)); p = pts[a] + (pts[a + 1] - pts[a]) * (t - a); s = size * (2.1 if i in big else .85 + .3 * (i % 2)); d = -1 if down else 1
        b.spike(bone, [p - A([0, d * .01, 0]), p + A([0, d * s * .6, lean * s]), p + A([0, d * s, lean * s * 1.6])], s * .24 + .004, sides=5, seg=3, mirror=mirror, power=1.5)

# a ring or row of fur spikes. at(u) gives a point, out(u) the way it grows
def tufts(b, bone, n, at, out, size, r=.05, pal=0, mirror=False, bend=(0, -.25, 0), flat=.45, tip=None, u0=0, u1=1, jag=.3):
    for i in range(n):
        u = u0 + (u1 - u0) * (i / max(1, n - 1)); p, d = A(at(u), float), A(out(u), float); d /= np.linalg.norm(d); s = (size(u) if callable(size) else size) * (1 + jag * (rng.random() - .5)); d = d + (rng.random(3) - .5) * .18
        pl = pal(i) if callable(pal) else pal; b.spike(bone, [p - d * s * .25, p + d * s * .55, p + d * s + A(bend, float) * s], (r(u) if callable(r) else r), pal=pl, sides=6, seg=5, flat=flat, up=d_side(d), mirror=mirror, tip=tip, power=1.5)
def d_side(d):
    u = A([0, 1., 0]) if abs(d[1]) < .85 * np.linalg.norm(d) else A([0, 0, 1.]); return u

def biped(b, hip=.92, waist=1.12, chest=(0, 1.42, .04), neck=(0, 1.72, .10), head=(0, 1.86, .20), sh=(.44, 1.62, .02), el=(.62, 1.18, -.04), ha=(.66, .74, .12), leg=.20, knee=(.27, .50, .10), foot_=(.27, .11, -.03), k=.10, m=1.0, arm=1.0, legs=1.0, belly=.27, lo=0):
    b.bone('body', None, (0, hip + .04, 0)); b.bone('hips', 'body', (0, hip, 0)); b.bone('chest', 'body', (0, waist, 0)); b.bone('neck', 'chest', neck); b.bone('head', 'neck', head)
    b.bone('LA', 'chest', sh); b.bone('LB', 'LA', el); b.bone('LC', 'LB', ha); b.bone('LT', 'hips', (leg, hip, 0)); b.bone('LS', 'LT', knee); b.bone('LP', 'LS', foot_); c = A(chest)
    b.ell('chest', c, (.40 * m, .30 * m, .27 * m), (.18, 0, 0), k=k); b.ell('chest', c + A([.17 * m, .05, .13 * m]), (.18 * m, .15 * m, .12 * m), (0, .25, 0), k=.06, mirror=True); b.ell('body', (0, waist + .02, .02), (belly, .20, belly * .82), k=k); b.ell('hips', (0, hip + .02, 0), (belly * 1.08, .17, belly * .85), k=k)
    b.cap('neck', c + A([0, .14, 0]), A(head) - A([0, .02, .03]), .20 * m, .13 * m, k=k); a = arm
    b.ell('LA', A(sh) + A([.02, .01, 0]), (.19 * a, .18 * a, .18 * a), k=.08); b.cap('LA', sh, el, .135 * a, .105 * a, k=.07); mid = (A(el) * .62 + A(ha) * .38); b.ell('LB', mid, (.115 * a, .19, .12 * a), k=.06); b.cap('LB', el, ha, .105 * a, .078 * a, k=.05)
    q = legs; b.ell('LT', (A([leg, hip, 0]) * .6 + A(knee) * .4) + A([.02, 0, -.01]), (.165 * q, .24, .18 * q), k=.09); b.cap('LT', (leg, hip - .04, 0), knee, .16 * q, .115 * q, k=.07); b.ell('LS', A(knee) * .62 + A(foot_) * .38 + A([0, 0, -.035]), (.115 * q, .17, .125 * q), k=.06); b.cap('LS', knee, foot_, .11 * q, .080 * q, k=.05)
    b.info.update(plan='biped', tail=[0, hip + .06, -.22], back=[0, round(float(c[1]) + .12, 3), -.22])

# a hand with fingers half bent and long claws. dirs: hanging down and slightly forward
def hand(b, bone, at, s=1.0, pal=0, claw=.16, fingers=4, cp=3):
    x, y, z = at; b.ell(bone, (x, y - .075 * s, z + .015), (.085 * s, .105 * s, .065 * s), pal=pal, k=.05)
    for i in range(fingers):
        u = i / (fingers - 1) * 2 - 1; p0 = A([x - .01 + .012 * abs(u), y - .15 * s, z + .055 * s * u * 1.15]); p1 = p0 + A([.025, -.085 * s, .012 * u + .012]); p2 = p1 + A([-.030, -.072 * s, .030]); b.cap(bone, p0, p1, .031 * s, .029 * s, pal=pal, k=.02); b.cap(bone, p1, p2, .029 * s, .024 * s, pal=pal, k=.015)
        b.spike(bone, [p2 + A([0, .015, 0]), p2 + A([-.02, -claw * .55 * s, .03 * s]), p2 + A([-.075 * s, -claw * s, .045 * s])], .023 * s, pal=cp, sides=5, seg=5)
    t0 = A([x - .05 * s, y - .06 * s, z + .055 * s]); t1 = t0 + A([-.05 * s, -.065 * s, .055 * s]); b.cap(bone, t0, t1, .034 * s, .027 * s, pal=pal, k=.02); b.spike(bone, [t1, t1 + A([-.02, -claw * .4 * s, .03 * s]), t1 + A([-.01, -claw * .75 * s, .05 * s])], .022 * s, pal=cp, sides=5, seg=4)
