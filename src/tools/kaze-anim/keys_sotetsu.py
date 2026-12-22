from clips_ren import *
from clips_foes import LOOKS
LOOK = LOOKS['sotetsu']
N = dict(two=0., saya=0., drawn=1., cam=14., lens=.5, mood=0., hr=0.)
HID = dict(la=-140., lr=14., ls=4., le=40., lopen=1.)       # the free hand rests in the small of his back
G = mk(GUARD, N, HID, F(27, -24, 0, 0, 6, -8), y=35, x=-6, yaw=64, st=-6, pitch=0, sb=0, sr=0, ra=2, rr=28, rs=2, re=14, sa=3, ss=2, hp=8, hy=46, hr=-10, rk=26, lk=40)
S = mk(G, F(16, -16, -34, 0, 6, -8), y=31, x=-11, yaw=66, st=-6, pitch=6, sb=8, ra=122, rr=23, rs=0, re=50, sa=10, ss=2, la=4, lr=28, ls=2, le=10, hp=8, hy=40, hr=-8, rk=24, lk=36)
KEYS = {
 'G': (G, 0), 'S': (S, 20),
 'pillar': (mk(G, F(5, -4, -34, -34, 4, -4), y=52, x=0, yaw=30, st=0, pitch=0, sb=-3, two=1., ra=91, rr=27, rs=-2, sa=91, ss=0, re=30, le=30, hp=8, hy=14, hr=-6, rk=8, lk=8), 0),
 'fall': (mk(G, F(44, -30, 0, -68, 5, -6), y=25, x=12, yaw=14, st=4, pitch=34, sb=10, two=1., ra=-14, rr=28.4, rs=0, sa=-14, ss=6, re=14, le=14, hp=6, hy=10, hr=0, rk=12, lk=6, lens=.7), 240),
 'hip': (mk(G, F(24, -22, 0, -20, 8, 6), y=30, x=-8, yaw=20, st=-44, pitch=16, sb=16, two=0., ra=-70, rr=16, rs=-14, sa=184, ss=-6, saya=1., le=30, hp=6, hy=30, hr=-8, rk=26, lk=34), 20),
 'heaven': (mk(G, F(40, -34, 0, -66, 6, -8), y=33, x=10, yaw=26, st=18, pitch=30, sb=4, ra=52, rr=28.4, rs=2, sa=50, ss=6, la=-136, lr=28, ls=-2, le=6, hp=-14, hy=14, hr=0, rk=12, lk=6, lens=.65), 160),
 'needle': (mk(G, F(20, -20, -30, 0, 8, -6), y=24, x=-14, yaw=80, st=-16, pitch=6, sb=4, ra=150, rr=13, rs=4, sa=2, ss=0, re=70, la=6, lr=27, ls=2, le=10, hp=4, hy=20, hr=0, rk=30, lk=40), 20),
 'flying': (mk(G, F(24, -44, 0, -30, 5, -10), lfy=40, y=34, x=10, yaw=10, st=16, pitch=74, sb=4, ra=2, rr=28.4, rs=2, sa=1, ss=4, la=178, lr=28, ls=-2, le=6, hp=0, hy=10, hr=0, rk=10, lk=4, lens=.8), 300),
}
