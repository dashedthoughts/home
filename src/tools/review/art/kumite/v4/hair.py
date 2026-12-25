# NEON KUMITE v4 · hair and headwear: the shared strand picture, the cards that carry it, caps, bands, spectacles and the mask.
#   python hair.py            writes media/kumite/hair.webp
#   build(id) -> [pack4.Part]   hair (mat hair, tex 's') and headwear (tex 'b'), game units, resting
#   paint(id) -> {part name: texels(P, N, UV)} -> dict(color sRGB, rough, metal, height in game units, glow); the place is found from P alone
#   tails() -> where the simulated tails of RIN and SAYO start  ·  scalp(id, P) -> 0..1, how much hair colour to paint on the skin under the cards
#   settle(id, parts, P, N) lifts the hair out of a finished costume. The skull, faces.MODS included, is read each time, so all of it fits by itself.

# ---------------------------------------------------------------- the strand picture (SPEC.md): eight upright strips, root at the top, tip at the bottom
# every strand is a curve with a width that tapers, gathered into locks that cross, thin out and split. R lightness, G depth, B number, A cover
import os, sys
import numpy as np
from PIL import Image
S, W = 1024, 128
sm = lambda a, b, t: (lambda x: x * x * (3 - 2 * x))(np.clip((t - a) / (b - a), 0, 1))
V = (np.arange(S) + .5) / S
def noise(r, f, n=1):  # a slow smooth wander of about unit size, f bends along the strip
    o = np.zeros(S)
    for k in range(3): o += np.sin(V * f * (1 + k * .83) * 6.2832 + r.uniform(0, 6.2832)) * r.uniform(.4, 1) / (1 + k)
    return o * n / 1.4
class Strip:
    def __init__(s): s.C = np.zeros((S, W, 3)); s.A = np.zeros((S, W)); s.L = []
    def strand(s, x, hw, v0, v1, d, lum, num, soft=.02, tip=.3, op=1.):
        s.L.append((d, x, hw, v0, v1, lum, num, soft, tip, op))
    def draw(s):
        X = np.arange(W); s.L.sort(key=lambda q: q[0])
        for d, x, hw, v0, v1, lum, num, soft, tip, op in s.L:
            i = np.where((V >= v0) & (V <= v1))[0]
            if len(i) < 4: continue
            t = (V[i] - v0) / (v1 - v0); h = hw * (1 - sm(1 - tip, 1.02, t) * .86) * (.45 + .55 * sm(0, .02 + soft, t)); xc = x[i]
            a = max(0, int(np.floor((xc - h).min())) - 1); b = min(W, int(np.ceil((xc + h).max())) + 2)
            if b <= a: continue
            g = X[None, a:b]; c = np.clip(np.minimum(g + .5, (xc + h)[:, None]) - np.maximum(g - .5, (xc - h)[:, None]), 0, 1)
            c *= op * (sm(0, soft, V[i] - v0) * (1 - sm(1 - tip * .35, 1, t) * .55))[:, None]
            c *= np.clip(np.minimum(g + .5, W - .5 - g) / 3.0, 0, 1)  # nothing touches the strip's edge, so small copies do not bleed
            q = (g - xc[:, None]) / np.maximum(h, .5)[:, None]; l = lum[i][:, None] + .055 * (1 - np.clip(q, -1, 1) ** 2) - .045 - .03 * q
            col = np.stack([np.broadcast_to(l, c.shape), np.full(c.shape, d), np.full(c.shape, num)], 2)
            A0 = s.A[i][:, a:b]; C0 = s.C[i][:, a:b]; A1 = c + A0 * (1 - c); w = c / np.maximum(A1, 1e-6)
            s.C[i[0]:i[-1] + 1, a:b] = C0 + (col - C0) * w[..., None]; s.A[i[0]:i[-1] + 1, a:b] = A1
def lock_strip(seed, clumps, per, hw, ends, spread, wander, back, fly, edge=6.):
    """clumps: how many locks; per: strands in each; ends: (first, last) where locks end; spread: how wide a lock is against its share; back: strands of the buried filling"""
    r = np.random.default_rng(seed); s = Strip(); span = W - 2 * edge
    env = lambda v: 1 - .10 * sm(.35, 1, v)  # the whole strip draws in a little toward the tips
    for i in range(back):  # buried filling: broad, dark, ends early
        x0 = edge + span * (i + r.uniform(0, 1)) / back; x = 64 + (x0 - 64) * env(V) + noise(r, .7, 1.6); e = r.uniform(ends[0] * .72, ends[0] * 1.04)
        s.strand(x, hw * r.uniform(1.25, 1.9), r.uniform(-.01, .008), e, r.uniform(.02, .3), np.full(S, .33 + r.normal(0, .05)) - .05 * V, r.uniform(), .006, .45)
    order = r.permutation(clumps)
    for q, c in enumerate(order):
        f = (c + .5 + r.uniform(-.28, .28)) / clumps; x0 = edge + span * f; mid = abs(f - .5) * 2; e = np.clip(r.uniform(*ends) - .10 * mid ** 2, .3, .995); drift = r.normal(0, 5.5) * wander
        cx = 64 + (x0 - 64) * env(V) + drift * sm(.15, 1, V) * V + noise(r, .55, 2.6 * wander) * (.3 + .7 * V); half = span / clumps * spread * r.uniform(.75, 1.35); cd = .32 + .6 * (q + .5) / clumps; cl = .5 + r.normal(0, .045); cn = r.uniform()
        prof = lambda v, a=e: (.86 + .14 * np.sin(v * 5 + cn * 9)) * (1 - .93 * sm(.38, 1.03, v / a) ** 1.15)
        nsplit = r.integers(1, 4); fork = r.uniform(.55, .82) * e; sp = r.uniform(-1, 1, nsplit) * half * .9  # split tips: the lock parts into a few
        for k in range(per):
            u = np.clip(r.normal(0, .55), -1.15, 1.15) if k > per * .35 else r.uniform(-1.05, 1.05); g = r.integers(nsplit); own = noise(r, r.uniform(.5, 1.6), .9 * wander)
            x = cx + u * half * prof(V) + sp[g] * sm(fork, e * 1.02, V) + own * (.4 + V); ve = e * (1 - abs(r.normal(0, .06)) - .05 * abs(u)); dep = np.clip(cd + .1 * (1 - abs(u)) + r.normal(0, .06), .05, 1)
            lum = cl + r.normal(0, .06) + .10 * (dep - .6) - .05 * abs(u) + .03 * noise(r, 1.1) + .05 * sm(.6, 1, V)
            s.strand(x, hw * r.uniform(.6, 1.15), r.uniform(-.012, .03) if back > 40 else r.uniform(0, .075) ** 1.0, ve, dep, lum, np.clip(cn + r.normal(0, .12), 0, 1), r.uniform(.01, .03), r.uniform(.25, .5))
    for i in range(fly):  # hairs that leave their lock and cross the others
        x0 = edge + 4 + (span - 8) * r.uniform(); x = np.clip(x0 + r.normal(0, 13) * sm(.05, 1, V) + noise(r, r.uniform(.4, .9), 4.), 4, W - 4)
        s.strand(x, hw * r.uniform(.35, .6), r.uniform(0, .25), r.uniform(.7, .99), r.uniform(.86, 1), np.full(S, .56 + r.normal(0, .07)), r.uniform(), .03, .6, .9)
    s.draw(); return s
def wisps(seed, n):
    r = np.random.default_rng(seed); s = Strip(); cs = [(r.uniform(26, 102), r.normal(0, 15), r.uniform(.8, .99)) for _ in range(4)]
    for i in range(n):
        x0, dr, e = cs[i % 4] if i < n * .72 else (r.uniform(16, 112), r.normal(0, 18), r.uniform(.5, .95)); w = r.normal(0, 7)
        x = np.clip(x0 + w * (1 - .75 * sm(.1, .8, V)) + dr * V ** 1.4 + noise(r, r.uniform(.4, 1.1), 2.6) * (.4 + V), 5, W - 5); d = r.uniform(.6, 1)
        s.strand(x, r.uniform(.5, .95), r.uniform(0, .06), e * r.uniform(.72, 1), d, np.full(S, .5 + r.normal(0, .07)), r.uniform(), .05, .7, .95)
    s.draw(); return s
def stubble(seed, n):  # short hairs all down the strip, slightly fanned; denser in the middle. No hair crosses an eighth of the height, so a card may show v = k/8 .. (k+1)/8 and cut none. Used for brows, lashes, stubble at a fade
    r = np.random.default_rng(seed); s = Strip()
    for i in range(n):
        v0 = (i + r.uniform()) / n * .95; L = r.uniform(.035, .075); c = np.floor((v0 + L / 2) * 8) / 8; v0 = min(max(v0, c + .003), c + .122 - L); x0 = 64 + np.clip(r.normal(0, 26), -54, 54); lean = r.normal(0, 7) + (x0 - 64) * .1
        t = (V - v0) / L; x = np.clip(x0 + lean * t + r.normal(0, 3) * t * t, -20, 150); s.strand(np.where((t > -1) & (t < 2), x, x0), r.uniform(.75, 1.25), v0, min(v0 + L, .999), r.uniform(.4, 1), np.full(S, .5 + r.normal(0, .07)), r.uniform(), .008, .75, .95)
    s.draw(); return s
def make():
    return [lock_strip(11, 10, 42, .92, (.86, .995), 1.25, 1.0, 90, 6), lock_strip(12, 7, 58, .9, (.84, .99), 1.3, 1.3, 90, 7), lock_strip(13, 13, 30, .95, (.8, .99), 1.2, 1.2, 86, 8),
            lock_strip(14, 6, 34, .86, (.78, .99), .95, 1.5, 14, 7), lock_strip(15, 5, 34, .86, (.8, .99), .8, 1.8, 0, 8), lock_strip(16, 8, 18, .84, (.68, .99), .88, 1.8, 6, 9), wisps(17, 22), stubble(18, 420)]
def picture():
    out = np.zeros((S, S, 4))
    for i, s in enumerate(make()):
        C, A = s.C.copy(), s.A.copy(); w = A[..., None].copy(); m = C * w
        for k in (1, 2, 4, 8, 16):  # colour runs on under the empty places, so filtering finds no dark seam
            mm, ww = m.copy(), w.copy()
            for ax in (0, 1):
                for d in (-k, k): mm += np.roll(m, d, ax) * .6; ww += np.roll(w, d, ax) * .6
            f = mm / np.maximum(ww, 1e-6); hole = np.clip(1 - w, 0, 1); m = m + f * hole * (ww > 1e-5); w = np.minimum(1, w + hole * (ww > 1e-5))
        C = np.where(A[..., None] > .5, C, np.where(w > 1e-4, m / np.maximum(w, 1e-6), [.5, .5, .5])); out[:, i * W:(i + 1) * W, :3] = C; out[:, i * W:(i + 1) * W, 3] = A
    return np.clip(out, 0, 1)

# ---------------------------------------------------------------- the head the hair grows on, read afresh each time (all points here are measured from H, the middle of the skull)
def smooth(P, k):
    """Catmull-Rom through the rows of P, resampled to k points of equal step"""
    P = np.asarray(P, float); n = len(P)
    if n == 2: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, k)[:, None]
    q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(n - 1):
        a, b, c, d = q[i:i + 4]; t = np.linspace(0, 1, 16, endpoint=False)[:, None]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [P[-1:]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]); x = np.linspace(0, L[-1], k); return np.stack([np.interp(x, L, o[:, j]) for j in range(3)], 1)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ramp = lambda x, X, Y: np.interp(x, X, Y)
ORDER = ['rin', 'ganji', 'suzu', 'sayo']
class Head:
    C = np.array([0, 3., 0])  # rays leave from here
    def __init__(s, id, person=None):
        import human
        from cast import CAST
        c = dict(CAST[id])
        if person: c = person
        else:
            try:
                import faces; c['mod'] = {**c.get('mod', {}), **getattr(faces, 'MODS', {}).get(id, {})}
            except ModuleNotFoundError: pass
            except Exception as e: print('hair: faces.MODS not read, plain head used:', repr(e))
        V = human.shape(c); P, i = human.stand(V, id, c.get('girth')); s.id, s.info, s.bone = id, i, i['bone']; s.H = i['R']['H']; Q = P - s.H; D = human.data(); s.Q = Q
        F = np.array([[f[a], f[b], f[c_]] for q in D['G']['body'] for f in [D['F'][q]] for a, b, c_ in ([(0, 1, 2), (0, 2, 3)] if len(f) == 4 else [(0, 1, 2)])]); n = np.zeros_like(Q); fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); [np.add.at(n, F[:, k], fn) for k in range(3)]; s.N = unit(n)
        F = F[(Q[F][:, :, 1] > -26).all(1)]; s.F = F
        s.ear = np.zeros(len(Q), bool)
        for a in 'lr':  # the shell of the ear itself
            m = np.zeros(len(Q), bool)
            for t_, c_ in (('wing-incr', .5), ('shape-round-incr' if human.have(f'ears/{a}-ear-shape-round-incr') else 'shape-round', .3), ('shape-square', .25), ('lobe-incr', .3)): ix, v = human.target(f'ears/{a}-ear-{t_}'); l = np.linalg.norm(v, axis=1); m[ix[l > c_ * l.max()]] = True
            s.ear |= m; s.__dict__['ear' + a] = Q[m]
        s.eye = {k: Q[human.data_group(f'helper-{k}-eye')].mean(0) for k in 'lr'}; s.eyer = float(np.ptp(Q[human.data_group('helper-l-eye')][:, 1]) / 2)
        # the skull as a distance along each direction, without the ears
        f = F[~s.ear[F].any(1) & (Q[F][:, :, 1] > -13).all(1)]; s.az = np.radians(np.arange(-180, 181, 5.)); s.el = np.radians(np.arange(-65, 91, 5.)); r = np.full((len(s.el), len(s.az)), np.nan); A, B, C_ = (Q[f[:, k]] - s.C for k in range(3)); e1, e2 = B - A, C_ - A
        for a, x in enumerate(s.el):
            for b, y in enumerate(s.az):
                d = np.array([np.sin(y) * np.cos(x), np.sin(x), np.cos(y) * np.cos(x)]); p = np.cross(d, e2); det = (e1 * p).sum(1); det = np.where(abs(det) < 1e-9, 1e-9, det); u = -(A * p).sum(1) / det; q = np.cross(-A, e1); v = (q @ d) / det; t = (e2 * q).sum(1) / det; ok = (u > -1e-3) & (v > -1e-3) & (u + v < 1.001) & (t > 0)
                if ok.any(): r[a, b] = t[ok].min()
        for a in range(len(s.el)):  # bridge the ears, level by level; low rows with gaps lean on the row above
            ok = ~np.isnan(r[a]); r[a] = np.interp(s.az, s.az[ok], r[a][ok], period=2 * np.pi) if ok.sum() > 8 else np.nan
        for a in range(len(s.el) - 2, -1, -1): r[a] = np.where(np.isnan(r[a]), r[a + 1], r[a])
        r[:, -1] = r[:, 0]; k = np.array([.25, .5, .25]); g = r.copy()
        for _ in range(2): g = np.apply_along_axis(lambda c_: np.convolve(np.concatenate([[c_[-2]], c_, [c_[1]]]), k, 'valid'), 1, g); g = np.apply_along_axis(lambda c_: np.convolve(np.pad(c_, 1, mode='edge'), k, 'valid'), 0, g)
        from scipy.interpolate import RectBivariateSpline; from scipy.spatial import cKDTree
        s.R = RectBivariateSpline(s.el, s.az, g, kx=1, ky=1); t = F; pts = [Q, (Q[t[:, 0]] + Q[t[:, 1]] + Q[t[:, 2]]) / 3] + [(Q[t[:, a]] + Q[t[:, (a + 1) % 3]]) / 2 for a in range(3)]; nr = [s.N, unit(s.N[t].sum(1))] + [unit(s.N[t[:, a]] + s.N[t[:, (a + 1) % 3]]) for a in range(3)]; used = np.zeros(len(Q), bool); used[t] = True; pts[0], nr[0] = Q[used], s.N[used]; s.SP, s.SN = np.vstack(pts), np.vstack(nr); s.kd = cKDTree(s.SP)
    def dirs(s, az, el): az, el = np.radians(az), np.radians(el); return np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1)
    def on(s, az, el, off=0.):
        """a point over the skull: az degrees from the front (+ = her left, x > 0), el degrees up"""
        az, el = np.asarray(az, float), np.asarray(el, float); w = (az + 180) % 360 - 180; r = s.R.ev(np.radians(el), np.radians(w)); return s.C + s.dirs(az, el) * (r + off)[..., None]
    def at(s, az, y, off=0.):
        """the same, by height"""
        lo, hi = -65., 90.
        for _ in range(30):
            m = (lo + hi) / 2; lo, hi = (m, hi) if s.on(az, m, off)[1] < y else (lo, m)
        return s.on(az, (lo + hi) / 2, off)
    def polar(s, P): d = P - s.C; r = np.linalg.norm(d, axis=-1); return np.degrees(np.arctan2(d[..., 0], d[..., 2])), np.degrees(np.arcsin(np.clip(d[..., 1] / np.maximum(r, 1e-9), -1, 1))), r
    def mass(s, P):  # which way is out, for the whole head of hair
        d = P - np.array([0, 1.5, 0]); d = d * [1, 1, .9]; d[..., 1] = np.where(d[..., 1] > 0, d[..., 1], d[..., 1] * .12); return unit(d)
    def clear(s, P, m, reach=4., it=2):
        """push points out of the body until they stand m above it"""
        P = P.copy(); m = np.broadcast_to(m, len(P))
        for _ in range(it):
            d, i = s.kd.query(P, k=4); w = 1 / (d + .05); w /= w.sum(1, keepdims=True); q = (s.SP[i] * w[..., None]).sum(1); n = unit((s.SN[i] * w[..., None]).sum(1)); h = ((P - q) * n).sum(1); g = (h < m) & (d[:, 0] < reach); P[g] += n[g] * (m[g] - h[g])[:, None]
        return P

# ---------------------------------------------------------------- cards
class Sheet:
    """a family of combed curves side by side: P(s, t), s across (0..1), t from root to tip"""
    def __init__(s, guides, closed=False, k=33): s.G = np.stack([smooth(g, k) for g in guides]); s.m, s.k, s.closed = len(guides), k, closed
    def P(s, a, t):
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); n = s.m if s.closed else s.m - 1; x = (a % 1. if s.closed else np.clip(a, 0, 1)) * n; i = np.clip(np.floor(x).astype(int), 0, n - 1); f = (x - i)[..., None]; y = np.clip(t, 0, 1) * (s.k - 1); j = np.clip(np.floor(y).astype(int), 0, s.k - 2); g = (y - j)[..., None]
        ix = (lambda q: q % s.m) if s.closed else (lambda q: np.clip(q, 0, s.m - 1)); G = lambda d: s.G[ix(i + d), j] * (1 - g) + s.G[ix(i + d), j + 1] * g; p0, p1, p2, p3 = G(-1), G(0), G(1), G(2); return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
class Locks(Sheet):
    """the same sheet drawn together into a few locks of unequal width: each narrows toward its tip and stands up round in the middle"""
    def __init__(s, base, widths, pull=.3, bulge=.3, at=(.25, 1.)):
        s.__dict__.update(base.__dict__); w = np.asarray(widths, float); s.e = np.concatenate([[0], np.cumsum(w) / w.sum()]); s.pull, s.bulge, s.at = pull, bulge, at
    def P(s, a, t):
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); w = a % 1. if s.closed else np.clip(a, 0, 1); i = np.clip(np.searchsorted(s.e, w, 'right') - 1, 0, len(s.e) - 2); c, h = (s.e[i] + s.e[i + 1]) / 2, (s.e[i + 1] - s.e[i]) / 2; d = np.clip((w - c) / h, -1, 1); g = sm(*s.at, t); b = a - (w - c) * s.pull * g; p = Sheet.P(s, b, t)
        n = np.cross(Sheet.P(s, b, np.minimum(t + .02, 1)) - Sheet.P(s, b, np.maximum(t - .02, 0)), Sheet.P(s, b + .004, t) - Sheet.P(s, b - .004, t)); n = unit(n); n = np.where((n * (p - [0, 1.5, 0])).sum(-1, keepdims=True) < 0, -n, n); return p + n * (s.bulge * (1 - d * d) * (.35 + .65 * g) * np.minimum(h * 14, 1.4))[..., None]
    def places(s, r, n, over=1.):
        """n cards (place, half width) spread over the locks by width, each kept inside its own lock"""
        w = np.diff(s.e); k = np.maximum(1, np.round(n * w / w.sum())).astype(int); o = []
        for i, m in enumerate(k):
            for j in range(m): hw = w[i] / m * .62 * over * r.uniform(.75, 1.25); hw = min(hw, w[i] / 2); o.append((np.clip(s.e[i] + w[i] * (j + .5) / m + r.normal(0, .12) * w[i] / m, s.e[i] + hw, s.e[i + 1] - hw), hw, i))
        return o
def steps(C, n, x0=0., x1=1.):
    """n places along a curve, closer together where it bends, so the outline stays round with few points"""
    d = unit(np.diff(C, axis=0)); a = np.concatenate([[0], np.arccos(np.clip((d[1:] * d[:-1]).sum(1), -1, 1)), [0]]); a = (np.concatenate([a[:1], a[:-1]]) + a + np.concatenate([a[1:], a[-1:]])) / 3; w = .55 / len(a) + .45 * a / max(a.sum(), 1e-6); c = np.concatenate([[0], np.cumsum((w[1:] + w[:-1]) / 2)]); return np.interp(np.linspace(0, c[-1], n), c, np.linspace(0, 1, len(a)))
class Tress:
    """gathers cards into one Part"""
    def __init__(s, head, seed): s.h, s.r = head, np.random.default_rng(seed); s.p, s.n, s.uv, s.t, s.ao, s.m, s.c = [], [], [], [], [], [], 0
    def add(s, P, N, U, T, ao, margin):  # grids: (nt, nu, 3)
        nt, nu = P.shape[:2]; i = np.arange(nt * nu).reshape(nt, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(); q = np.concatenate([np.stack([a, c, b], 1), np.stack([b, c, d], 1)]); s.p.append(P.reshape(-1, 3)); s.n.append(N.reshape(-1, 3)); s.uv.append(np.stack([U.ravel(), T.ravel()], 1)); s.ao.append(np.broadcast_to(ao, (nt, nu)).ravel()); s.m.append(np.broadcast_to(np.reshape(margin, (-1, 1)), (nt, nu)).ravel()); s.t.append(q + s.c); s.c += nt * nu
    def uvs(s, strip, nt, nu, v, flip, x=None): u = np.linspace(0, 1, nu); u = 1 - u if flip else u; U = (strip + .02 + .96 * u) / 8; return np.broadcast_to(U, (nt, nu)), np.broadcast_to((v[0] + (v[1] - v[0]) * (np.linspace(0, 1, nt) if x is None else x))[:, None], (nt, nu))
    def shade(s, P, blend):  # outward normals, drawn toward the round of the whole mass
        du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); n = np.cross(dv, du); m = s.h.mass(P); l = np.linalg.norm(n, axis=-1, keepdims=True); n = np.where(l > 1e-7, n / np.maximum(l, 1e-9), m); n = np.where((n * m).sum(-1, keepdims=True) < 0, -n, n); return unit(n * (1 - blend) + m * blend)
    def card(s, sh, a, w, strip, v=(0, 1), t=(0, 1), nu=5, nt=10, off=0., arch=.12, tilt=0., wide=9., prof=None, wob=0., wf=1.2, ao=1., blend=.55, margin=.15, curl=0., root=None):
        """a card lying on a sheet: a place across it, w half its width there; off / tilt / arch lift it; wide: widest in units"""
        r = s.r; x = steps(sh.P(np.full(33, a), t[0] + (t[1] - t[0]) * np.linspace(0, 1, 33)), nt); T = t[0] + (t[1] - t[0]) * x; f1, f2 = r.uniform(0, 6.28, 2); c = a + wob * (np.sin(x * wf * 6.28 + f1) - np.sin(f1) + .5 * np.sin(x * wf * 11 + f2) - .5 * np.sin(f2)) * x; e = 2e-3; dp = np.linalg.norm(sh.P(c + e, T) - sh.P(c - e, T), axis=1) / (2 * e); pf = np.ones(nt) if prof is None else ramp(x, np.linspace(0, 1, len(prof)), prof); hw = np.minimum(w, wide / np.maximum(dp, 1e-6)) * pf
        u = np.linspace(-1, 1, nu); S_ = c[:, None] + hw[:, None] * u; TT = np.broadcast_to(T[:, None], S_.shape); P = sh.P(S_, TT); N = s.shade(P, .5); o = off(x) if callable(off) else np.full(nt, off); W_ = (hw * dp)[:, None]; P = P + N * (o[:, None] + arch * (1 - u * u) * W_ + tilt * u * W_ + curl * (x ** 3)[:, None] * (1 - abs(u)))[..., None]; U, VV = s.uvs(strip, nt, nu, v, r.random() < .5, x); s.add(P, s.shade(P, blend), U, VV, (ao(x)[:, None] if callable(ao) else ao), margin if root is None else root + (margin - root) * sm(0, .14, T))
    def ribbon(s, path, w, strip, v=(0, 1), nu=3, nt=9, arch=.25, roll=0., prof=(.8, 1, .9, .5), ao=1., blend=.5, margin=.15, up=None):
        """a loose card along its own curve"""
        P = smooth(path, nt); d = unit(np.gradient(P, axis=0)); m = s.h.mass(P) if up is None else np.broadcast_to(up, P.shape); sd = unit(np.cross(d, m)); n = unit(np.cross(sd, d)); ro = np.linspace(roll, roll, nt) if np.isscalar(roll) else ramp(np.linspace(0, 1, nt), np.linspace(0, 1, len(roll)), roll); c, q = np.cos(ro)[:, None], np.sin(ro)[:, None]; sd, n = sd * c + n * q, n * c - sd * q; hw = w * ramp(np.linspace(0, 1, nt), np.linspace(0, 1, len(prof)), prof); u = np.linspace(-1, 1, nu)
        G = P[:, None] + sd[:, None] * (u * hw[:, None])[..., None] + n[:, None] * (arch * (1 - u * u) * hw[:, None])[..., None]; U, VV = s.uvs(strip, nt, nu, v, s.r.random() < .5); s.add(G, s.shade(G, blend), U, VV, (ao(np.linspace(0, 1, nt))[:, None] if callable(ao) else ao), margin)
    def lock(s, path, a, b, n=4, strips=(3, 4, 5), v=(0, 1), nu=4, nt=11, spin=0., arc=80, up=None, prof=(.6, 1, .95, .7, .16), ao=1., blend=.35, margin=.2, stagger=.12, core=True):
        """a full lock: cards bent round a flat tube that tapers. a, b: half width and half depth"""
        C = smooth(path, 41); x = steps(C, nt); phi0 = s.r.uniform(0, 360) if up is None else 90
        for j in range(n):
            e = 1 - stagger * s.r.random() * (j > 0); P = np.stack([np.interp(x * e, np.linspace(0, 1, 41), C[:, k]) for k in range(3)], 1); d = unit(np.gradient(P, axis=0)); m = s.h.mass(P); sd = unit(np.cross(d, m)); nn = unit(np.cross(sd, d)); g = ramp(x, np.linspace(0, 1, len(prof)), prof); ph = np.radians(phi0 + 360 * j / n + s.r.uniform(-14, 14) + spin * x)[:, None] + np.radians(np.linspace(-arc, arc, nu)); k = s.r.uniform(.86, 1.1)
            G = P[:, None] + sd[:, None] * (np.cos(ph) * (a * g * k)[:, None])[..., None] + nn[:, None] * (np.sin(ph) * (b * g * k)[:, None])[..., None]; U, VV = s.uvs(strips[j % len(strips)], nt, nu, v, s.r.random() < .5, x); rad = unit(sd[:, None] * np.cos(ph)[..., None] / a + nn[:, None] * np.sin(ph)[..., None] / b); mm = s.h.mass(G); N = unit(rad * (1 - blend) + mm * blend); s.add(G, N, U, VV, (ao * np.clip(.72 + .28 * (N * mm).sum(-1), 0, 1)), margin)
    def out(s, name, weights=None, press=None):
        P, N, UV, T, ao, m = np.vstack(s.p), np.vstack(s.n), np.vstack(s.uv), np.vstack(s.t), np.concatenate(s.ao), np.concatenate(s.m); P = press(P) if press else P; g = m > -5; P[g] = s.h.clear(P[g], m[g]); s.P = P; K, W_ = (weights or hang)(s.h, P); return part(name, s.h, P, N, UV, T, K, W_, 'hair', ao, True, 's')
def rigid(h, P): K = np.zeros((len(P), 4), int); K[:, 0] = h.bone['H']; W_ = np.zeros((len(P), 4)); W_[:, 0] = 1; return K, W_
def hang(h, P):
    """the head carries all of it; what falls past the jaw goes over to neck and chest little by little"""
    K = np.zeros((len(P), 4), int); K[:, 0], K[:, 1], K[:, 2] = h.bone['H'], h.bone['N'], h.bone['C']; a = sm(-8.5, -16, P[:, 1]) * .42; b = sm(-12, -20, P[:, 1]) * .6; W_ = np.zeros((len(P), 4)); W_[:, 1] = a * (1 - b); W_[:, 2] = a * b; W_[:, 0] = 1 - a; return K, W_
def front(P, N, T):  # the front of every triangle looks where its normals look; empty ones go
    T = np.asarray(T).copy(); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); bad = (g * N[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]; return T[np.linalg.norm(g, axis=1) > 1e-9]
def part(name, h, P, N, UV, T, K=None, W_=None, mat='cloth', ao=None, two=False, tex='b'):
    from pack4 import Part
    T = front(P, N, T)
    if K is None: K, W_ = rigid(h, P)
    return Part(name, P + h.H, N, UV, T, K, W_, mat, ao, two=two, tex=tex)

# ---------------------------------------------------------------- SUZU · a bob that is fullest beside the mouth and turns in under the jaw, a broken fringe above the brows, short layers at the temples
def suzu_hair(h):
    T = Tress(h, 5); r = T.r; W0 = h.on(-128, 78, 1.0)  # the whorl sits off the middle, so the crown is no dome
    def crown(a, ks, lift=0.): s_, c_ = np.sin(np.radians(a)), np.cos(np.radians(a)); return [W0 + [s_ * .4, -.02, c_ * .4]] + [h.on(*mix_dir(h, W0, a, k), o + lift) for k, o in ks]
    def fall(a, end, inn, full):  # over the round of the skull, out to its fullest by the mouth, then in toward the neck, the last bit almost level
        q = crown(a, ((.18, 1.2), (.4, 1.5 + .35 * (abs(a - 180) < 70)), (.68, 1.6), (.92, 1.62 + .5 * np.exp(-((abs((a + 180) % 360 - 180) - 88) / 16.) ** 2)))); X, Z = q[-1][0], q[-1][2]; e = end + 1.7; b = abs(a - 180) > 95
        return q + [[X * (1 + .5 * full), -.6, Z * (1 + .5 * full)], [X * (1 + full * .9), e + 4.6, Z * (1 + full)], [X * (1 - inn * .24), e + 2.2, Z * (1 - inn * .1)], [X * (1 - inn * .66), e + .5, Z * (1 - inn * .6) + .35 * b], [X * (1 - inn), end, Z * (1 - inn * 1.1) + .9 * b]]
    az = [57, 67, 80, 94, 110, 127, 145, 163, 180]; end = [-11.2, -10.8, -10.3, -9.8, -9.4, -9.0, -8.8, -8.7, -8.7]; inn = [.52, .50, .45, .38, .34, .34, .34, .34, .34]; full = [.05, .06, .07, .07, .06, .05, .04, .03, .03]
    M = Sheet([fall(*q) for q in zip(az, end, inn, full)] + [fall(360 - a, *q) for a, *q in list(zip(az, end, inn, full))[-2::-1]], k=49)
    for k in range(13): T.card(M, (k + .5) / 13, .062, k % 3, v=(.0, .90), nu=4, nt=8, off=-.8, arch=.05, wob=.004, ao=lambda x: .28 + .10 * x, blend=.7, margin=.35, t=(0, .96))
    for k in range(4): T.card(M, .5 + (k - 1.5) * .085, .062, (k + 1) % 3, v=(.0, .93), nu=2, nt=8, off=-1.0, arch=.05, wob=.004, ao=lambda x: .30 + .12 * x, blend=.5, margin=.35, t=(.45, .93))  # a lining over the nape, so no scalp shows between the points
    L = Locks(M, [14, 5, 11, 4, 15, 8, 5, 13, 4, 12, 7, 15], .40, .60, (.15, 1)); ln = r.uniform(.94, 1.0, 20)
    for k, (a, w, i) in enumerate(L.places(r, 21, 1.25)): T.card(L, a, w, k % 3, v=(.0, r.uniform(.9, .985)), nu=5, nt=12, off=-.45 + r.uniform(-.05, .07), arch=.10, tilt=r.uniform(-.06, .06), wob=.004, ao=lambda x, g=r.uniform(.84, 1.06): g * (.58 + .30 * sm(0, .7, x)), blend=.5, margin=.5, t=(0, ln[i]))
    U = Locks(M, [9, 4, 12, 6, 15, 5, 13, 5, 14, 4, 11, 9], .52, .5, (.25, .95)); lu = r.uniform(.84, .99, 20)  # the upper layer: shorter locks that end in points
    for k, (a, w, i) in enumerate(U.places(r, 14, 1.0)): T.card(U, a, w, 3 + k % 3, v=(.0, r.uniform(.94, 1)), nu=4, nt=10, off=lambda x: -.10 + .16 * x ** 2, arch=.2, tilt=r.uniform(-.10, .10), wob=.006, ao=lambda x, g=r.uniform(.86, 1.): g * (.66 + .34 * sm(0, .7, x)), blend=.45, margin=.6, t=(0, lu[i]), prof=(1, 1, 1, .9, .35))
    for k in range(5): T.card(M, r.uniform(.04, .96), .018, 6, v=(0, 1), nu=2, nt=9, off=.2, wob=.03, blend=.5, margin=.6)
    # the fringe: a thin even layer that stops under the band, and over it soft clumps of unlike width and length
    def fr(x, y, o=1.): a = np.degrees(np.arctan2(x, 8.6)); return crown(a, ((.16, 1.2), (.36, 1.5), (.56, 1.7), (.74, 1.7))) + [h.at(a, y + 2.0, 1.25 * o), h.at(a, y, .45 * o)]
    xs = np.linspace(-9.2, 9.2, 13); Fq = Sheet([fr(x, 3.9 - .036 * x * x) for x in xs]); FL = Locks(Fq, [10, 17, 13, 9, 18, 11, 14, 10], .2, .4, (.3, 1))
    for k in range(10): T.card(Fq, (k + .5) / 10, .07, k % 3, v=(0, .97), nu=4, nt=9, off=-.45, arch=.05, wob=.004, ao=lambda x: .5 + .16 * x, blend=.6, margin=.22)
    for k, (a, w, i) in enumerate(FL.places(r, 11, 1.35)): T.card(FL, a, w, [1, 2, 0][k % 3], v=(0, .8), nu=4, nt=7, off=-.18 + r.uniform(-.05, .1), arch=.18, tilt=r.uniform(-.1, .1), wob=.006, ao=.88, blend=.45, margin=.35, t=(0, .84))
    for k, (x0, x1, y, w) in enumerate(((-6.6, -7.4, -.9, 1.2), (-5.3, -6.6, .7, 1.25), (-4.0, -5.3, 1.6, 1.0), (-2.8, -3.9, .9, 1.35), (-1.7, -1.9, 1.9, .8), (-.7, .3, .9, 1.3), (.5, 1.7, 1.9, .9), (1.6, 3.0, .7, 1.45), (3.1, 4.7, 1.5, 1.0), (4.4, 6.1, .6, 1.2), (5.9, 7.3, -1.1, 1.2))):
        a0, a1 = np.degrees(np.arctan2([x0, x1], 8.6)); o = .2 * (k % 2); p = [h.at(a0, 7.2, .35), h.at(a0, 6.5, 1.05 + o), h.at(a0 * .92 + a1 * .08, 5.3, 1.6 + o), h.at(a0 * .62 + a1 * .38, (5.4 + y) / 2 + .2, 1.35 + o), h.at(a1, y, .65 + o)]
        T.ribbon(p, w, k % 3, v=(.3, 1), nu=4, nt=9, arch=.26, roll=r.uniform(-.1, .1), prof=(.8, 1, 1, .95, .7, .3), ao=.92, blend=.45, margin=.3); T.ribbon([q + [r.uniform(-.3, .3), 0, .16] for q in p[:-1]] + [h.at(a1 + r.uniform(-5, 5), y + r.uniform(-.2, .9), .85)], w * .7, 3 + k % 3, v=(.35, 1), nu=3, nt=8, arch=.3, prof=(.7, 1, 1, .8, .35), blend=.45, margin=.4)
    for k in range(5): T.card(Fq, r.uniform(.05, .95), .025, 6, v=(0, 1), nu=2, nt=8, off=.12, wob=.03, blend=.5, margin=.4)
    for sg in (1, -1):  # the temples: steps from the fringe down to the jaw, each a lock behind the last, all behind the cheekbone
        for a0, o in ((50, 1.5), (57, 1.6)): T.ribbon(crown(sg * a0, ((.2, .9), (.4, 1.1), (.65, o - .25), (.86, o - .2), (1.02, o - .1))), 1.6, int(r.integers(3)), v=(0, .72), nu=4, nt=7, arch=.12, prof=(.3, .8, 1, 1, .8), ao=.82, margin=.4)
        for a0, a1, y, w, zt, n in ((48, 50, -2.8, 1.2, .1, 2), (54, 56, -6.6, 1.6, .3, 3), (58, 60, -10.4, 2.3, .9, 4), (66, 67, -12.2, 1.5, 1.4, 3)):
            q = [h.at(sg * a0, 7.0, .6), h.at(sg * a0, 5.6, 1.4), h.at(sg * a0, 3.8, 1.8)]; p1 = h.at(sg * (a0 + a1) / 2, 1.2, 1.8); X, Z = p1[0], p1[2]; m = 1.2 - y
            q += [p1, [X * .98, 1.2 - m * .36, Z * .99], [X * .93, 1.2 - m * .64, Z * .98 + zt * .4], [X * .77, 1.2 - m * .86, Z + zt * .7], [X * (.93 if m < 5 else .86 if m < 9 else .50), y, Z + zt]]; T.lock(q, w, w * .45, n, (1, 3, 0, 4), v=(0, 1), nu=4, nt=10, ao=.94, margin=.35, up=1, prof=(.35, .9, 1, 1, .85, .25))
        for a, o in ((.052, -.34), (.095, -.12)): T.card(M, a if sg > 0 else 1 - a, .05, int(r.integers(3)), v=(.0, .97), nu=4, nt=10, off=o, arch=.12, ao=.86, blend=.5, margin=.5, prof=(1, 1, 1, .9, .5))
        for a, z0, y, zt, w in ((55, .35, -7.4, .1, .75), (57, .1, -9.6, 1.5, .8)):  # thin locks that break the straight front edge
            p1 = h.at(sg * a, 2.4, 1.85); X, Z = p1[0], p1[2] + z0; T.ribbon([h.at(sg * a, 6.6, .8), h.at(sg * a, 4.6, 1.7), p1, [X * 1.03, -.8, Z - .1], [X * 1.0, -4.2, Z + .25], [X * .9, (y - 4.2) / 2 - .8, Z + .1 + zt * .3], [X * .68, y, Z + zt]], w, 4 + (a > 56), v=(.02, 1), nu=3, nt=9, arch=.1, prof=(.5, 1, 1, .9, .6, .15), ao=.9, blend=.8, margin=.4)
        for j in range(1): x = r.uniform(7.6, 8.6); T.ribbon([h.on(sg * 48, 52, .9), h.on(sg * 56, 25, 1.9), [sg * x, -3, 4.6 + r.uniform(-.5, .5)], [sg * (x - r.uniform(1.5, 2.6)), r.uniform(-12.5, -9), 5.2 + r.uniform(-.5, .5)]], .8, 6, nu=2, nt=9)
    return [T.out('hair')]
def mix_dir(h, W0, az, k):  # k of the way from the whorl down to the brow line at that side
    a0, e0, _ = h.polar(W0); d0, d1 = h.dirs(a0, e0), h.dirs(az, 8); w = np.arccos(np.clip(d0 @ d1, -1, 1)); d = (np.sin((1 - k) * w) * d0 + np.sin(k * w) * d1) / np.sin(w); return np.degrees(np.arctan2(d[0], d[2])), np.degrees(np.arcsin(d[1]))
# ---------------------------------------------------------------- hair drawn together: from the hairline all round to a tie
LINE = {  # the hairline as (degrees from the front, height): front, temple, before the ear, over it, behind it, nape
    'rin': [(0, 7.0), (18, 6.9), (34, 6.3), (46, 5.0), (56, 3.2), (68, .6), (77, .4), (84, 1.7), (95, 2.0), (103, 1.0), (109, -1.2), (117, -3.8), (135, -5.4), (160, -6.0), (180, -6.1)],
    'ganji': [(0, 7.7), (16, 7.8), (30, 7.5), (42, 6.4), (52, 4.6), (64, 1.4), (75, .2), (84, 1.9), (95, 2.1), (106, .9), (115, -1.4), (126, -3.6), (142, -4.8), (162, -5.4), (180, -5.6)]}
LINE['suzu'] = LINE['rin']; LINE['sayo'] = [(0, 6.6), (18, 6.6), (34, 6.0)] + LINE['rin'][3:]
TIE = {  # middle of the tie and the way the tail leaves it, from H; r: how thick the gathered hair is there
    'rin': (np.array([0, 3.9, -11.1]), np.array([0, .05, -1.]), 1.45), 'sayo': (np.array([0, 11.5, -8.3]), np.array([0, .62, -.78]), 1.6), 'ganji': (np.array([0, 11.5, -6.3]), np.array([0, .8, -.6]), 1.35)}
def tails():
    """id -> dict(at: rest point in game units, dir, r): where the simulated tail starts (just past the tie)"""
    return {k: dict(at=(head(k).H + TIE[k][0] + unit(TIE[k][1]) * .5).tolist(), dir=unit(TIE[k][1]).tolist(), r=TIE[k][2]) for k in ('rin', 'sayo')}
def slerp(h, p, q, k):
    a, b = unit(p - h.C), unit(q - h.C); w = np.arccos(np.clip(a @ b, -1, 1)); d = (np.sin((1 - k) * w) * a + np.sin(k * w) * b) / max(np.sin(w), 1e-6); return np.degrees(np.arctan2(d[0], d[2])), np.degrees(np.arcsin(np.clip(d[1], -1, 1)))
def hairline(h, az, line=None): l = np.array(line or LINE[h.id], float); a = abs((az + 180) % 360 - 180); return h.at(az, float(np.interp(a, l[:, 0], l[:, 1])), .02)
def ring(tie, az, k=1., d=0.): T0, D, r = tie; D = unit(D); U = unit(np.cross(D, [1., 0, 0])); U = U if U[1] > 0 else -U; a = np.radians(az); return T0 + (np.array([1., 0, 0]) * np.sin(a) + U * np.cos(a)) * r * k + D * d
def gathered(h, tie, az, lift, line=None, start=0., thin=1.):
    """guides from the hairline to the tie. lift: how far the hair stands off the skull on the way"""
    G = []
    for a in az:
        p = hairline(h, a, line); e = ring(tie, a, 1.05, -1.1); L = lift(a) if callable(lift) else lift; G.append([p] + [h.on(*slerp(h, p, e, k), o * L) for k, o in ((.08, .16), (.3, .9), (.55, 1.0), (.78, .95))] + [e, ring(tie, a, .8, -.1), ring(tie, a, .95, .7)])
    return Sheet(G)
def baby(T, h, tie, spans, n, L=(1.6, 3.2), line=None):  # fine short hairs along the hairline
    for a0, a1 in spans:
        for k in range(n):
            a = T.r.uniform(a0, a1); p = hairline(h, a, line); e = ring(tie, a); l = T.r.uniform(*L); k1 = l / 14; q = [p - unit(p - h.C) * .05, h.on(*slerp(h, p, e, k1 * .5), .28), h.on(*slerp(h, p, e, k1), .42 + T.r.uniform(0, .3)) + [T.r.normal(0, .35), T.r.normal(0, .25), 0]]; T.ribbon(q, T.r.uniform(.4, .75), 6 if k % 3 or L[1] < 2.5 else 5, v=(.0, 1), nu=2, nt=4, blend=.8, margin=.03)
def fringe_line(T, h, tie, a0, a1, n, line=None, w=.95, L=2.0, low=.75):
    """the hairline itself: rows of the very short hairs, thin at the edge, so skin shows between them and there is no step"""
    for k in range(n):
        a = a0 + (a1 - a0) * (k + T.r.uniform(.2, .8)) / n; p = hairline(h, a, line); e = ring(tie, a); f = lambda q, o: h.on(*slerp(h, p, e, q), o); b = T.r.integers(4) / 8; ll = L * T.r.uniform(.8, 1.15); T.ribbon([f(-low * T.r.uniform(.6, 1.1) / 13, .03), f(ll * .4 / 13, .10), f(ll / 13, .24)], w, 7, v=(b, b + .125), nu=3, nt=3, arch=.03, prof=(1, 1), ao=.8, blend=.9, margin=.03)
def tuft(T, h, tie, L, a, b, n, droop):  # the first hand's breadth of the tail, so the simulated tail grows out of real hair
    T0, D, r = tie; D = unit(D); q = [T0 - D * .2, T0 + D * L * .3 + [0, droop * .02, 0], T0 + D * L * .65 + [0, -droop * .3, 0], T0 + D * L + [0, -droop, 0]]; T.lock(q, a, b, n, (0, 1, 2), v=(.1, .8), nu=4, nt=7, prof=(.72, 1, 1.05, .7), ao=.9, blend=.15, margin=-9, stagger=.3); [T.ribbon(q, a * .8, k, v=(.1, .95), nu=3, nt=6, roll=k * 1.2 - .6, prof=(.7, 1, 1, .9), ao=.6, margin=-9) for k in range(2)]

# ---------------------------------------------------------------- RIN and SAYO: locks as curved clumps of several layers, and edges that fade into the skin
CLUMP = [(3, .03, .37), (3, .37, .985), (4, .02, .445), (4, .445, .985), (5, .20, .60), (5, .60, .985), (4, .27, .64), (3, .37, .66)]  # places in the strand picture (strip, from, to) with a gap on both sides, each ending in its own point
class Groom(Tress):
    """a Tress that can lay a lock: a dark filling, a round body and thinner strands across it, every one with its own width, length, wave and turn, so tips break and the shine breaks"""
    def spine(s, path, lift=.3, k=61, more=.14):
        C = smooth(path, k); g = np.linspace(0, 1, k); on = C[:, 1] > -7; C[on] = s.h.clear(C[on], np.full(on.sum(), lift)); q = np.array([.25, .5, .25])
        for _ in range(3): C[1:-1] = .25 * C[:-2] + .5 * C[1:-1] + .25 * C[2:]
        n = int(k * more); C = np.vstack([C, C[-1] + (C[-1] - C[-3]) / 2 * np.arange(1, n + 1)[:, None]]); d = unit(np.gradient(C, axis=0)); m = s.h.mass(C); m = unit(m * [1, 1, 1]); sd = unit(np.cross(d, m))
        for i in range(1, len(sd)):  # the side runs on without flips
            if sd[i] @ sd[i - 1] < 0: sd[i] = -sd[i]
        for _ in range(4): sd[1:-1] = unit(sd[:-2] + 2 * sd[1:-1] + sd[2:])
        nn = np.cross(sd, d); nn = np.where((nn * m).sum(1).mean() < 0, -nn, nn); return C, d, sd, nn, np.arange(len(C)) / (k - 1)
    def leaf(s, F, x, w, place, v=(0, 1), lat=0., lift=0., arch=.3, roll=0., nu=4, ao=1., blend=.35, margin=.12, flip=None):
        """one card along a spine: x its places on it (0 root, 1 tip), w half width, lat and lift move it across and out of the lock"""
        C, d, sd, nn, g = F; at = lambda A: np.stack([np.interp(x, g, A[:, i]) for i in range(3)], 1); c, a, b = at(C), unit(at(sd)), unit(at(nn)); n = len(x); w, lat, lift, roll = (np.broadcast_to(q, n).astype(float) for q in (w, lat, lift, roll)); co, si = np.cos(roll)[:, None], np.sin(roll)[:, None]; e, f = a * co + b * si, b * co - a * si; u = np.linspace(-1, 1, nu)
        P = (c + a * lat[:, None] + b * lift[:, None])[:, None] + e[:, None] * (w[:, None] * u)[..., None] + f[:, None] * (arch * w[:, None] * (1 - u * u))[..., None]; k, u0, u1 = place; q = (u + 1) / 2; q = 1 - q if (s.r.random() < .5 if flip is None else flip) else q; t = (x - x[0]) / (x[-1] - x[0]); m = s.h.mass(P)
        N = unit(e[:, None] * (u * min(abs(arch) * 2.2, 1.1))[None, :, None] + f[:, None]); N = np.where((N * m).sum(-1, keepdims=True) < -.35, -N, N); s.add(P, unit(N * (1 - blend) + m * blend), np.broadcast_to((k + .015 + .97 * (u0 + (u1 - u0) * q)) / 8, (n, nu)), np.broadcast_to((v[0] + (v[1] - v[0]) * t)[:, None], (n, nu)), (ao(x)[:, None] if callable(ao) else ao), margin)
    def curl(s, path, w, deep=.42, strands=3, wisp=1, root=.5, full=.38, v0=.02, ao=1., margin=.12, nt=14, lift=.3, roll=0., fan=1., fill=True, tip=.08, dense=None, end=1., dive=0.):
        """a whole lock. w: half its width where it is fullest (at `full` of its length) · root: how wide it starts · fan: how far the tips part · dive: over how much of its length the strands rise out of the hair below, so no root shows as a stub"""
        r = s.r; F = s.spine(path, lift + deep * w * .5); v0 = max(v0, .11) if dive else v0; prof = lambda x: ramp(x, [0, full * .5, full, .5 + full * .5, .88, 1, 1.12], [.02 if dive else root, .5 + root * .5, 1, .80, .40, tip, .02]); turn = lambda x, k=1.: roll * k * x; p = r.uniform(0, 6.28, 4); wave = lambda x, i=0, a=1.: a * w * .10 * np.sin(x * r.uniform(5, 8) + p[i])
        X = lambda a, b, n: a + (b - a) * np.linspace(0, 1, n) ** .92; dk = lambda x: ao * ((.85 + .15 * sm(0, .22, x)) if dive else (.62 + .38 * sm(0, .22, x)))
        if fill: x = X(.0, .84 * end, nt - 4); s.leaf(F, x, w * .92 * prof(x / end), (int(r.integers(3)), 0, 1), (v0, .93), lift=-deep * w * .5, arch=-.12, roll=turn(x), nu=3, ao=lambda x: .5 * dk(x), margin=margin)
        x = X(0, r.uniform(.95, 1.) * end, nt); s.leaf(F, x, w * prof(x / end), (int(r.integers(3)) if dense is None else dense, 0, 1), (v0, .985), lat=wave(x), lift=-.25 * (1 - sm(0, dive, x)) if dive else 0, arch=deep, roll=turn(x), nu=5, ao=lambda x: .9 * dk(x), margin=margin)
        side = r.permutation(np.linspace(-1, 1, max(strands, 1))) if strands > 1 else [r.choice([-1, 1])]
        for j in range(strands):  # each starts at one place of the lock, crosses a little and leaves it near the tip
            g = r.uniform(.30, .58) * (1.25 - .25 * j / max(strands, 1)); c0 = side[j] * .50 + r.normal(0, .12); c1 = c0 * .7 + r.normal(0, .32); e = r.uniform(.80, 1.10) * end; x = X(r.uniform(0, .02 if dive else .10), e, nt - 2); y = x / e; up_ = sm(0, dive, x) if dive else 1.; out = (np.sign(c1) * r.uniform(.15, .75) if r.random() < .8 else r.normal(0, .3)) * fan
            s.leaf(F, x, w * g * ramp(y, [0, .16, .3, .6, .88, 1], [.04 if dive else min(.6, root * 1.6), .75, 1, .95, .55, .12]), CLUMP[r.integers(len(CLUMP))], (v0 + .02, r.uniform(.93, 1)), lat=w * ((c0 + (c1 - c0) * y) * prof(x) + out * sm(.55, 1.05, y)) + wave(x, j % 4, 1.2), lift=(w * deep * (1 - .8 * min(abs(c0), 1) ** 2) + .05 + .07 * w * np.sin(x * 9 + p[j % 4])) * up_ - .25 * (1 - up_) + .10 * w * sm(.6, 1, y), arch=.35, roll=turn(x) + r.normal(0, .22) + .25 * side[j] + r.normal(0, .3) * y, nu=3, ao=dk, blend=.25, margin=margin + .04)
        for j in range(wisp):
            q = r.choice([-1, 1]); e = r.uniform(.85, 1.13) * end; x = X(r.uniform(*((.16, .4) if dive else (.05, .3))), e, 8); y = (x - x[0]) / (e - x[0]); s.leaf(F, x, w * .28 + .10, (6, .0, .62) if r.random() < .5 else (6, .5, 1.), (0, r.uniform(.85, 1)), lat=w * q * (.5 + r.uniform(.2, .9) * fan * y ** 1.5) + .25 * np.sin(y * 6 + p[j % 4]) * y, lift=.12 + .3 * w * y, arch=.1, roll=r.normal(0, .4), nu=2, ao=1., blend=.4, margin=margin + .06)
    def fade(s, tie, a0, a1, n, low=(.2, 1.2), up=(1.6, 3.0), w=(.5, .95), line=None, ao=.7, thick=.25):
        """the edge of combed hair: single fine hairs, turned round so that their thin ends lie on the skin, and they run to the tie; their far ends dive under the long hair. thick: share of small locks among them"""
        h, r = s.h, s.r
        for k in range(n):
            a = a0 + (a1 - a0) * (k + r.uniform(0, 1)) / n; p = hairline(h, a, line); e = ring(tie, a); f = lambda q, o: h.on(*slerp(h, p, e, q / 14), o); big = r.random() < thick; lo, hi = (r.uniform(-.5, .1), r.uniform(1.8, 3.)) if big else (r.uniform(*low), r.uniform(*up)); c = CLUMP[r.integers(4)] if big else (6, 0, 1); q = np.array([f(-lo, .02), f((hi - lo) * .3, .08), f(hi * .62, .20), f(hi, .12)]); q[0] += [0, r.normal(0, .2), 0]
            s.ribbon(q, r.uniform(*w) * (.6 if big else 1), c[0], v=(r.uniform(.88, .97), .42) if big else (r.uniform(.72, .9), .06), nu=2, nt=4, prof=(.6, .9, 1, .9), ao=ao, blend=.85, margin=.025); U = s.uv[-1]; U[:, 0] = (c[0] + .015 + .97 * (c[1] + (c[2] - c[1]) * ((U[:, 0] * 8 - c[0] - .02) / .96))) / 8
    def thread(s, path, w=.2, ao=1., margin=.12, nt=11, end=1.):
        """a few hairs that keep together: thinner than a lock, thicker than a hair"""
        F = s.spine(path, .25); x = np.linspace(0, end, nt); p = s.r.uniform(0, 6.28); c = CLUMP[s.r.integers(len(CLUMP))]; s.leaf(F, x, w * ramp(x / end, [0, .2, .6, 1], [.4, 1, .8, .1]), c, (.03, .97), lat=w * .6 * np.sin(x * 7 + p) * x, arch=.4, roll=s.r.normal(0, .3), nu=3, ao=ao, margin=margin); s.leaf(F, x, w * 1.6, (6, 0, .62), (.02, .97), lat=w * 1.3 * np.sin(x * 5 + p + 2) * x, lift=.05, arch=.1, nu=2, ao=ao, margin=margin)
    def stray(s, path, w=.4, v=(0, 1), nt=8, margin=.12, ao=1.): s.ribbon(path, w, 6, v=v, nu=2, nt=nt, prof=(.7, 1, 1, .8), ao=ao, margin=margin)
def tail_root(T, tie, a, n, out, drop, flat=.8):
    """the beginning of the tail: one closed round body that leaves the band, swells and falls over in a curve, with locks of different width lying round it that end in their own points further down, so the moving tail grows out of real hair. a: half its width where it is fullest, out: how far it carries, drop: how far it falls"""
    T0, D, r_ = tie; D = unit(D); X = np.array([1., 0, 0]); r = T.r; ex = lambda g: np.asarray(g, float)[..., None]
    def mid(x, e, sway): g = ex(np.maximum(x, 0) * e); return T0 - D * .25 + D * out * g * (1 - .32 * g) - np.array([0, 1., 0]) * drop * g ** 1.75 + X * sway * g ** 2
    def at(f, x, k, e, sway=0):  # f: angle round the body, x: 0 at the band to 1 at the points; the rings turn with the way the hair goes
        d = unit(mid(x + .02, e, sway) - mid(x - .02, e, sway)); U = np.cross(X, d); return mid(x, e, sway) + (X * ex(np.cos(f)) + unit(U) * ex(np.sin(f)) * flat) * ex(ramp(x, [0, .1, .25, .45, .65, .82, 1], [r_ * .74, r_ * .98, a * .5 * k, a * .74 * k, a * .97 * k, a * k, a * .84 * k]))
    def lay(f, df, k, e, c, ao, nu, sway=0):
        x = np.linspace(0, 1, 9)[:, None] ** 1.3 * np.ones(nu); u = np.linspace(-1, 1, nu)[None]; F = f + df[:, None] * u; G = at(F, x, k, e, sway); h_ = .02; N = unit(np.cross(at(F + h_, x, k, e, sway) - at(F - h_, x, k, e, sway), at(F, x + h_, k, e, sway) - at(F, x - h_ * .5, k, e, sway))); o = G - mid(x, e, sway); N = np.where((N * o).sum(-1, keepdims=True) < 0, -N, N); q = (u + 1) / 2
        T.add(G, N, np.broadcast_to((c[0] + .015 + .97 * (c[1] + (c[2] - c[1]) * q)) / 8, x.shape), .13 + .85 * x, ao * (.6 + .4 * np.minimum(1, x * 1.6)), -9)
    y = np.linspace(0, 1, 9) ** 1.3
    for j in range(4): lay(np.pi / 2 * (j + .5), np.full(9, np.pi / 4 + .06), .92, .95, (j % 3, 0, 1), .55, 4)
    for j in range(n):
        f = 2 * np.pi * (j + r.uniform(-.3, .3)) / n; w = np.pi / n * r.uniform(.8, 1.7); lay(f, w * ramp(y, [0, .5, .75, .92, 1], [1.05, 1.1, .85, .45, .1]), r.uniform(.98, 1.1), r.uniform(.8, 1.15), (int(r.integers(3)), 0, 1) if j % 3 else CLUMP[r.integers(len(CLUMP))], 1., 3, r.normal(0, .5))

def rin_hair(h):
    T = Groom(h, 21); r = T.r; tie = TIE['rin']; az = [46, 56, 66, 76, 86, 96, 107, 118, 130, 144, 160, 180, 200, 216, 230, 242, 253, 264, 274, 284, 294, 304, 314]; M = gathered(h, tie, az, lambda a: .75); F = lambda x, y, o: h.at(np.degrees(np.arctan2(x, 8.8)), y, o)
    for k in range(17): T.card(M, (k + .5) / 17, .04, k % 3, v=(0, .62), nu=4, nt=9, off=lambda x: -.32 * np.sin(np.pi * x) ** .5, arch=.04, wob=.003, ao=.42, blend=.6, margin=.1, root=.0, t=(.17, 1))
    ML = Locks(M, [5, 12, 4, 13, 7, 5, 14, 6, 11, 4, 12, 5], .1, .3, (0, .5))
    for k, (a, w, i) in enumerate(ML.places(r, 24, 1.1)): T.card(ML, a, w, [3, 0, 4, 5, 1, 3, 2, 4][k % 8], v=(.0, .66), nu=4, nt=10, off=lambda x: .05 + .1 * np.sin(np.pi * x), arch=.2, tilt=r.uniform(-.12, .12), wob=.01, ao=lambda x: .74 + .12 * sm(0, .28, x), blend=.5, margin=.16, root=.03, t=(r.uniform(.0, .06), 1))
    T.fade(tie, 100, 260, 76, low=(-.2, 1.3), up=(2.4, 4.4)); T.fade(tie, 100, 136, 16, low=(.8, 2.0), up=(.8, 1.8)); T.fade(tie, -136, -100, 16, low=(.8, 2.0), up=(.8, 1.8)); T.fade(tie, 48, 72, 10); T.fade(tie, -72, -48, 10); T.fade(tie, 96, 120, 12, low=(.1, .5), up=(1.4, 2.2)); T.fade(tie, -120, -96, 12, low=(.1, .5), up=(1.4, 2.2))
    for k in range(8): a = r.choice([-1, 1]) * r.uniform(118, 172); p = hairline(h, a); o = unit(p * [1, 0, 1]); sw = r.normal(0, .5); T.stray([p + o * .05 + [0, .8, 0], p + o * .35 + [0, -.5, 0], p + o * .55 + [sw * .5, -1.6, 0], p + o * .45 + [sw * 1.4, -r.uniform(2.4, 3.8), 0]], .38, nt=5, margin=.08)
    # the fringe leaves the cap over her left brow and is swept to her right temple: locks of very different width that fan out as they go, with daylight between them
    T.curl([F(3.4, 8.6, .4), F(2.0, 6.7, 1.5), F(-.6, 5.0, 2.0), h.at(-30, 3.7, 2.1), h.at(-46, 2.0, 1.9), h.at(-57, -.2, 1.6), h.at(-60, -2.4, 1.3)], .95, strands=4, wisp=2, root=.6)
    T.curl([F(.2, 8.6, .4), F(-2.2, 6.9, 1.4), h.at(-38, 5.4, 1.7), h.at(-52, 3.8, 1.7), h.at(-62, 1.6, 1.6), h.at(-68, -1.2, 1.7), h.at(-69, -3.4, 2.1)], 1.05, strands=3, wisp=1, root=.7)
    T.curl([F(2.6, 8.6, .4), F(1.2, 6.2, 1.5), F(-.7, 4.3, 1.8), F(-2.5, 3.1, 1.6), F(-4.0, 2.0, 1.2), F(-5.0, .9, 1.0)], .50, strands=2, wisp=1, root=.6)
    T.curl([F(3.7, 8.6, .4), F(2.9, 6.3, 1.4), F(1.6, 4.4, 1.5), F(.2, 3.0, 1.2), F(-.7, 2.1, .9)], .40, strands=2, wisp=1, root=.6, nt=11)
    T.curl([F(4.0, 8.6, .4), F(3.9, 6.4, 1.3), F(3.3, 4.6, 1.3), F(2.5, 3.4, 1.0)], .24, strands=1, wisp=1, root=.6, nt=9, fill=False)
    T.curl([F(4.3, 8.6, .4), F(5.6, 6.5, 1.4), h.at(43, 4.9, 1.8), h.at(53, 2.9, 1.8), h.at(60, .4, 1.5), h.at(62, -1.8, 1.2)], .72, strands=3, wisp=1, root=.6)
    T.curl([F(4.2, 8.6, .4), F(5.1, 6.0, 1.2), F(5.9, 4.0, 1.3), h.at(42, 2.2, 1.1)], .28, strands=1, wisp=1, root=.6, nt=9, fill=False)
    # in front of the ears: short on her right, long on her left, both with a soft wave
    T.curl([h.at(-60, 6.0, .4), h.at(-63, 3.2, 1.5), h.at(-68, .6, 1.7), [-9.1, -2.2, 2.6], [-8.9, -4.8, 2.9], [-7.9, -6.9, 4.0], [-6.7, -8.2, 5.6]], .88, strands=3, wisp=2, root=.7)
    T.curl([h.at(-70, 5.6, .3), h.at(-72, 2.6, 1.0), [-8.9, -.6, 2.0], [-9.3, -3.4, 1.7], [-8.8, -5.6, 2.2]], .42, strands=1, wisp=1, root=.7, nt=11)
    T.curl([h.at(59, 6.0, .4), h.at(63, 3.2, 1.4), h.at(68, .6, 1.6), [9.0, -2.8, 2.5], [8.8, -5.8, 2.9], [8.5, -8.6, 3.9], [7.5, -11.8, 5.6]], .72, strands=5, wisp=2, root=.7, nt=16, fan=1.7, full=.3)
    T.curl([h.at(54, 6.2, .4), h.at(58, 3.6, 1.5), h.at(64, 1.0, 1.6), [8.6, -2.0, 3.6], [8.2, -4.6, 4.2], [7.2, -7.4, 5.6]], .40, strands=2, wisp=1, root=.7, nt=13, fan=1.3)
    T.curl([h.at(69, 5.6, .3), h.at(72, 2.6, 1.0), [9.0, -.8, 1.8], [9.5, -4.0, 1.6], [8.9, -6.8, 2.4], [8.3, -8.8, 3.6]], .44, strands=1, wisp=1, root=.7, nt=11)
    T.thread([h.at(50, 6.4, .4), h.at(54, 4.0, 1.5), h.at(60, 1.2, 1.5), [8.2, -1.8, 4.4], [8.4, -4.6, 4.8], [7.3, -7.6, 6.2]], .17); T.thread([h.at(-52, 6.0, .4), h.at(-55, 3.0, 1.6), h.at(-60, .2, 1.4), [-7.9, -2.4, 4.6], [-7.6, -4.6, 5.4], [-6.6, -6.0, 6.4]], .15)
    tail_root(T, tie, 3.7, 10, 8.5, 8.5); return [T.out('hair')]

def sayo_hair(h):
    T = Groom(h, 34); r = T.r; tie = TIE['sayo']; az = [0, 14, 28, 40, 50, 60, 70, 80, 90, 102, 114, 128, 144, 162]; az = az + [180] + [360 - a for a in az[:0:-1]]; M = gathered(h, tie, az, lambda a: .8 + .35 * np.exp(-((a + 180) % 360 - 180) ** 2 / 1800)); M.closed = True
    for k in range(24): T.card(M, (k + .5) / 24, .027, k % 3, v=(0, .62), nu=4, nt=8, off=lambda x: -.35 * np.sin(np.pi * x) ** .5, arch=.04, wob=.002, ao=.42, blend=.65, margin=.1, root=.0, t=(.17, 1))
    ML = Locks(M, [12, 5, 9, 4, 13, 6, 11, 4, 12, 7, 5, 13, 4, 9, 6, 12, 5, 8], .08, .34, (0, .5))
    for k, (a, w, i) in enumerate(ML.places(r, 34, 1.1)): T.card(ML, a, w, ([3, 0, 4, 5, 1, 3, 2, 4] if .3 < a < .7 else [0, 3, 1, 0, 4, 2, 1, 5])[k % 8], v=(.0, .66), nu=4, nt=10, off=lambda x: .04 + .1 * np.sin(np.pi * x), arch=.2, tilt=r.uniform(-.12, .12), wob=.007, ao=lambda x: .68 + .18 * sm(0, .3, x), blend=.5, margin=.16, root=.03, t=(r.uniform(.0, .06), 1))
    T.fade(tie, 100, 260, 76, low=(-.2, 1.3), up=(2.4, 4.4)); T.fade(tie, -46, 46, 46, low=(-.2, .55), up=(1.4, 2.8), w=(.4, .75), thick=.10); T.fade(tie, 46, 72, 10); T.fade(tie, -72, -46, 10); T.fade(tie, 68, 102, 14, low=(-.1, .6), up=(2., 3.4)); T.fade(tie, -102, -68, 14, low=(-.1, .6), up=(2., 3.4)); T.fade(tie, 96, 120, 12, low=(.1, .5), up=(1.4, 2.2)); T.fade(tie, -120, -96, 12, low=(.1, .5), up=(1.4, 2.2))
    for k in range(8): a = r.choice([-1, 1]) * r.uniform(118, 172); p = hairline(h, a); o = unit(p * [1, 0, 1]); sw = r.normal(0, .5); T.stray([p + o * .05 + [0, .8, 0], p + o * .35 + [0, -.5, 0], p + o * .55 + [sw * .5, -1.8, 0], p + o * .45 + [sw * 1.4, -r.uniform(2.8, 4.6), 0]], .38, nt=5, margin=.08)
    # from the parting: the hair rises at its root, opens over the brow, comes in at the cheekbone, out at the jaw and in again
    for sg in (1, -1):
        d = .5 * sg; T.curl([h.at(sg * 3.2, 8.5, .1), h.at(sg * 9, 8.1, .8), h.at(sg * 18, 7.0, 1.4), h.at(sg * 29, 5.4, 1.8), h.at(sg * 41, 3.3, 1.9), h.at(sg * 54, .6, 1.6), [sg * 8.5, -2.6, 3.4], [sg * 8.8, -6.4, 2.9], [sg * 8.9, -10.0, 4.0], [sg * 7.9, -14.8 + d, 6.0]], 1.15, strands=5, wisp=2, root=.12, nt=17, full=.42, roll=-.55 * sg, dive=.14)
        T.curl([h.at(sg * 3.4, 7.9, .05), h.at(sg * 9, 6.6, .7), h.at(sg * 17, 4.9, 1.3), h.at(sg * 27, 3.1, 1.6), h.at(sg * 38, 1.2, 1.6), h.at(sg * 50, -.8, 1.4), [sg * 8.2, -3.6, 4.1], [sg * 8.3, -6.4, 4.0], [sg * 7.5, -10.4 - d, 5.2]], .70, strands=2, wisp=1, root=.15, nt=15, dive=.14)
        T.curl([h.at(sg * 7, 9.0, .2), h.at(sg * 16, 8.5, 1.0), h.at(sg * 31, 7.0, 1.6), h.at(sg * 48, 4.4, 1.8), h.at(sg * 66, 1.2, 1.4), [sg * 9.1, -2.4, 1.6], [sg * 9.3, -6.6, 1.6], [sg * 8.5, -10.6 + d, 2.8]], .70, strands=2, wisp=0, root=.15, nt=15, dive=.14)
        T.thread([h.at(sg * 4, 7.5, .3), h.at(sg * 20, 6.9, 1.4), h.at(sg * 40, 4.1, 1.7), h.at(sg * 55, .6, 1.5), [sg * 7.7, -3.0, 4.9], [sg * 8.0, -6.0, 4.6], [sg * 7.0, -9.2 + 2 * d, 5.8]], .18, nt=14)
    T.curl([h.at(3.5, 7.8, .1), h.at(6, 7.0, .9), h.at(11, 5.2, 1.6), h.at(18, 3.1, 1.9), h.at(27, .8, 1.8), h.at(38, -2.0, 1.5), h.at(48, -4.8, 1.5)], .30, strands=1, wisp=1, root=.15, nt=9, dive=.14)  # one loose lock over her left brow, on the side without the mask
    snug = sum(map(len, T.p)); tail_root(T, tie, 4.1, 14, 13.5, 14.5); H_ = T.out('hair'); H_.snug = snug; return [H_]  # snug: the hair that lies on the head; the cord of the mask goes round this and under the tail

class Combed(Locks):
    """locks that lie flat where they leave the skin and only gain their round a little further on"""
    def P(s, a, t):
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); f = s.__dict__; b = f['bulge']; f['bulge'] = 0.; p0 = Locks.P(s, a, t); f['bulge'] = b; return p0 + (Locks.P(s, a, t) - p0) * (sm(.0, .32, t) * sm(1., .8, t))[..., None]
def ganji_hair(h):
    T = Tress(h, 47); Gy = Tress(h, 48); r = T.r; tie = TIE['ganji']; edge = TOPLINE; side = lambda a: abs((a + 180) % 360 - 180)
    line = lambda a: h.at(a, float(np.interp(side(a), *np.array(edge).T)) + .22 * np.sin(np.radians(a) * 9 + 1) + .14 * np.sin(np.radians(a) * 23), .02)  # never quite even
    way = [(0, 0, 11.3), (12, 13, 11.2), (24, 34, 10.6), (36, 60, 9.5), (46, 82, 8.7), (56, 97, 8.1), (68, 109, 7.7), (82, 121, 7.4), (98, 133, 7.2), (116, 146, 7.1), (136, 158, 7.0), (158, 169, 7.0), (180, 180, 7.0)]; G = []
    for a, a2, y2 in way + [(360 - a, 360 - a2, y) for a, a2, y in way[-2:0:-1]]:  # start, then by which point it passes on the way to the knot. Low at the skin, full above the forehead, close at the sides and the back
        f = np.exp(-side(a) ** 2 / 1300.); p = line(a); e = ring(tie, a, 1.05, -1.0); w = h.at(a2, y2, .52 + .85 * f); w2 = h.on(*slerp(h, w, e, .5), .8); s_ = lambda k, o, u: h.on(*slerp(h, p, w, k), o) + [0, u * f, 0]; w = w + [0, .35 * f, 0]; G.append([p, s_(.13, .07 + .09 * f, .34), s_(.32, .16 + .22 * f, .95), s_(.6, .34 + .41 * f, 1.0), w, w2, e, ring(tie, a, .8, -.1), ring(tie, a, .95, .7)])
    M = Sheet(G, k=49); M.closed = True
    for k in range(22): T.card(M, (k + .5) / 22, .036, k % 3, v=(.02, .62), nu=4, nt=9, off=lambda x: -.30 * np.sin(np.pi * x) ** .5, arch=.02, wob=.003, ao=.42, blend=.6, margin=.05, root=.0, t=(.03 + .05 * (abs((k + .5) / 22 - .5) > .36), 1))
    ML = Combed(M, [13, 4, 9, 16, 5, 11, 4, 14, 7, 12, 4, 10, 15, 5, 8, 4, 13], .16, .5, (.03, .5))
    for k, (a, w, i) in enumerate(ML.places(r, 32, 1.3)): T.card(ML, a, w, [3, 0, 4, 1, 3, 2][k % 6], v=(.03, .66), nu=5 if w > .022 else 4, nt=10, off=lambda x: .01 + .10 * np.sin(np.pi * x), arch=.09, tilt=r.uniform(-.06, .06), wob=.006, ao=lambda x: .60 + .30 * sm(.05, .35, x), blend=.6, margin=.34, root=.03, t=(r.uniform(.0, .045) + .035 * (abs(a - .5) > .37), 1))
    def root(Q, a, L, w, strip, low=.25, lift=.3, v=(.0, .8), nt=5):  # hair that comes out of the skin a little before the line and joins the sweep
        x = (a % 360) / 360; n = 6; t = np.linspace(0, L / 26, n); P = M.P(np.full(n, x), t); d = unit(P[1] - P[0]); P0 = P[0] - d * low; Q.ribbon([P0 - unit(P0 - h.C) * .03, P[1] + unit(P[1] - h.C) * lift * .5, *(P[2:] + unit(P[2:] - h.C) * lift)], w, strip, v=v, nu=3 if strip in (3, 4, 5) else 2, nt=nt, arch=.1, prof=(.5, 1, 1, .8), ao=.66, blend=.75, margin=.02)
    for k in range(40): a = -47 + 94 * (k + r.uniform(0, 1)) / 40; root(T, a, r.uniform(3.4, 6.5), r.uniform(.45, .85), [5, 6, 4, 5][k % 4], r.uniform(-.7, .45), r.uniform(.05, .24))
    for k in range(12): d = r.uniform(50, 82); root(Gy, d if k % 2 else -d, r.uniform(6, 11), r.uniform(.28, .45), 6, r.uniform(-.2, .15), r.uniform(.2, .3), v=(0, .9), nt=6)
    grey = greys(h, r, M)
    for k in range(12):  # the first short hairs on the skin
        a = -46 + 92 * (k + r.uniform(.1, .9)) / 12; P = M.P(np.full(3, a % 360 / 360), np.array([0, .03, .07])); d = unit(P[1] - P[0] + [r.normal(0, .3), 0, 0]); b = r.integers(4) / 8; P[0] += d * r.uniform(-.25, .5); T.ribbon([P[0], P[0] + d * .7 + unit(P[0] - h.C) * .04, P[0] + d * 1.4 + unit(P[0] - h.C) * .12], .8, 7, v=(b, b + .125), nu=3, nt=3, arch=.03, prof=(1, 1), ao=.8, blend=.9, margin=.02)
    for k in range(6): T.card(M, r.uniform(-.1, .1) % 1, .012, 6, v=(0, 1), nu=2, nt=8, off=.26, wob=.02, blend=.6, margin=.3, t=(.08, .8))
    # the knot: the tail wound once and a half round itself, its end let out at the back
    T0, D, rr = tie; D = unit(D); X = np.array([1., 0, 0]); U = np.cross(D, X); c0 = T0 + D * .75
    core = Sheet([[c0 + D * 1.3 + (X * np.cos(q) * np.cos(l) * 1.7 + U * np.sin(q) * np.cos(l) * 1.7 + D * np.sin(l) * 1.5) for l in np.radians([-80, -40, 0, 40, 84])] for q in np.linspace(0, 2 * np.pi, 9)[:-1]], closed=True)
    for j in range(5): T.card(core, (j + .5) / 5, .13, j % 3, v=(.1, .7), nu=4, nt=5, ao=.35, blend=0., margin=-9)
    def coil(t0, t1, r0, r1, h0, h1, n): t = np.linspace(0, 1, n); q = np.radians(t0 + (t1 - t0) * t); R = r0 + (r1 - r0) * t; return c0 + (X * np.cos(q)[:, None] + U * np.sin(q)[:, None]) * R[:, None] + D * (h0 + (h1 - h0) * t)[:, None]
    def rope(path, a, b, n, nt, v, prof, strips, ao=1.):  # a twisted strand of hair: cards round a tube whose turn goes with it
        C = smooth(path, 41); x = np.linspace(0, 1, nt)
        for j in range(n):
            P = np.stack([np.interp(x, np.linspace(0, 1, 41), C[:, k]) for k in range(3)], 1); d = unit(np.gradient(P, axis=0)); nn = unit(P - c0 - D * ((P - c0) @ D)[:, None] + 1e-6); nn = unit(nn - d * (nn * d).sum(1, keepdims=True)); sd = np.cross(d, nn); g = ramp(x, np.linspace(0, 1, len(prof)), prof); ph = (2 * np.pi * j / n + 1.5 * x + r.uniform(-.15, .15))[:, None] + np.radians(np.linspace(-72, 72, 4)); k = r.uniform(.92, 1.08); rad = nn[:, None] * np.cos(ph)[..., None] * b + sd[:, None] * np.sin(ph)[..., None] * a; Gd = P[:, None] + rad * (g * k)[:, None, None]; N = unit(nn[:, None] * np.cos(ph)[..., None] / b + sd[:, None] * np.sin(ph)[..., None] / a); Uu, VV = T.uvs(strips[j % len(strips)], nt, 4, v, r.random() < .5); out = (N * unit(P - c0 - D * 1.2)[:, None]).sum(-1); T.add(Gd, N, Uu, VV, ao * np.clip(.70 + .34 * out, .3, 1), -9)
    rope(coil(-120, 285, 1.8, 1.5, .5, 1.45, 14), 1.05, .95, 5, 15, (.05, .75), (.8, 1, 1, .85), (0, 3, 1, 4, 2)); rope(coil(170, 470, 1.35, .75, 1.75, 2.65, 11), .95, .85, 5, 11, (.05, .8), (.8, 1, .95, .7), (1, 4, 0, 3, 2))
    q = coil(455, 560, .8, 1.5, 2.6, 2.3, 4); T.lock([*q, q[-1] - U * .9 + D * .5 + X * .4, q[-1] - U * 1.7 + D * .2 + X * .9], .75, .5, 3, (3, 5, 4), v=(.3, 1), nu=3, nt=7, prof=(.7, 1, 1, .7, .3), margin=-9, blend=.1)
    for j in range(5): a = r.uniform(0, 360); T.ribbon([*coil(a, a + 90, 2.3, 2.6, r.uniform(.4, 1.6), r.uniform(1.6, 2.6), 3), coil(a + 130, a + 131, 3.1 + r.uniform(0, .5), 3.2, 2.5 + r.uniform(0, .9), 2.6, 2)[0]], .4, 6, nu=2, nt=6, margin=-9)
    # one row of short hairs lies over the step between the long hair and the cut sides; everything below it is painted on the skin by scalp()
    for sg in (1, -1):
        for q, (dy, L, w, n) in enumerate(((.25, 1.9, 1.05, 16), (-.75, 1.7, 1.05, 15))):
            for j in range(n):
                a = sg * (50 + 3 * q + (131 - 3 * q) * (j + r.uniform(.2, .8)) / n); y = float(np.interp(abs(a), *np.array(edge).T)) + dy + r.uniform(-.25, .25); v0 = r.integers(4) / 8; T.ribbon([h.at(a, y - L * .5, .03), h.at(a + sg * 2, y, .07), h.at(a + sg * 5, y + L * .5, .12)], w, 7, v=(v0, v0 + .125), nu=3, nt=3, arch=.02, prof=(1, 1), ao=.30, blend=.95, margin=.03)
    return [T.out('hair'), Gy.out('hairGrey')] + grey
def greys(h, r, M):
    """GANJI: single grey hairs at the temples. The renderer gives all cards one colour, so these are real threads that borrow a grey spot (faces.GREY) from the picture of his head (tex 'h', mat 'skin')"""
    try: from faces import GREY as uv
    except Exception as e: print('hair: no grey hairs:', repr(e)); return []
    P, N, T, c = [], [], [], 0
    for k in range(16):
        sg = 1 if k % 2 else -1; a = 47 + 36 * r.uniform() ** 1.3; n = 8; x = np.full(n, (sg * a) % 360 / 360) + np.linspace(0, r.normal(0, .004), n); t = np.linspace(q0 := r.uniform(.0, .12), q0 + r.uniform(.16, .5), n); C = M.P(x, t); m = unit(C - np.array([0, 1.5, 0])); C = C + m * (.27 + .16 * np.sin(np.linspace(0, 3.1, n)) * r.uniform(.2, .7))[:, None]; d = unit(np.gradient(C, axis=0)); sd = unit(np.cross(d, m)); w = r.uniform(.011, .019) * ramp(np.linspace(0, 1, n), [0, .15, .7, 1], [.4, 1, 1, .15])[:, None]
        P += [np.stack([C - sd * w, C + sd * w], 1).reshape(-1, 3)]; N += [np.repeat(m, 2, 0)]; i = np.arange(n - 1) * 2 + c; T += [np.stack([i, i + 1, i + 2], 1), np.stack([i + 1, i + 3, i + 2], 1)]; c += 2 * n
    P, N, T = np.vstack(P), np.vstack(N), np.vstack(T); return [part('greys', h, P, N, np.broadcast_to(np.array(uv), (len(P), 2)), T, mat='skin', ao=np.full(len(P), .55), two=True, tex='h')]
# GANJI: where the long hair of the top begins (degrees from the front, height), and the outline of all his hair, the cut sides too
TOPLINE = [(0, 7.3), (13, 7.6), (26, 8.2), (36, 7.8), (47, 6.8), (60, 6.35), (84, 5.95), (110, 5.6), (140, 5.2), (180, 4.9)]
SHORN = [(0, 7.3), (13, 7.6), (26, 8.2), (35, 7.8), (46, 6.2), (53, 4.3), (57, 2.2), (59, -.4), (61, -3.0), (74, -3.2), (77, -.6), (80, 1.5), (86, 2.1), (95, 2.1), (105, .9), (113, -1.4), (122, -3.7), (138, -5.0), (160, -5.9), (180, -6.1)]
def fade(h, Q):
    """GANJI's cut sides, 0..1 at points from H: thin at the outline, thicker with height up to where the long hair starts. Its edge is found in the plane of angle and height, so it is as soft in front of the ear as over it"""
    a, _, _ = h.polar(Q); a = abs(a); y = Q[:, 1]; k = .125; X = np.stack([a * k, y], 1); l = np.array(SHORN, float) * [k, 1]; s = np.full(len(Q), 9.)
    for p, q in zip(l, l[1:]): d = q - p; t = np.clip(((X - p) @ d) / (d @ d), 0, 1); s = np.minimum(s, np.linalg.norm(X - p - t[:, None] * d, axis=1))
    s = np.where(y > np.interp(a, np.array(SHORN)[:, 0], np.array(SHORN)[:, 1]), s, -s); s = s + .16 * np.sin(Q[:, 0] * 5 + Q[:, 2] * 7) + .10 * np.sin(Q[:, 0] * 17 + Q[:, 2] * 13 + Q[:, 1] * 5); top = np.interp(a, *np.array(TOPLINE).T); lo = np.interp(a, [50, 75, 90, 110, 140, 180], [-3.4, -3.2, .6, -.6, -4.8, -6.2])
    up = np.clip((y - lo) / (top - 1.5 - lo), 0, 1); dens = np.where(a > 40, .08 + .92 * up ** 1.3, 1.); front_ = sm(-.8, .6, s); return front_ * np.where(a > 40, dens, .55 + .45 * sm(.2, 1.4, s))

def settle(id, parts, P, N, gap=.35, below=-6.5):
    """for the lead: lifts hair that would lie inside a costume (P, N: its points and normals in game units) to its outside. Changes the parts in place"""
    from scipy.spatial import cKDTree
    kd = cKDTree(P); top = head(id).H[1] + below
    for q in parts:
        if q.tex != 's' or not len(q.P): continue
        i = np.where(q.P[:, 1] < top)[0]
        for _ in range(3 if len(i) else 0): d, j = kd.query(q.P[i], k=3); n = unit(N[j].sum(1)); s = ((q.P[i] - P[j].mean(1)) * n).sum(1); g = (s < gap) & (d[:, 0] < 3.5); q.P[i[g]] += n[g] * (gap - s[g])[:, None]
    return parts
def scalp(id, P):
    """0..1 for points (game units) of the resting head: how much of the skin there wants the dark of the hair painted under it"""
    h = head(id); Q = np.asarray(P, float) - h.H; a, _, _ = h.polar(Q); a = abs(a); l = np.array(LINE[id], float); y = np.interp(a, l[:, 0], l[:, 1]); d = sm(-.15, .9, Q[:, 1] - y) * (Q[:, 1] > -7)
    near = np.linalg.norm(Q - h.C, axis=1) - h.R.ev(np.radians(h.polar(Q)[1]), np.radians(h.polar(Q)[0])); d = d * (1 - sm(.45, .9, near))  # the ears stay skin
    if id == 'ganji': d = fade(h, Q) * (Q[:, 1] > -8) * (1 - sm(.45, .9, near))
    return d
STYLE = dict(rin=rin_hair, ganji=ganji_hair, suzu=suzu_hair, sayo=sayo_hair)

# ---------------------------------------------------------------- headwear: surfaces built from patches, each with its own square of uv and its own paint
def outward(out, G, mid, t):  # what counts as outside for the triangles of a patch
    k = out[0]; q = lambda i: np.asarray(out[i], float)
    if k == 'from': return mid - q(1)
    if k == 'to': return q(1) - mid
    if k == 'dir': return np.broadcast_to(q(1), mid.shape)
    if k == 'axisy': return mid * [1, 0, 1]
    if k == 'path': return mid - np.repeat(G.mean(1), G.shape[1], 0)[t].mean(1)
    if k == 'line': d = unit(q(2) - q(1)); v = mid - q(1); return v - (v @ d)[:, None] * d
    if k == 'ring': v = mid - q(1); w = v - (v @ q(2))[:, None] * q(2); return v - unit(w) * out[3]
class Wear:
    """one part: patches (rows, columns, 3) from H. The paint of a texel is found by where it lies on the part, so any unwrapping will do"""
    def __init__(s, name, mat, two=False, weights=None): s.name, s.mat, s.two, s.weights, s.L = name, mat, two, weights, []
    def add(s, G, paint, ao=1., out=None):
        """out: see outward()"""
        s.L.append((np.asarray(G, float), paint, ao, out)); return s
    def part(s, h):
        P, N, UV, T, A = [], [], [], [], []; c = 0; k = int(np.ceil(np.sqrt(len(s.L)))); s.tri = []
        for i, (G, f, ao, out) in enumerate(s.L):
            nv, nu = G.shape[:2]; ix = np.arange(nv * nu).reshape(nv, nu); a, b, d, e = ix[:-1, :-1].ravel(), ix[:-1, 1:].ravel(), ix[1:, :-1].ravel(), ix[1:, 1:].ravel(); t = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)]); p = G.reshape(-1, 3); g = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); mid = p[t].mean(1); w = (g * outward(out, G, mid, t)).sum() if out else 1
            if w < 0: t = t[:, ::-1]; g = -g
            n = np.zeros_like(p); [np.add.at(n, t[:, q], g) for q in range(3)]
            for A_, B_ in ((ix[:, 0], ix[:, -1]), (ix[0], ix[-1])):  # rings close without a seam in the light
                if np.abs(p[A_] - p[B_]).max() < 1e-6: m = n[A_] + n[B_]; n[A_] = n[B_] = m
            for r_ in (ix[0], ix[-1]):
                if np.ptp(p[r_], axis=0).max() < 1e-6: n[r_] = n[r_].sum(0)
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); UV.append(np.stack([(i % k + .02 + .96 * u.ravel()) / k, (i // k + .02 + .96 * v.ravel()) / k], 1)); P.append(p); N.append(unit(n)); T.append(t + c); A.append(np.broadcast_to(ao if np.ndim(ao) < 2 else ao, (nv, nu)).ravel()); c += len(p)
        P, N, UV, T, A = np.vstack(P), np.vstack(N), np.vstack(UV), np.vstack(T), np.concatenate(A); z = np.linalg.norm(N, axis=1) < .5
        for i in np.where(z)[0]: d = np.linalg.norm(P - P[i], axis=1) + 1e3 * z; N[i] = N[d.argmin()]  # points where a patch has no width
        K, W_ = (s.weights or rigid)(h, P); l = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); T = T[l > 1e-7]; s.k, s.P, s.N, s.UV, s.T, s.H = k, P + h.H, N, UV, T, h.H; q = part(s.name, h, P, N, UV, T, K, W_, s.mat, A, s.two); s.T = q.T; return q
    def texels(s, P, N=None, UV=None):
        """points on this part (game units) -> dict(color sRGB, rough, metal, height in game units, glow)"""
        import bpy  # brings mathutils with it
        from mathutils.bvhtree import BVHTree
        if not hasattr(s, 'tree'): s.tree = BVHTree.FromPolygons(s.P.tolist(), s.T.tolist())
        P = np.asarray(P, float); n = len(P); uv = np.zeros((n, 2)); tn = np.zeros((n, 3))
        for i, p in enumerate(P.tolist()):
            loc, nr, j, d = s.tree.find_nearest(p)
            if N is not None and nr.dot(N[i]) < -.2:  # thin things: take the side that looks the same way
                for l2, n2, j2, d2 in s.tree.find_nearest_range(p, d + .35):
                    if n2.dot(N[i]) > 0 and d2 < d + .3: loc, nr, j = l2, n2, j2; break
            a, b, c = s.P[s.T[j]]; v0, v1, v2 = b - a, c - a, np.array(loc) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; de = d00 * d11 - d01 * d01 or 1e-12; y, z = (d11 * d20 - d01 * d21) / de, (d00 * d21 - d01 * d20) / de; q = s.UV[s.T[j]]; uv[i] = q[0] * (1 - y - z) + q[1] * y + q[2] * z
        x = uv * s.k; i = np.clip(np.floor(x).astype(int), 0, s.k - 1); f = np.clip((x - i - .02) / .96, 0, 1); w = i[:, 1] * s.k + i[:, 0]; o = dict(color=np.full((n, 3), .5), rough=np.full(n, .5), metal=np.zeros(n), height=np.zeros(n), glow=np.zeros(n))
        for q in np.unique(w):
            m = w == q; d = s.L[min(q, len(s.L) - 1)][1](f[m, 0], f[m, 1], P[m] - s.H)
            for k_, v in d.items(): o[k_][m] = v
        return o
hexc = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def lay(base, *layers):  # layers: (cover 0..1, colour)
    c = np.broadcast_to(base, (len(layers[0][0]), 3)).copy() if layers else base
    for m, q in layers: c = c + (np.asarray(q) - c) * np.asarray(m)[:, None]
    return c
grain = lambda P, f, seed=0: np.sin(P[:, 0] * f * 1.7 + 1.3 * seed + 2 * np.sin(P[:, 1] * f * .9 + seed)) * np.sin(P[:, 1] * f * 1.3 + 2.1 * seed + 1.7 * np.sin(P[:, 2] * f * 1.1)) * np.sin(P[:, 2] * f * 1.5 + .7 * seed)
def flat_paint(col, rough=.5, metal=0., glow=0., wear=.03): c = hexc(col); return lambda a, b, P: dict(color=np.clip(c + (wear * grain(P, 1.1))[:, None], 0, 1), rough=rough + .05 * grain(P, 2.3, 1), metal=metal, glow=glow)
line_ = lambda x, c, w, s=.35: 1 - sm(w * (1 - s), w * (1 + s), abs(x - c))
def tube(path, r, m=8, closed=False, up=(0, 1, 0), k=None, flat=1.):
    """rows along the path, columns round it. r: number or one for each row"""
    P = np.asarray(path, float) if k is None else smooth(path, k); d = np.gradient(P, axis=0)
    if closed: d[0] = d[-1] = P[1] - P[-2]
    d = unit(d); u = np.broadcast_to(np.asarray(up, float), P.shape); x = unit(np.cross(d, u)); y = unit(np.cross(x, d)); a = np.linspace(0, 2 * np.pi, m + 1); r = np.broadcast_to(r, len(P))[:, None, None]; return P[:, None] + (x[:, None] * np.cos(a)[None, :, None] + y[:, None] * np.sin(a)[None, :, None] * flat) * r
def lathe(c, axis, prof, m=24, up=(0, 1, 0), sq=None):
    """prof: [(radius, along the axis)] turned round an axis; sq: exponent > 2 squares it off"""
    A = unit(np.asarray(axis, float)); X = unit(np.cross(up, A)); Y = np.cross(A, X); a = np.linspace(0, 2 * np.pi, m + 1); co, si = np.cos(a), np.sin(a); k = 1 if sq is None else 1 / (abs(co) ** sq + abs(si) ** sq) ** (1 / sq); return np.array([c + A * z + r * ((co * k)[:, None] * X + (si * k)[:, None] * Y) for r, z in prof])
def hairreach(h, hair, plane, half=.9, step=6.):
    """how far the hair stands out along a band round the head: plane(az) = height. → function az -> distance from the upright axis"""
    P = np.vstack([p.P[:getattr(p, 'snug', None)] for p in hair]) - h.H; az = np.degrees(np.arctan2(P[:, 0], P[:, 2])); y = plane(az); on = abs(P[:, 1] - y) < half + .7; r = np.hypot(P[:, 0], P[:, 2]); A = np.arange(-180, 180, step); R = []
    for a in A:
        d = abs((az - a + 180) % 360 - 180); m = on & (d < step); s_ = h.at(a, float(plane(np.array([a]))[0]), .5); b = np.hypot(s_[0], s_[2]); R.append(max(b, np.percentile(r[m], 90)) if m.any() else b)
    R = np.array(R); p = np.concatenate([R[-3:], R, R[:3]]); p = np.array([p[i:i + 3].max() for i in range(len(p) - 2)]); p = np.convolve(p, np.array([.2, .6, .2]), 'valid'); X = np.concatenate([A[-1:] - 360, A, A[:1] + 360]); return lambda a: np.interp((np.asarray(a) + 180) % 360 - 180, X, p)

# ---------------------------------------------------------------- RIN · courier cap, worn a little up at the front, the tail through the gap at the back
INK, INK2, LIME, ORANGE, BONE = '#24232f', '#33324a', '#c9e03a', '#f0802f', '#e9e6e2'
def rin_gear(h, hair):
    w = float(h.on(90, 14)[0]); f, b = float(h.on(0, 25)[2]), -float(h.on(180, 14)[2]); top = float(h.on(0, 90)[1]); C0 = np.array([0, 2.6, (f - b) / 2 - .15]); ax, az_, ay = w + 1.25, (f + b) / 2 + 1.45, top + .8 - 2.6; ex = 2.45
    rim = lambda a: ramp(np.sqrt(((a + 180) % 360 - 180) ** 2 + 260), [0, 40, 75, 110, 150, 180], [7.0, 6.2, 4.3, 3.0, 2.1, 2.0])
    notch = lambda a: 4.6 * np.sqrt(np.clip(1 - (np.abs((a + 360) % 360 - 180) / 26.) ** 2.4, 0, 1))
    def P(a, t, off=0., y0=None):  # a degrees round, t 0 rim .. 1 button
        a = np.asarray(a, float); r = np.radians(a); d0 = (rim(a) if y0 is None else y0) - C0[1]; e0 = np.arcsin(np.clip(d0 / ay, -1, .98)); e = e0 + (np.pi / 2 - e0) * t; ce, se = np.maximum(np.cos(e), 0) ** (2 / ex * .93), np.sin(e); q = (np.abs(np.sin(r)) ** 2.3 + np.abs(np.cos(r)) ** 2.3) ** (-1 / 2.3); up = np.clip(t, 0, 1); front = 1 + .055 * np.clip(np.cos(r), 0, 1) * np.sin(np.pi * up ** .8); return C0 + np.stack(np.broadcast_arrays(np.sin(r) * q * ce * (ax + off) * front, se * (ay + off), np.cos(r) * q * ce * (az_ + off) * front + 1.15 * up ** 1.5), -1)
    A = np.concatenate([np.linspace(-154, 154, 33), [160, 166, 172, 180, 188, 194, 200, 206]]); A = np.concatenate([A[-1:] - 360, A]); tt = np.array([0, .045, .13, .25, .39, .54, .69, .84, .94, 1.])
    def row(t, off=0.): y = rim(A) + notch(A); return P(A, t, off, y)
    shell = np.stack([row(t) for t in tt]); W_ = Wear('cap', 'cloth')
    def cap_paint(a, b, Q):
        g = np.degrees(np.arctan2(Q[:, 0] - C0[0], Q[:, 2] - C0[2])); y = Q[:, 1]; seams = np.zeros(len(Q)); st = np.zeros(len(Q)); rr = np.hypot(Q[:, 0], Q[:, 2] - C0[2])
        for c in (-28, 28, -92, 92, 180, -180): x = np.radians(g - c) * np.maximum(rr, .5); seams = np.maximum(seams, line_(x, 0, .07)); [st.__setitem__(slice(None), np.maximum(st, line_(x, o, .045) * (np.sin(y * 13 + rr * 9) > -.2))) for o in (-.3, .3)]
        r0 = rim(g) + notch(g); band = line_(y, r0 + .95, .05); st = np.maximum(st, band * (np.sin(g * 1.3 * 2.2) > -.2)); fr = sm(29, 27.5, abs(g)); yy = y - rim(g); s1 = sm(1.42, 1.62, yy) * sm(2.22, 2.02, yy) * sm(31, 32, abs(g)) * sm(141, 139, abs(g)); s2 = sm(2.38, 2.54, yy) * sm(2.78, 2.62, yy) * sm(31, 32, abs(g)) * sm(141, 139, abs(g)); eye = np.zeros(len(Q)); hole = np.zeros(len(Q))
        for c in (-60, 60, 124, -124): e = np.hypot(np.radians(g - c) * rr, y - 9.2); eye = np.maximum(eye, sm(.44, .38, e)); hole = np.maximum(hole, sm(.2, .15, e))
        weave = np.sin(Q[:, 1] * 52) * np.sin(g * np.maximum(rr, 1) * .9); col = lay(hexc(INK), (fr, hexc(INK2)), (s1, hexc(LIME)), (s2 * .9, hexc(BONE)), (eye, hexc('#8a8c96')), (hole, hexc('#0a0a0e')), (st * .55, hexc('#77789a')), (seams * .55, hexc('#0d0d14'))); col = col * (1 + .05 * weave + .04 * grain(Q, .8))[:, None]
        return dict(color=np.clip(col, 0, 1), rough=.78 - .25 * s1 - .2 * s2 - .35 * eye, metal=eye * (1 - hole) * .9, height=.004 * weave - .07 * seams + .035 * st + .02 * (s1 + s2) + .05 * eye - .1 * hole, glow=0.)
    W_.add(shell, cap_paint, out=('from', C0)); hem = np.stack([row(0), row(0, -.42) + [0, .02, 0], row(.12, -.5), row(.3, -.5)]); W_.add(hem, flat_paint('#17161f', .85), ao=np.array([.8, .55, .35, .2])[:, None] * np.ones(len(A)), out=('to', C0 + [0, 3, 0]))
    # the strap across the gap
    S_ = np.linspace(149, 211, 13); lo, hi = 1.95, 3.0; yy = lambda y, o: P(S_, 0., o, y); strap = np.stack([yy(lo, -.25), yy(lo, .06), yy(lo + .1, .12), yy(hi - .1, .12), yy(hi, .06), yy(hi, -.25)]); W_.add(strap, lambda a, b, Q: dict(color=lay(hexc('#2c2b38'), (line_(b, .5, .06) * 1., hexc(LIME))), rough=.7, metal=0., height=.02 * np.sin(Q[:, 0] * 30), glow=0.), out=('from', C0))
    but = P(0, 1.); W_.add(lathe(but + [0, -.05, 0], (0, 1, 0), [(.0, .24), (.3, .22), (.5, .12), (.55, -.05)], 10, up=(0, 0, 1)), flat_paint(LIME, .6), out=('from', but - [0, 2, 0]))
    # the brim: grows from the front of the rim, curved across, thin, a lime edge
    B_ = Wear('brim', 'cloth'); U = np.linspace(-1, 1, 35); U = np.sign(U) * (1 - (1 - np.abs(U)) ** 1.3); V_ = np.array([0, .1, .3, .55, .8, .95, 1.]); span = 66.
    root = P(U * span, 0., .02); L = 7.3 * np.clip(1 - np.abs(U) ** 3.2, 0, 1) ** .6
    def brim(off, k=1.): z = V_[:, None] * L[None] * k; x = root[None, :, 0] * (1 + .03 * V_[:, None] * (1 - np.abs(U) ** 4)); y = root[None, :, 1] * (1 - .0 * V_[:, None]) - .05 * z - .020 * z * z + .30 * V_[:, None] * (1 - U ** 2) + off - .75 * V_[:, None] * U ** 2 * (1 - np.abs(U) ** 3) ; return np.stack([x, y, root[None, :, 2] + z - .1], -1)
    top_, bot = brim(.0), brim(-.27)
    def bp(under):
        def f(a, b, Q):
            u = a * 2 - 1; q = np.zeros(len(a)); d = b * 7.3 * np.clip(1 - abs(u) ** 3.2, 0, 1) ** .6; e = (1 - b) * 7.3 * np.clip(1 - abs(u) ** 3.2, .02, 1) ** .6
            for k in range(1, 6): q = np.maximum(q, line_(e, k * .62, .05))
            w_ = np.sin(Q[:, 0] * 34) * np.sin(Q[:, 2] * 34); return dict(color=np.clip(lay(hexc(LIME) * .92 if under else hexc(INK), (q * .5, hexc('#0f0f16') if not under else hexc('#7f9024'))) * (1 + .05 * w_)[:, None], 0, 1), rough=.76, metal=0., height=-.03 * q + .01 * w_, glow=0.)
        return f
    B_.add(top_, bp(False), out=('dir', [0, 1, 0])); B_.add(bot, bp(True), ao=.7, out=('dir', [0, -1, 0])); edge = np.stack([top_[-1], top_[-1] * [1.004, 1, 1] + [0, -.07, .07], bot[-1] * [1.004, 1, 1] + [0, .07, .07], bot[-1]]); B_.add(edge, flat_paint(LIME, .5), out=('from', np.array([0, 5, 6.])))
    # a small plate: two chevrons, our own mark
    M = Wear('badge', 'metal'); c = P(0, .30, .12); n = unit(P(0, .30, 1.) - P(0, .30, 0.)); X = np.array([1., 0, 0]); Y = np.cross(n, X); hexa = lambda r, z: np.array([c + n * (z - .05 * 0) + (X * np.sin(t) * 1.25 + Y * np.cos(t)) * r for t in np.radians(np.arange(0, 361, 60) + 30)])
    def mark(a, b, Q): p = (Q - c); x, y = p @ X, p @ Y; k = np.maximum(line_(y + abs(x) * .62, .28, .1), line_(y + abs(x) * .62, -.18, .1)) * (abs(x) < .62); return dict(color=lay(hexc('#b9bcc8'), (k, hexc('#1d1c28'))), rough=.28 + .3 * k, metal=1. - .7 * k, height=-.05 * k, glow=0.)
    M.add(np.stack([hexa(1e-4, .22), hexa(.84, .22)]), mark, out=('dir', n)); M.add(np.stack([hexa(.84, .22), hexa(.96, .13)]), flat_paint('#d8dae2', .2, 1.), out=('from', c)); M.add(np.stack([hexa(.96, .13), hexa(.96, -.25)]), flat_paint('#8c8f9c', .35, 1.), out=('from', c))
    from scipy.spatial import cKDTree
    aa, tq = np.meshgrid(np.arange(-180, 180, 4.), np.linspace(0, 1, 26)); cs = P(aa.ravel(), tq.ravel()); e = 1e-2; cn = unit(np.cross(P(aa.ravel() + e, tq.ravel()) - cs, P(aa.ravel(), np.minimum(tq.ravel() + e, 1)) - cs) + 1e-9); cn = np.where(((cs - C0) * cn).sum(1, keepdims=True) < 0, -cn, cn); kd = cKDTree(cs)
    def press(Q):  # nothing comes through the cap
        _, i = kd.query(Q); g = np.degrees(np.arctan2(Q[:, 0] - C0[0], Q[:, 2] - C0[2])); d = ((Q - cs[i]) * cn[i]).sum(1); lim = -.26 + 1.1 * np.clip(rim(g) + notch(g) - np.where(notch(g) > 0, 0, .55) - Q[:, 1], 0, 9); m = d > lim; Q = Q.copy(); Q[m] -= cn[i][m] * (d - lim)[m][:, None]; return Q
    W_.press = press; return [W_, B_, M, tie_ring(h, 'rin', LIME, ORANGE)]
def tie_ring(h, id, col, col2, r=.42, n=2):  # the band round the gathered hair
    T0, D, rr = TIE[id]; D = unit(D); W_ = Wear('tie', 'cloth')
    for j in range(n):
        c = T0 + D * (.1 + (j - (n - 1) / 2) * r * 1.5); pr = [(rr * .98 + r * np.cos(t), r * np.sin(t)) for t in np.linspace(-2.4, 2.4, 7)]; W_.add(lathe(c, D, pr, 16, up=(1, 0, 0)), (lambda q: (lambda a, b, Q: dict(color=np.clip(hexc(q)[None] * (.9 + .1 * np.sin(a * 6.283 * 26 + b * 9))[:, None], 0, 1), rough=.7, metal=0., height=.04 * np.sin(a * 6.283 * 26 + b * 9), glow=0.)))(col if j % 2 == 0 else col2), out=('from', c))
    return W_

# ---------------------------------------------------------------- GANJI · small round gold spectacles
def ganji_gear(h, hair):
    F_ = Wear('specs', 'metal'); G_ = Wear('lenses', 'glass', two=True); gold = flat_paint('#e0b35a', .2, 1., wear=.02); R0 = 1.92; hinge = {}
    for k, sg in (('l', 1), ('r', -1)):
        e = h.eye[k]; z = e[2] + h.eyer + 1.05; c = np.array([e[0] * 1.04, e[1] - .25, z]); n = unit(np.array([sg * .10, -.06, 1.])); F_.add(lathe(c, n, [(R0 + .125 * np.cos(t), .15 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 7)], 28), gold, out=('ring', c, n, R0)); G_.add(lathe(c, n, [(1e-4, .20), (R0 * .5, .16), (R0 * .98, .0)], 24), lambda a, b, Q: dict(color=np.broadcast_to(hexc('#f3e6cf'), (len(a), 3)), rough=.04, metal=0., height=0., glow=0.), out=('dir', n))
        X = unit(np.cross([0, 1, 0], n)); hinge[sg] = c + X * sg * (R0 + .1) + [0, .35, 0]; ear = h.earl if sg > 0 else h.earr; et = ear[ear[:, 1] > ear[:, 1].max() - .35].mean(0); top = np.array([sg * (float(h.at(90, et[1])[0]) + .42), et[1] + .25, et[2] + .1]); a = hinge[sg]; mid = np.array([sg * (float(h.at(62, .9)[0]) + 0), .9, float(h.at(62, .9)[2])]); mid[0] = sg * (abs(mid[0]) + .55)
        F_.add(tube([a, a + [sg * .5, .05, -.35], mid, top, top + [-sg * .1, -.35, -1.1], top + [-sg * .35, -1.7, -1.75]], .105, 6, k=15), gold, out=('path',)); F_.add(lathe(a, (sg * .5, 0, 1), [(1e-4, .2), (.24, .17), (.27, 0), (.2, -.2)], 8), gold, out=('from', a - [0, 0, .3]))
        F_.add(tube([c - X * sg * (R0 + .02) * .86 + [0, -.75, -.05], c - X * sg * (R0 + .1) + [0, -1.05, -.55], c - X * sg * (R0 - .05) + [0, -1.25, -.8]], .06, 5, k=5), gold, out=('path',))
    cl, cr = (np.array([h.eye[k][0] * 1.04 - sg * R0 * .96, h.eye[k][1] + .25, h.eye[k][2] + h.eyer + 1.05 - .02]) for k, sg in (('l', 1), ('r', -1))); m = (cl + cr) / 2; F_.add(tube([cl, cl * .55 + cr * .45 * 0 + m * .45 + [0, .42, .3], m + [0, .55, .42], cr * .55 + m * .45 + [0, .42, .3], cr], .115, 7, k=11), gold, out=('path',))
    T_ = tie_ring(h, 'ganji', '#2a2020', '#8c5a2c', .36, 2); return [F_, G_, T_]

# ---------------------------------------------------------------- SUZU · the light band, an ear pod with a lens arm
def suzu_gear(h, hair):
    pl = lambda a: 4.55 + 2.3 * np.cos(np.radians(a)) - .35 * np.cos(np.radians(2 * a)); reach = hairreach(h, hair, pl, 1.); B_ = Wear('band', 'metal'); G_ = Wear('visor', 'glass', two=True); A = np.linspace(-180, 180, 41); Rr = reach(A) - .12
    def at(a, o, y): r = reach(a) - .12 + o + .34 * np.exp(-((abs(np.asarray(a)) - 180) / 16.) ** 2); a_ = np.radians(a); return np.stack([np.sin(a_) * r, pl(a) + y, np.cos(a_) * r], -1)
    prof = [(-.3, -.62), (.16, -.72), (.42, -.52), (.46, -.17), (.30, -.10), (.30, .10), (.46, .17), (.42, .52), (.16, .72), (-.3, .62)]
    rows = [at(A, o, y) for o, y in prof]
    def bandp(kind):
        def f(a, b, Q):
            g = a * 360 - 180; cut = np.zeros(len(a)); [cut.__setitem__(slice(None), np.maximum(cut, line_(g, c, .55))) for c in (-134, -58, 58, 134, 178, -178)]; w_ = (abs(g) < 57); col = lay(hexc('#e4e9ee') if kind != 'groove' else hexc('#0b3a44'), (((abs(g) > 58) * 1.) * (kind != 'groove'), hexc('#2b303c')), (cut * (kind != 'groove'), hexc('#090b10'))); return dict(color=col, rough=.26 + .1 * (abs(g) > 58), metal=np.where(abs(g) > 58, .85, .1) * (kind != 'groove'), height=-.05 * cut, glow=0.)
        return f
    glow = lambda a, b, Q: dict(color=np.broadcast_to(hexc('#4df2ff'), (len(a), 3)), rough=.3, metal=0., height=0., glow=1.)
    B_.add(np.stack(rows[0:4]), bandp('low'), out=('axisy',)); B_.add(np.stack(rows[3:5]), bandp('groove'), out=('dir', [0, 1, 0])); B_.add(np.stack(rows[4:6]), glow, out=('axisy',)); B_.add(np.stack(rows[5:7]), bandp('groove'), out=('dir', [0, -1, 0])); B_.add(np.stack(rows[6:10]), bandp('up'), out=('axisy',))
    # the pods over the ears: the larger one, with the arm, on her right
    for sg, k in ((-1, 1.), (1, .72)):
        c = at(np.array([sg * 93.]), .1, -1.1 * k)[0]; n = unit(np.array([sg, .02, .06])); W = lambda pr: [(r * k, z) for r, z in pr]
        ceramic = lambda a, b, Q, c=c, k=k: dict(color=lay(hexc('#e4e9ee'), (line_(b, .5, .03), hexc('#1a1d26'))), rough=.24, metal=.08, height=0., glow=0.); dark = flat_paint('#2b303c', .32, .85, wear=.02)
        B_.add(lathe(c, n, W([(2.15, -.7), (2.3, -.1), (2.3, .35), (2.12, .58)]), 22, sq=2.6), dark, out=('from', c)); B_.add(lathe(c, n, W([(2.12, .58), (1.72, .74), (1.55, .74)]), 22, sq=2.6), ceramic, out=('dir', n)); B_.add(lathe(c, n, W([(1.55, .74), (1.5, .56), (1.3, .56)]), 22, sq=2.4), glow, out=('dir', n)); B_.add(lathe(c, n, W([(1.3, .56), (1.24, .84), (1.05, .96), (1e-3, 1.0)]), 22, sq=2.2), lambda a, b, Q, c=c, n=n: dict(color=lay(hexc('#343a48'), (line_(b, .42, .05), hexc('#0c0e14'))), rough=.3, metal=.85, height=-.04 * line_(b, .42, .05) + .012 * np.sin(a * 6.283 * 24) * (b > .5), glow=0.), out=('dir', n))
        if sg < 0:  # a short aerial blade, and the arm that holds the lens by the brow
            q = c + n * .35; bl = np.array([[q + [0, 1.6, -1.2], q + [0, 1.4, -1.75]], [q + [-.1, 4.3, -2.6], q + [-.1, 4.0, -3.0]]]); d = np.array([.16, 0, 0]); box = lambda o: np.array([[bl[0, 0] + o * d, bl[0, 1] + o * d], [bl[1, 0] + o * d * .5, bl[1, 1] + o * d * .5]]); lp = lambda j, o: bl[j, o]; loop = lambda j, w_: np.array([bl[j, 0] + d * w_, bl[j, 0] - d * w_, bl[j, 1] - d * w_, bl[j, 1] + d * w_, bl[j, 0] + d * w_]); B_.add(np.stack([loop(0, 1), loop(1, .6), loop(1, .6) * 0 + bl[1].mean(0)]), dark, out=('line', bl[0].mean(0), bl[1].mean(0)))
            a0 = c + n * .5 + [0, -.2, 1.9]; pts = [a0, at(np.array([-74.]), .85, -1.5)[0], at(np.array([-58.]), 1.05, -1.6)[0], at(np.array([-49.5]), 1.2, -1.5)[0]]; B_.add(tube(pts, [.36, .33, .31, .29, .27, .26, .25, .25, .25], 8, k=9, flat=1.5), dark, out=('path',))
            aa = np.linspace(-50, -21, 11); q_ = np.linspace(0, 1, 11); yt = -.62 + 0 * q_; yb = -2.75 + .95 * q_ ** 2.2 + .5 * np.clip(1 - q_ / .12, 0, 1) ** 2; hud = lambda a, b, Q: np.clip(line_(a, .14, .012) + line_(b, .80, .02) * (a > .14) * (a < .62) + line_(b, .30, .03) * (a > .2) * (a < .34) + line_(b, .44, .03) * (a > .2) * (a < .48), 0, 1)
            G_.add(np.stack([at(aa, 1.2 + .10 * np.sin(np.pi * t), yt + (yb - yt) * t) for t in np.linspace(0, 1, 5)]), lambda a, b, Q: dict(color=lay(hexc('#6fe6f0'), (hud(a, b, Q), hexc('#eaffff'))), rough=.05, metal=0., height=0., glow=.8 * hud(a, b, Q)), out=('axisy',))
            loop = np.concatenate([at(aa, 1.2, yt), at(np.array([-20.6]), 1.2, (yt[-1:] + yb[-1:]) / 2), at(aa[::-1], 1.2, yb[::-1]), at(np.array([-50.5]), 1.2, (yt[:1] + yb[:1]) / 2), at(aa[:1], 1.2, yt[:1])]); B_.add(tube(loop, [.17] * 11 + [.08] * 13 + [.17], 4, closed=True, up=(-.6, 0, .8)), dark, out=('path',))
    def press(Q):
        a_ = np.degrees(np.arctan2(Q[:, 0], Q[:, 2])); d = abs(Q[:, 1] - pl(a_)); r = np.maximum(np.hypot(Q[:, 0], Q[:, 2]), 1e-6); free = .55 * np.clip(d - .75, 0, 9) ** 1.3; lo = reach(a_) - 1.5 + free; k = np.where(r > lo, lo + 1.15 * (1 - np.exp(-np.maximum(r - lo, 0) / 1.15)), r) / r; return np.stack([Q[:, 0] * k, Q[:, 1], Q[:, 2] * k], 1)
    B_.press = press; return [B_, G_]

# ---------------------------------------------------------------- SAYO · a fox mask of our own, white lacquer, worn on the side of the head
RED, GOLD, WHITE = '#c0202c', '#d8a94a', '#f3eee6'
def sayo_gear(h, hair):
    sc = .86; k = np.array([0, .07, .15, .25, .36, .48, .62, .69, .77, .85, .92, .97, 1]); a = np.concatenate([-k[:0:-1], k]); A = abs(a); b = np.linspace(0, 1, 23) ** .92
    chin = lambda q: smooth([(0, -5.9, 0), (.10, -5.75, 0), (.24, -4.9, 0), (.42, -3.45, 0), (.66, -2.1, 0), (.88, -.9, 0), (1, .5, 0)], 60)[:, :2]
    cq = chin(0); ybot = np.interp(A, cq[:, 0], cq[:, 1]); ear = np.where(A < .62, np.clip((A - .15) / .47, 0, 1) ** 1.35, np.clip((1 - A) / .38, 0, 1) ** .85); ytop = 3.5 + 4.2 * ear - 1.0 * sm(.72, 1, A) + .25 * sm(.2, 0, A)
    Y = ybot[None] + (ytop - ybot)[None] * b[:, None]; X = a[None] * (4.6 + .10 * np.clip(Y - 3.5, 0, 9)); rimline = np.concatenate([np.stack([X[0], Y[0]], 1), np.stack([X[:, -1], Y[:, -1]], 1), np.stack([X[-1], Y[-1]], 1)[::-1], np.stack([X[:, 0], Y[:, 0]], 1)[::-1]]); rimline = np.concatenate([rimline[:-1] + (rimline[1:] - rimline[:-1]) * t for t in np.linspace(0, 1, 6)[:-1]])
    def Zf(x, y):
        g = lambda cx, cy, sx, sy: np.exp(-((x - cx) / sx) ** 2 - ((y - cy) / sy) ** 2); ax = abs(x); z = 1.9 - x * x / 13.5 - (y - .5) ** 2 / 34
        z = z + 2.5 * np.exp(-(x / (1.05 + .22 * np.clip(-1.5 - y, 0, 4) * 0 + .12 * np.clip(y + 3, 0, 4))) ** 2) * sm(2.6, -2.6, y) * sm(-6.3, -4.2, y) + .55 * np.exp(-(x / 1.9) ** 2) * sm(0, -3.2, y) * sm(-6.2, -4.6, y)  # the long nose
        z = z + .5 * np.exp(-((ax - 2.75) / 1.25) ** 2 - ((y + 1.4) / 1.3) ** 2) + .42 * np.exp(-((ax - 1.9 - .22 * (y - 2.2)) / 1.5) ** 2 - ((y - 2.35 - .28 * (ax - 1.9)) / .6) ** 2)  # cheeks, brows
        ex, ey = ax - 2.15, y - .75 - .34 * (ax - 2.15); z = z - .62 * np.exp(-(ex / 1.25) ** 2 - (ey / .55) ** 2); z = z - .85 * np.exp(-((ax - 2.75) / .8) ** 2 - ((y - 5.0) / 1.5) ** 2) * (y > 2.6) + .15 * sm(3, 6, y); return z
    Z = Zf(X, Y); nose = np.stack([X, Y, Z], -1) * sc
    c = h.on(-74, 34, 0.); n = unit(h.dirs(-70, 26)); P0 = np.vstack([p.P for p in hair]) - h.H; near = P0[np.linalg.norm(np.cross(P0 - h.C, n), axis=1) < 5.4]; c = h.C + n * (np.percentile((near - h.C) @ n, 97) - .55); u0 = np.array([0, 1., 0]); u0 = unit(u0 - n * (u0 @ n)); s0 = np.cross(u0, n); tl = np.radians(24); Uy = u0 * np.cos(tl) - s0 * np.sin(tl) * 1.; Ux = np.cross(Uy, n); toW = lambda q: c + q[..., :1] * Ux + q[..., 1:2] * Uy + q[..., 2:] * n
    bend = lambda q: np.stack([q[..., 0], q[..., 1], q[..., 2] - 0.012 * (q[..., 0] ** 2)], -1); M = Wear('mask', 'leather'); front = toW(bend(nose)); back = toW(bend(nose - [0, 0, .3] * np.array(1.))); back = back[::2, ::2]
    def stroke(x, y, pts, w):  # a brush stroke: thin, full, thin
        p = smooth([(q[0], q[1], 0) for q in pts], 24)[:, :2]; d = np.hypot(x[:, None] - p[:, 0], y[:, None] - p[:, 1]); i = d.argmin(1); t = i / 23.; k = w * (np.sin(np.pi * np.clip(t * .92 + .06, 0, 1)) ** .7 + .06); return sm(k + .05, k - .05, d.min(1))
    def fp(a_, b_, Q):
        q = Q - c; x, y = q @ Ux / sc, q @ Uy / sc; s_ = np.sign(x); ax = abs(x); z = np.zeros(len(x)); red, gold, blk = z.copy(), z.copy(), z.copy(); ex, ey = ax - 2.15, y - .75 - .34 * (ax - 2.15); lid = .30 * np.sqrt(np.clip(1 - (ex / 1.12) ** 2, 0, 1)); blk = np.maximum(blk, sm(.05, -.05, abs(ey) - lid) * (abs(ex) < 1.12)); rim_ = sm(.05, -.05, abs(ey + .02) - np.sqrt(np.clip(1 - (ex / 1.62) ** 2, 0, 1)) * .56) * (abs(ex) < 1.62); red = np.maximum(red, rim_)
        red = np.maximum(red, stroke(ax, y, [(3.55, 1.2), (4.0, 1.9), (4.1, 2.8)], .22)); 
        for i, (p0, p1, p2) in enumerate((((2.1, -1.7), (3.0, -1.45), (3.95, -.7)), ((1.95, -2.35), (2.8, -2.25), (3.55, -1.7)), ((1.75, -2.95), (2.35, -2.95), (2.95, -2.6)))): red = np.maximum(red, stroke(ax, y, (p0, p1, p2), .17))
        fl = np.maximum(stroke(x, y, [(0, 1.7), (.12, 2.6), (0, 3.9)], .34), stroke(ax, y, [(.42, 2.1), (.85, 2.75), (.8, 3.6)], .2)); red = np.maximum(red, fl); gold = np.maximum(gold, sm(.17, .11, np.hypot(x, y - 1.15))); gold = np.maximum(gold, sm(.12, .07, np.hypot(ax - .62, y - 1.55)))
        inner = sm(.12, -.12, np.maximum(abs(ax - 2.72 - .02 * (y - 4)) - .62 * np.clip((6.5 - y) / 2.6, 0, 1), 3.75 - y + .25 * abs(ax - 2.7))); red = np.maximum(red, inner); blk = np.maximum(blk, sm(1.0, .85, np.hypot(x / .62, (y + 4.05) / .42))); red = np.maximum(red, stroke(ax, y, [(.0, -4.75), (.55, -5.0), (1.15, -4.55), (1.55, -4.0)], .1) * (1 - blk))
        eb = np.concatenate([np.hypot(x[i:i + 4000, None] - rimline[:, 0], y[i:i + 4000, None] - rimline[:, 1]).min(1) for i in range(0, len(x), 4000)]); edge = sm(.24, .19, eb); gold = np.maximum(gold, edge); col = lay(hexc(WHITE), (.10 * sm(2.5, -4, y), hexc('#d9a58a')), (red, hexc(RED)), (blk, hexc('#120a10')), (gold, hexc(GOLD))); col = col * (1 + .025 * grain(Q, 1.4))[:, None]
        return dict(color=np.clip(col, 0, 1), rough=.16 + .1 * red + .35 * blk + .1 * gold, metal=gold * 1., height=.025 * red + .05 * gold - .12 * blk, glow=0.)
    M.add(front, fp, out=('dir', n)); M.add(back, flat_paint('#3a1f1c', .55), ao=.5, out=('dir', -n)); ed = lambda G: np.concatenate([G[0], G[1:, -1], G[-1, ::-1][1:], G[::-1, 0][1:]]); f2 = front[::2, ::2]; M.add(np.stack([ed(front[::2, ::2]), ed(back)]), flat_paint(GOLD, .3, 1.), out=('line', c - n * 5, c + n * 5))
    # the cord: from the mask's edges round the head, twisted red silk
    e1, e2 = toW(np.array([4.62, 2.1, .15]) * sc), toW(np.array([-4.62, 2.1, .15]) * sc)
    a1, a2 = (np.degrees(np.arctan2(e[0], e[2])) for e in (e1, e2)); a1, a2 = max(a1, a2), min(a1, a2); ys = {a1: e1[1] if np.degrees(np.arctan2(e1[0], e1[2])) == a1 else e2[1]}; y1 = ys[a1]; y2 = e2[1] if y1 == e1[1] else e1[1]; go = np.linspace(a1, a2 + 360, 35); f = (go - a1) / (a2 + 360 - a1); yy = y1 + (y2 - y1) * f - 0.6 * np.sin(np.pi * f); plane = lambda q: np.interp((np.asarray(q) - a1) % 360, go - a1, yy); reach = hairreach(h, hair, plane, .5); rr = reach(go) + .08; path = np.stack([np.sin(np.radians(go)) * rr, yy, np.cos(np.radians(go)) * rr], 1); path[0], path[-1] = (e1, e2) if y1 == e1[1] else (e2, e1); K = Wear('cord', 'cloth'); silk = lambda col: (lambda a, b, Q: dict(color=np.clip(hexc(col)[None] * (.82 + .25 * np.sin(b * 260 + a * 6.283))[:, None], 0, 1), rough=.5, metal=0., height=.05 * np.sin(b * 260 + a * 6.283), glow=0.)); K.add(tube(path, .24, 7), silk(RED), out=('path',))
    kn = path[-1] + unit(path[-1] - h.C) * .2; K.add(lathe(kn, unit(path[-2] - path[-1]), [(.12, -.55), (.5, -.35), (.56, 0), (.5, .35), (.12, .55)], 9), silk(RED), out=('from', kn))
    for j, (dx, L) in enumerate(((.5, 5.2), (-.35, 4.2))):
        o = unit(kn * [1, 0, 1]); q = [kn, kn + o * .8 + [dx * .4, -.8, 0], kn + o * .7 + [dx, -L * .55, .2], kn + o * .45 + [dx * 1.1, -L, .3]]; q = h.clear(np.array(q), 1.6); K.add(tube(q, .15, 6, k=8), silk(RED), out=('path',)); K.add(lathe(q[-1], (0, -1, 0), [(.12, -.1), (.36, .1), (.36, .45), (.24, .6), (.42, 2.1), (.02, 2.12)], 9, up=(1, 0, 0)), lambda a, b, Q: dict(color=lay(hexc(RED), (sm(.52, .45, b), hexc(GOLD))), rough=.5, metal=1. * (b < .48), height=.05 * np.sin(a * 6.283 * 14) * (b > .5), glow=0.), out=('line', q[-1], q[-1] + [0, 1, 0]))
    return [M, K, tie_ring(h, 'sayo', RED, GOLD, .4, 3)]
GEAR = dict(rin=rin_gear, ganji=ganji_gear, suzu=suzu_gear, sayo=sayo_gear)
_heads, _built = {}, {}
def head(id):
    if id not in _heads: _heads[id] = Head(id)
    return _heads[id]
def build(id):
    """hair (tex 's') and headwear (tex 'b') of one fighter as pack4.Part, in game units, resting"""
    h = head(id); hair = STYLE[id](h); W_ = GEAR[id](h, hair); _built[id] = W_
    for w in W_:
        if hasattr(w, 'press'):
            for p in hair: p.P = w.press(p.P - h.H) + h.H; p.T = front(p.P, p.N, p.T)
    return hair + [w.part(h) for w in W_]
def paint(id):
    """{part name: texels(P, N, UV)}: P (n,3) game units on the resting part, N its normals (UV may be None: the place is found from P). → dict(color (n,3) sRGB, rough, metal, height in game units, glow)"""
    if id not in _built: build(id)
    return {w.name: w.texels for w in _built[id]}
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.join(here, '../../../../../../media/kumite/hair.webp'))
    p = picture(); im = Image.fromarray(np.round(p * 255).astype(np.uint8), 'RGBA'); im.save(out, 'WEBP', quality=90, method=6, exact=True, alpha_quality=92); print(out, os.path.getsize(out) // 1024, 'KB')
