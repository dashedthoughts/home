"""Gonroku the bamboo splitter. Huge, laughing, a blade like a door on his shoulder. Everything he does starts by lifting something heavy and enjoying it."""
from clips_ren import *
import clips_foes
LOOK = clips_foes.LOOKS['gonroku']; LOOKS = {'gonroku': LOOK}; C = {}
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
def tip(d):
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
    for d in P: d['drawn'] = 1. if d['drawn'] > .5 else 0.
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
def step_(A, n, dur, vel, fn, **g):
    P, st = gait(n, WALK, **dict(dict(stance=.60, lift=0.), **g)); keep = {k: v for k, v in dict(REST, **A).items() if k not in ('y', 'z') and not k.startswith(('rf', 'lf')) and k not in ('rk', 'lk')}
    def up(p, d):
        q = dict(keep, x=0.)
        for k, v in fn(p, np.cos(2*np.pi*p), np.sin(2*np.pi*p), np.cos(4*np.pi*(p-.1))).items(): q[k] = q.get(k, 0.)+v
        return q
    P = add(P, up); clear(P); return clip(P, loop=True, stride=st, dur=dur, vel=vel)
def done(C, **fix):
    for c in C.values():
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d.update(fix)
    return C
# ---- who he is: a mountain with a door on his shoulder
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
FIST = dict(la=-96., lr=17., ls=-8., le=60., lopen=0.)          # left fist on the hip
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
UM = mk(G, y=34, x=4, yaw=30, st=8, pitch=14, sb=0, two=1., ra=-20, rr=28, rs=2, sa=350, ss=30, hp=-6, hy=8, lens=.7, lfp=-46, mood=1.)
UE = mk(G, y=44, x=8, yaw=4, st=26, pitch=-16, sb=-26, two=1., ra=78, rr=28, rs=2, sa=472, ss=10, hp=-20, hy=8, lens=.6, lfp=-52)
# ---- the mill: right round behind him, flat across the field, and back
FW = mk(G, y=27, x=-13, yaw=92, st=-34, pitch=14, sb=10, ra=172, rr=27, rs=2, sa=176, ss=-14, re=30, la=-10, lr=22, ls=6, lopen=1., le=30, hp=0, hy=6)
FH = mk(G, BACK, y=27, x=8, yaw=0, st=14, pitch=30, sb=18, ra=-6, rr=28.4, rs=8, sa=180, ss=150, hp=0, hy=8, lens=.75, lfp=-60, mood=1.)
L1 = mk(G, BACK, F(41, -27, 0, -62, 10, -8), y=24, x=9, yaw=-30, st=40, pitch=30, sb=22, ra=-14, rr=24, rs=-14, sa=180, ss=236, la=176, lr=26, ls=0, hp=-4, hy=8, rk=30, lens=.6)
BW = mk(G, dict(lfp=-40), y=30, x=2, yaw=-40, st=-10, pitch=4, sb=-8, two=1., ra=118, rr=15, rs=-8, sa=176, ss=240, re=30, le=40, hp=2, hy=8, rk=34, lk=30)
BH = mk(G, dict(lfp=-50), y=27, x=8, yaw=24, st=6, pitch=24, sb=8, ra=4, rr=28.4, rs=4, sa=190, ss=170, la=170, lr=27, ls=0, lopen=1., le=10, hp=-4, hy=8, lens=.75, mood=1.)
L2 = mk(G, F(42, -27, 0, -50, 10, -8), y=27, x=6, yaw=46, st=20, pitch=0, sb=-20, ra=28, rr=28.4, rs=8, sa=230, ss=160, la=176, lr=27, ls=0, lopen=1., le=10, hp=-12, hy=10, rk=30, lens=.65)
L2b = mk(L2, sa=50, ss=20)
AIR = mk(G, dict(rfp=-30, lfp=-50), y=56, x=0, yaw=44, st=-20, pitch=-14, sb=-26, two=1., ra=112, rr=24, rs=-2, sa=214, ss=4, re=50, le=44, hp=10, hy=8, rk=40, lk=40, lens=.55)
DOWN = mk(G, dict(lfp=-64), y=20, x=10, yaw=16, st=8, pitch=44, sb=22, two=1., ra=-50, rr=27.5, rs=0, sa=-26, ss=8, hp=-4, hy=8, rk=40, lk=10, lens=.7)
DROP = mk(DOWN, y=32, x=6, pitch=30, sb=10, ra=8, rr=28.4, sa=4, ss=14, lens=.75, mood=1.)
# ---- the ram: the gate itself comes through you
RW = mk(G, y=25, x=-15, yaw=82, st=-20, pitch=20, sb=14, ra=-120, rr=22, rs=2, sa=2, ss=4, re=60, la=-6, lr=24, ls=2, lopen=1., le=40, hp=0, hy=6, rk=20, lk=44)
RH = mk(G, y=26, x=14, yaw=-4, st=26, pitch=44, sb=8, ra=0, rr=28.4, rs=4, sa=0, ss=14, la=178, lr=26, ls=-4, lopen=1., le=10, hp=-8, hy=6, lens=.8, lfp=-70, mood=1.)
A5 = (.55, .12, .5)
C['idle'] = loop_(G, 26, 1.73, lambda p, s, l: dict(y=-.7*(1-s), sb=-2.6*s, pitch=-.8*s, hp=-2.*l, ra=1.6*l, sa=2.4*l, lr=.5*s, x=.5*l))
C['cut'] = blow(G, [(3, dict(y=30, x=-8, sb=0, pitch=0, sa=162)), (7, ('=', CW)), (12, ('+', dict(x=-1, sb=-4, sa=6, y=-.8))), (14, ('=', CR)), (15, ('=', CH, dict(y=32, x=6, ra=30, sa=34))), (16, ('=', CH)), (17, ('=', CE, dict(y=25, ra=-40, sa=-24))), (18, ('=', CE)), (28, ('+', dict(y=-.8, sb=2, la=-8))),
    (30, dict(y=26, x=9, pitch=30, sb=8, ra=-40, rr=24, sa=10, la=-60, lr=22, ls=-4)), (33, dict(y=33, x=-2, yaw=40, st=0, pitch=0, sb=-8, ra=20, rr=20, sa=120, lens=.5, lfp=-20)), (36, ('=', G, dict(y=31, sa=162))), (40, ('=', G))], (16, 5, 20), A5, steps=[('r', 2, 7, 27, dict(y=17, h=0, roll=0)), ('r', 13, 15, 42, dict(h=0, roll=0)), ('r', 30, 35, 27)], bury=[(16, 31)])
C['cut2'] = blow(G, [(3, dict(y=30, yaw=74, ra=60, rr=20, sa=170)), (6, ('=', UW)), (11, ('+', dict(y=-1.2, st=-4, x=-1))), (12, ('+', dict(x=3))), (13, ('=', UM, dict(ra=-70, sa=290, ss=60, y=29))), (14, ('=', UM)), (15, ('=', UE, dict(y=40, ra=40, sa=420, sb=-14))), (16.5, ('=', UE)), (25, ('+', dict(sb=-3, sa=5, y=-.8))),
    (29, dict(y=38, x=0, two=0., ra=40, rr=22, sa=500, sb=-8, pitch=-4, yaw=36, st=0, la=-60, lr=20, lens=.5, lfp=-14)), (32, ('=', G, dict(y=30.5, sa=520))), (37, ('=', G, dict(sa=516)))], (14, 5, 19), A5, steps=[('r', 11, 13, 34), ('r', 27, 31.5, 27)], bury=[(12, 14)])
C['flurry'] = blow(G, [(4, ('=', FW)), (11, ('+', dict(y=-1.2, st=-5, x=-1, ss=-4))), (13, ('=', FH, dict(yaw=40, st=0, x=0, ss=80, ra=-100, rr=10, rs=26, y=28))), (14, ('=', FH)), (15, ('=', FH, dict(ss=190, yaw=-14, st=26, rs=-2))), (16, ('=', L1)), (26, ('+', dict(y=-.8, sb=2, la=-6)))], (14, 5, 8), A5, steps=[('r', 11, 13.6, 41)])
C['flurry2'] = blow(L1, [(3, ('=', BW)), (10, ('+', dict(y=-1.5, sb=-3, yaw=-4, ss=6))), (12, ('=', BH, dict(yaw=0, ra=40, rr=24, ss=215, y=29, x=4))), (13, ('=', BH)), (14, ('=', L2, dict(sb=-10))), (15, ('=', L2)), (25, ('+', dict(y=-.8, sb=-3, sa=3)))], (13, 5, 8), A5, steps=[('r', 0, 3.5, 34), ('r', 11, 13, 42)])
C['flurry3'] = blow(L2b, [(3, dict(y=23, x=-2, pitch=20, sb=14, two=1., ra=30, rr=20, sa=120, lfp=0, lens=.5, hp=-6, yaw=50)), (6.5, ('=', AIR, dict(y=50))), (9, ('=', AIR)), (12, ('+', dict(y=.8, sb=-4, sa=8))), (14, ('=', DROP, dict(y=44, sa=74, ra=70, pitch=8, sb=-6))), (15, ('=', DROP)), (16, ('=', DOWN, dict(y=22, ra=-34))), (17, ('=', DOWN)), (28, ('+', dict(y=-.6, sb=2))),
    (31, dict(y=22, x=4, pitch=24, sb=6, ra=-44, rr=22, sa=0)), (34, dict(y=33, x=-3, yaw=44, st=0, pitch=0, sb=-8, two=0., ra=20, rr=20, sa=120, lens=.5, lfp=-10)), (37, ('=', G, dict(y=31, sa=162))), (40, ('=', G))], (15, 6, 20), A5, steps=[('r', 3.5, 8, 22, dict(y=28, h=0)), ('l', 4, 9, -18, dict(y=20, h=0)), ('r', 12, 15, 42, dict(h=0, roll=0)), ('l', 12, 15, -25, dict(h=0, roll=0)), ('r', 31, 36, 27), ('l', 33, 37, -27)], bury=[(15, 32)])
C['lunge'] = blow(G, [(3, dict(ra=40, rr=20, sa=90, y=31)), (6, ('=', RW)), (14, ('+', dict(x=-1.5, y=-1.4, st=-4))), (16.5, dict(x=-6, pitch=30, yaw=50, st=-10, ra=-100, rr=18)), (18, ('=', RH)), (19, ('+', dict(x=3, y=-2, pitch=2))), (30, ('+', dict(x=1, y=-.8, sb=2, la=5))), (34, dict(y=30, x=5, pitch=18, sb=4, ra=-10, rr=20, sa=60, la=-60, lr=22, yaw=30, st=0, lens=.5, lfp=-30)), (39, ('=', G, dict(y=31, sa=162))), (44, ('=', G))],
    (18, 7, 20), A5, steps=[('r', 15, 18, 44, dict(h=3)), ('l', 17, 19, -25, dict(h=0)), ('r', 32, 38, 27), ('l', 36, 40, -27)])
for k in C.values(): pass
done(C); ALL = {'gonroku': C}
