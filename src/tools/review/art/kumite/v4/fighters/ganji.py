# GANJI, once a bodyguard, now a doorman. A sand overcoat (its tails are simulated in the game) over an armoured vest, shirt and tie; heavy boots; a right arm of chrome and gunmetal.
import numpy as np
import cloth4 as C
from cloth4 import ramp, nrm
from paint4 import Paint, noise, words, drawn, hexc
from build import Piece, Sheet
MX, MN, AB = np.maximum, np.minimum, np.abs
SAND, SAND2, TRIM, RUST, OX, SHIRT, VEST, PLATE, TROU, LEATHER, STRAP, CHROME, GUN, BRASS, AMBER = '#b58850', '#8c6338', '#3b281c', '#7c3a24', '#7d1f29', '#e4ddcf', '#262932', '#4a515e', '#41434f', '#38291f', '#4a3021', '#ccd1d8', '#4b515c', '#c39a56', '#ffac3a'

# ---------------------------------------------------------------- helpers
def mesh(P, T): return C.Mesh(P, T, np.zeros((len(P), 4), int), np.tile([1., 0, 0, 0], (len(P), 1)))
class Arm:
    """the straight left arm as a cylinder: t 0 shoulder, 1 elbow, 2 wrist; a: 0 front, 90 outer side, 180 back, -90 inner side"""
    def __init__(s, R): s.A, s.E, s.H = R['SL'], R['EL'], R['HL']; s.d = nrm(s.H - s.A); s.z = np.array([0, 0, 1.]); s.x = np.array([-s.d[1], s.d[0], 0.])
    def dir(s, a): a = np.radians(np.asarray(a, float))[..., None]; return np.cos(a) * s.z + np.sin(a) * s.x
    def at(s, t, a, r): t = np.asarray(t, float)[..., None]; return np.where(t < 1, s.A + (s.E - s.A) * t, s.E + (s.H - s.E) * (t - 1)) + s.dir(a) * np.asarray(r, float)[..., None]
    def of(s, P): P = P * np.stack([np.sign(P[:, 0]) + (P[:, 0] == 0), P[:, 0] * 0 + 1, P[:, 0] * 0 + 1], 1); u = (P - s.E) @ s.d; t = np.where(u < 0, 1 + u / np.linalg.norm(s.E - s.A), 1 + u / np.linalg.norm(s.H - s.E)); q = P - s.E - u[:, None] * s.d; return t, np.degrees(np.arctan2(q @ s.x, q @ s.z)), np.linalg.norm(q, axis=1)
    def turn(s, prof, n=44, rad=None):
        """a turned part: prof (t, r) from the shoulder end to the hand end"""
        a = np.arange(n) / n * 360; return C.loft([s.at(np.full(n, t), a, np.full(n, r) * (1 if rad is None else rad(a))) for t, r in prof])
    def plate(s, rad, f, t0, t1, a0, a1, off=0., thick=.8, bev=.3, nt=40, na=40, edge=8, under=.7):
        """a plate over the form rad(t, a): the part of the window where f(t, a) < 0 (units), rounded edge"""
        t, a = np.meshgrid(np.linspace(t0, t1, nt), np.linspace(a0, a1, na), indexing='ij'); t, a = t.ravel(), a.ravel(); i = np.arange(nt * na).reshape(nt, na); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 4); m = mesh(s.at(t, a, rad(t, a) + (off(t, a) if callable(off) else off)), np.concatenate([q[:, [0, 1, 2]], q[:, [1, 3, 2]]])); n = m.N; m.T = m.T if (n * s.dir(a)).sum() > 0 else m.T[:, ::-1]
        m = C.cut(m, f(t, a), None); m = C.smoothedge(m, edge); return C.rim(m, thick, bev, under)
def rbox(x, y, w, h, r=1.5): qx, qy = AB(x) - w + r, AB(y) - h + r; return np.hypot(MX(qx, 0), MX(qy, 0)) + MN(MX(qx, qy), 0) - r # a rounded oblong, as a distance
def smin(a, b, k=5.): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def poly(x, y, pts):
    """distance to a closed outline, below 0 inside"""
    q = np.stack([x, y], 1); d = np.full(len(q), 1e9); ins = np.zeros(len(q), bool)
    for a, b in zip(np.asarray(pts, float), np.roll(np.asarray(pts, float), -1, 0)): e = b - a; w = q - a; h = np.clip(w @ e / (e @ e), 0, 1); d = MN(d, np.linalg.norm(w - h[:, None] * e, axis=1)); ins ^= ((a[1] > y) != (b[1] > y)) & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    return np.where(ins, -d, d)
class Front:
    """the front of a garment as a height field, to lay flat cut pieces on"""
    def __init__(s, m): from mathutils.bvhtree import BVHTree; s.t = BVHTree.FromPolygons(m.P.tolist(), m.T.tolist())
    def z(s, x, y): h = s.t.ray_cast((float(x), float(y), 60.), (0, 0, -1)); return np.nan if h[0] is None or h[0][2] < -3 else h[0][2]
    def lay(s, pts, sd, lift, thick=.8, bev=.35, step=.5, edge=4, soft=3.):
        from scipy.ndimage import gaussian_filter, distance_transform_edt
        p = np.asarray(pts, float); xs, ys = np.arange(p[:, 0].min() - 1, p[:, 0].max() + 1.01, step), np.arange(p[:, 1].min() - 1, p[:, 1].max() + 1.01, step); Z = np.array([[s.z(x * sd, y) for x in xs] for y in ys]); no = np.isnan(Z); i = distance_transform_edt(no, return_distances=False, return_indices=True); Z = gaussian_filter(Z[tuple(i)], soft); X_, Y_ = np.meshgrid(xs, ys); x, y = X_.ravel(), Y_.ravel(); n, k = len(ys), len(xs); i = np.arange(n * k).reshape(n, k); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 4); T = np.concatenate([q[:, [0, 1, 2]], q[:, [1, 3, 2]]]); m = mesh(np.stack([x * sd, y, Z.ravel() + lift(x, y)], 1), T if sd > 0 else T[:, ::-1]); m = C.cut(m, poly(x, y, pts), None); return C.rim(C.smoothedge(m, edge), thick, bev, .7)
def frame(n): n = nrm(n); x = nrm(np.cross([0, 1, 0], n)); return [x, np.cross(n, x), n]
def ringof(ms, y0, y1, n, grow=0.):
    """the outline round everything worn between two heights, evened: (n, 2) x z, from the front to its left"""
    from scipy.spatial import ConvexHull
    q = np.concatenate([m.P[(m.P[:, 1] > y0) & (m.P[:, 1] < y1) & (AB(m.P[:, 0]) < 26)] for m in ms])[:, [0, 2]]; h = q[ConvexHull(q).vertices]; h = np.r_[h, h[:1]]; p = np.concatenate([np.linspace(a, b, 60, endpoint=False) for a, b in zip(h, h[1:])]); c = np.array([0, (h[:, 1].min() + h[:, 1].max()) / 2]); d = p - c; an = np.arctan2(d[:, 0], d[:, 1]); o = np.argsort(an); th = np.arange(n) / n * 2 * np.pi; r = np.interp(np.where(th > np.pi, th - 2 * np.pi, th), an[o], np.linalg.norm(d, axis=1)[o], period=2 * np.pi)
    for _ in range(6): r = r * .5 + (np.roll(r, 1) + np.roll(r, -1)) * .25
    return c + np.stack([np.sin(th), np.cos(th)], 1) * (r + grow)[:, None]

# ---------------------------------------------------------------- materials
def wool(T, col=SAND, k=1.): p = Paint(T, col, .78); p.weave('twill', .42, .9 * k); return p
def leather(T, col=LEATHER, r=.46): p = Paint(T, col, r); p.grain(.55, 1.1); return p.vary(.14, 4)
def chrome(T, col=CHROME, r=.2): return Paint(T, col, r, 1.).vary(.05, 5).scratch(.35)
def gun(T, col=GUN, r=.36): return Paint(T, col, r, 1.).vary(.05, 5).scratch(.25)
def brass(T): return Paint(T, BRASS, .3, 1.).vary(.1, 3).wear('#f0dcb0', .6, .2).grime(.2)

def make(B):
    R = B.R; Ny = R['N'][1]; Py = R['P'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k)); A = Arm(R)
    def hole(P, t0): t, a, r = A.of(P); return smin((t - t0) * 31, r * np.sin(np.radians(a)) + 11.5) # < 0 on the trunk side of an armhole
    # ---- trousers: pressed, with room in them, caught over the boots
    t = C.cut(B.suit, lambda a: MX(MX((a['up'] - .42) * 50, np.where(a['lw'] > .3, (a['leg'] - 1.55) * 46, -9)), np.where(a['aw'] > .15, 9, -9)), B); t = C.smoothedge(t, 8); a = B.at(t); t.P = C.laplace(t, t.P, 12, pin=C.isedge(t)); t.P += t.N * .7; column(t, a, R)
    hold = MX(MX(ramp(.2, .34, a['up']), ramp(1.50, 1.54, a['leg'])), .25 * np.exp(-((a['leg'] - .1) / .12) ** 2)); t = C.drape(B, t, hold, frames=22, shrink=-.05, stiff=7); t.P = C.laplace(t, t.P, 2); B.rebind(t, 3); th = C.rim(t, .6, .3, 1.)
    def trousers(T):
        a = T.a; p = Paint(T, TROU, .74); p.weave('twill', .4, .9); on = a['lw'] > .5; leg, la = a['leg'], a['lega']; y = T.P[:, 1]
        k = np.where(on & (AB(la) < 60), la * .13, 9); m = np.exp(-(k / .3) ** 2) * ramp(.12, .3, leg); p.h += .3 * m; p.shade(.35 * m) # the crease
        d = np.where(on, (AB(la) - 92) * .13, 9); d = np.where(la > 0, d, 9); p.seam(d, .2, .22); p.stitch(d, y, .5, '#5c637a')
        q = rbox(la * .125, (leg - 1.0) * 46, 5.2, 8.6, 1.6); q = np.where(on & (AB(la) < 90), q, 9); m = p.raise_(q, .3, .25); p.lay(m, '#2b2f3d', .6); p.stitch(np.where(q < .5, q + .5, 9), la * .125 + y, 0, '#6a7088')
        for c in (.93, 1.07): p.groove(np.where(q < -.6, (leg - c) * 46, 9), .22, .25)
        fx = np.where(~on & (a['z'] > 0) & (a['up'] > -.06), a['x'] - .4, 9); p.seam(fx, .18, .2); po = np.where(a['z'] > 0, (AB(a['x']) - 12 + .55 * (y - Py - 4)), 9); po = np.where(AB(y - Py - 5) < 9, po, 9); p.seam(po, .2, .2); p.stitch(po + .5, y, 0, '#5c637a')
        return p.vary(.1, 8).grime(.22)
    add('trousers', th, trousers, tris=3400, density=.75)
    # ---- shirt, collar and tie
    s = C.shell(B, B.suit, lambda a: MX(MX(AB(a['x']) - 11, (.62 - a['up']) * 50), MX(a['y'] - Ny - 6.5 + .1 * a['z'], np.where((a['z'] < -2) & (a['y'] < Ny - 1), 9, -9))), .35, 0, even=10)
    def shirt(T): p = Paint(T, SHIRT, .7); p.weave('plain', .35, .6); x = T.P[:, 0]; p.seam(AB(x) - 1.6, .15, .15, .25); return p.vary(.05, 6)
    add('shirt', s, shirt, tris=220, density=.6)
    f = s.P[(AB(s.P[:, 0]) < 1.2) & (s.P[:, 2] > 0)]; o = np.argsort(f[:, 1]); zf = lambda y: np.interp(y, f[o, 1], f[o, 2])
    n0 = s.P[(s.P[:, 1] > Ny + 3)]; c0 = np.array([0, 0, (n0[:, 2].max() + n0[:, 2].min()) / 2]); rx, rz = n0[:, 0].max() + .5, (n0[:, 2].max() - n0[:, 2].min()) / 2 + .5
    ringc = []; q0 = 5
    for q in np.radians(np.linspace(q0, 360 - q0, 44)):
        fr = ramp(.25, .95, np.cos(q)); d = np.array([np.sin(q), 0, np.cos(q)]); top = 6.2 - 1.9 * fr; fall = 3.8 + 3.4 * ramp(.70, .985, np.cos(q)); prof = [(.0, 1.2, 0), (.1, top * .6, 0), (.25, top - .4, 0), (.6, top, 0), (1.0, top - .5, .1), (1.4 + .5 * fr, top - fall * .5, .5), (1.7 + 1.0 * fr, top - fall, 1), (1.5 + 1.0 * fr, top - fall - .1, 1), (1.1 + .4 * fr, top - fall * .55, .5)]; e = np.sign(np.sin(q)) * .30 * fr ** 2 # the points spread
        ringc.append([c0 + np.array([np.sin(q + e * g), 0, np.cos(q + e * g)]) * [rx + o, 0, rz + o] + [0, Ny + y - .6 * np.cos(q), 0] for o, y, g in prof])
    k = C.loft(ringc, closed=False, caps=False); k = C.mod(k, None, ('SUBSURF', dict(levels=1, render_levels=1))); neckish(B, k, Ny)
    def collar(T): p = Paint(T, SHIRT, .66); p.weave('plain', .35, .6); return p.vary(.04, 6)
    add('collar', k, collar, tris=460, two=True, density=1.2)
    ys = np.r_[np.linspace(Ny + 1.2, Ny - 22, 16)]; w = np.interp(ys, [Ny - 22, Ny - 2, Ny + 1.2], [2.35, 1.35, 1.1]); rg = [[[x * wi, y, zf(y) + .55 + h + 1.0 * ramp(Ny - 6, Ny + 1, y)] for x, h in ((-1, .1), (-.55, .42), (0, .5), (.55, .42), (1, .1), (.6, -.3), (-.6, -.3))] for y, wi in zip(ys, w)]
    kz = zf(Ny + 1) + 2.0; tie = C.join(C.loft(rg), C.loft([[[np.sin(a) * r, Ny + y, kz + np.cos(a) * r * .55] for a in np.arange(12) / 12 * 2 * np.pi] for y, r in ((-1.9, 1.15), (-1.6, 1.5), (0, 1.95), (1.4, 2.25), (2.1, 1.9))])); B.rebind(tie)
    def necktie(T): p = Paint(T, OX, .42); p.weave('twill', .5, 1.3); x, y = T.P[:, 0], T.P[:, 1]; q = ((x + y) / 4.6) % 1; p.lay(ramp(.1, .06, AB(q - .5)) * (y < Ny - 2.4), '#a3643c', .4); return p.vary(.1, 4)
    add('tie', tie, necktie, tris=240, density=1.5)
    # ---- the vest: a dark waistcoat with armour in segments
    vee = lambda up: 1.0 + 26 * MX(up - .76, 0)
    v = C.shell(B, B.suit, lambda a: MX(MX(MX(vee(a['up']) - AB(a['x']), AB(a['ang']) - 100), MX((a['up'] - 1.0) * 50, (.34 - a['up']) * 50)), np.where(a['aw'] > .3, 9, -9)), 1.0, .6, .25, even=20)
    def vest(T): a = T.a; p = Paint(T, VEST, .6); p.weave('carbon', .7, .8); e = AB(a['x']) - vee(a['up']); p.lay(ramp(1.3, 1.1, e), '#7a5433', .5); p.stitch(e - .95, a['y'], 0, '#b98a50'); p.seam(np.where(a['up'] < .76, a['x'], 9), .22, .25); return p.vary(.1, 5)
    add('vest', v, vest, tris=420, density=.8)
    X = lambda a: AB(a['x']); Y = lambda a: (a['up'] - .5) * 55; bad = lambda a: np.where((a['aw'] > .3) | (a['z'] < 0), 9, -9); vs = B.suit; pl = []
    pl.append(C.shell(B, vs, lambda a: MX(MX(MX(rbox(X(a) - 7.6, Y(a) - 10.6 - .10 * X(a), 6.9, 5.4, 1.6), vee(a['up']) + 1.7 - X(a)), .55 - X(a)), bad(a)), lambda a: 2.1 - .05 * (Y(a) - 10), 1.2, .45, even=40, edge=10))
    for i, (y, hh, w) in enumerate(((2.4, 2.35, 8.6), (-2.4, 2.35, 8.2), (-7.2, 2.35, 7.8))): pl.append(C.shell(B, vs, lambda a: MX(rbox(X(a), Y(a) - y - .16 * X(a), w, hh, 1.0), bad(a)), lambda a: 1.75 - .16 * (Y(a) - y - .16 * X(a)), 1.1, .4, even=40, edge=8))
    pl.append(C.shell(B, vs, lambda a: MX(rbox(X(a) - 12.6, Y(a) + 2.2 - .16 * X(a), 3.3, 7.2, 1.3), bad(a)), 1.6, .9, .4, even=40, edge=8)); pl = C.join(*pl)
    def armour(T):
        a = T.a; p = Paint(T, PLATE, .36, .25); x, y = X(a), Y(a); p.grain(.4, .5); d = rbox(x - 7.6, y - 10.6 - .10 * x, 6.9, 5.4, 1.6); p.groove(np.where(d < -.4, d + 1.3, 9), .18, .22); lamp = rbox(a['x'] - 9.6, y - 13.4, 1.5, .34, .3); p.lay(ramp(.55, .35, lamp), '#15161a', .3, h=-.1); p.lay(ramp(.1, -.05, lamp), AMBER, .3, glow=1)
        return p.vary(.08, 5).wear('#a9b0bd', .6, .3, .7).scratch(.4).grime(.15)
    add('plates', pl, armour, 'metal', tris=1400, density=1.4)
    # ---- the overcoat, shoulders to belt; left sleeve whole, right sleeve cut away at the shoulder
    front = lambda a: 8.4 - 1.2 * ramp(.8, 1.0, a['up'])
    def cf(a): return MX(MX(np.where((a['z'] > 0) & (a['aw'] < .5), front(a) - X(a), -9), np.where(a['aw'] < .5, (.312 - a['up']) * 50, -9)), MX(np.where(a['side'] < 0, hole(a['P'], .06), (a['arm'] - 1.80) * 29), a['y'] - Ny - 2.2 + .25 * a['z']))
    j = C.cut(B.suit, cf, B); j = C.smoothedge(j, 12); a = B.at(j); j.P = C.laplace(j, j.P, 36, pin=C.isedge(j)); arm = a['arm']
    pad = np.exp(-((arm - .05) / .28) ** 2) * (a['aw'] > .02) * ramp(-.1, .5, j.N[:, 1]); j.P += j.N * (1.7 + 1.5 * pad + 1.0 * ramp(.5, 1.0, arm) - .9 * ramp(.5, .38, a['up']) * (a['aw'] < .5))[:, None]
    e = C.isedge(j); hold = MX(MX(ramp(.9, .97, a['up']) * (a['aw'] < .6), e * 1.), MX(ramp(1.66, 1.76, arm), .6 * pad)); hold = MX(MX(hold, ramp(.42, .37, a['up']) * (a['aw'] < .5) * .9), (a['z'] > 0) * (a['aw'] < .5) * ramp(4., 1., X(a) - front(a))); hold = MX(hold, (a['side'] < 0) * ramp(-3, -.5, hole(a['P'], .06)))
    j = C.drape(B, j, hold, frames=28, shrink=-.085, stiff=8); j.P = C.laplace(j, j.P, 2); C.outside(j, v, .5); C.outside(j, t, .5); B.rebind(j, 4); jh = C.rim(j, .8, .35, 1.3)
    def coat(T):
        a = T.a; p = wool(T); arm, aa, up, ang, y = a['arm'], a['arma'], a['up'], a['ang'], a['y']; on = a['aw'] > .5
        e = np.where(on | (a['z'] < 0), 9, X(a) - front(a)); p.stitch(np.where(e < 3, e - 1.2, 9), y, 0, '#e0b880')
        ar = np.where(a['side'] < 0, -hole(a['P'], .06), 9); p.lay(ramp(1.5, 1.35, ar), TRIM, .5); p.stitch(ar - 1.2, aa * .2, 0, '#c99a58') # the bound edge of the cut sleeve
        s = np.where(on & (aa > 60), (AB(aa - 150)) * .16, 9); p.seam(s, .22, .25); p.stitch(s, arm * 29, .5, '#d8ae74')
        c = np.where(on, (arm - 1.52) * 29, -9); p.lay(ramp(-.1, .1, c), SAND2, .75, h=.2); p.stitch(np.where(on, c - .6, 9), aa * .16, 0, '#e0b880')
        el = np.where(on, rbox((np.where(aa < 0, aa + 360, aa) - 170) * .14, (arm - 1.0) * 29, 5.4, 7.5, 3), 9); m = p.raise_(el, .3, .25); p.lay(m, STRAP, .55); p.stitch(np.where(el < .6, el + .55, 9), aa * .14 + arm * 29, 0, '#d8ae74')
        b = np.where(~on & (a['z'] < 0), a['x'], 9); p.seam(b, .22, .25); p.stitch(b, y, .55, '#d8ae74')
        for sd in (1, -1): d = np.where(~on & (a['z'] < 0), a['x'] - sd * (9.5 + .08 * (y - Ny + 20)), 9); p.seam(d, .2, .2); p.stitch(d, y, .5, '#d8ae74')
        return p.vary(.1, 9).wear('#d9b27c', .12).grime(.05)
    add('coat', jh, coat, tris=4000, two=True, density=1.1)
    l = max((l for l in C.loops(j) if j.P[l, 0].mean() < -14), key=len); q = j.P[l]
    for _ in range(12): q = q * .5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * .25
    q = np.r_[q, q[:1]]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; q = np.stack([np.interp(np.linspace(0, per[-1], 45), per, q[:, i]) for i in range(3)], 1); bd = B.rebind(C.tube(q, .95, 8, caps=False)); add('binding', bd, lambda T: leather(T, TRIM).wear('#8a6242', .4), 'leather', tris=400)
    js = j.copy(); js.P = C.laplace(j, j.P, 14, pin=C.isedge(j))
    y0, y1 = Py + 18.2, Py + 24.9 # the belt
    # storm yoke, wide lapels, collar, epaulettes
    def yf(a): back = a['z'] < 0; edge = np.where(back, Ny - 17.5 + 5.5 * ramp(0, 15, X(a)) - a['y'], Ny - 13 - .12 * X(a) - a['y']); return MX(MX(edge, np.where(back, -9, front(a) + 3.2 - X(a))), MX(np.where(a['side'] < 0, hole(a['P'], -.01), hole(a['P'], .24)), a['y'] - Ny - 1.0 + .25 * a['z']))
    yk = C.shell(B, js, yf, .55, .7, .3, even=10, soft=3, edge=12)
    def yoke(T):
        a = T.a; p = wool(T, SAND2); back = a['z'] < 0; ed = np.where(back, a['y'] - (Ny - 17.5 + 5.5 * ramp(0, 15, X(a))), a['y'] - (Ny - 13 - .12 * X(a))); p.stitch(np.where(ed < 2.5, ed - .9, 9), a['x'], 0, '#e0b880'); p.stitch(np.where(ed < 2.5, ed - 1.6, 9), a['x'], 0, '#e0b880')
        def crest(d, k): d.polygon([(x * k, y * k) for x, y in ((128, 12), (232, 48), (222, 160), (128, 246), (34, 160), (24, 48))], outline=255, width=12 * k); d.ellipse([92 * k, 66 * k, 164 * k, 138 * k], fill=255); d.polygon([(x * k, y * k) for x, y in ((112, 120), (144, 120), (158, 192), (98, 192))], fill=255)
        p.print_(drawn(256, 256, crest), [0, Ny - 8.6, -9], [-1, 0, 0], [0, 1, 0], 9.5, '#f0d9ae', 12, .6, h=.05); return p.vary(.1, 9).wear('#d9b27c', .15)
    add('yoke', yk, yoke, tris=950, density=1.2)
    fj = Front(js); LP = [(7.8, y1 + .3), (9.6, y1 + 3), (12.6, Ny - 19), (15.8, Ny - 12.6), (18.2, Ny - 8.2), (13.2, Ny - 6.6), (9.6, Ny - 2.2), (6.6, Ny - 2.6), (7.6, Ny - 10), (7.7, Ny - 20)]
    lp = C.join(*[fj.lay(LP, sd, lambda x, y: .9 + .9 * ramp(8, 16, x) - 1.0 * ramp(9, 7.3, x)) for sd in (1, -1)]); B.rebind(lp, 3)
    def lapel(T): x, y = X(T.a), T.a['y']; p = wool(T, SAND2); e = -poly(x, y, LP); p.stitch(np.where((e < 2) & (x > 9), e - .8, 9), x + y, 0, '#e8c48c'); return p.vary(.09, 8).wear('#e0bb86', .3)
    add('lapel', lp, lapel, tris=700, density=1.3)
    rr = []
    for q in np.radians(np.linspace(40, 320, 40)):
        bk = ramp(-.2, .9, -np.cos(q)); fr = 1 - bk; d = np.array([np.sin(q), 0, np.cos(q)]); r = np.array([rx + 2.2, 0, rz + 2.2]); b = Ny - 1.5 + 1.6 * bk - 3.0 * fr; tp = 5.0 + 3.2 * bk; fl = 7.2 + .8 * fr; rr.append([c0 + d * (r + [o, 0, o]) + [0, b + y, 0] for o, y in ((.0, .0), (.1, tp * .5), (.5, tp - .5), (1.1, tp), (1.8, tp - .5), (2.8, tp - fl * .45), (4.2 + 1.2 * fr, tp - fl), (4.0 + 1.2 * fr, tp - fl - .3), (2.6, tp - fl * .6))])
    rr = np.array(rr)
    for i, j_ in np.ndindex(rr.shape[:2]): # in front it lies on the chest
        x, y, z = rr[i, j_]; q = fj.z(x, y); w = ramp(-1, 5, z) * ramp(Ny + 3, Ny, y); rr[i, j_, 2] = z if np.isnan(q) else z + (q + (.5, .8, 1., 1.6, 2.2, 2.6, 2.9, 2.3, 2.1)[j_] - z) * w
    k = C.loft(rr, closed=False, caps=False); k = C.mod(k, None, ('SUBSURF', dict(levels=1, render_levels=1))); neckish(B, k, Ny - 3)
    def bigcollar(T): p = wool(T, SAND2); return p.vary(.09, 8).wear('#e0bb86', .35)
    add('coatcollar', k, bigcollar, tris=520, two=True, density=1.2)
    ep = C.shell(B, js, lambda a: MX(rbox(X(a) - 18.2, a['z'] - 1.0, 5.6, 2.5, 1.2), np.where(js.N[:, 1] < .2, 9, -9)), 1.5, .7, .3, even=8, soft=3); 
    def epaul(T): p = wool(T, SAND2); d = rbox(X(T.a) - 18.2, T.a['z'] - 1.0, 5.6, 2.5, 1.2); p.stitch(d + .5, X(T.a) + T.a['z'], 0, '#e8c48c'); return p.vary(.08, 6).wear('#e0bb86', .3)
    add('epaulette', ep, epaul, tris=260, density=1.3)
    bt = []
    for sd in (1, -1): i = np.argmin(np.linalg.norm((ep.P - [sd * 14.6, Ny + 3, 1.0]) * [1, .2, 1], axis=1)); bt.append(C.tube([ep.P[i] + [0, -.4, 0], ep.P[i] + [0, .35, 0], ep.P[i] + [0, .5, 0]], [.85, .85, .5], 10))
    bt = B.rebind(C.join(*bt)); add('buttons', bt, brass, 'metal', tris=200, keep=True)
    # cuff strap with its buckle
    cs = C.shell(B, j, lambda a: MX(AB(a['arm'] - 1.63) * 29 - 1.35, np.where((a['side'] < 0) | (a['aw'] < .5), 9, -9)), .7, .7, .3, even=30, soft=3)
    def strap(T): p = leather(T, STRAP); return p.wear('#a97c50', .5).grime(.1)
    add('cuffstrap', cs, strap, 'leather', tris=260)
    rs = A.of(cs.P); k = AB(rs[1] - 60) < 14; n = A.dir(60.); at = A.at(1.63, 60., rs[2][k].max() + .1); bx = [np.cross(-A.d, n), -A.d, n]; bk = frames(at, bx, 4.0, 4.2, .75); B.rigid(bk, 'twL'); add('cuffbuckle', bk, brass, 'metal', tris=200)
    # ---- belt, buckle, pouches: all above the line where the tails begin
    o = ringof([j, v, t], y0 + 1, y1 - 1, 72, .35); ym = (y0 + y1) / 2; hh = (y1 - y0) / 2; belt = C.loft([np.stack([c[:, 0], np.full(72, ym + yy * hh), c[:, 1]], 1) for g, yy in ((-1.2, -.92), (.5, -1), (.95, -.9), (1.15, -.6), (1.2, 0), (1.15, .6), (.95, .9), (.5, 1), (-1.2, .92)) for c in [o + nrm(o - o.mean(0)) * g]], caps=False); B.rebind(belt, 3)
    def beltp(T): p = leather(T, STRAP, .42); y = T.P[:, 1] - ym; p.stitch(AB(y) - 2.75, T.a['ang'] * .28, 0, '#d8ae74', 1.0, .13); p.groove(AB(y) - 2.2, .14, .14); return p.wear('#b98a58', .55).grime(.1)
    add('belt', belt, beltp, 'leather', tris=640, keep=False, density=1.2)
    bz = belt.P[AB(belt.P[:, 0]) < 3][:, 2].max(); ax = np.eye(3); c = np.array([0, ym, bz]); bk = C.join(frames(c + [0, 0, .5], ax, 10.4, 8.0, 1.3, 1.5), C.box([6.6, 4.4, .9], c + [0, 0, .55], bev=.35), C.box([1.2, 6.6, 1.0], c + [2.0, 0, 1.0], bev=.3), C.tube([c + [-1.4, 0, .9], c + [-1.4, 0, 1.25], c + [-1.4, 0, 1.4]], [1.25, 1.25, .9], 14)); B.rebind(bk); B.rigid(bk, 'B')
    def bucklep(T): p = gun(T, '#aeb4bd', .28); q = T.P - c; r = np.hypot(q[:, 0] + 1.4, q[:, 1]); p.lay(rbox(q[:, 0], q[:, 1], 3.6, 2.5, .3) < 0, '#2c3038', .4); p.lay((r < 1.3) & (q[:, 2] > .8), BRASS, .25); return p.wear('#f1f3f6', .25, .18)
    add('buckle', bk, bucklep, 'metal', tris=420, density=2)
    lay = []; bo = ringof([belt], y0, y1, 360)
    for ang, w, h, d in ((58, 6.6, 8.6, 3.4), (92, 7.4, 9.6, 3.8), (132, 6.2, 8.2, 3.2), (-60, 6.6, 8.6, 3.4), (-98, 7.4, 9.6, 3.8), (-136, 6.2, 8.2, 3.2)):
        p = bo[int(ang) % 360]; n = bo[(int(ang) + 2) % 360] - bo[(int(ang) - 2) % 360]; n = nrm(np.array([-n[1], 0, n[0]])); n = n if n @ [p[0], 0, p[1]] > 0 else -n; F = frame(n); F[0] = np.cross([0, 1, 0], n); F[1] = np.array([0, 1., 0]); at = np.array([p[0], y0 + 1.0 + h / 2, p[1]]) + n * (d / 2 - .4); bd = C.box([w, h, d], at, F, .9, 3); q = (bd.P - at); u = ramp(h / 2, -h / 2, q @ F[1]); bd.P -= np.outer((q @ F[0]) * .16 * u, F[0]); fl = C.box([w + .7, h * .46, d + .7], at + F[1] * h * .3, F, .7, 3); lay += [bd, fl, C.box([1.7, h * .5, .55], at + n * (d / 2 + .45) + F[1] * h * .12, F, .22), C.box([2.3, 1.2, .5], at + n * (d / 2 + .75) - F[1] * h * .06, F, .22)]
    pz = B.rebind(C.join(*lay)); pz.K[:] = 0; pz.K[:, 0] = B.bone['B']; pz.W[:] = [1, 0, 0, 0]
    def pouch(T): p = leather(T, '#5a3c28', .5); return p.wear('#a9794a', .5).grime(.12)
    add('pouches', pz, pouch, 'leather', tris=1050, density=1.1)
    # ---- boots
    boots(B, R, add)
    metalarm(B, A, add); hands(B, R, H)
    return dict(pieces=P0, hands=H, sheets=[Sheet('skirt', 70, 90, tail, .5), Sheet('skirtIn', 24, 24, lining)])

def column(m, a, R):
    """trouser legs as a tailor sees them: straight falls of cloth from the thigh, not the leg's own outline; a pressed edge front and back, folds stacked over the boot and behind the knee"""
    k = (a['lw'] > .3) & (a['leg'] > .15); leg, y, sd = a['leg'], m.P[:, 1], a['side']; ys = np.linspace(R['AL'][1] + 22, R['QL'][1] - 6, 26); zc = np.array([(lambda z: (z.max() + z.min()) / 2)(m.P[k & (AB(y - q) < 2), 2]) for q in ys]); zc = np.interp(y, ys, np.convolve(np.r_[[zc[0]] * 3, zc, [zc[-1]] * 3], np.ones(7) / 7, 'valid')); x, z = m.P[:, 0] * sd - R['QL'][0], m.P[:, 2] - zc; r = np.hypot(x, z); an = np.arctan2(x, z)
    want = np.interp(leg, [.3, .55, .8, 1.0, 1.3, 1.55], [11.2, 11.2, 10.5, 10.1, 10.0, 9.4]); want = want + .55 * np.exp(-(an / .16) ** 2) + .5 * np.exp(-((AB(an) - np.pi) / .16) ** 2); w = np.sin(y * 1.75 + 1.5 * np.cos(an + sd * .6) + .9 * np.sin(2 * an + sd)); w = np.sign(w) * AB(w) ** .7; amp = .85 * ramp(1.14, 1.4, leg) + .6 * np.exp(-((leg - 1.05) / .1) ** 2) * ramp(.3, -.6, np.cos(an))
    n = np.log(np.exp((r - want) * 1.6) + 1) / 1.6 + want; n = r + (n + w * amp - r) * ramp(.22, .5, leg) * k; m.P[:, 0] = (R['QL'][0] + x / r * n) * sd; m.P[:, 2] = zc + z / r * n
def neckish(B, k, y): u = np.clip((k.P[:, 1] - y) / 14, 0, .35); k.K = np.zeros((len(u), 4), int); k.K[:, 0] = B.bone['C']; k.K[:, 1] = B.bone['N']; k.W = np.stack([1 - u, u, 0 * u, 0 * u], 1); return k
def frames(at, ax, w, h, d, bar=.8): ax = np.asarray(ax, float); return C.join(*[C.box(s, np.asarray(at) + ax[0] * x + ax[1] * y, ax, min(.3, bar * .35)) for s, x, y in (([w, bar, d], 0, (h - bar) / 2), ([w, bar, d], 0, -(h - bar) / 2), ([bar, h, d], (w - bar) / 2, 0), ([bar, h, d], -(w - bar) / 2, 0))]) # an open buckle

def boots(B, R, add):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    from scipy.spatial import ConvexHull
    l = C.last(B, .75, shaft=1.40); ank = R['AL'][1]; x0 = R['AL'][0]; tree = BVHTree.FromPolygons(l.P.tolist(), l.T.tolist()); z1 = l.P[:, 2].max()
    b = C.shell(B, l, lambda a: (1.45 - a['leg']) * 45, .1, .9, .4, even=4)
    def lace(s, dx, up=0.): # a place on the front of the boot: s up the shaft (< 0) or round the instep (0..1)
        f = np.radians(72 * MX(s, 0)); d = np.array([0, np.sin(f), np.cos(f)]); o = np.array([x0 + dx, 13.5 + MX(-s, 0) * 15, 1.5 + 4.0 * MX(s, 0)]) + d * 30; h = tree.ray_cast(Vector(o), Vector(-d)); return np.array(h[0]) + np.array(h[1]) * up
    def boot(T):
        a = T.a; y, z = T.P[:, 1], T.P[:, 2]; x = T.P[:, 0] - x0; p = leather(T, '#35261e', .44); la = a['lega']; fr = (z > 1) & (AB(x) < 6)
        e = np.where(fr & (z < z1 - 8.5), AB(x) - 1.7, 9); m = p.raise_(np.where((AB(x) > 1.7) & (AB(x) < 4.4) & fr & (z < z1 - 8.5), -1, 9), .22, .2); p.lay(m, '#4b372a', .42); p.groove(e, .2, .3); p.stitch(np.where(fr & (z < z1 - 8.5), AB(x) - 4.0, 9), y + z, 0, '#a87c4c')
        q = np.where(y < 15, z + 3.2 - .25 * y, 9); p.seam(q, .2, .25); p.stitch(q - .5, y, 0, '#a87c4c'); p.piping((a['leg'] - 1.50) * 45, .5, '#241a15', 0, .2)
        return p.wear('#8a674a', .55).grime(.45)
    add('boot', b, boot, 'leather', tris=900, mirror=True)
    tc = C.shell(B, l, lambda a: MX(z1 - 7.4 + .16 * a['y'] - a['z'], 1.6 - a['y']), .5, .8, .35, even=20, edge=10)
    def cap(T): p = gun(T, '#9aa1ac', .3); d = T.P[:, 2] - (z1 - 7.4 + .16 * T.P[:, 1]); p.groove(d - 1.3, .18, .22); return p.wear('#e6eaf0', .7, .2).grime(.45)
    add('toecap', tc, cap, 'metal', tris=230, mirror=True)
    st = C.shell(B, l, lambda a: MN(AB(a['y'] - 24.5) - 1.35, MX(AB(a['y'] - 11.4 - .30 * a['z']) - 1.35, a['z'] - 9.5)), .75, .7, .3, even=10, edge=8)
    def strap(T): p = leather(T, STRAP, .46); return p.wear('#b98a58', .6).grime(.2)
    add('bootstrap', st, strap, 'leather', tris=400, mirror=True)
    bk = []
    for y in (24.5, 11.4): i = np.argmin(AB(st.P[:, 1] - y) + AB(st.P[:, 2] - 1.5) - 3 * (st.P[:, 0] - x0)); n = nrm(np.array([1., 0, .25])); bk.append(frames(st.P[i] + n * .1, frame(n), 3.4, 4.0, .7, .7))
    bk = C.join(*bk); B.rebind(bk); add('bootbuckle', bk, brass, 'metal', tris=130, mirror=True)
    ro = np.linspace(-.72, .78, 7); lc = []
    for i in range(6):
        for s in (1, -1): lc.append(C.tube([lace(ro[i] + (ro[i + 1] - ro[i]) * u, s * 2.3 * (1 - 2 * u), .28 + (.3 if s > 0 else .05) * np.sin(u * np.pi)) for u in np.linspace(0, 1, 5)], .3, 5))
    for q in ro:
        for s in (1, -1): e = lace(q, s * 2.5); n = nrm(lace(q, s * 2.5, 1.) - e); lc.append(C.tube([e - n * .2, e + n * .5, e + n * .6], [.62, .62, .35], 6))
    lc = C.join(*lc); lc.K, lc.W = B.skin(lc.P)
    def laces(T): return Paint(T, '#c9a873', .7).vary(.1, 2).grime(.3)
    add('laces', lc, laces, tris=500, mirror=True, density=.8)
    o = l.P[l.P[:, 1] < 2.4]; hu = o[ConvexHull(o[:, [0, 2]]).vertices][:, [0, 2]]; hu = np.r_[hu, hu[:1]]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(hu, axis=0), axis=1))]; n = 64; u = np.arange(n) / n * per[-1]; out = np.stack([np.interp(u, per, hu[:, i]) for i in (0, 1)], 1); c0 = out.mean(0)
    for _ in range(3): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    lug = (np.arange(n) % 4 < 2) * 1.; ring = []; nn = nrm(np.stack([np.roll(out, -1, 0)[:, 1] - np.roll(out, 1, 0)[:, 1], np.roll(out, 1, 0)[:, 0] - np.roll(out, -1, 0)[:, 0]], 1)); nn *= np.sign((nn * (out - c0)).sum()); lift = .8 * ramp(8, 16, out[:, 1]) ** 1.5
    for g, y, k in ((.0, -.3, 0), (1.0, -.25, .55), (1.3, .3, .55), (1.25, 1.3, .5), (.8, 1.45, 0), (.9, 1.7, 0), (1.25, 1.9, 0), (1.3, 2.9, 0), (1.0, 3.3, 0), (.2, 3.4, 0)): q = out + nn * (g - k * (1 - lug) * 1.6)[:, None]; ring.append(np.stack([q[:, 0], y + lift + .3, q[:, 1]], 1))
    so = C.loft(ring); so.K, so.W = B.skin(so.P)
    def sole(T): y = T.P[:, 1] - .3 - .8 * ramp(8, 16, T.P[:, 2]) ** 1.5; p = Paint(T, '#23211f', .82); p.lay(ramp(1.6, 1.75, y), '#8b6a48', .6); p.stitch(np.where(y > 2.9, y - 3.1, 9), T.P[:, 2] + T.P[:, 0], 0, '#d8ae74'); return p.vary(.08, 4).grime(.45)
    add('sole', so, sole, 'leather', tris=660, mirror=True, density=.6)

def metalarm(B, A, add):
    ax = [0, .15, .35, .6, .85, 1., 1.15, 1.32, 1.55, 1.8, 2.]; ar = [10.4, 10.8, 10.2, 8.6, 7.4, 6.7, 8.0, 8.6, 7.4, 5.4, 4.8]
    rad = lambda t, a: np.interp(t, ax, ar) * (1 + .07 * np.sin(np.radians(a)) * ramp(.7, .2, t) + .05 * np.cos(np.radians(2 * a)) * ramp(1., 1.3, t)); bn = B.bone
    def put(name, m, paint, bones, tris, mat='metal', **k):
        if isinstance(bones, str): B.rigid(m, bones)
        elif bones is None: B.rebind(m, 0)
        add(name, C.mirror(m, B), paint, mat, tris=tris, **k)
    U = lambda a, c: (a - c) * .16 # degrees to units, near enough
    # core: ribbed sleeve under the plates
    co = A.turn([(.02, 6), (.03, 8.6), (.10, 9.0), (.3, 8.2), (.55, 7.2), (.75, 6.2), (.9, 5.6), (1.0, 5.4), (1.1, 5.8), (1.25, 7.0), (1.45, 6.6), (1.7, 5.1), (1.92, 4.4), (2.03, 4.1), (2.07, 3.2)], 28); co = C.mod(co, None, ('SUBSURF', dict(levels=1, render_levels=1)))
    def core(T): t, a, r = A.of(T.P); p = Paint(T, '#2b2f38', .5, .5); q = AB((t * 29 / 1.5) % 1 - .5) * 1.5; p.groove(q, .34, .4); return p.vary(.1, 4)
    put('armcore', co, core, None, 460, density=.35)
    # shoulder ring with its light
    rg = A.turn([(.07, 8), (.07, 10.9), (.085, 11.4), (.125, 11.5), (.135, 11.05), (.165, 11.05), (.175, 11.5), (.215, 11.4), (.23, 10.9), (.23, 8.5)], 48)
    def ring(T): t, a, r = A.of(T.P); p = gun(T, '#8d949f', .3); g = AB(t - .15) * 31; p.lay(ramp(.6, .5, g) * (r > 10.5), AMBER, .3, 0, glow=1); p.groove(np.where(r > 10.5, ((a / 15) % 1 - .5) * 2.9, 9) + 9 * (g < .8), .2, .3); return p
    put('armring', rg, ring, 'shL', 580, density=1.3)
    # upper arm: cap in two layers, biceps and triceps plates
    P = A.plate
    c1 = P(rad, lambda t, a: rbox(U(a, 88), (t - .44) * 31, 13.4 + 2.4 * ramp(.6, .25, t), 6.0 + .02 * AB(a - 88), 3.0), .2, .78, -40, 216, lambda t, a: 1.1 - .5 * ramp(.3, .62, t), 1.0, .4, 40, 60)
    c2 = P(rad, lambda t, a: rbox(U(a, 88), (t - .60) * 31 - .02 * AB(a - 88), 11.4, 5.0, 2.0), .34, .86, -20, 196, .35, .9, .35, 36, 50)
    def cap(T): t, a, r = A.of(T.P); p = chrome(T); y = (t - .44) * 31; p.groove(y + 1.8, .22, .35); p.groove(np.where(y > -1.8, AB(U(a, 88)) - 6.2, 9), .2, .35); k = np.hypot(AB(U(a, 88)) - 9.2, y + 3.6); p.lay(ramp(.75, .65, k), '#2c3038', .4, h=-.2); return p.wear('#ffffff', .5, .12).grime(.1)
    def dark(T): return gun(T).wear('#b9c0ca', .8, .22).grime(.1)
    put('armcap', c1, cap, 'uaL', 500, density=1.5); put('armcap2', c2, dark, 'uaL', 280)
    bi = P(rad, lambda t, a: rbox(U(a, -8), (t - .74) * 31, 4.6, 5.2, 1.8), .5, .98, -60, 50, .55, .9, .4, 30, 30); tr = P(rad, lambda t, a: rbox(U(a, 186), (t - .74) * 31, 4.8, 5.2, 1.8), .5, .98, 130, 240, .55, .9, .4, 30, 30); bt = C.join(bi, tr)
    def bic(T): t, a, r = A.of(T.P); p = chrome(T); p.groove((t - .84) * 31, .2, .3); return p.wear('#ffffff', .5, .12).grime(.1)
    put('armplates', bt, bic, 'uaL', 420, density=1.2)
    # elbow: ball, two discs with a light
    el = [A.turn([(.86, 4), (.89, 5.6), (.95, 6.5), (1.0, 6.7), (1.05, 6.5), (1.11, 5.6), (1.14, 4)], 28)]
    for sd in (1, -1): X = A.x * sd; c = A.E; el.append(C.loft([[c + X * h + (np.cos(q) * A.z + np.sin(q) * A.d) * r for q in np.arange(32) / 32 * 2 * np.pi] for h, r in ((4.5, 5.0), (7.2, 5.0), (7.7, 4.7), (7.75, 3.9), (7.35, 3.8), (7.35, 3.1), (7.8, 3.0), (8.1, 2.6), (8.1, 1.2), (7.8, 1.0))]))
    el = C.join(*el)
    def elbow(T): q = T.P * [-1, 1, 1] - A.E; r = np.hypot(q @ A.z, q @ A.d); h = AB(q @ A.x); p = gun(T, '#969da8', .28); p.lay((AB(r - 3.45) < .42) & (h > 7), AMBER, .3, 0, glow=1); p.lay((r < 1.0) & (h > 7), '#22252c', .4); return p
    put('elbow', el, elbow, 'elL', 580, density=1.3)
    # forearm: two long shells with a slot between them, a guard on top
    f1 = P(rad, lambda t, a: MX(rbox(U(a, 100), (t - 1.46) * 29, 10.8 - 3.0 * ramp(1.3, 1.8, t), 9.8, 2.6), -9), 1.08, 1.84, 0, 200, .35, 1.0, .4, 46, 44); f2 = P(rad, lambda t, a: rbox(U(a, -80), (t - 1.48) * 29, 9.4 - 3.0 * ramp(1.3, 1.8, t), 8.8, 2.4), 1.10, 1.84, -190, 30, .1, .9, .4, 44, 40)
    f3 = P(rad, lambda t, a: rbox(U(a, 100), (t - 1.40) * 29, 4.6 - 2.0 * ramp(1.2, 1.65, t), 6.6, 1.4), 1.1, 1.7, 50, 150, 1.45, 1.1, .45, 36, 26)
    def fore(T): t, a, r = A.of(T.P); p = chrome(T); y = (t - 1.46) * 29; a = np.where(a < -100, a + 360, a); p.groove(y - 5.6, .22, .35); p.groove(np.where(y < 5.6, AB(U(a, 100)) - 7.0, 9), .2, .3); p.print_(words('G-04', 120), A.at(1.72, 78., 7.) * [-1, 1, 1], A.d * [-1, 1, 1], nrm(A.dir(168.) * [-1, 1, 1]), 4.4, '#2c3038', 4, .4); return p.wear('#ffffff', .5, .12).grime(.1)
    def under(T): t, a, r = A.of(T.P); p = gun(T); p.groove((t - 1.62) * 29, .2, .3); return p.wear('#b9c0ca', .8, .22).grime(.1)
    def guard(T): t, a, r = A.of(T.P); p = gun(T, '#3a3f49', .34); y = (t - 1.40) * 29; q = np.hypot(U(a, 100), AB(y) - 4.6); p.lay(ramp(.75, .65, q), BRASS, .25, h=.1); p.groove(np.where(AB(y) < 3, U(a, 100), 9), .3, .4); return p.wear('#c2c8d2', .9, .2)
    put('forearm', f1, fore, 'faL', 480, density=1.5); put('forearm2', f2, under, 'faL', 380, density=1.1); put('forearm3', f3, guard, 'faL', 230, density=1.3)
    cu = A.turn([(1.80, 4), (1.80, 5.4), (1.815, 5.8), (1.86, 5.8), (1.87, 5.45), (1.885, 5.45), (1.895, 5.7), (1.95, 5.2), (1.965, 4.8), (1.965, 3)], 36)
    def cuff(T): t, a, r = A.of(T.P); p = gun(T, '#a3aab4', .26); p.groove(np.where(t < 1.87, ((a / 20) % 1 - .5) * 2.0, 9), .18, .3); return p
    put('armcuff', cu, cuff, 'twL', 360)
    # pistons and cables
    ps = []; rods = []
    for a in (-52, -128): ps.append(C.tube([A.at(u, a, r) for u, r in ((.50, 8.6), (.52, 8.6), (.72, 8.0), (.74, 8.0))], [.9, 1.25, 1.25, .95], 12)); rods.append(C.tube([A.at(.72, a, 8.0), A.at(.96, a, 7.0)], .62, 10)); rods.append(C.box([1.9, 1.9, 2.0], A.at(.95, a, 7.0), [np.cross(A.d, A.dir(a)), A.d, A.dir(a)], .4))
    ps = C.join(*ps); put('pistons', ps, dark, 'uaL', 260, keep=False); put('rods', C.join(*rods), chrome, 'uaL', 240)
    cb = [C.tube([A.at(t, a0 + da * np.sin((t - .3) * 3), r + dr) for t, r in zip(np.linspace(.22, 1.32, 14), np.interp(np.linspace(.22, 1.32, 14), [.22, .4, .75, 1.0, 1.2, 1.32], [10.4, 10.6, 8.6, 8.9, 8.9, 8.0]))], w, 8) for a0, da, dr, w in ((-78, 5, 0, .85), (-92, -4, .5, .95), (-105, 6, .1, .8))]
    def cable(T): t, a, r = A.of(T.P); p = Paint(T, '#262321', .55); p.lay(a < -99, '#7a2a24', .5); p.lay(a > -84, '#a9762f', .5); p.groove(((t * 29) % 1 - .5), .2, .25); m = MX(ramp(.7, .5, AB(t - .62) * 31), ramp(.7, .5, AB(t - 1.16) * 29)); p.lay(m, CHROME, .3, 1); return p.vary(.08, 3)
    put('cables', C.join(*cb), cable, None, 520, 'leather')

def hands(B, R, H):
    import human as HU
    hd = C.Hand(B); J = lambda n: HU.stand_joint(B, n + '.L'); J2 = lambda n: HU.stand_joint(B, n + '.L:t'); wr, mid = J('wrist'), J('finger3-1'); fwd = nrm(mid - wr); acr = nrm(J('finger2-1') - J('finger5-1')); palm = nrm(np.cross(fwd, acr))
    # left: a leather glove
    g = hd.bare(1.70); g.P = g.P + g.N * (.18 + .5 * ramp(1.9, 1.75, B.at(g)['arm']))[:, None]; g = C.rim(g, .35, .15, .4)
    J1 = [J(f'finger{f}-1') for f in range(2, 6)]
    def glove(T):
        p = leather(T, '#4a3021', .46); a = T.a; q = T.P - wr; dors = (T.N @ -palm) > .25; u = q @ fwd; k = np.linalg.norm(mid - wr); x = (T.P - mid) @ acr; m = p.raise_(np.where(dors, rbox(x - .2, u - k + .4, 5.0, 1.5, .8), 9), .3, .2); p.lay(m, '#2a2019', .5); p.stitch(np.where(dors, rbox(x - .2, u - k + .4, 5.0, 1.5, .8) - .4, 9), x + u, 0, '#c4935a')
        for s in (-1.4, 1.4): p.seam(np.where(dors & (u < k - 2.4) & (u > 1), x - s, 9), .14, .18)
        p.piping((a['arm'] - 1.98) * 27, .3, '#2a2019', 0, .15); return p.wear('#8f6440', .5).grime(.05)
    G = Piece('glove', g, glove, 'leather', tris=1300, density=1.3); G.side = 'L'; H.append(G)
    # right: the metal hand. a dark inner hand, plates on every joint of every finger, turned knuckles
    h = hd.bare(1.88); h.P = h.P + h.N * .12; h = C.rim(h, .3, .15, .4)
    def inner(T): p = Paint(T, '#23262d', .5, .5); p.weave('rib', .35, 1.4); return p.vary(.1, 3).wear('#6d7480', .5)
    G = Piece('metalhand', h, inner, 'metal', tris=1000, density=1.1); G.side = 'R'; H.append(G)
    b = hd.bare(1.88); n = b.N; dor = n @ -palm; lay = []; seg = []
    for f in range(1, 6):
        for i in (1, 2, 3): seg.append((f, i, J(f'finger{f}-{i}'), J2(f'finger{f}-{i}')))
    D = np.stack([np.linalg.norm(b.P - (p + np.clip(((b.P - p) @ (q - p)) / ((q - p) @ (q - p)), 0, 1)[:, None] * (q - p)), axis=1) for *_, p, q in seg], 1); near = D.argmin(1); u_ = (b.P - wr) @ fwd; k = np.linalg.norm(mid - wr)
    for s, (f, i, p, q) in enumerate(seg):
        d = nrm(q - p); L = np.linalg.norm(q - p); u = (b.P - p) @ d; out = nrm(-palm - d * (-palm @ d)) if f > 1 else nrm((-palm * .55 + acr * .8) - d * ((-palm * .55 + acr * .8) @ d)); hi = L * (.84 if i < 3 else 1.3); lo = L * (.2 if i > 1 or f == 1 else .28); v = MX(MX(lo - u, u - hi), (.10 - n @ out) * 1.6); v = np.where((D[:, s] < D.min(1) + .35), v, 2.)
        if f == 1 and i == 1: continue
        try: m = C.cut(b, v, B); m = C.smoothedge(m, 4); m.P = C.laplace(m, m.P, 3, pin=C.isedge(m)); m.P += m.N * .42; lay.append(C.rim(m, .45, .18, .3))
        except Exception as e: print('plate', f, i, repr(e))
    x = (b.P - mid) @ acr; v = MX(rbox(x - .1, u_ - k * .56, 4.3 + .12 * (u_ - k * .56), k * .36, 1.2), (.25 - dor) * 3); m = C.cut(b, v, B); m = C.smoothedge(m, 8); m.P = C.laplace(m, m.P, 12, pin=C.isedge(m)); m.P += m.N * .7; lay.append(C.rim(m, .6, .25, .5)); pl = C.join(*lay)
    def plates(T): p = chrome(T, CHROME, .22); q = T.P * [-1, 1, 1] - wr; u, x = q @ fwd, (T.P * [-1, 1, 1] - mid) @ acr; bk = u < k * .94; [p.groove(np.where(bk, x - c, 9), .16, .25) for c in (-2.1, .1, 2.3)]; return p.wear('#ffffff', .5, .12).grime(.05)
    G = Piece('handplates', pl, plates, 'metal', tris=1150, density=1.5); G.side = 'R'; H.append(G)
    kn = []
    for f in range(2, 6): c = J(f'finger{f}-1') - palm * 1.35; kn.append(C.tube([c - acr * 1.15, c - acr * 1.0, c + acr * 1.0, c + acr * 1.15], [1.0, 1.3, 1.3, 1.0], 12)); [kn.append(C.tube([J(f'finger{f}-{i}') - palm * .55 + acr * s * w for s, w in ((-1, 1.25), (-1, 1.1), (1, 1.1), (1, 1.25))], [.6, .82, .82, .6], 8)) for i in (2,)]
    kn = C.join(*kn); kn.K, kn.W = B.skin(kn.P)
    def knuck(T): return gun(T, '#8a919c', .26).wear('#ffffff', .8, .15)
    G = Piece('knuckles', kn, knuck, 'metal', tris=380, density=1.3); G.side = 'R'; H.append(G)

def tail(T):
    """the coat below the belt. u: from its left front edge round the back to its right front edge, v: down"""
    x, y = T.u * 70, T.v * 90; p = Paint(T, SAND, .78); p.weave('twill', .42, .9); e = MN(x, 70 - x); b = 90 - y; gold = '#e0b880'; p.lay(ramp(4.6, 4.4, b), SAND2, .75, h=.1); p.stitch(b - 4.9, x, 0, gold); p.stitch(b - 1.0, x, 0, gold); p.lay(ramp(2.4, 2.2, e), SAND2, .75, h=.1); p.stitch(e - 2.8, y, 0, gold)
    c = x - 35; p.seam(c, .22, .25); p.stitch(c, y, .55, gold); v = np.where(y > 34, AB(c + 1.6), 9); p.lay(ramp(.3, 0, v - 1.4) * (y > 34), SAND2, .75); p.stitch(np.where(y > 34, c + 3.4, 9), y, 0, gold) # the vent at the back
    for s in (22, 48): p.seam(x - s, .2, .2); p.stitch(x - s, y, .5, gold)
    for s in (12.5, 57.5): q = rbox(x - s, y - 22, 5.2, 2.7, .8); m = p.raise_(q, .35, .25); p.lay(m, SAND2, .75); p.stitch(np.where(q < .5, q + .6, 9), x + y, 0, gold); p.lay(np.hypot(x - s, y - 23.2) < .7, BRASS, .3, 1., h=.2)
    T.P = np.stack([x + 300, -y, 0 * x], 1); return p.vary(.1, 10).shade(-.22 * ramp(20, 0, b))
def lining(T): p = Paint(T, RUST, .5); p.weave('twill', .5, 1); return p.vary(.08, 6)
