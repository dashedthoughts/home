"""Ground, water, sky, mist, timber: things every chapter needs."""
from stage import *

def sky_paper(S, top=.10, pig=INK, topfade=190, clouds=6, cD=.10, seed=1, glow=None):
    """luminous paper: laid fibres, a breath of wash along the very top, a few long wet cloud strokes that never close"""
    R = RNG(seed); W, H = S.x1, S.y1; n = S.noise((170, 420), 4, seed=seed)
    S.wash((S.grad(0, topfade, 1, 0, .8) * np.clip(n * 2 - .3, 0, 1.4)).astype(np.float32), top, pig, edge=0, gran=.35, cloud=.6, cell=140, seed=seed)
    t = S.tooth; S.ink((.022 * (t - .5) + .018).astype(np.float32), WARM); S.ink((np.clip(S.noise(260, 3, seed=seed + 9) - .5, 0, 1) * .05).astype(np.float32), OCHRE)
    if glow: gx, gy, r, D, p = glow; X, Y = np.meshgrid(S.xs(), S.ys()); S.ink((np.exp(-(((X - gx) / r) ** 2 + ((Y - gy) / r) ** 2)) * D).astype(np.float32), p)
    for i in range(clouds):
        x, y = R.uniform(-100, W), R.uniform(.06, .5) * H; l = R.uniform(260, 700); P = [(x + l * j / 5, y + R.uniform(-7, 7) - 10 * math.sin(j / 5 * 3), R.uniform(.5, 1.2)) for j in range(6)]
        S.stroke(P, R.uniform(14, 46), cD * R.uniform(.5, 1.2), dry=(0, .55), taper=(.35, .6), pig=pig, wet=1, bleed=6, seed=int(R.integers(1e9)))

def sun_reserved(S, r, D=.22, pig=INK, halo=3.2, seed=3, body=None):
    """the disc is the paper itself: only the air round it is painted"""
    X, Y = np.meshgrid(S.xs(), S.ys()); d = np.hypot(X, Y); d = S.warp(d.astype(np.float32), 1.6, 40, seed); m = np.clip((d - r) * S.s + .5, 0, 1) * np.exp(-np.clip(d - r, 0, None) / (r * halo * .33)); n = S.noise((60, 160), 4, seed=seed)
    edge = np.clip((r * halo * 1.25 - d) / (r * .8), 0, 1)
    S.wash((m * edge * np.clip(n * 1.8 - .1, 0, 1.5)).astype(np.float32), D, pig, edge=.2, gran=.3, cloud=.4, cell=60, seed=seed)
    if body: col, a, bd, bp = body; k = np.clip((r - d) * S.s + .5, 0, 1).astype(np.float32); S.cover(k * a, col); S.wash(k * (.55 + .6 * n), bd, bp, edge=1.1, ew=3, gran=.35, cloud=.6, cell=50, seed=seed)

def mist(S, w, h, a=.9, seed=1, col=None):
    """a drifting band of bare paper, streaked like a wide damp brush pulled sideways"""
    X, Y = np.meshgrid(S.xs(), S.ys()); n = noise(S.h, S.w, (h * .16 * S.s, w * .35 * S.s), RNG(seed), 4, .55)
    m = np.clip(1 - (X / (w * .5)) ** 2, 0, 1) ** 1.2 * np.exp(-(Y / (h * .3)) ** 2) * np.clip(n * 2.6 - .55, 0, 1); S.cover((np.clip(m, 0, 1) * a).astype(np.float32), col)

def water(S, x0, x1, y0, y1, D=.5, pig=INK, n=60, seed=1, persp=True):
    """water is mostly paper: long level strokes, close together far off, wide apart and heavier near"""
    R = RNG(seed)
    for i in range(n):
        t = R.random() ** 1.3; y = y0 + (y1 - y0) * t; k = .35 + .9 * t if persp else 1; l = R.uniform(40, 200) * k; x = R.uniform(x0 - 30, x1); e = min(1, (x - x0 + 60) / 120, (x1 - x) / 120 + .2)
        if e <= .1: continue
        P = [(x + l * j / 6, y + math.sin(j * 1.7 + i) * 1.1 * k, R.uniform(.4, 1.2)) for j in range(7)]; S.stroke(P, R.uniform(1.2, 4.6) * k, D * R.uniform(.35, 1.2) * e, dry=(R.uniform(0, .3), R.uniform(.3, .95)), taper=(.2, .5), pig=pig, wet=.45)

def base(S, ch, x0=None, x1=None, col=None, yoff=0):
    """the paper of the path itself, laid once under everything"""
    V = view(S, S.x0 if x0 is None else x0, S.y0, S.x1 if x1 is None else x1, S.y1); wx = V.xs()
    V.cover(np.clip((V.ys()[:, None] + gh(ch, wx)[None, :] - yoff - 2) * S.s + .5, 0, 1).astype(np.float32), col)

def drip(S, x, y, l, D=2.2, pig=INK, w=1.6, seed=0):
    R = RNG(seed); S.stroke([(x, y, 1.2), (x + R.uniform(-1, 1), y + l * .5, .6), (x + R.uniform(-1, 1), y + l, .8)], w, D, dry=(0, .15), taper=(0, .02), pig=pig, wet=.6); dab(S, x, y + l, w * R.uniform(.8, 1.3), D, pig, seed)

def road(S, ch, x0, x1, D=2.8, pig=INK, seed=1, wash=.2, w=(4.4, 17.), tint=None, fade=24, ends=(0, 0)):
    """the ground: ONE line. A loaded brush drawn along the road without lifting: its upper edge is exactly where soles stand
    (gh, the same curve the sim walks on), whole from end to end; it swells and thins, and only its lower edge runs dry into
    hairs. Under it a breath of the same ink in water, fading to paper. Nothing else lies level near it, so nothing else can
    be taken for the ground"""
    V = view(S, x0, S.y0, x1, S.y1); R = RNG(seed); s = S.s; xs = V.xs(); d = (V.ys()[:, None] + gh(ch, xs)[None, :]).astype(np.float32); W = V.w
    row = lambda c, o=2: noise(1, W, c * s, R, o)[0]
    lo, hi = w; e = np.ones(W, np.float32)
    if ends[0]: e *= np.clip((xs - x0) / ends[0], 0, 1)
    if ends[1]: e *= np.clip((x1 - xs) / ends[1], 0, 1)
    k = np.clip((row(380) - .30) * 2.6, 0, 1) * .8 + .2 * row(46); wd = (lo + (hi - lo) * k ** 1.4) * e ** .5; dry = np.clip((row(300) - .25) * 1.7, 0, 1) * (.35 + .65 * (1 - k)); top = np.clip(row(26, 3) - .52, 0, 1) * 2.4
    nh = int(44 * s); H = cv2.resize(R.random((int(nh / 1.5) + 2, max(8, int(W / (120 * s))) + 2)).astype(np.float32), (W, nh), interpolation=cv2.INTER_CUBIC); H = np.clip(.75 * H + .25 * cv2.resize(R.random((nh, max(8, int(W / (34 * s))) + 2)).astype(np.float32), (W, nh), interpolation=cv2.INTER_LINEAR), 0, 1)
    Hf = cv2.remap(H, np.repeat(np.arange(W, dtype=np.float32)[None, :], V.h, 0), np.clip(d * s, 0, nh - 1).astype(np.float32), cv2.INTER_LINEAR)
    core = np.maximum(2.4, wd * (.60 - .50 * dry)) * np.minimum(1, e + .15); lip = np.clip((d - top) * s + .5, 0, 1); body = lip * np.clip((core - d) * s * .7 + .5, 0, 1)
    q = (d - core * .7) / np.maximum(wd * (.75 + .9 * dry), 1); hair = lip * np.clip((Hf - .22 - .16 * dry - .52 * np.clip(q, 0, 2) ** 1.3) * 5, 0, 1) * (q < 1.3); hair *= np.clip(1.5 - V.tooth * (.5 + 1.3 * dry), 0, 1)
    f = np.maximum(body * (.84 + .16 * Hf), hair * (.62 + .3 * Hf)) * (.84 + .28 * V.tooth); rim = body * np.exp(-((d - top) / 1.1) ** 2) * .22
    V.ink(((f + rim) * D * (e > 0)).astype(np.float32), pig)
    if wash:
        c = np.clip((row(520) - .34) * 2.6, 0, 1) * e; m = (np.clip(d / 3, 0, 1) * np.exp(-np.clip(d, 0, None) / fade) * (.35 + .65 * c)[None, :]).astype(np.float32); V.wash(m, wash, pig, edge=0, gran=.5, cloud=.7, cell=70, seed=seed + 5)
        if tint: c = np.clip((row(700) - .45) * 3, 0, 1) * e; V.wash((np.clip(d / 6, 0, 1) * np.exp(-np.clip(d - 6, 0, None) / (fade * 1.5)) * c[None, :]).astype(np.float32), tint[1], tint[0], edge=0, gran=.4, cloud=.9, cell=90, seed=seed + 6)

def crag(S, x, sg, gy, pig, R, l=(90, 230)):
    """the bank a bridge springs from: rock pulled down from the line itself, loaded at the lip and dry before the water. sg: which way the gap lies"""
    for i in range(30):
        t = R.random() ** 1.3; a = x + sg * 4 - sg * t * 66; h = R.uniform(*l) * (1 - .72 * t); w = R.uniform(7, 20) * (1 - .4 * t); S.stroke([(a, gy(a) + 3, .55), (a + sg * R.uniform(-3, 7), gy(a) + 3 + h * .35, 1), (a - sg * R.uniform(-4, 12), gy(a) + h, .5)], w, R.uniform(1., 2.5) * (1 - .45 * t), dry=(R.uniform(.05, .4), 1.03), taper=(.02, .5), pig=pig, side=sg * .6, wet=.15, rag=1.3, dryp=.9)
    for i in range(9): a = x - sg * R.uniform(4, 60); y = gy(a) + R.uniform(14, 80); S.stroke([(a, y, .4), (a + sg * R.uniform(8, 22), y + R.uniform(4, 14), 1), (a + sg * R.uniform(20, 34), y + R.uniform(2, 24), .3)], R.uniform(2, 5), 2.2, dry=(0, .9), taper=(.1, .4), pig=pig)

def trunk(S, P, D=2.4, seed=1, roots=((-1, 1.9), (1, 1.7), (-1, 1.15), (1, 1.05)), light=-1, pig=INK, bark=1., side=None):
    """an old trunk, built the way a brush builds one. P [(x, y, width)] from the ground up. The paper of the trunk is left
    bare first; long half-dry pulls run up it, thin on the lit side and loaded on the other, so it is round; the bark is
    broken ticks across them; and its feet are roots that grip, not a cut end"""
    R = RNG(seed); q = catmull([(p[0], p[1], p[2]) for p in P], 3.); n = np.gradient(q[:, :2], axis=0); n /= np.hypot(n[:, 0], n[:, 1])[:, None] + 1e-6; N = np.stack([-n[:, 1], n[:, 0]], 1); N *= np.sign(N[:, :1] + 1e-9); hw = q[:, 2] / 2; m = len(q)
    at = lambda i, o: (q[i, 0] + N[i, 0] * hw[i] * o, q[i, 1] + N[i, 1] * hw[i] * o)
    x, y, w = P[0]
    for sg, l in roots:  # roots first: the trunk stands on them. Each is a few pulls fanned from one shoulder, with paper between
        a = w * .26; L = w * l * .62
        for z in range(4): v = z / 3; S.stroke([(x + sg * a * (.5 + .2 * v), y - w * (.78 - .42 * v), .5), (x + sg * a * (1.25 + .25 * v), y - w * (.34 - .17 * v), 1), (x + sg * (a + L * (.42 + .2 * v)), y - w * (.12 - .07 * v), .7), (x + sg * (a + L * (.8 + .25 * v)), y + 2, .14)], w * R.uniform(.09, .15), D * R.uniform(.75, 1.05), dry=(R.uniform(.05, .3), R.uniform(.8, 1.02)), taper=(.15, .4), pig=pig, side=-.4 * sg * light, wet=.2, rag=1.1)
    body = S.mask(np.vstack([[at(i, -1) for i in range(m)], [at(i, 1) for i in range(m)][::-1]]), rough=w * .035, cell=w * .3); fd = np.clip((y - 3 - S.ys()[:, None]) / (w * .12), 0, 1) * np.clip((S.ys()[:, None] - q[-1, 1]) / (w * .4), 0, 1); S.cover((np.clip(body * 1.05, 0, 1) * fd).astype(np.float32)); S.wash((body * fd * np.clip((y - 2 - S.ys()[:, None]) / (w * .3), 0, 1)).astype(np.float32), .22, pig, edge=.3, cell=w * .6)
    k = max(16, int(w * .55))
    for i in range(k):  # the long pulls
        o = R.uniform(-.96, .96); sh = .5 + .5 * o * -light; a = int(m * R.uniform(0, .45)) if i > k * .3 else 0; b = int(min(m - 1, a + m * R.uniform(.35, 1)))
        if b - a < 8: continue
        I = np.linspace(a, b, 7).astype(int); wob = R.normal() * .05; Z = [at(j, np.clip(o + wob * math.sin(t * 1.3), -1, 1)) + (R.uniform(.75, 1.15),) for t, j in enumerate(I)]
        if R.random() < .5: Z = Z[::-1]
        if R.random() < .32 + .65 * sh ** 1.2: S.stroke(Z, w * R.uniform(.035, .07 + .10 * sh), D * (.45 + .6 * sh), dry=(R.uniform(.1, .4) + .25 * (1 - sh), R.uniform(.85, 1.05)), taper=(.03, .3), pig=pig, wet=.15, rag=1.2, dryp=1.1)
    for o, wd in ((-light * .95, .10), (light * .97, .045)): S.stroke([at(j, o) + (R.uniform(.6, 1.2),) for j in np.linspace(m * .2, m - 1, 9).astype(int)], w * wd, D, dry=(.0, .7), taper=(.02, .1), pig=pig, wet=.25)
    for i in range(int(m * .9 * bark)):  # bark: short breaks across the grain
        j = int(R.integers(int(m * .14) + 1, m - 2)); o = R.uniform(-.85, .8); sh = .5 + .5 * o * -light
        if R.random() > .3 + .6 * sh: continue
        l = w * R.uniform(.05, .16); p0 = at(j, o); S.stroke([(p0[0] - l, p0[1] + R.uniform(-2, 2), .5), (p0[0], p0[1] + l * .35, 1), (p0[0] + l, p0[1] - R.uniform(0, 3), .4)], w * R.uniform(.02, .045), D * R.uniform(.6, 1.05), dry=(.05, .7), taper=(.1, .4), pig=pig, wet=.2)
    for i in range(7):  # toes between the roots, where the bark runs down into the earth
        o = -.8 + 1.6 * (i + R.uniform(.2, .8)) / 7; p0 = at(int(m * .16), o * .8); S.stroke([(p0[0], p0[1], .5), (x + o * w * .46, y - w * .12, 1), (x + o * w * .62, y + R.uniform(0, 3), .3)], w * R.uniform(.06, .12), D * R.uniform(.7, 1), dry=(.1, .8), taper=(.15, .35), pig=pig, wet=.2, rag=1.)
    for sg, l in roots:  # and the light catching the top of each root, the dark under it
        a = w * .34; L = w * l * .55; S.stroke([(x + sg * a * .7, y - w * .2, .8), (x + sg * (a + L * .4), y - w * .03, 1), (x + sg * (a + L * .9), y + 4, .3)], w * .055, D, dry=(0, .6), taper=(.1, .4), pig=pig)
    return at, m, hw

def rope(S, at, m, hw, t, w=11, seed=1, papers=(-.45, .4), tufts=(-.75, 0, .72)):
    """a straw rope tied round a trunk: it leaves the outline on both sides, sags in front and throws its shade on the bark"""
    R = RNG(seed); j = int(m * t); c0 = q0 = at(j, 0); f = lambda o: (q0[0] + hw[j] * o, q0[1] + w * .8 * (1 - o * o)); O = np.linspace(-1.12, 1.12, 13); S.stroke([(f(o)[0], f(o)[1] + w * .75, 1) for o in O], w * .5, 2., dry=(0, .5), taper=(.05, .1), wet=.4)
    for o in tufts:
        x, y = f(o)
        for i in range(6): S.stroke([(x + i - 3, y + w * .3, 1), (x + (i - 3) * 1.7, y + w * 1.2, .8), (x + (i - 3) * 2.2 + R.normal(), y + w * R.uniform(1.7, 2.3), .2)], 1.8, 1.4, dry=(0, .6), pig=OCHRE if i % 2 else INK)
    for o in papers:  # folded paper: two leaves, each hung from the corner of the one above, stirred by the air
        x, y = f(o); y += w * .35; k = w * .5; tl = o * 2 + 1.2
        for q in range(3): a0 = (x + q * k * .62 + tl * q, y + q * k * 1.5); c = [a0, (a0[0] + k * 1.25, a0[1] + k * .35), (a0[0] + k * 1.15 + tl, a0[1] + k * 2.05), (a0[0] - k * .1 + tl, a0[1] + k * 1.7)]; mk = S.mask(c, rough=.3, cell=6); S.cover(np.clip(mk * 1.2, 0, 1), (1., .995, .97)); S.wash(mk, .10 + .1 * (q % 2), INK, edge=1.2, cell=9); S.stroke([c[1] + (.6,), c[2] + (1,), c[3] + (.5,)], 1.1, 1.9, dry=(0, .5), sm=False)
    up, lo = [(f(o)[0], f(o)[1] - w * .5) for o in O], [(f(o)[0], f(o)[1] + w * .5) for o in O]; mk = S.mask(up + lo[::-1], rough=.5, cell=8); S.cover(mk); S.wash(mk, .55, OCHRE, edge=1.2, cell=14); S.wash(mk * 1., .16, INK, edge=1.4, cell=14)
    n = int(np.hypot(*(np.array(f(1.1)) - f(-1.1))) / (w * .55)); T = np.linspace(-1.08, 1.02, n)
    for a in T: p0, p1 = f(a), f(min(1.12, a + 2.2 / n * 1.3)); S.stroke([(p0[0], p0[1] + w * .46, .5), ((p0[0] + p1[0]) / 2, p0[1], 1), (p1[0], p1[1] - w * .46, .5)], w * .16, 2.3, dry=(0, .5), taper=(.1, .2), wet=.2)
    for L in (up, lo): S.stroke([p + (R.uniform(.6, 1.2),) for p in L], 1.6, 2.4, dry=(0, .5), taper=(.03, .06), wet=.2)

def noise1(x, seed, c=90.):
    t = x / c; i = math.floor(t); f = t - i; f = f * f * (3 - 2 * f); h = lambda n: (math.sin(n * 127.1 + seed * 311.7) * 43758.5453) % 1; return h(i) * (1 - f) + h(i + 1) * f

def beam(S, x0, y0, x1, y1, w, D=1.3, pig=WARM, seed=0, cov=1., grain=3, dry=(.05, .5), edge=1., col=None, body=.35):
    """a timber: paper body, one wide dry drag for the grain, two edge lines that do not quite meet"""
    R = RNG(seed); dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy); nx, ny = -dy / l * w / 2, dx / l * w / 2
    if cov: S.cover(S.mask([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]) * cov, col)
    S.stroke([(x0, y0, 1), ((x0 + x1) / 2, (y0 + y1) / 2, 1), (x1, y1, 1)], w * .97, D * body, dry=dry, taper=(.0, .0), pig=pig, wet=.3, side=.8, seed=int(R.integers(1e9)))
    for i in range(grain): o = R.uniform(-.8, .8); a = R.uniform(0, .5); b = a + R.uniform(.2, .5); P = lambda t, j=0: (x0 + dx * t + nx * (o + j), y0 + dy * t + ny * (o + j), 1); S.stroke([P(a), P((a + b) / 2, R.uniform(-.1, .1)), P(b)], max(.8, w * .07), D * R.uniform(.4, .9), dry=(.1, .9), taper=(.2, .5), pig=pig, wet=.2)
    for sgn, h in ((1, 1.1), (-1, .75)):
        a, b = R.uniform(0, .04), 1 - R.uniform(0, .06); S.stroke([(x0 + dx * a + nx * sgn, y0 + dy * a + ny * sgn, 1.1), (x0 + dx * .5 + nx * sgn * R.uniform(.96, 1.04), y0 + dy * .5 + ny * sgn, .7), (x0 + dx * b + nx * sgn, y0 + dy * b + ny * sgn, 1)], max(1.1, min(4, w * .13)) * edge, D * h, dry=(0, .55), taper=(.04, .1), pig=pig, wet=.35)

def tiled_roof(S, x, y, w, h, over=26, D=1.4, pig=INK, seed=0, up=10, holes=0, rows=None, col=None):
    """a hipped tile roof seen square on: a heavy ridge, tile courses as vertical drags, eaves that turn up at the ends"""
    R = RNG(seed); tw = w * .5 - h * .55; bw = w * .5 + over; curve = lambda t, s: (x + s * (tw + (bw - tw) * t ** .8), y - h + h * (t ** 1.5) - (up * max(0, t - .72) / .28 if t > .72 else 0))
    L = [curve(t, -1) for t in np.linspace(0, 1, 14)]; Rr = [curve(t, 1) for t in np.linspace(0, 1, 14)]; eave = [(x - bw + 2 * bw * t, y + (-up * (abs(t - .5) * 2) ** 5) + 2) for t in np.linspace(0, 1, 17)]
    poly = L + eave[1:-1] + Rr[::-1]; m = S.mask(poly, rough=.8, cell=16, seed=seed); S.cover(m, col); X, Y = np.meshgrid(S.xs(), S.ys()); S.wash(m * np.clip(1.15 - (Y - (y - h)) / h * .55, .3, 1.2).astype(np.float32), D * .42, pig, edge=.5, gran=.5, cloud=.8, cell=40, seed=seed)
    n = rows or int(w / 9)
    for i in range(n + 1):
        t = i / n * 2 - 1; 
        if holes and noise1(i * 14, seed + 3) < holes: continue
        S.stroke([(x + t * tw, y - h + 3, .7), (x + t * (tw * .5 + bw * .5), y - h * .42, .9), (x + t * bw * .985, y - up * abs(t) ** 5 - 1, 1.1)], R.uniform(2.2, 4.2), D * R.uniform(.45, 1.1), dry=(R.uniform(0, .3), R.uniform(.3, .9)), taper=(.02, .06), pig=pig, wet=.3)
        S.stroke([(x + t * bw * .985 - 2, y - up * abs(t) ** 5 + 1, .8), (x + t * bw * .985 + 2, y - up * abs(t) ** 5 + 1.4, 1)], 4.5, D * R.uniform(.8, 1.2), dry=(0, .2), taper=(.1, .2), pig=pig, wet=.7)
    S.stroke([(p[0], p[1] + 3, 1 if i not in (0, 16) else .6) for i, p in enumerate(eave)], 4.5, D * 1.1, dry=(0, .4), taper=(.03, .05), pig=pig, wet=.4)
    for q in (L, Rr): S.stroke([(p[0], p[1], .8 + .5 * (i / 13)) for i, p in enumerate(q)], 6.5, D * 1.15, dry=(.05, .5), taper=(.02, .06), pig=pig, wet=.4)
    S.stroke([(x - tw - 6, y - h - 4, 1.2), (x - tw * .5, y - h - 1, .95), (x, y - h - .5, .9), (x + tw * .5, y - h - 1, .95), (x + tw + 6, y - h - 4, 1.2)], 10, D * 1.25, dry=(0, .5), taper=(.01, .02), pig=pig, wet=.4)
    return dict(tw=tw, bw=bw)

def thatch(S, x, y, w, h, D=1.2, pig=WARM, seed=0, over=22, col=None, snow=None):
    """a thatched roof: one swollen shape, combed downward with a split dry brush, shaggy at the eave"""
    R = RNG(seed); bw = w * .5 + over; tw = w * .24
    side = lambda s: [(x + s * (tw + (bw - tw) * t ** 1.05 - 3 * math.sin(t * 3)), y - h + h * t ** 1.18) for t in np.linspace(0, 1, 9)]; L, Q = side(-1), side(1)
    top = [(x - tw, y - h), (x - tw * .4, y - h - 5), (x + tw * .4, y - h - 5), (x + tw, y - h)]; m = S.mask(L[::-1] + top[1:-1] + Q + [(x, y + 7)], rough=1.6, cell=14, seed=seed); S.cover(m, col)
    if snow is None: S.wash(m, D * .3, pig, edge=.6, gran=.5, cloud=.9, cell=40, seed=seed)
    for i in range(int(w * (1.1 if snow is None else .3))):
        t = R.uniform(-1, 1); a = R.random() ** 1.0; b = min(1.06, a + R.uniform(.15, .5)); px = lambda v: x + t * (tw + (bw - tw) * min(1, v) ** 1.05); py = lambda v: y - h + h * v ** 1.18
        S.stroke([(px(a), py(a), .7), (px((a + b) / 2), py((a + b) / 2), 1), (px(b), py(b) + R.uniform(0, 4), .5)], R.uniform(1.5, 5), D * R.uniform(.2, .9), dry=(.2, .95), taper=(.1, .3), pig=pig, wet=.2)
    for i in range(int(w / 3)):
        t = R.uniform(-1, 1); S.stroke([(x + t * bw * .98, y - 3, 1), (x + t * bw + R.uniform(-1, 3), y + R.uniform(4, 10), .3)], R.uniform(1.5, 3.5), D * R.uniform(.5, 1.2), dry=(0, .6), taper=(.0, .4), pig=pig, wet=.25)
    S.stroke([(x - tw - 5, y - h + 2, .8), (x - tw * .4, y - h - 5, 1.1), (x + tw * .4, y - h - 5, 1), (x + tw + 5, y - h + 2, .8)], 7, D * 1.3, dry=(0, .5), taper=(.05, .1), pig=pig, wet=.4)
    for i in range(5): q = (i - 2) / 2.2 * tw; S.stroke([(x + q - 5, y - h - 11, .8), (x + q + 4, y - h + 5, 1)], 3, D * 1.2, dry=(0, .4), taper=(.05, .2), pig=pig); S.stroke([(x + q + 5, y - h - 11, .8), (x + q - 4, y - h + 5, 1)], 3, D * 1.2, dry=(0, .4), taper=(.05, .2), pig=pig)
    S.stroke([p + (1,) for p in L], 3.2, D, dry=(.05, .6), taper=(.05, .1), pig=pig); S.stroke([p + (1.1,) for p in Q], 4.2, D * 1.1, dry=(0, .5), taper=(.05, .1), pig=pig)

def shrine(S, x, y, h=62, D=1.4, seed=0, moss=GREEN, snow=False, lantern=None):
    """a wayside shrine: stone foot, small house, a roof with a bowl of rice before it. Everyone rests here."""
    R = RNG(seed); w = h * .5; rock(S, x, y + 3, w * 1.75, h * .2, D, seed=seed, base=.6); beam(S, x - w * .52, y - h * .17, x + w * .52, y - h * .17, h * .09, D, INK, seed)
    for s in (-1, 1): beam(S, x + s * w * .36, y - h * .19, x + s * w * .36, y - h * .62, h * .07, D, WARM, seed + s)
    m = S.mask([(x - w * .32, y - h * .2), (x + w * .32, y - h * .2), (x + w * .32, y - h * .6), (x - w * .32, y - h * .6)]); S.cover(m); S.wash(m, D * .85, INK, edge=.4, cell=10, seed=seed)
    if lantern: dab(S, x, y - h * .36, h * .1, 1.4, AMBER, seed); S.lift(np.exp(-((np.meshgrid(S.xs(), S.ys())[0] - x) ** 2 + (np.meshgrid(S.xs(), S.ys())[1] - (y - h * .36)) ** 2) / (h * .13) ** 2).astype(np.float32) * .75)
    e = [(x - w * .95, y - h * .6), (x - w * .5, y - h * .7), (x, y - h * .98), (x + w * .5, y - h * .7), (x + w * .95, y - h * .6), (x + w * .5, y - h * .575), (x - w * .5, y - h * .575)]; m = S.mask(e, rough=.6, cell=10, seed=seed); S.cover(m)
    if not snow: S.wash(m, D * .8, INK, edge=.6, gran=.4, cell=12, seed=seed)
    S.stroke([(x - w * .98, y - h * .59, .5), (x - w * .5, y - h * .7, 1), (x, y - h * .99, .8)], h * .06, D * 1.2, dry=(0, .3), taper=(.1, .1)); S.stroke([(x, y - h * .99, .8), (x + w * .5, y - h * .7, 1), (x + w * .98, y - h * .59, .5)], h * .075, D * 1.3, dry=(0, .4), taper=(.05, .1)); S.stroke([(x - w * .9, y - h * .575, .7), (x, y - h * .565, 1), (x + w * .9, y - h * .575, .7)], h * .045, D * 1.1, dry=(0, .4), taper=(.1, .1))
    if moss:
        for i in range(12): S.stroke([(x + R.uniform(-.8, .8) * w - 1, y - R.uniform(-1, 9), .7), (x + R.uniform(-.8, .8) * w, y - R.uniform(-1, 9), 1)], R.uniform(2, 4), .7, pig=moss, wet=.8, dry=(0, .2)) if False else dab(S, x + R.uniform(-.85, .85) * w, y - R.uniform(-2, h * .14), R.uniform(1.2, 2.8), .8, moss, int(R.integers(1e9)))
    S.stroke([(x - 5, y - h * .24, .7), (x, y - h * .215, 1), (x + 5, y - h * .24, .7)], 3.2, D * 1.2); dab(S, x, y - h * .255, 3, .12, INK, seed)  # the bowl

def stone_lantern(S, x, y, h, D=1.3, seed=0, snow=0, light=None, pig=INK, tilt=0.):
    R = RNG(seed); P = lambda a, b: (x + a * h + tilt * b * h, y - b * h); q = lambda *pts: S.mask([P(*p) for p in pts], rough=h * .006, cell=h * .1, seed=seed)
    parts = [q((-.17, 0), (.17, 0), (.13, .08), (-.13, .08)), q((-.065, .07), (.065, .07), (.055, .46), (-.055, .46)), q((-.17, .52), (.17, .52), (.1, .45), (-.1, .45)), q((-.115, .52), (.115, .52), (.105, .71), (-.105, .71)), q((-.25, .72), (-.17, .76), (-.05, .87), (.05, .87), (.17, .76), (.25, .72), (.2, .695), (-.2, .695)), q((-.04, .86), (.04, .86), (.05, .92), (0, 1.), (-.05, .92))]
    X = np.meshgrid(S.xs(), S.ys())[0]
    for i, m in enumerate(parts): S.cover(m); S.wash(m * np.clip(.55 + (X - x) / (h * .2) * .5, .15, 1.2).astype(np.float32), D * .5, pig, edge=.9, ew=1.4, gran=.7, cell=h * .12, seed=seed + i)
    ln = lambda pts, w, d=1.: S.stroke([P(*p) + (R.uniform(.6, 1.2),) for p in pts], w, D * d, dry=(0, .5), taper=(.06, .15), pig=pig, wet=.4); lw = max(1.3, h * .022)
    ln([(-.25, .725), (-.17, .765), (-.05, .87)], lw); ln([(.05, .87), (.17, .765), (.25, .72)], lw * 1.3); ln([(-.25, .72), (0, .69), (.25, .72)], lw * 1.2, 1.2); ln([(.057, .08), (.056, .45)], lw * 1.2); ln([(-.06, .1), (-.055, .44)], lw * .7, .7); ln([(-.17, .525), (0, .51), (.17, .525)], lw); ln([(.11, .52), (.105, .7)], lw); ln([(-.11, .53), (-.105, .7)], lw * .8); ln([(-.17, .02), (.17, .02)], lw * 1.3)
    w = q((-.055, .555), (.055, .555), (.055, .67), (-.055, .67))
    if light: S.cover(w, (1., .93, .74)); S.wash(w, .5, AMBER, edge=.8, cell=6)
    else: S.wash(w, D * 1.1, pig, edge=.3, cell=8)

def sun_pool(S, r, D=.8, pig=GOLD, pig2=OCHRE, seed=3, halo=.0, bite=None, ink=0.):
    """one disc of wet colour: it granulates, backruns, bleeds out at one side and leaves its rim where it dried"""
    X, Y = np.meshgrid(S.xs(), S.ys()); R = RNG(seed); d = S.warp(np.hypot(X, Y).astype(np.float32), r * .022, r * .35, seed, 5); m = np.clip((r - d) * S.s + .5, 0, 1).astype(np.float32); s = S.s
    a = noise(S.h, S.w, r * .7 * s, R, 5, .55); b = noise(S.h, S.w, r * .7 * s, R, 5, .55); gx, gy = np.meshgrid(np.arange(S.w, dtype=np.float32), np.arange(S.h, dtype=np.float32)); n = cv2.remap(noise(S.h, S.w, r * .75 * s, R, 5, .5), gx + (a - .5) * r * .8 * s, gy + (b - .5) * r * .8 * s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    side = np.clip(.62 - (Y * .8 - X * .35) / r * .55, .12, 1.2); q = np.clip(n * 2.5 - .7, 0, 1.4) * side; f = m * (.22 + .9 * q) + m * np.exp(-((r - d) / (r * .018 + .8)) ** 2) * .55 * np.clip(b * 2.4 - .5, 0, 1)
    for L in (.44, .57): f += m * np.exp(-((n - L) / .011) ** 2) * .16 * side * np.clip(b * 3 - 1.2, 0, 1)
    f *= (1 + .5 * (S.tooth - .5)); 
    if bite is not None: f *= np.clip(1 - np.exp(-((Y - bite[0] * r) / (bite[1] * r)) ** 2) * np.clip(a * 2.2 - .2, 0, 1) * 1.1, 0, 1)
    S.ink((f * D).astype(np.float32), pig); S.ink((f * np.clip(n * 3 - 1.5, 0, 1) * D * .8).astype(np.float32), pig2)
    if halo: box = min(-S.x0, S.x1, -S.y0, S.y1); e = np.exp(-np.clip(d - r, 0, None) / (r * .4)) * (1 - m) * np.clip((box - np.maximum(np.abs(X), np.abs(Y)) * 1.0 - 2) / (box * .3), 0, 1) * np.clip((box - np.hypot(X, Y)) / (box * .25), 0, 1) * np.clip(a * 2.6 - 1, 0, 1); S.ink((e * halo * D).astype(np.float32), pig)
    if ink: S.ink((m * np.clip(b * 2.4 - 1.1, 0, 1) * ink).astype(np.float32), INK)
