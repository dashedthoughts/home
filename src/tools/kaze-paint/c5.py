"""Chapter 5, Castle at Daybreak: burned beams with new grass in them, the broken keep against the first light, a long bridge over a
lake that has turned to petals, the cherry tree by the well, and a small house with the kettle on."""
from kit import *
st = Stage(5, 'castle', (.980, .955, .930)); ch = 5
FAR = .17; MID = .32; NEAR = .62; PK = mixp(PINK, ROSE, .06); RS = mixp(PINK, ROSE, .42); GD = mixp(DAWN, GOLD, .35); SOOT = mixp(INK, WARM, .10)

def sky0(S): sky_paper(S, .10, INK, 200, 3, .06, 4, glow=(860, 420, 420, .16, GD)); bloom(S, ell(S, 180, 50, 560, 200), .22, INK, 5, 160, .8, .3); bloom(S, ell(S, 900, 330, 520, 110) * .95, .16, PK, 6, 130, .8, .3)
def sky1(S): sky_paper(S, .12, PK, 280, 3, .05, 9, glow=(640, 420, 520, .22, GD)); bloom(S, ell(S, 1080, 60, 460, 170), .24, PK, 15, 150, .8, .25); bloom(S, ell(S, 160, 220, 380, 120) * .95, .14, INK, 16, 130, .8, .3)
def sky2(S): sky_paper(S, .18, PK, 330, 3, .06, 14, glow=(640, 380, 560, .34, GD)); bloom(S, ell(S, 140, 50, 520, 190), .34, PK, 25, 150, .8, .25); bloom(S, ell(S, 1200, 80, 420, 190), .28, mixp(INK, ROSE, .5), 26, 140, .8, .25)
st.sky(-900, '0', 1280, 760, sky0); st.sky(1900, '1', 1280, 760, sky1); st.sky(4500, '2', 1280, 760, sky2)
st.sprite('sun', 420, 420, 210, 210, 1.1, lambda S: sun_pool(S, 168, 1.0, mixp(GD, ROSE, .30), RS, 23, .6, (.5, .75)))
def refl(S):
    R = S.R
    for i in range(46): t = i / 45; y = 6 + 118 * t; w = 150 * math.sqrt(max(.02, 1 - (t * .92) ** 2)) * R.uniform(.55, 1.05); x = R.uniform(-22, 22); S.stroke([(x - w, y, .4), (x - w * .3, y + R.uniform(-1, 1), 1), (x + w * .4, y, 1), (x + w, y, .4)], R.uniform(2.4, 6.5), R.uniform(.4, .95), dry=(R.uniform(0, .3), R.uniform(.4, .95)), taper=(.15, .3), pig=GD if i % 3 else RS, wet=.6)
st.sprite('refl', 380, 140, 190, 4, 1.1, refl)

def keep(S, x, y, w, tiers, D=2.4, seed=0, pig=SOOT, broken=True):
    """a castle keep: stone skirt, white walls, one roof on another; the top storey is mostly sky"""
    R = RNG(seed); h = w * .42; b = [(x - w * .72, y), (x - w * .56, y - h * .5), (x - w * .5, y - h), (x + w * .5, y - h), (x + w * .56, y - h * .5), (x + w * .72, y)]; m = S.mask(b, rough=1., cell=20, seed=seed); S.cover(m); S.wash(m, D * .3, pig, edge=.9, cell=40, seed=seed)
    for i in range(int(w * .5)): t = R.random(); ww = w * (.7 - .2 * t); a = x + R.uniform(-1, 1) * ww; S.stroke([(a - R.uniform(3, 9), y - h * t, .8), (a + R.uniform(2, 9), y - h * t + R.uniform(-2, 2), 1)], R.uniform(1.4, 3), D * R.uniform(.4, .9), dry=(0, .8))
    yy = y - h; ww = w * .92
    for k in range(tiers):
        hh = w * .30 * (1 - .13 * k); m = S.mask([(x - ww * .5, yy), (x - ww * .49, yy - hh), (x + ww * .49, yy - hh), (x + ww * .5, yy)], blur=.4); S.cover(m); S.wash(m, D * .13, pig, edge=1.2, cell=30, seed=seed + k); n = 5 - k // 2
        for j in range(n): a = x + ww * (.8 * (j + .5) / n - .4); S.stroke([(a, yy - hh * .3, 1), (a, yy - hh * .7, 1)], ww * .045, D * .95, dry=(0, .4), taper=(0, 0))
        rh = w * .17 * (1 - .08 * k); tiled_roof(S, x, yy - hh, ww * 1.02, rh, w * .12 * (1 - .1 * k), D, pig, seed + k, up=w * .06, rows=int(9 - k)); yy -= hh + rh * .86; ww *= .76
    if broken:  # the fire took a corner of it
        for i in range(12): a = x + R.uniform(-.35, .3) * w; S.stroke([(a, yy + w * R.uniform(.1, .24), 1), (a + R.uniform(-6, 6), yy - w * R.uniform(.05, .3), .4)], R.uniform(2, w * .035), D * 1.1, dry=(0, .8), taper=(0, .4))
    return yy

def far(S):
    mountain(S, [(-700, -40), (-520, -110), (-360, -80), (-180, -130), (0, -90), (200, -150), (380, -110), (560, -60)], D=.12, fade=80, seed=3, line=0, folds=3, mist=(-80, 0), pig=mixp(INK, ROSE, .25))
    mountain(S, [(460, -40), (640, -130), (780, -210), (860, -236), (940, -206), (1090, -130), (1280, -80), (1500, -110), (1760, -40)], D=.15, fade=100, seed=12, line=.3, folds=5, cun='hemp', cunD=.3, mist=(-130, -20), pig=mixp(INK, ROSE, .3))
st.layer('far', FAR, .05, -680, -300, 1760, 50, 1.15, far)

def mid(S):
    # the hill and the keep on it, seen from every step of the road
    V = view(S, -640, -420, 300, 60); mountain(V, [(-660, 10), (-480, -40), (-260, -80), (-60, -70), (140, -20), (300, 20)], D=.4, fade=90, seed=24, line=1.1, folds=5, cun='axe', cunD=.7, mist=(-50, 20), dots=50, trees=10, lw=3.4)
    V = view(S, 260, -520, 1080, 60); mountain(V, [(240, 20), (380, -60), (520, -112), (700, -120), (860, -96), (1000, -30), (1100, 20)], D=.44, fade=100, seed=27, line=1.2, folds=6, cun='axe', cunD=.8, mist=(-70, 10), dots=70, trees=12, lw=3.6)
    keep(V, 620, -104, 104, 4, 2., 5); keep(V, 800, -106, 62, 2, 1.8, 9, broken=False); V.stroke([(690, -122, 1), (770, -122, 1)], 14, 1.2, dry=(0, .6), pig=SOOT); keep(V, 480, -98, 54, 1, 1.8, 11, broken=False)
    for x, y, rx, ry, d in ((420, -66, 90, 40, .8), (930, -56, 110, 44, .7), (560, -92, 60, 20, .5)): bloom(V, ell(V, x, y, rx, ry, 1.6), d, PK, int(x), 34, .9, .14)
    # the far shore of the lake, all in flower
    for x, w, h, d in ((1180, 150, 40, .7), (1420, 210, 56, .9), (1700, 180, 46, .7), (1990, 230, 64, .95), (2300, 200, 50, .8), (2540, 160, 50, .7)):
        V = view(S, x - w * 1.4, -160, x + w * 1.4, 60); bloom(V, ell(V, x, -34, w, h, 1.6) * (V.ys()[:, None] < -14) * 1.1, d, PK, int(x + 600), 34, .9, .14); speckle(V, x, -44, w * .6, h * .5, 120, (.8, 3), 1., RS, int(x)); V.stroke([(x - w, -13, .4), (x, -12, 1), (x + w, -13, .3)], 4, 1.1, dry=(.1, .8), wet=.4)
        for i in range(9): V.stroke([(x + V.R.uniform(-w, w * .4), -6 + i * 4, .5), (x + V.R.uniform(-.2, .6) * w, -6 + i * 4, 1), (x + w * V.R.uniform(.5, 1), -6 + i * 4, .4)], V.R.uniform(1.6, 5), d * .6 * (1 - i / 11), dry=(.2, .95), pig=PK, wet=.5)
st.layer('mid', MID, .16, -620, -470, 2660, 60, 1.2, mid)

def blossom(S, tips, n, sp=(20, 14), D=1.2, seed=0, big=(3, 8), dark=.05):
    """blossom by the brushful: wet clouds first, then the petals one by one, then a few black buds"""
    R = RNG(seed); T = tips
    for i in range(max(4, n // 90)): p = T[int(R.integers(len(T)))]; rx = R.uniform(26, 52); V = view(S, p[0] - rx * 1.5, p[1] - rx * 1.2, p[0] + rx * 1.5, p[1] + rx * 1.2); bloom(V, ell(V, p[0], p[1], rx, rx * .62), D * .34, PK, seed + i, 22, .9, .2)
    for i in range(n): p = T[int(R.integers(len(T)))]; k = R.random(); dab(S, p[0] + R.normal() * sp[0], p[1] + R.normal() * sp[1], R.uniform(*big) * (.5 if k < dark else 1), D * (2. if k < dark else R.uniform(.12, .55)), INK if k < dark else (RS if k > .86 else PK), i, bl=.16)
def cherry(S, x, y, h, seed, D=2.7, n=700, lean=0., w=None, big=(2.5, 6.5), limbs=5):
    R = RNG(seed); tips = []; w = w or h * .10; P = [(x, y + 2, 1.35), (x + lean * h * .1 - h * .03, y - h * .14, 1.05), (x + lean * h * .3 + h * .03, y - h * .28, .95), (x + lean * h * .5, y - h * .4, .85)]; trunk(S, [(x, y, w * 1.9)] + [(p[0], p[1], w * p[2] * 1.1) for p in P[1:]], D, seed) if w > 20 else S.stroke(P, w, D, dry=(0, .5), taper=(0, .04), jit=w * .05)
    for i in range(limbs): a = -math.pi / 2 + lean * .4 + (i - (limbs - 1) / 2) * 2.3 / limbs + R.uniform(-.12, .12); q = P[-1] if i % 2 else ((P[-1][0] + P[-2][0]) / 2, (P[-1][1] + P[-2][1]) / 2); branch(S, q[0], q[1], a, h * .30, w * .55, D, INK, seed + i, 4, .5, tips, 2.4, .02)
    blossom(S, tips, n, (h * .055, h * .042), 1.2, seed, big); return tips

def near(S):
    N = lambda x: x * NEAR; R = S.R
    # burned posts of the outer ward, standing in mist
    for i in range(16): x = R.uniform(-600, 1080); h = R.uniform(60, 190); S.stroke([(x, 40, 1.1), (x + R.uniform(-8, 8), -h * .5, 1), (x + R.uniform(-14, 14), -h, .7)], R.uniform(8, 17), R.uniform(.7, 1.5), dry=(0, .8), taper=(0, .2))
    for x, rx, ry, d, p in ((-380, 200, 60, .4, INK), (420, 210, 60, .5, PK), (960, 200, 70, .55, PK)): V = view(S, x - rx - 60, -300, x + rx + 60, 70); bloom(V, ell(V, x, 0, rx, ry, 1.7), d, p, int(x + 900), 50, .9, .16)
    water(S, 1240, 4740, -8, 60, .4, n=110, seed=9, pig=mixp(INK, ROSE, .5))
    for i in range(130): x = R.uniform(1260, 4700); y = R.uniform(-4, 60); l = R.uniform(10, 60); S.stroke([(x, y, .5), (x + l * .5, y, 1), (x + l, y, .5)], R.uniform(2, 6), R.uniform(.3, .9), dry=(0, .8), pig=PK if i % 3 else RS, wet=.6)
    for x, s in ((1900, 150), (2860, 190), (4180, 170)): cherry(S, x, -4, s, int(x), 1.2, 260, .2, big=(2, 5))
st.layer('near', NEAR, .5, -640, -300, 4740, 70, 1.25, near)

st.layers.append(dict(name='dim', f=1, fy=1, im=None, x0=0, y0=0, s=1, q=68, z=0))
def ruin(S):  # what the fire left of the great gate
    x, y = 640, 6; R = S.R; K = dict(grain=0, body=.95, dry=(0, .5)); m = S.mask([(x - 290, y), (x - 270, y - 64), (x - 190, y - 76), (x - 150, y)], rough=2, cell=20); S.cover(m); bloom(S, m * 1.05, 1.1, INK, 3, 30, .7, .1); [S.stroke([(x - 280 + R.uniform(0, 100), y - R.uniform(6, 66), .8), (x - 260 + R.uniform(0, 100), y - R.uniform(6, 66), 1)], 3, 2.2, dry=(0, .8)) for _ in range(22)]
    beam(S, x - 120, y + 4, x - 112, y - 262, 26, 2.8, INK, 3, **K); beam(S, x + 100, y + 4, x + 112, y - 206, 26, 2.8, INK, 4, **K); beam(S, x - 150, y - 232, x + 60, y - 150, 22, 2.8, INK, 5, **K); beam(S, x + 36, y - 176, x + 190, y - 204, 18, 2.8, INK, 6, **K); beam(S, x + 178, y + 6, x + 60, y - 128, 18, 2.8, INK, 7, **K); beam(S, x + 236, y + 4, x + 250, y - 120, 20, 2.8, INK, 8, **K)
    for px, py, n in ((x - 112, y - 262, 14), (x + 112, y - 206, 14), (x + 60, y - 150, 9), (x + 250, y - 120, 12)):
        for q in range(n): S.stroke([(px - 12 + q * 24 / n, py + 6, 1), (px - 12 + q * 24 / n + R.uniform(-5, 5), py - R.uniform(4, 40), .1)], R.uniform(3, 7), 2.8, dry=(0, .8), taper=(0, .6))
    for i in range(60): t = R.random(); dab(S, x - 118 + R.normal() * 10, y - 262 * t, R.uniform(1, 4), 2.6, INK, i)
    for i in range(34): tuft(S, x + R.uniform(-280, 280), y + 2, 7, R.uniform(12, 34), 1.5 if i % 2 else 2.3, GREEN if i % 2 else INK, .3, i, 2.2)
    for i in range(8): px = x + R.choice([-104, 118, 240, 60]) + R.normal() * 8; py = y - R.uniform(20, 160); S.stroke([(px, py, 1), (px + 8, py - 10, .8), (px + 10, py - 20, .4)], 1.8, 1.4, pig=GREEN); [leaf(S, px + 9, py - 14, a, 11, 4.4, 1.3, GREEN) for a in (-.5, -2.4)]
    
st.piece('back', 'ruin', 320, -330, 620, 350, 1.45, ruin)
def keepnear(S):  # the inner ward: the foot of the keep itself, too big for the picture
    # stone by stone, not a wedge: the sides sweep out like a fan as they come down, the light side is bare paper, the far side loaded, the foot gone in mist
    x, y = 1480, 10; R = S.R; H = 206; hw = lambda t, sg: (174 if sg < 0 else 178) + (92 if sg < 0 else 98) * (1 - t) ** 2.3; ts = np.linspace(0, 1, 14)
    m = S.mask([(x - hw(t, -1), y - H * t) for t in ts] + [(x + hw(t, 1), y - H * t) for t in ts[::-1]], rough=2.2, cell=16); S.cover(m); Xs = S.xs()[None, :]; Ys = S.ys()[:, None]
    lit = np.clip((Xs - x + 150) / 400, 0, 1) ** 1.3 * np.clip((y + 6 - Ys) / 70, 0, 1); S.wash((m * lit).astype(np.float32), .62, INK, edge=.15, cell=90)
    t = 0.
    while t < .985:
        h = (22 - 9 * t) * R.uniform(.9, 1.1); t1 = min(1., t + h / H); tm = (t + t1) / 2; a = x - hw(tm, -1) + 2; e = x + hw(tm, 1) - 2; k = 0
        while a < e - 8:
            l = min(R.uniform(16, 50) * (1.15 - .3 * t), e - a); u = float(np.clip((a + l / 2 - x + 190) / 390, 0, 1)); yy = y - H * tm; g = min(1., .25 + t * 2.4); edge = k == 0 or a + l > e - 12
            if R.random() < .30 + .5 * u: S.stroke([(a + 3, yy + R.uniform(-1.5, 1.5), .75), (a + l * .5, yy + R.uniform(-1, 1), 1), (a + l - 3, yy + R.uniform(-1.5, 1.5), .7)], h * R.uniform(.6, .82), (.25 + 1.25 * u * R.uniform(.5, 1.2)) * g, dry=(.05, R.uniform(.5, 1.)), taper=(.06, .12), wet=.35)
            if R.random() < .34 + .55 * u or edge: S.stroke([(a + R.uniform(1, 6), yy + h * .46, .4), (a + l * .55, yy + h * .5 + R.uniform(-1, 1), 1), (a + l - 1, yy + h * .36, .8)] + ([(a + l, yy - h * .3, .4)] if R.random() < .6 else []), R.uniform(1.6, 3.8), (1.1 + 1.5 * u) * g, dry=(0, .8), taper=(.05, .3))
            a += l + R.uniform(1, 3); k += 1
        t = t1
    S.stroke([(x + hw(q, 1) + R.uniform(-1.5, 1.5), y - H * q, .5 + .7 * q) for q in np.linspace(.22, 1, 8)][::-1], 6, 2.7, dry=(.05, .9), taper=(.02, .4)); S.stroke([(x - hw(q, -1), y - H * q, .4 + .6 * q) for q in np.linspace(.45, 1, 6)][::-1], 3, 1.9, dry=(.2, 1.), taper=(.05, .5))
    lit2 = np.clip((Xs - x + 120) / 270, 0, 1) ** 1.2
    m = S.mask([(x - 150, y - 206), (x - 148, y - 268), (x - 60, y - 262), (x + 20, y - 292), (x + 70, y - 250), (x + 152, y - 262), (x + 152, y - 206)], rough=2., cell=12); S.cover(m); S.wash((m * (.12 + .88 * lit2)).astype(np.float32), .5, INK, edge=.7, cell=60); [S.stroke([(x + a, y - 214, 1), (x + a, y - 246, .8)], 11, 2.6, dry=(0, .5), taper=(0, 0)) for a in (-110, -60, 40, 100)]
    tiled_roof(S, x - 60, y - 262, 200, 44, 34, 2.6, SOOT, 4, up=16)
    for i in range(26): a = x + R.uniform(-150, 160); S.stroke([(a, y - 240, 1), (a + R.uniform(-5, 5), y - 252 - R.uniform(4, 30), .8), (a + R.uniform(-10, 10), y - 256 - R.uniform(20, 78), .15)], R.uniform(2.5, 8), 2.7, dry=(.1, 1.), taper=(.05, .5))
    for i in range(17): q = [0, 0, 0, 62, 206][i % 5]; tuft(S, x + R.uniform(-1, 1) * (240 if q == 0 else 178), y - q + 2, 6, R.uniform(10, 24), 1.6, GREEN if i % 3 else INK, .3, i, 2.)
st.piece('dim', 'keep', 1200, -370, 570, 390, 1.35, keepnear)
def shorecherry(S): cherry(S, 2110, 14, 300, 41, 2.8, 900, .35, 30)
st.piece('back', 'shore', 1890, -400, 560, 430, 1.45, shorecherry)
def well(S):
    x, y = 4560, G(5, 4560) + 6; K = dict(grain=0, body=.9, dry=(0, .5)); m = S.mask([(x - 44, y), (x - 42, y - 38), (x + 42, y - 38), (x + 44, y)], cell=16); S.cover(m); bloom(S, m * 1.05, 1.1, INK, 4, 22, .7, .08); [S.stroke([(x - 42 + (q % 2) * 10, y - 6 - q * 9, 1), (x + 42, y - 6 - q * 9, 1)], 2.4, 2.2, dry=(0, .9)) for q in range(4)]; beam(S, x - 50, y - 40, x + 50, y - 40, 10, 2.8, INK, 3, **K)
    for a in (-38, 38): beam(S, x + a, y - 40, x + a, y - 128, 8, 2.8, INK, a, **K)
    beam(S, x - 48, y - 122, x + 48, y - 122, 7, 2.7, INK, 5, **K); tiled_roof(S, x, y - 126, 92, 26, 20, 2.7, INK, 5, up=9, rows=10); dab(S, x, y - 112, 7, 2.6, INK, 2); S.stroke([(x + 3, y - 108, 1), (x + 4, y - 66, 1)], 1.8, 2.4); m = S.mask([(x - 7, y - 66), (x + 15, y - 66), (x + 12, y - 48), (x - 4, y - 48)]); S.cover(m); S.wash(m, 2.2, INK)
st.piece('back', 'well', 4480, -190, 160, 200, 1.5, well)
def welltree(S): cherry(S, 4800, G(5, 4800) + 8, 330, 57, 2.8, 1100, -.5, 34, limbs=6)
st.piece('back', 'welltree', 4460, -470, 640, 510, 1.4, welltree)
def house(S):
    x, y = 6340, G(5, 6340) + 8; K = dict(grain=0, body=.9, dry=(0, .5)); m = S.mask([(x - 130, y), (x - 130, y - 96), (x + 130, y - 96), (x + 130, y)], cell=40); S.cover(m); S.wash(m, .16, GD, edge=1., cell=60)
    m = S.mask([(x - 60, y - 12), (x - 60, y - 84), (x + 60, y - 84), (x + 60, y - 12)]); S.cover(m, (1., .95, .84)); S.wash(m, .5, GD, edge=1.2, cell=40)
    S.stroke([(x - 22, y - 27, 1), (x + 24, y - 27, 1)], 5, 2.6); [S.stroke([(x + a, y - 26, 1), (x + a, y - 13, 1)], 3, 2.5) for a in (-18, 20)]; [S.stroke([(x + a - 5, y - 33, 1), (x + a + 5, y - 33, 1)], 5, 2.3) for a in (-10, 11)]
    for a in (-130, -62, 62, 130): beam(S, x + a, y + 2, x + a, y - 100, 8, 2.7, INK, int(a + 200), **K)
    for a0 in (-126, 66):
        for q in range(5): S.stroke([(x + a0 + q * 15, y - 86, 1), (x + a0 + q * 15, y - 14, 1)], 2, 2.2, dry=(0, .5))
        for q in range(4): S.stroke([(x + a0, y - 14 - q * 24, 1), (x + a0 + 60, y - 14 - q * 24, 1)], 2, 2.2, dry=(0, .5))
    beam(S, x - 164, y - 9, x + 164, y - 9, 9, 2.7, INK, 9, **K); beam(S, x - 136, y - 96, x + 136, y - 96, 8, 2.7, INK, 10, **K); thatch(S, x, y - 94, 270, 106, 2.5, mixp(INK, WARM, .12), 14, 36)
    for i in range(24): dab(S, x + S.R.uniform(-150, 150), y - 108 - S.R.random() * 60, S.R.uniform(2, 4.4), 1., PK, i)
    S.stroke([(x + 150, y, 1), (x + 150, y - 40, 1)], 8, 2.6, dry=(0, .5)); [tuft(S, x + a, y + 2, 7, 22, 2., INK if a % 2 else GREEN, .3, abs(a), 2.) for a in (-190, -175, 171, 186, 200)]
st.piece('back', 'house', 6130, -240, 420, 260, 1.5, house)
def lasttree(S): cherry(S, 6720, G(5, 6720) + 8, 330, 73, 2.8, 1100, -.35, 32, limbs=6)
st.piece('back', 'lasttree', 6440, -470, 600, 500, 1.4, lasttree)

B0, B1 = 2210, 6180
def ground(S):
    R = RNG(77); base(S, 5, x1=B0); base(S, 5, x0=B1); LP = mixp(INK, ROSE, .45)
    road(S, 5, -640, B0 + 6, 2.8, INK, 3, tint=(PK, .3)); road(S, 5, B1 - 6, 7240, 2.8, INK, 5, tint=(PK, .3))
    V = view(S, B0 - 60, 10, B1 + 60, 190); X = V.xs()[None, :]; V.cover((np.clip((V.ys()[:, None] - 17) / 12, 0, 1) * np.clip(np.minimum(X - B0 + 40, B1 + 40 - X) / 40, 0, 1)).astype(np.float32))
    # the lake: paper, long level petal drifts, and the piles standing in their own reflections
    V = view(S, B0 - 30, 20, B1 + 30, 190); water(V, B0, B1, 74, 188, .7, n=90, seed=6, pig=LP)
    for i in range(150): t = R.random(); x = R.uniform(B0, B1 - 60); y = 58 + 130 * t; l = R.uniform(14, 120) * (.4 + t); S.stroke([(x, y, .4), (x + l * .3, y + R.uniform(-1, 1), 1), (x + l * .7, y, 1), (x + l, y, .3)], R.uniform(2, 8) * (.4 + t), R.uniform(.3, 1.1), dry=(R.uniform(0, .4), R.uniform(.6, 1.05)), taper=(.15, .3), pig=[PK, PK, RS][i % 3], wet=.6)
    for i in range(160): t = R.random(); x = R.uniform(B0, B1); y = 58 + 130 * t; S.stroke([(x, y, .7), (x + R.uniform(3, 9) * (.5 + t), y + R.uniform(-1, 1), 1)], R.uniform(2, 4.4) * (.5 + t * .7), R.uniform(.5, 1.5), dry=(0, .3), pig=[PK, RS][i % 2], wet=.5)
    for x in np.arange(B0 + 70, B1 - 30, 172):
        if 4400 < x < 5010: continue
        for o, d in ((0, 2.7), (26, 1.6)): S.stroke([(x + o, G(5, x) + 11, 1), (x + o + 2, 70, 1), (x + o + 1, 104 - o * .5, .95)], 13 - o * .15, d, dry=(0, .5), taper=(0, .04), side=.4)
        S.stroke([(x - 6, G(5, x) + 56, 1), (x + 34, G(5, x) + 24, 1)], 6, 2.2, dry=(0, .7))
        for q in range(9): S.stroke([(x - 8 + R.uniform(-5, 5), 108 + q * 8, .5), (x + 14 + R.uniform(-3, 8), 108 + q * 8, 1)], R.uniform(2, 5), 1.6 * (1 - q / 11), dry=(.1, .9), pig=LP)
        S.stroke([(x - 16, 105, .5), (x, 107, 1), (x + 34, 104, .5)], 2.6, 1.4, dry=(0, .7), pig=LP)
    m = view(S, B0 - 10, -60, B1 + 10, 40); xs = m.xs(); d = m.ys()[:, None] + gh(5, xs)[None, :]; m.cover(((d > -1) & (d < 13)).astype(np.float32))
    a = B0 - 14
    while a < B1 + 10: l = R.uniform(150, 420); [S.stroke([(a + l * t, G(5, a + l * t) + o + R.uniform(-.4, .4), 1) for t in np.linspace(0, 1, 6)], w, D, dry=(R.uniform(0, .12), R.uniform(.15, .3)), taper=(.34, .3), wet=.3) for o, w, D in ((4.2, 7.6, 2.8), (12, 4, 1.6))]; a += l * .42
    m = view(S, B0 - 14, -60, B1 + 14, 40); m.ink((np.clip((m.ys()[:, None] + gh(5, m.xs())[None, :] + .3) * m.s, 0, 1) * np.clip((3.2 - m.ys()[:, None] - gh(5, m.xs())[None, :]) * m.s, 0, 1) * 1.6).astype(np.float32), INK)  # the edge of the planks is whole, wherever the brush ran dry
    for x in np.arange(B0, B1, 21.5): S.stroke([(x, G(5, x) + .5, 1), (x + 1, G(5, x) + 8, 1)], 1.6, 2.8, dry=(0, .4))
    for x, sg in ((B0, 1), (B1, -1)):  # the banks, where the brush came down hard
        crag(S, x, sg, lambda q: G(5, q), SOOT, R)
    # the islet: a hump of earth the bridge rests on, with the well and the old tree
    V = view(S, 4380, -30, 5040, 190); X = V.xs()[None, :]; Y = V.ys()[:, None]; u = (X - 4710) / 300; top = G(5, 4710) + 3 + 116 * np.clip(np.abs(u), 0, 1.2) ** 3. + 5 * (V.noise(40, 3, seed=9) - .5); V.cover((np.clip((Y - top) / 1.5, 0, 1) * (np.abs(u) < 1) * np.clip((112 + 10 * V.noise(60, 2, seed=3) - Y) / 3, 0, 1)).astype(np.float32)); bloom(V, (np.clip((Y - top) / 12, 0, 1) * np.clip((104 - Y) / 78, 0, 1) * np.clip((1 - np.abs(u)) * 5, 0, 1)).astype(np.float32) * .95, .62, SOOT, 15, 70, .7, .14)
    road(S, 5, 4430, 4990, 2.8, INK, 12, w=(7, 14)); water(S, 4360, 5060, 100, 130, 1., n=26, seed=18, pig=LP); [tuft(S, x, G(5, x) + 3, 6, R.uniform(10, 26), 1.6 if i % 2 else 2.4, GREEN if i % 2 else INK, .3, i, 2.) for i, x in enumerate(R.uniform(4440, 4980, 26))]
    for i in range(30): x = R.uniform(1900, 7200); dab(S, x, G(5, x) + R.uniform(-1, 4), R.uniform(1.4, 3), 1.1, [PK, RS][i % 2], i)
st.layer('ground', 1, 1, -640, -70, 7240, 190, 2., ground)

# ---------- sprites ----------
def baluster(S):
    for a in (0, 86, 172): S.cover(S.mask([(a - 4, 4), (a - 4, -40), (a + 4, -40), (a + 4, 4)])); S.stroke([(a, 6, 1), (a, -40, 1)], 8, 2.6, dry=(0, .5), taper=(0, .02)); dab(S, a, -45, 5, 2.7, INK, a, bl=.1)
    for y, w in ((-32, 5.4), (-15, 3.6)): S.stroke([(-6, y, 1), (80, y + .6, 1), (180, y, 1)], w, 2.6, dry=(0, .7), taper=(.01, .02))
st.sprite('rail', 200, 66, 8, 54, 1.6, baluster)
def cbough(S, i):
    tips = []; branch(S, -20, 0, .30 + .12 * i, 150, 15, 2.8, INK, 90 + i, 4, .5, tips, 2.4, .03); branch(S, 60, 16, .75, 90, 9, 2.8, INK, 95 + i, 3, .5, tips, 2.4, .04); blossom(S, tips, 330, (17, 13), 1.3, i + 3, (4, 10), .04)
for i in range(2): st.sprite(f'bough{i}', 620, 480, 90, 80, .95, lambda S, i=i: cbough(S, i))
def burnt(S, i): S.stroke([(0, 30, 1.1), (6 - 14 * i, -90, 1), (12 - 20 * i, -190 + 30 * i, .8)], 34, 3., dry=(0, .7), taper=(0, .1)); [S.stroke([(-4 + q * 3.6 - 20 * i, -140 + 30 * i, 1), (-4 + q * 3.6 - 20 * i + S.R.uniform(-6, 6), -190 + 30 * i - S.R.uniform(0, 44), .1)], 9, 3., dry=(0, .9), taper=(0, .6)) for q in range(9)]; [tuft(S, a, 24, 9, 46, 2.8, INK, .3, a + 90, 3.) for a in (-30, 24, 50)]
for i in range(2): st.sprite(f'burnt{i}', 200, 310, 90, 270, .95, lambda S, i=i: burnt(S, i))
grass_set(st, 2.3, INK, GREEN)
st.sprite('shrine', 90, 90, 45, 80, 2., lambda S: shrine(S, 0, 0, 66, 2.3, 13, PK))
def haiku(S): rock(S, 0, 4, 52, 90, 2.2, seed=23, base=.5); [S.stroke([(-11 + q * 11 + S.R.uniform(-3, 0), -72 + k * 10, .8), (-8 + q * 11 + S.R.uniform(-3, 3), -66 + k * 10, 1)], 2.4, 2.2, dry=(0, .5)) for q in range(3) for k in range(6 - q % 2)]; [dab(S, S.R.uniform(-34, 36), S.R.uniform(-8, 4), 3, 1.1, PK, i) for i in range(16)]
st.sprite('haiku', 120, 120, 58, 106, 1.8, haiku)
def petal(S, i, pig, D): m = S.mask([(-5, 0), (-2, -3.4 + .6 * i), (4, -3), (6, -.6), (4.6, .4), (6, 1.6), (2, 3.2 - .5 * i), (-3, 2)], blur=.4); S.wash(m, D, pig, edge=1.2, cell=5)
for i in range(3): st.sprite(f'petala{i}', 18, 14, 9, 7, 2.2, lambda S, i=i: petal(S, i, PK, .36)); st.sprite(f'petalb{i}', 18, 14, 9, 7, 2.2, lambda S, i=i: petal(S, i, RS, .42))

R = np.random.default_rng(15)
for x in np.arange(B0 + 40, B1 - 120, 172):
    if not (5180 < x < 6060 or 4300 < x < 4990): st.prop('rail', x, 'back', 1, 2, 1, 0, .55, 0)
F = 1.4
for x in (-80, 260, 1020, 1240, 1720): st.prop(f'burnt{R.integers(2)}', x * F, 'front', F, 30, R.uniform(.8, 1.1), R.random() < .5, 1, 0)
for x in (1900, 2380, 2760, 3180, 3700, 4240, 4640, 5060, 6260): st.prop(f'bough{R.integers(2)}', x * F, 'top', F, -34, R.uniform(.9, 1.2), R.random() < .5, 1, .04)
for i in range(110):
    x = R.uniform(-560, 7100)
    if noise1(x, 11, 160) < .5 or B0 - 30 < x < B1 + 20: continue
    st.prop(f'tuft{R.integers(4)}', x, 'back' if R.random() < .6 else 'grass', 1, R.uniform(1, 5), R.uniform(.6, 1.2), R.random() < .5, 1, .2)
st.extra = dict(accent='#d9899b', veil=.55, sun=[[-900, .72, .52, .62, .9], [1900, .60, .42, .95, 1], [4500, .52, .40, 1.15, 1]], refl=[[2300, 4330], [5070, 6050]], reflY=66, water=[[2260, 6100, 66, 178, 1], [1300, 4000, 0, 50, NEAR]], birds=['bird', [[400, 6], [2700, 9], [5000, 7]]], wx=['petala', 'petala', 'petalb'], wrate=6,
    lamps=[[6340, -48, 0, .8, 1, 1]])
# one living soul in a chapter, where the page is otherwise bare
st.cast('angler', tool='rod', s=1.9); st.folk('man', 4180, 'angler', 'vbow', fps=7)
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    if '-s' not in sys.argv: st.sheet([60, 640, 1480, 2150, 2800, 3700, 4650, 5300, 5600, 6400], f'{K}/c5.png')
    if '-p' in sys.argv: st.save()
