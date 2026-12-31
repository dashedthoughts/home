"""The sewing pattern: what is on a suit is drawn flat, like a tailor does, and laid round the body. Three sheets for the right half: trunk, arm, leg. Numpy only.
A place on a sheet is (degrees round the limb, metres along it). Trunk: 0 = front, 180 = back, along = height. Arm: 0 = outside, 90 = front, -90 = back, along = metres down from the pit of the arm, minus = over the shoulder. Leg: 0 = outside, 90 = front, -90 = back, along = height.
A sheet has layers: big (m, plates that change the outline), fine (m, seams, ribs, folds: only for the relief), and what it is made of: main, second, light, shine (0 to 1; nothing of the first three = the dark part)."""
import numpy as np; import body as B
from cover import up
PIT = np.array([0.170, 1.318]); DOWN = np.array([0.277, -0.961]); OUT = np.array([0.961, 0.277]); ROUND = 0.100  # over the shoulder the along runs in an arc round the pit of the arm
row = lambda R, i: (lambda C: (lambda y: np.interp(y, C[:, 0], C[:, i]).astype(np.float32)))(np.array(sorted(R)))
T_W, T_F, T_B = (row(B.TRUNK, i) for i in (1, 2, 3)); LEGC = [(y, (o + i) / 2, (b - f) / 2, (o - i + f + b) / 4) for y, o, i, f, b in B.LEG]; ARMC = [((np.array([(o + i) / 2, y]) - PIT) @ DOWN, (np.array([(o + i) / 2, y]) - PIT) @ OUT, (b - f) / 2, (o - i + f + b) / 4) for y, o, i, f, b in B.ARM if y < 1.36]
RAD = dict(trunk=lambda t: np.interp(t, [1.0, 1.1, 1.25, 1.38, 1.47, 1.53], [0.128, 0.122, 0.137, 0.142, 0.105, 0.068]), arm=row(ARMC, 3), leg=row(LEGC, 3)); SPAN = dict(trunk=(0.98, 1.62), arm=(-0.24, 0.50), leg=(0.16, 1.12))
def is_arm(A): return A[:, 0] - (PIT[0] + np.where(A[:, 1] > PIT[1], 0.10, 0.17) * (PIT[1] - A[:, 1]))  # > 0: he is on the arm's side of the seam, metres
BELT = 1.045
def place(P):
    """each point of the right half -> which sheet (0 trunk, 1 arm, 2 leg), degrees, along"""
    x, y, z = P.T; w = np.where(is_arm(P) > 0, 1, np.where(y < BELT, 2, 0)); deg = np.zeros(len(P), np.float32); t = y.astype(np.float32).copy()
    m = w == 0; a = T_W(y[m]); c = (T_B(y[m]) - T_F(y[m])) / 2; b = (T_F(y[m]) + T_B(y[m])) / 2; deg[m] = np.degrees(np.arctan2(x[m] / a, -(z[m] - c) / b))
    m = w == 2; deg[m] = np.degrees(np.arctan2(-(z[m] - row(LEGC, 2)(y[m])), x[m] - row(LEGC, 1)(y[m])))
    m = w == 1; q = np.stack([x[m], y[m]], 1) - PIT; s, o = q @ DOWN, q @ OUT; over = s < 0; t[m] = np.where(over, -np.arctan2(-s, o) * ROUND, s); r = np.where(over, np.hypot(s, o), o); deg[m] = np.degrees(np.arctan2(-(z[m] - row(ARMC, 2)(t[m])), r - row(ARMC, 1)(t[m])))
    return w, deg, t
class Sheet:
    def __init__(s, name, step=0.0011):
        s.name = name; s.step = step; s.t0, t1 = SPAN[name]; s.t = np.arange(s.t0, t1, step, dtype=np.float32); s.R = RAD[name](s.t).astype(np.float32); s.d0 = -8.0 if name == 'trunk' else -190.0; s.dd = np.degrees(step / s.R.mean()); s.deg = np.arange(s.d0, 190.0, s.dd, dtype=np.float32); s.D, s.T = np.meshgrid(s.deg, s.t); s.X = np.radians(s.D) * s.R[:, None]; s.big, s.fine, s.main, s.second, s.light, s.shine = (np.zeros_like(s.D) for _ in range(6)); s.edge = None; s.pipes = []  # edge: for each cloth the metres to its edge, minus = inside; pipes: thin lines of piping, drawn as (degrees, along)
    def line(s, pts, bend=True, closed=False, n=14):
        """a drawn line -> how far every place is from it, and how many metres along it"""
        p = np.array(pts, np.float64)
        if bend:
            q = np.vstack([p[-1:], p, p[:2]]) if closed else np.vstack([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]); u = np.linspace(0, 1, n, endpoint=False)[:, None]; c = [((2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3) / 2) for a, b, d, e in zip(q, q[1:], q[2:], q[3:])]; p = np.vstack(c + ([p[:1]] if closed else [p[-1:]]))
        elif closed: p = np.vstack([p, p[:1]])
        best = np.full(s.D.shape, 9.0, np.float32); way = np.zeros_like(best); wind = np.zeros(s.D.shape, bool)
        for turn in ((0,) if s.name == 'trunk' else (-360, 0, 360)):
            q = np.stack([np.radians(p[:, 0] + turn) * RAD[s.name](p[:, 1]), p[:, 1]], 1).astype(np.float32); L = 0.0
            if q[:, 0].max() < s.X.min() - 0.02 or q[:, 0].min() > s.X.max() + 0.02: continue
            for a, b in zip(q, q[1:]):
                e = b - a; l = float(e @ e)
                if l < 1e-12: continue
                k = np.clip(((s.X - a[0]) * e[0] + (s.T - a[1]) * e[1]) / l, 0, 1); d = np.hypot(s.X - a[0] - k * e[0], s.T - a[1] - k * e[1]); m = d < best; best = np.where(m, d, best); way = np.where(m, L + k * l ** 0.5, way); L += l ** 0.5
                if closed: c = (a[1] <= s.T) != (b[1] <= s.T); wind ^= c & (s.X < a[0] + (s.T - a[1]) * (e[0] / (e[1] if abs(e[1]) > 1e-9 else 1e-9)))
        return (np.where(wind, -best, best) if closed else best), way
    def area(s, pts, bend=True): return s.line(pts, bend, True)
    def oval(s, c, r, turn=0.0): a = np.linspace(0, 2 * np.pi, 28, endpoint=False); k = np.degrees(1 / float(RAD[s.name](c[1]))); u, v, w = r[0] * np.cos(a), r[1] * np.sin(a), np.radians(turn); return s.area([(c[0] + (x * np.cos(w) - y * np.sin(w)) * k, c[1] + x * np.sin(w) + y * np.cos(w)) for x, y in zip(u, v)], False)
    # what a tailor does with an area; d = distance from its edge, minus = inside
    def cloth(s, d, kind=None, shine=None, edge=0.0008):
        w = np.clip(0.5 - d / edge / 2, 0, 1);
        if s.edge is None: s.edge = {'main': np.where(s.main > 0.5, -0.05, 0.05), 'second': np.full_like(s.D, 0.05), 'dark': np.where(s.main > 0.5, 0.05, -0.05)}
        for n in s.edge: s.edge[n] = np.minimum(s.edge[n], np.maximum(d, -0.05)) if n == (kind or 'dark') else np.maximum(s.edge[n], np.minimum(-d, 0.05))
        for n in ('main', 'second', 'light'): setattr(s, n, getattr(s, n) * (1 - w) + w * (kind == n))
        if shine is not None: s.shine = s.shine * (1 - w) + w * shine
        return w
    def seam(s, d, way, deep=0.0011, wide=0.0016, stitch=0.0042, puff=0.0010, sides=(-1, 1)):
        """two pieces meet: a furrow, the leather rises beside it, and a row of stitches on the wanted sides"""
        a = np.abs(d); s.fine += -deep * np.exp(-(a / wide) ** 2) + puff * np.exp(-((a - 0.0065) / 0.0055) ** 2)
        for q in sides:
            if stitch: s.fine += -0.0007 * np.exp(-((d - q * stitch) / 0.0011) ** 2) * (0.35 + 0.65 * (np.sin(way * 2 * np.pi / 0.0052) > -0.2))
        g = 1 - 0.75 * np.exp(-(a / wide / 0.8) ** 2)
        for n in ('main', 'second', 'light'): setattr(s, n, getattr(s, n) * g)
    def plate(s, d, high, edge=0.004, flat=None):
        """a hard piece that stands out, with a bevelled edge; flat: metres until it is at full height in the middle"""
        k = np.clip(-d / edge, 0, 1); h = high * (0.62 * np.sqrt(np.clip(1 - (1 - k) ** 2, 0, 1)) + 0.38 * up(0, flat or edge, -d)); s.big = np.maximum(s.big, h); return h
    def ribs(s, d, pitch=0.0088, high=0.0017, turn=0.0, soft=0.004):
        """stretch panel: rows of pressed ribs across the limb"""
        w = np.radians(turn); u = s.T * np.cos(w) + s.X * np.sin(w); s.fine += up(0, soft, -d) * high * (np.abs(np.sin(u * np.pi / pitch)) ** 0.7 - 0.6)
    def holes(s, d, pitch=0.0058, r=0.00125, margin=0.007):
        """punched air holes"""
        v = s.T / pitch; k = np.round(v); u = s.X / pitch - 0.5 * (k % 2); q = np.hypot(u - np.round(u), v - k) * pitch; m = (d < -margin) * (1 - up(r * 0.7, r * 1.5, q)); s.fine -= 0.0011 * m
        for n in ('main', 'second'): setattr(s, n, getattr(s, n) * (1 - 0.85 * m))
    def folds(s, c, r, turn, pitch, high, seed=0):
        """leather is thick: it lies in a few broad, uneven folds"""
        k = np.degrees(1 / float(RAD[s.name](c[1]))); u, v = (s.D - c[0]) / k, s.T - c[1]; u = (u + np.pi * 0 + 180 / k) % (360 / k) - 180 / k if s.name != 'trunk' else u; w = np.radians(turn); a, b = u * np.cos(w) + v * np.sin(w), v * np.cos(w) - u * np.sin(w); g = np.exp(-((a / r[0]) ** 2 + (b / r[1]) ** 2) * 1.4); q = b / pitch * 2 * np.pi
        wob = 0.9 * np.sin(a / r[0] * 2.3 + seed) + 0.6 * np.sin(a / r[0] * 5.1 + 2 * seed + b * 40); s.fine += high * g * (np.sin(q + wob) + 0.45 * np.sin(q * 1.7 + 1.3 * wob + seed)) * 0.7
def ask(sheets, names, P):
    """the layers at points of the right half -> a dictionary of arrays"""
    w, deg, t = place(P); out = {n: np.zeros(len(P), np.float32) for n in names}
    for k, n in enumerate(('trunk', 'arm', 'leg')):
        m = np.nonzero(w == k)[0]; S = sheets[n]
        if not len(m): continue
        u = np.clip((deg[m] - S.d0) / S.dd, 0, len(S.deg) - 1.001); v = np.clip((t[m] - S.t0) / S.step, 0, len(S.t) - 1.001); i, j = v.astype(int), u.astype(int); a, b = (v - i).astype(np.float32), (u - j).astype(np.float32)
        for l in names: L = S.edge[l[5:]] if l[:5] == 'edge-' else getattr(S, l); out[l][m] = (L[i, j] * (1 - b) + L[i, j + 1] * b) * (1 - a) + (L[i + 1, j] * (1 - b) + L[i + 1, j + 1] * b) * a
    return out
def soft_line(p, n=10):
    """a drawn line, rounded like Sheet.line does it"""
    p = np.array(p, np.float64); q = np.vstack([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]); u = np.linspace(0, 1, n, endpoint=False)[:, None]; return np.vstack([((2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3) / 2) for a, b, d, e in zip(q, q[1:], q[2:], q[3:])] + [p[-1:]])
def on_body(name, D, T, solid):
    """places on a sheet -> points in space on the solid: from the middle of the limb outwards until the skin is reached"""
    a = np.radians(D); T = np.asarray(T, np.float32); O = np.zeros((len(T), 3)); W = np.zeros((len(T), 3))
    if name == 'trunk': c = (T_B(T) - T_F(T)) / 2; O[:] = np.stack([0 * T, T, c], 1); W[:] = np.stack([T_W(T) * np.sin(a), 0 * T, -(T_F(T) + T_B(T)) / 2 * np.cos(a)], 1)
    elif name == 'leg': O[:] = np.stack([row(LEGC, 1)(T), T, row(LEGC, 2)(T)], 1); W[:] = np.stack([np.cos(a), 0 * T, -np.sin(a)], 1)
    else: xy = PIT + DOWN * T[:, None] + OUT * row(ARMC, 1)(T)[:, None]; O[:] = np.stack([xy[:, 0], xy[:, 1], row(ARMC, 2)(T)], 1); W[:] = np.stack([OUT[0] * np.cos(a), OUT[1] * np.cos(a), -np.sin(a)], 1)
    W /= np.linalg.norm(W, axis=1, keepdims=True); s = np.linspace(0.02, 0.24, 111); F = solid((O[:, None] + W[:, None] * s[None, :, None]).reshape(-1, 3).astype(np.float32)).reshape(len(T), -1); i = np.argmax(F > 0, 1); i[(F > 0).sum(1) == 0] = 0; j = np.maximum(i - 1, 0); k = np.arange(len(T)); f = F[k, j] / np.where(np.abs(F[k, j] - F[k, i]) < 1e-6, -1, F[k, j] - F[k, i]); return O + W * (s[j] + (s[i] - s[j]) * np.clip(f, 0, 1))[:, None], i > 0
