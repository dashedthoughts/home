# RIN, courier and street brawler. A cropped, boxy lime jacket worn open, a sling bag, short grey shorts over graphite tights, knee guards, heavy trainers.
import numpy as np
from scipy.spatial import cKDTree, ConvexHull
import cloth4 as C
from cloth4 import ramp, nrm
from paint4 import Paint, words, drawn
from build import Piece
import human
MX, AB = np.maximum, np.abs
LIME, BLACK, COAL, GRAPH, GRAPH2, ASH, ASH2, WHITE, SILVER, ORANGE, STEEL, SHORT, THREAD, LIME2 = '#b6e34a', '#16181d', '#23262d', '#5a6580', '#303644', '#8e939b', '#6e737c', '#e4e6e4', '#d3dce0', '#ff7a2a', '#9aa3ad', '#343944', '#a4adb8', '#a8d43e'

# ---------------------------------------------------------------- small tools
def ribs(p, x, step, h=.2, m=1.): k = AB(np.sin(x / step * np.pi)); p.h += h * k * m; p.ao *= 1 - .4 * (1 - k) ** 3 * m; return p.shade((k - .6) * .5 * m)
def steps(L, n, closed=True): # n points at equal steps along a line
    L = np.r_[L, L[:1]] if closed else L; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + closed)[:n]; return np.stack([np.interp(t, s, L[:, i]) for i in range(L.shape[1])], 1)
def soft(X, n):
    for _ in range(n): X = np.r_[X[:1], X[1:-1] * .5 + (X[2:] + X[:-2]) * .25, X[-1:]]
    return X
def ribbon(L, out, w, t): # a flat strap along L; out: which way its face looks
    d = nrm(np.gradient(L, axis=0)); s = nrm(np.cross(d, out)); n = np.cross(s, d); b = t * .4; return C.loft([[p + s[i] * x + n[i] * y for x, y in ((-w, 0), (-w, t - b), (-w + b, t), (0, t + .05), (w - b, t), (w, t - b), (w, 0))] for i, p in enumerate(L)])
def fixed(m, bd, **k): m.K = np.zeros((len(m.P), 4), int); m.W = np.zeros((len(m.P), 4)); [(m.K.__setitem__((slice(None), i), bd.bone[b]), m.W.__setitem__((slice(None), i), w)) for i, (b, w) in enumerate(k.items())]; return m
def parted(m, k): return C.join(m.take(k(m.P[m.T].mean(1))), m.take(~k(m.P[m.T].mean(1)))) # a closed band is cut in two so that it can be laid flat
def wrap(B, src, rows, n, X, own=lambda p: p[:, 0] > 0): # a clean band round a leg, lying on src. rows: (height, how far off), a height may differ round the leg
    P = src.P[own(src.P)]; A = np.array([X, 0, 0]); t = np.linspace(-np.pi, np.pi, n, endpoint=False); f = lambda P: np.arctan2(P[:, 0] - X, P[:, 2]); e = np.concatenate([np.stack([f(P) + o, P[:, 1] / 8], 1) for o in (-2 * np.pi, 0, 2 * np.pi)]); r = np.tile(np.hypot(P[:, 0] - X, P[:, 2]), 3); tr = cKDTree(e); rg = []
    for y, o in rows: y = np.broadcast_to(y, (n,)); d, i = tr.query(np.stack([t, y / 8], 1), 8); w = 1 / (d + .02); q = (r[i] * w).sum(1) / w.sum(1); q = q * .5 + (np.roll(q, 1) + np.roll(q, -1)) * .25 + o; rg.append(np.stack([X + np.sin(t) * q, y, np.cos(t) * q], 1))
    rg = np.roll(np.array(rg), -(n // 4), 1); ms = [C.loft(h, closed=False, caps=False) for h in (rg[:, :n // 2 + 1], np.concatenate([rg[:, n // 2:], rg[:, :1]], 1))] # front and back halves
    for m in ms:
        if (m.N * (m.P - A) * [1, 0, 1]).sum() < 0: m.T = m.T[:, ::-1]
    m = C.join(*ms); m.K, m.W = B.skin(m.P, src=src); return m
def dense(m, bd): O = np.zeros((len(m.P), 29)); np.add.at(O, (np.arange(len(m.P))[:, None], m.K), m.W); return O
def sparse(m, O): m.K = np.argsort(-O, 1)[:, :4]; m.W = np.take_along_axis(O, m.K, 1); m.W /= np.maximum(m.W.sum(1, keepdims=True), 1e-9); return m
def bend(v): return np.clip(1 - 2 * v, 0, 1), 1 - AB(2 * v - 1), np.clip(2 * v - 1, 0, 1) # upper, half bone, lower
def sleeved(m, B): # a wide sleeve bends over a long stretch, so that its inner side never folds through itself. trunk -> shoulder -> arm -> half bone -> forearm
    O = dense(m, B); b = B.bone; arms = [b[n + q] for n in ('sh', 'ua', 'el', 'fa', 'tw', 'ha') for q in 'RL']; O[:, arms] = 0; O[:, b['C']] += 1e-4; O /= O.sum(1, keepdims=True)
    S, E, Hn = B.R['SL'], B.R['EL'], B.R['HL']; d = nrm(E - S); e = np.array([-d[1], d[0], 0]); fl = np.linalg.norm(Hn - E)
    for q, g in (('L', 1), ('R', -1)):
        M = m.P * [g, 1, 1]; own = M[:, 0] > 0; v = M - S; t, c = v @ d, v @ e; u = ramp(-8, 7, t) * ramp(-12.4, -5.8, c) * MX(ramp(13, 5.5, AB(M[:, 2] - .5)), ramp(9, 17, t) * ramp(-9, -6, c)) * own; lo, mi, hi = bend(u); s_ = (M - E) @ d; w = M - E - np.outer(s_, d); r = np.linalg.norm(w, axis=1); k = np.clip(w[:, 2] / np.maximum(r, .1), -1, 1); L = 8.8 + 2.6 * k; a1, a2, a3 = bend(np.clip(s_ / (2 * L) + .5, 0, 1)); tw = C.sm((s_ - 6) / (fl * .59))
        O = O * np.where(own, lo, 1)[:, None]; O[:, b['sh' + q]] += mi * own; h = hi * own; O[:, b['ua' + q]] += h * a1; O[:, b['el' + q]] += h * a2; O[:, b['fa' + q]] += h * a3 * (1 - tw); O[:, b['tw' + q]] += h * a3 * tw
    return sparse(m, O)
def fewer(m, tris, care, k=.12): # fewer triangles as C.reduce does it, but where care is 1 (joints that bend) they stay small
    o = C.obj(m); vg = o.vertex_groups.new(name='w'); [vg.add([i], float(1 - .9 * c), 'REPLACE') for i, c in enumerate(care)]; q = o.modifiers.new('d', 'DECIMATE'); q.ratio = tris / len(m.T); q.use_collapse_triangulate = True; q.vertex_group = 'w'; q.vertex_group_factor = k; r = C.back(o, None, bind=False)
    d, i = cKDTree(m.P).query(r.P, 3); w = 1 / (d + .02); O = np.zeros((len(r.P), 29)); np.add.at(O, (np.broadcast_to(np.arange(len(r.P))[:, None, None], i.shape + (4,)), m.K[i]), m.W[i] * w[:, :, None]); return sparse(r, O)
def kneed(m, B, k=None): # the same for the knee: in front the half bone holds a whole hand's breadth, so what sits on it stays on it
    O = dense(m, B); b = B.bone
    for q, g in (('L', 1), ('R', -1)):
        K = B.R['KL']; M = m.P * [g, 1, 1]; s_ = K[1] - M[:, 1]; own = (M[:, 0] > 0) & (AB(s_) < 16) & (np.hypot(M[:, 0] - K[0], M[:, 2]) < 16); f = ramp(-4.5, 5, M[:, 2]); v = np.clip(s_ / 18.6 + .5, 0, 1); vf = np.clip(np.sign(s_) * np.clip((AB(s_) - 4.4) / 5.0, 0, 1) * .5 + .5, 0, 1); lo, mi, hi = bend(v * (1 - f) + vf * f)
        O[own] = 0; O[own, b['th' + q]] = lo[own]; O[own, b['kn' + q]] = mi[own]; O[own, b['sn' + q]] = hi[own]
    return sparse(m, O)
def hipped(m, B): # shorts and tights at the hip: the front gives over a long way when the thigh comes up, so belly and thigh do not fold into each other
    O = dense(m, B); b = B.bone; Q = B.R['QL']; T_ = O[:, [b['P'], b['B'], b['C']]]; T_ = T_ / np.maximum(T_.sum(1, keepdims=True), 1e-6); T_[T_.sum(1) < .5] = [1, 0, 0]
    x, y, z = AB(m.P[:, 0]), m.P[:, 1], m.P[:, 2]; k = np.clip(z / 9, -1, 1); L = 10.5 + 2.5 * np.maximum(k, 0); v = C.sm(np.clip((Q[1] - 1.5 - y) / (2 * L) + .5, 0, 1)) * ramp(-.5, 4.5, x + np.maximum(0, 88.5 - y) * .9); own = (y < 112) & (y > 74); lo, mi, hi = bend(v); O[own] = 0
    for i, n in enumerate(('P', 'B', 'C')): O[own, b[n]] = (T_[:, i] * lo)[own]
    for q, g in (('L', 1), ('R', -1)): o = own & (m.P[:, 0] * g > 0); O[o, b['hi' + q]] = mi[o]; O[o, b['th' + q]] = hi[o]
    return sparse(m, O)
def ankled(m, B): # a high shoe gives way at the ankle: its top goes with the shin
    O = np.zeros((len(m.P), 29)); b = B.bone; O0 = dense(m, B); n = ramp(9.5, 15.5, m.P[:, 1]) * .9
    for q, g in (('L', 1), ('R', -1)): own = m.P[:, 0] * g > 0; to = O0[:, b['to' + q]] * ramp(9, 5, m.P[:, 1]); O[own, b['sn' + q]] = n[own]; O[own, b['to' + q]] = to[own]; O[own, b['ft' + q]] = np.clip(1 - n - to, 0, 1)[own]
    return sparse(m, O)
def oval(y, rx, z, rz, e=2.5, n=64): t = np.linspace(0, 2 * np.pi, n, endpoint=False); f = lambda v: np.sign(v) * AB(v) ** (2 / e); return np.stack([rx * f(np.sin(t)), np.full(n, y), z + rz * f(np.cos(t))], 1)

# ---------------------------------------------------------------- materials
def web(col=BLACK): # woven strap
    def f(T): p = Paint(T, col, .7); p.weave('twill', .35, 1.3); return p.vary(.08, 4).wear('#5a606c', .35)
    return f
def metal(col=STEEL): return lambda T: Paint(T, col, .32, 1.).vary(.1, 3).wear('#e8ecf2', .7, .2).scratch(.5)

def make(B):
    R = B.R; Ny = R['N'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k)); left = lambda m: m.take(m.P[m.T][:, :, 0].mean(1) > 0)
    # ---- top and tights in one
    s = C.shell(B, B.suit, lambda a: MX(MX(a['y'] - Ny - 5.4 + .12 * a['z'] + 1.1 * ramp(-1, 4, a['z']), np.where(a['aw'] > .02, (a['arm'] - .16) * 28, -9)), np.where(a['lw'] > .5, (a['leg'] - 1.84) * 44, -9)), .2, .5, .2, even=3)
    def suit(T):
        a = T.a; p = Paint(T, GRAPH, .55); leg, la, up, ang, y = a['leg'], a['lega'], a['up'], a['ang'], a['y']; on = a['lw'] > .5; top = ~on & (up > .2)
        p.weave('knit', .4, .7); w = lambda f: np.where(on, f, 9)
        # tights: darker textured panels at the back of the leg and down the shin, a lime side seam
        q = w(MX((112 - AB(la) + 16 * np.sin(leg * 3.1)) * .1, -9)); m = p.raise_(q, .18, .2); p.lay(m, GRAPH2, .75); p.weave('hex', .6, 1.4, m); p.stitch(q + .4, y, 0, '#7d8798')
        q = w(MX((AB(la) - 26 + 60 * AB(leg - 1.5)) * .1, AB(leg - 1.5) * 44 - 14)); m = p.raise_(q, .2, .2); p.lay(m, '#565f70', .5); p.weave('rib', .5, 1.2, m)
        q = w(MX((AB(la - 6) - 34) * .13, AB(leg - .62) * 44 - 9 + .1 * AB(la - 6))); m = p.raise_(q, .2, .2); p.lay(m, '#565f70', .5); p.weave('hex', .75, 1.3, m)
        p.piping(w((la - 88) * .11), .42, LIME, 0, .12, .5)
        # the top: close, black, high neck with a zip
        p.lay(top, BLACK, .6); q = np.where(top, MX(AB(AB(ang) - 78) - 24, up - .86) * .14, 9); m = p.raise_(q, -.12, .2); p.lay(m, COAL, .8); p.weave('hex', .55, 1.2, m)
        z = np.where(top & (a['z'] > 0), AB(a['x']) , 9); 
        for c in (.40, .52): p.seam(np.where(top & (AB(ang) < 54), (up - c - .0010 * AB(ang)) * 48, 9), .16, .2)
        p.lay(ramp(1.0, .85, z) * (up > .74), COAL, .6, h=.12); p.lay((z < .28) * (up > .74) * (np.sin(y * 9) > -.2), STEEL, .35, .9, h=.12); p.lay(np.where(top, ramp(.1, -.1, MX(AB(y - Ny - 3.3) - .16, 0)), 0), LIME, .5)
        return p.vary(.07, 6).grime(.12)
    K_ = R['KL'][1]; kneed(s, B); hipped(s, B); O = dense(s, B); ar_ = [B.bone[n + q] for n in ('sh', 'ua') for q in 'RL']; k = (s.P[:, 2] > 2) & (AB(s.P[:, 0]) < 15) & (s.P[:, 1] > 112); O[k, B.bone['C']] += O[k][:, ar_].sum(1); O[np.ix_(k, ar_)] = 0; sparse(s, O); # the chest of the top stays with the chest, as the jacket over it does
    s.P += s.N * (.45 * ramp(Ny - 9, Ny - 4, s.P[:, 1]) * ramp(11, 8, AB(s.P[:, 0])))[:, None]
    def seen(a): x, y, z = AB(a['x']), a['y'], a['z']; tor = np.minimum(np.minimum(y - 118.4, Ny - 1.0 - y), np.minimum(MX(x - 9.5, 1. - z), MX(MX(Ny - 7.0 - y, -4. - z), x - 9.5))); hips = np.where(a['lw'] > .25, (.21 - a['leg']) * 44, np.minimum(9, 108.0 - y)); hips = np.where(y < 109, np.where(a['aw'] > .1, -9, hips), -9); kn_ = np.where(a['lw'] > .5, 8.5 - AB(y - K_ - .4), -9); return MX(MX(tor, np.where(a['aw'] > .12, 4., -9)), MX(hips, kn_)) # above 0: under something else
    add('suit', C.cut(s, seen, B), suit, tris=1700)
    # ---- jacket: a boxy form is modelled first, then the cloth is let go and finds its folds
    HEM = 117.; fr = lambda y: 4.7 + 1.7 * ramp(132, 117, y) + 1.4 * ramp(138, 146, y)
    tor = C.loft([oval(*q) for q in ((HEM - 1, 15.0, 3.4, 11.4), (HEM + .6, 15.6, 3.4, 11.8), (HEM + 3, 17.4, 3.6, 13.6), (HEM + 7, 18.2, 3.6, 14.4), (131, 18.4, 3.6, 14.4), (137, 18.2, 2.4, 12.8), (142, 16.8, 1.2, 10.6), (146, 13.6, .4, 8.8), (149.4, 9.4, 0, 7.4), (151, 7.5, 0, 6.5))])
    wr = 1.70; EH = R['HL'] - R['EL']; ax = steps(np.array([[10, 141.4, 0], R['SL'] + [0, .3, 0], (R['SL'] + R['EL']) / 2, R['EL'], R['EL'] + EH * .5, R['EL'] + EH * .8, R['EL'] + EH * .9]), 40, False); t = np.linspace(0, 1, 40); rad = np.interp(t, [0, .15, .35, .6, .8, .89, .95, 1], [6.9, 6.8, 6.4, 6.0, 6.0, 5.8, 4.3, 3.7]); ax = soft(ax, 6); ax[:, 2] -= .9 * np.exp(-((t - .57) / .16) ** 2); sl = C.tube(ax, rad, 28)
    j = C.remesh(C.join(tor, sl, C.mirror(sl, B)), B, .75, 8)
    def jf(a): P = a['P']; neck = 1 - np.hypot(P[:, 0] / 8.4, (P[:, 2] - .6) / 7.8); return MX(MX(np.where(P[:, 1] > 140, neck * 8, -9), np.where(P[:, 2] > 0, fr(P[:, 1]) - AB(P[:, 0]), -9)), MX(np.where(a['aw'] < .5, HEM - P[:, 1], -9), np.where(a['aw'] > .5, (a['arm'] - wr) * 26, -9)))
    j = C.smoothedge(C.cut(j, jf, B), 8); a = B.at(j); e = C.isedge(j); on = a['aw'] > .5; zipv = e & ~on & (a['y'] < 142) & (a['y'] > HEM + .5) & (a['z'] > 3)
    hold = MX(MX(ramp(141, 146, a['y']) * (AB(a['x']) < 14) * .9, e * np.where(zipv, .5, 1.)), MX(ramp(1.62, 1.68, a['arm']) * on, ramp(HEM + 2, HEM + .5, a['y']) * ~on))
    hm = steps(oval(HEM, 15.3, 3.4, 11.6), 96); k = (hm[:, 2] < 0) | (AB(hm[:, 0]) > fr(HEM)); hm = np.roll(hm, -np.where(k & ~np.roll(k, 1))[0][0], 0)[:k.sum()]; d = nrm(hm - [0, HEM, 3.4])
    j = C.drape(B, j, hold, over=s, frames=28, shrink=-.10, stiff=20, gravity=.5); j.P = C.laplace(j, j.P, 1); C.outside(j, s, .6); zl = []; d_ = nrm(R['EL'] - R['SL']); e_ = np.array([-d_[1], d_[0], 0])
    for g in (1, -1): # the empty sleeves have sagged: put them back round the arm, folds and all
        M = j.P * [g, 1, 1] - R['SL']; t_, c_ = M @ d_, M @ e_; k = on & (M[:, 0] > -8); G_ = np.arange(4, 50, 2.); mid_ = lambda v: np.array([np.percentile(v[k & (AB(t_ - q) < 2.5)], [4, 96]).mean() if (k & (AB(t_ - q) < 2.5)).sum() > 9 else 0 for q in G_]); u_ = ramp(8, 18, t_) * k
        for v, ax_ in ((c_, e_ * [g, 1, 1]), (M[:, 2], np.array([0, 0, 1.]))): j.P -= np.outer(np.interp(t_, G_, soft(mid_(v)[:, None], 2)[:, 0]) * u_, ax_)
        M = j.P * [g, 1, 1] - R['SL']; t_ = M @ d_; q = M - np.outer(t_, d_); q[:, 0] *= g; j.P -= q * (.10 * np.exp(-((t_ - 30) / 9) ** 2) * k)[:, None]
    M = AB(j.P[:, 0]); s_ = (j.P * [1, 1, 1] * np.stack([np.sign(j.P[:, 0]), M * 0 + 1, M * 0 + 1], 1) - R['EL']) @ d_; w_ = on * np.maximum(np.exp(-(s_ / 8.5) ** 2) * ramp(-2, 2.5, j.P[:, 2]), .9 * np.exp(-(s_ / 7) ** 2)); q = C.laplace(j, j.P, 60); j.P += (q - j.P) * (.9 * w_)[:, None]; j.P[:, 2] -= .16 * w_ * np.maximum(j.P[:, 2], 0); j.P += (C.laplace(j, j.P, 14) - j.P) * (.7 * on * ramp(9, 13, s_))[:, None] # the crook of the elbow is calm and close, or the folds cut into each other when the arm shuts
    zl = []
    for sd_ in (1, -1): # the front edges hang in one clean line
        k = np.where(zipv & (j.P[:, 0] * sd_ > 0))[0]; y = (j.P[k, 1] - 130) / 13; X = np.concatenate([j.P, j.N], 1); fit = [np.polyfit(y, X[k, i], 4) for i in range(6)]; at = lambda y: np.stack([np.polyval(c, (y - 130) / 13) for c in fit], 1); D = (at(j.P[k, 1]) - X[k])[:, :3] * [1, 0, 1]; d, i = cKDTree(j.P[k]).query(j.P); j.P += D[i] * np.exp(-(d / 2.5) ** 2)[:, None]; y = np.linspace(HEM + .2, 142.6, 34); q = at(y); q[:, 1] = y; n = nrm(q[:, 3:]); ed = hm[[0, -1]][np.argmin(hm[[0, -1], 0] * -sd_)]; dn = np.array([[ed[0], HEM + a, ed[2] + b] for a, b in ((-3.7, .9), (-2.6, 1.5), (-1.2, 1.7), (.2, 1.5))]); q = soft(np.r_[dn, q[4:, :3]], 3); zl.append((q, nrm(np.r_[np.tile(n[4], (4, 1)), n[4:]]), sd_))
    cr = C.crotch(B, j); C.slim(B, j, 6.6, .8); C.sleevefolds(B, j, .9, 6.2); B.rebind(j, 6); sleeved(j, B); C.armhole(B, j, top=(-9, 7), mid=(-8, 9), low=(-3.5, 9), at=cr); jh = j; zt = cKDTree(j.P[zipv]); zd = lambda P: zt.query(P)[0]
    def cloth(T, col): p = Paint(T, col, .7); p.weave('ripstop', .5, .55); return p
    def cat(d, k): # our own badge: a cat's head with a bolt struck through it
        S = lambda l: [(x * k, y * k) for x, y in l]; d.polygon(S([(28, 28), (84, 62), (172, 62), (228, 28), (246, 124), (222, 180), (170, 214), (128, 222), (86, 214), (34, 180), (10, 124)]), fill=255); d.polygon(S([(42, 52), (74, 74), (38, 104)]), fill=0); d.polygon(S([(214, 52), (182, 74), (218, 104)]), fill=0)
        d.polygon(S([(150, 40), (96, 138), (130, 138), (102, 240), (178, 118), (142, 118), (178, 40)]), fill=0); d.polygon(S([(40, 124), (86, 138), (82, 160), (54, 156)]), fill=0); d.polygon(S([(216, 124), (176, 138), (174, 160), (202, 156)]), fill=0)
    def jacket(T):
        a = T.a; p = cloth(T, LIME2); arm, aa, y, x, z, ang = a['arm'], a['arma'], a['y'], a['x'], a['z'], a['ang']; on = a['aw'] > .5; off = lambda f: np.where(on, 9, f); onn = lambda f: np.where(on, f, 9)
        # black gores under the arms and along the inner sleeve, elbow patches
        q = off(MX(AB(AB(ang) - 88) * .3 - 4.6 + .25 * (y - 122), y - 128)); p.lay(ramp(.1, -.1, q), COAL, .7); p.seam(q, .2, .2); p.stitch(q - .1, y, .5)
        g = C.gusset(B, T.P, cr, 15, 8.5); p.lay(ramp(.1, -.1, g), COAL, .75); p.seam(g, .2, .2); p.stitch(np.where(g > 0, g - .6, 9), y + z, 0, '#5c7a1a') # the same black cloth goes on over the pit of the arm
        el = onn(MX(AB(arm - 1.04) * 27 - 6.5, AB(AB(aa) - 150) * .12 - 5)); m = p.raise_(el, .35, .3); p.lay(m, COAL, .75); p.weave('hex', .7, 1.4, m); p.stitch(el + .45, y + z, 0, '#7f8894')
        for c in (.30,): p.seam(onn((arm - c) * 28), .22, .25); p.stitch(onn((arm - c) * 28), z, .5)
        p.seam(onn((arm - 1.36) * 26), .2, .22); p.stitch(onn((arm - 1.36) * 26), z, .5)
        # reflective tape
        for d in (off(y - 122.4), onn((arm - .62) * 28)): m = p.raise_(AB(d) - 1.75, .1, .1); p.lay(m, BLACK, .6); m = ramp(1.2, 1.1, AB(d)); p.lay(m, SILVER, .4, .2, h=.05); p.weave('hex', .35, .8, m)
        e = off(zd(T.P)); p.stitch(e - 2.2, y, 0, '#5c7a1a')
        p.print_(drawn(256, 256, cat), [-1.5, 131.4, -9], [-1, 0, 0], [0, 1, 0], 13.4, BLACK, 9, .5, h=.05)
        C.foldpaint(p, j, .9); C.underarm(p, B, cr, .85, 4, 11, (7, 12), 14)
        return p.vary(.08, 8).wear('#dcf59a', .1).grime(.04)
    
    # black saddle over the shoulders with a free storm edge, front and back
    def sad(a): x = AB(a['x']); low = np.where(a['z'] > 0, 137.2 + .16 * x, 138.6 + .13 * AB(x - 9)); return MX(MX(low - a['y'], 1.9 - zd(a['P'])), np.where(a['aw'] > .1, (a['arm'] - .27) * 28, -9))
    sd = C.shell(B, j, sad, .8, 1.1, .25, even=6, edge=10); sd.K, sd.W = B.skin(sd.P, src=j); j2 = j.copy(); j2.P -= j.N * (.55 * ramp(.3, -.5, sad(B.at(j))) + .5 * ramp(-1, -3, sad(B.at(j))))[:, None]; jh = C.rim(C.smoothedge(C.cut(j2, -sad(B.at(j)) - 2.2, B), 3), .7, .3, 1.2); M = np.c_[AB(jh.P[:, 0]), jh.P[:, 1:]]; s_ = (M - R['EL']) @ d_; add('jacket', fewer(jh, 4850, np.maximum(np.exp(-(s_ / 7.5) ** 2) * (M[:, 0] > 24), .6 * np.exp(-(((M - R['SL']) @ d_ - 8) / 7) ** 2 - (((M - R['SL']) @ e_ + 8) / 5) ** 2))), jacket, two=True, density=1.2, hi=jh, keep=True) # nothing of the jacket is left under the saddle to come through it
    def saddle(T): p = cloth(T, COAL); f = sad(T.a); p.stitch(f + .55, T.a['x'] + T.a['z'], 0, '#8a94a0'); p.stitch(f + 1.2, T.a['x'] + T.a['z'], 0, '#8a94a0'); return p.vary(.1, 6).wear('#59606c', .3)
    add('saddle', sd, saddle, tris=900, two=True)
    # zip along both edges, taped
    zp = C.join(*[ribbon(q + n * .12 + np.outer(np.full(34, -.25 * g), [1, 0, 0]), n, 1.05, .38) for q, n, g in zl]); zp.K, zp.W = B.skin(zp.P, src=j)
    def zipper(T):
        p = Paint(T, BLACK, .6); x, y = AB(T.P[:, 0]), T.P[:, 1]; e = np.where(T.P[:, 0] > 0, np.interp(y, zl[0][0][:, 1], zl[0][0][:, 0]), -np.interp(y, zl[1][0][:, 1], zl[1][0][:, 0])); d = x - e + .25; p.weave('twill', .3, 1); p.lay(ramp(.36, .3, AB(d + .5)), '#30343b', .5); p.lay(ramp(.36, .3, AB(d + .5)) * ramp(-.2, .2, np.sin(y * 9)), STEEL, .3, .9, h=.22); p.stitch(d - .45, y, 0, '#8a94a0'); return p.vary(.08, 4)
    add('zip', zp, zipper, tris=460, density=1.4)
    # rib hem and cuffs, fat
    d = nrm(hm - [0, HEM, 3.4]); h = C.loft([[p + d[i] * x + [0, y, 0] for x, y in ((-.6, 1.2), (.8, 1.6), (1.5, .7), (1.7, -1.2), (1.4, -3), (.6, -4), (-.4, -3.8), (-.7, -2), (-.7, 0))] for i, p in enumerate(hm)]); h.K, h.W = B.skin(h.P, src=j)
    def hem(T): p = Paint(T, COAL, .85); c = np.arctan2(T.P[:, 0] / 15, (T.P[:, 2] - 3.4) / 11.6) * 13.5; ribs(p, c, .95, .3); return p.vary(.08, 5).wear('#59606c', .25)
    add('hem', h, hem, tris=600)
    q = R['EL'] + EH * (wr - 1.03); f = nrm(EH); u = np.array([0, 0, 1.]); w = np.cross(f, u); t = np.arange(28) / 28 * 2 * np.pi; D = np.cos(t)[:, None] * u + np.sin(t)[:, None] * w
    cu = C.loft([q + f * y + D * x for x, y in ((3.2, 0), (4.2, -.3), (4.7, .7), (4.7, 2.4), (4.3, 4.0), (3.6, 4.8), (2.9, 4.6), (2.7, 3))], caps=False); cu.K, cu.W = B.skin(cu.P, src=j)
    def cuff(T): p = Paint(T, COAL, .85); v = (T.P - q); y = v @ f; ribs(p, np.arctan2(v @ w, v @ u) * 4.4, .92, .28); p.lay(ramp(.45, .35, AB(y - 3.1)), LIME, .7); return p.vary(.08, 5).wear('#59606c', .25)
    add('cuff', cu, cuff, tris=330, mirror=True, two=True)
    # big soft collar, dark inside
    rg = []
    for t in np.radians(np.linspace(40, 320, 44)): d = np.array([np.sin(t), 0, np.cos(t)]); b = d * [8.7, 0, 8.1] + [0, 0, .6]; b[1] = j.P[np.argsort(np.linalg.norm((j.P - b) * [1, 0, 1], axis=1) + 99 * (j.P[:, 1] < 138))[:6]].mean(0)[1] - .9; tall = .80 + .20 * ramp(.3, -1, np.cos(t)); wide = 1 + .45 * ramp(-.2, .75, np.cos(t)); rg.append([b + d * (x if x < 2 else 2 + (x - 2) * wide) + [0, y * tall, 0] for x, y in ((.9, -.6), (1.2, 1.6), (1.7, 3.6), (2.5, 4.9), (3.3, 4.6), (4.1, 3.3), (4.8, 2.6), (5.0, 3.2), (4.5, 4.7), (3.6, 6.1), (2.5, 6.7), (1.4, 6.3), (.6, 4.8), (.1, 2.4), (-.3, -.4))]) # stands, then folds outwards
    co = C.mod(C.loft(rg), None, ('SUBSURF', dict(levels=1, render_levels=1))); n_ = .08 + .42 * ramp(0, 6.5, co.P[:, 1] - Ny + 2); O = np.zeros((len(co.P), 29)); O[:, B.bone['N']] = n_; O[:, B.bone['C']] = 1 - n_; sparse(co, O)
    def collar(T):
        r = nrm((T.P - [0, 0, .6]) * [1, 0, 1]); io = (T.N * r).sum(1); p = cloth(T, LIME2); m = ramp(.05, -.15, io); p.lay(m, COAL, .8); p.weave('hex', .6, 1.2, m); th = np.degrees(AB(np.arctan2(T.P[:, 0], T.P[:, 2]))); y = T.P[:, 1] - Ny
        rr = np.hypot(T.P[:, 0], T.P[:, 2] - .6); fold_ = (T.N[:, 1] > .1) | (io > .2); e = np.where(m < .5, rr - 13.1, 9); p.stitch(e, th * .14, 0, '#5c7a1a')
        return p.vary(.08, 6)
    add('collar', co, collar, tris=760)
    # ---- shorts, belt, cargo pockets
    sf = lambda a: MX((a['up'] - .285) * 48, np.where(a['lw'] > .3, (a['leg'] - .30 - .03 * np.cos(np.radians(a['lega'] - 90))) * 44, np.where(a['aw'] > .1, 9, -9)))
    sh = C.mod(C.smoothedge(C.cut(B.suit, sf, B), 12), B, ('SUBSURF', dict(levels=1, render_levels=1))); a = B.at(sh); sh.P = C.laplace(sh, sh.P, 40, pin=C.isedge(sh)); lo = ramp(.05, -.25, a['up']); sh.P += sh.N * (.75 + .65 * lo)[:, None]
    sh = C.drape(B, sh, MX(ramp(.2, .26, a['up']), C.isedge(sh) * lo * .3), over=s, frames=24, shrink=-.035, stiff=26, gravity=.45); sh.P = C.laplace(sh, sh.P, 12); C.smoothedge(sh, 60); C.outside(sh, s, .5); hx, hy, hz = AB(sh.P[:, 0]), sh.P[:, 1], sh.P[:, 2]; fd_ = sum(am * np.exp(-((hy - (y0 + sl_ * hx + .02 * (hx - 8) ** 2)) / .85) ** 2) * ramp(a0, a0 + 3, hx) * ramp(a1 + 3, a1, hx) for am, y0, sl_, a0, a1 in ((.62, 93.6, .78, 1.5, 10), (.5, 91.0, .62, 2.5, 12), (.38, 88.6, .5, 4, 13))) * ramp(1, 5, hz) + sum(am * np.exp(-((hy - (y0 + sl_ * hx)) / .9) ** 2) * ramp(3, 6, hx) * ramp(17, 12, hx) for am, y0, sl_ in ((.45, 88.4, .3), (.3, 85.8, .28))) * ramp(-1, -5, hz)
    sh.P += sh.N * (fd_ - .12)[:, None]; w_ = ramp(6.5, 3, hx) * ramp(0, -4, hz); sh.P += (C.laplace(sh, sh.P, 600, pin=C.isedge(sh)) - sh.P) * w_[:, None]; C.outside(sh, s, .4); B.rebind(sh, 6); hipped(sh, B)
    hb = []
    for g in (1, -1): X_ = R['QL'][0] * g; e = max([l for l in C.loops(sh) if sh.P[l][:, 1].mean() < 95 and sh.P[l][:, 0].mean() * g > 0], key=len); e = sh.P[e]; t = np.linspace(-np.pi, np.pi, 28, endpoint=False); an = np.arctan2(e[:, 0] - X_, e[:, 2]); o = np.argsort(an); y = np.interp(t, an[o], e[o, 1], period=2 * np.pi); y = y.mean() + np.sin(t * 1.) * ((y - y.mean()) * np.sin(t)).mean() * 2 + np.cos(t) * ((y - y.mean()) * np.cos(t)).mean() * 2; hb.append(wrap(B, sh, [(y - .3, -.6), (y - .6, .4), (y - .2, .85), (y + 1.7, .8), (y + 2.0, .1)], 28, X_, lambda p, g=g: p[:, 0] * g > 0))
    add('shortshem', C.join(*hb), lambda T: Paint(T, COAL, .7).weave('twill', .5, 1).vary(.06, 5).wear('#59606c', .3), tris=600)
    def shorts(T):
        a = T.a; p = Paint(T, SHORT, .72); p.weave('twill', .45, .8); on = a['lw'] > .3; la, leg, x, y = a['lega'], a['leg'], a['x'], a['y']; f = sf(a); p.stitch(np.where(leg > .1, f + 2.7, 9), la * .13, 0, THREAD)
        p.seam(np.where(y < 108, x, 9), .18, .2); p.stitch(np.where((y < 108) & (a['z'] > 0), AB(x - .1) - .62, 9), y, 0, THREAD); q = np.where((y < 113) & (a['aw'] < .3), (AB(la - 92) - 17 - 34 * MX(leg, 0)) * .15, 9); p.lay(ramp(.1, -.1, q), COAL, .8); p.piping(np.where(la < 92, q, 9), .3, LIME, 0, .1); p.piping(np.where(la > 92, q, 9), .2, '#8a94a0', 0, .06)
        q = np.where((a['z'] < -2) & (AB(AB(x) - 7) < 3), y - 102.5 - .12 * AB(x), 9); p.groove(q, .2, .3); p.stitch(q + .5, x, 0, THREAD); q = np.where(a['z'] < -2, y - 107 + .25 * AB(x), 9); p.seam(q, .18, .2); p.stitch(q - .45, x, 0, THREAD)
        q = np.where((a['z'] > 0) & (y > 94), y - 106 + 1.1 * (AB(x) - 6.5), 9); g_ = (AB(x) > 6) & (la < 74); p.groove(np.where(g_, q, 9), .22, .3); p.stitch(np.where(g_, q + .6, 9), x, 0, THREAD); p.lay(np.where((a['z'] > 0) & (y > 97), ramp(.42, .34, np.hypot(AB(x) - 7.2, y - 104.4)), 0), STEEL, .3, .9, h=.15); return p.vary(.07, 6).wear('#7d8798', .22).grime(.08)
    add('shorts', sh, shorts, tris=1700, density=1.1)
    pk = left(C.shell(B, sh, lambda a: MX((AB(a['lega'] - 84) - 38) * .15, AB(a['leg'] - .165) * 44 - 4.6) + np.where(a['aw'] > .05, 9, 0), .9, 1.3, .4, even=20, edge=12)); fl = left(C.shell(B, sh, lambda a: MX((AB(a['lega'] - 84) - 40) * .15, AB(a['leg'] - .085) * 44 - 1.7 + .02 * AB(a['lega'] - 84)) + np.where(a['aw'] > .05, 9, 0), 1.9, .7, .25, even=20, edge=8)); pk = C.join(pk, fl); pk.K, pk.W = B.skin(pk.P, src=sh); O = dense(pk, B); sparse(pk, O * .12 + O.mean(0) * .88)
    def pocket(T): a = T.a; p = Paint(T, '#4d5462', .75); p.weave('twill', .45, .8); d = (a['leg'] - .128) * 44; p.lay(ramp(.1, -.1, d), COAL); p.stitch(np.where(d > 1, MX((AB(a['lega'] - 84) - 34) * .15, d - 5.4), 9), a['y'] + a['z'], 0, '#c2c8d0'); p.stitch(np.where(d < 0, d + .5, 9), a['lega'] * .14, 0, '#8a94a0'); return p.vary(.08, 5).wear('#59606c', .4)
    add('pocket', pk, pocket, tris=300, mirror=True)
    by = lambda a: (a['up'] - .255) * 48
    b = C.shell(B, sh, lambda a: MX(AB(by(a)) - 1.55, np.where(a['aw'] > .3, 9, -9)), .55, .8, .3, even=16)
    def belt(T): p = Paint(T, BLACK, .6); p.weave('twill', .35, 1.4); y = by(T.a); p.lay(ramp(.3, .2, AB(AB(y) - .95)), '#4a505c', .6); return p.vary(.08, 4)
    add('belt', parted(b, lambda p: p[:, 2] > 2), belt, tris=300)
    k = (AB(b.P[:, 0]) < 1.5) & (b.P[:, 2] > 0); bz, y0 = b.P[k][:, 2].max(), b.P[k][:, 1].mean(); bk = C.join(C.box([6.4, 4.2, 1.0], [0, y0, bz + .3], bev=.45, seg=3), C.box([2.0, 2.6, .7], [-1.1, y0, bz + .9], bev=.25), C.box([1.4, 2.6, .7], [1.5, y0, bz + .9], bev=.25)); B.rigid(bk, 'P'); add('buckle', bk, metal('#a9b2bc'), 'metal', tris=220)
    # ---- sling bag across the lower back; its strap runs over the left shoulder and across the chest
    trunk = C.join(j, sd, h, s); a = B.at(trunk); tp = trunk.P[(a['aw'] < .35) & (trunk.P[:, 1] > 108)]
    def round_(p0, n, half=1.7): # a tight line round the trunk in a plane
        n = nrm(np.array(n, float)); u = nrm(np.cross(n, [0, 0, 1.])); v = np.cross(n, u); q = tp[AB((tp - p0) @ n) < half]; X = np.stack([(q - p0) @ u, (q - p0) @ v], 1); o = X[ConvexHull(X).vertices]; return p0 + steps(o, 240)[:, :1] * u + steps(o, 240)[:, 1:] * v
    A, Z = np.array([12.4, 146., 0]), np.array([-16.5, 113.5, 0]); l1 = round_(A, np.cross(Z - A, [0, 0, 1.])); l2 = round_(A, [1, 0, 0]); i = l1[:, 1].argmax(); l1 = np.roll(l1, -i, 0); l1 = l1 if l1[12, 2] > l1[-12, 2] else np.roll(l1[::-1], 1, 0); cutat = np.where((l1[:, 2] < -3) & (l1[:, 0] > -12.5))[0][0]; i = l2[:, 1].argmax(); l2 = np.roll(l2, -i, 0); l2 = l2 if l2[12, 2] < l2[-12, 2] else np.roll(l2[::-1], 1, 0); e2 = np.where(l2[:, 1] < 113.5)[0][0]
    L = soft(steps(np.r_[l2[4:e2][::-1], l1[4:cutat]], 110, False), 8); L[:, 0] -= 6.0 * ramp(142, 118, L[:, 1]) * (L[:, 2] < -2) * (L[:, 0] > 3); L = soft(L, 6); out = L - [0, 128, 3]; st = ribbon(L + nrm(out) * .1, out, 1.75, .55); st.K, st.W = B.skin(st.P, src=j); B_ = C.laplace(st, np.stack([(st.W * (st.K == b)).sum(1) for b in range(29)], 1), 6); st.K = np.argsort(-B_, 1)[:, :4]; st.W = np.take_along_axis(B_, st.K, 1); st.W /= st.W.sum(1, keepdims=True); L_ = steps(L, 1600, False); lt = cKDTree(L_); d = nrm(np.gradient(L, axis=0)); d_ = nrm(np.gradient(L_, axis=0)); sdv = nrm(np.cross(d_, L_ - [0, 128, 3]))
    def strap(T): p = Paint(T, BLACK, .65); i = lt.query(T.P)[1]; w = ((T.P - L_[i]) * sdv[i]).sum(1); s_ = i * np.linalg.norm(L_[1] - L_[0]); p.weave('twill', .35, 1.3); p.stitch(AB(w) - 1.3, s_, 0, '#8a94a0'); p.lay(ramp(.35, .25, AB(w)), LIME, .5); return p.vary(.08, 4).wear('#59606c', .4)
    add('strap', st, strap, tris=460)
    hw = []
    for i, sz in ((66, (4.9, 3.0, .9)), (78, (4.6, 1.5, .8))): n = nrm(out[i] - d[i] * (out[i] @ d[i])); hw.append(C.box(sz, L[i] + n * .55, [np.cross(d[i], n), d[i], n], .3, 2))
    hw = C.join(*hw); hw.K, hw.W = B.skin(hw.P, src=j); add('slider', hw, metal(), 'metal', tris=150)
    zb = j.P[(AB(j.P[:, 0]) < 9) & (AB(j.P[:, 1] - 120) < 4)][:, 2].min(); W = np.radians(-7); c = np.array([-1.0, 114.6, zb - 2.6]); F = np.array([[-np.cos(W), -np.sin(W), 0], [np.sin(W) * -1, np.cos(W), 0], [0, 0, -1.]]); F[2] = np.cross(F[0], F[1])
    def bend(m): m.P[:, 2] -= .016 * m.P[:, 0] ** 2; return m
    place = lambda m: (setattr(m, 'P', m.P @ F + c), fixed(m, B, B=.55, C=.3, P=.15))[1]; blk = lambda sz, at, bev, r=.5, sm=6: C.remesh(C.box(sz, at, None, bev, 3), None, r, sm)
    bg = place(bend(C.join(blk([24, 12.6, 6.2], [0, 0, 0], 1.9), blk([17, 6.4, 2.6], [0, -2.2, 3.7], 1.0), blk([24.8, 5.2, 7.2], [0, 4.4, .1], 1.6))))
    def loc(T): q = (T.P - c) @ F.T; q[:, 2] += .016 * q[:, 0] ** 2; return q
    def bag(T):
        q = loc(T); x, y, z = q.T; p = Paint(T, COAL, .7); p.weave('ripstop', .5, .8); fr_ = z > 2.2; pock = fr_ & (AB(x) < 8.7) & (y < 1.2) & (z > 3.4); p.lay(pock, ASH2, .7); p.stitch(np.where(pock, MX(AB(x) - 7.7, AB(y + 2.2) - 2.5), 9), x + y, 0, '#c2c8d0')
        fl = (y > 1.9) & (z > 1.5); p.stitch(np.where(fl, y - 2.5, 9), x, 0, '#8a94a0'); p.lay(ramp(.65, .5, AB(y - 4.2)) * fl, SILVER, .28, .3); [p.print_(words(w_, 120), c + F[0] * x_o + F[1] * y_o + F[2] * 5, F[0], F[1], wd, WHITE, 4, .5) for w_, x_o, y_o, wd in (('FRAGILE?', -1.1, -.95, 11.2), ('NOPE.', -2.9, -3.35, 7.6))]; return p.vary(.08, 5).wear('#59606c', .35)
    add('bag', bg, bag, tris=780, density=1.4)
    lk = []
    for x in (-10.2, 10.2): lk += [ribbon(np.array([[x, -6.6, 1], [x, -5.6, 3.2], [x, 0, 3.4], [x, 1.6, 3.7], [x, 4, 3.9], [x, 6.6, 3.6], [x, 7.3, 1.5]]), np.array([0, 0, 1.]), .85, .3), C.box([2.4, 2.2, 1.0], [x, -.6, 3.9], None, .3, 2)]
    lk = place(bend(C.join(*lk))); add('bagstraps', lk, web(BLACK), 'leather', tris=320)
    tg = place(bend(C.join(C.box([2.2, 4.2, .5], [6.6, -.6, 5.6], None, .2, 2), C.tube(np.array([[6.6, 2.6, 4.1], [6.6, 2.0, 5.2], [6.6, 1.2, 5.6]]), .22, 6)))); add('tag', tg, lambda T: Paint(T, ORANGE, .5).lay(AB(loc(T)[:, 1] + 1.2) < .35, WHITE).lay(AB(loc(T)[:, 1] + .3) < .2, WHITE), 'leather', tris=160)
    # ---- knees: a soft sleeve, a hard cap, a strap below
    ky = R['KL'][1] + .4; kn = wrap(B, s, [(ky + y, o) for y, o in ((9.7, 0), (9.6, .85), (9.1, 1.15), (7.7, 1.1), (7.3, .7), (3.5, .75), (0, .8), (-3.5, .75), (-7.3, .6), (-7.7, .95), (-9.1, .95), (-9.5, .7), (-9.6, 0))][::-1], 24, R['KL'][0])
    kneed(kn, B)
    def sleeve(T): a = T.a; p = Paint(T, COAL, .7); p.weave('hex', .7, 1.4); d = AB(a['y'] - ky) - 7.5; p.lay(d > 0, BLACK, .5); p.lay(ramp(.3, .2, AB(d - .9)), LIME, .5); bk = ramp(108, 111, AB(a['lega'])); p.seam((AB(a['lega']) - 109) * .1, .16, .2); p.lay(bk, BLACK, .8); p.weave('rib', .5, 1.5, bk); cr = ramp(75, 120, AB(a['lega'])) * ramp(6.5, 2, AB(a['y'] - ky)); p.ao *= 1 - .75 * cr; p.shade(-.7 * cr); p.rough = np.clip(p.rough + .2 * cr, 0, 1); return p.vary(.08, 5).wear('#59606c', .15)
    add('kneepad', kn, sleeve, tris=700, mirror=True, density=.8)
    kc = left(C.shell(B, B.suit, lambda a: np.where(a['lw'] < .5, 9, MX((AB(a['leg'] - .985) - .112 + .0010 * AB(a['lega'])) * 44, (AB(a['lega']) - 47) * .1)), lambda a: 1.75 + .75 * ramp(5.2, 0, AB(a['leg'] - .985) * 44) * ramp(50, 12, AB(a['lega'])), 1.3, .55, even=50, edge=14, under=.5)); B.rigid(kc, 'knL')
    def kcap(T): a = T.a; p = Paint(T, WHITE, .35); d = (a['leg'] - .952) * 44 + .05 * AB(a['lega']); p.groove(d, .22, .3); p.groove(d - 2.9, .22, .28); m = ramp(.1, -.1, AB(d - 1.45) - .9) * (AB(a['lega']) < 30); p.lay(m, LIME, .4); return p.vary(.03, 8).grain(.8, .25).wear('#59606c', .25, .5).scratch(.35).grime(.2)
    add('kneecap', kc, kcap, 'metal', tris=420, mirror=True, density=1.2)
    # ---- one thigh strap with a parcel scanner
    ts = C.shell(B, s, lambda a: AB((a['leg'] - .56) * 44 + .8 * np.sin(np.radians(a['lega']))) - 1.3 + np.where((a['lw'] < .5) | (a['x'] > 0), 9, 0), .3, .6, .2, even=4); add('thighstrap', parted(ts, lambda p: p[:, 2] > 0), web(BLACK), tris=280)
    a = B.at(s); i = np.argmin(AB(a['lega'] - 84) + AB(a['leg'] - .56) * 200 + 999 * (a['x'] > 0)); n = nrm(s.N[i] * [1, .1, 1]); up_ = nrm(R['QR'] - R['KR']); up_ = nrm(up_ - n * (up_ @ n)); x_ = np.cross(up_, n); at = s.P[i] + n * 1.4; axs = [x_, up_, n]
    sc = C.join(C.box([4.8, 7.4, 1.9], at, axs, .6, 3), C.box([3.4, 3.6, .4], at + n * 1.05 + up_ * 1.0, axs, .15), C.box([3.0, 1.0, .5], at + n * 1.0 - up_ * 2.4, axs, .2)); B.rigid(sc, 'thR')
    def scan(T): p = Paint(T, ASH2, .5); q = T.P - at; u, v, w = q @ x_, q @ up_, q @ n; p.lay((AB(u) < 1.6) & (AB(v - 1) < 1.7) & (w > 1), '#10171a', .12); p.lay((AB(v + 2.4) < .6) & (AB(u) < 1.6) & (w > 1), ORANGE, .5); return p.vary(.06, 4).wear('#c9ced6', .5)
    add('scanner', sc, scan, 'metal', tris=220)
    # ---- trainers
    n_ = len(P0); trainers(B, add); [ankled(p.mesh, B) for p in P0[n_:] if p.name not in ('sole', 'lugs')]; H += hands(B)
    return dict(pieces=P0, hands=H, sheets=[])

def trainers(B, add):
    l = C.last(B, .55, shaft=1.2); P = l.P; X = 10.35; P[:, 1] += (2.0 * ramp(5, 12, P[:, 2]) + .5) * ramp(1, 3.4, P[:, 1]); up = ramp(9, 15, P[:, 1]) * ramp(40, 22, P[:, 1]); P += l.N * (.9 * up)[:, None]; l.K, l.W = B.skin(P)
    fx = lambda a: a['x'] - X; sh = lambda f, off, th=.5, bev=.22, ev=8, edge=10: C.shell(B, l, lambda a: np.where(a['y'] > 24, 9, f(a)), off, th, bev, even=ev, edge=edge)
    top = lambda a: 16.4 - .09 * a['z'] + .8 * ramp(-3, -7, a['z']); wear = lambda p: p.vary(.05, 5).grime(.25)
    u = sh(lambda a: MX(a['y'] - top(a), 1.6 - a['y']), .05, .8, .3)
    def upper(T):
        a = T.a; x, y, z = fx(a), a['y'], a['z']; p = Paint(T, WHITE, .6); p.weave('knit', .45, 1.2); q = MX(MX(y - 9.4 + .3 * z, z - 7.5 + .4 * y), -z - 1.5 + .2 * y); q = np.where(AB(x) > 2.4, q, 9); m = p.raise_(q, .25, .2); p.lay(m, LIME, .45); p.stitch(q + .45, y + z, 0, '#5c7a1a'); p.groove(np.where(m > .5, z - 1.2 + .45 * y, 9), .16, .2); p.groove(np.where(m > .5, z - 2.4 + .45 * y, 9), .16, .2)
        v = (y > 5.4) & (z > 8) & (AB(x) < 3.8); g = np.hypot((x / .95 + .5) % 1 - .5, (z / .95) % 1 - .5); p.lay(ramp(.26, .2, g) * v, '#6b717b', .9, h=-.2); p.lay(ramp(11.2, 11.4, y), ASH, .75); return wear(p)
    add('shoe', u, upper, 'leather', tris=720, mirror=True, density=1.1)
    # overlays: toe guard, heel counter, eyestay
    ov = C.join(sh(lambda a: MX(MX(a['y'] - 3.6 - 2.5 * ramp(9, 14.8, a['z']), 3.5 - a['z']), 1.6 - a['y']), .55), sh(lambda a: MX(MX(a['z'] + 2.2 + .32 * (a['y'] - 4), a['y'] - 11.2 - .3 * a['z']), 1.6 - a['y']), .55))
    add('shoeguard', ov, lambda T: wear(Paint(T, ASH2, .6).grain(.5, .8).stitch(T.a['y'] - 3.4 - 2.5 * ramp(9, 14.8, T.a['z']) + .4, T.a['x'] + T.a['z'], 0, '#c2c8d0')).wear('#b9bec6', .3), 'leather', tris=340, mirror=True)
    ey = sh(lambda a: MX(AB(AB(fx(a)) - 3.05) - 1.05, MX(MX(a['y'] - 15.2, 6.7 - a['y']), 2.2 - a['z'])), .55, .55); add('eyestay', ey, lambda T: Paint(T, COAL, .5).grain(.4, .5).vary(.06, 4).wear('#59606c', .15), 'leather', tris=270, mirror=True)
    tn = sh(lambda a: MX(AB(fx(a)) - 2.55 - .06 * (a['y'] - 10), MX(MX(a['y'] - 19.6 + .08 * fx(a) ** 2, 6.9 - a['y']), 1.2 - a['z'])), .35, 1.2, .5, 20); tn.P += np.outer(ramp(15, 20, tn.P[:, 1]), [0, .2, 1.3])
    def tongue(T): p = Paint(T, COAL, .8); p.weave('hex', .6, 1.4); y = T.a['y']; p.lay(ramp(.1, -.1, MX(AB(y - 18) - 1.0, AB(fx(T.a)) - 1.5)), LIME, .5, h=.12); p.seam(y - 16.4, .16, .2); return p.vary(.06, 4)
    add('tongue', tn, tongue, tris=270, mirror=True)
    # laces lie on the instep: straight bars, then a cord lock
    mid = [(y, P[(AB(P[:, 0] - X) < .5) & (AB(P[:, 1] - y) < .4)][:, 2].max()) for y in np.arange(7, 17, .5)]; C0 = np.array([[X, y, z] for y, z in mid]); C0 = soft(C0, 3); rows = steps(C0[0:11], 5, False); tl = nrm(np.gradient(rows, axis=0)); lc = []
    for r, t in zip(rows, tl):
        n = nrm(np.cross([1, 0, 0], t)); n = n if n[2] > 0 else -n; q = P[(AB((P - r) @ t) < .4) & ((P - r) @ n > -4) & (AB(P[:, 0] - X) < 5)]; o = np.argsort(q[:, 0]); xs = np.linspace(-3.0, 3.0, 9); dn = np.interp(xs + X, q[o, 0], (q[o] - r) @ n); hi = np.full(9, .66); hi[[1, -2]] = .85; hi[[0, -1]] = -.1; ln = r + np.outer(xs, [1, 0, 0]) + np.outer(dn + hi, n); lc.append(ribbon(ln, n[None] + ln * 0, .56, .3))
    lc = C.join(*lc); lc.K, lc.W = B.skin(lc.P); add('laces', lc, lambda T: Paint(T, WHITE, .75).weave('twill', .3, 1.2).vary(.05, 3), tris=320, mirror=True)
    # ankle strap with a buckle, padded top, heel loop
    ab = lambda a: a['y'] - 13.9 - .22 * a['z']; sp = sh(lambda a: AB(ab(a)) - 1.15, .95, .5, .2, 16); q = sp.P[(sp.P[:, 0] > X)]; i = np.argmin(AB(q[:, 2] - 1.5) + AB(q[:, 1] - 14.2) - q[:, 0]); n = nrm((q[i] - [X, q[i][1], .5]) * [1, 0, 1]); bk = C.box([2.6, 3.0, .9], q[i] + n * .1, [np.cross([0, 1, 0], n), [0, 1, 0], n], .3, 2); bk.K, bk.W = B.skin(bk.P)
    add('shoestrap', parted(sp, lambda p: p[:, 0] > X), lambda T: Paint(T, BLACK, .6).weave('twill', .35, 1.3).lay(ramp(.3, .2, AB(ab(T.a))), LIME, .5).vary(.06, 4), tris=300, mirror=True); add('shoebuckle', bk, metal(), 'metal', tris=100, mirror=True)
    ring = max(C.loops(C.cut(l, lambda a: a['y'] - top(a) + .1, B)), key=len); lp = steps(C.cut(l, lambda a: a['y'] - top(a) + .1, B).P[ring], 40); lp = soft(np.r_[lp, lp[:3]], 4); pad = C.tube(lp, .95, 10); pad.K, pad.W = B.skin(pad.P); add('shoepad', pad, lambda T: Paint(T, COAL, .85).weave('knit', .4, 1).vary(.06, 4), tris=320, mirror=True)
    hz = P[(AB(P[:, 0] - X) < 1) & (AB(P[:, 1] - 15) < .5)][:, 2].min(); y = np.linspace(0, 1, 11); lo = ribbon(np.stack([X + 0 * y, 12.6 + 6.0 * y - .2, hz - .6 - 1.7 * np.sin(y * np.pi) ** .7], 1), np.array([[0, 0, -1.]]) + np.outer(y * 0, [1, 1, 1]), .75, .35); lo.K, lo.W = B.skin(lo.P); add('heelloop', lo, lambda T: Paint(T, ORANGE, .6).weave('twill', .3, 1.2).vary(.05, 3), tris=100, mirror=True)
    # sole: a thick sculpted midsole, a dark tread with lugs
    o = P[P[:, 1] < 2.6]; hu = o[ConvexHull(o[:, [0, 2]]).vertices][:, [0, 2]]; out = steps(hu, 96)
    for _ in range(6): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    d = np.roll(out, -1, 0) - np.roll(out, 1, 0); nr = nrm(np.stack([d[:, 1], -d[:, 0]], 1)); nr = nr if ((out - out.mean(0)) * nr).sum() > 0 else -nr; z = out[:, 1]; lift = lambda z: 1.3 * ramp(8, 17, z) ** 1.4 + .35 * ramp(-4, -9, z); tall = 3.3 + 1.5 * ramp(1, -7, z) + 1.0 * ramp(11, 16, z); wave = np.sin(np.arange(96) / 96 * 2 * np.pi * 12); rg = []
    for g, y, w in ((.1, .75, 0), (.75, .8, 0), (1.0, 1.1, .1), (1.45, 1.5, .28), (1.55, .45 + .5, 0), (1.2, -1, .32), (.95, -2, 0), (.55, -3, 0), (.95, -4, 0), (.7, -5, 0), (-.8, -6, 0)): h = {-1: 1.1 + (tall - 1.1) * .52, -2: 1.1 + (tall - 1.1) * .66, -3: 1.1 + (tall - 1.1) * .72, -4: 1.1 + (tall - 1.1) * .79, -5: tall, -6: tall + .1}.get(y, y); rg.append((g, h, w))
    rg.sort(key=lambda q: float(np.mean(q[1]))); so = C.loft([np.stack([(out + nr * (g + w * wave)[:, None])[:, 0], h + lift(z), (out + nr * (g + w * wave)[:, None])[:, 1]], 1) for g, h, w in rg]); so.K, so.W = B.skin(so.P); ot = cKDTree(out)
    def sole(T):
        i = ot.query(T.P[:, [0, 2]])[1]; y = (T.P[:, 1] - lift(T.P[:, 2]) - 1.1) / (tall[i] - 1.1); z = T.P[:, 2]; p = Paint(T, WHITE, .5); p.lay(ramp(.05, -.02, y), BLACK, .8); k = AB(y - .72); p.lay(ramp(.09, .06, k), LIME, .45); p.groove(np.where((z < -1.5) & (T.N[:, 1] > -.6), y - .3, 9) * 3, .16, .2); p.groove(np.where((T.N[:, 1] < -.6), AB((z * .45 + AB(T.P[:, 0] - X) * .3) % 1 - .5) * 2.2, 9), .35, .6); return p.vary(.03, 6).grime(.2)
    add('sole', so, sole, 'leather', tris=780, mirror=True)
    lg = []
    for i in range(0, 96, 4): c = out[i]; t = np.array([nr[i][1], -nr[i][0]]); lg.append(C.hull(np.array([[*(c + t * a * (.85 if y else .7) + nr[i] * b)[:1], y + lift(c[1]), (c + t * a * (.85 if y else .7) + nr[i] * b)[1]] for a in (-1, 1) for b in (-2.2, .95 if 1 else 0) for y in (0, 1.15)]))); lg[-1] = lg[-1].take(lg[-1].P[lg[-1].T][:, :, 1].min(1) < 1.1 + lift(c[1]) - .6)
    lg = C.join(*lg); lg.K, lg.W = B.skin(lg.P); add('lugs', lg, lambda T: Paint(T, BLACK, .85).vary(.1, 3).wear('#3a3e47', .3), 'leather', tris=300, mirror=True, density=.5)

def hands(B):
    hd = C.Hand(B); bare = hd.bare(1.80); J = lambda n: human.stand_joint(B, n); W = J('wrist.L'); fwd = nrm(J('finger3-1.L') - W); acr = nrm(J('finger2-1.L') - J('finger5-1.L')); back = -nrm(np.cross(fwd, acr)); ch = [[J(f'finger{f}-{i}.L') for i in (1, 2, 3)] + [J(f'finger{f}-3.L:t')] for f in range(1, 6)]
    def fingers(P): # which finger is nearest, and how far past its knuckle a point is
        best = np.full(len(P), 1e9); u = np.full(len(P), -9.); f = np.zeros(len(P), int); one = np.ones(len(P))
        for k, c in enumerate(ch):
            base = 1 if k == 0 else 0; pts = [W] + c; acc = -sum(np.linalg.norm(pts[i + 1] - pts[i]) for i in range(1 + base))
            for i in range(len(pts) - 1): d = pts[i + 1] - pts[i]; ln = np.linalg.norm(d); t = (P - pts[i]) @ d / ln; e = np.linalg.norm(P - pts[i] - np.outer(np.clip(t, 0, ln), d / ln), axis=1); m = e < best; best[m] = e[m]; u[m] = (acc + np.clip(t, 0 if i else -9, ln if i < len(pts) - 2 else 9))[m]; f[m] = k; acc += ln
        return f, u
    size = np.array([np.linalg.norm(c[2] - c[1]) if k == 0 else np.linalg.norm(c[1] - c[0]) for k, c in enumerate(ch)]); tip = np.array([sum(np.linalg.norm(c[i + 1] - c[i]) for i in range(1 if k == 0 else 0, 3)) for k, c in enumerate(ch)])
    def skin(T):
        p = Paint(T, '#e2b196', .5)
        try: import faces; k = faces.skin('rin', T.P, T.N); p.col[:] = k['colour']; p.rough[:] = k['rough']; p.h += np.asarray(k['height']) * .02
        except Exception: pass # the face maker's skin, when it is there
        f, u = fingers(T.P); d = T.N @ back; r = u / tip[f]; p.lay(ramp(.75, 1.05, r) * .35, '#d98a78'); kn = np.exp(-((r - .52) / .05) ** 2) + np.exp(-((r - .78) / .04) ** 2); p.shade(-.12 * kn * ramp(.2, .7, d)); p.h -= .05 * kn * ramp(.2, .7, d) * (np.sin(u * 14) > 0); nail = ramp(.55, .75, d) * ramp(.86, .9, r); p.lay(nail, LIME, .25); return p.vary(.05, 2)
    at_ = np.array([.5, .66, .66, .66, .66]); f, u = fingers(bare.P); g = C.cut(bare, u - size[f] * at_[f], B); sk = C.cut(bare, size[f] * at_[f] - 1.1 - u, B); g = C.smoothedge(g, 4); g.P = C.laplace(g, g.P, 2, pin=C.isedge(g)); f, u = fingers(g.P); g.P = g.P + g.N * (.32 + .1 * ramp(0, -3, u))[:, None]; gl = C.rim(g, .35, .16, .5)
    def glove(T):
        p = Paint(T, COAL, .6); f, u = fingers(T.P); d = T.N @ back; a = T.a['arm']; p.grain(.4, .7); m = p.raise_(np.where(d < -.1, AB(u + 3.6) - 3.2, 9), .25, .3); p.lay(m, ASH2, .7); p.weave('hex', .5, 1.2, m); e = u - size[f] * .5; p.lay(ramp(-.35, -.25, u - size[f] * at_[f]), LIME, .6)
        s_ = (a - 2.0) * 26; m = p.raise_(AB(s_) - 1.2, .25, .15); p.lay(m, ASH2, .65); p.weave('twill', .3, 1, m); q = np.where((d > .2) & (f > 0), AB(u - 1.7) - .55, 9); k = p.raise_(q, .22, .12); p.lay(k, '#343944', .45); p.lay(m * (d > .1) * (AB((T.P - W) @ acr - 1.0) < 1.0), ORANGE, .55); return p.vary(.08, 3).wear('#6b7280', .4)
    kx = np.array([c[0] @ acr for c in ch[4:0:-1]]); ky = np.array([c[0] @ fwd for c in ch[4:0:-1]]); ku = lambda P: P @ fwd - np.interp(P @ acr, kx, ky) # how far past the row of knuckles
    # a hard guard rides on the back of the hand, one clean arched form: across it follows a smooth curve through the knuckles, not every finger
    gp = g.P[(g.N @ back > .35) & (fingers(g.P)[0] > 0)]; ga, gu, gh = gp @ acr, ku(gp), gp @ back; na, nu = 13, 5; a0, a1 = kx.min() - .75, kx.max() + .8; A_ = np.linspace(a0, a1, na); U_ = np.linspace(-3.3, .55, nu); z = (A_ - (a0 + a1) / 2) / ((a1 - a0) / 2); hh = np.zeros((nu, na))
    for i, u_ in enumerate(U_): k = AB(gu - min(u_, -.1)) < .9; f_ = np.polyfit(ga[k], gh[k], 2); hh[i] = np.polyval(f_, A_) + .55
    hh = hh + .16 * AB(np.cos(np.clip((np.interp(A_, kx, np.arange(4)) + .5), 0, 4) * np.pi - np.pi / 2))[None] * ramp(-2.6, -.6, U_)[:, None]; hh -= .55 * ramp(.1, .55, U_)[:, None]; trim = np.stack([np.interp(AB(z), [0, .8, 1], [0, .1, .8])] * nu) ; US = U_[:, None] + (.5 - np.linspace(0, 1, nu))[:, None] * trim * 1.2
    up3 = np.linalg.inv(np.stack([acr, fwd, back])).T; pt = lambda a, u, h: np.outer(a.ravel(), up3[0]) + np.outer((u + np.interp(a, kx, ky)).ravel(), up3[1]) + np.outer(h.ravel(), up3[2]); AA = np.broadcast_to(A_, (nu, na)); Pg = pt(AA, US, hh); Tg = [t_ for i in range(nu - 1) for j in range(na - 1) for t_ in ([i * na + j, i * na + j + 1, (i + 1) * na + j], [i * na + j + 1, (i + 1) * na + j + 1, (i + 1) * na + j])]; kg = C.Mesh(Pg, Tg, np.zeros((len(Pg), 4), int), np.tile([1., 0, 0, 0], (len(Pg), 1)))
    if (kg.N @ back).mean() < 0: kg.T = kg.T[:, ::-1]
    kg = C.rim(kg, .8, .22, .4); kg.K, kg.W = B.skin(kg.P); kg.tag = {'stiff': 1}
    if not hasattr(C.Hand, 'soft_'): C.Hand.soft_ = C.Hand.pose; C.Hand.pose = lambda s_, m, kind: m.copy() if m.tag.get('stiff') else C.Hand.soft_(s_, m, kind) # what is stiff does not bend with the fingers
    def guard(T): p = Paint(T, WHITE, .35); u = ku(T.P); p.groove(u + 1.1, .16, .25); p.groove(u + .1, .14, .2); p.lay(ramp(.1, 0, AB(u + .5) - .35), LIME, .4); return p.vary(.03, 5).wear('#8a9099', .3).scratch(.2)
    return [Piece('hand', sk, skin, 'skin', tris=760), Piece('glove', gl, glove, 'leather', tris=760, density=1.3), Piece('knuckles', kg, guard, 'metal', keep=True, density=1.3)]
