# NEON KUMITE v4 · the four faces: shape, eyes, lashes, brows, teeth, beard, expressions and the head pictures.
# Tables per fighter: MODS EYE PUSH WID CHIN NOSE LIPS BROW TONE LASH BEARD BROWCARDS SOCKET JAW EVEN HERO STYLE OVAL SMILE. To take one face from here, take its row in each of them.
# Shape = CC0 targets (MODS) + own sculpting: the lids are rebuilt from drawn curves round the eyeball, the rest are smooth pushes solved over the skin.
# head(id) → parts, write_textures(id, outdir), skin(id, P, N), hairline(id, P). `python faces.py <outdir> [ids]` writes the pictures.
import os, sys, functools
import numpy as np
from collections import defaultdict
V4 = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, V4)
import human as h
from pack4 import Part
from cast import CAST
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
gs = lambda x, s: np.exp(-(np.asarray(x, float) / s) ** 2)
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
MORPHS = ['blink', 'wide', 'browDown', 'browUp', 'smile', 'open', 'grit', 'sad']

# ---------------------------------------------------------------- the four, as numbers
W_ = {'eyes/eye-scale': .8, 'eyes/eye-height2': .2, '@mouth/mouth-trans-up': .7, 'nose/nose-septumangle': .4, 'nose/nose-nostrils-width': -.25, 'nose/nose-point-width': -.5, 'chin/chin-prominent': .35, 'nose/nose-volume': -.3, 'nose/nose-scale-horiz': -.3, 'nose/nose-width2': -.2, 'nose/nose-width3': -.15, 'nose/nose-flaring': -.3, 'eyes/eye-bag': -.6, 'neck/neck-double': -.4, 'mouth/mouth-laugh-lines': -.5, 'neck/neck-scale-horiz': -.8, 'neck/neck-scale-depth': -.35}
MODS = {
 'suzu': {**W_, '@head/head-oval': .3, '@nose/nose-point-up': .2, 'head/head-scale-horiz': -.40, 'eyes/eye-scale': .9, 'nose/nose-scale-vert': -.55, 'chin/chin-width': -.55, 'chin/chin-height': -.5, 'cheek/cheek-volume': .15, 'mouth/mouth-lowerlip-volume': .3, 'ears/ear-scale': -.15},
 'rin': {**W_, 'eyes/eye-scale': .9, 'head/head-scale-horiz': -.40, '@head/head-invertedtriangular': .3, 'chin/chin-width': -.45, 'chin/chin-height': -.35, 'nose/nose-scale-vert': -.6, '@nose/nose-point-up': .5, 'cheek/cheek-volume': .38, 'mouth/mouth-upperlip-volume': .4, 'mouth/mouth-lowerlip-volume': .4, 'ears/ear-scale': -.45},
 'sayo': {**W_, 'eyes/eye-scale': .8, 'eyes/eye-height2': -.05, 'head/head-scale-horiz': -.40, '@head/head-oval': .2, 'head/head-fat': -.12, 'cheek/cheek-bones': .5, 'nose/nose-greek': .2, 'nose/nose-scale-vert': -.38, 'chin/chin-width': -.55, 'chin/chin-height': -.2, 'mouth/mouth-lowerlip-volume': .25, 'ears/ear-scale': -.55},
 'ganji': {'eyes/eye-scale': .45, 'eyes/eye-bag': -.2, '@mouth/mouth-trans-up': .45, '@head/head-square': .35, 'chin/chin-width': .5, 'chin/chin-prominent': .5, 'chin/chin-height': .3, 'chin/chin-bones': .45, 'nose/nose-septumangle': .6, 'nose/nose-scale-depth': .25, 'nose/nose-hump': .22, 'nose/nose-scale-vert': -.25, 'nose/nose-volume': -.35, 'nose/nose-point-width': -.35, 'nose/nose-flaring': -.2, 'cheek/cheek-bones': .6, 'cheek/cheek-volume': -.3, 'mouth/mouth-scale-horiz': .15},
}
# HERO[id]: this face uses the changed code (no bag ring under the eye, no grey under it, soft brow ends, soft lip edge, shade on the nose walls). False: the older way, for a face brought over from another version
HERO = {'rin': True, 'suzu': True, 'sayo': True, 'ganji': True}
# the eye, drawn: inner corner, outer corner (x outward, y up, from the middle of the ball, in ball radii), height of the upper and lower lid, where they peak (0 inner .. 1 outer), crease distance, crease depth
EYE = {
 'rin': dict(a=(-.94, -.13), b=(.96, .16), up=.385, pu=.48, lo=.385, pl=.56, crease=.19, depth=.035, iris=.445, pupil=.36, size=1.40),
 'suzu': dict(a=(-.96, -.13), b=(.98, .19), up=.375, pu=.50, lo=.375, pl=.60, crease=.16, depth=.035, iris=.445, pupil=.35, size=1.38),
 'sayo': dict(a=(-.97, -.17), b=(.97, .23), up=.372, pu=.56, lo=.365, pl=.62, crease=.14, depth=.035, iris=.445, pupil=.36, size=1.36),
 'ganji': dict(a=(-.98, -.08), b=(1.00, .05), up=.335, pu=.48, lo=.355, pl=.58, crease=.12, depth=.06, iris=.43, pupil=.36, size=1.14),
}

# ---------------------------------------------------------------- the net of the head: which points, which rings, which quads get cut finer
@functools.lru_cache(None)
def net():
    d = h.data(); V = d['V']; F = np.array([d['F'][f] for f in d['G']['body']]); FT = np.array([d['FT'][f] for f in d['G']['body']]); W = h.segweights(); nb = defaultdict(set)
    for f in F:
        for k in range(4): nb[f[k]].add(f[(k + 1) % 4]); nb[f[(k + 1) % 4]].add(f[k])
    def grow(S, n, allow=None):
        R = [np.array(sorted(S))]; seen = set(S)
        for _ in range(n):
            q = set(x for v in R[-1] for x in nb[v] if allow is None or x in allow) - seen; seen |= q; R.append(np.array(sorted(q), int))
        return R
    from scipy.spatial import cKDTree
    b = np.unique(F); t = cKDTree(V[b]); mir = np.arange(len(V)); mir[b] = b[t.query(V[b] * [-1, 1, 1])[1]]
    EL = list(lidloops()); EL += grow(EL[-1], 5, set(b) - set(np.concatenate(EL)))[1:]; ER = [mir[r] for r in EL]
    uv = d['UV']; hw = (W['head'] + W['neck'])[F].min(1); keep = hw > .02
    cu = uv[FT].mean(1); inmouth = (cu[:, 1] < .15) & (cu[:, 0] > .75); face = (cu[:, 0] > .64) & (cu[:, 1] > .148) & (cu[:, 1] < .82)
    seam = np.intersect1d(np.unique(F[face]), np.unique(F[inmouth])); fv, mv = set(np.unique(F[face])), set(np.unique(F[inmouth])); MO, MI = grow(seam, 14, fv), grow(seam, 11, mv)
    er = np.full(len(V), 99); [er.__setitem__(r, k) for R in (EL, ER) for k, r in enumerate(R)]; mr = np.full(len(V), 99); [mr.__setitem__(r, k) for k, r in enumerate(MO)]; [mr.__setitem__(r, -k) for k, r in enumerate(MI) if k]
    return dict(F=F, FT=FT, W=W, nb=nb, mir=mir, EL=EL, ER=ER, MO=MO, MI=MI, er=er, mr=mr, keep=keep, inmouth=inmouth, face=face, uv=uv, body=b)
def lidloops():
    """the 23 real loops of 28 points round the left eye, pocket to brow, all starting on the same spoke"""
    F = np.array([h.data()['F'][f] for f in h.data()['G']['body']]); nb, vf = defaultdict(set), defaultdict(set)
    for i, f in enumerate(F):
        for k in range(4): nb[f[k]].add(f[(k + 1) % 4]); nb[f[(k + 1) % 4]].add(f[k]); vf[f[k]].add(i)
    step = lambda p, q: next(x for x in nb[q] if x != p and not (vf[q] & vf[x] & vf[p]))
    L = [13352, 13353]
    while len(L) < 28: L.append(step(L[-2], L[-1]))
    s = set(L); side = [[], []]
    for v in L: [side[0 if vf[x] & vf[7748] and x == 7748 or x in side[0] else 1].append(x) for x in ()]
    A = [7748]; 
    for v in L[1:]: A.append(next(x for x in nb[v] if x not in s and x in nb[A[-1]]))
    B = [next(x for x in nb[v] if x not in s and x != a) for v, a in zip(L, A)]; go = lambda c, p: [step(y, x) for x, y in zip(c, p)]
    I, O = [L, A], [L, B]
    while len(I) < 13: I.append(go(I[-1], I[-2]))
    while len(O) < 11: O.append(go(O[-1], O[-2]))
    return np.array(I[:0:-1] + O)
@functools.lru_cache(None)
def lidnet():
    V = h.data()['V']; S = lidloops(); return S, net()['mir'][S]

def biharm(V, F, free, hand, D):
    """smooth displacement over the points `free`: handles hand get D, everything else stays. Bi-Laplacian on the net"""
    import scipy.sparse as sp, scipy.sparse.linalg as sl
    n = len(V); e = np.concatenate([F[:, [k, (k + 1) % 4]] for k in range(4)]); e = np.unique(np.sort(e, 1), axis=0); w = 1 / np.maximum(np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1), 1e-3)
    A = sp.coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); dg = np.asarray(A.sum(1)).ravel(); dg[dg == 0] = 1; L = sp.identity(n) - sp.diags(1 / dg) @ A; Q = (L.T @ L).tocsr()
    fr = np.zeros(n, bool); fr[free] = 1; fr[hand] = 0; fi = np.where(fr)[0]; X = np.zeros((n, 3)); X[hand] = D; b = -(Q[fi][:, hand] @ D); X[fi] = sl.spsolve(Q[fi][:, fi].tocsc(), b); return X

# ---------------------------------------------------------------- the lids
def eyeball(V, side, id=None):
    i = h.data_group(f'helper-{side}-eye'); q = V[i]; lo, hi = q.min(0), q.max(0); c = (lo + hi) / 2; r = (hi[1] - lo[1]) / 2; k = EYE[id].get('size', 1) if id else 1; return np.array([c[0], c[1], hi[2] - r * k + r * (EYE[id].get('fwd', 0) if id else 0)]), r * k
def lidcurve(E, t, up, close=0., wide=0.):
    """point of the lid's edge at t (0 inner .. 1 outer corner), in ball radii"""
    a, b = np.array(E['a']), np.array(E['b']); t = np.asarray(t, float)
    def hump(p, k): a1 = k; b1 = k * (1 - p) / p; m = p ** a1 * (1 - p) ** b1; return np.clip(t, 0, 1) ** a1 * np.clip(1 - t, 0, 1) ** b1 / m
    base = a[1] + (b[1] - a[1]) * t; yl = base - E['lo'] * hump(E['pl'], .62) * (1 - .06 * wide); yu = base + E['up'] * hump(E['pu'], .60) * (1 + .22 * wide); shut = yl + (yu - yl) * .10
    y = yu + (shut - yu) * close if up else yl + (shut - yl) * .55 * close
    return np.stack([a[0] + (b[0] - a[0]) * t, y], -1)
def lids(V, id, close=0., wide=0., squint=0.):
    """target places of the lid rings for both eyes"""
    E = EYE[id]; out_i, out_p = [], []
    for side, S in zip('lr', lidnet()):
        c, r = eyeball(V, side, id); sx = 1 if side == 'l' else -1; P20 = (V[S[12]] - c) / r; x = P20[:, 0] * sx; n = len(x); i0, i1 = x.argmin(), x.argmax()
        a = [(i0 + k) % n for k in range((i1 - i0) % n + 1)]; b = [(i0 - k) % n for k in range((i0 - i1) % n + 1)]
        upper, lower = (a, b) if P20[a, 1].mean() > P20[b, 1].mean() else (b, a)
        for lst, up in ((upper, 1), (lower, 0)):
            m = len(lst) - 1; t = np.arange(m + 1) / m; t = t - .06 * np.sin(2 * np.pi * t) * .8  # a little closer together toward the corners
            fine = np.linspace(0, 1, 200); cv = lidcurve(E, fine, up, close, wide); 
            if squint and not up: cv[:, 1] += squint * np.sin(np.pi * fine) * .3
            L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cv, axis=0), axis=1))]; q = np.stack([np.interp(t * L[-1], L, cv[:, k]) for k in (0, 1)], 1); tg = np.gradient(q, axis=0); tg = unit(tg); nn = np.stack([-tg[:, 1], tg[:, 0]], 1) * (1 if up else -1)
            wc = np.sin(np.pi * t) ** .6; nn[0] = [-1, -.15]; nn[-1] = [1, .12]; nn = unit(nn)
            cr, dp = E['crease'], E['depth']
            if up: ring = [(8, .20, -.03), (9, .06, -.03), (10, .0, .004), (11, .0, .04), (12, .005, .08), (13, .04, .10), (14, min(.09, cr * .52), .108), (15, min(.15, cr * .70), .112), (16, cr * .86, .112), (17, cr, .112 - dp), (18, cr + .075, .125)]
            else: ring = [(8, .20, -.03), (9, .06, -.03), (10, .0, .004), (11, .0, .04), (12, .02, .075), (13, .06, .09), (14, .12, .105)] + ([] if HERO[id] else [(15, .20, .112), (16, .30, .105)])
            for k, dd, off in ring:
                j = S[k][lst]; ds = dd * (.35 + .65 * wc) if k > 11 else dd
                if up and close and k > 12: # the lid's skin is pulled down from a crease that stays
                    q0 = lidcurve(E, fine, up); L0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q0, axis=0), axis=1))]; o = np.stack([np.interp(t * L0[-1], L0, q0[:, z]) for z in (0, 1)], 1); f = np.clip((dd - .02) / (cr + .05), 0, 1); top = o + nn * (cr + .075 - .02 * close) * (.35 + .65 * wc)[:, None]; p = (q + nn * .02) * (1 - f) + top * f; p = (q + nn * np.asarray(ds)[..., None] if np.ndim(ds) else q + nn * ds) * (1 - close) + p * close; off = off + close * .035
                else: p = q + nn * (np.asarray(ds)[:, None] if np.ndim(ds) else ds); off = off + close * .03 * (k > 9)
                R = 1 + off; z2 = R * R - (p ** 2).sum(1); z = np.sqrt(np.maximum(z2, 0)); zc = np.where(t < .5, .56, .30); zc = zc + (.30 - .56) * 0; far = np.sqrt(np.maximum((p ** 2).sum(1), 1e-9)); w = ss(.80, 1.02, far / R); z = z * (1 - w) + np.maximum(z, zc + (off * 1.0)) * w
                if k <= 9: z = np.sqrt(np.maximum((1 + off) ** 2 - np.minimum((p ** 2).sum(1), .9), .1)) * .98
                sel = slice(None) if up else slice(1, -1); out_i.append(j[sel]); out_p.append((np.stack([p[:, 0] * sx, p[:, 1], z], 1) * r + c)[sel])
    return np.concatenate(out_i), np.concatenate(out_p)
def sculpt(V, id, **k):
    n = net(); i, p = lids(V, id, **k); u, f = np.unique(i, return_index=True); D = p[f] - V[u]
    free = np.where((n['er'] >= 13) & (n['er'] <= 26))[0]; X = biharm(V, n['F'], free, u, D); return V + X

# ---------------------------------------------------------------- finer skin where it counts
@functools.lru_cache(None)
def plan():
    """kept quads, their Catmull-Clark children, triangles of the game mesh"""
    n = net(); F, FT, er, mr = n['F'], n['FT'], n['er'], n['mr']; W = n['W']; V = h.data()['V']
    k = n['keep'] & ~((er[F] < 9).any(1)) & ~((mr[F] < -4).any(1)); cut = V[F][:, :, 1].max(1) > 5.60; k &= cut
    F, FT = F[k], FT[k]; u = np.unique(F); m = np.full(len(V), -1); m[u] = np.arange(len(u)); f = m[F]
    e = np.stack([f, np.roll(f, -1, 1)], 2).reshape(-1, 2); es, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True); fe = inv.reshape(-1, 4); nv, ne, nf = len(u), len(es), len(f)
    import scipy.sparse as sp
    cnt = np.bincount(fe.ravel(), minlength=ne); bd = cnt == 1; A = lambda r, c, v, s: sp.coo_matrix((v, (r, c)), s).tocsr()
    Fp = A(np.repeat(np.arange(nf), 4), f.ravel(), np.full(nf * 4, .25), (nf, nv)); Mid = A(np.repeat(np.arange(ne), 2), es.ravel(), np.full(ne * 2, .5), (ne, nv)); EF = A(fe.ravel(), np.repeat(np.arange(nf), 4), np.ones(nf * 4), (ne, nf))
    E = sp.diags(np.where(bd, 1, .5)) @ Mid + sp.diags(np.where(bd, 0, .25)) @ EF @ Fp
    VF = A(f.ravel(), np.repeat(np.arange(nf), 4), np.ones(nf * 4), (nv, nf)); VE = A(es.ravel(), np.repeat(np.arange(ne), 2), np.ones(ne * 2), (nv, ne)); val = np.asarray(VE.sum(1)).ravel(); vf = np.asarray(VF.sum(1)).ravel(); bv = np.zeros(nv, bool); bv[es[bd].ravel()] = 1
    inn = sp.diags(1 / val) @ (sp.diags(1 / vf) @ VF @ Fp + 2 * sp.diags(1 / val) @ VE @ Mid) + sp.diags((val - 3) / val); BE = VE @ sp.diags(bd * 1.); brd = .25 * BE @ Mid + sp.diags(np.full(nv, .5)); brd = brd.multiply(1); s = sp.diags(np.where(bv, 0, 1.)) @ inn + sp.diags(np.where(bv, 1., 0)) @ brd
    C = sp.vstack([s, E, Fp]).tocsr()  # every point of the refined net from the kept ones
    ei, fi = nv + np.arange(ne), nv + ne + np.arange(nf); q4 = np.stack([np.stack([f[:, j], ei[fe[:, j]], fi, ei[fe[:, j - 1]]], 1) for j in range(4)], 1)
    E0 = u[es]; ef = (er[E0[:, 0]] == er[E0[:, 1]]) & (er[E0[:, 0]] >= 10) & (er[E0[:, 0]] <= 18) | (mr[E0[:, 0]] == mr[E0[:, 1]]) & (mr[E0[:, 0]] >= 0) & (mr[E0[:, 0]] <= 8); T, TU = [], []; uv = n['uv']; UVs = []
    def uvi(p): UVs.append(p); return len(UVs) - 1
    for i in range(nf):
        c = uv[FT[i]]; mid = [(c[j] + c[(j + 1) % 4]) / 2 for j in range(4)]; ce = c.mean(0)
        if True:
            pl, pu = [], []
            for j in range(4):
                pl.append(f[i, j]); pu.append(uvi(c[j]))
                if ef[fe[i, j]]: pl.append(ei[fe[i, j]]); pu.append(uvi(mid[j]))
            if len(pl) == 4:
                a = np.linalg.norm(V[F[i, 0]] - V[F[i, 2]]) <= np.linalg.norm(V[F[i, 1]] - V[F[i, 3]]); o = [(0, 1, 2), (0, 2, 3)] if a else [(0, 1, 3), (1, 2, 3)]; T += [[pl[z] for z in y] for y in o]; TU += [[pu[z] for z in y] for y in o]
            else:
                m_ = len(pl); ix = [z for z in range(m_) if pl[z] >= nv]
                if m_ == 5: z = ix[0]; o = [(z, (z + 1) % 5, (z + 2) % 5), (z, (z + 2) % 5, (z + 3) % 5), (z, (z + 3) % 5, (z + 4) % 5)]
                elif m_ == 6 and (ix[1] - ix[0]) == 3: z, y = ix; o = [(z, (z + 1) % 6, (z + 2) % 6), (z, (z + 2) % 6, y), (y, (y + 1) % 6, (y + 2) % 6), (y, (y + 2) % 6, z)]
                else: x = uvi(ce); pl.append(fi[i]); pu.append(x); o = [(z, (z + 1) % m_, m_) for z in range(m_)]
                T += [[pl[z] for z in y] for y in o]; TU += [[pu[z] for z in y] for y in o]
    T, TU, UVs = np.array(T), np.array(TU), np.array(UVs); T4 = np.concatenate([q4.reshape(-1, 4)[:, [0, 1, 2]], q4.reshape(-1, 4)[:, [0, 2, 3]]])
    key = np.unique(np.round(UVs * 1e6).astype(int), axis=0, return_inverse=True); UVw = np.zeros((len(key[0]), 2)); UVw[key[1].ravel()] = UVs; TU = key[1].ravel()[TU]
    a = np.unique(np.stack([T.ravel(), TU.ravel()], 1), axis=0, return_inverse=True); 
    return dict(u=u, C=C, T4=T4, T=a[1].reshape(-1, 3), pi=a[0][:, 0], uv=UVw[a[0][:, 1]], T3=T, kept=np.where(k)[0], nv=nv)
def refine(V): p = plan(); return p['C'] @ V[p['u']]
def vnormals(P, T):
    e1, e2 = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; n = np.cross(e1, e2); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True) ** .5, 1e-9); N = np.zeros_like(P); [np.add.at(N, T[:, i], n) for i in range(3)]; return unit(N)

# ---------------------------------------------------------------- the picture layout: where every bit of the head sits in the 1024 square
GREY = (.171, .958)  # a plain grey spot in GANJI's head picture
RECT = dict(main=(.004, .004, .996, .700), eye=(.004, .712, .204, .912), wet=(.004, .92, .06, .996), liner=(.07, .92, .13, .996), earl=(.212, .712, .336, .876), earr=(.344, .712, .468, .876), neck=(.476, .712, .996, .842), mouth=(.476, .850, .700, .996), teeth=(.708, .850, .852, .996), tongue=(.860, .850, .996, .996))
def _warp(x, lo, hi, dens):  # places x (lo..hi) on 0..1 so that dens(x) says how much room a part gets
    g = np.linspace(lo, hi, 800); c = np.r_[0, np.cumsum(dens((g[1:] + g[:-1]) / 2))]; return np.interp(x, g, c / c[-1])
@functools.lru_cache(None)
def layout():
    p, n = plan(), net(); mh = p['uv']; pos = n['uv']; U, Vv = mh[:, 0], mh[:, 1]; o = np.zeros_like(mh)
    where = np.where((U > .64) & (Vv > .148) & (Vv < .82), 0, np.where((Vv < .15) & (U > .75), 1, np.where((Vv > .5) & (Vv < .64) & (U < .16), np.where(U < .082, 3, 2), 4)))
    put = lambda m, x, y, r: o.__setitem__(m, np.stack([r[0] + x * (r[2] - r[0]), r[1] + y * (r[3] - r[1])], 1)); fit = lambda a: (a - a.min()) / (a.max() - a.min())
    m = where == 0; dx = lambda v: .75 + 2.9 * (1 - ss(.052, .125, np.abs(v - .4835))); dy = lambda u: .55 + 3.1 * ss(.735, .815, u) * (1 - .55 * ss(.955, .985, u))
    x = _warp(Vv[m], .149, .818, dx); V0 = h.data()['V'][p['u']]; q = (p['C'] @ V0)[p['pi']]; 
    if np.corrcoef(x, q[m][:, 0])[0, 1] < 0: x = 1 - x
    put(m, x, _warp(U[m], .641, .994, dy), RECT['main'])
    for w, r in ((2, 'earl'), (3, 'earr')):
        m = where == w; a, b = fit(U[m]), fit(1 - Vv[m])
        put(m, a, b, RECT[r])
    m = where == 1; put(m, fit(U[m]), fit(1 - Vv[m]), RECT['mouth']); m = where == 4; put(m, fit(U[m]), fit(1 - Vv[m]), RECT['neck'])
    return o, where
@functools.lru_cache(2)
def atlas(S): return raster(layout()[0], plan()['T'], S)
def raster(UV, T, S):
    """for each texel: triangle and the two weights; S size of the square"""
    ti = np.full((S, S), -1, np.int32); wa = np.zeros((S, S), np.float32); wb = np.zeros((S, S), np.float32); Q = UV * S - .5
    for i, t in enumerate(T):
        a, b, c = Q[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, S - 1), min(y1, S - 1)
        if x1 < x0 or y1 < y0: continue
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; m = (u > -.02) & (v > -.02) & (w > -.02)
        s = np.s_[y0:y1 + 1, x0:x1 + 1]; m &= (ti[s] < 0) | ((u > 0) & (v > 0) & (w > 0)); ti[s][m] = i; wa[s][m] = v[m]; wb[s][m] = w[m]
    return ti, wa, wb

# ---------------------------------------------------------------- one person in one state: the sculpted net in MakeHuman's space and in the game's
MORPH = {}
def spec(id): C = CAST[id]; return {**C, 'mod': {**C.get('mod', {}), **MODS[id]}}
@functools.lru_cache(None)
def base(id):
    V = h.shape(spec(id)); V = shape2(V, id); W = sculpt(V, id); P, info = h.stand(V, id, spec(id).get('girth')); hs = info['scale'] * (spec(id).get('girth') or {}).get('head', 1); K, w = h.gameweights(P, info['R'], info['bone']); D = np.zeros((len(P), 29)); np.put_along_axis(D, K, w, 1); e, q = face(V, id)
    return dict(V0=V, V=W, P=P + (W - V) * hs, hs=hs, info=info, D=D, e=e, q=q)
# own pushes, in units of the face (eye line to chin = 1.04), measured from the point between the eyes: (kind, centre, reach, amount). x is mirrored
_C = [('move', (.30, -.62, .20), (.14, .14, .16), (-.004, 0, -.016)), ('move', (.36, -.27, .20), (.17, .13, .22), (.004, .010, .022)), ('move', (.50, -.20, .00), (.16, .10, .20), (.008, .008, .010)), ('move', (.42, -.52, .12), (.16, .14, .24), (-.012, 0, -.010)), ('move', (0, -.36, .42), (.12, .10, .12), (0, .004, -.018)), ('move', (0, -.80, .32), (.17, .055, .14), (0, 0, -.022)), ('move', (0, -.97, .24), (.13, .08, .14), (0, 0, .008))]  # fuller cheek apple, cheekbone, a hollow below it; nose tip a little shorter and lifted
_J = [('move', (.47, -.76, -.22), (.16, .14, .26), (.010, -.014, .004)), ('move', (.34, -1.04, -.28), (.20, .16, .30), (-.030, .030, -.010)), ('move', (0, -1.10, -.16), (.24, .10, .20), (0, .030, -.010))]  # the edge of the jaw out and down, the neck under it in
PUSH = {'rin': _J + _C + [('move', (.34, -.36, .22), (.18, .16, .22), (.004, .004, .010)), ('move', (0, -.36, .42), (.12, .10, .12), (0, .008, -.002)), ('move', (0, -.45, .28), (.12, .05, .12), (0, .008, 0))], 'suzu': _J + _C + [('move', (.42, -.60, .10), (.18, .20, .22), (-.004, 0, -.018)), ('move', (0, -.98, .12), (.12, .12, .16), (0, .004, .012))], 'sayo': _J + _C + [('move', (.48, -.20, .06), (.18, .10, .22), (.000, .006, .004)), ('move', (.40, -.48, .16), (.16, .14, .22), (.006, 0, .006))], 'ganji': _J + [('move', (.54, -.62, -.22), (.18, .20, .30), (.022, -.012, .0)), ('move', (.46, -.22, .05), (.16, .10, .20), (.006, .004, .010)), ('move', (.40, -.48, .12), (.14, .14, .2), (-.012, 0, -.010))]}
# the outline from the front: how far the side of the face goes in at each height (eye line 0, chin -1.04). Only the side of the face and the jaw move, never the scalp or the ears' back
WID = {
 'rin': ([.34, .10, -.20, -.40, -.56, -.70, -.80, -.90, -1.0, -1.2], [0, .024, .026, .040, .060, .082, .090, .076, .040, 0]),
 'suzu': ([.34, .10, -.20, -.40, -.56, -.70, -.80, -.90, -1.0, -1.2], [0, .022, .034, .052, .072, .098, .110, .092, .052, 0]),
 'sayo': ([.34, .10, -.20, -.40, -.56, -.70, -.80, -.90, -1.0, -1.2], [0, .008, .004, .020, .040, .066, .078, .068, .038, 0]),
}
CHIN = {'rin': .78, 'suzu': .64, 'sayo': .72, 'ganji': 1.}  # width of the front of the chin
# the nose: width of the bridge, of the middle and of the wings against the net's own, and of the tip
NOSE = {'rin': (.76, .72, .84), 'suzu': (.70, .70, .84), 'sayo': (.72, .72, .84), 'ganji': (.92, .85, .88)}
def outline(V, id):
    e, q = face(V); X = (V - e) / q; ax, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; sg = np.sign(X[:, 0]); D = np.zeros_like(X)
    if WID.get(id): ys, d = WID[id]; D[:, 0] -= sg * np.interp(-y, -np.array(ys), d) * ss(.16, .50, ax) * ss(-.95, -.50, z); k = 1 - (1 - CHIN.get(id, 1)) * ss(-.70, -.88, y) * ss(-.18, .06, z) * ss(-1.30, -1.08, y); D[:, 0] += X[:, 0] * (k - 1) * ss(.50, .30, ax)
    b, m, w = NOSE.get(id, (1, 1, 1)); k = np.interp(-y, [-.10, .05, .22, .40, .50], [1, b, m, w, 1]); g = ss(.21, .13, ax) * ss(.02, .16, z + .25 * ss(.0, -.3, y) * 0); D[:, 0] += X[:, 0] * (k - 1) * g; return V + D * q
# the mouth, drawn: half width, height of the middle (from the eye line), upper and lower lip heights, their fullness, cupid's bow, corner lift
_L = dict(w=.218, y=-.565, up=.072, lo=.098, fu=.043, fl=.052, bow=.10, lift=.004, z=0., wav=.004, eu=(1.75, .92), el=(2.6, .88))
LIPS = {'rin': {**_L, 'y': -.540, 'w': .196, 'up': .068, 'lo': .092, 'bow': .20, 'lift': .016, 'eu': (1.7, 1.12), 'el': (2.0, 1.08)}, 'suzu': {**_L, 'y': -.545, 'w': .184, 'up': .067, 'lo': .088, 'bow': .24, 'lift': .012, 'eu': (1.7, 1.12), 'el': (2.0, 1.08)}, 'sayo': {**_L, 'y': -.552, 'w': .196, 'up': .072, 'lo': .094, 'bow': .24, 'lift': .016, 'eu': (1.7, 1.10), 'el': (2.0, 1.06)}, 'ganji': {**_L, 'y': -.585, 'w': .200, 'up': .062, 'lo': .088, 'fu': .036, 'fl': .044, 'bow': .14, 'lift': .014, 'eu': (2.0, .9), 'el': (2.2, .9)}}
def face(V, id=None):
    """middle between the eyes and the size of the face. With id: the frame as it was before STYLE redrew the proportions, so that hairline, ears, brows and beard keep their places"""
    if id and ('frame', id) in MORPH: return MORPH['frame', id]
    a, r = eyeball(V, 'l'); b, _ = eyeball(V, 'r'); e = (a + b) / 2; return e, (e[1] - V[5296][1]) / 1.03
# STYLE: the proportions, redrawn on the finished head. eye: how far each eye goes out, up, forward · ys: heights of the middle of the face, old → new (nose, mouth and chin go up, the neck and everything from the ears back stays) · ops: pushes in the new places
_YO = [.30, -.02, -.12, -.30, -.41, -.60, -.75, -1.03, -1.20, -1.42]; _YS = (_YO, [.30, -.02, -.114, -.276, -.378, -.558, -.692, -.955, -1.150, -1.42])
_YR = (_YO, [.30, -.02, -.113, -.272, -.372, -.555, -.700, -.985, -1.170, -1.42]); _YL = (_YO, [.30, -.02, -.116, -.284, -.388, -.565, -.700, -.965, -1.155, -1.42]); _YG = (_YO, [.30, -.02, -.116, -.284, -.390, -.566, -.715, -1.01, -1.19, -1.42])
_S = [('move', (.37, -.24, .16), (.20, .16, .24), (.008, .012, .016)), ('move', (.40, -.46, .10), (.15, .13, .22), (.012, .004, .006)), ('move', (0, -.865, .20), (.12, .075, .14), (0, 0, .020)), ('move', (0, -.715, .26), (.14, .035, .12), (0, 0, -.016)), ('move', (0, -.975, .20), (.22, .05, .10), (0, .010, -.022)), ('move', (.32, .13, .16), (.17, .06, .20), (0, -.004, .022)), ('move', (.175, .085, .12), (.10, .10, .16), (0, 0, .040)), ('move', (.24, .235, .20), (.22, .065, .20), (0, 0, -.014)), ('move', (0, .16, .24), (.10, .09, .14), (0, 0, -.008)), ('move', (0, -.26, .44), (.09, .12, .13), (0, .006, -.034)), ('move', (0, -.06, .26), (.08, .10, .12), (0, 0, -.006))]
_G = [('move', (.38, -.22, .12), (.18, .10, .22), (.004, .006, .010)), ('move', (.40, -.46, .10), (.14, .13, .2), (-.010, 0, -.008)), ('move', (0, -.90, .20), (.16, .08, .14), (0, 0, .012)), ('move', (.165, .06, .10), (.085, .08, .14), (0, 0, .014)), ('move', (0, -.34, .40), (.10, .09, .13), (0, .010, -.018))]
STYLE = {'rin': dict(eye=(.034, 0, .038), ys=_YR, ops=_S), 'suzu': dict(eye=(.030, 0, .038), ys=_YS, ops=_S), 'sayo': dict(eye=(.022, 0, .032), ys=_YL, ops=_S + [('move', (.47, -.17, .05), (.16, .10, .20), (.002, .004, .005)), ('move', (0, .36, .16), (.34, .14, .2), (0, 0, -.012))]), 'ganji': dict(eye=(.006, 0, .008), ys=_YG, ops=_G)}
PROFILE = [((0, -.700, .26), (.15, .042, .14), (0, 0, -.024)), ((0, -.835, .22), (.13, .070, .16), (0, 0, .020)), ((0, -.965, .16), (.22, .050, .14), (0, .014, -.034))]  # the women's chin from the side: a hollow under the lip, a round ball, and its lower edge turned in
def restyle(V, id):
    S = STYLE.get(id); MORPH['frame', id] = MORPH.get(('frame', id)) or face(V); e, q = face(V, id)
    if not S: return V
    X = (V - e) / q; ax = np.abs(X[:, 0]); D = np.zeros_like(X); hl = [h.data_group(f'helper-{a}-eye') for a in 'lr']
    ys, yn = S['ys']; D[:, 1] = (np.interp(-X[:, 1], -np.array(ys), yn) - X[:, 1]) * (X[:, 1] < ys[0]) * (X[:, 1] > ys[-1]) * ss(-.52, -.02, X[:, 2] + .10 * ss(-.7, -1., X[:, 1])) * ss(.66, .48, ax)
    dx, dy, dz = S['eye']; g = ss(.0, .11, ax) * ss(.62, .42, ax) * ss(.36, .14, np.abs(X[:, 1])) * ss(-.3, -.05, X[:, 2]); D += g[:, None] * np.stack([np.sign(X[:, 0]) * dx, np.full(len(X), dy), np.full(len(X), dz)], 1)
    for i, sx in zip(hl, (1, -1)): D[i] = [sx * dx, dy, dz]
    V = V + D * q; X = (V - e) / q; D = np.zeros_like(X)
    for kind, c, r, a in S['ops']:
        for sx in ((1, -1) if c[0] else (1,)): g = np.exp(-(((X - np.array(c) * [sx, 1, 1]) / r) ** 2).sum(1)); D += g[:, None] * (np.array(a) * [sx, 1, 1])
    for i in hl: D[i] = 0
    return oval(V + D * q, id)
# OVAL: the outline from the front, drawn: height → half width. The side of the face is brought to it, most at the edge, not at all near the nose and lips
_OY = [.10, -.05, -.15, -.25, -.35, -.45, -.55, -.65, -.75, -.85, -.92]
OVAL = {'rin': (_OY, [None, .592, .590, .584, .571, .548, .514, .466, .400, .312, .226]), 'suzu': (_OY, [None, .594, .590, .581, .564, .536, .498, .446, .378, .290, .208]), 'sayo': (_OY, [None, .594, .590, .581, .563, .537, .500, .448, .380, .294, .214])}
def oval(V, id):
    if id not in OVAL: return V
    e, q = face(V, id); n = net(); F = np.unique(n['F'][n['face']]); ys, w = OVAL[id]; ys = np.array(ys)
    for _ in range(2):
        X = (V - e) / q; Y = X[F]; Y = Y[(Y[:, 2] > -.50) & (underjaw(Y + [0, .02, 0], 1) < .5)]; now = np.array([np.max(np.abs(Y[:, 0]) * (np.abs(Y[:, 1] - y) < .035)) for y in ys]); k = np.array([1 if b is None else np.clip(b / a, .75, 1.15) for a, b in zip(now, w)]); MORPH['wide', id] = now
        ax = np.abs(X[:, 0]); r = np.interp(-X[:, 1], np.r_[-ys, 1.12], np.r_[k, 1.]); r[X[:, 1] > ys[0]] = 1; f = np.interp(-X[:, 1], -ys, np.maximum(now, .12)); V = V + np.stack([X[:, 0] * (r - 1) * ss(.30, .95, ax / f) * ss(-.72, -.45, X[:, 2]), 0 * ax, 0 * ax], 1) * q
    return V
def soften(V, id, n=12):
    """takes the small lumps out of cheek, jaw and chin: the net is evened out there and pushed back out again, so that it does not shrink; eyes, nose, lips, neck and ears are left alone"""
    import scipy.sparse as sp
    e, q = face(V, id); X = (V - e) / q; ax, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; m = net(); F = m['F']; a = np.concatenate([F[:, [k, (k + 1) % 4]] for k in range(4)]); A = sp.coo_matrix((np.ones(2 * len(a)), (np.r_[a[:, 0], a[:, 1]], np.r_[a[:, 1], a[:, 0]])), (len(V), len(V))).tocsr(); A.data[:] = 1; dg = np.asarray(A.sum(1)).ravel(); dg[dg == 0] = 1; A = sp.diags(1 / dg) @ A
    w = np.where((m['mr'] >= 9) | (np.abs(m['mr']) > 90), 1., 0) * np.where(m['er'] < 20, 0, 1) * ss(-.10, -.26, y) * ss(-1.10, -.98, y) * ss(-.50, -.36, z) * np.clip(ss(.17, .27, ax) + ss(-.62, -.70, y), 0, 1); w[~np.isin(np.arange(len(V)), m['body'])] = 0; w[np.unique(F[m['inmouth']])] = 0
    for _ in range(n): V = V + (A @ V - V) * (w * .6)[:, None]; V = V + (V - A @ V) * (w * .45)[:, None]
    return V
@functools.lru_cache(None)
def liploops():
    """loops of 38 round the mouth from the crack (0) out to 9, same spokes, starting at the left corner"""
    n = net(); nb, F = n['nb'], n['F']; vf = defaultdict(set); [vf[v].add(i) for i, f in enumerate(F) for v in f]; V = h.data()['V']; s0 = set(n['MO'][0]); a = max(s0, key=lambda v: V[v][0]); L = [a, max((x for x in nb[a] if x in s0), key=lambda x: V[x][1])]
    while len(L) < 38: L.append(next(x for x in nb[L[-1]] if x in s0 and x not in L[-2:]) if len([x for x in nb[L[-1]] if x in s0 and x != L[-2]]) == 1 else min((x for x in nb[L[-1]] if x in s0 and x != L[-2]), key=lambda x: abs(V[x][0] - 2 * V[L[-1]][0] + V[L[-2]][0])))
    O = [np.array(L)]
    for k in range(1, 10): t = set(n['MO'][k]); O.append(np.array([next(x for x in nb[v] if x in t) for v in O[-1]]))
    return O
def lips(V, id, **st):
    """places of the lip loops. st: gap, wide, corner (up), pout"""
    e, q = face(V, id); O = liploops(); L = {**LIPS[id], **{}}; w = L['w'] * (1 + st.get('wide', 0)); X = (V - e) / q; x0 = X[O[4]][:, 0]; m = len(x0); t = x0 / np.abs(x0).max(); up = np.arange(m) <= m // 2
    a = np.arange(m) / m * 2 * np.pi; t = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 1.0; at = np.abs(t); i, p = [], []; tz = X[O[1]]; zc = tz[np.abs(tz[:, 0]).argsort()[:4], 2].mean() + .012 + L['z']; zk = X[O[2]][np.abs(X[O[2]][:, 0]).argmax(), 2]
    arch = zc - (zc - zk) * at ** 2.3; y0 = L['y'] + L['lift'] * at ** 2 + L.get('wav', .010) * np.cos(np.clip(at / .62, 0, 1) * np.pi * 2) * (1 - ss(.45, .7, at)) - L.get('wav', .010) * .6 * gs(at, .16)
    fl_ = st.get('flat', 0); bow = 1 + L['bow'] * (1 - fl_) * (gs(at - .27, .15) - 1.15 * gs(at, .13)); hu = L['up'] * (1 - .28 * fl_) * np.clip(1 - at ** L.get('eu', (1.9, .85))[0], 0, 1) ** L.get('eu', (1.9, .85))[1] * bow; hl = L['lo'] * (1 - .20 * fl_) * np.clip(1 - at ** L.get('el', (2.5, .80))[0], 0, 1) ** L.get('el', (2.5, .80))[1]; full = np.clip(1 - at ** 2, 0, 1) ** .7
    for k, s, b in ((1, -.05, -.25), (2, .03, .10), (3, .13, .52), (4, .33, .92), (5, .58, 1.0), (6, .82, .78), (7, 1.0, .50), (8, 1.13, .34)):
        yu, yl = y0 + hu * s + (.004 if k == 8 else 0), y0 - hl * s - (.004 if k == 8 else 0); bu = L['fu'] * full * b, L['fl'] * full * (b if k < 5 else {5: .95, 6: .60, 7: .15, 8: -.22}[k]); z = arch + np.where(up, bu[0], bu[1]); xs = t * w * (1 + .012 * max(0, k - 2))
        gp, gu, gl = st.get('gap', 0), st.get('up', .45), st.get('lo', .55); yv = np.where(up, yu, yl) + np.where(up, gu, -gl) * gp * np.clip(1 - at ** 2.6, 0, 1) ** .7 * (1 - .10 * max(0, k - 4)) + st.get('corner', 0) * at ** 2.4; z = z - abs(st.get('wide', 0)) * .07 * at ** 2 - gp * .10 * (k < 7)
        z = z - at ** 6 * .012 * (k < 6); i.append(O[k]); p.append(np.stack([xs, yv, z], 1) * q + e)
    return np.concatenate(i), np.concatenate(p)
def shape2(V, id):
    e, q = face(V); X = (V - e) / q; D = np.zeros_like(X)
    for kind, c, r, a in PUSH[id]:
        for sx in ((1, -1) if c[0] else (1,)): g = np.exp(-(((X - np.array(c) * [sx, 1, 1]) / r) ** 2).sum(1)); D += g[:, None] * (np.array(a) * [sx, 1, 1])
    V = restyle(outline(V + D * q, id), id)
    if id != 'ganji':
        V = oval(soften(V, id), id); e, q = face(V, id); X = (V - e) / q; D = np.zeros_like(X)
        for c, r, a in PROFILE: g = np.exp(-(((X - np.array(c)) / r) ** 2).sum(1)); D += g[:, None] * np.array(a)
        V = V + D * q
    O4 = liploops()[4]
    for _ in range(4): # carry the whole region of the mouth to where the lips will be drawn, so that the lips need no pulling
        e, q = face(V, id); X = (V - e) / q; c = X[O4]; yc = (c[:, 1].max() + c[:, 1].min()) / 2; g = np.exp(-(X[:, 0] / .42) ** 2 - ((X[:, 1] - yc) / np.where(X[:, 1] > yc, .24, .36)) ** 2 - ((X[:, 2] - c[:, 2].mean()) / .55) ** 2); V = V + np.stack([X[:, 0] * g * (LIPS[id]['w'] * 1.0 / np.abs(c[:, 0]).max() - 1), g * (LIPS[id]['y'] - .012 - yc), 0 * g], 1) * q
    for k, ix in enumerate(net()['MI']): # the inside of the mouth a little smaller, so that it never shows through the cheek
        if k and len(ix): V[ix, 0] *= 1 - .24 * min(1, k / 3); V[ix, 2] -= .035 * q * min(1, k / 3); V[ix, 1] += (e[1] + LIPS[id]['y'] * q - V[ix, 1]) * .18 * min(1, k / 3)
    MORPH['raw', id] = V; return V + lipmove(V, V, id)
def lipmove(raw, V, id, **st):
    """moves the net V so that its mouth becomes the drawn one in state st"""
    n = net(); i, p = lips(raw, id, **st); far = np.concatenate(n['MO'][13:15]); free = np.setdiff1d(np.where((n['mr'] <= 14) & (n['mr'] >= -5))[0], far); return biharm(raw, n['F'], free, i, p - V[i])
def push(V, id, ops):
    e, q = face(V, id); X = (V - e) / q; D = np.zeros_like(X); S = STYLE.get(id)
    for c, r, a in ops:
        if S: c = (c[0], -np.interp(-c[1], -np.array(S['ys'][0]), -np.array(S['ys'][1])), c[2])  # their places were found on the old heights
        for sx in ((1, -1) if c[0] else (1,)): g = np.exp(-(((X - np.array(c) * [sx, 1, 1]) / r) ** 2).sum(1)); D += g[:, None] * (np.array(a) * [sx, 1, 1])
    return D * q

# ---------------------------------------------------------------- expressions: the sculpted net in every state
def units(V, **k):
    D = np.zeros_like(V)
    for n, w in k.items():
        for m in ([n.replace('SIDE', a) for a in ('left', 'right')] if 'SIDE' in n else [n]):
            for e, y in (('asian', .5), ('caucasian', .5)): i, v = h.target(f"expression/units/{e}/{m.replace('_', '-')}"); D[i] += v * w * y
    return D
# every movement is drawn for full strength; the game mixes them (figure.js mimic), so each one is a plain difference to the resting face and the mirror image of itself.
SMILE = {'rin': dict(corner=.088, wide=.24, flat=.42, cheek=.050, lid=1.0), 'suzu': dict(corner=.066, wide=.19, flat=.38, cheek=.032, lid=.6), 'sayo': dict(corner=.076, wide=.17, flat=.34, cheek=.032, lid=.75), 'ganji': dict(corner=.066, wide=.17, flat=.30, cheek=.046, lid=1.0)}
CRY = {'rin': dict(up=.070, lo=.250, wide=.10, corner=-.070), 'suzu': dict(up=.068, lo=.235, wide=.08, corner=-.066), 'sayo': dict(up=.072, lo=.240, wide=.08, corner=-.066), 'ganji': dict(up=.056, lo=.215, wide=.09, corner=-.058)}  # the shout: how far the lips go up and down, how much wider, how far the corners sink
GRIT = {'rin': dict(up=.044, lo=.066, wide=.17, corner=.004), 'suzu': dict(up=.040, lo=.060, wide=.15, corner=-.004), 'sayo': dict(up=.042, lo=.062, wide=.15, corner=-.004), 'ganji': dict(up=.044, lo=.068, wide=.18, corner=-.006)}
def lipzone(id):  # face places of the lips at rest, how far out a point lies (0 middle .. 1 corner), upper half or not
    b = base(id); O = liploops(); X = (b['V'] - b['e']) / b['q']; m = 38; a = np.arange(m) / m * 2 * np.pi; return O, X, a, np.arange(m) <= m // 2
def lipopen(id, up, lo, wide, corner, sq=.8, thin=.86, back=.34, peak=.008):
    """places of the lip loops round an open mouth: the opening is drawn as one outline, the red of the lips lies round it as an even band"""
    O, X, a, upp = lipzone(id); L = LIPS[id]; b = base(id); w = L['w']; t, sn = np.cos(a), np.abs(np.sin(a)); at = np.abs(t); y0 = L['y'] + L['lift'] * at ** 2; yc = L['y'] + L['lift'] + corner
    x = np.sign(t) * at ** .96 * w * (1 + wide); f = np.clip(sn, 0, 1) ** sq; y = np.where(upp, yc + (L['y'] + up - yc) * f + peak * gs(at - .42, .2) - peak * .5 * gs(at, .14), yc + (L['y'] - lo - yc) * f)
    q = np.stack([x, y], 1); tg = unit(np.roll(q, -1, 0) - np.roll(q, 1, 0)); nn = np.stack([tg[:, 1], -tg[:, 0]], 1); nn *= np.sign((nn * (q - [0, y.mean()])).sum(1).mean()); nn = unit(nn * [.55, 1])  # out of the mouth, a little more up and down than sideways
    zr = X[O[2]]; k0 = np.abs(zr[:, 0]).argsort()[:4]; zc, zk = zr[k0, 2].mean(), zr[np.abs(zr[:, 0]).argmax(), 2]; arch = lambda x_: zc - (zc - zk) * (np.abs(x_) / w) ** 2.2
    bow = 1 + L['bow'] * .8 * (gs(at - .27, .15) - 1.15 * gs(at, .13)); th = np.where(upp, L['up'] * bow, L['lo']) * thin * (.24 + .76 * sn ** .9); full = sn ** .8; i, P = [], []; O = [*O, lipinner()]
    for k, s_, z_ in ((9 + 1, .30, -.13), (0, .02, -.055), (1, -.01, -.018), (2, .02, .0), (3, .13, .62), (4, .33, .98), (5, .58, 1.0), (6, .82, .74), (7, 1.0, .42), (8, 1.14, .22)):
        r = q + nn * (th * s_)[:, None]; z = arch(r[:, 0]) + (z_ if s_ < .02 or k in (0, 10) else 0) + (0 if s_ < .02 or k in (0, 10) else z_) * np.where(upp, L['fu'], L['fl']) * full * .95 - np.maximum(L['y'] + 0 - r[:, 1], 0) * back * ss(0, .06, L['y'] - r[:, 1]) * np.where(upp, .5, 1); i.append(O[k]); P.append(np.column_stack([r, z]) * b['q'] + b['e'])
    return np.concatenate(i), np.concatenate(P)
@functools.lru_cache(None)
def lipinner():  # the loop just inside the crack, on the same spokes as liploops
    n = net(); t = set(n['MI'][1]); return np.array([next(x for x in n['nb'][v] if x in t) for v in liploops()[0]])
def mouthto(id, i, P, J=None):
    """the skin between the drawn lips and the cheeks (which follow J, the jaw) finds its own place: outside by place, so that left and right come out alike although the net does not, inside along the net"""
    from scipy.interpolate import RBFInterpolator
    n = net(); V = base(id)['V']; J = np.zeros_like(V) if J is None else J; O = liploops(); rim = np.concatenate(n['MO'][13:15]); deep = np.concatenate(n['MI'][6:9]); D = np.zeros_like(V); D[i] = P - V[i]; out = J.copy(); out[i] = D[i]
    h_ = np.r_[O[7], O[8]]; mid = np.where((n['mr'] >= 9) & (n['mr'] <= 12))[0]; mid = np.setdiff1d(mid, i); src = np.r_[h_, rim]; X0 = np.r_[V[src], V[src] * [-1, 1, 1]]; Y0 = np.r_[D[h_], J[rim]]; Y0 = np.r_[Y0, Y0 * [-1, 1, 1]]; _, u = np.unique(np.round(X0, 3), axis=0, return_index=True); out[mid] = RBFInterpolator(X0[u], Y0[u], kernel='thin_plate_spline', smoothing=1e-4)(V[mid])
    ring = np.setdiff1d(np.where((n['mr'] >= 5) & (n['mr'] <= 12))[0], np.concatenate([O[k] for k in range(6)]))  # no crease beside the corner: the way each point goes is evened out over its neighbours
    for _ in range(14): out[ring] = .5 * out[ring] + .5 * np.array([out[list(n['nb'][v])].mean(0) for v in ring])
    free = np.setdiff1d(np.where((n['mr'] <= 0) & (n['mr'] >= -8))[0], np.r_[i, deep]); hand = np.r_[i, deep]; X = biharm(MORPH['raw', id], n['F'], free, hand, np.r_[D[i], J[deep]]); out[free] = X[free]; return out
CHINDROP = {'rin': (.52, .10), 'suzu': (.80, .30), 'sayo': (.80, .30), 'ganji': (.80, .35)}  # how much of the jaw's way the chin goes, down and back: RIN's collar stands right under it
def jawdrop(id, lo):
    b = base(id); J = units(b['V0'], mouth_open=1.); O = liploops(); r = O[6][24:34]; J = J * (lo * .92 * b['q'] / -J[r][:, 1].mean()); y = ((b['V'] - b['e']) / b['q'])[:, 1]; k = ss(-.62, -.92, y); d, z = CHINDROP[id]; J[:, 1] *= 1 - (1 - d) * k; J[:, 2] *= .55 - (.55 - z) * k; return J
def state(id, m):
    b = base(id); V = b['V0']; W = b['V']; lid = lambda **k: sculpt(V, id, **k) - V
    if m == 'blink': return sculpt(V, id, close=1)
    if m == 'wide': return sculpt(V, id, wide=1) + units(V, eyebrows_SIDE_up=.35)
    if m == 'browDown': return sculpt(V, id, close=.09, squint=.12) + units(V, eyebrows_SIDE_down=.9)
    if m == 'browUp': return W + units(V, eyebrows_SIDE_up=.9)
    if m == 'smile':
        S = SMILE[id]; i, p = lips(MORPH['raw', id], id, wide=S['wide'], corner=S['corner'], flat=S['flat']); p = wrap(id, i, p); c = S['cheek']
        ops = [((.36, -.31, .20), (.19, .14, .25), (.006, c, c * .62)), ((.30, -.46, .26), (.11, .10, .16), (.010, .010, .008)), ((.115, -.41, .30), (.06, .06, .10), (.008, .004, 0))]
        if id == 'rin': ops += [((.305, -.545, .13), (.030, .045, .10), (0, 0, -.030))]  # dimples
        return V + lid(close=.05, squint=S['lid']) + mouthto(id, i, p) + push(V, id, ops)
    if m == 'open':
        S = CRY[id]; J = jawdrop(id, S['lo']); i, p = lipopen(id, **S); return V + lid() + mouthto(id, i, p, J) + push(V, id, [((.115, -.41, .30), (.065, .06, .10), (.008, .014, .004)), ((.36, -.29, .20), (.17, .13, .24), (.004, .020, .014)), ((.27, -.47, .24), (.05, .09, .12), (0, .006, -.008))])
    if m == 'grit':
        i, p = lipopen(id, **GRIT[id], sq=.55, thin=.76, back=.12, peak=.010); return V + lid(close=.05, squint=.42) + mouthto(id, i, p) + push(V, id, [((.35, -.30, .22), (.18, .14, .25), (.004, .026, .016)), ((.115, -.41, .30), (.065, .06, .10), (.010, .016, .004)), ((.30, -.46, .24), (.09, .12, .14), (0, .006, -.004)), ((0, -.98, .1), (.25, .10, .3), (0, -.010, 0))]) + units(V, nose_compression=.25, eyebrows_SIDE_down=.45)
    if m == 'sad': i, p = lips(MORPH['raw', id], id, wide=-.02, corner=-.030, flat=-.1); return V + lid(close=.10) + units(V, eyebrows_SIDE_inner_up=.8) + mouthto(id, i, p)
    return W
def wrap(id, i, p):
    """lips that get wider go round the teeth, they do not stand out from the cheek"""
    b = base(id); X = (p - b['e']) / b['q']; x0 = (b['V'][i] - b['e']) / b['q']; w = LIPS[id]['w']; k = np.maximum(np.abs(X[:, 0]) / w, 0) ** 2.2 - (np.abs(x0[:, 0]) / w) ** 2.2; O = liploops(); zr = (b['V'][O[2]] - b['e']) / b['q']; dz = zr[np.abs(zr[:, 0]).argsort()[:4], 2].mean() - zr[np.abs(zr[:, 0]).argmax(), 2]; X[:, 2] = x0[:, 2] - .28 * dz * k; return X * b['q'] + b['e']

# ---------------------------------------------------------------- the loose bits: eyes, wet line, lashes, brows, teeth, tongue, beard
STRIP = lambda k, u, v: np.stack([(k + np.asarray(u)) / 8, np.asarray(v)], -1)
def inrect(n, u, v): a = RECT[n]; return np.stack([a[0] + np.asarray(u) * (a[2] - a[0]), a[1] + np.asarray(v) * (a[3] - a[1])], -1)
def rix(v):  # refined index of a point of the net
    if 'rix' not in MORPH: u = plan()['u']; m = np.full(len(h.data()['V']), -1); m[u] = np.arange(len(u)); MORPH['rix'] = m
    return MORPH['rix'][v]
def curve(P, k):  # Catmull-Rom through P, k points of equal step
    n = len(P); q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, 1, 12, endpoint=False)[:, None]; o = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in (q[i:i + 4] for i in range(n - 1))]
    o = np.vstack(o + [P[-1:]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; x = np.asarray(k) * L[-1] if np.ndim(k) else np.linspace(0, L[-1], k); return np.stack([np.interp(x, L, o[:, j]) for j in range(P.shape[1])], 1)
def lidline(R, side, up, loop):
    """points of one lid loop from the inner to the outer corner on the refined net R"""
    S = lidnet()['lr'.index(side)]; V = h.data()['V']; sx = 1 if side == 'l' else -1; x = V[S[12]][:, 0] * sx; n = 28; i0, i1 = x.argmin(), x.argmax(); a = [(i0 + k) % n for k in range((i1 - i0) % n + 1)]; b = [(i0 - k) % n for k in range((i0 - i1) % n + 1)]
    if V[S[12]][a, 1].mean() < V[S[12]][b, 1].mean(): a, b = b, a
    return R[rix(S[loop][a if up else b])]
TH = np.array([0, 11, 21, 28, 35, 47, 63, 79, 92]) * np.pi / 180; SEG = 16; EYEV = 1.18
def eyegeo(id, V, side, blink=0):
    c, r = eyeball(V, side, id); a = np.arange(SEG) / SEG * 2 * np.pi; P, U = [[0, 0, 1.035]], [[.5, .5]]
    for t in TH[1:]:
        k = 1 + .035 * (1 - ss(.10, .56, t)); s = np.sin(t); x, y = s * np.cos(a), s * np.sin(a); P += list(np.stack([x * k * (1 + .15 * ss(.6, 1, np.abs(x))), y * k, np.full(SEG, np.cos(t) * k)], 1)); f = min(t / (2 * EYEV), .5); U += list(np.stack([.5 + f * np.cos(a), .5 - f * np.sin(a)], 1))
    P = np.array(P); P[:, 2] -= .30 * ss(.98, 1.10, np.abs(P[:, 0])); P = P * r + c - [0, 0, blink * .02 * r]; T = [[0, 1 + j, 1 + (j + 1) % SEG] for j in range(SEG)]
    for i in range(len(TH) - 2): o = 1 + i * SEG; T += [q for j in range(SEG) for q in ([o + j, o + SEG + j, o + SEG + (j + 1) % SEG], [o + j, o + SEG + (j + 1) % SEG, o + (j + 1) % SEG])]
    U = np.array(U); return P, np.array(T), inrect('eye', U[:, 0], U[:, 1])
def strips(C, side, w, taper=1.):  # C (n,k,3) centre lines, side (n,k,3) half width directions, w (k) → two sided strips
    n, k = C.shape[:2]; w = np.asarray(w)[None, :, None]; P = np.stack([C - side * w, C + side * w], 2).reshape(-1, 3); T = []
    for i in range(n):
        for j in range(k - 1): o = (i * k + j) * 2; T += [[o, o + 1, o + 3], [o, o + 3, o + 2]]
    return P, np.array(T)
LASH = {'rin': dict(ln=.26, flick=.30, wing=(.27, .26)), 'suzu': dict(ln=.25, flick=.32, wing=(.33, .27)), 'sayo': dict(ln=.26, flick=.36, wing=(.44, .36)), 'ganji': dict(ln=.09, flick=.1, wing=(.05, .01))}
def lashband(id, R, side, m=None):
    """one dark line of upper lashes, thickest at the outer third, its edge a little broken. No single hairs"""
    L = LASH[id]; r = eyeball(base(id)['V0'], side, id)[1]; n, k = 19, 15; t = np.r_[np.linspace(.02, .82, k - 3), .88, .94, 1.]; a, b = curve(lidline(R, side, 1, 12), t), curve(lidline(R, side, 1, 14), t); dt = unit(np.gradient(a, axis=0)); B = unit(b - a); B = unit(B - dt * (B * dt).sum(1, keepdims=True)); N = np.cross(dt, B); N *= np.sign((N * [0, 0, 1]).sum(1).mean())
    l = r * L['ln'] * (.62 if m == 'blink' else 1) * (.20 + .80 * ss(.08, .80, t)); fl = L['flick'] * ss(.35, 1, t); up = np.array([0, 1., 0]); rows = [a - B * .012 * r]
    for x in (.45, 1.): rows.append(a + l[:, None] * (N * (.80 * x - .20 * x * x) + B * (.10 * x + .42 * x * x) + dt * (fl * x)[:, None]))
    sx = 1 if side == 'l' else -1; j = k - 4; Rr = np.array([sx, 0, 0.]); tip = a[-1] + r * (Rr * L['wing'][0] + up * L['wing'][1]) - N[-1] * .02 * r; lo, hi = rows[0], rows[2]; h0 = hi[j]; tg = unit(hi[j] - hi[j - 1]); ctl = h0 + tg * np.linalg.norm(tip - h0) * .50; m = n - 1 - j; l0 = lo[j]; tl = unit(lo[j] - lo[j - 1]); ct0 = l0 + tl * np.linalg.norm(tip - l0) * .62
    for z in range(1, m + 1): # past the outer iris the line leaves the lid: its lower edge swings out and up to the tip in one bend, its upper edge comes down to it, a long taper without a block at the corner
        q = z / m; i_ = j + z; p2 = h0 * (1 - q) ** 2 + 2 * q * (1 - q) * ctl + tip * q * q; p0 = l0 * (1 - q) ** 2 + 2 * q * (1 - q) * ct0 + tip * q * q; o = ((p0 + p2) / 2, p2)
        if i_ < k: rows[1][i_], rows[2][i_] = o
        else: rows = [np.vstack([w_, v_]) for w_, v_ in zip(rows, (p0, *o))]
    t = np.r_[t, 1 + np.linspace(0, .06, n - k + 1)[1:]]; N = np.vstack([N, np.repeat(N[-1:], n - k, 0)])
    P = np.stack(rows, 1).reshape(-1, 3); T = np.array([q for i in range(n - 1) for j in (0, 1) for o in [i * 3 + j] for q in ([o, o + 3, o + 4], [o, o + 4, o + 1])]); U = STRIP(1, np.repeat(.25 + .45 * t, 3), (np.array([.35, .52, .74]) + (np.array([.35, .42, .50]) - [.35, .52, .74]) * ss(.80, .95, t)[:, None]).ravel()); return P, T, U, np.repeat(N, 3, 0)
def lashes(id, R, side, m=None):
    if id in LASH: return lashband(id, R, side, m)
    E = EYE[id]; r = eyeball(base(id)['V0'], side, id)[1]; rg = np.random.default_rng(7); out = []; man = id == 'ganji'
    for up, n, ln in ((1, 22 if not man else 14, (.46 if not man else .24)), (0, 10 if not man else 0, .12)):
        if not n: continue
        t = np.linspace(.05 if up else .22, .995 if up else .93, n) + rg.uniform(-.3, .3, n) / n; t = np.clip(t, 0, 1); a, b = curve(lidline(R, side, up, 12), t), curve(lidline(R, side, up, 14), t); dt = curve(lidline(R, side, up, 12), np.clip(t + .02, 0, 1)) - curve(lidline(R, side, up, 12), np.clip(t - .02, 0, 1)); dt = unit(dt)
        B = unit(b - a); B = unit(B - dt * (B * dt).sum(1, keepdims=True)); N = np.cross(dt, B); N *= np.sign((N * [0, 0, 1]).sum(1).mean()) ; k = 4 if up else 3; tau = np.linspace(0, 1, k); fan = (t - .38) * 1.15 + rg.uniform(-.10, .10, n)
        L = ln * r * ((.52 + .60 * ss(.0, .75, t)) * (1 - .25 * ss(.93, 1, t)) if up else (.7 + .4 * t)) * rg.uniform(.86, 1.08, n); C = np.zeros((n, k, 3))
        for j, x in enumerate(tau): C[:, j] = a + B * (.004 * r) + L[:, None] * (N * (.80 * x - .12 * x * x) + B * ((-.10 * x + .72 * x * x) if up else (.45 * x + .1 * x * x)) + dt * (fan * x * (.75 + .35 * x))[:, None])
        w = (np.array([.050, .042, .022, .0015]) if up else np.array([.010, .007, .0015])) * r; P, T = strips(C, np.repeat(dt[:, None], k, 1), w); c0 = rg.uniform(.35, .65, n); U = np.stack([np.repeat(c0, k * 2) + np.tile([-.02, .02], n * k), np.tile(np.repeat(np.linspace(.12, .55, k), 2), n)], 1)
        out.append((P, T, STRIP(1, U[:, 0], U[:, 1]), np.repeat(np.repeat(N, k, 0), 2, 0)))
    n = 15; t = np.linspace(.02, .995, n); a, b = curve(lidline(R, side, 1, 12), t), curve(lidline(R, side, 1, 14), t); dt = unit(np.gradient(a, axis=0)); B = unit(b - a); B = unit(B - dt * (B * dt).sum(1, keepdims=True)); N = np.cross(dt, B); N *= np.sign((N * [0, 0, 1]).sum(1).mean())
    L = r * (.17 if not man else .06) * (.30 + .85 * ss(.0, .72, t)) * (1 - .35 * ss(.90, 1, t)); E1 = a + B * (.004 * r) + L[:, None] * (N * .72 + B * .12 + dt * ((t - .38) * .5)[:, None]); P = np.stack([a - B * .004 * r, E1], 1).reshape(-1, 3); T = np.array([q for i in range(n - 1) for q in ([2 * i, 2 * i + 2, 2 * i + 3], [2 * i, 2 * i + 3, 2 * i + 1])]); u = .30 + .40 * t
    out.append((P, T, STRIP(1, np.repeat(u, 2), np.tile([.12, .30], n)), np.repeat(N, 2, 0)))
    o, P, T, U, N = 0, [], [], [], []
    for a in out: P.append(a[0]); T.append(a[1] + o); U.append(a[2]); N.append(a[3]); o += len(a[0])
    return np.concatenate(P), np.concatenate(T), np.concatenate(U), np.concatenate(N)
def wetline(id, R, side):
    r = eyeball(base(id)['V0'], side, id)[1]; c = eyeball(base(id)['V0'], side, id)[0]; t = np.linspace(.03, .97, 13); a = curve(lidline(R, side, 0, 11), t); d = unit(a - c); hi = c + d * (r * 1.012); hi[:, 1] += .035 * r * np.sin(np.pi * t) ** .5; lo = a - d * .004 * r; P = np.stack([lo, (lo + hi) / 2 + d * .008 * r, hi], 1).reshape(-1, 3); T = []
    for i in range(12):
        for j in range(2): o = i * 3 + j; T += [[o, o + 3, o + 4], [o, o + 4, o + 1]]
    T = np.array(T); T = T[:, ::-1] if side == 'r' else T; return P, T, inrect('wet', np.repeat(t, 3) * .8 + .1, np.tile([.8, .5, .2], 13)), np.repeat(d, 3, 0)
BROW = {  # centre line (face units), half thickness along it, colour
 'rin': dict(p=[(.140, .232), (.245, .250), (.375, .266), (.49, .246), (.585, .196)], w=[.008, .020, .022, .015, .004], c='#3f2834', dens=1.),
 'suzu': dict(p=[(.140, .214), (.25, .224), (.37, .234), (.475, .218), (.570, .174)], w=[.010, .018, .018, .012, .003], c='#2c3154', dens=1.),
 'sayo': dict(p=[(.134, .214), (.245, .232), (.375, .254), (.485, .246), (.595, .196)], w=[.009, .017, .018, .012, .003], c='#3a2038', dens=1.),
 'ganji': dict(p=[(.100, .150), (.24, .180), (.38, .200), (.47, .184), (.535, .150)], w=[.024, .036, .034, .022, .006], c='#231c1d', dens=1.4)}
@functools.lru_cache(None)
def bvh(id):
    import bpy; from mathutils.bvhtree import BVHTree
    R = refine(base(id)['V']); T = plan()['T3']; return BVHTree.FromPolygons([tuple(p) for p in R], [tuple(int(x) for x in t) for t in T]), R, T
BROWCARDS = {}  # id: True puts the loose brow hairs back over the painted ones
def frames(R, T, i): a, b, c = R[T[i, 0]], R[T[i, 1]], R[T[i, 2]]; x = unit(b - a); z = unit(np.cross(b - a, c - a)); return np.stack([x, np.cross(z, x), z], 1)  # (n,3 axes,3)
class Bind:
    """places on the skin that ride with it: triangle, weights, and offsets in the triangle's own frame"""
    def __init__(s, id, tri, bary): s.id, s.i, s.b = id, np.asarray(tri), np.asarray(bary); _, R, T = bvh(id); s.R0, s.T = R, T; s.F0 = frames(R, T, s.i); s.N0 = vnormals(R, T)
    def at(s, R): return np.einsum('nk,nkd->nd', s.b, R[s.T[s.i]])
    @property
    def n(s): return unit(np.einsum('nk,nkd->nd', s.b, s.N0[s.T[s.i]]))
    def put(s, R, off):  # off (n,m,3) in neutral space → places in state R
        F = frames(R, s.T, s.i); l = np.einsum('nmd,nad->nma', off, s.F0); return s.at(R)[:, None] + np.einsum('nma,nad->nmd', l, F)
def shoot(id, o, d):
    import bpy; from mathutils import Vector; B, R, T = bvh(id); ti, ba = [], []
    for a, b in zip(o, np.broadcast_to(d, np.shape(o))):
        loc, nn, i, _ = B.ray_cast(Vector(a), Vector(b)); 
        if i is None: loc, nn, i, _ = B.find_nearest(Vector(a))
        A, Bb, C = R[T[i]]; p = np.array(loc); m = np.stack([Bb - A, C - A], 1); q = np.linalg.lstsq(m, p - A, rcond=None)[0]; ti.append(i); ba.append([1 - q.sum(), *q])
    return Bind(id, ti, ba)
def browline(id, n):
    b = BROW[id]; p = curve(np.array(b['p'], float), n); t = np.linspace(0, 1, n); return p, np.interp(t, np.linspace(0, 1, len(b['w'])), b['w']), t
def brows(id, R, side):
    key = ('brow', id, side); b = base(id)
    if key not in MORPH:
        sx = 1 if side == 'l' else -1; p, w, t = browline(id, 9); g = unit(np.gradient(p, axis=0)); nn = np.stack([-g[:, 1], g[:, 0]], 1); L = []
        for k in (-1, 0, 1): q = p + nn * (w * 1.18 * k * np.r_[.45, .8, np.ones(7)])[:, None] + g * (np.abs(k) * -.0 + .010 * (np.arange(9) == 0))[:, None]; L.append(np.stack([q[:, 0] * sx, q[:, 1], np.full(9, 1.)], 1) * b['q'] + b['e'])
        o = np.stack(L, 1).reshape(-1, 3); MORPH[key] = shoot(id, o, (0, 0, -1.))
    B = MORPH[key]; P, T, U = [], [], []; t = np.linspace(0, 1, 9)
    xm = np.array(browline(id, 9)[0])[:, 0]; gap = [i for i in range(8) if id == 'ganji' and side == 'r' and abs((xm[i] + xm[i + 1]) / 2 - .418) < .036]
    for lay, (hh, v0, v1, fl) in enumerate(((.006, .03, .52, 0), (.013, .95, .50, 1))):
        Q = B.put(R, (B.n * hh)[:, None])[:, 0]; o = len(P) * 27; P.append(Q); u = np.tile([.12, .5, .88], 9); u = 1 - u if fl else u; U.append(STRIP(7, u, np.repeat(v0 + (v1 - v0) * t, 3)))
        for i in range(8):
            if i in gap: continue
            for j in range(2): a = o + i * 3 + j; q = [[a, a + 3, a + 4], [a, a + 4, a + 1]]; T += [x[::-1] for x in q] if (side == 'r') else q
    return np.concatenate(P), np.array(T), np.concatenate(U), np.tile(B.n, (2, 1))
BEARD = {'ganji': 'stubble'}  # 'full': the grown beard with its cards; 'stubble': short and painted, the jaw stays in sight
def beardmask(X, soft=.03):
    """how much beard at face place X (GANJI)"""
    ax, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; top = np.interp(ax, [0, .10, .22, .30, .40, .52, .60, .67, .73, .80], [-.475, -.470, -.50, -.535, -.565, -.50, -.36, -.10, .14, .20]); m = ss(soft, -soft, y - top); m *= ss(-.62, -.50, z + .0 * ax) ; low = np.interp(ax, [0, .3, .6, .8], [-1.16, -1.14, -1.02, -.8]); m *= ss(low - .06, low + .04, y)
    m *= 1 - gs(ax / .055, 1) * gs((y + .50) / .035, 1) * .5; m *= 1 - (gs((ax - .16) / .07, 1) * gs((y + .835) / .045, 1)) * .65; return m * ss(.90, .80, ax)
def lipmask(id, X):  # inside the drawn mouth
    L = LIPS[id]; at = np.clip(np.abs(X[:, 0]) / (L['w'] * 1.06), 0, 1); y0 = L['y'] + L['lift'] * at ** 2; hu = (L['up'] + .012) * np.clip(1 - at ** 2.4, 0, 1) ** .8; hl = (L['lo'] + .010) * np.clip(1 - at ** 2.6, 0, 1) ** .8; d = X[:, 1] - y0; return ((d < hu) & (d > -hl) & (at < 1) & (X[:, 2] > 0))
def beard(id, R, n=300):
    key = ('beard', id); b = base(id)
    if key not in MORPH:
        _, R0, T = bvh(id); rg = np.random.default_rng(3); X = (R0 - b['e']) / b['q']; c = X[T].mean(1); a = np.linalg.norm(np.cross(R0[T[:, 1]] - R0[T[:, 0]], R0[T[:, 2]] - R0[T[:, 0]]), axis=1); w = a * beardmask(c) * ~lipmask(id, c) * (vnormals(R0, T)[T].mean(1)[:, 2] > -.6); w[(np.linalg.norm(c - [0, -.64, .1], axis=1) < .33) & (c[:, 2] < .1) & (np.abs(c[:, 0]) < .2)] = 0
        # spread evenly: many tries, keep those far from the others
        ti = rg.choice(len(T), n * 12, p=w / w.sum()); ba = rg.dirichlet([1, 1, 1], n * 12); p = np.einsum('nk,nkd->nd', ba, R0[T[ti]]); keep = [0]; dmin = np.sqrt(w.sum() / 2 / n) * .78
        for i in range(1, len(p)):
            if len(keep) >= n: break
            if (np.linalg.norm(p[keep] - p[i], axis=1) > dmin).all(): keep.append(i)
        B = Bind(id, ti[keep], ba[keep]); p = p[keep]; x = (p - b['e']) / b['q']; N = B.n; m = len(p); ax = np.abs(x[:, 0]); sg = np.sign(x[:, 0]); must = (x[:, 1] > -.60) & (ax < .30)
        g = np.stack([sg * np.where(must, 1.0, .22 * (1 - ss(0, .3, ax)) * 0 + .10), np.where(must, -.62, -1.), np.where(must, .1, .18)], 1); g += rg.normal(0, .12, (m, 3)); g = unit(g - N * (g * N).sum(1, keepdims=True)); s = np.cross(g, N); L = np.where(must, .135, .13 + .10 * gs(ax, .22) * ss(-.80, -1.0, x[:, 1])) * b['q'] * rg.uniform(.85, 1.15, m) * (.55 + .45 * ss(.02, .30, beardmask(x, .12))); side = ss(-.05, -.30, x[:, 2]) * (~must); L = np.where((x[:, 1] > -.42) & (side < .3), L * .7, L) * (1 + .10 * side) * (1 - .45 * ss(-.30, -.02, x[:, 1])); flat = 1 - .72 * side; thinw = 1 - .30 * side
        tau = np.array([0, .5, 1.]); C = L[:, None, None] * (g[:, None] * (tau - .0)[None, :, None] + N[:, None] * (np.array([.05, .26, .24]))[None, :, None] * flat[:, None, None]) + np.array([0, -1, 0.]) * (L[:, None] * .14 * tau ** 2)[..., None]; wd = np.where(must, L * .24, L * .34) * thinw
        off = np.stack([C - s[:, None] * wd[:, None, None] * np.array([.32, 1, .62])[None, :, None], C + s[:, None] * wd[:, None, None] * np.array([.32, 1, .62])[None, :, None]], 2).reshape(m, 6, 3); st = rg.choice([3, 4, 5], m); u0 = rg.uniform(.04, .60, m); MORPH[key] = (B, off, st, u0, unit(N * .8 + g * .2))
    B, off, st, u0, N = MORPH[key]; m = len(off); P = B.put(R, off).reshape(-1, 3); T = []
    for i in range(m):
        for j in (0, 1): o = i * 6 + j * 2; T += [[o, o + 1, o + 3], [o, o + 3, o + 2]]
    U = STRIP(np.repeat(st, 6), np.repeat(u0, 6) + np.tile([0, .34], m * 3), np.tile([.30, .30, .64, .64, .98, .98], m)); return P, np.array(T), U, np.repeat(N, 6, 0)

# teeth and tongue, our own: two curved rows of single teeth, cut at the edges only. The upper row belongs to the skull and never moves, the lower row and the tongue ride on the jaw
TOOTH = {0: [.082, .066, .074, .066, .064, .092], 1: [.054, .058, .068, .066, .066, .110]}  # widths from the middle outward, upper and lower
GUM = .36  # where on its picture the gum ends and the tooth begins
def teethrow(id, low):
    """→ places in face units, triangles, picture places (u along the row, v gum to edge), normals"""
    b = base(id); O = liploops(); z2 = (b['V'][O[1]] - b['e']) / b['q']; k0 = np.abs(z2[:, 0]).argsort()[:4]; zc, zk = z2[k0, 2].mean(), z2[np.abs(z2[:, 0]).argmax(), 2]; w = LIPS[id]['w']; sc = w / .212; W = np.array(TOOTH[low]) * sc; e = np.r_[0, np.cumsum(W)]; tot = e[-1]
    S, D = [0.], [(.005, 0)]  # places along the row with the edge's height: a small notch between two teeth
    ln = [0, .005, .001, .007, .009, .012] if not low else [.002, .001, 0, .003, .005, .007]
    for n, (a, c) in enumerate(zip(e[:-1], e[1:])): S += [(a + c) / 2, c]; D += [(ln[n], 1), ((ln[n] + ln[min(n + 1, 5)]) / 2 + .0045, 0)]
    S = np.array(S); d = np.array([q[0] for q in D]); S = np.r_[-S[:0:-1], S]; d = np.r_[d[:0:-1], d]
    x_ = np.linspace(0, .32, 400); dr = zc - zk + .012; z_ = -dr * (x_ / w) ** 2.1; al = np.r_[0, np.cumsum(np.hypot(np.diff(x_), np.diff(z_)))]; x = np.sign(S) * np.interp(np.abs(S), al, x_); z = np.interp(np.abs(S), al, z_); y0 = LIPS[id]['y'] - .040 * sc + .030 * (x / w) ** 2; zf = zc - .030 - (.016 if low else 0); sg = -1 if not low else 1; h_ = (.098 if not low else .085) * sc; n = np.stack([np.gradient(-z, S) * 1., 0 * x, np.gradient(x, S)], 1); n = unit(n)
    edge = y0 + (d if not low else .019 - d * .25); rows = []
    for yy, off, v in ((edge - sg * h_ * 1.55, -.014, .0), (edge - sg * h_ * .52, .0, .68), (edge, -.004, 1.), (edge - sg * .004, -.026, .985)) + (((edge - sg * h_ * .75, -.030, .70),) if low else ()): rows.append((np.stack([x, yy, zf + z], 1) + n * off, v, n + np.array([0, .10 * (1 if v < .5 else -.6) * -sg, 0])))
    k, m = len(S), len(rows); P = np.concatenate([r[0] for r in rows]); U = np.stack([np.tile(.5 + S / tot / 2, m), np.repeat([r[1] for r in rows], k)], 1); N = unit(np.concatenate([r[2] for r in rows])); N[3 * k:4 * k] = [0, sg * .9, .43]; N[4 * k:] = -n if low else 0; T = []  # the lower row has a back, it is seen from the side over the far lip
    for r in range(m - 1):
        for j in range(k - 1): o = r * k + j; T += [[o, o + 1, o + k + 1], [o, o + k + 1, o + k]]
    T = np.array(T); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T[:, ::-1] if (f * N[T].mean(1)).sum() < 0 else T; return P, T, U, N
def jawmove(id, P, m):
    """the lower jaw's own movement for things inside the mouth, in face units"""
    if m != 'open': return P
    lo = CRY[id]['lo']; piv = np.array([0, -.16, -.58]); r = P - piv; an = lo * .97 / .78; c, s_ = np.cos(an), np.sin(an); return piv + np.stack([r[:, 0], r[:, 1] * c - r[:, 2] * s_, r[:, 2] + (r[:, 2] * (c - 1) + r[:, 1] * s_) * .36], 1)
def mouthset(id, m=None):
    b = base(id); g = lambda X: X * b['q'] + b['e']; L = LIPS[id]; o = {}
    for low, nm in ((0, 'teethu'), (1, 'teethd')):
        P, T, U, N = teethrow(id, low); P = jawmove(id, P, m) if low else P; a = 1 - .72 * ss(.42, 1., np.abs(U[:, 0] - .5) * 2); a = a * (1 if not low else .86); r_ = len(a) // (5 if low else 4); a[:r_] *= .30; a[3 * r_:4 * r_] *= .34 if low else .5; a[4 * r_:] *= .16; o[nm] = (g(P), N, T, inrect('teeth', U[:, 0], U[:, 1] * .48 + (.52 if low else 0)), np.clip(a, .08, 1))
    u, v = np.meshgrid(np.linspace(-1, 1, 6), np.linspace(0, 1, 6)); zt = (b['V'][liploops()[1]][:, 2].max() - b['e'][2]) / b['q'] - .075; w = L['w'] * .66; x = u * w * np.sqrt(np.clip(1 - np.clip((v - .55) / .47, 0, 1) ** 2, .03, 1)); y = L['y'] - .088 + .050 * np.sin((1 - v) * 1.9) - .026 * u * u - .016 * np.exp(-(u / .22) ** 2) - .03 * np.clip((v - .75) / .25, 0, 1) ** 2; z = zt - .42 * (1 - v); P = np.stack([x, y, z], -1).reshape(-1, 3); T = np.array([q for i in range(5) for j in range(5) for q in ([i * 6 + j, i * 6 + j + 7, i * 6 + j + 1], [i * 6 + j, i * 6 + j + 6, i * 6 + j + 7])])
    N = vnormals(P, T); T = T if N[:, 1].mean() > 0 else T[:, ::-1]; N = N * np.sign(N[:, 1].mean()); o['tongue'] = (g(jawmove(id, P, m)), unit(N + [0, 0, .5]), T, inrect('tongue', (u.ravel() + 1) / 2, 1 - v.ravel()), np.clip(.40 + .6 * v.ravel(), 0, 1)); return o
def teethpaint(id, h, w):
    """picture of the two rows, h x w: warm white, a soft line between the teeth that only opens at the edge, scalloped gum"""
    c = np.zeros((h, w, 3)); H = np.zeros((h, w)); x = np.abs((np.arange(w) + .5) / w - .5) * 2; white, gum = hexc('#f1e6d4'), hexc('#bf6a66')
    for low in (0, 1):
        y = (np.arange(h) + .5) / h; r = np.where((y < .5) if not low else (y >= .5))[0]; v = np.clip((y[r] - (.52 if low else 0)) / .48, 0, 1)[:, None]; W = np.array(TOOTH[low]); e = np.r_[0, np.cumsum(W)] / W.sum(); n = np.clip(np.searchsorted(e, x) - 1, 0, 5); f = (x - e[n]) / (e[n + 1] - e[n]); d = np.minimum(f, 1 - f) * (W[n] / W.sum()); d = np.where((n == 0) & (f < .5), f * W[0] / W.sum(), d)[None]; t = np.clip((v - GUM) / (1 - GUM), 0, 1)
        k = np.broadcast_to(white, (len(r), w, 3)).copy(); k = mix(k, hexc('#ecd9bb'), .34 * (1 - t) ** 1.6 + .10 * (n == 2)); k = mix(k, hexc('#d9dbe0'), .30 * ss(.84, 1., t)); g = np.exp(-(d / (.0045 + .010 * ss(.70, 1., t))) ** 2); k = mix(k, hexc('#8f6f62'), g * (.09 + .10 * ss(.62, 1., t))); arc = GUM + .07 * (1 - np.sin(np.pi * f))[None] * -1 + .03; m = ss(.03, -.03, v - arc); k = mix(k, gum, m); k = mix(k, gum * .72, .5 * np.exp(-((v - arc) / .03) ** 2)); c[r] = k * (1 - .22 * x ** 2)[None, :, None]; H[r] = 1.2 * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1))[None] * (1 - m) + .3 * m
    return c, H

# ---------------------------------------------------------------- noise
_R = np.random.default_rng(5).random((64, 64, 64)).astype(np.float32)
def vnoise(P, f, s=1):
    from scipy.ndimage import map_coordinates
    q = (np.asarray(P) * f + s * 7.31 + np.array([s * 3.7, s * 11.3, s * 5.9])).astype(np.float32); i = np.floor(q); w = q - i; w = w * w * (3 - 2 * w); q = np.mod(i + w, 64); i = i.astype(np.int32) & 63; j = (i + 1) & 63; x, y, z = w.T; x0, y0, z0 = i.T; x1, y1, z1 = j.T
    k0, k1 = (x0 * 64 + y0) * 64, (x0 * 64 + y1) * 64; k2, k3 = (x1 * 64 + y0) * 64, (x1 * 64 + y1) * 64; R = _R.ravel(); l = lambda k: R[k + z0] * (1 - z) + R[k + z1] * z
    return ((l(k0) * (1 - y) + l(k1) * y) * (1 - x) + (l(k2) * (1 - y) + l(k3) * y) * x) * 2 - 1
def fbm(P, f, n=4, s=1): return sum(vnoise(P, f * 2 ** k, s + k) * .5 ** k for k in range(n)) / 1.6

# ---------------------------------------------------------------- skin and paint, person by person
TONE = {
 'rin': dict(skin='#f3bd9e', warm='#ea8474', cool='#c9a59c', deep='#b9745a', lip='#d8626a', lip2='#f4a09c', gloss=.24, blush=.62, shadow='#c8705c', shade=.20, liner='#2a1720', wing=0, hair='#3f3163', freckle=.42, iris=('#4a220c', '#a8601a', '#e0a040')),
 'suzu': dict(skin='#fcdac6', warm='#f09a90', cool='#d0b0aa', deep='#bb7f70', lip='#d8586a', lip2='#f2a0a2', gloss=.27, blush=.50, shadow='#a878a4', shade=.24, liner='#1d1b2a', wing=0, hair='#283e6c', freckle=0, iris=('#12324f', '#2f7fae', '#8fd0e6')),
 'sayo': dict(skin='#f3c4aa', warm='#e58a84', cool='#bd9aa4', deep='#a9665c', lip='#b03050', lip2='#dc6a7e', gloss=.25, blush=.42, shadow='#94406c', shade=.36, liner='#1e0f1c', wing=0, hair='#3c2145', freckle=0, iris=('#3a1030', '#8d3566', '#d07ba6')),
 'ganji': dict(skin='#bd8762', warm='#b25f45', cool='#9d7a68', deep='#86523c', lip='#93594a', lip2='#a56c5c', gloss=.40, blush=.35, shadow='#8a5a48', shade=.22, liner='#2a1a16', wing=0, hair='#231d20', freckle=0, iris=('#26130a', '#613c1e', '#a5723a')),
}
mix = lambda c, d, w: c + (np.asarray(d) - c) * np.clip(np.asarray(w), 0, 1)[..., None]
def hairmask(X, soft=.035):
    """1 where hair grows, in face units"""
    th = np.degrees(np.arctan2(np.abs(X[:, 0]), X[:, 2] + .50)); y = np.interp(th, [0, 14, 28, 42, 55, 64, 72, 80, 86, 100, 118, 135, 155, 180], [.655, .665, .63, .57, .46, .30, .08, -.10, .10, .16, .02, -.32, -.52, -.58]); return ss(-soft, soft, X[:, 1] - y + .02 * np.sin(X[:, 0] * 31) + .012 * np.sin(X[:, 0] * 67 + 1))
EVEN = {'rin': .5, 'suzu': .4, 'sayo': .4, 'ganji': 1.}  # how much the skin's colour wanders
def bare(id, P):  # P in units of the head's MakeHuman size
    t = TONE[id]; c = np.broadcast_to(hexc(t['skin']), (len(P), 3)).copy(); ev = EVEN.get(id, 1); c = mix(c, hexc(t['warm']), .10 + .16 * ev * fbm(P, 5, 3, 3)); c = mix(c, hexc(t['cool']), .07 * ev + .12 * ev * fbm(P, 3, 2, 9)); sp = vnoise(P, 60, 21); c *= (1 + .028 * fbm(P, 22, 3, 5) + .014 * sp)[:, None]
    pore = np.maximum(0, vnoise(P, 95, 31) * .6 + vnoise(P, 140, 33) * .6 - .15); hgt = -.55 * pore + .25 * vnoise(P, 45, 35) + .18 * vnoise(P, 210, 37); rough = .47 + .05 * fbm(P, 16, 3, 41) + .07 * pore; return c, rough, hgt
def skin(id, P, N):
    """bare skin anywhere on the body, P and N in game units of the resting pose. → colour (sRGB 0..1), rough, height (same unit as the head's)"""
    b = base(id); c, r, hg = bare(id, np.asarray(P, float) / b['hs'] + 50); return dict(colour=np.clip(c, 0, 1), rough=np.clip(r, 0, 1), height=hg)
COMB = {  # RIN and SAYO: hairline (degrees from the front, height over the middle of the head, game units; the same line as LINE in hair.py), how far it fades there, and the way the hair is combed (toward the tie)
 'rin': ([(0, 7.0), (18, 6.9), (34, 6.3), (46, 5.0), (56, 3.2), (68, .8), (77, .6), (84, 1.7), (95, 2.0), (103, 1.0), (109, -1.2), (117, -3.8), (135, -5.4), (160, -6.0), (180, -6.1)], (0, 3.9, -11.1)),
 'sayo': ([(0, 6.6), (18, 6.6), (34, 6.0), (46, 5.0), (56, 3.2), (68, .8), (77, .6), (84, 1.7), (95, 2.0), (103, 1.0), (109, -1.2), (117, -3.8), (135, -5.4), (160, -6.0), (180, -6.1)], (0, 11.5, -8.3))}
PAINTED = dict(rin='#523f94', sayo='#472554')  # the colour of the painted hairs
def combed(id, X):
    """hair painted on the skin of RIN and SAYO, X in face units → cover 0..1, lightness of the strands. Fine hairs that run toward the tie, close together on the scalp, single ones past the hairline, none after that: no edge"""
    b = base(id); k = b['q'] * b['hs']; e = b['info']['head'](b['e'][None])[0] - b['info']['R']['H']; Q = X * k + e; l, tie = np.array(COMB[id][0], float), np.array(COMB[id][1], float); a = np.degrees(np.arctan2(np.abs(Q[:, 0]), Q[:, 2])); y = np.interp(a, l[:, 0], l[:, 1]); sl = np.gradient(np.interp(np.arange(181.), l[:, 0], l[:, 1])) / .155; d = (Q[:, 1] - y) / np.sqrt(1 + np.interp(a, np.arange(181.), sl) ** 2)
    c = np.array([0, 3., 0]); T = unit((tie - c)[None])[0]; D = unit(Q - c); A = unit(np.cross(T, [1., 0, 0])[None])[0]; B = np.cross(T, A); ph = np.arctan2(D @ A, D @ B); th = np.arccos(np.clip(D @ T, -1, 1)); S = lambda f, g, sd: vnoise(np.stack([np.cos(ph) * f, np.sin(ph) * f, th * g], 1), 1, sd)
    n1, n2, n3 = S(110, 6, 111), S(38, 3, 113), S(9, 2, 117); back = ss(98, 118, a); side = ss(98, 106, a) * ss(140, 122, a); lo, hi = .75 + 1.35 * back + .7 * side, 1.0 + .9 * back + .7 * side; den = ss(-lo, hi, d + (.16 + .2 * back) * n2 + .22 * n3); st = .5 + .5 * np.clip(.8 * n1 + .5 * n2, -1, 1); return np.clip(den ** 1.25 * (.62 + .38 * den + .62 * (st - .5) * (1 - den ** 3)), 0, 1), st
def shorn(b, P):
    """GANJI: the cut sides as hair.scalp() lays them out, P in units of the MakeHuman head"""
    import hair; return hair.scalp('ganji', b['info']['head'](P))
def hairline(id, P):
    """0..1 mask of the scalp under the hair, P in game units of the resting pose"""
    b = base(id); H = b['info']['R']['H']; e = b['info']['head'](b['e'][None])[0]; return hairmask((np.asarray(P, float) - e) / (b['q'] * b['hs']))

def eyepaint(id, S):
    """the eyeball from the front, S pixels square"""
    t = TONE[id]; E = EYE[id]; y, x = np.mgrid[0:S, 0:S]; x = (x + .5) / S * 2 - 1; y = 1 - (y + .5) / S * 2; rr = np.hypot(x, y) * EYEV; a = np.arctan2(y, x); ir = np.arcsin(E['iris']); u = rr / ir; Q = np.stack([np.cos(a), np.sin(a), 0 * a], -1).reshape(-1, 3)
    d, m, l = (hexc(k) for k in t['iris']); f1 = vnoise(np.concatenate([Q[:, :2] * 9, (u.reshape(-1, 1) * .7)], 1), 1.6, 51).reshape(S, S); f2 = vnoise(np.concatenate([Q[:, :2] * 22, (u.reshape(-1, 1) * 1.3)], 1), 1.5, 52).reshape(S, S); f3 = vnoise(np.concatenate([Q[:, :2] * 46, (u.reshape(-1, 1) * 1.5)], 1), 1.5, 53).reshape(S, S); fib = .5 * f1 + .5 * f2 + .35 * f3
    p = E['pupil']; c = np.broadcast_to(m, (S, S, 3)).copy(); c = mix(c, l, .95 * gs((u - .56 - .05 * f1) / .22, 1) * (.65 + .6 * fib)); c = mix(c, d, ss(.02, .7, -fib) * .55); c = mix(c, l * 1.1, ss(.35, .95, fib) * .6 * ss(.95, .6, u)); c = mix(c, hexc('#c98a3e') if id != 'rin' else hexc('#ffd878'), .45 * gs((u - p - .10) / .09, 1) * (.7 + .5 * f2))
    c = mix(c, d * .45, ss(.70, 1.0, u) * .92); c = mix(c, d * .3, ss(-.1, .9, y * EYEV / ir * .55 + .12) * .55); c = c * (1 + .55 * gs(x * EYEV / ir / .75, 1) * gs((y + .60 * ir / EYEV) * EYEV / ir / .35, 1))[..., None]; c = mix(c, [.015, .012, .016], ss(p + .035, p - .015, u))
    sc = np.broadcast_to(hexc('#e9e2df'), (S, S, 3)).copy(); vn = np.abs(vnoise(np.stack([x.ravel() * 7, y.ravel() * 7, 0 * x.ravel()], 1), 1.4, 61)).reshape(S, S); sc = mix(sc, hexc('#cf8f86'), ss(.50, .95, np.hypot(x, y)) * .5 + .28 * ss(.10, .0, vn) * ss(.5, .9, np.hypot(x, y))); sc *= (1 - .16 * ss(1.35, 1.0, u))[..., None]
    c = mix(c, sc, ss(.95, 1.06, u)); rough = np.where(u < 1.1, .06, .13); return np.clip(c, 0, 1), rough

def paint(id, S=2048):
    """the head's pictures at S pixels: colour, height, rough, ao, cover"""
    from PIL import Image, ImageDraw, ImageFilter
    b = base(id); t = TONE[id]; E = EYE[id]; p = plan(); n = net(); uv, wh = layout(); R = refine(b['V']); NN = vnormals(R, p['T4']); q, e = b['q'], b['e']; ti, wa, wb = atlas(S); cov = ti >= 0; I = np.where(cov.ravel())[0]; tt = p['T'][ti.ravel()[I]]; W3 = np.stack([1 - wa.ravel()[I] - wb.ravel()[I], wa.ravel()[I], wb.ravel()[I]], 1); tex = lambda A: np.einsum('nk,nk...->n...', W3, A[p['pi']][tt]) if A.ndim == 1 else np.einsum('nk,nkd->nd', W3, A[p['pi']][tt])
    P = tex(R); N = unit(tex(NN)); X = (P - e) / q; ax = np.abs(X[:, 0]); mr0 = np.where(np.abs(n['mr']) < 90, n['mr'], 14).astype(float); mr = tex(refine(mr0[:, None])[:, 0]); er0 = np.minimum(n['er'], 27).astype(float); er = tex(refine(er0[:, None])[:, 0]); ao = tex(aov(id)); isl = tex(wh.astype(float)[np.unique(p['pi'], return_index=True)[1]] if 0 else np.zeros(len(R)))
    front = ss(-.05, .1, X[:, 2]); c, rough, hg = bare(id, P); warm, cool, deep, base_ = (hexc(t[k]) for k in ('warm', 'cool', 'deep', 'skin')); man = id == 'ganji'; lite = lambda k: base_ + (np.array([1., .925, .885]) - base_) * k; g = lambda x, y, rx, ry: gs((ax - x) / rx, 1) * gs((X[:, 1] - y) / ry, 1) * front
    nz = fbm(P, 9, 3, 71)
    # colour zones
    c = mix(c, warm, t['blush'] * .62 * g(.42, -.33, .17, .13) * (1 + .3 * nz)); c = mix(c, warm, .30 * g(0, -.36, .10, .10)); c = mix(c, warm, .26 * g(0, -.90, .30, .16)); c = mix(c, warm, .10 * ss(.72, .80, ax) * ss(-.45, -.2, X[:, 1]) * ss(.25, .1, X[:, 1])); c = mix(c, cool, (.10 if man else .28 if not HERO[id] else .08) * g(.27, -.13, .16, .05)); c = mix(c, deep, (.10 if man or not HERO[id] else 0) * g(.13, .02, .06, .10))
    c = mix(c, deep, (.10 if not man else .34) * gs((X[:, 1] + .50 + (ax - .55) * -.55) / .10, 1) * ss(.34, .60, ax) * ss(.85, .7, ax) * front); c = mix(c, deep, .12 * ss(-.95, -1.12, X[:, 1]) + .04 * ss(.50, .75, ax) * front); c = mix(c, deep, .12 * g(.085, -.15, .030, .16)); c = mix(c, base_ * 1.10, .28 * g(0, -.10, .022, .22) + .30 * g(.43, -.18, .13, .055) + .22 * g(0, -.47, .02, .03) + .20 * g(0, .38, .22, .14) + .15 * g(0, -.90, .08, .05))
    c = c * (1 - .30 * (1 - ao) * (1 - .7 * gs((ax - .27) / .24, 1) * gs((X[:, 1] - .02) / .20, 1)))[:, None]; eyz = np.clip(gs((ax - .27) / .24, 1) * gs((X[:, 1] - .02) / .20, 1), 0, 1); c = mix(c, deep * [1, .75, .7], .45 * np.clip(1 - ao, 0, 1) ** 1.4 * (1 - .8 * eyz))
    rough = rough - .06 * g(0, .3, .3, .2) - .09 * g(0, -.25, .07, .2) - .05 * g(.42, -.2, .15, .08)
    # the form, painted softly: the middle of the face catches light, the edge and the hollow under the cheek are warmer and deeper
    if not man:
        mid_ = gs(ax / .44, 1) * gs((X[:, 1] + .26) / .56, 1) * front; c = mix(c, lite(.36), .75 * mid_); c = mix(c, lite(.60), .40 * g(.33, -.155, .13, .05) + .42 * g(0, -.27, .025, .05) + .30 * g(0, -.12, .020, .12) + .30 * g(0, -.445, .035, .025) + .22 * g(0, -.85, .08, .06) + .20 * g(0, .30, .20, .14))
        c = mix(c, warm, t['blush'] * .42 * np.clip(g(.44, -.25, .15, .11) + .6 * g(.33, -.29, .14, .09), 0, 1)); c = mix(c, warm * [1, .92, .9], .16 * ss(.44, .62, ax) * ss(-.02, -.30, X[:, 1]) * front + .10 * ss(-.86, -.97, X[:, 1]) * front); c = mix(c, warm * .92, .22 * g(0, -.70, .10, .025))
    # finer life where skin is thickest: nose, cheeks beside it, chin, a little on the brow. Small red and pale places, pores, uneven shine
    zo = np.clip(1.0 * g(0, -.30, .13, .20) + .85 * g(.27, -.32, .20, .16) + .75 * g(0, -.90, .22, .13) + .40 * g(0, .30, .42, .18), 0, 1) * ss(8.4, 9.6, mr); mo_ = fbm(P, 24, 3, 201); mo2 = vnoise(P, 58, 207); c = mix(c, warm, zo * (.11 * np.maximum(mo_, 0) + .05 * np.maximum(mo2, 0))); c = mix(c, base_ * 1.07, .26 * zo * np.maximum(-mo_, 0)); po_ = np.maximum(0, vnoise(P, 110, 203) * .6 + vnoise(P, 165, 205) * .6 - .10); c = c * (1 - .06 * po_ * zo)[:, None]; hg = hg - (1.5 if not man else 1.8) * po_ * zo; rough = rough + zo * (.05 * mo_ + .06 * po_)
    if t['freckle']:
        rf = np.random.default_rng(23); zf = np.where((X[:, 2] > .0) & (ax < .55) & (X[:, 1] < -.02) & (X[:, 1] > -.46))[0]; fr = np.zeros(len(P)); from scipy.spatial import cKDTree; tr = cKDTree(X[zf][:, :2])
        for _ in range(100): qx, qy = rf.normal(0, .23), rf.normal(-.235, .055) + .02 * abs(rf.normal()); rr = rf.uniform(.0035, .0085) * (1.25 - abs(qx)); kk = np.array(tr.query_ball_point([qx, qy], rr * 1.6), int); fr[zf[kk]] = np.maximum(fr[zf[kk]], rf.uniform(.25, .8) * ss(1.35, .5, np.hypot(X[zf[kk], 0] - qx, X[zf[kk], 1] - qy) / rr)) if len(kk) else 0
        c = mix(c, hexc('#a8623f'), t['freckle'] * fr * ss(.46, .30, ax))
    # eyes
    for sx, sd in ((1, 'l'), (-1, 'r')):
        ec, r = eyeball(b['V0'], sd, id); lx, ly = (P[:, 0] - ec[0]) * sx / r, (P[:, 1] - ec[1]) / r; near = (np.hypot(lx, ly) < 3.2) & (P[:, 2] > ec[2] - .3 * r) & (er < 26.5) | (np.hypot(lx, ly) < 3.0) & (P[:, 2] > ec[2] - .3 * r) & (X[:, 0] * sx > .02); k = np.where(near)[0]; lx, ly, ek = lx[k], ly[k], er[k]
        f = np.linspace(0, 1, 160); cu, cl = lidcurve(E, f, 1), lidcurve(E, f, 0); A, B_ = np.array(E['a']), np.array(E['b']); yu, yl = np.interp(lx, cu[:, 0], cu[:, 1]), np.interp(lx, cl[:, 0], cl[:, 1]); s = (lx - A[0]) / (B_[0] - A[0]); mid = (yu + yl) / 2; upp = ly > mid; du, dl = ly - yu, yl - ly; ck = c[k]; rk = rough[k]; hk = hg[k]
        inner = ek < 12.3; body = ek >= 11.6
        cr = E['crease'] * (.35 + .65 * np.sin(np.pi * np.clip(s, 0, 1)) ** .6); fade = ss(-.10, .22, s) * ss(1.55, .95, s)
        # shadow colour on the lid, out to the wing
        w_u = np.clip(.5 + (ly - mid) / (.004 + .5 * ss(.96, 1.25, s) + .5 * ss(.02, -.2, s)), 0, 1); sh = w_u * fade * (ss(cr * 2.9, cr * .5, du) * ((.45 if man else .16) + (.75 if man else 1.) * ss(.25, 1.0, s))) + (1 - w_u) * ss(.35, 1.0, s) * ss(1.05, .9, s) * ss(.30, .02, dl) * .45; sh = sh * ss(1.45, .98, s) ** 1.5; ck = mix(ck, hexc(t['shadow']), t['shade'] * np.clip(sh, 0, 1)); ck = mix(ck, lite(.45), .35 * upp * gs((s - .45) / .22, 1) * gs((du - cr * .45) / (cr * .35), 1) * (0 if man else 1)); ck = mix(ck, lite(.5), .30 * gs((s + .02) / .07, 1) * gs((ly - A[1]) / .12, 1) * (0 if man else 1))
        # crease
        ck = mix(ck, deep * (.62 if man else .74), (.55 if man else .60) * np.exp(-((ek - 17) / .55) ** 2) * upp * ss(-.05, .2, s) * ss(1.12, .8, s)); hk = hk - 1.2 * np.exp(-((ek - 17) / .4) ** 2) * upp; ck = mix(ck, cool * .86, (.12 if man else .30 if not HERO[id] else .06) * gs((dl - .36) / .13, 1) * ss(.0, .3, s) * ss(1.0, .7, s))
        # wet rim and liner
        ck = np.where(inner[:, None], mix(ck, hexc('#d98f84') if not man else hexc('#b8705c'), .85), ck); lw = (.105 if not man else .03) * (.45 + .85 * ss(.05, .9, s)); lin = upp * ss(lw * 1.35, lw * .75, du) * (1 if man else ss(13.35, 12.65, ek)) * (ek > 11.3) * ss(-.03, .06, s) * ss(1.04, 1.0, s)
        if t['wing']: # the wing beyond the corner: a taper that goes on along the lower lid's line
            w0 = B_ + [-.10, .02]; w1 = B_ + np.array([.42, .30]) * t['wing'] * 1.5; d = w1 - w0; h_ = np.clip(((lx - w0[0]) * d[0] + (ly - w0[1]) * d[1]) / (d @ d), 0, 1); dist = np.hypot(lx - w0[0] - d[0] * h_, ly - w0[1] - d[1] * h_); lin = np.maximum(lin, ss(1.25, .75, dist / (.085 * (1 - h_ * .93) + .004)) * (ek > 11.3))
        low = (~upp) * ss(.075, .02, dl) * (ek > 12.2) * ss(.25, .75, s) * ss(1.05, .99, s) * (.55 if not man else .2); ck = mix(ck, hexc(t['liner']), np.clip(lin * (.96 if not man else .75) + low, 0, 1)); rk = np.where(inner, .22, rk); rk = mix(rk[:, None], [.36], np.clip(lin, 0, 1))[:, 0]
        car = gs((lx - A[0] - .06) / .085, 1) * gs((ly - A[1]) / .09, 1) * (ek < 12.6); ck = mix(ck, hexc('#d0706a'), car * .9)
        if id == 'sayo': # the fox marks: two flicks under the wing
            for (p0, p1, w) in (((.13, -.24), (.66, .22), .085), ((.03, -.46), (.43, -.25), .058)):
                p0, p1 = np.array(p0) + B_, np.array(p1) + B_; d = p1 - p0; h_ = np.clip(((lx - p0[0]) * d[0] + (ly - p0[1]) * d[1]) / (d @ d), 0, 1); bend = -.13 * np.sin(np.pi * h_); nx = np.array([-d[1], d[0]]) / np.hypot(*d); dist = np.abs((lx - p0[0] - d[0] * h_) * nx[0] + (ly - p0[1] - d[1] * h_) * nx[1] + bend) + np.maximum(0, np.hypot(lx - p0[0] - d[0] * h_, ly - p0[1] - d[1] * h_) - np.abs((lx - p0[0] - d[0] * h_) * nx[0] + (ly - p0[1] - d[1] * h_) * nx[1])); ck = mix(ck, hexc('#c01f52'), .93 * ss(1.15, .85, dist / (w * (np.sin(np.pi * np.clip(h_ * .8 + .12, 0, 1)) ** .8 + .02))))
        if id == 'suzu' and sd == 'l': ck = mix(ck, hexc('#4a2a26'), .88 * ss(1.2, .8, np.hypot(lx - .62, ly + 1.02) / .060))
        c[k], rough[k], hg[k] = ck, rk, hk
    # lips
    if True:
        L = LIPS[id]; m = (ss(8.0, 5.8, mr) if HERO[id] else ss(7.9, 6.3, mr)) * (np.abs(mr) < 12); inn = mr < .8; tt_ = X[:, 0] / L['w']; up = X[:, 1] > L['y'] + .006 * np.cos(tt_ * 3) ; s = np.clip(mr / 7, 0, 1); lines = vnoise(np.stack([X[:, 0] * 95 / (1 + .25 * (1 - s)), s * 1.6 + 5 * up, 0 * s], 1), 1., 91); fine = vnoise(np.stack([X[:, 0] * 210, s * 3 + 5 * up, 0 * s], 1), 1., 92)
        lc = np.broadcast_to(hexc(t['lip']), c.shape).copy(); lc = mix(lc, hexc(t['lip2']), (.75 * gs((s - .52) / .25, 1) * (~up) * gs(tt_ / .55, 1) + .32 * gs((s - .62) / .22, 1) * up)); lc = mix(lc, hexc(t['lip']) * .55, (.50 * ss(.26, .02, s) * ss(1.05, .75, np.abs(tt_)) if man else .46 * ss(.22, .02, s) * ss(.98, .55, np.abs(tt_))) + .06 * ss(.7, 1., np.abs(tt_))); lc *= (1 - .10 * np.maximum(lines, 0) - .05 * np.maximum(fine, 0) + .02 * nz)[:, None]
        op = (.80 * (1 - .55 * ss(.72, 1.02, np.abs(tt_))) if not man else .55) * m; c = mix(c, lc, op); hg = hg * (1 - m * .8) - m * (1.5 * np.maximum(lines, 0) + .6 * np.maximum(fine, 0)) * ss(0, .2, s) + (.9 if not man else .2) * gs((mr - 7.7) / .5, 1); rough = rough * (1 - m) + m * (t['gloss'] + .10 * np.maximum(lines, 0)); c = mix(c, base_ * 1.1, .28 * gs((mr - 8.1) / .5, 1) * (0 if man else 1) * gs(tt_ / .8, 1)); c = mix(c, deep * .8, (.20 if man else .06) * g(L['w'] + .006, L['y'] + L['lift'], .018, .018)); mi = mr < .3; c = np.where(mi[:, None], mix(c, hexc('#5a1c1e'), ss(.3, -1.2, mr)), c); rough = np.where(mi, .3, rough)
    if man:
        ln = lambda y0, a, amp, w: gs((X[:, 1] - y0 - a * np.cos(ax * 7) - .006 * vnoise(P, 7, 133)) / w, 1) * amp * ss(.45, .2, ax) * front; wr = (ln(.335, .010, .8, .010) + ln(.43, .012, 1, .011) + ln(.52, .008, .5, .010)) * ss(-.7, .5, vnoise(P, 5, 131)); hg -= .7 * wr; c = mix(c, deep * .9, .10 * wr)
        d = np.abs(X[:, 1] - np.interp(ax, [.13, .20, .28, .33], [-.38, -.44, -.55, -.66])); nl = gs(d / .013, 1) * ss(.13, .17, ax) * ss(.33, .28, ax) * front; hg -= .8 * nl; c = mix(c, deep * .7, .16 * nl)
        for a in (-.05, .02, .09): cf = gs((X[:, 1] - a - (ax - .50) * (a * 3 + .0)) / .006, 1) * ss(.485, .51, ax) * ss(.62, .55, ax) * front; hg -= 1.2 * cf; c = mix(c, deep * .8, .3 * cf)
        gl = gs((ax - .035 - .01 * np.sin(X[:, 1] * 30)) / .007, 1) * ss(.10, .14, X[:, 1]) * ss(.27, .2, X[:, 1]) * front; hg -= .5 * gl; c = mix(c, deep * .75, .12 * gl)
    # hair at its roots
    if id in COMB: hm, st = combed(id, X); c = mix(c, hexc(PAINTED[id]) * (.72 + .5 * st)[:, None], hm * .94); rough = rough * (1 - hm) + .62 * hm  # RIN, SAYO: fine hairs, see combed()
    else:
        hm = hairmask(X, .05) if not man else shorn(b, P); hc = np.broadcast_to(hexc(t['hair']), c.shape); fine = vnoise(np.stack([X[:, 0] * 75, X[:, 1] * 14, X[:, 2] * 55], 1), 1, 101) if not man else .50 * vnoise(X * [1, .5, 1], 150, 101) + .28 * vnoise(X * [1, .35, 1], 90, 102) + .4 * vnoise(X * [1, .6, 1], 240, 104); hm = np.clip(hm + (.55 if not man else .26) * hm * (1 - hm) * 4 * fine, 0, 1)
        if man: gr = ss(.50, .62, ax) * ss(.98, .80, ax) * ss(-.30, .0, X[:, 1]) * ss(.62, .3, X[:, 1]) * ss(-.95, -.8, X[:, 2]) * ss(-.25, -.4, X[:, 2]); hc = mix(hc, hexc('#a39d9a'), gr * ss(-.1, .6, fine) * .55); hg = hg + 1.1 * hm * fine  # grey at the temples, and a nap one can feel
        c = mix(c, hc * (.62 + .1 * nz)[:, None], hm * .95); rough = rough * (1 - hm) + (.62 if not man else .74) * hm
    if BEARD.get(id) == 'stubble': bm = beardmask(X, .10) * ss(6.0, 8.2, mr); dots = ss(-.1, .55, vnoise(P, 80, 111) + .5 * vnoise(P, 130, 112)); c = mix(c, hexc('#3a2a2a'), bm * (.36 + .16 * dots)); rough = rough + .06 * bm; neck_ = ss(-1.4, -1.05, X[:, 1]) * ss(-1.0, -1.15, X[:, 1]) * ss(-.5, -.2, X[:, 2]); c = mix(c, hexc('#5c4038'), .20 * neck_ * dots)
    elif man: bm = beardmask(X, .05) * (mr > 7.6); dots = ss(-.1, .55, vnoise(P, 62, 111) + .5 * vnoise(P, 110, 112)); c = mix(c, hexc('#241b1c'), bm * (.72 + .22 * dots + .14 * ss(.0, -.25, X[:, 2]))); rough = rough + .1 * bm; neck_ = ss(-1.5, -1.2, X[:, 1]) * ss(-1.0, -1.15, X[:, 1]) * ss(-.7, -.4, X[:, 2]); c = mix(c, hexc('#5c4038'), .35 * neck_ * dots)
    # assemble as pictures
    img = np.zeros((S * S, 3), np.float32); img[I] = c; HG = np.zeros(S * S, np.float32); HG[I] = hg; RG = np.full(S * S, .5, np.float32); RG[I] = rough; AO = np.ones(S * S, np.float32); uj = underjaw(X); c_ = img.reshape(-1, 3); c_[I] = mix(c_[I], deep, (.30 if man else .17) * uj); img = c_.reshape(S, S, 3); AO[I] = (.35 + .65 * eyeopen(id, X, np.where(np.abs(mr) < 9, mix(ao[:, None], (1 - .75 * ss(1.6, -.3, mr))[:, None], ss(9, 8, mr))[:, 0], ao))) * (1 - JAW.get(id, 0) * uj) * (1 - ((.55 if man else .28) if HERO[id] else 0) * np.clip(g(.115, -.20, .055, .20) + .6 * g(.17, -.40, .06, .08) + .9 * g(.075, -.475, .06, .028), 0, 1)); img, HG, RG, AO = img.reshape(S, S, 3), HG.reshape(S, S), RG.reshape(S, S), AO.reshape(S, S)
    if not man: A1 = AO.reshape(-1); A1[I] = A1[I] * (1 - .36 * ss(.42, .60, ax) * ss(-.62, -.40, X[:, 2]) * ss(.45, .30, X[:, 1])); AO = A1.reshape(S, S)
    # brows, stroke by stroke; a scar; stubble
    fr = np.where((wh == 0) & (X_ := ((R - e) / q)[p['pi']])[:, 2].__gt__(-.2) & (np.abs(X_[:, 0]) < .85) & (X_[:, 1] > -1.1) & (X_[:, 1] < .5))[0]; from scipy.interpolate import LinearNDInterpolator; fm = LinearNDInterpolator(X_[fr][:, :2], uv[fr] * S); rg = np.random.default_rng(11)
    bw = BROW[id]; M = Image.new('L', (S, S), 0); D = ImageDraw.Draw(M); BM = Image.new('L', (S, S), 0); BD = ImageDraw.Draw(BM)
    for sx in (1, -1):
        pc, w, tb = browline(id, 60); gg = unit(np.gradient(pc, axis=0)); nn = np.stack([-gg[:, 1], gg[:, 0]], 1); 
        for z in range(59):
            po = fm(np.stack([pc[z] + nn[z] * w[z] * .92, pc[z + 1] + nn[z + 1] * w[z + 1] * .92, pc[z + 1] - nn[z + 1] * w[z + 1] * .92, pc[z] - nn[z] * w[z] * .92]) * [sx, 1])
            if np.isfinite(po).all(): BD.polygon([tuple(a) for a in po], fill=int(255 * ((.10 + .90 * ss(.0, .34, tb[z])) * (1 - .5 * ss(.8, 1, tb[z])) if HERO[id] else 1)))
        for _ in range(int(560 * bw['dens'])):
            k = rg.integers(0, 60); 
            if tb[k] < .16 and rg.uniform() > .22 + tb[k] * 4.5: continue
            f_ = rg.normal(0, .5); f_ = np.clip(f_, -1, 1); o = pc[k] + nn[k] * w[k] * f_; an = np.radians(np.interp(tb[k], [0, .15, .5, 1], [34, 26, 11, 3] if HERO[id] else [72, 48, 18, 4]) - 26 * f_ * (tb[k] > .12)) + rg.normal(0, .12); d = gg[k] * np.cos(an) + nn[k] * np.sin(an); ln = rg.uniform(.030, .052) * (1 if man else .75) * (.7 if tb[k] < .06 else 1) * (1 - .55 * ss(.75, 1, tb[k])) * (1 + .35 * ss(.2, .0, tb[k])); a = np.stack([o - d * ln * .35, o + d * ln * .25 + nn[k] * -.001, o + d * ln * .65 - nn[k] * .003]) * [sx, 1]; u = fm(a)
            if np.isfinite(u).all(): D.line([tuple(z) for z in u], fill=int(rg.uniform(130, 255) * (.35 + .65 * ss(.0, .16, tb[k]) if HERO[id] else 1)), width=2 if S <= 1024 else int(rg.choice([1, 2, 3])))
    scar = None
    BMf = np.asarray(BM.filter(ImageFilter.GaussianBlur(S / 300)), float) / 255; Mf = np.asarray(M.filter(ImageFilter.GaussianBlur(.6)), float) / 255
    if man: # pale scar through the brow on his right side
        SM = Image.new('L', (S, S), 0); ImageDraw.Draw(SM).line([tuple(a) for a in fm(np.array([(-.395, .290), (-.410, .235), (-.424, .180), (-.440, .120)]))], fill=255, width=int(S * .0085)); scar = np.asarray(SM.filter(ImageFilter.GaussianBlur(S / 900)), float) / 255; BMf *= 1 - scar; Mf *= 1 - scar; MORPH['scar'] = 1
    img = mix(img, hexc(bw['c']) * .9 + base_ * .1, BMf * (.95 if not man else .78)); img = mix(img, hexc(bw['c']) * .8, Mf * (.85 if man else .62)); HG = HG + 1.3 * Mf
    if scar is not None: img = mix(img, hexc('#d9a88c'), scar * .75); HG = HG + 1.6 * scar; RG = RG - .1 * scar
    if man: # single hairs at the beard's edge and moustache
        M = Image.new('L', (S, S), 0); D = ImageDraw.Draw(M); Xf = X_[fr]; cand = np.stack([rg.uniform(-.85, .85, 26000), rg.uniform(-1.08, .0, 26000)], 1); zf = LinearNDInterpolator(Xf[:, :2], Xf[:, 2]); z = zf(cand); ok = np.isfinite(z); cand, z = cand[ok], z[ok]; x3 = np.column_stack([cand, z]); bm = beardmask(x3, .06) * ~lipmask(id, x3); s_ = rg.uniform(size=len(bm)) < bm; cand = cand[s_]; must = (cand[:, 1] > -.6) & (np.abs(cand[:, 0]) < .3); d = np.stack([np.sign(cand[:, 0]) * np.where(must, .7, .12) + rg.normal(0, .25, len(cand)), -np.ones(len(cand)) + 0 * cand[:, 0]], 1); d = unit(d); ln = rg.uniform(.02, .045, len(cand)) * (.42 if BEARD.get(id) == 'stubble' else 1); a, m_, e_ = fm(cand), fm(cand + d * (ln * .5)[:, None]), fm(cand + d * ln[:, None] + [0, -.002])
        for i in np.where(np.isfinite(a + m_ + e_).all(1))[0]: D.line([tuple(a[i]), tuple(m_[i]), tuple(e_[i])], fill=int(rg.uniform(90, 235)), width=int(rg.choice([2, 2, 3])) if BEARD.get(id) != 'stubble' else 1 + (S > 1500))
        Mf = np.asarray(M.filter(ImageFilter.GaussianBlur(.7)), float) / 255; img = mix(img, hexc('#1f181a'), Mf * (.8 if BEARD.get(id) != 'stubble' else .55)); HG = HG + 1.2 * Mf
    if id == 'rin': # a tiny strip plaster on her right cheek
        cx, cy, an = -.455, -.335, np.radians(-24); j, i = np.mgrid[0:200, 0:200]; hx, hy = .088, .030; k = np.where(cov.ravel()[I] & (X[:, 0] < -.2) & (X[:, 2] > -.3))[0]; dx, dy = X[k, 0] - cx, X[k, 1] - cy; u, v = dx * np.cos(an) + dy * np.sin(an), -dx * np.sin(an) + dy * np.cos(an); rd = .024; qx, qy = np.abs(u) - hx + rd, np.abs(v) - hy + rd; sd_ = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - rd; m = ss(.002, -.002, sd_); pad = ss(.030, .026, np.abs(u)); cc = np.broadcast_to(hexc('#f0d9b8'), (len(k), 3)).copy(); cc = mix(cc, hexc('#f8ead2'), pad); hole = ss(.0036, .0022, np.hypot((np.abs(u) % .016) - .008, (np.abs(v) % .016) - .008)) * (1 - pad) * ss(hx - .008, hx - .012, np.abs(u)); cc = mix(cc, hexc('#c79a74'), hole * .8); cc = mix(cc, hexc('#d9b48c'), .5 * gs((np.abs(u) - .029) / .003, 1)); f_ = img.reshape(-1, 3); f_[I[k]] = mix(mix(f_[I[k]], deep, .5 * ss(.014, 0, sd_) * (1 - m)), cc, m); hh = HG.reshape(-1); hh[I[k]] = hh[I[k]] * (1 - m) + m * (3.2 + 1.0 * pad - 1.4 * hole); rr = RG.reshape(-1); rr[I[k]] = rr[I[k]] * (1 - m) + .55 * m
    # at the ring of the neck the picture runs into skin(), so that bare skin of the costume can go on from there
    PG = tex(refine(b['P'])); kn = ss(cutheight(id) + 4.5, cutheight(id) + .8, PG[:, 1]); near = kn > 0; sk = skin(id, PG[near], None); w_ = kn[near]; J = I[near]
    for A_, B_ in ((img.reshape(-1, 3), sk['colour']), (RG.reshape(-1), sk['rough']), (HG.reshape(-1), sk['height'])): A_[J] = A_[J] + (B_ - A_[J]) * (w_[:, None] if A_.ndim == 2 else w_)
    AO.reshape(-1)[J] = AO.reshape(-1)[J] * (1 - .7 * w_) + .7 * w_
    # loose rects
    def rect(nm): a = RECT[nm]; return np.s_[int(a[1] * S):int(a[3] * S), int(a[0] * S):int(a[2] * S)]
    fill = np.zeros((S, S), bool); fill |= cov
    s_ = rect('eye'); ec, er_ = eyepaint(id, s_[0].stop - s_[0].start); h_, w_ = img[s_].shape[:2]; img[s_] = ec[:h_, :w_]; RG[s_] = er_[:h_, :w_]; HG[s_] = 0; AO[s_] = 1; fill[s_] = 1
    s_ = rect('wet'); img[s_] = hexc('#d9988c') if not man else hexc('#bd7a66'); RG[s_] = .12; HG[s_] = 0; AO[s_] = 1; fill[s_] = 1
    s_ = rect('teeth'); h_, w_ = img[s_].shape[:2]; img[s_], HG[s_] = teethpaint(id, h_, w_); RG[s_] = .24; AO[s_] = 1; fill[s_] = 1
    s_ = rect('tongue'); img[s_] = hexc('#b2585a'); RG[s_] = .3; HG[s_] = 0; AO[s_] = 1; fill[s_] = 1; s_ = rect('liner'); img[s_] = hexc(t['liner']); fill[s_] = 1; HG[s_] = 0
    if man: s_ = np.s_[int(.92 * S):int(.996 * S), int(.138 * S):int(.204 * S)]; img[s_] = hexc('#8b8481'); RG[s_] = .55; HG[s_] = 0; AO[s_] = 1; fill[s_] = 1  # GREY: the colour of the single hairs at his temples (hair.greys)
    from scipy.ndimage import distance_transform_edt; idx = distance_transform_edt(~fill, return_distances=False, return_indices=True); img, HG, RG, AO = img[tuple(idx)], HG[tuple(idx)], RG[tuple(idx)], AO[tuple(idx)]
    return img, HG, RG, AO, fill
def aov(id, rays=48):
    k = ('ao', id)
    if k not in MORPH:
        import bpy; from mathutils import Vector; B, R, T = bvh(id); N = vnormals(R, plan()['T4']); rg = np.random.default_rng(1); d = unit(rg.normal(size=(rays, 3))); q = base(id)['q']; o = np.ones(len(R))
        for i in np.unique(plan()['pi']):
            v = unit(d + N[i] * 1.02); a = Vector(R[i] + N[i] * .006); o[i] = np.mean([min(1, (B.ray_cast(a, Vector(x), .45 * q)[3] or .45 * q) / (.45 * q)) ** .6 for x in v])
        MORPH[k] = np.clip(o, 0, 1)
    return MORPH[k]
JAW = {'rin': .30, 'suzu': .30, 'sayo': .28, 'ganji': .40}  # shade painted under the edge of the jaw, so that it stands over the neck in any light
def underjaw(X, raw=0): ax = np.abs(X[:, 0]); z = X[:, 2]; y = np.interp(z, [-.62, -.50, -.38, -.20, .02, .16], [-.36, -.50, -.76, -.92, -1.03, -1.08]); return ss(.0, .10, y - X[:, 1]) * ss(-1.75, -1.15, X[:, 1]) * ss(-.80, -.52, z) * ss(1.2, .8, ax)
SOCKET = {'rin': .95, 'suzu': .95, 'sayo': .85, 'ganji': .50}  # how much of the dark in the eye sockets is taken out again: no brown smear round the eyes
def eyeopen(id, X, ao): k = SOCKET.get(id, 0) * np.clip(gs((np.abs(X[:, 0]) - .27) / .26, 1) * gs((X[:, 1] - .05) / .24, 1) * 1.5, 0, 1); return ao + (1 - ao) * k
STRENGTH = 3.2
def write_textures(id, out, S=2048):
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    img, H, R, A, fill = paint(id, S); os.makedirs(out, exist_ok=True); H = gaussian_filter(H, .8 * S / 2048); gy, gx = np.gradient(H); k = STRENGTH * S / 2048; n = np.stack([-gx * k * .35, gy * k * .35, np.ones_like(gx)], -1); n = unit(n); pic = lambda a: Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8))
    C = pic(img); N = pic(np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, 0 * R], -1)); M = pic(np.stack([A, R, 0 * R], -1)); o = {}
    for nm, im, ql in (('c', C, 90), ('n', N, 90), ('m', M, 84)):
        for sz, sf in ((1024, ''), (512, '-s')): f = f'{out}/{id}-h-{nm}{sf}.webp'; im.resize((sz, sz), Image.LANCZOS).save(f, quality=ql, method=5); o[nm + sf] = f
    return o

# ---------------------------------------------------------------- the parts
def geometry(id, m=None):
    """every loose and fixed piece in state m, in the game's space: name → (points, normals)"""
    b = base(id); V = b['V'] if m is None else state(id, m); p = plan(); G = refine(b['P'] + (V - b['V']) * b['hs']); R = refine(V); HN = vnormals(G, p['T4']); f = b['info']['head']; o = {'skin': (G[p['pi']], HN[p['pi']])}; st = {}
    for sd in 'lr':
        P, T, U = eyegeo(id, b['V0'], sd, 1 if m == 'blink' else 0); N = vnormals(P, T); o['eye' + sd] = (f(P), N); st['eye' + sd] = (T, U)
        P, T, U, N = wetline(id, R, sd); o['wet' + sd] = (f(P), N); st['wet' + sd] = (T, U); P, T, U, N = lashes(id, R, sd, m); o['lash' + sd] = (f(P), N); st['lash' + sd] = (T, U); P, T, U, N = brows(id, R, sd); o['brow' + sd] = (f(P), N); st['brow' + sd] = (T, U)
    for nm, (P, N, T, U, A) in mouthset(id, m).items(): o[nm] = (f(P), N); st[nm] = (T, U, A)
    a = liploops(); inn = net()['MI'][4]; Q = R[rix(inn)]; c = Q.mean(0) - [0, 0, .30 * b['q']]; an = np.arctan2(Q[:, 1] - Q[:, 1].mean(), Q[:, 0]); od = an.argsort(); Q = Q[od]; P = np.vstack([Q, c]); T = np.array([[i, (i + 1) % len(Q), len(Q)] for i in range(len(Q))]); o['bag'] = (f(P), np.tile([0, 0, 1.], (len(P), 1))); st['bag'] = (T, inrect('mouth', np.full(len(P), .5), np.full(len(P), .97)))
    if BEARD.get(id) == 'full': P, T, U, N = beard(id, R); o['beard'] = (f(P), N); st['beard'] = (T, U)
    return o, st

# ---------------------------------------------------------------- put together for the game
EYES, RECTS, CUT = {}, {}, {}
LIMIT = 8950
def slice_y(P, T, y0, cols):
    """keep what is above y0, with a clean ring at y0. cols: list of (n,k) arrays carried along"""
    d = P[:, 1] - y0; up = d > 0; k = up[T].sum(1); T1 = T[k == 3]; new, E = [], {}; X = [P] + cols; add = [[] for _ in X]
    def at(a, b):
        e = (min(a, b), max(a, b))
        if e not in E:
            t = d[e[0]] / (d[e[0]] - d[e[1]]); E[e] = len(P) + len(E); [q.append(x[e[0]] * (1 - t) + x[e[1]] * t) for q, x in zip(add, X)]
        return E[e]
    for t in T[(k == 1) | (k == 2)]:
        q = []
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]
            if up[a]: q.append(a)
            if up[a] != up[b]: q.append(at(a, b))
        new += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
    T = np.concatenate([T1, np.array(new, int).reshape(-1, 3)]); X = [np.concatenate([x, np.array(a).reshape(-1, *x.shape[1:])]) for x, a in zip(X, add)]; u, inv = np.unique(T, return_inverse=True); return inv.reshape(-1, 3), [x[u] for x in X]
def thin(P, UV, T, soft, n):
    """fewer triangles where soft is 1 (ears, scalp, nape), the face untouched → P, UV, T, and for each new point the old one next to it"""
    import bpy
    m = bpy.data.meshes.new('t'); u, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); Q = np.zeros((len(u), 3)); Q[inv] = P; ok = (inv[T][:, 0] != inv[T][:, 1]) & (inv[T][:, 1] != inv[T][:, 2]) & (inv[T][:, 0] != inv[T][:, 2]); T = T[ok]; F = inv[T]; m.from_pydata(Q.tolist(), [], F.tolist()); l = m.uv_layers.new(name='uv'); l.data.foreach_set('uv', UV[T].reshape(-1)); ob = bpy.data.objects.new('t', m); bpy.context.scene.collection.objects.link(ob); g = ob.vertex_groups.new(name='g'); s = np.zeros(len(u)); s[inv] = soft
    for i in np.where(s > 0)[0]: g.add([int(i)], float(s[i]), 'REPLACE')
    rt = n / len(T)
    for _ in range(5):
        md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = float(np.clip(rt, .05, 1)); md.vertex_group = 'g'; md.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); nt = len(e.loop_triangles); p = np.array([v.co for v in e.vertices]); lt = np.array([t.loops for t in e.loop_triangles]); lv = np.array([x.vertex_index for x in e.loops]); uvq = np.array([x.uv for x in e.uv_layers[0].data]); ob.modifiers.clear()
        if nt <= n: break
        rt *= n / nt * .985
    bpy.data.objects.remove(ob); a, i2 = np.unique(np.column_stack([lv, np.round(uvq * 65535).astype(int)]), axis=0, return_inverse=True); uv = np.zeros((len(a), 2)); uv[i2.ravel()] = uvq; from scipy.spatial import cKDTree; P2 = p[a[:, 0]]; return P2, uv, i2.ravel()[lt], cKDTree(np.column_stack([P, UV * 4])).query(np.column_stack([P2, uv * 4]))[1]
def cutheight(id): b = base(id); return float(b['info']['R']['N'][1] + (.2 if id != 'ganji' else .8))
@functools.lru_cache(None)
def head(id):
    """→ [pack4.Part], tex 'h', game units, resting pose. Fills EYES[id], RECTS[id], CUT[id] (height of the clean ring at the neck)"""
    b = base(id); p = plan(); g, st = geometry(id); gm = {m: geometry(id, m)[0] for m in MORPHS}; bone = b['info']['bone']; hk = np.array([bone['H'], 0, 0, 0]); hw = np.array([1., 0, 0, 0]); other = sum(len(v[0]) for v in st.values()); out = []
    P, N = g['skin']; UV = layout()[0]; D = refine(b['D'])[p['pi']]; ao = aov(id)[p['pi']]; X = ((refine(b['V']) - b['e']) / b['q'])[p['pi']]; ear = np.isin(layout()[1], (2, 3)); soft = np.clip(np.maximum(np.where(ear, .55 if id != 'ganji' else .12, 0), hairmask(X, .06) * 1.), 0, 1); soft = np.maximum(soft, ss(-.55, -.8, X[:, 2])); soft[np.abs(X[:, 1] + 1.6) > 9] = 0
    cols = [N, UV, D, ao[:, None], soft[:, None]] + [gm[m]['skin'][0] - P for m in MORPHS] + [gm[m]['skin'][1] - N for m in MORPHS]; CUT[id] = cutheight(id); T, c = slice_y(P, p['T'], CUT[id], cols); P, N, UV, D, ao, soft = c[0], c[1], c[2], c[3], c[4][:, 0], c[5][:, 0]; dP, dN = c[6:6 + len(MORPHS)], c[6 + len(MORPHS):]
    soft[np.abs(P[:, 1] - CUT[id]) < .02] = 0; _u, _i, _c = np.unique(np.round(P, 5), axis=0, return_inverse=True, return_counts=True); soft[_c[_i.ravel()] > 1] = 0; P2, UV2, T2, j = thin(P, UV, T, soft, LIMIT - other); N, D, ao = unit(N[j]), D[j], ao[j]; K = np.argsort(-D, 1)[:, :4]; W = np.take_along_axis(D, K, 1); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    out.append(Part('face', P2, N, UV2, T2, K, W, mat='skin', ao=.25 + .75 * eyeopen(id, ((P2 - b['info']['head'](b['e'][None])[0]) / (b['q'] * b['hs'])), ao), tex='h', morph={m: d[j] for m, d in zip(MORPHS, dP)}, morphN={m: d[j] for m, d in zip(MORPHS, dN)}))
    groups = [('eyes', ['eyel', 'eyer'], 'eye', 0), ('mouth', ['teethu', 'teethd', 'tongue', 'bag', 'wetl', 'wetr'], 'skin', 0), ('lashes', ['lashl', 'lashr'], 'lash', 1)] + ([('brows', ['browl', 'browr'], 'lash', 1)] if BROWCARDS.get(id) else []) + ([('beard', ['beard'], 'hair', 1)] if BEARD.get(id) == 'full' else [])
    for nm, ks, mt, two in groups:
        o = 0; P, N, U, T, A = [], [], [], [], []
        for k in ks:
            p_, n_ = g[k]; P.append(p_); N.append(n_); U.append(st[k][1]); T.append(st[k][0] + o); o += len(p_); a = np.ones(len(p_))
            if k.startswith('eye'): c, r = eyeball(b['V0'], k[-1], id); c = b['info']['head'](c[None])[0]; q = (p_ - c) / (r * b['hs']); lid = EYE[id]['up']; a = 1 - .80 * ss(lid - .36, lid + .04, q[:, 1]) - .30 * ss(.6, 1.05, np.abs(q[:, 0])) * ss(1, .2, q[:, 1]); a = np.clip(a, .2, 1)
            elif k in ('teethu', 'teethd', 'tongue'): a = st[k][2]
            elif k == 'bag': a[:] = .08
            elif k == 'beard': a = np.tile([.45, .45, .8, .8, 1, 1], len(p_) // 6)
            A.append(a)
        P, N, U, T, A = (np.concatenate(z) for z in (P, N, U, T, A)); mo = {m: np.concatenate([gm[m][k][0] - g[k][0] for k in ks]) for m in MORPHS}; mn = {m: np.concatenate([gm[m][k][1] - g[k][1] for k in ks]) for m in MORPHS}; n = len(P)
        KK, WW = np.tile(hk, (n, 1)), np.tile(hw, (n, 1))
        out.append(Part(nm, P, unit(N), U, T, KK, WW, mat=mt, ao=A, two=bool(two), tex='s' if mt in ('lash', 'hair') else 'h', morph=mo, morphN=mn))
    EYES[id] = []
    for sd in 'lr': c, r = eyeball(b['V0'], sd, id); EYES[id].append(dict(side='L' if sd == 'l' else 'R', c=[round(float(x), 3) for x in b['info']['head'](c[None])[0]], r=round(float(r * b['hs']), 3), iris=round(float(np.arcsin(EYE[id]['iris']) / EYEV * .5), 4)))
    RECTS[id] = {k: [round(x, 5) for x in RECT[k]] for k in ('eye', 'wet')}; return out
if __name__ == '__main__':
    for i in (sys.argv[2].split(',') if len(sys.argv) > 2 else MODS): print(i, write_textures(i, sys.argv[1]))
