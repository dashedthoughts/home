"""The bandit: jumpy, showy, never quite in balance. A claw of a hand out in front, the blade thrown up behind."""
from foekit import *
from clips_foes import LOOKS as L_
LOOK = L_['bandit']; w = 'bandit'
G = full(F(28, -26, 0, -30, 0, 0), y=37, x=-1, yaw=46, st=-8, pitch=26, sb=20, hp=-4, hy=10, two=0., lopen=1., ra=146, rr=21, rs=3, re=44, sa=152, ss=-6, la=-24, lr=26, ls=-2, le=14, rk=24, lk=18)
f = lambda *a, **k: fit(mk(*a, **k), w)
ARCH = f(G, F(24, -20, 24, -8, 15, 0), y=43, x=-13, yaw=66, st=-22, pitch=-24, sb=-22, ra=118, rr=26, rs=2, sa=206, ss=8, la=34, lr=27, ls=2, hp=14, hy=8, rk=30, lk=34, lens=.55)
LEAP = mk(G, F(36, -26, 16, -70, 20, 12), y=52, x=2, yaw=34, st=-10, pitch=18, sb=-6, ra=88, rr=28, rs=0, sa=112, la=-150, lr=24, ls=-4, hp=0, hy=8, rk=26)
CUT = LG(mk(G, F(36, -31, 0, -62, 0, 0), y=30, x=11, yaw=14, st=12, pitch=42, sb=14, ra=-2, rr=28.4, rs=0, sa=-8, ss=18, la=176, lr=26, ls=-4, hp=0, hy=8, lens=.75, rk=16), w)
FLOP = f(G, F(24, -31, 0, -50, 0, 42), y=39, x=17, yaw=8, st=26, pitch=66, sb=20, ra=-112, rr=27, rs=6, sa=-166, ss=16, la=128, lr=27, ls=-6, hp=6, hy=10, rk=30, lens=.65)
DRAG = f(G, F(26, -26, 0, -30), y=28.5, x=-10, yaw=88, st=-34, pitch=30, sb=24, ra=-128, rr=27, rs=-4, sa=-172, ss=-10, la=0, lr=22, ls=4, le=30, hp=0, hy=8, rk=34, lk=30)
RIP = LG(mk(G, F(36, -22, 0, -64, 0, 0), y=42, x=13, yaw=-6, st=34, pitch=-14, sb=-26, ra=64, rr=28.4, rs=4, sa=74, ss=20, la=-152, lr=26, ls=-4, hp=-10, hy=10, lens=.6), w, 26)
CRANE = f(G, F(12, -14, -34, 0, 26, 0), y=44, x=-11, yaw=70, st=-12, pitch=-14, sb=-14, ra=108, rr=25, rs=4, re=44, sa=170, la=6, lr=27, ls=2, hp=4, hy=10, rk=30, lk=24)
CRANE = mk(CRANE, y=46, rfy=30)
TUCK = mk(G, FT(2, 20, -12, -24, -50, 30, 20), y=60, x=2, yaw=40, st=-10, pitch=8, sb=-22, two=1., ra=112, rr=24, rs=0, sa=214, hp=16, hy=8, rk=34, lk=34)
CHOP = LG(mk(G, F(32, -20, 0, -56), y=27, x=9, yaw=22, st=4, pitch=44, sb=26, two=1., ra=-22, rr=28.4, rs=-2, sa=-14, ss=10, hp=6, hy=8, rk=36, lk=12, lens=.75), w, 27, slack=.2)
STUCK = mk(CHOP, y=22.5, x=11, pitch=46, sb=38, ra=-50, sa=-30, hp=20)
KNOCK = f(G, F(26, -32, 40, -10, 4, 0), y=40, x=-16, yaw=24, st=26, pitch=-26, sb=-32, ra=150, rr=27, sa=176, la=40, lr=27, hp=-40, hr=14, hy=14, rk=30, lk=30)
FOLD = LG(mk(G, F(20, -30, 0, -40), y=31, x=-13, yaw=70, st=24, pitch=40, sb=46, ra=-140, rr=27, sa=-160, la=-50, lr=16, ls=6, hp=56, hy=-10, sr=-12), w, 28)
PANT = mk(G, F(16, -24, 0, 0, 0, 0, 30, 30), y=41, x=-7, yaw=36, st=2, pitch=52, sb=40, ra=-102, rr=27.5, rs=6, sa=-152, la=-84, lr=22, ls=-1, le=34, hp=30, hy=12, rk=40, lk=40)
COWER = f(G, F(12, -30, 34, 0, 3, 0), y=38, x=-19, yaw=60, st=-14, pitch=-24, sb=-6, ra=168, rr=22, sa=196, la=36, lr=18, ls=6, le=50, hp=8, hy=-16, hr=-12, rk=40, lk=40)
GUARDP = LG(mk(G, F(24, -29, 0, -30), y=30, x=-4, yaw=40, st=-10, pitch=22, sb=24, two=1., ra=6, rr=17, rs=-2, sa=78, ss=16, re=34, le=34, hp=6, hy=10), w, 26)
WAIT = LG(mk(G, F(20, -30, 0, -40), y=31, x=-2, yaw=62, st=-26, pitch=30, sb=22, two=1., ra=-128, rr=22, rs=-2, sa=166, ss=2, hp=-8, hy=10, le=20), w, 28)

KEYS = dict(guard=(G, 0), arch=(ARCH, 40), leap=(LEAP, 260), cut=(CUT, 260), flop=(FLOP, 60), drag=(DRAG, 40), rip=(RIP, 120), crane=(CRANE, 0), tuck=(TUCK, 160), chop=(CHOP, 200), stuck=(STUCK, 0),
    knock=(KNOCK, 0), fold=(FOLD, 0), pant=(PANT, 0), cower=(COWER, 0), guardp=(GUARDP, 0), wait=(WAIT, 0))
C = {}
HP = dict(hp=.6, hy=.6)
# ---- waiting: he cannot keep still; the weight hops, the fingers of the free hand go
def _i(p, w_, q, d):
    h = max(0., np.sin(4*np.pi*p))**3; return dict(y=d['y']+1.1*h, la=d['la']+3*np.sin(6*np.pi*p), lr=d['lr']-1.2*abs(np.sin(6*np.pi*p)), sa=d['sa']+4*np.sin(4*np.pi*p-.6), rfp=9*h)
C['idle'] = breath(G, 26, 1., 1.73, _i)
C['walk'] = stride(G, w, flex=20, hipadd=9, amp=dict(hip=1.25, knee=.8, ank=.8), up=lambda p, c, s, c2, G: dict(yaw=42-9*c, st=-6+9*c, pitch=24+2*c2, sb=20, roll=4*s, hy=10, la=-20+12*c, lr=25+2*s, sa=152+7*c2, ra=146+4*c, hr=5*s))
C['charge'] = stride(G, w, 20, RUN, 190, 190, stance=.31, lift=5.6, hipadd=-2, amp=dict(hip=1.42, knee=1.04), up=lambda p, c, s, c2, G: dict(yaw=30-10*c, pitch=36+2*c2, sb=16+3*c2, st=-6+13*c, roll=3*s, hp=-10+2*c2, hy=8, ra=128+6*c2, rr=26, rs=5, re=40, sa=176+10*np.cos(4*np.pi*(p-.2)), ss=8, la=-40+62*c, lr=22, ls=-3, le=26))
# ---- the cut: flings himself backwards on one heel, hangs there with a leg in the air, then the whole man goes over the blade and stands on one foot, arms going
C['cut'] = blow3([(0, G), (2, mk(G, y=30, x=2, pitch=36, sb=30, ra=100, sa=120)), (6, ARCH), (11, still(ARCH, y=-1, st=-3, sa=4, rfy=1.5)), (15, still(ARCH, y=-2, x=-1.5, st=-5, sb=-4, sa=9, ra=5, rfy=3)), (17, LEAP, 'in'), (18, CUT), (19, mk(CUT, y=29, x=14, pitch=50, ra=-46, sa=-60, la=160)), (20.6, FLOP),
    (24, still(FLOP, la=-34, lfy=-2, sb=2)), (27.5, still(FLOP, la=26, lfy=1.5, pitch=-3)), (31, still(FLOP, la=-20, lfy=-3, pitch=2, x=1)), (35, mk(G, F(27, -10, 0, -30), x=7, y=35, pitch=36, ra=-150, rr=25, sa=-196, la=10)), (38.3, mk(G, y=31.6, sa=147-360, ra=146-360)), (39, mk(G, sa=152-360, ra=146-360))], (18, 5, 17), (.55, .12, .5), HP)
# ---- the answer to his own cut: drags the point through the dust behind him, then rips it up and lets it carry him on to his toes
C['cut2'] = blow3([(0, G), (2, mk(G, y=31, x=1, ra=196, sa=170, la=-40)), (5, mk(DRAG, ra=232, sa=188)), (13, still(mk(DRAG, ra=232, sa=188), y=-2, x=-2, st=-5, pitch=3)), (14, mk(DRAG, F(30, -26, 0, -50), x=0, y=29, yaw=50, st=-10, ra=268, rr=28, sa=236, la=-60)), (15, mk(RIP, x=9, y=36, yaw=4, st=20, pitch=30, sb=4, ra=346, sa=354, ss=26, la=-120)), (16, mk(RIP, y=42, ra=396, sa=400, sb=-16)), (17.2, mk(RIP, ra=424, sa=434)),
    (22, still(mk(RIP, ra=424, sa=434), y=.8, sb=-4, sa=10, ra=4)), (26, still(mk(RIP, ra=424, sa=434), y=-.4, sb=-2, sa=14, ra=5)), (31, mk(G, F(30, -24, 0, -34), y=37, x=5, pitch=12, sb=6, ra=486, sa=492, la=-60)), (35, mk(G, ra=506, sa=512))], (15, 5, 16), (.55, .12, .5), HP)
# ---- the crane: up on one leg, beckons, springs, and buries the blade in the road; it takes two tugs to get it out
UPH = mk(CRANE, two=0.)
C['atk_b'] = blow3([(0, G), (2, mk(G, y=28, x=1, pitch=34, sb=28, la=-50)), (5, CRANE), (7, mk(CRANE, la=30, lr=17, le=26)), (9, mk(CRANE, la=4, lr=28)), (11, mk(CRANE, la=32, lr=16, le=26, y=45.4)), (13, mk(CRANE, y=41, la=0, lr=27, pitch=-18, sa=176, rfy=33)), (14.4, mk(CRANE, y=36, x=-10, sb=6, pitch=6, rfy=24, la=-30)), (16, TUCK), (17, mk(TUCK, y=57, x=5, ra=104, sa=196)), (18, CHOP), (19, mk(CHOP, y=24, ra=-42, sa=-26, sb=34)), (20, STUCK),
    (26, still(STUCK, y=.4, sb=-2)), (28, mk(STUCK, y=25, x=8, pitch=34, sb=26, hp=6)), (29.4, still(STUCK, y=.6)), (31.4, mk(STUCK, y=26, x=7, pitch=30, sb=22, hp=4)), (32.4, still(STUCK, y=.8, x=-1)), (35, mk(G, F(29, -30, 0, -30), y=35, x=-5, pitch=-4, sb=-10, two=.2, ra=60, rr=26, sa=96, la=10)), (39, mk(G, y=32)), (40, G)], (18, 5, 18), (.55, .12, .52), HP)
# ---- hands over his face
C['guard'] = seq([(0, G), (2, mk(GUARDP, y=28, sa=100)), (4, mk(GUARDP, sa=70)), (6, GUARDP)], 7, .175)
C['block'] = seq([(0, f(GUARDP, F(22, -32, 22, -10), y=33, x=-11, pitch=-12, sb=-6, sa=112, ra=34, rr=15, hp=-8)), (3, f(GUARDP, F(22, -32, 26, -10, 1, 0), y=32, x=-13, pitch=-15, sb=-8, sa=118, ra=38, rr=14, hp=-8)), (7, mk(GUARDP, x=-7, y=31)), (9, mk(GUARDP, y=29, sb=27)), (10, GUARDP)], 11, .3)
C['stun'] = seq([(0, mk(KNOCK, x=-11, y=41, pitch=-18)), (2, KNOCK), (6, still(KNOCK, sb=-3, la=16, y=-1)), (10, mk(G, F(16, -31, 0, -30), y=29, x=-10, pitch=36, sb=34, hp=20, la=-60)), (13, mk(G, y=31, x=-3)), (15, G)], 16, .4, dict(hp=.6, la=.4))
C['stun2'] = seq([(0, mk(FOLD, x=-9, y=33, pitch=32, sb=36)), (2, FOLD), (6, still(FOLD, y=-1.6, sb=3, hp=5)), (10, mk(G, F(22, -31, 0, -30), y=36, x=-8, yaw=54, st=4, pitch=10, sb=6, hp=-14, hr=-10, ra=176, sa=190)), (13, mk(G, y=31.6, x=-2)), (15, G)], 16, .4, dict(hp=.6))
C['openin'] = seq([(0, mk(KNOCK, x=-11, y=41, pitch=-18, ra=120, sa=140)), (3, still(KNOCK, x=-3, sb=-6, hp=-10)), (6, still(KNOCK, x=-4, sb=-6, hp=-12, la=30)), (11, mk(PANT, y=37, x=-9, sb=48, ra=238, sa=196)), (14, still(mk(PANT, ra=258, sa=208), y=1)), (15, mk(PANT, ra=258, sa=208))], 16, .45, dict(hp=.8))
PANT = mk(PANT, ra=258, sa=208)
def _o(p, w_, q, d): return dict(x=d['x']+.9*np.sin(2*np.pi*p), rk=40+9*np.sin(4*np.pi*p), lk=40-7*np.sin(4*np.pi*p+1), hr=5*np.sin(2*np.pi*p))
C['open'] = breath(PANT, 22, 2.6, 1.1, _o)
C['fear'] = seq([(0, G), (1.6, mk(G, F(27, -29, 20, 0, 5, 5), y=44, x=-7, pitch=-10, sb=-14, ra=120, sa=110, la=40)), (4, COWER), (7, mk(COWER, y=34, sb=10, hp=16, la=52, lr=15)), (9, still(COWER, y=-3.4, sb=16, hp=8, hr=8)), (11, still(COWER, y=-4, sb=16, hp=8, hr=-6)), (15, mk(COWER, F(14, -30, 0, -20), y=33, x=-12, pitch=4, sb=14, hy=26, la=-6, lr=20, hr=0)), (20, mk(G, y=30, x=-4, sa=140)), (23.5, G), (25, G)], 26, .95, HP)
# ---- bored: blade on the shoulder, chin out, come on then; a twirl that nearly gets away from him
S_ = f(G, F(13, -17, 0, 0, 0, 0, 34, 20), y=47, x=-4, yaw=34, pitch=-16, sb=-14, st=-4, ra=-10, rr=16, rs=2, re=30, sa=150, la=-14, lr=26, ls=0, hp=-16, hy=12, hr=10)
B_ = mk(S_, la=36, lr=16, le=24, pitch=-12, sb=-10, hp=-8)
C['idle2'] = seq([(0, G), (3, mk(G, y=29, sb=26)), (7, S_), (11, still(S_, sb=-2)), (13, B_), (15, mk(S_, la=2, lr=28, hp=-20)), (17, B_), (19, mk(S_, la=2, lr=28, hp=-20)), (23, still(S_, sb=-3, hr=6, y=.4)), (26, mk(S_, F(20, -22), y=43, x=-1, pitch=8, sb=8, ra=-46, rr=26, sa=-40, hp=8, hr=0, la=-40)), (28.5, mk(S_, F(24, -27, 0, -20), y=39, x=0, ra=20, rr=26, sa=-216, pitch=14, sb=10, hp=0, hr=0)), (31, mk(G, y=30.5, sa=-222, ra=140, la=20)), (33, mk(G, sa=-203)), (34, mk(G, sa=-208)), (35, mk(G, sa=-208))], 36, 2.6)
# ---- across from him, at dusk
TELL = LG(mk(WAIT, y=27.5, x=-5, pitch=38, sb=28, st=-34, yaw=70, ra=-138, rr=23, sa=172, hp=-14), w, 27)
C['sowait'] = breath(WAIT, 26, 1., 2.17, lambda p, a, b, d: dict(hr=2*np.sin(2*np.pi*p)))
C['sotell'] = seq([(0, WAIT), (2, mk(WAIT, y=32, sb=18)), (5, TELL), (12, still(TELL, y=-.9, st=-3))], 13, .42)
C['sofeint'] = seq([(0, WAIT), (2, mk(WAIT, y=33, x=3, st=-14, pitch=34, ra=-116, sa=152, hp=-14)), (4, mk(WAIT, y=33, x=2.6, st=-16, ra=-116, sa=152)), (9, WAIT)], 10, .32)
SL = mk(CUT, x=12); SE = mk(FLOP, sa=194-360, ra=-112)
C['sostrike'] = seq([(0, still(TELL, x=4, y=-1)), (1, mk(LEAP, y=36, x=6, pitch=34, ra=-60, rr=27, sa=160-360, ss=60)), (2, mk(SL, sa=-60, ra=-30, ss=40)), (3, mk(SL, sa=4, ra=6)), (4.4, mk(RIP, F(38, -22, 0, -70), y=36, ra=50, sa=70, pitch=6, sb=-10)), (6, mk(RIP, y=39, x=15, ra=80, sa=112)), (14, still(mk(RIP, y=39, x=15, ra=80, sa=112), y=-.8, sb=-3)), (17, still(mk(RIP, y=39, x=15, ra=80, sa=112), y=-.6, sb=-2)), (24, mk(G, x=5, y=34)), (27, G)], 28, .78)
# ---- going down
C['die1'] = thrown_arch(w, G, 34, 1.)
C['die5'] = thrown_fold(w, G, 38, 38/31, end=BACK(G, -50, r=(28, 0, 6), l=(47, 1, 54), rk=50, ra=150, la=10, hr=14))
C['die3'] = spun(w, G, 40, 1.38, (5, 17, 34, 540), 2)
def die2():
    """he does not believe it: one more swing, his feet cross, he turns on his own heel and goes over sideways, seat in the air"""
    z = dict(LIMP); e = FACE(G, 14, r=(-22, 1, -84), l=(-26, 1, -86), y=21, pitch=108, sb=10, hp=70, hy=40, hr=20, ra=-192, la=-10, lr=24, rk=36, lk=20)
    k = [(0, mk(KNOCK, x=-9, y=41, pitch=-14)), (3, mk(KNOCK, x=-12)), (9, mk(FOLD, x=-8, y=34, la=-60, lr=13, sb=36)), (13, still(mk(FOLD, x=-8, y=34, la=-60, lr=13, sb=36), y=-1, hp=6)),
         (17, mk(G, F(30, -8, 0, -30), y=42, x=8, yaw=20, st=10, pitch=16, sb=0, ra=96, rr=27, sa=150, la=-60, lr=14, ls=5, hp=0)), (20, mk(G, F(18, 34, -20, 0), y=40, x=16, yaw=2, st=24, pitch=46, sb=26, ra=-40, rr=28, sa=-50, la=-160, lr=26, hp=20)), (24, mk(G, z, F(12, 30, -10, 0), y=42, x=12, yaw=-10, st=20, pitch=-28, sb=-32, ra=-190, rr=26, sa=-160, la=140, lr=26, hp=-40)), (28, mk(G, z, F(10, 26, 0, 0), y=41, x=14, yaw=0, st=8, pitch=-6, sb=-6, ra=-120, rr=26, la=-160, lr=26, hp=-10)),
         (32, mk(G, z, F(8, 2, -60, -70, 1, 1), y=25, x=16, yaw=8, pitch=20, sb=16, hp=30, ra=-120, rr=26, la=-140, lr=26), 'in'), (35, mk(G, z, F(4, -2, -70, -76, 1, 1), y=24, x=17, yaw=12, pitch=30, sb=22, hp=40, ra=-130, rr=26, la=-100, lr=26)), (39, mk(e, pitch=103), 'in'), (40.6, mk(e, y=e['y']+1.4, pitch=99)), (42.5, e), (45, e)]
    c = clip(step(K(k, 46, dict(hp=.6))), dur=1.53); let_go(c, w, 22, 9, 46, 0.); c['hold'] = True; return c
C['die2'] = die2()
def die4():
    """to his knees; looks at his own hand; looks up; topples backwards over his heels"""
    z = dict(LIMP); KN = dict(rfp=-82, lfp=-84, rfy=1, lfy=1, rk=26, lk=26); kn = lambda x, **q: mk(G, z, F((x-22)/KF, (x-27)/KF), KN, mk(dict(x=x, y=25, yaw=28, st=0, pitch=0, sb=8, hp=20, hy=14, ra=-96, rr=26, rs=6, la=-60, lr=16, ls=4), **q))
    e = BACK(G, -26, r=(20, 0, -10), l=(26, 0, -20), y=9.5, pitch=-90, sb=-6, rk=60, lk=50, ra=130, la=60, lr=27, hr=16)
    k = [(0, mk(FOLD, x=-8, y=36)), (3, FOLD), (7, mk(FOLD, x=-9, y=33, sb=38, la=-40)), (12, kn(-4, y=22.5, sb=30, hp=44), 'in'), (14, kn(-4, y=25.5, sb=22, hp=36)), (20, kn(-4, y=25, sb=16, hp=36, la=-12, lr=17, ls=5, le=30)), (29, kn(-4, y=25, sb=18, hp=34, la=-4, lr=18, ls=5, le=30, hr=8)), (33, kn(-5, y=26, sb=-8, pitch=-6, hp=-24, la=-40, lr=22)), (37, kn(-6, y=26, sb=-18, pitch=-14, hp=-46, la=-90, lr=25)),
         (41, mk(e, y=12, x=-22, pitch=-76, sb=-22, ra=100, la=80), 'in'), (42.6, mk(e, y=11.5, pitch=-84)), (44.4, e), (49, e)]
    c = clip(K(k, 50, dict(hp=.6)), dur=50/28); let_go(c, w, 15, 9, 30, 360.); c['hold'] = True; return c
C['die4'] = die4()
for k_ in ('idle', 'open', 'walk', 'charge', 'sowait'): pass
for n_, c_ in C.items():
    if n_ not in ('walk', 'charge'): onsheet(clear(c_, w), w)
LOOKS = {w: LOOK}; ALL = {w: finish(w, C)}
