from clips_ren import *
from clips_foes import LOOKS
LOOK = LOOKS['ono']
O = mk(GUARD, drawn=1., two=0., saya=0., la=-88., lr=24., ls=-2., lopen=1.)
# first stance: a stake the wind has pushed over. Stiff from heel to hat, spear laid out over the long front leg
S1 = mk(O, F(30, -20, 14, 0, 1, 0, 8, 26), y=37, x=-9, yaw=46, st=4, pitch=-15, sb=-5, ra=-2, rr=25, rs=0, sa=-9, ss=4, hp=2, hy=10, rk=10, lk=34, re=16)
# second: the scarecrow itself, one leg, the spear laid across his shoulders like the bar of the cross
S2 = mk(O, F(12, 0, -34, 0, 25, 0, 30, 20, 8, 1), y=47.5, x=-2, yaw=82, st=0, pitch=2, sb=2, sr=0, roll=0, ra=176, rr=26, rs=0, sa=2, ss=-7, re=10, la=-60, lr=24, hp=2, hy=20, hr=-8, rk=60, lk=20)
# thrust: rocks right back on his heel, blade level, hand far behind
TW = mk(O, F(20, -28, 26, 0, 3, 0, 8, 30), y=33, x=-22, yaw=80, st=-6, pitch=-24, sb=-8, ra=172, rr=22, rs=0, sa=1, ss=-6, re=20, la=-70, hp=6, hy=8, hr=0, rk=16, lk=44)
TC = mk(O, F(31, -56, 0, -66, 4, -8), y=27, x=-12, yaw=10, st=20, pitch=44, sb=12, ra=0, rr=28.4, rs=0, sa=-3, ss=4, la=170, lr=26, ls=-4, hp=2, hy=8, rk=14, lk=6, cam=2, lens=.55)
# atk_b: falls like a felled pole and does not hit the ground
TB = mk(O, F(4, -52, 0, -84, 0, 50), y=44, x=-6, yaw=8, st=14, pitch=62, sb=8, ra=-10, rr=28.2, rs=0, sa=-16, ss=6, la=140, lr=26, hp=-8, hy=8, rk=14, lk=4, cam=2, lens=.55)
# lunge: a javelin with a man on it
JV = mk(O, F(-34, -52, -70, -80, 30, 38), y=44, x=-14, yaw=14, st=10, pitch=70, sb=6, ra=2, rr=28.2, rs=0, sa=-6, ss=5, la=178, lr=26, hp=-14, hy=8, rk=10, lk=6, cam=2, lens=.6)
SWW = mk(O, F(38, -14, 4, -30, 0, 0, 10, 40), y=20, x=-14, yaw=104, st=-14, pitch=20, sb=18, ra=196, rr=26, rs=0, sa=184, ss=-12, la=-20, lr=24, hp=6, hy=24, rk=20, lk=50)
KEYS = dict(s1=(S1, 0), s2=(S2, 0), tw=(TW, 60), tc=(TC, 260), tb=(TB, 200), jv=(JV, 260), sww=(SWW, 40))
