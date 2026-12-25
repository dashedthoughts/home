# SAYO, shadow agent. A close black-plum suit with thin light lines, a crossed sleeveless tunic, a magenta obi, lacquered plates with gold edges, split-toe boots.
import numpy as np
import cloth4 as C, human as Hu
from cloth4 import ramp, nrm
from paint4 import Paint, drawn, noise
from build import Piece, Sheet
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree, ConvexHull
MX, MN, AB = np.maximum, np.minimum, np.abs
INK, INK2, PLUM, MAG, MAG2, LAC, GOLD, LIGHT = '#271b37', '#3b2a53', '#5e2768', '#bd2c6a', '#8e1f52', '#2a1636', '#e4b26c', '#ff5aa8'

def rbox(x, y, hx, hy, r): qx, qy = AB(x) - hx + r, AB(y) - hy + r; return np.hypot(MX(qx, 0), MX(qy, 0)) + MN(MX(qx, qy), 0) - r # distance to a box with round corners
def carry(m, val):
    """numbers known at the points of a mesh, asked for anywhere near it"""
    t = cKDTree(m.P.copy()); val = np.asarray(val, float)
    def f(P): d, i = t.query(P, 14); w = np.exp(-((d - d[:, :1]) / .6) ** 2) + 1e-6; return (val[i] * w).sum(1) / w.sum(1)
    return f
def scales(p, x, y, on, k=2.6):
    """tone on tone: rows of blade shapes, fading out"""
    r = np.floor(y / k); u = (x / k + .5 * (r % 2)) % 1 - .5; v = (y / k) % 1; e = AB(u) - .42 * np.sin(np.pi * np.clip(v, 0, 1)) ** .8; p.lay(ramp(.02, -.05, e) * (1 - ramp(.05, .02, AB(u))) * on, '#6b3476', .7)
def tidy(m, d=.06):  # points that fell together after a cut become one: the cloth solver flies apart on edges of no length
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    t = cKDTree(m.P).query_pairs(d, output_type='ndarray'); n = len(m.P); lab = connected_components(coo_matrix((np.ones(len(t)), (t[:, 0], t[:, 1])), shape=(n, n)), directed=False)[1]; first = np.full(lab.max() + 1, -1); first[lab[::-1]] = np.arange(n)[::-1]; T = first[lab][m.T]
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = T[np.unique(np.sort(T, 1), axis=0, return_index=True)[1]]; return C.Mesh(m.P, T, m.K, m.W, m.tag).take(np.ones(len(T), bool))
def weigh(B, m, **k):  # shares of a few bones for a whole piece
    n = len(m.P); m.K = np.zeros((n, 4), int); m.W = np.zeros((n, 4)); s = sum(k.values())
    for i, (b, w) in enumerate(k.items()): m.K[:, i] = B.bone[b]; m.W[:, i] = w / s
    return m

def under(m, outer, back=.4, reach=5., skip=()):
    """which points of m lie under `outer`, and how far from its edge (0 outside of it). skip: things that cover parts of that edge"""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    t = BVHTree.FromPolygons(outer.P.tolist(), outer.T.tolist()); N = m.N; ok = np.array([t.ray_cast(Vector(p - n * back), Vector(n), reach)[0] is not None for p, n in zip(m.P, N)]); e = outer.P[C.isedge(outer)]
    for x in skip: e = e[cKDTree(x.P).query(e)[0] > 2.4]
    return np.where(ok, cKDTree(e).query(m.P)[0], 0)
def sound(m, least=12):
    """one clean surface: no edge with three neighbours, no point where two outlines meet, no loose scraps"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for _ in range(6):
        T = m.T; n = len(T); E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); t = np.tile(np.arange(n), 3); u, inv, c = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); bad = np.zeros(n, bool); P = m.P[T]; ar = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
        for e in np.where(c > 2)[0]: q = t[inv == e]; bad[q[np.argsort(-ar[q])[2:]]] = True
        b = u[c == 1]; k = np.bincount(b.ravel(), minlength=len(m.P)); pinch = np.where(k > 2)[0]; bad |= np.isin(T, pinch).any(1)
        o = np.argsort(inv, kind='stable'); a, b2 = o[:-1], o[1:]; g = inv[a] == inv[b2]; lab = connected_components(coo_matrix((np.ones(g.sum()), (t[a[g]], t[b2[g]])), shape=(n, n)), directed=False)[1]; bad |= np.bincount(lab)[lab] < least
        if not bad.any(): break
        m = m.take(~bad)
    return m
def bones(m): O = np.zeros((len(m.P), 29)); np.add.at(O, (np.arange(len(m.P))[:, None], m.K), m.W); return O
def setb(m, O): m.K = np.argsort(-O, 1)[:, :4]; m.W = np.take_along_axis(O, m.K, 1); m.W = m.W / m.W.sum(1, keepdims=True); return m
def follow(m, outer, w): # inner cloth moves with what is worn over it: the two can never part or cross
    d, i = cKDTree(outer.P).query(m.P, 5); g = 1 / (d + .15) ** 2; g /= g.sum(1, keepdims=True); O = (bones(outer)[i] * g[:, :, None]).sum(1); w = np.broadcast_to(w, len(m.P))[:, None]; return setb(m, bones(m) * (1 - w) + O * w)

def make(B):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    R = B.R; Ny = R['N'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k)); tree = BVHTree.FromPolygons(B.suit.P.tolist(), B.suit.T.tolist())
    # ---- the chest a quarter lower and bridged, before anything is cut from it
    q = B.suit.P; a = B.at(B.suit); line = np.interp(q[:, 1], [122, 126, 132, 138, 144, 148], [13.6, 13.6, 12.2, 10.6, 8.4, 6.9]); w = ramp(124, 130, q[:, 1]) * ramp(147, 141, q[:, 1]) * ramp(0, 6, q[:, 2]) * (1 - ramp(.25, .6, a['aw'])); q[:, 2] -= .5 * MX(q[:, 2] - line, 0) * w; tree = BVHTree.FromPolygons(q.tolist(), B.suit.T.tolist())
    # ---- a plate bent round a limb: a clean grid over the body, cut along f(t, angle) < 0. off(t, angle): how far it stands from the body
    def plate(js, seg, t0, t1, p0, p1, f, off, thick=.7, bev=.28, soft=3.):
        A, E = R[js[seg]], R[js[seg + 1]]; d = nrm(E - A); l = np.linalg.norm(E - A); z = nrm(np.array([0, 0, 1.]) - d * d[2]); x = np.cross(z, d); x = x if x[0] > 0 else -x; t = np.linspace(t0, t1, int((t1 - t0) * l / .45) + 2); p = np.linspace(p0, p1, int((p1 - p0) / 3.2) + 2); r = np.zeros((len(t), len(p)))
        for i, u in enumerate(t):
            o = A + d * (u - seg) * l
            for j, q in enumerate(np.radians(p)): h = tree.ray_cast(Vector(o), Vector(z * np.cos(q) + x * np.sin(q)), 40); r[i, j] = h[3] if h[0] is not None else np.nan
        r = np.where(np.isnan(r), np.nanmedian(r), r); r = gaussian_filter(r, soft, mode='nearest'); T_, Q_ = np.meshgrid(t, p, indexing='ij')
        for _ in range(3): # grid points close to the outline move onto it, so the cut leaves no slivers
            v = f(T_, Q_); gt, gq = (f(T_ + 1e-4, Q_) - v) / 1e-4 / l, (f(T_, Q_ + .01) - v) / .01 / .12; G = gt * gt + gq * gq + 1e-9; near = AB(v) / np.sqrt(G) < .17; T_ = T_ - near * v * gt / G / l; Q_ = Q_ - near * v * gq / G / .12
        v = f(T_, Q_); v = np.where(AB(v) < .02, -1e-3, v); r = r + off(T_, Q_); q = np.radians(Q_); P = A + (T_ - seg)[..., None] * l * d + r[..., None] * (np.cos(q)[..., None] * z + np.sin(q)[..., None] * x)
        m = C.loft(P, closed=False, caps=False); out = P[len(t) // 2, len(p) // 2] - A - d * (((T_[len(t) // 2, 0]) - seg) * l); m.T = m.T if (m.N[len(m.P) // 2] @ out) > 0 else m.T[:, ::-1]; m.K, m.W = B.skin(m.P); m = tidy(C.cut(m, v.ravel(), B), .05); m = C.smoothedge(m, 6); return C.rim(m, thick, bev, .7)
    cr = C.crotch(B, B.suit); ARMHOLE = dict(top=(-7, 9), mid=(-6, 10), low=(-1.5, 9), at=cr); B.bind = C.armhole(B, B.fine.copy(), **ARMHOLE) # what trunk and arm share round the shoulder, for the suit and all that is worn on it
    ARM, LEG = ('SL', 'EL', 'HL'), ('QL', 'KL', 'AL')
    def lacquer(f, line=.95, col=LAC):  # black-plum lacquer with one solid gold edge
        def paint(T): p = Paint(T, col, .46); e = f(T); p.vary(.1, 9); k = ramp(-line - .1, -line + .02, e); p.shade(.35 * ramp(-3.2, -line, e) * (1 - k)); p.lay(k, GOLD, .36, .9, h=.1); p.seam(e + line + .1, .16, .08, .5); return p
        return paint
    gold = lambda T: Paint(T, GOLD, .28, 1.).vary(.08, 3).wear('#fff0c4', .5, .2).scratch(.4)

    # ---- the suit. Under the tunic there is none, so nothing can poke through
    def sf(a): veil = np.where(a['z'] > 0, MX(5.6 - .44 * (Ny + 1 - a['y']), 0) + 1.6 - AB(a['x']) - 9 * ramp(.92, .97, a['up']), (a['up'] - .93) * 50); veil = np.where(a['z'] > 0, MN(veil, a['y'] - Ny + 19), veil); hid = MX(MX((a['aw'] - .38) * 12, (.30 - a['up']) * 50), veil); return MX(MX(-.3 - a['x'], MX(MX(a['y'] - Ny - 3.6 + .12 * a['z'], a["arm"] - 1.92), np.where(a["lw"] > .5, a['leg'] - 1.77, -1))), -hid)
    s = C.shell(B, B.suit, sf, .22, 0, even=3); B.rebind(s)
    def suit(T):
        a = T.a; p = Paint(T, INK, .5); leg, la, arm, aa, up, ang = a['leg'], a['lega'], a['arm'], a['arma'], a['up'], a['ang']; L, A = a['lw'] > .5, a['aw'] > .5
        inner = np.where(L, MX((36 - AB(AB(la) - 180) * .55) * -.12, -(leg - .02) * 40), np.where(A, (AB(aa + 90) - 46) * .09, 9)); m = ramp(.12, -.12, np.where(L, (AB(AB(la) - 180) - 40) * .13, inner)); p.lay(m, '#1c1527', .78); p.weave('rib', .5, 1.6, m); p.weave('twill', .6, .35, 1 - m)
        q = np.where(L, MX((AB(la - 30) - 62) * .13, AB(leg - .5) * 46 - 18), 9); k = p.raise_(q, .16, .22); p.lay(k, INK2, .38); q = np.where(A, MX((AB(aa - 80) - 74) * .08, AB(arm - .78) * 28 - 8.5), 9); k = p.raise_(q, .14, .2); p.lay(k, INK2, .38)
        d = np.where(L & (leg < .885) & (leg > .1), (la - 62 - 26 * np.sin(leg * 2.6)) * .13, 9); p.seam(d, .4, .1, .2); p.piping(d, .24, LIGHT, 1, .08, .3)
        d = np.where(A & (arm > .5) & (arm < 1.2), (aa - 62) * .08, 9); p.seam(d, .35, .1, .2); p.piping(d, .24, LIGHT, 1, .08, .3)
        c = np.where(~L & ~A & (a['z'] > 0), AB(a['x']), 9); p.groove(c, .16, .2)
        low = np.where(L, ramp(.9, 1.12, leg), 0); p.ao *= 1 - .6 * low; p.rough += .22 * low # the lamps behind the figure must not turn the lower leg pale
        C.underarm(p, B, cr, .75, 5, 13, (7, 12), 4); return p.vary(.1, 8).grime(.12)

    # ---- measures round the waist and hips: the taut line round a slice of the body, seen from its middle
    a0 = B.at(B.suit); trunk = B.suit.P[a0['aw'] < .3]; Zc = 2.5; TH = np.arange(0, 360, 3.); ys = np.arange(72., 147, 1.); sec = np.zeros((len(ys), len(TH)))
    for i, y in enumerate(ys):
        q = trunk[AB(trunk[:, 1] - y) < .9][:, [0, 2]] - [0, Zc]; q = q[ConvexHull(q).vertices]; e = np.roll(q, -1, 0) - q; n = nrm(np.stack([e[:, 1], -e[:, 0]], 1)); D = np.stack([np.sin(np.radians(TH)), np.cos(np.radians(TH))], 1); dn = D @ n.T; k = (n * q).sum(1) / np.where(dn > 1e-6, dn, 1e-6); sec[i] = np.where(dn > 1e-6, k, 1e9).min(1)
    sec = gaussian_filter(sec, (1.5, 1.5), mode=('nearest', 'wrap')); sec -= (1.7 * np.exp(-((ys - 122) / 4.5) ** 2))[:, None] * np.sin(np.radians(TH)) ** 2; fall = sec.copy() # the obi pulls the waist in a little
    for i in range(len(ys) - 2, -1, -1): fall[i] = MX(fall[i], fall[i + 1] * (ys[i] < 96)) # below the hips cloth hangs straight
    from scipy.interpolate import RegularGridInterpolator as RG
    wrap = lambda S: RG((ys, np.r_[TH, 360]), np.c_[S, S[:, :1]], bounds_error=False, fill_value=None); body, hang = wrap(sec), wrap(fall)
    def round_(y, th, r): q = np.radians(th); return np.stack([np.sin(q) * r, y, np.cos(q) * r + Zc], -1)
    theta = lambda P: np.degrees(np.arctan2(P[:, 0], P[:, 2] - Zc)); Yo = lambda q: 121.6 - 1.0 * np.cos(np.radians(q)); vo = lambda P: P[:, 1] - Yo(theta(P)) # Yo: middle line of the obi
    def bloused(P, off):
        """chest cloth: bridges the bust, falls from it to the obi and is held in there"""
        q = theta(P); r = np.hypot(P[:, 0], P[:, 2] - Zc); y = P[:, 1]; k = np.stack([y, q % 360], 1); want = drop(k) + off; w = ramp(-1, 4, P[:, 2]) * ramp(144, 137, y); want = want + .3 * ramp(140, 129, y) * np.sin(np.radians(q * 9 + 40 * np.sin(y * .3) + y * 5)); r2 = r + (want - r) * .9 * w; lim = body(k) + off * .6 + .1; r2 = MN(r2, lim + 40 * ramp(4.9, 9.5, vo(P)) ** 2); P[:] = round_(y, q, r2)
    ch = gaussian_filter(sec, (3.5, 4.5), mode=('nearest', 'wrap')); top = int(np.argmax(ch[:, 0] + (ys < 124) * -99))
    for i in range(top - 1, -1, -1): ch[i] = MX(ch[i], ch[i + 1] - .36)
    drop = wrap(ch)
    O = bones(B.suit)[a0['aw'] < .3] * np.isin(np.arange(29), [B.bone[n] for n in 'PBC']); yy = np.arange(100, 145.); TW = np.stack([O[AB(trunk[:, 1] - y) < 1].sum(0) for y in yy]); TW = gaussian_filter(TW / TW.sum(1, keepdims=True), (2.5, 0)); trunkW = lambda y: np.stack([np.interp(y, yy, TW[:, i]) for i in range(29)], 1) # what moves round the waist moves as one: weights by height alone
    # ---- the tunic, two real panels: her left one with the back lies over her right one
    lean = .44; cs = (1 + lean * lean) ** -.5; cross = lambda y: 5.6 - lean * (Ny + 1 - y) # where the upper edge runs, x at height y
    ring = lambda a: MX(MN(6.9 - np.hypot(a['x'], a['z'] + .8), a['y'] - Ny + 1.2 + 7.5 * ramp(-4, 2, a['z'])), a['y'] - Ny - 4); hole = lambda a: (a['aw'] - .60) * 13; low_ = lambda a: (.35 - a['up']) * 50
    neckL = lambda a: MX(ring(a), np.where(a['z'] > 0, (cross(a['y']) - a['x']) * cs, -9)); neckR = lambda a: MX(ring(a), np.where(a['z'] > -2, (a['x'] + cross(a['y'])) * cs, -9))
    fL = lambda a: MX(MX(ring(a), MN(a['z'], (cross(a['y']) - a['x']) * cs)), MX(hole(a), low_(a))); fR = lambda a: MX(MX(ring(a), MX(a['x'] + cross(a['y']), a['x'] - cross(a['y']) - 3.6) * cs), MX(MX(hole(a), low_(a)), -2.2 - a['z']))
    def hemline(m, val):
        """evens the armhole edge of a panel → its lines, for the binding"""
        o = []
        for l in C.loops(m):
            k = val(m.P[l]) > -2.4; l = np.roll(l, -int(np.argmin(k))); k = np.r_[val(m.P[l]) > -2.4, False]; s0 = None
            for i, b in enumerate(k):
                if b and s0 is None: s0 = i
                if not b and s0 is not None:
                    q = l[s0:i]; s0 = None
                    if len(q) < 12: continue
                    Q = m.P[q]
                    for _ in range(90): Q[1:-1] = Q[1:-1] * .5 + (Q[2:] + Q[:-2]) * .25
                    for _ in range(4): # never under the suit
                        e = C.Mesh(Q, np.zeros((1, 3), int), np.zeros((len(Q), 4), int), np.zeros((len(Q), 4))); C.outside(e, B.suit, .5); Q = e.P
                        for _ in range(6): Q[1:-1] = Q[1:-1] * .5 + (Q[2:] + Q[:-2]) * .25
                    m.P[q] = Q; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = int(t[-1] / .9) + 2; o.append(np.stack([np.interp(np.linspace(0, t[-1], n), t, Q[:, j]) for j in range(3)], 1))
        far = val(m.P) < -4; m.P = C.laplace(m, m.P, 10, pin=C.isedge(m) | far); return o
    CY = cr[1]; PULL = [(-64, CY, -26, CY - 8, .5, 1.3), (-68, CY - 3, -36, CY - 11.5, .42, 1.1), (-56, CY + 4, -18, CY - .5, .32, 1.2), (62, CY - .5, 30, CY - 9.5, .5, 1.3), (67, CY - 4.5, 44, CY - 12, .4, 1.1), (54, CY + 3.5, 20, CY - 3, .3, 1.2), (116, CY, 158, CY - 8, .5, 1.3), (110, CY - 4, 140, CY - 11.5, .4, 1.1), (-116, CY - .5, -154, CY - 9, .48, 1.3), (-112, CY - 5, -138, CY - 12, .4, 1.1)] + [(q, 126.4, q * 1.1, 126.4 + h, .34, .95) for q, h in ((-58, 5.5), (-44, 7), (-29, 5), (-15, 6.5), (3, 5), (17, 7), (31, 5.5), (47, 7), (60, 5), (118, 5.5), (133, 7), (147, 5), (162, 6.5), (-118, 5), (-134, 6.5), (-149, 5.5), (-163, 7), (178, 5))] # folds out of the armholes, and the small ones that stand on the obi
    def lay_(m, a, on): C.folds(m, a['ang'] * .24, a['y'], [(x0 * .24, y0, x1 * .24, y1, h * 1.7, w) for x0, y0, x1, y1, h, w in PULL], 86.4, on)
    trunkm = B.suit.take((a0['aw'][B.suit.T] < .45).all(1)); trunkm.P = trunkm.P + (C.laplace(trunkm, trunkm.P, 60, pin=C.isedge(trunkm)) - trunkm.P) * ramp(-2, 2, trunkm.P[:, 2])[:, None] # arms would pinch the cloth in the armpit
    def panel(f, neck, off, over, frames):
        m = C.smoothedge(C.cut(B.suit, f, B), 45); m.P = C.laplace(m, m.P, 60, pin=C.isedge(m)); m = tidy(m); a = B.at(m); q = a['ang'] + 22 * noise(m.P, 9, 2, 4); m.P += m.N * (off + ramp(.66, .44, a['up']) * (.3 + .5 * np.sin(np.radians(q * 13))))[:, None]; bloused(m.P, off); a = B.at(m); e = C.isedge(m); hold = MX(ramp(.42, .37, a['up']), MX(e * np.where(a['up'] < .9, .9, 1.), ramp(.92, 1., a['up']) * .8)); nk = carry(m, neck(a)); val = neck(a); hv = hole(a)
        m = C.drape(B, m, hold, frames=frames, shrink=-.08, stiff=2, over=trunkm); C.outside(m, trunkm, off * .75); w = ramp(-1, 3, m.P[:, 2]) * ramp(127, 130, m.P[:, 1]); m.P += (C.laplace(m, m.P, 60, pin=C.isedge(m)) - m.P) * (.8 * w)[:, None]; [C.outside(m, o, .4) for o in over]; m.P = C.laplace(m, m.P, 5, pin=C.isedge(m)); bloused(m.P, off); k = m.copy(); C.outside(k, B.suit, .85); w = C.laplace(m, ramp(-5, -2.5, hole(a))[:, None], 6); m.P += C.laplace(m, k.P - m.P, 8) * w; a = B.at(m); lay_(m, a, ramp(.4, 2.2, cKDTree(m.P[C.isedge(m)]).query(m.P)[0])); B.rebind(m, 8); s_ = ramp(133, 126, m.P[:, 1])[:, None]; C.armhole(B, m, **ARMHOLE); O = bones(m); setb(m, O * (1 - s_) + trunkW(m.P[:, 1]) * s_); return m, carry(m, val), carry(m, hv)
    tR, nR, hR = panel(fR, neckR, .5, [], 24); tL, nL, hL = panel(fL, neckL, .85, [tR], 26); eL, eR = hemline(tL, hL), hemline(tR, hR); FL, FR = tL.copy(), tR.copy()
    def cloth(T): p = Paint(T, PLUM, .72); p.weave('twill', .55, .5); return p.vary(.1, 9)
    def tunic(nk, hl, fm):
        def f(T):
            p = cloth(T); a = T.a; h = hl(T.P); p.stitch(h + 1.7, a['y'], 0, '#74428a', 1.1, .15)
            p.seam(np.where(a['z'] < 0, a['x'], 9), .15, .15); p.stitch(np.where(a['z'] < 0, a['x'], 9), a['y'], .45)
            def crest(d, k): d.ellipse([10 * k, 10 * k, 246 * k, 246 * k], outline=255, width=11 * k); [d.polygon([((128 + r * np.sin(np.radians(q + o))) * k, (128 - r * np.cos(np.radians(q + o))) * k) for r, o in ((20, 0), (62, 20), (100, 6), (100, -2), (58, -14))], fill=255) for q in range(0, 360, 72)]
            p.print_(drawn(256, 256, crest), [0, Ny - 13, -9], [-1, 0, 0], [0, 1, 0], 12, '#d0558c', 9, .5, h=.04); C.foldpaint(p, fm, .9); return p.wear('#8a5cb0', .15)
        return f
    # ---- tails of the tunic below the obi: back, under and upper front
    def lining(T): p = Paint(T, '#24122e', .62); p.weave('twill', .7, .5); return p.vary(.1, 9)
    def tailp(name, h0, h1, f, off, over, seed, tris):
        Y, Q = np.meshgrid(np.arange(119, 74, -.8), np.arange(h0, h1 + .1, 2.6), indexing='ij'); drop = ramp(116, 84, Y); r = hang(np.stack([Y, Q % 360], -1)) + off + drop * (1.35 + 1.7 * np.sin(np.radians(Q * 6 + seed * 50 + 10 * np.sin(Y * .2))) + .5 * np.sin(np.radians(Q * 13 + seed * 90)))
        m = C.loft(round_(Y, Q, r), closed=False, caps=False); m.T = m.T if (m.N[len(m.P) // 2] @ (m.P[len(m.P) // 2] - [0, m.P[len(m.P) // 2][1], Zc])) > 0 else m.T[:, ::-1]; m.K, m.W = B.skin(m.P); v = f(Q, Y).ravel(); m.K[:, 3] = 0; tag = np.c_[v, Q.ravel(), Y.ravel()]; src = carry(m, v); m = C.smoothedge(C.cut(m, v, B), 4); val = src(m.P)
        m = C.drape(B, m, ramp(114, 117, m.P[:, 1]), frames=22, shrink=-.03, stiff=3, gravity=.7, over=trunkm); C.outside(m, B.suit, off * .8); [C.outside(m, o, .45) for o in over]; m.P = C.laplace(m, m.P, 3, pin=C.isedge(m)); k = vo(m.P) > -5.6; q = theta(m.P); m.P[k] = round_(m.P[k, 1], q[k], MN(np.hypot(m.P[k, 0], m.P[k, 2] - Zc), body(np.stack([m.P[k, 1], q[k] % 360], 1)) + .5 + off * .4)); B.rebind(m, 60); s_ = ramp(110, 117, m.P[:, 1])[:, None]; setb(m, bones(m) * (1 - s_) + trunkW(m.P[:, 1]) * s_); e = carry(m, val)
        def paint(T): p = cloth(T); d = e(T.P); q = theta(T.P); p.lay(ramp(-1.15, -1.0, d), MAG, .5); p.seam(d + 1.15, .14, .15); p.shade(-.12 - .30 * ramp(108, 84, T.P[:, 1])); p.rough += .16; p.ao *= .42 - (.28 * ramp(18, 42, q) if name == 'tailL' else 0); scales(p, theta(T.P) * .27, T.P[:, 1], ramp(-13 + 5 * np.sin(np.radians(q)), -3, d) * ramp(-1.8, -2.2, d) * (ramp(56, 34, q) if name == 'tailL' else 1)); p.stitch(d + 1.9, T.P[:, 0] + T.P[:, 1] + T.P[:, 2], 0, '#74428a', 1.1, .15); return p
        add(name, C.rim(m, .5, .2, .9), paint, tris=tris); k = m.copy(); k.P = k.P - k.N * .34; k.T = k.T[:, ::-1]; add(name + 'in', k, lining, tris=int(tris * .4), density=.35); return m
    side = lambda q, a, b: MX(a - q, q - b) * .25
    tb = tailp('tailB', 82, 278, lambda q, y: MX(side(q, 94 - (112 - y) * .10, 266 + (112 - y) * .10), 86 + 7 * AB((q - 180) / 90) ** 2 - y), .9, [], 1, 950)
    tr_ = tailp('tailR', -106, 30, lambda q, y: MX(side(q, -94 + (112 - y) * .10, -14 + (112 - y) * .35), 90 + 5 * ramp(-10, -90, q) - y), .8, [], 2, 550)
    tf = tailp('tailL', -60, 106, lambda q, y: MX(side(q, -34 + (112 - y) * .35, 30 + 7 * np.logaddexp(0, (64 - MX(113 - y, 0) * 4.6) / 7) - (112 - y) * .2), 80 + 13 * ramp(-30, 90, q) - y), 1.35, [tr_], 3, 850)

    # ---- obi: wound twice, a cord, a clasp, a flat knot behind
    q = np.arange(0, 360, 3.); rows = [(-5.4, -.9), (-5.55, -.2), (-5.3, .15)] + [(v, .3) for v in np.linspace(-4.8, 4.7, 24)] + [(5.1, .15), (5.35, -.2), (5.2, -.9)]; turn = lambda q: 1.5 + 2.2 * np.sin(np.radians(q + 40))
    RI = [round_(Yo(q) + v, q, body(np.stack([Yo(q) + v * .7, q], 1)) + 1.25 + o + .45 * ramp(.35, -.35, v - turn(q)) * (AB(v) < 5)) for v, o in rows]; ob = C.loft(RI, caps=False); setb(ob, trunkW(ob.P[:, 1]))
    def brocade(p, x, y, on=1.):  # small woven lozenges with a stitch of gold in each
        k = 1.1; u, v = (x + y) / k, (x - y) / k; c = MX(AB(u % 1 - .5), AB(v % 1 - .5)); odd = (np.floor(u) + np.floor(v)) % 2; p.lay(ramp(.36, .30, c) * odd * on, '#a02860', .42, h=.04); p.lay(ramp(.14, .08, c) * (1 - odd) * on, '#e0a07c', .4); return p
    def obi(T): p = Paint(T, MAG, .5); y = vo(T.P); th = theta(T.P); p.weave('rib', .5, .6); b = MN(AB(y - 5.3), AB(y + 5.4)); brocade(p, np.radians(th) * 13.5, y, ramp(1.3, 1.5, b)); p.lay(ramp(.95, .8, b), '#3b1238', .5); p.lay(1 - ramp(.13, .23, AB(b - 1.05)), GOLD, .35, 1); d = y - turn(th); p.seam(d - .2, .3, .1, .5); return p.vary(.1, 6)
    add('obi', ob, obi, tris=1100, density=1.4)
    t = np.linspace(0, 360, 97); cord = [C.tube(round_(Yo(t) + dy, t, body(np.stack([Yo(t) + dy, t % 360], 1)) + 2.35), .42, 8, caps=False) for dy in (-.55, .35)]; cd = C.join(*cord); setb(cd, trunkW(cd.P[:, 1]))
    def braid(T): p = Paint(T, '#e3c07c', .5); w = np.sin(np.radians(theta(T.P)) * 60 + (T.P[:, 1]) * 4); p.lay(ramp(.1, .4, w), '#b98a3c'); p.h += .08 * w; return p.vary(.1, 4)
    add('cord', cd, braid, tris=700, density=.5)
    zf = ob.P[(AB(ob.P[:, 0]) < 1.5) & (AB(vo(ob.P)) < 3)][:, 2].max(); at = np.array([0, Yo(0) - .1, zf + .55])
    def lens(w, h, d, z): x = np.array([(0, 1), (.62, .62), (1, 0), (.62, -.62), (0, -1), (-.62, -.62), (-1, 0), (-.62, .62)]) * [w / 2, h / 2]; m = C.hull(np.concatenate([np.c_[x, np.full(8, -d / 2)], np.c_[x * .86, np.full(8, d / 2)]])); m.P = m.P + at + [0, 0, z]; return m
    cl = C.join(lens(5.0, 6.6, .9, .1), lens(3.4, 4.8, .7, .6), lens(1.5, 2.8, .6, 1.0), C.box([1.0, 1.9, 1.5], at + [2.75, 0, 0], bev=.25), C.box([1.0, 1.9, 1.5], at - [2.75, 0, 0], bev=.25)); B.rigid(cl, 'B')
    def clasp(T): p = gold(T); q = T.P - at; m = (AB(q[:, 0]) * 1.5 + AB(q[:, 1])  * .55 < 1.1) & (q[:, 2] > .9); p.lay(m, '#ff4b98', .12, 0, glow=.6); g = (q[:, 2] > .3) & (AB(q[:, 0]) / 1.7 + AB(q[:, 1]) / 2.5 < 1.12) & ~m & (q[:, 2] < .93); p.lay(g, LAC, .15, 0); return p
    add('clasp', cl, clasp, 'metal', tris=400, density=2, keep=True)
    zb = ob.P[(AB(ob.P[:, 0]) < 1.5) & (AB(vo(ob.P)) < 3)][:, 2].min(); kb = np.array([0, Yo(180), zb]); kn = []
    for sd in (1, -1): c, si = np.cos(.2 * sd), np.sin(.2 * sd); x = np.array([c, si, .16 * sd]); y = np.array([-si, c, 0]); x = nrm(x); kn.append(C.box([8.4, 7.0, 2.6], kb + [sd * 4.6, .4, -1.5], [x, y, np.cross(x, y)], 1.1, 4))
    kn += [C.box([3.6, 6.0, 3.8], kb + [0, .1, -1.9], None, 1.2, 4)]; kn = B.rigid(C.join(*kn), 'B')
    def knot(T): p = Paint(T, MAG, .66); q = T.P - kb; brocade(p, q[:, 0], q[:, 1], (AB(q[:, 0]) > 1.9) * ramp(2.9, 2.6, AB(q[:, 1] - .4))); p.lay((AB(q[:, 0]) < 1.9) * 1., '#8e1f52'); return p.vary(.12, 4)
    add('knot', kn, knot, tris=520)

    # ---- folded cowl round the neck
    tc = np.arange(0, 360, 3.); vv = np.linspace(0, 1, 34); RI = [] # v: 0 inside the top edge .. 1 the lower edge on the chest
    for v in vv:
        q = np.radians(tc); f = np.cos(q); lay = v * 2.9 + .26 * np.cos(q - .6) * ramp(0, .5, v) + .07 * np.sin(q * 2 + 1.1); fo = AB(np.sin(np.pi * lay)) ** .75 * (.72 + .28 * np.sin(q + 2.1 * np.floor(lay) + .6)) * ramp(1.02, .9, v) * ramp(-.05, .12, v)
        out = np.interp(v, [0, .07, .3, .6, .85, 1], [-.6, .5, 1.5, 3.2, 5.0, 5.7]); y = np.interp(v, [0, .07, .3, .6, .85, 1], [1.6, 3.4, 2.2, -.6, -2.6, -3.6]); fr = MX(f, 0) ** 1.5
        r = np.stack([5.7 + out * 1.35 + fo * 1.6, 5.3 + out * .85 + fo * 1.6 + .9 * fr * v], 0); RI.append(np.stack([np.sin(q) * r[0], Ny + y - 1.5 * f - 3.2 * fr * v ** 1.3 + .35 * fo + .5 * np.sin(q + .9) * v, f * r[1] - .7 + .8 * f], 1))
    cw = C.loft(RI, caps=False); cw.T = cw.T if (cw.N * (cw.P - [0, Ny, -.6]))[:, [0, 2]].sum() > 0 else cw.T[:, ::-1]; k = cw.copy()
    for o, g in ((B.suit, .5), (tL, .5), (tR, .5)): C.outside(k, o, g)
    d = k.P - cw.P; cw.P = C.laplace(cw, cw.P + np.where(np.linalg.norm(C.laplace(cw, d, 25), axis=1)[:, None] > .02, C.laplace(cw, d, 25) * 1.25, 0), 1); vc = carry(cw, np.repeat(vv, len(tc))); u = np.clip((cw.P[:, 1] - Ny + 1) / 14, 0, .3); weigh(B, cw, C=1, N=1); cw.W[:, 0], cw.W[:, 1] = 1 - u, u; tt = C.join(tL, tR); on = C.laplace(cw, bones(tt)[cKDTree(tt.P).query(cw.P, 8)[1]].mean(1), 40); w = .9 * ramp(.3, .85, np.repeat(vv, len(tc)))[:, None]; setb(cw, bones(cw) * (1 - w) + on * w) # its lower edge lies on the shoulders and rises with them
    cw0 = cw; cw = C.rim(cw, .5, .25, .5)
    def cowl(T): p = Paint(T, MAG2, .7); v = vc(T.P); p.weave('knit', .6, .7); p.vary(.12, 5); p.lay(ramp(.93, .95, v), '#3b1238', .5); p.lay(1 - ramp(.010, .019, AB(v - .915)), GOLD, .35, 1); return p.shade(-.4 * ramp(-.05, -.6, T.curv))
    add('cowl', cw, cowl, tris=1250, density=1.2)

    # ---- under the cowl the tunic ends, and moves with it
    for nm in 'RL':
        m = dict(R=tR, L=tL)[nm]; d = under(m, cw0, .4, 11.); d = C.laplace(m, d[:, None], 6)[:, 0]; follow(m, cw0, ramp(0, 3, d)); m = sound(tidy(C.cut(m, d - 2.6, B)))
        if nm == 'R': tR = m
        else: tL = m
    follow(tR, tL, ramp(.3, 2.5, under(tR, tL)))
    add('tunicL', C.rim(tL, .6, .25, 1.0), tunic(nL, hL, FL), tris=2500, two=True, density=1.1); add('tunicR', C.rim(tR, .5, .2, .8), tunic(nR, hR, FR), tris=900, two=True)
    def binding(nk):
        def f(T): p = Paint(T, MAG, .5); e = nk(T.P); p.weave('twill', .5, .8); p.lay(1 - ramp(.13, .23, AB(e + 1.0)), GOLD, .35, 1); return p.vary(.1, 5)
        return f
    for nm, m, nk in (('bandR', tR, nR), ('bandL', tL, nL)): b = C.shell(B, m, MX(-2.1 - nk(m.P), Ny - 16 - m.P[:, 1] if nm == 'bandR' else -9), .3, .75, .25, even=2, edge=4); B.rebind(b, 2); add(nm, b, binding(nk), tris=500, density=1.3)
    b = C.join(*[C.tube(q, .52, 8) for q in eL + eR]); B.rebind(b, 2); add('armholes', b, lambda T: Paint(T, MAG, .5).weave('twill', .28, 1.), tris=700)


    # ---- shoulder lames, three a side, each tucked under the one above and laced to it
    lam = []
    for i, (t0, t1, w, o0, o1) in enumerate(((-.19, .20, 60, 1.6, 2.5), (.08, .43, 62, 1.45, 2.4), (.31, .67, 56, 1.3, 2.4))):
        f = lambda t, q, t0=t0, t1=t1, w=w, i=i: rbox((t - (t0 + t1) / 2 + .05 * ((q - 88) / 60) ** 2) * 28, (q - 88) * .125, (t1 - t0) * 14, w * .125, (4.5, 1.6, 2.2)[i])
        m = plate(ARM, 0, t0 - .1, t1 + .08, 6, 170, f, lambda t, q, t0=t0, t1=t1, o0=o0, o1=o1: o0 + (o1 - o0) * ramp(t0, t1, t) + .4 * ramp(t1 - .07, t1, t) - .5 * ramp(38, 62, AB(q - 88)), .75, .3, 5.); weigh(B, m, **(dict(C=.1, shL=.55, uaL=.35), dict(shL=.32, uaL=.68), dict(shL=.04, uaL=.96))[i]); k = (.35 * ramp(.06, -.26, B.at(m)['arm']) if i == 0 else 0 * m.P[:, 0])[:, None]; setb(m, bones(m) * (1 - k) + np.eye(29)[B.bone['C']] * k); fa = lambda T, f=f: f(T.a['arm'], T.a['arma']); base = lacquer(fa)
        def lame(T, base=base, t1=t1, t0=t0, i=i):
            p = base(T); a = T.a; q = (a['arma'] - 88) * .125
            if i: x = AB((q / 2.4 + .5) % 1 - .5) * 2.4; y = (a['arm'] - t0) * 28; m = (x < .5) & (AB(q) < 6.0) & (y > 2.4) & (y < 5.8); p.lay(m, MAG, .6, 0, h=.18); p.h += .03 * m * np.sin(y * 5)
            else: d = np.hypot((a['arm'] + .01) * 28, q); p.lay(1 - ramp(.24, .32, AB(d - 1.75)), LIGHT, .3, glow=1)
            return p
        lam.append((f'lame{i}', m, lame))
    for nm, m, pt in lam: add(nm, m, pt, 'metal', tris=430, mirror=True, density=1.2, two=True)

    # ---- long forearm guards, thigh plates, shin guards
    ff = lambda t, q: rbox((t - 1.535 + .10 * (1 - ((q - 96) / 60) ** 2) * ramp(1.5, 1.1, t)) * 26.5, (q - 96) * (.070 - .014 * (t - 1.5)), 9.6, 4.2, 2.4); fg = plate(ARM, 1, 1.0, 2.0, 0, 192, ff, lambda t, q: .5 + .55 * ramp(1.45, 1.1, t) + .6 * np.exp(-((q - 96) / 16) ** 2) - .32 * ramp(34, 60, AB(q - 96)), .75, .3, 4.); B.rebind(fg, 6); O = bones(fg); O[:, B.bone['faL']] += O[:, B.bone['elL']] + O[:, B.bone['uaL']]; O[:, [B.bone['elL'], B.bone['uaL']]] = 0; setb(fg, O)
    def fore(T): e = ff(T.a['arm'], T.a['arma']); p = lacquer(lambda T: e, 1.1)(T); d = (T.a['arma'] - 96) * .066; y = T.a['arm']; p.piping(np.where((y > 1.28) & (y < 1.74), d, 9), .3, LIGHT, 1, .04, .3); return p
    add('foreguard', fg, fore, 'metal', tris=600, mirror=True, density=1.3, two=True)
    tails = C.join(tb, tf)
    def hang_(m, low=0.): # one bone mix for the whole plate: that of the cloth in its middle
        c = m.P.mean(0); d, i = cKDTree(tails.P).query(m.P, 1); O = bones(tails)[i].mean(0); O[[B.bone[n] for n in ('thR', 'hiR', 'knR')]] = 0; own = m.copy(); follow(own, tails, 1.); own = C.laplace(own, bones(own), 40); own[:, [B.bone[n] for n in ('thR', 'hiR', 'knR')]] = 0; O = O / O.sum() * (1 - low); O[B.bone['thL']] += low; return setb(m, .8 * O + .2 * own / own.sum(1, keepdims=True))
    for i, (t0, t1, w) in enumerate(((-.30, .05, 34), (-.03, .31, 30))):
        f = lambda t, q, t0=t0, t1=t1, w=w: rbox((t - (t0 + t1) / 2 + .02 * ((q - 88) / 30) ** 2) * 45, (q - 88) * .19, (t1 - t0) * 22.5, w * .19 * (1 - .25 * ramp(.05, .35, t)), 1.6 + i)
        m = plate(LEG, 0, t0 - .12, t1 + .1, 32, 144, f, lambda t, q, i=i, t0=t0, t1=t1: 2.9 - .45 * i + .9 * ramp(t0, t1, t), .75, .32, 5.); hang_(m, 0); base = lacquer(lambda T, f=f: f(T.a['leg'], T.a['lega']))
        def thigh(T, base=base, i=i, t0=t0):
            p = base(T); q = (T.a['lega'] - 88) * .19; y = (T.a['leg'] - t0) * 45
            if i: m = (AB((q / 2.5 + .5) % 1 - .5) * 2.5 < .5) & (AB(q) < 4.0) & (y > 3.2) & (y < 6.4); p.lay(m, MAG, .6, 0, h=.18); p.h += .03 * m * np.sin(y * 5)
            return p
        add(f'thigh{i}', m, thigh, 'metal', tris=360, mirror=True, density=1.1, two=True)
    fk = lambda t, q: rbox((t + .36) * 45, (q - 88) * .19, 6.4, 1.6, .4); hk = plate(LEG, 0, -.52, -.18, 60, 116, fk, lambda t, q: 2.0 + .3 * ramp(-.4, -.3, t), .5, .2, 5.); follow(hk, tails, 1.)
    def strap(T): p = Paint(T, MAG2, .5); p.weave('rib', .3, 1.); p.stitch(fk(T.a['leg'], T.a['lega']) + .5, T.P[:, 1], 0, '#e0a07c', 1.1, .15); return p
    add('strap', hk, strap, tris=120, mirror=True)
    fs = lambda t, q: rbox((t - 1.325 + .055 * (1 - (q / 50) ** 2) * ramp(1.5, 1.1, t) - .03 * (1 - (q / 50) ** 2) * ramp(1.5, 1.8, t)) * 45, q * (.115 - .03 * ramp(1.2, 1.8, t)) / (1 - .12 * ramp(1.3, 1.8, t)), 13.2, 5.4, 2.8)
    sg = plate(LEG, 1, .97, 1.75, -76, 76, fs, lambda t, q: .75 + .8 * ramp(1.35, 1.05, t) + .9 * np.exp(-(q / 13) ** 2) + .35 * ramp(1.4, 1.63, t) - .5 * ramp(24, 48, AB(q)), .8, .32, 4.); B.rebind(sg, 4)
    def shin(T): p = lacquer(lambda T: fs(T.a['leg'], T.a['lega']))(T); q, y = T.a['lega'] * .09, T.a['leg']; p.piping(np.where((y > 1.16) & (y < 1.46), q, 9), .3, LIGHT, 1, .04, .3); return p
    add('shin', sg, shin, 'metal', tris=640, mirror=True, density=1.2, two=True)

    # ---- boots with a split toe, and wraps round the ankle
    l = C.last(B, .3, shaft=1.5); P = l.P; tip = P[:, 2].max(); xs = lambda z: 7.35 - .05 * (z - 8); split = P[:, 0] - xs(P[:, 2]); g = np.exp(-(split / .5) ** 2) * ramp(tip - 8.2, tip - 6.4, P[:, 2]); P[:] -= l.N * (g * 2.0)[:, None]; P[:, 2] -= g * 2.2; P[:, 2] -= (1.7 * ramp(-.2, .5, split) + 1.3 * ramp(9, 13.5, P[:, 0])) * ramp(tip - 7, tip - 1, P[:, 2]); P[:, 1] += .55 * ramp(.1, -.5, split) * ramp(tip - 6, tip, P[:, 2]); P[:, 1] = MX(P[:, 1], .05); n = nrm(C.laplace(l, l.N, 12) * [1, 0, 1]); P[:] += n * (.45 * ramp(1.75, 1.45, P[:, 1]))[:, None]; l.P = P = P + (C.laplace(l, P, 4) - P) * (ramp(3.6, 2.4, P[:, 1]) * (1 - .7 * ramp(tip - 9, tip - 7, P[:, 2])))[:, None]; P[:, 0] = 9.9 + (P[:, 0] - 9.9) * (1 - .15 * ramp(9, 4, P[:, 1]) * ramp(-3, 6, P[:, 2])) # a narrow foot
    bt = C.shell(B, l, lambda a: (1.71 - a['leg']) * 45, .05, .6, .25, even=1)
    def boot(T):
        y, z, x = T.P[:, 1], T.P[:, 2], T.P[:, 0]; p = Paint(T, '#2a1c38', .48); p.grain(.5, .35); sole = ramp(1.75, 1.6, y); p.lay(sole, '#4d3363', .7); p.groove(y - 1.8, .2, .15); rd = y - 3.2 - .02 * MX(z + 3, 0) - 1.6 * ramp(-2, -6, z); p.lay(ramp(.1, -.1, rd), LAC, .2); p.lay(1 - ramp(.24, .34, AB(rd)), GOLD, .34, 1); d = np.where((y > 3) & (z > -2), AB(x - 9.4) - 2.6 + .03 * (z - 3) ** 2, 9); k = p.raise_(d, .14, .2); p.lay(k, INK2, .6); p.weave('rib', .4, 1., k); p.seam(np.where(z < -1, x - 9.5, 9), .16, .15); p.lay(np.exp(-((x - xs(z)) / .42) ** 2) * ramp(tip - 8.2, tip - 6.6, z) * (y > 1.2), '#120a18', .8); return p.vary(.1, 4).wear('#5a4468', .3).grime(.25)
    add('boot', bt, boot, 'leather', tris=1300, mirror=True)
    # each turn of the wrap lies over the one below
    turnw = lambda a: (a['leg'] - 1.5) * 45 / 2.6 + .30 * np.sin(np.radians(a['lega'] - 40))
    wr = C.shell(B, l, lambda a: (AB(turnw(a) - 4.98) - 1.93) * 2.6, lambda a: .45 + .5 * (1 - (turnw(a) % 1)) ** .7, .7, .25, even=0, edge=24)
    def wraps(T): p = Paint(T, '#5c386b', .8); k = turnw(T.a) % 1; p.weave('twill', .6, 1.); p.seam(MN(k, 1 - k) * 2.6, .22, .12, .55); p.shade(-.18 * k); return p.vary(.12, 4).grime(.2)
    add('wraps', wr, wraps, tris=700, mirror=True)

    # ---- gloves: a plate on the back, one along the striking edge
    hd = C.Hand(B); g = hd.bare(1.85); g.P = g.P + g.N * .14; J = lambda n: Hu.stand_joint(B, n); w0, mid = J('wrist.L'), J('finger3-1.L'); fwd = nrm(mid - w0); acr = nrm(J('finger2-1.L') - J('finger5-1.L')); acr = nrm(acr - fwd * (acr @ fwd)); pal = nrm(np.cross(fwd, acr)); ln = np.linalg.norm(mid - w0)
    U = lambda P: ((P - w0) @ fwd / ln, (P - mid) @ acr, (P - w0) @ pal); u, v, w = U(g.P); nb, na = -(g.N @ pal), -(g.N @ acr); v5 = (J('finger5-1.L') - mid) @ acr
    glv = C.rim(g, .3, .12, .4)
    def glove(T): p = Paint(T, INK2, .55); p.grain(.4, .3); u, v, w = U(T.P); p.weave('knit', .6, .8, ramp(1.05, 1.0, u)); p.piping((T.a['arm'] - 1.99) * 27, .22, LIGHT, 1, .05, .3); return p.vary(.12, 3).wear('#5c4a70', .4)
    H.append(Piece('glove', glv, glove, 'leather', tris=1250, density=1.2))
    fb = lambda P: rbox((U(P)[0] - .52 - .02 * U(P)[1]) * ln, U(P)[1] - .15, ln * .40, 2.75, 1.3); bp = C.shell(B, g, MX(fb(g.P), (.25 - nb) * 4), .42, .45, .18, even=14, edge=8)
    H.append(Piece('handplate', bp, lacquer(lambda T: fb(T.P), .75), 'metal', tris=330, density=1.5))
    fe = lambda P: MX(AB(U(P)[0] - .49) * ln - ln * .24, U(P)[1] - v5 - .5); ep = C.shell(B, g, MX(fe(g.P), (.25 - na) * 3), .4, .45, .18, even=10, edge=10)
    H.append(Piece('edgeplate', ep, lambda T: Paint(T, GOLD, .28, 1.).vary(.1, 2).wear('#fff0c4', .4), 'metal', tris=200, density=1.2))
    # ---- the last fitting: what lies under moves with what lies over, and lies a little deeper
    G = {p.name: p.mesh for p in P0}; both = lambda m: C.join(m, C.mirror(m, B)); pl = both(C.join(G['thigh0'], G['thigh1']))
    for n in ('tailB', 'tailL', 'tailR', 'tailBin', 'tailLin', 'tailRin'): follow(G[n], pl, .85 * ramp(0, 2.5, C.laplace(G[n], under(G[n], pl, .4, 7)[:, None], 6)[:, 0]))
    follow(G['tailR'], tf, ramp(.3, 2.5, under(G['tailR'], tf))); follow(G['tailRin'], tf, ramp(.3, 2.5, under(G['tailRin'], tf)))
    top = C.join(tL, tR); d = under(s, top, .4, 6, [cw0]); k = C.laplace(s, d[:, None], 4)[:, 0]; follow(s, top, ramp(.2, 2., k)); s.P -= s.N * (1.2 * ramp(.2, 2.6, k))[:, None]; k1 = k - 4.2
    d = np.max([under(s, x, .4, 7, o) for x, o in ((tb, [ob, pl]), (tf, [ob, tr_, pl]), (tr_, [ob, tf, pl]))], 0); d = C.laplace(s, d[:, None], 12)[:, 0]; s.P -= C.laplace(s, s.N, 8) * (2.1 * ramp(.3, 3.4, d))[:, None]; k2 = d - 4.8
    lm = C.join(*[G[f'lame{i}'] for i in range(3)]); tu = [G['tunicL'], G['tunicR']]; was = np.concatenate([m.P for m in tu])
    for m, w, deep in ((s, .7, .5), (G['tunicL'], .9, .9), (G['tunicR'], .9, .9)):
        if m is not s: lm = both(lm) if lm.P[:, 0].min() > 0 else lm
        k = C.laplace(m, under(m, lm, .4, 6)[:, None], 6 if m is s else 16)[:, 0]; near = 1 if m is s else ramp(.6, 4.5, cKDTree(cw0.P).query(m.P)[0]); follow(m, lm, w * near * ramp(.2, 3, k)); m.P -= C.laplace(m, m.N * (deep * ramp(.2, 3, k))[:, None], 6)
    ar = G['armholes']; near_ = cKDTree(was).query(ar.P, 6)[1]; mv = (np.concatenate([q.P for q in tu]) - was)[near_].mean(1); setb(ar, np.concatenate([bones(q) for q in tu])[near_].mean(1)); ar.P = ar.P + mv
    s = C.rim(sound(C.smoothedge(sound(C.cut(s, MX(k1, k2), B)), 4)), .4, .15)
    P0.insert(0, Piece('suit', s, suit, tris=2080, mirror=True)) # one half and its mirror picture: twice the sharpness
    return dict(pieces=P0, hands=H, sheets=[Sheet('sash', 8, 36, ends(8, 36, 1), 1.3), Sheet('scarf', 11, 62, ends(11, 62, 0), 1.1)])

def ends(w, h, sash):
    """hanging cloth: the sash woven like the obi, the scarf knitted like the cowl, each with the edge of its own piece"""
    def f(T):
        x, y = (T.u - .5) * w, T.v * h; p = Paint(T, MAG if sash else MAG2, .5 if sash else .7); e = MN(w / 2 - AB(x), h - y); on = ramp(1.3, 1.5, e)
        if sash:
            p.weave('rib', .5, .6); k = 1.1; a, b = (x + y) / k, (x - y) / k; c = MX(AB(a % 1 - .5), AB(b % 1 - .5)); odd = (np.floor(a) + np.floor(b)) % 2; p.lay(ramp(.36, .30, c) * odd * on, '#a02860', .42, h=.04); p.lay(ramp(.14, .08, c) * (1 - odd) * on, '#e0a07c', .4)
        else: p.weave('knit', .6, .7)
        for q in ((5.0,) if sash else (5.6, 7.6)): p.lay((1 - ramp(.45, .6, AB(h - y - q))) * on, '#3b1238', .5)
        p.lay(ramp(.95, .8, e), '#3b1238', .5); p.lay(1 - ramp(.16, .26, AB(e - 1.12)), GOLD, .35, 1); p.shade(-.12 * np.exp(-(x / (w * .12)) ** 2)); p.T.P = p.T.P + [500, 0, 0]; return p.vary(.12, 6)
    return f
