"""Chapter 2, Golden Terraces: a dike between flooded fields with the sun lying in them, a thatched farm and its persimmon tree,
the scarecrows, the drying racks, the water wheel, the great tree on the threshing ground at dusk."""
from kit import *
st = Stage(2, 'terraces', (.976, .955, .898)); ch = 2
FAR = .17; MID = .32; NEAR = .62; GO = mixp(GOLD, OCHRE, .3); HOT = mixp(GOLD, VERM, .38); EARTH = mixp(INK, OCHRE, .16); IG = mixp(INK, GO, .55)

def sky0(S): sky_paper(S, .16, GO, 260, 3, .05, 4, glow=(780, 330, 380, .10, GOLD)); bloom(S, ell(S, 1180, 60, 480, 190), .16, INK, 5, 160, .7, .3); bloom(S, ell(S, 90, 210, 360, 120) * .95, .13, GO, 6, 130, .8, .3)
def sky1(S): sky_paper(S, .12, INK, 150, 2, .05, 9); bloom(S, ell(S, 300, 40, 640, 200), .17, INK, 15, 170, .7, .3); bloom(S, ell(S, 1060, 250, 380, 130) * .95, .15, GO, 16, 130, .8, .3)
def sky2(S): sky_paper(S, .24, HOT, 330, 4, .06, 14, glow=(640, 330, 460, .16, HOT)); bloom(S, ell(S, 200, 60, 560, 210), .26, mixp(INK, HOT, .4), 25, 150, .8, .25); bloom(S, ell(S, 1180, 110, 420, 190), .24, INK, 26, 140, .8, .25)
st.sky(-900, '0', 1280, 760, sky0); st.sky(1700, '1', 1280, 760, sky1); st.sky(4900, '2', 1280, 760, sky2)
st.sprite('sun', 420, 420, 210, 210, 1.1, lambda S: sun_pool(S, 172, .95, GOLD, HOT, 8, .5, (.6, .3)))
def refl(S):  # the sun lying in the paddies: level strokes, wider towards the lens
    R = S.R
    for i in range(46): t = i / 45; y = 6 + 118 * t; w = 150 * math.sqrt(max(.02, 1 - (t * .92) ** 2)) * R.uniform(.55, 1.05); x = R.uniform(-22, 22); S.stroke([(x - w, y, .4), (x - w * .3, y + R.uniform(-1, 1), 1), (x + w * .4, y, 1), (x + w, y, .4)], R.uniform(2.4, 6.5), R.uniform(.5, 1.15), dry=(R.uniform(0, .3), R.uniform(.4, .95)), taper=(.15, .3), pig=GOLD if i % 4 else HOT, wet=.6)
st.sprite('refl', 380, 140, 190, 4, 1.1, refl)

def far(S):
    mountain(S, [(-700, -40), (-560, -120), (-430, -96), (-300, -160), (-180, -118), (0, -66), (190, -96), (330, -60), (520, -128), (660, -186), (760, -150), (900, -70), (1100, -40)], D=.12, fade=80, seed=5, line=0, folds=3, fold=.6, runs=.4, mist=(-90, 0))
    mountain(S, [(840, -20), (960, -120), (1050, -220), (1110, -252), (1170, -214), (1280, -110), (1420, -60), (1760, -20)], D=.20, fade=100, seed=11, line=.4, folds=5, fold=.8, cun='hemp', cunD=.4, mist=(-150, -40), lw=2.4)
st.layer('far', FAR, .05, -680, -330, 1760, 40, 1.15, far)

def mid(S):
    mountain(view(S, -640, -250, 420, 60), [(-660, 0), (-520, -90), (-390, -150), (-300, -130), (-170, -60), (30, -10)], D=.26, fade=90, seed=21, line=.8, folds=4, cun='hemp', cunD=.6, mist=(-90, 0), dots=40, trees=9, treeh=16, lw=3)
    terraces(S, -330, 20, 300, 9, 116, 1.7, GO, .8, seed=3, flood=.35, lw=4)
    V = view(S, 60, -330, 1000, 60); mountain(V, [(80, 30), (230, -80), (350, -180), (450, -236), (530, -214), (640, -120), (780, -60), (980, 20)], D=.32, fade=110, seed=27, line=1., folds=6, cun='hemp', cunD=.7, mist=(-140, -20), dots=70, trees=10, treeh=18, lw=3.4)
    terraces(S, 520, 26, 420, 13, 190, 1.8, GO, .95, seed=8, flood=.3, lw=4.2)
    for i, x in enumerate((330, 372, 640, 700)): thatch(S, x, -58 - 26 * (i % 2), 44, 20, 1.6, mixp(INK, OCHRE, .3), i, 7)
    terraces(S, 1180, 26, 330, 8, 112, 1.7, GO, .8, seed=14, flood=.4, lw=4); V = view(S, 880, -120, 1500, 30); bloom(V, ell(V, 1290, -66, 130, 42, 1.6), .4, INK, 31, 40, .9, .16)
    # dusk: the last hills go dark
    V = view(S, 1560, -300, 2540, 60); mountain(V, [(1580, 20), (1720, -60), (1860, -110), (1960, -84), (2080, -40), (2230, -90), (2380, -170), (2520, -120)], D=.4, fade=90, seed=35, line=.9, folds=5, cun='axe', cunD=.6, mist=(-90, 0), pig=mixp(INK, HOT, .2), trees=8, treeh=16)
st.layer('mid', MID, .16, -620, -340, 2660, 60, 1.2, mid)

def near(S):
    N = lambda x: x * NEAR
    for x, rx, ry, d, p in ((-420, 170, 60, .5, INK), (340, 150, 54, .4, IG), (1560, 260, 70, .42, INK), (2960, 230, 84, .46, INK), (4330, 260, 120, .5, INK), (4500, 160, 80, .5, HOT)): V = view(S, x - rx - 60, -300, x + rx + 60, 70); bloom(V, ell(V, x, -16, rx, ry, 1.7), d, p, int(x + 900), 50, .9, .16)
    terraces(S, 1900, 40, 400, 6, 96, 1.7, GO, .8, seed=41, flood=.2, lw=5); rack(S, 1720, 1930, 0, 54, 5, 1.3, GO, 1, 13); rack(S, 2010, 2160, 10, 50, 6, 1.2, GO, 1, 13)
    water(S, -640, 560, -10, 40, .4, n=40, seed=9, pig=IG); water(S, 2350, 3150, -6, 40, .4, n=34, seed=10, pig=IG)
    for i in range(26): x = [N(2350), N(5300)][i % 2] + S.R.normal() * 160; rice(S, x, 36, 7, S.R.uniform(38, 60), i, 1.0, IG, GO, .8)
st.layer('near', NEAR, .5, -640, -300, 4740, 60, 1.25, near)

st.layers.append(dict(name='dim', f=1, fy=1, im=None, x0=0, y0=0, s=1, q=68, z=0))
def persimmon(S, x, y, h, seed, lean=.2, fruit=26, D=2.7, grav=.05):
    tips = []; branch(S, x, y, -math.pi / 2 + lean, h * .36, h * .075, D, INK, seed, 4, .42, tips, 2.7, grav); R = S.R
    for i in range(fruit):
        if not tips: break
        p = tips[int(R.integers(len(tips)))]; px, py = p[0] + R.normal() * 5, p[1] + R.uniform(4, 12); S.stroke([(px, py - 8, .6), (px, py - 3, 1)], 1.2, D * .8); dab(S, px, py, R.uniform(4.2, 6.6), R.uniform(1.0, 1.6), HOT, i, bl=.1); S.stroke([(px - 2.6, py - 4, .6), (px + 2.6, py - 4, .6)], 1.8, D)
def farm(S):
    x, y = 1330, G(2, 1330) + 6; K = dict(grain=0, body=.9, dry=(0, .5)); R = S.R
    m = S.mask([(x - 118, y), (x - 118, y - 92), (x + 118, y - 92), (x + 118, y)], rough=.6, cell=30); S.cover(m); S.wash(m, .2, GO, edge=1.2, cell=60)
    m = S.mask([(x - 34, y), (x - 34, y - 74), (x + 44, y - 74), (x + 44, y)]); S.wash(m, 1.9, INK, edge=.4, cell=40)
    for a in (-116, -36, 44, 116): beam(S, x + a, y + 2, x + a, y - 96, 9, 2.7, INK, int(a + 200), **K)
    for q in range(5): S.stroke([(x + 56 + q * 12, y - 72, 1), (x + 56 + q * 12, y - 28, 1)], 1.8, 1.9, dry=(0, .5))
    S.stroke([(x + 50, y - 74, 1), (x + 110, y - 74, 1)], 3, 2.2); S.stroke([(x + 50, y - 27, 1), (x + 110, y - 27, 1)], 3, 2.2); beam(S, x - 146, y - 6, x + 146, y - 5, 9, 2.4, INK, 9, **K)
    thatch(S, x, y - 88, 250, 118, 2.4, mixp(INK, OCHRE, .14), 4, 34)
    for i in range(6): sheaf(S, x - 104 + i * 13, y - 84, 34, 70 + i, 2.2, GO)
    persimmon(S, x + 250, y, 250, 9, .1, 34, grav=-.01)
    for i in range(3): rock(S, x - 190 + i * 26, y + 2, 36 - i * 6, 20, 2.2, seed=i)
    for i in range(20): tuft(S, x + R.choice([-150, 160, 250, -200]) + R.normal() * 26, y + 2, 7, R.uniform(10, 26), 2.3, INK, .3, i, 2.)
st.piece('back', 'farm', 1060, -260, 640, 310, 1.45, farm)
def wheel(S):  # it turns at run time
    R = 62
    for r, w in ((R, 7), (R - 13, 4)): S.stroke([(math.cos(a) * r, math.sin(a) * r, 1 + .15 * math.sin(a * 3)) for a in np.linspace(0, 6.6, 40)], w, 2.6, dry=(0, .5), taper=(.01, .02))
    for i in range(12): a = i / 12 * 6.283; c, s = math.cos(a), math.sin(a); i % 2 == 0 and S.stroke([(c * 6, s * 6, 1), (c * (R - 4), s * (R - 4), .9)], 4.4, 2.5, dry=(0, .6), taper=(0, 0)); S.stroke([(c * (R - 15) - s * 9, s * (R - 15) + c * 9, 1), (c * (R + 7) - s * -3, s * (R + 7) + c * -3, 1)], 5.4, 2.7, dry=(0, .4), taper=(0, .05))
    dab(S, 0, 0, 7, 2.8, INK, 1)
st.sprite('wheel', 150, 150, 75, 75, 1.5, wheel)
def mill(S):
    x, y = 4060, G(2, 4060) + 6; K = dict(grain=0, body=.9, dry=(0, .5)); m = S.mask([(x - 64, y), (x - 64, y - 84), (x + 60, y - 84), (x + 60, y)], cell=30); S.cover(m); S.wash(m, .34, INK, edge=1., cell=50)
    for q in range(9): beam(S, x - 62, y - 8 - q * 9, x + 60, y - 9 - q * 9, 7, 2.2, INK, q, grain=0, body=.35, dry=(.1, .8))
    for a in (-62, 0, 60): beam(S, x + a, y + 2, x + a, y - 90, 8, 2.7, INK, int(a + 90), **K)
    thatch(S, x, y - 80, 130, 62, 2.4, mixp(INK, OCHRE, .14), 6, 24); beam(S, x + 60, y - 44, x + 152, y - 44, 8, 2.7, INK, 3, **K); beam(S, x + 146, y + 4, x + 146, y - 48, 9, 2.7, INK, 4, **K)
    beam(S, x + 110, y - 116, x + 330, y - 126, 9, 2.6, INK, 7, **K); [beam(S, x + a, y + 4, x + a + 4, y - 118, 7, 2.6, INK, a, **K) for a in (214, 310)]
    for i in range(22): xx = x + 104 + S.R.uniform(-5, 6); S.stroke([(xx, y - 112, 1), (xx - 3, y - 60, .8), (xx - 5, y + 2, .5)], S.R.uniform(1.4, 3.6), S.R.uniform(.25, .7), dry=(.1, .9), wet=.3)
st.piece('back', 'mill', 3960, -190, 460, 230, 1.45, mill)
def willow(S):  # by the reading stone: an old pine that has leaned over the water so long it nearly touches it
    x, y = 4800, G(2, 4800) + 6; q = lambda a, b, p=1: (x + a, y - b, p)
    wind_pine(S, [q(0, -3, 1.35), q(6, 44, 1.1), q(-14, 88, .95), q(-58, 120, .8), q(-112, 132, .62), q(-164, 122, .45), q(-212, 98, .25)], [(x - 224, y - 104, 46, 10), (x - 160, y - 146, 58, 14), (x - 84, y - 168, 48, 13), (x + 34, y - 142, 52, 13), (x - 20, y - 196, 60, 15), (x - 134, y - 96, 34, 8)], 2.8, 25, 23, wash=GO,
        limbs=[[q(-8, 80, 1), q(12, 112, .7), q(44, 136, .3)], [q(-30, 104, 1), q(-34, 150, .7), q(-18, 188, .3)], [q(-100, 131, 1), q(-126, 146, .6), q(-160, 142, .3)], [q(-60, 120, .9), q(-76, 146, .6), q(-86, 164, .3)]])
    for i in range(14): tuft(S, x + S.R.normal() * 40, y + 2, 7, S.R.uniform(12, 28), 2.2, INK, .5, i, 2.1)
st.piece('back', 'willow', 4500, -250, 440, 270, 1.45, willow)
def bigtree(S):  # the threshing ground: one old zelkova, black against the whole sun
    x, y = 6090, G(2, 6090) + 8; R = S.R; tips = []
    for i in range(16): S.stroke([(x + R.uniform(-22, 22), y, 1), (x + R.uniform(-17, 17), y - 70, .85), (x + R.uniform(-13, 13), y - 128, .8)], R.uniform(8, 17), 2.8, dry=(0, .6), taper=(.02, .06))
    for sg in (-1, 1, -1, 1, 1): S.stroke([(x + sg * 14, y - 26, 1), (x + sg * R.uniform(34, 50), y - 3, .6), (x + sg * R.uniform(66, 116), y + 3, .2)], 13, 2.8, dry=(0, .6), taper=(0, .4))
    for i, (a, l) in enumerate(((-2.62, 120), (-2.2, 130), (-1.82, 140), (-1.42, 140), (-1.0, 130), (-.55, 125), (-2.9, 90), (-.25, 96))): branch(S, x + math.cos(a) * 10, y - 118, a, l * .72, 17, 2.8, INK, 60 + i, 4, .5, tips, 2.5, .03)
    V = view(S, S.x0, S.y0, S.x1, y - 130)
    for i in range(7): bloom(V, ell(V, x + R.uniform(-170, 180), y - R.uniform(190, 330), R.uniform(60, 110), R.uniform(34, 60)), .85, HOT if i % 2 else GOLD, 80 + i, 30, .9, .18)
    for i in range(950): p = tips[int(R.integers(len(tips)))]; dab(S, p[0] + R.normal() * 13, p[1] + R.normal() * 11, R.uniform(1.4, 4.6), R.uniform(1., 2.6), [INK, GOLD, HOT][int(R.integers(3))], i, bl=.2)
    m = S.mask([(x - 27, y - 74), (x + 25, y - 78), (x + 26, y - 66), (x - 26, y - 62)], rough=.8, cell=8); S.cover(m); S.stroke([(x - 28, y - 68, 1), (x, y - 63, 1.1), (x + 26, y - 71, 1)], 7, 1.1, pig=OCHRE, dry=(0, .5), taper=(0, .02)); [S.stroke([(x + a, y - 66, 1), (x + a + 5, y - 54, 1), (x + a - 1, y - 42, .8)], 5, .3) for a in (-14, 8)]
st.piece('dim', 'bigtree', 5800, -400, 580, 440, 1.4, bigtree)
def stacks(S):  # boss ground: straw stacks like sleeping men, one rack pushed over
    for x, h, w in ((6680, 118, 92), (6790, 92, 80), (6900, 126, 96)):
        y = G(2, x) + 6; R = S.R; P = [(x - w * .5, y), (x - w * .46, y - h * .5), (x - w * .2, y - h * .86), (x, y - h), (x + w * .2, y - h * .84), (x + w * .46, y - h * .5), (x + w * .5, y)]; m = S.mask(P, rough=1.6, cell=16, seed=x); S.cover(m); bloom(S, m * 1.1, .9, GO, x, 40, .7, .15)
        for i in range(64): t = R.uniform(-1, 1); S.stroke([(x + t * w * .1, y - h * R.uniform(.7, .98), 1), (x + t * w * .36, y - h * .45, 1), (x + t * w * .54, y - R.uniform(-3, 16), .4)], R.uniform(1.6, 6), R.uniform(.8, 2.7), dry=(R.uniform(0, .4), 1), taper=(.05, .3), pig=INK if i % 2 else EARTH)
        S.stroke([(x, y - h + 12, 1), (x + 3, y - h - 26, .5)], 5, 2.7, dry=(0, .5)); S.stroke([(x - w * .24, y - h * .7, 1), (x, y - h * .64, 1), (x + w * .24, y - h * .7, 1)], 4, 2.6, dry=(0, .5))
st.piece('dim', 'stacks', 6590, -200, 400, 230, 1.4, stacks)
def racks(S): rack(S, 2790, 2960, G(2, 2870) + 5, 104, 3, 2.7, GO, 2, 18); rack(S, 3330, 3560, G(2, 3440) + 5, 110, 4, 2.7, GO, 2, 18)
st.piece('dim', 'racks', 2760, -140, 830, 190, 1.4, racks)

def ground(S):
    R = RNG(77); base(S, 2); K = dict(w=(9, 18))
    # the dike: a black line with the sky on both sides of it
    slab(S, 2, -640, 960, 2.7, EARTH, 3, body=.8, under=.35, pools=.3, drips=.8, pale=0, L=(260, 560)); V = view(S, -640, 0, 980, 190); water(S, -640, 900, 34, 186, .9, n=80, seed=6, pig=IG); bloom(V, ell(V, 60, 190, 700, 80), .4, GO, 8, 130, .8, .25)
    for x in range(-560, 900, 74): xx = x + R.uniform(-20, 20); yy = R.uniform(60, 170); [S.stroke([(xx + R.uniform(-5, 5), yy, 1), (xx + R.uniform(-14, 14), yy - R.uniform(14, 34) * (yy / 120), .2)], 2.4, 2.2, dry=(0, .5)) for _ in range(5)]
    slab(S, 2, 940, 1880, 2.7, INK, 4, pale=.4, tint=(GO, .5)); slab(S, 2, 1860, 3700, 2.7, INK, 5, tint=(GO, .8), pale=.3, under=1.1, pools=.8)
    for i in range(90): x = R.uniform(1880, 3660); y = G(2, x) + 22 + R.random() * 120; tuft(S, x, y, 4, R.uniform(8, 17), R.uniform(.7, 2.2), INK if i % 3 else GO, .2, i, 1.8)
    slab(S, 2, 3690, 4940, 2.7, EARTH, 7, pale=0, tint=None, under=.4, pools=.4, body=.8); V = view(S, 3700, -10, 4930, 190); water(S, 3720, 4860, 40, 186, .9, n=64, seed=16, pig=IG); bloom(V, ell(V, 4420, 185, 420, 70), .36, GO, 18, 120, .8, .25)
    for i in range(16): x = R.uniform(3720, 4900); reed(S, x, 190, R.uniform(60, 120), 2.3, INK, R.uniform(.05, .28), 90 + i, plume=i % 2)
    slab(S, 2, 4920, 5820, 2.7, INK, 9, pale=.4, tint=(GO, .7), under=1.1); slab(S, 2, 5800, 7540, 2.8, INK, 11, pale=.2, tint=(HOT, .7), under=.8, pools=.7, L=(420, 820), w=(12, 26))
    for i in range(150): x = R.uniform(5820, 7300); y = G(2, x) + R.random() ** 1.3 * 120 + 4; S.stroke([(x, y, .5), (x + R.uniform(10, 34), y + R.uniform(-4, 4), .6)], R.uniform(1.2, 3), R.uniform(.7, 2.4), dry=(0, .7), pig=[INK, GO, HOT][i % 3])
st.layer('ground', 1, 1, -640, -70, 7540, 190, 1.4, ground)

# ---------- sprites ----------
for i in range(4): st.sprite(f'rice{i}', 130, 100, 50, 90, 1.5, lambda S, i=i: rice(S, 0, 2, 11 + i * 2, 52 + i * 5, 20 + i, 2.3, INK, GO, 1.7))
for i in range(3): st.sprite(f'ricef{i}', 330, 230, 130, 210, 1.0, lambda S, i=i: [rice(S, -50 + 46 * j, 14, 9, 128 + 14 * ((i + j) % 3), 50 + i * 9 + j, 2.8, INK, GO, 1.9, spread=50) for j in range(3)])
def scare(S, i):
    a = i * .06; S.stroke([(0, 4, 1.1), (1, -70, 1), (0, -132, .8)], 5, 2.7, dry=(0, .5)); S.stroke([(-52, -92 + 6 * i, .8), (0, -97, 1), (54, -99 - 5 * i, .8)], 4.4, 2.7, dry=(0, .5)); P = [(-46, -94), (-14, -104), (14, -105), (48, -102), (52, -72), (26, -80), (22, -34), (-18, -30), (-24, -78), (-48, -68)]; m = S.mask(P, rough=1.6, cell=9, seed=i + 2); S.cover(m); bloom(S, m * 1.05, 1.9 if i == 0 else .55, INK if i == 0 else HOT, 6 + i, 24, .5, .08)
    for q in range(22): x = S.R.uniform(-48, 50); S.stroke([(x, -80 if abs(x) > 24 else -36, 1), (x + S.R.uniform(-3, 6), (-80 if abs(x) > 24 else -36) + S.R.uniform(10, 30), .2)], S.R.uniform(2, 5), 2.5, dry=(.1, .9), taper=(0, .4))
    dab(S, 1, -114, 9, .35, OCHRE, 4); S.stroke([(-31, -112, .2), (-14, -121, .9), (1, -131, 1.3), (16, -121, .9), (33, -113, .2)], 14, 2.7, dry=(0, .45), taper=(.04, .1)); S.stroke([(-34, -111, .4), (0, -115, 1), (35, -112, .4)], 4, 2.6, dry=(0, .5))
    for q in range(8): S.stroke([(-52 if q % 2 else 54, -93, 1), ((-52 if q % 2 else 54) + S.R.uniform(-12, 12), -80 + S.R.uniform(-8, 10), .2)], 2, 1.8, pig=OCHRE)
for i in range(2): st.sprite(f'scare{i}', 140, 170, 70, 158, 1.6, lambda S, i=i: scare(S, i))
for i in range(4): st.sprite(f'ricep{i}', 150, 100, 60, 90, 1.4, lambda S, i=i: rice(S, 0, 2, 13, 54 + i * 5, 30 + i, 1.0, IG, GOLD, 1.0, spread=44))
grass_set(st, 2.4, INK, GO)
st.sprite('shrine', 90, 90, 45, 80, 2., lambda S: shrine(S, 0, 0, 66, 2.3, 5, GO))
def haiku(S): rock(S, 0, 4, 54, 96, 2.2, seed=12, moss=GO, base=.5); [S.stroke([(-11 + q * 11 + S.R.uniform(-3, 0), -76 + k * 10, .8), (-8 + q * 11 + S.R.uniform(-3, 3), -70 + k * 10, 1)], 2.4, 2.2, dry=(0, .5)) for q in range(3) for k in range(6 - q % 2)]; [rice(S, x, 4, 5, 34, 7 + x, 2.2, INK, GO) for x in (-34, 36)]
st.sprite('haiku', 150, 120, 70, 106, 1.8, haiku)
falling_leaf(st, 'leafa', INK, 2.2); falling_leaf(st, 'leafb', HOT, 1.5); falling_leaf(st, 'leafc', GOLD, 1.5)
for i in range(2): st.sprite(f'bough{i}', 460, 260, 0, 10, .95, lambda S, i=i: persimmon(S, -10, -10, 330, 21 + i * 5, 1.9 + .25 * i, 16, 3.))

R = np.random.default_rng(6)
def field(a, b, gap, z, sc=(.8, 1.2), avoid=(), dy=6, f=1., nm=('rice', 4), flex=.16):
    x = a
    while x < b:
        if not any(p < x < q for p, q in avoid): st.prop(f'{nm[0]}{R.integers(nm[1])}', x, z, f, dy + R.uniform(-2, 4), R.uniform(*sc), R.random() < .3, 1, flex)
        x += gap * R.uniform(.55, 1.45)
field(1880, 2740, 30, 'back', nm=('ricep', 4)); field(1900, 2700, 95, 'grass', (.6, .85)); field(3000, 3320, 40, 'back', (.7, 1.), nm=('ricep', 4)); field(4960, 5700, 32, 'back', avoid=((5180, 5420),), nm=('ricep', 4)); field(4990, 5700, 130, 'grass', (.55, .8))
for x, i in ((2050, 0), (2470, 1), (5130, 0)): st.prop(f'scare{i}', x, 'back', 1, 4, .86, i, 1, .05)
F = 1.4
for x in (700, 1960, 2250, 2600, 3100, 3640, 4980, 5350, 5700): st.prop(f'ricef{R.integers(3)}', x * F, 'front', F, 60, R.uniform(.8, 1.05), 0, 1, .10)
for x in (1050, 1560, 3860): st.prop(f'bough{R.integers(2)}', x * F, 'top', F, -20, R.uniform(.9, 1.1), R.random() < .5, 1, .03)
for i in range(120):
    x = R.uniform(-560, 7300)
    if noise1(x, 5, 160) < .5 or 6200 < x < 6600 or 1880 < x < 2740: continue
    st.prop(f'tuft{R.integers(4)}', x, 'back' if R.random() < .6 else 'grass', 1, R.uniform(1, 5), R.uniform(.6, 1.2), R.random() < .5, 1, .2)
st.extra = dict(accent='#d9a13a', veil=.62, sun=[[-900, .62, .47, 1., 1], [1700, .8, .24, .42, .95], [4900, .60, .44, 1.0, 1], [6000, .5, .44, 1.12, 1]], refl=[[-600, 900], [3720, 4920]], water=[[-600, 900, 50, 175, 1], [3740, 4900, 55, 175, 1], [-560, 520, 0, 34, NEAR], [2380, 3140, 4, 34, NEAR]],
    birds=['bird', [[200, 9], [2300, 6], [4700, 8], [6100, 11]]], spin=[['wheel', 4166, -46, 1, .35, 1.05]], wx=['leafa', 'leafb', 'leafc'], wrate=1.6,
    smoke=[['smoke', 1395, -204, 2, 1, 1, 0, 1, .8], ['smoke', 345, -120, 0, 1, 1, 0, 1, .4], ['smoke', 660, -110, 0, 1, 1, 0, 1, .4]])
st.cast('hoe', tool='hoe', s=1.9)
st.folk('man', 1880, 'hoe', 'vbow', n=16, fps=10)
st.folk('woman', 4408, 'wbow', 'wbow', d=-1, n=1); st.folk('child', 4452, 'kidwave', k='kid', d=-1)   # a mother and her child by the hut
for x, d in ((2990, 1), (3135, -1), (3205, 1), (3290, -1), (5240, 1), (5390, -1), (5452, 1)): st.beast('crow', x, d=d)   # they are on the road until the first blade is drawn
st.beast('heron', 560, 74, p=3, r=60); st.beast('heron', 4720, 78, p=3, d=-1, r=50)
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    if '-s' not in sys.argv: st.sheet([60, 700, 1330, 2100, 2600, 3300, 4100, 4760, 5400, 6300], f'{K}/c2.png')
    if '-p' in sys.argv: st.save()
