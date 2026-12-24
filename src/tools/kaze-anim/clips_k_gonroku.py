"""Gonroku the bamboo splitter. Huge, laughing, a blade like a door on his shoulder. Everything he does starts by lifting something heavy and enjoying it."""
from clips_ren import *
from cam import project
import clips_foes
# trousers of heavy cloth, torn off at the shin: they fall and swing. (Gathered at the knee they were two balloons)
LOOK = dict(clips_foes.LOOKS['gonroku'], cape=None, tails=17., hak='long', haklen=.80, hakw=1.0, bighand=True); LOOKS = {'gonroku': LOOK}; C = {}
def F(r, l, rp=0, lp=0, rz=5, lz=-5): return dict(rfx=r, lfx=l, rfp=rp, lfp=lp, rfy=0, lfy=0, rfa=12, lfa=16, rfz=rz, lfz=lz)      # both feet on the ground unless a step lifts one
# ---- the desk: poses pile up, feet only move when they step, the blade stays out of the earth unless it is meant to be in it
def feet(P, steps):
    n = len(P)
    for s in 'rl':
        x, y, z = P[0][s+'fx'], P[0][s+'fy'], P[0][s+'fz']; X = np.full(n, float(x)); Y = np.full(n, float(y)); Z = np.full(n, float(z)); W = np.zeros(n)
        for st in sorted([q for q in steps if q[0] == s], key=lambda q: q[1]):
            _, a, b, x1 = st[:4]; o = st[4] if len(st) > 4 else {}; y1 = o.get('y', 0.); z1 = o.get('z', z); h = o.get('h', 1.5+.14*abs(x1-x) if b-a > 1.5 else 0.); r = o.get('roll', 1.)
            for i in range(n):
                u = (i-a)/(b-a)
                if u <= 0: continue
                u = min(u, 1.); e = u*u*(3-2*u); X[i] = x+(x1-x)*e; Y[i] = y+(y1-y)*e+h*max(0., np.sin(np.pi*u)); Z[i] = z+(z1-z)*e; W[i] = -24*r*np.sin(np.pi*u)*(1-u)*(1 if x1 >= x else .5) if u < 1 else 0.
            x, y, z = x1, y1, z1
        for i in range(n): P[i][s+'fx'] = X[i]; P[i][s+'fy'] = Y[i]; P[i][s+'fz'] = Z[i]; P[i][s+'fp'] = float(np.clip(P[i][s+'fp']+W[i], -88, 60))
def wrap(d):
    for q in ('ra', 'la'): d[q] = (d[q]+194) % 360-194      # the shoulder rides up with the angle, so the angle has to be the honest one
def tip(d):
    d = dict(REST, **d)
    J = solve(d, LOOK['B']); return J['rwr']+unit(J['rwr']-J['rel'])*1.9+J['sd']*(LOOK['blade']+(3.6 if LOOK['weapon'] == 'katana' else 0.))
def clear(P, bury=()):
    for i, d in enumerate(P):
        if d['drawn'] < .5 or any(a <= i <= b for a, b in bury) or tip(d)[1] >= .8: continue
        for q in np.arange(1, 90, 1.):
            ok = [s for s in (1, -1) if tip(dict(d, sa=d['sa']+s*q))[1] >= .8]
            if ok: d['sa'] += ok[0]*q; break
def pin(P, a, b, T, ein=1., eout=2.):
    """the point stands in the earth at T while the body moves around it"""
    for i, d in enumerate(P):
        w = min(1., max(0., (i-a+ein)/ein), max(0., (b+eout-i)/eout))
        if w <= 0: continue
        w = w*w*(3-2*w); r0, a0 = d['rr'], d['ra']; e = dict(d)
        for _ in range(10):
            t = tip(e); x = e['rr']*np.cos(e['ra']*D2R)+(T[0]-t[0])*.9; y = e['rr']*np.sin(e['ra']*D2R)+(T[1]-t[1])*.9
            g = np.arctan2(y, x)/D2R; g += 360*np.round((e['ra']-g)/360); e['rr'], e['ra'] = float(min(28.3, np.hypot(x, y))), float(g)
        d['rr'] = r0+(e['rr']-r0)*w; d['ra'] = a0+(e['ra']-a0)*w
def play(A, keys, n, steps=(), bury=(), pins=(), lag=None):
    """keys: (drawing, changes) pile up; ('=', pose, changes) is a whole pose; ('+', changes) a breath later; 'flip' names the same blade from the other side"""
    cur = dict(REST, **A); segs = [[(0, dict(cur))]]
    for f, d in keys:
        if d == 'flip': cur['sa'] += 180; cur['ss'] = 180-cur['ss']; segs.append([(f, dict(cur))]); continue
        was = dict(cur)
        if isinstance(d, tuple):
            if d[0] == '=': cur = dict(REST, **d[1]); cur.update(d[2] if len(d) > 2 else {})
            else: cur = dict(cur, **{q: cur.get(q, 0.)+v for q, v in d[1].items()})
        else: cur = dict(cur, **d)
        for q in ('ra', 'la'): cur[q] += 360*np.round((was[q]-cur[q])/360)      # an arm takes the short way round
        if f == segs[-1][-1][0]: segs[-1][-1] = (f, dict(cur))
        else: segs[-1].append((f, dict(cur)))
    P = [None]*n
    for j, K in enumerate(segs):
        a = int(np.ceil(K[0][0])); b = segs[j+1][0][0] if j+1 < len(segs) else n
        if K[-1][0] < b-1 or len(K) == 1: K = K+[(max(b, K[-1][0]+1), dict(K[-1][1]))]
        Q = keyed(K, n, lag=lag or {})
        for i in range(a if j else 0, n): P[i] = Q[i]
    for d in P: d['drawn'] = 1. if d['drawn'] > .5 else 0.; wrap(d)
    feet(P, steps); [pin(P, *q) for q in pins]; clear(P, bury); return P
def move(A, keys, n, dur, **k): return clip(play(A, keys, n, **k), dur=dur)
def blow(A, keys, ns, ts, **k): c = clip(play(A, keys, sum(ns), **k), seg=list(zip(ns, ts)), ev=ns[0]); c['seg3'] = list(ns); return c
def loop_(A, n, dur, fn):
    out = []
    for i in range(n):
        p = i/n; d = dict(REST, **A); s = np.sin(2*np.pi*(p-.10*np.sin(2*np.pi*p)))
        for q, v in fn(p, s, np.sin(2*np.pi*p-.9)).items(): d[q] = d.get(q, 0.)+v
        out.append(d)
    clear(out); return clip(out, dur=dur, loop=True)
def step_(A, S, dur, vel, fn, **g):
    from gaits import stroll
    keep = {k: v for k, v in dict(REST, **A).items() if k not in ('y', 'z') and not k.startswith(('rf', 'lf')) and k not in ('rk', 'lk')}
    def up(p, d):
        q = dict(keep, x=0.)
        for k, v in fn(p, np.cos(2*np.pi*p), np.sin(2*np.pi*p), np.cos(4*np.pi*(p-.1))).items(): q[k] = q.get(k, 0.)+v
        return q
    P, c = stroll(LOOK['B'], up, S=S, T=dur, **g); clear(P); return clip(P, vel=vel, **c)
def fit(d, X=121., Y=148.):
    """the whole weapon stays on the sheet the game cuts the drawing from: first the eye steps back, then the weapon leans into the paper, then the arm gives a little"""
    if d['drawn'] <= .5: return 0.
    l0, s0, r0 = d.get('lens', .5), d['ss'], d['rr']; g = np.sign(np.cos(s0*D2R)) or 1.; g = -g if np.sin(s0*D2R) < .7 else g
    def put(q): d['lens'] = l0+(min(l0, .32)-l0)*min(1., q/.4); d['ss'] = s0+g*46*max(0., min(1., (q-.25)/.6)); d['rr'] = r0-9.*max(0., (q-.7)/.3)
    def out(): t = project(tip(d), d); return abs(t[0]) > X or t[1] > Y
    if not out(): return 0.
    a, b = 0., 1.
    for _ in range(9):
        m = (a+b)/2; put(m); a, b = (m, b) if out() else (a, m)
    put(b); return b
FIT = {}
def done(C, **fix):
    for n, c in C.items():
        [wrap(d) for d in c['poses']]; q = [fit(d) for d in c['poses']]; FIT[n] = q
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d.update(fix)
    return C
# ---- who he is: a mountain with a door on his shoulder
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
FIST = dict(la=-100., lr=17.5, ls=-6., le=60., lopen=1.)          # the left hand spread on his hip
G = mk(GUARD, N, F(27, -27, 0, 0, 10, -8), y=33.5, x=-5, yaw=56, st=-14, pitch=-6, sb=-6, sr=0, ra=-24, rr=14, rs=4, re=30, sa=156, ss=8, hp=-8, hy=14, rk=38, lk=44, **FIST)
S = mk(G, F(29, -25, 0, -20, 12, -8), y=29, x=2, yaw=62, st=-20, pitch=30, sb=14, ra=-134, rr=26, rs=2, re=20, sa=191, ss=-10, la=-34, lr=24, ls=2, le=34, lopen=1., hp=-8, hy=10, rk=34, lk=30)
BACK = dict(la=170, lr=27, ls=-6, lopen=1., le=10)              # the free arm, thrown behind him
# ---- cut: lifts a foot like a man about to break a floor, and lets the door fall
CW = mk(G, dict(rfp=30), y=39, x=-14, yaw=70, st=-24, pitch=-20, sb=-20, ra=60, rr=22, rs=2, sa=196, ss=-10, re=50, la=10, lr=27, ls=4, lopen=1., hp=-6, hy=8)
CR = mk(G, y=39, x=2, yaw=30, st=-4, pitch=14, sb=-8, ra=74, rr=28, rs=0, sa=104, ss=0, re=30, la=60, lr=26, ls=0, lopen=1., hp=0, hy=8, lens=.6, lfp=-40)
CH = mk(G, BACK, y=28, x=9, yaw=12, st=14, pitch=36, sb=16, ra=4, rr=28.4, rs=0, sa=-10, ss=16, hp=0, hy=8, lens=.7, lfp=-60, mood=1.)
CE = mk(CH, y=23, x=12, yaw=-2, st=26, pitch=42, sb=20, ra=-62, rr=27, rs=2, sa=-32, ss=10, la=140, hp=-6, lens=.65, lfp=-66)
# ---- cut2: the same door swung back up from the mud
UW = mk(G, y=26, x=-10, yaw=88, st=-30, pitch=26, sb=20, two=1., ra=-106, rr=25, rs=-4, sa=194, ss=-12, hp=0, hy=10, rk=34, lk=44)
UM = mk(G, y=30, x=8, yaw=26, st=8, pitch=27, sb=2, two=1., ra=-20, rr=28, rs=2, sa=350, ss=30, hp=-6, hy=8, lens=.7, lfp=-46, mood=1.)
UE = mk(G, y=41, x=8, yaw=4, st=26, pitch=-16, sb=-26, two=1., ra=78, rr=28, rs=2, sa=484, ss=10, hp=-20, hy=8, lens=.6, lfp=-52)
# ---- the mill: right round behind him, flat across the field, and back
FW = mk(G, y=27, x=-13, yaw=92, st=-34, pitch=14, sb=10, ra=172, rr=27, rs=2, sa=176, ss=-14, re=30, la=-10, lr=22, ls=6, lopen=1., le=30, hp=0, hy=6)
FH = mk(G, BACK, y=27, x=8, yaw=0, st=14, pitch=30, sb=18, ra=-6, rr=28.4, rs=8, sa=180, ss=150, hp=0, hy=8, lens=.75, lfp=-60, mood=1.)
L1 = mk(G, BACK, F(41, -27, 0, -62, 10, -8), y=24, x=9, yaw=-30, st=40, pitch=30, sb=22, ra=-14, rr=24, rs=-14, sa=180, ss=236, la=176, lr=26, ls=0, hp=-4, hy=8, rk=30, lens=.6)
BW = mk(G, dict(lfp=-40), y=30, x=2, yaw=-40, st=-10, pitch=4, sb=-8, two=1., ra=118, rr=15, rs=-8, sa=176, ss=240, re=30, le=40, hp=2, hy=8, rk=34, lk=30)
BH = mk(G, dict(lfp=-50), y=27, x=8, yaw=24, st=6, pitch=24, sb=8, ra=4, rr=28.4, rs=4, sa=190, ss=170, la=170, lr=27, ls=0, lopen=1., le=10, hp=-4, hy=8, lens=.75, mood=1.)
L2 = mk(G, F(44, -27, 0, -56, 10, -8), y=23.5, x=8, yaw=62, st=20, pitch=30, sb=6, ra=176, rr=28.4, rs=4, sa=188, ss=14, re=16, la=2, lr=27, ls=4, lopen=1., le=14, hp=-10, hy=8, rk=34, lens=.65)      # let go right through: the door ends behind him, the chest wide open
L2b = L2
AIR = mk(G, dict(rfp=-30, lfp=-50), y=53, x=0, yaw=44, st=-20, pitch=-14, sb=-26, two=1., ra=112, rr=24, rs=-2, sa=214, ss=4, re=50, le=44, hp=10, hy=8, rk=40, lk=40, lens=.55)
TUCK = mk(AIR, dict(rfp=-20, lfp=-70), y=56, x=2, yaw=60, st=-10, pitch=16, sb=14, ra=128, rr=26, sa=232, hp=-6, rk=60, lk=60)      # the big one: both knees at his chest, the door hanging down his back
FROG = mk(G, dict(lfp=0, rfp=0), y=18, x=4, yaw=64, st=-30, pitch=40, sb=18, two=1., ra=-56, rr=28, rs=-4, sa=-24, ss=8, hp=-14, hy=8, rk=70, lk=70, lens=.7, mood=1.)      # and he lands on both feet like a boulder
DOWN = mk(G, dict(lfp=-64), y=20, x=10, yaw=16, st=8, pitch=44, sb=22, two=1., ra=-50, rr=27.5, rs=0, sa=-26, ss=8, hp=-4, hy=8, rk=40, lk=10, lens=.7)
DROP = mk(DOWN, y=32, x=6, pitch=30, sb=10, ra=8, rr=28.4, sa=4, ss=14, lens=.75, mood=1.)
# ---- the ram: the gate itself comes through you
RW = mk(G, y=22, x=-15, yaw=74, st=-28, pitch=38, sb=18, ra=-150, rr=28, rs=2, sa=3, ss=4, re=40, la=4, lr=28, ls=2, lopen=1., le=40, hp=0, hy=6, rk=20, lk=44)
RH = mk(G, y=23, x=9, yaw=-10, st=30, pitch=54, sb=6, ra=0, rr=28.4, rs=4, sa=0, ss=14, la=178, lr=26, ls=-4, lopen=1., le=10, hp=-8, hy=6, lens=.8, lfp=-70, mood=1.)
A5 = (.55, .12, .5)
C['idle'] = loop_(G, 26, 1.73, lambda p, s, l: dict(y=-.7*(1-s), sb=-2.6*s, pitch=-.8*s, hp=-2.*l, ra=1.6*l, sa=2.4*l, lr=.5*s, x=.5*l))
C['cut'] = blow(G, [(3, dict(y=30, x=-8, sb=0, pitch=0, sa=162)), (7, ('=', CW)), (12, ('+', dict(x=-1, sb=-4, sa=6, y=-.8))), (14, ('=', CR)), (15, ('=', CH, dict(y=32, x=6, ra=30, sa=34))), (16, ('=', CH)), (17, ('=', CE, dict(y=25, ra=-40, sa=-24))), (18, ('=', CE)), (28, ('+', dict(y=-.8, sb=2, la=-8))),
    (30, dict(y=26, x=9, pitch=30, sb=8, ra=-40, rr=24, sa=10, la=-60, lr=22, ls=-4)), (33, dict(y=33, x=-2, yaw=40, st=0, pitch=0, sb=-8, ra=20, rr=20, sa=120, lens=.5, lfp=-20)), (36, ('=', G, dict(y=31, sa=162))), (40, ('=', G))], (16, 5, 20), A5, steps=[('r', 2, 7, 27, dict(y=17, h=0, roll=0)), ('r', 13, 15, 42, dict(h=0, roll=0)), ('r', 30, 35, 27)], bury=[(16, 31)])
C['cut2'] = blow(G, [(3, dict(y=30, yaw=74, ra=60, rr=20, sa=170)), (6, ('=', UW)), (11, ('+', dict(y=-1.2, st=-4, x=-1))), (12, ('+', dict(x=3))), (13, ('=', UM, dict(ra=-70, sa=290, ss=60, y=29))), (14, ('=', UM)), (15, ('=', UE, dict(y=40, ra=40, sa=420, sb=-14))), (16.5, ('=', UE)), (25, ('+', dict(sb=-3, sa=5, y=-.8))),
    (29, dict(y=38, x=0, two=0., ra=40, rr=22, sa=500, sb=-8, pitch=-4, yaw=36, st=0, la=-60, lr=20, lens=.5, lfp=-14)), (32, ('=', G, dict(y=30.5, sa=520))), (37, ('=', G, dict(sa=516)))], (14, 5, 19), A5, steps=[('r', 11, 13, 34), ('r', 27, 31.5, 27)], bury=[(12, 14)])
C['flurry'] = blow(G, [(4, ('=', FW)), (11, ('+', dict(y=-1.2, st=-5, x=-1, ss=-4))), (13, ('=', FH, dict(yaw=40, st=0, x=0, ss=80, ra=-100, rr=10, rs=26, y=28))), (14, ('=', FH)), (15, ('=', FH, dict(ss=190, yaw=-14, st=26, rs=-2))), (16, ('=', L1)), (26, ('+', dict(y=-.8, sb=2, la=-6)))], (14, 5, 8), A5, steps=[('r', 1, 4, 20), ('r', 11, 13.6, 41)])
C['flurry2'] = blow(L1, [(3, ('=', BW)), (10, ('+', dict(y=-1.5, sb=-3, yaw=-4, ss=6))), (12, ('=', BH, dict(yaw=0, ra=40, rr=24, ss=215, y=29, x=4))), (13, ('=', BH)), (14, ('=', BH, dict(yaw=40, st=20, x=9, y=25, ra=60, rr=11, rs=26, ss=92, la=60, lr=18))), (15, ('=', L2, dict(ra=170, x=9))), (16.5, ('=', L2)), (25, ('+', dict(y=-.8, sb=-3, sa=3)))], (13, 5, 8), A5, steps=[('r', 0, 3.5, 34), ('r', 11, 13, 44)])
C['flurry3'] = blow(L2b, [(3, dict(y=20, x=-3, yaw=50, st=-16, pitch=24, sb=20, two=1., ra=158, rr=24, sa=200, ss=6, lfp=0, lens=.5, hp=-8)), (4.5, ('+', dict(y=-1., sb=2))), (7, ('=', AIR, dict(y=50))), (9, ('=', AIR)), (12, ('+', dict(y=.8, sb=-4, sa=8))), (14, ('=', DROP, dict(y=44, sa=74, ra=70, pitch=8, sb=-6))), (15, ('=', DROP)), (16, ('=', DOWN, dict(y=22, ra=-34))), (17, ('=', DOWN)), (28, ('+', dict(y=-.6, sb=2))),
    (31, dict(y=22, x=4, pitch=24, sb=6, ra=-44, rr=22, sa=0)), (34, dict(y=33, x=-3, yaw=44, st=0, pitch=0, sb=-8, two=0., ra=20, rr=20, sa=120, lens=.5, lfp=-10)), (37, ('=', G, dict(y=31, sa=162))), (40, ('=', G))], (15, 6, 20), A5, steps=[('r', 1, 3, 33, dict(h=1)), ('r', 3.5, 8, 22, dict(y=28, h=0)), ('l', 4, 9, -18, dict(y=20, h=0)), ('r', 12, 15, 42, dict(h=0, roll=0)), ('l', 12, 15, -25, dict(h=0, roll=0)), ('r', 31, 36, 27), ('l', 33, 37, -27)], bury=[(15, 32)])
C['lunge'] = blow(G, [(3, dict(ra=40, rr=20, sa=90, y=31)), (6, ('=', RW)), (14, ('+', dict(x=-1.5, y=-1.4, st=-4))), (16.5, dict(x=-6, pitch=30, yaw=50, st=-10, ra=-100, rr=18)), (18, ('=', RH)), (19, ('+', dict(x=3, y=-2, pitch=2))), (30, ('+', dict(x=1, y=-.8, sb=2, la=5))), (34, dict(y=30, x=5, pitch=18, sb=4, ra=-10, rr=20, sa=60, la=-60, lr=22, yaw=30, st=0, lens=.5, lfp=-30)), (39, ('=', G, dict(y=31, sa=162))), (44, ('=', G))],
    (18, 7, 20), A5, steps=[('r', 2, 6, 17), ('r', 15, 18, 44, dict(h=3)), ('l', 17, 19, -25, dict(h=0)), ('r', 32, 38, 27), ('l', 36, 40, -27)])
# ---- second half: no more laughing. The blade drags, the leap, the splitter's blow
C['atk_b'] = blow(S, [(4, dict(y=22, x=-6, yaw=86, st=-28, pitch=40, sb=20, ra=-150, rr=28, sa=184, hp=-12, lfp=0)), (10, ('+', dict(y=-1.8, st=-5, x=-1.5, sb=3))), (11.6, dict(y=38, x=1, pitch=10, sb=0, yaw=60, st=-20, ra=-200, sa=206, two=.6, lfp=-60, la=-10)), (14, ('=', TUCK, dict(y=53))), (16, ('=', TUCK)), (19.5, ('+', dict(y=2., sb=-10, pitch=-8, sa=10, x=2))), (21, ('=', DROP, dict(y=44, x=5, sa=80, ra=78, pitch=14, sb=0))), (22, ('=', DROP, dict(y=30, yaw=40, st=-10))), (23, ('=', FROG)), (24, ('+', dict(y=-1.5, sb=4))), (36, ('+', dict(y=-.4, sb=1.5, hp=3))), (39, dict(y=20, pitch=36, x=5, hp=-10)), (39, 'flip'),
    (42, dict(y=25, x=3, yaw=50, st=0, pitch=32, sb=12, two=0., ra=-450, rr=22, sa=168, ss=70, la=-60, lr=22, lens=.5)), (45.5, ('=', S, dict(y=27))), (49, ('=', S))], (22, 8, 20), (.75, .22, 1.),
    steps=[('r', 11, 14.5, 17, dict(y=36, h=0)), ('l', 11.4, 15.5, -11, dict(y=30, h=0)), ('r', 19.8, 22.5, 36, dict(h=0, roll=0, z=16)), ('l', 20, 22.5, -29, dict(h=0, roll=0, z=-12)), ('r', 39, 43, 29, dict(z=12)), ('l', 41, 45, -25, dict(z=-8))], bury=[(22, 40)])
C['atk_c'] = blow(S, [(3, dict(y=38, x=0, yaw=54, st=-10, pitch=0, sb=-8, ra=-258, rr=26, rs=0, sa=182, ss=-90, la=-20, lr=26, hp=0, lfp=0)), (9, dict(y=38, x=-4, sb=-10, ss=-320)), (11, ('=', FW, dict(ss=-374, y=25))), (14, ('+', dict(y=-1.2, st=-5, x=-1, ss=-6))), (15, ('=', FH, dict(yaw=40, st=0, x=0, ss=-280, ra=-100, rr=12, rs=26, y=28))), (16, ('=', FH, dict(ss=-210))), (17, ('=', FH, dict(ss=-170, yaw=-14, st=26, rs=-2))), (18, ('=', L1, dict(ss=-124))), (29, ('+', dict(y=-.8, sb=2, la=-6)))], (16, 5, 9), (.5, .1, .3),
    steps=[('l', 2, 6, -27), ('r', 6, 10, 21, dict(z=10)), ('r', 13.5, 15.8, 41)])
C['idle2'] = loop_(S, 24, 1.47, lambda p, s, l: dict(y=-1.*(1-s), sb=-4.2*s, pitch=-1.6*s, hp=-3.5*l, ra=2.4*l, sa=2.*l, la=3*l, ls=.8*s, x=.6*l))
# ---- arriving: laughs at the sky, stops laughing, puts one foot through the road
TALL = mk(G, F(14, -14, 0, 0, 8, -6), y=47.5, x=0, yaw=46, st=-6, pitch=0, sb=2, hp=2, rk=18, lk=20)
HA = dict(pitch=-10, sb=-15, hp=-26, yaw=40, y=46.5, la=-62, lr=15, ls=2, le=50, x=1)
SHIKO = mk(G, y=40, x=-16, yaw=66, st=-14, pitch=-14, sb=-16, hp=-6, sa=162, rfp=10, la=-30, lr=25, ls=0, lopen=1., le=30, rk=60)
STAMP = mk(G, y=26.5, x=-3, yaw=50, st=-6, pitch=14, sb=14, hp=-4, sa=172, ra=-30, la=-80, lr=22, ls=-2, lopen=1., lens=.65, mood=1.)
C['enter'] = move(TALL, [(4, ('+', dict(y=-.5, sb=2, hp=4))), (8, HA), (9.5, ('+', dict(sb=11, hp=12, y=-2.4, sa=-9))), (11, ('+', dict(sb=-12, hp=-13, y=2.4, sa=10))), (12.5, ('+', dict(sb=10, hp=12, y=-2.2, sa=-10))), (14, ('+', dict(sb=-11, hp=-12, y=2.2, sa=10))), (15.5, ('+', dict(sb=8, hp=9, y=-1.6, sa=-8))), (17, ('+', dict(sb=-7, hp=-8, y=1.6, sa=7))), (20, dict(pitch=6, sb=12, hp=8, y=44, x=-3)), (25, ('+', dict(sb=2, y=-.6))), (29, ('=', SHIKO)), (32, ('+', dict(y=-.8, sb=-2, x=-.6))), (33, ('=', STAMP)), (39, ('+', dict(y=-.6, sb=2))), (43, ('=', G, dict(y=34.5, sb=-9, sa=151))), (47, ('=', G))], 48, 2.4,
    steps=[('l', 19, 24, -27, dict(z=-8)), ('r', 25, 29, 25, dict(y=22, z=16, h=0, roll=0)), ('r', 32, 33, 27, dict(z=10, h=0, roll=0))])
C['taunt'] = move(G, [(4, dict(x=4, y=30, yaw=40, st=-4, pitch=14, sb=12, hp=2, hr=10, la=2, lr=27, ls=6, le=20, lopen=1., sa=150)), (8, ('+', dict(y=-.6))), (10, dict(la=26, lr=19, sa=140)), (12, dict(la=2, lr=27, sa=157)), (14, dict(la=26, lr=19, sa=140)), (16, dict(la=2, lr=27, sa=157)), (20, ('+', dict(y=-.5, hr=2))), (24, dict(x=-6, y=33, yaw=52, pitch=-10, sb=-12, hp=-26, hr=0, la=-62, lr=15, ls=2, le=50, lopen=0.)), (26, ('+', dict(sb=5, sa=-6))), (28, ('+', dict(sb=-5, sa=6))), (30, ('+', dict(sb=5, sa=-6))), (32, ('+', dict(sb=-4, sa=5))), (36, ('=', G, dict(y=31.5))), (39, ('=', G))], 40, 2.0)
def amble():
    return step_(mk(G, FIST), 104, .92, 60., lambda p, c, s, c2: dict(x=3, yaw=-14-8*c, pitch=20+2*np.cos(4*np.pi*(p-.08)), st=8+10*c, sb=16, roll=5.5*s, sr=-4*s, sa=6*np.cos(4*np.pi*(p-.2)), ra=3*c2, hp=10+2*c2, hr=-2*s, ls=1.5*c), y=-3., lift=1.05, heel=13)
C['walk'] = amble()
C['walk2'] = step_(S, 100, 1.02, 60., lambda p, c, s, c2: dict(x=0, yaw=-10-7*c, pitch=-4+2*c2, st=8*c, roll=5*s, sr=-4*s, sa=4*np.cos(4*np.pi*(p-.2)), ra=6*c, la=16*c, hp=8+2*c2, sb=2*c2), y=-6.6, lift=.95, heel=8)
# ---- being hurt
FLUNG = mk(G, dict(rfp=30), y=38, x=-13, yaw=44, st=10, pitch=-18, sb=-20, hp=-22, hr=8, ra=112, rr=27, rs=2, sa=126, la=30, lr=27, ls=2, le=14, lopen=1., mood=1.)
C['hurt'] = move(mk(FLUNG, x=-9, y=37, pitch=-12, sb=-16, hp=-24, sa=140), [(2, ('=', FLUNG)), (6, ('+', dict(y=-1.2, sb=-3, sa=6))), (9.5, dict(x=-4, y=28, pitch=14, sb=16, hp=6, hr=0, rfp=0, yaw=54, st=-6, ra=0, rr=18, sa=170, la=-50, lr=22)), (11, ('+', dict(y=-.6))), (14.5, ('=', G, dict(y=35, sb=-9, sa=152))), (17, ('=', G))], 18, .5, steps=[('l', 0, 2, -33, dict(h=2)), ('l', 9, 14, -27)])
C['stun'] = move(mk(G, y=30, x=-9, pitch=20, sb=24, hp=28, sa=172, la=-52, lr=14, ls=4, le=50, mood=1.), [(2, dict(x=-12, y=28, sb=30, hp=36)), (6, ('+', dict(y=-.8, sb=2))), (10, dict(x=-7, y=31, pitch=8, sb=8, hp=4)), (13, ('=', G, dict(y=34.6, sb=-9))), (15, ('=', G))], 16, .4, steps=[('l', 0, 2, -31, dict(h=1)), ('l', 9, 13, -27)])
OPEN = mk(G, F(24, -30, 0, -20, 10, -8), y=27, x=-7, yaw=38, st=8, pitch=24, sb=32, hp=38, ra=-78, rr=27, rs=6, sa=-24, ss=16, la=-86, lr=25, ls=2, le=10, lopen=1.)
C['openin'] = move(mk(FLUNG, x=-8, ra=96, sa=112, la=60), [(1.5, ('=', FLUNG, dict(x=-15, y=39, ra=128, sa=142, la=70, sb=-28))), (6, ('+', dict(y=-1.2, sb=-3, sa=8, ra=4))), (9, dict(x=-10, y=33, pitch=6, sb=10, hp=10, ra=20, sa=60, la=-40, rfp=0)), (11, ('=', OPEN, dict(y=25.5, sb=36))), (15, ('=', OPEN))], 16, .45, steps=[('l', 0, 2, -30, dict(h=2)), ('r', 6, 9.5, 24)])
C['open'] = loop_(OPEN, 20, 1.10, lambda p, s, l: dict(y=-1.4*(1-s), sb=-5.5*s, pitch=-1.5*s, hp=-4*l, la=3*l, ra=1.5*l, x=.6*l))
DOOR = mk(G, F(27, -27, 0, -16, 10, -8), y=29, x=-3, yaw=44, st=-10, pitch=12, sb=12, ra=-22, rr=22, rs=2, sa=92, ss=-4, la=4, lr=21, ls=6, le=30, lopen=1., hp=4, hy=10)       # the door is shut
C['guard'] = move(G, [(2, ('=', DOOR, dict(sa=96, y=27.5, x=-2))), (4, ('=', DOOR)), (6, ('=', DOOR))], 7, .18)
C['block'] = move(mk(DOOR, x=-11, y=28, pitch=-2, sb=2, sa=108, rr=17, lr=16, mood=1.), [(1.5, dict(x=-14, y=26.5, pitch=-6, sb=-2, sa=112, rfp=14)), (5, ('+', dict(y=-.8))), (7.5, dict(x=-2, pitch=16, sb=14, sa=88, rr=24, lr=23, y=28, rfp=0)), (10, ('=', DOOR))], 11, .30, steps=[('l', 0, 2, -31, dict(h=1)), ('l', 6, 9, -27)])
# ---- the leap back, the silence, the roar: he is not playing now
ROAR = mk(G, F(29, -25, 0, 0, 12, -8), y=36, x=0, yaw=74, st=-14, pitch=-12, sb=-18, hp=-26, ra=164, rr=28, rs=2, sa=150, ss=10, la=24, lr=28, ls=2, le=10, lopen=1., mood=1., lens=.62)
C['shift'] = move(mk(FLUNG, x=-6), [(2, ('=', FLUNG, dict(x=-10, y=40))), (4, dict(y=36, pitch=0, sb=4, ra=30, sa=60)), (6, ('=', DOWN, dict(two=0., la=-190, lr=26, ls=-4, y=21, x=4, hp=10, sb=26))), (12, ('+', dict(y=-.8, sb=2))), (16, dict(hp=30, sb=32, la=-100, lr=22)), (22, ('+', dict(y=.8, sb=-4, hp=2))), (25, dict(y=24, pitch=30, sb=14, hp=-10, x=0, ra=-60)), (25, 'flip'), (28, ('=', ROAR, dict(sa=152, ss=40, y=34))), (30, ('=', ROAR)), (35, ('+', dict(sb=-3, y=.6, hp=-3))), (38, ('=', S, dict(y=26, sb=18))), (43, ('=', S))], 44, 1.5,
    steps=[('r', 3, 6, 42, dict(h=5)), ('l', 2, 5, -25, dict(h=6)), ('r', 23, 27, 29, dict(z=12))], bury=[(5, 25)])
# ---- beaten: plants the door in the road, goes down on one knee behind it, and laughs after all
KNEEL = mk(G, F(20, -16, 0, -84, 10, -6), y=21, x=-3, yaw=34, st=-4, pitch=8, sb=20, two=1., ra=-10, rr=22, rs=-2, sa=-86, ss=4, hp=24, hy=12, re=34, le=34, rk=26, lk=16)
POST = (23., -7.)
C['fall'] = move(mk(FLUNG, x=-7, y=38), [(2, ('=', FLUNG, dict(x=-14, y=39, ra=90, sa=130))), (7, ('+', dict(sb=-4, y=-1, sa=8))), (12, dict(x=-6, y=36, pitch=16, sb=22, hp=28, ra=0, sa=20, la=-70, lr=22, rfp=0)), (17, dict(x=0, y=37, yaw=30, st=0, pitch=6, sb=6, ra=30, rr=22, sa=-60, two=1., hp=6)), (19, ('=', KNEEL, dict(y=33, sa=-88, sb=14, lfp=-30))), (22, ('+', dict(y=-1, sb=4))), (27, ('=', KNEEL, dict(y=20))), (34, ('=', KNEEL, dict(sb=26, hp=36))), (38, dict(sb=8, hp=-12, pitch=2)), (40, ('+', dict(sb=5, y=-.5))), (42, ('+', dict(sb=-5, y=.5))), (44, ('+', dict(sb=5, y=-.5))), (46, ('+', dict(sb=-4, y=.5))), (52, ('=', KNEEL))], 54, 2.22,
    steps=[('l', 0, 3, -32, dict(h=2)), ('r', 9, 13, 20), ('l', 14, 18, -16, dict(z=-6))], pins=[(19, 54, POST)], bury=[(17, 54)])
C['fall']['hold'] = True
def rest():
    c = loop_(KNEEL, 26, 2.55, lambda p, s, l: dict(y=-.4*(1-s), sb=-3.4*s, hp=-3*l, pitch=-.6*s)); 
    for i, d in enumerate(c['poses']): p = i/26; s = np.sin(2*np.pi*(p-.10*np.sin(2*np.pi*p))); l = np.sin(2*np.pi*p-.9); d.update(KNEEL); d['y'] -= .4*(1-s); d['sb'] -= 3.4*s; d['hp'] -= 3*l
    pin(c['poses'], 0, 26, POST); return c
C['down'] = rest(); [C['fall']['poses'].__setitem__(i, dict(C['down']['poses'][0])) for i in (53,)]
# ---- a tree falls the way a tree falls: nothing, nothing, all at once
C['die1'] = move(mk(FLUNG, x=-6), [(1.5, ('=', FLUNG, dict(x=-10, y=40, sb=-20))), (4, dict(y=46, x=-12, pitch=-6, sb=-10, hp=-20, ra=-40, sa=-66, la=-30, rfp=0)), (11, ('+', dict(pitch=-7, sb=-3, y=.6, x=-2))), (14, dict(y=36, x=-20, pitch=-36, sb=-10, ra=40, sa=70, la=50, hp=-40, rfp=26, lfp=10)), (17, dict(y=11, x=-29, pitch=-80, sb=-8, hp=-82, ra=110, rr=27, rs=8, sa=120, la=124, lr=27, rfp=60, lfp=50)), (18.5, dict(y=13, pitch=-76, sb=2)), (20, dict(y=10, pitch=-85, sb=2, hp=-88, ra=188, rr=27, sa=184, la=-6, lr=24, rfp=56, lfp=48)), (24, ('+', dict(y=-.4)))], 32, 1.0,
    steps=[('l', 0, 2, -20, dict(h=1)), ('r', 1, 4, 6), ('r', 13, 17, 15, dict(y=10, h=0, roll=0)), ('r', 17, 20, 15, dict(y=2, h=0, roll=0)), ('l', 13, 18, 4, dict(y=4, h=0, roll=0)), ('l', 18, 20, 5, dict(y=1, h=0, roll=0))])
C['die2'] = move(mk(OPEN, y=34, sb=20), [(3, ('=', OPEN, dict(sb=36))), (9, dict(y=36, x=0, pitch=6, sb=6, hp=-4, ra=20, sa=-50, two=1., yaw=34, st=-4)), (12, ('=', KNEEL, dict(y=34, sa=-88, sb=10, hp=0, lfp=-30))), (17, ('+', dict(y=-1, sb=3))), (22, ('=', KNEEL, dict(y=16, x=-6, sb=16, hp=10, rfp=-84))), (28, ('+', dict(sb=3))), (33, dict(sb=34, hp=54, y=15, pitch=14)), (36, ('+', dict(sb=3, hp=3)))], 42, 1.53, steps=[('l', 5, 10, -18), ('r', 17, 22, -6, dict(h=1))], pins=[(12, 42, POST)], bury=[(10, 42)])
C['die1']['hold'] = C['die2']['hold'] = True
done(C); ALL = {'gonroku': C}
