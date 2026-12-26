# NEON KUMITE · the sealed box on the counter, for the endings: folded, taped and lit by our own small ray caster. python box.py <media/kumite>
from PIL import Image, ImageDraw, ImageFont
import numpy as np, sys, os
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
M = sys.argv[1].rstrip('/') + '/'; R = np.random.default_rng(5); W, H, S = 1200, 675, 2
lin = lambda a: ((np.asarray(a, float) + .055) / 1.055) ** 2.4
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
def noise(h, w, sy, sx, seed): return (lambda n: (n - n.mean()) / n.std())(gaussian_filter(np.random.default_rng(seed).standard_normal((h, w)), (sy, sx), mode='wrap'))
T = 700  # points of a unit
def card(w, h, seed, tape=None, mark=None, seam=False):  # one side of the box: albedo and height
    a, b = int(h * T), int(w * T); f = noise(a, b, 1.2, 9, seed) * .02 + noise(a, b, .7, .7, seed + 1) * .022 + noise(a, b, 60, 60, seed + 2) * .05; fl = np.sin(np.arange(b) / b * w * 2 * np.pi * 62)[None] * .005
    c = lin([.70, .53, .36])[None, None] * (1 + f + fl)[..., None]; hgt = fl * .02 + noise(a, b, 70, 90, seed + 3) * .004 + noise(a, b, 9, 60, seed + 4) * .0007; gl = np.full((a, b), .04)
    y, x = np.mgrid[0:a, 0:b] / T; e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); wear = np.exp(-e / .012) * (.5 + .5 * np.clip(noise(a, b, 5, 14, seed + 5), -1, 1.5)); c = c * (1 + .5 * wear[..., None]) ; 
    dirt = np.clip(noise(a, b, 28, 40, seed + 6) - 1.1, 0, 2) * .12; c = c * (1 - dirt[..., None])
    if seam: m = np.abs(y - h / 2) < .0035; c[m] *= .25
    if mark is not None: k = np.asarray(mark.resize((b, a), Image.LANCZOS)).astype(float) / 255 * np.clip(.86 + noise(a, b, 1, 1, seed + 7) * .16, 0, 1); c = c * (1 - k[..., None]) + lin([.24, .07, .05]) * k[..., None]
    if tape is not None:
        t0, t1, ax, lo, hi = tape; u, v = (y, x) if ax == 0 else (x, y); m = (u > t0) & (u < t1) & (v > lo) & (v < hi + .006 * np.sin(u * 900)); wr = noise(a, b, 2.2, 26, seed + 8) if ax == 0 else noise(a, b, 26, 2.2, seed + 8)
        c[m] = c[m] * .62 + lin([.80, .66, .45]) * .30; hgt = hgt + m * (.0012 + wr * .0005); gl[m] = .55; ed = gaussian_filter(m.astype(float), 2); c = c * (1 - .35 * (ed * (1 - ed) * 4 * (~m))[..., None])
    return c, hgt, gl
def stamp(w, h):
    i = Image.new('L', (int(w * 900), int(h * 900)), 0); d = ImageDraw.Draw(i); import glob; fs = sorted(glob.glob('/usr/share/fonts/**/*Bold*.ttf', recursive=True)); f = next((q for q in fs if 'Sans' in q or 'sans' in q), fs[0] if fs else None)
    tw = w * 900; F = ImageFont.truetype(f, int(tw * .13)) if f else ImageFont.load_default(); b = d.textbbox((0, 0), 'FRAGILE', font=F); x = tw * .1; y = h * 900 * .60; d.text((x, y), 'FRAGILE', font=F, fill=235); p = tw * .025; d.rectangle((x - p, y + b[1] - p, x + b[2] + p, y + b[3] + p), outline=235, width=int(tw * .008)); return i
# the room: x to the right, y up, z to us. The counter is y = 0, the box stands on it, turned a little
bw, bh, bd = .62, .36, .46; ang = np.radians(-27); ca, sa = np.cos(ang), np.sin(ang); C0 = np.array([.56, 0, -.02])
eye = np.array([.0, .47, 2.35]); look = np.array([.0, .305, 0]); fz = look - eye; fz /= np.linalg.norm(fz); rx = np.cross(fz, [0, 1, 0]); rx /= np.linalg.norm(rx); up = np.cross(rx, fz); foc = 1.98
py, px = np.mgrid[0:H * S, 0:W * S]; u = (px + .5) / (W * S) * 2 - 1; v = (1 - (py + .5) / (H * S) * 2) * H / W; D = fz + (u / foc)[..., None] * rx + (v / foc)[..., None] * up; D = D / np.linalg.norm(D, axis=-1, keepdims=True)
def rot(p): return np.stack([p[..., 0] * ca - p[..., 2] * sa, p[..., 1], p[..., 0] * sa + p[..., 2] * ca], -1)      # world to box
def unrot(p): return np.stack([p[..., 0] * ca + p[..., 2] * sa, p[..., 1], -p[..., 0] * sa + p[..., 2] * ca], -1)
lo, hi = np.array([-bw / 2, 0, -bd / 2]), np.array([bw / 2, bh, bd / 2])
def hit(o, d):
    with np.errstate(divide='ignore', invalid='ignore'): a, b = (lo - o) / d, (hi - o) / d
    n, f = np.minimum(a, b), np.maximum(a, b); t0, t1 = n.max(-1), f.min(-1); return np.where((t1 > np.maximum(t0, 1e-4)), t0, np.inf), n.argmax(-1)
def samp(I, y, x): return np.stack([map_coordinates(I[..., k], [y, x], order=1, mode='nearest') for k in range(I.shape[-1])], -1) if I.ndim == 3 else map_coordinates(I, [y, x], order=1, mode='nearest')
LAMPS = [(np.array([-.55, 1.25, -.75]), np.array([1.0, .50, .20]) * 2.5, .30), (np.array([1.3, .95, .95]), np.array([1.0, .56, .26]) * 1.5, .34), (np.array([-1.1, 1.0, 1.6]), np.array([.42, .62, .9]) * .62, .5)]
def lit(P, N, V, alb, gl, inside=None, rough=34):
    out = alb * np.array([.085, .08, .10])
    for L0, col, size in LAMPS:
        sh = 0
        for k in range(10):
            r = np.random.default_rng(k + 3); j = r.normal(0, 1, 3) * size * .55; L = L0 + j - P; dist = np.linalg.norm(L, axis=-1, keepdims=True); L = L / dist; o = rot(P + N * 2e-3 - C0); t, _ = hit(o, rot(L)); vis = (t > dist[..., 0]).astype(float) if inside is None else 1.; nl = np.clip((N * L).sum(-1), 0, 1); h = L + V; h /= np.linalg.norm(h, axis=-1, keepdims=True); sp = np.clip((N * h).sum(-1), 0, 1) ** rough
            sh = sh + ((nl[..., None] * alb + (gl * sp)[..., None]) * vis[..., None] / (dist ** 2 + .2)) if inside is None else sh + (nl[..., None] * alb + (gl * sp)[..., None]) / (dist ** 2 + .2)
        out = out + sh / 10 * col
    return out
def wood():
    a, b = 1500, 3600; g = noise(a, b, 2.0, 160, 21) * .10 + noise(a, b, .8, 40, 22) * .05 + noise(a, b, 60, 300, 23) * .12; y = np.arange(a) / a; pl = np.abs((y * 5) % 1 - .5) > .492; c = lin([.30, .19, .125])[None, None] * np.exp(g)[..., None]; c[pl] *= .2; hg = g * .0016 - pl[:, None] * .004; return c, hg, .32 + .12 * np.clip(noise(a, b, 18, 60, 24), -2, 2)
WC, WH, WG = wood()
def render(open_):
    img = np.zeros((H * S, W * S, 3)); al = np.zeros((H * S, W * S)); o = rot(eye - C0); d = rot(D); t, ax = hit(np.broadcast_to(o, d.shape), d); tf = np.where(D[..., 1] < 0, -eye[1] / np.minimum(D[..., 1], -1e-6), np.inf); floor = (tf < t) & (eye[2] + tf * D[..., 2] > -.62)
    m = floor; P = eye + D[m] * tf[m][:, None]; zc = P[:, 2]; q = [(zc + .62) / 2.2 * 1499, (P[:, 0] + 2.2) / 4.4 * 3599]; gy, gx = np.gradient(WH); k = 230; N = np.stack([-samp(gx, *q) * k, np.ones(len(P)), -samp(gy, *q) * k], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); c = lit(P, N, -D[m], samp(WC, *q), samp(WG, *q), rough=26)
    pl = rot(P - C0); dx = np.maximum(np.abs(pl[:, 0]) - bw / 2, 0); dz = np.maximum(np.abs(pl[:, 2]) - bd / 2, 0); c *= (1 - .75 * np.exp(-np.hypot(dx, dz) / .035))[:, None]; img[m] = c; al[m] = 1
    # the far edge of the counter falls out of focus into the room
    full = floor | np.isfinite(t); zf = eye[2] + tf * D[..., 2]; al = np.where(np.isfinite(t), 1, np.where(floor, np.clip((zf + .62) / .16, 0, 1), 0))
    st = stamp(bw, bh); faces = {('z', 1): card(bw, bh, 31, (bw / 2 - .034, bw / 2 + .034, 1, 0, .10), st), ('x', -1): card(bd, bh, 41), ('x', 1): card(bd, bh, 51), ('y', 1): card(bw, bd, 61, (bd / 2 - .034, bd / 2 + .034, 0, -1, 9) if not open_ else None, None, True)}
    b = np.isfinite(t) & ~floor
    for (axn, sg), (C, Hh, G) in faces.items():
        i = 'xyz'.index(axn); mm = b & (ax == i) & (np.sign(-d[..., i]) == sg); 
        if not mm.any(): continue
        p = o + d[mm] * t[mm][:, None]
        if axn == 'z': uu, vv, T1, T2 = p[:, 0] + bw / 2, bh - p[:, 1], np.array([1, 0, 0]), np.array([0, -1, 0])
        elif axn == 'x': uu, vv, T1, T2 = (p[:, 2] + bd / 2) if sg < 0 else (bd / 2 - p[:, 2]), bh - p[:, 1], np.array([0, 0, 1 if sg < 0 else -1]), np.array([0, -1, 0])
        else: uu, vv, T1, T2 = p[:, 0] + bw / 2, p[:, 2] + bd / 2, np.array([1, 0, 0]), np.array([0, 0, 1])
        n = np.zeros(3); n[i] = sg; gy, gx = np.gradient(Hh); k = T * .9; Nn = n - samp(gx, vv * T, uu * T)[:, None] * k * T1 - samp(gy, vv * T, uu * T)[:, None] * k * T2
        w_, h_ = C.shape[1] / T, C.shape[0] / T; r = .012  # the folded edge is round
        for q, w1, Tt in ((uu, w_, T1), (vv, h_, T2)): Nn = Nn + (np.clip((q - (w1 - r)) / r, 0, 1) ** 2)[:, None] * Tt * .8 - (np.clip((r - q) / r, 0, 1) ** 2)[:, None] * Tt * .8
        Nn /= np.linalg.norm(Nn, axis=-1, keepdims=True); Pw = unrot(p) + C0; ao = (1 - .45 * np.exp(-p[:, 1] / .05)) if axn != 'y' else 1; img[mm] = lit(Pw, unrot(Nn), -D[mm], samp(C, vv * T, uu * T), samp(G, vv * T, uu * T), rough=40) * (ao[:, None] if axn != 'y' else 1)
    if open_: opened(img, al)
    out = zoom(np.concatenate([img * al[..., None], al[..., None]], -1), (1 / S, 1 / S, 1), order=1) if False else np.concatenate([img * al[..., None], al[..., None]], -1).reshape(H, S, W, S, 4).mean((1, 3)); a = out[..., 3:]; c = out[..., :3] / np.maximum(a, 1e-4); c = c * 1.5; c = c / (1 + c * .25); return Image.fromarray((np.clip(np.concatenate([srgb(np.clip(c, 0, 1)), a], -1), 0, 1) * 255).round().astype('u1'), 'RGBA')
def opened(img, al):  # four flaps up, and something warm in it
    C, Hh, G = card(bw, bd * .5, 71); 
    def quad(p0, e1, e2, dark):
        E1, E2 = unrot(np.array(e1, float)), unrot(np.array(e2, float)); P0 = unrot(np.array(p0, float)) + C0; n = np.cross(E1, E2); n /= np.linalg.norm(n); den = (D * n).sum(-1); t = ((P0 - eye) @ n) / den; P = eye + D * t[..., None] - P0; a = (P @ E1) / (E1 @ E1); b = (P @ E2) / (E2 @ E2); m = (a > 0) & (a < 1) & (b > 0) & (b < 1) & (t > 0); return m, a[m], b[m], np.where((den[m] < 0)[:, None], n, -n), (eye + D * t[..., None])[m]
    x, z = bw / 2, bd / 2
    m, a, b, N, P = quad([-x, bh - .003, -z], [bw, 0, 0], [0, 0, bd], 1); g = np.exp(-((a - .5) / .42) ** 2 - ((b - .35) / .5) ** 2); img[m] = lin([1, .72, .38])[None] * (g * 1.1 + .05)[:, None]
    for p0, e1, e2 in (([-x, bh, -z], [bw, 0, 0], [0, .16, -.13]), ([-x, bh, -z], [0, 0, bd], [-.15, .13, 0]), ([x, bh, -z], [0, 0, bd], [.09, .16, 0]), ([-x, bh, z], [bw, 0, 0], [0, -.10, .17])):
        m, a, b, N, P = quad(p0, e1, e2, 0); al_ = samp(C, b * (C.shape[0] - 1), a * (C.shape[1] - 1)); c = lit(P, N, -D[m], al_, np.full(len(a), .04)); inner = (N @ unrot(np.array([0, 1., 0])) > 0); c = c + al_ * (np.exp(-b * 1.4) * inner)[:, None] * np.array([1.0, .62, .26]) * 1.2; img[m] = c * (1 - .5 * np.exp(-b / .03))[:, None]; al[m] = 1
for n, op in (('box', False), ('box-open', True)):
    i = render(op); y0 = i.getbbox()[1]; i = i.crop((0, 200, W, H)); f = M + n + '.webp'; i.save(f, 'WEBP', quality=80, alpha_quality=80, method=6); print(n, i.size, os.path.getsize(f))
