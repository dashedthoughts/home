"""Ono, the scarecrow of the terraces, redrawn to the anime bar.
Stiff as the pole he hung on for ten years, then suddenly not. First stance: a stake the wind has pushed over backwards, spear laid out over a long front leg.
Second stance: the scarecrow itself, one leg, the spear across his shoulders like the bar of the cross. He rocks, topples, hops, and never bends when you expect it."""
from clips_ren import *
from clips_foes import LOOKS as _L
from cam import project
LOOKS = dict(ono=dict(_L['ono'], blade=74., butt=52., cape=40.))   # the hand moved up the pole, so that the whole thrust stays on the sheet
ALL = dict(ono={}); C = ALL['ono']

# ---------------------------------------------------------------- tools (also used by clips_k_shizu)
def azel(sa, ss):
    s = [np.cos(sa*D2R)*np.cos(ss*D2R), np.sin(sa*D2R)*np.cos(ss*D2R), np.sin(ss*D2R)]
    return float(np.arctan2(s[2], s[0])/D2R), float(np.arcsin(np.clip(s[1], -1, 1))/D2R)
def still(d, **k): return mk(d, **{q: d.get(q, REST.get(q, 0.))+v for q, v in k.items()})   # the same drawing a breath later
def key(keys, n, hop=1., lag=None, world=False):
    """keys: [(frame, whole pose)]. Angles may be given as az, el (weapon bearing on the ground, height) and rfw, lfw (foot bearing in the world).
    A foot that changes its place between two keys is picked up and set down, never dragged, unless the key says drag=1."""
    if world:
        for _, d in keys:
            if 'az' not in d: d['az'], d['el'] = azel(d['sa'], d['ss'])
    keys = [(t, dict(REST, **d)) for t, d in keys]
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
    return P
def att(keys, ns, ts, **k): return dict(clip(key(keys, sum(ns), **k), seg=[(a, b) for a, b in zip(ns, ts)]), seg3=list(ns), ev=ns[0])
def one(keys, n, dur, **k): return clip(key(keys, n, **k), dur=dur)
def loop(base, n, dur, fn, **k):
    out = []
    for i in range(n): d = dict(REST, **base); fn(d, i/n, lambda a, h=1, ph=0.: a*np.sin(2*np.pi*(h*i/n)-ph)); out.append(d)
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

# ---------------------------------------------------------------- the key drawings
O = mk(GUARD, drawn=1., two=0., saya=0., la=-88., lr=24., ls=-2., lopen=1., cam=14., lens=.5)
S1 = mk(O, F(24, -27, 14, 0, 1, 0, 8, 26), y=32, x=-15, yaw=60, st=-6, pitch=-21, sb=-6, ra=-20, rr=27, rs=0, sa=7, ss=2, hp=3, hy=10, hr=-4, rk=8, lk=34, re=16, cam=4.)
S2 = mk(O, F(12, 0, -34, 0, 25, 0, 30, 20, 8, 1), y=47.5, x=-2, yaw=82, st=0, pitch=2, sb=2, ra=176, rr=26, rs=0, sa=2, ss=-7, re=10, la=-60, lr=24, hp=2, hy=20, hr=-8, rk=60, lk=20)
# thrust: steps back, rocks right back on his heel with the whole pole behind his shoulders
TW = mk(O, F(6, -46, 26, 0, 3, 0, 8, 30), y=33, x=-37, yaw=80, st=-6, pitch=-25, sb=-8, ra=172, rr=22, rs=0, sa=0, ss=-6, re=20, la=-64, hp=6, hy=8, rk=16, lk=44)
TM = mk(O, F(20, -50, 6, -44, 4, -4), y=33, x=-24, yaw=46, st=4, pitch=14, sb=6, ra=80, rr=8, rs=4, sa=0, ss=2, re=40, la=-130, hp=2, hy=8, rk=14, lk=16, cam=6)
TC = mk(O, F(30, -52, 0, -66, 4, -8), y=26, x=-11, yaw=10, st=20, pitch=44, sb=12, ra=-1, rr=28.4, rs=0, sa=-3, ss=3, la=170, lr=26, ls=-4, hp=2, hy=8, rk=14, lk=6, cam=-8, lens=.55)
TH = mk(TC, y=23.5, x=-8, pitch=47, sb=15, sa=-4, la=150)
C['thrust'] = att([(0, S1), (3, mk(S1, F(15, -36, 10, 0), x=-20, y=39, pitch=-10, yaw=66, ra=60, rr=14, sa=2)), (6, TW), (8, still(TW, pitch=-4, x=-1.5, y=-1, hr=8)), (10, still(TW, pitch=-3, x=-1, y=-1)), (12, still(TW, pitch=-6, x=-2.4, y=-1.6, hr=5)), (16, still(TW, pitch=-6.6, x=-2.8, y=-2, hr=5)),
    (17, mk(TM, drag=1)), (18, mk(TC, drag=1)), (19.4, TH), (31, still(TH, y=-.7, sb=1.5, la=-14)), (37, mk(S1, F(24, -31, 4, -10), x=-12, y=33, pitch=8, sb=2, yaw=44, ra=-20, rr=18)), (42, still(S1, pitch=-6, x=-3, hr=6)), (46, S1)], (18, 7, 22), (.55, .12, .5))
# sweep: the pole goes over and behind him, he sits down after it, and mows the ground
SW = mk(O, F(22, -30, 0, -20, 2, 0, 12, 44), y=19, x=-24, yaw=118, st=-20, pitch=16, sb=20, ra=205, rr=26, rs=0, az=192., el=-6., la=-30, lr=24, hp=6, hy=20, hr=6, rk=20, lk=52)
SM = mk(O, F(26, -34, 0, -40, 3, -3), y=20, x=-16, yaw=62, st=-6, pitch=28, sb=16, ra=-70, rr=26, rs=6, az=92., el=-9., la=-160, lr=25, hp=2, hy=10, rk=24, lk=36, lens=.45)
SC = mk(O, F(30, -48, 0, -60, 4, -6), y=19, x=-10, yaw=12, st=22, pitch=40, sb=18, ra=-24, rr=28.4, rs=4, az=6., el=-12., la=150, lr=26, hp=-4, hy=8, rk=22, lk=10, cam=-10, lens=.55)
SH = mk(SC, y=17.5, x=-8, yaw=-14, st=34, ra=-30, rr=27, rs=-6, az=-38., el=-9., la=196, cam=0)
C['sweep'] = att([(0, S1), (4, mk(S1, F(16, -24, 4, 0), y=42, x=-13, yaw=80, pitch=-8, ra=70, rr=24, az=0., el=80., hr=0)), (7, mk(SW, y=27, x=-22, yaw=100, ra=150, az=180., el=40.)), (9.5, SW), (12, still(SW, y=-1.5, st=-4, hr=-10)), (17, still(SW, y=-2, st=-6, az=5., hr=-12)), (18, still(SW, y=-1, yaw=-20, st=4, az=-30.)),
    (19, SM), (20, mk(SC, drag=1)), (21, mk(SC, yaw=0, st=28, az=-18., cam=4)), (22.4, SH), (33, still(SH, y=-.6, sb=2, la=-12)), (39, mk(S1, F(24, -34, 0, -20), y=31, x=-12, yaw=34, pitch=10, sb=8, ra=-24, rr=22, az=-8., el=0.)), (45, still(S1, pitch=-5, x=-2, hr=5)), (51, S1)], (20, 9, 23), (.55, .12, .5), world=True)
# lunge (second stance): folds down over his own knee until the pole lies along his back, then he and the pole leave the ground together
LW = mk(O, F(10, -30, 0, -52, 0, 0, 14, 10), y=21, x=-26, yaw=70, st=-4, pitch=36, sb=26, ra=168, rr=22, rs=2, sa=3, ss=-5, re=24, la=-110, hp=0, hy=10, rk=22, lk=20)
LP = mk(O, F(12, -36, -56, -74, 2, 0, 6, 6), y=37, x=-14, yaw=40, st=6, pitch=42, sb=10, ra=95, rr=9, rs=4, sa=2, ss=0, re=30, la=-150, hp=-4, hy=8, rk=12, lk=6, cam=0)
JV = mk(O, F(-38, -58, -70, -80, 32, 40), y=46, x=-18, yaw=14, st=10, pitch=68, sb=6, ra=2, rr=28.2, rs=0, sa=-4, ss=3, la=178, lr=26, hp=-14, hy=8, rk=10, lk=6, cam=-12, lens=.55)
LD = mk(O, F(28, -54, 0, -72, 4, -8), y=22, x=-12, yaw=0, st=26, pitch=50, sb=16, ra=-14, rr=28, rs=2, sa=-9, ss=4, la=160, lr=26, hp=0, hy=8, rk=22, lk=6, cam=-6, lens=.55)
C['lunge'] = att([(0, S2), (3, mk(S2, F(12, -8, 0, 0, 12, 0), y=50, x=-6, pitch=-8, hr=6)), (7, mk(LW, y=25, x=-22)), (9, LW), (11, still(LW, y=-1.2, sb=2, hr=8)), (17, still(LW, y=-2, x=-2, sb=4, hr=8)),
    (19, mk(LP, drag=1)), (20, mk(JV, drag=1)), (22, still(JV, y=2, x=2, la=8)), (25, still(JV, y=-4, x=3, pitch=-3, la=16)), (27.4, mk(LD, drag=1)), (29, still(LD, y=-2, sb=2)), (37, still(LD, y=-1.4, sb=3, la=-20)),
    (42, mk(S2, F(6, -20, 0, -40, 14, 0), x=-6, y=42, pitch=16, sb=8, yaw=60, ra=150, rr=16, hr=0)), (46, still(S2, y=2.5, roll=5, hr=10, pitch=-3)), (49, still(S2, roll=-3, hr=-6)), (52, S2)], (20, 9, 24), (.55, .12, .5))
# second-phase thrust: teeters on one leg, too far, then goes over like a felled pole and stops flat in the air
BW = mk(S2, F(4, 0, -20, 0, 33, 0, 20, 20, 8, 1), y=45, x=-9, pitch=-24, sb=-9, ra=172, rr=24, sa=-1, hp=8, hr=6, rk=50, lk=26, la=-40)
BF = mk(O, F(12, -8, 0, -40, 6, 3), y=45, x=2, yaw=56, st=2, pitch=30, sb=2, ra=110, rr=12, rs=2, sa=-6, ss=-2, re=40, la=-120, hp=4, hy=10, rk=20, lk=8, cam=2)
BC = mk(O, F(6, -46, 0, -84, 0, 52), y=43, x=-7, yaw=8, st=14, pitch=62, sb=8, ra=-10, rr=28.2, rs=0, sa=-14, ss=4, la=140, lr=26, hp=-8, hy=8, rk=14, lk=4, cam=-12, lens=.55)
C['atk_b'] = att([(0, S2), (3, still(S2, roll=7, hr=12, x=1, pitch=5)), (6, still(BW, roll=-6, hr=-10)), (9, BW), (11, still(BW, pitch=3, roll=4, hr=8)), (13.5, still(BW, pitch=-5, x=-1, y=-1)), (18, still(BW, pitch=-6, x=-1.6, y=-1.6, hr=5, rfy=3)), (20, mk(S2, F(14, 0, -10, -10, 12, 0), x=0, pitch=12, hr=0, y=47)),
    (21, mk(BF, drag=1)), (22, mk(BC, drag=1)), (23.5, still(BC, y=-3, pitch=5, lfy=5, la=14)), (31, still(BC, y=-2.4, pitch=4, lfy=3, la=0, roll=3)), (35, still(BC, y=-2, pitch=2, lfy=1, la=-20, roll=-3)),
    (40, mk(O, F(8, -4, 0, -20, 0, 8), y=44, x=-2, yaw=40, st=0, pitch=20, sb=8, ra=80, rr=16, rs=0, sa=-6, ss=-4, la=-80, re=30, hp=2, hy=12, rk=16, lk=14)), (45, still(S2, roll=-5, hr=-9, y=1.5)), (49, S2)], (22, 8, 20), (.6, .14, .75))
# second-phase sweep: turns his back, sinks on the one leg until he sits on his heel, and comes round with the other one stretched out
PW = mk(O, F(-22, 0, 0, 0, 9, 0, 0, 0, 14, 1), rfw=150., lfw=120., y=25, x=-7, yaw=190, st=22, pitch=20, sb=18, ra=200, rr=25, rs=0, az=196., el=-4., la=-30, lr=24, hp=4, hy=40, hr=8, rk=10, lk=40, re=20)
PM = mk(O, F(6, 0, 0, 0, 6, 0, 0, 0, 24, 1), rfw=60., lfw=70., y=20, x=-6, yaw=80, st=0, pitch=26, sb=20, ra=-80, rr=26, rs=6, az=88., el=-9., la=-120, lr=25, hp=0, hy=12, rk=10, lk=40, lens=.45)
PC = mk(O, F(34, 0, 10, 0, 7, 0, 0, 0, 5, -1), rfw=6., lfw=10., y=17.5, x=-9, yaw=14, st=16, pitch=30, sb=18, ra=-26, rr=28.4, rs=2, az=8., el=-8., la=160, lr=26, hp=-2, hy=8, rk=6, lk=26, cam=-8, lens=.55)
PH = mk(PC, rfy=5, y=16.5, x=-9, yaw=-18, st=34, az=-50., el=-4., rs=-6, la=196, hy=6, cam=2)
SS2 = mk(S2, rfw=.35*82+30, lfw=.35*82-20)
C['atk_c'] = att([(0, SS2), (4, mk(SS2, F(-6, 0, -20, 0, 20, 0, 0, 0, 14, 1), y=50, yaw=130, st=8, x=-1, rfw=100., lfw=70., hy=60, hr=6)), (8, mk(PW, y=30, yaw=176)), (10, PW), (12, still(PW, y=-1.5, st=4, hr=-14)), (18, still(PW, y=-2.6, st=8, az=6., hr=-16)),
    (20, mk(PW, F(-14, 0, 0, 0, 8, 0, 0, 0, 20, 1), y=22, yaw=140, st=4, rfw=110., lfw=90., az=150., ra=250, hy=20, hr=0)), (21, mk(PM, ra=280, drag=1)), (22, mk(PC, ra=334, drag=1)), (23, mk(PC, ra=334, yaw=-2, st=26, az=-22., cam=-2)), (24.4, mk(PH, ra=330)), (34, still(mk(PH, ra=330), y=-.8, sb=3, la=-14, rfy=-2)),
    (40, mk(SS2, F(14, 0, -20, 0, 16, 0, 30, 20, 8, 1), y=36, x=-3, yaw=50, st=0, pitch=14, sb=8, az=0., el=20., ra=250, rr=14, la=80)), (44, still(SS2, y=2.5, roll=5, hr=10)), (47, still(SS2, roll=-3, hr=-5)), (49, SS2)], (22, 9, 19), (.7, .16, .85), world=True)
for d in C['atk_c']['poses']: d['ra'] = d['ra'] if d['ra'] < 300 else d['ra']-360
W = 150.
for k in ('thrust', 'sweep', 'lunge', 'atk_b', 'atk_c'): C[k]['vel'] = W     # he throws himself into the wind of it: the straw streams back
finish(C, two=0., saya=0.)
if __name__ == '__main__': tips(C, LOOKS['ono']['blade'], LOOKS['ono']['B'])
