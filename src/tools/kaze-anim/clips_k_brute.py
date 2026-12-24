"""The brute: a mountain that has decided to walk. Shield arm out in front, the club dragging its furrow behind him."""
from foekit import *
from clips_foes import LOOKS as L_
LOOK = L_['brute']; w = 'brute'
f = lambda *a, **k: fit(mk(*a, **k), w)
lg = lambda front, *a, back='r', **k: LG(mk(*a, **k), w, front, back)
G = f(full(F(-29, 27, -14, 0, 0, 0, 34, 12), y=36, x=0, yaw=56, st=2, pitch=26, sb=22, hp=-2, hy=12, two=0., saya=0., lopen=1., ra=-142, rr=27, rs=4, re=12, sa=220, ss=2, la=-20, lr=22, ls=0, le=20, rk=34, lk=30))
HEAVE = f(G, F(-20, 18, 0, 0, 0, 0, 30, 12), y=47, x=-12, yaw=48, st=-14, pitch=-18, sb=-20, two=0., lopen=1., la=6, lr=25, ls=0, le=16, ra=106, rr=25, rs=0, sa=222, ss=4, re=50, hp=8, hy=8, rk=30, lk=24, lens=.55)
TOP = mk(G, F(-24, 32, -40, 14, 0, 9), y=45, x=2, yaw=34, st=-6, pitch=14, sb=-2, two=1., ra=80, rr=28, rs=0, sa=98, ss=6, re=34, le=34, hp=0, hy=8)
SMASH = lg(30, G, F(-34, 36, -60, 0), y=31, x=9, yaw=26, st=-4, pitch=44, sb=20, two=1., ra=0, rr=28, rs=0, sa=-6, ss=16, re=20, le=20, hp=4, hy=8, rk=16, lk=30, lens=.65)
CRATER = lg(31, SMASH, y=26, x=12, pitch=50, sb=34, ra=-38, rr=27, sa=-28, ss=8, hp=18)
TURTLE = f(G, F(-20, 32, 0, 0), y=30, x=-14, yaw=84, st=16, pitch=22, sb=24, roll=8, la=-6, lr=13, le=44, ls=3, ra=-168, rr=27, rs=0, re=16, sa=196, hp=2, hy=8, rk=50, lk=20)
RAM = lg(29, G, F(-34, 38, -64, 0), y=31, x=14, yaw=50, st=10, pitch=46, sb=14, roll=-32, la=2, lr=29, ls=0, le=10, ra=-186, rr=28, rs=0, sa=182, ss=0, hp=-2, hy=8, rk=8, lk=30, lens=.6)
STOMP = f(G, F(-12, 16, 0, 10, 0, 34, 34, 20), y=46, x=-12, yaw=58, st=-8, pitch=-10, sb=-14, roll=8, two=1., ra=96, rr=25, rs=0, re=46, le=46, sa=112, ss=0, hp=8, hy=8, rk=34, lk=60, lens=.4)
SQUAT = f(G, F(-20, 34, 0, 0, 0, 0, 40, 20), y=27, x=6, yaw=44, st=0, pitch=44, sb=26, two=1., ra=-6, rr=28, rs=0, sa=-14, ss=20, hp=6, hy=8, rk=60, lk=50, lens=.6)
POUND = mk(SQUAT, y=23, x=7, pitch=48, sb=40, ra=-44, sa=-30, hp=26)
GUARDP = f(G, F(-29, 24, -10, 0), y=32, x=-5, yaw=62, st=0, pitch=24, sb=28, la=-8, lr=20, le=34, ls=2, ra=150, rr=20, rs=2, re=50, sa=146, ss=-6, hp=2, hy=8, rk=40, lk=36)
KNOCK = f(G, F(-28, 17, 0, 24, 0, 2), y=43, x=-13, yaw=44, st=-14, pitch=-18, sb=-26, lopen=1., ra=-166, rr=28, sa=170, la=44, lr=26, hp=-30, hr=-10, hy=14)
FOLD = lg(27, G, F(-30, 20, -30, 0), y=34, x=-11, yaw=74, st=8, pitch=32, sb=40, sr=-8, lopen=1., ra=-120, rr=27, sa=212, la=-50, lr=17, ls=5, hp=50, hy=-6, rk=20)
SAG = f(G, F(-26, 18, 0, 0, 0, 0, 44, 30), y=35, x=-10, yaw=50, st=0, pitch=34, sb=38, two=1., ra=-10, rr=22, sa=-89, ss=0, hp=48, hy=14, rk=60, lk=60, re=30, le=30)
KEYS = dict(guard=(G, 0), heave=(HEAVE, 0), smash=(SMASH, 200), crater=(CRATER, 0), turtle=(TURTLE, 0), ram=(RAM, 200), stomp=(STOMP, 0), pound=(POUND, 0), guardp=(GUARDP, 0), knock=(KNOCK, 0), sag=(SAG, 0), top=(TOP, 100))
C = {}
HP = dict(hp=.8, hy=.6); A = (.55, .12, .5)
def ROLL(p, a, b, d): return dict(roll=1.6*np.sin(2*np.pi*p), sa=220-1.0*b)
C['idle'] = breath(G, 26, 1.5, 1.73, ROLL)
# all his weight goes out over one foot and then over the other; the club comes along when it is ready
C['walk'] = stride(G, w, 90, 1.25, y=-4.4, x0=.24, stance=.65, lift=1.05, heel=9, push=-40, hips=((0., 50.), (.10, 47.4), (.32, 53.2), (.43, 51.8)), up=lambda p, c, s, c2, G: dict(yaw=36-15*c, st=3+17*c, pitch=30+4.5*np.cos(4*np.pi*(p-.08)), sb=22+4*np.cos(4*np.pi*(p-.12)), roll=13*np.sin(2*np.pi*(p-.05)), sr=-7*np.sin(2*np.pi*(p-.02)), hr=-9*s, hy=8, sa=214+6*np.cos(4*np.pi*(p-.24)), ra=-128+9*np.cos(2*np.pi*(p-.1)), rr=28, la=-26+18*c))
C['charge'] = stride(G, w, 122, .95, run=True, vel=150, y=-2., stance=.42, bob=1.6, x0=12, up=lambda p, c, s, c2, G: dict(yaw=30-14*c, pitch=37+5*np.cos(4*np.pi*(p-.10)), sb=21+4*c2, st=6+16*c, roll=9*np.sin(2*np.pi*(p-.05)), sr=-5*s, hp=0, hy=8, hr=-6*s, la=-8+9*c, lr=21, le=30, ra=-146+10*c2, rr=27, sa=204+8*np.cos(4*np.pi*(p-.22))))
# ---- the blow: he has to fetch the club from behind the hill, and it takes the whole of him; then it is the hill that falls
C['overhead'] = blow3([(0, G), (4, mk(G, y=29, x=-4, sb=34, pitch=32, ra=-120, sa=228, la=-40, two=0., hp=20)), (9.5, mk(HEAVE, ra=106-360, sa=222-360+360)), (14, still(mk(HEAVE, ra=106-360), y=.8, sb=-2)), (19, still(mk(HEAVE, ra=106-360), y=-1.4, x=-1.6, sb=-5, sa=8)), (21, mk(TOP, ra=80-360)), (22, mk(SMASH, ra=-360)), (23, mk(CRATER, ra=-398, y=24)), (24.4, still(mk(CRATER, ra=-398), y=1.4)), (26, mk(CRATER, ra=-398)), (32, still(mk(CRATER, ra=-398), y=-.6, sb=2)), (36, still(mk(CRATER, ra=-398), y=-.4, sb=1)),
    (40, mk(G, F(-29, 32, -30, 0), y=33, x=5, pitch=34, sb=28, ra=-446, rr=26, sa=-60, two=.3)), (44, mk(G, y=35, ra=-502, sa=-136)), (46, mk(G, ra=-502, sa=-140))], (22, 5, 20), A, HP)
# ---- the shove: goes small behind the boards, all of him on the back foot; and then the wall comes
C['bash'] = blow3([(0, G), (4, mk(G, y=39, x=1, pitch=16, sb=12, la=0)), (8, TURTLE), (12, still(TURTLE, y=.5)), (15.6, still(TURTLE, y=-2, x=-2, st=5, sb=3)), (17, mk(RAM, F(-34, 36, -50, 10, 0, 8), x=0, y=32, pitch=34, roll=-4, la=-4, lr=15, le=40)), (18, RAM), (19.4, still(RAM, x=2.4, y=-1.6, pitch=3)), (24, still(RAM, x=2.4, y=-2, pitch=3)), (29, still(RAM, x=2.2, y=-1.6, pitch=3, la=-3)), (34, mk(G, F(-29, 32, -30, 0), y=33, x=5, pitch=32)), (39, G)], (18, 6, 16), A, HP)
# ---- the stump: a leg like a tree goes up, the ground gets it first and then the club
C['atk_b'] = blow3([(0, G), (4, mk(G, y=30, x=-3, sb=32, ra=-120, sa=226, two=.6, hp=16)), (9.5, mk(STOMP, ra=96-360)), (14, still(mk(STOMP, ra=96-360), y=.8, lfy=2)), (18.6, still(mk(STOMP, ra=96-360), y=-1, lfy=5, sa=16, sb=-6, x=-1.6)), (20.4, mk(STOMP, F(-16, 30, 0, 0, 0, 6), y=42, x=-1, ra=100-360, sa=150, pitch=8, sb=-10)), (22, mk(SQUAT, ra=-366)), (23, mk(POUND, ra=-404, y=22)), (24.6, still(mk(POUND, ra=-404), y=1.6)), (26, mk(POUND, ra=-404)), (32, still(mk(POUND, ra=-404), y=-.4, sb=1)), (36, still(mk(POUND, ra=-404), y=-.2, sb=1)),
    (40, mk(G, F(-27, 31, -10, 0), y=33, x=4, pitch=34, sb=30, ra=-446, rr=26, sa=-60, two=.3)), (44, mk(G, y=35, ra=-502, sa=-136)), (47, mk(G, ra=-502, sa=-140))], (22, 5, 21), (.6, .12, .56), HP)
C['guard'] = seq([(0, G), (3, mk(GUARDP, y=30.6, sa=138, ra=-206)), (6, mk(GUARDP, ra=-210))], 7, .175)
GP = mk(GUARDP, ra=-210); B0 = mk(GP, x=-11, y=33, pitch=10, sb=16, la=6, lr=14, sa=160, lfp=12)
C['block'] = seq([(0, B0), (3, still(B0, x=-1.5, sb=-2, sa=4)), (7, mk(GP, x=-8, y=32, sb=30)), (10, GP)], 11, .3)
C['stun'] = seq([(0, mk(KNOCK, x=-9, pitch=-13)), (2.4, KNOCK), (6.5, still(KNOCK, sb=-2, y=-1, la=8)), (10.8, mk(G, F(-29, 20, -14, 0), y=33, x=-8, pitch=34, sb=30, hp=16)), (15, G)], 16, .4, dict(hp=.6))
C['stun2'] = seq([(0, mk(FOLD, x=-8, y=36, pitch=26, sb=34)), (2.4, FOLD), (6.5, still(FOLD, y=-1.4, sb=3)), (10.8, mk(G, F(-29, 20, -14, 0), y=39, x=-7, pitch=12, sb=10, hp=-10, hr=8)), (15, G)], 16, .4, dict(hp=.6))
def lean(P, a, b, x=33): return hold_at(P, w, a, b, x, 55.8)
C['open'] = breath(SAG, 22, 3., 1.1, lambda p, a, b, d: dict(sa=-89., hr=5*np.sin(2*np.pi*p), roll=2*np.sin(2*np.pi*p))); lean(C['open']['poses'], 0, 21)
_o = C['open']['poses'][0]; K1 = mk(KNOCK, ra=-166+180, sa=80)
C['openin'] = seq([(0, mk(KNOCK, x=-9, pitch=-13)), (2.4, still(KNOCK, x=-3, sb=-4)), (6, still(KNOCK, x=-3, sb=-6, y=-1)), (10.6, mk(SAG, x=-11, y=38, sb=26, ra=-104, rr=20, sa=250, two=.5)), (13, mk(_o, y=33.4, sa=271)), (15, mk(_o, sa=271))], 16, .45, dict(hp=.8))
DULL = f(G, F(-30, 13, 0, 8, 0, 1), y=39, x=-15, yaw=56, st=8, pitch=-6, sb=-2, la=22, lr=19, le=40, ra=-150, sa=212, hp=0, hy=4, rk=40, lk=26)
C['fear'] = seq([(0, G), (4, mk(G, F(-29, 22, 0, 0, 0, 3), y=39, x=-4, pitch=14, sb=12)), (7.4, DULL), (11, still(DULL, y=-.8, hp=10, hy=8)), (13, still(DULL, y=-1.2, hp=18, hy=22, hr=9, sb=8)), (15, still(DULL, y=-1.2, hp=18, hy=0, hr=-9, sb=8)), (18, mk(G, F(-29, 21, -10, 0), y=33, x=-5, pitch=32, sb=30, hp=4)), (22, mk(G, y=37)), (25, G)], 26, 1.05, dict(hy=.6, hp=.5))
# ---- two knocks on the boards, so that you know he is in
UP_ = mk(G, y=38, x=-2, yaw=50, st=-16, pitch=14, sb=10, ra=-250, rr=22, re=44, sa=116, la=-8, lr=21, hp=-6); KN_ = mk(G, y=34.6, x=2, yaw=40, st=6, pitch=28, sb=26, ra=-364, rr=22, sa=22, la=-8, lr=20, hp=6)
C['idle2'] = seq([(0, G), (4, mk(G, y=38, sb=14, pitch=18)), (9, UP_), (11, still(UP_, sa=8)), (12.6, KN_), (15, mk(KN_, sa=58, ra=-346, y=36)), (17, mk(KN_, sa=60, ra=-344, y=36)), (18.4, still(KN_, y=-.6)), (21, still(KN_, y=.6, hp=-10, hy=4)), (25, still(KN_, y=.2, hp=-12, hr=10, sb=4)), (29, mk(G, y=36, ra=-250, rr=23, sa=130)), (32.4, mk(G, y=35, sa=222)), (35, G)], 36, 2.9, dict(hp=.6))
# ---- going down
FAT = dict(y=10.6); BK = lambda x, **q: BACK(G, x, **mk(dict(y=10.6, ra=150, la=20, lr=26, rs=11, ls=-9), **q))
def die1():
    """nobody has ever pushed him over; it takes him a moment to see that it has been done"""
    k = [(0, mk(KNOCK, x=-8, y=43, pitch=-10)), (2.4, KNOCK), (6, mk(G, LIMP, F(-20, 0, 0, 26, 0, 4), x=-11, y=47, yaw=36, pitch=-8, sb=-20, hp=-30, ra=-190, rr=28, la=60, lr=28)), (9, mk(G, LIMP, F(-10, -4, 10, 20), x=-8, y=49, yaw=30, pitch=-10, sb=-22, hp=-34, ra=-236, rr=28, la=120, lr=28))]
    k += topple(mk(G, sb=-20), 10, 21, -6, -1, 10., y=10.6, sb=(-22, -4), hp=(-34, -86), ra=(-250, -190), rr=(28, 27), rs=(4, 11), la=(130, 170), lr=(28, 25), ls=(-2, -9), yaw=(30, 16), hy=(14, 18))
    e = mk(k[-1][1], rfy=1, lfy=1); k += [(22.4, mk(e, y=e['y']+3.4, pitch=-80, rfy=14, lfy=17, hp=-70)), (24.4, mk(e, rfy=2., lfy=3.)), (25.8, mk(e, y=e['y']+.9)), (27.4, e), (33, e)]
    c = clip(step(K(k, 34, dict(hp=.6))), dur=1.); let_go(c, w, 9, 11, 26, 360.); c['hold'] = True; return c
C['die1'] = die1()
C['die5'] = fold_fall(w, G, 38, 1.36, up=.36, wp=(42, 0.)); C.update(falls(w, G, 'arch', 'fold', arch=dict(wp=(38, 0.)), fold=dict(wp=(42, 0.))))
def die3():
    """he keeps coming. One step; another; both hands out for you; and he runs out of road"""
    W_ = lambda x, r, l, rp, lp, **q: mk(G, LIMP, F(r, l, rp, lp), mk(dict(x=x, yaw=30, st=0, pitch=16, sb=10, sr=0, hr=0, hp=-8, hy=10, rk=24, lk=24, lens=.2), **q))
    k = [(0, mk(KNOCK, x=-9, y=43, pitch=-14)), (3, mk(KNOCK, x=-13)), (6, still(KNOCK, x=-1, y=-1, sb=-2)), (8.6, W_(-4, -20, 17, -30, 0, y=41, pitch=20, sb=20, hp=16, ra=-110, rr=26, la=-50, lr=24)), (13, W_(16, 42, 17, 18, -54, y=38, yaw=16, st=14, pitch=20, sb=10, roll=6, ra=-40, rr=27, la=-10, lr=26)), (15, W_(22, 42, 16, 0, -66, y=33, yaw=14, st=16, pitch=26, sb=16, roll=8, ra=-30, rr=27, la=0, lr=26)),
         (21, W_(34, 42, 24, -20, -50, y=40, yaw=30, st=-4, pitch=18, sb=4, roll=-6, hp=-14, ra=0, rr=28, la=14, lr=28)), (24.4, mk(W_(39, 42, 18, -24, -66, y=36, yaw=28, st=-2, pitch=34, sb=6, hp=-20, ra=8, rr=28.4, la=20, lr=28.4), lfy=0.)), (27.4, mk(W_(44, 34, 12, -76, -80, y=25, yaw=26, pitch=46, sb=6, hp=-22, ra=14, rr=28.4, la=26, lr=28.4), lfy=1.), 'in')]
    e = FACE(G, 51, y=10.6, r=(-58, 1, -86), l=(-50, 1, -84), ra=6, rr=26, la=-14, lr=26, rs=12, ls=-10, lk=80)
    k += [(31, mk(e, y=11.6, x=49, pitch=79, lfy=16, rfy=5, ra=30, la=10, hp=66), 'in'), (32.6, mk(e, y=14.4, pitch=78, rfy=9, lfy=12, hp=70)), (34.4, e, 'in'), (35.4, mk(e, y=11.4)), (36.6, e), (39, e)]
    c = clip(step(K(k, 40, dict(hp=.5))), dur=1.54); let_go(c, w, 4, 9, -44, 180.); c['hold'] = True; return c
C['die3'] = die3()
def die2():
    """he looks down at it; the club goes; one knee, and the road jumps; the other; and then all of it"""
    e = FACE(G, 30, y=10.6, ra=-172, rr=28.4, re=0, la=-10, lr=26, le=0, rs=11, ls=-10); S_ = f(G, LIMP, F(-20, 12, 0, 0), y=46, x=-4, yaw=44, pitch=6, sb=18, hp=36, ra=-110, rr=27, sa=226, la=-56, lr=17, ls=5, rk=30, lk=30)
    ONE = mk(G, LIMP, F(-22, 20, -80, 0, 1, 0), y=26, x=0, yaw=40, pitch=14, sb=30, hp=40, ra=-96, rr=27, la=-60, lr=17, ls=5, rk=-40, lk=30)
    k = [(0, mk(FOLD, x=-9, y=36)), (3, FOLD), (9, S_), (14, still(S_, sb=3, hp=5, y=-.6)), (17.6, mk(ONE, y=24.4), 'in'), (19, mk(ONE, y=27)), (22, ONE), (24.6, mk(KNP(G, 0, y=23.4, sb=26, hp=30, la=-84)), 'in'), (26, KNP(G, 0, y=25.6, sb=18, hp=20)), (31, KNP(G, 0, y=25.8, sb=-4, pitch=-4, hp=-34)), (34, KNP(G, 4, y=25.4, sb=4, pitch=14, hp=-10)), (38.4, mk(e, x=29, pitch=81), 'in'), (39.8, mk(e, y=e['y']+3., pitch=80, rfy=5, lfy=7)), (41.4, e), (42.6, mk(e, y=e['y']+.8)), (44, e), (45, e)]
    c = clip(step(K(k, 46, dict(hp=.6))), dur=1.53); let_go(c, w, 12, 7, 40, 360.); c['hold'] = True; return c
C['die2'] = die2()
def die4():
    """on his knees, both hands on the club stood upright in the road; he lifts his head once; it comes down and he does not"""
    k_ = lambda y, **q: KNP(G, -4, y=y, two=1., sa=271., lopen=1., rk=50, lk=50, **q)
    k = [(0, mk(KNOCK, x=-9, pitch=-13)), (2.6, KNOCK), (8, mk(SAG, x=-10, y=39, sb=24, ra=-104, rr=20, sa=250, two=.5)), (11, mk(SAG, sa=271, x=-9)), (15.6, k_(22, sb=34, pitch=20, hp=46), 'in'), (17.4, k_(25.6, sb=26, pitch=16, hp=36)), (24, k_(25, sb=28, pitch=18, hp=42)), (30, k_(26, sb=4, pitch=8, hp=-22)), (35, k_(26, sb=2, pitch=8, hp=-26)), (39.6, k_(23, sb=40, pitch=26, hp=64), 'in'), (41.4, k_(24, sb=36, pitch=25, hp=58)), (44, k_(22.6, sb=42, pitch=27, hp=70)), (46, k_(22.4, sb=43, pitch=27, hp=72))]; k = slump(G, k, 14, y=10.6)
    P = step(K(k, 62, dict(hp=.5))); lean(P, 11, 46, 27); c = clip(P, dur=62/28); let_go(c, w, 47, 8, 40, 360.); c['hold'] = True; return c
C['die4'] = die4()
for n_, c_ in C.items():
    if n_ in ('overhead', 'atk_b'): rest(c_, G)
    if n_ not in ('walk', 'charge'): onsheet(clear(c_, w), w)
LOOKS = {w: LOOK}; ALL = {w: finish(w, C)}
