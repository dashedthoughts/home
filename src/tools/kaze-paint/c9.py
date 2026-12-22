"""The story pictures: eight full-screen paintings, each in four or five planes, with the people posed by story_cast.py.
Space: the origin is the middle of the screen, one unit is a nine-hundredth of its height, y grows downward. The lowest fifth of
every picture is dark ink, so words can sit on it in white."""
import pickle
from kit import *
PAPER = (.962, .944, .904); st = Stage(9, 'story', PAPER); X0, X1, Y0, Y1 = -960, 960, -474, 474
FIRE = mixp(VERM, AMBER, .45); HOT = mixp(VERM, AMBER, .78); DEEP = mixp(VERM, INK, .30); SOOT = mixp(INK, WARM, .12); BLUE = mixp(INDIGO, INK, .42); PK = mixp(PINK, ROSE, .08); GD = mixp(DAWN, GOLD, .35)
CD = os.path.join(CACHE, 'story')
def fig(name): return pickle.load(open(f'{CD}/{name}.pkl', 'rb'))
def stick(S, name, x, y, k, face=1, i=0, tone=1., rim=None):
    """set a posed figure into the picture; k = units of the picture per unit of the figure. Returns where its joints landed"""
    d = fig(name); im, J = d['f'][i]; r = k * S.s / d['s']; w, h = max(1, round(im.shape[1] * r)), max(1, round(im.shape[0] * r)); p = im.astype(np.float32) / 255; p[..., :3] *= p[..., 3:]; p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA if r < 1 else cv2.INTER_CUBIC); b = d['box']
    ox = S.X(x) + (b[0] * k * S.s if face > 0 else -b[2] * k * S.s); oy = S.Y(y) - b[3] * k * S.s
    if face < 0: p = p[:, ::-1]
    ox, oy = int(round(ox)), int(round(oy)); a0, a1, c0, c1 = max(0, -oy), min(h, S.h - oy), max(0, -ox), min(w, S.w - ox)
    if a1 > a0 and c1 > c0: q = np.clip(p[a0:a1, c0:c1], 0, 1); a = q[..., 3]
    if a1 > a0 and c1 > c0 and rim: e = cv2.GaussianBlur(cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(rim[0] * S.s) + 1,) * 2)), (0, 0), .8); S.cover(e, rim[1], (oy + a0, ox + c0))   # a line of paper round him, cut like a woodblock, so that he stands clear of what is behind
    if a1 > a0 and c1 > c0: S.cover(a * tone, (q[..., :3] / np.maximum(a[..., None], 1e-3)), (oy + a0, ox + c0))
    return {n: (x + face * v[0] * k, y - v[1] * k) for n, v in J.items()}
# ---- one height chart, one law of perspective (src/games/kaze/people.json), shared with scenes.js. No size of a person is chosen by hand
LAW = json.load(open(os.path.join(HERE, '../../src/games/kaze/people.json'))); WF = f'{CACHE}/c9-who.json'; st.extra = dict(who=json.load(open(WF)) if os.path.exists(WF) else {}, stand={})
def man(pic, y): q = LAW['law'][pic]; return q['k'] * (y - q['h'])   # how tall a grown man is whose feet stand at y
def person(S, name, who, pic, x, y, face=1, i=0, oy=0., ox=0., tone=1., rim=None):
    """a posed figure at (x, y) of a layer whose own origin lies at (ox, oy) of the picture: its size follows from who it is and where the feet stand"""
    h = LAW['chart'][who] * man(pic, y + oy); st.extra['who'].setdefault(pic, {})[name] = [who, CUR[0], round(x, 1), round(y, 1), round(h, 1)]; json.dump(st.extra['who'], open(WF, 'w')); k = h / fig(name)['stand']; return {**stick(S, name, x, y, k, face, i, tone, rim), 'k': k}
def actor(sprite, name, who, w, h, ax, ay, s, frames, extra=None, k=2.4):
    """a walking part for scenes.js: baked at k units per unit of the figure, its standing height goes into the manifest"""
    def go(S, i=0): J = stick(S, name, 0, 0, k, 1, i); extra and extra(S, J, i, k)
    st.sprite(sprite, w, h, ax, ay, s, go, frames=frames); st.extra['stand'][sprite] = [round(fig(name)['stand'] * k, 2), who]
CUR = ['']
def L(id, name, f, paint, x0=X0, y0=Y0, x1=X1, y1=Y1, s=.8, q=50): CUR[0] = f'{id}-{name}'; st.layer(CUR[0], f, 0, x0, y0, x1, y1, s, paint, q)
def full(S, col=None): S.cover(np.ones((S.h, S.w), np.float32), col)
def XY(S): return np.meshgrid(S.xs(), S.ys())
def top_wash(S, y1, D, pig, seed, p=1.2): n = noise(S.h, S.w, 330 * S.s, RNG(seed), 5, .55, rot=True); S.wash((S.grad(Y0, y1, 1, 0, p) * np.clip(n * 1.8 + .1, 0, 1.4)).astype(np.float32), D, pig, edge=0, cloud=.6, cell=170, seed=seed)
def glow(S, x, y, r, D, pig, sq=1.): X, Y = XY(S); S.ink((np.exp(-(((X - x) / r) ** 2 + ((Y - y) / (r * sq)) ** 2)) * D * (.75 + .5 * noise(S.h, S.w, 130 * S.s, RNG(r), 4, rot=True))).astype(np.float32), pig)
def dark(S, y, seed, pig=SOOT, tilt=0., rough=16, D=2.9):
    """the ground at the foot of the picture: one flood of ink with a torn dry lip"""
    R = RNG(seed); n = noise(1, S.w, 200 * S.s, R, 4)[0]; e = y + tilt * S.xs() + (n - .5) * rough * 2; d = S.ys()[:, None] - e[None, :]; m = np.clip(d / 3, 0, 1).astype(np.float32); S.cover(m); S.wash(m * np.clip(.86 + d / 160 * .2, .8, 1.06).astype(np.float32), D, pig, edge=.2, cloud=.22, cell=120, gran=.3, seed=seed)
    x = X0 - 60
    while x < X1: l = R.uniform(260, 620); yy = lambda a: y + tilt * a; S.stroke([(x + l * j / 5, yy(x + l * j / 5) + R.uniform(-5, 5), R.uniform(.7, 1.1)) for j in range(6)], R.uniform(16, 34), D, dry=(R.uniform(0, .4), R.uniform(.8, 1.02)), taper=(.04, .3), pig=pig, wet=.2, side=R.uniform(-.3, .8), rag=1); x += l * R.uniform(.5, .9)
    return R
def glints(S, x0, x1, y0, y1, n, seed, D=.9, col=None, w=(2, 7), L=(40, 240)):
    """dry strokes of paper dragged over the dark: light lying on boards, water, wet ground"""
    R = RNG(seed); T = Sheet(S.x0, max(S.y0, y0 - 10), S.x1, min(S.y1, y1 + 10), S.s, S.paper, seed)
    for i in range(n): x = R.uniform(x0, x1); l = R.uniform(*L); y = R.uniform(y0, y1); T.stroke([(x, y, .5), (x + l * .5, y + R.uniform(-1, 1), 1), (x + l, y, .4)], R.uniform(*w), 2.4 * D, dry=(R.uniform(.2, .6), 1.05), taper=(.1, .4), pig=(1, 1, 1), wet=.1)
    o = int(round((T.y0 - S.y0) * S.s)); h = min(T.h, S.h - o); S.cover((1 - np.exp(-T.A[:h, :S.w, 0])) * .9, col, (o, 0))
def paper_stroke(S, pts, w, col=None, a=.97, dry=(0, .2), taper=(.01, .02)): T = Sheet(S.x0, S.y0, S.x1, S.y1, S.s, S.paper, 4); T.stroke(pts, w, 3, dry=dry, taper=taper, pig=(1, 1, 1)); S.cover((1 - np.exp(-T.A[..., 0])) * a, col)
def tongues(S, x, y, h, w, n, seed, lean=.15, D=1.):
    """standing fire: wet vermilion pulled upward, hotter at the heart"""
    R = RNG(seed)
    for i in range(n):
        a = x + R.normal() * w * .45; k = h * R.uniform(.35, 1.) * math.exp(-((a - x) / w) ** 2 * .8); c = R.uniform(-.25, .25); P = [(a, y, 1.1), (a + k * (c + lean * .3), y - k * .35, 1), (a + k * (-c * .7 + lean * .7), y - k * .7, .55), (a + k * (c * .5 + lean), y - k, .1)]; S.stroke(P, R.uniform(.12, .26) * k, D * R.uniform(.5, 1.1), dry=(0, R.uniform(.3, .9)), taper=(.05, .5), pig=[FIRE, HOT, VERM][i % 3], wet=.7)
def smoke_clouds(S, L_, D, seed, pig=INK): [bloom(S, ell(S, x, y, rx, ry, 1.8), D * d, pig, seed + i, 110, .8, .22) for i, (x, y, rx, ry, d) in enumerate(L_)]
def burnt_post(S, x, y, h, w, lean=0., D=3.): R = S.R; S.stroke([(x, y, 1.1), (x + lean * h * .5, y - h * .5, 1), (x + lean * h, y - h, .8)], w, D, dry=(0, .7), taper=(0, .06)); [S.stroke([(x + lean * h * .94 + q * w * .1, y - h * .93, 1), (x + lean * h + q * w * .1 + R.uniform(-4, 4), y - h - R.uniform(4, w * 1.6), .1)], w * .22, D, dry=(0, .9), taper=(0, .6)) for q in range(-4, 5)]
def boxm(S, x0, y0, x1, y1, rough=0.): return S.mask([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], rough=rough, cell=24)

# ---------------------------------------------------------------- the ferry: a river at night
def f_sky(S):
    full(S, (.930, .930, .915)); top_wash(S, 120, 1.15, BLUE, 3, .9); smoke_clouds(S, [(-620, -380, 620, 190, 1.), (520, -420, 560, 130, 1.), (80, -300, 380, 60, .5)], 1., 11, BLUE); X, Y = XY(S); d = np.hypot(X - 330, Y + 210); S.lift((np.clip(1.25 - d / 250, 0, 1) ** 1.6).astype(np.float32)); m = np.clip((86 - d) * S.s + .5, 0, 1).astype(np.float32); S.cover(m, (.99, .98, .95)); S.wash(m * np.clip(S.noise(40, 4, seed=5) * 1.6 - .5, 0, 1).astype(np.float32), .16, BLUE, edge=.6, seed=4)
L('ferry', 'sky', .06, f_sky)
def f_shore(S):
    mountain(S, [(-980, 40), (-760, -40), (-560, -96), (-380, -50), (-160, -84), (60, -20), (300, -50), (520, -10), (760, -60), (980, 20)], D=.62, fade=90, seed=6, line=.5, folds=6, cun='hemp', cunD=.4, mist=(-10, 46), pig=BLUE)
    for x, w, h, k in ((-560, 200, 34, 2), (-300, 120, 22, 3), (240, 240, 40, 4), (560, 180, 28, 5), (800, 150, 36, 6)): speckle(S, x, 38, w, h, 420, (1.5, 9), 2.1, BLUE, k); S.stroke([(x - w, 50, .3), (x, 48, 1), (x + w, 50, .3)], 10, 2.1, dry=(0, .7), pig=BLUE)
    for x in (-40, 30, 96, 400): tiled_roof(S, x, 36, 44, 13, 8, 2., BLUE, int(x) + 50, up=4, rows=6); m = boxm(S, x - 20, 36, x + 20, 52); S.cover(m); S.wash(m, 1.5, BLUE)
    for i, x in enumerate((-44, 26, 40, 92, 104, 398, 410, -330, 610, 690)): dab(S, x, 44, 3.4, 1.7, AMBER, i, bl=.3); bloom(S, ell(S, x, 46, 26, 20) * .9, .5, AMBER, i, 20, .3, .5); [S.stroke([(x - 5 + S.R.uniform(-3, 3), 62 + q * 9 + S.R.uniform(-2, 2), .5), (x + 7, 62 + q * 9, 1)], S.R.uniform(2, 4), 1.1 * (1 - q / 9), dry=(0, .7), pig=AMBER) for q in range(8)]
L('ferry', 'shore', .16, f_shore, y0=-150, y1=160)
def f_water(S):
    R = S.R; m = S.grad(40, 130, 0, 1).astype(np.float32); S.cover(m, (.930, .930, .915)); lane = lambda x, y: math.exp(-((x - 300) / (60 + (y - 50) * .5)) ** 2)
    for i in range(330):
        t = R.random() ** 1.2; y = 58 + 420 * t; l = R.uniform(60, 330) * (.4 + t); x = R.uniform(X0 - 60, X1); q = lane(x + l / 2, y)
        if R.random() < q * 1.1: l *= .3
        S.stroke([(x, y, .4), (x + l * .3, y + R.uniform(-2, 2), 1), (x + l * .7, y + R.uniform(-2, 2), 1), (x + l, y, .3)], R.uniform(2, 15) * (.3 + t), R.uniform(.3, 1.5) * (.55 + t), dry=(R.uniform(0, .4), R.uniform(.5, 1.05)), taper=(.15, .3), pig=BLUE, wet=.5)
L('ferry', 'water', .4, f_water, y0=30, y1=474)
def f_boat(S):
    for q in range(20): t = q / 19; y = 14 + 86 * t; w = 330 * (1 - t * .5); a = -20 + S.R.uniform(-30, 30); S.stroke([(a - w, y, .3), (a, y + 2, 1), (a + w, y, .3)], 11 * (1 - t * .6), 2.4 * (1 - t * .75), dry=(S.R.uniform(0, .5), 1.02), taper=(.1, .3), pig=BLUE, wet=.4)
    person(S, 'rensit', 'ronin', 'ferry', 70, -12, 1, oy=190); P = [(-370, -62), (-330, -46), (-240, -28), (-100, -18), (80, -18), (230, -30), (320, -56), (372, -92), (384, -90), (352, -34), (290, 4), (180, 20), (-60, 24), (-230, 16), (-330, -14)]; m = S.mask(catmull([(a, b, 1) for a, b in P], 2)[:, :2], rough=1.5, cell=30); S.cover(m); S.wash(m, 2.9, SOOT, edge=.4, cloud=.3); S.stroke([(-366, -58, .8), (-240, -25, 1), (80, -15, 1), (230, -26, 1), (370, -86, .7)], 5, 3, dry=(0, .4)); glints(S, -300, 240, -4, 12, 9, 3, .8, w=(1.5, 4), L=(60, 200))
    S.stroke([(300, -40, 1), (302, -150, 1), (318, -168, .8)], 5, 3, dry=(0, .2), taper=(0, .1)); m = S.mask([(306, -160), (334, -160), (330, -118), (310, -118)], rough=.6, cell=10); S.cover(m, (1., .93, .74)); S.wash(m, .95, AMBER, edge=1.4, cell=20); [S.stroke([(305, y, 1), (335, y, 1)], 3, 2.8) for y in (-161, -146, -132, -117)]
    [S.stroke([(300 + S.R.uniform(-14, 14), 40 + q * 11, .5), (330 + S.R.uniform(-14, 14), 41 + q * 11, 1)], S.R.uniform(3, 7), 1.3 * (1 - q / 11), dry=(0, .8), pig=AMBER, wet=.5) for q in range(9)]
L('ferry', 'boat', 1, f_boat, -420, -210, 420, 130, 1., 70)
def pole(S, J, i, k): a, b = J['rwr'], J['lwr']; d = np.float64(a) - np.float64(b); d /= np.linalg.norm(d) + 1e-6; S.stroke([(a[0] + d[0] * 96, a[1] + d[1] * 96, 1), a + (1,), b + (1,), (b[0] - d[0] * 190, b[1] - d[1] * 190, 1)], 4.4, 3, dry=(0, .2), taper=(0, 0))
actor('ferryman', 'ferry', 'man', 420, 460, 210, 290, .95, 12, pole, 1.75)
def f_near(S): R = dark(S, 356, 5, BLUE); [reed(S, x, 380, R.uniform(120, 330), 3., SOOT, R.uniform(-.1, .3), int(x) + 2000, plume=i % 3 == 0) for i, x in enumerate([*np.linspace(-940, -560, 17), *np.linspace(640, 950, 13)])]
L('ferry', 'near', 1.35, f_near, y0=0, s=.9)

# ---------------------------------------------------------------- the letter: a table seen from above, one lamp
def t_table(S):
    R = S.R; full(S); S.cover(np.ones((S.h, S.w), np.float32), (.93, .84, .72)); S.wash(np.ones((S.h, S.w), np.float32), 1.75, SOOT, edge=0, cloud=.35, cell=260, gran=.4, seed=3)
    for i in range(6): y = Y0 + 160 * i + 20; S.stroke([(X0, y, 1), (0, y + 3, 1), (X1, y, 1)], 5, 2.2, dry=(0, .5), taper=(0, 0))
    glints(S, X0 - 100, X1, Y0, Y1, 150, 5, .34, (.93, .80, .60), (3, 16), (160, 700)); [S.stroke([(X0, y0 + R.uniform(-4, 4), .6), (X0 + 700, y0 + R.uniform(-8, 8), 1), (X1 - 500, y0 + R.uniform(-8, 8), 1), (X1, y0, .6)], R.uniform(1.5, 5), R.uniform(.5, 1.4), dry=(.1, .95)) for y0 in R.uniform(Y0, Y1, 70)]; X, Y = XY(S); d = np.hypot((X - 520) / 1.25, Y + 330); S.wash(np.clip(d / 1000 - .32, 0, 1).astype(np.float32), 3.2, INK, edge=0)
L('letter', 'table', .3, t_table, q=56)
def t_things(S):
    X, Y = XY(S); disc = lambda x, y, r: np.clip((r - np.hypot(X - x, Y - y)) * S.s, 0, 1).astype(np.float32); m = np.clip(1 - np.hypot((X - 560) / 260, (Y + 330) / 200), 0, 1).astype(np.float32); S.cover(m ** 1.5 * .55, (1., .80, .46))
    q = disc(560, -330, 66); S.cover(q); S.wash(q, 2.4, INK, edge=.8); q = disc(560, -330, 52); S.cover(q, (1., .88, .62)); S.wash(q, .9, AMBER, edge=1.4, cell=30); q = disc(560, -330, 14); S.cover(q, (1., .99, .92))
    # the sword, wrapped in cloth, along the top of the table
    q = [(-930, -300), (-500, -318), (-60, -330), (300, -322)]; S.stroke([(a, b, 1) for a, b in q], 54, 3.1, dry=(0, .1), taper=(.01, .01)); paper_stroke(S, [(a + 4, b - 3, 1) for a, b in q], 40, (.86, .80, .70), .96); [S.stroke([(a - 9, -348 + abs(a + 200) * .02, 1), (a + 11, -298 + abs(a + 200) * .02, 1)], 4.5, 2.2, dry=(0, .5)) for a in range(-900, 300, 62)]; [S.stroke([(-120 + o, -352, 1), (-104 + o, -300, 1)], 9, 1.9, dry=(0, .3), pig=VERM) for o in (0, 14)]; S.stroke([(-104, -304, 1), (-130, -262, .8), (-96, -226, .3)], 9, 1.8, dry=(0, .7), pig=VERM)
    # the brim of his hat, bottom left
    c = (-800, 410); q = disc(*c, 250); S.cover(q, (.90, .83, .69)); S.wash(q, .5, OCHRE, edge=1.2); [S.stroke([(c[0] + math.cos(a) * 20, c[1] + math.sin(a) * 20, .6), (c[0] + math.cos(a) * 247, c[1] + math.sin(a) * 247, 1)], 5, 2.1, dry=(0, .8)) for a in np.linspace(-1.9, .5, 34)]; [S.stroke([(c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, 1) for a in np.linspace(-2, .6, 20)], w, 2.6, dry=(0, .4)) for r, w in ((248, 9), (180, 3), (110, 3))]
L('letter', 'things', .55, t_things, s=.85)
def paper(S):
    m = S.mask([(-440, -152), (440, -150), (440, 151), (-440, 149)], rough=1.4, cell=24); S.cover(m, (.972, .948, .890)); S.wash(m * np.clip(S.noise((8, 90), 3, seed=2) * 1.4 - .3, 0, 1).astype(np.float32), .09, OCHRE, edge=.2); S.wash(m, .05, WARM, edge=6, ew=7); [S.stroke([(x, -150, 1), (x + 1, 150, 1)], 5, .10, dry=(0, .3), taper=(0, 0)) for x in range(-400, 401, 100)]
st.sprite('paper', 960, 380, 480, 190, 1., paper)
def roll(S): m = boxm(S, -22, -160, 22, 160, .8); S.cover(m, (.95, .91, .83)); X = XY(S)[0]; S.wash((m * np.clip(np.abs(X - 6) / 22, 0, 1) ** 1.6).astype(np.float32), 1.1, WARM, edge=.8); [S.stroke([(-18, y, 1), (18, y, 1)], 12, 2.8, dry=(0, .2)) for y in (-166, 166)]
st.sprite('roll', 70, 380, 35, 190, 1., roll)

# ---------------------------------------------------------------- night one: the roof coming down
def a_sky(S): full(S); glow(S, 330, 60, 520, 1.5, FIRE, .8); glow(S, 330, 120, 260, 1.3, HOT, .8); top_wash(S, 40, 1.5, SOOT, 3, .9); smoke_clouds(S, [(-520, -330, 640, 210, 1.2), (420, -420, 640, 150, 1.4), (120, -250, 260, 120, .8), (820, -180, 260, 190, 1.)], 1.5, 21)
L('night1', 'sky', .06, a_sky)
def hall(S, x, y, w, seed, D=3., r=.30):
    R = RNG(seed); h = w * r; m = boxm(S, x - w * .42, y - h, x + w * .42, y, 2); S.cover(m, (1., .86, .60)); S.wash(m, 1.4, FIRE, edge=1.2, cloud=1.2, cell=60); tongues(S, x, y, h * 1.2, w * .4, 26, seed, D=.9)
    for i in range(9): a = x - w * .42 + w * .84 * i / 8; S.stroke([(a, y + 4, 1), (a + R.uniform(-6, 6), y - h - 6, 1)], w * .026, D, dry=(0, .4), taper=(0, 0))
    for q in (.33, .62): S.stroke([(x - w * .43, y - h * q, 1), (x + w * .43, y - h * q + R.uniform(-5, 5), 1)], w * .012, D, dry=(0, .6))
def a_hall(S):
    x, y = 360, 176; tongues(S, 420, -60, 330, 210, 34, 5, .12); hall(S, x, y, 760, 8); tiled_roof(S, x - 130, y - 226, 420, 150, 70, 3., SOOT, 9, up=30, rows=26); R = S.R
    for i in range(9): a = x + 90 + i * 36; S.stroke([(a - 60, y - 390 + i * 26, 1), (a + 40, y - 216 + i * 8, .9)], R.uniform(10, 18), 3, dry=(0, .5), taper=(0, .05))
    S.stroke([(x + 40, y - 380, 1.1), (x + 250, y - 300, 1), (x + 440, y - 190, .9)], 24, 3.1, dry=(0, .4), taper=(0, .02)); S.stroke([(x + 60, y - 232, 1), (x + 440, y - 196, 1)], 20, 3.1, dry=(0, .5)); tongues(S, 640, 0, 260, 150, 24, 6, .12); tiled_roof(S, 860, 150, 200, 60, 40, 2.4, SOOT, 3, up=16)
L('night1', 'hall', .3, a_hall, y0=-440, y1=230)
def a_beam(S): S.stroke([(-190, 26, 1), (0, 0, 1.1), (190, -26, .9)], 26, 3.1, dry=(0, .6), taper=(.01, .03)); tongues(S, 20, 0, 120, 120, 14, 3, .1); [S.stroke([(-150 + q * 60, 20 - q * 8, 1), (-130 + q * 60, 70 - q * 8, .8)], 12, 3, dry=(0, .7)) for q in range(5)]
st.sprite('beam', 420, 260, 210, 160, .9, a_beam)
def a_wall(S):
    R = S.R; m = S.mask([(X0, 118), (-700, 122), (-420, 116), (-300, 124), (-262, 160), (-226, 150), (-190, 232), (X0, 236)], rough=4, cell=30); S.cover(m); S.wash(m, 1.5, SOOT, edge=.8, cloud=.9, cell=80); [S.stroke([(a, 120, 1), (a + 4, 230, .8)], R.uniform(4, 12), 1.2, dry=(.1, .9)) for a in np.linspace(-940, -260, 22)]; S.stroke([(X0, 100, 1), (-600, 104, 1), (-330, 104, .9)], 34, 3., dry=(0, .5), taper=(0, .08)); [S.stroke([(a, 92, 1), (a + 2, 122, 1)], 7, 3, dry=(0, .4)) for a in range(-950, -330, 26)]
    m = S.mask([(560, 236), (590, 160), (640, 176), (680, 128), (X1, 122), (X1, 240)], rough=4, cell=30); S.cover(m); S.wash(m, 1.9, SOOT, edge=.8, cloud=.9, cell=80); S.stroke([(690, 108, .9), (800, 104, 1), (X1, 104, 1)], 34, 3., dry=(0, .5), taper=(.08, 0)); [S.stroke([(a, 94, 1), (a + 2, 124, 1)], 7, 3, dry=(0, .4)) for a in range(700, 950, 26)]
L('night1', 'wall', .6, a_wall, y0=60, y1=250)
def coat(S, x, y, k):
    """his coat, held open on both arms like wings: the inside of it lit by the fire"""
    R = S.R; q = lambda a, b: (x + a * k, y - b * k); P = [q(*p) for p in [(-6, 86), (-20, 84), (-32, 78), (-42, 70), (-54, 52), (-64, 10), (-55, 15), (-44, 8), (-32, 15), (-18, 9), (0, 14), (18, 9), (32, 15), (44, 8), (55, 15), (64, 10), (54, 52), (42, 70), (32, 78), (20, 84), (6, 86)]]
    m = S.mask(catmull([p + (1,) for p in P], 2)[:, :2], rough=3, cell=30); S.cover(m, (.92, .80, .66)); S.wash(m, 1.2, mixp(DEEP, VERM, .3), edge=.8, cloud=.9, cell=60)
    for i in range(46): t = (i / 63 - .5) * 2; S.stroke([q(t * 20, 82) + (.5,), q(t * 42, 50) + (1,), q(t * 62, 12 + R.uniform(-5, 3)) + (.7,)], R.uniform(5, 15), R.uniform(1.4, 3), dry=(R.uniform(.1, .5), 1.02), taper=(.1, .2), pig=SOOT, wet=.15)
    for sg in (-1, 1): S.stroke([q(sg * 9, 87) + (1,), q(sg * 24, 83) + (1.2,), q(sg * 36, 75) + (1,), q(sg * 45, 66) + (.9,)], 30, 3.1, dry=(0, .5)); S.stroke([q(sg * 44, 68) + (1,), q(sg * 56, 44) + (.9,), q(sg * 66, 7) + (.4,)], 17, 3.1, dry=(0, .7))
def a_giant(S):
    k = LAW['chart']['gonroku'] * man('night1', 278) / fig('gon')['stand']; coat(S, 0, 0, k); person(S, 'gon', 'gonroku', 'night1', 0, 0, oy=278, ox=-250, rim=(3, (1., .80, .58)))
    for n, who, x, y, f in (('kid2', 'child', -122, 2, 1), ('kid0', 'child', 124, 4, -1), ('kid1', 'small', -44, 9, 1)): person(S, n, who, 'night1', x, y, f, oy=278, ox=-250, rim=(3.4, (1., .87, .68)))   # three, holding on to him and to each other
L('night1', 'giant', 1, a_giant, -320, -520, 320, 34, 1., 74)
def a_near(S): R = dark(S, 268, 9); glints(S, X0, X1, 284, 330, 40, 3, .4, (1., .62, .34), (2, 6)); [tuft(S, x, 300 + R.uniform(0, 60), 9, R.uniform(40, 90), 3., SOOT, .4, i, 4., 1.) for i, x in enumerate(R.uniform(X0, X1, 26))]
L('night1', 'ground', 1, a_near, y0=200)
def a_front(S): burnt_post(S, -850, 490, 760, 78, .06); burnt_post(S, 890, 490, 560, 64, -.05); S.stroke([(-900, -190, 1), (-640, -120, .8), (-470, -40, .4)], 46, 3., dry=(0, .9), taper=(0, .2))
L('night1', 'front', 1.45, a_front, s=.7)

# ---------------------------------------------------------------- night two: inside the hall
def b_back(S):
    full(S, (1., .93, .78)); glow(S, 150, 0, 700, 1.1, FIRE, .7); glow(S, 200, 90, 300, 1.2, HOT, .8); smoke_clouds(S, [(-300, -160, 420, 130, .7), (500, -120, 420, 150, .7)], 1.3, 31); tongues(S, 180, 160, 330, 420, 60, 5, .1, .8); tongues(S, -520, 160, 220, 180, 20, 6, .1, .7)
    for x, w in ((-420, 180), (120, 150), (560, 210)): tiled_roof(S, x, 90, w, 60, 26, 2.2, DEEP, int(x) + 600, up=14)
L('night2', 'fire', .12, b_back, y1=230)
PAPERS = ((-790, -424), (-376, -4), (464, 822))   # the shut screens: fire behind them, and whoever walks past
def b_paper(S):
    for x0, x1 in PAPERS: m = boxm(S, x0, -184, x1, 148); S.cover(m, (1., .90, .70)); S.wash(m, .62, HOT, edge=.6, cloud=1.3, cell=110); V = view(S, x0, -184, x1, 148); V.wash((V.mask([(x0, -184), (x1, -184), (x1, 148), (x0, 148)]) * V.grad(148, -60, 1, 0)).astype(np.float32), .5, FIRE, edge=0)
L('night2', 'paper', .35, b_paper, y0=-200, y1=170)
def b_room(S):
    R = S.R; m = (S.grad(-255, -250, 1, 0)).astype(np.float32); S.cover(m); S.wash(m, 2.9, SOOT, cloud=.3, edge=0); S.stroke([(X0, -250, 1), (0, -246, 1), (X1, -250, 1)], 26, 3.1, dry=(0, .4), taper=(0, 0)); S.stroke([(X0, -186, 1), (0, -184, 1), (X1, -186, 1)], 16, 3.1, dry=(0, .5), taper=(0, 0)); [S.stroke([(a, -250, 1), (a, -186, 1)], 5, 3) for a in range(-930, 960, 46)]
    for x0, x1 in PAPERS:
        n = round((x1 - x0) / 92); [S.stroke([(a, -184, 1), (a, 148, 1)], 13 if q % 2 == 0 else 5, 3.1, dry=(0, .3), taper=(0, 0)) for q, a in enumerate(np.linspace(x0, x1, 2 * n + 1))]; [S.stroke([(x0, b, 1), (x1, b, 1)], 4.5, 3., dry=(0, .3), taper=(0, 0)) for b in np.linspace(-184, 60, 6)]; m = boxm(S, x0, 92, x1, 148); S.cover(m, (.6, .5, .4)); S.wash(m, 2.7, SOOT, cloud=.4)
    for x, w in ((-820, 44), (-400, 40), (20, 40), (440, 42), (850, 44)): S.stroke([(x, -470, 1), (x + 2, 160, 1)], w, 3.1, dry=(0, .25), taper=(0, 0), wet=.4)
    e = np.clip((S.ys()[:, None] - 146) / 3, 0, 1).astype(np.float32) * np.ones((1, S.w), np.float32); S.cover(e); S.wash(e, 2.3, SOOT, edge=.1, cloud=.4, cell=160)
    for i in range(24): a = -2.4 + 4.8 * i / 23; S.stroke([(a * 300, 148, .5), (a * 620, 300, 1), (a * 1000, 474, 1.3)], 4, 3.1, dry=(0, .4), taper=(0, 0))
    glints(S, 40, 460, 156, 262, 60, 7, .8, (1., .70, .38), (4, 12), (60, 260)); glints(S, -860, 860, 156, 250, 60, 8, .42, (1., .66, .34), (3, 8), (60, 260)); smoke_clouds(S, [(-500, -420, 500, 110, 1.), (500, -420, 520, 100, 1.)], 1.4, 41)
L('night2', 'room', .35, b_room)
def bale(S, x, y, r, seed):
    X, Y = XY(S); m = np.clip((r - np.hypot(X - x, (Y - y) * 1.05)) * S.s, 0, 1).astype(np.float32); S.cover(m, (.80, .69, .50)); S.wash(m, 2.0, SOOT, edge=.9, cloud=.8, cell=30, seed=seed); at = lambda a, q: (x + math.cos(a) * r * q, y + math.sin(a) * r * q * .95)
    [S.stroke([at(a, .15) + (1,), at(a + .3, .95) + (.7,)], r * .07, 3., dry=(0, .9)) for a in np.linspace(0, 6.1, 22)]; S.stroke([at(a, 1) + (1,) for a in np.linspace(0, 6.3, 26)], r * .12, 3.1, dry=(0, .5)); S.stroke([at(a, .5) + (1,) for a in np.linspace(0, 6.3, 20)], r * .06, 3., dry=(0, .6))
def coin(S, x, y): V = view(S, x - 14, y - 9, x + 14, y + 9); m = V.mask([(x + math.cos(a) * 9, y + math.sin(a) * 4) for a in np.linspace(0, 6.28, 14)[:-1]]); V.cover(m, (.98, .95, .88)); V.wash(m, .4, INK, edge=2., ew=1.)
def b_front(S):
    RM = (3, (1., .80, .54))
    R = dark(S, 300, 6); X, Y = XY(S); glow_ = np.clip(1 - np.hypot((X + 420) / 330, (Y - 262) / 60), 0, 1).astype(np.float32); S.cover(glow_ ** 1.4 * .5, (1., .62, .34)); person(S, 'kid4', 'child', 'night2', -560, 264, 1, rim=RM); person(S, 'mother', 'woman', 'night2', -424, 272, 1, rim=RM); person(S, 'kid3', 'small', 'night2', -272, 276, -1, rim=RM)
    for i, (x, y, r) in enumerate(((-860, 224, 74), (-716, 228, 70), (-790, 102, 72), (-640, 250, 56))): bale(S, x, y, r, i + 3)
    m = S.mask([(450, 180), (640, 170), (656, 272), (462, 282)], rough=1.5, cell=20); S.cover(m, (.62, .52, .42)); S.wash(m, 2.8, SOOT, edge=.8); S.stroke([(440, 178, 1), (650, 166, 1)], 16, 3.1, dry=(0, .3)); S.stroke([(470, 90, 1), (664, 86, 1), (690, 160, 1)], 18, 3.1, dry=(0, .4)); [S.stroke([(a, 172, 1), (a + 6, 276, 1)], 7, 3) for a in (490, 610)]
    [coin(S, 440 + abs(R.normal()) * 130 - 150 * R.random(), 268 + R.random() * 34) for _ in range(110)]; [coin(S, 550 + a, 172 - 24 * R.random() * (1 - abs(a) / 100)) for a in R.uniform(-80, 80, 40)]
L('night2', 'front', 1.15, b_front, y0=-150, s=.95, q=70)
actor('soldier', 'spearwalk', 'man', 480, 500, 180, 470, .74, 12, None, 2.6); actor('soldierask', 'spearask', 'man', 440, 540, 180, 500, .74, 12, None, 2.6)
def shade(S, i):  # the same man as a shadow: on lit paper, or far off with a torch behind him
    d = fig('spearwalk'); im = d['f'][i][0].astype(np.float32) / 255; k = 1.1; r = k * S.s / d['s']; a = cv2.resize(cv2.GaussianBlur(im[..., 3], (0, 0), 3), None, fx=r, fy=r, interpolation=cv2.INTER_AREA); b = d['box']; x, y = int(round(S.X(b[0] * k))), int(round(S.Y(-b[3] * k))); h, w = min(a.shape[0], S.h - max(0, y)), min(a.shape[1], S.w - max(0, x)); T = np.zeros((S.h, S.w), np.float32); T[max(0, y):max(0, y) + h, max(0, x):max(0, x) + w] = a[max(0, -y):max(0, -y) + h, max(0, -x):max(0, -x) + w][:h, :w]; S.ink(T * 2.6, SOOT)
st.sprite('shade', 200, 212, 72, 202, 1., shade, frames=12); st.extra['stand']['shade'] = [round(fig('spearwalk')['stand'] * 1.1, 2), 'man']

# ---------------------------------------------------------------- night three: the boy at the gate
def c_sky(S): full(S, (.945, .932, .905)); top_wash(S, 200, 1.75, BLUE, 7, .6); glow(S, -700, 90, 360, 1.3, FIRE, .7); smoke_clouds(S, [(-560, -330, 640, 200, 1.1), (520, -400, 620, 150, 1.)], 1.3, 51, BLUE)
L('night3', 'sky', .05, c_sky)
def c_hill(S):
    mountain(S, [(-1000, 150), (-560, 150), (-200, 122), (60, 30), (300, -60), (520, -110), (760, -60), (980, -10)], D=.7, fade=130, seed=16, line=.9, folds=6, cun='axe', cunD=.6, mist=(60, 150), pig=BLUE, trees=22, treeh=26); hm = S.mask([(-1000, 150), (-560, 150), (-200, 122), (60, 30), (300, -60), (520, -110), (760, -60), (980, -10), (980, 200), (-1000, 200)], rough=2, cell=30, blur=1.2); S.wash(hm, 1.25, BLUE, edge=.2, cloud=.7, cell=120); S.stroke([(-140, 168, .8), (60, 150, 1), (230, 112, .9), (340, 60, .7), (480, 40, .6), (600, 6, .5), (720, -30, .4), (880, -38, .3)], 11, .45, dry=(.1, .8), taper=(.1, .3), pig=(1, 1, 1)); tiled_roof(S, -720, 70, 330, 90, 50, 2.5, SOOT, 5, up=22); tongues(S, -700, 60, 260, 170, 26, 8, .15, .9); [cedar(S, x, 176, h, 2.2, int(x) + 999, BLUE) for x, h in ((760, 300), (830, 340), (900, 290), (950, 360))]
L('night3', 'hill', .2, c_hill, y0=-260, y1=200)
def c_road(S):
    m = S.mask([(X0, 170), (-200, 160), (200, 150), (X1, 128), (X1, 474), (X0, 474)], rough=6, cell=60); S.cover(m, (.945, .932, .905)); S.wash(m * S.grad(130, 420, .25, 1.).astype(np.float32), 1.1, BLUE, edge=.5, cloud=1., cell=140); water(S, X0, X1, 176, 330, 1.3, SOOT, 60, 4)
L('night3', 'road', .45, c_road, y0=100)
def c_gate(S):
    [beam(S, x, 262, x + 4, -236, 46, 3.1, SOOT, abs(x), grain=0, body=.95, dry=(0, .4)) for x in (-760, -290)]; beam(S, -860, -218, -190, -218, 38, 3.1, SOOT, 5, grain=0, body=.95, dry=(0, .5)); beam(S, -800, -152, -250, -152, 24, 3.1, SOOT, 6, grain=0, body=.95, dry=(0, .5)); tiled_roof(S, -525, -244, 700, 150, 90, 3.1, SOOT, 7, up=38, rows=40)
    m = S.mask([(-740, 262), (-742, -140), (-640, -104), (-646, 296)], rough=1); S.cover(m, (.7, .62, .54)); S.wash(m, 2.7, SOOT, cloud=.5); [S.stroke([(-738 + q * 20, -134 + q * 7, 1), (-740 + q * 20, 262 + q * 7, 1)], 4, 3.1, dry=(0, .5)) for q in range(5)]
    m = boxm(S, X0, 90, -790, 262, 2); S.cover(m); S.wash(m, 1.9, SOOT, cloud=.8, cell=60); S.stroke([(X0, 78, 1), (-780, 80, 1)], 40, 3.1, dry=(0, .4), taper=(0, .02))
L('night3', 'gate', .75, c_gate, y0=-474, y1=310, s=.85)
def wrapped(S, a, b, w=17):
    S.stroke([a + (1,), b + (1,)], w, 3.1, dry=(0, .05), taper=(.01, .01)); paper_stroke(S, [a + (1,), b + (1,)], w * .66, (.93, .88, .78), .97, (0, .25), (.02, .03)); n = int(math.hypot(b[0] - a[0], b[1] - a[1]) / 16)
    for i in range(1, n): t = i / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; S.stroke([(x - 5, y - w * .5, 1), (x + 5, y + w * .5, 1)], 2.4, 2.8, dry=(0, .3))
def bundle(S, J, i, k): c = ((J['rwr'][0] + J['lwr'][0]) / 2, (J['rwr'][1] + J['lwr'][1]) / 2); h = .30 * 96.3 / LAW['chart']['lad'] * k * fig('ladrun')['stand'] / 96.3; wrapped(S, (c[0] - h * .9, c[1] + h * .42), (c[0] + h * .9, c[1] - h * .46), 14); x, y = c[0] + 34, c[1] - 15; w = math.sin(i / 12 * 6.283) * 8; S.stroke([(x, y, 1), (x - 22, y + 22 + w, .9), (x - 60, y + 26 - w, .3)], 6, 1.7, dry=(0, .7), pig=VERM)   # six tenths of a man long, like every sword here
actor('boyrun', 'ladrun', 'lad', 400, 380, 200, 330, 1., 12, bundle, 2.7)
def c_near(S): R = dark(S, 292, 13, BLUE); [tuft(S, x, 320 + R.uniform(0, 50), 10, R.uniform(50, 110), 3.1, SOOT, .5, i, 4., 1.) for i, x in enumerate(R.uniform(X0, X1, 30))]
L('night3', 'near', 1.2, c_near, y0=180)
def torch(S, i, n=6): p = i / n * 6.283; [S.stroke([(q * 3, 0, 1), (q * 2 + 4 * math.sin(p + q), -14, 1), (q + 7 * math.sin(p + q * .7 + 1), -30 - 5 * math.cos(p + q), .2)], 9 - abs(q), 1.1, dry=(0, .6), taper=(.05, .5), pig=HOT if q % 2 else FIRE, wet=.7) for q in (-2, -1, 0, 1, 2)]
st.sprite('torch', 60, 60, 30, 48, 1.4, torch, frames=6)
def flame(S, i, n=8):
    """one licking tongue of a big fire, eight drawings; the foot of it melts away so that it can stand anywhere"""
    R = RNG(9)
    for q in range(17):
        a = R.uniform(-1, 1); a = a * abs(a) ** .3 * 52; h = R.uniform(120, 262) * math.exp(-(a / 44) ** 2); p = R.uniform(0, 6.28); w = lambda t: 30 * t * math.sin(i / n * 6.283 + p - t * 3.6); y0 = R.uniform(-14, 12)
        S.stroke([(a * .5, y0, .3), (a * 1.05 + w(.18), y0 - h * .16, 1), (a * .95 + w(.42), -h * .42, .95), (a * .6 + w(.72), -h * .74, .45), (a * .4 + w(1.) + 14, -h * (1 + .07 * math.sin(i / n * 6.283 + p)), .06)], R.uniform(14, 34), R.uniform(.4, .85), dry=(0, R.uniform(.3, .9)), taper=(.2, .5), pig=[FIRE, HOT, VERM, HOT][q % 4], wet=.8, seed=q + 50)
    k = np.clip((10 - S.ys()[:, None]) / 84, 0, 1).astype(np.float32); k = k * k * (3 - 2 * k); S.A *= k[..., None]; S.C *= k
st.sprite('flame', 240, 290, 110, 270, .65, flame, frames=8)

# ---------------------------------------------------------------- night four: the pass, one lantern
def d_sky(S): full(S, (.935, .945, .960)); top_wash(S, 60, .95, BLUE, 5, .9); smoke_clouds(S, [(-560, -400, 620, 160, 1.), (600, -360, 480, 160, .8)], 1.1, 61, BLUE); X, Y = XY(S); d = np.hypot(X + 420, Y + 190); S.lift((np.clip(1.2 - d / 260, 0, 1) ** 1.5).astype(np.float32)); m = np.clip((104 - d) * S.s + .5, 0, 1).astype(np.float32); S.cover(m, (.985, .985, .97)); S.wash(m * np.clip(S.noise(50, 4, seed=5) * 1.6 - .5, 0, 1).astype(np.float32), .14, BLUE, edge=.6, seed=4)
L('night4', 'sky', .05, d_sky)
def d_far(S): mountain(S, [(-980, 40), (-700, -80), (-480, -20), (-200, -160), (40, -290), (170, -240), (330, -350), (520, -210), (760, -260), (980, -120)], D=.8, fade=240, seed=26, line=1.3, folds=9, cun='axe', cunD=.8, mist=(-40, 130), pig=BLUE, lw=4.5)
L('night4', 'far', .14, d_far, y0=-420, y1=160)
def d_path(S):
    m = S.mask([(X0, 210), (-700, 170), (-420, 150), (-160, 90), (60, 20), (190, -60), (290, -130), (400, -100), (560, 10), (760, 80), (X1, 110), (X1, 474), (X0, 474)], rough=7, cell=70); S.cover(m, (.958, .964, .975)); S.wash(m * np.clip(S.noise((60, 260), 4, seed=8) * 2 - .75, 0, 1).astype(np.float32), .8, BLUE, edge=.8, cloud=.8, cell=140)
    for i in range(46): t = S.R.random(); x = -700 + 1300 * t; y = 230 - 180 * t + S.R.uniform(-30, 130); S.stroke([(x, y, .4), (x + 60, y - 12, 1), (x + 170, y - 16, .2)], S.R.uniform(3, 14), S.R.uniform(.3, 1.1), dry=(.2, 1.05), pig=BLUE, wet=.4)
    S.stroke([(-780, 250, 1.4), (-420, 214, 1.2), (-160, 158, 1), (30, 84, .8), (150, 10, .6), (262, -92, .3)], 26, .5, dry=(0, .8), taper=(.1, .1), pig=BLUE, wet=.7)
    W_ = np.array([(-420, 214), (-160, 158), (30, 84), (150, 10), (262, -92)], float); D_ = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(W_, axis=0).T))])
    for i in range(130):  # forty men have gone this way: what they left is their feet
        q = (i / 129) ** .8 * D_[-1]; x, y = np.interp(q, D_, W_[:, 0]), np.interp(q, D_, W_[:, 1]); h = man('night4', y); o = (1 if i % 2 else -1) * h * .035 + S.R.uniform(-.09, .09) * h; S.stroke([(x - h * .035, y + o, .9), (x + h * .05, y + o - h * .012, 1)], max(1.4, h * .030), 1.5, dry=(0, .5), pig=BLUE)
    [cedar(S, x, y, h, 2.6, int(x) + 999, SOOT) for x, y, h in ((-900, 214, 620), (-800, 190, 540), (800, 96, 500), (890, 120, 560), (330, -112, 70), (380, -104, 84), (450, -76, 130))]
L('night4', 'path', .45, d_path, y0=-300)
def d_near(S):
    dark(S, 340, 23, BLUE); m = S.mask([(330, 474), (360, 330), (430, 258), (560, 226), (760, 232), (X1, 250), (X1, 474)], rough=6, cell=40); S.cover(m, (.95, .955, .965)); S.wash(m * S.grad(236, 330, .0, 1.).astype(np.float32), 2.9, BLUE, edge=.6, cloud=.5, cell=70); S.stroke([(400, 290, .4), (480, 240, 1), (620, 226, 1), (800, 236, .5)], 10, 1.4, dry=(.1, .9), pig=BLUE)
    J = person(S, 'hyoe', 'hyoe', 'night4', 610, 238, -1); h = J['rwr']; S.stroke([(h[0] + 26, h[1] + 14, 1), (h[0] - 60, h[1] - 34, .9), (h[0] - 130, h[1] - 58, .8)], 6, 3.1, dry=(0, .2), taper=(0, .03)); x, y = h[0] - 128, h[1] - 30; S.stroke([(x, y - 26, 1), (x, y - 4, 1)], 2.5, 3); m = S.mask([(x - 22, y), (x + 22, y), (x + 26, y + 30), (x + 18, y + 62), (x - 18, y + 62), (x - 26, y + 30)], rough=.8, cell=14); S.cover(m, (1., .93, .72)); S.wash(m, 1., AMBER, edge=1.4, cell=24); [S.stroke([(x - w, y + b, 1), (x + w, y + b, 1)], 3.4 if b in (0, 62) else 1.8, 2.8) for b, w in ((0, 21), (16, 24), (31, 26), (46, 23), (62, 18))]; print('lamp', x, y + 30)
L('night4', 'near', 1.1, d_near, y0=-200, s=.95, q=70)
def d_front(S): tips = []; branch(S, -980, -430, .22, 420, 34, 3.1, SOOT, 12, 4, .4, tips, 2.4, .03); [needles(S, a, b, 44, 3., SOOT, i, 26) for i, (a, b, *_) in enumerate(tips)]; [S.cover(S.mask([(a - 40, b - 6), (a, b - 22), (a + 40, b - 4), (a, b - 2)], rough=3, cell=10) * .9) for a, b, *_ in tips[::3]]
L('night4', 'front', 1.5, d_front, y1=60, s=.7)
def staff(S, J, i, k): x, y = J['rwr']; S.stroke([(x + 11, y - 92, 1), (x, y, 1), (x - 13 + 13 * math.sin(i / 12 * 6.283), 0, 1)], 5, 3, dry=(0, .1), taper=(0, 0))
actor('pilgrim', 'pilgrim', 'man', 330, 370, 150, 350, .84, 12, staff, 2.6)
def hats(S, i):  # what is seen of a man who has gone over the lip of the drift: straw, and a shoulder
    S.stroke([(-15, 2, .5), (-4, -6, 1), (10, -4, 1), (17, 3, .4)], 13, 2.9, dry=(0, .6), pig=SOOT); m = S.mask([(-18, -9), (-4, -20 - i), (2, -21 - i), (18, -8), (0, -6)], rough=.5, cell=8); S.cover(m, (.93, .92, .90)); S.wash(m, .5, SOOT, edge=1.6, ew=1.5); S.stroke([(-19, -8.4, .8), (0, -5.6, 1), (19, -7.4, .8)], 2.6, 3., dry=(0, .3)); [S.stroke([(0, -20 - i, .6), (q * 8, -7.4, 1)], 1.3, 2.4, dry=(0, .6)) for q in (-1.4, -.4, .7, 1.7)]
st.sprite('hat', 50, 40, 25, 30, 1.6, hats, frames=2)

# ---------------------------------------------------------------- night five: the sword changes hands
def e_sky(S): full(S); glow(S, 60, 60, 620, 1.25, FIRE, .75); glow(S, 20, 120, 260, 1., HOT, .8); top_wash(S, 0, 1.4, SOOT, 9, .8); smoke_clouds(S, [(-600, -340, 540, 210, 1.3), (640, -340, 480, 220, 1.3), (60, -430, 460, 110, 1.)], 1.4, 71)
L('night5', 'sky', .06, e_sky)
def e_back(S): tongues(S, -80, 150, 300, 330, 44, 4, .1, .7); tongues(S, 520, 150, 260, 240, 30, 5, .1, .7); hall(S, -560, 170, 520, 4, 2.9, .47); tiled_roof(S, -560, -64, 520, 130, 70, 3., SOOT, 6, up=30); hall(S, 640, 170, 460, 5, 2.9, .52); tiled_roof(S, 640, -58, 460, 120, 60, 3., SOOT, 8, up=28)
L('night5', 'back', .28, e_back, y0=-300, y1=230)
def e_yard(S):
    dark(S, 236, 33, D=2.5); glints(S, -700, 700, 246, 320, 90, 13, .6, (1., .64, .34), (3, 10), (60, 320)); x, y = -600, 252; k = man('night5', 252) / 122; K = dict(grain=0, body=.95, dry=(0, .4)); m = boxm(S, x - 49 * k, y - 40 * k, x + 49 * k, y); S.cover(m, (.75, .66, .58)); S.wash(m, 2.3, SOOT, cloud=.8, cell=50); [S.stroke([(x - 48 * k + (q % 2) * 20, y - 14 - q * 20, 1), (x + 48 * k, y - 14 - q * 20, 1)], 5, 3.1, dry=(0, .8)) for q in range(4)]; beam(S, x - 56 * k, y - 42 * k, x + 56 * k, y - 42 * k, 22, 3.1, SOOT, 3, **K); [beam(S, x + a * k, y - 40 * k, x + a * k, y - 140 * k, 17, 3.1, SOOT, abs(a), **K) for a in (-42, 42)]; beam(S, x - 54 * k, y - 134 * k, x + 54 * k, y - 134 * k, 14, 3.1, SOOT, 5, **K); tiled_roof(S, x, y - 138 * k, 200, 58, 44, 3.1, SOOT, 5, up=20, rows=14); S.stroke([(x, y - 130 * k, 1), (x + 3, y - 74 * k, 1)], 4, 3.); m = boxm(S, x - 14, y - 148, x + 20, y - 108); S.cover(m); S.wash(m, 3., SOOT)
L('night5', 'yard', .7, e_yard, y0=-120, s=.85)
def e_two(S):
    a = person(S, 'master', 'sotetsu', 'night5', -138, 0, 1, oy=272); b = person(S, 'ladtake', 'lad', 'night5', 140, 2, -1, oy=272); h0, h1 = a['rwr'], b['rwr']; l = .62 * man('night5', 272); c = ((h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2 - 2); A = (c[0] - l / 2, c[1] + 4); Bq = (c[0] + l / 2, c[1] - 6); curve = [(A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t - 7 * math.sin(t * math.pi), 1) for t in np.linspace(0, 1, 9)]; print('sword over', round(l), 'hands', round(h1[0] - h0[0]))
    paper_stroke(S, curve, 17, (1., .90, .74), .98, (0, .05), (.01, .01)); S.stroke(curve[:7], 10, 3.1, dry=(0, .05), taper=(.02, .0)); S.stroke(curve[6:], 9.5, 3.1, dry=(0, .1), taper=(0, .03)); q = curve[6]; S.stroke([(q[0] - 1, q[1] - 11, 1), (q[0] + 2, q[1] + 11, 1)], 6, 3.1, taper=(.05, .05)); r = curve[4]; S.stroke([(r[0], r[1] + 3, 1), (r[0] - 9, r[1] + 26, .9), (r[0] + 5, r[1] + 56, .3)], 7, 1.9, dry=(0, .6), pig=VERM); S.stroke([(r[0] + 8, r[1] + 3, 1), (r[0] + 12, r[1] + 22, .8), (r[0] + 3, r[1] + 44, .2)], 5, 1.9, dry=(0, .6), pig=VERM)
L('night5', 'two', 1, e_two, -460, -480, 440, 30, 1., 74)
def e_front(S): dark(S, 334, 43); burnt_post(S, 860, 480, 760, 80, -.06); S.stroke([(X0, -430, 1), (-420, -392, 1), (-120, -404, .5)], 60, 3.1, dry=(0, .8), taper=(0, .1)); S.stroke([(-900, -470, 1), (-860, 474, 1)], 74, 3.1, dry=(0, .4), taper=(0, 0))
L('night5', 'front', 1.4, e_front, s=.7)

# ---------------------------------------------------------------- the house: morning
def h_out(S):
    full(S, (.988, .966, .936)); glow(S, 160, -40, 420, .30, GD); X, Y = XY(S); d = np.hypot(X - 190, Y + 80); m = np.clip((96 - d) * S.s + .5, 0, 1).astype(np.float32); S.wash((m * np.clip(1.1 - (Y + 80) / 200, .4, 1.2)).astype(np.float32), .9, mixp(GD, ROSE, .3), edge=.6, cloud=1., cell=50); mountain(S, [(-700, 90), (-420, 10), (-160, -60), (40, -10), (260, -50), (520, 30), (760, 90)], D=.3, fade=90, seed=36, line=.4, folds=5, mist=(20, 120), pig=mixp(INK, ROSE, .3)); [bloom(S, ell(S, x, 110, w, h, 1.6), .7, PK, int(x + 900), 40, .9, .14) for x, w, h in ((-420, 220, 54), (-60, 180, 40), (260, 230, 60), (540, 160, 44))]
L('house', 'out', .1, h_out, y1=200)
def h_tree(S):
    R = S.R; m = S.mask([(X0, 134), (-200, 126), (300, 132), (X1, 126), (X1, 220), (X0, 220)], rough=3, cell=40); S.cover(m, (.988, .966, .936)); [tuft(S, x, 146 + R.uniform(-4, 30), 6, R.uniform(14, 34), 1.7, GREEN if i % 3 else INK, .3, i, 2.4) for i, x in enumerate(R.uniform(-700, 700, 70))]
    x, y = 300, 160; tips = []; S.stroke([(x, y + 4, 1.3), (x - 14, y - 60, 1.05), (x - 6, y - 130, .95), (x - 40, y - 196, .8)], 36, 2.9, dry=(0, .5), taper=(0, .04)); [branch(S, x - 30 + q * 7, y - 150 - q * 8, -math.pi / 2 + a, 130, 17, 2.8, INK, 60 + q, 4, .5, tips, 2.4, .02) for q, a in enumerate((-1.25, -.7, -.15, .45, 1.05))]
    for i in range(12): p = tips[int(R.integers(len(tips)))]; V = view(S, p[0] - 90, p[1] - 70, p[0] + 90, p[1] + 70); bloom(V, ell(V, p[0], p[1], 64, 40), .34, PK, i, 26, .9, .2)
    for i in range(1300): p = tips[int(R.integers(len(tips)))]; k = R.random(); dab(S, p[0] + R.normal() * 20, p[1] + R.normal() * 15, R.uniform(2.6, 7), R.uniform(.14, .6) if k > .04 else 2.2, PK if k > .04 else INK, i, bl=.16)
    for i in range(160): dab(S, x + R.normal() * 220, 160 + R.random() * 40, R.uniform(2, 4), .7, PK, i)
L('house', 'tree', .3, h_tree, y0=-330, y1=230)
def h_room(S):
    full(S, (.978, .952, .912)); K = dict(dry=(0, .3), taper=(0, 0)); S.wash(np.ones((S.h, S.w), np.float32), .34, WARM, edge=0, cloud=.7, cell=220); S.wash(S.grad(Y0, -240, 1, 0).astype(np.float32), 1.6, SOOT, edge=0)
    m = S.grad(190, 194, 0, 1).astype(np.float32); S.cover(m, (.955, .925, .85)); S.wash(m, .42, OCHRE, edge=.1, cloud=.6, cell=120); S.wash(S.grad(200, 474, 0, 1).astype(np.float32), 1.2, WARM, edge=0)
    a, b, c, d = (int(v) for v in (S.X(-560), S.X(560), S.Y(-268), S.Y(180))); hole = np.zeros((S.h, S.w), np.float32); hole[c:d, a:b] = 1; S.A *= (1 - hole)[..., None]; S.C *= 1 - hole
    for s in (-1, 1):
        x0, x1 = sorted((s * 560, s * 790)); m = boxm(S, x0, -262, x1, 172); S.cover(m, (.995, .975, .935)); S.wash(m, .14, GD, edge=.8, cloud=1.); [S.stroke([(v, -262, 1), (v, 172, 1)], 5, 2.7, **K) for v in np.linspace(x0, x1, 6)]; [S.stroke([(x0, v, 1), (x1, v, 1)], 5, 2.7, **K) for v in np.linspace(-262, 172, 9)]; S.stroke([(s * 560, -270, 1), (s * 560, 180, 1)], 15, 3., **K); S.stroke([(s * 800, -474, 1), (s * 800, 190, 1)], 40, 3., **K)
    S.stroke([(X0, -122, 1), (X1, -121, 1)], 17, 3., **K); [S.stroke([(v, -270, 1), (v, -124, 1)], 4 if q % 4 else 11, 2.8, **K) for q, v in enumerate(np.linspace(-560, 560, 41))]; [S.stroke([(-560, v, 1), (560, v, 1)], 4, 2.8, **K) for v in (-232, -160)]   # the lintel is a little higher than a man; above it a lattice, open to the light
    S.stroke([(X0, -276, 1), (X1, -274, 1)], 22, 3., **K); S.stroke([(X0, 186, 1), (X1, 184, 1)], 18, 3., **K)
    for i in range(9): q = (i - 4) / 4; S.stroke([(q * 520, 196, .6), (q * 980, 474, 1.3)], 9 if i % 2 == 0 else 3, 2.6 if i % 2 == 0 else 1.4, dry=(0, .5), taper=(0, 0))
    S.stroke([(X0, 262, 1), (X1, 260, 1)], 6, 2., dry=(0, .6), taper=(0, 0)); glints(S, -460, 460, 200, 300, 40, 9, .5, (1., .97, .88), (4, 12), (80, 320))
    # the sword on its stand, against the shut screen
    h = man('house', 172); c = -692; S.stroke([(c - h * .17, 172, 1), (c - h * .17, 172 - h * .24, 1)], 7, 3); S.stroke([(c + h * .15, 172, 1), (c + h * .15, 172 - h * .24, 1)], 7, 3); S.stroke([(c - h * .31, 172 - h * .21, 1), (c, 172 - h * .26, 1), (c + h * .31, 172 - h * .22, 1)], 9, 3.1, dry=(0, .1), taper=(.02, .02)); S.stroke([(c - h * .22, 174, 1), (c + h * .22, 174, 1)], 8, 3)
L('house', 'room', .55, h_room)
def h_two(S):
    person(S, 'oldsit', 'sotetsu', 'house', -262, 40, 1, oy=272); person(S, 'renhome', 'ronin', 'house', 262, 40, -1, oy=272); K = dict(grain=0, body=.95, dry=(0, .3)); beam(S, -132, -44, 132, -44, 17, 3., SOOT, 4, **K); [beam(S, a, -36, a * 1.04, 44, 11, 3., SOOT, abs(a) + 1, **K) for a in (-112, 112)]
    for x in (-66, 66): m = S.mask([(x - 13, -68), (x + 13, -68), (x + 9, -54), (x - 9, -54)], rough=.3, cell=8); S.cover(m, (.99, .97, .94)); S.wash(m, .5, INK, edge=1.6, ew=1.6); S.stroke([(x - 14, -68, 1), (x + 14, -68, 1)], 3, 2.8, dry=(0, .2)); S.stroke([(x - 7, -53, 1), (x + 7, -53, 1)], 3.4, 2.8)
    S.stroke([(-6, -55, 1), (12, -55, 1)], 11, 2.6); dab(S, 2, -65, 11, 2.8, INK, 3, bl=.1); S.stroke([(10, -65, 1), (21, -71, .8)], 3.4, 2.8); S.stroke([(-6, -72, .8), (2, -82, 1), (10, -72, .8)], 2.2, 2.8)
L('house', 'two', 1, h_two, -560, -360, 560, 70, 1., 74)
def h_near(S): dark(S, 318, 53); r = .17 * man('house', 316) * 1.15; cx, cy = 560, 326; m = S.mask([(cx - r, cy + 4), (cx - r * .36, cy - r * .36), (cx, cy - r * .48), (cx + r * .36, cy - r * .36), (cx + r, cy + 4), (cx, cy + 13)], rough=.8, cell=16); S.cover(m, (.93, .87, .74)); S.wash(m, .5, OCHRE, edge=1.); [S.stroke([(cx, cy - r * .46, .6), (cx + a * r, cy + 6, 1)], 3, 2.5, dry=(0, .8)) for a in np.linspace(-.95, .95, 15)]; S.stroke([(cx - r, cy + 4, .8), (cx, cy + 13, 1), (cx + r, cy + 4, .8)], 5, 3., dry=(0, .3))
L('house', 'near', 1.2, h_near, y0=220)

if __name__ == '__main__':
    if '-p' in sys.argv: st.qa = 57; st.save()
    if '-s' not in sys.argv:  # flat composites, two to a row
        ids = ['ferry', 'letter', 'night1', 'night2', 'night3', 'night4', 'night5', 'house']; I = []; W, H = 1000, 562; u = H / 900; at = {'ferry-boat': (-60, 190), 'night1-giant': (-250, 278), 'night5-two': (0, 272), 'house-two': (0, 272)}
        for d in ids:
            im = np.ones((H, W, 3), np.float32) * np.float32(PAPER)
            for l in st.layers:
                if not l['name'].startswith(d + '-'): continue
                o = at.get(l['name'], (0, 0)); M = np.float32([[u / l['s'], 0, W / 2 + (l['x0'] + o[0]) * u], [0, u / l['s'], H / 2 + (l['y0'] + o[1]) * u]]); p = l['im'].astype(np.float32) / 255; p[..., :3] *= p[..., 3:]; w = cv2.warpAffine(p, M, (W, H), flags=cv2.INTER_AREA); im = im * (1 - w[..., 3:]) + w[..., :3]
            I.append((np.clip(im, 0, 1) * 255).astype(np.uint8))
        Image.fromarray(np.vstack([np.hstack([np.pad(i, ((3, 3), (3, 3), (0, 0))) for i in I[r:r + 2]]) for r in range(0, 8, 2)])).save(os.environ.get('KAZE_OUT', '/tmp') + '/c9.png')
