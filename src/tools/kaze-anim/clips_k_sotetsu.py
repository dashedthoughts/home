"""Sotetsu, the old teacher, nearly blind. He holds one line in the air and listens with it. Almost nothing moves; then one motion, already finished."""
from clips_ren import *
from cam import project
import clips_foes
LOOK = dict(clips_foes.LOOKS['sotetsu'], mane=11., sleeve=.8, sleevew=1.1, tails=30., hakw=1.08); LOOKS = {'sotetsu': LOOK}; C = {}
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
def stow(P, ks, ein=2., eout=2.):
    """his right hand travels along the line of the scabbard, k units out of its mouth: the blade goes in and comes out of the thing it lives in"""
    a, b = ks[0][0], ks[-1][0]; B = LOOK['B']; ka = (B['upper']+B['fore'])/28.4
    for i, d in enumerate(P):
        w = min(1., max(0., (i-a+ein)/ein), max(0., (b+eout-i)/eout))
        if w <= 0: continue
        w = w*w*(3-2*w); J = solve(d, B); T = J['koi']-J['sayad']*np.interp(i, *zip(*ks)); o = T-J['rsh']; z = frame(d['yaw']+d['st'], 0, 0)[:, 2]; s = o[2]/z[2] if abs(z[2]) > .25 else d['rs']
        x, y = o[0]-z[0]*s, o[1]-z[1]*s; r, q = float(np.hypot(x, y))/ka, float(np.arctan2(y, x)/D2R); q += 360*np.round((d['ra']-q)/360); v = J['sayad']; e = float(np.arctan2(v[1], v[0])/D2R); e += 360*np.round((d['sa']-e)/360)
        for k, g in (('rs', s), ('rr', r), ('ra', q), ('sa', e), ('ss', float(np.arcsin(v[2])/D2R))): d[k] += (g-d[k])*w
# ---- who he is: one line, from the back heel to the point, and an ear turned to it
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
HID = dict(la=-140., lr=14., ls=4., le=40., lopen=1.)       # the free hand rests in the small of his back
G = mk(GUARD, N, HID, F(27, -24, 0, 0, 6, -8), y=35, x=-6, yaw=64, st=-6, pitch=0, sb=0, sr=0, ra=2, rr=28, rs=2, re=14, sa=3, ss=2, hp=8, hy=46, hr=-10, rk=26, lk=40)
S = mk(G, F(16, -16, -34, 0, 6, -8), y=31, x=-11, yaw=66, st=-6, pitch=6, sb=8, ra=122, rr=23, rs=0, re=50, sa=10, ss=2, la=4, lr=28, ls=2, le=10, hp=8, hy=40, hr=-8, rk=24, lk=36)
WING = dict(la=178., lr=28., ls=-2., le=6., lopen=1.)       # sleeve thrown out behind, in line with everything else
# ---- cut: feet together, tall as a brush held upright. Then the stroke
PILLAR = mk(G, dict(rfp=-34, lfp=-34), y=51, x=-15, yaw=34, st=0, pitch=0, sb=-3, two=1., ra=8, rr=17, rs=-4, sa=91, ss=0, re=40, le=40, hp=8, hy=14, hr=-6, rk=8, lk=8, lens=.4)
FH = mk(G, dict(lfp=-60), y=28, x=5, yaw=16, st=2, pitch=32, sb=8, two=1., ra=6, rr=28.4, rs=0, sa=2, ss=6, re=14, le=14, hp=4, hy=10, hr=0, rk=12, lk=6, lens=.72, mood=1.)
FE = mk(FH, dict(lfp=-68), y=23.5, x=9, yaw=12, st=6, pitch=36, sb=12, ra=-34, sa=-36, hp=6, lens=.62, mood=0.)
# ---- cut2: the sword goes home to the hip for an instant, and leaves by the sky
HIP = mk(G, dict(lfp=-20), y=29, x=-9, yaw=20, st=-44, pitch=16, sb=16, ra=-70, rr=16, rs=-14, sa=4, ss=-186, la=-100, lr=12, ls=2, le=30, lopen=0., hp=6, hy=30, hr=-8, rk=26, lk=34)
SKY = mk(G, WING, dict(lfp=-64), y=31, x=10, yaw=-14, st=4, pitch=36, sb=-2, ra=48, rr=28.4, rs=2, sa=50, ss=-354, la=-136, hp=-14, hy=14, hr=0, rk=12, lk=6, lens=.65)
# ---- the needle: drawn back past the ear, level with the eye; then all of him goes down the line of it
NEEDLE = mk(G, dict(rfp=-30), y=24, x=-14, yaw=80, st=-16, pitch=6, sb=4, ra=150, rr=13, rs=4, sa=2, ss=0, re=70, la=6, lr=27, ls=2, le=10, hp=4, hy=20, hr=0, rk=30, lk=40)
THREAD = mk(G, WING, dict(lfp=-70), y=24.5, x=7, yaw=6, st=20, pitch=50, sb=4, ra=4, rr=28.4, rs=2, sa=2, ss=6, hp=0, hy=10, hr=0, rk=12, lk=4, lens=.8, mood=1.)
# ---- the crane, and the crane leaving
CRANE = mk(G, dict(rfp=-50), y=49, x=-11, yaw=72, st=-14, pitch=-4, sb=-6, ra=158, rr=22, rs=2, sa=0, ss=0, re=50, la=4, lr=28, ls=2, le=10, hp=6, hy=24, hr=-4, rk=6, lk=14)
FLY = mk(G, WING, dict(lfp=-30), y=36, x=3, yaw=10, st=16, pitch=74, sb=4, ra=2, rr=28.4, rs=2, sa=1, ss=4, hp=0, hy=10, hr=0, rk=10, lk=4, lens=.8, mood=1.)
# ---- sweep: sits right down on one heel, back straight, and draws a circle on the floor
SIT = mk(G, dict(lfp=-50), y=16, x=-13, yaw=92, st=-30, pitch=8, sb=6, ra=-160, rr=27, rs=2, sa=184, ss=-12, la=-20, lr=26, ls=4, le=10, hp=8, hy=20, hr=-4, rk=6, lk=50)
MOW = mk(G, WING, dict(lfp=-80), y=17, x=-3, yaw=20, st=8, pitch=24, sb=14, ra=-30, rr=28.4, rs=6, sa=168, ss=150, hp=6, hy=12, hr=0, rk=10, lk=40, lens=.75, mood=1.)
MOWN = mk(MOW, y=16.5, x=-1, yaw=-24, st=32, ra=-26, rr=26, rs=-10, ss=226, lens=.6, mood=0.)
# ---- overhead: both hands, the point asleep down his own back, a long time; then he simply kneels
JODAN = mk(G, F(19, -22, 0, 0, 6, -8), y=41, x=-7, yaw=36, st=-6, pitch=-8, sb=-17, two=1., ra=126, rr=25, rs=-2, sa=202, ss=0, re=50, le=50, hp=12, hy=16, hr=-6, rk=16, lk=26)
KNEEL = mk(G, dict(lfp=-84), y=18, x=3, yaw=14, st=0, pitch=24, sb=10, two=1., ra=-4, rr=28.4, rs=0, sa=-4, ss=6, re=14, le=14, hp=6, hy=10, hr=0, rk=14, lk=10, lens=.7, mood=1.)
A5 = (.55, .12, .5)
def home(a, b, **k): return [(a, ('=', G, dict(dict(y=33.6), **k))), (b, ('=', G, k))]
C['idle'] = loop_(G, 26, 1.73, lambda p, s, l: dict(y=-.3*(1-s), sb=-1.*s, ra=.7*l, sa=-1.1*l, hr=1.5*np.sin(2*np.pi*p-1.6), hp=-.6*l))
C['cut'] = blow(G, [(4, ('=', PILLAR, dict(y=49))), (6, ('=', PILLAR))] + [(11, ('+', dict(y=.8, sb=-1))), (12, dict(x=-10, y=47, pitch=10)), (13, ('=', FH, dict(y=36, x=3, pitch=24, ra=56, sa=58))), (14, ('=', FH)), (15, ('=', FE)), (28, ('+', dict(y=-.5, sb=1))), (33, dict(y=29, x=2, pitch=12, sb=4, yaw=40, st=0, ra=-10, sa=-10, two=0., la=-150, lr=18, lens=.5, lfp=-20))] + home(36, 39), (14, 5, 21), A5,
    steps=[('r', 0, 4, -10), ('r', 11.4, 14, 44, dict(h=3, roll=.3)), ('l', 13, 15, -26, dict(h=0)), ('r', 29, 34, 27), ('l', 33, 37, -24)])
C['cut2'] = blow(G, [(5, ('=', HIP)), (11, ('+', dict(y=-1., st=-4, sb=2))), (12, dict(x=-4, yaw=26, st=-28)), (13, ('=', SKY, dict(y=29, x=5, ra=12, sa=14, ss=-330, sb=10, yaw=16))), (14, ('=', SKY)), (28, ('+', dict(y=-.6, sb=-1, sa=2))), (33, dict(x=0, pitch=8, sb=0, yaw=50, st=0, ra=18, sa=14, la=-140, lr=18, lens=.5, lfp=-20))] + home(36, 39, ss=-358), (13, 5, 22), A5,
    steps=[('r', 0, 4, 24), ('r', 11, 13, 41, dict(h=2)), ('l', 12.5, 14, -30, dict(h=0)), ('r', 29, 34, 27), ('l', 32, 36, -24)])
C['rthrust'] = blow(G, [(5, ('=', NEEDLE)), (13, ('+', dict(y=-1.2, x=-1.2, rr=-1))), (15, dict(x=-4, y=26, pitch=26, yaw=50, st=-6, ra=6, rr=14)), (16, ('=', THREAD)), (18, ('+', dict(x=2., y=-1.5))), (30, ('+', dict(y=-.4, sb=1))), (34, dict(y=29, x=3, pitch=14, yaw=44, st=0, ra=0, rr=24, la=-150, lr=18, lens=.5, lfp=-20))] + home(38, 41), (16, 6, 20), A5,
    steps=[('r', 0, 5, 14), ('r', 13, 16, 46, dict(h=2)), ('l', 15, 18, -22, dict(h=0)), ('r', 31, 36, 27), ('l', 34, 38, -24)])
C['lunge'] = blow(G, [(4, dict(y=42, x=-13, ra=100, rr=18, sa=30)), (7, ('=', CRANE)), (15, ('+', dict(y=.8, sb=-3, rr=-1, x=-.5))), (17, dict(x=0, y=44, pitch=36, yaw=40, st=0, ra=80, rr=16, sa=2)), (18, ('=', FLY)), (20, ('+', dict(x=2, y=-1, pitch=3))), (32, ('+', dict(y=-.8, pitch=1.5))), (36, dict(y=32, x=4, pitch=20, yaw=40, st=0, ra=0, rr=25, la=-150, lr=18, lens=.5, lfp=-30))] + home(41, 44), (18, 7, 20), A5,
    steps=[('r', 1, 7, -2, dict(y=27, h=0, roll=0)), ('r', 15.5, 18, 20, dict(h=0, roll=0)), ('l', 16, 18, -46, dict(y=44, h=0, roll=0)), ('l', 32, 37, -24, dict(h=0, roll=0)), ('r', 38, 42, 27)])
C['sweep'] = blow(G, [(6, ('=', SIT)), (14, ('+', dict(y=-.8, st=-4, ss=-4))), (17, ('=', MOW, dict(yaw=60, st=-10, x=-8, ra=-100, rr=18, rs=18, ss=74))), (18, ('=', MOW)), (19, ('=', MOW, dict(ss=190, yaw=-6, st=22, rs=-2))), (20.5, ('=', MOWN)), (32, ('+', dict(y=-.3, sb=1))), (33, 'flip'), (37, dict(y=28, x=-6, yaw=44, st=4, pitch=8, sb=4, ra=-14, rr=25, rs=0, sa=-10, ss=-30, la=-200, lr=16, lens=.5, lfp=-20))] + home(41, 44), (18, 7, 20), A5, steps=[('l', 2, 6, -20), ('r', 33, 38, 27), ('l', 36, 40, -24)])
C['overhead'] = blow(G, [(6, ('=', JODAN)), (16, ('+', dict(y=.6, sb=-2, sa=4))), (18, dict(y=39, x=-3, pitch=2, sb=-6, sa=140, ra=100, rr=25)), (19, ('=', KNEEL, dict(y=27, x=1, ra=52, sa=58, mood=0.))), (20, ('=', KNEEL)), (34, ('+', dict(y=-.3, sb=.8))), (38, dict(y=28, x=-3, pitch=4, sb=2, yaw=44, st=0, two=0., ra=0, rr=26, la=-150, lr=18, lens=.5, lfp=-30))] + home(41, 44), (20, 5, 20), A5, steps=[('r', 1, 6, 19), ('l', 2, 6, -22), ('r', 17.5, 20, 31, dict(h=2)), ('l', 18, 20, -18, dict(h=0)), ('r', 34, 39, 27), ('l', 35, 39.5, -24)])
# ---- three touches: the other hand never leaves his back until the last
T0 = mk(G, dict(rfp=-20), y=33, x=-15, yaw=74, st=-20, pitch=-10, sb=-12, ra=134, rr=25, rs=2, re=44, sa=128, ss=0, hp=6, hy=34)
T1 = mk(G, HID, dict(lfp=-62), y=26.5, x=7, yaw=24, st=6, pitch=36, sb=8, ra=8, rr=28.4, sa=6, ss=8, hp=4, hy=20, hr=-4, rk=14, lk=8, lens=.7)
L1 = mk(T1, F(41, -24, 0, -64, 6, -8), y=24.5, x=9, yaw=6, st=26, ra=-46, rr=26, rs=-10, sa=-50, ss=-16, lens=.55)
B0 = mk(L1, dict(lfp=-10), y=28, x=-6, yaw=88, st=-30, pitch=12, sb=8, ra=-188, rr=27.5, rs=2, re=20, sa=-184, ss=-14, la=-4, lr=26, ls=4, hy=24, hp=6, hr=-6, rk=20, lk=30, lens=.5)
B1 = mk(L1, WING, dict(lfp=-60), y=27, x=6, yaw=4, st=14, pitch=30, sb=6, ra=-2, rr=28.4, rs=6, sa=-180, ss=152, hp=2, hy=14, hr=-4, lens=.7)
L2 = mk(B1, F(41, -24, 0, -62, 6, -8), y=25, x=6, yaw=-34, st=40, pitch=26, sb=10, ra=2, rr=28.4, rs=6, sa=4, ss=-6, la=178, lr=28.4, ls=0, hp=4, hy=12, lens=.6)      # one straight line from fingertip to point
W3 = mk(G, dict(lfp=0, rfp=-20), y=27, x=-9, yaw=88, st=-30, pitch=14, sb=12, two=1., ra=-128, rr=24, rs=0, sa=192, ss=-10, hp=4, hy=22, hr=-8, rk=24, lk=40)
C['flurry'] = blow(G, [(4, ('=', T0)), (9, ('+', dict(y=.6, sb=-2, sa=5))), (11, ('=', T1, dict(x=2, y=32, ra=40, sa=62, pitch=14))), (12, ('=', T1)), (13, ('=', L1)), (25, ('+', dict(y=-.4, sb=1)))], (12, 5, 9), A5, steps=[('r', 0, 4, 18), ('r', 9.5, 12, 41, dict(h=2))])
C['flurry2'] = blow(L1, [(4, ('=', B0)), (9, ('+', dict(y=-.8, yaw=-4, sb=1))), (11, ('=', B1, dict(yaw=50, st=-6, x=0, y=27, ra=-100, rr=12, rs=26, ss=78))), (12, ('=', B1)), (13, ('=', L2, dict(sa=-176, ss=186))), (25, ('+', dict(y=-.4, sb=-1)))], (12, 5, 9), A5, steps=[('r', 0, 4, 26), ('r', 9.5, 12, 41, dict(h=2))])
C['flurry3'] = blow(L2, [(3, dict(two=0., la=20, lr=20, ra=118, rr=26, sa=120, x=0, y=31, yaw=40, st=-10)), (6, ('=', W3)), (13, ('+', dict(y=-1., st=-4, sb=2))), (14.5, dict(x=-2, yaw=50, st=-10, y=36, pitch=6, sb=-8, ra=-230, sa=150)), (16, ('=', FH, dict(sa=4))), (17, ('=', KNEEL, dict(x=7, y=17, ra=-26, sa=-26, pitch=22))), (30, ('+', dict(y=-.3, sb=1))), (35, dict(y=28, x=-2, pitch=4, sb=2, yaw=44, st=0, two=0., ra=0, rr=26, sa=0, la=-150, lr=18, lens=.5, lfp=-30))] + home(38, 41), (16, 6, 20), A5, steps=[('r', 1, 6, 16), ('r', 13, 16, 41, dict(h=3)), ('l', 14, 17, -16, dict(h=0)), ('r', 31, 36, 27), ('l', 33, 38, -24)])
# ---- second half: draws the whole moon, slowly, and cuts it in half
C['atk_b'] = blow(S, [(3, dict(y=38, x=-10, ra=96, rr=25, sa=70, la=-20, lr=22, hr=-4, rfp=0)), (6, dict(y=42, ra=150, rr=22, sa=160, la=-60, lr=16, pitch=0, sb=-4)), (9, dict(y=40, ra=230, rr=22, sa=235)), (12, dict(y=39, ra=300, rr=25, sa=300, sb=6)), (15, dict(y=43, ra=362, rr=27, sa=366, sb=0)), (18, dict(y=48, ra=370, rr=17, sa=450, sb=-4, two=1., hp=8, rfp=-20, lfp=-20, yaw=44)), (21, ('+', dict(y=.8, sb=-2, sa=8))), (23, ('=', T1, dict(x=3, y=33, sa=420, pitch=16))), (24, ('=', T1, dict(sa=366, mood=1.))), (25, ('=', L1, dict(sa=310))), (37, ('+', dict(y=-.4, sb=1)))], (24, 6, 8), (.5, .1, .3), steps=[('r', 1, 7, 4), ('l', 5, 11, -20), ('r', 21, 24, 41, dict(h=3)), ('l', 23.5, 26, -24, dict(h=0))])
# ---- second half: puts the sword away. Goes quite still. Then he is on the other side of it
IAIS = mk(G, dict(lfp=-50), y=25, x=-7, yaw=48, st=-22, pitch=32, sb=20, ra=-56, rr=15, rs=-9, re=26, saya=1., le=-4, sa=200, ss=0, hp=6, hy=26, hr=-6, rk=30, lk=30, lopen=0.)
C['atk_c'] = blow(S, [(3, dict(ra=70, rr=20, rs=-2, sa=90, saya=.7, lopen=0., y=40, yaw=48, st=0, x=-8, rfp=0)), (6, dict(ra=-26, rr=22, rs=-3, sa=190, saya=1., le=0, yaw=44, st=-6, y=38, sb=8, hp=14, hy=26)), (11, ('=', IAIS, dict(y=32, sb=12, pitch=18))), (11.3, dict(drawn=1.)), (11.6, dict(drawn=0.)), (14, ('=', IAIS, dict(drawn=0.))), (21, ('+', dict(y=-.6, sb=1.5))), (22.8, dict(drawn=0., x=-2)), (23, dict(drawn=1., sa=188.)), (24, ('=', THREAD, dict(saya=1., la=-90, x=5, y=27, yaw=20, st=6, pitch=44, ra=-6, rr=27, sa=8, ss=50))), (25, ('=', THREAD, dict(saya=1., la=-90, ss=0, ra=10, sa=16))), (26.5, ('=', THREAD, dict(saya=1., la=-90, x=11, y=22, ra=24, sa=30, ss=-14, st=30, yaw=-4, mood=0.))), (39, ('+', dict(y=-.4, sb=1))),
    (43, dict(x=2, y=32, yaw=40, st=0, pitch=16, sb=8, ra=70, rr=24, sa=40, saya=.3, lens=.5, lfp=-20)), (47, ('=', S, dict(y=29.5))), (50, ('=', S))], (24, 7, 20), (.75, .22, 1.), steps=[('r', 3, 8, 22), ('l', 8, 13, -24), ('r', 22, 24.5, 46, dict(h=2)), ('l', 23, 26, -22, dict(h=0)), ('r', 39, 45, 16), ('l', 42, 47, -16)])
stow(C['atk_c']['poses'], [(6, 20.), (8, 17.), (11, 4.), (22.5, 4.), (23.2, 12.)], 2.5, .7)
C['idle2'] = loop_(S, 26, 2.0, lambda p, s, l: dict(y=-.5*(1-s), sb=-1.8*s, ra=1.*l, sa=2.*l, la=1.8*l, hr=2.*np.sin(2*np.pi*p-1.4), hp=-1.*l))
# ---- he has been standing in the yard since before it was light
WAIT = mk(G, HID, F(5, -5, 0, 0, 5, -5), y=49.6, x=0, yaw=44, st=0, pitch=0, sb=4, drawn=0., ra=-122, rr=20, rs=4, re=30, sa=188, hp=6, hy=30, hr=-6, rk=10, lk=10)
TAKE = mk(IAIS, dict(lfp=0), y=39, x=-4, yaw=44, st=-16, pitch=6, sb=8, hp=8, hy=36, hr=-10, drawn=0., sa=188)
C['enter'] = move(WAIT, [(4, ('+', dict(sb=-1, hp=-6))), (10, dict(hp=-10, hr=-14, sb=1)), (17, ('+', dict(hr=-3))), (22, dict(hp=10, hr=-6, sb=4)), (28, ('=', TAKE)), (33, ('+', dict(y=-.8, sb=1.5))), (33.4, dict(drawn=0.)), (33.6, dict(drawn=1.)), (36, ('=', G, dict(y=32.5, x=-3, sa=6, saya=1., lens=.62, sb=3))), (41, ('+', dict(y=-.4))), (45, dict(saya=.2, y=33.6)), (49, ('=', G))], 50, 2.5, steps=[('l', 22, 27, -24), ('r', 29, 35, 27, dict(h=1.5))])
stow(C['enter']['poses'], [(26, 4.), (33.4, 4.), (34.2, 14.)], 3., 1.)
TAPS = mk(G, y=36, x=-4, yaw=54, st=2, pitch=12, sb=14, ra=-46, rr=27, sa=min(range(-80, -20), key=lambda q: abs(tip(mk(G, y=36, x=-4, yaw=54, st=2, pitch=12, sb=14, ra=-46, rr=27, sa=q))[1]-1.)), hp=18, hy=50, hr=-16)
C['taunt'] = move(G, [(6, ('=', TAPS)), (9, ('+', dict(sa=9, ra=5))), (10.5, ('+', dict(sa=-9, ra=-5))), (14, ('+', dict(sa=9, ra=5))), (15.5, ('+', dict(sa=-9, ra=-5))), (24, ('+', dict(hr=-4, sb=1))), (27, ('+', dict(hr=2))), (30, ('=', G, dict(y=33.5, sb=2, lens=.62))), (36, ('+', dict(y=-.3))), (41, ('=', G))], 42, 2.05, steps=[('r', 1, 5, 19), ('r', 26, 31, 27)])
def glide(P, dur, S=94, **k): return step_(P, S, dur, 60., lambda p, c, s, c2: dict(yaw=-8-4*c, st=5*c, pitch=9+c2, sb=5, roll=1.*s, ra=.8*c2, sa=-1.2*np.cos(4*np.pi*(p-.2)), hr=1.2*s), **dict(dict(y=-3.6, lift=.5, heel=4, push=-38, hips=((0., 51.2), (.12, 50.8), (.30, 51.6), (.42, 51.6))), **k))
C['walk'] = glide(mk(G, x=0), .84)
C['walk2'] = glide(mk(S, x=0), .84, y=-6.2)
# ---- old bones
FOLD = mk(G, dict(lfp=-20), y=30, x=-13, yaw=56, st=4, pitch=20, sb=30, ra=-116, rr=26, rs=6, re=10, sa=-150, ss=0, la=4, lr=11, ls=8, le=46, lopen=0., hp=36, hy=30, hr=0, mood=1.)
C['hurt'] = move(mk(FOLD, x=-9, y=36, pitch=-6, sb=-12, hp=-20, ra=-150, sa=-196, la=20, lr=20), [(2, ('=', FOLD)), (4.5, ('+', dict(sb=-7, hp=-8))), (6, ('+', dict(sb=9, hp=10, y=-1))), (8, ('+', dict(sb=-7, hp=-8))), (12, dict(x=-8, y=32, pitch=6, sb=8, ra=-40, rr=26, sa=-40, hp=10, la=-60)), (14.5, ('=', G, dict(y=33.6, sb=2))), (17, ('=', G))], 18, .54, steps=[('l', 0, 2, -30, dict(h=1)), ('r', 1, 4, 18), ('r', 10, 14, 27), ('l', 10, 14.5, -24)])
C['stun'] = move(mk(G, y=33, x=-11, yaw=58, st=6, pitch=-8, sb=-10, ra=122, rr=27, sa=128, la=-10, lr=24, hp=-8, hr=12, mood=1.), [(2, ('+', dict(x=-3, y=-2, sb=-5, sa=22, ra=24, la=14))), (6, ('+', dict(y=-.6))), (11, dict(x=-8, y=32, yaw=60, st=-4, pitch=6, sb=8, hp=12, hr=-6, ra=20, sa=24)), (13, ('=', G, dict(y=34, sb=2))), (15, ('=', G))], 16, .4, steps=[('l', 0, 2, -30, dict(h=1)), ('r', 0, 3, 20), ('r', 8, 13, 27), ('l', 9, 13, -24)])
OPEN = mk(G, F(20, -18, 0, -84, 6, -8), y=19, x=-5, yaw=44, st=0, pitch=16, sb=30, ra=-60, rr=27, rs=6, re=10, sa=-20, ss=14, la=-44, lr=13, ls=6, le=40, lopen=0., hp=38, hy=24, hr=0, rk=22, lk=14)
FLING = mk(G, dict(rfp=26), y=34, x=-17, yaw=74, st=24, pitch=-6, sb=-10, sr=8, ra=176, rr=28.4, sa=168, ss=8, la=14, lr=28, le=8, ls=2, hp=-4, hy=14, hr=16, mood=1., rk=12, lk=20)
C['openin'] = move(mk(FLING, x=-9, sb=-14, ra=70, sa=70), [(1.5, ('=', FLING)), (6, ('+', dict(y=-1, sb=-4, sa=8))), (9, dict(x=-9, y=31, pitch=6, sb=12, hp=14, hr=0, ra=70, sa=80, la=-30, rfp=0, st=0, sr=0)), (11, ('=', OPEN, dict(y=18, sb=35))), (15, ('=', OPEN))], 16, .45, steps=[('l', 0, 2, -28, dict(h=1)), ('l', 6, 10.5, -18), ('r', 6, 10, 20)])
C['open'] = loop_(OPEN, 20, 1.10, lambda p, s, l: dict(y=-.6*(1-s), sb=-4.8*s, pitch=-1.2*s, hp=-4*l, la=1.5*l, ra=1.*l))
ROOF = mk(G, y=30, x=-7, yaw=60, st=-6, pitch=8, sb=10, ra=128, rr=24, rs=0, re=60, sa=-14, ss=6, la=6, lr=26, ls=4, le=36, lopen=1., hp=6, hy=30, hr=-6)       # rain runs off it
C['guard'] = move(G, [(2, ('=', ROOF, dict(y=28.5))), (4, ('=', ROOF)), (6, ('=', ROOF))], 7, .18)
C['block'] = move(mk(ROOF, x=-13, y=28.5, sa=-34, rr=16, sb=2, pitch=-2, mood=1.), [(1.5, dict(x=-14, y=27.5, sa=-40)), (5, ('+', dict(y=-.5))), (7.5, dict(x=-5, sa=-8, rr=24, sb=12)), (10, ('=', ROOF))], 11, .30, steps=[('l', 0, 2, -28, dict(h=1)), ('l', 6, 9, -24)])
# ---- set back on his heels, and pleased about it
BREATH = mk(S, F(6, -6, 0, 0, 6, -8), y=48, x=-6, yaw=50, st=0, pitch=-2, sb=-6, ra=-60, rr=27, rs=4, re=8, sa=-40, la=-120, lr=27, ls=-2, hp=-16, hy=30, hr=-8, rk=10, lk=10)
C['shift'] = move(mk(FLING, x=-8), [(2, ('=', FLING, dict(x=-11))), (5, ('=', OPEN, dict(ra=-120, sa=192, y=21, x=0, la=-60, lr=26, lfp=-70, mood=1.))), (13, ('+', dict(y=-.6, sb=2))), (20, ('=', BREATH, dict(sa=210, ra=-110))), (26, ('+', dict(sb=-3, y=.6))), (29, dict(ra=-190, sa=160, sb=0, y=44)), (33, ('=', S, dict(y=29, sb=11))), (38, ('+', dict(y=-.4))), (43, ('=', S))], 44, 1.5, steps=[('r', 1.5, 5, 28, dict(h=6)), ('l', 1.5, 5, -20, dict(h=6)), ('r', 13, 19, 6), ('l', 14, 20, -10), ('r', 28, 32, 16), ('l', 27, 31, -16)])
# ---- beaten: sits down as if for breakfast, puts the sword to bed, folds his hands
SEIZA = mk(G, F(-13, -16, -82, -84, 8, -8), y=15.5, x=-6, yaw=32, st=0, pitch=0, sb=2, drawn=0., saya=0., ra=-73, rr=27, rs=2, re=14, sa=190, la=-70, lr=27, ls=-2, le=14, lopen=1., hp=2, hy=24, hr=-6, rk=18, lk=18)
NOTO = mk(SEIZA, y=15, sb=10, hp=16, drawn=1., saya=1., le=0, lopen=0., ra=-40, rr=22, rs=-4, st=-8)
C['fall'] = move(mk(FLING, x=-9), [(2, ('=', FLING)), (6, ('+', dict(sb=-3, y=-1, sa=8))), (8.6, dict(ra=80, sa=92, sr=0, hr=0, st=8, y=36)), (11, dict(x=-6, y=38, pitch=8, sb=20, hp=26, ra=-40, sa=-50, la=-44, lr=13, le=40, rfp=0, lopen=0.)), (15, ('+', dict(sb=3, y=-1))), (20, ('=', SEIZA, dict(drawn=1., ra=-50, rr=26, sa=-20, sb=14, hp=20, y=16))), (25, dict(ra=-24, rr=22, sa=70, saya=1., sb=8, y=15)), (29, ('=', NOTO)), (36, ('=', NOTO, dict(sb=13, hp=22))), (36.3, dict(drawn=1.)), (36.6, dict(drawn=0.)), (39, dict(sb=10)), (46, ('=', SEIZA, dict(hp=12))), (53, ('=', SEIZA))], 54, 2.22, steps=[('l', 0, 2, -28, dict(h=1)), ('l', 7, 11, -16), ('r', 14, 19, -13, dict(h=1)), ('l', 16, 20, -16, dict(h=1))])
stow(C['fall']['poses'], [(29, 22.), (31, 20.), (36, 4.), (39, 4.)], 2.5, 3.); C['fall']['hold'] = True
C['down'] = loop_(SEIZA, 26, 2.55, lambda p, s, l: dict(y=-.2*(1-s), sb=-1.6*s, hp=-1.4*l, hr=1.2*l, ra=.6*l, la=.6*l))
C['die1'] = move(mk(FLING, x=-8), [(1.5, ('=', FLING, dict(x=-10))), (4, ('=', PILLAR, dict(x=-10, y=49, two=0., ra=-86, rr=27, sa=290, la=-90, lr=26, hp=-6, rfp=0, lfp=0))), (10, ('+', dict(sb=-2, pitch=-3, y=.4))), (13, dict(y=36, x=-17, pitch=-30, sb=-10, ra=-20, sa=350, la=30, hp=-30, rfp=16)), (16, dict(y=12, x=-26, pitch=-76, sb=-6, hp=-78, ra=80, rr=27, rs=6, sa=420, la=110, rfp=56, lfp=46)), (17.5, dict(y=11, pitch=-80, sb=2)), (20, dict(y=8.6, pitch=-86, sb=2, hp=-88, ra=188, rr=27, sa=544, la=-6, lr=24, rfp=54, lfp=46)), (24, ('+', dict(y=-.3)))], 32, 1.0,
    steps=[('l', 0, 3, -16, dict(h=1)), ('r', 0, 3.5, -4), ('r', 12, 16, 12, dict(y=9, h=0, roll=0)), ('r', 16, 19, 13, dict(y=2, h=0, roll=0)), ('l', 12, 17, 3, dict(y=4, h=0, roll=0)), ('l', 17, 19, 5, dict(y=1, h=0, roll=0))])
C['die2'] = move(mk(OPEN, y=24, sb=22), [(3, ('=', OPEN, dict(sb=34))), (10, ('=', SEIZA, dict(drawn=1., ra=-56, rr=27, sa=-14, sb=6, hp=0))), (20, ('+', dict(sb=-3, hp=-6))), (26, dict(sb=8, hp=20)), (32, dict(sb=26, hp=60, pitch=8)), (36, ('+', dict(sb=2, hp=3)))], 40, 1.53, steps=[('r', 4, 9, -13, dict(h=1)), ('l', 5, 9, -16, dict(h=0))])
C['die1']['hold'] = C['die2']['hold'] = True
done(C); ALL = {'sotetsu': C}
