"""THE GREAT SHAPES: one a scene. A thing far bigger than anybody on the road, cut by the edge of the picture, in two flat tones
with the light from one side, dark at its head and gone to bare paper before it comes down to the height of a man.
python3 giants.py [name ...]        paints them to the cache and lays them out on one sheet, with a man for scale
python3 giants.py -p                writes media/kaze/c<n>-g_*.webp and the list world.js reads (painted.json: giants)
Run it after any c<n>.py -p, which clears its chapter's files."""
from land import *
F = .26; TOP = -640; S_ = 1.15
PAPER = {1: (.972, .957, .918), 2: (.976, .955, .898), 3: (.970, .958, .930), 4: (.940, .950, .968), 5: (.980, .955, .930)}
# what each of them makes needless: the pale far ranges, and the tiles of the middle distance that would stand on top of it
DROP = {1: ['far', 'mid0', 'mid1', 'mid2'], 2: ['far', 'mid1', 'mid2'], 3: ['far', 'mid0', 'mid1', 'mid2', 'biggate'], 4: ['far', 'mid1', 'mid2'], 5: ['far', 'mid1', 'keep']}
GI = []
def giant(ch, name, at, w, h=600, f=F, **kw):
    """at: where on the road the lens stands when the middle of it is in the middle of the page"""
    def d(fn): GI.append(dict(ch=ch, name=name, at=at, w=w, h=h, f=f, fn=fn, **kw)); return fn
    return d
def ramp(S, y0, y1, p=1.): t = np.clip((S.ys() - y0) / (y1 - y0), 0, 1); t = t * t * (3 - 2 * t); return np.repeat(((1 - t) ** p)[:, None], S.w, 1).astype(np.float32)
def tone(S, poly, D, pig, y0=-330, y1=-96, rough=1.6, cell=26, seed=1, cloud=.22, edge=.16, p=1.1, cover=1.):
    """one flat tone of wash inside a cut edge, thinned with water toward its foot"""
    m = S.mask(poly, rough=rough, cell=cell, seed=seed); f = m * ramp(S, y0, y1, p)
    if cover: S.cover((m * ramp(S, -170, -70) * cover).astype(np.float32))
    S.wash(f, D, pig, edge=edge, ew=1.6, gran=.14, cloud=cloud, cell=190, seed=seed + 3); return m
def cut(S, pts, w, D, pig, seed=0, dry=(.1, .85), taper=(.05, .5), **k): S.stroke(pts, w, D, dry=dry, taper=taper, pig=pig, wet=.35, seed=seed, **k)
def reserve(S, pts, w, seed=0, a=.9):
    """bare paper left standing: a fall of water, a crack of light"""
    P = catmull(np.array([(p[0], p[1], p[2] if len(p) > 2 else 1) for p in pts], float), 3); R = RNG(seed); L = [(p[0] - w * p[2] * R.uniform(.42, .56), p[1]) for p in P]; Q = [(p[0] + w * p[2] * R.uniform(.42, .56), p[1]) for p in P]
    S.lift((S.mask(L + Q[::-1], blur=.5) * a).astype(np.float32))
def curve(*P, n=4): return [(p[0], p[1]) for p in catmull(np.array([(a, b, 1) for a, b in P], float), n)]

# ---------- 1: the grove, the wall of rock ----------
MOSS = mixp(INK, GREEN, .42); DEEP = mixp(INK, GREEN, .16)
@giant(1, 'culms', 2000, 640, 620)
def culms(S):
    # five trunks of a grove so old that a man is as tall as one joint of it
    for x, w, l, D, sd in ((-226, 40, 10, .30, 5), (232, 34, -8, .26, 6), (128, 58, -14, .46, 7), (-96, 92, 22, .78, 8)):
        y = 20.; tp = -622; q = lambda yy: x + l * (yy / tp) + 5 * math.sin(yy / 210 + sd); nodes = []; yy = -40 - 23 * (sd % 3); st = 2.05 * w + 34
        while yy > tp: nodes.append(yy); yy -= st
        ys = np.linspace(y, tp, 90); g = lambda yy: 1 + .045 * max(0, 1 - min(abs(yy - n) for n in nodes) / 9)
        Lf = [(q(v) - w / 2 * g(v), v) for v in ys]; Rt = [(q(v) + w / 2 * g(v), v) for v in ys]; tone(S, Lf + Rt[::-1], D * .62, MOSS, -300, -84, rough=.5, seed=sd)
        sh = [(q(v) + w * .10 + 2 * math.sin(v / 60), v) for v in ys]; tone(S, sh + Rt[::-1], D * .95, DEEP, -330, -96, rough=.7, seed=sd + 10, cover=0)
        for n in nodes:
            k = float(np.clip((-n - 96) / 210, 0, 1))
            if k < .05: continue
            c = q(n); bow = w * .10; reserve(S, [(c - w * .5, n + 3 - bow * .2), (c, n + 3 + bow), (c + w * .5, n + 3 - bow * .2)], 1, a=0); S.stroke([(c - w * .51, n, 1), (c, n + bow, 1.1), (c + w * .51, n, 1)], max(2.4, w * .045), D * 2.1 * k, dry=(0, .4), taper=(.03, .05), pig=DEEP, seed=int(-n)); m = S.mask(curve((c - w * .49, n - 5), (c, n - 5 + bow), (c + w * .49, n - 5)) + curve((c + w * .49, n - 1.6), (c, n - 1.6 + bow), (c - w * .49, n - 1.6)), blur=.6); S.lift((m * .75 * k).astype(np.float32))
@giant(1, 'wall', 4150, 980, 620)
def wall(S):
    # a wall of rock comes in from the right and goes out of the top of the picture; one thread of water falls down it
    e = [(-196, 30), (-190, -70), (-168, -150), (-176, -214), (-132, -262), (-138, -330), (-92, -372), (-84, -436), (-40, -470), (-22, -540), (24, -580), (40, -640)]
    tone(S, e + [(460, -640), (460, 30)], .44, mixp(INK, GREEN, .20), -330, -92, 4, 40, 3)
    for P, D in (([(-92, -372), (-84, -436), (-40, -470), (-22, -540), (24, -580), (40, -640), (150, -640), (112, -560), (120, -470), (60, -400), (66, -300), (20, -230), (10, -90), (-60, -90), (-44, -220), (-66, -300)], .50),
                 ([(230, -640), (212, -520), (244, -430), (206, -330), (222, -220), (196, -90), (300, -90), (330, -240), (322, -380), (366, -470), (350, -640)], .42)): tone(S, P, D, DEEP, -340, -120, 5, 34, int(D * 100), cover=0)
    R = RNG(4)
    for i in range(26): x = R.uniform(-60, 420); y = R.uniform(-600, -260); l = R.uniform(40, 150); cut(S, [(x, y, 1), (x - l * .12, y + l * .5, .8), (x - l * .06, y + l, .3)], R.uniform(5, 20), .34 * min(1, (-y - 180) / 200), DEEP, i, dry=(.45, 1.02))
    reserve(S, [(172, -646, .8), (170, -520, .7), (176, -500, 1), (173, -360, .9), (177, -340, 1.3), (174, -180, 1.5), (172, -60, 2.4)], 9, 5, .96)
    for x, y, h, s in ((-128, -330, 40, 1), (-34, -468, 46, -1)):   # two pines, to say how big it is
        S.stroke([(x, y + 4, 1), (x - 4, y - h * .5, .8), (x - 12, y - h, .4)], 3.4, 1.5, pig=INK, seed=h)
        for a, b, r in ((-20, .95, 15), (-2, .72, 17), (-24, .55, 13)): S.stroke([(x + a - r, y - h * b, .5), (x + a, y - h * b - 4, 1.2), (x + a + r, y - h * b, .5)], 6.5, 1.35, dry=(.1, .7), pig=INK, seed=int(b * 100))

# ---------- 2: the stair of fields, the old tree ----------
UMB = mixp(INK, OCHRE, .55); EARTH = mixp(INK, OCHRE, .30)
@giant(2, 'stair', 800, 1040, 560, flip=1)
def stair(S):
    # one great shoulder of a hill, and the fields go round it: each a lip of gold over its own shadow, closer together the higher they climb
    n = 8; ys = [-124.]; [ys.append(ys[-1] - (78, 50, 66, 40, 52, 30, 38, 24)[i]) for i in range(n)]; edge = lambda y: -470 + 150 * ((-y - 100) / 460) + 330 * ((-y - 100) / 460) ** 2.1   # the hill's left edge at height y
    prof = [(-600, 40), (-600, -96)]
    for i, y in enumerate(ys): r = ys[i] - ys[i + 1] if i + 1 < len(ys) else 20; x = edge(y); prof += [(x - 8, y + r * .34), (x - 2, y + 3), (x + 5, y - 1)]
    prof += [(edge(ys[-1] - 40) + 40, ys[-1] - 44), (edge(-600) + 120, -600), (600, -600), (600, 40)]
    tone(S, prof, .40, UMB, -400, -92, 1.2, 46, 3, cloud=.3)
    for i, y in enumerate(ys):
        r = (ys[i - 1] - y) if i else 64; k = float(np.clip((-y - 100) / 150, 0, 1)); x = edge(y); sag = 5 + 9 * (1 - i / n)
        tl = .012 + .017 * i; Q = curve((x - 4, y + 2), (x + 26, y - 1), (x + 170, y + sag * .5 - 170 * tl), (x + 430, y + sag - 430 * tl), (x + 760, y + sag * .7 - 760 * tl), (x + 1200, y + sag - 1200 * tl))   # they fan: the far end of each field is higher, and more so the higher it lies
        for d, f in ((.30, 1.), (.62, .5), (1., .22)):   # the riser's shadow: dark under the lip, gone before the next field
            m = S.mask(Q + [(a, b + r * d + 3 * math.sin(a / 90 + i)) for a, b in Q[::-1]], blur=1.5 + 5 * d); S.wash((m * ramp(S, -400, -92)).astype(np.float32), (.46 if i < 4 else .3) * f * (.5 + .5 * k), EARTH, edge=0, gran=.2, cloud=.3, cell=140, seed=i * 3 + int(d * 10))
        if k > .04: S.stroke([(a, b, .5 + .5 * math.sin(j * .7 + i) ** 2) for j, (a, b) in enumerate(Q[::2])], 5.5 - .25 * i, 1.0 * k, dry=(.05, .55), taper=(.01, .2), pig=GOLD, wet=.4, seed=40 + i)
    for x, y in ((-40, ys[2] - 3), (-22, ys[2] - 3)):   # three stooks, to say how big it is
        S.stroke([(x, y + 1, 1), (x + 1, y - 9, .5), (x + 2, y - 15, .15)], 7, 1.1, dry=(0, .3), pig=EARTH, seed=int(x))
@giant(2, 'tree', 3700, 900, 620)
def tree(S):
    # a camphor older than the road: the crown is one flat cloud of dark, the trunk is as wide as a house
    R = RNG(8); ctr = [(-250, -390, 150, 84), (-120, -470, 170, 100), (60, -500, 190, 110), (230, -430, 170, 96), (330, -340, 110, 60), (-340, -310, 92, 46), (0, -400, 210, 80)]; X, Y = np.meshgrid(S.xs(), S.ys()); fld = np.full((S.h, S.w), -9., np.float32)
    for x, y, a, b in ctr: fld = np.maximum(fld, 1 - np.sqrt(((X - x) / a) ** 2 + ((Y - y) / b) ** 2))
    fld = fld + (S.noise(46, 4, seed=5) - .5) * .34; m = np.clip(fld * 26 + .5, 0, 1).astype(np.float32)
    for k, L in enumerate(([(-52, -262), (-96, -322), (-160, -362), (-240, -384)], [(40, -276), (84, -334), (150, -372), (230, -400)])):   # two limbs that leave the trunk high up, close under the crown
        P = np.array(curve(*L)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); w = np.linspace(22, 9, len(P))[:, None]; tone(S, list(map(tuple, P + N * w)) + list(map(tuple, (P - N * w)[::-1])), .62, EARTH, -330, -100, 2, 30, 60 + k, cover=0)
    tr = curve((-120, 30), (-86, -60), (-66, -150), (-70, -260), (-110, -360)) + curve((96, -380), (48, -270), (52, -160), (84, -60), (140, 30)); tone(S, tr, .62, EARTH, -330, -100, 2, 30, 6)
    tone(S, curve((30, -400), (22, -270), (26, -160), (52, -60), (92, 30)) + curve((140, 30), (84, -60), (52, -160), (48, -270), (96, -380)), .7, EARTH, -330, -100, 2, 30, 7, cover=0)
    for i in range(22):   # bark: long dry drags that follow the flare of the trunk
        u = R.uniform(-.85, .9); y = R.uniform(-380, -190); f_ = lambda y: 62 + 60 * max(0., (y + 190) / 220) ** 2; l = R.uniform(60, 150); cut(S, [(-8 + u * f_(y), y, .8), (-8 + u * f_(y + l * .5), y + l * .5, 1), (-8 + u * f_(y + l), y + l, .4)], R.uniform(4, 13), .5, EARTH, i + 40, dry=(.35, 1.02))
    S.cover(m * .92); S.wash(m, .52, UMB, edge=.25, ew=2, gran=.2, cloud=.25, cell=160, seed=3); up = np.full_like(fld, -9.)
    for x, y, a, b in ctr: up = np.maximum(up, 1 - np.sqrt(((X - x + a * .16) / (a * .92)) ** 2 + ((Y - y + b * .42) / (b * .80)) ** 2))
    sh = (m * np.clip(.5 - (up + (S.noise(40, 4, seed=15) - .5) * .5) * 26, 0, 1)).astype(np.float32); S.wash(sh, .74, EARTH, edge=.1, gran=.2, cloud=.2, cell=160, seed=5)

# ---------- 3: the first gate, the mountain of gates ----------
VRED = mixp(VERM, INK, .10); VDK = mixp(VERM, INK, .34)
@giant(3, 'gate', 700, 1100, 640, f=.44)   # nearer than the mountain, so it has left the page before the mountain comes
def gate(S):
    # two posts and the underside of a beam: that is all of it that fits
    for x, w, l, D in ((-268, 86, 26, .95), (300, 86, -26, .95)):
        a = [(x - w / 2, 30), (x - w / 2 + l, -644)]; b = [(x + w / 2 + l, -644), (x + w / 2, 30)]; tone(S, a + b, D * .74, VRED, -360, -84, 1.2, 60, int(x) + 400, p=1.); c = [(x + w * .12, 30), (x + w * .12 + l, -644)]; tone(S, c + b, D * .55, VDK, -360, -100, 1.2, 60, int(x) + 401, cover=0)
        R = RNG(int(x) + 400)
        for i in range(9): u = R.uniform(-.44, .44) * w; y = R.uniform(-620, -330); cut(S, [(x + u + l * y / -644, y), (x + u + l * (y + 190) / -644, y + R.uniform(110, 190))], R.uniform(2, 7), .5, VDK, i, dry=(.4, 1.0))
    P = [(-560, -470), (560, -476), (560, -404), (-560, -398)]; tone(S, P, .78, VRED, -400, 200, 1.4, 70, 9, cover=1.); tone(S, [(-560, -432), (560, -437), (560, -404), (-560, -398)], .62, VDK, -300, 300, 1.4, 70, 10, cover=0)
    P = curve((-560, -590), (0, -566), (560, -596)); tone(S, [(-560, -660), *P, (560, -660)], 1.0, mixp(INK, VERM, .12), -300, 300, 1.5, 70, 11)
@giant(3, 'peak', 3800, 1000, 620)
def peak(S):
    # one cone of stone, and the gates going up the edge of its shadow until they are too small to see
    e = [(-500, 40), (-400, -60), (-300, -180), (-206, -300), (-120, -420), (-52, -520), (-14, -574), (10, -584), (34, -566)]; r = [(80, -500), (170, -380), (262, -262), (370, -140), (500, 0), (500, 40)]
    tone(S, e + r, .34, mixp(INK, INDIGO, .22), -400, -84, 4, 46, 3); rd = [(10, -584), (2, -500), (36, -430), (6, -350), (52, -280), (22, -190), (70, -90), (60, 0)]; tone(S, rd + [(500, 0)] + r[::-1] + [(34, -566)], .56, mixp(INK, INDIGO, .14), -420, -96, 4, 40, 4, cover=0)
    P = catmull(np.array([(150, -112, 1), (40, -190, 1), (98, -272, 1), (22, -346, 1), (60, -420, 1), (12, -486, 1), (18, -552, 1)], float), 1.); d = 0; nx = 0
    for a, b in zip(P, P[1:]):
        d += math.hypot(*(b[:2] - a[:2]))
        if d < nx: continue
        t = np.clip((-a[1] - 90) / 470, 0, 1); h = 30 * (1 - t) ** 1.2 + 6; nx = d + h * 1.5; x, y = a[0], a[1]; k = float(np.clip((-a[1] - 80) / 110, 0, 1)); q = dict(dry=(0, .3), taper=(0, .02), pig=VERM, wet=.4, seed=int(d))
        for s in (-1, 1): S.stroke([(x + s * h * .36, y, 1), (x + s * h * .32, y - h * .9, 1)], h * .13, 1.5 * k, **q)
        S.stroke([(x - h * .62, y - h * 1.02, 1), (x, y - h * .96, 1), (x + h * .62, y - h * 1.02, 1)], h * .19, 1.7 * k, **q); S.stroke([(x - h * .42, y - h * .7, 1), (x + h * .42, y - h * .7, 1)], h * .10, 1.4 * k, **q)

# ---------- 4: the mountain, the notch ----------
ICE = mixp(INDIGO, INK, .34); BLU = mixp(INDIGO, INK, .52)
def shade(S, poly, D, pig, y0, y1, seed, blur=5., rough=3.):
    """a plane in shadow with no cut edge: the wash is let run into the wet of the tone under it"""
    m = S.mask(poly, rough=rough, cell=40, seed=seed, blur=blur); S.wash((m * ramp(S, y0, y1, 1.1)).astype(np.float32), D, pig, edge=0, gran=.16, cloud=.3, cell=170, seed=seed + 3); return m
@giant(4, 'mountain', 1500, 1160, 620)
def mountain4(S):
    # one cone. The light is on its left; the right side is one plane of shadow that begins at a single ridge; snow lies in three long runs
    e = curve((-580, 20), (-440, -84), (-320, -196), (-214, -310), (-128, -420), (-58, -506), (-14, -552), (6, -562)); r = curve((6, -562), (30, -540), (78, -462), (150, -366), (236, -262), (340, -160), (460, -70), (580, 0))
    tone(S, e + r, .26, ICE, -440, -84, 1.6, 60, 3); rd = curve((6, -562), (16, -500), (2, -430), (26, -350), (8, -270), (34, -180), (24, -90), (40, 0))
    shade(S, rd + r[::-1], .78, BLU, -450, -96, 4, blur=3.5); shade(S, curve((6, -562), (40, -520), (60, -440), (110, -360), (150, -260)) + r[::-1][6:], .34, BLU, -470, -180, 9, blur=9)
    for P, D in ((curve((-128, -420), (-150, -350), (-140, -290), (-176, -220), (-190, -160)) + curve((-250, -160), (-222, -230), (-200, -300), (-196, -370)), .26), (curve((-320, -196), (-330, -150), (-360, -110)) + curve((-420, -110), (-380, -160)), .14)): shade(S, P, D * .7, BLU, -440, -120, int(D * 100), blur=10)
    for i, L in enumerate(([(4, -556, .5), (-8, -500, 1), (-2, -430, .8), (-18, -360, .5), (-10, -300, .15)], [(-40, -520, .4), (-62, -460, .9), (-56, -400, .5), (-74, -350, .12)], [(20, -536, .4), (44, -470, .8), (40, -410, .3)])): reserve(S, L, 13 - 3 * i, 7 + i, .8)
@giant(4, 'notch', 4950, 1100, 640)
def notch(S):
    # two walls, and the moon in the cut between them
    for P, Q, sd in (([(-560, -650), (-196, -650), (-214, -560), (-170, -480), (-196, -396), (-150, -300), (-172, -220), (-140, -120), (-150, 30), (-560, 30)], [(-196, -650), (-214, -560), (-170, -480), (-196, -396), (-150, -300), (-172, -220), (-140, -120), (-150, 30), (-262, 30), (-250, -130), (-286, -240), (-250, -340), (-300, -430), (-268, -540), (-300, -650)], 3),
                     ([(560, -650), (300, -650), (262, -570), (276, -470), (214, -400), (222, -300), (176, -230), (190, -130), (170, 30), (560, 30)], [(560, -650), (430, -650), (400, -520), (420, -420), (360, -330), (384, -220), (330, -120), (340, 30), (560, 30)], 5)):
        tone(S, P, .46, ICE, -400, -90, 2.5, 60, sd); shade(S, Q, .70, BLU, -410, -100, sd + 1, blur=5, rough=2.5); R = RNG(sd); a, b = min(p[0] for p in P), max(p[0] for p in P)

# ---------- 5: the rampart, the keep ----------
ASH = mixp(INK, ROSE, .18); PLUM = mixp(INK, ROSE, .32)
@giant(5, 'rampart', 300, 1100, 620, flip=1)
def rampart(S):
    # the corner of the castle's stone foot, a curve like the edge of a fan, and it does not end
    E_ = curve((-230, 30), (-196, -90), (-140, -210), (-92, -340), (-64, -470), (-52, -650)); tone(S, E_ + [(560, -650), (560, 30)], .32, PLUM, -380, -88, 2, 40, 3); A = curve((-40, 30), (-24, -90), (6, -210), (30, -340), (44, -470), (50, -650)); tone(S, A + [(560, -650), (560, 30)], .52, ASH, -390, -96, 2, 40, 4, cover=0)
    R = RNG(6); y = -120.
    while y > -640:   # the great stones, a course at a time: only their dark joints, and not all of them
        h = 34 + 14 * R.random(); k = float(np.clip((-y - 120) / 240, 0, 1)); xe = np.interp(-y, [-p[1] for p in E_], [p[0] for p in E_]); x = xe + R.uniform(20, 70)
        while x < 560:
            w = R.uniform(48, 104)
            if R.random() < .62: S.stroke([(x, y + R.uniform(-2, 2), 1), (x + w * .5, y + R.uniform(-3, 3), .8), (x + w, y, .5)], 2.6, .9 * k, dry=(.1, .8), pig=ASH, seed=int(x * 3 - y))
            if R.random() < .40: S.stroke([(x, y, 1), (x + R.uniform(-5, 5), y - h, .6)], 2.4, .85 * k, dry=(.1, .8), pig=ASH, seed=int(x * 5 - y))
            x += w
        y -= h
@giant(5, 'keep', 2500, 900, 620)
def keep(S):
    # the keep itself, five roofs of it, black on the first light
    # white plaster under black tile, the light from the left; each storey a little less than the one that carries it
    tone(S, curve((-300, 30), (-262, -50), (-228, -128)) + curve((228, -128), (262, -50), (300, 30)), .40, ASH, -260, -60, 1.5, 40, 3); y = -126.
    for i, (W, h) in enumerate(((392, 78), (320, 74), (250, 72), (184, 78))):
        k = .55 + .15 * i; wt = y - h * .74; tone(S, [(-W / 2, y), (-W / 2 + 3, wt), (W / 2 - 3, wt), (W / 2, y)], k * .22, PLUM, -300, -90, .6, 40, 10 + i); tone(S, [(W * .17, y), (W * .17, wt), (W / 2 - 3, wt), (W / 2, y)], k * .85, PLUM, -300, -90, .6, 40, 20 + i, cover=0)
        for q in np.arange(-W * .40, W * .45, 34 - 2 * i): S.wash(S.mask([(q - 4, y - h * .22), (q - 4, y - h * .50), (q + 4, y - h * .50), (q + 4, y - h * .22)], blur=.4) * ramp(S, -200, -90), 1.0 * k + .2, ASH, edge=.1, cell=30)
        o = 34 - 3 * i; ru = wt - 25 + 2 * i; W2 = (320, 250, 184, 96)[i]; e0 = wt + 7
        ro = curve((-W / 2 - o, e0 - 9), (-W / 2 - o * .3, e0 - 6), (-W2 / 2 - 6, ru)) + curve((W2 / 2 + 6, ru), (W / 2 + o * .3, e0 - 6), (W / 2 + o, e0 - 9)) + curve((W / 2 + o - 2, e0 - 3), (W / 2 + o * .2, e0 + 2), (0, e0 + 3), (-W / 2 - o * .2, e0 + 2), (-W / 2 - o + 2, e0 - 3)); tone(S, ro, 1.15 + .12 * i, ASH, -320, -80, .5, 40, 30 + i)
        if i in (0, 2):   # a gable breaks the line of the eaves
            gx, gw, gh_ = (-W * .13, 62, 58) if i == 0 else (-W * .05, 46, 44); T = curve((gx - gw, e0 - 1), (gx - gw * .42, e0 - gh_ * .42), (gx, e0 - gh_)) + curve((gx, e0 - gh_), (gx + gw * .42, e0 - gh_ * .42), (gx + gw, e0 - 1)); tone(S, T, 1.25, ASH, -320, -80, .5, 40, 50 + i); In = [(gx + (a - gx) * .62, e0 - 2 + (b - e0 + 2) * .62) for a, b in T]; m = S.mask(In, blur=.4); S.lift(m * .86)
        y = ru + 3
    ru = y - 3; tone(S, curve((-62, ru + 4), (-42, ru - 14), (-34, ru - 34)) + curve((34, ru - 34), (42, ru - 14), (62, ru + 4)), 1.6, ASH, -320, -80, .5, 40, 60); S.stroke([(-46, ru - 38, 1), (-30, ru - 34, .8), (30, ru - 34, .8), (46, ru - 38, 1)], 7, 1.8, dry=(0, .1), taper=(.02, .02), pig=ASH)
    for s in (-1, 1): S.stroke([(s * 40, ru - 36, 1), (s * 45, ru - 50, .7), (s * 37, ru - 60, .25)], 7, 1.7, pig=ASH)

def paint(g, s=S_):
    import time; t = time.time(); S = Sheet(-g['w'] / 2, -g['h'], g['w'] / 2, 30, s, PAPER[g['ch']], seed=g['ch'] * 50 + len(g['name'])); g['fn'](S)
    # the sides that run out of their sheet dry out before its edge
    e = np.clip((g['w'] / 2 - np.abs(S.xs())) / 90, 0, 1); im = Stage.px(S); im[..., 3] = (im[..., 3] * (e * e * (3 - 2 * e))[None, :]).astype(np.uint8); return (im[:, ::-1].copy() if g.get('flip') else im), time.time() - t
def one(i):
    cv2.setNumThreads(1); g = GI[i]; im, t = paint(g); np.save(f"{CACHE}/g{g['ch']}-{g['name']}.npy", im); return f"{g['ch']}-{g['name']} {im.shape} {t:.1f}s"
if __name__ == '__main__':
    from multiprocessing import Pool
    os.makedirs(CACHE, exist_ok=True); only = [a for a in sys.argv[1:] if a[0] != '-']; P = [i for i, g in enumerate(GI) if (g['name'] in only if only else True)]
    if '-n' not in sys.argv:
        with Pool(4) as p: [print(m, flush=True) for m in p.imap_unordered(one, P)]
    L = [np.load(f"{CACHE}/g{g['ch']}-{g['name']}.npy") for g in GI]; T = []; tot = 0
    if '-o' in sys.argv:   # only the ones named: their two pictures and their line in the list, everything else as it lies
        M = json.load(open(MAN))
        for g, im in zip(GI, L):
            if g['name'] not in only: continue
            a = im[..., 3]; ys, xs = np.where(a.max(1) > 2)[0], np.where(a.max(0) > 2)[0]; y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1; t = im[y0:y1, x0:x1]; nm = f"g_{g['name']}"
            for half in (0, 1): I = t if not half else cv2.resize(t, ((t.shape[1] + 1) // 2, (t.shape[0] + 1) // 2), interpolation=cv2.INTER_AREA); p = f"{OUT}/c{g['ch']}-{nm}{'-h' if half else ''}.webp"; Image.fromarray(I).save(p, 'WEBP', quality=int(os.environ.get('GQ', 72)), alpha_quality=int(os.environ.get('GA', 95)), method=6); half or print(nm, os.path.getsize(p) // 1024, 'KB')
            row = [nm, g['at'], g['f'], round(-g['w'] / 2 + x0 / S_, 1), round(-g['h'] + y0 / S_, 1), round((x1 - x0) / S_, 1), round((y1 - y0) / S_, 1)]; G = M[str(g['ch'])]['giants']; M[str(g['ch'])]['giants'] = [row if q[0] == nm else q for q in G] if any(q[0] == nm for q in G) else G + [row]
        json.dump(M, open(MAN, 'w'), separators=(',', ':'), ensure_ascii=False)
    if '-p' in sys.argv:
        M = json.load(open(MAN)); [M[str(c)].__setitem__('giants', []) for c in range(1, 6)]
        for f in os.listdir(OUT):
            if '-g_' in f: os.remove(os.path.join(OUT, f))
        for g, im in zip(GI, L):
            a = im[..., 3]; ys, xs = np.where(a.max(1) > 2)[0], np.where(a.max(0) > 2)[0]; y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1; t = im[y0:y1, x0:x1]; nm = f"g_{g['name']}"
            for half in (0, 1): I = t if not half else cv2.resize(t, ((t.shape[1] + 1) // 2, (t.shape[0] + 1) // 2), interpolation=cv2.INTER_AREA); p = f"{OUT}/c{g['ch']}-{nm}{'-h' if half else ''}.webp"; Image.fromarray(I).save(p, 'WEBP', quality=72, alpha_quality=95, method=6); half or print(nm, os.path.getsize(p) // 1024, 'KB'); tot += 0 if half else os.path.getsize(p)
            M[str(g['ch'])]['giants'].append([nm, g['at'], g['f'], round(-g['w'] / 2 + x0 / S_, 1), round(-g['h'] + y0 / S_, 1), round((x1 - x0) / S_, 1), round((y1 - y0) / S_, 1)])
        for c, D in DROP.items():
            for l in M[str(c)]['layers']:
                for i, t in enumerate(l['t']):   # a tile whose neighbour goes dries out toward the gap: it was cut there with a knife
                    gone = lambda j: 0 <= j < len(l['t']) and l['t'][j][0] in D
                    if l['name'] != 'mid' or t[0] in D or not (gone(i - 1) or gone(i + 1)): continue
                    for hf in ('', '-h'):
                        p = f"{OUT}/c{c}-{t[0]}{hf}.webp"; a = np.array(Image.open(p).convert('RGBA')); w = a.shape[1]; x = np.arange(w) / w; e = np.ones(w)
                        if gone(i - 1): e = np.minimum(e, np.clip(x / .3, 0, 1))
                        if gone(i + 1): e = np.minimum(e, np.clip((1 - x) / .3, 0, 1))
                        a[..., 3] = (a[..., 3] * (e * e * (3 - 2 * e))[None, :]).astype(np.uint8); Image.fromarray(a).save(p, 'WEBP', quality=60, alpha_quality=80, method=6); print('  feathered', c, t[0])
                for t in l['t']:
                    if l['name'] in D or t[0] in D: [os.path.exists(p) and (print('  out', c, t[0]), os.remove(p)) for p in (f"{OUT}/c{c}-{t[0]}.webp", f"{OUT}/c{c}-{t[0]}-h.webp")]
                l['t'] = [t for t in l['t'] if l['name'] not in D and t[0] not in D]
        json.dump(M, open(MAN, 'w'), separators=(',', ':'), ensure_ascii=False); print('all', tot // 1024, 'KB')
    for g, im in zip(GI, L):   # a wide page: 830 x 467 of the road, the ground at 0.72 of it
        k = .72; bg = np.ones((336, 598, 3), np.float32) * np.float32(PAPER[g['ch']]); gy = int(336 * .93); I = cv2.resize(im.astype(np.float32) / 255 * np.dstack([im[..., 3:] / 255.] * 3 + [np.ones_like(im[..., 3:], np.float32)]).astype(np.float32), None, fx=k / S_, fy=k / S_, interpolation=cv2.INTER_AREA); h, w = I.shape[:2]; oy = gy + int(30 * k) - h; ox = 299 - w // 2; X0, X1, Y0, Y1 = max(0, ox), min(598, ox + w), max(0, oy), min(336, oy + h); q = I[Y0 - oy:Y1 - oy, X0 - ox:X1 - ox]; bg[Y0:Y1, X0:X1] = bg[Y0:Y1, X0:X1] * (1 - q[..., 3:]) + q[..., :3]
        cv2.line(bg, (0, gy), (598, gy), (.1, .1, .1), 3); cv2.ellipse(bg, (240, gy - 40), (9, 40), 0, 0, 360, (.07, .07, .08), -1); T.append(cv2.copyMakeBorder(bg, 3, 3, 3, 3, cv2.BORDER_CONSTANT, value=(.4, .4, .4)))
    while len(T) % 3: T.append(np.ones_like(T[0]))
    Image.fromarray((np.clip(np.vstack([np.hstack(T[i:i + 3]) for i in range(0, len(T), 3)]), 0, 1) * 255).astype(np.uint8)).save(os.environ.get('KAZE_OUT', '/tmp/') + 'giants.png')
