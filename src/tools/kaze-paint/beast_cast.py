"""Everything alive that is not a person: crows, a heron, a fox, a deer, a cat, carp, and the cloth of the castle banners.
Each is a small solid (lofted flesh on a skeleton, posed frame by frame) handed to the same brush that paints the fighters
(kaze-anim/ink.py), so a crow on a gate and the man beneath it are drawn by one hand. Writes RGBA frames to the cache; c0..c5
set them into the atlases. About 100 units is the height of a deer at the shoulder; +x is where it looks, +y up, +z the viewer."""
import os, sys, pickle, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../kaze-anim'))
import numpy as np
from multiprocessing import Pool
from rig import unit; from raster import Mesh, loft, vnormals; from figure import *; from figure import smooth, loft_sph
from bake import on, sheet; from ink import paint
OUT = os.environ.get('KAZE_CACHE', '/tmp/kaze-cache') + '/story'; os.makedirs(OUT, exist_ok=True); PI2 = 2 * math.pi
V3 = lambda *a: np.array(a, float); sn = lambda p: math.sin(PI2 * p); cs = lambda p: math.cos(PI2 * p); lerp = lambda a, b, t: a + (b - a) * t
def ez(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)
def rot(p, o, a): c, s = math.cos(a), math.sin(a); d = np.asarray(p, float) - o; return o + V3(d[0] * c - d[1] * s, d[0] * s + d[1] * c, d[2])

class Beast:
    """collects flesh, marks and loose strokes; quacks like kaze-anim's Figure so that ink.paint can take it"""
    def __init__(s, **L): s.L = dict(L); s.L.setdefault('red', []); s.g = []; s.m = Mesh(); s.C = []; s.S = []
    def mesh(s, *a): return s.m.bake(), s.C
    def sweeps(s, *a): return s.S
    def tube(s, P, ra, rb, part, n=12, na=14, up=(0, 1, 0)):
        P = [np.asarray(p, float) for p in P]; k = len(P); Q = np.array(smooth(P, n)) if k > 2 else np.linspace(P[0], P[1], n); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(P), axis=0), axis=1))]); u = np.linspace(0, d[-1], n)
        ra, rb = (np.interp(u, np.linspace(0, d[-1], len(np.atleast_1d(r))) if len(np.atleast_1d(r)) != k else d, np.atleast_1d(r)) for r in (ra, rb)); T = np.gradient(Q, axis=0); X, Z = [], []
        for t in T: t = unit(t); x = unit(V3(*up) - t * np.dot(V3(*up), t)); x = x if np.linalg.norm(x) > .1 else V3(1, 0, 0); X.append(x); Z.append(np.cross(x, t))
        loft(s.m, Q, X, Z, ra, rb, part, na=na); return Q
    def ball(s, c, r, part): loft_sph(s.m, np.asarray(c, float), r, part)
    def ink(s, P, w, t=1., b=3., taper=.55): s.C.append(dict(p=[np.asarray(p, float) for p in P], w=w, t=t, b=b, taper=taper))
    def dot(s, p, r, t=1., b=3.): p = np.asarray(p, float); s.ink([p, p + V3(.01, .01, 0)], 2 * r, t, b, 0.)
    def brush(s, P, hw, d0=.1, d1=.9, b=2.): P = np.array(smooth([np.asarray(p, float) for p in P], 18)) if len(P) > 2 else np.linspace(P[0], P[1], 18); s.S.append((P, np.interp(np.linspace(0, 1, 18), np.linspace(0, 1, len(hw)), hw), d0, d1, b))
    def sheet3(s, R, part):
        """a skin: rows of points"""
        R = np.asarray(R, float); nr, nc = R.shape[:2]; V = R.reshape(-1, 3); T = [t for i in range(nr - 1) for j in range(nc - 1) for a in [i * nc + j] for t in ((a, a + nc, a + 1), (a + 1, a + nc, a + nc + 1))]; T = np.array(T); N = vnormals(V, T); N = N * np.where(N[:, 2:3] < 0, -1, 1)
        u = np.linalg.norm(R - R[:1], axis=2); v = np.linalg.norm(R - R[:, :1], axis=2); s.m.add(V, T, np.stack([u, v], -1).reshape(-1, 2), part, N)
def ik(h, f, l1, l2, bend):
    d = f - h; D = min(np.hypot(d[0], d[1]), (l1 + l2) * .995); a = math.atan2(d[1], d[0]); c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * max(D, 1e-6)); q = math.acos(max(-1, min(1, c))); k = h + V3(math.cos(a + bend * q) * l1, math.sin(a + bend * q) * l1, 0); k[2] = (h[2] + f[2]) / 2; return k, h + unit(d) * D if np.hypot(d[0], d[1]) > D else f
def foreleg(B, sh, foot, l1, l2, r, part, toe, paw=3.):  # elbow to wrist to ground
    k, f = ik(sh, foot, l1, l2, 1); B.tube([sh + V3(-1, 4, 0), sh, lerp(sh, k, .5), k], np.array([1.7, 1.9, 1.25, 1.]) * r, np.array([1.2, 1.3, 1.1, 1.]) * r, part); B.tube([k, lerp(k, f, .5), f + V3(0, 1, 0)], np.array([1.05, .8, .78]) * r, np.array([1., .8, .8]) * r, toe); B.tube([f + V3(-r * .5, r * .5, 0), f + V3(paw, r * .35, 0)], [r * .95, r * .6], [r * .95, r * .7], toe, n=5)
def hindleg(B, hip, foot, l1, l2, l3, r, part, toe, hk, paw=3.):  # hip, knee, hock (hk = how the cannon leans), ground
    h = foot + V3(-math.sin(hk) * l3, math.cos(hk) * l3, 0); k, h = ik(hip, h, l1, l2, 1); B.tube([hip + V3(-1, 5, 0), hip, lerp(hip, k, .55), k], np.array([2.6, 3., 2.3, 1.45]) * r, np.array([1.5, 1.7, 1.5, 1.2]) * r, part); B.tube([k, lerp(k, h, .45), h], np.array([1.45, 1.2, .9]) * r, np.array([1.2, 1.1, .85]) * r, part); B.tube([h, lerp(h, foot, .5), foot + V3(0, 1, 0)], np.array([.95, .75, .8]) * r, np.array([.9, .75, .8]) * r, toe); B.tube([foot + V3(-r * .5, r * .5, 0), foot + V3(paw, r * .35, 0)], [r * .95, r * .6], [r * .95, r * .7], toe, n=5)

# ---------------------------------------------------------------- deer: 0 head down in the snow, 1 head up and listening
def deer(h=0., munch=0., ear=0., tail=0., y=0., pitch=0., feet=None, flex=0., nk=None):
    B = Beast(mats={COAT: (.74, .8), WRAP: (.3, .5), HAIR: (1.02, .35), SKIN: (.62, .6)}); o = V3(0, 60 + y, 0); r = lambda p: rot(V3(*p) + V3(0, y, 0), o, pitch)
    ch, md, rp = r((27, 61, 0)), r((0, 62 + flex, 0)), r((-28, 65, 0)); feet = feet or [(24, 0), (19, 0), (-31, 0), (-25, 0)]; hk = [.0, .0]
    for z, i in ((-6, 1), (6, 0)):  # far side first
        f, b = feet[i], feet[2 + i]; hp = b[2] if len(b) > 2 else .16; foreleg(B, r((22, 47, z)), V3(f[0], f[1], z), 23, 27, 2.5, COAT, HAIR, 2.4); hindleg(B, r((-26, 57, z)), V3(b[0], b[1], z), 21, 25, 25, 2.5, COAT, HAIR, hp, 2.4)
    B.tube([r((-37, 64, 0)), rp, md, ch, r((36, 66, 0))], [5, 13, 12.5, 14.5, 9], [4, 9.5, 10, 9.5, 6], COAT, n=16, na=20); B.tube([r((-20, 54, 0)), r((0, 50.5 + flex, 0)), r((20, 49, 0))], [2, 3.5, 3], [5, 7, 6], WRAP)
    a = lerp(-.62, 1.16, h) if nk is None else nk; n0 = r((31, 70, 0)); n1 = n0 + V3(math.cos(a) * 21, math.sin(a) * 21, 0); a2 = a + lerp(-.45, .22, h); n2 = n1 + V3(math.cos(a2) * 18, math.sin(a2) * 18, 0); B.tube([n0 + V3(-6, -5, 0), n0, n1, n2], [12, 10, 6.2, 5.2], [7.5, 6.5, 4.6, 4.2], COAT); B.tube([n0 + V3(4, -9, 0), n1 + V3(3.4, -3.6, 0), n2 + V3(2, -4, 0)], [2.4, 2, 1.6], [4, 3.4, 3], WRAP)
    hd = lerp(-1.32, -.30, h) + munch * .05; H = lambda u, v, z=0: n2 + V3(math.cos(hd) * u - math.sin(hd) * v, math.sin(hd) * u + math.cos(hd) * v, z)
    B.tube([H(-4, 1), H(3, 1.4), H(11, 0), H(18, -1.6), H(21, -2)], [4, 5.4, 4.2, 2.7, 1.8], [3.6, 4.6, 3.4, 2.4, 1.8], COAT, n=12); B.tube([H(9, -3.4), H(17, -4. - munch)], [1.6, 1.4], [2, 1.8], WRAP, n=5); B.dot(H(21.6, -1.2, 1.5), 1.7); B.ink([H(4.4, 2.2, 4.6), H(6.6, 1.5, 4.4)], 1.7, 1., 6)
    for z in (-1, 1): e = 1.9 + z * .10 + ear * (.5 if z > 0 else -.25); q = H(-2, 4.4, z * 3.2); d = V3(math.cos(hd + e), math.sin(hd + e), z * .35); s2 = V3(-d[1], d[0], 0); B.tube([q, q + d * 5, q + d * 10, q + d * 14], [1.2, 2.7, 2.2, .3], [1., 1.3, 1., .3], COAT if z > 0 else HAIR, n=8, na=10); z > 0 and B.ink([q + d * 3 + V3(0, 0, 2), q + d * 11 + V3(0, 0, 2)], 1.4, 0., 4)
    for z in (-1, 1): q = H(.5, 5, z * 1.8); an = lambda a, l, o: o + V3(math.cos(hd + a) * l, math.sin(hd + a) * l, z * l * .28); p1 = an(1.75, 9, q); p2 = an(2.2, 13, p1); p3 = an(1.6, 11, p2); B.ink([q, p1, p2, p3], 2.3, 1., 8, .45); B.ink([p1, an(1.0, 9, p1)], 1.7, 1., 8, .7); B.ink([p2, an(1.15, 8, p2)], 1.5, 1., 8, .7)
    t = r((-38, 69, 0)); B.tube([t, t + V3(-5, 1 + tail * 7, 0), t + V3(-8, -6 + tail * 18, 0)], [2.4, 2.8, .8], [2, 2.4, .8], WRAP if tail > .3 else COAT, n=7)
    R = np.random.RandomState(4)
    for i in range(20): u = R.uniform(-30, 24); v = R.uniform(64, 72) - abs(u) * .06; p = r((u, v, 10)); B.dot(p, R.uniform(.7, 1.2), 0., 9)
    return B
def deer_graze(i, n): p = i / n; return deer(h=.02 + .03 * sn(p), munch=sn(p * 3), ear=max(0, sn(p * 2 + .3)) ** 6, tail=.6 * max(0, sn(p * 2)) ** 10)
def deer_look(i, n): t = i / (n - 1); h = ez(.0, .72, t); return deer(h=h + .05 * math.sin(t * 9) * (1 - t) * t * 4, ear=ez(.5, .8, t) * .8 - .3 * ez(.8, 1, t), tail=.7 * ez(.6, 1, t))
def deer_stand(i, n): p = i / n; return deer(h=1 + .012 * sn(p), ear=.5 + .5 * sn(p) if i > n / 2 else .5, tail=.35 + .3 * max(0, sn(p * 2)) ** 8)
def deer_run(i, n):  # a bounding flight: gathered, flung, hanging in the air
    p = i / n; y = 13 * max(0, sn(p)) - 3 * max(0, -sn(p)); pit = .20 * cs(p + .02); f = lambda o, x, A, up: (x + A * cs(p + o), max(0, up * sn(p + o - .06)) + y * .75)
    F = [f(.80, 30, 34, 26), f(.88, 27, 32, 24)]; Bk = [f(.42, -30, 34, 20), f(.47, -28, 32, 18)]; Bk = [(a, b, -.55 * sn(p + .42 - .25) + .1) for a, b in Bk]
    return deer(y=y, pitch=pit, feet=[F[0], F[1], Bk[0], Bk[1]], flex=-3 * cs(p), tail=1.1, h=.8, nk=.72 - .12 * cs(p), ear=-.8)

# ---------------------------------------------------------------- fox
def fox(sp, hd, tail, F, H, ear=0., sit=False, y=0.):
    """sp: rump, loin, chest; hd: (x, y, angle); tail: points"""
    B = Beast(red=[COAT, SCARF], accent=[178, 74, 34.], mats={COAT: (.86, .85), SCARF: (.80, .95), WRAP: (.12, .5), HAIR: (1.04, .3)}); rp, md, ch = (V3(*p) for p in sp)
    for z, i in ((-4.4, 1), (4.4, 0)):
        foreleg(B, ch + V3(-2, -9, z), V3(*F[i], z), 17, 17, 1.95, COAT, HAIR, 3.4)
        if sit: q = V3(*H[i], z * 1.5); B.tube([rp + V3(2, 2, z), rp + V3(9, 1, z * 1.6), q + V3(1, 8, 0), q + V3(-4, 2.4, 0)], [8, 9, 4.5, 2.4], [5, 5.4, 3.6, 2], COAT); B.tube([q + V3(-6, 2, 0), q + V3(5, 1.8, 0)], [2.2, 1.6], [2, 1.6], HAIR, n=6)
        else: hindleg(B, rp + V3(2, -4, z), V3(H[i][0], H[i][1], z), 15, 17, 14, 2., COAT, HAIR, H[i][2] if len(H[i]) > 2 else .2, 3.4)
    B.tube([rp + V3(-6, 1, 0), rp, md, ch, ch + V3(6, 3, 0)], [5, 9.6, 8.6, 10.5, 7], [4, 7, 6.6, 7.2, 5], COAT, n=16, na=18)
    x, y_, a = hd; o = V3(x, y_, 0); P = lambda u, v, z=0: o + V3(math.cos(a) * u - math.sin(a) * v, math.sin(a) * u + math.cos(a) * v, z)
    B.tube([ch + V3(0, 2, 0), lerp(ch, o, .55) + V3(1.5, .5, 0), o], [9.6, 8, 5.6], [6.6, 6, 5], COAT); B.tube([ch + V3(6, -5, 0), lerp(ch, o, .55) + V3(7, -4.6, 0), P(3, -4)], [5, 4.6, 2.4], [5, 5, 3], WRAP)
    B.tube([P(-5, 0), P(0, .8), P(6, 0), P(12, -1.8), P(16.5, -2.8)], [4, 5.8, 4.6, 2.3, 1.2], [4.6, 6.2, 4.6, 2.1, 1.2], COAT, n=12); B.tube([P(3, -3.6), P(9, -3.4), P(14, -3.6)], [2.3, 1.7, .9], [4.4, 2.6, 1.2], WRAP, n=7); B.dot(P(17, -2.2, 1), 1.5, 1., 9); B.ink([P(5.2, 1.6, 5), P(8.2, .7, 4.4)], 1.6, 1., 8)
    for z in (-1, 1): q = P(-1.6, 4.6, z * 3.4); d = unit(V3(math.cos(a + 1.7 + ear), math.sin(a + 1.7 + ear), z * .12)); B.tube([q - d * 2, q + d * 4, q + d * 12.5], [3.3, 3., .3], [2.2, 1.7, .3], HAIR if z < 0 else COAT, n=7, na=10); z > 0 and B.ink([q + d * 6 + V3(0, 0, 2), q + d * 12.4 + V3(0, 0, 1)], 2.2, 1., 7, .4)
    T = [V3(*q) for q in tail]; n = len(T); B.tube(T, np.interp(np.linspace(0, 1, n), [0, .25, .65, .86, 1], [2.4, 5.6, 7.6, 5.2, .8]), np.interp(np.linspace(0, 1, n), [0, .25, .65, .86, 1], [2.2, 5, 7, 5, .8]), SCARF, n=18, na=16); e = unit(T[-1] - T[-2]); B.tube([T[-1] - e * 7, T[-1] - e * 1, T[-1] + e * 6], [4.6, 3.8, .3], [4.6, 3.8, .3], WRAP, n=8)
    return B
def fox_trot(i, n, gal=False):
    p = i / n; y = 1.3 * cs(p * 2); f = lambda o, x, A, up: (x + A * cs(p + o), max(0, up * sn(p + o)))
    F = [f(0, 20, 13, 9), f(.5, 20, 13, 9)]; H = [f(.5, -21, 13, 8), f(0, -21, 13, 8)]; H = [(a, b, .22 - .35 * sn(p + o - .2)) for (a, b), o in zip(H, (.5, 0))]
    return fox([(-20, 36 + y, 0), (0, 37 + y * .8, 0), (19, 37 + y, 0)], (31, 51 + y * .7 + sn(p * 2 + .2), -.06), [(-25, 38 + y, 0), (-37, 36 + 2 * sn(p * 2), 0), (-51, 33 + 3 * sn(p * 2 - .2), 0), (-64, 35 + 4 * sn(p * 2 - .4), 0)], F, H, ear=.1)
def fox_run(i, n):
    p = i / n; e = cs(p); y = 5 * max(0, sn(p * 2 - .1)); pit = .16 * sn(p + .1); f = lambda o, x, A, up: (x + A * cs(p + o), max(0, up * sn(p + o)) + y * .5); L = 20 + 3.5 * e
    F = [f(.94, 22, 27, 13), f(.02, 20, 25, 12)]; H = [f(.46, -22, 27, 12), f(.53, -21, 25, 11)]; H = [(a, b, .1 - .6 * sn(p + o - .22)) for (a, b), o in zip(H, (.46, .53))]
    return fox([(-L, 34 + y - pit * 18, 0), (0, 36 + y + 3 * (1 - e), 0), (L, 34 + y + pit * 18, 0)], (L + 15, 43 + y + pit * 22, -.10 + pit * .4), [(-L - 5, 37 + y - pit * 18, 0), (-L - 19, 38 + y + 3 * sn(p + .1), 0), (-L - 34, 37 + y + 5 * sn(p - .08), 0), (-L - 48, 38 + y + 7 * sn(p - .25), 0)], F, H, ear=.7)
def fox_sit(i, n):
    p = i / n; b = .6 * sn(p); w = sn(p); tl = max(0, sn(p * 1 + .55)) ** 3
    return fox([(-9, 12, 0), (0, 24 + b * .4, 0), (9, 36 + b, 0)], (16, 54 + b, .06 + .05 * sn(p + .2) - .22 * tl), [(-14, 7, 2), (-27, 5, 6), (-39, 9 + 2 * w, 8), (-46 - 2 * w, 21 + 4 * w, 7), (-42 - 5 * w, 33 + 3 * w, 6)], [(13, 0), (9, 0)], [(3, 0), (-1, 0)], ear=.35 * max(0, sn(p * 3)) ** 8, sit=True)

# ---------------------------------------------------------------- crow: 60 units from bill to tail
def crow(wing=None, pitch=.35, hd=(0, 0), beak=0., legs=1., tail=0., fold=1., y=0., x=0.):
    B = Beast(mats={HAIR: (.97, .34), WRAP: (.5, .3), COAT: (.93, .42)}); o = V3(x, 22 + y, 0); r = lambda u, v, z=0: rot(V3(x + u, 22 + y + v, z), o, pitch)
    if legs > 0:
        for z in (-3, 3): a = r(-1 + z * .3, -7, z); f = V3(x + 1 + z * .8, max(0, y * (1 - legs)), z) if legs >= 1 else a + V3(-7 * (1 - legs) - 1, -7 * legs - 3, 0); B.ink([a, lerp(a, f, .5) + V3(-1.6, 0, 0), f], 1.9, 1., 9, .1); B.ink([f + V3(-2.6, .4, 0), f + V3(4, .3, 0)], 1.4, 1., 9, .5)
    if wing is not None:
        up, sw, sp = wing  # stroke angle, sweep back, spread
        for z in (-1, 1): B_wing(B, r(5, 4, z * 5), up * (1. if z > 0 else .92), sw, sp, z, 34, 9, HAIR, pitch * .4)
    B.tube([r(-19, .5), r(-13, 0), r(-3, -.6), r(8, .8), r(14, 3)], [2.4, 6, 9.6, 9.2, 5.6], [2.4, 5, 7.4, 7, 5], HAIR, n=16, na=18)
    h = r(16 + hd[0], 9 + hd[1]); a = pitch * .35 + beak; P = lambda u, v, z=0: h + V3(math.cos(a) * u - math.sin(a) * v, math.sin(a) * u + math.cos(a) * v, z)
    B.tube([r(8, 3), lerp(r(10, 5), h, .6), h], [8, 6.4, 5.4], [6.4, 5.4, 5], HAIR); B.tube([P(-5, -.6), P(0, 0), P(5, -.8)], [3, 5.7, 3.2], [3, 5.2, 3.], HAIR, n=9); B.tube([P(3.4, -.2), P(9, -.8), P(14.5, -3.4)], [2.9, 2.3, .4], [2, 1.5, .4], COAT, n=8); B.dot(P(2.2, 1.2, 5.4), 1.0, 0., 9); B.dot(P(2.4, 1.2, 5.6), .45, 1., 12)
    for q in (-2, -1, 0, 1, 2): B.brush([r(-14, 0), r(-24, .4 + q * 1.1 + tail * 3), r(-35 + abs(q), .4 + q * (2.2 + 2.4 * tail) + tail * 6)], [2.2, 2.6, 1.8], .0, .55, 3)
    if wing is None:
        for q in range(6): B.brush([r(8 - q * 1.4, 5 - q * 2.1, 8), r(-8 - q, 2.4 - q * 1.5, 8), r(-27 + q * 2.4, -.4 - q * .9, 6)], [1.4, 2.4, .8], .1, .7, 5)
        for q in range(3): B.ink([r(6 - q * 3, 3.4 - q * 3, 8.6), r(-6 - q * 2, 1.2 - q * 2, 8.4), r(-17, -.4 - q, 7)], .8, 0., 6)
    return B
def B_wing(B, s, up, sw, sp, z, L, nf, part, base=0., tipblack=True, chord=13):
    """one wing: up = angle of the stroke, sw = sweep to the rear, sp = how far the hand is opened. Feathers are single brush strokes"""
    c, d = math.cos(up), math.sin(up); el = s + V3(-3 - sw * 6, d * L * .42, z * c * L * .42 + 0); u2 = up * 1.0 - (1 - sp) * .9 * (1 if up > 0 else .4); wr = el + V3(5 - sw * 12, math.sin(u2) * L * .48, z * math.cos(u2) * L * .48); tp = wr + V3(-4 - sw * 22, math.sin(u2 * .9) * L * .62 * (.4 + .6 * sp), z * math.cos(u2 * .9) * L * .62 * (.4 + .6 * sp))
    lead = [s, lerp(s, el, .5) + V3(1, 0, 0), el, lerp(el, wr, .5) + V3(1.5, 0, 0), wr, lerp(wr, tp, .5) + V3(1.6, 0, 0), tp]; ch = [chord, chord * 1.05, chord, chord * .95, chord * .85, chord * .6, chord * .18]; back = lambda i: V3(-ch[i], -1.5 - 2.5 * abs(d), 0)
    B.sheet3([[p + back(i) * q + V3(0, 1.6 * math.sin(q * 3.1), 0) for i, p in enumerate(lead)] for q in np.linspace(0, 1, 5)], part); B.tube([s, el, wr, tp], [2.6, 2., 1.6, .6], [2.4, 1.8, 1.4, .5], part, n=14, na=8)
    for q in range(nf):  # primaries fan from the hand
        f = q / (nf - 1); a = lerp(wr, tp, min(1, f * 1.15)) if f < .87 else tp; dr = unit(lerp(V3(-1, -.16 * (1 + d), 0), unit(tp - wr) + V3(-.35, 0, 0), f ** 1.3)); l = chord * lerp(1.25, 1.75, math.sin(f * 2.2)) * (.55 + .45 * sp); B.brush([a - dr * 3, a + dr * l * .55, a + dr * l + V3(0, 1.5 * abs(d), 0)], [1.5, 1.9, .7], .0, .55, 40 if z > 0 else 4)
    for q in range(nf - 2): f = q / (nf - 3); a = lerp(s, wr, f); B.brush([a + V3(-chord * .55, -1, 0), a + V3(-chord * 1.1, -2.2, 0), a + V3(-chord * lerp(1.5, 1.7, f), -3, 0)], [1.7, 2., .8], .05, .8, 40 if z > 0 else 4) if tipblack is True else None
def crow_sit(i, n):
    p = i / n; look = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0][i % 12] ; dip = [0, 0, 0, 0, 0, 0, .3, 1, 1, .55, 1, .4][i % 12]
    return crow(pitch=.42 - .55 * dip * .6 + .02 * sn(p), hd=(-3 * look + 5 * dip, 1.2 * look - 9 * dip), beak=.25 * look - .75 * dip, tail=.25 * dip)
def crow_fly(i, n): p = i / n; a = cs(p); up = 1.05 * a + .12; return crow(wing=(up, .25 + .35 * max(0, -sn(p)) * 0 + .4 * max(0, sn(p + .5)), .55 + .45 * (1 if p < .5 else .2 + .8 * abs(p - .75) * 4 * .5)), pitch=.14 - .05 * sn(p), hd=(3, -5), legs=.2, tail=.5, y=20 - 5 * cs(p - .12))
def crow_up(i, n):  # crouch, then the first great downbeat
    t = i / (n - 1); w = [None, (.4, .7, .3), (1.25, .2, .9), (1.45, .0, 1.), (.5, -.1, 1.), (-.6, .1, 1.), (-1., .35, .8), (.2, .6, .4)][i]; return crow(wing=w, pitch=[.1, .2, .5, .7, .75, .6, .45, .35][i], hd=(0, [-2, -1, 0, 0, 0, -1, -2, -3][i]), legs=[1., 1., 1., 1., .8, .6, .4, .3][i], tail=[0, .4, .8, 1, 1, .9, .8, .6][i], y=[-5, -5, -3, 2, 9, 17, 21, 21][i])

# ---------------------------------------------------------------- heron: paper, with ink at the crown, the legs and the wingtips
def heron(neck=1., bow=0., nd=0., F=((3, 0), (-3, 0)), wing=None, pitch=.32, y=0., legs=None, strike=0.):
    B = Beast(mats={WRAP: (.18, .55), HAIR: (1.03, .3), COAT: (.45, .75)}); o = V3(0, 66 + y, 0); r = lambda u, v, z=0: rot(V3(u, 66 + y + v, z), o, pitch)
    for z, f in ((-2.2, F[1]), (2.2, F[0])):
        a = r(-3, -7, z)
        if legs is None: k, ft = ik(a, V3(f[0], f[1], z), 29, 31, -1); B.ink([a, k], 2.6, 1., 9, .2); B.ink([k, ft], 2., 1., 9, .1); B.dot(k, 1.6); B.ink([ft + V3(-4, .4 + f[1] * .1, 0), ft, ft + V3(7, .3 - f[1] * .12, 0)], 1.5, 1., 9, .6)
        else: e = a + V3(-math.cos(legs) * 30, -math.sin(legs) * 30, 0); g_ = e + V3(-math.cos(legs * .8) * 30, -math.sin(legs * .8) * 30, 0); B.ink([a, e, g_], 2.2, 1., 9, .3); B.ink([g_, g_ + V3(-7, -1, 0)], 1.5, 1., 9, .6)
    if wing is not None:
        for z in (-1, 1): B_wing(B, r(8, 4, z * 5), wing[0] * (1 if z > 0 else .9), wing[1], wing[2], z, 58, 10, WRAP, 0, False, 20)
    B.tube([r(-24, 2), r(-14, 0), r(0, -1), r(12, 2), r(18, 6)], [2, 6.6, 9.6, 8.6, 5], [2, 5.6, 7.6, 6.6, 4.4], WRAP, n=16, na=18)
    s = r(16, 5); up = lerp(20, 47, neck); fw = lerp(20, 13, neck) + strike * 22; hd = s + V3(fw, up - bow * 52, 0); m1 = s + V3(lerp(14, 9, neck), up * .18 - bow * 16, 0); m2 = s + V3(lerp(4, 2, neck) + strike * 14, up * .60 - bow * 30, 0); B.tube([s + V3(-6, -3, 0), s, m1, m2, hd], [7, 5.6, 4., 3.1, 3.], [6, 4.8, 3.6, 2.9, 2.8], WRAP, n=22, na=12)
    a = nd - bow * .85 - strike * .35; P = lambda u, v, z=0: hd + V3(math.cos(a) * u - math.sin(a) * v, math.sin(a) * u + math.cos(a) * v, z); B.tube([P(-4, -.6), P(1, .4), P(6, -.4)], [2.4, 3.9, 2.2], [2.2, 3.2, 2.], WRAP, n=8); B.tube([P(5, -.4), P(14, -1), P(24, -2.2)], [1.9, 1.2, .3], [1.3, .9, .3], HAIR, n=8); B.ink([P(6, 1.6, 3), P(0, 3.2, 3), P(-6, 1.8, 2), P(-19, -4, 1)], 2.7, 1., 9, .8); B.dot(P(2.6, .8, 3.6), .8, 1., 9)
    if wing is None:
        for q in range(5): B.brush([r(-8 - q * 2, 3 - q * 2.2, 8), r(-20 - q, -1 - q * 1.6, 6), r(-34 + q * 3, -4 - q * 1.2, 4)], [1.2, 2., .7], .2, .85, 6)
        B.ink([r(6, 4, 9), r(-6, 2.6, 9), r(-18, 0, 7)], .9, 1., 6)
    [B.brush([s + V3(2 + q * 2, -4, 5), s + V3(3 + q * 2.4, -13, 5), s + V3(1 + q * 3, -23 - q * 2, 4)], [.7, .9, .3], .3, .95, 6) for q in range(3)]
    return B
def heron_stalk(i, n):  # sixteen drawings to a step: lift, fold, reach, set down; the head stays where it is and the body walks past it
    p = i / n; f = lambda o: ((q := (p + o) % 1), ((18 - 60 * q, 0) if q < .6 else (18 - 36 + 36 * ez(.6, 1, q) * 1. , 17 * math.sin(math.pi * (q - .6) / .4))))[1]; g = 3.2 * cs(p * 2)
    return heron(neck=.92 + .08 * sn(p * 2), nd=-.12, F=(f(0), f(.5)), pitch=.26 + .02 * sn(p * 2), y=-2 + .8 * sn(p * 2))
def heron_fish(i, n):  # still, still, then the strike and the swallow
    b = [0, .12, .3, .45, .5, .5, .48, 1.12, 1.18, .7, .15, -.1, -.06, 0][i]; k = [0, 0, 0, 0, 0, 0, 0, 1., .9, .3, 0, 0, 0, 0][i]; return heron(neck=1 - .5 * min(1, max(0, b) * 1.4), bow=b, strike=k, nd=.35 if i in (11, 12) else 0, F=((7, 0), (-6, 0)), pitch=.26 - .24 * max(0, b))
def heron_up(i, n):
    w = [None, (.5, .5, .4), (1.2, .1, .9), (1.4, -.05, 1), (.6, -.1, 1), (-.4, 0, 1), (-.95, .2, .9), (-.3, .4, .5), (.7, .3, .6), (1.2, 0, 1)][i]; h = [-9, -11, -8, 2, 13, 24, 31, 34, 36, 38][i]; return heron(wing=w, neck=[.9, .8, .8, .7, .5, .3, .15, .05, 0, 0][i], pitch=[.1, .2, .5, .62, .6, .5, .4, .32, .26, .2][i], y=h, legs=None if i < 4 else [1.5, 1.3, 1.05, .85, .6, .42][i - 4], F=((5, 0), (-4, 0)))
def heron_fly(i, n): p = i / n; return heron(wing=(.95 * cs(p) + .16, .15 + .3 * max(0, -sn(p)), .7 + .3 * max(0, sn(p + .1)) + .15), neck=0, pitch=.1, y=38 - 6 * cs(p - .1), legs=.12 + .05 * sn(p), nd=.0)

# ---------------------------------------------------------------- cat
def cat(hd, look=0., tail=(), ear=0., paw=None, b=0.):
    B = Beast(mats={HAIR: (.98, .4), WRAP: (.2, .5)}); rp, md, ch = V3(-10, 11, 0), V3(-4, 24 + b * .4, 0), V3(5, 34 + b, 0)
    for z in (-3.4, 3.4):
        if z > 0 and paw is not None: k = V3(13, 26, 5); B.tube([ch + V3(1, -5, z), k, V3(*paw, 5)], [3.8, 2.9, 2.5], [3.4, 2.7, 2.4], HAIR)
        else: B.tube([ch + V3(1, -6, z), V3(9, 14, z), V3(9 + z * .3, 2, z)], [4.4, 3, 2.5], [3.6, 2.8, 2.4], HAIR); B.tube([V3(8 + z * .3, 2, z), V3(13 + z * .3, 1.8, z)], [2.5, 1.9], [2.6, 2.2], WRAP, n=5)
        B.tube([rp + V3(-1, 4, z), rp + V3(8, 3, z * 2), rp + V3(12, -4, z * 2)], [9, 9.4, 5], [5, 5, 4], HAIR); B.tube([V3(-7, 2.4, z * 2.2), V3(7, 2.2, z * 2.2)], [2.5, 2.2], [2.4, 2.4], HAIR, n=6)
    B.tube([rp + V3(-3, -3, 0), rp + V3(-2, 3, 0), md, ch, ch + V3(3, 7, 0)], [8, 11.5, 10.5, 9, 6.4], [7.5, 9, 8, 7, 5.6], HAIR, n=16, na=18); B.tube([ch + V3(8, -3, 0), ch + V3(9, 3, 0), ch + V3(7, 9, 0)], [2, 3, 2], [4, 4.6, 3.6], WRAP, n=7)
    c = V3(*hd[:2], 0) + V3(0, b, 0); a = hd[2]; k = look; P = lambda u, v, z=0: c + V3(math.cos(a) * u * (1 - .45 * k) - math.sin(a) * v, math.sin(a) * u + math.cos(a) * v, z + u * k)
    B.ball(P(0, 0), 8.4, HAIR); B.tube([P(4, -1.6), P(9.6, -2.6)], [4, 2.6], [4.4, 3], HAIR, n=6); B.tube([P(7.4, -4.2), P(10.4, -3.4)], [1.6, 1.4], [3.2, 2.2], WRAP, n=5); B.dot(P(11, -1.6, 1 + 3 * k), 1.1, 0., 12)
    for z in (-1, 1): q = P(-1.4 - z * 0 + 3.2 * k * z, 6., z * 4.6 * (1 - .4 * k)); d = unit(V3(.05 + .1 * z * k + ear * (z > 0) * -.6, 1, .0)); B.tube([q - d * 2.4, q + d * 3, q + d * 8.4], [3.2, 2.6, .3], [2.4, 1.8, .3], HAIR, n=7, na=10)
    for z in ((1,) if k < .4 else (-1, 1)): e = P(5.4 - (2.6 * k if z < 0 else 0), 1.2, z * (5.4 - 1.8 * k) + 3 * k); B.ink([e + V3(-1.7, .2, 1), e + V3(1.4, -.3, 1)], 1.9, 0., 14, .5); B.ink([e + V3(-.2, .7, 1.6), e + V3(-.2, -.8, 1.6)], .8, 1., 16, .3)
    for q in (-1, 0, 1): B.ink([P(9, -2.6, 4), P(15, -2.2 + q * 1.8, 6), P(20, -3 + q * 3.6, 7)], .55, 1., 14, .4)
    B.tube([V3(*q) for q in tail], np.interp(np.linspace(0, 1, len(tail)), [0, .8, 1], [3.4, 2.7, 1.5]), np.interp(np.linspace(0, 1, len(tail)), [0, .8, 1], [3.4, 2.7, 1.5]), HAIR, n=20, na=10); return B
def ctail(p, a=1.): return [(-17, 5, 0), (-28, 2 + 1.5 * a * sn(p), 2), (-39, -3 + 4 * a * sn(p - .12), 3), (-47 + 3 * a * sn(p - .3), -13 + 4 * a * sn(p - .25), 3), (-46 + 9 * a * sn(p - .4), -23 + 5 * a * cs(p - .4), 3)]
def cat_sit(i, n): p = i / n; return cat((14, 48, .02 + .03 * sn(p)), look=0., tail=ctail(p), ear=max(0, sn(p * 2 + .1)) ** 8, b=.5 * sn(p))
def cat_look(i, n): p = i / n; return cat((12, 48.5, .0), look=.95, tail=ctail(p, .5 + .5 * (i % 2 == 0) * 0), ear=max(0, sn(p + .3)) ** 10, b=.4 * sn(p))
def cat_wash(i, n): p = i / n; s = sn(p * 3); return cat((15, 44 + .8 * s, -.45 + .10 * s), tail=ctail(p, .5), paw=(21 + .8 * s, 38 + 2.6 * s), b=.4 * sn(p))

# ---------------------------------------------------------------- carp, seen from above through the water
def carp(i, n, kind=0, amp=1.):
    p = i / n; B = Beast(mats={HAIR: (.93, .5), WRAP: (.10, .4), COAT: (.95, .4)}, red=[SCARF], accent=[196, 66, 34.]); N = 13; u = np.linspace(0, 1, N); w = lambda q: (.6 + 6.5 * q ** 1.7) * amp * math.sin(PI2 * (p - q * .95)); C = [V3(34 - 70 * q, w(q), 0) for q in u]; wd = np.interp(u, [0, .06, .2, .42, .7, .9, 1], [2.4, 5.4, 9.2, 10, 6, 2.6, 1.8])
    T = np.gradient(np.array(C), axis=0); X = [unit(V3(-t[1], t[0], 0)) for t in T]; Z = [V3(0, 0, 1)] * N; pat = [[HAIR, WRAP, HAIR, HAIR, WRAP, HAIR], [WRAP, SCARF, WRAP, SCARF, SCARF, WRAP], [HAIR] * 6][kind]; cut = [0, 2, 4, 7, 9, 11, 12]
    for a, b, q in zip(cut, cut[1:], pat): loft(B.m, C[a:b + 1], X[a:b + 1], Z[a:b + 1], wd[a:b + 1], wd[a:b + 1] * .8, q, na=16, cap=True)
    at = lambda q, v: (lambda k, f: lerp(C[k], C[min(N - 1, k + 1)], f) + lerp(X[k], X[min(N - 1, k + 1)], f) * v)(min(N - 1, int(q * (N - 1))), q * (N - 1) - int(q * (N - 1)))
    for s in (-1, 1): fl = 1 + .25 * sn(p + .1 * s); [B.brush([at(.20, s * 7), at(.27 + q * .02, s * (13 + 3 * fl)), at(.36 + q * .035, s * (17 + 3.4 * fl - q * 3))], [1., 1.8, .8], .15, .8, 9) for q in range(3)]; B.brush([at(.62, s * 6), at(.70, s * 11), at(.76, s * 12)], [.8, 1.4, .6], .2, .85, 9); B.dot(at(.06, s * 4.6) + V3(0, 0, 9), 1.1, 1., 20); B.ink([at(.0, s * 2), at(-.0, s * 5) + V3(5, 2 * s, 0)], .7, 1., 12)
    e = C[-1]; d = unit(C[-1] - C[-2]); m_ = V3(-d[1], d[0], 0); sw = 5 * amp * math.sin(PI2 * (p - 1.1)); [B.brush([e - d * 2, e + d * 8 + m_ * (q * 3 + sw * .5), e + d * (20 - abs(q) * 1.2) + m_ * (q * 5.6 + sw)], [1.2, 1.9, .7], .05, .7, 9) for q in (-2, -1, 1, 2)]
    B.ink([at(.24, 0) + V3(0, 0, 9), at(.4, 0) + V3(0, 0, 9), at(.62, 0) + V3(0, 0, 9)], 1.6, 1., 20); [B.ink([at(.16, s * 6) + V3(0, 0, 8), at(.19, s * 2) + V3(0, 0, 9)], .8, 1. if pat[1] == WRAP else 0., 20) for s in (-1, 1)]; return B

# ---------------------------------------------------------------- a banner: a long cloth on a pole, twelve drawings of one wave
def banner(i, n, kind=0):
    p = i / n; B = Beast(mats={WRAP: (.30, .62), HAIR: (1.02, .3), SCARF: (.92, .5)}, red=[SCARF], accent=[214, 96, 128.] if kind == 0 else [30, 30, 34.]); W, H = 40., 150.; nr, nc = 26, 10; R = np.zeros((nr, nc, 3))
    for a in range(nr):
        for b in range(nc):
            u, v = b / (nc - 1), a / (nr - 1); q = u ** 1.2; ph = PI2 * (p - u * .72 - v * .55); R[a, b] = (3 + W * u * (1 - .10 * q) + 2 * math.sin(ph * 1. + 1), 158 - H * v - 6 * q * v + 3.4 * q * math.sin(ph), 9.5 * q * math.sin(ph + .6) + 4 * q * math.sin(2 * ph + v * 5))
    for a0, a1, pt in ((0, 4, SCARF), (3, 20, WRAP), (19, 23, SCARF), (22, 26, WRAP)): B.sheet3(R[a0:a1 + 1 if a1 < nr else nr], pt)
    M = lambda u, v: (lambda a, b: R[int(a), int(b)] * (1 - a % 1) + R[min(nr - 1, int(a) + 1), int(b)] * (a % 1))(v * (nr - 1), u * (nc - 1)) + V3(0, 0, 6)
    B.dot(M(.5, .36), 11.5, 1., 30); B.ink([M(.30, .315), M(.5, .33), M(.72, .315)], 1.6, 0., 34, .5)  # the house mark: a full moon with one line of cloud across it
    for k in range(9): v = .02 + .115 * k; B.ink([V3(0, 158 - H * v, 0), R[int(v * (nr - 1)), 0] + V3(2, 0, 1)], 1.5, 1., 9, .1)
    B.ink([V3(0, -4, 0), V3(.6, 80, 0), V3(0, 168, 0)], 3.6, 1., 6, .15); B.ink([V3(-3, 159, 1), V3(20, 161, 1), V3(44, 159, 1)], 2.4, 1., 6, .2); B.dot(V3(0, 169, 0), 3.); return B

A = {  # name: (drawing(i, n), frames, px per unit, box)
    'deergraze': (deer_graze, 12, 1.5, (-54, -4, 92, 112)), 'deerlook': (deer_look, 10, 1.5, (-54, -4, 92, 142)), 'deerstand': (deer_stand, 8, 1.5, (-54, -4, 92, 142)), 'deerrun': (deer_run, 12, 1.5, (-86, -8, 104, 150)),
    'foxtrot': (fox_trot, 12, 2.1, (-74, -4, 54, 72)), 'foxrun': (fox_run, 12, 2.1, (-84, -6, 66, 78)), 'foxsit': (fox_sit, 12, 2.3, (-54, -4, 42, 76)),
    'crowsit': (crow_sit, 12, 2.2, (-42, -4, 38, 48)), 'crowfly': (crow_fly, 10, 2.0, (-48, -28, 48, 104)), 'crowup': (crow_up, 8, 2.0, (-48, -10, 48, 112)),
    'heronwalk': (heron_stalk, 16, 1.6, (-46, -4, 66, 128)), 'heronfish': (heron_fish, 14, 1.6, (-46, -6, 90, 128)), 'heronup': (heron_up, 10, 1.4, (-84, -6, 80, 216)), 'heron': (heron_fly, 10, 1.4, (-96, -14, 74, 196)),
    'catsit': (cat_sit, 12, 2.4, (-58, -32, 40, 68)), 'catlook': (cat_look, 12, 2.4, (-58, -32, 40, 68)), 'catwash': (cat_wash, 12, 2.4, (-58, -32, 40, 68)),
    'carpa': (lambda i, n: carp(i, n, 0), 12, 1.5, (-62, -26, 42, 26)), 'carpb': (lambda i, n: carp(i, n, 1), 12, 1.5, (-62, -26, 42, 26)),
    'banner': (banner, 12, 1.5, (-6, -4, 56, 176)), 'bannerb': (lambda i, n: banner(i, n, 1), 12, 1.5, (-6, -4, 56, 176)),
}
def job(q):
    k, i = q; fn, n, sc, box = A[k]; b = fn(i, n); return k, i, paint(b, None, None, None, box, sc, seed=i // 2 % 3)
if __name__ == '__main__':
    ks = [k for k in A if not sys.argv[1:] or any(k.startswith(a) for a in sys.argv[1:])]; F = {k: [None] * A[k][1] for k in ks}
    with Pool(4) as p:
        for k, i, im in p.imap_unordered(job, [(k, i) for k in ks for i in range(A[k][1])], chunksize=2): F[k][i] = im
    for k in ks: pickle.dump(dict(s=A[k][2], box=A[k][3], f=[(im, {}) for im in F[k]]), open(f'{OUT}/{k}.pkl', 'wb'))
    import PIL.Image as I
    rows = []
    for k in ks:
        r = [on(im, (244, 238, 226)) for im in F[k]]; w = min(r[0].width, 1980 // len(r)); r = [q.resize((w, int(q.height * w / q.width))) for q in r]; s = I.new('RGB', (1990, r[0].height + 4), (244, 238, 226)); [s.paste(q, (j * w, 2)) for j, q in enumerate(r)]; rows.append(s)
    S = I.new('RGB', (1990, sum(r.height for r in rows)), 'white'); y = 0
    for r in rows: S.paste(r, (0, y)); y += r.height
    S.save(os.environ.get('KAZE_OUT', '/tmp') + '/beasts.png'); print(S.size)
