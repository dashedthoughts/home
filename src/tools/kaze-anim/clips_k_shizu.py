"""Shizu of the gate, redrawn to the anime bar. She writes: every cut is a brushstroke with a lift of the point at its end, and she turns on her toes so that the sleeves draw circles.
First stance: the brush raised, blade over her head, empty hand held out under a long sleeve. Second: wings, everything one slanting line from the front hand to the point trailing behind her."""
from clips_k_ono import D2R, mk, F, clip, still, key, att, one, loop, finish, tips, bend, add, gait, WALK, GUARD, REST, np
from clips_foes import LOOKS as _L
LOOKS = dict(shizu=dict(_L['shizu'], mane=48.)); ALL = dict(shizu={}); C = ALL['shizu']
C0 = dict(idle=26/15, guard=.175, block=.3, stun=.4, openin=.45, open=1.1, die1=1., die2=46/30, walk=.8355, shift=1.5, fall=60/27, down=28/11, enter=2.45, taunt=2., idle2=28/18, walk2=1.1271, hurt=.52)   # seconds, as the game knows them
Z = mk(GUARD, drawn=1., two=0., saya=0., lopen=1., ropen=0., cam=10., lens=.5, lean=0., bow=0., pitch=0., sb=0., mood=0.)
# ---------------------------------------------------------------- the key drawings
S1 = mk(Z, F(30, -42, 0, -40, 6, 6), y=29, x=-3, yaw=72, st=6, sb=2, lean=8, bow=-4, ra=126, rr=22, rs=0, sa=-9, ss=4, re=46, la=-8, lr=27, ls=0, le=4, hp=3, hy=10, hr=0, rk=26, lk=12)
S2 = mk(Z, F(29, -46, 0, -60, 6, 4), y=25, x=0, yaw=88, st=16, sb=2, lean=24, bow=8, ra=196, rr=28, rs=0, sa=203, ss=6, re=8, la=30, lr=27, ls=0, le=8, hp=0, hy=10, hr=4, rk=30, lk=10)
# tall and narrow on her toes, sleeves gathered: the moment before every turn
TOE = mk(Z, F(3, -4, -44, -44, 5, -5), y=52, x=-2, yaw=80, st=0, lean=-3, bow=-4, ra=96, rr=24, sa=84, ss=0, re=40, la=60, lr=20, le=20, hp=4, hy=10, rk=10, lk=10)
ARC = mk(Z, F(24, -18, 24, -16, 4, 6), y=40, x=-14, yaw=66, st=-22, lean=-24, bow=-26, ra=118, rr=23, rs=0, sa=214, ss=6, re=50, la=18, lr=27, le=10, hp=10, hy=8, rk=12, lk=40, lens=.55)
RCH = mk(Z, F(36, -36, 14, -60, 6, 4), y=42, x=0, yaw=34, st=-2, lean=22, bow=2, ra=70, rr=28.4, sa=84, ss=6, la=-150, lr=24, hp=0, hy=8, lk=8, rk=14, lens=.6, cam=6)
CUT = mk(Z, F(38, -48, 0, -68, 6, -6), y=24, x=-1, yaw=8, st=20, lean=42, bow=16, ra=-8, rr=28.4, sa=-12, ss=12, la=172, lr=27, ls=-4, le=8, hp=0, hy=8, rk=22, lk=4, lens=.65, cam=-4)
END = mk(CUT, y=21.5, x=1, yaw=-14, st=32, lean=36, bow=14, ra=-104, rr=27, rs=8, sa=-171, ss=20, la=158, lr=27, hp=-4, lens=.6, cam=10)
LIFT = mk(END, sa=-194, ra=-114, y=22, bow=11)                                       # the brush leaves the paper
C['cut'] = att([(0, S1), (3, mk(TOE, F(6, -14, -30, -40, 5, -5), y=46, x=-6, ra=100, sa=50, la=20, lr=25)), (5.5, mk(TOE, x=-8, y=51, yaw=100, ra=92, rr=26, sa=130, la=90, lr=24)), (8, ARC), (10, still(ARC, lean=-3, y=-1, sa=5)), (15.4, still(ARC, lean=-6, y=-2.2, sa=9, st=-4, la=6)),
    (17, RCH), (18, mk(CUT, drag=1)), (19, mk(END, y=22, ra=-40, sa=-86, ss=58, la=160, drag=1)), (20.3, END), (26, still(END, y=-.6, bow=2)), (28, LIFT), (33, still(LIFT, y=-.5, bow=2, la=-6)), (38, mk(S1, F(30, -40, 0, -46), x=0, y=30, yaw=50, ra=180, rr=18, sa=-60, la=-60, lr=22)), (41, still(S1, y=1.6, sa=8)), (43, S1)], (18, 7, 19), (.55, .12, .5))
# closed like a fan, arms crossed, back half turned; then open from heel to point
FAN = mk(Z, F(14, -30, 0, -50, 8, 2), y=25, x=-14, yaw=104, st=22, lean=20, bow=24, ra=214, rr=24, rs=0, sa=189, ss=-8, re=10, la=2, lr=17, ls=5, le=40, hp=8, hy=14, rk=34, lk=24)
FO = mk(Z, F(30, -38, 0, -62, 6, -4), y=33, x=0, yaw=30, st=0, lean=26, bow=6, ra=-24, rr=28.4, sa=-34, ss=14, la=-168, lr=24, hp=0, hy=8, rk=16, lk=6, lens=.65, cam=4)
FU = mk(Z, F(26, -33, -8, -76, 6, -6), y=41, x=4, yaw=-30, st=10, lean=8, bow=-24, ra=408, rr=28.2, rs=2, sa=418, ss=0, la=-150, lr=27.5, ls=-4, le=6, hp=-12, hy=8, rk=8, lk=4, lens=.6)
C['cut2'] = att([(0, S1), (3, mk(FAN, y=36, x=-6, yaw=100, ra=150, rr=18, sa=100, la=20)), (6, FAN), (8, still(FAN, y=-1, st=3)), (12.6, still(FAN, y=-2.4, st=6, bow=4, hr=-6)), (14, mk(FO, F(22, -30, 0, -50), y=27, x=-6, yaw=70, ra=250, rr=24, sa=250, ss=10)), (15, mk(FO, ra=336, sa=326, drag=1)), (16, mk(FU, F(28, -34, 0, -70, 6, -6), y=37, x=4, yaw=0, ra=374, sa=378, bow=-12, lean=14, hp=-4, drag=1)), (17.4, FU), (24, still(FU, y=-.8, bow=-2, sa=5)), (25.5, still(FU, sa=26, ra=6, y=.6)), (30, still(FU, sa=28, ra=6, y=-.8)),
    (35, mk(S1, F(26, -38, 0, -40), y=38, x=-1, yaw=50, ra=470, sa=400, la=-60)), (40, mk(S1, ra=486, sa=351))], (15, 7, 19), (.55, .12, .5))
# three strokes of one word: across, round, down
SH = mk(Z, F(15, -7, -44, -30, 27, 0), y=45, x=-9, yaw=104, st=26, lean=-16, bow=-4, ra=-4, rr=12, rs=-6, sa=176, ss=-14, re=36, la=-6, lr=26, ls=0, le=10, hp=2, hy=8, rk=4, lk=14)      # a crane: one foot, the blade gone behind her own shoulder
AC = mk(Z, F(36, -48, 0, -66, 6, -6), y=26, x=-2, yaw=14, st=24, lean=32, bow=10, ra=-2, rr=28.4, sa=2, ss=20, la=174, lr=27, ls=-4, le=8, hp=2, hy=8, rk=24, lk=4, lens=.6, cam=-6)
C['flurry'] = att([(0, S1), (2.6, still(SH, y=-7, x=3, rfy=-14)), (4.6, SH), (7, still(SH, y=-.8, lean=-2)), (11.4, still(SH, y=-1.4, st=6, x=-1.5, lean=-5, rfy=2)), (13, mk(AC, F(30, -36, 8, -50), y=36, x=-4, yaw=54, st=4, ra=20, rr=20, sa=60, ss=40, lean=16)), (14, mk(AC, drag=1)), (15, mk(AC, y=24, x=0, yaw=0, st=32, ra=-30, sa=-30, ss=50, drag=1)), (16.4, mk(AC, y=23.5, x=0, yaw=-6, st=36, ra=-46, rr=27.5, sa=-46, ss=42, la=150)), (20, mk(AC, y=23.5, x=0, yaw=-6, st=36, ra=-48, rr=27.5, sa=-49, ss=40, la=146)), (24, mk(S2, y=27, yaw=50, ra=228, rr=26, sa=216, la=60)), (27, S2)], (14, 6, 8), (.55, .12, .5))
for d in C['flurry']['poses'][21:]: pass
W = dict(world=True)
E2 = mk(S2, rfw=36., lfw=20.)
SP = mk(Z, F(8, -8, -40, -40, 0, 0), y=36, x=0, rfw=170., lfw=150., yaw=196, st=20, lean=8, bow=8, ra=196, rr=22, az=215., el=6., la=0, lr=22, le=20, hp=4, hy=130, rk=10, lk=10)
L2 = mk(TOE, F(8, -14, -30, -40, 5, -5), y=45, x=2, yaw=50, st=-10, ra=100, rr=24, sa=100, la=30, lr=24, lean=0)
C['flurry2'] = att([(0, E2), (3, still(mk(E2, az=186., el=-10.), y=-2, st=6)), (6.5, still(mk(E2, az=196., el=-8.), y=-3, st=9)), (9, mk(SP, yaw=150, hy=60)), (11, mk(SP, yaw=236, hy=250, ra=270, rr=14, az=250.)), (12, mk(SP, F(26, -30, 0, -50, 6, -4), y=32, x=2, yaw=310, st=0, hy=340, rfw=330., lfw=320., ra=330, rr=20, az=300., el=4., lean=18, la=100)),
    (13, mk(AC, yaw=366, st=8, hy=368, rfw=366., lfw=350., ra=358, az=352., el=2., la=176, y=27, drag=1)), (14, mk(AC, yaw=350, st=30, hy=368, rfw=366., lfw=350., ra=350, rs=4, az=392., el=4., la=176, y=25, lens=.4, cam=-14, drag=1)), (15.4, mk(AC, yaw=342, st=40, hy=368, rfw=366., lfw=350., ra=334, rr=26, rs=12, az=436., el=14., la=168, y=24, lens=.4)), (20, mk(AC, yaw=342, st=41, hy=368, rfw=366., lfw=350., ra=332, rr=26, rs=12, az=440., el=18., la=160, y=23.6, lens=.4)),
    (26, mk(L2, yaw=410, hy=370, ra=460, rfw=.35*50+372, lfw=.35*50+344, az=360., el=99.))], (13, 6, 8), (.55, .12, .5), **W)
UP = mk(Z, F(14, -20, -40, -70, 22, 26), y=60, x=-4, yaw=58, st=-20, lean=-10, bow=-28, ra=112, rr=23, sa=206, ss=4, re=46, la=150, lr=24, le=40, hp=12, hy=8, rk=30, lk=30, lens=.55)
KN = mk(Z, F(32, -40, 0, -78, 6, 0), y=24, x=0, yaw=12, st=10, lean=36, bow=26, ra=-34, rr=28, sa=-24, ss=10, la=160, lr=27, ls=-4, hp=4, hy=8, rk=26, lk=12, lens=.6, cam=-4)
C['flurry3'] = att([(0, L2), (3, mk(L2, F(8, -14, 0, -20), y=31, x=-6, lean=16, bow=16, ra=130, sa=150, la=-60)), (4.4, still(mk(L2, F(8, -14, 0, -20), y=30, x=-6, lean=18, bow=18, ra=134, sa=160, la=-70), y=-1)), (7.5, mk(UP, y=57)), (10, UP), (12.4, still(UP, y=-1, bow=-4, sa=8)), (14, mk(UP, F(28, -26, 6, -40, 10, 14), y=46, x=1, lean=14, bow=0, ra=76, rr=28.4, sa=88, la=170)), (15, mk(KN, y=26, ra=-6, sa=-4, drag=1)), (16, mk(KN, drag=1)), (17.5, mk(KN, y=22.5, ra=-46, sa=-25)), (24, mk(KN, y=22, ra=-48, sa=-26, bow=29)), (26, mk(KN, y=22.6, ra=-42, sa=-6, bow=24)), (32, mk(KN, y=22.2, ra=-43, sa=-4, bow=26, la=150)),
    (37, mk(S1, F(30, -38, 0, -44), y=30, yaw=48, ra=60, rr=24, sa=30, la=-40)), (41, S1)], (15, 7, 20), (.55, .12, .5))
# the needle: tall, blade level at her cheek, two fingers laid along it
ND = mk(Z, F(15, -16, -30, 0, 3, 2), y=45, x=-13, yaw=84, st=4, lean=-14, bow=-10, ra=150, rr=19, rs=2, sa=-1, ss=-2, re=44, la=14, lr=23, ls=0, le=24, hp=4, hy=8, rk=12, lk=30, cam=6)
TH = mk(Z, F(38, -50, 0, -70, 5, -6), y=26, x=-3, yaw=2, st=30, lean=44, bow=12, ra=2, rr=28.4, sa=-1, ss=8, la=178, lr=27.5, ls=-4, le=4, hp=-2, hy=8, rk=16, lk=4, lens=.65, cam=-4)
C['rthrust'] = att([(0, S1), (3, mk(ND, F(14, -30, -20, -20), y=42, x=-10, ra=130, sa=10)), (6, ND), (8, still(ND, lean=-3, y=.6)), (15.6, still(ND, lean=-7, x=-2, y=1, rr=-2, bow=-4)), (17, mk(TH, F(32, -30, 14, -60), y=40, x=-3, yaw=44, st=6, lean=24, ra=20, rr=16, sa=-1, la=-140)), (18, mk(TH, drag=1)), (19.4, still(TH, y=-3, x=3, lean=2)), (30, still(TH, y=-3.6, x=3.4, lean=2, bow=2, la=-8)), (32, still(TH, y=-3.4, x=3, sa=18, ra=5, bow=1, la=-10)), (36, still(TH, y=-3, x=2, sa=20, ra=6, la=-16)), (41, mk(S1, F(32, -40, 0, -44), y=30, yaw=50, ra=80, rr=20, sa=30, la=-50)), (45, S1)], (18, 8, 20), (.55, .12, .5))
# second phase. One whole turn on her toes, blade upright, sleeves drawing the circle; it stops dead; then it falls
ST2 = mk(S2, rfw=.35*88+12, lfw=.35*88-16)
def tw(y, **k): return mk(TOE, dict(F(3, -4, -46, -46, 0, 0), y=53, x=0, yaw=y, hy=y-70 if y > 200 else 10, rfw=y*1.-50, lfw=y*1.-70, st=-8, ra=92, rr=25, az=0., el=88., la=176 if y % 360 > 120 else 4, lr=26, le=6, lean=-2, bow=-6), **k)
PB = mk(ARC, F(20, -6, -20, -46, 24, 0), lfy=0, y=50, x=-7, rfw=390., lfw=370., yaw=424, hy=368, st=-24, lean=-16, bow=-30, ra=116, az=180., el=-28., la=20, lens=.55)
def up(d, a=360.): return mk(d, yaw=d['yaw']+a, hy=d['hy']+a, rfw=.35*d['yaw']+12+a, lfw=.35*d['yaw']-16+a)
C['atk_b'] = att([(0, ST2), (3.5, still(ST2, y=-2.5, st=8, bow=4)), (7, mk(tw(130), y=44, ra=140, el=60., az=180.)), (9.5, mk(tw(200), rr=22)), (11.5, tw(290)), (13.5, tw(380, la=40)), (15.5, PB), (17, still(PB, lean=-3, y=-.6)), (21.6, still(PB, lean=-7, y=-1.6, bow=-5, el=-6.)), (23, mk(up(RCH), az=0., el=84.)), (24, mk(up(CUT), az=9., el=-12., drag=1)), (25, mk(up(CUT), y=21.5, x=1, bow=20, ra=-26, az=14., el=-22., la=190, drag=1)), (26.3, mk(up(CUT), y=20.6, x=2, bow=24, lean=45, ra=-32, az=16., el=-21., la=196)), (33, mk(up(CUT), y=20, x=2, bow=26, lean=45, ra=-33, az=16., el=-21., la=190)), (35, mk(up(CUT), y=20.4, x=2, bow=23, lean=44, ra=-28, az=10., el=6., la=186)), (39, mk(up(CUT), y=20, x=2, bow=25, lean=44, ra=-28, az=10., el=7., la=182)),
    (44, mk(up(S2), ra=-160, y=27, az=176., el=-16., la=50)), (47, mk(up(S2), ra=-164)) ], (24, 8, 16), (.5, .1, .3), **W)
# sinks to the floor behind a level blade, sleeve hung before her face; then the whole length of her, off one foot
CR = mk(Z, F(22, -40, 12, -60, 5, 0), y=20, x=-24, yaw=86, st=6, lean=-20, bow=-8, ra=146, rr=20, rs=2, sa=1, ss=-2, re=46, la=10, lr=24, ls=0, le=30, hp=6, hy=8, rk=10, lk=44, cam=6)
FY = mk(Z, F(20, -50, -30, -84, 0, 42), y=44, x=1, yaw=4, st=28, lean=58, bow=6, ra=4, rr=28.4, sa=-3, ss=7, la=176, lr=27.5, ls=-4, le=4, hp=-12, hy=8, rk=12, lk=4, lens=.65, cam=-6)
C['atk_c'] = att([(0, S2), (4, mk(CR, F(28, -34, 0, -50), y=30, x=-10, ra=170, sa=60, lean=-4)), (7, CR), (9.5, still(CR, y=-1, lean=-3)), (19.4, still(CR, y=-1.8, lean=-6, x=-2, rr=-2, hr=6)), (21, mk(FY, F(30, -34, 0, -66, 4, 0), y=33, x=-4, yaw=46, st=8, lean=36, ra=20, rr=15, sa=0, la=-150, drag=1)), (22, mk(FY, drag=1)), (23.4, still(FY, x=3, y=1, lean=4)), (30, still(FY, x=3.4, y=-1.4, lean=5, lfy=-4)), (33, mk(TH, F(37, -48, 0, -70), y=25, x=0, ra=-10, sa=-10, lean=40)), (38, still(mk(TH, F(37, -48, 0, -70), y=24, x=0, ra=-8, sa=10, lean=40), bow=3)), (44, mk(S2, F(30, -46, 0, -56), y=29, x=2, yaw=50, ra=-110, rr=25, sa=-100, ss=48, la=60)), (49, mk(S2, ra=196-360, sa=203-360))], (22, 8, 20), (.65, .16, .85))
VEL = 110.
for k in list(C): C[k]['vel'] = VEL
# ---------------------------------------------------------------- standing, walking
def f(d, p, w): q = w(1); d['y'] -= .5-.5*q; d['bow'] -= 1.6*w(1, .5); d['ra'] += 1.6*w(1, 1.); d['sa'] += 2.4*w(1, 1.5); d['la'] += 3.4*w(1, .8); d['ls'] += 1.*w(1, 2.); d['hp'] += 1.2*w(1, 1.2); d['x'] += .5*w(1, .2)
C['idle'] = loop(S1, 26, C0['idle'], f)
def f(d, p, w): q = w(1); d['y'] -= .9-.9*q; d['bow'] -= 3*w(1, .5); d['st'] += 2*w(1, .3); d['ra'] -= 2.4*w(1, 1.); d['sa'] -= 3.4*w(1, 1.6); d['la'] += 5*w(1, .8); d['hp'] += 2*w(1, 1.1); d['hr'] += 2.4*w(1, 1.7); d['x'] += .9*w(1, .2)
C['idle2'] = loop(S2, 28, C0['idle2'], f)
ARM = ('rr', 'rs', 'ss', 're', 'le', 'two', 'drawn', 'saya', 'lopen', 'ropen', 'lr', 'ls', 'hp', 'hy', 'lens')
def tread(S, dur, yaw, lean, bow, roll, rise, step=100, **g):
    """on the balls of her feet: nothing above the hips knows that she is walking, only the sleeves do"""
    from gaits import stroll
    up = {k: S[k] for k in ARM}
    def fn(p, d):
        c, s_ = np.cos(2*np.pi*p), np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.12)); b = bend(dict(yaw=yaw-7*c, st=S['st']+6*c, pitch=0., roll=roll*s_, sb=S['sb'], sr=0., lean=lean+1.5*c2, bow=bow+1.5*c2))
        return dict(up, **b, x=0., cam=10., hr=2*s_, ra=S['ra']+rise*c2, sa=S['sa']+2*rise*np.cos(4*np.pi*(p-.25)), la=S['la']+5*np.cos(2*np.pi*(p-.15)))
    P, c = stroll(LOOKS['shizu']['B'], fn, S=step, T=dur, **g); return clip(P, vel=60., **c)
C['walk'] = tread(S1, C0['walk'], 58, 16, 2, 1.4, 1.4, step=106, y=-4.4, lift=.7, heel=1, hips=((0., 51.2), (.12, 50.8), (.30, 51.8), (.42, 51.8)))
C['walk2'] = tread(S2, C0['walk2'], 72, 28, 10, 1., 1.8, step=112, y=-7.6, lift=.6, heel=1, hips=((0., 51.2), (.12, 50.8), (.30, 51.6), (.42, 51.6)))
# ---------------------------------------------------------------- struck
# spun half round by it, hair and sleeves after her; she lets the turn carry her home
HT = mk(Z, F(22, -24, 26, -10, 9, 0), y=38, x=-14, yaw=20, st=-26, lean=-20, bow=-24, ra=30, rr=26, rs=6, sa=70, ss=10, la=40, lr=27, le=4, hp=-22, hy=30, hr=14, rk=10, lk=26, mood=1.)
T8 = mk(Z, F(8, -14, -30, -36, 5, -5), y=39, x=-14, yaw=130, st=20, lean=6, bow=10, ra=196, rr=23, sa=170, ss=10, la=-20, lr=24, hp=8, hy=70, hr=-6)
C['stun'] = one([(0, HT), (2, mk(HT, x=-18, lean=-30, bow=-28, la=58, hr=20)), (5, mk(HT, x=-19, lean=-32, bow=-29, la=66, hr=18, y=37)), (8, T8), (10.5, mk(T8, yaw=100, y=35, ra=160, sa=60, hy=24)), (13, still(S1, y=-3, sa=-8, bow=5)), (15, S1)], 16, C0['stun'])
KD = mk(Z, F(26, -40, 0, -78, 5, 0), y=28, x=-12, yaw=70, st=-16, lean=2, bow=26, ra=-128, rr=26, rs=6, sa=-168, ss=10, la=-70, lr=14, ls=6, le=30, hp=26, hy=14, hr=12, rk=26, lk=20, mood=1.)      # folded round the wound, the hand over it, the blade out of the way behind her
C['hurt'] = one([(0, mk(HT, yaw=60, st=10)), (1.6, mk(HT, yaw=66, st=14, x=-18, y=34, lean=-14)), (4, KD), (6, still(KD, y=-1.4, bow=5, hp=6)), (10, still(KD, y=-1.8, bow=6, hp=7, hr=-8)), (12, still(KD, hp=-28, hr=-14, bow=-10, y=2)), (14, still(mk(S1, F(30, -40, 0, -46)), y=-3, bow=8, sa=-20, la=-20)), (17, S1)], 18, C0['hurt'])
# the gate is shut: the blade stands upright at arm's length and the long sleeve hangs beside it like a curtain
GD = mk(Z, F(26, -40, 0, -50, 6, 4), y=27, x=-7, yaw=66, st=4, lean=-14, bow=2, ra=2, rr=25, rs=0, sa=100, ss=4, re=40, la=-10, lr=25, le=20, hp=6, hy=10, hr=0, rk=24, lk=16)
C['guard'] = one([(0, S1), (2, mk(GD, ra=60, rr=22, sa=50, y=28)), (3.6, still(GD, y=-2, sa=-8, bow=4)), (6, GD)], 7, C0['guard'])
C['block'] = one([(0, still(GD, x=-6, lean=-10, rr=-6, sa=16, hp=-4)), (1.4, still(GD, x=-11, y=-2, lean=-20, bow=-6, ra=4, rr=-9, sa=30, hr=10, hp=-6, la=8)), (5, still(GD, x=-10.4, y=-2.4, lean=-18, bow=-5, ra=3, rr=-8, sa=27, hr=7, hp=-5, la=4)), (8, still(GD, x=1, y=-1, bow=4, sa=-6)), (10, GD)], 11, C0['block'])
# opened: one knee, the point in the earth, hair over her face
OP = mk(Z, F(20, -44, 0, -84, 5, 0), y=24.5, x=-10, yaw=46, st=8, sb=4, lean=24, bow=38, ra=-14, rr=25, rs=0, sa=-68, ss=6, la=-86, lr=27, le=4, hp=54, hy=18, hr=10, rk=30, lk=20)
C['openin'] = one([(0, mk(HT, ra=80, sa=130)), (2.4, mk(HT, ra=110, sa=170, x=-20, y=36, lean=-34, bow=-32, la=80, hr=22)), (6, mk(HT, ra=114, sa=176, x=-21, y=35, lean=-36, bow=-33, la=88, hr=20)), (10, still(OP, y=5, x=-4, lean=-18, bow=-14, hp=-28, ra=30, sa=30)), (12.4, still(OP, y=-1.6, bow=7, hp=10)), (15, OP)], 16, C0['openin'])
def f(d, p, w): q = w(1); d['bow'] -= 4.5*q; d['y'] += 1.*q; d['hp'] -= 5*w(1, .7); d['ra'] -= 1.6*q; d['la'] += 3*w(1, .9); d['hr'] += 3*w(1, 1.3); d['x'] += .7*w(1, .3)
C['open'] = loop(OP, 22, C0['open'], f)
# ---------------------------------------------------------------- scenes
# she is sweeping sleeves and silence, her back to the road; she knows the step before she sees it; the turn, the draw, the brush raised
BK = mk(Z, F(3, -4, 0, 0, 5, -5), y=48.4, x=-10, rfw=196., lfw=176., yaw=200, st=0, lean=2, bow=8, drawn=0., saya=1., ra=-88, rr=25, rs=2, re=6, la=-84, lr=24, le=6, sa=188, ropen=1., lopen=0., hp=26, hy=196, hr=0, rk=8, lk=8)
ID = mk(Z, F(26, -38, 0, -60, 5, 2), y=26, x=-8, rfw=374., lfw=350., yaw=424, st=-22, lean=22, bow=26, drawn=0., saya=1., ra=-62, rr=15.5, rs=-9, re=26, le=30, sa=188, lopen=0., hp=8, hy=370, rk=24, lk=22)
DR = mk(up(AC), ra=4, sa=10, ss=24, y=27, x=-2, saya=.5, la=200)
E1 = up(S1)
for d in (ID, BK): d.pop('ss', None)
ent = [(0, BK), (8, mk(BK, bow=10, hp=29)), (13, mk(BK, bow=5, hp=8, hr=4)), (15, mk(BK, hy=112, hp=2, hr=-8, bow=3)), (20, mk(BK, hy=108, hp=1, hr=-10, bow=3)), (23, mk(BK, F(4, -3, -40, -40, 0, 0), y=53, rfw=270., lfw=250., yaw=290, hy=300, hr=0, hp=4, bow=-4, ra=-50, rr=26, la=-60, saya=.6)), (26, mk(BK, F(8, -8, -30, -30, 4, -4), y=50, rfw=370., lfw=340., yaw=400, hy=368, hp=2, bow=0, ra=-40, rr=22)), (29, ID), (33.4, still(ID, y=-1.6, bow=3, st=-3)), (33.5, mk(still(ID, y=-1.6, bow=3, st=-3), drawn=1.)),
    (35, mk(DR, drag=1)), (36, mk(DR, y=25, yaw=360, sa=16, ss=34, saya=0.)), (41, mk(DR, y=24.4, yaw=359, sa=18, ss=36, saya=0.)), (45, mk(E1, F(30, -40, 0, -46), y=33, yaw=420, ra=128, sa=40, la=2)), (48, still(E1, y=-1.4, sa=-6, bow=3)), (50, E1)]
C['enter'] = one([(t, {q: v for q, v in d.items() if q not in ('az', 'el')}) for t, d in ent], 51, C0['enter'])
# writes one word in the air, holding her own sleeve out of the ink
WR = mk(Z, F(12, -14, 0, 0, 6, 2), y=47, x=-4, yaw=72, st=4, lean=0, bow=4, ra=14, rr=26, rs=0, sa=24, ss=10, re=34, la=-24, lr=19, ls=9, le=30, lopen=0., hp=2, hy=10, hr=-4, rk=12, lk=14)
C['taunt'] = one([(0, S1), (4, mk(WR, y=44, ra=60, sa=70, la=-50)), (7, mk(WR, ra=2, sa=50, rr=24)), (10, mk(WR, ra=2, sa=49, rr=24)), (12, mk(WR, ra=-3, sa=30, ss=34)), (13.5, mk(WR, ra=-3, sa=30, ss=-20, rr=27)), (16, mk(WR, ra=-3, sa=31, ss=-22, rr=27)), (18, mk(WR, ra=4, rr=23, sa=60, ss=0, y=48)), (20, mk(WR, ra=-14, sa=-16, ss=4, y=44, bow=9, rr=27)), (21.4, mk(WR, ra=-10, sa=14, ss=2, y=44.4, bow=8, rr=27)), (28, mk(WR, ra=-9, sa=15, ss=2, y=44, bow=8, rr=27, hr=-9)),
    (32, mk(WR, F(18, -18, 0, -10), y=42, ra=70, sa=90, la=-40, lopen=1.)), (36, still(S1, y=1.4, sa=10, la=10)), (39, S1)], 40, C0['taunt'])
# half beaten: whirled off her feet, two turns away on her toes, down behind her own sleeves; then the wings open
SK = mk(Z, F(16, -34, 0, -70, 6, 0), y=24, x=-4, rfw=.35*88+12+720, lfw=.35*88-16+720, yaw=88+720, st=10, lean=16, bow=40, ra=206, rr=26, rs=0, az=170., el=-12., la=-40, lr=18, ls=4, le=30, hp=50, hy=730, hr=8, rk=34, lk=30)
def wh(y, h=50, **k): return mk(Z, dict(F(5, -6, -44, -44, 0, 0), y=h, x=-4, rfw=y-50, lfw=y-70, yaw=y, hy=y-40, st=-10, lean=-3, bow=-6, ra=170, rr=25, az=y+170., el=4., la=14, lr=26, le=6), **k)
S2F = mk(S2, yaw=88+720, hy=730, rfw=.35*88+12+720, lfw=.35*88-16+720)
C['shift'] = one([(0, mk(HT, rfw=20., lfw=-10., az=0., el=70.)), (2.4, mk(HT, rfw=20., lfw=-10., x=-19, lean=-30, bow=-28, la=60, hr=20, az=0., el=80.)), (5, wh(120, 44, az=110., el=30.)), (8, wh(290, az=280.)), (11, wh(470, 53, az=470.)), (14, wh(640, 45, az=640.)), (17, wh(770, 35, az=760., el=0., bow=16)), (19.4, mk(SK, az=530+360.)), (21, still(mk(SK, az=530+360.), y=-1.4, bow=3)), (30, still(mk(SK, az=530+360.), y=-1.8, bow=4)), (32, still(mk(SK, az=530+360.), hp=-48, hr=-14, bow=-12)), (35, still(mk(SK, az=530+360.), hp=-48, hr=-15, bow=-13)),
    (38, mk(S2F, y=27, az=900+10., el=-8., la=44)), (40, still(mk(S2F, az=900., el=-23.), y=-1.2)), (44, S2F if 0 else mk(S2F, az=900., el=-23.))], 45, C0['shift'], world=True)
# beaten: the point goes down first, then she does, sleeves spread round her on the stones, and she bows
SZ = mk(Z, F(-14, -10, -84, -84, 1, 1), y=14.4, x=-4, yaw=36, st=0, sb=2, lean=8, bow=16, ra=-56, rr=26, rs=4, sa=-21, ss=14, re=8, la=-52, lr=25, ls=-2, le=6, hp=30, hy=20, hr=4, rk=10, lk=10)
C['fall'] = one([(0, mk(HT, lean=-14)), (3, mk(HT, x=-19, lean=-32, bow=-30, la=60, hr=18)), (7, mk(HT, x=-19.6, lean=-33, bow=-31, la=66, hr=14, y=37)), (12, mk(T8, F(6, -14, 0, -20), y=42, lean=6, bow=10, ra=-120, sa=-110, hp=20)), (18, mk(OP, F(14, -20, 0, -40), y=33, x=-8, bow=20, hp=26, mood=.6)), (24, still(mk(OP, F(14, -20, 0, -40), y=32, x=-8, bow=22, hp=30, mood=.3), hr=-6)), (29, mk(SZ, y=17, lean=2, bow=8, hp=20)), (31, still(SZ, y=-1.4, bow=4)), (36, mk(SZ, bow=2, lean=2, hp=-6, hr=-6)), (43, mk(SZ, bow=1, lean=2, hp=-7, hr=-7)), (53, SZ), (59, SZ)], 60, C0['fall'])
def f(d, p, w): q = w(1); d['bow'] -= 2.*q; d['y'] += .3*q; d['hp'] -= 2.2*w(1, .8); d['la'] += 1.2*w(1, 1.); d['ra'] += 1.*w(1, 1.)
C['down'] = loop(SZ, 28, C0['down'], f)
# one turn, slower and slower, and she lies down in it
LY = mk(Z, F(34, 16, 50, 60, 3, -1), y=9, x=-13., yaw=82, st=6, pitch=0, lean=-84, sb=2, ra=150, rr=19, rs=12, sa=172, ss=52, la=110, lr=26, ls=-6, hp=-6, hy=20, hr=8, rk=10, lk=24, mood=.4)
C['die1'] = one([(0, HT), (2.6, mk(HT, x=-19, lean=-32, bow=-32, la=66, hr=20)), (7, mk(HT, x=-20, lean=-36, bow=-35, la=78, hr=16, y=37)), (12, mk(HT, F(16, -14, 10, -20, 10, 0), x=-23, y=30, yaw=40, lean=-54, bow=-30, ra=70, sa=110, la=92, hp=-44)), (16, mk(LY, F(29, 9, 40, 40, 14, 4), y=13, x=-17, lean=-78, yaw=74, ra=120, sa=150, hp=-14)), (17.4, LY), (19.6, still(LY, y=1.6, lean=3, rfy=5, la=10)), (21.6, LY), (24.4, still(LY, la=3)), (28, still(LY, la=84, lr=-2, ls=6)), (29.4, still(LY, la=79, lr=-2, ls=6)), (33, still(LY, la=86, lr=-2, ls=6, hr=8))], 34, C0['die1'], hop=0.)
# sits down over her sword, holds, and folds onto her sleeves
FO2 = mk(SZ, pitch=20, lean=0, sb=66, bow=0, y=14, ra=-20, rr=26, sa=-15, la=-8, lr=25, hp=86, hr=14, mood=.4)
C['die2'] = one([(0, mk(HT, lean=-14)), (3, mk(HT, x=-18, lean=-28, bow=-26, hr=18)), (7, KD), (10, mk(OP, mood=1.)), (12, still(mk(OP, mood=1.), y=-1, bow=5)), (22, still(mk(OP, mood=1.), y=-1.4, bow=6, hr=-12)), (26, still(mk(OP, mood=.6), hp=-60, bow=-16, hr=-16)), (31, still(mk(OP, mood=.4), hp=-62, bow=-15, hr=-18)), (36, mk(FO2, F(-4, -16, -60, -84, 1, 1), y=22, pitch=12, sb=34, hp=50)), (39, FO2), (41, still(FO2, y=.4, sb=-6)), (45, FO2)], 46, C0['die2'], hop=0.)
for k in ('die1', 'die2', 'fall'): C[k]['hold'] = True
finish(C)
if __name__ == '__main__': tips(C, LOOKS['shizu']['blade']+3.6, LOOKS['shizu']['B'])
