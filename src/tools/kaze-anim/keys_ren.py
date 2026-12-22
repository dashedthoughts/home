from clips_ren import *
from prev import look
LOOK = look()
G = mk(F(31, -37, 0, -50, 10, 6, 6, -5), y=34, x=0, yaw=34, pitch=22, sb=16, st=-20, hp=2, hy=8, drawn=1., two=1., saya=0., rr=24, ra=-52, rs=-1, re=18, le=18, sa=22, ss=6, rk=24, lk=6, cam=14., lens=.55)
one = dict(two=0., lopen=1.)
KEYS = {
 'kamae': (mk(G, F(30, -37, 0, -52), y=32, x=0, yaw=52, st=-26, pitch=16, sb=14, ra=-10, rr=25, rs=-4, sa=98, ss=-6, re=34, le=24, hp=2), 0),
 'blocked': (mk(G, F(27, -37, 12, -8), y=33, x=-12, yaw=44, st=-10, pitch=-22, sb=-16, ra=10, rr=26, rs=-3, sa=112, ss=-6, re=20, le=20, hp=-2, hy=8, mood=1.), 0),
 'high': (mk(G, F(32, -34, 0, -74), y=24, x=-2, yaw=30, st=0, pitch=6, sb=2, ra=36, rr=28.4, rs=0, sa=160, ss=8, re=6, le=6, hp=4, hy=10, mood=1.), 0),
 'slideoff': (mk(G, F(36, -38, 0, -62), y=25, x=1, yaw=30, st=10, pitch=30, sb=14, ra=40, rr=28.4, rs=6, sa=186, ss=24, re=10, le=10, hp=8, hy=14), 60),
 'airwind': (mk(G, F(10, -26, -40, -84), rfy=20, lfy=26, y=50, x=0, yaw=50, st=-26, pitch=-8, sb=-26, ra=116, rr=23, rs=-2, sa=214, ss=8, re=50, le=44, hp=2, rk=30, lk=20), 100),
 'aircut': (mk(G, F(30, -30, 10, -84), rfy=18, lfy=24, y=47, x=4, yaw=8, st=24, pitch=46, sb=30, ra=-58, rr=28.4, rs=2, sa=-62, ss=10, hp=-12, lens=.7), 200),
 'fold': (mk(G, F(20, -30, 0, -20, 8, 4), y=33, x=-10, yaw=44, st=-8, pitch=34, sb=44, hp=34, hr=8, ra=-40, rr=27, rs=6, sa=-28, ss=20, two=0., lopen=0., la=-80, lr=13, ls=6, le=8, mood=1.), 0),
 'pitched': (mk(G, F(40, -24, 0, -76), y=30, x=14, yaw=30, st=-16, pitch=48, sb=6, hp=-24, hr=-8, ra=172, rr=27, rs=8, sa=150, ss=14, **one, la=10, lr=26, ls=-8, le=14, mood=1.), 200),
}
