"""The duelist: a man who once stood where Ren stood. Nothing moves that need not; then everything has already moved. One long arm, the point low, the other hand on the scabbard."""
from foekit import *
from clips_foes import LOOKS as L_
LOOK = L_['duelist']; w = 'duelist'
f = lambda *a, **k: fit(mk(*a, **k), w)
lg = lambda front, *a, back='l', **k: LG(mk(*a, **k), w, front, back)
G = lg(29, full(F(30, -30, 0, -38, 0, 0, 6, 10), y=36, x=0, yaw=50, st=-14, pitch=14, sb=4, hp=2, hy=10, two=0., lopen=0., saya=1., ra=-40, rr=27.5, rs=2, re=8, le=22, sa=-28, ss=8, la=-60, lr=18, ls=2, rk=18, lk=8))
# the cut: out of the low stance he rises like a drawn bow; falls; and stops
BOW = f(G, F(14, -16, 0, -24), y=48, x=-9, yaw=48, st=-22, pitch=-14, sb=-26, two=1., saya=0., ra=106, rr=25, rs=0, sa=204, ss=6, hp=6, hy=10, re=44, le=42, rk=16, lk=20, lens=.55)
TALL = f(G, F(26, -22, 10, -50, 8, 0), y=46, x=1, yaw=30, st=-6, pitch=14, sb=0, two=1., saya=0., ra=74, rr=28.4, rs=0, sa=96, hp=0, hy=8, re=30, le=30)
CUT = lg(28, G, F(38, -30, 0, -62), y=30, x=11, yaw=18, st=8, pitch=40, sb=10, two=1., saya=0., ra=-6, rr=28.4, rs=0, sa=-10, ss=16, hp=0, hy=8, rk=14, lk=6, lens=.7)
STOP = lg(29, CUT, y=25.5, x=14, pitch=42, sb=16, ra=-26, sa=-22, ss=12)
# the three
HIP = lg(26, G, F(26, -28, 0, -40), y=31, x=-5, yaw=44, st=-62, pitch=30, sb=20, saya=.0, two=0., la=-60, lr=15, ls=6, lopen=0., ra=-116, rr=21, rs=-6, sa=-172, ss=4, re=24, le=24, hp=2, hy=12)
OPEN1 = lg(28, G, F(40, -32, 0, -62), y=29, x=11, yaw=4, st=42, pitch=38, sb=8, two=0., ra=2, rr=28.4, rs=5, sa=4, ss=10, la=172, lr=27, ls=-4, lopen=1., saya=0., hp=2, hy=8, lens=.7)
GONE1 = lg(29, OPEN1, y=27, x=13, yaw=16, st=52, ra=150, rr=27.5, rs=10, sa=172, ss=20, la=196, pitch=32, sb=2)
HIGH = f(G, F(18, -20, 0, -30), y=44, x=-6, yaw=64, st=-30, pitch=0, sb=-10, two=1., saya=0., ra=74, rr=17, rs=2, sa=128, ss=10, hp=6, hy=12, re=50, le=48)
KESA = lg(29, G, F(40, -30, 0, -64), y=27, x=11, yaw=10, st=16, pitch=40, sb=20, two=1., saya=0., ra=-18, rr=28, rs=-2, sa=-24, ss=20, hp=4, hy=8, lens=.7)
KNEEL = mk(KESA, F(39, -22, 0, -72), y=20.5, x=13, yaw=-4, st=24, pitch=38, sb=26, ra=-150, rr=28, rs=4, sa=-194, ss=8, two=.0, saya=0., la=164, lr=26, ls=-6, lopen=1., hp=4, lk=20)
AWAY = f(G, F(16, -22, 0, -36, 0, 0, 20, 20), y=37, x=-7, yaw=-52, st=-34, pitch=22, sb=16, two=1., saya=0., ra=-70, rr=22, rs=-10, sa=196, ss=-26, hp=6, hy=-16, re=22, le=22)
ROUND = lg(28, G, F(42, -34, 0, -66), y=27, x=10, yaw=-6, st=36, pitch=36, sb=14, two=0., saya=0., ra=4, rr=28.4, rs=6, sa=6, ss=24, la=172, lr=28, ls=-6, lopen=1., hp=0, hy=8, lens=.75)
PAST = lg(29, ROUND, y=23, x=14, yaw=-30, st=46, pitch=38, sb=16, ra=-28, rr=27, rs=20, sa=-170, ss=26, la=158)
# the thrust: blade level beside his eye, the open hand laid along it, all of him behind it on the back leg
EYE_ = f(G, F(33, -19, 0, 0), y=30, x=-13, yaw=74, st=-18, pitch=-12, sb=6, sr=0, two=0., saya=0., lopen=1., ra=166, rr=13, rs=0, re=70, sa=-3, ss=4, la=-6, lr=27, ls=2, le=12, hp=0, hy=8, rk=20, lk=50)
LONG = lg(30, G, F(40, -32, 0, -66), y=27, x=13, yaw=-8, st=30, pitch=36, sb=8, two=0., saya=0., lopen=1., ra=-2, rr=28.4, rs=2, sa=-9, ss=24, la=172, lr=28, ls=-6, le=8, hp=0, hy=8, lens=.7)
# his back to you, feet together, the blade over the far shoulder
CANDLE = f(G, F(3, -8, 0, 0, 0, 0, 10, 10), y=50.6, x=-7, yaw=-46, st=-22, pitch=0, sb=-6, two=1., saya=0., ra=48, rr=17, rs=-7, sa=140, ss=-16, re=44, le=44, hp=4, hy=0)
FALLC = lg(28, G, F(40, -30, 0, -62), y=30, x=11, yaw=20, st=12, pitch=38, sb=12, two=.0, saya=0., ra=0, rr=28.4, rs=2, sa=-4, ss=26, la=-150, lr=24, ls=-5, lopen=1., hp=0, hy=8, lens=.7)
BOWED = lg(30, FALLC, y=24.5, x=15, yaw=2, st=24, pitch=44, sb=22, ra=-58, rr=28, sa=-42, ss=10, la=150, lr=27, hp=26, hy=10)
IAIW = lg(28, G, F(28, -30, 0, -40), y=33, x=-1, yaw=62, st=-26, pitch=26, sb=16, drawn=0., two=0., saya=1., lopen=0., ra=-62, rr=15.5, rs=-9, sa=188, ss=0, re=26, le=30, hp=2, hy=12)
IAIT = lg(27, IAIW, y=28, x=-4, yaw=70, st=-36, pitch=34, sb=24, ra=-58, rr=14, hp=-4)
DRAW = lg(29, G, F(42, -34, 0, -66), y=27, x=11, yaw=-4, st=34, pitch=34, sb=10, two=0., saya=.6, ra=6, rr=28.4, rs=4, sa=10, ss=24, la=-120, lr=22, ls=-6, hp=0, hy=8, lens=.7)
DRAWN = lg(30, DRAW, y=25, x=14, yaw=-16, st=46, ra=70, rr=28, rs=10, sa=96, ss=14, saya=0., la=-164, lr=26, lopen=1.)
GUARDP = lg(26, G, F(24, -30, 0, -36), y=34, x=-4, yaw=56, st=-18, pitch=12, sb=6, two=1., saya=0., ra=-8, rr=18, rs=-2, sa=68, ss=-14, re=24, le=26, hp=4, hy=8)
KNOCK = f(G, F(22, -28, 30, -10, 3, 0), y=43, x=-14, yaw=30, st=22, pitch=-24, sb=-30, saya=.0, lopen=1., ra=-14, rr=27, sa=44, la=-164, lr=27, ls=-4, hp=-32, hr=8, hy=14, rk=20, lk=30)
FOLD = lg(28, G, F(20, -30, 0, -40), y=32, x=-12, yaw=64, st=24, pitch=38, sb=42, saya=0., lopen=1., ra=-128, rr=27, sa=-166, la=-54, lr=15, ls=6, hp=52, hy=-6, sr=-10)
SPENT = mk(G, F(22, -22, 0, -76, 0, 1), y=24.5, x=-4, yaw=40, st=0, pitch=22, sb=26, two=1., saya=0., ra=-14, rr=21, rs=0, sa=-62, ss=0, hp=36, hy=14, rk=24, lk=16, re=24, le=24)
KEYS = dict(guard=(G, 0), bow=(BOW, 0), cut=(CUT, 220), stop=(STOP, 20), hip=(HIP, 0), open1=(OPEN1, 200), gone1=(GONE1, 40), high=(HIGH, 0), kneel=(KNEEL, 30), away=(AWAY, 30), past=(PAST, 30), eye=(EYE_, 0), long=(LONG, 200), candle=(CANDLE, 0), bowed=(BOWED, 0), iait=(IAIT, 0), drawn=(DRAWN, 60), guardp=(GUARDP, 0), knock=(KNOCK, 0), spent=(SPENT, 0))
C = {}
HP = dict(hp=.7, hy=.5); A = (.55, .12, .5)
C['idle'] = breath(G, 26, .55, 1.73, lambda p, a, b, d: dict(la=G['la'], sa=d['sa']-1.6*b))
C['walk'] = stride(G, w, 104, .95, y=-5.4, lift=.62, heel=5, hips=((0., 51.), (.12, 50.6), (.30, 51.4), (.42, 51.4)), up=lambda p, c, s, c2, G: dict(yaw=48-5*c, st=-14+5*c, pitch=17+c2, sb=7, sa=-28+1.6*c2, ra=-40+1.5*c2, hp=2, hy=10))
C['charge'] = stride(G, w, 146, .92, run=True, vel=180, y=-1.6, bob=.7, up=lambda p, c, s, c2, G: dict(yaw=42-6*c, pitch=28+1.5*c2, sb=13+1.5*c2, st=-14+8*c, roll=1.2*s, hp=2, hy=10, two=0., saya=0., lopen=.3, ra=-134+3*c2, rr=26.5, rs=2, re=14, sa=-161+4*np.cos(4*np.pi*(p-.22)), ss=8, la=-78+40*c, lr=20, ls=-1, le=0, lb=1.8))
REST_ = mk(G, F(27, -24, 0, -30), y=40, x=4, pitch=10)
# ---- one cut. He stands up into it, waits, and it is finished; then the flick of the wrist, which is the only thing he does for himself
C['cut'] = blow3([(0, G), (3, mk(G, y=33, x=-1, two=.5, saya=.3, ra=-62, rr=23, sa=-6)), (8, BOW), (12, still(BOW, y=.7, sb=-2, sa=2)), (15.6, still(BOW, y=-1.6, sb=-5, sa=7, x=-1.4)), (17, TALL), (18, CUT), (19.2, STOP), (24, still(STOP, y=-.5, sb=1)), (30, still(STOP, y=-.4, sb=1.4)),
    (32.6, mk(STOP, y=30, two=0., saya=.5, ra=-30, rr=27, rs=12, sa=36, ss=30, pitch=30)), (33.8, mk(STOP, y=30.6, two=0., saya=.8, ra=-58, rr=28.4, rs=12, sa=-62, ss=16, pitch=28)), (36, mk(REST_, sa=-56, ra=-54)), (40, G)], (18, 5, 18), A, HP)
# ---- three breaths of one sentence: from the hip and out, down to the knee, round and through
C['flurry'] = blow3([(0, G), (4.5, HIP), (8, still(HIP, y=-.8, st=-3)), (12, still(HIP, y=-1.8, st=-6, sb=3)), (13, mk(OPEN1, x=2, yaw=44, st=-14, ra=-56, sa=-70, ss=58, la=-120)), (14, OPEN1), (15.2, mk(OPEN1, x=12, y=28, st=48, ra=66, sa=84, ss=44)), (16.6, GONE1), (22, still(GONE1, y=-.8, sb=2, sa=5)), (26, mk(REST_, y=35, ra=258, rr=26, sa=262, ss=52, saya=.3)), (30, mk(G, ra=320, sa=332))], (14, 5, 12), A, HP)
C['flurry2'] = blow3([(0, G), (4.5, HIGH), (7, still(HIGH, y=.6)), (11, still(HIGH, y=-1.5, sb=-4, sa=10, st=-4)), (12, mk(TALL, x=3, y=41)), (13, KESA), (14.2, mk(KNEEL, ra=-56, sa=-100, ss=24, two=.6)), (15.4, KNEEL), (21, still(KNEEL, y=-.4, sb=2)), (25, mk(REST_, y=33, ra=-60, sa=-80, saya=.4)), (29, G)], (13, 5, 12), A, HP)
T_ = lambda d: turned(d, -360)
C['flurry3'] = blow3([(0, G), (5, AWAY), (8, still(AWAY, y=-.8)), (12, still(AWAY, y=-2, st=-5, yaw=-8)), (13, mk(AWAY, TOE(-170, -120, -120), F(8, 14, -20, -20, 5, 0), y=36, x=0, yaw=-170, st=-24, hy=-120, ra=-60, rr=24, sa=190, ss=-50)), (14, mk(T_(ROUND), F(30, -14, 0, -40, 7, 0), x=4, y=32, yaw=-300, st=4, ra=-20, sa=-40+360, ss=60, hy=-340)), (15, mk(T_(ROUND), sa=366)), (16.2, mk(T_(ROUND), x=12, y=25, yaw=-380, sa=290, ss=62, ra=-14, rs=14)), (17.6, mk(T_(PAST), sa=190)), (24, still(mk(T_(PAST), sa=190), y=-.5, sb=1.4)), (29, still(mk(T_(PAST), sa=190), y=-.4, sb=1)),
    (33, mk(T_(REST_), y=35, ra=-52, sa=250, saya=.4)), (37, mk(T_(G), sa=332))], (15, 5, 18), A, HP)
# ---- the thrust: draws the blade back beside his eye until it is only a point of light; then his whole length, heel to tip
C['rthrust'] = blow3([(0, G), (3, mk(G, y=33, x=-4, ra=20, rr=16, sa=4, saya=.4)), (7, EYE_), (11, still(EYE_, y=-.6)), (15.4, still(EYE_, y=-2, x=-2, pitch=-3, st=-4)), (17, mk(LONG, F(36, -28, 0, -50, 6, 0), x=0, y=31, yaw=34, st=0, pitch=22, ra=26, rr=13, re=50, la=30, lr=18)), (18, LONG), (19.4, still(LONG, x=2, y=-2.4, pitch=3)), (24, still(LONG, x=2, y=-2.8, pitch=3)), (30, still(LONG, x=2, y=-2.4, pitch=2.6)), (34, mk(REST_, y=36, ra=-20, rr=22, sa=-10, saya=.4)), (37, mk(G, y=35.4, sa=-33)), (40, G)], (18, 5, 18), A, HP)
# ---- his back turned, feet together like a candle; then he falls round through the cut and stays bowed over it
C['atk_b'] = blow3([(0, G), (4, mk(CANDLE, F(12, -14, 0, -20, 2, 0), y=45, x=-3, yaw=10, ra=0, rr=17, sa=60, two=.7)), (8, CANDLE), (12, still(CANDLE, y=.5, sa=4)), (15.6, still(CANDLE, y=-1.4, st=-5, sa=16, x=-1)), (17, mk(CANDLE, F(24, -14, 8, -34, 8, 0), y=45, x=2, yaw=-14, st=-6, pitch=20, ra=66, rr=26, sa=104, hy=6)), (18, FALLC), (19, mk(FALLC, y=27, x=14, ra=-34, sa=-24)), (20.4, BOWED), (25, still(BOWED, y=-.4, sb=1.4)), (31, still(BOWED, y=-.4, sb=2)), (35, mk(REST_, y=35, ra=-54, sa=-46, saya=.4)), (40, G)], (18, 5, 18), A, HP)
C['guard'] = seq([(0, G), (2.6, mk(GUARDP, y=33, sa=74)), (6, GUARDP)], 7, .175)
B0 = f(GUARDP, F(21, -32, 14, -30), y=33, x=-10, pitch=-8, sb=-8, sa=92, ra=8, rr=15)
C['block'] = seq([(0, B0), (3, still(B0, x=-2, pitch=-2, sa=5)), (6.5, mk(GUARDP, x=-6, y=33)), (10, GUARDP)], 11, .3)
C['stun'] = seq([(0, mk(KNOCK, x=-10, pitch=-17)), (2, KNOCK), (6.5, still(KNOCK, sb=-3, y=-1)), (10.6, mk(G, F(19, -32, 0, -34), y=33, x=-9, pitch=28, sb=20, hp=16, saya=.3, sa=-10)), (15, G)], 16, .4, dict(hp=.6))
C['stun2'] = seq([(0, mk(FOLD, x=-9, y=34, pitch=30, sb=34)), (2, FOLD), (6.5, still(FOLD, y=-1.4, sb=3)), (10.6, mk(G, F(20, -32, 0, -34), y=38, x=-8, pitch=6, sb=6, hp=-6, saya=.4, ra=-96, sa=-120)), (13, mk(G, y=35, x=-2, ra=-46, sa=-40)), (15, G)], 16, .4, dict(hp=.6))
C['openin'] = seq([(0, mk(KNOCK, x=-10, pitch=-17, sa=60)), (2.5, still(KNOCK, x=-3, sb=-6, ra=8, sa=24)), (6, still(KNOCK, x=-4, sb=-7, ra=4, sa=16, y=-2)), (10.4, mk(SPENT, y=23, sb=34, two=.6, ra=-24, sa=-50), 'in'), (12.5, mk(SPENT, y=25.4)), (15, SPENT)], 16, .45, dict(hp=.8))
C['open'] = breath(SPENT, 22, 1.7, 1.1, lambda p, a, b, d: dict(sa=SPENT['sa'], ra=SPENT['ra'], sr=2*np.sin(2*np.pi*p)))
STEP_ = f(G, F(19, -28, 0, -20), y=39, x=-12, yaw=50, st=-16, pitch=-8, sb=-6, saya=0., lopen=1., sa=16, ss=4, ra=-20, rr=28, la=-150, lr=24, ls=-4, hp=4, hy=-16)
C['fear'] = seq([(0, G), (3, mk(G, F(24, -30, 6, -30, 2, 0), y=39, x=-4)), (6, STEP_), (13, still(STEP_, hp=5, sa=-5)), (17, mk(STEP_, hy=8, hp=0, y=39, x=-7, pitch=4)), (22, mk(G, y=35, x=-1)), (25, G)], 26, 1., HP)
# ---- he stands, holds the blade out flat and looks along it, as his teacher made them do every morning
SIGHT = f(G, F(6, -9, 0, 0), y=50.4, x=-3, yaw=40, st=-10, pitch=-3, sb=0, saya=1., ra=2, rr=26, rs=-3, sa=3, ss=0, hp=2, hy=6, re=4)
C['idle2'] = seq([(0, G), (5, mk(SIGHT, F(12, -17, 0, -16), y=46, ra=-30, sa=-20)), (10, SIGHT), (14, still(SIGHT, hr=9, hp=2)), (20, still(SIGHT, hr=10, hp=3, ss=16)), (24, still(SIGHT, hr=2, sb=-3, hp=-12, ra=-3)), (26.4, mk(SIGHT, ra=-20, sa=30, rr=25)), (27.6, mk(SIGHT, F(12, -14, 0, -14), y=47, ra=-54, rr=28, sa=-58, rs=8)), (31, mk(G, y=40, x=0, sa=-40)), (35, G)], 36, 2.9, dict(hp=1.))
C['sowait'] = breath(IAIW, 26, .7, 2.17, lambda p, a, b, d: dict(la=IAIW['la'], sa=188.))
C['sotell'] = seq([(0, IAIW), (4, IAIT), (12, still(IAIT, y=-1., st=-3, sb=2))], 13, .42)
C['sofeint'] = seq([(0, IAIW), (2, mk(IAIW, y=34, x=1, st=-20, ra=-60, rr=14, hp=-4)), (5, mk(IAIW, y=34, x=.8, st=-21, ra=-60, rr=14, hp=-4)), (9, IAIW)], 10, .32)
C['sostrike'] = seq([(0, mk(IAIT, drawn=1., sa=188-360, x=0)), (1, mk(DRAW, x=4, y=29, yaw=30, st=-6, ra=-50, rr=22, sa=-100, ss=62, saya=1.)), (2, DRAW), (3.4, mk(DRAWN, ra=40, sa=60)), (5, DRAWN), (12, still(DRAWN, y=-.6, sb=1.4)), (17, still(DRAWN, y=-.4, sb=1)), (22, mk(REST_, y=35, ra=6, sa=20, saya=.5)), (27, G)], 28, .78)
# ---- going down
def die1():
    """the blow turns him about; he takes one step, as if he had decided to leave; then there is nothing under him"""
    A = lambda x, y, t, r, l, rp, lp, **q: mk(G, LIMP, F(r, l, rp, lp), TOE(t, t, t), mk(dict(x=x, y=y, yaw=t, st=0, sr=0, hr=0, lens=.25), **q))
    e = full(G, LIMP, FT(-52, 60, 57, -86, -88, 1, 1), TOE(168, 168, 168), dict(y=8., x=-52, yaw=168., pitch=85, sb=3, hp=84, hy=160., ra=-164, rr=25, rs=6, la=-206, lr=24, ls=-7, re=8, le=8, rk=70, lk=70))
    k = [(0, mk(KNOCK, LIMP, x=-9, y=43, pitch=-14, st=30, ra=20, la=170)), (3, mk(KNOCK, LIMP, F(12, -24, 24, -16), x=-14, y=44, yaw=58, st=34, pitch=-26, sb=-30, ra=70, rr=28, la=168, lr=27, hy=30)), (6.5, A(-17, 47, 112, 0, -24, -50, 0, st=26, pitch=-10, sb=-16, hp=-20, hy=80, ra=12, rr=28, la=176, lr=27)),
         (10, A(-24, 43, 164, -52, -14, 12, -50, pitch=16, sb=4, hp=-6, hy=156, ra=-8, rr=28.4, rs=4, la=20, lr=28, ls=-3, rk=20, lk=10), 'out'), (13, A(-27, 41, 168, -53, -14, 0, -58, pitch=20, sb=2, hp=-12, hy=162, ra=-14, rr=28, rs=4, la=10, lr=28, ls=-3)), (17, A(-29, 40, 168, -53, -14, 0, -62, pitch=22, sb=0, hp=-16, hy=162, ra=-24, rr=28, rs=4, la=-4, lr=28, ls=-3)),
         (20.4, KNL(G, -36, y=21.6, sb=26, pitch=10, hp=40, ra=-40, la=-50), 'in'), (22, KNL(G, -37, y=25, sb=10, pitch=10, hp=10, ra=-70, la=-78)), (24, KNL(G, -39, y=25.4, sb=4, pitch=22, hp=0, ra=-70, la=-90)), (28, mk(e, y=9.4, x=-50, pitch=79, rfy=3, lfy=3), 'in'), (29.2, mk(e, y=10.4, x=-51, pitch=82, rfy=6, lfy=4)), (31, e), (33, e)]
    c = clip(K(k, 34, dict(hp=.5)), dur=1.); let_go(c, w, 3, 15, 30, -540.); c['hold'] = True; return lay_saya(c, 1)
C['die1'] = die1()
def die5():
    """driven back on his heels with the point ploughing the road in front of him; it stops him; and there, on one knee behind his own sword, he stays"""
    S_ = lambda x, **q: mk(G, F((x+37)/KF, (x+13)/KF, 24, 14), mk(dict(two=0., lopen=1., saya=0., x=x, y=41, yaw=34, st=8, pitch=20, sb=42, sr=0, hp=36, hy=12, rk=8, lk=12, ra=-24, rr=27, rs=2, la=6, lr=27, ls=0), **q))
    N_ = mk(G, F(-13/KF, -62/KF, 0, -78, 0, 1), dict(two=1., saya=0., x=-37, y=25, yaw=44, st=0, pitch=20, sb=22, sr=0, hp=26, hy=12, ra=10, rr=24, rs=0, re=26, le=26, rk=26, lk=16, lens=.2))
    k = [(0, S_(-9, y=42, pitch=14, sb=36)), (2.4, S_(-15)), (6, S_(-23, y=39.4, sb=46)), (11, S_(-31, y=38, sb=44, pitch=22, hp=24)), (14, mk(N_, x=-35, y=33, pitch=10, sb=30, two=.5)), (17, mk(N_, y=23, sb=30, hp=40), 'in'), (19, mk(N_, y=26, sb=18, hp=12)), (22, mk(N_, y=26.4, sb=8, pitch=16, hp=-6)), (27, mk(N_, y=26.2, sb=8, pitch=16, hp=-7)), (31, mk(N_, y=23.6, sb=32, pitch=24, hp=58), 'in'), (32.6, mk(N_, y=24.4, sb=29, pitch=23, hp=52)), (35, mk(N_, y=23.6, sb=32, pitch=24, hp=60))]; k = slump(G, k, -14)
    c = clip(K(k, 51, dict(hp=.5)), dur=1.62)
    for i in range(36):
        u = float(np.clip((i-1)/13., 0, 1)); lean_on(c, w, i, i, (float(np.interp(i, [0, 3, 11, 17], [48, 41, 24, 12])), .8), float(np.interp(i, [0, 4, 11, 17, 21, 31, 37], [-50, -58, -62, -58, -66, -62, -61])), ease=1)
    let_go(c, w, 36, 6, 30, 0.); c['hold'] = True; return lay_saya(c, 1)
C['die5'] = die5()
C['die3'] = lay_saya(fold_fall(w, G, 40, 1.38, up=.38), 1); C.update({k: lay_saya(c, 1) for k, c in falls(w, G, 'arch', 'fold').items()})
def die2():
    """cut, and he knows it; he comes up straight, lets the sword go, looks at the sky, and goes over like a felled tree"""
    U = f(G, F(8, 4, 0, 0), y=50.4, x=3, yaw=26, st=0, pitch=0, sb=4, saya=0., lopen=1., ra=-62, rr=26, sa=-62, la=-86, lr=26, hp=10)
    k = [(0, mk(STOP, y=27, two=.6, sb=20)), (6, still(mk(STOP, y=27, two=.6, sb=20), y=-.4, sb=1)), (12, mk(U, F(16, 2, 0, -20), y=44, x=2, pitch=14, sb=14, hp=24)), (18, U), (24, mk(U, sb=-8, hp=-30, pitch=-2, ra=-78, la=-92, y=50.8)), (26, mk(U, sb=-8, hp=-31, pitch=0, ra=-80, la=-93, y=50.8))]
    k += topple(mk(U, sb=-6), 27, 40, 9, 1, 3., y=8., sb=(-8, 3), hp=(-26, 84), ra=(-84, -168), rr=(26, 25), rs=(3, 8), la=(-94, -186), lr=(26, 25), ls=(-2, -6), yaw=(26, 20), hy=(14, 20))
    e = k[-1][1]; k += [(41.2, mk(e, y=e['y']+1.7, pitch=82, sb=5)), (42.6, e), (45, e)]
    c = clip(step(K(k, 46, dict(hp=.6))), dur=1.53); let_go(c, w, 20, 7, 40, -360.); c['hold'] = True; return lay_saya(c, -1)
C['die2'] = die2()
def die4():
    """kneels as he was taught, lays the sword down in front of him, and bows; he does not come up again"""
    k0 = KNP(G, -4, y=23.6, ra=-54, rr=24, sa=-24, la=-60, lr=17, ls=5); s_ = KNP(G, -6, y=22.4, r=-19, l=-23, pitch=-2, sb=2, hp=2, ra=-52, rr=24, rs=3, sa=-8, la=-64, lr=22, ls=1)
    L_1 = mk(s_, pitch=24, sb=20, hp=30, ra=-58, rr=28.2, sa=-3, y=21); BW = mk(s_, y=15.5, x=-12, pitch=66, sb=36, hp=84, ra=-36, rr=25, rs=4, la=-34, lr=25, ls=-3)
    k = [(0, mk(FOLD, x=-9, y=34, sa=-30, ra=-70)), (3, mk(FOLD, sa=-30, ra=-70)), (6, mk(FOLD, x=-9, y=32, sa=-30, ra=-66)), (10.6, mk(k0, y=21.6, sb=18, hp=30), 'in'), (12.6, k0), (18, s_), (23, L_1), (25, still(L_1, y=-.3)), (30, s_), (35, still(s_, hp=-8, sb=-4, y=.6)), (37, still(s_, hp=-8, sb=-4, y=.6)), (43, mk(BW, y=16.4, pitch=60), 'in'), (45, BW), (49, still(BW, sb=1.5))]
    c = clip(K(k, 50, dict(hp=.6)), dur=50/28); let_go(c, w, 24, 2, 40, 0.); c['hold'] = True; return lay_saya(c, -1)
C['die4'] = die4()
for n_, c_ in C.items():
    if n_ in ('flurry', 'flurry3'): rest(c_, G)
    if n_ not in ('walk', 'charge', 'open', 'openin'): onsheet(clear(c_, w), w)
LOOKS = {w: LOOK}; ALL = {w: finish(w, C)}
