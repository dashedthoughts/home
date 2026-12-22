"""Chapter 3, A Thousand Gates: the foot of the mountain, the first great gate, the tunnel of gates climbing into cloud, the
stone foxes, the bell on its terrace, the long stair, a cliff above a sea of mist where the last gate stands alone."""
from kit import *
st = Stage(3, 'torii', (.970, .958, .930)); ch = 3
FAR = .17; MID = .32; NEAR = .62; RED = VERM; DEEP = mixp(VERM, INK, .22); HAZE = mixp(VERM, GOLD, .22); FY = .16

def sky0(S): sky_paper(S, .13, INK, 180, 3, .06, 4); bloom(S, ell(S, 180, 60, 560, 200), .20, INK, 5, 150, .8, .3); bloom(S, ell(S, 1120, 300, 330, 150) * .95, .11, INK, 6, 120, .8, .3)
def sky1(S): sky_paper(S, .16, INK, 260, 4, .07, 9); bloom(S, ell(S, 640, 40, 900, 230), .24, INK, 15, 180, .8, .25); bloom(S, ell(S, 180, 330, 360, 150) * .95, .14, INK, 16, 130, .8, .3)
def sky2(S): sky_paper(S, .10, HAZE, 260, 2, .05, 14, glow=(660, 330, 420, .12, HAZE)); bloom(S, ell(S, 60, 40, 480, 200), .24, INK, 25, 150, .8, .25); bloom(S, ell(S, 1260, 80, 420, 200), .22, INK, 26, 140, .8, .25)
st.sky(-900, '0', 1280, 760, sky0); st.sky(2100, '1', 1280, 760, sky1); st.sky(4650, '2', 1280, 760, sky2)
st.sprite('sun', 400, 400, 200, 200, 1.1, lambda S: sun_pool(S, 160, 1.15, RED, HAZE, 17, .45, (.35, .4)))

def torii(S, x, y, h, D=2.6, pig=RED, seed=0, plaque=True, wood=None, w=None, base=True, cov=.9):
    """a shrine gate in seven loaded strokes: the great lintel first, then the tie beam, then two legs that lean in"""
    R = RNG(seed); w = w or h * .86; t = h * .085; K = dict(dry=(R.uniform(.05, .3), R.uniform(.55, .95)), wet=.4, side=.5, dryp=1.5); D = D * R.uniform(.62, .8) if pig != INK else D; yt = y - h
    for sg in (-1, 1):
        a, b = (x + sg * w * .5, y), (x + sg * w * .425, yt + h * .12); m = S.mask([(a[0] - t * .62, a[1]), (b[0] - t * .5, b[1]), (b[0] + t * .5, b[1]), (a[0] + t * .62, a[1])], blur=.4); S.cover(m * cov); S.wash(m, D * .42, mixp(pig, GOLD, .12), edge=.7, cloud=.9, cell=60, seed=seed)
        S.stroke([a + (1.15,), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1), b + (.95,)][::R.choice([-1, 1])], t * 1.12, D * .95, pig=pig, taper=(.01, .03), **K)
        if base: S.stroke([(a[0], y + 1, 1.2), (a[0] - sg * h * .008, y - h * .09, 1.05)], t * 1.4, 2.7, dry=(0, .5), taper=(.02, .05))
    yn = yt + h * .235; m = S.mask([(x - w * .56, yn - t * .4), (x + w * .56, yn - t * .4), (x + w * .56, yn + t * .4), (x - w * .56, yn + t * .4)], blur=.4); S.cover(m * cov); S.stroke([(x - w * .57, yn, 1), (x, yn - 1, .95), (x + w * .57, yn, 1)], t * .92, D, pig=pig, taper=(.01, .04), **K)
    P = [(x - w * .74, yt - h * .035, .75), (x - w * .45, yt + h * .028, 1), (x, yt + h * .045, .95), (x + w * .45, yt + h * .028, 1), (x + w * .74, yt - h * .035, .75)]; S.cover(S.mask([(p[0], p[1] - t * .5) for p in P] + [(p[0], p[1] + t * .95) for p in P[::-1]], blur=.4) * cov); S.stroke([(p[0], p[1] + t * .5, p[2]) for p in P], t * 1.15, D * 1.02, pig=pig, taper=(.01, .03), **K)
    S.stroke([(p[0] * 1.0 + (p[0] - x) * .035, p[1] - t * .38, p[2]) for p in P], t * .95, wood if wood is not None else 2.75, pig=INK, dry=(0, .55), taper=(.02, .05), wet=.4)
    if plaque: py = (yt + yn) / 2 + h * .03; m = S.mask([(x - h * .045, py - h * .07), (x + h * .045, py - h * .07), (x + h * .04, py + h * .075), (x - h * .04, py + h * .075)]); S.cover(m); S.wash(m, 2.5, INK, edge=.4, cell=20); [S.stroke([(x - h * .015, py + q * h * .035, 1), (x + h * .018, py + q * h * .035 + 1, .8)], h * .014, 1.0, pig=GOLD) for q in (-1, 0, 1)]

def cloudsea(S, x0, x1, y, h, seed=0, D=.34, n=7, pig=INK):
    """a sea of mist: paper billows, each one drawn only by the shadow under the one behind it"""
    R = RNG(seed)
    for r in range(3):
        for i in range(n):
            cx = x0 + (x1 - x0) * (i + R.uniform(.1, .9)) / n; rx = (x1 - x0) / n * R.uniform(.7, 1.3); ry = h * R.uniform(.35, .7); cy = y + h * (r * .42 + R.uniform(-.1, .1)); V = view(S, cx - rx * 1.3, cy - ry * 1.5, cx + rx * 1.3, min(S.y1, cy + h * 1.2)); X, Y = np.meshgrid(V.xs(), V.ys()); top = cy - ry * np.sqrt(np.clip(1 - ((X - cx) / rx) ** 2, 0, 1)) * (.8 + .35 * V.noise(rx * .3, 3, seed=seed + i + r * 9)); d = Y - top; ins = np.clip(np.minimum(1 - np.abs(X - cx) / rx, .3) / .3, 0, 1); m = (np.clip(d * V.s * .5 + .5, 0, 1) * ins).astype(np.float32)
            V.cover(m * np.clip(1 - (d - h * .5) / (h * .5), 0, 1).astype(np.float32) * .97); rim = np.exp(-np.clip(-d, 0, None) / (h * .20)) * (d < 0) * ins; V.wash((rim * np.clip(V.noise(rx * .4, 3, seed=seed + 40 + i) * 2 - .5, 0, 1.2)).astype(np.float32), D * R.uniform(.5, 1.1), pig, edge=0, gran=.3, cloud=.6, cell=60, seed=seed + i)

def cedar(S, x, y, h, D=2.2, seed=0, pig=INK, w=None, bare=.35):
    """a cedar: a straight pull upward, then falling strokes shorter toward the top"""
    R = RNG(seed); w = w or h * .17; S.stroke([(x, y, 1.2), (x + R.uniform(-3, 3), y - h * .5, .8), (x + R.uniform(-3, 3), y - h, .2)], h * .035 + 1.5, D, dry=(0, .5), taper=(0, .2), pig=pig)
    n = int(9 + h / 13)
    for i in range(n):
        t = bare + (1 - bare) * (i / n) ** .9; yy = y - h * t; l = w * (1.12 - t) * 1.35 * R.uniform(.6, 1.15)
        for sg in (-1, 1): R.random() < .9 and S.stroke([(x, yy, .7), (x + sg * l * .55, yy + l * .12, 1.1), (x + sg * l, yy + l * R.uniform(.3, .5), .3)], h * .036 + R.uniform(1, 4), D * R.uniform(.55, 1.05), dry=(R.uniform(0, .3), R.uniform(.7, 1.05)), taper=(.05, .4), pig=pig, wet=.4, dryp=1.6)

def stair(S, x0, y0, x1, y1, w, n, D=1.4, seed=0):  # seen from the side and a little from below, far off
    R = RNG(seed)
    for i in range(n): t = i / (n - 1); x, y = x0 + (x1 - x0) * t + 6 * math.sin(t * 5), y0 + (y1 - y0) * t; ww = w * (1 - .55 * t); S.stroke([(x - ww, y, .8), (x + ww, y + R.uniform(-1, 1), 1)], 2.6 * (1 - .4 * t), D * R.uniform(.6, 1.1), dry=(0, .8), taper=(.05, .2))

def far(S):
    mountain(S, [(-700, -60), (-540, -190), (-430, -268), (-380, -290), (-330, -250), (-200, -130), (-40, -80), (120, -60)], D=.16, fade=130, seed=3, line=.4, folds=6, fold=.9, cun='axe', cunD=.4, mist=(-170, -40), lw=2.4)
    mountain(S, [(280, -60), (400, -210), (468, -330), (520, -420), (556, -446), (600, -402), (660, -290), (760, -200), (900, -120), (1040, -70)], D=.20, fade=170, seed=12, line=.5, folds=8, fold=1., cun='axe', cunD=.5, mist=(-260, -90), lw=2.6, dots=30)
    mountain(S, [(1000, -20), (1120, -90), (1230, -130), (1350, -96), (1760, -30)], D=.12, fade=70, seed=18, line=0, mist=(-80, 0))
st.layer('far', FAR, .05, -680, -480, 1760, 60, 1.15, far)

def mid(S):
    V = view(S, -640, -560, 560, 120); mountain(V, [(-660, 40), (-560, -60), (-440, -110), (-300, -80), (-120, -140), (60, -230), (180, -330), (260, -352), (350, -300), (470, -150), (560, 0)], D=.34, fade=130, seed=24, line=1.1, folds=8, fold=1., cun='axe', cunD=.7, mist=(-220, -50), dots=60, trees=16, treeh=20, lw=3.6)
    for i, (x, y, h) in enumerate(((-300, -76, 26), (-250, -86, 28), (-196, -100, 32), (-138, -122, 36), (-76, -146, 40), (-14, -176, 44))): torii(S, x, y, h, 1.7, RED, i, False, 2.0, base=False)
    for i in range(24): cedar(S, S.R.uniform(-630, 470), S.R.uniform(-60, 30), S.R.uniform(80, 170), S.R.uniform(.4, 1.), i, bare=.2)
    cloudsea(S, -640, 620, -10, 90, 5, .36)
    # the mountain with the thread of gates on it
    V = view(S, 560, -620, 1560, 120); mountain(V, [(540, 60), (640, -90), (760, -170), (860, -300), (950, -430), (1010, -500), (1060, -520), (1120, -470), (1220, -330), (1330, -240), (1450, -120), (1560, 20)], D=.40, fade=160, seed=33, line=1.2, folds=10, fold=1., cun='axe', cunD=.8, mist=(-330, -120), dots=80, trees=20, treeh=22, lw=3.8)
    P = catmull(np.array([(690, -90, 1), (800, -130, 1), (900, -160, 1), (830, -220, 1), (900, -290, 1), (1000, -330, 1), (960, -400, 1), (1040, -470, 1)], float), 26)
    for i, p in enumerate(P): torii(S, p[0], p[1], 27 - 13 * i / len(P), 1.9, RED, i, False, 1.6, base=False)
    cloudsea(S, 600, 1500, -60, 100, 9, .38, 6)
    V = view(S, 1560, -560, 2560, 100); mountain(V, [(1560, 60), (1660, -80), (1740, -210), (1800, -260), (1870, -200), (1980, -80), (2090, 0)], D=.34, fade=110, seed=45, line=1.1, folds=6, cun='axe', cunD=.7, mist=(-160, -40), dots=40, trees=8, lw=3.4)
    tiled_roof(S, 1800, -262, 70, 20, 9, 1.7, INK, 5, up=5, rows=9); S.stroke([(1776, -260, 1), (1776, -238, 1)], 3, 1.6); S.stroke([(1824, -260, 1), (1824, -236, 1)], 3, 1.6)
    cloudsea(S, 1560, 2620, -30, 110, 12, .4, 7)
st.layer('mid', MID, .16, -620, -570, 2660, 100, 1.2, mid)

def near(S):
    N = lambda x: x * NEAR
    for i in range(20): x = -560 + S.R.uniform(0, 900); cedar(S, x, 60, S.R.uniform(170, 330), S.R.uniform(.5, 1.5), i, bare=.3)
    for x, rx, ry, d, p in ((-380, 220, 70, .45, INK), (420, 200, 80, .42, INK), (1180, 260, 80, .4, INK), (1300, 130, 60, .32, HAZE), (2620, 260, 90, .4, INK)): V = view(S, x - rx - 60, -300, x + rx + 60, 120); bloom(V, ell(V, x, 24, rx, ry, 1.7), d, p, int(x + 900), 50, .9, .16)
    # gates beyond the gates
    for i, x in enumerate(range(620, 1500, 74)): torii(S, x, 44 + 6 * math.sin(i), 116 + 9 * math.sin(i * 2), 1.5, RED, i, False, 1.7, w=62)
    for i in range(12): cedar(S, 1500 + S.R.uniform(0, 900), 90, S.R.uniform(200, 340), S.R.uniform(.5, 1.4), 40 + i, bare=.35)
    cloudsea(S, 1480, 4700, 40, 90, 15, .4, 14)
    pine(S, 3190, 40, 150, 1.4, INK, INK, 8, lean=-.4, pads=8, washD=0)
st.layer('near', NEAR, FY, -640, -340, 4740, 130, 1.25, near)

st.layers.append(dict(name='dim', f=1, fy=1, im=None, x0=0, y0=0, s=1, q=68, z=0))
def biggate(S):
    x, y = 700, G(3, 700) + 8; torii(S, x, y, 292, 2.9, RED, 3, True, w=280); m = S.mask([(x - 118, y - 236), (x + 118, y - 236), (x + 116, y - 226), (x - 116, y - 226)])
    y += 34; P = [(x - 128, y - 232, .8), (x - 60, y - 216, 1.1), (x, y - 210, 1.3), (x + 60, y - 216, 1.1), (x + 128, y - 232, .8)]; S.cover(S.mask([(p[0], p[1] - 7) for p in P] + [(p[0], p[1] + 8) for p in P[::-1]])); S.stroke(P, 13, 1.1, pig=OCHRE, dry=(0, .5), taper=(.02, .04)); S.stroke([(p[0], p[1] + 4, p[2]) for p in P], 3, 2.4, dry=(0, .7))
    for a in (-74, -24, 26, 76): S.cover(S.mask([(x + a - 6, y - 212), (x + a + 8, y - 212), (x + a + 2, y - 199), (x + a + 12, y - 199), (x + a + 2, y - 176), (x + a - 2, y - 192), (x + a - 10, y - 192)])); S.stroke([(x + a, y - 212, 1), (x + a + 5, y - 200, 1), (x + a, y - 178, .5)], 2, 1.6)
    y -= 34
    for i in range(24): tuft(S, x + S.R.choice([-146, 146]) + S.R.normal() * 24, y + 2, 7, S.R.uniform(12, 30), 2.3, INK, .3, i, 2.)
    S.splat(x + 190, y - 330, 50, 60, (.6, 4), 2.6, RED)
st.piece('back', 'biggate', 420, -370, 560, 400, 1.45, biggate)
def fallen(S):  # the clearing half way: one gate has given up
    x, y = 3420, G(3, 3420) + 8; K = dict(pig=DEEP, dry=(0, .6)); 
    for P, w in (([(x - 150, y - 6, 1), (x - 20, y - 20, 1), (x + 120, y - 36, .9)], 24), ([(x - 96, y - 2, 1.1), (x - 84, y - 90, 1), (x - 74, y - 150, .8)], 24)): S.cover(S.mask([(p[0] - 5, p[1] - w * .4) for p in P] + [(p[0] + 5, p[1] + w * .4) for p in P[::-1]]) * .8); S.stroke(P, w, 2.6, taper=(.02, .06), **K)
    for q in range(12): S.stroke([(x - 84 + q * 2, y - 148, 1), (x - 82 + q * 2.2, y - 160 - S.R.uniform(0, 30), .2)], 4, 2.6, pig=DEEP, dry=(0, .8), taper=(0, .6))
    for i in range(40): dab(S, x + S.R.uniform(-140, 110), y - 26 - S.R.random() * 6 + (S.R.uniform(-150, 20) + 136 > 0) * 0, S.R.uniform(1.5, 5), 1.6, [INK, SAGE][i % 2], i)
    for i in range(24): tuft(S, x + S.R.uniform(-170, 150), y + 3, 7, S.R.uniform(10, 26), 2.3, INK, .3, i, 2.)
st.piece('back', 'fallen', 3220, -430, 360, 130 + 80, 1.45, fallen)
def bell(S):
    x, y = 4460, G(3, 4460) + 8; K = dict(grain=0, body=.9, dry=(0, .5)); R = S.R
    for i in range(3): m = S.mask([(x - 128 + i * 9, y - i * 9), (x + 128 - i * 9, y - i * 9), (x + 128 - i * 9, y - 9 - i * 9), (x - 128 + i * 9, y - 9 - i * 9)], rough=.8); S.cover(m); S.wash(m, .5 + .15 * i, INK, edge=1.2, cell=40); S.stroke([(x - 128 + i * 9, y - 9 - i * 9, 1), (x + 128 - i * 9, y - 9 - i * 9, 1)], 3, 2.5, dry=(0, .7))
    for a in (-92, 92, -70, 70): beam(S, x + a, y - 24, x + a * .9, y - 196, 11 if abs(a) > 80 else 7, 2.7, INK, a, **K)
    beam(S, x - 104, y - 170, x + 104, y - 170, 10, 2.7, INK, 5, **K); beam(S, x - 112, y - 196, x + 112, y - 196, 13, 2.7, INK, 6, **K); tiled_roof(S, x, y - 200, 220, 66, 44, 2.7, INK, 7, up=22)
    beam(S, x + 38, y - 84, x + 158, y - 92, 11, 2.7, INK, 9, **K); [S.stroke([(x + a, y - 165, 1), (x + a + 2, y - 92, 1)], 1.6, 2.2) for a in (60, 84)]
st.piece('back', 'bell', 4290, G(3, 4460) - 300, 350, 330, 1.45, bell)
def bellsp(S): m = S.mask([(-26, 0), (-24, 8), (-31, 70), (31, 70), (24, 8), (26, 0), (0, -10)], rough=.4, cell=20); S.cover(m); bloom(S, m * 1.1, 2.4, INK, 3, 26, .6, .06); [S.stroke([(-28 - k, 12 + k * 26, 1), (28 + k, 12 + k * 26, 1)], 2.6, 1., pig=GOLD, dry=(.1, .7)) for k in range(3)]; S.stroke([(-33, 70, 1), (33, 70, 1)], 6, 2.8); S.stroke([(0, -8, 1), (0, -20, 1)], 7, 2.8); dab(S, 0, 50, 6, .9, GOLD, 1)
st.sprite('bell', 80, 110, 40, 24, 1.6, bellsp)
def lastgate(S):
    x, y = 6120, G(3, 6120) + 10; torii(S, x, y, 296, 2.8, RED, 8, True, w=350); S.splat(x - 230, y - 270, 40, 50, (.6, 4), 2.6, RED); S.splat(x + 200, y - 40, 24, 40, (.6, 3), 2.6, INK)
st.piece('dim', 'lastgate', 5790, G(3, 6120) - 430, 660, 450, 1.35, lastgate)
def edgepine(S):
    x, y = 6720, G(3, 6720) + 6; q = lambda a, b, p=1: (x + a, y - b, p)
    wind_pine(S, [q(0, -3, 1.35), q(8, 46, 1.1), q(-14, 100, .95), q(-48, 146, .8), q(-62, 196, .62), q(-40, 240, .42), q(-54, 286, .25)], [(x - 170, y - 148, 62, 13), (x - 120, y - 208, 48, 13), (x + 44, y - 190, 58, 14), (x - 90, y - 258, 46, 13), (x - 20, y - 296, 52, 15), (x + 26, y - 246, 38, 11), (x - 218, y - 122, 30, 8)], 2.8, 27, 31, wash=None,
        limbs=[[q(-24, 114, 1), q(-86, 128, .7), q(-160, 138, .4), q(-222, 118, .2)], [q(-58, 176, 1), q(-90, 192, .6), q(-124, 200, .3)], [q(-54, 160, 1), q(-8, 178, .7), q(50, 184, .3)], [q(-50, 220, 1), q(-10, 236, .6), q(28, 242, .3)], [q(-46, 244, .8), q(-70, 250, .5), q(-92, 252, .3)]])
    for i in range(3): rock(S, x + 50 + i * 50, y + 4, 70 - i * 10, 46 - i * 12, 2.4, seed=i + 3)
st.piece('back', 'edgepine', 6440, G(3, 6720) - 330, 440, 345, 1.45, edgepine)

def ground(S):
    R = RNG(77); base(S, 3)
    slab(S, 3, -640, 620, 2.7, INK, 3, pale=.4, tint=(RED, .16), under=1.); slab(S, 3, 600, 3000, 2.7, INK, 5, body=.75, under=.6, pools=.6, pale=.4)
    slab(S, 3, 2980, 4000, 2.7, INK, 6, pale=.35, tint=(RED, .3), under=.9); slab(S, 3, 3980, 5120, 2.7, INK, 7, body=.8, under=.6, pools=.7, pale=.45); slab(S, 3, 5100, 7540, 2.8, INK, 9, pale=.3, tint=(RED, .35), under=.8, pools=.8, L=(420, 820), w=(12, 26))
    # treads cut into the climbs
    for a, b in ((620, 1390), (1860, 2590), (3060, 3790), (4360, 5090)):
        x = a
        while x < b:
            l = R.uniform(30, 46); y = G(3, x) + 1; S.stroke([(x, y, 1), (x + 1, y + R.uniform(9, 15), .7)], 3, 2.6, dry=(0, .6)); S.stroke([(x, y + 13, .6), (x + l * .9, y + 13 + R.uniform(-1, 1), 1)], R.uniform(2, 5), R.uniform(1., 2.4), dry=(0, .9)); R.random() < .5 and S.stroke([(x + 6, y + 24, .5), (x + l, y + 25, 1)], 2.4, 1.2, dry=(.1, .9)); x += l
    # the cliff: below the path there is only weather
    for x in (5290, 5480, 5700, 6010, 6420, 6660, 6900, 7200):
        for j in range(int(R.integers(2, 5))): a = x + R.normal() * 40; l = R.uniform(70, 170); y = G(3, a) + R.uniform(12, 26); S.stroke([(a, y, .8), (a + R.uniform(-8, 8), y + l * .5, 1), (a + R.uniform(-16, 16), y + l, .6)], R.uniform(16, 52), R.uniform(.5, 2.), dry=(R.uniform(.3, .6), 1.08), taper=(.04, .5), side=.4, dryp=1.5)
    V = view(S, 5180, -450, 7540, 190); cloudsea(V, 5230, 7540, -345, 80, 21, .34, 9)
st.layer('ground', 1, 1, -640, -540, 7540, 190, 1.4, ground)

# ---------- sprites ----------
for i in range(3): st.sprite(f'gate{i}', 330, 330, 165, 312, 1.3, lambda S, i=i: torii(S, 0, 0, 268 + 12 * i, 2.7, [RED, DEEP, RED][i], 20 + i, False, w=[196, 208, 190][i]))
def frontgate(S, i):  # one leg and a run of lintel, close to the lens
    S.stroke([(0, 20, 1.1), (4, -200, 1), (8, -470, .95)], 46, 3.0, dry=(0, .4), taper=(.0, .02), side=.5); S.stroke([(-6, -10, 1), (-2, -200, 1), (2, -460, 1)], 12, 1.4, pig=RED, dry=(.2, .9))
st.sprite('leg0', 90, 520, 45, 490, 1.0, lambda S: frontgate(S, 0))
def foxstone(S, i):
    m = S.mask([(-26, 2), (-24, -26), (24, -26), (26, 2)], rough=.6, cell=12); S.cover(m); S.wash(m, 1.2, INK, edge=.8, cell=20); S.stroke([(-28, -27, 1), (28, -27, 1)], 6, 2.6, dry=(0, .4)); q = lambda *P: [(x, y - 28) for x, y in P]
    m = S.mask(q((-16, 0), (-18, -16), (-10, -32), (0, -44), (1, -54), (4, -70), (8, -59), (13, -70), (15, -56), (25, -48), (23, -44), (13, -42), (13, -24), (16, 0)), rough=.5, cell=9); S.cover(m); bloom(S, m * 1.05, 2., INK, 5 + i, 20, .6, .08); S.stroke([(-14, -30, .5), (-28, -44, 1), (-30, -66, 1.1), (-20, -86, .3)], 13, 2.4, dry=(0, .7), taper=(.1, .3))
    P = q((-1, -40), (6, -36), (14, -38)); S.stroke([p + (1,) for p in P], 8, 1.7, pig=RED, dry=(0, .3)); S.cover(S.mask(q((0, -38), (13, -38), (11, -17), (2, -18)))); S.wash(S.mask(q((0, -38), (13, -38), (11, -17), (2, -18)), rough=.5, cell=5), 1.6, RED, edge=.6, cell=10); [tuft(S, x, 4, 7, 18, 2.3, INK, .3, x + 60, 2.) for x in (-34, 30)]
st.sprite('foxstone', 110, 140, 50, 126, 1.6, lambda S: foxstone(S, 0))
for i in range(2): st.sprite(f'cedar{i}', 260, 470, 130, 455, 1.1, lambda S, i=i: cedar(S, 0, 2, 440, 2.4, 80 + i, bare=.38, w=96))
def bough(S, i): [S.stroke([(-20, 10 + 30 * j, 1), (90, 26 + 34 * j, .8), (220 - 30 * j, 70 + 40 * j, .3)], 9, 2.8, dry=(0, .5)) for j in range(2)]; [needles(S, S.R.uniform(10, 240 - 40 * (k % 2)), 26 + 34 * (k % 2) + S.R.uniform(-6, 46), S.R.uniform(26, 44), 2.7, INK, i * 40 + k, 26) for k in range(16)]
for i in range(2): st.sprite(f'bough{i}', 420, 330, 60, 60, .95, lambda S, i=i: bough(S, i))
def rope(S): 
    P = [(-150, -30, .8), (-70, 4, 1.05), (0, 14, 1.2), (70, 4, 1.05), (150, -30, .8)]; S.stroke(P, 12, 1.4, pig=OCHRE, dry=(0, .5)); S.stroke([(p[0], p[1] + 4, 1) for p in P], 3, 2.4, dry=(0, .7)); [S.stroke([(a, 12 - abs(a) * .1, 1), (a + 6, 26, 1), (a, 48, .6)], 8, .5) for a in (-80, -26, 26, 80)]
grass_set(st, 2.4, INK, None)
st.sprite('shrine', 90, 90, 45, 80, 2., lambda S: shrine(S, 0, 0, 66, 2.3, 7, RED))
def haiku(S): rock(S, 0, 4, 50, 98, 2.2, seed=15, moss=SAGE, base=.5); [S.stroke([(-11 + q * 11 + S.R.uniform(-3, 0), -76 + k * 10, .8), (-8 + q * 11 + S.R.uniform(-3, 3), -70 + k * 10, 1)], 2.4, 2.2, dry=(0, .5)) for q in range(3) for k in range(6 - q % 2)]; [tuft(S, x, 4, 7, 22, 2.2, INK, .3, 7 + x) for x in (-30, 24, 40)]
st.sprite('haiku', 130, 120, 60, 106, 1.8, haiku)
def hidden(S): rock(S, 0, 4, 42, 30, 2., seed=6, moss=SAGE); S.stroke([(-19, -17, 1), (0, -11, .9), (19, -19, 1)], 3.4, 1.4, dry=(0, .4), pig=RED); [S.stroke([(q, -13, 1), (q + 3, -7, .6), (q - 1, -1, 1)], 2.8, .4, dry=(0, .3), pig=INK) for q in (-8, 7)]
st.sprite('hidden', 70, 60, 35, 46, 2., hidden)
def mleaf(S, i, pig, D): a0 = i * .5; [S.stroke([(0, 0, 1), (math.cos(a0 + a) * 4.5, math.sin(a0 + a) * 4.5, 1), (math.cos(a0 + a) * 9, math.sin(a0 + a) * 9, .1)], 3.4, D, pig=pig, dry=(0, .3), taper=(0, .5)) for a in (-1.7, -.85, 0, .85, 1.7)]; S.stroke([(0, 0, 1), (-math.cos(a0) * 7, -math.sin(a0) * 7, .6)], 1.2, D, pig=pig)
for i in range(3): st.sprite(f'leafa{i}', 26, 26, 13, 13, 2., lambda S, i=i: mleaf(S, i, RED, 1.5)); st.sprite(f'leafb{i}', 26, 26, 13, 13, 2., lambda S, i=i: mleaf(S, i + 1, INK, 2.2))

R = np.random.default_rng(9)
def gates(a, b, gap, sc=(.9, 1.05)):
    x = a
    while x < b: st.prop(f'gate{R.integers(3)}', x, 'back', 1, 8, R.uniform(*sc), R.random() < .5, 1, 0); x += gap * R.uniform(.92, 1.08)
gates(1330, 1880, 104); gates(2080, 2640, 98); gates(3700, 4180, 108); gates(4960, 5380, 112, (.8, .95))
for x, fl in ((560, 0), (850, 1), (1960, 0), (2030, 1), (3170, 0), (5420, 0), (5560, 1)): st.prop('foxstone', x, 'back', 1, 4, 1., fl, 1, 0)
for x in (-260, -120, 60, 160, 1060, 1180, 2800, 2920, 3060, 3560, 4240): st.prop(f'cedar{R.integers(2)}', x * .84, 'near', .84, 40 + G(3, x) * .84, R.uniform(.7, 1.), R.random() < .5, .6, .012)
F = 1.4
for x in (1440, 2160, 2560, 3800, 4090, 5100): st.prop('leg0', x * F, 'front', F, 40, 1.05, R.random() < .5, 1, 0)
for x in (420, 980, 1720, 2860, 3380, 4320, 4720, 6700): st.prop(f'bough{R.integers(2)}', x * F, 'top', F, -30, R.uniform(.95, 1.25), R.random() < .5, 1, .03)
for i in range(110):
    x = R.uniform(-560, 7300)
    if noise1(x, 7, 160) < .54 or 5780 < x < 6420: continue
    st.prop(f'tuft{R.integers(4)}', x, 'back' if R.random() < .6 else 'grass', 1, R.uniform(1, 5), R.uniform(.6, 1.2), R.random() < .5, 1, .2)
st.extra = dict(accent='#c9452c', veil=.60, mistA=1, floor=560, sun=[[-900, .24, .30, .5, .95], [2100, .24, .30, .5, 0], [4650, .5, .42, 1.12, 1]], birds=['bird', [[200, 7], [3400, 6], [5900, 9]]], herons=[3300], lamps=[[4460, -168, 'bell', 0, 1, 1.]], wx=['leafa', 'leafb', 'leafa'], wrate=1.5,
    life=[['carry', 900, -176, 0, 6, 5, 4, 260, .42], ['walk', 2000, 30, 1, 6, 6, -7, 460, .9], ['smoke', 1840, -280, 0, 1, 1, 0, 1, .5]])
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    if '-s' not in sys.argv: st.sheet([60, 650, 1500, 2350, 2900, 3450, 4000, 4460, 5400, 6050], f'{K}/c3.png')
    if '-p' in sys.argv: st.save()
