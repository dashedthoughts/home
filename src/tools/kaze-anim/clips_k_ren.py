"""Ren, redrawn to the anime bar. Key drawings first (judge them with poses.py), then the timing: sink, hold, snap, hold, breathe out."""
from clips_ren import *
from clips_ren import C as C1
from clips_ren2 import steps, footyaw, reach, ramp, pin, ends, brim, B2
from prev import look
from rig import unit
from cam import project
LOOK = look(); C = {}
def F(r, l, rp=0, lp=0, ra=12, la=16, rz=5, lz=-5):
    """footprints: where, how far the heel or toe is up, which way each foot points. Both soles on the floor unless a pose says otherwise (rfy, lfy)"""
    return dict(rfx=r, lfx=l, rfp=rp, lfp=lp, rfy=0., lfy=0., rfa=ra, lfa=la, rfz=rz, lfz=lz)
GUARD_OLD = GUARD
# ---- how he stands. Low, a body length wide, chest wound back, the point on you
G = GUARD = mk(F(31, -37, 0, -50, 10, 6, 6, -5), y=34, x=0, yaw=34, pitch=22, sb=16, st=-20, sr=0, hp=2, hy=8, hr=0, drawn=1., two=1., saya=0., rr=24, ra=-52, rs=-1, re=18, le=18, sa=22, ss=6, rk=24, lk=6, cam=14., lens=.55)
S = STAND = mk(F(10, -11, 0, -6), y=48.6, x=-1, yaw=34, pitch=3, sb=7, st=6, hp=9, hy=14, hr=2, drawn=0., two=0., saya=1., ra=-86, rr=26.5, rs=2, re=4, le=26, rk=10, lk=8, cam=14., lens=.5)
K = mk(G, F(30, -37, 0, -52), y=32, x=0, yaw=52, st=-26, pitch=16, sb=14, ra=-10, rr=25, rs=-4, sa=98, ss=-6, re=34, le=24, hp=2)
ONE = dict(two=0., lopen=1.)
def still(d, **k): return mk(d, **{q: d.get(q, REST.get(q, 0.))+v for q, v in k.items()})   # the same drawing a breath later
def feet(P, top=5., soft=.5):
    """a foot that travels between two drawings has left the ground"""
    for s in 'rl':
        X = np.array([d[s+'fx'] for d in P]); v = np.abs(np.gradient(X)); v[0] = v[-1] = 0.
        for d, u in zip(P, v): d[s+'fy'] = max(d[s+'fy'], float(min(top, 1.1*max(0., u-soft))))
    return P
def cut(keys, nw, na, nr, w, a, r, lag=None, first=None, **k):
    P = feet(keyed(keys, nw+na+nr, lag=lag or {})); 
    return clip(P, seg=[(nw, w), (na, a), (nr, r)], ev=nw, **k)
def act(keys, n, seg=None, lag=None, a=None, b=None, post=None, **k):
    P = keyed(keys, n, lag=lag or {}); feet(P)
    if post: post(P)
    return clip(ends(P, a, b), seg=seg, **k)

# ---- the key drawings
GATHER = mk(G, F(23, -30, 0, -20, 10, 20), y=26.5, x=-10, yaw=46, st=-24, pitch=48, sb=22, sr=4, ra=-143, rr=27.5, rs=-3, sa=-166, ss=0, hp=-4, hy=8, re=20, le=20, rk=30, lk=30)
ARCH = mk(G, F(17, -18, 24, -10, 6, 10), y=41, x=-13, yaw=52, st=-26, pitch=-20, sb=-24, ra=112, rr=22, rs=-2, sa=208, ss=8, hp=14, hy=10, re=50, le=44, rk=20, lk=40)
REACH = mk(G, F(40, -31, 14, -68, 7, 4), rfy=7, lfy=4, y=41, x=6, yaw=26, st=-4, pitch=26, sb=4, ra=66, rr=28.4, rs=0, sa=78, ss=6, hp=-4, hy=8, re=30, le=30, lens=.6)
CUT = mk(G, F(46, -36, 0, -66, 4, -8), y=28, x=10, yaw=16, st=10, pitch=38, sb=14, ra=0, rr=28.4, rs=0, sa=-8, ss=16, hp=4, hy=8, rk=14, lk=6, lens=.75)
HOLD = mk(G, F(47, -34, 0, -70, 4, -8), y=22.5, x=15, yaw=-6, st=30, pitch=42, sb=16, ra=-104, rr=27, rs=8, sa=-168, ss=20, **ONE, la=148, lr=27, ls=-6, le=10, hp=-2, hy=8, rk=24, lk=4, lens=.65)
RISE = mk(G, F(27, -30, 0, -60, 6, -6), y=43, x=9, yaw=-4, st=34, pitch=-12, sb=-26, ra=80, rr=28, rs=4, sa=104, ss=8, **ONE, la=-140, lr=26, ls=-4, hp=-14, hy=10, lens=.6)
LEVEL = mk(G, F(43, -36, 0, -64, 12, -14), y=28, x=6, yaw=-20, st=38, pitch=26, sb=18, ra=-6, rr=28, rs=12, sa=8, ss=38, **ONE, la=176, lr=27, ls=-6, le=10, hp=2, hy=10, rk=26, lens=.75)
WIND3 = mk(G, F(28, -31, 0, -24, 8, 14), y=27, x=-9, yaw=66, st=-18, pitch=36, sb=18, ra=172, rr=24, rs=2, sa=182, ss=6, re=34, le=30, hp=2, hy=8, rk=30, lk=30)
FIN3 = mk(G, F(47, -41, 0, -76, 4, -8), y=26, x=9, yaw=10, st=26, pitch=66, sb=8, ra=-3, rr=28.4, rs=2, sa=-1, ss=-10, **ONE, la=152, lr=27.5, ls=-6, le=6, hp=-18, hy=10, rk=16, lens=.8)
SPLIT = mk(G, F(40, -46, 22, -78, 6, -4), rfy=13, lfy=16, y=43, x=2, yaw=22, st=14, pitch=48, sb=16, ra=168, rr=27, rs=8, sa=182, ss=10, **ONE, la=-158, lr=26, ls=-6, hp=-18, hy=8, lens=.6)
UNDER = mk(G, F(40, -40, 0, -70, 6, 0), y=21, x=2, yaw=40, st=20, pitch=58, sb=22, ra=160, rr=26, rs=6, sa=178, ss=10, **ONE, la=-70, lr=26, ls=-6, hp=-8, hy=10, lens=.65)
LUNGE = mk(G, F(46, -38, 0, -72, 4, -8), y=25, x=8, yaw=-14, st=34, pitch=36, sb=16, ra=-4, rr=28.4, rs=6, sa=-2, ss=24, **ONE, la=172, lr=27, ls=-6, hp=0, hy=8, lens=.8)
BLOWN = mk(G, F(24, -33, 18, 0, 6, 4), y=36, x=-10, yaw=20, st=30, pitch=-26, sb=-34, hp=-30, hr=8, ra=40, rr=26, rs=6, sa=80, **ONE, la=20, lr=26, ls=-6, mood=1.)
FOLD = mk(G, F(13, -36, 26, -10, 8, 4), y=37, x=-19, yaw=30, st=-4, pitch=48, sb=50, hp=34, hr=8, ra=-14, rr=28, rs=6, sa=-24, ss=24, two=0., lopen=1., la=-2, lr=26, ls=-4, le=8, rk=14, lk=20, mood=1.)
PITCHED = mk(G, F(40, -24, 0, -76), y=30, x=14, yaw=30, st=-16, pitch=48, sb=6, hp=-24, hr=-8, ra=172, rr=27, rs=8, sa=150, ss=14, **ONE, la=10, lr=26, ls=-8, le=14, mood=1.)
BLOCKED = mk(G, F(27, -36, 24, 0), y=28, x=-15, yaw=44, st=-6, pitch=-28, sb=-24, ra=16, rr=27, rs=-3, sa=118, ss=-6, re=12, le=12, hp=2, hy=8, rk=16, lk=26, mood=1.)
HIGH = mk(G, F(33, -36, 0, -74), y=23, x=-4, yaw=34, st=-6, pitch=22, sb=16, ra=43, rr=25, rs=0, sa=166, ss=8, re=6, le=6, hp=4, hy=10, mood=1.)
SLIDE = mk(G, F(36, -38, 0, -62), y=25, x=1, yaw=30, st=10, pitch=30, sb=14, ra=40, rr=28.4, rs=6, sa=186, ss=24, re=10, le=10, hp=8, hy=14)
AIRW = mk(G, F(10, -26, -40, -84), rfy=20, lfy=26, y=50, x=0, yaw=50, st=-26, pitch=-8, sb=-26, ra=116, rr=23, rs=-2, sa=214, ss=8, re=50, le=44, hp=2, rk=30, lk=20)
AIRC = mk(G, F(30, -30, 10, -84), rfy=18, lfy=24, y=47, x=4, yaw=8, st=24, pitch=46, sb=30, ra=-58, rr=28.4, rs=2, sa=-62, ss=10, hp=-12, lens=.7)

# ---- the heavy cut: sinks, coils until it hurts, waits; then it is already over
C['heavy'] = cut([(0, G), (3, mk(GATHER, y=31, x=-6, ra=-90, sa=-120)), (6, GATHER), (9, still(GATHER, y=-1, st=-3)), (13, ARCH), (18, still(ARCH, y=-1.5, sb=-4, sa=6)),
    (19, REACH), (20, CUT), (21, mk(HOLD, y=24, ra=-70, sa=-100, la=170)), (22.5, HOLD), (30, still(HOLD, y=-.8, sb=2, la=-4)), (34, still(HOLD, y=-.6, sb=2, la=-6)),
    (40, mk(G, F(35, -37), x=1.5, y=29, ra=-76, rr=24, sa=-30, two=.7, st=-4)), (45, G)], 20, 4, 22, .36, .10, .46)
# ---- first cut: from high, straight through, the body follows the blade down
C['slash1'] = cut([(0, mk(ARCH, F(27, -27, 4, -30), x=-4, y=37.5, yaw=44, pitch=5, sb=2, ra=34, rr=22, sa=96)), (2, ARCH), (3, REACH), (4, CUT), (5, mk(CUT, y=25, ra=-34, sa=-24, ss=24, x=13)), (6.5, mk(HOLD, y=24, x=13, two=1., yaw=10, st=14, ra=-54, rr=27.5, sa=-19, ss=36)), (13, mk(HOLD, y=23.2, x=13, two=1., yaw=10, st=14, ra=-56, rr=27.5, sa=-21, ss=38)),
    (17.5, mk(G, F(35, -37), x=1, y=29, ra=-62, sa=-16, st=-6)), (21, G)], 4, 4, 14, .07, .08, .24)
# ---- second: rips upwards out of the hold, back bent the other way
C['slash2'] = cut([(0, mk(GATHER, F(36, -32, 0, -34), x=2, y=28, yaw=44, pitch=44, ra=-142, sa=-172, hp=-6)), (2, mk(GATHER, F(36, -32, 0, -40), x=3, y=25, yaw=44, pitch=52, sb=22, ra=-158, rr=28, sa=-178, hp=-10)), (3, mk(LEVEL, x=8, y=30, ra=-50, sa=-66, ss=20, yaw=14)), (4, mk(LEVEL, y=33, pitch=14, ra=4, sa=14)), (5, mk(RISE, y=40, ra=46, sa=60)), (6.5, RISE), (13, still(RISE, y=-.8, sb=-2, sa=6)),
    (18, mk(G, F(30, -35), y=33, x=1, ra=-20, sa=54, two=.7, pitch=10, sb=8)), (21, G)], 4, 4, 14, .07, .08, .26)
# ---- third: blade drawn right back behind him, then the whole body thrown flat behind a level cut that stops dead
C['slash3'] = cut([(0, mk(WIND3, x=-3, y=31, yaw=56, ra=200, sa=200)), (2.4, WIND3), (6, still(WIND3, y=-1.6, st=-5, x=-1.5)), (6.6, mk(SPLIT, F(42, -36, 14, -60), rfy=6, lfy=0, y=33, x=2, pitch=34, yaw=30, st=0, ra=150, sa=150, ss=60)), (7, mk(LEVEL, F(46, -39, 0, -70), ss=40, ra=-2, sa=2, y=27, pitch=48, sb=12, hp=-10, la=160)), (8.2, mk(FIN3, ss=16)), (10, still(FIN3, y=-1, sb=3)), (13, still(FIN3, y=-.4, ss=-6)), (22, still(FIN3, y=-1., ss=-7, sa=2, la=-5)),
    (28, mk(G, F(37, -37), x=1, y=28, yaw=16, st=0, ra=-44, sa=0, two=.6)), (32, G)], 7, 5, 21, .12, .10, .42)

# ---- the same three answers from the other side
# backhand off the left hip: the line runs from the back heel up through the arm and out of the blade
W1B = mk(G, F(28, -32, 0, -24, 8, 10), y=27, x=-8, yaw=-8, st=-36, pitch=26, sb=20, ra=-136, rr=20, rs=-8, sa=198, ss=-16, re=16, le=14, hp=2, hy=8, rk=30, lk=26)
E1B = mk(G, F(47, -37, 0, -70, 6, -8), y=27, x=9, yaw=14, st=22, pitch=40, sb=6, ra=30, rr=28.4, rs=6, sa=36, ss=16, re=14, **ONE, la=-146, lr=27, ls=-5, le=10, hp=-6, hy=8, lens=.7)
C['slash1b'] = cut([(0, mk(W1B, x=-3, y=31, st=-26)), (2.4, W1B), (3.2, mk(E1B, F(40, -36, 10, -56), y=31, x=0, yaw=8, st=-10, pitch=34, sb=14, ra=-60, rr=26, rs=-2, sa=-40, ss=0)), (4, mk(E1B, ra=-6, sa=-4, pitch=40, sb=10, y=28, yaw=8, st=6)), (5.2, mk(E1B, ra=30, sa=30)), (6.5, mk(E1B, y=26, ra=38, sa=45, sb=2)), (13, mk(E1B, y=25.2, ra=40, sa=48, sb=0)),
    (17.5, mk(G, F(36, -37), y=29, x=1, ra=-20, sa=44, two=.6, pitch=20, sb=12, st=-6)), (21, G)], 4, 4, 14, .07, .08, .24)
# the knee comes up, the blade goes over; he stamps and the point goes into the earth in front of him
W2B = mk(G, F(16, -18, -20, -14, 8, 12), rfy=21, y=45, x=-9, yaw=50, st=-24, pitch=-14, sb=-20, ra=100, rr=23, rs=-2, sa=172, ss=8, re=50, le=44, hp=10, hy=10, rk=26, lk=16)
E2B = mk(G, F(45, -33, 0, -74, 6, -8), y=22, x=12, yaw=20, st=8, pitch=46, sb=26, ra=-30, rr=28.4, rs=0, sa=-27, ss=14, re=10, le=10, hp=4, hy=8, rk=26, lens=.75)
C['slash2b'] = cut([(0, mk(W2B, y=42, rfy=10, x=-7, ra=92, sa=152, pitch=-14, sb=-16)), (2.4, still(W2B, x=-2, pitch=-6, sb=-3)), (3.2, mk(REACH, y=39, ra=54, sa=70)), (4, mk(E2B, y=27, ra=6, sa=4, sb=16, pitch=40)), (5.2, mk(E2B, y=22)), (6.4, mk(E2B, y=20.6, sa=-31, ra=-33, sb=29)), (8, E2B), (14, still(E2B, y=-.6, sb=2)),
    (18, mk(G, F(36, -36), y=28, x=1.5, ra=-48, sa=0, st=-10)), (21, G)], 4, 4, 14, .07, .08, .26)
# once right round, out of a crouch, arm flung open behind the blade
def spin():
    f = lambda **k: k
    A = mk(G, F(26, -26, 0, -20, 8, 10), y=26, x=-6, yaw=-6, st=-34, pitch=26, sb=22, ra=-130, rr=18, rs=-8, sa=196, ss=-10, hy=8, rk=30, lk=24, hp=2)
    E3 = mk(UNDER, F(47, -36, 0, -72, 4, -8), y=25, x=9, yaw=380, st=24, pitch=44, sb=18, hy=368, ra=166, rr=28, rs=6, sa=170, ss=16, la=-8, lr=26, ls=-6, hp=-4, lens=.7)
    k = [(0, mk(A, y=30, x=-2, st=-24)), (2, A), (3, mk(A, F(8, -14, -20, -30), rfy=8, lfy=2, y=34, x=0, yaw=88, st=-20, hy=96, pitch=12, sb=14, ra=-96, rr=16, rs=-6, sa=-160, ss=-30)),
         (4.4, mk(A, F(-8, 10, -30, -10), rfy=9, lfy=0, y=36, x=2, yaw=196, st=-10, hy=262, pitch=12, sb=12, ra=-86, rr=16, rs=0, sa=-150, ss=40)), (6, mk(A, F(34, -24, 10, -50), rfy=10, y=33, x=5, yaw=316, st=-10, hy=356, pitch=26, sb=14, ra=-40, rr=22, rs=0, sa=-10, ss=-60, two=.3)),
         (7, mk(E3, y=26, x=8, yaw=364, st=10, pitch=38, ra=-4, rr=28.4, rs=2, sa=2, ss=-8, la=-160)), (8.2, mk(E3, y=24, yaw=384, ra=-20, rr=27, rs=16, sa=-10, ss=74)), (9.4, mk(E3, ra=-160+360-28, sa=172)), (11, E3), (20, still(E3, y=-1., sa=4, ra=2)), (23, still(E3, y=-.8, sa=3)),
         (28.5, mk(G, F(37, -37), y=28, x=1, yaw=398, st=-4, hy=368, ra=250, sa=190, ss=60, two=.4)), (32, mk(G, yaw=394, hy=368, ra=308, sa=382))]
    P = feet(keyed(k, 33)); footyaw(P, r=[(0, 10), (2, 20), (4.4, 200), (7, 368), (32, 372)], l=[(0, 0), (3, 60), (4.4, 150), (6, 340), (8, 366), (32, 366)])
    return clip(ends(P, None, G), seg=[(7, .12), (5, .10), (21, .42)], ev=7)
C['slash3b'] = spin()
# heavy, from the ground up: buried first, then nothing of him touches the earth
DIG = mk(GATHER, F(24, -34, 0, -30, 10, 16), y=22, x=-12, yaw=44, st=-22, pitch=58, sb=22, ra=-172, rr=28.4, rs=2, sa=-186, ss=6, hp=-16, re=8, le=8)
SKY = mk(RISE, F(14, -34, -44, -84, 6, -6), rfy=20, lfy=12, y=51, x=10, yaw=14, st=6, pitch=30, sb=-14, ra=52, rr=28.4, rs=0, sa=52, ss=6, two=1., hp=-16, re=26, le=26, lens=.65)
DOWN = mk(RISE, F(45, -36, 0, -70, 6, -6), y=26, x=9, yaw=12, st=12, pitch=32, sb=-4, ra=50, rr=28.4, rs=0, sa=80, ss=6, two=1., hp=-6, re=26, le=26)
C['heavy2'] = cut([(0, G), (4, mk(DIG, y=28, x=-6, pitch=40, ra=-110, sa=-140)), (8, DIG), (12, still(DIG, y=-.8, st=-2)), (18, still(DIG, y=-2, st=-6, sb=3, x=-1.5)), (19, mk(LEVEL, F(38, -36, 0, -70), y=32, x=4, yaw=30, st=-6, pitch=34, ra=-60, sa=-50, ss=10, two=1.)), (20, mk(LEVEL, F(40, -36, 6, -76), y=41, x=8, yaw=22, st=0, pitch=26, sb=2, ra=4, sa=10, ss=8, two=1.)),
    (21.2, mk(SKY, y=48, ra=34, sa=32)), (22.5, SKY), (25, still(SKY, y=.6, sa=8)), (28, mk(DOWN, y=30)), (29.5, mk(DOWN, y=23, sb=4)), (31, DOWN), (37, still(DOWN, y=-1, sb=1, sa=3)), (41, mk(G, F(35, -37), y=30, x=1, ra=0, sa=56)), (45, G)], 20, 6, 20, .36, .10, .46)

# ---- on the move (gaits.py does the feet): a steady lean from the ankles, the brim level, arms that pump, steel low behind him with give in the wrist
KF = (B2['thigh']+B2['shank']+B2['ankle'])/51.6*1.06
from gaits import runner, walker, picks, HERORUN, HEROWALK, HERO, LOPE
def turns(p):
    """the two waves of a stride: once round (which side leads) and twice round (every footfall); late is how far behind the hips a part arrives"""
    return lambda late=0.: np.cos(2*np.pi*(p-late)), lambda late=0.: np.cos(4*np.pi*(p-late))
def bodyrun(drawn):
    def f(p, d):
        c, c2 = turns(p); b = dict(yaw=20-9*c(), pitch=45+3*c2(.12), sb=13+3*c2(.16), st=4+17*c(.03), sr=0., roll=2.4*np.sin(2*np.pi*(p-.05)), hp=1., hy=8., hr=0., cam=14., lens=.55)
        if drawn: b.update(drawn=1., two=0., saya=0., lopen=.3, ra=-142-10*c(.06), rr=27.+.8*c2(.2), rs=6., re=8., sa=190+6*c2(.24)+4*c(.16), ss=12., la=-84+52*c(.02), lr=21-1.*c(.02), ls=-3., le=0., lb=1.8)
        else: b.update(drawn=0., two=0., saya=1., lopen=1., ropen=0., ra=-128-30*c(.02), rr=25.5+.8*c(.02), rs=5., re=0., rb=1.8, le=26.)      # one hand keeps the scabbard still, the other swings from the shoulder and goes by his hip
        return b
    return f
def going(P, S, T, held): return clip(P, loop=True, stride=S, stance=HERO['stance'] if held is HERORUN else .60, dur=T, vel=S/T, at=picks(len(P), held, T), cloth=len(P)//2)
def hero(n=HERO['n'], dr=0): return runner(B2, n, HERO['S'], HERO['stance'], HERO['x0'], HERO['y'], HERO['x'], swing=LOPE, body=bodyrun(dr))
for nm, dr in (('run', 0), ('runsword', 1)): C[nm] = going(hero(dr=dr), HERO['S'], HERO['T'], HERORUN)
def stalk(p, d):
    """hunting: the hat does not rise or fall, only the legs move"""
    c, c2 = turns(p); return dict({k: G[k] for k in ('two', 'saya', 'drawn', 'rr', 'rs', 're', 'le', 'ss')}, yaw=33-4*c(), pitch=20+c2(.1), sb=16, st=-19-4*c(), hp=2., hy=8., hr=0., ra=-52+1.2*c2(.1), sa=22+2*c2(.2), cam=14., lens=.5)
C['stalk'] = going(walker(B2, 64, S=100., x0=.29, y=((0., 45.2), (.12, 44.6), (.30, 45.4), (.42, 45.6)), lift=.72, heel=5., body=stalk), 100., .95, HEROWALK)
def uneven(p, k=.13): return p-k*np.sin(2*np.pi*p)/(2*np.pi)*2      # quick in, long out
def wait(base, n, dur, fn):
    P = []
    for i in range(n): d = dict(REST, **base); [d.__setitem__(k, d[k]+v) for k, v in fn(i/n).items()]; P.append(d)
    return clip(P, loop=True, dur=dur)
def coiled(p):   # the breath goes in fast, stays, leaks out; the point drops a finger's width and comes back
    e = lambda o=0.: .5-.5*np.cos(2*np.pi*(((p-o) % 1)**.62)); a, b, c = e(), e(.06), e(.12); w = np.sin(2*np.pi*p)
    return dict(y=-1.7*a, x=1.3*w, sb=-2.6*b, pitch=1.4*a, st=-2.4*b, ra=-1.5*b, rr=-.8*b, sa=-4.2*c, ss=2*c, hp=1.6*c)
C['guardidle'] = wait(G, 28, 1.75, coiled)

# ---- under the blade: thrown flat along the ground, one hand down, up again with the point on him
FLAT = mk(UNDER, F(43, -47, 8, -84), rfy=9, lfy=15, y=27, x=4, yaw=30, st=22, pitch=64, sb=16, ra=172, sa=186, hp=-20, la=-26, lr=26)
C['dodge'] = act([(0, mk(G, y=27, pitch=36, sb=22, two=.6, ra=-92, sa=-40)), (1.6, mk(SPLIT, F(38, -40, 10, -76), rfy=8, lfy=0, y=33, x=6, pitch=54, ra=-160, sa=-160)), (3.2, mk(FLAT, ra=-188, sa=-174)), (8.5, still(FLAT, y=-3, ra=-364, sa=-364)), (10.4, mk(UNDER, F(40, -38), y=21, ra=-200, sa=-182)), (13.4, still(UNDER, y=-1.5, sb=3, ra=-360, sa=-360)), (16.4, mk(G, F(33, -37), y=27, x=1, ra=-102, sa=-70, two=.5, pitch=34)), (20, G)], 21, seg=[(4, .05), (6, .16), (4, .08), (7, .13)], b=G, vel=300)
# ---- straight through him: coiled, gone, and he is standing on the far side with his face to you
COIL = mk(G, F(27, -36, 0, -58, 8, 6), y=25, x=-10, yaw=64, st=-30, pitch=34, sb=20, ra=-147, rr=24, rs=3, sa=5, ss=10, re=30, le=26, hp=-4, hy=8, rk=30, lk=20)
PASS = mk(LUNGE, F(45, -47, 6, -84), rfy=6, lfy=14, y=30, x=6, pitch=44, ra=-4, sa=-2, ss=12, hp=-10)
MG = mk(G, F(-31, 37, 0, -50, 107, -123, -6, 5), yaw=146, hy=172, ra=-128, sa=-202)
C['dash'] = act([(0, still(COIL, y=3, x=4)), (1.4, COIL), (2.4, mk(PASS, F(40, -42, 8, -80), y=31, ss=40, ra=-50, rr=20, sa=-4, yaw=22, st=0)), (3.4, PASS), (8, still(PASS, y=-2.5, ss=-24, st=6)), (10, mk(LUNGE, F(44, -36), y=23, x=10, ss=-44, st=38, yaw=-6)), (12.4, mk(G, F(20, -4, -20, -30, 50, -60, 2, 0), y=27, x=6, yaw=70, st=-6, pitch=26, sb=20, hy=120, ra=-70, rr=22, sa=-80, ss=36, two=.4)),
    (15, mk(MG, F(-34, 40, 0, -60, 107, -123, -6, 5), y=26, x=2, st=-26, pitch=30, ra=-132, sa=-190, two=1.)), (17, mk(MG, F(-33, 39, 0, -56, 107, -123, -6, 5), y=27, x=1, st=-26, pitch=28)), (21, MG)], 22, seg=[(8, .16), (14, .26)], b=MG, vel=200)
# ---- a hop back. Everything leaves, the point stays
BACK = mk(G, F(30, -22, 24, -30, 4, 4), rfy=14, lfy=10, y=45, x=-4, yaw=30, st=-14, pitch=26, sb=26, ra=-8, rr=28, rs=0, sa=4, ss=20, hp=-6, hy=8, lens=.65)
def airfeet(up, dn, h):
    def f(P):
        for i, d in enumerate(P):
            for s_, o in (('r', 0.), ('l', -.6)): d[s_+'fy'] = h*float(np.sin(np.pi*np.clip((i-up-o)/(dn-up), 0, 1)))**.7
    return f
C['back'] = act([(0, mk(G, y=28, x=3, pitch=30, sb=22, ra=-60)), (1.6, mk(G, F(31, -37, -20, -60), y=25, x=5, pitch=34, sb=24, ra=-62, rr=22)), (3.2, mk(BACK, y=42, pitch=34, sb=18)), (5, BACK), (10, still(BACK, y=1, sb=3, sa=4)), (12.4, mk(G, F(34, -36, 14, -30), y=36, x=-3, pitch=20, sb=18, ra=-30, rr=26)), (14, mk(G, F(33, -39, 0, -56), y=25, x=-3, pitch=34, sb=26, ra=-48, sa=14, rr=23)), (16, mk(G, F(33, -39, 0, -56), y=24.4, x=-3, pitch=33, sb=26, ra=-48, sa=13, rr=23)), (20, G)], 21, seg=[(3, .045), (9, .19), (5, .10), (4, .085)], post=airfeet(1.8, 12.6, 14), b=G, vel=-95.)

# ---- the answer. One: drawn back level, pointing at him, then all of it at once
CL = mk(G, F(48, -40, 0, -76, 4, -8), y=24, x=10, yaw=24, st=4, pitch=50, sb=9, ra=17, rr=28.4, rs=0, sa=19, ss=4, re=10, le=10, hp=-10, hy=8, rk=14, lk=4, lens=.75)
C['counter'] = cut([(0, still(COIL, y=4, x=3)), (2.2, COIL), (4, still(COIL, y=-1.5, st=-5)), (5, mk(CL, y=27, x=5, ra=8, sa=14, ss=16)), (6, CL), (8, still(CL, y=-1, x=1.5)), (12, CL), (21, still(CL, y=-1, sa=3, ss=-6)), (25.5, mk(G, F(37, -37), y=28, x=2, ra=-34, sa=26, st=-8)), (29, G)], 5, 7, 18, .08, .12, .34)
# two: in under his hands, and out the other side with the blade drawn through behind
IN2 = mk(G, F(34, -32, 0, -60, 8, 6), y=22, x=-3, yaw=26, st=-28, pitch=48, sb=22, ra=-74, rr=17, rs=-8, sa=-14, ss=-10, hp=-10, re=24, le=20, rk=30, lk=16)
OUT2 = mk(UNDER, F(48, -38, 0, -74, 4, -8), y=25, x=11, yaw=38, st=24, pitch=40, sb=6, ra=122, rr=28.4, rs=6, sa=127, ss=8, la=-52, lr=26, ls=-6, hp=-8, lens=.7)
C['counter2'] = cut([(0, still(IN2, y=5, x=2)), (2.2, IN2), (4, still(IN2, y=-1, st=-4)), (5, mk(OUT2, y=26, x=7, yaw=16, st=2, pitch=48, sb=14, ra=-14, sa=-8, ss=26)), (6, mk(OUT2, y=24, pitch=52, sb=12, ra=-100, rr=26, rs=12, sa=-90, ss=66, st=20)), (7.2, mk(OUT2, y=23, pitch=48, ra=196, sa=206)), (8.4, OUT2), (10, still(OUT2, ra=-5, sa=-9)), (20, still(OUT2, y=-1, sa=-6, ra=-3)), (24.5, mk(G, F(37, -37), y=28, x=2, ra=64, rr=20, sa=96, two=.6, st=-10)), (27, mk(G, y=31, ra=-10, rr=20, sa=48, two=1.)), (29, G)], 5, 7, 18, .08, .12, .34)
for i in range(6, 8): C['counter2']['poses'][i]['ra'] = (-100, 205)[i-6]; C['counter2']['poses'][i]['sa'] = (-90, 214)[i-6]
SR = mk(UNDER, F(43, -41, 0, -78, 4, -8), y=22.5, x=5.5, yaw=40, st=18, pitch=60, sb=13, ra=-200, rr=28.4, rs=6, sa=-202, ss=8, re=8, la=-66, lr=27.5, ls=-3, le=6, hp=-16, lens=.7)
# thrown out of a full run: the split, and the blade comes over the top of it
C['slashrun'] = cut([(0, SPLIT), (2, still(SPLIT, y=2, sa=4, sb=-4)), (3, mk(SPLIT, F(43, -42, 14, -78), rfy=8, y=36, ra=104, rr=28, sa=118, ss=6, st=6)), (4, mk(CUT, F(47, -41, 6, -80), rfy=4, lfy=8, y=30, x=8, pitch=44, ra=10, sa=10)), (5, mk(CUT, F(48, -37, 0, -74), y=25, x=12, pitch=46, ra=-24, sa=-30)), (6.2, mk(SR, y=21.5, x=8, ra=-120, sa=-130, ss=40)), (7.4, SR), (9, still(SR, y=-1.5, ra=-5, sa=-7)), (15, still(SR, y=-1, ra=-3, sa=-4)), (19.5, mk(G, F(37, -37), y=27, x=2, pitch=34, ra=-90, sa=-60, ss=40, two=.5, st=0)), (23, G)], 4, 6, 14, .07, .08, .24)
# ---- in the air
C['airslash'] = cut([(0, mk(AIRW, y=49, ra=96, sa=180, sb=-14)), (2, AIRW), (3, mk(AIRW, F(24, -30, -10, -84), pitch=20, sb=4, ra=48, rr=28, sa=44, yaw=26, st=0)), (4, mk(AIRC, pitch=36, sb=18, ra=2, sa=-2)), (5.4, AIRC), (12, still(AIRC, y=-.6, sb=3, sa=-5)), (19, mk(AIRC, F(20, -22, -10, -50), rfy=8, lfy=9, y=46, pitch=24, sb=18, ra=-56, sa=-20, rr=25, two=1., hp=0))], 4, 5, 11, .07, .08, .24)
J1 = mk(S, F(40, -40, -2, -88, 6, 4), rfy=25, lfy=9, y=51, x=3, yaw=20, st=14, pitch=38, sb=-8, hp=-18, hy=10, hr=0, ra=-150, rr=27, rs=8, re=14, rk=16)
J2 = mk(S, F(33, -24, -2, -86, 8, 6), rfy=29, lfy=27, y=50, x=0, yaw=30, st=-8, pitch=32, sb=24, hp=6, hy=10, hr=0, ra=-176, rr=25, rs=9, re=24, rk=26, lk=22)
J3 = mk(S, F(37, -30, 16, -66, 8, 6), rfy=14, lfy=16, y=47, x=4, yaw=28, st=-4, pitch=22, sb=14, hp=10, hy=10, hr=0, ra=-206, rr=26, rs=9, re=30, rk=22, lk=14)
J4 = mk(J3, F(27, -22, 6, -44), rfy=3, lfy=5, y=46.5, x=2, pitch=17, sb=10, hp=12, ra=-146, rk=14, lk=12)      # he reaches for the ground with his feet
C['jump'] = act([(0, mk(S, F(14, -16, 0, -40), y=33, pitch=30, sb=26, ra=-140, rr=26, rs=6)), (1.4, mk(J1, F(27, -27, -10, -84), rfy=17, lfy=0, y=49, x=2, pitch=38, sb=0)), (3.4, J1), (7, still(J1, y=0, sb=6)), (11, J2), (15, still(J2, y=-1, sb=2, ra=-6)), (18, J3), (22, J4)], 23, dur=.58)
L0 = mk(S, F(26, -28, 0, -60, 12, 10), y=23, x=2, yaw=34, st=10, pitch=42, sb=26, hp=6, hy=10, hr=0, ra=-196, rr=26, rs=8, rk=36, lk=26)
C['land'] = act([(0, mk(L0, F(26, -24, 0, -46), y=40, pitch=20, sb=13, ra=-152)), (1, mk(L0, F(26, -26, 0, -52), y=31.5, pitch=29, sb=19, ra=-168)), (2.2, mk(L0, y=23.5)), (3.4, mk(L0, y=21)), (5, still(L0, y=1.5, ra=20)), (8.4, mk(S, F(12, -12, 0, -12), y=45, pitch=10, sb=12, ra=-100)), (10, S)], 11, seg=[(2, .04), (4, .13), (5, .15)], b=S)
SWAIR = {k: G[k] for k in ('two', 'ra', 'rr', 'rs', 're', 'sa', 'ss', 'le', 'saya', 'drawn')}
def armed(d, u):
    """the same leap with the blade in his hand: it trails behind him, and is on its way back to the stance before he comes down"""
    from links import mix
    a = dict(d, drawn=1., two=0., saya=0., lopen=.3, ra=-122., rr=25., rs=6., re=10., sa=203., ss=10.); m = mix(a, dict(a, **SWAIR), max(0., u)); m['drawn'] = 1.; return m
C['swjump'] = dict(C['jump'], poses=[armed(d, (i-13)/9*.62) for i, d in enumerate(C['jump']['poses'])])
def tip(d):
    J = solve(d, B2); return project(J['rwr']+J['sd']*51.5, d)
def fit(d, X=121., Y=149., floor=True):
    """the whole blade stays on the sheet: the eye steps back first, then the blade leans out of the picture"""
    if d['drawn'] <= .5: return
    if floor:      # a blade that would pass through the earth swings out towards us instead
        h = solve(d, B2)['rwr'][1]; q = np.sin(d['sa']*D2R)*51.5
        if h+q*np.cos(d['ss']*D2R) < .5: d['ss'] = float(np.sign(d['ss'] or 1)*max(abs(d['ss']), min(80., np.degrees(np.arccos(np.clip((h-.5)/max(-q, 1e-6), 0, 1))))))
    out = lambda: (lambda t: t[1] > Y or abs(t[0]) > X)(tip(d))
    s0 = d['ss']; e = -28 if s0 < 40 else 90
    for a, l in [(q, None) for q in (.15, .3, .45, .6, .75, .9, 1.)]+[(None, q) for q in (.75, .7, .65, .6, .55, .5, .45)]+[(q, None) for q in (1.15, 1.3, 1.45)]+[(None, q) for q in (.4, .35, .3, .2, .1)]:
        if not out(): return
        if l is None: d['ss'] = s0+(e-s0)*a
        else: d['lens'] = min(d['lens'], l)

# ---- behind the blade
C['guardin'] = clip(ends(keyed([(0, mk(G, y=31, ra=-34, sa=60, st=-24)), (1.6, still(K, y=-2, sa=7, x=-2)), (4, K)], 5), None, K), dur=.08)
def braced(p):
    e = lambda o=0.: .5-.5*np.cos(2*np.pi*(((p-o) % 1)**.7)); a, b = e(), e(.08)
    return dict(y=-1.2*a, sb=1.6*a, st=-2.*b, ra=-1.*b, rr=-.9*b, sa=2.4*b, hp=1.2*b)
C['guard'] = wait(K, 20, 1.25, braced)
# struck on the steel. His feet plough back, his spine takes it like a bow, and he pushes out of it again
C['block'] = act([(0, mk(BLOCKED, y=30, x=-8, sb=-10, pitch=-10)), (1, BLOCKED), (2.2, still(BLOCKED, y=-1, x=-.6, sb=-4, sa=8)), (5, still(BLOCKED, y=-1., x=1, sb=3, sa=2)), (7, mk(K, x=-4, y=27, pitch=12, sb=10, mood=.6)), (10, mk(K, mood=0.))], 11, seg=[(2, .035), (4, .155), (5, .12)], b=K)
# from above: he goes down on a knee under it, arms locked, blade across the sky
C['block2'] = act([(0, mk(HIGH, y=30, ra=42, sa=150, pitch=10)), (1, mk(HIGH, y=20, sa=178, ra=34, rr=22, sb=26, pitch=28, hp=14)), (2.4, HIGH), (5, still(HIGH, y=-1, ra=-2, sa=4)), (7.2, mk(K, F(31, -36, 0, -60), y=28, ra=8, sa=122, mood=.5)), (10, mk(K, mood=0.))], 11, seg=[(2, .035), (4, .155), (5, .12)], b=K)
# low and hard: blade thrown down across his shins, back rounded over it, head coming up to look
LOWB = mk(G, F(27, -40, 0, -40), y=27, x=-10, yaw=40, st=-4, pitch=42, sb=34, ra=-26, rr=28, rs=2, sa=-66, ss=8, re=20, le=20, hp=8, hy=12, rk=30, mood=1.)
C['block3'] = act([(0, mk(LOWB, y=31, x=-4, sa=-40, ra=-14)), (1, mk(LOWB, y=25, x=-12, sa=-82, ra=-34, sb=40, hp=20)), (2.4, LOWB), (5, still(LOWB, y=-.8, sa=-3)), (7.2, mk(K, x=-4, y=29, ra=-34, sa=10, pitch=26, sb=20, mood=.5)), (10, mk(K, mood=0.))], 11, seg=[(2, .035), (4, .155), (5, .12)], b=K)
# the turn of the blade: he goes INTO it with his whole length
PAR = mk(G, F(42, -38, 0, -68), y=28, x=6, yaw=6, st=26, pitch=30, sb=10, ra=26, rr=28.4, rs=6, sa=60, ss=30, hp=0, lens=.7)
C['parry'] = act([(0, mk(K, y=28, x=-3, ra=4, sa=112, st=-30)), (1, mk(PAR, y=30, sa=86, ra=14, ss=0, yaw=20, st=8)), (2, PAR), (4, still(PAR, y=-1, sa=-12, ss=14, st=6)), (8.6, still(PAR, y=-1.6, sa=-14, ss=16, st=6)), (11, mk(G, F(34, -37), y=28, x=1, ra=-20, sa=24, st=-8)), (13, G)], 14, seg=[(2, .03), (7, .20), (5, .12)], b=G)
# or beats it into the ground
DNP = mk(G, F(41, -38, 0, -70), y=24, x=7, yaw=24, st=18, pitch=42, sb=24, ra=-30, rr=28.4, rs=6, sa=-15, ss=22, re=14, le=14, hp=2, lens=.7)
C['parry2'] = act([(0, mk(K, y=36, x=-2, ra=26, sa=118, pitch=6, sb=2)), (1, mk(DNP, y=30, ra=0, sa=10, pitch=32, sb=14)), (2, DNP), (3.4, still(DNP, y=-2.4, sa=-6, ra=-4, sb=3)), (8.6, still(DNP, y=-1.4, sa=-3)), (11, mk(G, F(34, -37), y=28, x=1, ra=-56, sa=0, st=-12)), (13, G)], 14, seg=[(2, .03), (7, .20), (5, .12)], b=G)
# or simply is not under it: the steel runs down his own and off behind him
C['parry3'] = act([(0, mk(K, y=29, x=-2, ra=16, sa=124)), (1, mk(SLIDE, y=28, sa=160, ra=34)), (2, SLIDE), (4.6, still(SLIDE, y=-2, sa=9, sb=3)), (7.4, still(SLIDE, y=-2.4, sa=12, sb=4, x=1)), (9, mk(SLIDE, y=27, ra=20, sa=150, rr=25, ss=60, pitch=30)), (11, mk(G, F(34, -37), y=28, x=1, ra=-20, sa=60, ss=30)), (13, G)], 14, seg=[(2, .03), (7, .20), (5, .12)], b=G)

# ---- pain. One drawing to break him, a long moment broken, then he drags himself back into his feet
C['hit'] = act([(0, mk(BLOWN, y=38, x=-5, sb=-20, pitch=-16, ra=14, sa=50)), (1, BLOWN), (2.4, still(BLOWN, x=-3, y=-1.5, sb=-6, ra=10, la=12, sa=10)), (6, still(BLOWN, x=-3, y=-2.4, sb=-4, ra=6, la=8, sa=8)), (9.5, mk(FOLD, F(26, -40, 0, -30), y=26, x=-8, pitch=36, sb=30, hp=22, two=.4, ra=-54, sa=0)), (15, mk(G, mood=0.))], 16, seg=[(2, .03), (5, .16), (9, .17)], b=mk(G, mood=0.))
C['hit2'] = act([(0, mk(PITCHED, x=6, y=34, pitch=30, sb=-14)), (1, PITCHED), (2.4, still(PITCHED, x=3, y=-2, pitch=5)), (6, still(PITCHED, x=3, y=-3.4, pitch=6, hp=8, ra=-8, la=-8)), (9.6, mk(G, F(38, -30, 0, -60), y=24, x=6, pitch=42, sb=28, hp=14, ra=250, sa=290, two=.3, mood=.8)), (15, mk(G, ra=308, sa=382, mood=0.))], 16, seg=[(2, .03), (5, .16), (9, .17)], b=mk(G, mood=0.))
C['hit3'] = act([(0, mk(FOLD, y=38, x=-11, pitch=36, sb=34, hp=16, ra=-20, sa=10)), (1, FOLD), (2.6, still(FOLD, x=-2, y=-3, sb=5, hp=5)), (6.4, still(FOLD, x=-1, y=-7, sb=3, hp=8, ra=-18, la=-24, rfp=-20)), (10, mk(G, F(28, -36, 0, -40), y=26, x=-5, pitch=38, sb=32, hp=18, two=.4, ra=-56, sa=0, mood=.6)), (15, mk(G, mood=0.))], 16, seg=[(2, .03), (5, .16), (9, .17)], b=mk(G, mood=0.))
C['slash1']['swap'] = {7: 8}      # in drawing 7 the scarf falls behind his leg and is up again in the next
# thrown back he comes forward again by way of two drawings, he is not there at once
for nm in ('hit', 'hit2'): C[nm]['at'] = [(1, .06), (4, .13), (7, .02), (8, .02), (9, .04), (11, .035), (13, .035), (15, .02)]
# ---- the end: thrown back; one step; the sword is a stick now; and then it is not enough
KN = mk(G, F(22, -34, 0, -80, 10, 8), y=21, x=-6, yaw=40, st=-6, pitch=22, sb=36, hp=44, hy=16, hr=6, ra=-24, rr=26, rs=4, sa=-84, ss=4, two=0., lopen=0., la=-70, lr=16, ls=4, le=10, rk=28, lk=6, mood=1.)
LIE = mk(G, F(-38, -40, -86, -88, 1, 1), y=7.8, x=12, pitch=85, sb=3, yaw=30, st=-8, hp=85, hy=10, hr=0, ra=-6, rr=26.5, rs=6, sa=-1, ss=0, two=0., la=-40, lr=14, ls=2, le=16, re=14, mood=0.)
C['dead'] = act([(0, mk(BLOWN, y=38, x=-5, sb=-20, pitch=-16, ra=14, sa=50)), (1, BLOWN), (2.6, still(BLOWN, x=-3, y=-1, sb=-7, ra=12, la=14, sa=12)), (9, still(BLOWN, x=-3, y=-1.6, sb=-5, ra=8, la=8, sa=10, hp=-4)), (12.6, mk(FOLD, F(26, -34, 0, -50), y=31, x=-5, sb=34, ra=-20, sa=-40)), (15.4, mk(KN, y=18.5, sb=42, hp=52)), (17, KN), (24, still(KN, y=-.8, sb=4, hp=8)), (28, still(KN, y=-1.4, sb=8, hp=14, mood=-1)),
    (31, mk(KN, F(-10, -36, -60, -86, 1, 1), y=17, x=5, pitch=50, sb=24, hp=66, ra=-30, sa=-50, mood=0.)), (33.4, mk(LIE, F(-28, -36, -84, -88, 1, 1), y=8.4, x=10, pitch=80, sb=8, hp=72)), (34.6, mk(LIE, y=9.4, pitch=83, hp=80)), (36, LIE), (43, LIE)], 44, seg=[(2, .04), (8, .30), (7, .25), (12, .52), (5, .15), (10, .21)], hold=True)

# ---- the standoff. He gets small. Then he is long, and it is over
IAI = mk(S, F(34, -41, 0, -64, 10, 8), y=27, x=-3, yaw=40, pitch=46, sb=24, st=-20, hp=-2, hy=10, hr=0, ra=-58, rr=15.5, rs=-8, re=26, le=30, rk=30, lk=20, lens=.6)
C['focusin'] = act([(0, S), (3.4, mk(S, F(18, -20, 0, -20), y=44, x=-1, pitch=8, sb=10, ra=-94, rr=25, hp=8)), (8, still(IAI, y=-2.5, sb=3, st=-3)), (10.4, still(IAI, y=.8)), (13, IAI)], 14, seg=[(4, .13), (5, .14), (5, .27)], a=S, b=IAI)
def hush(p):
    e = lambda o=0.: .5-.5*np.cos(2*np.pi*(((p-o) % 1)**.6)); a, b = e(), e(.05)
    return dict(y=-.8*a, sb=1.3*b, pitch=.5*a, st=-1.6*b, hp=.8*b, ra=-1.2*b)
C['focus'] = wait(IAI, 28, 2.33, hush)
IA2 = mk(LUNGE, F(47, -38, 0, -74, 4, -8), y=23, x=9, yaw=2, st=30, pitch=38, sb=10, ra=9, rr=28.4, rs=8, sa=17, ss=-6, two=0., saya=1., le=24, hp=-6, lens=.75)
SH1 = mk(G, F(17, -14, 0, -18), y=45, x=1, yaw=36, st=10, pitch=6, sb=9, hp=16, hy=14, hr=0, ra=-52, rr=27, rs=8, sa=-36, ss=14, two=0., saya=1., le=26, lens=.5)
SH2 = mk(SH1, F(14, -12, 0, -10), y=46.6, yaw=42, st=-6, sb=8, ra=-24, rr=19.5, rs=-7, sa=168, ss=0, hp=18)
SH3 = mk(SH2, F(11, -11, 0, -6), y=48, yaw=40, st=-8, ra=-46, rr=16, rs=-9, sa=186, hp=20)
def tosaya(P):      # the drawn blade is gone from the hand the moment the guard meets the mouth of the scabbard
    on = [i for i, d in enumerate(P) if d['drawn'] > .5]; return P
C['iai'] = clip(ends(feet(keyed([(0, mk(IAI, drawn=1., sa=188, y=25.5, ra=-54, st=-34)), (1.6, mk(IAI, drawn=1., sa=188, y=25, ra=-54, st=-36, x=-4)), (2.4, mk(SPLIT, F(42, -40, 12, -74), rfy=7, lfy=3, y=33, x=2, yaw=24, st=0, pitch=44, ra=-20, rr=24, sa=2, ss=60, saya=1., two=0.)), (3.4, mk(IA2, ra=6, sa=8, ss=20)), (4.6, IA2), (6, still(IA2, y=-1, sa=5, ra=3)), (19, still(IA2, y=-1.8, sa=6, ra=3, sb=1)),
    (25, mk(SH1, F(27, -26, 0, -38), y=36, x=2, pitch=14, sb=14, ra=-40, sa=-14)), (29, SH1), (32, still(SH1, y=.5, sb=-1)), (37, SH2), (41, SH3), (43, still(SH3, hp=2)), (43.01, dict(drawn=0.)), (47, S)], 48, lag=dict(hp=.6))), None, S), seg=[(7, .12), (6, .16), (6, .16), (10, .24), (9, .25), (10, .25)], vel=0)
for i, d in enumerate(C['iai']['poses']): d['drawn'] = float(i < 43)
C['iai']['poses'][2].update(sa=2., ss=68.)
# ---- out of the scabbard, and home again
C['draw'] = act([(0, S), (3, mk(IAI, F(24, -26, 0, -36), y=34, sb=18)), (4.6, mk(IAI, F(24, -28, 0, -40), y=31, st=-34)), (5.4, mk(G, F(33, -34, 0, -54), y=31, yaw=26, st=2, pitch=30, sb=12, ra=2, rr=28, rs=4, sa=6, ss=44, saya=1., two=0., le=26, lens=.65)), (6.4, mk(G, F(35, -36, 0, -60), y=27, x=3, yaw=8, st=24, pitch=30, sb=8, ra=10, rr=28.4, rs=6, sa=14, ss=6, saya=1., two=0., le=24, lens=.65)), (9.4, mk(G, F(35, -36, 0, -60), y=26.4, x=3, yaw=6, st=26, pitch=30, sb=9, ra=12, rr=28.4, rs=6, sa=18, ss=2, saya=1., two=0., le=24, lens=.65)), (12.4, mk(G, y=31, ra=-40, sa=30, two=.8, saya=.1)), (15, G)], 16, seg=[(5, .16), (5, .17), (6, .20)], a=S, b=G)
for i, d in enumerate(C['draw']['poses']): d['drawn'] = float(i >= 5)
for i in (3, 4): C['draw']['poses'][i].update(sa=188.)
C['sheathe'] = act([(0, G), (4, mk(SH1, F(26, -24, 0, -30), y=40, ra=-18, rr=25, sa=52, st=4, hp=6)), (6, mk(SH1, F(24, -22, 0, -28), y=41, ra=-40, rr=28, sa=-30, ss=30)), (7, mk(SH1, F(24, -22, 0, -28), y=40, ra=-56, sa=-34)), (14, mk(SH1, F(24, -22, 0, -28), y=40.6, ra=-55, sa=-32, hp=18)), (20, SH2), (22, still(SH2, y=.3)), (27, SH3), (30, still(SH3, y=-.4, hp=2)), (35, S)], 36, seg=[(5, .13), (3, .07), (7, .34), (6, .26), (8, .30), (7, .28)], a=G, b=S)
for i, d in enumerate(C['sheathe']['poses']): d['drawn'] = float(i < 27)

# ---- setting off, pulling up, turning round
RUN_ = hero(24); FLY_, LAND = RUN_[22], RUN_[0]
def as_is(P, **ix):
    for i, q in ix.items(): P[int(i[1:])] = dict(REST, **q)
    return P
# he lets himself fall, and the left foot catches it and throws him: the first step is already a long one
LEAN = mk(S, F(9, -13, 0, -30), y=42, x=5, pitch=24, sb=16, ra=-104, rr=24, re=0, hp=2)
THROW = mk(S, F(27, -24, -24, -62), rfy=13, y=42.5, x=9, yaw=20, pitch=27, sb=13, st=-6, ra=-60, rr=20, rs=3, re=-2, hp=3, hy=10, hr=0, rk=8, lk=8, ropen=.3)
C['start'] = clip(as_is(keyed([(0, S), (2, LEAN), (4.6, THROW), (7, dict(FLY_))], 8), q0=S, q7=FLY_), seg=[(3, .11), (5, .16)], vel=120)
# the heel goes in ahead of him, his weight runs on over it and is caught, and he comes up into himself
SKID = mk(S, F(33, -14, 20, -34, 10, 10), y=41, x=-7, yaw=34, st=10, pitch=-15, sb=4, hp=6, hy=10, hr=0, ra=-42, rr=23, rs=6, re=4, rk=12, lk=22)
SINK = mk(S, F(33, -15, 0, -40, 10, 10), y=37, x=8, yaw=34, st=-4, pitch=15, sb=18, hp=12, ra=-104, rr=25, rs=5, re=4, rk=22, lk=20)
# he pulls up on whichever foot is in front when he lets go of the run
SKID2 = mk(SKID, F(-14, 33, -34, 20, 10, 10), yaw=12, st=30, rk=22, lk=12); SINK2 = mk(SINK, F(-15, 33, -40, 0, 10, 10), yaw=14, st=14, rk=20, lk=22)
def pull_up(k, sk, sn, up):
    """out of the running drawing k (of 24): the foot that is on its way forward anyway is the one that brakes"""
    return clip(as_is(feet(keyed([(0, RUN_[k]), (2, sk), (4, still(sk, y=-1.5, x=2, pitch=5)), (7, sn), (10, up), (13, S)], 14)), q0=RUN_[k], q13=S, q2=sk, q3=still(sk, y=-1., x=1, pitch=3), q4=still(sk, y=-1.5, x=2, pitch=5)), seg=[(3, .07), (4, .16), (7, .27)])
UP1 = mk(S, F(18, -13, 0, -12), y=45, x=1, pitch=8, sb=11, hp=11, ra=-90); UP2 = mk(S, F(-6, 14, -14, 0), y=45, x=1, yaw=22, st=6, pitch=8, sb=11, hp=11, ra=-90)
for nm, k, q in (('stop', 22, 1), ('stop3', 16, 1), ('stop2', 10, 2), ('stop4', 4, 2)): C[nm] = pull_up(k, *((SKID, SINK, UP1) if q == 1 else (SKID2, SINK2, UP2)))
MS = mk(S, F(-10, 11, 0, -6, 122, -108, -5, 5), yaw=146, hy=166, ra=-94, st=6)
C['turn'] = clip(ends(feet(keyed([(0, still(MS, y=-3)), (2, mk(S, F(-2, 4, -26, -20, 70, -50, 0, 0), y=43, x=0, yaw=96, st=-22, hy=40, pitch=10, sb=12, ra=-100, rr=24)), (4, mk(S, F(9, -10, 0, -24), y=44, yaw=44, st=-8, hy=12, pitch=8, sb=12, ra=-104)), (7, S)], 8)), None, S), dur=.18, sweep=[-.9, -.6, -.3, .35, .65, .85, .95, 1.])
# turned round at a run: the heel goes in on the old side, he winds up low over it with his back to where he came from, and is thrown the other way
WS = mk(S, F(-33, 15, 20, -34, 107, -123, -6, 5), y=40, x=6, yaw=146, st=-10, pitch=-13, sb=6, hp=6, hy=170, hr=0, ra=-138, rr=23, rs=6, re=4, rk=12, lk=22)
WM = mk(S, F(-20, 22, 0, -34, 62, -46, 0, 0), y=36, x=1, yaw=88, st=-20, pitch=24, sb=16, hp=8, hy=58, ra=-104, rr=24, rs=4, re=2, rk=20, lk=16)
WT = mk(THROW, F(22, -28, -18, -50), y=40, x=6, yaw=34, pitch=30, sb=14, st=-10, hy=22)
C['wheel'] = clip(as_is(feet(keyed([(0, WS), (2, still(WS, y=-3, x=-1, pitch=12, sb=4)), (4, WM), (6, WT), (8, dict(FLY_))], 9)), q8=FLY_), dur=.28, vel=60, sweep=[-.95, -.85, -.65, -.35, .3, .6, .82, .95, 1.])
# and in a fight, blade in hand: hips first, the point comes round last
C['swturn'] = clip(ends(feet(keyed([(0, still(MG, y=-1)), (2, mk(G, F(-6, 12, -10, -40, 62, -60, 0, 0), y=30, x=0, yaw=92, st=-16, pitch=26, sb=20, hy=52, ra=-84, rr=21, sa=-150, ss=40, two=.5)), (4, mk(G, F(22, -30, 0, -46, 24, -10, 4, -4), y=32, x=1, yaw=46, st=-20, hy=14, pitch=24, sb=17, ra=-66, rr=23, sa=-30, ss=20)), (6, G)], 7)), None, G), dur=.19, sweep=[-.9, -.6, -.3, .35, .7, .9, 1.])
# ---- on the road
def walk(p, d):
    """a man who has walked for ten years: heavy heel, hat low, one hand on the scabbard, one arm loose from the shoulder"""
    c, c2 = turns(p); s_ = np.sin(2*np.pi*p); return dict(yaw=28-7*c(), pitch=9+c2(.1), sb=9+1.2*c2(.1), st=2+10*c(.05), sr=1.6*s_, roll=2.2*np.sin(2*np.pi*(p-.06)), hp=10+1.4*c2(.2), hy=12-2*c(), hr=1.2*np.sin(2*np.pi*(p-.12)),
                drawn=0., two=0., saya=1., ra=-90-19*c(.07), rr=26.4-.8*c()**2, rs=2.5+1.5*c(), re=4., le=26., cam=14., lens=.5)
C['walk'] = going(walker(B2, 64, S=100., x0=.265, y=((0., 52.6), (.12, 52.8), (.30, 55.2), (.42, 54.2)), body=walk), 100., .92, HEROWALK)
def rest(p):    # one breath: in, held at the top, and a long way down
    e = lambda o=0.: float(np.interp((p-o) % 1, [0, .26, .40, .86, 1], [0, 1, 1, 0, 0])); g = lambda o=0.: sm3(e(o)); a, b = g(), g(.05)
    return dict(y=.5*a, sb=-2.6*a, pitch=-.5*a, hp=1.8*b, ra=-1.2*b, rr=-.3*a, x=.5*np.sin(2*np.pi*p), hr=.8*b)
sm3 = lambda u: u*u*(3-2*u)
C['idle'] = wait(S, 30, 30/11, rest)

# ---- he calls the wind: all of him wound back, then one open palm at the end of a straight line
WC = mk(G, F(24, -34, 0, -30, 10, 10), y=25, x=-11, yaw=14, st=-34, pitch=30, sb=22, ra=-150, rr=25, rs=4, sa=182, ss=10, **ONE, la=-160, lr=24, ls=-2, le=16, hp=0, hy=8, rk=28, lk=24)
WP = mk(G, F(46, -38, 0, -72, 4, -8), y=25, x=8, yaw=40, st=26, pitch=36, sb=12, ra=-188, rr=28, rs=6, sa=180, ss=10, **ONE, la=4, lr=29, ls=-2, le=10, hp=-4, hy=8, lens=.7)
WU = mk(WP, F(42, -36, 0, -66), y=28, x=6, pitch=10, sb=-12, la=46, lr=29.5, hp=-20, ra=-174, sa=196)
C['gale'] = cut([(0, G), (3, still(WC, y=3, x=4, la=20)), (5, WC), (7.6, still(WC, y=-1.4, st=-5)), (8.4, mk(WP, y=29, x=1, yaw=26, st=0, la=-50, lr=24)), (9, WP), (11, still(WP, y=-1.2, la=2)), (13, mk(WU, la=36)), (14.6, WU), (17.5, still(WU, y=-.8, la=4)), (23, mk(G, F(34, -37), y=30, x=1, two=.4, ra=-100, sa=300, la=-30, lr=22)), (27, mk(G, sa=382))], 9, 7, 12, .20, .15, .27)
C['gale']['poses'][-1] = dict(C['gale']['poses'][-1], **G); C['gale']['poses'][0].update(G)
W0 = mk(S, F(22, -28, 0, -26, 10, 10), y=30, x=-9, yaw=50, st=20, pitch=26, sb=20, ra=-168, rr=26, rs=6, re=16, hp=2, hy=10, hr=0, ropen=1., rk=26, lk=24)
P0 = mk(S, F(44, -37, 0, -72, 4, -8), y=26, x=7, yaw=-10, st=30, pitch=36, sb=12, ra=4, rr=29.5, rs=2, re=12, hp=-4, hy=8, hr=0, ropen=1., lens=.7)
U0 = mk(P0, F(40, -36, 0, -66), y=30, x=3, pitch=16, sb=-14, ra=33, hp=-16)
C['gale0'] = cut([(0, S), (3, still(W0, y=6, x=4, ra=30)), (5, W0), (7.6, still(W0, y=-1.4, st=4, ra=-6)), (8.4, mk(P0, y=29, x=1, yaw=16, st=10, ra=-70, rr=25)), (9, P0), (11, still(P0, y=-1.2, ra=2)), (13, mk(U0, ra=38)), (14.6, U0), (17.5, still(U0, y=-.8, ra=4)), (22, mk(S, F(18, -18, 0, -20), y=43, x=0, ra=-30, rr=25, ropen=.5, pitch=8)), (27, S)], 9, 7, 12, .20, .15, .27)
C['gale0']['poses'][-1].update(S); C['gale0']['poses'][0].update(S)

# ---- one flick, and then nothing at all
FU = mk(G, F(28, -35, 10, -20), y=35, x=-7, yaw=46, st=-12, pitch=-10, sb=-14, ra=98, rr=24, rs=4, re=46, sa=162, ss=10, **ONE, la=-120, lr=23, ls=-4, le=16, hp=8, lk=24)
FD = mk(G, F(33, -36, 0, -46), y=31, x=1, yaw=10, st=20, pitch=34, sb=18, ra=-40, rr=28.4, rs=8, re=8, sa=-20, ss=38, **ONE, la=-140, lr=26, ls=-6, le=12, hp=14, lens=.7)
C['chiburi'] = act([(0, G), (3, mk(FU, ra=30, sa=100, y=33)), (4.6, FU), (6, still(FU, y=-.8, sa=6)), (7, FD), (8.2, still(FD, y=-1.4, sa=-4, sb=3)), (10, FD), (17.4, still(FD, y=-.6, hp=3)), (25, G)], 26, seg=[(6, .17), (3, .06), (9, .40), (8, .27)], a=G, b=G, ev=7)
C['chiburi']['at'] = [(1, .06), (2, .04), (4, .04), (5, .05), (9, .084), (14, .42), (20, .07), (22, .07), (25, .07)]      # the blade is on its way up before it is flung down

# ---- how he stands when it is over
# down on one knee with the blade still out behind him, the hat between him and what he has done
Z1 = mk(G, F(27, -33, 0, -80, 10, 8), y=20.5, x=-2, yaw=30, st=16, pitch=34, sb=20, ra=-152, rr=27.5, rs=6, sa=-176, ss=12, **ONE, la=-58, lr=22, ls=-3, le=20, hp=34, hy=12, rk=26, lk=6)
C['zan1'] = act([(0, G), (3, mk(Z1, F(30, -35, 0, -60), y=27, ra=-90, sa=-60, ss=50, two=.0, hp=14)), (5.4, still(Z1, y=-1.4, sb=5)), (7, Z1), (12, still(Z1, sb=-4, y=.6, hp=-2)), (20, still(Z1, sb=3, y=-.3, hp=3)), (24.5, still(Z1, hp=-14, sb=-1)), (29, mk(G, y=28, ra=-80, sa=-36, ss=36, two=.6, hp=8)), (33, G)], 34, seg=[(6, .20), (18, .74), (10, .36)], a=G, b=G)
# or he comes all the way up, lets everything hang, and breathes
Z2 = mk(G, F(15, -17, 0, -8), y=47, x=-1, yaw=30, st=6, pitch=2, sb=12, ra=-76, rr=28, rs=6, re=2, sa=-46, ss=16, **ONE, la=-98, lr=27, ls=-4, le=2, hp=34, hy=14, hr=3, lens=.5)
C['zan2'] = act([(0, G), (2.4, mk(G, y=30, ra=-60, sa=6, sb=20)), (7, still(Z2, y=.9, sb=-9, hp=-22)), (10, Z2), (15, still(Z2, y=-.5, sb=3, hp=3)), (19, still(Z2, y=.9, sb=-6, hp=-3)), (24, still(Z2, y=-.4, sb=2)), (29, mk(G, F(30, -34, 0, -40), y=35, x=0, ra=-60, sa=0, two=.6, hp=10)), (33, G)], 34, seg=[(8, .32), (17, .68), (9, .30)], a=G, b=G)
# or he lays the steel in the crook of his sleeve and draws it through, once
Z3 = mk(G, F(26, -30, 0, -34), y=38, x=0, yaw=36, st=0, pitch=12, sb=14, ra=-30, rr=16, rs=0, re=26, sa=12, ss=-6, two=0., la=-20, lr=17, ls=8, le=44, lopen=0., hp=20, hy=16, lens=.5)
def wipe(P):
    crook = lambda J: J['nk']+J['Fn'][:, 0]*12-J['Fn'][:, 1]*9.5+np.array([5, 0, 3.])
    pin(P, 'l', lambda J, i: crook(J)+np.array([1.5, .2, 7.]), 2, 8, 23.5, 30)
    for i, d in enumerate(P): d['two'] = float(np.interp(i, [0, 3, 27, 32], [1, 0, 0, 1]))
    pin(P, 'r', lambda J, i: crook(J)+np.array([0, 2.2, 0])-J['sd']*np.interp(i, [8, 12, 15, 19, 22, 24], [10, 11, 17, 38, 45, 47]), 2, 8, 23, 28.5)
C['zan3'] = act([(0, G), (8, Z3), (12, still(Z3, y=-.7, sb=2)), (22, still(Z3, y=1.4, yaw=12, st=10, sb=-5, sa=4, hp=-5, hr=-3)), (24.5, still(Z3, y=1.4, yaw=10, st=8, sb=-5, sa=12, hp=-10)), (29, mk(G, y=35, ra=-46, rr=20, hp=5)), (33, G)], 34, seg=[(8, .28), (5, .22), (10, .46), (11, .34)], a=G, b=G, post=wipe)

# ---- when nothing is happening. The feet do not move; one hand does one thing, and he lets it take as long as it takes
SOFT = dict(yaw=-.5, pitch=-.4, y=-.4, st=.3, sb=.4, hp=1.2, hy=1.4, hr=1.4)
def quiet(keys, n, seg, post=None, a=S, b=S, lag=SOFT, **k):
    P = keyed(keys, n, lag=lag)
    if post: post(P)
    return clip(ends(P, a, b), seg=seg, **k)
# he hears something up the road. The hand finds the hilt, the hat comes up, and he listens
LK = mk(S, y=49, x=.8, yaw=30, pitch=6, sb=3, st=0, hp=-13, hy=10, hr=-2, ra=-40, rr=19.5, rs=-3, re=18, ropen=.0)
C['look'] = quiet([(0, S), (3, still(S, y=-.5, sb=1., hp=2)), (7, mk(S, hp=-9, sb=4, ra=-80, rr=25, re=8)), (12, still(LK, sb=1, y=-.4)), (14, LK), (24, still(LK, y=.3, hp=-1)), (27, still(LK, hy=-14, hp=-1, st=-2)), (34, still(LK, hy=-14, hp=0, st=-2, y=-.2)), (41, still(S, y=-.5, sb=1.5, hp=3)), (46, S)], 47, [(9, .34), (6, .42), (20, 1.52), (12, .66)])
from close import grasp
def on_hilt(P, a, b, c, e, k=8.):
    """his right hand goes to the hilt, closes on it, and is on it until c"""
    def at(J, i): w = J['koi']-J['sayad']*(3.5+k); d = unit(w-J['rel']); return w-d*1.7+np.array([0, 0, .6])
    pin(P, 'r', at, a, b, c, e)
    for i, d in enumerate(P):
        if b <= i <= c: d['hold'] = 1.; d['ropen'] = 0.
on_hilt(C['look']['poses'], 7, 12, 35, 41); C['look']['close'] = 1
on_hilt(C['sheathe']['poses'], 26, 27, 32, 35); C['sheathe']['close'] = 1; C['idle']['close'] = 1
# the brim comes down over his eyes and stays there
HT = mk(S, y=47.4, x=-2, yaw=30, sb=15, hp=30, hy=14, ra=-40, rr=17, rs=-1, re=0, ropen=.6)
def hat_down(P): pin(P, 'r', lambda J, i: brim(J, 14, 18.4)+np.array([.6, .4, 1.2]), 4, 11.5, 28, 35)
C['hat'] = quiet([(0, S), (10, mk(S, ra=-30, rr=17, re=30, hp=6, sb=6, ropen=.6)), (13, mk(HT, hp=6, sb=6, y=48.6)), (18, HT), (28, still(HT, y=-.4, sb=1, hp=1)), (34, mk(S, hp=17, sb=9, y=48.2, ra=-80, rr=25)), (39, S)], 40, [(12, .80), (6, .50), (11, 1.17), (11, .90)], hat_down)
# something is falling out of the sky. He puts out a hand for it
SK = mk(S, y=49.6, x=-1.4, yaw=26, pitch=-4, sb=-9, st=2, hp=-36, hy=20, hr=3, ra=-14, rr=27, rs=3, re=4, ropen=1.)
C['sky'] = quiet([(0, S), (6, mk(S, y=49, sb=1, hp=-14, ra=-84)), (11, mk(SK, ra=-70, rr=24, ropen=.7)), (16, SK), (25, still(SK, y=.3, sb=-1, hp=-2, ra=1.5)), (28, still(SK, hp=36, sb=8, ropen=0, rr=-3)), (31, mk(S, hp=16, ra=-60, rr=21, sb=8, ropen=0.)), (35, S)], 36, [(10, .72), (6, .42), (10, 1.21), (10, .90)])
# the cold. He pulls the scarf up to his mouth and sinks into it
SC = mk(S, y=47.8, x=-1.4, yaw=38, sb=11, hp=18, hy=18, ra=0, rr=15, rs=-2, re=4, ropen=.3)
def scarf_up(P):
    def at(J, i): u = sm3(float(np.clip((i-15)/4., 0, 1))); return J['nk']+J['Fn'][:, 0]*(13.5-1.5*u)+J['Fn'][:, 2]*(2.6-1.*u)+J['Fn'][:, 1]*(-2.4+3.8*u)
    pin(P, 'r', at, 4, 13, 33, 40)
C['scarf'] = quiet([(0, S), (5, still(S, y=-.4, sb=2, hp=1)), (13, mk(SC, sb=5, hp=0, y=48.6)), (15.5, mk(SC, sb=4, hp=-3, y=48.8)), (20, SC), (32, still(SC, y=-.5, sb=1.5, hp=2, hr=2)), (38, mk(S, y=48.2, sb=9, hp=14, ra=-76, rr=25)), (43, S)], 44, [(14, .85), (6, .42), (13, 1.18), (11, .85)], scarf_up)
# ---- into the wind
GW = mk(S, F(26, -34, 0, -54, 10, 8), y=36, x=5, yaw=28, pitch=38, sb=14, st=-4, hp=4, hy=10, hr=0, ra=16, rr=22, rs=-3, re=10, le=26, ropen=1., rk=16, lk=8)
def gust():
    P = []
    for i in range(24):
        p = i/24; w = lambda k, o=0.: np.sin(2*np.pi*(k*p-o)); g = .62*w(1)+.38*w(2, .13); h = .62*w(1, .09)+.38*w(2, .27); d = dict(REST, **GW)
        for k, v in dict(x=1.6*g, y=-1.1*g, pitch=2.6*g, sb=1.8*h, hp=3*h, st=1.5*h, yaw=1.2*g, hr=1.6*h).items(): d[k] += v
        P.append(d)
    pin(P, 'r', lambda J, i: brim(J, 24, 16.4)+np.array([-2.2, -1.4, 1.2]), -9, -8, 90, 99); return P
GP = gust(); C['gust'] = clip(GP, loop=True, dur=1.5, vel=165.)
g0 = {k: v for k, v in GP[0].items()}
C['gustin'] = act([(0, S), (2, mk(S, F(8, -14, 0, -10), y=46, x=-6, pitch=-8, sb=-6, hp=-6, ra=-60, rr=22)), (4, mk(g0, F(26, -30, 0, -40), y=38, x=0, pitch=18, ra=0)), (7, mk(g0, y=34, pitch=43, sb=17)), (10, g0)], 11, seg=[(3, .10), (3, .09), (5, .23)], a=S, b=g0, vel=110.)
C['gustout'] = act([(0, g0), (3, still(mk(g0), y=1, pitch=-4)), (7, mk(S, F(17, -20, 0, -24), y=43, x=2, pitch=16, sb=12, ra=-20, rr=20)), (10, mk(S, y=47.6, sb=10, hp=12)), (13, S)], 14, seg=[(4, .17), (5, .19), (5, .26)], a=g0, b=S, vel=20.)
# ---- manners
BW = mk(S, y=47.8, x=-5, yaw=20, pitch=34, sb=36, st=0, hp=62, hy=10, hr=0, ra=-84, rr=26.5, rs=1)
C['bow'] = quiet([(0, S), (4, mk(S, y=49.4, sb=2, pitch=0, hp=2, yaw=26)), (12, still(BW, y=.2, sb=-3)), (15, BW), (25, still(BW, y=-.3, sb=2, hp=2)), (32, mk(S, sb=10, pitch=8, hp=20, yaw=26)), (36, S)], 37, [(13, .36), (13, .52), (11, .37)], lag=dict(hp=1.2, ra=.6))
TK = mk(S, F(22, -26, 0, -80, 10, 8), y=21.5, x=2, yaw=34, st=10, pitch=40, sb=28, hp=30, hy=12, hr=0, ra=-54, rr=28, rs=3, re=6, rk=28, lk=6)
C['take'] = act([(0, S), (6, still(TK, y=3, sb=-4)), (8.4, TK), (15, still(TK, y=-.6, sb=2)), (21, mk(S, F(12, -13, 0, -20), y=44, pitch=12, sb=14, hp=24, ra=-24, rr=17, rs=-2, re=22)), (26, mk(S, ra=-20, rr=15.5, rs=-4, re=22, hp=22, sb=8)), (31, S)], 32, seg=[(8, .22), (8, .28), (16, .50)], a=S, b=S)
# ---- one mouthful, on his feet, with the enemy still there
HE = mk(G, F(30, -34, 0, -40), y=36, x=-5, yaw=14, st=4, pitch=-12, sb=-16, hp=-24, hy=8, ra=-128, rr=27, rs=8, re=10, sa=-164, ss=16, two=0., la=30, lr=23.5, ls=9, le=-10, lopen=0., gourd=1.)
C['heal'] = act([(0, mk(G, gourd=0.)), (5, mk(G, F(30, -35, 0, -44), y=34, pitch=16, sb=14, two=0., ra=-116, rr=26, rs=7, sa=-150, ss=30, la=-74, lr=18, ls=1, le=16, lopen=0., hp=10, gourd=0.)), (6, dict(gourd=1.)), (10, still(HE, y=-1, hp=6, sb=3)), (12, HE), (20, still(HE, hp=-5, sb=-4, la=2)), (24, mk(G, F(31, -36), y=33, two=0., ra=-100, rr=25, rs=6, sa=-120, ss=50, la=-60, lr=18, ls=2, lopen=0., sb=18, hp=8, gourd=1.)), (25, dict(gourd=0.)), (29, mk(G, gourd=0.))], 30, seg=[(10, .20), (11, .37), (9, .18)], a=mk(G, gourd=0.), b=mk(G, gourd=0.))
for i, d in enumerate(C['heal']['poses']): d['gourd'] = float(6 <= i < 25)
# ---- down onto his heels
SZ = mk(S, F(-14, -17, -84, -84, 4, 4, 4, 4), rfy=1, lfy=1, y=13.2, x=-4, yaw=32, pitch=6, sb=8, st=2, hp=13, hy=14, hr=1, drawn=0., two=0., saya=0., ra=-60, rr=23, rs=0, re=10, la=-58, lr=23, ls=0, le=10, rk=10, lk=10, ropen=1.)
C['kneel'] = act([(0, S), (8, mk(S, F(13, -13, 0, -56), y=30, pitch=14, sb=16, hp=16, ra=-80, rr=25, rk=22)), (12.5, mk(S, F(13, -15, 0, -80), y=22.5, pitch=12, sb=14, hp=18, rk=22, ra=-70, rr=24, saya=.5)), (17, mk(S, F(12, -15, 0, -80), y=22.6, pitch=11, sb=13, hp=18, rk=22, ra=-68, rr=24, saya=.3)), (23, mk(SZ, F(-2, -16, -50, -84, 4, 4, 4, 4), y=19.5, pitch=12, sb=14)), (27, mk(SZ, y=12.6, sb=12, hp=17)), (31, SZ)], 32, seg=[(9, .34), (9, .40), (14, .59)], a=S, b=SZ)
def still_water(p):
    e = lambda o=0.: sm3(float(np.interp((p-o) % 1, [0, .28, .42, .88, 1], [0, 1, 1, 0, 0]))); return dict(y=.25*e(), sb=-2.2*e(), hp=1.6*e(.05), ra=-.8*e(.05), la=-.8*e(.05))
C['seiza'] = wait(SZ, 30, 3., still_water)
def knees(P, loop, low=3.3):
    """a knee that would sink through the floor turns out sideways instead, and takes its time doing it"""
    from rig import ik2
    n = len(P); JJ = {i: solve(d, B2) for i, d in enumerate(P) if 'fk' not in d and d['y'] < 39}
    for s_, sg in (('r', 1), ('l', -1)):
        o = np.array([d[s_+'k'] for d in P], float); x = np.zeros(n)
        for i, J in JJ.items():
            if J[s_+'kn'][1] >= low: continue
            h = lambda q: float(ik2(J[s_+'hip'], J[s_+'an'], B2['thigh'], B2['shank'], J['Fp'][:, 0]+J['Fp'][:, 2]*sg*(q/45.)+np.array([.25, 0, 0]))[0][1])
            T = [q for q in range(int(o[i]), 260, 6)]; H = [h(q) for q in T]; x[i] = next((q for q, v in zip(T, H) if v >= low), T[int(np.argmax(H))])-o[i]
        if not x.any(): continue
        g = lambda i: x[i % n] if loop else x[min(max(i, 0), n-1)]
        for i in range(n):
            if loop or 0 < i < n-1: P[i][s_+'k'] = float(o[i]+max(x[i], .75*max(g(i-1), g(i+1)), .4*max(g(i-2), g(i+2))))
# ---- the last cut of a fight. Two long steps so low that the hat hides him, the sword left behind like something forgotten; then one flat line at the
# height of a knee, and he stays at the end of it, from the heel to the point one stroke
from fins import fin
from clips_k_r_split import tk as _tk, ends as _ends
LOW0 = mk(G, F(-26, -84, 14, -66), y=38, x=-55, yaw=30, st=-6, pitch=36, sb=16, ra=-140, rr=26, rs=6, sa=-162, ss=6, **ONE, la=-40, lr=22, ls=-4, hp=4, hy=8, rk=16, lk=10)
LOW1 = mk(LOW0, F(-36, 6, -58, 12), y=33, x=-24, yaw=44, st=-12, pitch=42, sb=20, ra=-150, la=-96, lr=23, hp=0)
WOUND = mk(LOW0, F(38, -2, 10, -34, 8, 18), y=25, x=0, yaw=62, st=-32, pitch=44, sb=22, ra=-158, rr=27.5, rs=0, sa=-176, ss=-6, la=-14, lr=26, ls=-2, hp=-2, rk=30, lk=26)
ACROSS = mk(G, F(52, -14, 0, -58, 4, -6), y=21, x=14, yaw=10, st=2, pitch=52, sb=12, ra=-44, rr=28.4, rs=8, sa=-40, ss=50, **ONE, la=-170, lr=26, ls=-6, hp=2, rk=20, lens=.7)
LASTLINE = mk(G, F(56, -30, 0, -78, 4, -10), y=18.5, x=17, yaw=-14, st=34, pitch=60, sb=6, ra=-2, rr=28.4, rs=4, sa=1, ss=4, **ONE, la=175, lr=28, ls=-6, le=6, hp=-2, hy=10, rk=20, lk=4, lens=.55)
C['fin_sword'] = fin(_ends(_tk([(0, LOW0), (5, LOW1), (10.5, WOUND), (15, still(WOUND, y=-1.6, st=-3, sa=-3)), (16, ACROSS), (17, mk(LASTLINE, y=20, st=20, ra=-12, sa=-12, ss=20)), (18, LASTLINE), (20, still(LASTLINE, y=-.6, x=1)), (44, still(LASTLINE, y=-1.6, sb=2, la=-6, hp=5)), (54, mk(G, F(44, -30, 0, -40), y=27, x=8, pitch=34, ra=-60, sa=-20, two=.4)), (63, G)], 64), None, G),
    (16, 4, 44), (.50, .12, 1.90), ([(2, .13), (6, .13), (14, .24)], [(16, .05), (18, .07)], [(21, .95), (42, .50), (54, .20), (63, .25)]), .5)
def finish():
    for nm, k in C.items():
        if nm not in ('kneel', 'seiza'): knees(k['poses'], k['loop'])
        for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.); d.setdefault('cam', 14.); d.setdefault('lens', .5); d.pop('F_', None); fit(d, floor=nm not in ('dead', 'block3', 'airslash'))
finish()
FLOW = 'jump swjump land swland dodge back dash dashend airend swstop swstop2 slash1 slash2 slash3 slash1b slash2b slash3b slashrun airslash heavy heavy2 counter counter2 hit hit2 hit3 parry parry2 parry3 block block2 block3 guardin turn idle guardidle guard'.split()
# and what carries him from one move into another is painted thirty times a second, twice as often as that; a blow comes home at twenty-four
RATES = {**{k: 24. for k in 'slash1 slash2 slash3 slash1b slash2b slash3b slashrun airslash'.split()}, 'gale': 16., 'gale0': 16., **{k: 30. for k in 'start stop stop2 stop3 stop4 wheel turn swturn swstart swstop swstop2 swstop3 swstop4 jump swjump land swland dodge back dash dashend airend guardin'.split()}}
REST_IN = {**{k: 'idle' for k in 'land stop stop2 stop3 stop4 turn'.split()}, **{k: 'guardidle' for k in 'swland dodge back dashend airend swstop swstop2 swstop3 swstop4 swturn slash1 slash2 slash3 slash1b slash2b slash3b slashrun heavy heavy2 counter counter2 hit hit2 hit3 block block2 block3 parry parry2 parry3'.split()}}
# from any place in his stride into a move: two or three drawings on the way, from each quarter of the stride. (from, into, how far into that move they lead, how many, seconds each)
VIA = [('run', 'jump', .055, 2, .025), ('run', 'guardin', .06, 2, .025), ('stalk', 'swjump', .055, 2, .025), ('run', 'dodge', .055, 2, .025), ('run', 'slashrun', .04, 2, .02), ('runsword', 'slashrun', .04, 2, .02), ('runsword', 'dodge', .055, 2, .025), ('runsword', 'guardin', .06, 2, .025), ('runsword', 'swjump', .055, 2, .025),
       ('stalk', 'guardin', .06, 2, .025), ('stalk', 'dodge', .055, 2, .025), ('stalk', 'slash1', .04, 2, .02), ('stalk', 'slash1b', .04, 2, .02), ('stalk', 'guardidle', 0., 3, .035), ('stalk', 'runsword', None, 2, .025), ('walk', 'idle', 0., 3, .035),
       ('run', 'wheel', .06, 2, .025), ('runsword', 'swturn', .05, 2, .025), ('stalk', 'swturn', .05, 2, .025)]
