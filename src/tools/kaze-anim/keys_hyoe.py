from clips_ren import *
from clips_foes import LOOKS
LOOK = LOOKS['hyoe']
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
G = mk(GUARD, N, F(23, -25, 0, 0, 14, -10), y=33, x=-3, yaw=66, st=-10, pitch=4, sb=4, sr=0, ra=2, rr=25, rs=2, re=34, sa=-86, ss=2, la=-74, lr=17, ls=-9, le=70, lopen=0., hp=6, hy=16, rk=44, lk=46)
S = mk(G, F(24, -26, 0, -50, 14, -8), y=26, x=0, yaw=50, st=-8, pitch=48, sb=14, ra=150, rr=25, rs=0, re=30, sa=128, ss=6, la=-78, lr=28, ls=4, le=20, hp=-14, hy=8, rk=40, lk=30)
KEYS = {
 'G': (G, 0), 'S': (S, 40),
 'cutwind': (mk(G, F(20, -26, 0, 0, 12, 6), y=29, x=-12, yaw=100, st=-36, pitch=8, sb=8, two=1., ra=150, rr=15, rs=2, sa=120, ss=-10, re=40, le=40, hp=2, hy=6, rk=40, lk=46), 40),
 'cuthit': (mk(G, F(40, -28, 0, -60, 12, -10), y=27, x=6, yaw=4, st=10, pitch=24, sb=16, two=1., ra=-8, rr=28.4, rs=2, sa=-4, ss=30, hp=4, hy=6, lens=.75), 200),
 'pillar': (mk(G, F(14, -20, 0, -46, 10, -6), y=49, x=-6, yaw=44, st=-10, pitch=-10, sb=-14, two=1., ra=100, rr=26, rs=-2, sa=112, ss=0, re=40, le=40, hp=6, hy=8, rk=24, lk=24, lens=.55), 20),
 'crash': (mk(G, F(36, -26, 0, -70, 14, -10), y=17, x=8, yaw=14, st=4, pitch=42, sb=26, two=1., ra=-44, rr=27, rs=0, sa=-24, ss=8, hp=2, hy=6, rk=44, lk=20, lens=.75), 60),
 'shoulder': (mk(G, F(42, -28, 0, -68, 8, -8), y=26, x=13, yaw=62, st=10, pitch=40, sb=10, two=1., ra=-24, rr=17, rs=-4, sa=86, ss=6, hp=-6, hy=6, re=30, le=40, lens=.75), 260),
 'sweephit': (mk(G, F(36, -24, 0, -84, 14, -6), y=17, x=2, yaw=14, st=10, pitch=26, sb=24, two=1., ra=-50, rr=28.4, rs=4, sa=-16, ss=30, hp=0, hy=6, rk=44, lk=10, lens=.7), 200),
}
