"""Ren with the gatekeeper's fans. A dance with iron in it: he never goes straight in, he goes round, and the two fans are always
the two ends of one line through his shoulders. Turned edge-on they are shut, turned flat they open."""
from clips_k_r_split import *
from clips_k_r_split import _L
LOOKS = dict(r_fans=_L['r_fans']); C = {}
B = mk(GUARD, two=0., grip=7., hy=8, drawn=1., saya=0., lopen=0., le=14, re=14, lens=.5, cam=14., ss=6)
# the stance: sat on the back leg, front foot on its toes, one fan offered low, the other a roof behind his head
G = mk(B, F(27, -24, -34, 0, 6, 26), y=30, x=-9, yaw=20, st=-26, pitch=16, sb=-6, ra=-20, rr=27, rs=2, sa=12, la=138, lr=26, ls=-6, hp=6, le=30, rk=16, lk=34)
SHUT = mk(B, F(22, -28, 0, -10, 8, 20), y=26, x=-10, yaw=74, st=-34, pitch=26, sb=20, ra=-14, rr=13, rs=-12, sa=150, ss=62, la=-60, lr=18, ls=2, hp=0, re=34, rk=26, lk=30)
# wings: right fan forward and up, left fan back and down, one stroke
WING = mk(B, F(45, -34, 0, -66, 6, -6), y=25, x=8, yaw=-8, st=-22, pitch=34, sb=2, ra=18, rr=28.4, rs=2, sa=24, ss=10, la=-158, lr=28.4, ls=-2, hp=-4, rk=22, lk=6, lens=.65)
# the other side of the same turn: left fan leads, right one trails high
WINGL = mk(B, F(-34, 45, -66, 0, -6, 6), y=24, x=8, yaw=58, st=26, pitch=30, sb=6, ra=152, rr=28, rs=4, sa=148, ss=12, la=0, lr=28.4, ls=0, hp=0, rk=6, lk=22, lens=.65)
# skimming the grass
GRASS = mk(B, F(48, -20, 4, -78, 8, 10), y=16, x=0, yaw=-16, st=-14, pitch=42, sb=14, ra=-40, rr=28.4, rs=4, sa=-22, ss=14, la=140, lr=28.4, ls=-4, hp=-4, rk=10, lk=36, lens=.65)
SEED = mk(B, F(18, -22, 0, -46, 6, 14), y=22, x=-9, yaw=96, st=-34, pitch=36, sb=30, ra=-60, rr=16, rs=-10, sa=-160, ss=56, la=-90, lr=16, ls=6, hp=8, re=30, le=30, rk=30, lk=30)
GATE = mk(B, F(49, -34, 0, -70, 4, -8), y=22, x=13, yaw=10, st=-4, pitch=42, sb=10, ra=12, rr=28.4, rs=-2, sa=34, ss=8, la=-12, lr=28.4, ls=2, hp=-4, rk=24, lk=4, lens=.7)
ARCHY = mk(B, F(42, -31, 0, -66, 6, -6), y=32, x=9, yaw=-6, st=12, pitch=-14, sb=-26, ra=46, rr=28.4, rs=4, sa=52, ss=8, la=146, lr=28.4, ls=-6, hp=-20, rk=16, lk=8, lens=.55)
SCOOP0 = mk(B, F(22, -34, 14, 0, 8, 22), y=25, x=-14, yaw=78, st=-22, pitch=32, sb=22, ra=-150, rr=27, rs=2, sa=-158, ss=-10, la=-126, lr=25, ls=-2, hp=-4, rk=26, lk=34)
SCOOP1 = mk(B, F(47, -34, 0, -68, 6, -8), y=25, x=9, yaw=14, st=-2, pitch=26, sb=-10, ra=36, rr=28.4, rs=4, sa=48, ss=8, la=64, lr=28.4, ls=-6, hp=-16, rk=20, lk=6, lens=.65)
C['slash1'] = go([(0, mk(SHUT, y=29, x=-5, yaw=50)), (1.4, SHUT), (2.2, still(SHUT, y=-1.4, st=-3)), (3, mk(WING, F(42, -34, 0, -56), y=27, x=6, st=-8, ra=4, sa=6, ss=34)), (4, WING), (5, still(WING, y=-1, ra=3, sa=6)), (11.5, still(WING, y=-1.4, ra=5, sa=9, sb=-3)), (14, mk(G, F(34, -28), y=29, x=-2)), (16, G)], 3, 4, 10, .05, .07, .17, None, G)
gr, gl = 20*.35+6, 20*.35-26
C['slash2'] = go([(0, mk(WING, F(38, -26, 0, -40), y=28, x=4, yaw=-60, st=-10, pitch=24, hy=-10, ra=10, rr=24, la=-160, lr=24, rw=-20, lw=-40, hw=0, qw=0, hh=-60, hq=26, he=4, qh=-230, qq=26, qe=-6)),
    (1, mk(WING, F(14, 2, -20, -10, 0, 2), y=29, x=2, yaw=-138, st=-10, pitch=22, hy=-90, rw=-120, lw=-130, hw=1, qw=1, hh=-140, hq=26, he=6, qh=-318, qq=26, qe=-6, ss=-120)),
    (2, mk(WINGL, F(-16, 22, -40, 0, -4, 4), y=27, x=2, yaw=-220, st=0, hy=-290, rw=-250, lw=-240, hw=1, qw=1, hh=-196, hq=27, he=16, qh=-388+40, qq=27, qe=0, ss=-190)),
    (3, mk(WINGL, yaw=-290, st=12, hy=-352, rw=-340, lw=-344, hw=0, qw=0, hh=-210, hq=28, he=24, qh=-356, qq=28, qe=0, ss=-206)), (4, mk(WINGL, yaw=-302, hy=-352, rw=-340, lw=-344, ss=-206, hw=0, qw=0)), (11, still(mk(WINGL, yaw=-302, hy=-352, rw=-340, lw=-344, ss=-206), y=-1.5, sb=3, la=-6, ra=4)),
    (13.4, mk(G, F(-6, 14, -10, 0), y=30, x=-3, yaw=-326, hy=-352, ss=-190, sa=80, ra=60, la=80, rw=-345, lw=-350)), (16, mk(G, yaw=-340, hy=-352, ss=-354, rw=gr-360, lw=gl-360))], 3, 4, 10, .05, .07, .18, None, G)
C['slash3'] = go([(0, mk(WINGL, F(-26, 38, -50, 0), y=26, x=4)), (1.6, mk(SEED, F(2, 4, -30, -10), y=27, x=-3, ra=-20)), (3.4, SEED), (5, still(SEED, y=-1.6, st=-4, sb=3)), (6, mk(GRASS, y=18, yaw=14, st=0, ra=-46, sa=-46, ss=44, la=-160)), (7, GRASS), (8, mk(GRASS, y=15.4, yaw=-28, st=-22, ra=-30, sa=-8)),
    (17, still(mk(GRASS, y=15.4, yaw=-28, st=-22, ra=-30, sa=-8), y=-.8, sb=2, la=-5)), (21, mk(G, F(36, -24, 0, -30), y=27, x=-4, sb=6)), (24, G)], 6, 4, 15, .10, .09, .32, None, G)
C['heavy'] = go([(0, G), (2.6, mk(SEED, y=26)), (4, SEED), (8.4, still(SEED, y=-3, sb=6, st=-5)),
    (9.6, mk(SEED, F(8, -6, -40, -60, 4, 2), rfy=8, lfy=8, y=44, x=-2, yaw=-20, st=-8, pitch=10, sb=4, hy=-20, rw=-20, lw=-30, hw=1, qw=1, hh=-40, hq=26, he=20, qh=-200, qq=26, qe=-10, ss=-40, sa=10)),
    (11, mk(SEED, F(-2, 6, -50, -50, -3, 3), rfy=14, lfy=12, y=48, x=0, yaw=-150, st=-8, pitch=8, sb=2, hy=-140, rw=-150, lw=-150, hw=1, qw=1, hh=-160, hq=27, he=16, qh=-330, qq=27, qe=-4, ss=-160, sa=10)),
    (12.6, mk(SEED, F(18, -16, -10, -50, 4, 6), rfy=10, lfy=6, y=42, x=2, yaw=-282, st=-12, pitch=14, sb=10, hy=-350, rw=-330, lw=-320, hw=1, qw=1, hh=-240, hq=24, he=0, qh=-420, qq=20, qe=-10, ss=-290, sa=10)),
    (14, mk(GATE, y=25, yaw=-346, hy=-352, rw=-353, lw=-360, ss=-340, hw=0, qw=0)), (15, mk(GATE, yaw=-350, hy=-352, rw=-353, lw=-360, ss=-352, hw=0, qw=0)), (16, still(mk(GATE, yaw=-350, hy=-352, rw=-353, lw=-360, ss=-352), y=-1.4, x=1.5)), (26, still(mk(GATE, yaw=-350, hy=-352, rw=-353, lw=-360, ss=-352), y=-1.8, sb=3, ra=3, la=-4)),
    (31, mk(G, F(36, -30, 0, -20), y=28, x=-2, yaw=-342, hy=-352, ss=-354, la=60, lr=22, rw=-348, lw=-366)), (35, mk(G, yaw=-340, hy=-352, ss=-354, rw=gr-360, lw=gl-360))], 14, 4, 18, .30, .10, .40, G, G)
C['counter'] = go([(0, mk(SHUT, F(26, -30), y=29, x=-5, yaw=50)), (2.6, mk(SHUT, y=24)), (4, still(SHUT, y=-3.5, st=-4, sb=3)), (5, mk(WING, y=26, ra=-20, sa=-14, la=-20, lr=26, st=0, pitch=30)), (6, mk(ARCHY, y=30, pitch=2, sb=-12, ra=20, sa=24, la=100)), (7, ARCHY), (9, still(ARCHY, y=-.6, sa=4)), (17, still(ARCHY, y=-1.4, sb=-3, sa=6, la=5)), (21, mk(G, F(35, -28, -10, 0), y=30, x=-3, sb=-8)), (24, G)], 5, 5, 15, .08, .12, .32, None, G)
FALLZ = mk(B, F(20, -20, -30, -56, 8, 6), y=50, x=0, yaw=26, st=-10, pitch=10, sb=-4, ra=34, rr=27, rs=4, sa=52, la=140, lr=27, ls=-5, hp=10, rk=28, lk=16)
TUCK = mk(FALLZ, F(22, -16, -4, -74, 32, 22), y=51, pitch=28, sb=16, ra=-6, rr=28, sa=6, la=170, lr=28, hp=-2, rk=30)
J0 = mk(FALLZ, F(-2, -26, -44, -78, 5, 2), y=51, x=9, yaw=14, st=10, pitch=24, sb=-18, hp=-20, ra=-128, rr=28, sa=-136, la=-146, lr=28)
PEAK = mk(B, F(26, -22, -10, -76, 28, 16), y=56, x=-3, yaw=30, st=-14, pitch=-18, sb=-26, ra=80, rr=28, rs=-2, sa=92, ss=8, la=104, lr=28, ls=2, hp=14, rk=28, lk=8)
SWALLOW = mk(B, F(-42, -34, -88, -84, 2, 4), rfy=66, lfy=44, y=56, x=0, yaw=6, st=0, pitch=72, sb=-8, ra=-172, rr=28, rs=8, sa=-176, ss=14, la=152, lr=28, ls=-8, hp=14, rk=4, lk=24, lens=.6)
C['airslash'] = go([(0, mk(PEAK, y=54)), (1.4, PEAK), (3, still(PEAK, y=1, sb=-4)), (4, mk(SWALLOW, F(-20, -28, -60, -80), rfy=40, y=54, pitch=48, ra=-30, sa=-34, la=-16)), (5, mk(SWALLOW, ra=-110, sa=-120, la=-96)), (6, mk(SWALLOW, ra=-168, sa=-172, la=-176, y=55)), (13, still(mk(SWALLOW, ra=-168, sa=-172, la=-176, y=55), y=-2, x=2, la=-5, ra=-3)), (15.6, mk(FALLZ, F(8, -22, -40, -70), rfy=20, lfy=18, y=51, pitch=34, ra=-60, sa=-60, la=-120)), (18, mk(FALLZ, la=-220))], 4, 4, 11, .06, .08, .22, None, FALLZ)
# shut the gate: both fans flat between him and the world, one over the other
GD = mk(B, F(24, -36, 0, -24, 8, 16), y=28, x=-4, yaw=44, st=-34, pitch=26, sb=14, ra=6, rr=23, rs=-6, sa=74, ss=-8, la=-22, lr=24, ls=2, hp=4, re=30, le=30, rk=26, lk=20)
AR = dict(
    sink=dict(ra=-130, rr=24, sa=-140, la=-120, lr=24), slam=dict(ra=-10, rr=28, rs=6, sa=-4, la=164, lr=28), low=dict(ra=-166, rr=28, rs=6, sa=-172, ss=10, la=172, lr=28),
    draw=dict(ra=-20, rr=14, rs=-10, sa=150, ss=58, la=-150, lr=22), past=dict(ra=30, rr=28.4, rs=-4, sa=38, ss=6, la=-160, lr=28.4), turn=dict(ra=-20, rr=24, rs=6, sa=10, la=170, lr=26),
    hurt=dict(ra=20, rr=26, rs=8, sa=50, ss=20, la=64, lr=27, ls=-8), fold=dict(ra=-76, rr=20, rs=0, sa=-60, ss=30, la=-60, lr=17), jolt=16)
AR['pass'] = dict(ra=-6, rr=28.4, rs=6, sa=-4, ss=8, la=-150, lr=28.4)
C.update(moves(G, AR, J0, TUCK, FALLZ, GD))
# he ducks under it turning, a leaf in a stream
LEAF = mk(B, F(26, -24, 0, -50, 6, 6), y=22, x=0, pitch=44, sb=22, st=-10, ra=-60, rr=22, sa=0, la=-150, lr=22, hp=6, rk=30, lk=24, lens=.55)
C['dodge'] = qk([(0, mk(LEAF, y=27, x=-3, yaw=6, hy=4, rw=0, lw=-10, hw=.6, qw=.6, hh=40, hq=26, he=-10, qh=-160, qq=26, qe=-10, ss=40, sa=-6)),
    (3, mk(LEAF, F(8, 8, -10, -20, 6, -6), yaw=-90, hy=-40, rw=-90, lw=-90, hw=1, qw=1, hh=-50, hq=28, he=-14, qh=-250, qq=28, qe=0, ss=-60, sa=-6)),
    (6, mk(LEAF, F(-20, 24, -40, 0, -6, 6), yaw=-180, hy=-160, rw=-190, lw=-180, hw=1, qw=1, hh=-140, hq=28, he=-14, qh=-330, qq=28, qe=0, ss=-150, sa=-6)),
    (9, mk(LEAF, F(-8, -8, -20, -20, -4, 5), yaw=-270, hy=-320, rw=-280, lw=-270, hw=1, qw=1, hh=-230, hq=28, he=-14, qh=-420, qq=28, qe=0, ss=-240, sa=-6)),
    (12, mk(LEAF, F(40, -32, 0, -60, 6, -4), y=21, x=4, yaw=-346, hy=-350, rw=-345, lw=-360, hw=.6, qw=.6, hh=-330, hq=28, he=0, qh=-510, qq=28, qe=8, ss=-330, sa=0, ra=-10, la=170)), (15, mk(LEAF, F(40, -32, 0, -60, 6, -4), y=20.4, x=5, yaw=-350, hy=-352, rw=-345, lw=-360, hw=0, qw=0, ss=-350, ra=0, sa=10, rr=28, la=160, lr=27)),
    (20, mk(G, yaw=-340, hy=-352, ss=-354, rw=gr-360, lw=gl-360))], 21, .42, None, G, vel=300)
FLICK = mk(B, F(42, -34, 0, -62, 6, -4), y=27, x=7, yaw=-14, st=-24, pitch=20, sb=-8, ra=40, rr=28.4, rs=6, sa=66, ss=10, la=-150, lr=27, ls=-3, hp=-8, rk=20, lk=8, lens=.6)
C['parry'] = clip(ends(tk([(0, mk(GD, x=0, ra=0, rr=18, sa=100, ss=60)), (1, mk(FLICK, y=26, ra=4, sa=20, st=-6, ss=40)), (2, FLICK), (7.6, still(FLICK, y=-.8, sa=6, ra=3, sb=-3)), (10.4, mk(G, F(34, -28), y=29, x=-3)), (13, G)], 14), None, G), fps=40)
KNEEL = mk(G, F(22, -22, 0, -80, 6, 8), y=25, x=0, yaw=34, st=-6, pitch=18, sb=32, hp=38, ra=-52, rr=26, rs=8, re=10, sa=-16, ss=10, la=-110, lr=20, ls=-4, le=10, rk=22, lk=14, mood=1.)
C['dead'] = dying(G, dict(hurt=AR['hurt'], tip=dict(ra=-30, sa=20, ss=-30, la=-40, lr=22), lie=dict(ra=-10, rs=9, sa=62, ss=-52, la=24, lr=24, ls=-8)), KNEEL)
C['gale'] = clip(ends(tk([(0, G), (3.4, SCOOP0), (7.4, still(SCOOP0, y=-1.8, st=-4)), (9, mk(SCOOP1, y=26, ra=0, sa=6, la=20, pitch=34, sb=2)), (10, mk(SCOOP1, ra=26, sa=36, la=52)), (11, SCOOP1), (19, still(SCOOP1, y=-.8, ra=6, sa=8, la=7, sb=-4)), (24, mk(G, F(35, -28, -10, 0), y=29, x=-3, ra=0, sa=24, la=120)), (27, G)], 28), G, G), seg=[(9, .20), (7, .15), (12, .27)], ev=9)
# afterwards: the arms come down like something settling on water, one fan stops in front of his mouth
END = dict(C['heavy']['poses'][25])
VEIL = mk(B, F(28, -24, 0, -20, 6, 20), y=33, x=-2, yaw=34, st=-14, pitch=12, sb=10, ra=14, rr=15, rs=-6, sa=100, ss=-14, la=-122, lr=25, ls=-5, hp=14, hy=14, re=30, le=8, rk=16, lk=24)
C['zan1'] = clip(ends(tk([(0, END), (4, still(END, sb=2, hp=6)), (10, mk(VEIL, F(44, -30, 0, -50), y=29, x=6, ra=-20, rr=26, sa=0, la=-150, lr=28, sb=14, pitch=20)), (15, mk(VEIL, F(41, -28, 0, -40), y=28, x=6, ra=0, rr=20, sa=60)), (19, VEIL), (22, still(VEIL, y=-1, hp=5)), (25, still(VEIL, y=.6, hp=-8)), (29, mk(G, y=28, la=110)), (33, G)], 34), END, G), seg=[(5, .20), (17, .70), (12, .40)])
C['guardidle'] = clip(alive(G, 28, 1.5, 1., sa=3.), fps=16, loop=True)
C['stalk'] = stalker(G, yaw=lambda c, s, c2: 22-7*c, st=lambda c, s, c2: -14+6*c, pitch=20, sb=9, ra=lambda c, s, c2: -18+4*s, sa=lambda c, s, c2: 14+5*s, la=lambda c, s, c2: 142-4*s)
C['runsword'] = runner(G, ra=lambda c, s, c2: -86-38*c, rr=20, rb=1.8, lb=1.8, rs=5, sa=lambda c, s, c2: -112-34*c+5*c2, ss=10, la=lambda c, s, c2: -86+38*c, lr=20, ls=-4, le=4, re=4)
# ---- the last figure of the dance: two steps with the fans shut, once round on the balls of his feet, and he sits down into it, one leg long, a roof over his head
from fins import fin
DA = mk(B, F(-26, -82, 10, -62, 6, 14), y=37, x=-54, yaw=24, st=8, pitch=26, sb=8, ra=-120, rr=25, rs=6, sa=-130, ss=30, la=-60, lr=24, ls=-3, hp=2, rk=16, lk=12, rw=14, lw=-6); DB = mk(SEED, F(-14, -6, -20, -30, 6, 10), y=25, x=-14, yaw=88, st=-34, hp=6, rw=30, lw=20)
ROOF = mk(B, F(56, 4, 8, -74, 6, 10), y=14.5, x=6, yaw=-6, st=-16, pitch=10, sb=2, ra=4, rr=28.4, rs=3, sa=10, ss=10, la=122, lr=28, ls=-3, hp=8, hy=8, hr=-6, rk=8, lk=44, lens=.6)
C['fin_fans'] = fin(ends(tk([(0, DA), (6, DB), (10, still(DB, y=-3, sb=5, st=-4)),
    (13, mk(SEED, F(10, -4, -20, -30, 0, 2), y=30, x=-2, yaw=-60, st=-10, pitch=16, sb=6, hy=-30, rw=-40, lw=-60, hw=1, qw=1, hh=-60, hq=26, he=0, qh=-230, qq=26, qe=8, ss=-50, sa=6)),
    (16, mk(SEED, F(-8, 16, -30, -10, -4, 4), y=30, x=2, yaw=-180, st=-8, pitch=14, sb=6, hy=-200, rw=-200, lw=-190, hw=1, qw=1, hh=-175, hq=27, he=4, qh=-345, qq=27, qe=10, ss=-170, sa=6)),
    (18, mk(SEED, F(22, -4, -10, -40, 4, 6), y=27, x=4, yaw=-290, st=-10, pitch=14, sb=6, hy=-352, rw=-330, lw=-320, hw=1, qw=1, hh=-270, hq=27, he=2, qh=-440, qq=27, qe=14, ss=-280, sa=8)),
    (20, mk(ROOF, y=19, yaw=-346, hy=-352, rw=-352, lw=-348, ss=-340, hw=0, qw=0, la=100)), (21.4, mk(ROOF, yaw=-366, hy=-352, rw=-352, lw=-348, ss=-350, hw=0, qw=0)), (23, still(mk(ROOF, yaw=-366, hy=-352, rw=-352, lw=-348, ss=-350), y=-.8, la=4)), (46, still(mk(ROOF, yaw=-366, hy=-352, rw=-352, lw=-348, ss=-350), y=-1.6, sb=2, la=8, hp=5)),
    (58, mk(G, F(38, -20, 0, -20), y=27, x=-3, yaw=-342, hy=-352, ss=-354, rw=-348, lw=-366)), (66, mk(G, yaw=-340, hy=-352, ss=-354, rw=gr-360, lw=gl-360))], 67), None, G),
    (18, 5, 44), (.58, .14, 1.95), ([(1, .11), (9, .24), (13, .10), (16, .10)], [(18, .06), (21, .08)], [(24, 1.0), (46, .5), (58, .2), (66, .25)]))
ALL = dict(r_fans=fit(finish(C), LOOKS['r_fans']))
