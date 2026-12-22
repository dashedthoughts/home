"""Chapter 1, Bamboo Morning: the ferry landing at first light, the first stalks, the deep grove and its shafts of light,
the broken gate of the old school road, a lone pine on an open hill, the stand of bamboo that one stroke cut through."""
from kit import *
st = Stage(1, 'bamboo', (.972, .957, .918)); ch = 1
FAR = .17; MID = .32; NEAR = .62; YG = mixp(INK, GREEN, .7); GG = mixp(GREEN, GOLD, .16)

def sky0(S): sky_paper(S, .16, INK, 150, 2, .06, 3); bloom(S, ell(S, 60, 60, 520, 170) * .95, .16, INK, 5, 150, .7, .3); bloom(S, ell(S, 1180, 330, 330, 200) * .95, .13, INK, 6, 120, .8, .3)
def sky1(S): sky_paper(S, .20, YG, 240, 0, .06, 8); bloom(S, ell(S, 380, 30, 760, 260), .24, YG, 15, 170, .7, .3); bloom(S, ell(S, 1160, 110, 360, 230), .16, INK, 16, 130, .8, .3)
def sky2(S): sky_paper(S, .12, INK, 120, 1, .06, 14); bloom(S, ell(S, 1000, 40, 560, 200) * .95, .16, INK, 25, 160, .7, .3)
st.sky(-900, '0', 1280, 760, sky0); st.sky(1500, '1', 1280, 760, sky1); st.sky(3650, '2', 1280, 760, sky2)
st.sprite('sun', 330, 330, 165, 165, 1.1, lambda S: sun_pool(S, 128, .6, GG, GOLD, 5, .5, (.55, .4)))

def far(S):
    mountain(S, [(-700, -30), (-520, -86), (-400, -62), (-210, -112), (-60, -74), (90, -52), (300, -20)], D=.10, fade=60, seed=3, line=0, folds=2, fold=.6, runs=.4, edge=.5, mist=(-70, 0))
    mountain(S, [(330, -30), (460, -120), (540, -215), (592, -330), (622, -372), (656, -318), (700, -240), (750, -262), (810, -176), (910, -110), (1030, -50)], D=.20, fade=120, seed=12, line=.4, folds=6, fold=.9, cun='hemp', cunD=.4, runs=.5, mist=(-215, -70), lw=2.4)
    mountain(S, [(1000, -10), (1150, -40), (1290, -66), (1430, -40), (1720, -20)], D=.10, fade=50, seed=18, line=0, runs=.4, mist=(-50, 0))
st.layer('far', FAR, .05, -680, -400, 1760, 40, 1.15, far)

def mid(S):
    # the far bank: one wet stroke of trees and its reflection
    V = view(S, -640, -170, 760, 70)
    for x, w, h, d in ((-430, 210, 44, .5), (-150, 150, 26, .3), (150, 240, 56, .42), (470, 170, 40, .26)):
        bloom(V, ell(V, x, -34, w, h, 1.6) * (V.ys()[:, None] < -16) * 1.1, d, INK, int(x + 600), 30, .8, .14); speckle(V, x + 20, -46, w * .5, h * .5, 170, (.8, 3.4), d * 1.7, INK, int(x + 700)); V.stroke([(x - w * .9, -15, .4), (x, -14, 1), (x + w, -15, .3)], 4, d * 1.6, dry=(.1, .8), wet=.4)
        for i in range(9): V.stroke([(x + V.R.uniform(-w, w * .5), -8 + i * 3.4, .5), (x + V.R.uniform(-.2, .6) * w, -8 + i * 3.4, 1), (x + w * V.R.uniform(.6, 1), -8 + i * 3.4, .4)], V.R.uniform(1.4, 4), d * .7 * (1 - i / 11), dry=(.2, .95), wet=.5)
    # behind the gate: a cliff, a white fall, and the roofs that used to be home
    V = view(S, 900, -420, 1740, 60)
    mountain(V, [(940, 30), (1010, -70), (1072, -190), (1110, -276), (1162, -300), (1210, -262), (1250, -176), (1300, -140), (1390, -166), (1470, -214), (1540, -180), (1650, -70), (1730, 10)], D=.42, fade=80, seed=44, line=1.1, folds=8, fold=1., cun='axe', cunD=.7, mist=(-190, -70), dots=70, trees=6, treeh=18, lw=3.6)
    for x, y, w, h in ((1420, -207, 58, 14), (1472, -216, 80, 22), (1526, -196, 46, 12)): tiled_roof(V, x, y, w, h, 7, 1.5, INK, seed=int(x), up=4, rows=8)
    # the grove as weather: pale trunks, green let loose above them
    V = view(S, 480, -560, 1330, 40); bloom(V, ell(V, 880, -470, 360, 260) * 1.05, .42, GG, 41, 90, .8, .25); bloom(V, ell(V, 760, -420, 260, 190), .22, INK, 42, 70, .9, .2); bloom(V, ell(V, 1060, -390, 200, 200), .26, YG, 43, 70, .9, .2)
    for i in range(44): x = 540 + S.R.beta(1.4, 1.4) * 600; culm(S, x, 30, S.R.uniform(420, 560), S.R.uniform(4, 9), S.R.uniform(.10, .30), INK, seed=i, lean=S.R.uniform(-.05, .05), node=.6, fade=(-300, -540))
    for i in range(30): leaves(S, 570 + S.R.beta(1.3, 1.3) * 630, S.R.uniform(-500, -240), 5, 32, S.R.uniform(.18, .45), INK if i % 2 else YG, S.R.choice([-1, 1]), .3, i)
    # the last clearing: the sun itself, enormous, standing behind the cut
    V = view(S, 1700, -480, 2290, 20); V.x0 -= 1975; V.x1 -= 1975; V.y0 += 196; V.y1 += 196; sun_pool(V, 168, .8, GG, GOLD, 9, .7, (.75, .35))
    V = view(S, 2160, -140, 2740, 40); bloom(V, ell(V, 2420, -30, 240, 60, 1.6), .28, INK, 61, 50, .8, .2)
st.layer('mid', MID, .16, -620, -540, 2740, 60, 1.2, mid)

def near(S):
    for i in range(30): x = -470 + S.R.normal() * 50 + (0 if i % 2 else 350); reed(S, x, 34 + S.R.uniform(-6, 8), S.R.uniform(50, 100), .5, INK, S.R.uniform(.08, .3), i, plume=i % 3 == 0)
    water(S, -640, 420, -8, 40, .34, n=36, seed=9)
    V = view(S, 2300, -330, 3150, 60); mountain(V, [(2360, 60), (2460, 0), (2600, -50), (2760, -104), (2900, -84), (3040, -20), (3160, 40)], D=.26, fade=50, seed=52, line=1., folds=4, cun='hemp', cunD=.6, mist=(-60, 20), dots=30, lw=3.4)
    pine(V, 2790, -88, 170, 1.3, INK, INK, 8, lean=-.3, pads=9, washD=0)
    # open hill: foliage smoke at both edges, nothing between
    for x, y, rx, ry, d, p in ((640, -30, 190, 90, .4, INK), (3420, -20, 230, 110, .42, INK), (3250, -70, 150, 90, .3, GG), (4560, -30, 220, 130, .5, INK), (4480, -120, 170, 90, .34, GG)): V = view(S, x - rx - 60, -340, x + rx + 60, 70); bloom(V, ell(V, x, y, rx, ry, 1.7), d, p, int(x), 60, .9, .16)
st.layer('near', NEAR, .5, -640, -340, 4740, 60, 1.25, near)

st.layers.append(dict(name='dim', f=1, fy=1, im=None, x0=0, y0=0, s=1, q=68, z=0))
gate_x = 4230; IW = INK
def gate(S):
    # the road gate of the Hayase school, black against the morning: one post snapped, half its roof fallen in
    x, y = gate_x, G(1, gate_x) + 4; R = S.R; K = dict(grain=0, body=.95, dry=(0, .42))
    for a, b, hh, sd in ((x + 134, x + 300, 84, 1), (x - 296, x - 128, 72, 2)):  # what is left of the wall
        ts = np.linspace(0, 1, 14); top = [(a + (b - a) * t, y - hh * (1 - (max(0, t - .45) * 1.7 if a > x else max(0, .55 - t) * 1.7)) + R.uniform(-3, 3)) for t in ts]; m = S.mask([(a, y + 6)] + top + [(b, y + 6)], rough=1.4, cell=18, seed=sd); S.cover(m); bloom(S, m * S.grad(y - 60, y + 6, .3, 1.1), .7, INK, sd + 4, 26, .7, .2)
        S.stroke([(p[0], p[1] - 3, R.uniform(.5, 1.3)) for p in (top[:9] if a > x else top[5:])], 9, 2.6, dry=(0, .8)); S.stroke([(p[0], p[1], R.uniform(.5, 1.)) for p in top], 2.6, 1.8, dry=(0, .8))
    beam(S, x - 180, y - 198, x + 210, y - 210, 24, 2.7, IW, 3, **K); beam(S, x - 104, y - 160, x + 160, y - 170, 14, 2.6, IW, 5, **K)
    beam(S, x + 122, y + 4, x + 119, y - 214, 32, 2.8, IW, 6, **K); beam(S, x - 96, y + 4, x - 104, y - 112, 32, 2.8, IW, 7, **K); beam(S, x - 98, y - 200, x - 93, y - 146, 26, 2.7, IW, 9, **K)
    for q in range(15): S.stroke([(x - 120 + q * 2.2, y - 108, 1), (x - 120 + q * 2.4 + R.uniform(-3, 3), y - 122 - R.uniform(0, 34), .2)], R.uniform(2.5, 6), 2.7, dry=(0, .7), taper=(0, .7)); S.stroke([(x - 108 + q * 1.9, y - 150, 1), (x - 108 + q * 1.9, y - 140 + R.uniform(0, 22), .2)], R.uniform(2, 5), 2.6, dry=(0, .7), taper=(0, .7))
    keep = [a.copy() for a in (S.A, S.B, S.C)]; tiled_roof(S, x + 22, y - 214, 250, 64, 48, 2.6, INK, 4, up=20)
    XX, YY = np.meshgrid(S.xs(), S.ys()); m = np.clip(((XX - (x - 6) + (YY - y + 246) * 1.0) + (S.noise(26, 3, seed=5) - .5) * 90) / 5 + .5, 0, 1).astype(np.float32)  # the fallen side breaks off along the tiles
    for a, k0 in zip((S.A, S.B, S.C), keep): mm = m[..., None] if a.ndim == 3 else m; a[:] = k0 * (1 - mm) + a * mm
    for i in range(7): x0 = x + 6 - i * 27; S.stroke([(x0 + 16 - i, y - 276 + i * 4, .9), (x0 - 4, y - 240, 1), (x0 - 24 - i * 3, y - 208 + R.uniform(-2, 10), .7)], 7, 2.6, dry=(0, .75), taper=(.03, .2))
    S.stroke([(x + 26, y - 279, 1), (x - 60, y - 270, .9), (x - 140, y - 252, .4)], 9, 2.7, dry=(0, .8)); S.stroke([(x + 6, y - 212, 1), (x - 100, y - 207, .8), (x - 176, y - 202, .4)], 5, 2.5, dry=(0, .85))
    c, s_ = math.cos(.5), math.sin(.5); q = lambda a, b: (x + 8 + a * c - b * s_, y - 150 + a * s_ + b * c); m = S.mask([q(-50, 0), q(50, 0), q(50, 32), q(-50, 32)], rough=.6, cell=20); S.cover(m); S.wash(m, .3, INK, edge=1.4, cell=20)
    for a, b in ((q(-50, 0), q(50, 0)), (q(50, 0), q(50, 32)), (q(50, 32), q(-50, 32)), (q(-50, 32), q(-50, 0))): S.stroke([a + (1,), b + (1,)], 5, 2.7, dry=(0, .5), taper=(.03, .06))
    for a in (-30, 0, 30):
        for _ in range(7): u, v = R.uniform(-9, 6), R.uniform(6, 24); hz = R.random() < .55; S.stroke([q(a + u, v) + (1,), q(a + u + (R.uniform(6, 15) if hz else R.uniform(-3, 3)), v + (R.uniform(-2, 2) if hz else R.uniform(6, 12))) + (.5,)], R.uniform(1.8, 3.6), 2.4, dry=(0, .8), taper=(.05, .4))
    S.stroke([(x - 34, y - 171, 1), (x - 37, y - 178, 1), (x - 31, y - 186, 1)], 3, 2.6)
    V = view(S, x + 40, S.y0, x + 230, S.y1); bloom(V, ell(V, x + 128, y - 150, 44, 90, 1.6), .9, GG, 71, 18, .8, .2)
    for i in range(60): k = R.random(); px, py = (x + 122 + R.normal() * 15, y - 214 + 190 * k ** 1.5) if i < 40 else (x + 90 + R.normal() * 60, y - 198 + abs(R.normal()) * 14); dab(S, px, py, R.uniform(2, 6), R.uniform(.6, 2.2), INK if i % 3 else YG, i, bl=.25)
    for i in range(30): tuft(S, x + R.choice([-110, 124, 210, -210, 270, -270]) + R.normal() * 16, y + 4, 7, R.uniform(14, 40), 2.3, INK, .3, i, 2.1)
    S.splat(x - 150, y - 210, 30, 34, (.6, 3), 2.4)
st.piece('back', 'gate', gate_x - 310, -400, 630, 370, 1.5, gate)

def jetty(S):
    for x in (-250, -196, -128, -70, 0, 62): S.stroke([(x, -34, 1), (x + 1, 6, .95), (x - 1, 46, .8)], 12, 2.6, dry=(0, .5), side=.4); S.stroke([(x - 7, -35, 1), (x + 7, -35, 1)], 4, 2.6)
    S.stroke([(-340, 0, .8), (-150, -2, 1), (120, 1, 1)], 13, 2.6, dry=(.1, .6), taper=(.05, .1))
    S.stroke([(-196, -30, 1), (-165, -12, .8), (-128, -28, 1)], 2.8, 2.3, dry=(0, .5)); S.stroke([(-250, -30, 1), (-222, -8, .8), (-196, -28, 1)], 2.8, 2.3, dry=(0, .5))
    S.stroke([(86, 4, 1.1), (90, -90, 1), (92, -196, .9)], 9, 2.7, dry=(0, .4), taper=(0, .02)); S.stroke([(96, -192, 1), (70, -198, 1), (40, -188, .5)], 6, 2.7, dry=(0, .4))
    S.stroke([(48, -188, 1), (48, -178, 1)], 1.8, 2.4); m = S.mask([(38, -178), (58, -178), (60, -150), (36, -150)], rough=.6, cell=10); S.cover(m); S.wash(m, .5, GG, edge=1.4, cell=10); S.stroke([(36, -179, 1), (60, -179, 1)], 4.4, 2.7); S.stroke([(35, -149, 1), (61, -149, 1)], 4, 2.7); [S.stroke([(q, -178, 1), (q, -150, 1)], 1.7, 2.3) for q in (38, 48, 58)]
st.piece('back', 'jetty', -350, -225, 490, 285, 1.45, jetty)
def boat(S):
    P = [(-130, -31), (-96, -17), (-40, -8), (40, -8), (94, -18), (136, -40), (114, -2), (70, 14), (-62, 14), (-108, 2)]; m = S.mask(P, rough=1., cell=30); S.cover(m)
    S.stroke([(-128, -26, .5), (-90, -6, 1), (0, 3, 1.15), (84, -5, 1.05), (134, -36, .5)], 24, 2.7, dry=(0, .55), taper=(.12, .16), side=-.4); S.stroke([(-132, -32, 1), (-96, -17, .9), (-40, -8.5, .8), (40, -8.5, .8), (94, -18, 1), (140, -44, 1.2)], 6, 2.8, dry=(0, .4), taper=(.05, .06)); S.stroke([(-106, 1, 1), (-62, 14, 1), (70, 14, 1), (114, -3, 1)], 5, 2.6, dry=(0, .6))
    m = S.mask([(-52, -10), (-46, -34), (-20, -46), (18, -46), (42, -34), (48, -10)], rough=1, cell=16); S.cover(m); S.wash(m, .5, GG, edge=1, cell=20)
    for i in range(9): t = i / 8; S.stroke([(-50 + 98 * t, -11, 1), (-46 + 88 * t, -33 - 12 * math.sin(math.pi * t) ** .5, .7)], 3, 2., dry=(.1, .8))
    S.stroke([(-54, -9, 1), (-46, -34, .8), (-20, -47, .9), (18, -47, .9), (42, -34, .8), (50, -9, 1)], 5, 2.7, dry=(0, .5)); S.stroke([(-158, -60, .7), (0, -53, 1), (172, -40, .5)], 4, 2.7, dry=(0, .6))
    for i in range(8): S.stroke([(-130 + i * 32, 20 + (i % 3) * 5, .5), (-90 + i * 34, 21 + (i % 3) * 5, 1), (-50 + i * 34, 19 + (i % 3) * 5, .3)], R_(i) , 1.6, dry=(.1, .9), wet=.4)
def R_(i): return 2.4 + (i * 7 % 5) * .7
st.sprite('boat', 360, 116, 175, 72, 1.5, boat)

def clearing(S):
    # one stroke went through this whole stand: every stalk ends on the same rising line
    y = 0; R = S.R; line = lambda x: -(52 + (x + 460) * .25)
    for i, x in enumerate(sorted(list(R.uniform(-450, -120, 11)) + list(R.uniform(130, 490, 12)))):
        w = R.uniform(12, 21); t = line(x) + y; h = -t + 8; culm(S, x, y + 8, h, w, R.uniform(2., 3.), INK, seed=i, tone=.85, cov=.95)
        V = view(S, x - w, S.y0, x + w, t + 2); cut = np.clip(((-(V.xs()[None, :] - x) * .5 + t) - V.ys()[:, None]) * S.s + .5, 0, 1).astype(np.float32); V.A *= (1 - cut)[..., None]; V.C *= 1 - cut
        S.cover(S.mask([(x - w * .5, t + w * .25), (x - w * .1, t - w * .18), (x + w * .5, t - w * .25), (x + w * .1, t + w * .18)], blur=.3), (1., .99, .95)); S.stroke([(x - w * .5, t + w * .25, .6), (x - w * .1, t - w * .2, 1), (x + w * .5, t - w * .27, .8)], 2., 2.2); S.stroke([(x - w * .5, t + w * .26, 1), (x + w * .1, t + w * .2, 1), (x + w * .5, t - w * .22, .7)], 2.6, 2.6)
    for x0, y0, l, a in ((-430, 4, 300, -.10), (150, 6, 330, -.05), (330, 4, 190, -.32)):
        dx, dy = math.cos(a), math.sin(a); k = int(l / 58)
        for j in range(k): p0, p1 = (x0 + dx * l * (j + .04) / k, y0 + dy * l * (j + .04) / k - 5), (x0 + dx * l * (j + .97) / k, y0 + dy * l * (j + .97) / k - 5); S.cover(S.mask([(p0[0], p0[1] - 6), (p1[0], p1[1] - 6), (p1[0], p1[1] + 6), (p0[0], p0[1] + 6)])); S.stroke([p0 + (1.1,), ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, .95), p1 + (1.1,)], 14, 2.2, dry=(.05, .7), taper=(0, 0), side=.7, wet=.4); S.stroke([(p1[0] + 1, p1[1] - 8, .6), (p1[0] + 3, p1[1], 1), (p1[0] + 1, p1[1] + 8, .8)], 3, 2.6)
        spray(S, x0 + dx * l - 20, y0 + dy * l - 5, a - .3, 90, 4, 46, 2.6, INK, int(l), .1)
    for i in range(40): leaf(S, R.uniform(-440, 460), y + R.uniform(-3, 5), R.uniform(-.5, .5) + (0 if i % 2 else math.pi), R.uniform(16, 34), 5.5, R.uniform(1., 2.6), INK if i % 4 else GREEN)
def clearing_at(S): S.x0 -= 6230; S.x1 -= 6230; d = -G(1, 6230); S.y0 += d; S.y1 += d; S._tooth = None; clearing(S)
st.piece('dim', 'clearing', 6230 - 480, G(1, 6230) - 340, 1000, 360, 1.45, clearing_at)

def hill(S):  # the lone pine: everything leans the way the wind has always gone
    x, y = 5300, G(1, 5300) + 5; q = lambda a, b, p=1: (x + a, y - b, p)
    wind_pine(S, [q(0, -3, 1.35), q(-9, 46, 1.05), q(6, 96, .9), q(38, 138, .78), q(58, 184, .62), q(100, 222, .45), q(148, 244, .28)], [(x + 208, y - 256, 62, 15), (x + 122, y - 274, 50, 17), (x + 40, y - 236, 40, 13), (x + 196, y - 196, 78, 15), (x + 120, y - 214, 36, 10), (x - 62, y - 158, 46, 13), (x + 170, y - 138, 58, 12), (x + 262, y - 222, 30, 8)], 2.8, 24, 14, wash=GG,
        limbs=[[q(56, 184, 1), q(110, 180, .8), q(160, 190, .5), q(230, 194, .3)], [q(16, 112, 1), q(-24, 132, .7), q(-78, 152, .3)], [q(36, 136, 1), q(96, 122, .7), q(170, 134, .35)], [q(100, 222, 1), q(110, 250, .6), q(126, 268, .4)], [q(70, 196, .8), q(52, 220, .6), q(38, 232, .3)], [q(148, 244, 1), q(190, 250, .6), q(238, 250, .3)]])
    for i in range(14): tuft(S, x + S.R.normal() * 60, y + 2, 8, S.R.uniform(14, 34), 2.2, INK, .7, i, 2.2)
    S.splat(x + 150, y - 190, 40, 60, (.5, 3), 2.4, dirx=.6)
st.piece('back', 'pine', 5100, -360, 560, 360, 1.45, hill)

def ground(S):
    R = RNG(77); base(S, 1); V = view(S, -640, -70, 900, 210)
    # the landing: a tongue of shingle, then river, which is mostly nothing
    slab(S, 1, -60, 560, 2.7, INK, 3, body=.8, under=.5, pools=.8, drips=.4, pale=0, L=(180, 380)); slab(S, 1, 540, 980, 2.6, INK, 4, pale=.34)
    water(S, -640, 640, 34, 190, 1.1, n=46, seed=6); water(S, -640, -80, 2, 40, 1.2, n=16, seed=7, persp=False); bloom(V, ell(V, -120, 200, 620, 110) * 1.02, .42, INK, 8, 110, .8, .25)
    for i in range(20): x = R.uniform(-60, 620); r = R.uniform(4, 13); S.stroke([(x - r, 24 + (x + 60) * .06 + R.uniform(-6, 12), .7), (x + r, 24 + (x + 60) * .06 + R.uniform(-6, 12), 1)], r * .9, R.uniform(1., 2.6), dry=(0, .5), taper=(.2, .3), wet=.6)
    for i in range(24): x = R.choice([-560, 660, 720]) + R.normal() * 40; reed(S, x, 196, R.uniform(90, 175), 2.4, INK, R.uniform(.05, .28), 90 + i, plume=i % 2)
    # the grove floor
    slab(S, 1, 960, 3720, 2.7, INK, 5, tint=(GG, .5), pale=.6, under=1.1, pools=1.2)
    for i in range(120): x = R.uniform(960, 3700); y = G(1, x) + R.random() ** 1.6 * 130 + 3; leaf(S, x, y, R.uniform(-.35, .35) + (math.pi if i % 2 else 0), R.uniform(10, 26), R.uniform(3, 5.5), R.uniform(.6, 2.4), INK if i % 4 else GREEN, dry=(0, .6))
    # the old school road: a few set stones showing through
    slab(S, 1, 3700, 5000, 2.6, INK, 7, pale=.45, tint=(GG, .3), under=.8, pools=.8, body=.75)
    slab(S, 1, 4960, 5760, 2.7, INK, 9, pale=.6, tint=(GG, .5), under=1.2)
    slab(S, 1, 5720, 7240, 2.7, INK, 11, pale=.3, under=.7, pools=.7, L=(420, 820), w=(12, 26))
    for i in range(50): x = R.uniform(5750, 6900); leaf(S, x, G(1, x) + R.random() ** 1.5 * 120 + 4, R.uniform(-.3, .3) + (math.pi if i % 2 else 0), R.uniform(12, 28), R.uniform(3, 6), R.uniform(.8, 2.6), INK if i % 4 else GREEN, dry=(0, .6))
st.layer('ground', 1, 1, -640, -70, 7240, 190, 1.4, ground)

# ---------- sprites ----------
bamboos(st, 'bp', 4, 560, 10, .5, INK, mixp(INK, GREEN, .5), 1.05, .55, 38, 100, start=.34, wsp=250, cov=.5)
bamboos(st, 'bm', 5, 600, 16, 2.7, INK, INK, 1.35, 2.7, 48, 200, start=.45, wsp=310, ghost=GG, cov=.95, tone=.8)
bamboos(st, 'bf', 3, 660, 34, 3.0, INK, INK, .95, 3.2, 82, 300, start=.52, wsp=440, dens=.8, cov=1, tone=.75)
for i in range(3): st.sprite(f'top{i}', 460, 260, 0, 10, .95, lambda S, i=i: [spray(S, S.R.uniform(-10, 120) + 70 * j, S.R.uniform(-10, 10), .5 + .3 * j + S.R.uniform(-.1, .2), 150, 5, 76, 3.2, INK, 400 + i * 9 + j, .5, 3) for j in range(3)])
def near_leaves(S, i):
    for j in range(5): spray(S, -120 + j * 50, 20, -math.pi / 2 + S.R.uniform(-.7, .7), S.R.uniform(50, 110), 3, 68, 3.2, INK, 500 + i * 13 + j, .2, 3)
for i in range(3): st.sprite(f'low{i}', 460, 230, 220, 200, .95, lambda S, i=i: near_leaves(S, i))
grass_set(st, 2.4, INK, GG)
st.sprite('shrine', 90, 90, 45, 80, 2., lambda S: shrine(S, 0, 0, 66, 2.3, 3, GREEN))
def haiku(S): rock(S, 0, 4, 58, 92, 2.2, seed=9, moss=GREEN, base=.5); [S.stroke([(-11 + q * 11 + S.R.uniform(-3, 0), -74 + k * 10, .8), (-8 + q * 11 + S.R.uniform(-3, 3), -68 + k * 10, 1)], 2.4, 2.2, dry=(0, .5)) for q in range(3) for k in range(6 - q % 2)]; rock(S, 34, 6, 34, 15, 1.8, seed=4, base=.5); [tuft(S, x, 4, 7, 20, 2.2, INK, .3, 7 + x) for x in (-30, 24, 46)]
st.sprite('haiku', 130, 120, 60, 106, 1.8, haiku)
def hidden(S): rock(S, 0, 4, 42, 30, 2., seed=6, moss=GREEN); S.stroke([(-19, -17, 1), (0, -11, .9), (19, -19, 1)], 3.4, 1.3, dry=(0, .4), pig=VERM); [S.stroke([(q, -13, 1), (q + 3, -7, .6), (q - 1, -1, 1)], 2.8, .4, dry=(0, .3), pig=INK) for q in (-8, 7)]
st.sprite('hidden', 70, 60, 35, 46, 2., hidden)
falling_leaf(st, 'leafa', INK, 2.4); falling_leaf(st, 'leafb', GREEN, 1.3); 
def shaft(S): X, Y = np.meshgrid(S.xs(), S.ys()); c = Y * -.36; w = 30 + (Y + 520) * .05; m = np.exp(-((X - c) / w) ** 4) * np.clip((Y + 520) / 60, 0, 1) * np.clip(1 - (Y + 430) / 470, 0, 1) ** .7; S.cover((m * .92 * np.clip(S.noise((300, 26), 3) * 1.8 - .1, .1, 1)).astype(np.float32), (1., .995, .965))
st.sprite('shaft', 420, 560, 110, 540, .5, shaft)

# ---------- where things stand ----------
R = np.random.default_rng(4)
def grove(a, b, gap, z, names, f, al=(1, 1), dy=8, sc=(.85, 1.15), avoid=(), jig=.5, flex=.045):
    x = a
    while x < b:
        if not any(p < x < q for p, q in avoid): st.prop(f'{names[0]}{R.integers(names[1])}', x * f, z, f, dy + R.uniform(-3, 6), R.uniform(*sc), R.random() < .5, R.uniform(*al), flex)
        x += gap * R.uniform(1 - jig, 1 + jig) if R.random() < .72 else gap * R.uniform(2, 3.4)
st.prop('boat', -20, 'grass', 1, 92, 1.15, flex=0)
grove(1000, 1800, 260, 'near', ('bp', 4), NEAR, (.7, 1), 34); grove(1800, 3700, 118, 'near', ('bp', 4), NEAR, (.7, 1), 34); grove(3700, 3960, 90, 'near', ('bp', 4), NEAR, dy=34); grove(6720, 7000, 60, 'near', ('bp', 4), NEAR, dy=34)
for x in (1130, 1166, 1390, 1560, 1604, 1680): st.prop(f'bm{R.integers(5)}', x, 'back', 1, 8, R.uniform(.85, 1.1), R.random() < .5, 1, .045)
grove(1900, 3660, 150, 'back', ('bm', 5), 1, sc=(.8, 1.15), avoid=((1990, 2110), (2600, 2900), (3340, 3560)), jig=.8)
for x in (3800, 3850, 5690, 5735, 6790, 6850, 6920): st.prop(f'bm{R.integers(5)}', x, 'back', 1, 8, R.uniform(.9, 1.15), R.random() < .5, 1, .045)
F = 1.4
for x in (1500, 2130, 2290, 2960, 3230, 3890, 6860): st.prop(f'bf{R.integers(3)}', x * F, 'front', F, 40, R.uniform(.95, 1.2), R.random() < .5, 1, .02)
for x in (1180, 1850, 2430, 2950, 3500, 6960): st.prop(f'top{R.integers(3)}', x * F, 'top', F, -26, R.uniform(.9, 1.2), R.random() < .5, 1, .05)
for x in (1050, 1640, 2060, 2560, 3020, 3650, 4640, 5060, 5620, 6620): st.prop(f'low{R.integers(3)}', x * F, 'front', F, 34, R.uniform(.7, 1.05), R.random() < .5, 1, .06)
for i in range(120):
    x = R.uniform(-60, 7000)
    if noise1(x, 3, 160) < .52 or 5900 < x < 6420: continue
    st.prop(f'tuft{R.integers(4)}', x, 'back' if R.random() < .6 else 'grass', 1, R.uniform(1, 5), R.uniform(.6, 1.25), R.random() < .5, 1, .2)
# sun: [from x, screen x, screen y, scale, alpha]; shafts and water in world units; veil: how much paper mist lies behind the figures
st.extra = dict(accent='#a9b04a', veil=.6, sun=[[-900, .66, .40, 1., 1], [1500, .66, .40, 1, 0], [3650, .24, .28, .62, .9], [5700, .5, .4, 1, 0]], shafts=[1980, 2160, 2420, 2660, 2850, 3130, 3330, 3560], water=[[-640, 620, 60, 175, 1], [-640, 900, -4, 26, NEAR]], birds=['bird', [[500, 7], [3600, 5], [5300, 9]]], wx=['leafa', 'leafb'])
st.folk('man', -78, 'angler', 'vbow', d=-1, fps=7); st.folk('child', -18, 'kidwave', k='kid')   # a father and his child on the jetty
st.folk('woman', 4250, 'sweep', 'wbow', d=-1, fps=11)
for x, d in ((1180, 1), (1330, -1), (1396, 1), (1475, -1), (5040, 1), (5195, -1), (5262, 1)): st.beast('crow', x, d=d)   # they are on the road until the first blade is drawn
st.beast('carp', 430, 112, p=3, r=76); st.beast('carp', 540, 128, p=3, d=-1, r=58, w='carpb')
st.beast('deer', 2320, -2, d=-1); st.beast('deer', 4690, -2, d=-1)
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    if '-s' not in sys.argv: st.sheet([80, 700, 1400, 2300, 2800, 3500, 4200, 4900, 5450, 6100], f'{K}/c1.png')
    if '-p' in sys.argv: st.save()
