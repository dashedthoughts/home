"""KAZE ink engine: an offline sumi-e painter.

A Sheet is a piece of absorbent paper measured in world units (y down, 0 = the ground line). It holds two things:
  A     absorbance per colour channel (ink is subtractive: light through it is exp(-A), so overlaps deepen like real washes)
  B, C  body colour and its coverage: bare paper, snow or mist laid over what is behind it
Brush strokes are simulated bristle by bristle (each hair has its own ink, runs dry on its own and skips over the paper
tooth); washes pool at their edges, granulate in the tooth and bleed. Everything is seeded, so a picture repaints the same.
"""
import numpy as np, cv2, math
from numba import njit

INK = (1.04, 1.0, 0.95)          # sumi, a breath cool against warm paper
WARM = (0.97, 1.0, 1.06)          # pine soot, warmer: wood, thatch
GREEN = (.86, .5, 1.5)           # young bamboo
SAGE = (.98, .72, 1.12)
GOLD = (0.16, 0.55, 1.7)
OCHRE = (0.4, 0.75, 1.4)
VERM = (0.14, 1.35, 1.5)
RUST = (0.4, 1.2, 1.35)
INDIGO = (1.35, 0.85, 0.42)
NIGHT = (1.5, 1.12, 0.62)
AMBER = (0.05, 0.42, 1.5)
PINK = (0.07, 0.75, 0.42)
ROSE = (0.12, 1.2, 0.72)
DAWN = (0.05, 0.42, 0.62)

def mixp(a, b, t): return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))

# ---------- noise and paper ----------
def noise(h, w, cell, rng, oct=1, gain=0.5, rot=False):
    """smooth value noise in 0..1, `cell` pixels per feature (cell may be (cy, cx))"""
    cy, cx = cell if isinstance(cell, tuple) else (cell, cell)
    out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0.0
    if rot:  # every octave on a grid turned its own way, so nothing in the water lines up with the edges of the sheet
        for o in range(oct):
            g = rng.random((67, 71)).astype(np.float32); a = .55 + o * .83; c, q = math.cos(a) / cx, math.sin(a) / cx; M = np.float32([[c, -q, rng.random() * 60], [q, c, rng.random() * 60]])
            n = cv2.warpAffine(g, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_WRAP); out += n * amp; tot += amp; amp *= gain; cx = max(1.5, cx / 2)
        return out / tot
    for o in range(oct):
        gh, gw = max(2, int(math.ceil(h / cy)) + 3), max(2, int(math.ceil(w / cx)) + 3)
        g = rng.random((gh, gw)).astype(np.float32)
        M = np.float32([[1 / cx, 0, 1 + 0 * rng.random()], [0, 1 / cy, 1]])
        n = cv2.warpAffine(g, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
        out += n * amp; tot += amp; amp *= gain; cy = max(1.5, cy / 2); cx = max(1.5, cx / 2)
    return out / tot

def _tooth(n=1024, seed=4):
    """cold-pressed paper: fibres and pits, tileable, 0..1 with a flat histogram"""
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n)[:, None]; g = np.fft.fftfreq(n)[None, :]
    k = np.sqrt(f * f + g * g) + 1e-6
    a = np.fft.fft2(r.standard_normal((n, n)))
    band = np.exp(-((np.log(k / 0.27)) ** 2) / 0.35) + 0.22 * np.exp(-((np.log(k / 0.07)) ** 2) / 0.5)
    t = np.real(np.fft.ifft2(a * band)); t = (t - t.mean()) / t.std()
    fib = np.zeros((n, n), np.float32)
    for i in range(900):
        x, y, an = r.random() * n, r.random() * n, r.random() * 6.28; L = 14 + r.random() * 40; c = (r.random() - .5) * .08; p = []
        for j in range(10): p.append((x, y)); x += math.cos(an) * L / 10; y += math.sin(an) * L / 10; an += c * 3
        for dx in (0, -n, n):
            for dy in (0, -n, n): cv2.polylines(fib, [np.round((np.float32(p) + (dx, dy)) * 16).astype(np.int32)], False, 1.0, 1, cv2.LINE_AA, 4)
    t = t + 1.1 * fib
    o = np.argsort(np.argsort(t.ravel())).reshape(n, n).astype(np.float32) / (n * n)
    return o
TOOTH = _tooth()

# ---------- bristles ----------
@njit(cache=True, fastmath=True)
def _bristles(buf, tooth, xs, ys, ws, pr, nb, off, ink, res, bn, dry0, dry1, dryp, ox, oy, side, sa, sb):
    H, W = buf.shape; T = tooth.shape[0]; n = len(xs); m = bn.shape[1]
    for i in range(n):
        j0 = max(0, i - 1); j1 = min(n - 1, i + 1)
        tx = xs[j1] - xs[j0]; ty = ys[j1] - ys[j0]; l = math.sqrt(tx * tx + ty * ty) + 1e-6; nx = -ty / l; ny = tx / l
        u = i / max(1, n - 1); w = ws[i] * 0.5; dr = dry0 + (dry1 - dry0) * u ** dryp
        rad = max(0.62, ws[i] / nb * 0.95); ir = int(rad + 1.5)
        for b in range(nb):
            if u < sa[b] or u > sb[b]: continue
            v = bn[b, int(u * (m - 1))]
            reserve = res[b] * 0.62 + v * 0.38
            a = (reserve - dr) * 3.2 + 0.35 if dr > 0 else 1.0
            if a <= 0: continue
            if a > 1: a = 1.0
            o = off[b]
            px = xs[i] + nx * o * w - ox; py = ys[i] + ny * o * w - oy
            # a tilted brush leaves one side of the stroke richer than the other
            k = ink[b] * a * (1 - side * o * 0.5) * pr[i]
            x0 = int(px); y0 = int(py)
            for yy in range(y0 - ir, y0 + ir + 1):
                if yy < 0 or yy >= H: continue
                for xx in range(x0 - ir, x0 + ir + 1):
                    if xx < 0 or xx >= W: continue
                    d = math.sqrt((xx + 0.5 - px) ** 2 + (yy + 0.5 - py) ** 2)
                    c = rad + 0.5 - d
                    if c <= 0: continue
                    if c > 1: c = 1.0
                    q = k * c
                    if dr > 0:
                        t = tooth[(yy + int(oy)) % T, (xx + int(ox)) % T]
                        q *= min(1.0, max(0.0, (a * 1.5 - t * dr * 1.9) * 2.2))
                    if q > buf[yy, xx]: buf[yy, xx] = q

def catmull(P, step):
    P = np.asarray(P, np.float64)
    if len(P) == 1: return P
    if len(P) == 2: n = max(2, int(np.hypot(*(P[1, :2] - P[0, :2])) / step)); t = np.linspace(0, 1, n)[:, None]; return P[0] * (1 - t) + P[1] * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]; n = max(2, int(np.hypot(*(c[:2] - b[:2])) / step)); t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    out.append(P[-1:]); return np.vstack(out)

class Sheet:
    def __init__(self, x0, y0, x1, y1, s, paper=(0.965, 0.945, 0.894), seed=1):
        self.x0, self.y0, self.x1, self.y1, self.s = x0, y0, x1, y1, s
        self.w, self.h = int(round((x1 - x0) * s)), int(round((y1 - y0) * s))
        self.A = np.zeros((self.h, self.w, 3), np.float32); self.C = np.zeros((self.h, self.w), np.float32); self.B = np.zeros((self.h, self.w, 3), np.float32)
        self.paper = np.float32(paper); self.R = RNG(seed); self.seed = seed
        self._tooth = None
    # ---- helpers ----
    @property
    def tooth(self):
        if self._tooth is None: r, c = (self.h + 1023) // 1024, (self.w + 1023) // 1024; self._tooth = np.tile(TOOTH, (r, c))[:self.h, :self.w]
        return self._tooth
    def X(self, x): return (x - self.x0) * self.s
    def Y(self, y): return (y - self.y0) * self.s
    def xs(self): return self.x0 + (np.arange(self.w) + .5) / self.s
    def ys(self): return self.y0 + (np.arange(self.h) + .5) / self.s
    def noise(self, cell, oct=1, gain=.5, seed=None):
        c = tuple(v * self.s for v in cell) if isinstance(cell, tuple) else cell * self.s
        return noise(self.h, self.w, c, self.R if seed is None else RNG(seed), oct, gain)
    # ---- laying things down ----
    def ink(self, D, pig=INK, at=None):
        if at is None: self.A += D[..., None] * np.float32(pig)
        else: y, x = at; h, w = D.shape; self.A[y:y + h, x:x + w] += D[..., None] * np.float32(pig)
    def cover(self, m, col=None, at=None):
        """bare paper (or snow, or a body colour) laid over whatever is there"""
        col = self.paper if col is None else np.float32(col)
        y, x = at or (0, 0); h, w = m.shape; sl = (slice(y, y + h), slice(x, x + w)); k = m[..., None]
        T = np.exp(-self.A[sl]); # bake the ink into the body where it is being covered, so half-covered edges stay true
        self.A[sl] *= (1 - k); del T
        self.B[sl] = self.B[sl] * (1 - k) + col * k; self.C[sl] = self.C[sl] * (1 - m) + m
    def lift(self, m, at=None):
        """a damp clean brush lifts ink back out (light shafts, mist, moon)"""
        y, x = at or (0, 0); h, w = m.shape; self.A[y:y + h, x:x + w] *= (1 - m)[..., None]
    # ---- the brush ----
    def stroke(self, pts, w, D=1.6, dry=(0, .35), wet=.35, taper=(.12, .5), pig=INK, seed=None, nb=None, side=0., pool=.5, jit=0., dryp=1.4, sm=True, press=None, bleed=0., rag=0.):
        """pts [(x, y[, pressure])...] in world units, w = full width. dry = how thirsty the brush is at start and end (0 wet, 1 gone)."""
        s = self.s; P = [(self.X(p[0]), self.Y(p[1]), p[2] if len(p) > 2 else 1.) for p in pts]
        R = self.R if seed is None else RNG(seed)
        Q = catmull(P, .7) if sm or len(P) == 2 else np.asarray(P)
        if len(Q) < 3: return
        n = len(Q); u = np.linspace(0, 1, n); xs, ys, p = Q[:, 0].copy(), Q[:, 1].copy(), np.clip(Q[:, 2], .02, 3)
        if xs.max() < -40 or xs.min() > self.w + 40 or ys.max() < -40 or ys.min() > self.h + 40: return
        a, b = taper; env = np.ones(n)
        if a > 0: env *= np.clip(u / a, 0, 1) ** .55
        if b > 0: env *= np.clip((1 - u) / b, 0, 1) ** .7
        if press is not None: p = p * press(u)
        if jit > 0:
            k = max(4, int(n / (6 * s)) + 3); j1 = np.interp(u * (k - 1), np.arange(k), R.standard_normal(k)); j2 = np.interp(u * (k - 1), np.arange(k), R.standard_normal(k)); xs += j1 * jit * s; ys += j2 * jit * s
        ws = np.maximum(w * s * p * env, .5); mw = ws.max()
        pad = int(mw * .6 + 4 + bleed * s * 2); X0, Y0, X1, Y1 = int(xs.min()) - pad, int(ys.min()) - pad, int(xs.max()) + pad + 1, int(ys.max()) + pad + 1
        X0, Y0, X1, Y1 = max(0, X0), max(0, Y0), min(self.w, X1), min(self.h, Y1)
        if X1 <= X0 + 1 or Y1 <= Y0 + 1: return
        buf = np.zeros((Y1 - Y0, X1 - X0), np.float32)
        if nb is None: nb = int(np.clip(mw * 1.15, 3, 110))
        off = np.sort(np.clip(np.linspace(-1, 1, nb) + R.uniform(-1, 1, nb) / nb, -1, 1)) if nb > 1 else np.zeros(1)
        c = max(3, nb // 5); ink = np.interp(np.linspace(0, c - 1, nb), np.arange(c), R.uniform(.55, 1., c)) * R.uniform(.8, 1., nb)
        res = np.interp(np.linspace(0, c - 1, nb), np.arange(c), R.random(c)) * .55 + R.random(nb) * .45
        L = max(6, int(n / (14 * s)) + 4); bn = cv2.resize(R.random((nb, L)).astype(np.float32), (max(24, L * 6), nb), interpolation=cv2.INTER_LINEAR).astype(np.float64)
        sa, sb = np.full(nb, -1.), np.full(nb, 2.)
        if rag > 0:  # the hairs do not all land, or leave, together
            e = min(.3, rag * mw / n); c2 = max(3, nb // 4); q = lambda: np.interp(np.linspace(0, c2 - 1, nb), np.arange(c2), R.random(c2)); sa = e * (.75 * off ** 2 + .8 * q() + .35 * R.random(nb)); sb = 1 - e * (.75 * off ** 2 + .8 * q() + .35 * R.random(nb))
        _bristles(buf, TOOTH, xs, ys, ws, np.clip(.55 + .45 * p * env ** .5, .1, 1.15), nb, off, ink, res, bn, float(dry[0]), float(dry[1]), float(dryp), float(X0), float(Y0), float(side), sa, sb)
        if wet > 0:
            r = max(.6, min(mw * .16, 5 * s)) * (0.5 + wet); g = cv2.GaussianBlur(buf, (0, 0), r)
            body = np.clip(g * 1.25, 0, 1); rim = np.clip(buf - g, 0, 1) * pool * 1.6  # ink carried to the edge of a wet stroke
            k = wet * (1 - .75 * np.clip(max(dry), 0, 1)); buf = buf * (1 - k) + np.minimum(body, np.sqrt(buf + 1e-6) * 1.05) * k + rim * k
        if bleed > 0: g = cv2.GaussianBlur(buf, (0, 0), bleed * s); nz = noise(buf.shape[0], buf.shape[1], 5 * s, R, 2); buf = np.maximum(buf * .85, g * (nz * 1.6))
        t = self.tooth[Y0:Y1, X0:X1]; buf *= .86 + .28 * t
        self.ink(buf * D, pig, (Y0, X0))
    # ---- washes ----
    def mask(self, poly, rough=0., cell=30, blur=.0, seed=None, holes=()):
        m = np.zeros((self.h, self.w), np.uint8)
        q = np.round((np.float64(poly) - (self.x0, self.y0)) * self.s * 16).astype(np.int32); cv2.fillPoly(m, [q], 255, cv2.LINE_AA, 4)
        m = m.astype(np.float32) / 255
        if rough > 0: m = self.warp(m, rough, cell, seed)
        if blur > 0: m = cv2.GaussianBlur(m, (0, 0), blur * self.s)
        return m
    def warp(self, m, amt, cell=30, seed=None, oct=4):
        R = self.R if seed is None else RNG(seed); h, w = m.shape
        dx = noise(h, w, cell * self.s, R, oct, .55) - .5; dy = noise(h, w, cell * self.s, R, oct, .55) - .5
        gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); k = amt * 2 * self.s
        return cv2.remap(m, gx + dx * k, gy + dy * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    def wash(self, m, D=.5, pig=INK, edge=.5, ew=2.2, gran=.35, cloud=.35, cell=60, seed=None):
        """m: a 0..1 field. Pigment settles in the tooth, drifts in clouds, and a tide line dries at the edge."""
        R = self.R if seed is None else RNG(seed)
        ys, xs = np.where(m.max(1) > .003)[0], np.where(m.max(0) > .003)[0]
        if not len(ys): return
        y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1; k = m[y0:y1, x0:x1]
        g = cv2.GaussianBlur(k, (0, 0), ew * self.s); rim = np.clip(k - g, 0, 1) * 2
        c = noise(k.shape[0], k.shape[1], cell * self.s, R, 3, .55); t = self.tooth[y0:y1, x0:x1]
        f = k * (1 + cloud * (c - .5) * 2.4) * (1 + gran * (t - .5) * 1.1) + rim * edge * (.4 + 1.2 * c)
        self.ink(np.clip(f, 0, 4) * D, pig, (y0, x0))
    def grad(self, y0, y1, a=1., b=0., p=1.):
        """a vertical ramp field from a at y0 to b at y1"""
        t = np.clip((self.ys() - y0) / (y1 - y0), 0, 1) ** p; return np.repeat((a + (b - a) * t)[:, None], self.w, 1).astype(np.float32)
    def splat(self, x, y, n, spread, r=(.5, 2.5), D=1.4, pig=INK, dirx=0., diry=0.):
        R = self.R; m = np.zeros((self.h, self.w), np.uint8)
        for i in range(n):
            d = abs(R.standard_normal()) * spread; a = R.random() * 6.28; k = r[0] + (r[1] - r[0]) * R.random() ** 3
            px, py = self.X(x + math.cos(a) * d + dirx * d), self.Y(y + math.sin(a) * d * .6 + diry * d)
            cv2.ellipse(m, (int(px * 16), int(py * 16)), (max(6, int(k * self.s * 16 * (1 + R.random() * .6))), max(6, int(k * self.s * 16))), math.degrees(a), 0, 360, 255, -1, cv2.LINE_AA, 4)
        self.wash(m.astype(np.float32) / 255, D, pig, edge=.6, ew=.8)
    # ---- drying: to pixels ----
    def rgba(self, contrast=1.):
        T = np.exp(-self.A * contrast); Tm = T.min(2); C = self.C; a = 1 - (1 - C) * Tm
        rgb = self.B * T + ((1 - C)[..., None]) * self.paper * (T - Tm[..., None])
        return np.clip(rgb / np.maximum(a, 1e-4)[..., None], 0, 1), np.clip(a, 0, 1)
    def over(self, bg):
        rgb, a = self.rgba(); return bg * (1 - a[..., None]) + rgb * a[..., None]
def RNG(s): return np.random.default_rng(abs(int(s)))
