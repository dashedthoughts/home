"""Plants, rocks, hills: the vocabulary, each done the way a hand would do it."""
import math, numpy as np, cv2
from ink import *

def ridge(R, pts, step=6, rough=.18, oct=5):
    """a mountain skyline through control points, broken up by midpoint displacement that is stronger on slopes"""
    xs = np.array([p[0] for p in pts], float); ys = np.array([p[1] for p in pts], float); X = np.arange(xs[0], xs[-1] + step, step)
    from scipy.interpolate import PchipInterpolator as PC
    Y = PC(xs, ys)(X); sl = np.abs(np.gradient(Y, X)); n = np.zeros_like(X); c = 130.; a = 1.
    for o in range(oct):
        k = int((X[-1] - X[0]) / c) + 3; v = R.uniform(-1, 1, k); n += np.interp((X - X[0]) / c, np.arange(k), v) * a * c; c /= 2.1; a *= .92
    return X, Y + n * rough * (.35 + np.clip(sl, 0, 1.6))

def mountain(S, pts, D=.6, fade=160, pig=INK, cov=1., edge=.9, line=1.2, folds=0, fold=1., cun=None, cunD=1., mist=None, rough=.18, seed=0, lw=3.2, dots=0, runs=.35, light=1, trees=0, treeh=16, bottom=None, base=.35):
    """pts: skyline control points. The wash is richest under the skyline and dissolves downward into bare paper; folds are
    spurs that run down from the peaks, each with ink gathered on its shaded side (light=1: lit from the left)."""
    R = RNG(seed); X, Y = ridge(R, pts, 3, rough); wx = S.xs(); top = np.interp(wx, X, Y, left=1e5, right=1e5).astype(np.float32)
    ys = S.ys()[:, None].astype(np.float32); d = ys - top[None, :]; dc = np.clip(d, 0, None); aa = np.clip(d * S.s + .5, 0, 1)
    sY = cv2.GaussianBlur(Y.astype(np.float32)[None], (0, 0), 14)[0]; slope = np.interp(wx, X, np.gradient(sY, X)).astype(np.float32); f = fade * (1 + .4 * np.tanh(slope * 1.4 * light)) * (.7 + .6 * noise(1, S.w, 90 * S.s, R, 2)[0])
    fog = np.ones((S.h, 1), np.float32) if mist is None else 1 - np.clip((ys - mist[0]) / (mist[1] - mist[0]), 0, 1) ** .8
    fogx = 1 if mist is None else np.clip(fog + (noise(S.h, S.w, (34 * S.s, 170 * S.s), R, 3) - .5) * 5 * fog * (1 - fog), 0, 1)
    env = (np.exp(-dc / f[None, :]) * aa * fogx).astype(np.float32); body = (np.exp(-dc / (f[None, :] * 2.6)) * aa * fogx).astype(np.float32)
    if cov > 0:
        c = aa * cov
        if bottom is not None: c = c * np.clip((bottom - ys) / 60, 0, 1)
        S.cover(c.astype(np.float32))
    S.wash(env * (1 - .5 * min(1, folds * .1)), D, pig, edge=0, gran=.4, cloud=.6, cell=70, seed=seed + 1)
    if folds:
        n = len(X); pk = [i for i in range(12, n - 12) if sY[i] <= sY[max(0, i - 25):i + 26].min() + .01]; T = np.zeros((S.h, S.w), np.float32); lines = []
        src = [(X[i] + R.uniform(-6, 6), Y[i] + 1, 0) for i in pk for _ in range(3)] + [(X[i], Y[i] + 1, 0) for i in R.integers(6, n - 6, folds)]
        k = 0
        while k < len(src):
            x, y, lv = src[k]; k += 1; drift = np.interp(x, X, np.gradient(sY, X)); dirx = np.clip(np.sign(drift) * min(.9, abs(drift)) * .9 + R.uniform(-.55, .55), -1.2, 1.2); L = fade * R.uniform(.7, 1.9) * (.6 ** lv); st = 7; P = [(x, y)]
            for j in range(int(L / st)):
                dirx = np.clip(dirx * .97 + R.uniform(-.28, .28), -1.4, 1.4); x += dirx * st; y += st * R.uniform(.6, 1.2)
                if x < X[0] or x > X[-1] or y < np.interp(x, X, Y) + 1: break  # a fold stays on its own mountain
                P.append((x, y))
                if lv < 2 and R.random() < .075 and len(src) < 9 * (folds + len(pk) * 3): src.append((x, y, lv + 1))
            if len(P) > 5: lines.append((np.array(P), lv))
        for P, lv in lines:
            yy = S.ys(); i0, i1 = np.searchsorted(yy, [P[0, 1], P[-1, 1]]); 
            if i1 - i0 < 4: continue
            sx = np.interp(yy[i0:i1], P[:, 1], P[:, 0]); t = np.linspace(0, 1, i1 - i0); W = fade * (.12 + .3 * t) * (.75 ** lv) * R.uniform(.7, 1.4); lo, hi = max(0, int(S.X(sx.min() - 8))), min(S.w, int(S.X(sx.max() + W.max() * 3)) if light > 0 else S.w)
            if light < 0: lo, hi = max(0, int(S.X(sx.min() - W.max() * 3))), min(S.w, int(S.X(sx.max() + 8)))
            if hi - lo < 4: continue
            u = (wx[lo:hi][None, :] - sx[:, None]) * light; q = np.where(u > 0, np.exp(-np.clip(u, 0, None) / W[:, None]), np.exp(np.clip(u, None, 0) / (1.2 / S.s + 1))) * (np.sin(np.pi * np.clip(t * .93 + .07, 0, 1)) ** .6)[:, None] * (.75 ** lv) * R.uniform(.5, 1.1)
            T[i0:i1, lo:hi] = np.maximum(T[i0:i1, lo:hi], q)
        T = S.warp(T, 5, 26, seed + 5, 3); c = noise(S.h, S.w, (24 * S.s, 60 * S.s), R, 3); S.wash(T * body, D * fold * .95, pig, edge=.15, gran=.45, cloud=.9, cell=44, seed=seed + 6)
        if cun:
            for P, lv in lines:
                m = len(P); fg = float(np.interp(P[m // 3, 1], S.ys(), fog[:, 0])); q = max(1, m // 12)
                if fg < .08: continue
                S.stroke([(a, b, 1 - .6 * i / m) for i, (a, b) in enumerate(P[::3])], R.uniform(1.6, 4.4) * (.75 ** lv), D * 1.25 * cunD * fg, dry=(.1, .85), taper=(.06, .6), pig=pig, wet=.3, jit=.5)
                for j in range(2, m - 2, 2):
                    fy = float(np.interp(P[j, 1], S.ys(), fog[:, 0])) * (1 - .55 * j / m)
                    if fy < .06 or R.random() < .25: continue
                    tx, ty = P[j + 1] - P[j - 1]; sx, sy = P[j]
                    for z in range(int(R.integers(1, 4))):
                        if cun == 'hemp':
                            a = math.atan2(ty, tx) + light * -.45 * R.uniform(.2, 1.3); l = fade * R.uniform(.07, .24); ox, oy = R.uniform(-1, 7) * light, R.uniform(-5, 5)
                            S.stroke([(sx + ox, sy + oy, .8), (sx + ox + math.cos(a) * l * .5 + R.uniform(-2, 2), sy + oy + math.sin(a) * l * .5, 1), (sx + ox + math.cos(a - .1 * light) * l, sy + oy + math.sin(a - .1) * l, .4)], R.uniform(.9, 2.3), D * .9 * cunD * fy, dry=(.1, .85), taper=(.1, .5), pig=pig, wet=.25)
                        else:
                            a = R.uniform(.25, .7); a = a if light > 0 else math.pi - a; l = R.uniform(5, 17); ox, oy = R.uniform(0, 14) * light, R.uniform(-6, 6)
                            S.stroke([(sx + ox, sy + oy, 1), (sx + ox + math.cos(a) * l, sy + oy + math.sin(a) * l, .5)], R.uniform(4, 9), D * .75 * cunD * fy, dry=(.25, 1.), taper=(0, .2), pig=pig, wet=.1, side=.9)
    v = noise(1, S.w, 60 * S.s, R, 3)[0]; S.ink((np.exp(-dc / (2.2 + 4 * v[None, :])) * aa * np.clip(v[None, :] * 2.4 - .6, 0, 1) * D * edge * fog).astype(np.float32), pig)
    if runs > 0:  # wet runs that follow the fall of the slope
        c = np.tanh(slope * 1.2) * .75; gx = (np.arange(S.w, dtype=np.float32)[None, :] - c[None, :] * dc * S.s).astype(np.float32); gy = np.repeat(np.arange(S.h, dtype=np.float32)[:, None], S.w, 1); n = noise(S.h, S.w, (150 * S.s, 8 * S.s), R, 3, .6)
        n = cv2.remap(n, gx, gy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); S.ink((np.clip(n - .5, 0, 1) * 3 * env * D * runs).astype(np.float32), pig)
    if line > 0:
        i = 0; n = len(X)
        while i < n - 12:
            L = int(R.integers(14, 60)); j = min(n - 1, i + L); fy = 1 if mist is None else float(np.interp(Y[(i + j) // 2], S.ys(), fog[:, 0])); seg = [(X[k], Y[k] + R.uniform(-.6, .8), .45 + .9 * R.random()) for k in range(i, j + 1, 4)]
            if len(seg) > 2 and fy > .05: S.stroke(seg, lw * R.uniform(.4, 1.6), D * line * R.uniform(.5, 1.35) * fy, dry=(R.uniform(0, .3), R.uniform(.3, .9)), taper=(.15, .3), pig=pig, wet=.4)
            i = j + int(R.integers(-8, 14))
    if dots:
        for _ in range(dots):
            k = R.integers(0, len(X)); q = R.random() ** 2.2 * fade * .8; x, y = X[k] + R.uniform(-4, 4), Y[k] + q - 1.5; fy = 1 if mist is None else float(np.interp(y, S.ys(), fog[:, 0]))
            if fy > .1: S.stroke([(x - 1.6, y, .7), (x + 1.2, y + .7, 1)], R.uniform(1.6, 4.5), D * R.uniform(.9, 2.) * fy, dry=(0, .2), taper=(.1, .3), pig=pig, wet=.7)
    if trees:  # tiny conifers struck along the skyline: the scale of the hill
        for g in range(trees):
            k0 = int(R.integers(4, len(X) - 4)); 
            for j in range(int(R.integers(2, 9))):
                k = int(np.clip(k0 + R.normal() * 14, 0, len(X) - 1)); h = treeh * R.uniform(.5, 1.25); x, y = X[k], Y[k] + R.uniform(0, 9) + 1; fy = 1 if mist is None else float(np.interp(y, S.ys(), fog[:, 0]))
                if fy < .1: continue
                if (g % 3) == 1: [S.stroke([(x + R.uniform(-.5, .5) * h, y - h * R.uniform(.15, .55), .7), (x + R.uniform(-.2, .6) * h, y - h * R.uniform(.2, .6), 1)], h * R.uniform(.22, .5), D * R.uniform(.8, 1.7) * fy, dry=(0, .4), taper=(.2, .3), pig=pig, wet=.9) for _ in range(4)]; continue
                S.stroke([(x, y, .5), (x + R.uniform(-.5, .5), y - h, .3)], max(1, h * .07), D * 1.7 * fy, dry=(0, .3), taper=(0, .3), pig=pig, wet=.2)
                for q in range(int(h / 2.6)): u = q / (h / 2.6); w = h * .27 * (1 - u) + 1; S.stroke([(x - w, y - h * .1 - u * h * .85 + w * .3, .4), (x, y - h * .13 - u * h * .85, 1), (x + w * R.uniform(.6, 1.1), y - h * .1 - u * h * .85 + w * .32, .3)], max(1.1, h * .11), D * R.uniform(1.1, 2.) * fy, dry=(0, .6), taper=(.15, .3), pig=pig, wet=.3)
    return X, Y

# ---------- bamboo ----------
def culm(S, x, y, h, w, D=1.5, pig=INK, tone=.55, lean=0., curve=0., seed=0, node=1., fade=None, flat=.8, cov=0.):
    """one loaded brush, bottom to top: press, push, press, lift. White gaps at the nodes. Returns node positions."""
    R = RNG(seed); P = []; yy = 0.; L = w * 4.6; pos = lambda q: (x + lean * q + curve * (q / h) ** 2 * h, y - q); i = 0
    if cov: t = np.linspace(0, h, 12); q = np.array([pos(v) for v in t]); o = w * .48 * (1 - .45 * t / h); S.cover(S.mask(np.vstack([np.c_[q[:, 0] - o, q[:, 1]], np.c_[q[:, 0] + o, q[:, 1]][::-1]])) * cov)
    while yy < h:
        l = min(L * R.uniform(.92, 1.1) * (1 + .7 * min(1, i / 6)), max(60, h * .2)); a, b = yy, min(h, yy + l); W = w * (1 - .45 * (a / h)); f = 1.
        if fade is not None: f = float(np.clip((pos(a)[1] - fade[1]) / (fade[0] - fade[1]), 0, 1))
        if f > .03:
            m = (a + b) / 2; g = max(.8, W * .13); p0, p1, p2 = pos(a + g), pos(m), pos(b - g)
            S.stroke([(p0[0], p0[1], 1.13), (pos(a + l * .14)[0], pos(a + l * .14)[1], .97), (p1[0], p1[1], .93), (pos(b - l * .14)[0], pos(b - l * .14)[1], .97), (p2[0], p2[1], 1.12)], W, D * f * R.uniform(.7, 1.1) * tone, dry=(R.uniform(0, .18), R.uniform(.12, .5)), taper=(.0, .0), pig=pig, wet=.55, side=R.uniform(.3, .75) * flat, pool=.9, dryp=1)
            # the richer edge where the loaded side of the brush ran
            e = -W * .44; S.stroke([(p0[0] + e, p0[1], 1), (p1[0] + e * .96, p1[1], .7), (p2[0] + e, p2[1], 1)], max(.9, W * .13), D * f * .8, dry=(.1, .7), taper=(.03, .08), pig=pig, wet=.3)
            q = pos(b); o = W * .62  # the node: a small hooked stroke, 'the heart character'
            if node: S.stroke([(q[0] - o, q[1] - .6, .4), (q[0] - o * .75, q[1] + W * .06, 1), (q[0], q[1] + W * .1, .55), (q[0] + o * .75, q[1] + W * .05, 1), (q[0] + o, q[1] - W * .1, .3)], max(1., W * .15), D * f * 1.25 * node, dry=(0, .2), taper=(.05, .2), pig=pig, wet=.4)
        P.append(pos(b) + (W,)); yy = b; i += 1
    return P

def leaf(S, x, y, a, l, w, D=1.8, pig=INK, bend=0., dry=(0, .5), wet=.45, seed=None):
    """swell fast, then run to a needle point"""
    c, s = math.cos(a), math.sin(a); n = lambda t, o: (x + c * l * t - s * o, y + s * l * t + c * o)
    b = bend * l; S.stroke([(*n(0, 0), .25), (*n(.12, b * .05), .7), (*n(.36, b * .22), 1.08), (*n(.62, b * .55), .8), (*n(.86, b * .85), .33), (*n(1, b), .08)], w, D, dry=dry, taper=(.03, .12), pig=pig, wet=wet, seed=seed, pool=.8)

def leaves(S, x, y, n=5, L=44, D=1.8, pig=INK, dirn=1, wind=.35, seed=0, w=None, spread=.95):
    """a cluster hung from one point: 'ge' and 'jie' figures. One leaf leads, one crosses, the rest answer; never a fan"""
    R = RNG(seed); lead = math.pi / 2 - dirn * R.uniform(.25, .95) - wind * dirn * .35; used = []
    for i in range(n):
        for _ in range(6):
            a = lead if i == 0 else lead + R.choice([-1, 1], p=[.45, .55]) * R.uniform(.22, 1.25) * spread
            if all(abs(a - q) > .17 for q in used): break
        used.append(a); l = L * (R.uniform(1.05, 1.4) if i == 0 else R.uniform(.45, 1.0)); q = R.uniform(0, L * .12)
        leaf(S, x + math.cos(a) * q, y + math.sin(a) * q, a, l, (w or L * .165) * R.uniform(.8, 1.25) * (.7 + .3 * l / L), D * (R.uniform(.85, 1.2) if i < 2 else R.uniform(.4, 1.05)), pig, bend=R.uniform(-.1, .16) * (1 if math.cos(a) > 0 else -1), dry=(0, R.uniform(.1, .85)), wet=R.uniform(.35, .65))

def spray(S, x, y, a, l, n=4, L=40, D=1.7, pig=INK, seed=0, wind=.3, twig=1.6):
    """a side branch leaving a node, with leaf clusters along it"""
    R = RNG(seed); px, py = x, y; k = 5; pts = [(x, y, 1)]; an = a
    for i in range(k): px += math.cos(an) * l / k; py += math.sin(an) * l / k; an += R.uniform(.02, .16) * (1 if math.cos(a) > 0 else -1); pts.append((px, py, 1 - .7 * i / k))
    S.stroke(pts, twig, D * .8, dry=(0, .5), taper=(.02, .4), pig=pig, wet=.2)
    d = 1 if math.cos(a) > 0 else -1
    for i in range(n):
        t = .3 + .7 * i / max(1, n - 1); q = pts[int(t * k)]; leaves(S, q[0], q[1], int(R.integers(2, 6)), L * R.uniform(.75, 1.15), D * R.uniform(.7, 1.1), pig, d, wind, int(R.integers(1e9)))

# ---------- grass, reeds, moss ----------
def tuft(S, x, y, n=9, h=26, D=1.5, pig=INK, lean=.3, seed=0, w=1.8, spread=.9):
    R = RNG(seed)
    for i in range(n):
        a = -math.pi / 2 + (R.random() - .5) * spread * 1.6 + lean * .4; l = h * R.uniform(.45, 1.15); bx = x + (R.random() - .5) * n * 1.4; b = R.uniform(.15, .6) * l * (1 if a > -math.pi / 2 else -1)
        S.stroke([(bx, y + R.uniform(0, 2), .8), (bx + math.cos(a) * l * .5, y + math.sin(a) * l * .5, 1), (bx + math.cos(a) * l + b, y + math.sin(a) * l * .92, .1)], w * R.uniform(.6, 1.4), D * R.uniform(.5, 1.15), dry=(0, R.uniform(.2, .8)), taper=(.05, .75), pig=pig, wet=.25)

def reed(S, x, y, h, D=1.4, pig=INK, lean=.2, seed=0, plume=1):
    R = RNG(seed); tx, ty = x + lean * h, y - h
    S.stroke([(x, y, 1), (x + lean * h * .35, y - h * .55, .8), (tx, ty, .4)], 2, D * .9, dry=(0, .4), taper=(.02, .3), pig=pig, wet=.2)
    for i in range(int(R.integers(2, 5))):
        t = R.uniform(.15, .75); px, py = x + lean * h * t * t * 1.05, y - h * t; d = R.choice([-1, 1]); l = h * R.uniform(.25, .5)
        S.stroke([(px, py, .5), (px + d * l * .5, py - l * .45, 1), (px + d * l, py - l * .1 + R.uniform(0, l * .3), .1)], 3, D * R.uniform(.6, 1), dry=(0, .7), taper=(.05, .7), pig=pig, wet=.3)
    if plume:
        for i in range(16):
            t = i / 16; px, py = tx - lean * h * .18 * t, ty + h * .16 * t - 4; S.stroke([(px, py, 1), (px + 6 + lean * 14 + R.uniform(0, 5), py + R.uniform(-3, 7), .3)], 1.5, D * R.uniform(.3, .8), dry=(.2, .8), taper=(.05, .6), pig=pig, wet=.2)

def rock(S, x, y, w, h, D=1.2, pig=INK, seed=0, cov=1., moss=None, base=.45):
    """an angular outline struck in three or four breaths, axe-cut shade on one side, a wash underneath"""
    R = RNG(seed); k = 9; P = []
    for i in range(k): t = i / (k - 1); a = math.pi * (1 - t); r = R.uniform(.82, 1.12); P.append((x + math.cos(a) * w / 2 * r, y - math.sin(a) ** .7 * h * R.uniform(.82, 1.1)))
    m = S.mask(P + [(x + w * .5, y + 4), (x - w * .5, y + 4)], rough=w * .02, cell=max(8, w * .2), seed=seed); 
    if cov: S.cover(m * cov)
    sh = S.grad(y - h, y + 4, .25, 1.) * m * np.clip((S.xs()[None, :] - (x - w * .3)) / (w * .7), .12, 1).astype(np.float32); S.wash(sh, D * base, pig, edge=.5, gran=.5, cell=w * .3, seed=seed)
    i = 0
    while i < k - 1:
        j = min(k - 1, i + int(R.integers(2, 5))); S.stroke([(p[0], p[1], R.uniform(.6, 1.3)) for p in P[i:j + 1]], max(1.6, min(w, h) * .055), D * R.uniform(.9, 1.4), dry=(0, R.uniform(.3, .8)), taper=(.08, .25), pig=pig, sm=True, wet=.35); i = j
    for q in range(int(w / 16) if w > 34 else 0):
        t = R.uniform(.45, .95); a = math.pi * (1 - t); r = R.uniform(.25, .85); sx, sy = x + math.cos(a) * w / 2 * r, y - math.sin(a) ** .7 * h * r; l = R.uniform(.12, .32) * h
        S.stroke([(sx, sy, 1), (sx + l * .45 + R.uniform(-2, 2), sy + l, .5)], max(2, w * .045) * R.uniform(.5, 1.3), D * R.uniform(.25, .6), dry=(.3, 1), taper=(.1, .5), pig=pig, wet=.3, side=.7)
    if moss:
        for q in range(int(w / 5)): t = R.uniform(.1, .9); a = math.pi * (1 - t); S.stroke([(x + math.cos(a) * w / 2 - 1, y - math.sin(a) ** .7 * h + R.uniform(-2, h * .2), .8), (x + math.cos(a) * w / 2 + 2, y - math.sin(a) ** .7 * h + 1, 1)], R.uniform(2, 5), D * R.uniform(.5, 1.1), dry=(0, .3), taper=(.1, .3), pig=moss, wet=.8)
    return P

# ---------- trees ----------
def limb(S, pts, w, D=1.6, pig=WARM, seed=0, dry=(.05, .6), cov=0., bark=1):
    """a branch in one drag of a half-dry brush, thick to thin"""
    R = RNG(seed)
    if cov: 
        q = catmull([(p[0], p[1], p[2] if len(p) > 2 else 1) for p in pts], 4); n = np.gradient(q[:, :2], axis=0); n /= np.hypot(n[:, 0], n[:, 1])[:, None] + 1e-6; o = np.stack([-n[:, 1], n[:, 0]], 1) * (w * .42 * q[:, 2])[:, None]
        S.cover(S.mask(np.vstack([q[:, :2] + o, (q[:, :2] - o)[::-1]])) * cov)
    S.stroke(pts, w, D * .55, dry=dry, taper=(.0, .12), pig=pig, seed=seed, wet=.3, side=.7, jit=w * .05)
    S.stroke([(p[0] - w * .34 * (p[2] if len(p) > 2 else 1), p[1], (p[2] if len(p) > 2 else 1)) for p in pts], w * .34, D, dry=(dry[0], min(1, dry[1] + .2)), taper=(.02, .15), pig=pig, seed=seed + 1, wet=.25, jit=w * .06)
    if bark and w > 9:
        q = catmull([(p[0], p[1], p[2] if len(p) > 2 else 1) for p in pts], w * .55)
        for i in range(1, len(q) - 1):
            for k in range(2):
                o = R.uniform(-.35, .42) * w * q[i, 2]; S.stroke([(q[i, 0] + o - w * .1, q[i, 1] + R.uniform(-3, 3), .6), (q[i, 0] + o, q[i, 1] + w * .1, 1), (q[i, 0] + o + w * .12, q[i, 1] - 1, .5)], max(1.2, w * .07), D * R.uniform(.4, .95), dry=(.1, .6), taper=(.1, .3), pig=pig, wet=.2)

def needles(S, x, y, r, D=1.7, pig=INK, seed=0, n=22, up=1.):
    """a pine pad: fans of fast flicks off a twig, darkest underneath"""
    R = RNG(seed)
    for i in range(n):
        a = -math.pi / 2 + (i / (n - 1) - .5) * 2.7 * up + R.uniform(-.08, .08); l = r * R.uniform(.7, 1.1); S.stroke([(x + math.cos(a) * r * .06, y, .7), (x + math.cos(a) * l * .6, y + math.sin(a) * l * .58, 1), (x + math.cos(a) * l, y + math.sin(a) * l * .9, .2)], max(1., r * .055), D * R.uniform(.5, 1.15), dry=(0, .6), taper=(.03, .4), pig=pig, wet=.15)

def pine(S, x, y, h, D=1.6, pig=INK, wood=WARM, seed=0, lean=.25, pads=9, wash=SAGE, w=None, washD=.35, pr=None):
    R = RNG(seed); w = w or h * .085; k = 7; P = []; a = 0; px = x
    for i in range(k): t = i / (k - 1); P.append((px, y - h * t * .92, (1 - .72 * t))); px += h / k * (lean + math.sin(i * 1.9 + seed) * .42 + R.uniform(-.12, .12))
    limb(S, P, w, D, wood, seed, cov=1.)
    S.stroke([(x - w * .4, y - w * .3, 1), (x - w * 1.3, y + 2, .5), (x - w * 2, y + 4, .2)], w * .4, D, pig=wood, dry=(.1, .6)); S.stroke([(x + w * .35, y - w * .3, 1), (x + w * 1.1, y + 3, .5), (x + w * 1.9, y + 4, .2)], w * .4, D, pig=wood, dry=(.1, .6))
    out = []
    for i in range(pads):
        t = .38 + .62 * (i / (pads - 1)); j = min(k - 2, int(t * (k - 1))); f = t * (k - 1) - j; bx = P[j][0] * (1 - f) + P[j + 1][0] * f; by = P[j][1] * (1 - f) + P[j + 1][1] * f
        d = -1 if (i % 2) else 1; l = h * R.uniform(.2, .44) * (1.15 - .75 * t); ex, ey = bx + d * l, by - h * .03 + R.uniform(-.02, .07) * h
        S.stroke([(bx, by, 1), (bx + d * l * .4, by - h * .05, .8), (bx + d * l * .75, by + h * .01, .6), (ex, ey, .35)], w * .42 * (1.1 - .6 * t), D, dry=(.05, .6), taper=(0, .3), pig=wood, jit=1.2, wet=.25); out.append((bx, by, d, l, ex, ey, t))
    for (bx, by, d, l, ex, ey, t) in out:
        m = 3 + int(l / (h * .1)); r = (pr or h * .085)
        for q in range(m): u = (q + .6) / m; needles(S, bx + (ex - bx) * u * 1.05, by - h * .035 * math.sin(u * 3) + (ey - by) * u + R.uniform(-2, 2), r * R.uniform(.8, 1.2), D * R.uniform(.75, 1.05), pig, int(R.integers(1e9)))
        if washD: mm = np.zeros((S.h, S.w), np.uint8); cv2.ellipse(mm, (int(S.X((bx + ex) / 2) * 16), int(S.Y((by + ey) / 2 - r * .45) * 16)), (int((l * .55 + r * .5) * S.s * 16), int(r * .75 * S.s * 16)), 0, 0, 360, 255, -1, cv2.LINE_AA, 4); S.wash(S.warp(mm.astype(np.float32) / 255, r * .5, r), washD, wash, edge=.4, cell=r)

def branch(S, x, y, a, l, w, D=1.6, pig=WARM, seed=0, depth=3, bend=.5, tips=None, split=2.4, grav=0.):
    """recursive old-wood branching with elbows (plum and cherry habit)"""
    R = RNG(seed); tips = [] if tips is None else tips; k = 4; P = [(x, y, 1)]; an = a
    for i in range(k): an += R.uniform(-bend, bend) * .8 + grav * .1; x += math.cos(an) * l / k; y += math.sin(an) * l / k; P.append((x, y, 1 - .42 * (i + 1) / k))
    if w > 8: limb(S, P, w, D, pig, seed, cov=.0)
    else: S.stroke(P, w, D, dry=(.05, .55), taper=(.0, .08 if depth else .5), pig=pig, jit=.5, wet=.25)
    for p in P[2:]: tips.append((p[0], p[1], depth))
    if depth > 0:
        for i in range(int(split) + (R.random() < split % 1)):
            j = int(R.integers(1, k + 1)) if i else k; branch(S, P[j][0], P[j][1], an + R.uniform(-1, 1) * .95, l * R.uniform(.55, .82), max(1.2, w * R.uniform(.45, .62)), D, pig, int(R.integers(1e9)), depth - 1, bend, tips, split, grav)
    return tips

def dab(S, x, y, r, D=.5, pig=PINK, seed=0, wet=1., bl=.12, n=1):
    """a round wet touch of the brush: pale heart, pooled rim"""
    R = RNG(seed); pad = r * 1.8 + 2; X0, Y0, X1, Y1 = int(max(0, S.X(x - pad))), int(max(0, S.Y(y - pad))), int(min(S.w, S.X(x + pad))), int(min(S.h, S.Y(y + pad)))
    if X1 - X0 < 3 or Y1 - Y0 < 3: return
    yy, xx = np.mgrid[Y0:Y1, X0:X1].astype(np.float32); cx, cy = S.X(x), S.Y(y); a = np.arctan2(yy - cy, xx - cx); ph = R.random(3) * 6.28
    rr = r * S.s * (1 + .16 * np.sin(a * 2 + ph[0]) + .1 * np.sin(a * 3 + ph[1]) + .06 * np.sin(a * 7 + ph[2])); d = np.hypot(xx - cx, (yy - cy) * R.uniform(1, 1.25)) / rr
    soft = max(.08, bl); m = 1 / (1 + np.exp((d - 1) / (soft * .35))); rim = np.exp(-((d - .93) / .1) ** 2) * .55; S.ink((m * (.62 + .3 * d) + rim * m).astype(np.float32) * D * (.86 + .28 * S.tooth[Y0:Y1, X0:X1]), pig, (Y0, X0))

# ---------- wet-in-wet ----------
def bloom(S, env, D=.8, pig=INK, seed=0, cell=60, rim=.8, soft=.10, th=.5, k=1.1, inner=.75, wet=1.):
    """ink let loose in wet paper. env (0..1) says where it wants to go; the water decides the rest: cauliflower edges,
    tide lines where one puddle pushed back into another, edges that are hard here and gone there"""
    R = RNG(seed); h, w = S.h, S.w; s = S.s
    a = noise(h, w, cell * s, R, 5, .55, rot=True); b = noise(h, w, cell * s, R, 5, .55, rot=True); gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    n = cv2.remap(noise(h, w, cell * .8 * s, R, 6, .58, rot=True), gx + (a - .5) * cell * 1.5 * s, gy + (b - .5) * cell * 1.5 * s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    v = env + (n - .5) * k * np.clip(env * 3, 0, 1); sf = soft * (.15 + 3.4 * np.clip(noise(h, w, cell * 1.6 * s, R, 2, rot=True) * 2 - .75, 0, 1) * wet); m = np.clip((v - th) / sf + .5, 0, 1); m = m * m * (3 - 2 * m)
    n2 = cv2.remap(noise(h, w, cell * .55 * s, R, 5, .6, rot=True), gx + (b - .5) * cell * 1.1 * s, gy + (a - .5) * cell * 1.1 * s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    d = m * (1 - inner + inner * np.clip(n2 * 2.6 - .75, 0, 1.6)); hard = np.clip(1.5 - sf / soft, 0, 1)
    for L, q in ((th + .02, 1.), (th + .16, .55), (th + .3, .4)): d += np.exp(-((v - L) / .016) ** 2) * hard * rim * q * np.clip(n2 * 2.2 - .6, 0, 1)
    vv = n2 + (n - .5) * .5  # backruns inside the puddle
    for L in (.42, .56): d += np.exp(-((vv - L) / .012) ** 2) * m * rim * .3 * np.clip(noise(h, w, cell * s, R, 2, rot=True) * 3 - 1.4, 0, 1)
    S.ink((d * D * (.8 + .4 * S.tooth)).astype(np.float32), pig); return m

def ell(S, x, y, rx, ry, p=2.):
    """a soft elliptical field"""
    return np.clip(1 - (np.abs((S.xs()[None, :] - x) / rx) ** p + np.abs((S.ys()[:, None] - y) / ry) ** p), 0, 1).astype(np.float32)

def speckle(S, x, y, rx, ry, n, r=(1, 5), D=2.4, pig=INK, seed=0, hollow=.0):
    """foliage as a shower of small loaded touches, thick at the heart, breaking into flecks at the rim"""
    R = RNG(seed); m = np.zeros((S.h, S.w), np.uint8)
    for i in range(n):
        a = R.random() * 6.28; q = R.random() ** (.55 if hollow else .7) * 1.05; px, py = x + math.cos(a) * q * rx * R.uniform(.8, 1.1), y + math.sin(a) * q * ry * R.uniform(.8, 1.1); k = (r[0] + (r[1] - r[0]) * R.random() ** 2) * (1.25 - .75 * q)
        P = np.array([[math.cos(t) * k * R.uniform(.5, 1.3), math.sin(t) * k * R.uniform(.35, 1.)] for t in np.linspace(0, 6.28, 7)[:-1]]) + (px, py); cv2.fillPoly(m, [np.round((P - (S.x0, S.y0)) * S.s * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    S.wash(m.astype(np.float32) / 255, D, pig, edge=.4, ew=1., gran=.3, cloud=.35, cell=20, seed=seed)

def black_tree(S, x, y, h, D=2.8, seed=0, lean=.0, spread=1., tiers=6, pig=INK, wash=None, r=(1.2, 5), trunk=None, dens=1., drop=.0, crown=1.):
    """a landmark pine as one silhouette: a crooked trunk, limbs thrown out level, foliage in broken flat clouds"""
    R = RNG(seed); w = trunk or h * .08; k = 8; P = []; px = x; bend = R.uniform(0, 6)
    for i in range(k): t = i / (k - 1); P.append((px, y + 3 - t * h * .9, 1.3 - 1.0 * t ** .8)); px += h / k * (lean + .5 * math.sin(i * 1.7 + bend) * (.3 + t))
    S.stroke(P, w, D, dry=(0, .4), taper=(0, .05), pig=pig, jit=w * .05, wet=.35, side=.5)
    for sg in (-1, 1, -1): S.stroke([(x + sg * w * .3, y - w * .7, 1), (x + sg * w * 1.1, y + 1, .6), (x + sg * w * R.uniform(1.6, 2.8), y + 4, .2)], w * .5, D, dry=(0, .6), pig=pig, taper=(0, .5))
    at = lambda t: [np.interp(t * (k - 1), np.arange(k), [p[j] for p in P]) for j in (0, 1)]
    for i in range(tiers):
        t = .36 + .64 * i / max(1, tiers - 1); bx, by = at(t); d = 1 if (i + seed) % 2 else -1; l = h * R.uniform(.26, .46) * (1.25 - .85 * t) * spread * (1.25 if d * lean > 0 else .85); ey = by + h * R.uniform(-.05, .03) + drop * l
        S.stroke([(bx, by, 1), (bx + d * l * .35, by - h * .025, .8), (bx + d * l * .7, by + h * .012, .55), (bx + d * l, ey, .3)], w * .5 * (1.15 - .6 * t), D, dry=(0, .5), taper=(0, .3), pig=pig, jit=w * .06, wet=.3)
        for q, m in ((.42, .7), (.72, 1.), (1., .85)):
            cx, cy = bx + d * l * q + R.uniform(-.02, .02) * h, by - h * .03 + (ey - by) * q; rx, ry = h * R.uniform(.09, .14) * m * crown, h * R.uniform(.026, .042) * m * crown
            if wash and R.random() < .8: dab(S, cx, cy, rx * .7, .45, wash, i, bl=.9)
            speckle(S, cx, cy, rx, ry, int((60 + h * .35) * dens), (r[0], r[1] * h / 240), D * R.uniform(.8, 1.05), pig, seed + i * 7 + int(q * 10))
            for _ in range(8): a = -math.pi / 2 + R.uniform(-1.2, 1.2); q0 = R.uniform(-.8, .8); S.stroke([(cx + q0 * rx, cy, 1), (cx + q0 * rx + math.cos(a) * ry * 1.5, cy + math.sin(a) * ry * 1.7, .2)], 1.6, D, dry=(0, .5), taper=(0, .5), pig=pig, wet=.1)
    return P

def wind_pine(S, P, clouds, D=2.8, w=20, seed=0, pig=INK, wash=None, limbs=(), roots=True):
    """a pine composed by hand: trunk path P [(x, y, pressure)], limbs [(path)], and clouds of needles [(cx, cy, rx, ry)] each
    pulled with a few wide dry strokes, then bitten along the top with needle ticks"""
    from stage import view
    R = RNG(seed)
    if wash:
        for i, (cx, cy, rx, ry) in enumerate(clouds):
            if i % 2 == 0: V = view(S, cx - rx * 1.9, cy - ry * 4.5, cx + rx * 1.9, cy + ry * 4.5); bloom(V, ell(V, cx + rx * .1, cy + ry * .6, rx * 1.05, ry * 2.0, 2.), .6, wash, seed + i, 40, .8, .22)
    S.stroke(P, w, D, dry=(0, .45), taper=(0, .05), pig=pig, jit=w * .06, wet=.35, side=.5)
    for i in range(26): k = R.uniform(0, len(P) - 1.01); j = int(k); f = k - j; px = P[j][0] * (1 - f) + P[j + 1][0] * f; py = P[j][1] * (1 - f) + P[j + 1][1] * f; q = w * .5 * P[j][2]; S.stroke([(px - q * .7, py + R.uniform(-2, 2), 1), (px + q * R.uniform(.2, .9), py + R.uniform(1, 6), .3)], 2, D, dry=(0, .5), pig=pig)
    if roots:
        x, y = P[0][:2]
        for sg in (-1, 1, -1, 1): S.stroke([(x + sg * w * .3, y - w * .8, 1), (x + sg * w * 1.1, y - 1, .6), (x + sg * w * R.uniform(1.6, 3.2), y + 3, .2)], w * .5, D, dry=(0, .6), pig=pig, taper=(0, .5))
    for L in limbs: S.stroke(L, w * .5, D, dry=(0, .5), taper=(0, .25), pig=pig, jit=w * .05, wet=.3)
    for i, (cx, cy, rx, ry) in enumerate(clouds):
        for _ in range(int(4 + rx / 22)): a = R.uniform(-.75, .3); l = R.uniform(.5, 1.05) * rx; oy = R.uniform(-.6, .7) * ry; arc = -ry * R.uniform(.2, .7); S.stroke([(cx + a * rx, cy + oy, .7), (cx + a * rx + l * .5, cy + oy + arc, 1.1), (cx + a * rx + l, cy + oy + R.uniform(-.2, .5) * ry, .6)], ry * R.uniform(.5, .95), D * R.uniform(.7, 1.05), dry=(R.uniform(.05, .4), R.uniform(.7, 1.)), taper=(.12, .35), pig=pig, dryp=1.3)
        for _ in range(int(rx * 1.5)): u = R.uniform(-1, 1); e = math.sqrt(max(0, 1 - u * u)); bx, by = cx + u * rx, cy - e * ry * R.uniform(.1, .9); a = -math.pi / 2 + u * .5 + R.uniform(-.5, .8); l = R.uniform(.45, 1.) * (5 + ry * .42); S.stroke([(bx, by, 1), (bx + math.cos(a) * l, by + math.sin(a) * l, .15)], 1.7, D, dry=(0, .5), taper=(0, .5), pig=pig, wet=.1)
        for _ in range(int(rx * .5)): u = R.uniform(-1.05, 1.05); dab(S, cx + u * rx, cy + R.normal() * ry * .8, R.uniform(.8, 3), D, pig, i, bl=.2)
