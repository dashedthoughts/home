"""Hyoe, keeper of the lanterns, once captain of the guard. A gate in armour: he stands, he stands, and then the gate falls on you."""
from clips_ren import *
from cam import project
import clips_foes
LOOK = dict(clips_foes.LOOKS['hyoe'], tails=17., hakw=1.18); LOOKS = {'hyoe': LOOK}; C = {}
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
# ---- who he is: a gate. The club stands in the road, he stands behind it, and nobody passes
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
G = mk(GUARD, N, F(23, -25, 0, 0, 14, -10), y=32, x=-10, yaw=60, st=-10, pitch=3, sb=3, sr=0, ra=-5.5, rr=28.2, rs=0, re=30, sa=-81, ss=0, la=-74, lr=17, ls=-9, le=70, lopen=0., hp=6, hy=16, rk=44, lk=46)
S = mk(G, F(24, -26, 0, -50, 14, -8), y=26, x=0, yaw=50, st=-8, pitch=48, sb=14, ra=150, rr=25, rs=0, re=30, sa=128, ss=6, la=-78, lr=28, ls=4, le=20, hp=-14, hy=8, rk=40, lk=30)
POST = tuple(float(v) for v in tip(G)[:2])
# ---- overhead: drags the weight back, up, stands as tall as a gate, and the gate comes down
HEFT = mk(G, y=26, x=-8, yaw=84, st=-24, pitch=28, sb=16, two=1., ra=-104, rr=24, rs=0, sa=-150, re=30, hp=0, hy=10)
PILLAR = mk(G, dict(lfp=-46), y=46, x=-9, yaw=44, st=-10, pitch=-12, sb=-18, two=1., ra=104, rr=25, rs=-2, sa=-226, ss=0, re=40, le=40, hp=8, hy=8, rk=24, lk=24, lens=.4)
CRH = mk(G, dict(lfp=-58), y=28, x=3, yaw=20, st=0, pitch=30, sb=16, two=1., ra=-4, rr=28.4, rs=0, sa=-366, ss=12, hp=0, hy=6, lens=.78, mood=1., re=20, le=20)
CRASH = mk(CRH, dict(lfp=-66), y=21, x=9, yaw=12, st=4, pitch=42, sb=24, ra=-34, rr=28, sa=-386, ss=8, hp=2, rk=46, lk=20, lens=.7)
# ---- cut: a log on ropes, swung level by the whole back; and its windmill answer
LW = mk(G, y=25, x=-14, yaw=100, st=-40, pitch=16, sb=14, two=1., ra=172, rr=25, rs=2, sa=-188, ss=-12, re=40, le=40, hp=0, hy=6)      # laid level behind him: a log drawn back on its ropes
LH = mk(G, dict(lfp=-60), y=25, x=4, yaw=4, st=10, pitch=32, sb=16, two=1., ra=-8, rr=28.4, rs=2, sa=-184, ss=152, hp=4, hy=6, lens=.75, mood=1.)
LE = mk(LH, y=22, x=9, yaw=-26, st=36, pitch=34, sb=22, ra=-18, rr=24, rs=-12, sa=-190, ss=230, hp=0, lens=.6)
MW = mk(G, dict(lfp=-20), y=27, x=-4, yaw=78, st=-26, pitch=38, sb=18, ra=-128, rr=27, rs=4, sa=-166, ss=-8, la=-24, lr=27, ls=4, le=14, lopen=1., hp=-10, hy=8, re=16)
MH = mk(G, dict(lfp=-64), y=27, x=5, yaw=-2, st=20, pitch=40, sb=10, ra=6, rr=28.4, rs=4, sa=-362, ss=12, la=-190, lr=27, ls=-4, le=8, lopen=1., hp=-4, hy=6, lens=.8, mood=1., re=12)
ME = mk(MH, y=21, x=7, yaw=-12, st=28, pitch=46, sb=18, ra=-40, sa=-390, la=-206, hp=0, lens=.65)
# ---- bash: no club in it at all. The shoulder is the ram
RW = mk(G, y=23, x=-15, yaw=78, st=-6, pitch=14, sb=14, roll=8, ra=-140, rr=24, rs=2, sa=-172, ss=-6, la=-30, lr=13, ls=6, le=60, hp=4, hy=8, re=20)
RH = mk(G, dict(lfp=-74), y=23.5, x=15, yaw=46, st=0, pitch=58, sb=10, roll=-14, sr=0, ra=-172, rr=28, rs=0, sa=-184, ss=0, la=-4, lr=20, ls=6, le=70, lopen=0., hp=6, hr=-6, hy=6, lens=.8, mood=1., re=10, rk=20, lk=10)
# ---- sweep: the whole weight kneels, and the road is mown
SW = mk(G, dict(lfp=-60), y=22, x=-9, yaw=98, st=-32, pitch=24, sb=18, two=1., ra=-150, rr=24, rs=0, sa=-176, ss=-14, hp=-2, hy=8, rk=46, lk=30)
SH = mk(G, dict(lfp=-78), y=20, x=3, yaw=18, st=10, pitch=28, sb=22, two=1., ra=-38, rr=28.4, rs=6, sa=-194, ss=146, hp=2, hy=6, rk=46, lk=14, lens=.78, mood=1.)
SE = mk(SH, y=19, x=6, yaw=-24, st=34, pitch=30, sb=24, ra=-34, rr=25, rs=-14, ss=226, hp=-2, lens=.6)
A5 = (.55, .12, .5)
C['idle'] = loop_(G, 26, 1.73, lambda p, s, l: dict(y=-.5*(1-s), sb=-2.*s, hp=-1.8*l, lr=.4*s, sr=.6*l)); pin(C['idle']['poses'], 0, 26, POST)
C['overhead'] = blow(G, [(4, ('=', HEFT)), (7, dict(y=36, ra=-190, sa=-205, pitch=8, sb=4, yaw=66)), (10, ('=', PILLAR)), (16, ('+', dict(sb=-4, sa=6, y=-1.2, x=-.8))), (18, dict(x=0, y=41, pitch=6, sb=-8, sa=-248, lens=.5)), (19, ('=', CRH, dict(y=38, x=4, pitch=14, sb=2, ra=60, sa=-296))), (20, ('=', CRH)), (21, ('=', CRASH, dict(y=24))), (22, ('=', CRASH)), (33, ('+', dict(y=-.8, sb=3))),
    (37, dict(y=27, x=0, pitch=20, sb=10, ra=-20, rr=27, sa=-405, two=.4, lens=.5, lfp=-20)), (41, ('=', G, dict(y=31, sa=-442, sb=6))), (44, ('=', G, dict(sa=-441)))], (20, 5, 20), A5, steps=[('r', 6, 10, 10), ('r', 17, 20, 40, dict(h=6)), ('r', 34, 39, 23)], bury=[(20, 36)])
C['cut'] = blow(G, [(3, ('=', HEFT, dict(y=28))), (6, ('=', LW)), (12, ('+', dict(y=-1.4, st=-6, x=-1.5, ss=-6))), (14, dict(x=-5, yaw=70, st=-24, y=26, pitch=16)), (15, ('=', LH, dict(x=1, yaw=40, st=0, ra=-20, rr=12, rs=26, ss=78))), (16, ('=', LH)), (17, ('=', LH, dict(ss=192, yaw=-10, st=24, rs=-4, x=8))), (18, ('=', LE)), (29, ('+', dict(y=-.8, sb=2))), (30, 'flip'),
    (34, dict(y=28, x=0, yaw=30, st=8, pitch=12, sb=10, ra=-14, sa=-40, ss=-20, two=.3, lens=.5, lfp=-16)), (37, ('=', G, dict(y=31, sa=-82, sb=6))), (40, ('=', G))], (16, 5, 20), A5, steps=[('r', 13, 15.7, 41, dict(h=4)), ('r', 30, 35, 23)])
C['cut2'] = blow(G, [(5, ('=', MW)), (11, ('+', dict(y=-1.2, sb=3, x=-1, sa=-5))), (13, dict(x=0, y=32, pitch=14, sb=0, ra=-190, sa=-215, yaw=50, st=-10)), (14, ('=', MH, dict(y=36, x=6, pitch=18, sb=0, ra=90, sa=-280))), (15, ('=', MH)), (16, ('=', ME, dict(y=24, ra=-26))), (17, ('=', ME)), (28, ('+', dict(y=-.8, sb=3, la=6))),
    (33, dict(y=28, x=0, yaw=36, st=0, pitch=14, sb=8, ra=-14, rr=27, sa=-416, la=-74, lr=22, lens=.5, lfp=-16)), (36, ('=', G, dict(y=31, sa=-442, sb=6))), (39, ('=', G, dict(sa=-441)))], (15, 5, 20), A5, steps=[('r', 12, 15, 43, dict(h=7)), ('r', 30, 35, 23)], bury=[(15, 32)])
C['bash'] = blow(G, [(5, ('=', RW)), (12, ('+', dict(y=-1.6, sb=4, x=-1.5, roll=4))), (14, dict(x=-4, roll=-6, y=24, pitch=26, yaw=60)), (15, ('=', RH, dict(x=6, y=27, pitch=44))), (16, ('=', RH)), (18, ('+', dict(x=4, y=-2, pitch=3))), (29, ('+', dict(y=-.8, sb=2, x=.5))), (34, dict(x=0, y=29, roll=-4, sr=0, pitch=8, sb=8, ra=-60, rr=24, sa=-120, la=-60, lens=.5, lfp=-16)), (38, ('=', G, dict(y=31, sb=6, sa=-84))), (41, ('=', G))], (16, 6, 20), (.55, .12, .5), steps=[('r', 13, 16, 42, dict(h=5)), ('l', 15, 18, -20, dict(h=1)), ('r', 30, 35, 23), ('l', 34, 38, -25)])
C['sweep'] = blow(G, [(4, ('=', HEFT)), (7, ('=', SW)), (14, ('+', dict(y=-1.2, st=-5, sb=3, x=-1, ss=-4))), (17, ('=', SH, dict(yaw=60, st=-10, x=-2, y=21, ra=-100, rr=22, rs=16, ss=74))), (18, ('=', SH)), (19, ('=', SH, dict(ss=186, yaw=-6, st=24, rs=-4))), (20.5, ('=', SE)), (32, ('+', dict(y=-.7, sb=3))), (33, 'flip'), (37, dict(y=27, x=0, yaw=34, st=0, pitch=14, sb=10, ra=-12, rr=27, rs=0, sa=-60, ss=-14, two=.3, lens=.5, lfp=-16)), (41, ('=', G, dict(y=31, sb=6, sa=-82))), (44, ('=', G))],
    (18, 7, 20), A5, steps=[('r', 15, 17.7, 35, dict(h=3)), ('r', 34, 39, 23)])
# ---- second half. The bull: one foot over your head, the road shakes, then the club
LEG = mk(S, dict(rfp=16, lfp=0), y=43, x=-15, yaw=64, st=-8, pitch=-8, sb=-10, two=1., ra=112, rr=22, rs=-2, sa=146, ss=0, re=44, le=40, hp=0, hy=8, rk=60, lk=30, lens=.6)
QUAKE = mk(LEG, dict(rfp=0, lfp=-20), y=24, x=0, yaw=52, pitch=14, sb=10, ra=118, sa=204, hp=-8, rk=46, lk=46, mood=1.)
def sx(P, d=360.): return mk(P, sa=P['sa']+d)
C['atk_b'] = blow(S, [(3, dict(y=24, x=-3, sb=18, sa=134)), (8, ('=', LEG)), (13, ('+', dict(y=1., sb=-4, x=-.8, sa=6))), (14.5, ('=', QUAKE)), (18, ('+', dict(y=-1, sb=2, sa=4))), (21, dict(y=32, x=2, pitch=-4, sb=-14, ra=108, sa=214)), (23, ('=', sx(CRH), dict(y=36, x=4, ra=64, sa=70, pitch=12, sb=0))), (24, ('=', sx(CRH))), (25, ('=', sx(CRASH), dict(y=22))), (26, ('=', sx(CRASH), dict(y=18.5, sb=28))), (38, ('+', dict(y=-.8, sb=3))), (42, dict(y=24, x=4, two=0., ra=-10, rr=27, sa=20, la=-70, lr=24, pitch=42, sb=18, lens=.5)), (45, ('=', S, dict(y=24, sa=120))), (48, ('=', S))],
    (24, 6, 19), (.85, .14, .95), steps=[('r', 3, 8, 26, dict(y=40, z=22, h=0, roll=0)), ('r', 13, 14.5, 26, dict(z=14, h=0, roll=0)), ('r', 21, 24, 40, dict(h=3)), ('r', 39, 44, 24)], bury=[(24, 41)])
UP = mk(S, dict(lfp=0), y=44, x=-6, yaw=92, st=-26, pitch=-6, sb=-8, two=1., ra=140, rr=22, rs=2, sa=140, ss=-10, hp=0, hy=8, re=44, le=40, rk=30, lk=34)
C['atk_c'] = blow(S, [(2, dict(y=24)), (6, ('=', UP)), (9, ('+', dict(y=1, sb=-3, sa=4))), (11, ('=', SW, dict(sa=184, y=17.5, x=-10, sb=24, st=-36, lfp=-82))), (17, ('+', dict(y=-1., sb=3, st=-4, x=-1))), (19, ('=', SH, dict(yaw=60, st=-10, x=-2, y=17, ra=-100, rr=22, rs=16, sa=172, ss=74))), (20, ('=', SH, dict(sa=166, y=16.5, pitch=34))), (21, ('=', SH, dict(sa=168, ss=190, yaw=-6, st=24, rs=-4, y=16.5, pitch=36))), (22.5, ('=', SE, dict(sa=170, y=16, pitch=38))), (32, ('+', dict(y=-.6, sb=3))), (33, 'flip'),
    (37, dict(y=24, x=2, yaw=40, st=0, pitch=36, sb=14, two=0., ra=16, rr=26, rs=0, sa=402, ss=10, la=-74, lr=26, lens=.5, lfp=-40)), (42, ('=', S, dict(y=24, sa=480))), (45, ('=', S, dict(sa=488)))], (20, 7, 19), (.7, .16, .85), steps=[('r', 3, 7, 12), ('r', 9.5, 11, 24), ('l', 9.5, 11, -28, dict(h=2)), ('r', 17, 19.7, 36, dict(h=2)), ('r', 34, 40, 24), ('l', 38, 42, -26)])
C['idle2'] = loop_(S, 26, 1.87, lambda p, s, l: dict(y=-1.*(1-s), sb=-3.8*s, pitch=-1.2*s, hp=-3*l, ra=1.8*l, sa=3.4*l, x=.7*l))
# ---- the pass, at night: he has stood here for ten years
POSTED = mk(G, F(12, -10, 0, 0, 12, -10), y=48, x=6, yaw=54, st=-6, pitch=0, sb=6, ra=-24, rr=20, sa=-88, hp=32, la=-86, lr=22, ls=-4, le=24, rk=18, lk=18)
LIFT = mk(G, y=43, x=-6, yaw=62, st=-14, pitch=-8, sb=-10, ra=48, rr=27, sa=-80, hp=0, la=-78, lr=18, lens=.55)
C['enter'] = move(POSTED, [(6, ('+', dict(sb=1.5, y=-.4))), (13, ('=', POSTED)), (17, dict(hp=0, sb=2)), (23, ('+', dict(sb=-1.5, hp=-2))), (28, ('=', LIFT)), (31, ('+', dict(y=.8, sb=-3, ra=3))), (32, ('=', G, dict(y=26, sb=16, pitch=10, hp=-4, x=-4, ra=-6, mood=1., lens=.65))), (39, ('+', dict(y=-.6, sb=2))), (45, ('=', G, dict(y=34, sb=0))), (49, ('=', G))], 50, 2.5,
    steps=[('l', 23, 27, -25), ('r', 28, 31, 24, dict(y=14, z=14, h=0, roll=0)), ('r', 31, 32, 23, dict(z=14, h=0, roll=0))], pins=[(0, 24, (30., 1.)), (32, 50, POST)], bury=[(31, 50)])
HALT = mk(G, y=30, x=1, yaw=26, st=12, pitch=14, sb=8, la=6, lr=28.4, ls=0, le=14, lopen=1., hp=0, hy=8, lens=.7)
C['taunt'] = move(G, [(4, dict(y=31, x=-9, yaw=74, st=-16, la=-40, lr=12, ls=4, lopen=1.)), (6, ('=', HALT)), (18, ('+', dict(y=-.8, sb=2))), (23, ('=', G, dict(y=36, sb=-4, pitch=-2, ra=18, sa=-82))), (24.5, ('+', dict(y=.6))), (25.5, ('=', G, dict(y=30, sb=8))), (30, ('=', G, dict(y=36, sb=-4, pitch=-2, ra=18, sa=-82))), (31.5, ('+', dict(y=.6))), (32.5, ('=', G, dict(y=28.5, sb=12, hp=0, mood=1.))), (36, ('+', dict(y=-.4))), (40, ('=', G))], 42, 2.05, pins=[(0, 19, POST)], bury=[(0, 42)])
HAUL = mk(G, ra=-116, rr=27, rs=4, sa=-150, ss=-6, la=-58, lr=20, ls=-6, le=56, re=12)
C['walk'] = step_(HAUL, 84, 1.05, 60., lambda p, c, s, c2: dict(x=5, yaw=-18-8*c, pitch=19+3*np.cos(4*np.pi*(p-.08)), st=6+9*c, sb=14+2*c2, roll=7*s, sr=-6*s, ra=5*c, sa=3*np.cos(4*np.pi*(p-.2)), la=12*c, hp=2*c2, hr=-2*s), y=-3.2, stance=.66, lift=.85, heel=7, push=-32)
C['walk2'] = step_(S, 88, 1.14, 60., lambda p, c, s, c2: dict(yaw=-6-8*c, pitch=-16+3*np.cos(4*np.pi*(p-.08)), st=9*c, roll=7*s, sr=-5*s, ra=4*s, sa=6*np.cos(4*np.pi*(p-.2)), la=-4+16*c, lr=-4, hp=8+3*c2, hr=-2*s), y=-7., stance=.66, lift=.8, heel=5, push=-36)
# ---- a gate can be hurt. It does not go far
SHOOK = mk(G, dict(rfp=18), y=34, x=-15, yaw=46, st=16, pitch=-15, sb=-23, hp=-32, hr=12, ra=14, rr=28, sa=-66, la=-10, lr=24, ls=-4, le=30, lopen=1., mood=1.)
C['hurt'] = move(mk(SHOOK, x=-11, sb=-10, hp=-10), [(2, ('=', SHOOK)), (7, ('+', dict(y=-1, sb=-2))), (10, dict(x=-6, y=28, yaw=60, st=-8, pitch=12, sb=16, hp=10, hr=0, rfp=0, ra=0, rr=26, sa=-80, la=-60, lr=17, lopen=0.)), (12, ('+', dict(y=-.5))), (15, ('=', G, dict(y=34))), (17, ('=', G))], 18, .56, steps=[('l', 0, 2, -31, dict(h=1)), ('l', 10, 14, -25)], pins=[(0, 18, POST)], bury=[(0, 18)])
C['stun'] = move(mk(G, y=29, x=-8, pitch=16, sb=20, hp=30, hr=-10, la=-30, lr=12, ls=8, le=50, mood=1.), [(2, dict(x=-10, y=26, sb=28, hp=40)), (6, ('+', dict(y=-.8, sb=2))), (11, dict(x=-7, y=31, pitch=6, sb=6, hp=10, hr=0)), (13, ('=', G, dict(y=34))), (15, ('=', G))], 16, .4, pins=[(0, 16, POST)], bury=[(0, 16)])
OPEN = mk(G, F(20, -26, 0, -84, 14, -8), y=20, x=-4, yaw=44, st=4, pitch=24, sb=30, hp=42, ra=-52, rr=27, rs=6, sa=-14, ss=20, la=-70, lr=26, ls=2, le=12, lopen=1., rk=44, lk=20)
BLOWN = mk(SHOOK, dict(rfp=24), y=32, x=-22, yaw=42, st=6, pitch=24, sb=46, hp=46, hr=0, ra=-10, rr=27.5, sa=-26, la=4, lr=28, ls=0, le=8)      # rammed in the belly: the middle of him leaves first, arms, club and boots come after
C['openin'] = move(mk(BLOWN, x=-12, y=33, ra=-24, sa=-50, sb=30), [(1.5, ('=', BLOWN)), (6, ('+', dict(y=-1, sb=4, x=-1, sa=5, ra=4))), (9, dict(x=-11, y=27, pitch=14, sb=32, hp=36, ra=-34, sa=-8, la=-40, rfp=0)), (11, ('=', OPEN, dict(y=18.5, sb=36))), (15, ('=', OPEN))], 16, .45, steps=[('l', 0, 2, -30, dict(h=1)), ('l', 7, 10.5, -26), ('r', 6, 10, 20)])
C['open'] = loop_(OPEN, 20, 1.10, lambda p, s, l: dict(y=-.8*(1-s), sb=-5.5*s, pitch=-1.5*s, hp=-4*l, la=3*l, ra=1.5*l))
BAR = mk(G, y=24, x=-7, yaw=52, st=-10, pitch=30, sb=12, ra=0, rr=27, rs=0, sa=-56, ss=4, la=-34, lr=27, ls=2, le=30, lopen=1., hp=0, hy=8, lens=.6)       # the bar across the gate: the club propped like a stake, all of him behind it
BAR['sa'] = float(min(np.arange(-88, -20, .5), key=lambda q: abs(tip(mk(BAR, sa=q))[1]-1.)))
C['guard'] = move(G, [(2, ('=', BAR, dict(y=22.6, sb=14))), (4, ('=', BAR)), (6, ('=', BAR))], 7, .18, bury=[(0, 7)])
C['block'] = move(mk(BAR, x=-13, y=25, pitch=10, sb=26, hp=16, rr=24, lr=22, mood=1.), [(1.5, dict(x=-16, y=24, pitch=6, sb=30, hp=22, rfp=12)), (5, ('+', dict(y=-.7, x=-.6))), (7.5, dict(x=-4, y=23, pitch=36, sb=12, rr=28, lr=27, hp=0, rfp=0)), (10, ('=', BAR))], 11, .30, bury=[(0, 11)], steps=[('l', 0, 1.6, -30, dict(h=1)), ('l', 6, 9, -25)])
# ---- thrown back, down on the fist, up again as something else
BELLOW = mk(S, dict(lfp=0), y=36, x=-4, yaw=62, st=-10, pitch=-10, sb=-24, ra=92, rr=26, sa=124, ss=6, la=-20, lr=26, ls=-6, le=40, lopen=0., hp=-40, mood=1., lens=.62)
C['shift'] = move(mk(BLOWN, x=-6), [(2, ('=', BLOWN, dict(x=-12))), (5, dict(y=28, pitch=12, sb=34, ra=-24, sa=-4, hp=30)), (7, ('=', OPEN, dict(y=17, sb=36, sa=-20))), (18, ('+', dict(y=-.8, sb=3))), (23, ('=', OPEN, dict(sb=22, hp=6, y=20))), (28, ('=', BELLOW)), (34, ('+', dict(y=.8, sb=-4, hp=-3, sa=4))), (36, ('=', S, dict(y=22.5, sb=20, lens=.62))), (39, ('+', dict(y=-.4))), (43, ('=', S))], 44, 1.5, steps=[('r', 2, 6, 20, dict(h=5)), ('l', 2, 6, -26, dict(h=5)), ('r', 24, 28, 24)])
# ---- beaten: the captain lays the club in the snow and puts his forehead down after it
BOW = mk(G, F(-14, -19, -82, -84, 13, -11), y=16, x=-6, yaw=34, st=0, pitch=54, sb=30, hp=70, hy=12, ra=-46, rr=28, rs=8, sa=-3, ss=8, la=-52, lr=28, ls=-2, le=20, lopen=1., rk=30, lk=30, re=20)
SEAT = mk(BOW, y=17, x=-4, pitch=2, sb=10, hp=20, ra=-62, rr=24, sa=-24, la=-72, lr=20, ls=-4, le=40)
C['fall'] = move(mk(BLOWN, x=-8), [(2, ('=', BLOWN, dict(x=-18))), (7, ('+', dict(sb=3, y=-1, sa=4))), (12, dict(x=-6, y=35, pitch=10, sb=16, hp=24, ra=-10, sa=-62, la=-70, lr=22, rfp=0)), (17, ('+', dict(sb=3, y=-1))), (21, ('=', SEAT, dict(y=20, sb=20, hp=36))), (24, ('=', SEAT, dict(sb=16, hp=30))), (32, ('=', SEAT, dict(sb=2, hp=-4))), (36, ('+', dict(sb=-1))), (47, ('=', BOW)), (53, ('=', BOW))], 54, 2.22, steps=[('l', 0, 2, -30, dict(h=1)), ('l', 9, 13, -20), ('r', 17, 21, -14, dict(h=1)), ('l', 18, 21, -19, dict(h=1))])
C['fall']['hold'] = True
C['down'] = loop_(BOW, 26, 2.55, lambda p, s, l: dict(y=-.3*(1-s), sb=-2.6*s, hp=-1.5*l))
C['die1'] = move(mk(BLOWN, x=-7), [(1.5, ('=', BLOWN, dict(x=-14, y=33))), (4, dict(y=46, x=-12, pitch=-8, sb=-6, hp=-10, ra=0, sa=-70, rr=26, la=-50, rfp=0)), (10, ('+', dict(sb=-2, y=.5, x=-1.5))), (13, dict(y=34, x=-19, pitch=-34, sb=-8, ra=50, sa=20, la=60, hp=-34, rfp=20)), (16, dict(y=13, x=-28, pitch=-78, sb=-6, hp=-80, ra=100, rr=27, rs=9, sa=80, la=120, rfp=60, lfp=50)), (17.5, dict(y=15, pitch=-74, sb=2)), (19, dict(y=12, pitch=-85, sb=2, hp=-86, ra=188, rr=27, sa=184, la=-6, lr=24, rfp=54, lfp=46)), (24, ('+', dict(y=-.4)))], 32, 1.0,
    steps=[('l', 0, 2, -22, dict(h=1)), ('r', 1, 4, 8), ('r', 12, 16, 15, dict(y=10, h=0, roll=0)), ('r', 16, 19, 15, dict(y=2, h=0, roll=0)), ('l', 12, 17, 2, dict(y=5, h=0, roll=0)), ('l', 17, 19, 4, dict(y=1, h=0, roll=0))])
C['die2'] = move(mk(OPEN, y=26, sb=22), [(3, ('=', OPEN, dict(sb=36))), (10, dict(y=30, x=-2, pitch=0, sb=2, hp=-8, ra=-8, rr=27, sa=-83, la=-74, lr=17, ls=-9, le=70, lopen=0., yaw=56, lfp=-20)), (15, ('+', dict(y=.5, sb=-2))), (20, dict(y=28, sb=8, hp=14)), (26, ('+', dict(y=-1, sb=3, hp=6))), (31, dict(y=24, sb=16, hp=40, pitch=10)), (34, ('+', dict(y=-.4, hp=3)))], 40, 1.53, steps=[('r', 4, 9, 23)], bury=[(0, 40)], pins=[(10, 40, (28., 0.))])      # he dies on his feet, on his post
C['die1']['hold'] = C['die2']['hold'] = True
done(C); ALL = {'hyoe': C}
