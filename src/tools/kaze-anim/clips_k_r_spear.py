"""Ren with the scarecrow's spear. He carries it left foot first, the shaft one long level line; thrusts are thrown with the whole back,
the shaft is also a wheel, a staff to lean on and a pole to climb."""
from clips_k_r_split import *
from clips_k_r_split import _L, tk as _tk
LOOKS = dict(r_spear=_L['r_spear']); C = {}
one = dict(two=0., lopen=1.)
B = mk(GUARD, two=1., grip=-24., hy=8, drawn=1., saya=0., lopen=0., la=-20, lr=22, ls=0, le=16, lens=.5, cam=14., ss=0)
# the stance: weight sunk on the back leg, the front one long, the shaft level past his hip
G = mk(B, F(-30, 32, -14, 0, 24, 6), y=30, x=-6, yaw=58, st=12, pitch=16, sb=14, ra=-112, rr=19, rs=4, sa=3, ss=-4, hp=4, re=24, le=12, rk=28, lk=22)
PULL = mk(G, F(-30, 38, 0, 16, 26, 6), y=24, x=-17, yaw=78, st=14, pitch=4, sb=6, ra=-160, rr=22, rs=6, sa=3, ss=-5, grip=-27, hp=2, rk=34, lk=16)
# all of him goes down the shaft
THR = sh(mk(B, F(-36, 44, -66, 0, -6, 6), y=26, x=6, yaw=20, st=-44, pitch=36, sb=8, ra=-4, rr=28.4, rs=2, sa=1, ss=2, hp=-4, rk=6, lk=16, la=172, lr=28, ls=-4, le=8, lens=.5, **one), -14)
# the scythe: from the ground behind him up through the front, back bent the other way at the end
LOWB = mk(B, F(-32, 30, 0, 12, 24, 8), y=23, x=-13, yaw=80, st=10, pitch=26, sb=20, ra=-128, rr=25, rs=4, sa=-168, ss=-10, hp=-2, rk=32, lk=24, la=10, lr=26, **one)
SCY = sh(mk(B, F(42, -34, 0, -60, 6, -4), y=27, x=6, yaw=14, st=6, pitch=30, sb=8, ra=-30, rr=28.4, rs=2, sa=-14, ss=2, two=1., grip=15., hp=0, rk=16, lk=6, lens=.5), -10)
MOON = mk(B, F(43, -30, 0, -66, 6, -6), y=35, x=9, yaw=-12, st=26, pitch=-14, sb=-26, ra=72, rr=28, rs=4, sa=104, ss=6, hp=-14, re=36, rk=14, lk=8, la=-146, lr=27, ls=-5, le=8, lens=.4, **one)
# low sweep: one leg folded, the other long, the shaft skims the grass at the end of his arm
SKIM = sh(mk(B, F(46, -20, 4, -76, 6, 10), y=17, x=-2, yaw=-14, st=26, pitch=34, sb=22, ra=-46, rr=28, rs=6, sa=-9, ss=20, hp=-2, rk=10, lk=36, la=150, lr=28, ls=-6, le=8, lens=.5, **one), -8)
SKIMP = mk(SKIM, yaw=-40, st=26, y=15.5, ra=-50, rs=-8, ss=-40, la=128)
# the vault: point in the earth, body flung over the top of the shaft
PLANT = mk(B, F(20, -30, 0, -50, 8, 8), y=36, x=6, yaw=34, st=-10, pitch=20, sb=6, ra=34, rr=26, rs=0, sa=-68, two=1., grip=6., hp=-6, rk=16, lk=10)
SPRING = mk(PLANT, F(26, -20, 0, -50, 8, 8), y=24, x=14, pitch=26, sb=20, ra=38, rr=24, sa=-80, grip=4., rk=30, lk=24, hp=6)
OVER = mk(B, F(-49, -45, -100, -116, 6, -4), rfy=101, lfy=78, y=88, x=0, yaw=24, st=-6, pitch=74, sb=-16, ra=-58, rr=28, rs=2, re=20, sa=-84, two=1., grip=18., hp=14, rk=8, lk=20, lens=.4)
HIGH = mk(B, F(28, -28, -8, -74, 22, 20), y=54, x=2, yaw=40, st=-18, pitch=-14, sb=-24, ra=110, rr=24, rs=-2, sa=172, ss=4, two=1., grip=16., hp=8, re=44, le=40, rk=26, lk=10, lens=.45)
CHOP = sh(mk(B, F(48, -34, 0, -66, 4, -8), y=28, x=8, yaw=8, st=10, pitch=38, sb=14, ra=6, rr=28.4, rs=0, sa=8, ss=0, two=1., grip=16., hp=2, rk=14, lk=6, lens=.45), -12)
FLATG = sh(mk(B, F(48, -34, 0, -72, 4, -8), y=19, x=14, yaw=-2, st=14, pitch=52, sb=26, ra=-48, rr=28, rs=2, sa=-9, ss=0, two=1., grip=16., hp=6, rk=30, lk=4, lens=.5), -14)
# the longest line there is
DIVE = sh(mk(B, F(50, -36, 0, -74, 4, -8), y=20, x=12, yaw=0, st=-30, pitch=54, sb=0, ra=2, rr=28.4, rs=2, sa=6, ss=0, hp=-12, rk=24, lk=2, la=176, lr=28, ls=-4, le=6, lens=.45, **one), -25)
C['slash1'] = go([(0, G), (2.4, PULL), (3.7, still(PULL, y=-1.5, st=3, rr=1)), (5, mk(THR, y=28, rfp=-50, st=-30)), (6, THR), (7, still(THR, x=1, y=-1)), (15, still(THR, y=-1.4, sb=2, la=-5)), (19, mk(G, F(-34, 38, -30, 0), y=28, x=-2, yaw=46, ra=-90, rr=18)), (22, G)], 5, 4, 14, .11, .08, .28, G, G)
C['slash2'] = go([(0, mk(PULL, y=27, x=-10)), (2.2, LOWB), (3.8, still(LOWB, y=-1.6, st=3, sa=-3)), (5, SCY), (6, mk(MOON, y=34, pitch=4, sb=-8, ra=24, sa=34, x=9)), (7.2, MOON), (15, still(MOON, y=-1, sb=-3, sa=6)), (19, mk(G, F(20, -30, 0, -20), y=35, x=0, yaw=30, st=0, pitch=8, ra=-20, rr=20, sa=50, grip=10., two=.6)), (21, mk(G, F(-24, 8, -20, 0), y=33, sa=18)), (23, G)], 5, 4, 15, .11, .08, .30, None, G)
rwG, lwG = 58*.35+24, 58*.35-6
C['slash3'] = go([(0, mk(MOON, F(32, -30, 0, -40), y=31, x=2, yaw=-20, sb=-6, pitch=6, ra=30, rr=24, sa=40, ss=0, rw=4, lw=-8, hw=0, hh=0, hq=28, he=20)),
    (2, mk(SKIM, F(18, -8, -30, 0, 4, -2), y=30, x=2, yaw=-100, st=14, pitch=12, sb=14, hy=-30, rw=-60, lw=-90, hw=1, hh=-50, hq=28, he=-20, sa=0, ss=-62)),
    (3.6, mk(SKIM, F(-10, 12, 0, -30, -5, 6), y=27, x=0, yaw=-200, st=14, pitch=16, sb=18, hy=-170, rw=-200, lw=-190, hw=1, hh=-150, hq=28, he=-24, sa=0, ss=-160)),
    (5.4, mk(SKIM, F(20, -24, 0, -50, 8, 4), y=19, x=-10, yaw=-284, st=-20, pitch=30, sb=22, hy=-345, rw=-340, lw=-320, hw=1, hh=-216, hq=30, he=-36, sa=0, ss=-218, la=20, rk=28)),
    (7.6, mk(SKIM, F(20, -22, 0, -50, 8, 4), y=17, x=-10, yaw=-282, st=-25, pitch=32, sb=24, hy=-350, rw=-340, lw=-320, hw=1, hh=-210, hq=30, he=-37, sa=0, ss=-213, la=10, rk=28)),
    (9, mk(SKIM, yaw=-356, hy=-352, st=10, rw=-354, lw=-345, hw=.3, hh=-322, hq=30, he=-20, ss=-336, sa=-8)), (10, mk(SKIM, yaw=-376, hy=-352, rw=-354, lw=-345, ss=-364, hw=0, hh=-350, hq=30, he=-12)), (11.5, mk(SKIMP, yaw=-398, hy=-352, rw=-354, lw=-345, ss=-398, hw=0, hh=-360, hq=30, he=-10)),
    (21, still(mk(SKIMP, yaw=-398, hy=-352, rw=-354, lw=-345, ss=-398, hw=0, hh=-360, hq=30, he=-10), y=-.7, sb=2, la=-5)), (25, mk(G, F(20, -30, 0, -10), y=27, x=-4, yaw=-330, st=6, hy=-352, rw=-345, lw=-330, hw=0, hh=-360, hq=30, he=-10, ra=-80, rr=20, sa=2, ss=-366, two=.4, grip=-12)),
    (28, mk(G, F(-28, 10, 0, 0, 24, 6), y=29, yaw=-306, hy=-352, ss=-364, rw=rwG-360, lw=lwG-360, hw=0)), (31, mk(G, yaw=58-360, hy=-352, ss=-364, rw=rwG-360, lw=lwG-360, hw=0))], 9, 5, 18, .20, .12, .46, None, G)
def earth(P, X, a, b):
    """the point goes in at X and stays in while he climbs"""
    for i in range(a, b+1): d = P[i]; g = solve(d)['rwr']; d['sa'] = np.degrees(np.arctan2(-3-g[1], X-g[0])); d['ss'] = 0.
    return P
hv = go([(0, G), (2.2, PLANT), (4, SPRING), (5, still(SPRING, y=-1.5)), (6.4, mk(OVER, F(16, -10, -60, -80), rfy=36, lfy=24, y=62, x=8, pitch=30, ra=-20, rr=25)), (8, OVER), (11.6, still(OVER, y=2, x=3, pitch=6, rfy=5, lfy=3)), (13, HIGH), (14, still(HIGH, y=-3, x=3, sb=-3, sa=6)), (15, CHOP), (16, mk(FLATG, y=23, ra=-30, sa=-4)), (17, FLATG), (18, still(FLATG, y=-1.5, sb=2)), (28, still(FLATG, y=-1, sb=3)),
    (33, mk(FLATG, F(28, -36, 0, -40), y=28, x=-4, pitch=30, ra=-60, rr=22, sa=0, grip=4.)), (36, mk(G, F(-26, 12), y=30, grip=-20)), (38, G)], 15, 4, 20, .38, .10, .46, G, G, lag=dict(sa=0))
earth(hv['poses'], 34, 2, 11); C['heavy'] = hv
C['counter'] = go([(0, mk(PULL, y=28, x=-12)), (2.4, PULL), (3.6, still(PULL, y=-2, st=3, rr=2)), (5, mk(DIVE, y=22, ra=-4)), (6, DIVE), (7, still(DIVE, x=1.5, y=-1)), (16, still(DIVE, y=-1.4, sb=2, la=-4)), (20, mk(G, F(34, -34, 0, -40), y=26, x=0, yaw=30, st=-10, pitch=26, ra=-70, rr=20, two=.5, grip=-10)), (23, mk(G, F(-28, 14), y=28)), (25, G)], 5, 5, 16, .09, .12, .34, None, G)
FALLZ = mk(B, F(-19, 20, -52, -16, 8, 6), y=50, x=0, yaw=44, st=8, pitch=14, sb=12, ra=-104, rr=20, rs=4, sa=12, ss=-6, hp=8, rk=16, lk=26)
TUCK = mk(FALLZ, F(-16, 24, -72, -4, 8, 8), rfy=20, lfy=31, y=51, pitch=30, sb=24, ra=-120, rr=22, sa=26, hp=-4, rk=22, lk=30)
J0 = mk(FALLZ, F(-26, 0, -78, -40, 0, 4), y=51, x=9, yaw=30, st=0, pitch=26, sb=-14, hp=-20, ra=-150, rr=27, sa=-128, la=58, lr=28, **one)
AIM = mk(B, F(-26, 20, -80, -20, 4, 8), rfy=26, lfy=26, y=54, x=-6, yaw=62, st=6, pitch=-6, sb=-22, ra=152, rr=22, rs=2, sa=-34, ss=-2, two=0., la=-20, lr=28, ls=0, le=10, lopen=1., hp=26, re=40, rk=10, lk=30)
STAB = mk(B, F(-34, -22, -80, -76, 0, 4), rfy=52, lfy=34, y=56, x=0, yaw=20, st=-36, pitch=62, sb=6, ra=-34, rr=28.4, rs=2, sa=-40, ss=2, hp=20, rk=6, lk=22, la=140, lr=28, ls=-5, le=8, lens=.6, **one)
C['airslash'] = go([(0, mk(AIM, pitch=0, sb=-12)), (1.6, AIM), (3, still(AIM, y=1, sb=-4, ra=4)), (4, STAB), (5, still(STAB, y=-1.5, x=2)), (12, still(STAB, y=-2, x=2, la=-6, rfy=-3)), (18, FALLZ)], 4, 4, 11, .08, .08, .24, None, FALLZ)
# the wheel: the shaft turns in front of him and nothing thin gets through
WH = mk(B, F(-32, 30, -20, 0, 24, 8), y=30, x=-6, yaw=46, st=-24, pitch=18, sb=12, ra=0, rr=27, rs=-2, re=24, hp=4, rk=28, lk=24, la=-168, lr=26, ls=-4, le=10, lens=.4, **one)
def wheel(t, tilt=42., tw=26.):
    c, s = np.cos(t), np.sin(t); a, b = np.radians(tilt), np.radians(tw); v = np.array([c*np.cos(b), s*np.cos(a), c*np.sin(b)-s*np.sin(a)])
    return float(np.degrees(np.arctan2(v[1], v[0]))), float(np.degrees(np.arcsin(np.clip(v[2], -1, 1))))
W = []
for i in range(16):
    p = 2*np.pi*i/16; d = tk([(0, WH)], 1)[0]; d['sa'], d['ss'] = wheel(p); d['y'] -= .5*(1-np.cos(p)); d['rr'] += .8*np.sin(p); d['ra'] += 4*np.sin(p); d['st'] += 1.5*np.sin(p); W.append(d)
C['guard'] = clip(W, fps=40, loop=True)
GD = mk(WH, sa=W[0]['sa'], ss=W[0]['ss'])
AR = dict(
    sink=dict(ra=-120, rr=22, sa=-14), slam=dict(ra=-116, rr=20, rs=6, sa=-4, ss=-4), low=dict(ra=-128, rr=24, rs=8, sa=2, ss=0, two=0., la=-34, lr=27, ls=-3, le=10, lopen=1.),
    draw=dict(ra=-158, rr=24, rs=4, sa=1, ss=-2), past=dict(ra=8, rr=28.4, rs=-2, sa=5, ss=-6, two=0., la=172, lr=28, ls=-6, lopen=1.), turn=dict(ra=-70, rr=20, rs=4, sa=80, ss=4, two=.6, grip=14.),
    hurt=dict(ra=-70, rr=26, rs=10, sa=-34, ss=4, two=0., la=40, lr=26, ls=-8, lopen=1.), fold=dict(ra=-60, rr=20, rs=4, sa=-24, ss=0, two=.4, la=-60, lr=18))
AR['pass'] = dict(ra=-4, rr=28.4, rs=4, sa=0, ss=2, two=0., la=172, lr=28, ls=-6, lopen=1.)
def stage():
    c = moves(G, AR, J0, TUCK, FALLZ, GD, left=True); c.pop('guard'); C.update(c)
    # what he takes on the shaft: upright in both hands, driven back over the rear leg
    ST = mk(B, F(-34, 28, 0, 22, 24, 8), y=30, x=-14, yaw=40, st=-10, pitch=-10, sb=-6, ra=10, rr=20, rs=-4, sa=100, ss=0, two=1., grip=24., hp=10, re=36, le=30, rk=30, lk=20, lens=.55, mood=1.)
    C['block'] = clip(ends(tk([(0, ST), (1, still(ST, x=-3, y=-2, pitch=-6, sa=8)), (4.6, still(ST, x=-3, y=-3, pitch=-4, sa=9)), (7, mk(GD, y=27, x=-9, sa=60, two=.3, grip=12., rr=23, mood=.4)), (10, dict(GD, mood=0.))], 11), None, GD), fps=36)
    KN = mk(B, F(-32, 40, -58, 0, 4, 6), y=28, x=4, yaw=-6, st=-20, pitch=22, sb=-2, ra=38, rr=27, rs=0, sa=128, ss=10, two=0., lopen=1., la=-160, lr=27, ls=-5, le=8, hp=-4, rk=8, lk=18, lens=.5)
    C['parry'] = clip(ends(tk([(0, mk(GD, sa=60)), (1, mk(KN, ra=10, sa=92, y=30, x=0)), (2, KN), (7.4, still(KN, y=-.7, sa=5, sb=-3)), (10.4, mk(G, y=30, x=-2, sa=40, ra=-70, grip=-10)), (13, G)], 14), None, G), fps=40)
    KNEEL = mk(G, F(22, -22, 0, -80, 6, 8), y=25, x=0, yaw=36, st=-6, pitch=16, sb=30, hp=34, ra=-6, rr=26, rs=0, re=26, sa=88, ss=0, two=1., grip=11., rk=22, lk=14, mood=1.)
    C['dead'] = dying(G, dict(hurt=AR['hurt'], tip=dict(ra=-24, sa=30, two=0.), lie=dict(sa=3, ra=-40, rr=12, rs=8)), KNEEL, left=True); P = C['dead']['poses']; rooted(P, 30, 12, 29, back=True)
    # the wind: the butt of the shaft comes down like a mast in a storm
    MAST = mk(B, F(40, -36, 0, -72, 6, -4), y=21, x=8, yaw=16, st=2, pitch=40, sb=16, ra=14, rr=27, rs=0, sa=92, ss=0, two=1., grip=12., hp=0, rk=26, lk=4, lens=.6)
    LIFT = mk(B, F(26, -30, 0, -40, 6, 8), y=46, x=-2, yaw=40, st=-16, pitch=-10, sb=-22, ra=82, rr=26, rs=0, sa=96, ss=0, two=1., grip=14., hp=10, rk=12, lk=8, lens=.35)
    C['gale'] = clip(ends(tk([(0, G), (2.6, mk(G, F(-28, 24), y=26, x=-9, yaw=70, ra=-96, sa=60, grip=4., two=.7)), (6, LIFT), (7.6, still(LIFT, y=1, sb=-4)), (9, mk(MAST, y=23)), (10, MAST), (15, still(MAST, y=-.8, sb=2)), (20, still(MAST, y=2, sb=-4, hp=-8)), (24, mk(G, F(-20, 8), y=30, sa=44, grip=-4)), (27, G)], 28), G, G), seg=[(9, .20), (7, .15), (12, .27)], ev=9)
    END = dict(C['heavy']['poses'][28])
    MA = mk(B, F(30, -24, 0, -80, 6, 8), y=23, x=8, yaw=34, st=0, pitch=16, sb=22, ra=2, rr=25, rs=0, re=20, sa=90, ss=0, two=1., grip=11., hp=32, hy=12, rk=22, lk=12)
    Z = tk([(0, END), (4, still(END, sb=2, hp=8)), (9, mk(MA, F(34, -32, 0, -76), y=23, x=2, sa=40, ra=-24, rr=24, pitch=30, hp=10)), (13, MA), (17, still(MA, y=-1.4, sb=5, hp=6)), (21, still(MA, y=.6, sb=-3, hp=-4)), (24, mk(MA, F(24, -26, 0, -50), y=36, x=3, sb=4, pitch=6, hp=2, ra=10)), (28.5, mk(G, F(-28, 12), y=31, sa=50, ra=-60, grip=-2, yaw=64)), (33, G)], 34)
    C['zan1'] = clip(ends(rooted(Z, 34, 13, 23, back=True), END, G), seg=[(5, .20), (17, .70), (12, .40)])
    C['guardidle'] = clip(alive(G, 28, 1.3, .8, sa=.6), fps=16, loop=True)
    C['stalk'] = stalker(mk(G, two=1.), yaw=lambda c, s, c2: 60-7*c, st=lambda c, s, c2: 8+5*c, ra=lambda c, s, c2: -110+1.2*c2, sa=lambda c, s, c2: 2+.8*c2, pitch=24, sb=16)
    C['runsword'] = runner(mk(G, two=0.), ra=lambda c, s, c2: -118-7*c, rr=25, rs=6, sa=lambda c, s, c2: -168+3*c2+2*c, ss=-4, la=lambda c, s, c2: -80+42*c, lr=19.5, ls=-3, le=0, lb=1.8, lopen=.3, re=10)
stage()
# ---- the last thrust: in under his guard with the shaft along the road, and then up, all of him behind it, both hands; and he holds it up there
from fins import fin
SA = mk(G, F(-84, -28, -64, 12, 14, 6), y=36, x=-56, yaw=46, st=8, pitch=34, sb=14, ra=-128, rr=22, sa=-3, ss=0); SB = mk(SA, F(6, -40, 10, -60, 20, 0), y=31, x=-24, yaw=60, st=14, pitch=40, sb=18, ra=-138, sa=-5)
SW = mk(PULL, F(-8, 44, -26, 10, 26, 6), y=22, x=0, yaw=74, st=18, pitch=30, sb=22, ra=-146, rr=22, rs=4, sa=-9, ss=0, hp=-6, rk=34, lk=18)
SUP = mk(B, F(-26, 52, -70, 0, -6, 6), y=20, x=17, yaw=22, st=-22, pitch=34, sb=2, two=1., grip=-22, ra=-26, rr=24, rs=2, sa=27, ss=0, hp=2, hy=10, rk=8, lk=22, lens=.4)
C['fin_spear'] = fin(ends(tk([(0, SA), (5.5, SB), (11, SW), (16, still(SW, y=-1.6, st=3, rr=1)), (18, mk(SUP, y=22, x=13, pitch=40, ra=-50, sa=12)), (19, SUP), (20, still(SUP, x=1.5, y=1, ra=6, sa=2)), (23, still(SUP, x=1, y=.4, ra=5, sa=2)), (46, still(SUP, x=.5, y=-1, ra=2, hp=8, sb=2)), (57, mk(G, F(-28, 42, -30, 0), y=27, x=2, yaw=48, ra=-90, rr=18, sa=6)), (65, G)], 66), None, G),
    (18, 4, 44), (.56, .12, 1.95), ([(2, .13), (7, .15), (15, .26)], [(18, .05), (20, .07)], [(23, 1.0), (45, .5), (57, .2), (65, .25)]), .4)
ALL = dict(r_spear=fit(finish(C), LOOKS['r_spear']))
