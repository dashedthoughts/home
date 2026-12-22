from clips_ren import *
from prev import look
LOOK = look()
B = mk(GUARD, cam=14., lens=.5)
KEYS = {
 # gathers: back almost to us, weight sunk on the rear leg, blade hidden behind, eyes over the shoulder
 'gather': (mk(B, F(26, -22, 0, -10, 10, 20), y=33, x=-12, yaw=78, st=-34, pitch=16, sb=16, sr=8, ra=-116, rr=27, rs=-8, sa=-164, ss=-14, hp=4, hy=8, re=20, le=20, rk=26, lk=30), 60),
 # the coil at its deepest, high version: arched like a bow, blade down his own back
 'arch': (mk(B, F(30, -16, 26, -6, 6, 10), y=43, x=-13, yaw=52, st=-26, pitch=-20, sb=-24, ra=112, rr=22, rs=-2, sa=208, ss=8, hp=14, hy=10, re=50, le=44, rk=20, lk=40), 60),
 # airborne, stretched, everything pointing one way
 'reach': (mk(B, F(40, -46, 20, -62, 14, 8), y=48, x=8, yaw=26, st=-4, pitch=26, sb=2, ra=74, rr=28.4, rs=0, sa=84, ss=6, hp=-6, hy=8, re=30, le=30), 260),
 # the cut: one line from the back heel through the spine to the blade
 'cut': (mk(B, F(48, -50, 0, -66, 4, -8), y=27, x=10, yaw=16, st=10, pitch=40, sb=14, ra=2, rr=28.4, rs=0, sa=-6, ss=16, hp=6, hy=8, rk=14, lk=6), 260),
 # held: sunk to the ground, blade gone past, the free arm thrown back
 'hold': (mk(B, F(48, -52, 0, -70, 4, -8), y=21, x=16, yaw=-6, st=30, pitch=42, sb=16, ra=-104, rr=27, rs=8, sa=-168, ss=20, two=0., la=148, lr=27, ls=-6, lopen=1., le=10, hp=-4, hy=8, rk=24, lk=4), 30),
 # rising through his own cut: the back-bent finish of an upward stroke
 'rise': (mk(B, F(26, -34, 0, -60, 6, -6), y=44, x=10, yaw=-4, st=34, pitch=-12, sb=-26, ra=82, rr=28, rs=4, sa=104, ss=8, two=0., la=-140, lr=26, ls=-4, lopen=1., hp=-18, hy=10), 120),
 # level cut, thrown from the hips, long and flat
 'level': (mk(B, F(46, -46, 0, -64, 12, -14), y=27, x=6, yaw=-20, st=38, pitch=26, sb=18, ra=-6, rr=28, rs=12, sa=8, ss=38, two=0., la=176, lr=27, ls=-6, lopen=1., le=10, hp=2, hy=10, rk=26), 200),
 # running: nearly horizontal
 'sprint': (mk(B, F(26, -34, 0, -70, 6, -4), rfy=12, rfp=-12, y=36, x=8, yaw=20, st=18, pitch=50, sb=18, ra=-160, rr=27, rs=8, sa=-176, ss=10, two=0., la=-150, lr=24, ls=-6, lopen=1., hp=-20, hy=8, re=20, le=20), 300),
}
