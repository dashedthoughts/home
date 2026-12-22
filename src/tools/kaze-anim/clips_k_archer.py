"""The archer: cold, side on, legs planted like a gate. He never hurries; the full draw is the picture and he knows it."""
from foekit import *
from clips_foes import LOOKS as L_
LOOK = L_['archer']; w = 'archer'
f = lambda *a, **k: fit(mk(*a, **k), w)
lg = lambda front, *a, back='r', **k: LG(mk(*a, **k), w, front, back)
G = lg(25, full(F(-28, 26, 0, 0, 0, 0, 40, 6), y=40, x=0, yaw=84, st=-4, pitch=4, sb=-4, hp=-2, hy=16, two=0., saya=0., lopen=0., ra=-118, rr=20, rs=2, re=16, la=-38, lr=27, ls=0, le=8, sa=-34, ss=0, rk=20, lk=20))
NOCK = lg(22, G, y=42, x=-2, yaw=76, st=0, pitch=12, sb=10, hp=16, hy=20, la=-22, lr=20, ra=-30, rr=16, rs=-4, re=30, sa=-20, draw=.12, arrow=1.)
LIFT = f(G, F(-20, 20, 0, 0, 0, 0, 40, 6), y=47, x=-2, yaw=86, st=-4, pitch=-6, sb=-10, la=56, lr=28, ra=62, rr=22, rs=-4, re=44, sa=10, hp=-10, hy=12, draw=.2, arrow=1.)
FULL = f(G, F(-24, 38, 0, 0, 0, 0, 40, 4), y=32, x=-9, yaw=88, st=0, pitch=-10, sb=-8, la=4, lr=29, ls=0, ra=172, rr=11, rs=0, re=74, sa=0, hp=6, hy=8, draw=1., arrow=1., rk=44, lk=10, lens=.62, cam=18.)
LOOSE_ = mk(FULL, arrow=0., draw=0., ra=176, rr=28, rs=-3, re=10, la=2, sa=-14, pitch=-14, sb=-12, y=32)
DEEP = mk(G, F(-27, 33, -78, 0, 1, 0, 30, 4), y=26, x=-4, yaw=88, st=0, pitch=-12, sb=-12, la=12, lr=29, ra=170, rr=12, rs=0, re=80, sa=6, ss=0, hp=4, hy=8, draw=1., arrow=1., rk=-70, lk=12, lens=.62, cam=18.)
DEEPL = mk(DEEP, arrow=0., draw=0., ra=186, rr=28, rs=-2, re=10, la=10, sa=-8, pitch=-16, sb=-16)
GUARDP = f(G, F(-26, 16, -10, 0), y=39, x=-8, yaw=74, st=-6, pitch=-8, sb=-4, la=14, lr=18, le=30, ls=2, sa=30, ra=-150, rr=22, hp=6)
KNOCK = f(G, F(-26, 20, -10, 32, 0, 3), y=43, x=-14, yaw=44, st=-24, pitch=-26, sb=-32, ra=-160, rr=27, la=48, lr=27, sa=40, hp=-12, hr=-8, hy=16)
FOLD = lg(26, G, F(-30, 22, -40, 0), y=33, x=-12, yaw=62, st=4, pitch=42, sb=34, sr=-4, ra=-66, rr=15, rs=-4, la=-16, lr=28, sa=-34, hp=18, hy=6)
DOWNK = mk(G, F(-34, 16, -78, 0, 1, 0), y=25, x=-12, yaw=54, st=4, pitch=32, sb=26, la=-34, lr=28, le=6, sa=2, ra=-112, rr=26, rs=4, re=8, hp=20, hy=14, rk=-50, lk=24)
KEYS = dict(guard=(G, 0), nock=(NOCK, 0), lift=(LIFT, 0), full=(FULL, 0), loose=(LOOSE_, 60), deep=(DEEP, 0), deepl=(DEEPL, 60), guardp=(GUARDP, 0), knock=(KNOCK, 0), fold=(FOLD, 0), downk=(DOWNK, 0))
C = {}
HP = dict(hp=.6, hy=.5); A = (.85, .06, .7); NB = dict(two=0., lopen=0.)
def R(d): return mk(d, ra=d['ra']+360)
C['idle'] = breath(G, 26, .45, 1.73, lambda p, a, b, d: dict(la=G['la']-.6*b, sa=G['sa']-.5*b))
# low and quick, like a man crossing somebody else's yard: the bow swings at the end of its arm, the other hand answers it
C['walk'] = stride(G, w, 92, .82, y=-6., x0=.26, lift=1.05, heel=9, push=-62, up=lambda p, c, s, c2, G: dict(yaw=27-14*c, st=3+24*c, pitch=30+2.4*c2, sb=14+2*c2, roll=2*s, hy=10, hp=4-2*c2, la=-52+19*np.cos(2*np.pi*(p-.05)), lr=25, sa=-66+13*np.cos(2*np.pi*(p-.14)), ra=-98-31*c, rr=22, rs=3, rb=1.4))
C['charge'] = stride(G, w, 146, .92, run=True, vel=170, y=-1.6, x0=14, up=lambda p, c, s, c2, G: dict(yaw=22-14*c, pitch=34+3*c2, sb=15+2*c2, st=2+22*c, roll=2.4*s, hp=2, hy=10, la=-44+20*np.cos(2*np.pi*(p-.05)), lr=25, ls=0, sa=-58+15*np.cos(2*np.pi*(p-.14)), ra=-88-44*c, rr=20, rs=3, re=0, rb=1.8))
# ---- the shot. An arrow, no hurry; up; and open, and down, until everything is one line; then his hands are simply apart
C['shoot'] = blow3([(0, G), (4, NOCK), (5.4, still(NOCK, hp=3)), (8.6, LIFT), (10, still(LIFT, y=.4)), (13.4, mk(FULL, y=34, x=-7, rr=13, la=8, ra=164, draw=.86)), (15, FULL), (19, still(FULL, y=-.5, rr=-.3)), (22, still(FULL, y=-1., rr=-.6, sb=-1)), (23, mk(LOOSE_, rr=22)), (24, LOOSE_), (26, still(LOOSE_, sa=-10, sb=-2, ra=4)), (33, still(LOOSE_, sa=-16, sb=-1, ra=6, y=.4)),
    (37, R(mk(G, F(-26, 31, 0, 0), y=37, x=-5, sa=-40, la=-20))), (41, R(mk(G, y=39.6))), (43, R(G))], (23, 3, 18), A, dict(hp=.4))
# ---- the other shot: the bow above his head, the whole man long; and down on to one knee as it opens
HIGHL = mk(LIFT, F(-16, 16, 0, 0), y=47, la=66, ra=72, rr=24, sa=30, hp=-16, sb=-12)
C['atk_b'] = blow3([(0, G), (3.4, mk(NOCK, y=44)), (7.4, HIGHL), (10.6, still(HIGHL, y=.4, sb=-2)), (14, mk(DEEP, y=32, rfy=2, rr=14, la=26, ra=150, draw=.7)), (16, DEEP), (19, still(DEEP, y=-.3, rr=-.3)), (22, still(DEEP, y=-.7, rr=-.6, sb=-1)), (23, mk(DEEPL, rr=22)), (24, DEEPL), (26, still(DEEPL, sa=-10, sb=-2, ra=4)), (33, still(DEEPL, sa=-16, sb=-1, ra=6)),
    (37.6, R(mk(G, F(-27, 30, -30, 0), y=33, x=-3, sa=-40, la=-20))), (41, R(mk(G, y=39))), (43, R(G))], (23, 3, 18), A, dict(hp=.4))
C['guard'] = seq([(0, G), (3, mk(GUARDP, y=38, sa=36)), (6, GUARDP)], 7, .175)
B0 = f(GUARDP, F(-26, 12, -10, 20), y=41, x=-13, pitch=-16, sb=-12, sa=46, la=24)
C['block'] = seq([(0, B0), (3, still(B0, x=-1.5, sa=4)), (7, mk(GUARDP, x=-10, y=38)), (10, GUARDP)], 11, .3)
C['stun'] = seq([(0, mk(KNOCK, x=-10, pitch=-19)), (2, KNOCK), (6.5, still(KNOCK, sb=-3, y=-1, la=10)), (10.6, mk(G, F(-29, 20, -20, 0), y=36, x=-9, pitch=26, sb=18, hp=18)), (15, G)], 16, .4, dict(hp=.6))
C['stun2'] = seq([(0, mk(FOLD, x=-9, y=34, pitch=30, sb=36)), (2, FOLD), (6.5, still(FOLD, y=-1.4, sb=3)), (10.6, mk(G, F(-31, 20, -20, 0), y=41, x=-8, pitch=-4, sb=-6, hp=-8)), (15, G)], 16, .4, dict(hp=.6))
C['openin'] = seq([(0, mk(KNOCK, x=-10, pitch=-19)), (2.5, still(KNOCK, x=-3, sb=-5)), (6, still(KNOCK, x=-3, sb=-6, y=-1)), (10.6, mk(DOWNK, y=23.4, sb=36), 'in'), (12.6, mk(DOWNK, y=25.6)), (15, DOWNK)], 16, .45, dict(hp=.8))
C['open'] = breath(DOWNK, 22, 1.8, 1.1, lambda p, a, b, d: dict(la=DOWNK['la'], sa=DOWNK['sa'], hr=4*np.sin(2*np.pi*p)))
SHY = f(G, F(-27, 13, 0, 10, 0, 2), y=43, x=-13, yaw=70, st=-6, pitch=-12, sb=-10, la=-2, lr=20, le=26, sa=22, ra=-140, rr=20, hp=-2, hy=-26)
C['fear'] = seq([(0, G), (3, mk(G, F(-28, 20, 0, 6, 0, 3), x=-5, y=42)), (6.4, SHY), (13, still(SHY, y=-.6, hp=4)), (17, mk(SHY, F(-27, 16, 0, 0), y=41, x=-9, hy=10, hp=0, la=-20)), (22, mk(G, y=39.4)), (25, G)], 26, 1., HP)
# ---- he lifts two fingers to feel which way the air is going
WIND_ = f(G, F(-16, 16, 0, 0), y=48, x=-1, pitch=-4, sb=-6, ra=66, rr=24, rs=2, re=20, hp=-14, hy=22, la=-54, sa=-48)
C['idle2'] = seq([(0, G), (6, mk(WIND_, y=46.6, ra=20, rr=16, hp=4)), (11, WIND_), (17, still(WIND_, ra=3, hp=-3)), (22, still(WIND_, ra=-1, hr=8)), (26, mk(WIND_, ra=30, rr=18, hp=10, hr=2)), (31, mk(G, y=41)), (35, G)], 36, 2.7, dict(hp=.8))
# ---- going down
HK = lambda rel, x1, a1, T=17: dict(rel=rel, T=T, x1=x1, a1=a1, g=340.)
def die1():
    """his feet are taken away; he sits down in the road, hard, and slides; and there he sits, and his hat goes on without him"""
    a = dict(LIMP, lopen=1.); T_ = lambda x, r, l, rp, lp, ry_, ly, **q: mk(G, a, FT(x, r, l, rp, lp, ry_, ly), dict(rfa=8, lfa=10), mk(dict(x=x, yaw=36, st=0, sr=0, hr=0, rk=16, lk=16), **q))
    sit = T_(-47, 47, 44, 64, 58, 0, 0, y=9.5, pitch=-8, sb=34, hp=50, ra=-112, rr=25, rs=8, la=-70, lr=25, ls=-6, hr=8, rfa=22, lfa=20)
    k = [(0, mk(KNOCK, a, F(-27, 21, 0, 24), x=-9, y=43, yaw=40, pitch=2, sb=34, hp=30, ra=6, la=16)), (3, T_(-15, 34, 4, 24, -20, 1, 1, y=42, pitch=-4, sb=40, hp=24, ra=8, rr=28, la=22, lr=28)), (6, T_(-24, 40, 26, 34, 14, 1, 1, y=35, pitch=-12, sb=42, hp=14, ra=16, rr=28, la=30, lr=28)), (9, T_(-31, 45, 38, 44, 30, 1, 1, y=25, pitch=-18, sb=40, hp=6, ra=10, rr=28, la=30, lr=28)),
         (12.4, T_(-38, 47, 44, 60, 50, 6, 3, y=9.6, pitch=-22, sb=26, hp=10, ra=4, rr=28, la=22, lr=28), 'in'), (14.4, T_(-42, 46, 42, 70, 60, 5, 9, y=11.6, pitch=-30, sb=2, hp=-34, ra=-150, rr=27, rs=8, la=30, lr=27)), (17.4, T_(-45, 47, 44, 64, 58, 0, 2, y=9.5, pitch=-28, sb=-2, hp=-40, ra=-134, rr=28, rs=9, la=-20, lr=26), 'in'), (21, T_(-46.5, 47, 44, 64, 58, 0, 0, y=9.5, pitch=-22, sb=6, hp=-20, ra=-124, rr=28, rs=9, la=-50, lr=26)), (25.6, mk(sit, hp=58, sb=38), 'in'), (27.4, mk(sit, hp=44, sb=31)), (31, sit)]; k = slump(G, k, -47, True)
    k = [q if q[0] < 13 else (q[0], mk(q[1], ra=q[1]['ra']+360))+tuple(q[2:]) for q in k]
    c = clip(K(k, 47, dict(hp=.5)), dur=1.42); let_go(c, w, 6, 7, 42, 90.); c['hold'] = True; hat_off(c, w, 13, 8, -76, 180, g=380.); return c
C['die1'] = die1()
C['die5'] = fold_fall(w, G, 38, 38/31, up=.26, hatk=(44, 180)); C.update(falls(w, G, 'fold', 'turn', fold=dict(hatk=(44, 180)), turn=dict(hatk=(-98, -180))))
def die3():
    """nothing. He stands, he looks at the sky; then every string is cut at once and he drops where he stood"""
    U = f(G, LIMP, F(-14, 10, 0, 0, 0, 0, 40, 16), y=48, x=-7, yaw=60, st=0, pitch=-2, sb=-4, hp=-8, hy=14, lopen=0., la=-70, lr=27, ls=-2, sa=-50, ra=-98, rr=27, rs=3, rk=20, lk=20)
    e = lying(BACK(G, -16))
    M = mk(U, F(-10, 14, -30, -30, 1, 1), dict(x=-8, y=17, pitch=6, sb=34, hp=46, rk=80, lk=70, ra=-60, rr=25, la=-30, lr=24, lopen=1.))
    k = [(0, mk(KNOCK, x=-9, pitch=-10, y=44, sb=-14)), (3, mk(KNOCK, x=-11, y=44, pitch=-14, sb=-18, hp=-20)), (8, U), (13, still(U, sb=-3, hp=-12, y=.4)), (19, still(U, sb=-4, hp=-16, y=.6)), (20.4, mk(U, y=44, hp=10, sb=10)), (24, M, 'in'), (25.4, mk(M, y=18.6, x=-9, sb=26, hp=30)), (29.4, mk(e, y=9.4, pitch=-74), 'in'), (30.8, mk(e, y=10.6, pitch=-77, lfy=2)), (33, e), (39, e)]
    c = clip(K(k, 40, dict(hp=.5)), dur=1.38); let_go(c, w, 20, 7, 46, 90.); c['hold'] = True; hat_off(c, w, 21, 12, 30, 180, z1=8., g=260.); return c
C['die3'] = die3()
def die2():
    """on to his knees, face up, feeling for the wind; then along the ground after his bow"""
    k_ = lambda **q: KNP(G, -6, **mk(dict(la=-70, lr=26, sa=-20, lopen=0., ra=-100, rr=25), **q))
    e = FACE(G, 24, ra=-4, rr=27, la=-176, rs=9)
    k = [(0, mk(KNOCK, x=-10, pitch=-16)), (3, KNOCK), (8, mk(FOLD, F(-28, 8, -10, 0), x=-12, y=39, pitch=20, sb=30)), (13.6, k_(y=21.6, sb=26, hp=34), 'in'), (15.6, k_(y=25.4, sb=14, hp=20)), (22, k_(y=25.8, sb=-10, pitch=-4, hp=-36, ra=-76)), (29, k_(y=25.8, sb=-12, pitch=-4, hp=-38, ra=-70)), (34, mk(k_(y=24, sb=14, pitch=24, hp=20, ra=-20, la=-110), x=6)), (38, mk(e, y=e['y']+1, x=22, pitch=78, ra=6), 'in'), (39.6, mk(e, y=e['y']+2.2, pitch=82)), (41.4, e), (45, e)]
    c = clip(step(K(k, 46, dict(hp=.6))), dur=1.53); let_go(c, w, 17, 6, 62, 90.); c['hold'] = True; hat_off(c, w, 24, 11, -44, -360, z1=-10.); return c
C['die2'] = die2()
def die4():
    """one more: he gets the bow up, gets it half open; the arm has gone. He sits back on his heels and stays there"""
    k_ = lambda y=25., **q: KNP(G, -6, y=y, **mk(dict(yaw=80, lopen=0., ropen=0., hy=10, rk=-40), **q)); sit = k_(20.6, r=-19, l=-23, sb=30, pitch=8, hp=56, yaw=50, ra=-88, rr=27, la=-80, lr=27, sa=-10, ropen=1.)
    k = [(0, mk(FOLD, x=-9, y=34, sa=-40)), (3, mk(FOLD, sa=-40)), (8, k_(21.6, sb=26, hp=40, la=-60, sa=-30, ra=-50, rr=15), 'in'), (10, k_(25, sb=20, hp=30, la=-50, sa=-30, ra=-50, rr=15)), (15, k_(26, sb=-2, hp=4, la=14, lr=27, sa=6, ra=30, rr=18, re=50, draw=.2, arrow=1.)), (20, k_(26, sb=-6, pitch=-4, hp=4, la=8, lr=28.6, sa=4, ra=150, rr=9, re=60, draw=.75, arrow=1.)), (25, k_(25.8, sb=-5, pitch=-4, hp=8, la=5, lr=28.6, sa=2, ra=150, rr=8, re=60, draw=.66, arrow=1.)), (26, k_(25.8, sb=-2, hp=10, la=0, lr=28, sa=-8, ra=60, rr=16, draw=0., arrow=0.)),
         (31, k_(24.6, sb=12, hp=24, la=-50, lr=26, sa=-30, ra=-60, rr=24)), (37, sit), (39, still(sit, y=.5, sb=-3)), (43, still(sit, y=-.6, sb=4, hp=8)), (45, still(sit, y=-.9, sb=5, hp=10))]; k = slump(G, k, 11)
    c = clip(K(k, 61, dict(hp=.6)), dur=61/28); let_go(c, w, 34, 5, 34, 90.); c['hold'] = True; hat_off(c, w, 42, 5, 24, 180, z1=8.); return c
C['die4'] = die4()
for n_, c_ in C.items():
    if n_ in ('shoot', 'atk_b'): rest(c_, G)
    if n_ not in ('walk', 'charge', 'open', 'openin'): clear(c_, w)
LOOKS = {w: LOOK}; ALL = {w: finish(w, C)}
