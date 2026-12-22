"""The spearman: drilled until there is no man left in it. Left foot leading, everything on one ruled line from the back heel to the iron."""
from foekit import *
from clips_foes import LOOKS as L_
LOOK = L_['spear']; w = 'spear'
f = lambda *a, **k: fit(mk(*a, **k), w)
lg = lambda front, *a, back='r', **k: LG(mk(*a, **k), w, front, back)
# two=1 with a minus grip: the left hand leads on the shaft, the right one drives at the hip
G = lg(29, full(F(-30, 30, -34, 0, 0, 0, 24, 10), y=34, x=-2, yaw=62, st=8, pitch=20, sb=6, hp=0, hy=12, two=1., saya=0., ra=-92, rr=19, rs=4, re=20, le=16, grip=-25., sa=1, ss=-4, slide=6., rk=20, lk=24))
COIL = f(G, F(-20, 34, 0, 0), y=29, x=-14, yaw=82, st=14, pitch=2, sb=4, ra=172, rr=17, rs=2, re=46, sa=-6, ss=2, grip=-34., slide=2., le=8, hp=4, hy=8, rk=46, lk=16)
DRIVE = lg(30, G, F(-36, 40, -62, 0), y=28, x=11, yaw=26, st=-10, pitch=36, sb=10, ra=-10, rr=25, rs=0, sa=-6, ss=26, grip=-10., slide=-14., hp=0, hy=8, lens=.6)
CROUCH_ = f(G, F(-24, 30, -40, 0), y=23, x=-13, yaw=86, st=20, pitch=34, sb=20, ra=-172, rr=22, rs=0, re=14, sa=2, ss=0, grip=-32., slide=4., hp=-2, hy=8, rk=40, lk=36)
FLY = mk(G, FT(2, 34, -38, 16, -60, 14, 14), y=42, x=2, yaw=20, st=6, pitch=30, sb=4, two=0., lopen=1., ra=-10, rr=22, rs=0, sa=-6, ss=26, slide=-16., la=170, lr=26, hp=-4, hy=8, rk=14, lk=10, lens=.6)
SPIT = lg(32, G, F(42, -32, 0, -68), back='l', y=24, x=14, yaw=-10, st=34, pitch=38, sb=8, two=0., lopen=1., ra=-4, rr=28.4, rs=0, sa=-8, ss=30, slide=-18., la=166, lr=28, ls=-6, hp=0, hy=8, lens=.6, rk=20, lk=6)
OVER = f(G, F(-16, 8, 0, 20, 0, 24, 24, 10), y=45, x=-11, yaw=70, st=8, pitch=-14, sb=-16, ra=118, rr=24, rs=0, re=50, le=50, sa=-18, ss=0, grip=-26., slide=0., hp=8, hy=8, rk=20, lk=30)
DOWN = lg(28, G, F(-34, 38, -62, 0), y=30, x=9, yaw=34, st=-6, pitch=42, sb=14, ra=2, rr=26, rs=0, sa=-26, ss=14, grip=-13., slide=-12., hp=8, hy=8, re=30, le=30, lens=.6)
NAILED = lg(30, DOWN, y=25, x=12, pitch=48, sb=20, ra=-24, rr=26, sa=-27, hp=14)
GUARDP = lg(25, G, F(-30, 24, -34, 0), y=31, x=-9, yaw=58, st=4, pitch=4, sb=6, ra=-30, rr=26, rs=0, sa=74, ss=0, grip=-20., slide=-4., hp=4, hy=10, le=10, re=10)
KNOCK = f(G, F(-27, 22, -10, 32, 0, 3), y=43, x=-14, yaw=44, st=-24, pitch=-26, sb=-30, two=0., lopen=1., ra=-150, rr=26, sa=34, slide=-6., la=44, lr=27, hp=-22, hr=-10, hy=14)
FOLD = lg(28, G, F(-30, 22, -40, 0), y=31, x=-12, yaw=80, st=10, pitch=36, sb=44, sr=-8, two=.0, lopen=1., ra=-50, rr=24, sa=-14, slide=-4., la=-46, lr=16, ls=4, hp=54, hy=-8)
HANG = mk(G, F(-20, 16, 0, 0, 0, 0, 40, 30), y=33, x=-14, yaw=40, st=0, pitch=34, sb=34, two=1., grip=-13., ra=16, rr=27, rs=0, sa=88, ss=0, slide=-20., hp=44, hy=14, rk=60, lk=50, re=6, le=6, lens=.25)
ATT = f(G, F(-1, 1, 0, 0, 0, 0, 22, 22), y=51, x=-3, yaw=40, st=0, pitch=-2, sb=-4, two=0., lopen=0., ra=-10, rr=21, rs=2, re=10, sa=90, ss=0, slide=-20., la=-88, lr=27, ls=-1, le=6, hp=-4, hy=10, grip=-25., lens=.25)
KEYS = dict(guard=(G, 0), coil=(COIL, 0), drive=(DRIVE, 200), crouch=(CROUCH_, 0), fly=(FLY, 260), spit=(SPIT, 120), over=(OVER, 0), down=(DOWN, 160), nailed=(NAILED, 0), guardp=(GUARDP, 0), knock=(KNOCK, 0), fold=(FOLD, 0), hang=(HANG, 0), att=(ATT, 0))
C = {}
HP = dict(hp=.6, hy=.5); A = (.55, .12, .5); Z1 = dict(two=0., lopen=1.)
C['idle'] = breath(G, 26, .6, 1.73, lambda p, a, b, d: dict(sa=G['sa']+.5*b, ra=G['ra']+.8*b))
C['walk'] = stride(G, w, flex=21, hipadd=6, amp=dict(hip=1.3, knee=.8, ank=.8), up=lambda p, c, s, c2, G: dict(yaw=62-3*c, st=8+3*c, pitch=20, sb=6, sa=1+.8*c2, hy=12))
C['charge'] = stride(G, w, 20, RUN, 175, 175, stance=.34, lift=2.2, hipadd=-6, flex=8, amp=dict(hip=1.36, knee=1.05), up=lambda p, c, s, c2, G: dict(yaw=54-5*c, pitch=40+c2, sb=8+c2, st=2+5*c, hp=-6, hy=10, sa=-3+1.4*c2, ra=-118+3*c2, rr=21, la=0))
# ---- by the numbers: draw it back to the ear, sink, wait for the order; one ruled line
C['thrust'] = blow3([(0, G), (3.5, mk(G, y=31, x=-5, ra=-120, sa=-3)), (8, mk(COIL, ra=-188)), (12, still(mk(COIL, ra=-188), y=.5)), (15.6, still(mk(COIL, ra=-188), y=-2, x=-2, st=4, rr=2)), (17, mk(DRIVE, F(-36, 38, -54, 0, 0, 5), x=0, y=30, yaw=52, st=6, pitch=24, ra=-40, rr=13, ss=12, slide=-4., grip=-22.)), (18, DRIVE), (19.2, still(DRIVE, x=1.6, y=-1.6, pitch=2, rr=2)), (24, still(DRIVE, x=1.6, y=-2, pitch=2, rr=2)), (30, still(DRIVE, x=1.6, y=-1.8, pitch=2, rr=2)),
    (33.4, mk(G, F(-34, 34, -44, 0), x=2, y=32, ra=-96, sa=3)), (38, mk(G, y=33.2)), (41, G)], (18, 5, 19), A, HP)
# ---- the lunge: down among the grass like a cat, then through the air
C['lunge'] = blow3([(0, G), (5, mk(CROUCH_, ra=-168)), (9, still(mk(CROUCH_, ra=-168), y=.6)), (16.4, still(mk(CROUCH_, ra=-168), y=-1.6, x=-2, st=4, sb=3)), (18, mk(CROUCH_, F(-20, 30, -60, -10), x=-4, y=30, ra=-120, rr=16, pitch=34, sb=8, yaw=60)), (19, FLY), (20, SPIT), (21.4, still(SPIT, x=1.6, y=-1.4, pitch=2)), (28, still(SPIT, x=1.6, y=-2, pitch=2)), (33, still(SPIT, x=1.6, y=-1.6, pitch=2, la=-3)),
    (36.6, mk(G, F(22, -14, 0, -30), y=39, x=5, yaw=30, two=.4, ra=-60, rr=16)), (41, mk(G, F(-18, 20, -20, 0), y=37, x=0)), (45, G)], (20, 6, 20), A, HP)
# ---- over the helmet: a leg comes up, the point looks down at you, and he nails it to the road
C['atk_b'] = blow3([(0, G), (3, mk(G, y=31, x=-3, ra=-100, sa=-4)), (8.4, mk(OVER, ra=118-360)), (12, still(mk(OVER, ra=118-360), y=.6, rfx=0)), (15.6, still(mk(OVER, ra=118-360), y=-1.4, x=-1.6, sb=-4, lfy=3, sa=-2)), (17, mk(DOWN, F(-26, 36, -40, 10, 0, 8), y=40, x=2, pitch=18, sb=2, ra=-300, rr=26, sa=-20, grip=-20.)), (18, mk(DOWN, ra=-358)), (19.6, mk(NAILED, ra=-384)), (25, still(mk(NAILED, ra=-384), y=-.6)), (29, still(mk(NAILED, ra=-384), y=-.4)), (31.4, mk(NAILED, y=28, x=8, ra=-380, pitch=38, sb=12)), (35, mk(G, F(-34, 34, -44, 0), x=2, y=33, ra=-450, sa=-4)), (39, mk(G, ra=-452)), (41, mk(G, ra=-452))], (18, 5, 19), (.55, .12, .52), HP)
C['guard'] = seq([(0, G), (2.6, mk(GUARDP, y=31.6, sa=68)), (6, GUARDP)], 7, .175)
B0 = f(GUARDP, F(-30, 20, -10, 16), y=33, x=-15, pitch=-14, sb=-10, sa=94, ra=-28, rr=22, hp=-2)
C['block'] = seq([(0, B0), (3, still(B0, x=-2, pitch=-2, sa=4)), (6.5, mk(GUARDP, x=-9, y=32)), (10, GUARDP)], 11, .3)
C['stun'] = seq([(0, mk(KNOCK, x=-10, pitch=-19)), (2, KNOCK), (6.5, still(KNOCK, sb=-3, y=-1, la=10)), (10.6, mk(G, F(-32, 20, -30, 0), y=31, x=-9, pitch=34, sb=24, hp=18, ra=-110, sa=6)), (15, G)], 16, .4, dict(hp=.6))
C['stun2'] = seq([(0, mk(FOLD, x=-9, y=33, pitch=30, sb=36)), (2, FOLD), (6.5, still(FOLD, y=-1.4, sb=3)), (10.6, mk(G, F(-32, 20, -30, 0), y=37, x=-8, pitch=8, sb=4, hp=-8, sa=12)), (13, mk(G, y=33, x=-3)), (15, G)], 16, .4, dict(hp=.6))
def hang(P, a, b): return hold_at(P, w, a, b, 13, 63.4, centre=43.)
C['openin'] = seq([(0, mk(KNOCK, x=-10, pitch=-19)), (2.5, still(KNOCK, x=-3, sb=-5)), (6, still(KNOCK, x=-3, sb=-6, la=16, y=-1)), (10.4, mk(HANG, x=-10, y=36, sb=20, sa=78, two=.7, ra=30)), (13, mk(HANG, y=31)), (15, HANG)], 16, .45, dict(hp=.8))
C['open'] = breath(HANG, 22, 2., 1.1, lambda p, a, b, d: dict(sa=88., hr=4*np.sin(2*np.pi*p), rk=60+8*np.sin(4*np.pi*p), lk=50-8*np.sin(4*np.pi*p))); hang(C['open']['poses'], 0, 21)
_o = C['open']['poses'][0]; rest(C['openin'], _o)
for i_ in (12, 13, 14):
    u_ = (i_-11)/4.; _p = C['openin']['poses'][i_]; [_p.update({q: _p[q]*(1-u_)+_o[q]*u_}) for q in ('ra', 'rr', 'slide', 'sa')]
SHY = f(G, F(-28, 14, -10, 24, 0, 3), y=42, x=-14, yaw=66, st=-6, pitch=-16, sb=-10, ra=-26, rr=24, sa=80, slide=-4., grip=-20., hp=6, hy=-18)
C['fear'] = seq([(0, G), (2.4, mk(G, F(-28, 24, -20, 10, 3, 3), y=39, x=-7, pitch=0, sa=22)), (4.6, SHY), (8, mk(SHY, F(-28, 14, -10, 0), y=37, sb=8, hp=20, sa=72)), (13, still(mk(SHY, F(-28, 14, -10, 0), y=37, sb=8, hp=20, sa=72), y=-.8, hy=16, hp=-8)), (17.4, mk(G, F(-30, 22, -30, 0), y=33, x=-6, sa=8, pitch=26)), (20, mk(G, y=33, sa=-4)), (25, G)], 26, .95, HP)
# ---- the drill: heels together, the butt goes down like a stamp, eyes front; and on guard again
C['idle2'] = seq([(0, G), (4, mk(G, F(-14, 20, -20, 0), y=44, x=-2, pitch=4, sa=44, ra=-60, slide=-8., two=.3)), (7.6, mk(ATT, ra=8, rr=20, y=51, sa=88)), (9.6, mk(ATT, ra=9, rr=20, y=51.3)), (11, mk(ATT, y=50.2, sb=0, hp=2), 'in'), (12.6, ATT), (18, ATT), (23, mk(ATT, hp=-8, sb=-6, y=51.4)), (25.4, mk(ATT, F(-3, 8, 0, 0, 0, 4), y=49, ra=6, sa=80, slide=-14.)), (28, mk(G, F(-20, 26, -20, 0), y=40, sa=20, ra=-70, two=.7)), (30, mk(G, y=32, sa=-3)), (32, mk(G, y=32.6, sa=-1)), (35, G)], 36, 2.6, dict(hp=.6))
hold_at(C['idle2']['poses'], w, 11, 22, 10.5, 63.4, centre=43.)
for i_ in (10, 23): _p = C['idle2']['poses']; _p[i_].update({q: .5*(_p[i_-1][q]+_p[i_+1][q]) for q in ('ra', 'rr', 'rs', 'slide')})
# ---- going down
C['die1'] = thrown_arch(w, G, 34, 1., X=(-14, -27, -33, -41, -47), Y=(46, 46, 10), wp=(4, 17, 46, 180, -14.), hatk=dict(rel=4, T=17, x1=6, a1=-360, g=360.), legs=(16, 26), arms=(50, 90))
def die5():
    """off his feet like something thrown away: shoulders first, heels over his head, and he comes out of it face down with the road still going by"""
    a = dict(LIMP); T_ = lambda x, r, l, rp, lp, ry_, ly, **q: mk(G, a, FT(x, r, l, rp, lp, ry_, ly), mk(dict(x=x, yaw=22, st=0, sr=0, hr=0, roll=0, rk=12, lk=12, rs=6, ls=-4), **q))
    e = mk(FACE(G, -50, r=(-60, 1, -86), l=(-50, 1, -80), lk=90, ra=184, la=-4), pitch=85-360, hp=84-360)
    k = [(0, mk(KNOCK, a, x=-9, y=41, pitch=10, sb=42, hp=36, ra=-10, la=6)), (2.5, T_(-19, 42, 22, 28, -30, 8, 2, y=43, pitch=-26, sb=34, hp=16, ra=20, rr=28, la=34, lr=28)), (5.5, T_(-31, 47, 45, 34, 20, 34, 24, y=36, pitch=-66, sb=20, hp=-30, ra=36, rr=28.4, la=54, lr=28)), (8, T_(-37, 46, 45, 50, 34, 40, 28, y=31, pitch=-84, sb=12, hp=-56, ra=60, rr=28.4, la=76, lr=28)),
         (10.6, T_(-42, 30, 42, 80, 60, 62, 46, y=20, pitch=-126, sb=30, hp=-80, ra=100, rr=28, la=70, lr=28), 'in'), (13, T_(-46, 2, 26, 110, 90, 78, 64, y=30, pitch=-168, sb=24, hp=-130, ra=170, rr=27, la=20, lr=27), 'out'), (15.4, T_(-50, -30, 0, 160, 130, 58, 76, y=39, pitch=-204, sb=14, hp=-176, ra=192, rr=27, la=2, lr=27)), (18, T_(-54, -44, -34, 220, 190, 26, 46, y=32, pitch=-240, sb=2, hp=-226, ra=190, rr=26, la=6, lr=26)),
         (20.4, mk(e, FT(-54, -58, -48, -80+360, -70+360, 6, 14), x=-54, y=11, pitch=-266, sb=2, ra=186, la=8), 'in'), (22, mk(e, FT(-52, -60, -50, -86+360, -80+360, 2, 1), x=-52, y=11.6, pitch=-271, ra=185, la=0)), (24.4, mk(e, rfp=274, lfp=280)), (37, mk(e, rfp=274, lfp=280))]
    P = K(k, 38, dict(hp=.5))
    for d in P: d['rfp'] = (d['rfp']+180) % 360-180; d['lfp'] = (d['lfp']+180) % 360-180
    c = clip(P, dur=38/31); let_go(c, w, 3, 18, 34, 180., -14.); c['hold'] = True; hat_off(c, w, 9, 14, -10, -360, z1=8., g=360.); return c
C['die5'] = die5()
def die3():
    """the butt bites in the road and he does not let go: the blow takes the rest of him, and he streams from his own shaft like a banner; then he slips off, and it is the shaft that falls last"""
    BX = 0.; A_ = lambda i: float(np.interp(i, [0, 3, 6, 9, 14, 16], [80, 92, 100, 97, 99, 97]))
    H = lambda x, r, l, rp, lp, ry_, ly, **q: mk(G, LIMP, FT(x, r, l, rp, lp, ry_, ly), mk(dict(two=0., lopen=1., x=x, yaw=24, st=0, sr=0, hr=0, rk=12, lk=12, ls=-3, lens=.2), **q)); e = FACE(G, -56, r=(-60, 1, -86), l=(-50, 1, -84), lk=90, ra=4, rr=26, la=-14, lr=24)
    k = [(0, mk(KNOCK, x=-9, y=42, pitch=8, sb=30, hp=26, la=14, ra=6)), (2.5, H(-20, 16, 4, -20, -60, 6, 8, y=47, pitch=24, sb=24, hp=10, la=16, lr=28, ra=0)), (6, H(-40, -42, -24, -70, -90, 38, 58, y=60, pitch=72, sb=2, hp=20, la=10, lr=28, ra=8)), (9, H(-43, -46, -38, -76, -96, 46, 66, y=62, pitch=80, sb=-4, hp=26, la=12, lr=28, ra=8)), (14, H(-44, -48, -42, -80, -98, 42, 62, y=60, pitch=82, sb=-6, hp=30, la=10, lr=28, ra=8)),
         (16, H(-47, -48, -44, -80, -94, 42, 54, y=54, pitch=80, sb=-10, hp=40, la=20, lr=28, ra=30)), (21, mk(e, x=-53, y=9.6, pitch=79, sb=-8, hp=60, rfy=18, lfy=14, ra=30, la=30), 'in'), (22.4, mk(e, x=-54.5, y=11.4, pitch=88, rfy=3, lfy=2)), (24.4, e, 'in'), (25.6, mk(e, y=e['y']+1.)), (27, e), (39, e)]
    P = K(k, 40, dict(hp=.4))
    for i in range(0, 15):
        a = A_(i)*D2R; q = dict(P[i]); q['sa'] = A_(i); hx, hy_ = BX+62*np.cos(a), 62*np.sin(a); u = min(1., (i+1)/3.)
        grab(q, w, 'r', hx, hy_, hold=True); grab(q, w, 'l', BX+72*np.cos(a), 72*np.sin(a))
        for h in ('ra', 'rr')+(('la', 'lr') if i > 3 else ()): P[i][h] = float(P[i][h]*(1-u)+q[h]*u)
        P[i]['sa'] = A_(i); P[i]['slide'] = -19.*u-6*(1-u); P[i]['ss'] = 0.
    for i in (15, 16):      # his hands run down it
        P[i]['sa'] = 97.-2*(i-15); P[i]['ss'] = P[i]['slide'] = 0.; a = P[i]['sa']*D2R; grab(P[i], w, 'r', BX+44*np.cos(a), 44*np.sin(a), hold=True)
    P[14]['slide'] = -10.; a = P[14]['sa']*D2R; grab(P[14], w, 'r', BX+53*np.cos(a), 53*np.sin(a), hold=True)
    c = clip(P, dur=1.38); let_go(c, w, 16, 15, 42, 0.); c['hold'] = True; hat_off(c, w, 6, 15, 24, 360, g=360.); return c
C['die3'] = die3()
def die2():
    """he keeps his feet by the shaft; then he goes down it, hand under hand; when it falls, he does"""
    k_ = lambda y, **q: KNP(G, -5, y=y, sa=89., grip=-13., two=1., **q)
    k = [(0, mk(KNOCK, x=-10, pitch=-16)), (2.5, KNOCK), (8, mk(HANG, y=38, sb=24)), (12, mk(HANG, y=36, sb=30, hp=30)), (16.6, mk(k_(21.6, sb=26, pitch=14, hp=40)), 'in'), (18.6, k_(25, sb=20, pitch=10, hp=30)), (25, k_(25, sb=14, pitch=8, hp=4)), (30, k_(24.4, sb=30, pitch=16, hp=54)), (33, k_(24, sb=32, pitch=20, hp=60))]
    e = FACE(G, 28, ra=-176, la=-188, ls=-7); k += [(37, KNP(G, 4, y=24, r=-30, l=-34, pitch=44, sb=28, hp=60, ra=-60, la=-120)), (40.4, mk(e, y=e['y']+1, x=26, pitch=80), 'in'), (41.6, mk(e, y=e['y']+2.2, pitch=82)), (43, e), (45, e)]
    P = step(K(k, 46, dict(hp=.5))); hold_at(P, w, 9, 32, 15, lambda i: 63.4-1.35*max(0, i-13), centre=43.)
    c = clip(P, dur=1.53); let_go(c, w, 33, 9, 42, 0.); c['hold'] = True; hat_off(c, w, 35, 6, 92, -180, z1=8.); return c
C['die2'] = die2()
def die4():
    """three steps back; heels together; he comes to attention one last time and falls over backwards at attention"""
    k = [(0, mk(FOLD, x=-8, y=34)), (3, FOLD), (7, mk(FOLD, F(-26, 10, -20, 0), x=-14, y=36, sb=30, hp=30)), (11, mk(FOLD, F(-26, -8, 0, 0), x=-17, y=44, pitch=10, sb=16, hp=20, yaw=54)), (15, mk(ATT, F(-17, -15, 0, 0), x=-18, y=50, yaw=40, sb=6, pitch=2, hp=14, ra=-50, slide=-6., la=-80, lopen=1.)), (18, mk(ATT, F(-17, -15, 0, 0), x=-18, ra=8, sa=90, hp=-2)), (20, mk(ATT, F(-17, -15, 0, 0), x=-18, y=50.4)), (27, mk(ATT, F(-17, -15, 0, 0), x=-18, y=50.8, hp=-6))]
    b = mk(ATT, x=-18, hp=-8); k += topple(b, 28, 42, -19, -1, 2., y=8.2, sb=(-4, -2), hp=(-8, -84), ra=(-60, -4), rr=(26, 26), rs=(3, 7), la=(-88, -2), lr=(27, 26), ls=(-1, -6), hy=(10, 18), yaw=(38, 18))
    e = k[-1][1]; k += [(43.2, mk(e, y=e['y']+1.8, pitch=-82, rfy=5, lfy=6)), (44.8, e), (49, e)]
    P = step(K(k, 50, dict(hp=.4))); hold_at(P, w, 19, 28, lambda i: P[i]['x']+13.5, 63.4, centre=43.)
    c = clip(P, dur=50/28); let_go(c, w, 29, 13, 34, 0.); c['hold'] = True; hat_off(c, w, 41, 6, -112, -90-90, z1=-6.); return c
C['die4'] = die4()
for n_, c_ in C.items():
    if n_ == 'atk_b': rest(c_, G)
    if n_ not in ('walk', 'charge', 'open', 'openin', 'idle2'): onsheet(clear(c_, w), w)
LOOKS = {w: LOOK}; ALL = {w: finish(w, C)}
