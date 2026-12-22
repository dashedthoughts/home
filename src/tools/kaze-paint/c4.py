"""Chapter 4, The Snow Pass: a pale field under an enormous moon, stone lanterns drowned to the shoulders, a dead tree on the open
snow, the rope bridge over a blue gorge, cedars bowed with white, and one hut with one warm window."""
from kit import *
st = Stage(4, 'snow', (.940, .950, .968)); ch = 4
FAR = .17; MID = .32; NEAR = .62; BL = mixp(INK, INDIGO, .55); ICE = mixp(INDIGO, INK, .34); WHITE = (.985, .99, 1.)

def moonsky(S, seed, D=.62, drop=330):
    sky_paper(S, .1, BL, 200, 0, .05, seed); m = S.grad(-40, drop, 1.15, 0, 1.3) * np.clip(.35 + 1.1 * S.noise((210, 420), 4, seed=seed), 0, 1.3); bloom(S, m.astype(np.float32), D, ICE, seed + 1, 190, .35, .34, .3, .9)
def sky0(S): moonsky(S, 4); bloom(S, ell(S, 1130, 60, 420, 170), .40, BL, 5, 140, .8, .25)
def sky1(S): moonsky(S, 9, .56, 300); bloom(S, ell(S, 200, 60, 520, 170), .42, BL, 15, 150, .8, .25); bloom(S, ell(S, 980, 240, 380, 100) * .95, .16, ICE, 16, 120, .8, .3)
def sky2(S): moonsky(S, 14, .78, 380); bloom(S, ell(S, 70, 70, 460, 190), .5, BL, 25, 140, .8, .25); bloom(S, ell(S, 1230, 60, 420, 190), .5, BL, 26, 140, .8, .25)
st.sky(-900, '0', 1280, 760, sky0); st.sky(2350, '1', 1280, 760, sky1); st.sky(4950, '2', 1280, 760, sky2)
def moon(S):
    r = 128; X, Y = np.meshgrid(S.xs(), S.ys()); d = S.warp(np.hypot(X, Y).astype(np.float32), 1.6, 40, 3); k = np.clip((r - d) * S.s + .5, 0, 1).astype(np.float32)
    halo = np.clip(1 - (d - r) / 86, 0, 1) ** 2 * (d > r - 1); S.cover((halo * .42).astype(np.float32), WHITE); S.cover(k * .97, (1., .995, .975)); n = S.noise(74, 4, seed=8); S.wash((k * np.clip(n * 2.6 - 1.15, 0, 1)).astype(np.float32), .26, ICE, edge=.7, gran=.5, cloud=.7, cell=40, seed=5); S.wash(k * .12, .4, ICE, edge=2.4, cell=60, seed=6)
st.sprite('sun', 440, 440, 220, 220, 1.1, moon)

def snowline(S, pts, w, seed=0, sh=.5, a=1.):
    """snow lying along a limb or a roof: a bulging paper shape, with a blue shadow tucked beneath"""
    R = RNG(seed); P = catmull(np.array([(p[0], p[1], 1) for p in pts], float), 5); n = len(P); top = []; bot = []
    for i, p in enumerate(P): t = i / max(1, n - 1); e = math.sin(math.pi * min(1, max(0, t))) ** .45; top.append((p[0], p[1] - w * e * (.75 + .15 * math.sin(i * .5 + seed) + R.uniform(-.06, .06)))); bot.append((p[0], p[1] + w * .16 * math.sin(i * .9 + seed)))
    S = view(S, min(p[0] for p in pts) - w * 2 - 4, min(p[1] for p in pts) - w * 2 - 4, max(p[0] for p in pts) + w * 2 + 4, max(p[1] for p in pts) + w * 2 + 4)
    if S.w < 3 or S.h < 3: return
    m = S.mask(top + bot[::-1], blur=.5); S.cover(m * a, WHITE); S.stroke([(b[0], b[1] - .5, .6 + .5 * R.random()) for b in bot[::3] + [bot[-1]]], max(1.4, w * .22), sh, dry=(0, .6), pig=ICE, wet=.6)
def snowcedar(S, x, y, h, D, seed, w=None):
    cedar(S, x, y, h, D, seed, INK if D > 2 else BL, w or h * .24, bare=.22); R = RNG(seed + 5); w = w or h * .24
    for i in range(int(h / 26)): t = .28 + .7 * i / (h / 26); l = w * (1.1 - t) * 1.25; yy = y - h * t; sg = -1 if i % 2 else 1; snowline(S, [(x - sg * l * .15, yy - 2, 1), (x + sg * l * .5, yy + l * .1, 1), (x + sg * l * .95, yy + l * .36, 1)], 3 + h * .018, i + seed, min(.5, D * .3))

def far(S):
    mountain(S, [(-700, -30), (-560, -110), (-430, -190), (-360, -230), (-300, -196), (-160, -110), (0, -70), (160, -40)], D=.22, fade=110, seed=3, line=.6, folds=7, fold=1., cun='axe', cunD=.5, mist=(-120, -20), lw=2.4, pig=ICE)
    mountain(S, [(240, -40), (380, -160), (470, -270), (540, -350), (590, -372), (640, -336), (720, -230), (840, -150), (1020, -60)], D=.26, fade=150, seed=12, line=.7, folds=9, fold=1.1, cun='axe', cunD=.6, mist=(-190, -50), lw=2.6, pig=ICE)
    mountain(S, [(940, -20), (1080, -90), (1200, -150), (1300, -110), (1460, -60), (1760, -30)], D=.20, fade=80, seed=18, line=.5, folds=4, mist=(-80, 0), pig=ICE)
st.layer('far', FAR, .05, -680, -420, 1760, 50, 1.15, far)

def drift(S, pts, D=.35, seed=0, pig=ICE, fade=60):
    """a snow hill: paper, a loaded blue edge where it turns from the moon, and wind-combed dry strokes"""
    S = view(S, pts[0][0] - 4, min(p[1] for p in pts) - 20, pts[-1][0] + 4, S.y1); R = RNG(seed); P = catmull(np.array([(p[0], p[1], 1) for p in pts], float), 8); xs = S.xs(); ty = np.interp(xs, P[:, 0], P[:, 1]); d = S.ys()[:, None] - ty[None, :]; ins = ((xs > P[0, 0]) & (xs < P[-1, 0]))[None, :]; e = np.clip(np.minimum(xs - P[0, 0], P[-1, 0] - xs) / 60, 0, 1)[None, :]
    k = np.clip(np.minimum(xs - P[0, 0], P[-1, 0] - xs) / (.30 * (P[-1, 0] - P[0, 0])), 0, 1); k = (k * k * (3 - 2 * k))[None, :]
    S.cover((np.clip(d * S.s + .5, 0, 1) * ins * np.clip(1 - (d - 60) / 60, 0, 1) * k).astype(np.float32)); S.wash((np.exp(-np.clip(d, 0, None) / fade) * (d > 0) * ins * k * np.clip(S.noise((fade, 200), 3, seed=seed) * 2.2 - .5, 0, 1.2)).astype(np.float32), D, pig, edge=.2, gran=.3, cloud=.5, cell=70, seed=seed)
    S.stroke([(p[0], p[1], .4 + .9 * R.random()) for p in P[::4]], 3, D * 2.4, dry=(.1, .8), taper=(.15, .3), pig=pig, wet=.4)
    for i in range(int((P[-1, 0] - P[0, 0]) / 42)): l = R.uniform(40, 170); x = R.uniform(P[0, 0], max(P[0, 0] + 1, P[-1, 0] - l)); o = R.uniform(8, fade * 1.6); Q = [(x + l * j / 5, float(np.interp(x + l * j / 5, P[:, 0], P[:, 1])) + o, 1) for j in range(6)]; S.stroke(Q, R.uniform(1.5, 8), D * R.uniform(.3, 1.1), dry=(R.uniform(.2, .6), 1.05), taper=(.2, .4), pig=pig, wet=.3)

def mid(S):
    drift(S, [(-660, -40), (-460, -96), (-240, -60), (0, -90), (240, -46), (420, -10)], .4, 3); [snowcedar(S, S.R.uniform(-630, 380), S.R.uniform(-70, -20), S.R.uniform(60, 130), S.R.uniform(.7, 1.3), i) for i in range(22)]
    V = view(S, 420, -380, 1240, 60); mountain(V, [(420, 0), (520, -110), (620, -196), (690, -240), (760, -200), (880, -110), (1010, -60), (1240, 0)], D=.40, fade=110, seed=27, line=1.2, folds=8, fold=1.1, cun='axe', cunD=.9, mist=(-120, -10), lw=3.4, pig=ICE, trees=8, treeh=16)
    drift(S, [(380, 0), (560, -36), (800, -60), (1040, -30), (1260, -6)], .4, 7)
    # the gorge walls behind the bridge
    V = view(S, 1060, -420, 1800, 60)
    for q, sd in (([(1110, 40), (1200, -70), (1262, -180), (1312, -268), (1342, -284), (1368, -232), (1384, -140), (1392, -60), (1400, 30)], 41), ([(1436, 30), (1446, -70), (1462, -160), (1490, -236), (1536, -262), (1600, -214), (1660, -120), (1760, 20)], 43)): mountain(V, q, D=.42, fade=150, seed=sd, line=1.3, folds=6, fold=1.1, cun='axe', cunD=1., lw=3.8, pig=ICE)
    for i in range(14): x = S.R.uniform(1396, 1440); S.stroke([(x, -190, .6), (x + 2, -80, 1), (x - 2, 40, .7)], S.R.uniform(2, 7), S.R.uniform(.2, .7), dry=(.2, .9), pig=ICE)
    drift(S, [(1700, -10), (1860, -70), (2060, -110), (2240, -76), (2460, -96), (2660, -40)], .42, 11); [snowcedar(S, S.R.uniform(1720, 2640), S.R.uniform(-80, -20), S.R.uniform(70, 150), S.R.uniform(.7, 1.4), 60 + i) for i in range(24)]
st.layer('mid', MID, .16, -620, -400, 2660, 60, 1.2, mid)

def near(S):
    for i in range(9): snowcedar(S, S.R.uniform(-600, 200) if i % 2 else S.R.uniform(300, 1000), 20, S.R.uniform(130, 230), S.R.uniform(1., 1.7), 100 + i)
    for i in range(16): snowcedar(S, S.R.uniform(3000, 3800), 20, S.R.uniform(150, 280), S.R.uniform(.9, 1.8), 130 + i)
    drift(S, [(-660, 10), (-420, -26), (-160, 4), (120, -30), (420, 2), (700, -22), (1000, 6), (1300, -30), (1700, 4), (2050, -28), (2420, 12)], .4, 21)
    drift(S, [(2660, 14), (2950, -30), (3300, 0), (3650, -36), (4000, -4), (4400, -30), (4760, 6)], .4, 22)
    for i in range(24): x = S.R.uniform(-600, 4700); S.stroke([(x, 4, 1), (x + S.R.uniform(-8, 12), -S.R.uniform(16, 50), .2)], 2, 1.3, dry=(0, .7), pig=BL)
st.layer('near', NEAR, .5, -640, -310, 4740, 70, 1.25, near)

st.layers.append(dict(name='dim', f=1, fy=1, im=None, x0=0, y0=0, s=1, q=68, z=0))
LIT = [(560, 74, -.05), (1180, 88, .10), (1430, 60, -.14), (1640, 92, .03), (1900, 70, .12), (4880, 84, -.06), (5360, 70, .1), (5760, 92, 0)]
def lant(S, x, h, tilt, i):
    y = G(4, x) + 14; stone_lantern(S, x, y, h, 2.5, i, snow=1, light=AMBER, tilt=tilt); snowline(S, [(x - 40, y - 8, 1), (x - 10, y - 14, 1), (x + 44, y - 7, 1)], 13, i)
for i, (x, h, t) in enumerate(LIT): st.piece('back', f'lant{i}', x - 70, G(4, x) - 130, 140, 150, 1.5, lambda S, x=x, h=h, t=t, i=i: lant(S, x, h, t, i))
def deadtree(S):
    x, y = 3200, G(4, 3200) + 8; tips = []; trunk(S, [(x, y - 4, 64), (x - 6, y - 24, 44), (x - 8, y - 50, 36), (x + 6, y - 104, 31), (x + 28, y - 156, 22)], 2.8, 9, pig=INK)
    for i, (px, py, a, l, w) in enumerate(((x + 26, y - 148, -1.0, 80, 15), (x + 22, y - 140, -2.0, 70, 13), (x + 2, y - 96, -2.75, 74, 13), (x + 10, y - 112, -.35, 66, 12))): branch(S, px, py, a, l, w, 2.8, INK, 30 + i, 4, .6, tips, 2.3, -.02)
    for p, q in (((x - 6, y - 100), (x + 14, y - 112)),): snowline(S, [p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 2), q], 6, int(p[0]))
    snowline(S, [(x - 60, y), (x, y - 5), (x + 66, y)], 16, 2)
st.piece('back', 'deadtree', 3010, -380, 400, 350, 1.45, deadtree)
def jizo(S):
    for i, x in enumerate((2560, 2604, 2646, 2692, 2736)):
        y = G(4, x) + 8; h = 48 + 6 * (i % 3); m = S.mask([(x - 13, y), (x - 14, y - h * .5), (x - 8, y - h * .68), (x + 8, y - h * .68), (x + 14, y - h * .5), (x + 13, y)], rough=.5, cell=10); S.cover(m); bloom(S, m * 1.05, 2., INK, i, 18, .6, .08); dab(S, x, y - h * .8, 10, 2., INK, i, bl=.1); S.stroke([(x - 9, y - h * .66, 1), (x, y - h * .56, 1.2), (x + 9, y - h * .66, 1)], 7, 1.5, pig=AMBER, dry=(0, .3)); snowline(S, [(x - 11, y - h * .92), (x, y - h * .98), (x + 11, y - h * .92)], 8, i); snowline(S, [(x - 24, y), (x, y - 5), (x + 26, y)], 10, i + 9)
st.piece('back', 'jizo', 2520, -140, 260, 130, 1.5, jizo)
bx0, bx1 = 4050, 4380
def bridge(S):
    K = dict(grain=0, body=.9, dry=(0, .5)); R = S.R; gy = lambda x: G(4, x)
    for x in (bx0 - 6, bx1 + 6):
        for o in (-9, 9): beam(S, x + o, gy(x) + 26, x + o * .7, gy(x) - 92, 10, 2.7, INK, x + o, **K)
        beam(S, x - 22, gy(x) - 80, x + 22, gy(x) - 81, 8, 2.7, INK, x, **K); snowline(S, [(x - 24, gy(x) - 84), (x, gy(x) - 86), (x + 24, gy(x) - 85)], 8, x)
    sag = lambda x, a: gy(x) - a + 40 * (1 - ((x - (bx0 + bx1) / 2) / ((bx1 - bx0) / 2)) ** 2)
    for a, w in ((78, 4.4), (74, 2)): S.stroke([(x, sag(x, a), 1) for x in np.linspace(bx0 - 4, bx1 + 4, 12)], w, 2.6, dry=(0, .6), taper=(.02, .02))
    for x in np.linspace(bx0 + 20, bx1 - 20, 13): S.stroke([(x, sag(x, 76), 1), (x + R.uniform(-3, 3), gy(x) + 2, .8)], 1.7, 2.2, dry=(0, .6))
st.piece('back', 'bridge', bx0 - 50, -170, bx1 - bx0 + 100, 180, 1.45, bridge)
def hut(S):
    x, y = 6130, G(4, 6130) + 8; K = dict(grain=0, body=.9, dry=(0, .5)); m = S.mask([(x - 104, y), (x - 104, y - 88), (x + 104, y - 88), (x + 104, y)], cell=30); S.cover(m); S.wash(m, 1.7, INK, edge=.6, cell=60)
    for q in range(9): S.stroke([(x - 100, y - 6 - q * 10, 1), (x + 100, y - 7 - q * 10, 1)], 7, 2.3, dry=(.1, .8))
    m = S.mask([(x + 10, y - 66), (x + 74, y - 66), (x + 74, y - 24), (x + 10, y - 24)]); S.cover(m, (1., .93, .74)); S.wash(m, 1.0, AMBER, edge=1.2, cell=30, cloud=.6); m = S.mask([(x + 34, y - 24), (x + 35, y - 42), (x + 40, y - 51), (x + 46, y - 42), (x + 48, y - 24)], blur=1.); S.wash(m, 1.5, INK, cell=10)
    for q in range(5): S.stroke([(x + 10 + q * 16, y - 66, 1), (x + 10 + q * 16, y - 24, 1)], 3, 2.6)
    S.stroke([(x + 8, y - 45, 1), (x + 76, y - 45, 1)], 3, 2.6); [S.stroke([(x + 6, y - q, 1), (x + 78, y - q, 1)], 4.6, 2.7) for q in (24, 67)]
    m = S.mask([(x - 74, y), (x - 74, y - 72), (x - 30, y - 72), (x - 30, y)]); S.wash(m, 1.4, INK, cell=30)
    for a in (-104, 104, -8): beam(S, x + a, y + 2, x + a, y - 94, 10, 2.8, INK, a, **K)
    thatch(S, x, y - 86, 226, 104, 2.6, INK, 4, 34); top = [(x + a, y - b) for a, b in ((-150, 94), (-100, 158), (-66, 202), (0, 213), (66, 202), (100, 158), (150, 94))]; bot = [(x + a, y - b) for a, b in ((128, 98), (92, 122), (40, 112), (-6, 130), (-54, 116), (-100, 126), (-126, 98))]
    m = S.mask(top + bot, rough=1.6, cell=14); S.cover(m, WHITE); Y = S.ys()[:, None]; S.wash((m * np.clip((Y - (y - 190)) / 90, 0, 1) * np.clip(S.noise(50, 3, seed=4) * 2 - .6, 0, 1)).astype(np.float32), .5, ICE, edge=.8, cell=40); S.stroke([(p[0], p[1] + 1, S.R.uniform(.5, 1.2)) for p in bot], 5, 1.3, pig=ICE, dry=(0, .5)); S.stroke([(p[0], p[1], S.R.uniform(.4, 1.)) for p in top], 2.4, 1.1, pig=ICE, dry=(0, .8))
    for i in range(16): a = x + S.R.uniform(-130, 130); S.stroke([(a, y - 92, 1), (a, y - 92 + S.R.uniform(8, 26), .1)], 3.4, .7, pig=ICE, dry=(0, .3), taper=(0, .4))
    for q in range(12): dab(S, x + 128 + (q % 4) * 11 + 5 * (q // 4), y - 7 - 10 * (q // 4), 5.6, 2.2, INK, q, bl=.1)
    snowline(S, [(x + 118, y - 34), (x + 144, y - 40), (x + 176, y - 32)], 9, 3); snowline(S, [(x - 170, y + 1), (x - 60, y - 6), (x + 60, y - 4), (x + 200, y + 1)], 14, 5)
st.piece('back', 'hut', 5930, G(4, 6130) - 240, 420, 260, 1.5, hut)
def lastpine(S):
    x, y = 6960, G(4, 6960) + 8; q = lambda a, b, p=1: (x + a, y - b, p); C = [(x - 150, y - 176, 56, 13), (x - 78, y - 226, 48, 14), (x + 40, y - 206, 60, 14), (x - 20, y - 282, 54, 15), (x + 66, y - 140, 50, 12), (x - 130, y - 112, 48, 11), (x + 30, y - 262, 36, 11)]
    wind_pine(S, [q(0, -3, 1.35), q(8, 50, 1.1), q(-10, 104, .95), q(-34, 156, .8), q(-30, 212, .6), q(-14, 270, .35)], C, 2.8, 28, 51, limbs=[[q(-10, 98, 1), q(-62, 100, .7), q(-124, 106, .35)], [q(-30, 146, 1), q(-84, 164, .7), q(-146, 170, .35)], [q(-20, 126, 1), q(20, 128, .7), q(62, 132, .35)], [q(-34, 170, 1), q(0, 192, .7), q(38, 198, .35)], [q(-30, 206, 1), q(-54, 216, .6), q(-78, 220, .3)]])
    for i, (cx, cy, rx, ry) in enumerate(C): snowline(S, [(cx - rx * .95, cy - ry * .1), (cx - rx * .2, cy - ry * .75), (cx + rx * .95, cy - ry * .15)], ry * 1.15, i)
    snowline(S, [(x - 80, y), (x, y - 6), (x + 90, y)], 18, 3)
st.piece('back', 'lastpine', 6730, G(4, 6960) - 340, 400, 355, 1.45, lastpine)

def swell(S, x, y, l, D, seed):
    """a snow hill below the road: no edge at all, only the blue it holds on the side away from the moon"""
    X = S.xs()[None, :]; u = (X - x) / l; k = np.clip(np.sin(np.pi * np.clip(u, 0, 1)), 0, 1) ** 1.4; d = S.ys()[:, None] - (y - 14 * np.sin(np.pi * np.clip(u, 0, 1)) * (1 + .4 * np.cos(5 * u))); S.wash((np.clip(d / 9, 0, 1) * np.exp(-np.clip(d, 0, None) / 20) * k).astype(np.float32), D, ICE, edge=0, gran=.3, cloud=.6, cell=70, seed=seed)
def ground(S):
    R = RNG(77); base(S, 4); c0, c1 = bx0 + 2, bx1 - 2
    # snow: a blue-black lip where the crust breaks, then drifts that are nothing but their own shadows
    for a, b, sd in ((-640, c0, 3), (c1, 7540, 5)):
        V = view(S, a, -90, b, 190); n = int((b - a) / 520)
        for r in range(2):
            for i in range(n): l = R.uniform(380, 640); x = a + (b - a - l) * (i + R.uniform(0, .5)) / n; y = G(4, x + l / 2) + 70 + r * 50 + R.uniform(-8, 12); swell(V, x, y, l, .34, sd * 100 + i + r * 40)
        road(S, 4, a, b, 2.7, BL, sd, wash=.34, w=(4.5, 11), fade=30)
    for i in range(26): x = R.uniform(-600, 7400); y = G(4, x) + 3; S.stroke([(x, y, 1), (x + R.uniform(-4, 10), y - R.uniform(10, 26), .2)], 1.8, 2.3, dry=(0, .6), pig=INK)
    for i in range(38): x = 1960 + i * 13; y = G(4, x) + 14 + 3 * math.sin(i * .4) + (i % 2) * 5; dab(S, x, y, 2.6, 1., BL, i)  # the fox went this way first
    # the bridge deck, and under it only blue air
    V = view(S, c0 - 60, S.y0, c1 + 60, S.y1); wob = 16 * (noise(V.h, 1, (26 * S.s, 1), R, 3) - .5); X = V.xs()[None, :]; mv = (np.clip((X - c0 - 14 - wob) / 5, 0, 1) * np.clip((c1 - 14 + wob - X) / 5, 0, 1)).astype(np.float32); d = V.ys()[:, None] - G(4, 4200)
    V.C *= (1 - mv).reshape(mv.shape + (1,) * (V.C.ndim - 2)); V.A *= (1 - mv)[..., None]; g = (mv * np.clip(d / 26, 0, 1)).astype(np.float32); V.cover(g); V.wash((g * np.clip(1.3 - d / 170, .1, 1.2) * np.clip(V.noise((50, 160), 3, seed=6) * 2 - .3, .15, 1.2)).astype(np.float32), .8, ICE, edge=.3, gran=.5, cloud=.8, cell=70, seed=61)
    for x, sg in ((c0, 1), (c1, -1)):
        crag(S, x, sg, lambda q: G(4, q), BL, R)
    for x in np.arange(c0 - 8, c1 + 10, 14.5): y = G(4, x); S.cover(S.mask([(x, y), (x + 12, y), (x + 12, y + 7), (x, y + 7)])); S.stroke([(x, y + 4, 1), (x + 12.5, y + 4 + R.uniform(-1, 1), 1)], 7.5, 2.7, dry=(0, .5), taper=(0, .02)); snowline(S, [(x, y + 1), (x + 6, y), (x + 12, y + 1)], 3, int(x), .2)
    for o, w in ((2.4, 4.2), (11, 3)): S.stroke([(x, G(4, x) + o, 1) for x in np.linspace(c0 - 14, c1 + 14, 9)], w, 2.7, dry=(0, .35), taper=(0, 0))
st.layer('ground', 1, 1, -640, -140, 7540, 190, 2., ground)

# ---------- sprites ----------
def bent(S, i):  # bamboo that has bowed to the snow
    P = [(0, 8, 1.1), (6, -120, 1), (30, -240, .85), (90, -330, .65), (170, -352, .45), (240, -300, .3), (286, -210, .18)]
    if i: P = [(p[0] * .8 + 8, p[1] * .86, p[2]) for p in P]
    S.stroke(P, 13, 2.5, dry=(0, .5), taper=(0, .1), side=.7); Q = catmull(np.array(P, float), 40)
    for p in Q[1::1]: S.stroke([(p[0] - 5, p[1], 1), (p[0] + 5, p[1] - 1, 1)], 3, 2.7)
    for j, p in enumerate(Q[len(Q) // 2:]): leaves(S, p[0], p[1], 5, 46, 2.7, INK, 1, .5, j + i * 20, spread=1.2)
    for a, b in ((.5, .72), (.7, .95)): seg = Q[int(a * len(Q)):int(b * len(Q)) + 1]; len(seg) > 1 and snowline(S, [(p[0], p[1] - 2) for p in seg], 14, int(a * 10))
for i in range(2): st.sprite(f'bend{i}', 420, 420, 60, 405, 1.2, lambda S, i=i: bent(S, i))
def lampsp(S): m = S.mask([(-11, 4), (11, 4), (13, 34), (-13, 34)], rough=.5, cell=8); S.cover(m, (1., .95, .8)); S.wash(m, .9, AMBER, edge=1.2, cell=14); S.stroke([(-13, 3, 1), (13, 3, 1)], 5, 2.8); S.stroke([(-14, 35, 1), (14, 35, 1)], 4.6, 2.8); [S.stroke([(q, 4, 1), (q * 1.15, 34, 1)], 1.8, 2.5) for q in (-11, 0, 11)]; S.stroke([(0, 2, 1), (0, -9, 1)], 1.8, 2.4); snowline(S, [(-14, 1), (0, -1), (14, 1)], 6, 1)
st.sprite('lamp', 44, 60, 22, 12, 2., lampsp)
def post(S): S.stroke([(0, 6, 1.1), (3, -80, 1), (4, -168, .9)], 9, 2.7, dry=(0, .4), taper=(0, .02)); S.stroke([(8, -164, 1), (-18, -170, 1), (-46, -160, .5)], 6, 2.7, dry=(0, .4)); snowline(S, [(-44, -164), (-18, -174), (10, -169)], 7, 2); snowline(S, [(-24, 6), (0, 0), (28, 6)], 11, 3)
st.sprite('post', 100, 200, 60, 186, 1.6, post)
def sbough(S, i): seg = [(-20, 6 + 20 * i, 1), (90, 26, .8), (220, 66, .3)]; S.stroke(seg, 11, 2.8, dry=(0, .5)); [needles(S, S.R.uniform(0, 250), 34 + S.R.uniform(-8, 46), S.R.uniform(26, 44), 2.8, INK, i * 40 + k, 26) for k in range(12)]; snowline(S, [(p[0], p[1] - 3) for p in seg], 13, i); [snowline(S, [(a, 44 + a * .12), (a + 26, 40 + a * .12), (a + 54, 48 + a * .12)], 10, a) for a in (20, 96, 170)]
for i in range(2): st.sprite(f'bough{i}', 420, 260, 60, 50, .95, lambda S, i=i: sbough(S, i))
def fdrift(S, i): drift(S, [(-300, 70), (-120, 10 - 14 * i), (90, -4 + 10 * i), (300, 70)], .7, 70 + i, fade=60); [S.stroke([(x, 24, 1), (x + S.R.uniform(-12, 26), -S.R.uniform(20, 90), .2)], 3, 2.7, dry=(0, .6)) for x in S.R.uniform(-140, 140, 12)]
for i in range(2): st.sprite(f'drift{i}', 620, 200, 310, 120, .95, lambda S, i=i: fdrift(S, i))
grass_set(st, 2.3, INK, None, h=22)
st.sprite('shrine', 100, 100, 50, 88, 2., lambda S: (shrine(S, 0, 0, 66, 2.3, 9, ICE), snowline(S, [(-34, -48), (0, -70), (34, -48)], 9, 4), snowline(S, [(-40, 2), (0, -4), (40, 2)], 10, 6)))
def haiku(S): rock(S, 0, 4, 54, 94, 2.2, seed=19, base=.5); [S.stroke([(-11 + q * 11 + S.R.uniform(-3, 0), -72 + k * 10, .8), (-8 + q * 11 + S.R.uniform(-3, 3), -66 + k * 10, 1)], 2.4, 2.2, dry=(0, .5)) for q in range(3) for k in range(6 - q % 2)]; snowline(S, [(-22, -80), (0, -92), (22, -80)], 11, 2); snowline(S, [(-44, 3), (0, -5), (46, 3)], 13, 3)
st.sprite('haiku', 130, 130, 60, 114, 1.8, haiku)
def flake(S, r, a): X, Y = np.meshgrid(S.xs(), S.ys()); d = np.hypot(X, Y) * (1 + .3 * (S.noise(3, 2, seed=int(r * 10)) - .5)); S.wash(np.clip(1 - np.abs(d - r) / 1.1, 0, 1).astype(np.float32), .30, ICE, edge=0, cell=6); S.cover((np.clip((r - d) / 1.2 + .5, 0, 1) * a).astype(np.float32), (1, 1, 1))
for i in range(3): st.sprite(f'flakea{i}', 14, 14, 7, 7, 2.2, lambda S, i=i: flake(S, 1.8 + i * .8, 1)); st.sprite(f'flakeb{i}', 14, 14, 7, 7, 2.2, lambda S, i=i: dab(S, 0, 0, 1.3 + .5 * i, .5, ICE, i, bl=.3))

R = np.random.default_rng(12)
for x, i, fl in ((-160, 0, 0), (60, 1, 0), (380, 0, 1), (860, 1, 1)): st.prop(f'bend{i}', x, 'back', 1, 6, R.uniform(.7, .95), fl, 1, .025)
POSTS = [820, 3720, 5080, 5560, 5880]
for x in POSTS: st.prop('post', x, 'back', 1, 4, 1, 0, 1, 0)
F = 1.4
for x in (500, 1300, 2150, 2900, 3640, 4700, 5250, 6250): st.prop(f'drift{R.integers(2)}', x * F, 'front', F, 34, R.uniform(.9, 1.3), R.random() < .5, 1, 0)
for x in (760, 1560, 2480, 3900, 4840, 5480, 6050): st.prop(f'bough{R.integers(2)}', x * F, 'top', F, -34, R.uniform(.95, 1.25), R.random() < .5, 1, .02)
for i in range(70):
    x = R.uniform(-560, 7300)
    if noise1(x, 9, 160) < .56 or 6240 < x < 6760 or bx0 - 20 < x < bx1 + 20: continue
    st.prop(f'tuft{R.integers(4)}', x, 'back' if R.random() < .6 else 'grass', 1, R.uniform(3, 7), R.uniform(.5, 1.1), R.random() < .5, 1, .2)
lamps = [[x - 46, -146, 'lamp', .62, 1, 1.] for x in POSTS] + [[x + t * -30, -h * .62, 0, .4, 1, 1] for x, h, t in LIT] + [[6172, -36, 0, 1.5, 1, 1]]
st.extra = dict(accent='#5f7fb0', veil=.52, snow=True, gustA=1.5, mistA=.9, sun=[[-900, .64, .36, 1., 1], [2350, .26, .26, .55, 1], [4950, .5, .40, 1.25, 1]], birds=['bird', [[3100, 5]]], lamps=lamps, wx=['flakea', 'flakea', 'flakeb'], wrate=9)
# one living soul in a chapter, where the page is otherwise bare: he comes over the bridge to meet him, stops and bows
st.cast('porter', tool='yoke', s=1.9); st.folk('man', 4760, 'porter', 'vbow', d=-1, v=-62, r=380)
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    if '-s' not in sys.argv: st.sheet([60, 650, 1300, 2150, 2650, 3250, 4210, 4900, 6050, 6500], f'{K}/c4.png')
    if '-p' in sys.argv: st.save()
