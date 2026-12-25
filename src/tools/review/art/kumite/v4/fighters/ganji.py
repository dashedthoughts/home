# GANJI, once a bodyguard, now a doorman. A sand overcoat (its tails are simulated in the game) over an armoured vest, shirt and tie; heavy boots; a right arm of chrome and gunmetal.
import numpy as np
import cloth4 as C
from cloth4 import ramp, nrm
from paint4 import Paint, words, drawn
from build import Piece, Sheet
MX, MN, AB = np.maximum, np.minimum, np.abs
SAND, SAND2, YOKE, TRIM, PIPE, RUST, OX, SHIRT, VEST, PLATE, TROU, LEATHER, STRAP, CHROME, GUN, BRASS, AMBER = '#b58850', '#8c6338', '#a87c48', '#3b281c', '#59391f', '#7c3a24', '#7d1f29', '#e4ddcf', '#262932', '#4a515e', '#45444c', '#38291f', '#4a3021', '#ccd1d8', '#4b515c', '#c39a56', '#ff9a20'

# ---------------------------------------------------------------- helpers
def mesh(P, T): return C.Mesh(P, T, np.zeros((len(P), 4), int), np.tile([1., 0, 0, 0], (len(P), 1)))
fine = lambda m, n=3: C.mod(m, None, ('SUBSURF', dict(subdivision_type='SIMPLE', levels=n, render_levels=n))) # flat faces need points of their own for the painter to read the form from
class Arm:
    """the straight left arm as a cylinder: t 0 shoulder, 1 elbow, 2 wrist; a: 0 front, 90 outer side, 180 back, -90 inner side"""
    def __init__(s, R): s.A, s.E, s.H = R['SL'], R['EL'], R['HL']; s.d = nrm(s.H - s.A); s.z = np.array([0, 0, 1.]); s.x = np.array([-s.d[1], s.d[0], 0.])
    def dir(s, a): a = np.radians(np.asarray(a, float))[..., None]; return np.cos(a) * s.z + np.sin(a) * s.x
    def at(s, t, a, r): t = np.asarray(t, float)[..., None]; return np.where(t < 1, s.A + (s.E - s.A) * t, s.E + (s.H - s.E) * (t - 1)) + s.dir(a) * np.asarray(r, float)[..., None]
    def of(s, P): P = P * np.stack([np.sign(P[:, 0]) + (P[:, 0] == 0), P[:, 0] * 0 + 1, P[:, 0] * 0 + 1], 1); u = (P - s.E) @ s.d; t = np.where(u < 0, 1 + u / np.linalg.norm(s.E - s.A), 1 + u / np.linalg.norm(s.H - s.E)); q = P - s.E - u[:, None] * s.d; return t, np.degrees(np.arctan2(q @ s.x, q @ s.z)), np.linalg.norm(q, axis=1)
    def turn(s, prof, n=44):
        """a turned part: prof (t, r) from the shoulder end to the hand end"""
        a = np.arange(n) / n * 360; return C.loft([s.at(np.full(n, t), a, np.full(n, r)) for t, r in prof], caps=False)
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
    def z(s, x, y): h = s.t.ray_cast((float(x), float(y), 400.), (0, 0, -1)); return np.nan if h[0] is None or h[0][2] < -3 else h[0][2]
    def lay(s, pts, sd, lift, thick=.8, bev=.35, step=.5, edge=4, soft=3.):
        from scipy.ndimage import gaussian_filter, distance_transform_edt
        p = np.asarray(pts, float); xs, ys = np.arange(p[:, 0].min() - 1, p[:, 0].max() + 1.01, step), np.arange(p[:, 1].min() - 1, p[:, 1].max() + 1.01, step); Z = np.array([[s.z(x * sd, y) for x in xs] for y in ys]); no = np.isnan(Z); i = distance_transform_edt(no, return_distances=False, return_indices=True); raw = Z[tuple(i)]; Z = gaussian_filter(raw, soft); Z = gaussian_filter(MX(Z, raw), 1.); Z = MX(Z, raw - .15); X_, Y_ = np.meshgrid(xs, ys); x, y = X_.ravel(), Y_.ravel(); n, k = len(ys), len(xs); i = np.arange(n * k).reshape(n, k); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 4); T = np.concatenate([q[:, [0, 1, 2]], q[:, [1, 3, 2]]]); m = mesh(np.stack([x * sd, y, Z.ravel() + lift(x, y)], 1), T if sd > 0 else T[:, ::-1]); m = C.cut(m, poly(x, y, pts), None); return C.rim(C.smoothedge(m, edge), thick, bev, .7)
def dense(m): O = np.zeros((len(m.P), 29)); np.add.at(O, (np.arange(len(m.P))[:, None], m.K), m.W); return O
def heavy(m, O): m.K = np.argsort(-O, 1)[:, :4]; m.W = np.take_along_axis(O, m.K, 1); m.W = m.W / np.maximum(m.W.sum(1, keepdims=True), 1e-9); return m
def along(B, m, A): # hangs a thing on the left arm by its place along it: wide soft bends at elbow and wrist
    t = A.of(m.P)[0]; b = B.bone; W = np.zeros((len(t), 29)); fa = ramp(1.02, 1.30, t); ua = 1 - ramp(.70, .98, t); tw = .6 * ramp(1.62, 1.86, t); W[:, b['uaL']] = ua; W[:, b['elL']] = MX(1 - ua - fa, 0); W[:, b['faL']] = fa * (1 - tw); W[:, b['twL']] = fa * tw; return heavy(m, W)
def seated(B, m, A): # the coat's own way of hanging: the cut off right shoulder stays with the trunk, the neck opening too, the hem rides with the belt, the left sleeve bends softly
    b = B.bone; O = dense(m); a = B.at(m); r = m.P[:, 0] < 0
    for n in ('uaR', 'elR', 'faR', 'twR', 'haR'): q = O[:, b[n]] * r; O[:, b['shR']] += q * .35; O[:, b['C']] += q * .65; O[:, b[n]] -= q
    for n in ('N', 'H'): O[:, b['C']] += O[:, b[n]]; O[:, b[n]] = 0
    k = ramp(.56, .45, a['up']) * (a['aw'] < .4); O *= 1 - k[:, None]; O[:, b['B']] += k; heavy(m, O); t = A.of(m.P)[0]; h = dense(along(B, m.copy(), A)); k = (ramp(.35, .6, t) * ramp(.3, .6, a['aw']) * (m.P[:, 0] > 0))[:, None]; return heavy(m, O * (1 - k) + h * k)
def bindto(B, m, src, one=False): # hangs a thing on what it lies on; one: stiff, all of it moves alike
    if not one: m.K, m.W = B.skin(m.P, 4, src); return m
    k, w = B.skin(m.P.mean(0)[None], 4, src); m.K, m.W = np.repeat(k, len(m.P), 0), np.repeat(w, len(m.P), 0); return m
class Above:
    """how high things reach over a spot on the ground"""
    def __init__(s, *ms): from mathutils.bvhtree import BVHTree; m = C.join(*ms); s.t = BVHTree.FromPolygons(m.P.tolist(), m.T.tolist())
    def y(s, P): return np.array([(lambda h: -1e3 if h[0] is None else h[0][1])(s.t.ray_cast((float(p[0]), 400., float(p[2])), (0, -1, 0))) for p in P])
class Round:
    """how far out things lie, seen from an upright line: r(angle in radians from the front, height)"""
    def __init__(s, c, *ms): from mathutils.bvhtree import BVHTree; m = C.join(*ms); s.c = c; s.t = BVHTree.FromPolygons(m.P.tolist(), m.T.tolist())
    def r(s, q, y, least=0.): d = np.array([np.sin(q), 0, np.cos(q)]); h = s.t.ray_cast(tuple(s.c + d * 60 + [0, y, 0]), tuple(-d), 60); return least if h[0] is None else max(60 - h[3], least)
def edging(m, thick, bev, under, seen): # a rounded edge only where it can be seen (long hidden strips would eat the atlas)
    r = C.rim(m, thick, bev, under); k = np.ones(len(r.T), bool); c = r.P[r.T[len(m.T):]].mean(1); k[len(m.T):] = seen(c); return r.take(k)
def frame(n): n = nrm(n); x = nrm(np.cross([0, 1, 0], n)); return [x, np.cross(n, x), n]
def ringof(ms, y0, y1, n, grow=0.):
    """the outline round everything worn between two heights, evened: (n, 2) x z, from the front to its left"""
    from scipy.spatial import ConvexHull
    q = np.concatenate([m.P[(m.P[:, 1] > y0) & (m.P[:, 1] < y1) & (AB(m.P[:, 0]) < 26)] for m in ms])[:, [0, 2]]; h = q[ConvexHull(q).vertices]; h = np.r_[h, h[:1]]; p = np.concatenate([np.linspace(a, b, 60, endpoint=False) for a, b in zip(h, h[1:])]); c = np.array([0, (h[:, 1].min() + h[:, 1].max()) / 2]); d = p - c; an = np.arctan2(d[:, 0], d[:, 1]); o = np.argsort(an); th = np.arange(n) / n * 2 * np.pi; r = np.interp(np.where(th > np.pi, th - 2 * np.pi, th), an[o], np.linalg.norm(d, axis=1)[o], period=2 * np.pi)
    for _ in range(6): r = r * .5 + (np.roll(r, 1) + np.roll(r, -1)) * .25
    return c + np.stack([np.sin(th), np.cos(th)], 1) * (r + grow)[:, None]

# ---------------------------------------------------------------- materials
def wool(T, col=SAND, k=1.): p = Paint(T, col, .78); p.weave('twill', .7, .4 * k); return p
def leather(T, col=LEATHER, r=.46): p = Paint(T, col, r); p.grain(.55, 1.1); return p.vary(.14, 4)
def chrome(T, col=CHROME, r=.2): return Paint(T, col, r, 1.).vary(.03, 6)
def gun(T, col=GUN, r=.36): return Paint(T, col, r, 1.).vary(.04, 6)
def brass(T): return Paint(T, BRASS, .3, 1.).vary(.1, 3).wear('#f0dcb0', .2, .2).grime(.2)

def make(B):
    R = B.R; Ny = R['N'][1]; Py = R['P'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k)); A = Arm(R)
    def hole(P, t0): t, a, r = A.of(P); return smin((t - t0) * 31, r * np.sin(np.radians(a)) + 11.5) # < 0 on the trunk side of an armhole
    # ---- trousers: pressed, with room in them, caught over the boots
    form = C.last(B, 1.0, shaft=1.46); shaft = C.cut(form, lambda a: 20 - a['y'], B); shaft = C.join(shaft, C.mirror(shaft, B))
    t = C.cut(B.suit, lambda a: MX(MX((a['up'] - .42) * 50, np.where(a['lw'] > .3, (a['leg'] - 1.64) * 46, -9)), np.where(a['aw'] > .15, 9, -9)), B); t = C.smoothedge(t, 8); t = C.mod(t, B, ('SUBSURF', dict(subdivision_type='SIMPLE', levels=1, render_levels=1))); a = B.at(t); t.P = C.laplace(t, t.P, 12, pin=C.isedge(t)); t.P += t.N * .7; column(t, a, R)
    hold = MX(MX(ramp(.2, .34, a['up']), ramp(1.60, 1.635, a['leg'])), .25 * np.exp(-((a['leg'] - .1) / .12) ** 2)); t = C.drape(B, t, hold, frames=22, shrink=-.05, stiff=7); t.P = C.laplace(t, t.P, 2); folds(t, R); C.outside(t, shaft, .75); B.rebind(t, 3); th = edging(t, .6, .3, 1., lambda c: c[:, 1] < 60)
    def trousers(T):
        a = T.a; p = Paint(T, TROU, .74); p.weave('twill', .7, .3); on = a['lw'] > .5; leg, la = a['leg'], a['lega']; y = T.P[:, 1]
        k = np.where(on & (AB(la) < 60), la * .13, 9); m = np.exp(-(k / .3) ** 2) * ramp(.12, .3, leg); p.h += .3 * m; p.shade(.35 * m) # the crease
        d = np.where(on, (AB(la) - 92) * .13, 9); d = np.where(la > 0, d, 9); p.seam(d, .2, .22); p.stitch(d, y, .5, '#66646e')
        q = rbox(la * .125, (leg - 1.0) * 46, 5.2, 8.6, 1.6); q = np.where(on & (AB(la) < 90), q, 9); m = p.raise_(q, .3, .25); p.lay(m, '#313036', .62); p.stitch(np.where(q < .5, q + .5, 9), la * .125 + y, 0, '#74727c')
        for c in (.93, 1.07): p.groove(np.where(q < -.6, (leg - c) * 46, 9), .22, .25)
        fx = np.where(~on & (a['z'] > 0) & (a['up'] > -.06), a['x'] - .4, 9); p.seam(fx, .16, .14, .3); po = np.where(a['z'] > 0, (AB(a['x']) - 12 + .55 * (y - Py - 4)), 9); po = np.where(AB(y - Py - 5) < 9, po, 9); p.seam(po, .16, .14, .3); p.stitch(po + .5, y, 0, '#66646e')
        p.stitch(np.where(on, (leg - 1.585) * 45, 9), la * .14, 0, '#74727c'); return p.vary(.05, 12).grime(.12)
    add('trousers', th, trousers, tris=3400, density=.75)
    # ---- shirt, collar and tie
    n0 = B.suit.P[(AB(B.suit.P[:, 0]) < 11) & (B.suit.P[:, 1] > Ny + 3) & (B.suit.P[:, 1] < Ny + 6.5)]; c0 = np.array([0, 0, (n0[:, 2].max() + n0[:, 2].min()) / 2]); rx, rz = n0[:, 0].max() + .85, (n0[:, 2].max() - n0[:, 2].min()) / 2 + .85
    slit = lambda y: 3.0 * ramp(Ny - 7.6, Ny + .5, y) + .25 # the open top button
    th_ = C.shell(B, B.fine, lambda a: MX(MX(AB(a['x']) - 9, Ny - 9.5 - a['y']), MX(a['y'] - Ny - 1.6, np.where((a['z'] < -1) | (a['aw'] > .3), 9, -9))), -.06, 0, even=0)
    def throat(T):
        p = Paint(T, '#bd8762', .5)
        try: import faces; k = faces.skin('ganji', T.P, T.N); p.col[:] = k['colour']; p.rough[:] = k['rough']; p.h += np.asarray(k['height']) * .02
        except Exception as e: print('skin:', repr(e))
        return p.shade(-.12 * ramp(Ny - 3, Ny - 8, T.P[:, 1]))
    add('throat', th_, throat, 'skin', tris=260, density=1.2)
    s = C.shell(B, B.suit, lambda a: MX(MX(MX(AB(a['x']) - 11, (.62 - a['up']) * 50), np.where(a['z'] > 0, slit(a['y']) - AB(a['x']), -9)), MX(a['y'] - Ny - 1.2 + .1 * a['z'], np.where((a['z'] < -2) & (a['y'] < Ny - 1), 9, -9))), .35, .35, .15, even=10)
    def shirt(T): p = Paint(T, SHIRT, .7); p.weave('plain', .6, .3); x = T.P[:, 0]; p.seam(np.where(T.P[:, 1] < Ny - 7, x + 1.7, 9), .15, .15, .25); return p.vary(.05, 6)
    add('shirt', s, shirt, tris=300, density=.7)
    f = B.suit.P[(AB(B.suit.P[:, 0]) < 2) & (B.suit.P[:, 2] > 0) & (B.suit.P[:, 1] > Ny - 30)] + [0, 0, .35]; ky = Ny - 7.0; yb = np.arange(Ny - 26, Ny - 3, 1.); zb = np.array([f[AB(f[:, 1] - y) < 1.2][:, 2].max() for y in yb]); zf = lambda y: np.interp(y, yb, zb)
    ys = np.r_[np.linspace(ky - .6, Ny - 24, 16)]; w = np.interp(ys, [Ny - 24, ky - 2, ky - .6], [2.35, 1.3, 1.05]); rg = [[[x * wi, y, zf(y) + .95 + h + .5 * ramp(ky - 5, ky, y)] for x, h in ((-1, .1), (-.55, .42), (0, .5), (.55, .42), (1, .1), (.6, -.3), (-.6, -.3))] for y, wi in zip(ys, w)]
    kz = zf(ky) + 1.1; knot = C.loft([[[np.sin(a) * r, ky + y, kz + np.cos(a) * r * .55] for a in np.arange(12) / 12 * 2 * np.pi] for y, r in ((-1.6, 1.0), (-1.3, 1.35), (0, 1.75), (1.3, 2.05), (1.9, 1.7))])
    ends = [C.loft([[[sd * x + u * .25 * sd, y + u * wd, zf(y) + z + v] for u, v in ((-1, 0), (-.5, .22), (.5, .22), (1, 0), (.5, -.15), (-.5, -.15))] for x, y, z, wd in ((.5, ky + 1.0, .95, .9), (1.8, ky + 2.4, .8, 1.25), (3.4, ky + 4.6, .5, 1.35), (5.2, ky + 6.8, .1, 1.35))]) for sd in (1, -1)]
    tie = C.join(C.loft(rg), knot, *ends); B.rebind(tie)
    def necktie(T): p = Paint(T, OX, .46); p.weave('twill', .6, .35); x, y = T.P[:, 0], T.P[:, 1]; q = ((x + y) / 4.6) % 1; p.lay(ramp(.1, .06, AB(q - .5)) * (y < ky - 1.4), '#97434a', .4); return p.vary(.06, 4)
    add('tie', tie, necktie, tris=330, density=1.4, hi=fine(tie, 2))
    # ---- the vest: a dark waistcoat with armour in segments
    vee = lambda up: 1.0 + 26 * MX(up - .76, 0)
    v = C.shell(B, B.suit, lambda a: MX(MX(MX(vee(a['up']) - AB(a['x']), AB(a['ang']) - 100), MX((a['up'] - 1.0) * 50, (.34 - a['up']) * 50)), MX(np.where(a['aw'] > .3, 9, -9), AB(a['x']) - 13.8)), 1.0, .6, .25, even=20)
    def vest(T): a = T.a; p = Paint(T, VEST, .6); p.weave('carbon', .7, .8); e = AB(a['x']) - vee(a['up']); p.lay(ramp(1.3, 1.1, e), '#7a5433', .5); p.stitch(e - .95, a['y'], 0, '#b98a50'); p.seam(np.where(a['up'] < .76, a['x'], 9), .22, .25); return p.vary(.1, 5)
    add('vest', v, vest, tris=420, density=.6)
    X = lambda a: AB(a['x']); Y = lambda a: (a['up'] - .5) * 55; bad = lambda a: np.where((a['aw'] > .3) | (a['z'] < 0), 9, -9); vs = B.suit; pl = []
    pl.append(C.shell(B, vs, lambda a: MX(MX(MX(rbox(X(a) - 5.0, Y(a) - 10.7 - .10 * X(a), 4.2, 5.2, 1.6), vee(a['up']) + 1.7 - X(a)), .55 - X(a)), bad(a)), lambda a: 2.1 - .05 * (Y(a) - 10), 1.2, .45, even=40, edge=10))
    for i, (y, hh, w) in enumerate(((2.4, 2.35, 8.0), (-2.4, 2.35, 7.7), (-7.2, 2.35, 7.4))): pl.append(C.shell(B, vs, lambda a: MX(rbox(X(a), Y(a) - y - .16 * X(a), w, hh, 1.0), bad(a)), lambda a: 1.75 - .16 * (Y(a) - y - .16 * X(a)), 1.1, .4, even=40, edge=8))
    pl = C.join(*pl)
    def armour(T):
        a = T.a; p = Paint(T, PLATE, .36, .25); x, y = X(a), Y(a); p.grain(.4, .5); d = rbox(x - 5.0, y - 10.7 - .10 * x, 4.2, 5.2, 1.6); p.groove(np.where(d < -.4, d + 1.3, 9), .18, .22); lamp = rbox(a['x'] - 6.4, y - 13.2, 1.5, .34, .3); p.lay(ramp(.55, .35, lamp), '#15161a', .3, h=-.1); p.lay(ramp(.1, -.05, lamp), AMBER, .3, glow=.6)
        return p.vary(.08, 5).wear('#8d95a3', .35, .3, .6).grime(.1)
    add('plates', pl, armour, 'metal', tris=1000, density=1.4)
    # ---- the overcoat, shoulders to belt; left sleeve whole, right sleeve cut away at the shoulder
    front = lambda a: 8.4 - 1.2 * ramp(.8, 1.0, a['up'])
    def cf(a): return MX(MX(np.where((a['z'] > 0) & (a['aw'] < .5), front(a) - X(a), -9), np.where(a['aw'] < .5, (.312 - a['up']) * 50, -9)), MX(np.where(a['side'] < 0, hole(a['P'], .06), (a['arm'] - 1.80) * 29), a['y'] - Ny - 2.2 + .25 * a['z']))
    j = C.cut(B.suit, cf, B); j = C.smoothedge(j, 12); a = B.at(j); j.P = C.laplace(j, j.P, 36, pin=C.isedge(j)); arm = a['arm']
    pad = np.exp(-((arm - .05) / .28) ** 2) * (a['aw'] > .02) * ramp(-.1, .5, j.N[:, 1]); j.P += j.N * (1.7 + 2.6 * pad + 1.0 * ramp(.5, 1.0, arm) - .9 * ramp(.5, .38, a['up']) * (a['aw'] < .5))[:, None]
    e = C.isedge(j); hold = MX(MX(ramp(.9, .97, a['up']) * (a['aw'] < .6), e * 1.), MX(ramp(1.66, 1.76, arm), .6 * pad)); hold = MX(MX(hold, ramp(.42, .37, a['up']) * (a['aw'] < .5) * .9), (a['z'] > 0) * (a['aw'] < .5) * ramp(4., 1., X(a) - front(a))); hold = MX(hold, (a['side'] < 0) * ramp(-3, -.5, hole(a['P'], .06)))
    j = C.drape(B, j, hold, frames=28, shrink=-.085, stiff=8); j.P = C.laplace(j, j.P, 2); [C.outside(j, m, .5) for m in (v, pl, t)]; B.rebind(j, 4); seated(B, j, A)
    def yf(a): back = a['z'] < 0; return MX(np.where(back, Ny - 17.5 + 5.5 * ramp(0, 15, X(a)) - a['y'], Ny - 13 - .12 * X(a) - a['y']), np.where(a['side'] < 0, -9, hole(a['P'], .24))) # < 0 on the storm yoke
    def coat(T):
        a = T.a; p = wool(T); rim_ = np.where(a['side'] < 0, hole(a['P'], .06), -9); arm, aa, up, ang, y = a['arm'], a['arma'], a['up'], a['ang'], a['y']; on = a['aw'] > .5; ta, ra, rr = A.of(T.P); arm, aa = np.where(on, ta, arm), np.where(on, ra, aa)
        e = np.where(on | (a['z'] < 0), 9, X(a) - front(a)); p.stitch(np.where(e < 3, e - 1.2, 9), y, 0, '#e0b880')
        s = np.where(on & (aa > 60), (AB(aa - 150)) * .16, 9); p.seam(s, .22, .25); p.stitch(s, arm * 29, .5, '#d8ae74')
        c = np.where(on, (arm - 1.52) * 29, -9); p.lay(ramp(-.1, .1, c), SAND2, .75, h=.2); p.stitch(np.where(on, c - .6, 9), aa * .16, 0, '#e0b880')
        el = np.where(on, rbox((np.where(aa < 0, aa + 360, aa) - 168) * .0175 * rr, (arm - 1.0) * 30, 5.0, 7.2, 3), 9); m = p.raise_(el, .3, .25); p.lay(m, STRAP, .55); p.stitch(np.where(el < .6, el + .55, 9), aa * .14 + arm * 29, 0, '#d8ae74')
        yo = yf(T.a) < .3; b = np.where(~on & (a['z'] < 0) & ~yo, a['x'], 9); p.seam(b, .22, .25); p.stitch(b, y, .55, '#d8ae74')
        for sd in (1, -1): d = np.where(~on & (a['z'] < 0) & ~yo, a['x'] - sd * (9.5 + .08 * (y - Ny + 20)), 9); p.seam(d, .2, .2); p.stitch(d, y, .5, '#d8ae74')
        a = T.a; f = yf(a); m = p.raise_(f, .5, .28); p.lay(m, YOKE, .78); p.stitch(np.where((f < 0) & (f > -2.8), f + 1.1, 9), a['x'] + a['z'] * .5, 0, '#e0b880'); p.stitch(np.where((f < 0) & (f > -2.8), f + 1.8, 9), a['x'] + a['z'] * .5, 0, '#e0b880')
        def crest(d, k): d.polygon([(x * k, y * k) for x, y in ((128, 12), (232, 48), (222, 160), (128, 246), (34, 160), (24, 48))], outline=255, width=12 * k); d.ellipse([92 * k, 66 * k, 164 * k, 138 * k], fill=255); d.polygon([(x * k, y * k) for x, y in ((112, 120), (144, 120), (158, 192), (98, 192))], fill=255)
        p.print_(drawn(256, 256, crest), [0, Ny - 8.6, -9], [-1, 0, 0], [0, 1, 0], 9.5, '#f0d9ae', 12, .6, h=.05)
        p.lay(ramp(-1.6, -1.2, rim_), '#2a1c12', .8) # under the binding
        return p.vary(.06, 9)
    def bound(side, r): # leather round an opening of the coat
        l = max((l for l in C.loops(j) if side(j.P[l].mean(0))), key=len); q = j.P[l] + j.N[l] * (.4 if r > .9 else 0) # a little proud, so the coat never comes over it
        for _ in range(40): q = q * .5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * .25
        q = np.r_[q, q[:1]]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; return C.tube(np.stack([np.interp(np.linspace(0, per[-1], 45), per, q[:, i]) for i in range(3)], 1), r, 8, caps=False)
    bd = bindto(B, C.join(bound(lambda c: c[0] < -14, 1.1), bound(lambda c: c[0] > 40, .6)), j); add('binding', bd, lambda T: leather(T, TRIM).wear('#8a6242', .2), 'leather', tris=640)
    js = j.copy(); js.P = C.laplace(j, j.P, 14, pin=C.isedge(j))
    y0, y1 = Py + 16.2, Py + 24.2 # the belt: the tails begin at Py + 17.6, behind it
    def over(f, off, on, thick, bev, even=6, edge=10): # a layer sewn on top, clear of what it lies on
        m = C.smoothedge(C.cut(js, f, B), edge); m.P = m.P + m.N * off; C.outside(m, on, off * .7); m.P = C.laplace(m, m.P, even, pin=C.isedge(m)); C.outside(m, on, off * .6, 1); return m, edging(m, thick, bev, .8, lambda c: (c[:, 1] < Ny - 1.5) | (AB(c[:, 0]) > 13))
    # a ribbed rubber sleeve closes the armhole: one end sewn into the coat, the other on the arm, every ring between them hangs on both, so it can stretch but never open
    q = bd.P[bd.P[:, 0] < -14]; lt, la, lr = A.of(q); lo = np.zeros((36, 3)); aa_ = np.arange(36) * 10.
    for i, an in enumerate(aa_): w = np.exp(-((((la - an + 180) % 360) - 180) / 9) ** 2); w /= w.sum(); lo[i] = w @ (q * [-1, 1, 1])
    Lk = dense(bindto(B, mesh(lo * [-1, 1, 1], [[0, 1, 2]]), j))
    def bellows(ribs, per, amp):
        n = ribs * per + 1; P, O = [], []
        for i in range(n): u = i / (n - 1); en = A.at(np.full(36, .315), aa_, np.full(36, 8.5)); c = lo * (1 - u) + en * u; ax = A.A + ((c - A.A) @ A.d)[:, None] * A.d; out = nrm(c - ax); c = c + out * (.9 * np.sin(np.pi * u) + amp * (.5 - .5 * np.cos(2 * np.pi * u * ribs)) * ramp(0, .06, u) * ramp(1, .94, u)); P.append(c * [-1, 1, 1]); w = np.zeros((36, 29)); w[:, B.bone['uaR']] = 1; O.append(Lk * (1 - u) + w * u)
        m = C.loft(P, caps=False); c0_ = (lo.mean(0) * [-1, 1, 1] + A.at(.3, 0, 0) * [-1, 1, 1]) / 2; m.T = m.T if ((m.P[m.T].mean(1) - c0_) * np.cross(m.P[m.T[:, 1]] - m.P[m.T[:, 0]], m.P[m.T[:, 2]] - m.P[m.T[:, 0]])).sum() > 0 else m.T[:, ::-1]; return heavy(m, np.concatenate(O))
    def rubber(T): p = Paint(T, '#2a2c33', .62); return p.vary(.08, 4).grime(.25)
    add('bellows', bellows(6, 2, .85), rubber, 'leather', tris=900, keep=True, hi=bellows(6, 8, .85), density=.8)
    # storm yoke, wide lapels, collar, epaulettes
    ym_ = j
    add('coat', j, coat, tris=4100, two=True, density=1.2)
    fj = Front(C.join(js, ym_)); LR = [(7.8, y1 + .3), (9.6, y1 + 3), (11.6, Ny - 20), (12.8, Ny - 13.8), (13.0, Ny - 9.0), (11.9, Ny - 4.2), (10.2, Ny - .2), (6.8, Ny - 1.4), (7.6, Ny - 10), (7.7, Ny - 20)]; LP = [(7.8, y1 + .3), (9.6, y1 + 3), (12.4, Ny - 20), (15.2, Ny - 13.4), (17.0, Ny - 8.6), (12.2, Ny - 7.4), (13.4, Ny - 3.6), (10.6, Ny + .2), (6.8, Ny - 1.4), (7.6, Ny - 10), (7.7, Ny - 20)]
    lp = C.join(*[fj.lay(LP if sd > 0 else LR, sd, lambda x, y: .95 + .5 * ramp(8, 16, x) - .9 * ramp(9, 7.3, x)) for sd in (1, -1)]); bindto(B, lp, js)
    def lapel(T): x, y = X(T.a), T.a['y']; p = wool(T, SAND2); e = np.where(T.a['x'] > 0, -poly(x, y, LP), -poly(x, y, LR)); p.stitch(np.where((e < 2.4) & (x > 9), e - 1.1, 9), x + y, 0, '#d8b27a'); return p.vary(.05, 9)
    rr = []
    for q in np.radians(np.linspace(62, 298, 40)): # stands up behind the neck, folds over the shoulder, ends where the lapels begin
        g = np.degrees(np.arccos(np.cos(q))); d = np.array([np.sin(q), 0, np.cos(q)]); top, low = np.interp(g, [62, 95, 180], [5.0, 7.6, 8.6]), np.interp(g, [62, 95, 135, 180], [.2, 1.5, .8, -1.5]); out = 3.0 + 1.4 * ramp(62, 120, g); r = np.array([rx + 2.2, 0, rz + 2.2]); rr.append([c0 + d * (r + [o, 0, o]) + [0, Ny + y, 0] for o, y in ((.0, -1.5 - 2.2 * ramp(110, 150, g)), (.1, top * .5), (.5, top - .5), (1.1, top), (1.8, top - .4), (2.0 + out * .3, (top + low) / 2), (1.6 + out, low), (1.4 + out, low - .3), (1.5 + out * .3, (top + low) / 2 - .4))])
    def shut(r): r = r.copy(); r[0], r[1], r[2], r[3], r[4], r[8] = r[7], r[6] * .5 + r[5] * .5, r[5], r[4] * .6 + r[3] * .4, r[4], r[7] * .5 + r[5] * .5; return r
    rr = [np.asarray(r_, float) for r_ in rr]; rr = [shut(rr[0])] + [rr[0] * .999 + shut(rr[0]) * .001] + rr + [rr[-1] * .999 + shut(rr[-1]) * .001] + [shut(rr[-1])] # the front ends are closed, not a tube one can look into
    k = C.loft(rr, closed=False, caps=False); k = C.mod(k, None, ('SUBSURF', dict(levels=1, render_levels=1))); e = C.isedge(k); ab = Above(js, ym_); lift = MX(ab.y(k.P) + .85 - k.P[:, 1], 0) * (np.hypot(k.P[:, 0], k.P[:, 2] - c0[2]) > rx + 3.4); lift = MX(C.laplace(k, lift[:, None], 5)[:, 0], C.laplace(k, lift[:, None], 14)[:, 0] * 1.3); k.P[:, 1] += lift; neckish(B, k, Ny + 1.5, ym_)
    def bigcollar(T): p = wool(T, SAND2); return p.vary(.05, 9)
    add('coatcollar', k, bigcollar, tris=560, two=True, density=1.2)
    # the shirt collar: soft, open, its points lying out over the lapels
    un = Round(c0 * [1, 0, 1], s, v, lp, js, ym_); sk = Round(c0 * [1, 0, 1], B.suit); from scipy.ndimage import gaussian_filter1d as gf; us = np.linspace(-1, 1, 81); ws = (.1, .25, .42, .6, .78, .92, 1.); QQ, YY, RR, LO = [np.zeros((81, 12)) for _ in range(4)]
    for i, u in enumerate(us):
        g = 180 - AB(u) * 154; sg = np.sign(u) or 1.; q = np.radians(g) * sg; yt = Ny + np.interp(g, [26, 45, 70, 110, 180], [-3.2, -.6, 2.6, 4.6, 5.2]); ro = max(sk.r(q, yt), rx * .8) + .7; fall = np.interp(g, [26, 36, 52, 75, 180], [5.8, 5.8, 4.8, 3.0, 2.6]); sp = np.radians(np.interp(g, [26, 36, 52, 75, 180], [13, 9, 4, 0, 0])) * sg; pts = [(q, yt - 2.4, ro - .35, 0), (q, yt - 1.0, ro - .3, 0), (q, yt - .25, ro - .15, 0), (q, yt, ro + .25, 0)]
        for w in ws: y = yt - fall * w; qq = q + sp * w; pts.append((qq, y, ro + .5 + .5 * np.sin(w * np.pi), un.r(qq, y) + 1.2 if g < 60 else 0))
        q3 = pts[-1]; pts.append((q3[0], q3[1] + .12, q3[2] - .35, q3[3] - .35)); QQ[i], YY[i], RR[i], LO[i] = np.array(pts).T
    RR = MX(RR, gf(MX(RR, LO), 1.5, axis=0)); RR = MX(RR, LO); RR[1:-1] = RR[1:-1] * .5 + (RR[2:] + RR[:-2]) * .25; k = C.loft(np.stack([np.sin(QQ) * RR, YY, np.cos(QQ) * RR + c0[2]], 2), closed=False, caps=False); k.T = k.T if (k.N[:, 1] * (k.P[:, 1] > Ny + 4.6)).sum() > 0 else k.T[:, ::-1]; neckish(B, k, Ny + 1.5, js)
    cv = Round(c0 * [1, 0, 1], k); cq, cy = np.arctan2(lp.P[:, 0], lp.P[:, 2] - c0[2]), lp.P[:, 1]; far = np.hypot(lp.P[:, 0], lp.P[:, 2] - c0[2]); hid = np.ones(len(far), bool)
    for da, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7)): hid &= np.array([cv.r(q + da * 1.2 / f, y + dy * 1.2) for q, y, f in zip(cq, cy, far)]) > 0
    r_ = np.array([cv.r(q, y) for q, y in zip(cq, cy)]); r_ = np.where(r_ > 0, r_, np.maximum.reduce([np.array([cv.r(q + d / f, y) for q, y, f in zip(cq, cy, far)]) for d in (.6, -.6)])); f_ = np.where((r_ > 0) & (far > r_ - .8), (r_ - .8) / far, 1.); lp.P[:, 0] *= f_; lp.P[:, 2] = c0[2] + (lp.P[:, 2] - c0[2]) * f_ # and what is left under it lies below it
    lp = lp.take(~hid[lp.T].all(1)); add('lapel', lp, lapel, tris=820, density=1.3) # no lapel deep under the shirt collar, where it could come through
    def collar(T): p = Paint(T, SHIRT, .66); p.weave('plain', .6, .3); return p.vary(.04, 6)
    add('collar', k, collar, tris=880, two=True, density=1.2)
    up_ = ym_.copy(); up_.P = np.stack([up_.P[:, 0], -up_.P[:, 2], up_.P[:, 1]], 1); EP = [(11.4, -3.3), (11.0, -1.0), (11.4, 1.3), (19.4, 1.7), (21.8, .8), (22.2, -1.0), (21.8, -2.8), (19.4, -3.7)] # seen from above
    ep = C.join(*[Front(up_).lay(EP, sd, lambda x, y: .35, .8, .3, .45, 3, 1.5) for sd in (1,)]); ep.P = np.stack([ep.P[:, 0], ep.P[:, 2], -ep.P[:, 1]], 1); bindto(B, ep, ym_)
    def epaul(T): p = wool(T, SAND2); e = -poly(X(T.a), -T.a['z'], EP); p.stitch(np.where(e < 2, e - .8, 9), X(T.a) + T.a['z'], 0, '#e8c48c'); return p.vary(.05, 9)
    add('epaulette', ep, epaul, tris=200, density=1.3)
    bt = []
    for sd in (1,): i = np.argmin(np.linalg.norm((ep.P - [sd * 13.4, Ny + 3, 1.0]) * [1, .2, 1], axis=1)); bt.append(C.tube([ep.P[i] + [0, -.4, 0], ep.P[i] + [0, .35, 0], ep.P[i] + [0, .5, 0]], [.85, .85, .5], 10))
    bt = bindto(B, C.join(*bt), ym_, True); add('buttons', bt, brass, 'metal', tris=200, keep=True, hi=fine(bt))
    # cuff strap with its buckle
    cs = C.shell(B, j, lambda a: MX(AB(a['arm'] - 1.63) * 29 - 1.35, np.where((a['side'] < 0) | (a['aw'] < .5), 9, -9)), .7, .7, .3, even=30, soft=3)
    bindto(B, cs, j)
    def strap(T): p = leather(T, STRAP); return p.wear('#8a6242', .2).grime(.1)
    add('cuffstrap', cs, strap, 'leather', tris=260)
    rs = A.of(cs.P); k = AB(rs[1] - 60) < 14; n = A.dir(60.); at = A.at(1.63, 60., rs[2][k].max() + .1); bx = [np.cross(-A.d, n), -A.d, n]; bk = bindto(B, frames(at, bx, 4.0, 4.2, .75), j, True); add('cuffbuckle', bk, brass, 'metal', tris=200, hi=fine(bk))
    # ---- belt, buckle, pouches: all above the line where the tails begin
    def slim(c, on): m = np.array([0, (c[:, 1].max() + c[:, 1].min()) / 2]); d = c - m; an = np.degrees(np.arctan2(AB(d[:, 0]), d[:, 1])); return m + d * (1 - .075 * np.exp(-((an - 150) / 13) ** 2) * on)[:, None] # flatter there, or the tails bulge out over the belt at the back
    o = ringof([j, v, t], y0 + 1, y1 - 1, 48, .35); bk_ = ramp(100, 135, np.degrees(np.arccos(np.cos(np.arange(48) / 48 * 2 * np.pi))))[:, None]; ym = (y0 + y1) / 2; hh = (y1 - y0) / 2; belt = C.loft([np.stack([c[:, 0], np.full(48, y), c[:, 1]], 1) for g, y in ((1.1, Py + 17.6), (1.15, y0 + .05), (1.75, y0 - .05), (2.0, y0 + .08), (2.05, Py + 19.2), (2.05, y1 - 1.2), (1.85, y1 - .3), (1.4, y1), (-1.2, y1 - .1)) for c in [slim(o + nrm(o - o.mean(0)) * (g + (.75 * bk_ if g > 1.12 else 0)), y == Py + 17.6)]], caps=False); B.rigid(belt, 'B') # the game measures how wide the tails begin from the corners between Py + 16.3 and 18.9: only the hidden inner ring lies there
    def beltp(T): p = leather(T, STRAP, .42); y = T.P[:, 1] - ym; p.stitch(AB(y) - 3.35, T.a['ang'] * .28, 0, '#d8ae74', 1.0, .13); p.groove(AB(y) - 2.7, .14, .14); return p.wear('#8a6242', .2).grime(.1)
    add('belt', belt, beltp, 'leather', tris=640, keep=True, density=1.2, hi=fine(belt, 2))
    bz = belt.P[AB(belt.P[:, 0]) < 3][:, 2].max(); ax = np.eye(3); c = np.array([0, ym, bz]); bk = C.join(frames(c + [0, 0, .5], ax, 10.4, 8.8, 1.3, 1.5), C.box([6.6, 4.4, .9], c + [0, 0, .55], bev=.35), C.box([1.2, 6.6, 1.0], c + [2.0, 0, 1.0], bev=.3), C.tube([c + [-1.4, 0, .9], c + [-1.4, 0, 1.25], c + [-1.4, 0, 1.4]], [1.25, 1.25, .9], 14)); B.rebind(bk); B.rigid(bk, 'B')
    def bucklep(T): p = gun(T, '#aeb4bd', .28); q = T.P - c; r = np.hypot(q[:, 0] + 1.4, q[:, 1]); p.lay(rbox(q[:, 0], q[:, 1], 3.6, 2.5, .3) < 0, '#2c3038', .4); p.lay((r < 1.3) & (q[:, 2] > .8), BRASS, .25); return p
    add('buckle', bk, bucklep, 'metal', tris=420, density=2, hi=fine(bk))
    lay = []; bo = ringof([belt], y0 - 1, y1 + 1, 360)
    for ang, w, h, d in ((58, 6.6, 8.6, 3.4), (92, 7.4, 9.6, 3.8), (132, 6.2, 8.2, 3.2), (-60, 6.6, 8.6, 3.4), (-98, 7.4, 9.6, 3.8), (-136, 6.2, 8.2, 3.2)):
        p = bo[int(ang) % 360]; n = bo[(int(ang) + 2) % 360] - bo[(int(ang) - 2) % 360]; n = nrm(np.array([-n[1], 0, n[0]])); n = n if n @ [p[0], 0, p[1]] > 0 else -n; F = frame(n); F[0] = np.cross([0, 1, 0], n); F[1] = np.array([0, 1., 0]); at = np.array([p[0], Py + 19.5 + h / 2, p[1]]) + n * (d / 2 - .4); bd = C.box([w, h, d], at, F, .9, 3); q = (bd.P - at); u = ramp(h / 2, -h / 2, q @ F[1]); bd.P -= np.outer((q @ F[0]) * .16 * u, F[0]); fl = C.box([w + .7, h * .46, d + .7], at + F[1] * h * .3, F, .7, 3); lay += [bd, fl, C.box([1.7, h * .5, .55], at + n * (d / 2 + .45) + F[1] * h * .12, F, .22), C.box([2.3, 1.2, .5], at + n * (d / 2 + .75) - F[1] * h * .06, F, .22)]
    pz = B.rebind(C.join(*lay)); pz.K[:] = 0; pz.K[:, 0] = B.bone['B']; pz.W[:] = [1, 0, 0, 0]
    def pouch(T): p = leather(T, '#5a3c28', .5); return p.wear('#8a6242', .25).grime(.12)
    add('pouches', pz, pouch, 'leather', tris=1080, density=1.1, hi=fine(pz))
    a_ = np.degrees(np.arctan2(8.15, AB(o[:, 1].min() - (o[:, 1].max() + o[:, 1].min()) / 2))); SEAMS[:] = [(150 - a_) / 300, (150 + a_) / 300] # the tails carry on the seams of the back
    # ---- boots
    boots(B, R, add, form)
    metalarm(B, A, add); hands(B, R, H)
    return dict(pieces=P0, hands=H, sheets=[Sheet('skirt', 70, 90, tail, .5), Sheet('skirtIn', 24, 24, lining)])

def column(m, a, R):
    """trouser legs as a tailor sees them: straight falls of cloth from the thigh, not the leg's own outline; a pressed edge front and back"""
    k = (a['lw'] > .3) & (a['leg'] > .15); leg, y, sd = a['leg'], m.P[:, 1], a['side']; ys = np.linspace(R['AL'][1] + 18, R['QL'][1] - 6, 26); zc = np.array([(lambda z: (z.max() + z.min()) / 2)(m.P[k & (AB(y - q) < 2), 2]) for q in ys]); zc = np.interp(y, ys, np.convolve(np.r_[[zc[0]] * 3, zc, [zc[-1]] * 3], np.ones(7) / 7, 'valid')); x, z = m.P[:, 0] * sd - R['QL'][0], m.P[:, 2] - zc; r = np.hypot(x, z); an = np.arctan2(x, z)
    want = np.interp(leg, [.3, .55, .8, 1.0, 1.3, 1.64], [11.0, 10.6, 9.5, 8.7, 7.7, 7.2]); want = want + .55 * np.exp(-(an / .16) ** 2) + .5 * np.exp(-((AB(an) - np.pi) / .16) ** 2)
    n = np.log(np.exp((r - want) * 1.6) + 1) / 1.6 + want; n = r + (n - r) * ramp(.22, .5, leg) * k; m.P[:, 0] = (R['QL'][0] + x / r * n) * sd; m.P[:, 2] = zc + z / r * n
def folds(m, R):
    """cloth stacked over the boot, broken behind the knee and pulled at the hip: round ridges, sharp valleys"""
    n = m.N; y, sd = m.P[:, 1], np.sign(m.P[:, 0]); an = np.arctan2(m.P[:, 0] * sd - R['QL'][0], m.P[:, 2] + 1); leg = (R['KL'][1] - y) / (R['KL'][1] - R['AL'][1]) + 1; f = lambda k, a, b, c: AB(np.sin(y * k + a * np.cos(an + sd * .6) + b * np.sin(2 * an + sd) + c)) ** .6 - .7; mask = lambda c, w: np.exp(-((leg - c) / w) ** 2); hem = ramp(1.655, 1.6, leg)
    m.P += n * (hem * (1.05 * ramp(1.24, 1.5, leg) * f(.70, 1.5, .7, 0) * (.7 + .3 * np.sin(an * 2 + y * .35 + sd)) + mask(1.06, .16) * (1.0 * ramp(.3, -.6, np.cos(an)) + .3) * f(.62, 1.6, .3, 1)))[:, None]
def neckish(B, k, y, src=None):
    if src is not None: O = dense(neckish(B, k.copy(), y)); lo = dense(bindto(B, k.copy(), src)); w = ramp(y - 1.5, y + 4, k.P[:, 1])[:, None]; return heavy(k, lo * (1 - w) + O * w) # the part that lies on the coat goes with the coat
    u = np.clip((k.P[:, 1] - y) / 14, 0, .35); k.K = np.zeros((len(u), 4), int); k.K[:, 0] = B.bone['C']; k.K[:, 1] = B.bone['N']; k.W = np.stack([1 - u, u, 0 * u, 0 * u], 1); return k
def frames(at, ax, w, h, d, bar=.8): ax = np.asarray(ax, float); return C.join(*[C.box(s, np.asarray(at) + ax[0] * x + ax[1] * y, ax, min(.3, bar * .35)) for s, x, y in (([w, bar, d], 0, (h - bar) / 2), ([w, bar, d], 0, -(h - bar) / 2), ([bar, h, d], (w - bar) / 2, 0), ([bar, h, d], -(w - bar) / 2, 0))]) # an open buckle

def boots(B, R, add, l):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    from scipy.spatial import ConvexHull
    ank = R['AL'][1]; x0 = R['AL'][0]; tree = BVHTree.FromPolygons(l.P.tolist(), l.T.tolist()); z1 = l.P[:, 2].max()
    b = C.shell(B, l, lambda a: (1.585 - a['leg']) * 45, .1, .9, .4, even=4)
    def lace(s, dx, up=0.): # a place on the front of the boot: s up the shaft (< 0) or round the instep (0..1)
        f = np.radians(72 * MX(s, 0)); d = np.array([0, np.sin(f), np.cos(f)]); o = np.array([x0 + dx, 13.5 + MX(-s, 0) * 15, 1.5 + 4.0 * MX(s, 0)]) + d * 30; h = tree.ray_cast(Vector(o), Vector(-d)); return np.array(h[0]) + np.array(h[1]) * up
    def boot(T):
        a = T.a; y, z = T.P[:, 1], T.P[:, 2]; x = T.P[:, 0] - x0; p = leather(T, '#35261e', .44); la = a['lega']; fr = (z > 1) & (AB(x) < 6)
        e = np.where(fr & (z < z1 - 8.5), AB(x) - 1.7, 9); m = p.raise_(np.where((AB(x) > 1.7) & (AB(x) < 4.4) & fr & (z < z1 - 8.5), -1, 9), .22, .2); p.lay(m, '#4b372a', .42); p.groove(e, .2, .3); p.stitch(np.where(fr & (z < z1 - 8.5), AB(x) - 4.0, 9), y + z, 0, '#a87c4c')
        q = np.where(y < 15, z + 3.2 - .25 * y, 9); p.seam(q, .2, .25); p.stitch(q - .5, y, 0, '#a87c4c'); p.piping((a['leg'] - 1.62) * 45, .5, '#241a15', 0, .2)
        return p.wear('#7a5a40', .3).grime(.45)
    add('boot', b, boot, 'leather', tris=900, mirror=True)
    tc = C.shell(B, l, lambda a: MX(z1 - 7.4 + .16 * a['y'] - a['z'], 3.4 - a['y']), .5, .8, .35, even=20, edge=10)
    def cap(T): p = gun(T, '#9aa1ac', .3); d = T.P[:, 2] - (z1 - 7.4 + .16 * T.P[:, 1]); p.groove(d - 1.3, .18, .22); return p.wear('#e6eaf0', .25, .2).grime(.45)
    add('toecap', tc, cap, 'metal', tris=230, mirror=True)
    st = C.shell(B, l, lambda a: MN(AB(a['y'] - 21.6) - 1.35, MX(AB(a['y'] - 11.4 - .30 * a['z']) - 1.35, a['z'] - 9.5)), .75, .7, .3, even=10, edge=8)
    def strap(T): p = leather(T, STRAP, .46); return p.wear('#8a6242', .25).grime(.2)
    add('bootstrap', st, strap, 'leather', tris=400, mirror=True)
    bk = []
    for y in (21.6, 11.4): i = np.argmin(AB(st.P[:, 1] - y) + AB(st.P[:, 2] - 1.5) - 3 * (st.P[:, 0] - x0)); n = nrm(np.array([1., 0, .25])); bk.append(frames(st.P[i] + n * .1, frame(n), 3.4, 4.0, .7, .7))
    bk = C.join(*bk); B.rebind(bk); add('bootbuckle', bk, brass, 'metal', tris=130, mirror=True, hi=fine(bk))
    ro = np.linspace(-.52, .78, 7); lc = []
    for i in range(6):
        for s in (1, -1): lc.append(C.tube([lace(ro[i] + (ro[i + 1] - ro[i]) * u, s * 2.3 * (1 - 2 * u), .28 + (.3 if s > 0 else .05) * np.sin(u * np.pi)) for u in np.linspace(0, 1, 5)], .3, 5))
    for q in ro:
        for s in (1, -1): e = lace(q, s * 2.5); n = nrm(lace(q, s * 2.5, 1.) - e); lc.append(C.tube([e - n * .2, e + n * .5, e + n * .6], [.62, .62, .35], 6))
    lc = C.join(*lc); lc.K, lc.W = B.skin(lc.P)
    def laces(T): return Paint(T, '#c9a873', .7).vary(.1, 2).grime(.3)
    add('laces', lc, laces, tris=500, mirror=True, density=.3)
    o = l.P[l.P[:, 1] < 2.4]; hu = o[ConvexHull(o[:, [0, 2]]).vertices][:, [0, 2]]; hu = np.r_[hu, hu[:1]]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(hu, axis=0), axis=1))]; n = 64; u = np.arange(n) / n * per[-1]; out = np.stack([np.interp(u, per, hu[:, i]) for i in (0, 1)], 1); c0 = out.mean(0)
    for _ in range(3): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    lug = (np.arange(n) % 4 < 2) * 1.; ring = []; nn = nrm(np.stack([np.roll(out, -1, 0)[:, 1] - np.roll(out, 1, 0)[:, 1], np.roll(out, 1, 0)[:, 0] - np.roll(out, -1, 0)[:, 0]], 1)); nn *= np.sign((nn * (out - c0)).sum()); lift = .8 * ramp(8, 16, out[:, 1]) ** 1.5
    for g, y, k in ((.0, -.3, 0), (1.0, -.25, .55), (1.3, .3, .55), (1.25, 1.3, .5), (.8, 1.45, 0), (.9, 1.7, 0), (1.25, 1.9, 0), (1.3, 2.9, 0), (1.0, 3.3, 0), (.2, 3.4, 0)): q = out + nn * (g - k * (1 - lug) * 1.6)[:, None]; ring.append(np.stack([q[:, 0], y + lift + .3, q[:, 1]], 1))
    so = C.loft(ring); so.K, so.W = B.skin(so.P)
    def sole(T): y = T.P[:, 1] - .3 - .8 * ramp(8, 16, T.P[:, 2]) ** 1.5; p = Paint(T, '#23211f', .82); p.lay(ramp(1.6, 1.75, y), '#8b6a48', .6); p.stitch(np.where(y > 2.9, y - 3.1, 9), T.P[:, 2] + T.P[:, 0], 0, '#d8ae74'); return p.vary(.08, 4).grime(.45)
    add('sole', so, sole, 'leather', tris=660, mirror=True, density=.6)

def metalarm(B, A, add):
    ax = [0, .15, .35, .6, .85, 1., 1.15, 1.32, 1.55, 1.8, 2.]; ar = [10.4, 10.8, 10.2, 8.6, 7.4, 6.7, 8.0, 8.6, 7.4, 5.4, 4.8]
    rad = lambda t, a: np.interp(t, ax, ar) * (1 + .07 * np.sin(np.radians(a)) * ramp(.7, .2, t) + .05 * np.cos(np.radians(2 * a)) * ramp(1., 1.3, t))
    def put(name, m, paint, bones, tris, mat='metal', **k):
        if isinstance(bones, str): B.rigid(m, bones)
        elif bones is None: along(B, m, A)
        m = C.mirror(m, B); add(name, m, paint, mat, tris=tris, hi=fine(m, 2) if len(m.T) < 9000 else m, **k)
    U = lambda a, c: (a - c) * .16 # degrees to units, near enough
    # core: ribbed sleeve under the plates
    co = A.turn([(.24, 6), (.25, 8.2), (.3, 8.2), (.55, 7.2), (.75, 6.2), (.9, 5.6), (1.0, 5.4), (1.1, 5.8), (1.25, 7.0), (1.45, 6.6), (1.7, 5.1), (1.92, 4.4), (2.03, 4.1), (2.07, 3.2)], 28); co = C.mod(co, None, ('SUBSURF', dict(levels=1, render_levels=1)))
    def core(T): t, a, r = A.of(T.P); p = Paint(T, '#2b2f38', .5, .5); q = AB((t * 29 / 1.5) % 1 - .5) * 1.5; p.groove(q, .34, .4); return p.vary(.1, 4)
    put('armcore', co, core, None, 460, density=.25)
    # a plain ring holds the rubber sleeve
    rg = A.turn([(.275, 8), (.275, 9.4), (.285, 9.75), (.335, 9.75), (.345, 9.4), (.345, 8)], 36)
    def ring(T): return gun(T, '#3c414b', .4)
    put('armring', rg, ring, 'uaL', 300)
    # upper arm: cap in two layers, biceps and triceps plates
    P = A.plate
    c1 = P(rad, lambda t, a: rbox(U(a, 88), (t - .44) * 31, 13.4 + 2.4 * ramp(.6, .25, t), 6.0 + .02 * AB(a - 88), 3.0), .2, .78, -40, 216, lambda t, a: 1.1 - .5 * ramp(.3, .62, t), 1.0, .4, 40, 60)
    c2 = P(rad, lambda t, a: rbox(U(a, 88), (t - .60) * 31 - .02 * AB(a - 88), 11.4, 5.0, 2.0), .34, .86, -20, 196, .35, .9, .35, 36, 50)
    def cap(T): t, a, r = A.of(T.P); p = chrome(T); y = (t - .44) * 31; p.groove(y + 1.8, .22, .35); p.groove(np.where(y > -1.8, AB(U(a, 88)) - 6.2, 9), .2, .35); k = np.hypot(AB(U(a, 88)) - 9.2, y + 3.6); p.lay(ramp(.75, .65, k), '#2c3038', .4, h=-.2); return p.wear('#ffffff', .2, .14).grime(.08)
    def dark(T): return gun(T).wear('#a4abb6', .3, .26).grime(.1)
    put('armcap', c1, cap, 'uaL', 500, density=1.5); put('armcap2', c2, dark, 'uaL', 280)
    bi = P(rad, lambda t, a: rbox(U(a, -8), (t - .74) * 31, 4.6, 5.2, 1.8), .5, .98, -60, 50, .55, .9, .4, 30, 30); tr = P(rad, lambda t, a: rbox(U(a, 186), (t - .74) * 31, 4.8, 5.2, 1.8), .5, .98, 130, 240, .55, .9, .4, 30, 30); bt = C.join(bi, tr)
    def bic(T): t, a, r = A.of(T.P); p = chrome(T); p.groove((t - .84) * 31, .2, .3); return p.wear('#ffffff', .2, .14).grime(.08)
    put('armplates', bt, bic, 'uaL', 420, density=1.2)
    # elbow: ball, two discs with a light
    el = [A.turn([(.86, 4), (.89, 5.6), (.95, 6.5), (1.0, 6.7), (1.05, 6.5), (1.11, 5.6), (1.14, 4)], 28)]
    for sd in (1, -1): X = A.x * sd; c = A.E; el.append(C.loft([[c + X * h + (np.cos(q) * A.z + np.sin(q) * A.d) * r for q in np.arange(32) / 32 * 2 * np.pi] for h, r in ((4.5, 5.0), (7.2, 5.0), (7.7, 4.7), (7.75, 3.9), (7.35, 3.8), (7.35, 3.1), (7.8, 3.0), (8.1, 2.6), (8.1, 1.2), (7.8, 1.0))]))
    el = C.join(*el)
    def elbow(T): q = T.P * [-1, 1, 1] - A.E; r = np.hypot(q @ A.z, q @ A.d); h = AB(q @ A.x); p = gun(T, '#969da8', .28); p.lay((AB(r - 3.45) < .42) & (h > 7), AMBER, .3, 0, glow=.6); p.lay((r < 1.0) & (h > 7), '#22252c', .4); return p
    put('elbow', el, elbow, 'elL', 580, density=1.3)
    # forearm: two long shells with a slot between them, a guard on top
    f1 = P(rad, lambda t, a: rbox(U(a, 100), (t - 1.46) * 29, 10.8 - 3.0 * ramp(1.3, 1.8, t), 9.8, 2.6), 1.08, 1.84, 0, 200, .35, 1.0, .4, 46, 44); f2 = P(rad, lambda t, a: rbox(U(a, -80), (t - 1.48) * 29, 9.4 - 3.0 * ramp(1.3, 1.8, t), 8.8, 2.4), 1.10, 1.84, -190, 30, .1, .9, .4, 44, 40)
    f3 = P(rad, lambda t, a: rbox(U(a, 100), (t - 1.40) * 29, 4.6 - 2.0 * ramp(1.2, 1.65, t), 6.6, 1.4), 1.1, 1.7, 50, 150, 1.45, 1.1, .45, 36, 26)
    def fore(T): t, a, r = A.of(T.P); p = chrome(T); y = (t - 1.46) * 29; a = np.where(a < -100, a + 360, a); p.groove(y - 5.6, .22, .35); p.groove(np.where(y < 5.6, AB(U(a, 100)) - 7.0, 9), .2, .3); p.print_(words('G-04', 120), A.at(1.735, 100., 7.) * [-1, 1, 1], A.d * [1, -1, -1], nrm(A.dir(190.) * [-1, 1, 1]), 3.5, '#2c3038', 4, .4); return p.wear('#ffffff', .2, .14).grime(.08)
    def under(T): t, a, r = A.of(T.P); p = gun(T); p.groove((t - 1.62) * 29, .2, .3); return p.wear('#a4abb6', .3, .26).grime(.1)
    def guard(T): t, a, r = A.of(T.P); p = gun(T, '#3a3f49', .34); y = (t - 1.40) * 29; q = np.hypot(U(a, 100), AB(y) - 4.6); p.lay(ramp(.75, .65, q), BRASS, .25, h=.1); p.groove(np.where(AB(y) < 3, U(a, 100), 9), .3, .4); return p.wear('#a4abb6', .35, .26)
    put('forearm', f1, fore, 'faL', 480, density=1.5); put('forearm2', f2, under, 'faL', 380, density=1.1); put('forearm3', f3, guard, 'faL', 230, density=1.3)
    cu = A.turn([(1.80, 4), (1.80, 5.4), (1.815, 5.8), (1.86, 5.8), (1.87, 5.45), (1.885, 5.45), (1.895, 5.7), (1.95, 5.2), (1.965, 4.8), (1.965, 3)], 36)
    def cuff(T): t, a, r = A.of(T.P); p = gun(T, '#a3aab4', .26); p.groove(np.where(t < 1.87, ((a / 20) % 1 - .5) * 2.0, 9), .18, .3); return p
    put('armcuff', cu, cuff, 'twL', 360)
    # pistons and cables
    ps = []; rods = []
    for a in (-52, -128): ps.append(C.tube([A.at(u, a, r) for u, r in ((.50, 8.6), (.52, 8.6), (.72, 8.0), (.74, 8.0))], [.9, 1.25, 1.25, .95], 12)); rods.append(C.tube([A.at(.72, a, 8.0), A.at(.96, a, 7.0)], .62, 10)); rods.append(C.box([1.9, 1.9, 2.0], A.at(.95, a, 7.0), [np.cross(A.d, A.dir(a)), A.d, A.dir(a)], .4))
    ps = C.join(*ps); put('pistons', ps, dark, 'uaL', 260); put('rods', C.join(*rods), chrome, 'uaL', 240)
    cb = [C.tube([A.at(t, a0 + da * np.sin((t - .3) * 3), r + dr) for t, r in zip(np.linspace(.36, 1.32, 14), np.interp(np.linspace(.36, 1.32, 14), [.36, .44, .75, 1.0, 1.2, 1.32], [7.6, 9.4, 8.6, 8.9, 8.9, 8.0]))], w, 8) for a0, da, dr, w in ((-78, 5, 0, .85), (-92, -4, .5, .95), (-105, 6, .1, .8))]
    def cable(T): t, a, r = A.of(T.P); p = Paint(T, '#262321', .55); p.lay(a < -99, '#7a2a24', .5); p.lay(a > -84, '#a9762f', .5); p.groove(((t * 29) % 1 - .5), .2, .25); m = MX(ramp(.7, .5, AB(t - .62) * 31), ramp(.7, .5, AB(t - 1.16) * 29)); p.lay(m, CHROME, .3, 1); return p.vary(.08, 3)
    put('cables', C.join(*cb), cable, None, 520, 'leather')

def hands(B, R, H):
    import human as HU # where the finger joints lie
    hd = C.Hand(B); J = lambda n: HU.stand_joint(B, n + '.L'); J2 = lambda n: HU.stand_joint(B, n + '.L:t'); wr, mid = J('wrist'), J('finger3-1'); fwd = nrm(mid - wr); acr = nrm(J('finger2-1') - J('finger5-1')); palm = nrm(np.cross(fwd, acr))
    # left: a leather glove
    g = hd.bare(1.70); g.P = g.P + g.N * (.18 + .5 * ramp(1.9, 1.75, B.at(g)['arm']))[:, None]; g = C.rim(g, .35, .15, .4)
    J1 = [J(f'finger{f}-1') for f in range(2, 6)]
    def glove(T):
        p = leather(T, '#4a3021', .46); a = T.a; q = T.P - wr; dors = (T.N @ -palm) > .25; u = q @ fwd; k = np.linalg.norm(mid - wr); x = (T.P - mid) @ acr; m = p.raise_(np.where(dors, rbox(x - .2, u - k + .4, 5.0, 1.5, .8), 9), .3, .2); p.lay(m, '#2a2019', .5); p.stitch(np.where(dors, rbox(x - .2, u - k + .4, 5.0, 1.5, .8) - .4, 9), x + u, 0, '#c4935a')
        for s in (-1.4, 1.4): p.seam(np.where(dors & (u < k - 2.4) & (u > 1), x - s, 9), .14, .18)
        p.piping((a['arm'] - 1.98) * 27, .3, '#2a2019', 0, .15); return p.wear('#7a5438', .25).grime(.05)
    G = Piece('glove', g, glove, 'leather', tris=1300, density=1.3); G.side = 'L'; H.append(G)
    # right: the metal hand. a dark inner hand, plates on every joint of every finger, turned knuckles
    h = hd.bare(1.88); h.P = h.P + h.N * .12; h = C.rim(h, .3, .15, .4)
    def inner(T): p = Paint(T, '#23262d', .5, .5); p.weave('rib', .35, 1.4); return p.vary(.1, 3).wear('#6d7480', .25)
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
    x = (b.P - mid) @ acr; v = MX(rbox(x + .3, u_ - k * .56, 3.9 + .12 * (u_ - k * .56), k * .36, 1.2), (.25 - dor) * 3); m = C.cut(b, v, B); m = C.smoothedge(m, 8); m.P = C.laplace(m, m.P, 12, pin=C.isedge(m)); m.P += m.N * .7; lay.append(C.rim(m, .6, .25, .5)); pl = C.join(*lay)
    def plates(T): p = chrome(T, CHROME, .22); q = T.P * [-1, 1, 1] - wr; u, x = q @ fwd, (T.P * [-1, 1, 1] - mid) @ acr; bk = u < k * .94; [p.groove(np.where(bk, x - c, 9), .16, .25) for c in (-2.1, .1, 2.3)]; return p.wear('#ffffff', .2, .14)
    G = Piece('handplates', pl, plates, 'metal', tris=1150, density=1.5); G.side = 'R'; H.append(G)
    kn = []
    for f in range(2, 6): c = J(f'finger{f}-1') - palm * 1.35; kn.append(C.tube([c - acr * 1.15, c - acr * 1.0, c + acr * 1.0, c + acr * 1.15], [1.0, 1.3, 1.3, 1.0], 12)); [kn.append(C.tube([J(f'finger{f}-{i}') - palm * .55 + acr * s * w for s, w in ((-1, 1.25), (-1, 1.1), (1, 1.1), (1, 1.25))], [.6, .82, .82, .6], 8)) for i in (2,)]
    kn = C.join(*kn); kn.K, kn.W = B.skin(kn.P)
    def knuck(T): return gun(T, '#8a919c', .26).wear('#ffffff', .25, .15)
    G = Piece('knuckles', kn, knuck, 'metal', tris=380, density=1.3, hi=fine(kn, 2)); G.side = 'R'; H.append(G)

SEAMS = [.38, .62]
def tail(T):
    """the coat below the belt. u: from its left front edge round the back to its right front edge, v: down"""
    x, y = T.u * 70, T.v * 90; p = wool(T); e = MN(x, 70 - x); b = 90 - y; gold = '#e0b880'; thr = '#d8ae74'; p.lay(ramp(4.6, 4.4, b), SAND2, .75, h=.1); p.stitch(b - 4.9, x, 0, gold); p.lay(ramp(2.4, 2.2, e), SAND2, .75, h=.1); p.stitch(e - 2.8, y, 0, gold)
    c = x - 35; p.seam(c, .22, .25); p.stitch(np.where(y < 40, c, 9), y, .55, thr); p.shade(-.16 * np.exp(-AB(np.where(y > 40, MN(c, 0) * -1, 9)) / .8) * (c < 0)); p.stitch(np.where(y > 40, c - 1.1, 9), y, 0, thr); p.stitch(np.where((c > -.2) & (c < 1.4), y - 40 + c * .5, 9), c, 0, thr) # the seam of the back opens into a vent
    for s in SEAMS: p.seam(x - 70 * s, .2, .2); p.stitch(x - 70 * s, y, .5, thr)
    for s in (12.5, 57.5): q = rbox(x - s, y - 22, 5.4, 2.5, .8); m = p.raise_(q, .3, .25); p.lay(m, SAND2, .75); p.stitch(np.where(q < .5, q + .6, 9), x + y, 0, thr)
    T.P = np.stack([x + 300, -y, 0 * x], 1); return p.vary(.05, 10).shade(-.15 * ramp(20, 0, b))
def lining(T): p = Paint(T, RUST, .5); p.weave('twill', .5, 1); return p.vary(.08, 6)
def tight(out, rects, G=400, pad=1):
    """lays the islands of the atlas closer together than Blender's packer does: largest first, each at the lowest free place, upright or on its side, at the largest common scale that still fits"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.ndimage import binary_dilation; from scipy.fft import rfft2, irfft2; import build
    isl = []
    for j, u in enumerate(out):
        n = len(u); _, inv = np.unique(np.round(u.reshape(-1, 2) * 65535).astype(int), axis=0, return_inverse=True); c = inv.reshape(-1, 3); m = c.max() + 1; g = coo_matrix((np.ones(n * 2), (np.r_[c[:, 0], c[:, 1]], np.r_[c[:, 1], c[:, 2]])), (m, m)); l = connected_components(g, False)[1][c[:, 0]]
        for k in np.unique(l): t = np.where(l == k)[0]; isl.append((j, t, u[t]))
    for j, r in enumerate(rects): isl.append((-1 - j, None, np.array([[[r[0], r[1]], [r[2], r[1]], [r[2], r[3]]], [[r[0], r[1]], [r[2], r[3]], [r[0], r[3]]]])))
    isl = [(j, t, q - q.reshape(-1, 2).min(0)) for j, t, q in isl]; ext = [q.reshape(-1, 2).max(0) for *_, q in isl]; order = np.argsort([-(e[0] * e[1]) ** .5 - e.max() * .6 for e in ext]); raster = build.Q.raster
    def shape(q, s, turn): # a quarter turn keeps the picture the right way round: (u, v) -> (h - v, u)
        q = q * s; q = np.stack([q[..., 1].max() - q[..., 1], q[..., 0]], -1) if turn else q; w, h = (np.ceil(q.reshape(-1, 2).max(0) * G) + 2 * pad + 1).astype(int); S = max(w, h); ids, _ = raster((q.reshape(-1, 2) * G + pad) / S, np.arange(len(q) * 3).reshape(-1, 3), S); return q, binary_dilation(ids >= 0, np.ones((3, 3)), iterations=pad)[:h, :w]
    def lay(s):
        full = np.zeros((G, G), np.float32); F = None; res = {}
        for i in order:
            j, t, q = isl[i]; best = None
            for turn in ((0,) if j < 0 else (0, 1)):
                p, m = shape(q, s, turn); h, w = m.shape
                if h > G or w > G: continue
                if F is None: F = rfft2(full, (2 * G, 2 * G))
                K = irfft2(F * np.conj(rfft2(m.astype(np.float32), (2 * G, 2 * G))), (2 * G, 2 * G))[:G - h + 1, :G - w + 1]; y, x = np.where(K < .5)
                if len(y): k = np.argmin((y + h) * 1. + x * .02); c = (y[k] + h) + x[k] * .02; best = (c, x[k], y[k], p, m) if best is None or c < best[0] else best
            if best is None: return None
            _, x, y, p, m = best; full[y:y + m.shape[0], x:x + m.shape[1]] = MX(full[y:y + m.shape[0], x:x + m.shape[1]], m); F = None; res[i] = (p + (np.array([x, y]) + pad) / G)
        return res
    ar = sum(np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])).sum() / 2 for *_, q in isl); got = None; s = (.66 / ar) ** .5
    for _ in range(9):
        got = lay(s)
        if got is not None or s < 1.02: break
        s *= .965
    print(f'islands {len(isl)}, closer by {s:.2f}, cover {ar * s * s:.0%}, fits {got is not None}')
    if got is None: return out, rects
    out = [u.copy() for u in out]; rects = [list(r) for r in rects]
    for i, q in got.items():
        j, t, _ = isl[i]
        if j >= 0: out[j][t] = q
        else: a = q.reshape(-1, 2); rects[-1 - j] = [float(a[:, 0].min()), float(a[:, 1].min()), float(a[:, 0].max()), float(a[:, 1].max())]
    return out, rects
import sys, build
if '--quick' not in sys.argv and not hasattr(build, 'unwrap0'): # only for this costume; a sharper picture from the same 2048 square
    build.unwrap0 = build.unwrap
    def _unwrap(ms, dens, flats, *a, **k): u = build.unwrap0(ms, dens, flats, *a, **k); return tight(*u) if any(f.paint is tail for f in flats) else u
    build.unwrap = _unwrap
