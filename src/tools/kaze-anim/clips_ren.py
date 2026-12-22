"""Ren. Every move is posed here: extremes, breakdowns, and who leads whom."""
from anim import *
def F(r, l, rp=0, lp=0, ry_=0, ly=0, ra=12, la=16, rz=5, lz=-5): return dict(rfx=r, lfx=l, rfp=rp, lfp=lp, rfy=ry_, lfy=ly, rfa=ra, lfa=la, rfz=rz, lfz=lz)
def mk(*ds, **k):
    d = {}
    for q in ds: d.update(q)
    d.update(k); return d
# --- stances
STAND = mk(F(5, -6), y=49.6, yaw=30, pitch=1, sb=4, st=4, hp=4, hy=12, drawn=0., two=0., saya=1., ra=-84, rr=26.5, rs=1.5, re=6, le=26, rk=8, lk=10)
GUARD = mk(F(24, -33, 0, -46, 6, 12, 5, -5), y=40, x=2, yaw=18, pitch=14, sb=12, st=-10, hp=3, hy=8, drawn=1., two=1., saya=0., rr=23, ra=-40, rs=-3, re=14, le=16, sa=24, ss=0, rk=16, lk=8)
LOW = mk(GUARD, F(20, -20, 0, -30), y=41.5, pitch=9, sb=11)
def clip(poses, fps=30., dur=None, loop=False, seg=None, vel=0., stride=None, **k):
    n = len(poses)
    if dur is not None: dt = [dur/n]*n
    else: dt = [1./fps]*n
    if seg:  # [(frames, seconds)...]
        dt = []
        for f, s in seg: dt += [s/f]*f
        assert len(dt) == n, (len(dt), n)
        if len(seg) == 3: k.setdefault('segs', [f for f, _ in seg])
    return dict(poses=poses, dt=dt, loop=loop, vel=vel, stride=stride, **k)
L1 = dict(yaw=-.5, pitch=-.3, st=.2, sb=.5, hp=1.2, hy=1.2, hr=1.)       # hips lead, head trails
C = {}

def breathe(base, n, a=1., sway=0.):
    out = []
    for i in range(n):
        p = i/n; b = np.sin(2*np.pi*p); b2 = np.sin(2*np.pi*p-.7); d = dict(REST, **base)
        d['y'] += -.55*a*(1-np.cos(2*np.pi*p))*.5; d['sb'] += -1.6*a*b; d['rr'] += -.5*a*b2; d['ra'] += 1.4*a*b2; d['hp'] += 1.2*a*b2; d['sa'] += 1.8*a*b2; d['x'] += sway*np.sin(2*np.pi*p); d['ls'] += .4*b
        out.append(d)
    return out
C['idle'] = clip(breathe(STAND, 30), fps=11, loop=True)
C['guardidle'] = clip(breathe(GUARD, 28, 1.2, .5), fps=16, loop=True)

# --- walking and running
def walk():
    P, st = gait(24, WALK, stance=.60, lift=0., hipadd=-4, amp=dict(hip=1.05))
    def up(p, d):
        c = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p)
        return dict(yaw=26-5*c, pitch=3, sb=5, st=2+7*np.cos(2*np.pi*(p-.04)), sr=1.2*s, roll=1.6*np.sin(2*np.pi*(p-.06)), hp=4+.8*np.cos(4*np.pi*(p-.15)), hy=12,
                    drawn=0., two=0., saya=1., ra=-86-17*np.cos(2*np.pi*(p-.05)), rr=26.2-.8*c*c, rs=1.5+1*c, re=6, le=26)
    return clip(add(P, up), loop=True, stride=st, dur=st/110, vel=110)
C['walk'] = walk()
def stalk():
    P, st = gait(24, WALK, stance=.60, lift=0., hipadd=3, flex=13, amp=dict(hip=1.12, knee=.8, ank=.8))
    def up(p, d):
        c = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.1))
        g = {k: GUARD[k] for k in ('drawn', 'two', 'saya', 'rr', 'ra', 'rs', 're', 'le', 'sa', 'ss')}
        return dict(g, yaw=32-5*c, pitch=9, sb=9, st=-4+5*c, roll=1.2*s, hp=5, hy=14, ra=g['ra']+1.4*c2, sa=g['sa']+2.0*np.cos(4*np.pi*(p-.2)))
    return clip(add(P, up), loop=True, stride=st, dur=st/150, vel=150)
C['stalk'] = stalk()
def run():
    P, st = gait(24, RUN, stance=.32, lift=3.6, hipadd=-14, amp=dict(hip=1.30, knee=1.04))
    def up(p, d):
        c = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.12))
        return dict(yaw=22-7*c, pitch=13, sb=15+2*c2, st=10*np.cos(2*np.pi*(p-.03)), sr=1.5*s, roll=2.5*np.sin(2*np.pi*(p-.05)), hp=5+1.2*np.cos(4*np.pi*(p-.2)), hy=10,
                    drawn=0., two=0., saya=1., ra=-88-44*np.cos(2*np.pi*(p-.02)), rr=20.5+1.2*c, rs=-1+3*c, re=16, le=30)
    return clip(add(P, up), loop=True, stride=st, dur=st/255, vel=255)
C['run'] = run()
def runsword():
    """in a fight he runs with the blade trailing low behind him"""
    P, st = gait(24, RUN, stance=.32, lift=3.0, hipadd=-10, flex=4, amp=dict(hip=1.30, knee=1.0))
    def up(p, d):
        c = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.12))
        return dict(yaw=24-6*c, pitch=17, sb=18+2*c2, st=4+7*np.cos(2*np.pi*(p-.03)), roll=2*np.sin(2*np.pi*(p-.05)), hp=4+1.2*np.cos(4*np.pi*(p-.2)), hy=10,
                    drawn=1., two=0., saya=0., ra=-122-7*c, rr=25, rs=3, re=10, sa=-164+5*c2, ss=12, la=-46+30*c, lr=19, ls=-3, le=18, lopen=1.)
    return clip(add(P, up), loop=True, stride=st, dur=st/255, vel=255)
C['runsword'] = runsword()
RUNP = mk(F(20, -14, 0, -40, 2, 6), y=48, x=2, yaw=22, pitch=13, sb=15, st=8, hp=5, hy=10, drawn=0., two=0., saya=1., ra=-120, rr=21, rs=1, re=14, le=30)
C['start'] = clip(keyed([(0, STAND), (2.5, mk(STAND, F(5, -8, 0, -20), y=45, pitch=10, sb=12, ra=-104, rr=23)), (7, RUNP)], 8, lag=L1), fps=30, vel=120)
C['stop'] = clip(keyed([(0, RUNP), (3, mk(STAND, F(24, -13, 16, -34), y=43, x=-3, yaw=30, pitch=-6, sb=2, st=-4, hp=10, ra=-58, rr=23)),
    (7, mk(STAND, F(19, -11, 0, -26), y=43.5, x=1, pitch=5, sb=10, hp=8, ra=-70, rr=25)), (11, mk(STAND, F(10, -8, 0, -8), y=48, ra=-86)), (13, STAND)], 14, lag=dict(L1, ra=.8)), fps=28)
def mirrored(b):   # the same stance seen from the other side (he faces left)
    d = dict(b); d['yaw'] = 180-b['yaw']; d['hy'] = 180-b['hy']; return d
TURNA = mk(F(-4, 5, -20, -10), yaw=140, pitch=3, sb=5, st=14, hy=160, y=47.5, ra=-94, rr=24, drawn=0., two=0., saya=1., le=26, re=6, hp=4)
C['turn'] = clip(keyed([(0, TURNA), (3, mk(STAND, F(1, -2, -26, -26), y=47, yaw=84, st=-10, hy=60, ra=-88, rr=24)), (7, STAND)], 8, lag=dict(ra=.6)), fps=44)

# --- draw and sheathe
IAI = mk(F(16, -19, 0, -34), y=39.5, x=-2, yaw=52, pitch=12, sb=17, st=-14, hp=9, hy=16, drawn=0., two=0., saya=1., ra=-60, rr=15.5, rs=-9, re=26, le=30, rk=18, lk=26)
def handsaya(P, drawnaway=0.): return P
C['draw'] = clip(keyed([(0, STAND), (3, mk(IAI, F(8, -9, 0, -10), y=45, yaw=42)), (4, mk(IAI, F(9, -10, 0, -14), y=44.5, yaw=42, drawn=0.)), (4.01, dict(drawn=1., ra=-55, rr=15, sa=188, saya=1.)),
    (7, mk(F(16, -15, 0, -20), y=44, yaw=22, st=8, sb=8, pitch=6, ra=8, rr=26, rs=3, sa=14, saya=1., two=0., hp=4, hy=12, drawn=1., re=18)),
    (10, dict(ra=-8, rr=25, sa=38, saya=.6, two=.0)), (14, GUARD)], 16, lag=dict(sa=.3)), fps=30)
C['sheathe'] = clip(keyed([(0, GUARD), (4, mk(GUARD, y=46.5, yaw=30, ra=20, rr=22, rs=6, sa=118, two=0., saya=.5, st=8, sb=3)), (7, mk(GUARD, F(16, -15), y=45, ra=-52, rr=27.5, rs=8, sa=-38, two=0., saya=1., st=14, sb=8, hp=12)),
    (13, mk(GUARD, F(15, -13), y=45.4, ra=-55, rr=27.0, rs=8, sa=-42, two=0., saya=1., st=13, sb=8, hp=12)), (19, mk(GUARD, F(11, -9), y=47.5, yaw=38, ra=-24, rr=19.5, rs=-7, sa=168, two=0., saya=1., st=-6, sb=7, hp=14)),
    (24, mk(GUARD, F(9, -8), y=48.5, yaw=40, ra=-46, rr=16, rs=-9, sa=186, two=0., saya=1., st=-8, sb=8, hp=15)), (25, dict(drawn=1.)), (25.01, dict(drawn=0.)),
    (28, mk(STAND, ra=-58, rr=16.5, rs=-8, hp=12, y=49)), (35, STAND)], 36, lag=dict(sa=.4)), fps=26)

# --- the three cuts. Contact is the first frame after the windup.
def cut(keys, nw, na, nr, w, a, r, lag=None, **k): return clip(keyed(keys, nw+na+nr, lag=lag or dict(hp=.6, hy=.6)), seg=[(nw, w), (na, a), (nr, r)], ev=nw, **k)
UP1 = mk(GUARD, F(14, -18, 8, -20, 1.5, 0), y=46.5, x=-3, yaw=50, st=-22, pitch=-4, sb=-2, sr=0, ra=78, rr=20, rs=-3, sa=138, re=34, le=30, hp=6)
END1 = mk(GUARD, F(33, -19, 0, -44), y=38.0, x=11, yaw=12, st=14, pitch=17, sb=20, ra=-52, rr=26, rs=-2, sa=-48, hp=12, hy=12)
C['slash1'] = cut([(0, mk(UP1, ra=58, sa=112, x=-2)), (1.4, UP1), (4, mk(END1, x=7, y=41, F_=0, ra=18, rr=27, sa=26, st=2, yaw=24, sb=12, pitch=10)), (5.2, mk(END1, x=10, ra=-20, rr=27, sa=-14)), (7, END1), (9.5, mk(END1, x=11.5, y=37.6, ra=-60, rr=25.5, sa=-63, sb=22)),
    (13, mk(END1, x=10, y=39, ra=-60, rr=24.5, sa=-54)), (17, mk(GUARD, F(24, -17, 0, -30), x=5, y=43, ra=-50, rr=21, sa=4)), (20, GUARD)], 4, 5, 13, .07, .08, .24)
LOW2 = mk(GUARD, F(30, -16, 0, -40), y=38.5, x=7, yaw=58, st=-20, pitch=14, sb=20, ra=-104, rr=22, rs=-9, sa=-150, re=16, le=18, hp=8, hy=12)
END2 = mk(GUARD, F(26, -22, 0, -46), y=48.5, x=12, yaw=8, st=26, pitch=0, sb=-4, sr=0, ra=52, rr=27, rs=6, sa=74, re=20, two=0., lr=22, la=-128, ls=-4, lopen=1., hp=0, hy=10)
C['slash2'] = cut([(0, mk(LOW2, ra=-88, sa=-110, yaw=36)), (1.6, LOW2), (4, mk(LOW2, F(29, -18, 0, -44), x=10, y=42, yaw=26, st=6, ra=-28, rr=27, rs=2, sa=-12, two=.4, sb=10, pitch=8)), (5.2, mk(END2, x=12, y=46, ra=14, sa=30, two=0.)), (7, END2),
    (10, mk(END2, y=48.8, ra=62, rr=26, sa=96, st=28)), (14, mk(END2, x=9, y=47.5, ra=40, rr=24, sa=74, st=16, two=.2)), (18, mk(GUARD, F(21, -18, 0, -28), x=3, ra=-24, rr=20.5, sa=38, two=.9)), (21, GUARD)], 4, 5, 14, .07, .08, .26)
BK3 = mk(GUARD, F(15, -20, 0, -14), y=40, x=-4, yaw=86, st=-34, pitch=6, sb=10, ra=-60, rr=15, rs=8, sa=8, ss=158, re=30, le=20, hp=6, hy=20)
END3 = mk(GUARD, F(37, -23, 0, -52), y=35.5, x=15, yaw=-8, st=30, pitch=15, sb=16, ra=-24, rr=24, rs=-14, sa=-4, ss=-46, hp=8, hy=12, re=16, two=0., lr=23, la=-150, ls=-2)
C['slash3'] = cut([(0, mk(BK3, yaw=52, ss=110, x=0)), (2.6, BK3), (4.2, mk(BK3, x=-4.5, yaw=89, y=39.4, ss=164)), (7, mk(END3, F(35, -22, 0, -48), x=11, y=37, yaw=18, st=8, ra=-14, rr=28, rs=4, sa=-1, ss=30, two=.3)), (8.2, mk(END3, x=13.5, yaw=6, ra=-14, rr=28.5, rs=-2, ss=-2, two=0.)), (10, END3),
    (13, mk(END3, x=16, y=35, ss=-62, rs=-17, st=33)), (20, mk(END3, x=15, y=36, ss=-54)), (26, mk(GUARD, F(28, -19, 0, -36), x=7, y=41, ra=-40, rr=20, sa=6, ss=-10, two=.8)), (31, GUARD)], 7, 6, 20, .12, .10, .42)

# --- heavy: a long gathering, then the split
JODAN = mk(GUARD, F(12, -20, 0, -8), y=47, x=-4, yaw=48, st=-14, pitch=-5, sb=-6, ra=96, rr=18, rs=-3, sa=122, re=40, le=36, hp=7, hy=14)
SPLIT = mk(GUARD, F(40, -24, 0, -58), y=31, x=17, yaw=10, st=6, pitch=24, sb=26, ra=-46, rr=26, rs=-3, sa=-34, hp=10, hy=12)
C['heavy'] = cut([(0, mk(GUARD)), (5, mk(GUARD, y=42, ra=-20, rr=17, sa=70, x=-2)), (11, JODAN), (17, mk(JODAN, y=43.5, x=-6, sb=-9, ra=100, rr=17, sa=136, pitch=-7)), (18.5, mk(JODAN, F(24, -21, 14, -30, 5, 0), y=46, x=1, sa=140, ra=98)),
    (20, mk(SPLIT, F(38, -23, 0, -50), y=39, x=12, pitch=13, sb=14, ra=30, rr=27, sa=52)), (21.4, mk(SPLIT, y=33.5, x=15, ra=-12, rr=27.5, sa=0)), (23.2, SPLIT), (26, mk(SPLIT, y=30, ra=-54, sa=-46, sb=29)), (34, mk(SPLIT, y=30.6, ra=-53, sa=-43)),
    (40, mk(GUARD, F(29, -20, 0, -38), x=8, y=40, ra=-50, rr=21, sa=6)), (45, GUARD)], 20, 6, 20, .36, .10, .46)
CROUCH = mk(GUARD, F(18, -22, 0, -46), y=34, x=-5, yaw=60, st=-24, pitch=22, sb=22, ra=-98, rr=17, rs=-6, sa=196, ss=16, re=20, hp=2, hy=14)
THR = mk(GUARD, F(44, -28, 0, -64), y=33, x=19, yaw=4, st=26, pitch=25, sb=20, ra=-10, rr=28, rs=4, sa=6, ss=4, two=0., lr=25, la=-158, ls=-2, hp=2, hy=8)
C['counter'] = cut([(0, mk(CROUCH, y=38, x=-1)), (2.4, CROUCH), (5, mk(THR, x=13, y=34, yaw=14, ra=-20, sa=14, ss=60)), (6.4, mk(THR, x=17, ss=20)), (8.4, THR), (12, mk(THR, x=20, ra=0, sa=22, ss=-16, st=30)), (20, mk(THR, x=19, ra=2, sa=24, ss=-14)), (25, mk(GUARD, F(28, -20, 0, -38), x=7, y=41, ra=-34, rr=21, sa=18, two=.8)), (29, GUARD)],
    5, 7, 18, .08, .12, .34)

# --- guard, blocks and the parry
KAMAE = mk(GUARD, F(15, -19, 0, -18), y=44, x=-3, yaw=42, st=-8, pitch=2, sb=6, ra=-8, rr=16.5, rs=-6, sa=104, ss=-8, re=30, le=30, hp=6)
C['guardin'] = clip(keyed([(0, mk(GUARD, ra=-30, sa=60)), (2, mk(KAMAE, ra=-2, sa=110, x=-3.6)), (4, KAMAE)], 5), fps=60)
C['guard'] = clip(breathe(KAMAE, 20, .8), fps=16, loop=True)
C['block'] = clip(keyed([(0, mk(KAMAE, x=-9, y=41, sa=122, ra=2, rr=13.5, sb=0, pitch=-6, hp=12, mood=1.)), (3, mk(KAMAE, F(13, -23, 10, -26), x=-10.5, y=40.5, sa=126, rr=13, sb=-2, mood=1.)), (7, mk(KAMAE, x=-5, y=43, sa=110, mood=.4)), (10, mk(KAMAE, mood=0.))], 11), fps=36)
C['parry'] = clip(keyed([(0, mk(KAMAE, x=0, sa=96, ra=0, rr=20)), (1.5, mk(KAMAE, F(22, -19, 0, -34), x=5, y=43, yaw=26, st=10, ra=18, rr=25, sa=58, ss=22, sb=8)), (4, mk(KAMAE, F(23, -19, 0, -38), x=6.5, y=43.5, yaw=18, st=18, ra=34, rr=25, sa=40, ss=48)),
    (9, mk(KAMAE, F(22, -18, 0, -32), x=5, yaw=22, st=12, ra=26, rr=23, sa=52, ss=34)), (13, mk(GUARD, x=1))], 14), fps=40)

# --- the low dash (no tumbling): he drops under the blade, one hand to the ground, and comes up
DR = mk(GUARD, F(34, -30, 0, -62), y=26, x=4, yaw=30, pitch=42, sb=20, st=-10, hp=-2, hy=12, two=0., ra=-150, rr=25, rs=5, sa=172, ss=8, la=-62, lr=25, ls=-3, le=10, lopen=1., rk=30, lk=10)
C['dodge'] = clip(keyed([(0, mk(LOW, y=39, pitch=20, sb=16, two=.3, ra=-90, sa=-150)), (2.5, mk(DR, y=29, F_=0)), (5, DR), (9, mk(DR, F(30, -34, 0, -66), y=25.4, x=5, la=-68, lr=26)), (13, mk(DR, F(30, -24, 0, -56), y=30, x=5, pitch=30, sb=18, la=-60, lr=24, ra=-132, sa=-168)),
    (17, mk(GUARD, F(24, -19, 0, -38), y=39, x=3, pitch=12, sb=13, two=.6, ra=-72, rr=21, sa=-20)), (20, mk(GUARD, y=44))], 21, lag=dict(la=.4)), dur=.42, vel=300)
PASS = mk(GUARD, F(42, -34, 0, -66), y=28, x=8, yaw=6, pitch=34, sb=20, st=26, hp=-6, hy=8, two=0., ra=-22, rr=28, rs=6, sa=-6, ss=26, la=-160, lr=24, ls=-2, lopen=1.)
C['dash'] = clip(keyed([(0, mk(CROUCH, y=33)), (2, mk(PASS, ss=100, yaw=26, st=0)), (4, PASS), (8, mk(PASS, y=27, ss=-8, st=30)), (11, mk(PASS, F(36, -26, 0, -50), y=30, x=6, pitch=22, ss=-30, yaw=30)),
    (15, mk(GUARD, F(14, -14, -20, -26), y=36, yaw=100, st=8, pitch=10, sb=12, hy=130, ra=-60, rr=20, sa=-60, ss=30, two=.4)), (19, mk(GUARD, F(-15, 15, -20, 0), y=43, yaw=150, st=6, hy=168, ra=-128, rr=19, sa=160, ss=0, two=1.)), (21, mk(GUARD, F(-16, 16, -22, 0), y=45, yaw=148, st=4, hy=168, ra=-136, rr=19.5, sa=153, two=1.))], 22), seg=[(8, .16), (14, .26)], vel=200)

# --- in the air
AIR0 = mk(F(4, -14, 0, -50, 0, 1), y=52, yaw=26, pitch=4, sb=2, st=4, hp=0, hy=12, drawn=0., two=0., saya=1., ra=-40, rr=23, rs=3, re=14, le=28)
C['jump'] = clip(keyed([(0, mk(STAND, F(8, -8, 0, -16), y=42, pitch=12, sb=14, ra=-110, rr=23)), (3, AIR0), (7, mk(AIR0, F(14, -12, -14, -46, 13, 9), y=51, pitch=6, sb=8, ra=-14, rr=22)), (12, mk(AIR0, F(16, -9, -10, -40, 16, 13), y=51, pitch=9, sb=12, ra=-6, rr=23, rk=20)),
    (17, mk(AIR0, F(13, -10, -16, -34, 8, 5), y=51, pitch=6, sb=9, ra=-14, rr=23)), (22, mk(AIR0, F(10, -8, -20, -26, 0, 0), y=51, pitch=2, sb=4, ra=-26, rr=24))], 23, lag=dict(ra=.8)), fps=40)
C['land'] = clip(keyed([(0, mk(STAND, F(11, -9, 0, -20), y=40, pitch=12, sb=16, ra=10, rr=24, hp=10)), (2, mk(STAND, F(12, -10, 0, -28), y=34, pitch=18, sb=22, ra=-40, rr=25, hp=8)), (6, mk(STAND, F(10, -9, 0, -16), y=43, pitch=7, sb=11, ra=-92, rr=25)), (10, STAND)], 11, lag=dict(ra=.7)), fps=34)
C['airslash'] = cut([(0, mk(UP1, F(16, -10, -14, -40, 15, 10), y=52)), (1.4, mk(UP1, F(16, -10, -14, -40, 16, 11), y=52, sa=146, sb=-6)), (4, mk(END1, F(18, -14, -12, -50, 12, 9), y=50, x=4, ra=18, rr=27, sa=26, sb=12, pitch=10)), (7, mk(END1, F(16, -16, -20, -54, 8, 7), y=49, x=6, ra=-46, sa=-48, pitch=16)),
    (13, mk(END1, F(15, -14, -20, -46, 5, 4), y=49, x=5, ra=-56, sa=-56, pitch=13)), (19, mk(GUARD, F(12, -11, -20, -30, 2, 2), y=49, ra=-48, sa=0))], 4, 5, 11, .07, .08, .24)

# --- pain and rest
C['hit'] = clip(keyed([(0, mk(GUARD, F(12, -18, 14, 0, 3, 0), y=45, x=-5, pitch=-14, sb=-14, st=10, hp=-16, hr=8, ra=-6, rr=22, sa=66, two=.2, la=-20, lr=22, mood=1.)), (3, mk(GUARD, F(10, -24, 20, 0, 4, 0), y=42.5, x=-9, pitch=-17, sb=-18, st=16, hp=-8, ra=6, rr=23, sa=82, two=0., la=-8, lr=23, mood=1.)),
    (7, mk(GUARD, F(12, -24, 0, 0), y=39, x=-8, pitch=8, sb=16, st=-4, hp=22, ra=-52, rr=22, sa=8, two=.6, mood=1.)), (12, mk(GUARD, F(15, -19, 0, -14), y=43, x=-3, sb=12, hp=12, mood=.4)), (15, mk(GUARD, mood=0.))], 16, lag=dict(hp=.8, sa=.7, ra=.4)), dur=.36)
C['heal'] = clip(keyed([(0, GUARD), (6, mk(GUARD, F(14, -13), y=44, two=0., ra=-86, rr=26, rs=7, sa=-60, la=-74, lr=18, ls=1, le=16, lopen=0., sb=10, hp=14, gourd=0.)), (7, dict(gourd=1.)), (12, mk(GUARD, F(14, -13), y=47, two=0., ra=-88, rr=26, rs=7, sa=-62, la=36, lr=13.5, ls=5, le=60, lopen=0., sb=-6, pitch=-3, hp=-20, gourd=1.)),
    (19, mk(GUARD, F(14, -13), y=47.6, two=0., ra=-88, rr=26, rs=7, sa=-62, la=42, lr=13, ls=5, le=66, lopen=0., sb=-9, pitch=-4, hp=-26, gourd=1.)), (24, mk(GUARD, F(14, -13), y=45.5, two=0., ra=-80, rr=25, rs=6, sa=-50, la=-60, lr=18, ls=2, lopen=0., sb=8, hp=8, gourd=1.)), (25, dict(gourd=0.)), (29, GUARD)], 30), dur=.75)
C['bow'] = clip(keyed([(0, STAND), (5, mk(STAND, F(2, -2), y=50.2, yaw=22, sb=0, hp=2, ra=-88, rr=27)), (13, mk(STAND, F(2, -2), y=49.6, x=-3, yaw=18, pitch=22, sb=30, hp=46, ra=-80, rr=26.5)), (22, mk(STAND, F(2, -2), y=49.5, x=-3.4, yaw=18, pitch=24, sb=33, hp=50, ra=-79, rr=26.5)),
    (31, mk(STAND, F(2, -2), y=50.2, yaw=22, sb=2, hp=6)), (36, STAND)], 37, lag=dict(hp=1.5, ra=1.)), dur=1.25)
C['take'] = clip(keyed([(0, STAND), (7, mk(STAND, F(12, -12, 0, -46), y=28, pitch=22, sb=26, hp=30, ra=-62, rr=27, rs=3, rk=26, lk=6)), (13, mk(STAND, F(12, -12, 0, -50), y=26, pitch=25, sb=29, hp=34, ra=-66, rr=28, rs=3, rk=26, lk=6)), (20, mk(STAND, F(9, -9, 0, -20), y=43, pitch=8, sb=10, ra=-18, rr=17, rs=-3, hp=22, re=20)),
    (26, mk(STAND, ra=-22, rr=15, rs=-5, hp=18, re=20)), (31, STAND)], 32, lag=dict(hp=1.)), dur=1.0)
SEIZA = mk(F(-14, -17, -84, -84, 1, 1, 4, 4), y=13.5, x=-4, yaw=30, pitch=2, sb=4, st=2, hp=8, hy=14, drawn=0., two=0., saya=0., ra=-62, rr=23, rs=0, re=10, la=-60, lr=23, ls=0, le=10, rk=10, lk=10, ropen=1.)
C['kneel'] = clip(keyed([(0, STAND), (9, mk(STAND, F(12, -12, 0, -50), y=31, pitch=10, sb=12, hp=12, ra=-76, rr=25, rk=20)), (14, mk(STAND, F(12, -14, 0, -78), y=24, pitch=8, sb=10, hp=12, rk=20, ra=-70, rr=24, saya=.5)), (21, mk(SEIZA, F(-2, -16, -50, -84, 1, 1), y=20, pitch=8, sb=10)), (28, mk(SEIZA, y=13.0, sb=7)), (31, SEIZA)], 32, lag=dict(hp=1.)), fps=24)
C['seiza'] = clip(breathe(SEIZA, 30, .9), fps=10, loop=True)
C['dead'] = clip(keyed([(0, mk(GUARD, F(10, -22, 16, 0, 3, 0), y=43, x=-7, pitch=-16, sb=-18, st=14, hp=-14, ra=0, rr=23, sa=80, two=0., la=-20, lr=22, mood=1.)), (5, mk(GUARD, F(12, -22, 0, -10), y=39, x=-7, pitch=4, sb=10, hp=14, ra=-50, rr=24, sa=10, two=0., la=-52, lr=16, ls=6, mood=1.)),
    (11, mk(GUARD, F(12, -18, 0, -40), y=32, x=-3, pitch=12, sb=20, hp=26, ra=-46, rr=24, sa=-52, two=0., la=-50, lr=14, ls=6, rk=20)), (16, mk(GUARD, F(-8, -20, -70, -80, 1, 1), y=21.5, x=1, pitch=10, sb=18, hp=26, ra=-36, rr=24, sa=-74, two=0., la=-46, lr=13, ls=6)),
    (24, mk(GUARD, F(-8, -20, -80, -84, 1, 1), y=20.5, x=1, pitch=12, sb=22, hp=34, ra=-40, rr=24, sa=-76, two=0., la=-48, lr=13, ls=6)), (31, mk(GUARD, F(-12, -24, -84, -86, 1, 1), y=17, x=4, pitch=48, sb=26, hp=62, ra=-40, rr=25, sa=-40, two=0., la=-60, lr=16, ls=4)),
    (35, mk(GUARD, F(-22, -32, -86, -88, 1, 1), y=8.6, x=6, pitch=84, sb=6, hp=80, ra=-10, rr=26, sa=-3, two=0., la=-40, lr=14, ls=2, rs=6)), (37, mk(GUARD, F(-23, -33, -86, -88, 1, 1), y=8.0, x=6, pitch=85, sb=3, hp=84, ra=-6, rr=26.5, sa=-1, two=0., la=-40, lr=14, ls=2, rs=6)),
    (43, mk(GUARD, F(-23, -33, -86, -88, 1, 1), y=7.8, x=6, pitch=85, sb=3, hp=85, ra=-6, rr=26.5, sa=-1, two=0., la=-40, lr=14, ls=2, rs=6))], 44, lag=dict(hp=.8, ra=.5)), fps=30)

# --- the standoff
C['focusin'] = clip(keyed([(0, STAND), (10, mk(IAI, y=40.5)), (13, IAI)], 14, lag=dict(ra=-1, hp=1.)), fps=26)
C['focus'] = clip(breathe(IAI, 28, .7), fps=12, loop=True)
SLASHED = mk(GUARD, F(46, -34, 0, -68), y=27, x=6, yaw=0, st=30, pitch=26, sb=16, ra=14, rr=28.5, rs=8, sa=24, ss=4, two=0., saya=1., hp=4, hy=8, le=24)
C['iai'] = clip(keyed([(0, mk(IAI, drawn=1., sa=188, y=38, ra=-54)), (2, mk(SLASHED, F(38, -28, 0, -60), y=31, yaw=26, st=0, ra=-26, rr=24, sa=4, ss=74)), (4, mk(SLASHED, ss=14, ra=2, sa=12)), (6, SLASHED), (11, mk(SLASHED, y=26.5, x=6.4, ra=17, sa=28)),
    (15, mk(SLASHED, y=27, ra=17, sa=29)), (22, mk(GUARD, F(28, -20, 0, -36), y=38, x=4, yaw=26, st=12, ra=-46, rr=27, rs=8, sa=-34, two=0., saya=1., sb=10, pitch=8, hp=10)), (28, mk(GUARD, F(24, -17, 0, -28), y=41, x=3, yaw=28, ra=-50, rr=27, rs=8, sa=-40, two=0., saya=1., sb=9, hp=12, st=11)),
    (36, mk(GUARD, F(15, -12, 0, -14), y=46, yaw=38, ra=-24, rr=19.5, rs=-7, sa=168, two=0., saya=1., st=-6, sb=7, hp=14)), (42, mk(GUARD, F(10, -9), y=48.5, yaw=40, ra=-46, rr=16, rs=-9, sa=186, two=0., saya=1., st=-8, sb=8, hp=16)), (43, dict(drawn=1.)), (43.01, dict(drawn=0.)), (47, STAND)], 48, lag=dict(hp=.8)),
    seg=[(7, .12), (6, .16), (35, .9)], vel=0)

# --- small life
C['look'] = clip(keyed([(0, STAND), (8, mk(STAND, ra=30, rr=19, rs=-1, re=40, hp=2, sb=2)), (13, mk(STAND, ra=40, rr=19.5, rs=-2, re=44, hp=-12, sb=-3, hy=16)), (28, mk(STAND, ra=41, rr=19.5, rs=-2, re=44, hp=-14, sb=-4, hy=-4)), (36, mk(STAND, ra=38, rr=19.5, rs=-2, re=42, hp=-6, sb=-1, hy=10)), (46, STAND)], 47, lag=dict(hp=1., hy=1.5)), fps=16)
C['dead']['hold'] = True
for k in C.values():
    for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.); d.pop('F_', None)
