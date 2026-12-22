"""Sprites more than one chapter uses: bamboo, grass, birds, wind marks, mist, falling things."""
from land import *

def grass_set(st, D=1.4, pig=INK, tint=None, s=1.5, n=4, h=26, name='tuft'):
    for i in range(n):
        def p(S, i=i):
            if tint: tuft(S, 0, 1, 7, h * 1.05, D * .55, tint, .5, 40 + i, 3.0, 1.2)
            tuft(S, 0, 1, 7 + i * 3, h * (.75 + .2 * i), D, pig, .45, 20 + i, 1.7, 1.05)
        st.sprite(f'{name}{i}', 110, h * 2 + 10, 50, h * 2, s, p)

def falling_leaf(st, name, pig, D=1.5, s=2., n=3, L=15):
    for i in range(n): st.sprite(f'{name}{i}', 26, 14, 13, 7, s, lambda S, i=i: leaf(S, -L / 2, 0, .06 * i, L, L * .24, D, pig, bend=.1 * (i - 1), dry=(0, .3), wet=.6))

def bird_set(st, name='bird', D=1.1, s=2., sz=1., pig=INK):
    """a far bird: two strokes and a body, six wing beats"""
    def p(S, i):
        a = math.cos(i / 6 * 6.28); k = 8 * sz
        for d in (-1, 1): S.stroke([(0, 0, .8), (d * k * .9, -a * k * .55 - k * .25, 1), (d * k * 2, -a * k * .95 + k * .2, .15)], 2.1 * sz, D * (1 if d > 0 else .8), dry=(0, .4), taper=(.05, .5), pig=pig, wet=.4)
        S.stroke([(-k * .5, k * .18, .3), (k * .1, 0, 1), (k * .8, -k * .06, .3)], 2.4 * sz, D, dry=(0, .2), taper=(.2, .4), pig=pig, wet=.5)
    st.sprite(name, 44 * sz, 34 * sz, 22 * sz, 19 * sz, s, p, frames=6)

def heron_set(st, D=1.2, s=1.8, name='heron'):
    """a white heron crossing low: paper body, ink only at the primaries, the bill and the trailing legs"""
    def p(S, i):
        a = math.cos(i / 6 * 6.28); lag = math.sin(i / 6 * 6.28)
        def wing(o, sh):
            tip = (-13 + o * 8, -30 * a - 5); mid = (-2 + o * 5, -16 * a - 7 + 3 * lag); poly = [(7 + o, -3), (mid[0] + 7, mid[1] - 2), tip, (mid[0] - 10, mid[1] + 6), (-8, 1)]; m = S.mask(poly, rough=.8, cell=8, blur=.35); S.cover(m, (1., .99, .97)); S.wash(m, sh, INK, edge=1.2, cell=10)
            for k in range(5): t = k / 4; bx, by = mid[0] + 3 - 12 * t, mid[1] + 1 + 5 * t; S.stroke([(bx, by, .5), (tip[0] - 5 * t, tip[1] + 9 * t, 1)], 2.2, D * (.35 + .75 * (k < 3)), dry=(.1, .7), taper=(.2, .2), wet=.4)
        wing(1.2, .22); m = S.mask([(-14, 1.5), (-4, -3.5), (8, -4), (16, -2.5), (13, 1.5), (2, 3.5), (-8, 3)], blur=.5); S.cover(m, (1., .99, .97)); S.wash(m, .16, INK, edge=1.6, cell=8)
        S.stroke([(12, -2, 1), (17, -6, .8), (21, -5, .8)], 3, .18, dry=(0, .2)); S.stroke([(21, -5.4, 1), (30, -3.6, .2)], 1.7, D, OCHRE and (0, .2), taper=(0, .6)); S.stroke([(20, -6.4, .6), (13, -8.4, 1), (9, -8, .1)], 1.2, D, dry=(0, .3))
        S.stroke([(-12, 1.5, 1), (-27, 3.4, .7), (-32, 3, .3)], 1.1, D * .8, dry=(0, .4)); wing(0, .1)
    st.sprite(name, 92, 90, 46, 48, s, p, frames=6)

def gust_set(st, D=.8, s=1.3, pig=INK):
    """the wind, written: one long loaded sweep that runs dry and lifts off in a curl"""
    for i in range(4):
        R = RNG(60 + i); L = [430, 360, 520, 300][i]; c = [26, 20, 34, 16][i]
        def p(S, L=L, c=c, R=R, i=i):
            P = [(-L + L * t, 14 * math.sin(t * 3.3 + i) * (1 - t * .4) - 10 * t, .35 + .9 * math.sin(math.pi * min(1, t * 1.05)) ** 1.3) for t in np.linspace(0, 1, 9)]; x, y = P[-1][:2]
            for j in range(1, 12): a = j / 11 * 5.1; r = c * (1 - j / 14); P.append((x + math.sin(a) * r, y - (1 - math.cos(a)) * r, max(.2, .95 - j * .055)))
            S.stroke(P, [15, 10, 19, 8][i], D, dry=(.2, .62), taper=(.3, .12), pig=pig, wet=.35, side=.6, seed=60 + i)
            for q in range(3): o = R.uniform(-26, 26); a = R.uniform(.05, .4); S.stroke([(-L * (1 - a) + L * (.55) * t, o + 8 * math.sin(t * 3 + i + q), 1) for t in np.linspace(0, 1, 6)], R.uniform(1.2, 3), D * .8, dry=(.2, .95), taper=(.3, .6), pig=pig, wet=.2)
        st.sprite(f'gust{i}', L + 90, 150, L + 20, 100, s, p)

def mists(st, col=None, a=.92):
    for i in range(3): st.sprite(f'mist{i}', [760, 620, 900][i], [120, 90, 150][i], [380, 310, 450][i], [60, 45, 75][i], .55, lambda S, i=i: mist(S, [740, 600, 880][i], [112, 84, 140][i], a, 11 + i, col))

def ripples(st, pig=INK, D=.7, s=1.3):
    for i in range(4): st.sprite(f'rip{i}', 170, 14, 85, 7, s, lambda S, i=i: [S.stroke([(-60 + 22 * j + i * 4, (j % 2) * 1.6 + k * 4 - 2, .4 + .8 * ((j + i + k) % 3 == 0)) for j in range(6)], [3.2, 2.2, 4, 1.6][i] * (1 - .4 * k), D, dry=(.05, .7), taper=(.3, .5), pig=pig, wet=.5) for k in range(1 + i % 2)])

def smoke_set(st, D=.34, s=.9, pig=INK):
    for i in range(3): st.sprite(f'smoke{i}', 90, 90, 45, 45, s, lambda S, i=i: S.wash(S.warp(np.exp(-((np.meshgrid(S.xs(), S.ys())[0] / 17) ** 2 + (np.meshgrid(S.xs(), S.ys())[1] / 14) ** 2))
        .astype(np.float32), 9, 26, 5 + i), D, pig, edge=.8, cloud=.8, cell=24, seed=i))

def bamboos(st, prefix, n, h, w, D, pig, lpig, s, leafD, L, seed=0, side=1.5, start=.28, wsp=250, ghost=None, dens=1., cov=0., tone=.55):
    """whole stalks, foliage included, each its own habit: where it leans, how high the leaves begin, which side is bare"""
    for i in range(n):
        def p(S, i=i):
            R = RNG(seed + i * 17); W = w * R.uniform(.8, 1.2); H = h * R.uniform(.9, 1.02); P = culm(S, 0, 0, H, W, D, pig, seed=seed + i, lean=R.uniform(-.035, .035), curve=R.uniform(-.05, .06), cov=cov, tone=tone); pref = 1 if i % 2 else -1
            for j, q in enumerate(P):
                t = -q[1] / H
                if t < start + R.uniform(-.08, .1) or R.random() > .42 * dens: continue
                d = pref if R.random() < .68 else -pref; a = -.55 * R.uniform(.4, 1.5); a = a if d > 0 else math.pi - a; l = L * R.uniform(.8, 2.)
                if ghost: spray(S, q[0], q[1] + 8, a + .25 * d, l * .9, int(R.integers(2, 4)), L * 1.1, leafD * .3, ghost, int(R.integers(1e9)), .4)
                spray(S, q[0], q[1], a, l, int(R.integers(2, 5)), L, leafD * R.uniform(.7, 1.15), lpig, int(R.integers(1e9)), .35)
        st.sprite(f'{prefix}{i}', wsp, h * 1.08 + 20, wsp / 2, h * 1.08, s, p)

# ---------- the country between chapters ----------
def terraces(S, cx, base, w, levels, h, D=1.2, fill=GOLD, fD=.5, pig=INK, seed=0, flood=.35, curl=.10, narrow=.55, lw=3.):
    """a hillside cut into steps: every step a long loaded contour, its field a wash or bare paper where water stands"""
    R = RNG(seed); X = S.xs(); prev = None
    for i in range(levels):
        t = i / max(1, levels - 1); ww = w * (narrow + (1 - narrow) * t); y0 = base - h * (1 - t ** .82); a = h / levels * R.uniform(.5, 1.1); f1, f2 = R.uniform(.006, .012), R.uniform(0, 6); sx = cx + R.uniform(-.06, .06) * w
        yy = lambda x, y0=y0, a=a, f1=f1, f2=f2, ww=ww, sx=sx: y0 + a * math.sin(x * f1 + f2) * .5 + a * .3 * math.sin(x * f1 * 2.7 + f2 * 2) + curl * h * ((x - sx) / ww) ** 2
        L, Rr = sx - ww, sx + ww; step = h / levels * (.6 + 1.0 * t)
        pts = [(L + (Rr - L) * j / 24, yy(L + (Rr - L) * j / 24)) for j in range(25)]
        m = S.mask(pts + [(p[0], p[1] + step * 2.2 + 3) for p in pts[::-1]], blur=.6); e = np.clip(np.minimum(X - L, Rr - X) / (w * .22), 0, 1)[None, :]
        S.cover((m * e).astype(np.float32)); wet = R.random() < flood
        if not wet: Y = S.ys()[:, None]; S.wash((m * e * np.clip(1.15 - (Y - y0) / (step * 1.7), .15, 1)).astype(np.float32), fD * R.uniform(.6, 1.2), fill, edge=.4, gran=.5, cloud=.9, cell=70, seed=seed + i)
        S.stroke([(p[0], p[1], R.uniform(.6, 1.15) * (.35 + .65 * min(1, (p[0] - L) / (w * .2), (Rr - p[0]) / (w * .2)))) for p in pts], lw * (.6 + .9 * t), D * R.uniform(.7, 1.1), dry=(R.uniform(.05, .4), R.uniform(.6, 1.)), taper=(.12, .2), pig=pig, wet=.3, side=-.4)
        if wet:
            for _ in range(5): x = R.uniform(L + w * .1, Rr - w * .3); l = R.uniform(20, 90); y = yy(x) + step * R.uniform(.3, .9); S.stroke([(x, y, .5), (x + l * .5, y, 1), (x + l, y, .4)], R.uniform(1, 2.6), D * .4, dry=(.1, .9), pig=pig, wet=.4)
        else:
            for _ in range(int(ww / 7)): x = R.uniform(L + w * .1, Rr - w * .1); y = yy(x) + step * R.uniform(.2, .8); S.stroke([(x, y, 1), (x + R.uniform(-1, 2), y - R.uniform(3, 7) * (.5 + t), .3)], 1.5, D * R.uniform(.3, .8), dry=(0, .6), pig=mixp(pig, fill, .4), wet=.2)

def rice(S, x, y, n, h, seed=0, D=2.2, pig=INK, ear=GOLD, eD=1.4, lean=.35, spread=30):
    """ripe rice: a sheaf of quick strokes, each ear bowing over with its own weight"""
    R = RNG(seed)
    for i in range(n):
        x0 = x + R.normal() * spread * .35; l = h * R.uniform(.7, 1.1); a = lean * R.uniform(.3, 1.5) + R.normal() * .12; tx, ty = x0 + math.sin(a) * l, y - math.cos(a) * l; S.stroke([(x0, y, 1), ((x0 + tx) / 2 - a * 6, (y + ty) / 2, .8), (tx, ty, .4)], R.uniform(1.4, 2.8), D * R.uniform(.5, 1.05), dry=(0, .5), taper=(.02, .3), pig=pig if i % 3 else mixp(pig, ear, .6), wet=.3)
        d = 1 if a > -.02 else -1; el = h * R.uniform(.24, .4); P = [(tx + d * el * t * .8, ty - el * .16 * math.sin(t * 3) + el * .85 * t * t, 1 - .5 * t) for t in np.linspace(0, 1, 5)]; S.stroke(P, 1.3, D * .7, dry=(0, .5), pig=pig)
        for k in range(9): t = .15 + k / 9 * .85; j = t * 4; p, q = P[int(min(3, j))], P[int(min(3, j)) + 1]; f = j - int(min(3, j)); px, py = p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f; S.stroke([(px, py, .8), (px + d * R.uniform(1, 3), py + R.uniform(2, 5.5), 1)], h * .034 + 1, eD * R.uniform(.7, 1.2), dry=(0, .3), taper=(.1, .4), pig=ear, wet=.5)
    for i in range(n // 2): x0 = x + R.normal() * spread * .4; a = R.uniform(-1, 1); l = h * R.uniform(.3, .6); S.stroke([(x0, y, 1), (x0 + a * l * .4, y - l * .8, .9), (x0 + a * l * .95, y - l * .75, .2)], R.uniform(1.8, 3.4), D * R.uniform(.5, 1), dry=(0, .6), taper=(.02, .5), pig=pig, wet=.3)

def sheaf(S, x, y, h, seed=0, D=2.2, ear=GOLD, eD=1.2):
    """cut rice hung head down over a pole"""
    R = RNG(seed)
    for i in range(int(16)): a = R.uniform(-.34, .34); w = R.uniform(2, 5); c = i % 5 == 0; S.stroke([(x + a * 8, y, .7), (x + a * h * .5, y + h * .5, 1), (x + a * h * .8 + R.uniform(-2, 2), y + h * R.uniform(.8, 1.08), .5)], w, D * R.uniform(.4, .9) if c else eD * R.uniform(.5, 1.2), dry=(R.uniform(0, .3), R.uniform(.5, 1)), taper=(.05, .3), pig=INK if c else ear, wet=.3)
    S.stroke([(x - 6, y + h * .17, .8), (x + 6, y + h * .17, 1)], 3, D, dry=(0, .4))

def rack(S, x0, x1, y, h, seed=0, D=2.6, ear=GOLD, rows=2, gap=17):
    R = RNG(seed)
    for r in range(rows):
        yy = y - h + r * h * .42
        for x in np.arange(x0 + 12, x1 - 8, gap): R.random() < .93 and sheaf(S, x + R.uniform(-2, 2), yy - 2, h * .44, int(R.integers(1e6)), D * .85, ear)
        S.stroke([(x0 - 10, yy + 1, 1), ((x0 + x1) / 2, yy + 2.5, .9), (x1 + 12, yy - 1, .9)], 4.4, D, dry=(0, .6), taper=(.02, .06))
    for x in np.linspace(x0, x1, max(2, int((x1 - x0) / 105) + 1)): S.stroke([(x - 9, y + 3, 1.1), (x + 2, y - h - 14, .8)], 5, D, dry=(0, .5), taper=(.02, .1)); S.stroke([(x + 10, y + 3, 1.1), (x - 3, y - h - 12, .8)], 4.4, D, dry=(.1, .6), taper=(.02, .1))

def small_man(S, x, y, h, D=2.4, lean=.0, walk=None, load=None, hat=True, seed=0, pig=INK, tint=None):
    """a person far away: hat, coat, two legs. Never more than eight strokes"""
    k = h / 40; q = lambda a, b, p=1: (x + a * k + lean * b * k, y - b * k, p); s = math.sin(walk) if walk is not None else 0
    S.stroke([q(0, 16, 1), q(3 * s, 8, .8), q(7 * s, 0, .6)], 4.6 * k, D, dry=(0, .3), taper=(0, .1), pig=pig); S.stroke([q(-1, 16, 1), q(-3 * s, 8, .8), q(-7 * s, 0, .6)], 4.4 * k, D * .9, dry=(0, .4), taper=(0, .1), pig=pig)
    m = S.mask([q(-5, 13)[:2], q(-4.6, 26)[:2], q(-2, 32)[:2], q(3, 32)[:2], q(5, 25)[:2], q(5.6, 13)[:2]], rough=.4 * k, cell=8, blur=.4); S.cover(m); S.wash(m, D * .85, tint or pig, edge=.4, cell=10); S.stroke([q(2, 28, .7), q(6, 22, .8), q(8, 18 + 2 * s, .5)], 2.8 * k, D, dry=(0, .3), pig=pig)
    if hat: S.stroke([q(-9.5, 33.5, .3), q(-3, 38, 1), q(1, 40, 1.1), (q(10, 34, .3))], 4.6 * k, D * 1.1, dry=(0, .25), taper=(.05, .1), pig=pig)
    else: dab(S, q(1, 36)[0], q(1, 36)[1], 3.6 * k, D, pig, 1, bl=.15)
    if load: S.stroke([q(-21, 29, .5), q(0, 32, 1), q(21, 29, .5)], 1.7 * k, D, dry=(0, .3), pig=pig); [(S.stroke([q(a, 29, 1), q(a, 17, 1)], .9 * k, D * .8), dab(S, q(a, 13)[0], q(a, 13)[1], 4.6 * k, D * .8, load, 3, bl=.2)) for a in (-20, 20)]

def person_set(st, s=2.2):
    def walk(S, i): small_man(S, 0, abs(math.cos(i / 6 * 6.283)) * -.8, 40, 2.3, .06, i / 6 * 6.283, seed=i)
    def carry(S, i): small_man(S, 0, abs(math.cos(i / 6 * 6.283)) * -1., 40, 2.3, .08, i / 6 * 6.283, load=OCHRE, seed=i)
    def farm(S, i):  # cutting: down, gather, up
        b = [0, .5, 1., .8][i]; x = 0; k = 1; hx, hy = 6 + 13 * b, -33 + 15 * b
        S.stroke([(0, -17, 1), (-3, -8, .8), (-5, 0, .6)], 4.6, 2.3, dry=(0, .3), taper=(0, .1)); S.stroke([(1, -17, 1), (5, -9, .8), (4, 0, .6)], 4.6, 2.2, dry=(0, .3), taper=(0, .1)); S.stroke([(-1, -16, 1), (1 + 4 * b, -25 + 4 * b, 1.1), (hx - 4, hy + 4, .8)], 10, 2.1, dry=(0, .3), taper=(.05, .1)); S.stroke([(hx - 9, hy + 1 - 2 * (1 - b), .3), (hx - 1, hy - 5, 1), (hx + 1, hy - 5.6, 1.1), (hx + 9.5, hy + 1 + 4 * b, .3)], 4.6, 2.5, dry=(0, .25), taper=(.05, .1)); S.stroke([(hx - 5, hy + 7, .8), (hx - 1, hy + 14, .9), (hx + 4, hy + 17 + 3 * b, .5)], 2.8, 2.3, dry=(0, .3))
    st.sprite('walk', 60, 60, 30, 52, s, walk, frames=6); st.sprite('carry', 70, 60, 35, 52, s, carry, frames=6); st.sprite('farm', 70, 60, 30, 52, s, farm, frames=4)

def crow(S, i, D=2.6):
    b = i * 1.5; S.stroke([(-15, 1 - b * .4, .3), (-5, -5, 1), (5, -9 + b * .3, 1), (10, -13 + b, .7)], 9, D, dry=(0, .3), taper=(.1, .1)); dab(S, 9, -14 + b, 4.4, D, INK, 1, bl=.15); S.stroke([(12, -14.5 + b, 1), (19, -12.5 + b * 1.6, .2)], 3, D, taper=(0, .3)); S.stroke([(-13, 1, .8), (-23, 6, .4)], 5, D, dry=(0, .7)); [S.stroke([(q, -3, 1), (q + 1, 4, .7)], 1.4, D) for q in (-1, 3)]

def cloudsea(S, x0, x1, y, h, seed=0, D=.34, n=7, pig=INK):
    """a sea of mist: paper billows, each one drawn only by the shadow under the one behind it"""
    R = RNG(seed)
    for r in range(3):
        for i in range(n):
            cx = x0 + (x1 - x0) * (i + R.uniform(.1, .9)) / n; rx = (x1 - x0) / n * R.uniform(.7, 1.3); ry = h * R.uniform(.35, .7); cy = y + h * (r * .42 + R.uniform(-.1, .1)); V = view(S, cx - rx * 1.3, cy - ry * 1.5 - h * .9, cx + rx * 1.3, min(S.y1, cy + h * 1.2)); X, Y = np.meshgrid(V.xs(), V.ys()); top = cy - ry * np.sqrt(np.clip(1 - ((X - cx) / rx) ** 2, 0, 1)) * (.8 + .35 * V.noise(rx * .3, 3, seed=seed + i + r * 9)); d = Y - top; ins = np.clip(np.minimum(1 - np.abs(X - cx) / rx, .3) / .3, 0, 1); m = (np.clip(d * V.s * .5 + .5, 0, 1) * ins).astype(np.float32)
            V.cover(m * np.clip(1 - (d - h * .5) / (h * .5), 0, 1).astype(np.float32) * .97); rim = np.exp(-np.clip(-d, 0, None) / (h * .20)) * (d < 0) * ins; V.wash((rim * np.clip(V.noise(rx * .4, 3, seed=seed + 40 + i) * 2 - .5, 0, 1.2)).astype(np.float32), D * R.uniform(.5, 1.1), pig, edge=0, gran=.3, cloud=.6, cell=60, seed=seed + i)

def cedar(S, x, y, h, D=2.2, seed=0, pig=INK, w=None, bare=.35):
    """a cedar: a straight pull upward, then falling strokes shorter toward the top"""
    R = RNG(seed); w = w or h * .17; S.stroke([(x, y, 1.2), (x + R.uniform(-3, 3), y - h * .5, .8), (x + R.uniform(-3, 3), y - h, .2)], h * .035 + 1.5, D, dry=(0, .5), taper=(0, .2), pig=pig)
    n = int(9 + h / 13)
    for i in range(n):
        t = bare + (1 - bare) * (i / n) ** .9; yy = y - h * t; l = w * (1.12 - t) * 1.35 * R.uniform(.6, 1.15)
        for sg in (-1, 1): R.random() < .9 and S.stroke([(x, yy, .7), (x + sg * l * .55, yy + l * .12, 1.1), (x + sg * l, yy + l * R.uniform(.3, .5), .3)], h * .036 + R.uniform(1, 4), D * R.uniform(.55, 1.05), dry=(R.uniform(0, .3), R.uniform(.7, 1.05)), taper=(.05, .4), pig=pig, wet=.4, dryp=1.6)

