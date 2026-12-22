from clips_ren import *
from clips_foes import LOOKS
LOOK = LOOKS['gonroku']
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
FIST = dict(la=-96., lr=17., ls=-8., le=60., lopen=0.)          # left fist on the hip
G = mk(GUARD, N, F(27, -27, 0, 0, 10, -8), y=33.5, x=-5, yaw=56, st=-14, pitch=-6, sb=-6, sr=0, ra=-24, rr=14, rs=4, re=30, sa=156, ss=8, hp=-8, hy=14, rk=38, lk=44, **FIST)
S = mk(G, F(29, -25, 0, -20, 12, -8), y=29, x=2, yaw=62, st=-20, pitch=30, sb=14, ra=-134, rr=26, rs=2, re=20, sa=191, ss=-10, la=-34, lr=24, ls=2, le=34, lopen=1., hp=-8, hy=10, rk=34, lk=30)
KEYS = {
 'S': (S, 60),
 'flwind': (mk(G, F(24, -28, 0, 0, 12, -4), y=27, x=-13, yaw=92, st=-34, pitch=14, sb=10, ra=172, rr=27, rs=2, sa=176, ss=-14, re=30, la=-10, lr=22, ls=6, lopen=1., le=30, hp=0, hy=6, rk=34, lk=44), 40),
 'flhit': (mk(G, F(41, -30, 0, -60, 12, -12), y=27, x=8, yaw=0, st=14, pitch=30, sb=18, ra=-6, rr=28.4, rs=8, sa=180, ss=150, la=172, lr=27, ls=-4, lopen=1., le=10, hp=0, hy=8, lens=.75), 220),
 'L1': (mk(G, F(41, -30, 0, -62, 12, -12), y=24, x=9, yaw=-30, st=40, pitch=30, sb=22, ra=-14, rr=24, rs=-14, sa=180, ss=236, la=176, lr=26, ls=0, lopen=1., le=10, hp=-4, hy=8, rk=30, lens=.6), 40),
 'fl2wind': (mk(G, F(36, -28, 0, -40, 12, -12), y=30, x=2, yaw=-40, st=-10, pitch=4, sb=-8, two=1., ra=118, rr=15, rs=-8, sa=176, ss=240, re=30, le=40, hp=2, hy=8, rk=34, lk=30), 30),
 'L2': (mk(G, F(41, -28, 0, -50, 14, -10), y=27, x=6, yaw=78, st=16, pitch=6, sb=-14, sr=8, ra=-10, rr=28, rs=24, sa=-6, ss=52, la=170, lr=27, ls=0, lopen=1., le=10, hp=-6, hy=10, rk=30, lens=.7), 120),
 'air': (mk(G, F(20, -20, -30, -50, 10, -8), rfy=26, lfy=18, y=56, x=0, yaw=44, st=-20, pitch=-14, sb=-26, two=1., ra=112, rr=24, rs=-2, sa=214, ss=4, re=50, le=44, hp=10, hy=8, rk=40, lk=40, lens=.55), 120),
 'land': (mk(G, F(42, -25, 0, -64, 12, -10), y=20, x=10, yaw=16, st=8, pitch=44, sb=22, two=1., ra=-50, rr=27.5, rs=0, sa=-26, ss=8, hp=-4, hy=8, rk=40, lk=10, lens=.7), 60),
}
