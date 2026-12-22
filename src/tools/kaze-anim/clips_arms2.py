"""The three things he was given, second book: calling the wind with each of them, and how he stands with them when it is over.
The bamboo blade ploughs the ground and is shouldered, the spear is a mast to lean on, the fans are the wind itself."""
import copy
from clips_ren2 import steps, ends, reach, SOFT
from clips_arms import *
from clips_arms import LOOKS, ALL as A1
BL = {w: LOOKS[w]['B'] for w in LOOKS}
def after(w, i): return {k: v for k, v in A1[w]['heavy']['poses'][i].items() if k in REST}     # the killing blow, as it came to rest
GL = dict(yaw=-.4, y=-.3, la=.3, sa=.4, hp=.8, hy=.6)
def call(P, a, b, **k): return clip(ends(P, a, b), seg=[(9, .20), (7, .15), (12, .27)], ev=9, **k)
def rest(P, a, b): return clip(ends(P, a, b), seg=[(5, .20), (17, .70), (12, .40)])

# ---- the splitter
def split2():
    G = SPG; one = dict(two=0., lopen=1., re=30)
    # too heavy to wave about: he lets it fall behind him, the point ploughs the ground, and hips and free arm do the calling
    one['re'] = 10
    CO = mk(G, y=35, x=-7, yaw=60, st=14, pitch=14, sb=18, ra=-122, rr=25, rs=5, sa=38, ss=164, la=-130, lr=26, ls=-2, le=8, hp=4, hy=14, **one)
    PK = mk(G, y=36, x=10, yaw=0, st=-14, pitch=10, sb=2, ra=-142, rr=27.5, rs=5, sa=46, ss=178, la=4, lr=29, ls=-2, le=10, hp=-6, hy=6, **one)
    UP = mk(PK, y=39.5, x=9, yaw=-8, st=-18, pitch=-4, sb=-11, ra=-134, sa=48, la=38, lr=29.5, hp=-14)
    P = keyed([(0, G), (1.4, mk(G, y=43.5, x=-1, yaw=50, ra=-24, rr=16, rs=2, sa=64, ss=20, la=-60, lr=18, **one)), (3.4, mk(G, y=40, x=-4, yaw=58, st=8, ra=-80, rr=20, rs=5, sa=34, ss=100, la=-108, lr=23, **one)), (5.6, CO), (7.2, mk(CO, y=35, x=1, yaw=36, st=6, la=-84, lr=28, sa=42)), (9, PK), (11.5, UP), (15.5, mk(UP, y=40, x=8, la=48, sb=-13, hp=-16)),
        (19.8, mk(G, y=41, x=5, yaw=24, st=-6, pitch=4, sb=6, ra=-96, rr=20, rs=6, sa=42, ss=104, la=0, lr=25, hp=1, **one)), (23.6, mk(G, y=42.5, x=1, ra=-54, rr=18.5, rs=3, sa=54, ss=30, la=-40, lr=19, two=.6, lopen=.5)), (26.2, G)], 28, lag=dict(GL, ss=.2))
    steps(P, r=[(0, 20, 0), (2.4, 20, 0), (5, 20, 14), (6, 20, 14), (9, 36, 0), (17, 36, 0), (22.5, 20, 0)], l=[(0, -20, -12), (5, -20, -8), (9, -21, -54), (12, -21, -60), (19, -21, -46), (25.5, -20, -12)], lift=1.6)
    # low over it, one hand on the knee; then he heaves it out of the ground onto the shoulder, and that takes a moment
    E = after('r_split', 37); f = dict(REST, **E)
    K = mk(E, y=29, x=17, pitch=22, sb=27, st=-4, yaw=6, ra=-58, rr=25, rs=4, sa=-47, two=0., la=-64, lr=21, ls=-1, le=22, lopen=0., hp=24, hy=10)
    one['re'] = 30
    SH = mk(G, y=44, x=2, yaw=36, st=8, pitch=1, sb=3, ra=-26, rr=12.5, rs=7, sa=148, ss=-4, la=-84, lr=23, ls=-2, le=10, hp=10, hy=14, **one)
    Z = keyed([(0, E), (4, mk(E, y=f['y']-1.2, sb=f['sb']+2, hp=16)), (9, K), (13, mk(K, y=30, sb=22, hp=20, rr=24.5)), (16.5, mk(K, y=28, x=15, sb=29, hp=22, yaw=14)), (20, mk(G, y=38, x=8, yaw=30, st=10, pitch=10, sb=14, ra=-24, rr=26, rs=6, sa=40, la=-76, lr=22, hp=10, **one)), (23, mk(SH, y=45.4, sa=140, ra=-24, rr=15, pitch=-3, sb=-3, hp=4)), (25, mk(SH, y=42.4, sb=6, hp=11)), (27.6, SH), (32, G)], 34, lag=dict(SOFT, sa=.5))
    for i in range(3, 19):      # the point lies on the ground, not under it
        J = solve(Z[i], BL['r_split']); w = min(1., (i-2)/5.); a = np.arcsin(np.clip((1.-J['grip'][1])/47., -1, 1))/D2R; Z[i]['sa'] += (max(Z[i]['sa'], a)-Z[i]['sa'])*w
    steps(Z, r=[(0, f['rfx'], 0), (17.5, f['rfx'], 0), (23, 22, 0), (28, 22, 0), (32, 20, 0)], l=[(0, f['lfx'], f['lfp']), (17, f['lfx'], -60), (18.5, f['lfx'], -56), (24, -18, -14), (33, -20, -12)], lift=.7)
    return dict(gale=call(P, G, G), zan1=rest(Z, E, G))

# ---- the spear
def spear2():
    G = SG; one = dict(two=0., lopen=1., grip=16.)
    # the point rakes round behind him and stays low; the shaft and the open hand make one line
    CO = mk(G, y=37, x=-5, yaw=60, st=14, pitch=12, sb=16, ra=-116, rr=22, rs=6, re=12, sa=-24, ss=26, la=-130, lr=26, ls=-2, le=8, hp=3, hy=14, **one)
    PK = mk(G, y=36, x=10, yaw=0, st=-14, pitch=9, sb=0, ra=-138, rr=24, rs=6, re=10, sa=26, ss=180, la=6, lr=29, ls=-3, le=10, hp=-7, hy=6, **one)
    UP = mk(PK, y=39.5, x=9, yaw=-8, st=-20, pitch=-2, sb=-11, ra=-134, sa=33, la=40, lr=29.5, hp=-14)
    P = keyed([(0, G), (2.4, mk(G, y=42, x=-2, yaw=54, st=8, ra=-82, rr=21, rs=4, sa=-6, ss=12, la=-92, lr=21, **one)), (5, dict(CO, ss=70)), (7, mk(CO, y=36.5, x=2, yaw=34, st=4, sa=8, ss=140, la=-84, lr=28)), (9, PK), (11.5, UP), (15.5, mk(UP, y=40, x=8, la=50, sb=-13, hp=-16)),
        (19.5, mk(G, y=42, x=5, yaw=22, st=-6, pitch=3, sb=4, ra=-108, rr=21, rs=6, sa=16, ss=106, la=4, lr=25, hp=0, **one)), (23, mk(G, y=43.5, x=1, ra=-64, rr=19.5, rs=2, sa=11, ss=36, la=-44, lr=19, two=.5, lopen=.5)), (26.2, G)], 28, lag=dict(GL, ss=0, sa=0))
    steps(P, r=[(0, 18, 0), (5.4, 18, 0), (9, 36, 0), (17, 36, 0), (22.5, 18, 0)], l=[(0, -18, -16), (5, -18, -8), (9, -21, -54), (12, -21, -62), (19, -21, -46), (25.5, -18, -16)])
    # he brings the point up, sets the butt down, and leans on it on one knee, head against the shaft
    E = after('r_spear', 30); f = dict(REST, **E)
    M = mk(G, y=29.5, x=9, yaw=30, st=4, pitch=8, sb=14, ra=-30, rr=24, rs=2, re=14, le=14, sa=88, ss=0, two=1., grip=-9., hp=30, hy=14, rk=18, lk=4, lopen=0.)
    Z = keyed([(0, E), (4, mk(E, y=f['y']-1., sb=f['sb']+2)), (8, mk(M, y=31, x=13, yaw=22, pitch=13, sb=13, sa=34, ra=-14, rr=22, two=0., la=-52, lr=20, lopen=1., grip=16., hp=8)), (12, mk(M, y=31.5, two=.8, hp=20)), (14.5, mk(M, y=29)), (18, mk(M, y=30.6, sb=10, hp=26)), (21.5, mk(M, y=29.2, sb=15, hp=32)),
        (26.5, mk(G, y=43, x=2, yaw=36, pitch=4, sb=6, ra=-16, rr=20, sa=70, two=.4, grip=4., hp=10)), (29.5, mk(G, y=45.4, ra=-32, sa=24, two=.9, grip=16.)), (32, G)], 34, lag=dict(SOFT, sa=.3))
    steps(Z, r=[(0, f['rfx'], 0), (5, f['rfx'], 0), (10.5, 25, 0), (22, 25, 0), (28, 18, 0)], l=[(0, f['lfx'], f['lfp']), (5, f['lfx'], -60), (12, -12, -78), (22, -12, -76), (30, -18, -16)], lift=.7)
    def butt(P):          # the foot of the shaft stands on one spot while his weight is on it
        for i, d in enumerate(P):
            w = float(np.interp(i, [9, 13.5, 21.5, 24.5], [0, 1, 1, 0]))
            if w > 0: J = solve(d, BL['r_spear']); reach(d, 'r', np.array([32., 40.2, 11.])+J['sd']*(-1.2), w)
        return P
    butt(Z)
    return dict(gale=call(P, G, G), zan1=rest(Z, E, G))

# ---- the fans
def fans2():
    G = FG
    # both of them, from the ground behind him to the sky in front: a scoop of air
    CO = mk(G, y=34, x=-7, yaw=64, st=12, pitch=16, sb=20, ra=-140, rr=26, rs=5, re=10, sa=-160, la=-122, lr=25, ls=-3, le=8, hp=4, hy=14, two=0.)
    PK = mk(G, y=38, x=10, yaw=6, st=0, pitch=11, sb=2, ra=-14, rr=29, rs=3, re=12, sa=-6, la=12, lr=28.5, ls=-3, le=12, hp=-6, hy=8, two=0.)
    UP = mk(PK, y=42.5, x=9, yaw=2, st=4, pitch=-5, sb=-13, ra=26, rr=29.5, sa=40, la=70, lr=29, hp=-16)
    P = keyed([(0, G), (2.4, mk(G, y=42, x=-2, yaw=44, st=8, ra=-66, rr=20, rs=3, sa=-60, la=-84, lr=20)), (5.2, CO), (7, mk(CO, y=35, x=1, yaw=38, st=6, ra=-84, rr=28, sa=-88, la=-66, lr=27, pitch=17)), (9, PK), (11.5, UP), (15.5, mk(UP, y=42.6, x=9, ra=36, sa=56, la=84, sb=-15, hp=-18)),
        (19.5, mk(G, y=44, x=4, yaw=16, ra=30, rr=25, rs=5, sa=66, la=18, lr=24, ls=-6, sb=0, hp=-2)), (23.5, mk(G, y=44.6, x=.5, ra=-22, rr=21, sa=40, la=-50, lr=18.5, sb=5)), (26.2, G)], 28, lag=dict(GL, ra=-.2, la=.8))
    steps(P, r=[(0, 15, 0), (5.2, 15, 0), (9, 34, 0), (17, 34, 0), (22.5, 15, 0)], l=[(0, -15, -20), (5, -18, -10), (9, -18, -52), (12, -18, -64), (19, -18, -46), (25.5, -15, -20)])
    # the arms come down like something settling on water; the feet close; the head goes last
    E = after('r_fans', 26); f = dict(REST, **E)
    T = mk(G, y=48.6, x=5, yaw=30, st=0, pitch=5, sb=11, ra=-46, rr=25, rs=6, re=12, sa=-62, ss=8, la=-112, lr=25, ls=-6, le=12, hp=32, hy=16, two=0.)
    Z = keyed([(0, E), (3.6, mk(E, y=45, x=f['x']-1.5, ra=f['ra']+4, sa=f['sa']+5)), (9.5, mk(T, y=43, x=8, yaw=6, st=16, pitch=2, sb=4, ra=4, rr=28.5, sa=10, la=26, lr=28, hp=8)), (13.5, mk(T, y=46.5, yaw=20, st=8, ra=-36, sa=-46, la=-52, lr=27, hp=22)), (17.4, T), (19.5, mk(T, y=49.4, sb=7, hp=28, ra=-44)), (23, mk(T, y=48.4, sb=12, hp=33)),
        (28, mk(G, y=47, x=1, ra=-34, rr=20, sa=10, la=-78, lr=18, hp=12, sb=6)), (32, G)], 34, lag=dict(SOFT, ra=.4, la=1.2, sa=.8))
    steps(Z, r=[(0, f['rfx'], 0), (5, f['rfx'], 0), (12, 14, 0), (33, 15, 0)], l=[(0, f['lfx'], f['lfp']), (6, f['lfx'], -56), (9, f['lfx'], -50), (16, -6, -4), (24, -6, -4), (31, -15, -20)], lift=.8)
    return dict(gale=call(P, G, G), zan1=rest(Z, E, G))
ALL = dict(r_split=split2(), r_spear=spear2(), r_fans=fans2())
for cs in ALL.values():
    for c in cs.values():
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d['drawn'] = 1.; d['saya'] = 0.; d.pop('F_', None)
