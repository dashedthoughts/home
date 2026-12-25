# NEON KUMITE v4 · the painter. Works on texels: every spot of the atlas knows where on the body it lies, so seams, weaves, wear and prints are drawn in
# real measures on the resting body and come out right on any unwrapping. Colours are sRGB 0..1, heights in game units.
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from cloth4 import ramp, sm, nrm
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255
def _h(i, s): x = np.sin(i[..., 0] * 127.1 + i[..., 1] * 311.7 + i[..., 2] * 74.7 + s * 19.19) * 43758.5453; return x - np.floor(x)
def noise(P, size=4., oct=3, seed=0):
    """soft noise, about -1..1; size: how large its blots are"""
    o = np.zeros(len(P)); a, t = 1., 0.; Q = P / size
    for k in range(oct):
        i = np.floor(Q); f = Q - i; f = f * f * (3 - 2 * f); v = 0
        for c in range(8): e = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); v = v + _h(i + e, seed + k) * np.prod(np.where(e, f, 1 - f), 1)
        o += (v * 2 - 1) * a; t += a; a *= .5; Q = Q * 2.03 + 7.7
    return o / t * 1.6
class Texels:
    """P, N, a (B.at coordinates: x y z arm leg up ang ...), s, t (measures along the unwrapped cloth), curv (+ on outer edges, - in hollows), u, v (0..1 for flat sheets), n (how many)"""
    def __init__(self, **k): self.__dict__.update(k); self.n = len(self.P)
class Paint:
    """what a painter gives back. start with a base, then lay things on it"""
    def __init__(s, T, col, rough=.7, metal=0.): s.T = T; s.col = np.tile(hexc(col) if isinstance(col, str) else col, (T.n, 1)).astype(float); s.rough = np.full(T.n, float(rough)); s.metal = np.full(T.n, float(metal)); s.h = np.zeros(T.n); s.glow = np.zeros(T.n); s.ao = np.ones(T.n)
    def lay(s, m, col=None, rough=None, metal=None, h=None, glow=None):
        """over the mask m (0..1)"""
        m = np.asarray(m, float)
        if col is not None: c = hexc(col) if isinstance(col, str) else np.asarray(col); s.col += (c - s.col) * m[:, None]
        if rough is not None: s.rough += (rough - s.rough) * m
        if metal is not None: s.metal += (metal - s.metal) * m
        if h is not None: s.h += h * m
        if glow is not None: s.glow = np.maximum(s.glow, glow * m)
        return s
    def shade(s, k): s.col = np.clip(s.col * (1 + np.asarray(k)[:, None]), 0, 1); return s
    def vary(s, amt=.08, size=9, seed=1): return s.shade(noise(s.T.P, size, 3, seed) * amt)
    # d: distance from the line in units
    def seam(s, d, w=.16, deep=.16, dark=.45): m = np.exp(-(d / w) ** 2); s.h -= deep * m; s.ao *= 1 - .6 * m; s.shade(-dark * m); return s
    def groove(s, d, w=.3, deep=.35): m = 1 - ramp(w * .6, w * 1.1, np.abs(d)); s.h -= deep * m; s.ao *= 1 - .7 * m; s.shade(-.55 * m); return s
    def stitch(s, d, along, off=.55, col=None, step=.75, w=.1): # a row each side of a seam; off 0 for one row on the line
        q = np.abs(np.abs(d) - off) if off else np.abs(d); m = np.exp(-(q / w) ** 2) * ramp(.18, .3, np.abs((along / step) % 1 - .5) * -1 + .5); s.h += .06 * m; s.lay(m * .9, col) if col else s.shade(m * .35); return s
    def piping(s, d, w=.28, col='#ffffff', glow=0, h=.18, rough=.5): m = 1 - ramp(w * .7, w * 1.15, np.abs(d)); s.lay(m, col, rough, h=h, glow=glow); s.ao *= 1 - .35 * np.exp(-((np.abs(d) - w * 1.5) / (w * .5)) ** 2); return s
    def raise_(s, f, h=.3, edge=.25): m = ramp(edge, -edge, f); s.h += h * m; s.ao *= 1 - .45 * np.exp(-((f - edge * .7) / edge) ** 2); return m # a panel standing proud where f < 0; gives its mask back
    def weave(s, kind='twill', step=.55, amt=1., m=None):
        T = s.T; a, b = T.s / step * np.pi, T.t / step * np.pi; k = {'twill': lambda: np.sin((a + b) * 1.) * .5 + .25 * np.sin(a * 2 - b), 'plain': lambda: np.sin(a) * np.sin(b), 'rib': lambda: np.abs(np.sin(a)) * 1.4 - .7, 'knit': lambda: np.abs(np.sin(a)) * .8 + .3 * np.sin(b * 1.5 + 2 * np.abs(np.sin(a))) - .5, 'ripstop': lambda: .25 * np.sin(a * 2) * np.sin(b * 2) + 1.0 * np.maximum(np.exp(-((((T.s / step / 5) % 1) - .5) / .06) ** 2), np.exp(-((((T.t / step / 5) % 1) - .5) / .06) ** 2)), 'carbon': lambda: np.sign(np.sin(a * .5) * np.sin(b * .5)) * np.sin(np.where(np.sin(a * .5) * np.sin(b * .5) > 0, a, b) * 2) * .6, 'hex': lambda: _hexa(T.s / step / 1.6, T.t / step / 1.6)}[kind]()
        k = k if m is None else k * m; s.h += .045 * step / .55 * amt * k; s.shade(.05 * amt * k); s.rough = np.clip(s.rough + .04 * k, 0, 1); return s
    def grain(s, size=.5, amt=1.): k = noise(s.T.P, size, 2, 5); s.h += .035 * amt * k; s.rough = np.clip(s.rough + .05 * k * amt, 0, 1); return s # leather
    def wear(s, col='#c8c4bc', amt=.6, rough=None, metal=None): m = np.clip(ramp(.12, .5, s.T.curv + noise(s.T.P, 1.4, 3, 9) * .16) * amt, 0, 1); s.lay(m, col, rough, metal); return s
    def scratch(s, amt=.5, seed=3): P = s.T.P; q = noise(P * [1, .12, 1], .5, 2, seed) * noise(P, 6, 2, seed + 1); m = ramp(.35, .6, q) * amt; s.rough = np.clip(s.rough + m * .25, 0, 1); s.shade(m * .18); return s
    def grime(s, amt=.35): y = s.T.P[:, 1]; m = np.clip(ramp(26, 2, y) * .7 + np.clip(-s.T.curv, 0, 1) * .5 + noise(s.T.P, 7, 3, 11) * .2, 0, 1) * amt; s.shade(-m * .55); s.rough = np.clip(s.rough + m * .25, 0, 1); return s
    def print_(s, img, at, right, up, w, col=None, depth=6, rough=None, h=0, glow=None, facing=.2):
        """a flat picture (float array rows x columns, 0..1 cover) thrown on the body from the front of `at`; right, up: its axes; w: width"""
        r, u = nrm(np.asarray(right, float)), nrm(np.asarray(up, float)); n = np.cross(r, u); q = s.T.P - np.asarray(at, float); H, W = img.shape[:2]; x = (q @ r / w + .5) * W; y = (.5 * H / W - q @ u / w) * W; ok = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1) & (np.abs(q @ n) < depth) & (s.T.N @ n > facing); m = np.zeros(s.T.n); i, j = x[ok].astype(int), y[ok].astype(int); fx, fy = x[ok] - i, y[ok] - j; m[ok] = (img[j, i] * (1 - fx) + img[j, i + 1] * fx) * (1 - fy) + (img[j + 1, i] * (1 - fx) + img[j + 1, i + 1] * fx) * fy; s.lay(m, col, rough, h=h, glow=glow); return m
def _hexa(x, y): y = y / .8660254; a = np.stack([x, x - .5]) ; b = np.stack([y, y - 1]); c = [((x + .5) % 1 - .5, ((y * .8660254) + .8660254) % 1.7320508 - .8660254), ((x) % 1 - .5, ((y * .8660254)) % 1.7320508 - .8660254)]; d = [np.maximum(np.abs(p) * .5 + np.abs(q) * .8660254, np.abs(p)) for q, p in ((u[1], u[0]) for u in c)]; return ramp(.5, .4, np.minimum(*d)) * 1.2 - .6
FONTS = '/usr/share/fonts'
def words(text, size=120, font=None, pad=.15):
    """lettering as a cover array for print_"""
    import glob
    f = font or next(iter(glob.glob(FONTS + '/**/*Bold*.ttf', recursive=True)), None); F = ImageFont.truetype(f, size) if f else ImageFont.load_default(size); b = ImageDraw.Draw(Image.new('L', (9, 9))).textbbox((0, 0), text, font=F); p = int(size * pad); im = Image.new('L', (b[2] - b[0] + 2 * p, b[3] - b[1] + 2 * p)); ImageDraw.Draw(im).text((p - b[0], p - b[1]), text, 255, font=F); return np.asarray(im) / 255.
def drawn(w, h, f, scale=4): im = Image.new('L', (w * scale, h * scale)); f(ImageDraw.Draw(im), scale); return np.asarray(im.resize((w, h), Image.LANCZOS)) / 255. # f(draw, scale) draws white on black

# ---------------------------------------------------------------- texels of triangles
def raster(UV, T, size):
    """→ ids (size, size) of the triangle at each texel (-1 none) and its barycentric weights"""
    ids = np.full((size, size), -1, int); bar = np.zeros((size, size, 3), np.float32); X = UV * size - .5
    for i, t in enumerate(T):
        a, b, c = X[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .6).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .6).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, size - 1), min(y1, size - 1)
        if x1 < x0 or y1 < y0: continue
        d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        gx = np.arange(x0, x1 + 1)[None, :]; gy = np.arange(y0, y1 + 1)[:, None]; v = ((gx - a[0]) * (c[1] - a[1]) - (gy - a[1]) * (c[0] - a[0])) / d; w = ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / d; u = 1 - v - w; e = -.6 / max(1, abs(d) ** .5) - .02; ins = (u >= e) & (v >= e) & (w >= e)
        cur = ids[y0:y1 + 1, x0:x1 + 1]; best = np.minimum(np.minimum(u, v), w); old = bar[y0:y1 + 1, x0:x1 + 1]; k = ins & ((cur < 0) | (best > old.min(2))); cur[k] = i; old[k] = np.stack([u, v, w], 2)[k]
    return ids, bar
def dilate(img, mask, px=12):
    from scipy.ndimage import distance_transform_edt
    d, (i, j) = distance_transform_edt(~mask, return_indices=True); return np.where((d <= px)[..., None], img[i, j], img)
