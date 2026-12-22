"""Ren, redrawn to the anime bar. Key drawings first (judge them with poses.py), then the timing: sink, hold, snap, hold, breathe out."""
from clips_ren import *
from prev import look
LOOK = look(); C = {}
# ---- the key drawings
GATHER = mk(GUARD, F(24, -20, 0, -10, 10, 20), y=33, x=-11, yaw=78, st=-34, pitch=16, sb=16, sr=8, ra=-116, rr=27, rs=-8, sa=-164, ss=-14, hp=4, hy=8, re=20, le=20, rk=26, lk=30)
ARCH = mk(GUARD, F(24, -16, 26, -6, 6, 10), y=42, x=-13, yaw=52, st=-26, pitch=-20, sb=-24, ra=112, rr=22, rs=-2, sa=208, ss=8, hp=14, hy=10, re=50, le=44, rk=20, lk=40, lens=.55)
REACH = mk(GUARD, F(42, -30, 16, -64, 7, 4), y=43, x=6, yaw=26, st=-4, pitch=26, sb=4, ra=66, rr=28.4, rs=0, sa=78, ss=6, hp=-4, hy=8, re=30, le=30, lens=.6)
CUT = mk(GUARD, F(46, -36, 0, -66, 4, -8), y=28, x=10, yaw=16, st=10, pitch=38, sb=14, ra=0, rr=28.4, rs=0, sa=-8, ss=16, hp=4, hy=8, rk=14, lk=6, lens=.75)
HOLD = mk(GUARD, F(47, -34, 0, -70, 4, -8), y=22.5, x=15, yaw=-6, st=30, pitch=42, sb=16, ra=-104, rr=27, rs=8, sa=-168, ss=20, two=0., la=148, lr=27, ls=-6, lopen=1., le=10, hp=-2, hy=8, rk=24, lk=4, lens=.65)
RISE = mk(GUARD, F(27, -30, 0, -60, 6, -6), y=43, x=9, yaw=-4, st=34, pitch=-12, sb=-26, ra=80, rr=28, rs=4, sa=104, ss=8, two=0., la=-140, lr=26, ls=-4, lopen=1., hp=-14, hy=10, lens=.6)
LEVEL = mk(GUARD, F(43, -36, 0, -64, 12, -14), y=28, x=6, yaw=-20, st=38, pitch=26, sb=18, ra=-6, rr=28, rs=12, sa=8, ss=38, two=0., la=176, lr=27, ls=-6, lopen=1., le=10, hp=2, hy=10, rk=26, lens=.75)
def still(d, **k): return mk(d, **{q: d[q]+v for q, v in k.items()})   # the same drawing a breath later
# ---- the heavy cut: sinks, coils until it hurts, waits; then it is already over
C['heavy'] = cut([(0, GUARD), (3, mk(GATHER, y=36, x=-6, ra=-80, sa=-120)), (6, GATHER), (9, still(GATHER, y=-1, st=-3)), (13, ARCH), (18, still(ARCH, y=-1.5, sb=-4, sa=6)),
    (19, REACH), (20, CUT), (21, mk(HOLD, y=24, ra=-70, sa=-100, la=170)), (22.5, HOLD), (30, still(HOLD, y=-.8, sb=2, la=-4)), (33, still(HOLD, y=-.6, sb=2, la=-6)),
    (40, mk(GUARD, F(32, -24, 0, -40), x=8, y=35, ra=-70, rr=23, sa=-30, two=.7, st=0)), (45, GUARD)], 19, 4, 23, .36, .10, .46, lag={})
# ---- first cut: from high, straight through, the body follows the blade down
C['slash1'] = cut([(0, mk(ARCH, F(22, -18, 10, -10), x=-8, y=41, pitch=-10, sb=-12, sa=160)), (2, ARCH), (3, REACH), (4, CUT), (5, mk(CUT, y=26, ra=-36, sa=-52, x=13)), (6.5, mk(HOLD, y=26, two=1., ra=-62, rr=26, sa=-88)), (13, mk(HOLD, y=25.4, two=1., ra=-64, rr=26, sa=-92)),
    (18, mk(GUARD, F(31, -25, 0, -36), x=6, y=35, ra=-56, sa=-12)), (21, GUARD)], 4, 4, 14, .07, .08, .24, lag={})
# ---- second: rips upwards out of the hold, back bent the other way
C['slash2'] = cut([(0, mk(GATHER, F(34, -26, 0, -30), x=4, y=30, yaw=50)), (2, mk(GATHER, F(34, -28, 0, -34), x=5, y=28, pitch=26)), (3, mk(LEVEL, x=8, y=30, ra=-50, sa=-66, ss=20, yaw=14)), (4, mk(LEVEL, y=33, pitch=14, ra=4, sa=14)), (5, mk(RISE, y=40, ra=46, sa=60)), (6.5, RISE), (13, still(RISE, y=-.8, sb=-2, sa=6)),
    (18, mk(GUARD, F(26, -24, 0, -34), y=41, x=4, ra=0, sa=60, two=.7)), (21, GUARD)], 4, 4, 14, .07, .08, .26, lag={})
# ---- third: winds right round, the whole body thrown flat behind the blade
WIND = mk(GUARD, F(20, -24, 0, -20, 8, 10), y=34, x=-9, yaw=96, st=-38, pitch=18, sb=16, ra=-30, rr=22, rs=-14, sa=170, ss=-30, re=26, le=20, hp=4, hy=12, rk=28, lk=26)
PAST = mk(LEVEL, F(45, -34, 0, -68), y=24, x=14, yaw=-34, st=44, pitch=32, sb=16, ra=-20, rr=27, rs=20, sa=-172, ss=40, la=160)
C['slash3'] = cut([(0, mk(WIND, x=-2, y=37, yaw=70)), (3, WIND), (6, still(WIND, y=-1.5, st=-4)), (7, mk(LEVEL, F(38, -32, 0, -50), y=31, x=0, yaw=24, st=8, ss=70, sa=20)), (8, LEVEL), (9.2, mk(LEVEL, x=11, y=26, ss=70, sa=100, yaw=-28)), (11, PAST), (20, still(PAST, y=-.8, sb=2)), (24, still(PAST, y=-.5, sb=1)),
    (28, mk(GUARD, F(33, -26, 0, -40), x=8, y=34, yaw=16, st=8, ra=-60, sa=-40, two=.6)), (33, GUARD)], 7, 5, 22, .12, .10, .42, lag={})
for k in C.values():
    for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.)
