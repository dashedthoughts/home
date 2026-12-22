"""Ren, redrawn to the anime bar. Key drawings first (judge them with poses.py), then the timing: sink, hold, snap, hold, breathe out."""
from clips_ren import *
from clips_ren import C as C1
from clips_ren2 import steps, footyaw, reach, ramp, pin, ends, brim, B2
from prev import look
LOOK = look(); C = {}
def F(r, l, rp=0, lp=0, ra=12, la=16, rz=5, lz=-5):
    """footprints: where, how far the heel or toe is up, which way each foot points. Both soles on the floor unless a pose says otherwise (rfy, lfy)"""
    return dict(rfx=r, lfx=l, rfp=rp, lfp=lp, rfy=0., lfy=0., rfa=ra, lfa=la, rfz=rz, lfz=lz)
GUARD_OLD = GUARD
# ---- how he stands. Low, a body length wide, chest wound back, the point on you
G = GUARD = mk(F(31, -37, 0, -50, 10, 6, 6, -5), y=34, x=0, yaw=34, pitch=22, sb=16, st=-20, sr=0, hp=2, hy=8, drawn=1., two=1., saya=0., rr=24, ra=-52, rs=-1, re=18, le=18, sa=22, ss=6, rk=24, lk=6, cam=14., lens=.55)
S = STAND = mk(F(10, -11, 0, -6), y=48.6, x=-1, yaw=34, pitch=3, sb=7, st=6, hp=9, hy=14, hr=2, drawn=0., two=0., saya=1., ra=-86, rr=26.5, rs=2, re=4, le=26, rk=10, lk=8, cam=14., lens=.5)
K = mk(G, F(30, -37, 0, -52), y=32, x=0, yaw=52, st=-26, pitch=16, sb=14, ra=-10, rr=25, rs=-4, sa=98, ss=-6, re=34, le=24, hp=2)
ONE = dict(two=0., lopen=1.)
def still(d, **k): return mk(d, **{q: d[q]+v for q, v in k.items()})   # the same drawing a breath later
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
GATHER = mk(G, F(28, -28, 0, -20, 10, 20), y=29, x=-11, yaw=74, st=-34, pitch=20, sb=18, sr=6, ra=-116, rr=26, rs=-6, sa=-170, ss=-6, hp=2, hy=8, re=20, le=20, rk=30, lk=30)
ARCH = mk(G, F(24, -16, 26, -6, 6, 10), y=42, x=-13, yaw=52, st=-26, pitch=-20, sb=-24, ra=112, rr=22, rs=-2, sa=208, ss=8, hp=14, hy=10, re=50, le=44, rk=20, lk=40)
REACH = mk(G, F(42, -30, 16, -64, 7, 4), y=43, x=6, yaw=26, st=-4, pitch=26, sb=4, ra=66, rr=28.4, rs=0, sa=78, ss=6, hp=-4, hy=8, re=30, le=30, lens=.6)
CUT = mk(G, F(46, -36, 0, -66, 4, -8), y=28, x=10, yaw=16, st=10, pitch=38, sb=14, ra=0, rr=28.4, rs=0, sa=-8, ss=16, hp=4, hy=8, rk=14, lk=6, lens=.75)
HOLD = mk(G, F(47, -34, 0, -70, 4, -8), y=22.5, x=15, yaw=-6, st=30, pitch=42, sb=16, ra=-104, rr=27, rs=8, sa=-168, ss=20, **ONE, la=148, lr=27, ls=-6, le=10, hp=-2, hy=8, rk=24, lk=4, lens=.65)
RISE = mk(G, F(27, -30, 0, -60, 6, -6), y=43, x=9, yaw=-4, st=34, pitch=-12, sb=-26, ra=80, rr=28, rs=4, sa=104, ss=8, **ONE, la=-140, lr=26, ls=-4, hp=-14, hy=10, lens=.6)
LEVEL = mk(G, F(43, -36, 0, -64, 12, -14), y=28, x=6, yaw=-20, st=38, pitch=26, sb=18, ra=-6, rr=28, rs=12, sa=8, ss=38, **ONE, la=176, lr=27, ls=-6, le=10, hp=2, hy=10, rk=26, lens=.75)
WIND3 = mk(G, F(30, -30, 0, -20, 8, 14), y=27, x=-9, yaw=72, st=-20, pitch=20, sb=16, ra=172, rr=24, rs=2, sa=182, ss=6, re=34, le=30, hp=2, hy=8, rk=30, lk=30)
FIN3 = mk(G, F(47, -37, 0, -72, 4, -8), y=23, x=9, yaw=-24, st=40, pitch=34, sb=16, ra=-2, rr=28.4, rs=2, sa=6, ss=-16, **ONE, la=176, lr=27, ls=-6, le=10, hp=0, hy=10, lens=.8)
SPLIT = mk(G, F(40, -46, 22, -78, 6, -4), rfy=13, lfy=16, y=43, x=2, yaw=22, st=14, pitch=48, sb=16, ra=168, rr=27, rs=8, sa=182, ss=10, **ONE, la=-158, lr=26, ls=-6, hp=-18, hy=8, lens=.6)
UNDER = mk(G, F(40, -40, 0, -70, 6, 0), y=21, x=2, yaw=40, st=20, pitch=58, sb=22, ra=160, rr=26, rs=6, sa=178, ss=10, **ONE, la=-70, lr=26, ls=-6, hp=-8, hy=10, lens=.65)
LUNGE = mk(G, F(46, -38, 0, -72, 4, -8), y=25, x=8, yaw=-14, st=34, pitch=36, sb=16, ra=-4, rr=28.4, rs=6, sa=-2, ss=24, **ONE, la=172, lr=27, ls=-6, hp=0, hy=8, lens=.8)
BLOWN = mk(G, F(30, -30, 18, 0, 6, 4), y=36, x=-10, yaw=20, st=30, pitch=-26, sb=-34, hp=-30, hr=8, ra=40, rr=26, rs=6, sa=80, **ONE, la=20, lr=26, ls=-6, mood=1.)
FOLD = mk(G, F(20, -30, 0, -20, 8, 4), y=33, x=-10, yaw=44, st=-8, pitch=34, sb=44, hp=34, hr=8, ra=-40, rr=27, rs=6, sa=-28, ss=20, two=0., lopen=0., la=-80, lr=13, ls=6, le=8, mood=1.)
PITCHED = mk(G, F(40, -24, 0, -76), y=30, x=14, yaw=30, st=-16, pitch=48, sb=6, hp=-24, hr=-8, ra=172, rr=27, rs=8, sa=150, ss=14, **ONE, la=10, lr=26, ls=-8, le=14, mood=1.)
BLOCKED = mk(G, F(27, -37, 12, -8), y=33, x=-12, yaw=44, st=-10, pitch=-22, sb=-16, ra=10, rr=26, rs=-3, sa=112, ss=-6, re=20, le=20, hp=-2, hy=8, mood=1.)
HIGH = mk(G, F(32, -34, 0, -74), y=24, x=-2, yaw=30, st=0, pitch=6, sb=2, ra=36, rr=28.4, rs=0, sa=160, ss=8, re=6, le=6, hp=4, hy=10, mood=1.)
SLIDE = mk(G, F(36, -38, 0, -62), y=25, x=1, yaw=30, st=10, pitch=30, sb=14, ra=40, rr=28.4, rs=6, sa=186, ss=24, re=10, le=10, hp=8, hy=14)
AIRW = mk(G, F(10, -26, -40, -84), rfy=20, lfy=26, y=50, x=0, yaw=50, st=-26, pitch=-8, sb=-26, ra=116, rr=23, rs=-2, sa=214, ss=8, re=50, le=44, hp=2, rk=30, lk=20)
AIRC = mk(G, F(30, -30, 10, -84), rfy=18, lfy=24, y=47, x=4, yaw=8, st=24, pitch=46, sb=30, ra=-58, rr=28.4, rs=2, sa=-62, ss=10, hp=-12, lens=.7)

# ---- the heavy cut: sinks, coils until it hurts, waits; then it is already over
C['heavy'] = cut([(0, G), (3, mk(GATHER, y=31, x=-6, ra=-90, sa=-120)), (6, GATHER), (9, still(GATHER, y=-1, st=-3)), (13, ARCH), (18, still(ARCH, y=-1.5, sb=-4, sa=6)),
    (19, REACH), (20, CUT), (21, mk(HOLD, y=24, ra=-70, sa=-100, la=170)), (22.5, HOLD), (30, still(HOLD, y=-.8, sb=2, la=-4)), (34, still(HOLD, y=-.6, sb=2, la=-6)),
    (40, mk(G, F(35, -37), x=1.5, y=29, ra=-76, rr=24, sa=-30, two=.7, st=-4)), (45, G)], 19, 4, 23, .36, .10, .46)
# ---- first cut: from high, straight through, the body follows the blade down
C['slash1'] = cut([(0, mk(ARCH, F(22, -18, 10, -10), x=-8, y=41, pitch=-10, sb=-12, sa=160)), (2, ARCH), (3, REACH), (4, CUT), (5, mk(CUT, y=26, ra=-36, sa=-52, x=13)), (6.5, mk(HOLD, y=26, two=1., ra=-62, rr=26, sa=-88)), (13, mk(HOLD, y=25.4, two=1., ra=-64, rr=26, sa=-92)),
    (17.5, mk(G, F(35, -37), x=1, y=29, ra=-62, sa=-16, st=-6)), (21, G)], 4, 4, 14, .07, .08, .24)
# ---- second: rips upwards out of the hold, back bent the other way
C['slash2'] = cut([(0, mk(GATHER, F(36, -30, 0, -34), x=2, y=27, yaw=50)), (2, mk(GATHER, F(36, -30, 0, -38), x=2, y=25, pitch=28)), (3, mk(LEVEL, x=8, y=30, ra=-50, sa=-66, ss=20, yaw=14)), (4, mk(LEVEL, y=33, pitch=14, ra=4, sa=14)), (5, mk(RISE, y=40, ra=46, sa=60)), (6.5, RISE), (13, still(RISE, y=-.8, sb=-2, sa=6)),
    (18, mk(G, F(30, -34), y=38, x=2, ra=-20, sa=54, two=.7, pitch=10, sb=8)), (21, G)], 4, 4, 14, .07, .08, .26)
# ---- third: blade drawn right back behind him, then the whole body thrown flat behind a level cut that stops dead
C['slash3'] = cut([(0, mk(WIND3, x=-3, y=31, yaw=56, ra=200, sa=200)), (2.4, WIND3), (6, still(WIND3, y=-1.6, st=-5, x=-1.5)), (6.6, mk(SPLIT, F(42, -36, 14, -60), rfy=6, lfy=0, y=33, x=2, pitch=34, yaw=30, st=0, ra=150, sa=150, ss=60)), (7, mk(LEVEL, F(46, -37, 0, -66), ss=62, ra=-2, sa=4, y=27)), (8.2, mk(FIN3, ss=16)), (10, FIN3), (13, still(FIN3, y=-.8, ss=-8, sa=3)), (22, still(FIN3, y=-1., ss=-9, sa=4, la=-5)),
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
C['slash2b'] = cut([(0, mk(W2B, y=42, rfy=10, x=-4, ra=80, sa=130, pitch=-4, sb=-8)), (2.4, W2B), (3.2, mk(REACH, y=39, ra=54, sa=70)), (4, mk(E2B, y=27, ra=6, sa=4, sb=16, pitch=40)), (5.2, mk(E2B, y=22)), (6.4, mk(E2B, y=20.6, sa=-31, ra=-33, sb=29)), (8, E2B), (14, still(E2B, y=-.6, sb=2)),
    (18, mk(G, F(36, -36), y=28, x=1.5, ra=-48, sa=0, st=-10)), (21.4, G)], 4, 4, 14, .07, .08, .26)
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
DIG = mk(GATHER, F(30, -32, 0, -30, 10, 16), y=23, x=-12, yaw=64, st=-34, pitch=30, sb=26, ra=-128, rr=27, rs=-2, sa=-176, ss=2, hp=-4)
SKY = mk(RISE, F(14, -34, -44, -84, 6, -6), rfy=20, lfy=12, y=51, x=10, yaw=14, st=6, pitch=30, sb=-14, ra=52, rr=28.4, rs=0, sa=52, ss=6, two=1., hp=-16, re=26, le=26, lens=.65)
DOWN = mk(RISE, F(45, -36, 0, -70, 6, -6), y=26, x=9, yaw=12, st=12, pitch=32, sb=-4, ra=50, rr=28.4, rs=0, sa=80, ss=6, two=1., hp=-6, re=26, le=26)
C['heavy2'] = cut([(0, G), (4, mk(DIG, y=28, x=-6, ra=-96, sa=-140)), (8, DIG), (12, still(DIG, y=-.8, st=-2)), (18, still(DIG, y=-2, st=-6, sb=3, x=-1.5)), (19, mk(LEVEL, F(38, -36, 0, -70), y=32, x=4, yaw=30, st=-6, pitch=34, ra=-60, sa=-50, ss=10, two=1.)), (20, mk(LEVEL, F(40, -36, 6, -76), y=41, x=8, yaw=22, st=0, pitch=26, sb=2, ra=4, sa=10, ss=8, two=1.)),
    (21.2, mk(SKY, y=48, ra=34, sa=32)), (22.5, SKY), (25, still(SKY, y=.6, sa=8)), (28, mk(DOWN, y=30)), (29.5, mk(DOWN, y=23, sb=4)), (31, DOWN), (37, still(DOWN, y=-1, sb=1, sa=3)), (41, mk(G, F(35, -37), y=30, x=1, ra=0, sa=56)), (45, G)], 20, 6, 20, .36, .10, .46)

# ---- on the move. A foot on the ground travels back exactly as fast as the ground does; everything else is thrown
KF = (B2['thigh']+B2['shank']+B2['ankle'])/51.6*1.06
def stride(n, name, foot, x0, stance, body):
    """foot: the free half of one leg's cycle, [(phase, x, y, pitch)] from toe-off to touch-down; the other leg is half a cycle behind"""
    st = C1[name]['stride']; rate = st/KF; pl = [(p, x0-rate*p, 0., f) for p, f in ((0, 0), (stance*.35, 0), (stance*.7, -26))]; ks = pl+[(stance, x0-rate*stance, 0., foot[0])]+foot[1:]
    ts = [k[0] for k in ks]; fx, fy, fp = (curve(ts, [k[j] for k in ks]+[], None) if 0 else __import__('scipy.interpolate', fromlist=['x']).PchipInterpolator([ts[-1]-1]+ts+[1.], [ks[-1][j]]+[k[j] for k in ks]+[ks[0][j]]) for j in (1, 2, 3))
    out = []
    for i in range(n):
        p = i/n; d = dict(REST, **G); d.update(body(p))
        for s_, o in (('r', 0.), ('l', .5)):
            q = (p+o) % 1; d[s_+'fx'] = float(x0-rate*q if q < stance else fx(q)); d[s_+'fy'] = max(0., float(fy(q))) if q >= stance else 0.; d[s_+'fp'] = float(fp(q))
        out.append(d)
    return out, st
def pose_loop(keys):      # body numbers over one cycle, from a few unevenly spaced drawings
    P = {}
    def at(p):
        for c in keys[0][1]:
            if c not in P: P[c] = curve([k[0] for k in keys], [k[1][c] for k in keys], 1.)
        return {c: float(f(p)) for c, f in P.items()}
    return at
FLY = [-62, (.35, -39, 7, -78), (.42, -42, 16, -86), (.53, -30, 25, -84), (.65, -2, 21, -52), (.75, 26, 18, -8), (.83, 41, 15, 16), (.90, 43, 12, 22), (.96, 30, 4, 10)]
def bodyrun(drawn):
    # one half: lands and folds, drives off the ball, hangs in the split
    H = lambda tw, up: [(.0, dict(y=37., pitch=44., sb=20., st=2*tw, yaw=22., x=2., hp=-14.)), (.11, dict(y=32., pitch=47., sb=24., st=-6*tw, yaw=22-3*tw, x=0., hp=-10.)), (.29, dict(y=39.5, pitch=49., sb=15., st=-14*tw, yaw=22-6*tw, x=5., hp=-18.)), (.40, dict(y=44., pitch=47., sb=13., st=-13*tw, yaw=22-6*tw, x=5., hp=-19.))]
    f = pose_loop(H(-1, 0)+[(p+.5, d) for p, d in H(1, 0)])
    def body(p):
        w = lambda k, o: np.sin(2*np.pi*(k*p-o)); d = f(p); d.update(hy=8., cam=14., lens=.6)
        if drawn: d.update(G and dict(drawn=1., two=0., saya=0., lopen=1., ra=168+5*w(2, .1)+4*w(1, .2), rr=27., rs=8., re=20., sa=183+4*w(2, .2)+3*w(1, .3), ss=10., la=-160+13*w(1, .1), lr=25.5, ls=-6., le=20.))
        else: d.update(drawn=0., two=0., saya=1., lopen=1., ropen=1., ra=176+16*w(1, .1)+4*w(2, .1), rr=26.5, rs=7., re=16., le=26.)
        return d
    return body
for nm, dr in (('run', 0), ('runsword', 1)):
    P, st = stride(24, nm, FLY, 15., .30, bodyrun(dr)); C[nm] = clip(P, loop=True, stride=st, dur=sum(C1[nm]['dt']), vel=C1[nm]['vel'])
def stalk():
    """hunting: the hat does not rise or fall, only the legs move"""
    f = pose_loop([(0, dict(y=32.6, x=1., st=-24., sb=17., sa=24., ra=-52., yaw=36.)), (.18, dict(y=31.4, x=-1., st=-20., sb=18., sa=21., ra=-54., yaw=33.)), (.42, dict(y=32.8, x=2., st=-15., sb=16., sa=22., ra=-52., yaw=29.)), (.5, dict(y=32.6, x=1., st=-14., sb=17., sa=24., ra=-52., yaw=28.)), (.68, dict(y=31.4, x=-1., st=-18., sb=18., sa=21., ra=-54., yaw=31.)), (.92, dict(y=32.8, x=2., st=-23., sb=16., sa=22., ra=-52., yaw=35.))])
    P, st = stride(24, 'stalk', [-58, (.67, -24, 6, -62), (.76, -8, 10, -44), (.86, 16, 9, -8), (.94, 29, 5, 10)], 26., .60, f)
    return clip(P, loop=True, stride=st, dur=sum(C1['stalk']['dt']), vel=C1['stalk']['vel'])
C['stalk'] = stalk()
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
C['dodge'] = act([(0, mk(G, y=27, pitch=36, sb=22, two=.6, ra=-92, sa=-40)), (1.6, mk(SPLIT, F(38, -40, 10, -76), rfy=8, lfy=0, y=33, x=6, pitch=54, ra=-160+360, sa=200)), (3.2, FLAT), (8.5, still(FLAT, y=-3, ra=-4, sa=-4)), (10.4, mk(UNDER, F(40, -38), y=21)), (13.4, still(UNDER, y=-1.5, sb=3)), (16.4, mk(G, F(33, -37), y=27, x=1, ra=258, sa=290, two=.5, pitch=34)), (20, mk(G, ra=308, sa=382))], 21, seg=[(4, .05), (6, .16), (4, .08), (7, .13)], b=G, vel=300)
# ---- straight through him: coiled, gone, and he is standing on the far side with his face to you
COIL = mk(G, F(34, -30, 0, -56, 8, 6), y=24, x=-9, yaw=64, st=-30, pitch=34, sb=20, ra=196, rr=22, rs=2, sa=8, ss=12, re=30, le=26, hp=-4, hy=8, rk=30, lk=20)
PASS = mk(LUNGE, F(45, -47, 6, -84), rfy=6, lfy=14, y=30, x=6, pitch=44, ra=-4, sa=-2, ss=12, hp=-10)
MG = mk(G, F(-31, 37, 0, -50, 107, -123, -6, 5), yaw=146, hy=172, ra=-128, sa=-202)
C['dash'] = act([(0, still(COIL, y=3, x=4)), (1.4, COIL), (2.4, mk(PASS, ss=74, ra=-20, yaw=14, st=10)), (3.4, PASS), (8, still(PASS, y=-2.5, ss=-24, st=6)), (10, mk(LUNGE, F(44, -36), y=23, x=10, ss=-44, st=38, yaw=-6)), (12.4, mk(G, F(20, -4, -20, -30, 50, -60, 2, 0), y=27, x=6, yaw=70, st=-6, pitch=26, sb=20, hy=120, ra=-70, rr=22, sa=-80, ss=36, two=.4)),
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
CL = mk(LUNGE, F(48, -38, 0, -74, 4, -8), y=22.5, x=10, pitch=40, ra=-3, sa=-1, ss=8)
C['counter'] = cut([(0, still(COIL, y=4, x=3)), (2.2, COIL), (4, still(COIL, y=-1.5, st=-5)), (5, mk(CL, y=28, x=4, ss=30, ra=4)), (6, CL), (8, still(CL, y=-1, x=1.5)), (12, CL), (21, still(CL, y=-1, sa=3, ss=-6)), (25.5, mk(G, F(37, -37), y=27, x=2, ra=-46, sa=4, two=.6, st=-4)), (29, G)], 5, 7, 18, .08, .12, .34)
# two: in under his hands, and out the other side with the blade drawn through behind
IN2 = mk(G, F(34, -32, 0, -60, 8, 6), y=22, x=-3, yaw=26, st=-28, pitch=48, sb=22, ra=-74, rr=17, rs=-8, sa=-14, ss=-10, hp=-10, re=24, le=20, rk=30, lk=16)
OUT2 = mk(UNDER, F(48, -36, 0, -72, 4, -8), y=23, x=11, yaw=34, st=26, pitch=50, sb=12, ra=176, rr=28, rs=6, sa=188, ss=8, la=-30, lr=26, ls=-6, hp=-14, lens=.7)
C['counter2'] = cut([(0, still(IN2, y=5, x=2)), (2.2, IN2), (4, still(IN2, y=-1, st=-4)), (5, mk(OUT2, y=26, x=7, yaw=16, st=2, ra=-14, sa=-8, ss=26)), (6, mk(OUT2, ra=-60, rr=26, rs=12, sa=-30, ss=66, st=20)), (7.2, mk(OUT2, ra=196-20, sa=190)), (9, OUT2), (20, still(OUT2, y=-1, sa=-5, ra=-3)), (24.5, mk(G, F(37, -37), y=27, x=2, ra=180, rr=20, sa=120, two=.5, st=-10)), (27, mk(G, y=31, ra=60, rr=17, sa=60, two=1.)), (29, G)], 5, 7, 18, .08, .12, .34)
for i in range(6, 8): C['counter2']['poses'][i]['ra'] = (-60, 212)[i-6]
# thrown out of a full run: the split, and the blade comes over the top of it
C['slashrun'] = cut([(0, SPLIT), (2, still(SPLIT, y=2, sa=4, sb=-4)), (3, mk(SPLIT, F(46, -44, 14, -78), rfy=8, y=40, ra=104, rr=28, sa=118, ss=6, st=6)), (4, mk(CUT, F(48, -44, 6, -80), rfy=4, lfy=8, y=33, x=8, pitch=44, ra=10, sa=10)), (5, mk(CUT, F(48, -37, 0, -74), y=25, x=12, pitch=46, ra=-24, sa=-30)), (6.2, mk(HOLD, y=21, x=14, ra=-108)), (15, still(HOLD, y=-2, sb=2, la=-6)), (20, mk(G, F(37, -37), y=27, x=2, ra=-70, sa=-26, two=.7, st=0)), (23, G)], 4, 6, 14, .07, .08, .24)
# ---- in the air
C['airslash'] = cut([(0, mk(AIRW, y=49, ra=96, sa=180, sb=-14)), (2, AIRW), (3, mk(AIRW, F(24, -30, -10, -84), pitch=14, sb=0, ra=66, rr=28, sa=80, yaw=26, st=0)), (4, mk(AIRC, pitch=36, sb=18, ra=2, sa=-2)), (5.4, AIRC), (12, still(AIRC, y=-.6, sb=3, sa=-5)), (19, mk(AIRC, F(20, -22, -10, -50), rfy=8, lfy=9, y=46, pitch=24, sb=18, ra=-56, sa=-20, rr=25, two=1., hp=0))], 4, 5, 11, .07, .08, .24)
J1 = mk(S, F(22, -20, -20, -86, 6, 4), rfy=17, lfy=4, y=54, x=3, yaw=24, st=12, pitch=20, sb=-12, hp=-16, hy=10, hr=0, ra=-150, rr=27, rs=8, re=14, rk=16)
J2 = mk(S, F(24, -14, -10, -70, 8, 6), rfy=23, lfy=16, y=51, x=0, yaw=34, st=-8, pitch=24, sb=26, hp=6, hy=10, hr=0, ra=-176, rr=25, rs=9, re=24, rk=26, lk=22)
J3 = mk(S, F(22, -20, 6, -50, 8, 6), rfy=7, lfy=8, y=50, x=0, yaw=30, st=-4, pitch=16, sb=14, hp=10, hy=10, hr=0, ra=-206, rr=26, rs=9, re=30, rk=22, lk=14)
C['jump'] = act([(0, mk(S, F(14, -16, 0, -40), y=33, pitch=30, sb=26, ra=-140, rr=26, rs=6)), (1.6, mk(J1, F(14, -18, -40, -84), rfy=10, lfy=0, y=52)), (3.4, J1), (7, still(J1, y=0, sb=6)), (11, J2), (15, still(J2, y=-1, sb=2, ra=-6)), (19, J3), (22, still(J3, y=-2))], 23, dur=.58)
L0 = mk(S, F(26, -28, 0, -60, 12, 10), y=23, x=2, yaw=34, st=10, pitch=42, sb=26, hp=6, hy=10, hr=0, ra=-196, rr=26, rs=8, rk=36, lk=26)
C['land'] = act([(0, mk(L0, F(24, -26, 0, -44), y=33, pitch=24, sb=18)), (1.4, mk(L0, y=20.5)), (3.4, L0), (5, still(L0, y=1.5, ra=20)), (8.4, mk(S, F(12, -12, 0, -12), y=45, pitch=10, sb=12, ra=-100)), (10, S)], 11, seg=[(2, .04), (4, .13), (5, .15)], b=S)
def finish():
    for k in C.values():
        for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.); d.setdefault('cam', 14.); d.setdefault('lens', .5); d.pop('F_', None)
finish()
