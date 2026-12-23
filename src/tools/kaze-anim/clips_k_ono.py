"""Ono, the scarecrow of the terraces, redrawn to the anime bar.
Stiff as the pole he hung on for ten years, then suddenly not. First stance: a stake the wind has pushed over backwards, spear laid out over a long front leg.
Second stance: the scarecrow itself, one leg, the spear across his shoulders like the bar of the cross. He rocks, topples, hops, and never bends when you expect it."""
from clips_ren import *
from clips_foes import LOOKS as _L
from cam import project
LOOKS = dict(ono=dict(_L['ono'], blade=74., butt=52., cape=34.))   # the hand moved up the pole, so that the whole thrust stays on the sheet
ALL = dict(ono={}); C = ALL['ono']

# ---------------------------------------------------------------- tools (also used by clips_k_shizu)
def azel(sa, ss):
    s = [np.cos(sa*D2R)*np.cos(ss*D2R), np.sin(sa*D2R)*np.cos(ss*D2R), np.sin(ss*D2R)]
    return float(np.arctan2(s[2], s[0])/D2R), float(np.arcsin(np.clip(s[1], -1, 1))/D2R)
def still(d, **k): return mk(d, **{q: d.get(q, REST.get(q, 0.))+v for q, v in k.items()})   # the same drawing a breath later
def bend(d):
    """lean and bow are read in the picture, whichever way the hips and the chest are turned (+ = towards him)"""
    if 'lean' in d: L = d.pop('lean'); a = d['yaw']*D2R; d['pitch'] += L*np.cos(a); d['roll'] -= L*np.sin(a)
    if 'bow' in d: L = d.pop('bow'); a = (d['yaw']+.6*d['st'])*D2R; d['sb'] += L*np.cos(a); d['sr'] -= L*np.sin(a)
    return d
def key(keys, n, hop=1., lag=None, world=False):
    """keys: [(frame, whole pose)]. Angles may be given as az, el (weapon bearing on the ground, height) and rfw, lfw (foot bearing in the world).
    A foot that changes its place between two keys is picked up and set down, never dragged, unless the key says drag=1."""
    if world:
        for _, d in keys:
            if 'az' not in d: d['az'], d['el'] = azel(d['sa'], d['ss'])
    keys = [(t, dict(REST, **{**dict(lean=0., bow=0.), **d})) for t, d in keys]
    for _, d in keys:
        for s, sg in (('r', 1), ('l', -1)):
            if s+'fw' in d: d[s+'fa'] = sg*(d[s+'fw']-.35*d['yaw'])
    drags = [d.pop('drag', 0) for _, d in keys]
    P = keyed(keys, n, lag=lag or {})
    for s in 'rl':
        for (t0, a), (t1, b), dg in zip(keys, keys[1:], drags[1:]):
            dx = np.hypot(b[s+'fx']-a[s+'fx'], b[s+'fz']-a[s+'fz'])
            if dx < 3.5 or max(a[s+'fy'], b[s+'fy']) > 2.5 or dg or t1-t0 < 1.9: continue
            for i in range(int(np.ceil(t0)), min(n, int(t1)+1)): P[i][s+'fy'] += hop*(.8+.13*dx)*np.sin(np.pi*(i-t0)/(t1-t0))
    for d in P:
        if world:
            e, a = d['el']*D2R, d['az']*D2R; d['ss'] = float(np.arcsin(np.clip(np.cos(e)*np.sin(a), -1, 1))/D2R); d['sa'] = float(np.arctan2(np.sin(e), np.cos(e)*np.cos(a))/D2R)
        for q in ('az', 'el', 'rfw', 'lfw'): d.pop(q, None)
        bend(d)
    return P
def att(keys, ns, ts, **k): return dict(clip(key(keys, sum(ns), **k), seg=[(a, b) for a, b in zip(ns, ts)]), seg3=list(ns), ev=ns[0])
def one(keys, n, dur, **k): return clip(key(keys, n, **k), dur=dur)
def loop(base, n, dur, fn, **k):
    out = []
    for i in range(n): d = dict(REST, **base); fn(d, i/n, lambda a, h=1, ph=0.: a*np.sin(2*np.pi*(h*i/n)-ph)); out.append(bend(d))
    return clip(out, dur=dur, loop=True, **k)
def finish(A, **fix):
    for c in A.values():
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d.update(fix); d['drawn'] = 1. if d['drawn'] > .5 else 0.
def tips(A, blade, B):
    """how far the point gets on the sheet (the sheet ends at 124): clip -> (at contact, furthest while striking, furthest at all)"""
    for k, c in A.items():
        X = []
        for d in c['poses']: J = solve(d, B); g = J['rwr']+unit(J['rwr']-J['rel'])*1.9; X.append(project((g+J['sd']*blade)[None], dict(REST, **d))[0])
        X = np.array(X); s = c.get('seg3'); print(k, *([round(X[s[0], 0]), round(X[s[0]:s[0]+s[1], 0].max())] if s else []), 'max', round(X[:, 0].max()), 'min', round(X[:, 0].min()), 'top', round(X[:, 1].max()))

C0 = dict(idle=26/15, guard=.175, block=.3, stun=.4, openin=.45, open=1.1, die1=1., die2=46/30, walk=.8355, shift=1.5, fall=60/27, down=28/11, enter=2.45, taunt=2., idle2=28/17, walk2=1.1464, hurt=.5)   # seconds, as the game knows them
# ---------------------------------------------------------------- the key drawings
O = mk(GUARD, drawn=1., two=0., saya=0., la=-88., lr=24., ls=-2., lopen=1., cam=14., lens=.5)
S1 = mk(O, F(25, -30, 14, 0, 1, 0, 8, 26), y=31, x=-14, yaw=58, st=-6, pitch=0, sb=2, lean=-25, bow=-4, ra=-19, rr=27.5, rs=0, sa=8, ss=2, hp=3, hy=10, hr=-4, rk=8, lk=30, re=16, cam=4.)
S2 = mk(O, F(28, 0, -46, 0, 33, 0, 16, 20, 6, 1), y=47.5, x=-3, yaw=44, st=36, pitch=0, sb=0, lean=-6., bow=-2., ra=176, rr=26, rs=0, sa=2, ss=-7, re=10, la=-50, lr=25, hp=2, hy=14, hr=-8, rk=6, lk=16)
# thrust: steps back, rocks right back on his heel with the whole pole behind his shoulders
TW = mk(O, F(6, -46, 26, 0, 3, 0, 8, 30), y=33, x=-37, yaw=80, st=-6, pitch=0, sb=0, lean=-32, bow=-10, ra=172, rr=22, rs=0, sa=0, ss=-6, re=20, la=-64, hp=6, hy=8, rk=16, lk=44)
TM = mk(O, F(20, -50, 6, -44, 4, -4), y=33, x=-24, yaw=46, st=4, pitch=14, sb=6, ra=80, rr=8, rs=4, sa=0, ss=2, re=40, la=-130, hp=2, hy=8, rk=14, lk=16, cam=6)
TC = mk(O, F(30, -52, 0, -66, 4, -8), y=26, x=-11, yaw=10, st=20, pitch=44, sb=12, ra=-1, rr=28.4, rs=0, sa=-3, ss=3, la=170, lr=26, ls=-4, hp=2, hy=8, rk=14, lk=6, cam=-8, lens=.55)
TH = mk(TC, y=23.5, x=-8, pitch=47, sb=15, sa=-4, la=150)
C['thrust'] = att([(0, S1), (3, mk(S1, F(15, -36, 10, 0), x=-20, y=39, lean=-10, yaw=66, ra=60, rr=14, sa=2)), (6, TW), (8, still(TW, lean=-4, x=-1.5, y=-1, hr=8)), (10, still(TW, lean=-3, x=-1, y=-1)), (12, still(TW, lean=-6, x=-2.4, y=-1.6, hr=5)), (16, still(TW, lean=-6.6, x=-2.8, y=-2, hr=5)),
    (17, mk(TM, drag=1)), (18, mk(TC, drag=1)), (19.4, TH), (31, still(TH, y=-.7, sb=1.5, la=-14)), (37, mk(S1, F(24, -31, 4, -10), x=-12, y=33, lean=8, bow=2, yaw=44, ra=-20, rr=18)), (42, still(S1, lean=-6, x=-3, hr=6)), (46, S1)], (18, 7, 22), (.55, .12, .5))
# sweep: the pole goes over and behind him, he sits down after it, and mows the ground
SW = mk(O, F(28, -26, 0, -34, 2, 0, 12, 44), y=24.5, x=-11, yaw=118, st=-20, pitch=16, sb=20, ra=200, rr=20, rs=2, az=158., el=-14., la=-30, lr=24, hp=6, hy=20, hr=6, rk=20, lk=58, cam=2., lens=.1)
SM = mk(O, F(30, -36, 0, -44, 3, -3), y=24.5, x=-11, yaw=62, st=-6, pitch=28, sb=16, ra=-70, rr=26, rs=6, az=92., el=-9., la=-160, lr=25, hp=2, hy=10, rk=24, lk=36, lens=.45)
SC = mk(O, F(30, -48, 0, -60, 4, -6), y=21, x=-10, yaw=12, st=22, pitch=40, sb=18, ra=-24, rr=28.4, rs=4, az=6., el=-12., la=150, lr=26, hp=-4, hy=8, rk=22, lk=10, cam=-10, lens=.55)
SH = mk(O, F(30, -48, 0, -60, 4, -6), y=21, x=-8, yaw=-46, st=-34, pitch=20, sb=16, ra=-4, rr=20, rs=-14, az=-164., el=-9., la=196, lr=26, hp=-2, hy=8, rk=22, lk=10, cam=4, lens=.5)      # it has gone all the way round him; he looks back over the shaft
SP = mk(SC, y=20, x=-9, yaw=-14, st=4, pitch=32, ra=-14, rr=27, rs=-6, az=-62., el=-10., la=176, cam=-4)
C['sweep'] = att([(0, S1), (4, mk(S1, F(16, -24, 4, 0), y=42, x=-13, yaw=80, lean=-8, ra=70, rr=24, az=0., el=80., hr=0)), (7, mk(SW, y=30, x=-12, yaw=100, ra=150, az=176., el=50.)), (9.5, SW), (12, still(SW, y=-1.5, st=-4, hr=-10)), (17, still(SW, y=-2, st=-6, az=5., hr=-12)), (18, still(SW, y=-1, yaw=-20, st=4, az=-30.)),
    (19, SM), (20, mk(SC, drag=1)), (21, mk(SP, drag=1)), (22.4, mk(SH, az=-150., el=-12.)), (23.6, still(SH, az=-6., y=-1, st=-3)), (34, still(SH, az=-4., y=-1.4, sb=1.5, la=-10)), (39.5, mk(S1, F(24, -34, 0, -20), y=33, x=-12, yaw=20, st=-10, lean=8, bow=2, ra=10, rr=18, az=-60., el=30.)), (45, still(S1, lean=-5, x=-2, hr=5)), (51, S1)], (20, 9, 23), (.55, .12, .5), world=True)
# lunge (second stance): folds down over his own knee until the pole lies along his back, then he and the pole leave the ground together
LW = mk(O, F(22, -33, 0, -58, 6, 0, 8, 12), y=26.5, x=-20, yaw=62, st=10, pitch=0, sb=0, lean=36, bow=8, ra=182, rr=27, rs=2, sa=2, ss=-4, re=14, la=-10, lr=25, hp=-6, hy=8, hr=0, rk=22, lk=26)
LP = mk(O, F(26, -36, -10, -70, 4, 0, 6, 6), y=36, x=-8, yaw=40, st=6, pitch=34, sb=6, ra=95, rr=9, rs=4, sa=2, ss=0, re=30, la=-150, hp=-4, hy=8, rk=12, lk=6, cam=0)
JV = mk(O, F(-12, -66, -50, -84, 30, 38), y=48, x=-16, yaw=10, st=14, pitch=62, sb=2, ra=2, rr=28.2, rs=0, sa=-4, ss=3, la=178, lr=26, hp=-14, hy=8, rk=8, lk=4, cam=-12, lens=.55)
LD = mk(O, F(30, -54, 0, -72, 4, -8), y=24, x=-11, yaw=0, st=26, pitch=38, sb=14, ra=-14, rr=28, rs=2, sa=-9, ss=4, la=160, lr=26, hp=0, hy=8, rk=22, lk=6, cam=-6, lens=.55)
C['lunge'] = att([(0, S2), (3, mk(S2, F(16, -14, -10, -10, 12, 0), y=48, x=-8, lean=-10, hr=6)), (7, mk(LW, y=28, x=-17, lean=26)), (8.6, LW), (11, still(LW, y=-1, lean=2, hr=6)), (17, still(LW, y=-1.6, x=-1.6, lean=4, hr=6)),
    (19, mk(LP, drag=1)), (20, mk(JV, drag=1)), (22, still(JV, y=2, x=2, la=8)), (25, still(JV, y=-4, x=3, pitch=-3, la=16)), (27.4, mk(LD, drag=1)), (29, still(LD, y=-2, sb=2)), (37, still(LD, y=-1.4, sb=3, la=-20)),
    (42, mk(S2, F(6, -20, 0, -40, 14, 0), x=-6, y=42, lean=16, bow=8, yaw=60, ra=150, rr=16, hr=0)), (46, still(S2, y=2.5, roll=5, hr=10, lean=-3)), (49, still(S2, roll=-3, hr=-6)), (52, S2)], (20, 9, 24), (.55, .12, .5))
# second-phase thrust: teeters on one leg, too far, then goes over like a felled pole and stops flat in the air
BW = mk(S2, F(30, 0, -14, 0, 27, 0, 12, 20, 6, 1), yaw=50, st=30, y=44, x=-9, pitch=0, sb=0, lean=-27, bow=-8, ra=172, rr=24, sa=-1, hp=8, hr=6, rk=8, lk=26, la=-40)
BF = mk(O, F(12, -8, 0, -40, 6, 3), y=45, x=2, yaw=56, st=2, pitch=30, sb=2, ra=110, rr=12, rs=2, sa=-6, ss=-2, re=40, la=-120, hp=4, hy=10, rk=20, lk=8, cam=2)
BC = mk(O, F(6, -46, 0, -84, 0, 52), y=43, x=-7, yaw=8, st=14, pitch=62, sb=8, ra=-10, rr=28.2, rs=0, sa=-14, ss=4, la=140, lr=26, hp=-8, hy=8, rk=14, lk=4, cam=-12, lens=.55)
C['atk_b'] = att([(0, S2), (3, still(S2, roll=7, hr=12, x=1, lean=5)), (6, still(BW, roll=-6, hr=-10)), (9, BW), (11, still(BW, lean=3, roll=4, hr=8)), (13.5, still(BW, lean=-5, x=-1, y=-1)), (18, still(BW, lean=-6, x=-1.6, y=-1.6, hr=5, rfy=3)), (20, mk(S2, F(14, 0, -10, -10, 12, 0), x=0, lean=12, hr=0, y=47)),
    (21, mk(BF, drag=1)), (22, mk(BC, drag=1)), (23.5, still(BC, y=-3, pitch=5, lfy=5, la=14)), (31, still(BC, y=-2.4, pitch=4, lfy=3, la=0, roll=3)), (35, still(BC, y=-2, pitch=2, lfy=1, la=-20, roll=-3)),
    (40, mk(O, F(8, -4, 0, -20, 0, 8), y=44, x=-2, yaw=40, st=0, pitch=20, sb=8, ra=80, rr=16, rs=0, sa=-6, ss=-4, la=-80, re=30, hp=2, hy=12, rk=16, lk=14)), (45, still(S2, roll=-5, hr=-9, y=1.5)), (49, S2)], (22, 8, 20), (.6, .14, .75))
# second-phase sweep: turns his back, sinks on the one leg until he sits on his heel, and comes round with the other one stretched out
PW = mk(O, F(-38, 0, -30, 0, 5, 0, 0, 0, 14, 1), rfw=60., lfw=24., y=21, x=-3, yaw=74, st=34, pitch=6, sb=6, lean=28, bow=14, ra=196, rr=26, rs=2, az=168., el=-6., la=-20, lr=25, hp=-2, hy=14, hr=6, rk=10, lk=40, re=20)
PM = mk(O, F(2, 0, 0, 0, 7, 0, 0, 0, 34, 1), rfw=60., lfw=40., y=20, x=-6, yaw=60, st=6, pitch=26, sb=20, ra=-80, rr=26, rs=6, az=88., el=-9., la=-120, lr=25, hp=0, hy=12, rk=10, lk=40, lens=.45)
PC = mk(O, F(40, 0, 10, 0, 7, 0, 0, 0, 5, -1), rfw=6., lfw=10., y=19, x=-4, yaw=14, st=16, pitch=14, sb=12, ra=-22, rr=28.4, rs=2, az=8., el=-8., la=160, lr=26, hp=-2, hy=8, rk=6, lk=26, cam=-8, lens=.55)
PH = mk(PC, rfy=4, y=19, x=-6, yaw=-40, st=-30, pitch=6, sb=8, ra=-4, rr=20, az=-162., el=-6., rs=-14, la=196, hy=6, cam=4)
SS2 = mk(S2, rfw=.35*44+16, lfw=.35*44-20)
C['atk_c'] = att([(0, SS2), (4, mk(SS2, F(4, 0, -20, 0, 34, 0, 0, 0, 14, 1), y=50, yaw=100, st=8, x=-1, rfw=60., lfw=24., hy=20, hr=6, pitch=-4)), (8, mk(PW, y=25, bow=8)), (10, PW), (12, still(PW, y=-1.5, st=4, hr=-14)), (18, still(PW, y=-2.6, st=8, az=6., hr=-16, lean=3)),
    (20, still(mk(PW, F(-32, 0, 0, 0, 9, 0, 0, 0, 24, 1)), yaw=14, az=-30., st=-10, hr=-6)), (21, mk(PM, ra=280, drag=1)), (22, mk(PC, ra=334, drag=1)), (23, mk(PC, ra=344, yaw=-12, st=0, rr=26, rs=-6, az=-66., cam=-2)), (24.4, mk(PH, ra=356, az=-150.)), (25.6, still(mk(PH, ra=356), az=-6., st=-3, y=-.6)), (34, still(mk(PH, ra=356), az=-4., y=-.8, sb=2, la=-14, rfy=-1.5)),
    (40, mk(SS2, F(26, 0, -20, 0, 18, 0, 30, 20, 6, 1), y=36, x=-4, yaw=30, st=0, az=-60., el=40., ra=440-360, rr=16, la=80)), (44, still(SS2, y=2.5, roll=5, hr=10)), (47, still(SS2, roll=-3, hr=-5)), (49, SS2)], (22, 9, 19), (.7, .16, .85), world=True)
for d in C['atk_c']['poses']: d['ra'] = d['ra'] if d['ra'] < 300 else d['ra']-360
W = 150.
for k in ('thrust', 'sweep', 'lunge', 'atk_b', 'atk_c'): C[k]['vel'] = W     # he throws himself into the wind of it: the straw streams back
# ---------------------------------------------------------------- standing, walking: wind in a field
def f(d, p, w):
    q = w(1)+.45*w(2, .9); d['lean'] += 1.7*q; d['x'] -= .9*q; d['sa'] -= 1.2*w(1, 1.1); d['ra'] += 1.4*w(1, .8); d['la'] += 9*w(1, .6)+4*w(2); d['hr'] += 2.5*w(1, 1.6); d['y'] -= .5+.5*w(1, 1.3); d['rfp'] += 2*q
C['idle'] = loop(S1, 26, C0['idle'], f)
def f(d, p, w):
    q = w(1)+.5*w(2, 1.2); d['lean'] += 3.6*q; d['pitch'] += 1.6*w(1, 1.2); d['rfy'] += 2.5*w(1, 2.); d['rfx'] += 1.6*w(2, .5); d['hr'] += 8*w(1, 1.5); d['x'] += 1.1*q; d['sa'] += 2.2*w(1, .5); d['la'] += 14*w(1, .9); d['y'] -= .6+.6*w(2)
C['idle2'] = loop(S2, 28, C0['idle2'], f)
def walk():
    """legs like two stakes; the body rocks over them all of a piece"""
    from gaits import stroll; up = {k: S1[k] for k in ('ra', 'rr', 'rs', 'sa', 'ss', 're', 'le', 'two', 'drawn', 'saya', 'lopen', 'lr', 'ls', 'hp', 'hy', 'cam', 'lens')}
    def fn(p, d):
        c, s_ = np.cos(2*np.pi*p), np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.12))
        return dict(up, x=0., yaw=54-8*c, **{q: v for q, v in bend(dict(yaw=54-8*c, st=-6+6*c, pitch=0., roll=3*s_, sb=0., sr=0., lean=-2+2.5*c2, bow=2)).items() if q in ('pitch', 'roll', 'sb', 'sr')}, st=-6+6*c, hr=-4-7*np.sin(2*np.pi*(p-.1)), ra=S1['ra']+2*c2, sa=S1['sa']+2.5*np.cos(4*np.pi*(p-.25)), la=-80+18*c)
    P, c = stroll(LOOKS['ono']['B'], fn, S=108, T=1.0, y=.6, lift=.7, heel=16, push=-46); return clip(P, vel=60., **c)
C['walk'] = walk()
def hop():
    """one leg, the pole across his shoulders: a long hop, a short hop, never the same twice running"""
    from gaits import picks, WALKHELD, CLOTH
    n = 48; S = 96.; out = []; T = [(0., .24, .29), (.53, .25, .22)]          # (lands at, stands for, flies for) of the loop
    for i in range(n):
        p = i/n; d = dict(REST, **S2)
        for j, (t0, a, b) in enumerate(T):
            u = p-t0
            if 0 <= u < a:
                q = u/a; w = np.sin(np.pi*q)**.8; d['lfx'] = 1.5+S*(a/2-u); d['y'] = 47-(9 if j == 0 else 6)*w; d['pitch'] = 6*w; d['sb'] = 6*w; d['x'] = -1.5+3*q; d['lfp'] = -26*max(0, q-.6)/.4; d['rfx'] = 28+2*w; d['rfy'] = 32-9*w; d['hp'] = 3+5*w; d['la'] = -58-10*w; d['sa'] = 2-4*w; d['hr'] = (-8 if j else 8)*np.cos(np.pi*q)
            elif a <= u < a+b:
                q = (u-a)/b; h = np.sin(np.pi*q); d['lfx'] = 1.5+S*(-a/2+(a/2+T[1-j][1]/2)*(q*q*(3-2*q))); d['lfy'] = (10 if j == 0 else 6)*h; d['y'] = 47+(11 if j == 0 else 6)*h; d['pitch'] = -8*h; d['sb'] = -6*h; d['lfp'] = -26*(1-q)-14*h+8*q*(1-h); d['rfx'] = 28-3*h; d['rfy'] = 32+9*h; d['hp'] = 3-6*h; d['la'] = -58+34*h; d['sa'] = 2+6*h; d['x'] = 1.5-3*q; d['hr'] = (8 if j else -8)*np.cos(np.pi*q)
        out.append(d)
    return clip(out, loop=True, stride=S, dur=C0['walk2'], vel=60., at=picks(n, WALKHELD, 1.), cloth=CLOTH)
C['walk2'] = hop()
# ---------------------------------------------------------------- struck
RK = mk(S1, F(20, -24, 34, 0, 18, 0), y=41, x=-22, yaw=54, pitch=0, sb=0, lean=-34, bow=-8, ra=24, rr=26, sa=38, la=-20, hp=-26, hr=10)
C['stun'] = one([(0, mk(RK, F(24, -24, 20, 0, 8, 0), lean=-26, x=-20)), (2, RK), (4, still(RK, lean=-7, x=-2, la=20)), (8, still(RK, lean=-8, x=-2.4, hr=-14, la=30)), (12, mk(S1, lean=4, x=-9, y=32, sa=-8, hp=16, hr=0)), (15, S1)], 16, C0['stun'])
LM = mk(O, F(16, -28, 0, -20), y=33, x=-16, yaw=46, st=6, pitch=0, sb=4, lean=20, bow=24, ra=-98, rr=25, rs=4, sa=-14, ss=16, la=-84, hp=34, hr=10, hy=20, rk=30, lk=34, cam=8)
# the pole saves him: its butt goes into the ground behind and he hangs on it, stiff as a plank
HU = mk(O, F(18, -26, 34, 0, 18, 0, 8, 26), y=39, x=-23, yaw=54, st=-6, pitch=0, sb=0, lean=-40, bow=-6, ra=-24, rr=20, rs=6, sa=55, ss=0, re=30, la=-20, hp=-16, hy=12, hr=10, rk=8, lk=30, cam=4)
C['hurt'] = one([(0, mk(HU, lean=-22, y=41, x=-20, sa=34, mood=1., hr=18, hp=-26)), (1.6, mk(HU, mood=1.)), (3, still(HU, lean=-5, y=-1.6, x=-1.6, sa=3, mood=1., hr=-6, la=16)), (6, still(HU, lean=-3, y=-1, x=-1, sa=2, mood=1., hr=4)), (9.6, still(HU, lean=-5, y=-1.8, x=-1.6, sa=3, mood=1., hr=-2)), (12, mk(S1, F(24, -28, 20, 0, 6, 0), y=38, x=-14, lean=-10, ra=0, sa=30, hp=2, hr=0, la=-60, mood=.4)), (14, still(S1, lean=5, x=2, sa=-7, y=-1)), (17, mk(S1, mood=0.))], 18, C0['hurt'])
GD = mk(O, F(10, -38, 0, -40), y=31, x=-17, yaw=74, st=-10, pitch=0, sb=2, lean=27, bow=4, ra=-20, rr=26, rs=4, sa=86, ss=0, la=-100, hp=6, hy=10, hr=6, rk=18, lk=14, re=30, cam=6)
C['guard'] = one([(0, S1), (2.4, mk(GD, y=35, lean=14, ra=0, sa=70)), (3.6, still(GD, y=-1.6, sa=5, lean=4)), (6, GD)], 7, C0['guard'])
C['block'] = one([(0, still(GD, x=-7, lean=-16, sa=17, ra=6, hp=-8)), (1.5, still(GD, x=-11, lean=-26, y=2, sa=24, ra=12, hp=-12, hr=-14)), (5, still(GD, x=-10.4, lean=-25, y=1.6, sa=22, ra=11, hp=-10, hr=-10)), (8, still(GD, x=1.5, lean=4, y=-1.5, sa=-4)), (10, GD)], 11, C0['block'])
OP = mk(O, F(8, -30, 0, -66), y=27.5, x=-15, yaw=50, st=4, pitch=0, sb=4, lean=30, bow=26, ra=2, rr=27, rs=0, sa=78, ss=4, la=-88, hp=30, hy=20, hr=10, rk=36, lk=22, re=30, cam=8)
C['openin'] = one([(0, mk(RK, F(18, -24, 14, 0, 4, 0), lean=-18, ra=50, sa=100)), (3, still(RK, lean=-10, x=-4, ra=50, sa=86, la=60, hr=10)), (6, still(RK, lean=-11, x=-4.6, ra=54, sa=90, la=66, hr=-10)), (10, still(OP, y=6, x=-3, lean=-14, bow=-14, hp=-30)), (12.4, still(OP, y=-3, bow=6, hp=10)), (15, OP)], 16, C0['openin'])
def f(d, p, w): q = w(1); d['bow'] -= 4*q; d['y'] += 1.1*q; d['hp'] -= 5*w(1, .7); d['hr'] += 6*w(1, 1.4); d['x'] += .8*w(1, .3); d['ra'] -= 1.5*q; d['la'] += 5*w(1, .9)
C['open'] = loop(OP, 22, C0['open'], f)
# ---------------------------------------------------------------- scenes
XX = mk(S2, F(3, -1, -8, 0, 13, 0, 40, 20, 8, 1), rk=60, lk=20, y=50, x=1, yaw=88, st=0, lean=0, bow=0, ra=178, rr=27, sa=0, ss=-3, la=-14, lr=26, hp=52, hy=84, hr=16)      # dead straw: nobody is home
TP = mk(S2, F(4, 0, -46, 0, 22, 0, 40, 20, 8, 1), y=46.5, x=16, yaw=78, st=0, pitch=0, sb=0, lean=34, bow=2, ra=172, rr=26, sa=-30, ss=-6, la=0, hp=-10, hy=12, hr=0, rk=30, lk=6)
C['enter'] = one([(0, XX), (7, still(XX, roll=1.6, hr=3)), (14, still(XX, roll=-1.2, hr=-2)), (15.6, mk(XX, hp=-4, hy=16, hr=-14)), (21, mk(XX, hp=-3, hy=14, hr=-17)), (22.5, mk(XX, hp=0, hy=12, hr=6)), (25, still(mk(XX, hp=0, hy=12, hr=6), pitch=4, x=2)),
    (28.5, mk(TP, F(4, 0, -20, 0, 14, 0, 40, 20, 8, 1))), (30, still(TP, lean=6, x=2, y=-1)), (33, still(TP, lean=7, x=2.4, y=-1.4)), (35, mk(O, F(30, -8, 10, -30, 4, 4), y=38, x=8, yaw=40, pitch=22, sb=8, ra=100, rr=20, sa=70, la=-60, hp=0, hy=10, rk=14, lk=10, cam=8)),
    (36.4, mk(TC, F(32, -28, 0, -50), y=27, x=-5, sa=-14, ss=-34, ra=-14, cam=2, la=120)), (41, still(mk(TC, F(32, -28, 0, -50), y=26, x=-5, sa=-14, ss=-34, ra=-14, cam=2, la=-60), sb=2)), (45, mk(S1, F(24, -27, 8, 0), x=-10, y=37, lean=-8, sa=16)), (47.4, still(S1, lean=-5, x=-2, hr=6)), (50, S1)], 51, C0['enter'])
# leans on his pole like a farmer at noon, looks down at the empty sleeve, shrugs it, and looks up again
FM = mk(O, F(9, -7, 0, 0, 0, 0, 22, 30), y=49, x=-9, yaw=52, st=0, pitch=0, sb=2, lean=9, bow=6, ra=-60, rr=26, rs=0, sa=93, ss=0, la=-86, lr=25, hp=4, hy=14, rk=8, lk=12, re=30, cam=8)
C['taunt'] = one([(0, S1), (4, mk(FM, F(16, -18), y=44, x=-12, lean=-6, bow=0, ra=20, sa=60)), (7, still(FM, y=-1.5, bow=3)), (9, FM), (13, mk(FM, hy=66, hp=26, hr=10)), (16, mk(FM, hy=66, hp=28, hr=12, y=48.6)), (18, mk(FM, hy=66, hp=22, hr=8, la=-8, lr=26, sr=-5)), (20, mk(FM, hy=66, hp=26, hr=10, la=-70, sr=0)), (22, mk(FM, hy=62, hp=22, hr=8, la=2, lr=26, sr=-6)), (25, mk(FM, hy=62, hp=24, hr=10, la=-86)),
    (27, mk(FM, hy=10, hp=-4, hr=-6)), (33, mk(FM, hy=10, hp=-5, hr=-8, y=48.5)), (36, mk(S1, F(20, -24, 8, 0), y=40, x=-14, lean=-10, ra=0, sa=30)), (39, S1)], 40, C0['taunt'])
# half beaten: knocked off his feet, one great hop back, lands on the one leg and lets the pole fall across his shoulders
AIR = mk(S2, F(6, -14, -40, -50, 40, 26), y=62, x=-6, yaw=60, st=0, pitch=0, sb=0, lean=-18, bow=-14, ra=120, rr=24, sa=30, ss=-4, la=10, hp=8, hr=10, rk=40, lk=30)
SNK = mk(O, F(36, 0, 16, 0, 9, 0, 6, 20, 5, 1), y=20.5, x=-8, yaw=52, st=30, lean=-10, bow=-2, pitch=0, sb=0, ra=176, rr=26, rs=0, sa=3, ss=-6, re=10, la=-40, lr=25, hp=26, hy=14, hr=10, rk=8, lk=40)
C['shift'] = one([(0, mk(RK, lean=-22, x=-18)), (2, RK), (4, still(RK, lean=-6, hr=10)), (7, mk(O, F(12, -20, 0, -20), y=26, x=-12, yaw=56, pitch=16, sb=12, ra=-120, rr=20, sa=20, la=-100, hp=8, hy=14, rk=30, lk=30)), (9, mk(AIR, y=50, lean=4)), (12, AIR), (16, still(AIR, y=1, sa=40, la=20)), (19, mk(S2, F(32, 0, 0, 8, 20, 4, 6, 20, 5, 1), y=44, x=-5, sa=24)), (20.5, mk(SNK, y=27, x=-6)), (22, SNK), (29, still(SNK, y=-.8, bow=2, hr=-6)),
    (31, mk(SNK, hp=-8, hr=-10, hy=14)), (35, still(mk(SNK, hp=-8, hr=-10, hy=14), y=.6)), (39, still(S2, y=2.6, roll=5, hr=10)), (42, still(S2, roll=-3.4, hr=-7)), (44, S2)], 45, C0['shift'])
DN = mk(O, F(6, -24, 0, -82, 0, 0), y=24, x=-13, yaw=48, st=4, pitch=0, sb=4, lean=18, bow=26, ra=-3, rr=26, rs=0, sa=89, ss=0, la=-90, lr=24, hp=22, hy=18, hr=6, rk=26, lk=16, re=36, cam=8)
C['fall'] = one([(0, mk(RK, lean=-24, x=-18, mood=1.)), (3, mk(RK, lean=-42, x=-27, mood=1., la=20)), (8, still(mk(RK, lean=-44, x=-28, mood=1., la=26), hr=-16)), (12, mk(LM, mood=1., lean=16, bow=20, hp=20)), (15, mk(FM, F(8, -20), y=43, x=-14, lean=18, bow=16, hp=24, hr=8, mood=.6)), (25, still(mk(FM, F(8, -20), y=42, x=-14, lean=18, bow=18, hp=26, hr=10, mood=.4), roll=2)), (30, still(DN, y=5, bow=-8, hp=-14)), (32, still(DN, y=-1.6, bow=4)), (36, still(DN, hp=-18, bow=-10)), (44, still(DN, hp=-20, bow=-10)), (54, DN), (59, DN)], 60, C0['fall'])
def f(d, p, w): q = w(1); d['bow'] -= 2.2*q; d['y'] += .5*q; d['hp'] -= 2.5*w(1, .8); d['la'] += 3*w(1, 1.); d['hr'] += 1.5*w(1, 1.3)
C['down'] = loop(DN, 28, C0['down'], f)
# over backwards, all of a piece, flat as a cross
FL = mk(O, F(25, 6, 60, 50, 1, 1), y=8.2, x=-22, yaw=46, pitch=-85, sb=2, st=0, ra=160, rr=27, rs=12, sa=177, ss=-40, la=150, lr=26, hp=-88, hr=0, rk=10, lk=10, mood=1.)
C['die1'] = one([(0, mk(RK, lean=-22, x=-18, mood=1.)), (3, mk(RK, F(24, -22, 40, 0, 26, 0), lean=-40, x=-26, la=60, mood=1.)), (8, still(mk(RK, F(24, -22, 44, 0, 28, 0), lean=-43, x=-27, la=80, mood=1.), hr=-14)), (13, mk(FL, F(16, -14, 50, 10, 24, 0), y=33, pitch=-58, x=-30, ra=70, sa=90, la=80, hp=-50)), (17, mk(FL, F(18, 4, 60, 40, 16, 2), y=11, pitch=-82, ra=130, sa=150)), (18, FL), (20.5, still(FL, y=3, pitch=5, rfy=7, la=-12, ra=-8)), (23, FL), (33, still(FL, hr=9))], 34, C0['die1'], hop=0.)
# hangs on the pole, then the pole is all that was holding him
FD = mk(O, F(-57, -59, -86, -88, 1, 1), y=11.5, x=-7, yaw=34, st=0, pitch=85, sb=3, ra=5, rr=27, rs=6, sa=-9, ss=-46, la=-30, lr=20, ls=2, hp=84, hr=0, rk=10, lk=10, mood=1.)
C['die2'] = one([(0, mk(RK, lean=-20, x=-18, mood=1.)), (3, mk(RK, lean=-32, x=-23, mood=1.)), (7, mk(LM, mood=1., lean=20, bow=26, hp=30)), (11, mk(OP, mood=1.)), (13, still(mk(OP, mood=1.), y=-1, bow=3)), (24, still(mk(OP, mood=1.), y=-1.6, bow=5, hr=-14)), (28, still(mk(OP, F(2, -34, -30, -80), mood=1.), y=-1, x=4, lean=8, sa=-14)), (33, mk(FD, F(-46, -52, -80, -84), y=17, x=0, pitch=62, sb=12, ra=0, sa=30, hp=60)), (36, FD), (37.6, still(FD, y=1.6, pitch=-3, sa=3)), (40, FD), (45, FD)], 46, C0['die2'], hop=0.)
for k in ('die1', 'die2', 'fall'): C[k]['hold'] = True
finish(C, two=0., saya=0.)
if __name__ == '__main__': tips(C, LOOKS['ono']['blade'], LOOKS['ono']['B'])
