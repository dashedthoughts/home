"""Ren, second book: the quiet things he does, how he stands after a kill, and a second way of doing everything.
Feet are laid down as footprints (a foot is either planted or stepping), hands can be pinned to things (a hat brim, a sleeve)."""
from clips_ren import *
from clips_ren import C as C1
from figure import look
LOOK = look()
B2 = LOOK['B']; KL = (B2['thigh']+B2['shank']+B2['ankle'])/51.6*1.06; KA = (B2['upper']+B2['fore'])/28.4
C = {}
sm = lambda u: u*u*(3-2*u)

# ---- tools
def steps(P, r=None, l=None, lift=1.):
    """footprints: r=[(frame, x, pitch[, z])]. Same x twice = planted there (the heel may rise). Different x = one step, off the ball, through the air, down."""
    for s, ks in (('r', r), ('l', l)):
        if not ks: continue
        ks = [tuple(k)+((5. if s == 'r' else -5.),) if len(k) == 3 else k for k in ks]
        for i, d in enumerate(P):
            if i <= ks[0][0]: a = b = ks[0]; u = 0.
            elif i >= ks[-1][0]: a = b = ks[-1]; u = 0.
            else:
                j = max(q for q in range(len(ks)) if ks[q][0] <= i); a, b = ks[j], ks[j+1]; u = (i-a[0])/(b[0]-a[0])
            dx = abs(b[1]-a[1])+abs(b[3]-a[3]); e = sm(u); up = 0.; fp = a[2]+(b[2]-a[2])*e
            if dx > .5: up = lift*min(5., .8+.13*dx)*np.sin(np.pi*u)**.8 if 0 < u < 1 else 0.; fp += (-16 if b[1] >= a[1] else -9)*np.sin(np.pi*u)*(1-u*.7)*min(1, dx/12)
            d[s+'fx'] = a[1]+(b[1]-a[1])*e; d[s+'fz'] = a[3]+(b[3]-a[3])*e; d[s+'fy'] = up; d[s+'fp'] = fp
    return P
def footyaw(P, r=None, l=None):
    """which way each foot points, in the world (for turns): [(frame, degrees)]"""
    for s, ks in (('r', r), ('l', l)):
        if ks:
            f = np.interp(range(len(P)), [k[0] for k in ks], [k[1] for k in ks])
            for i, d in enumerate(P): d[s+'fa'] = (f[i]-d['yaw']*.35)*(1 if s == 'r' else -1)
    return P
def reach(d, s, T, w=1.):
    """put the wrist of hand s at world point T (blended by w)"""
    if w <= 0: return d
    o = {q: d[s+q] for q in 'ars'}; T = np.asarray(T, float)
    for _ in range(4):
        J = solve(d, B2); sh = J[s+'sh']; f = (d['yaw']+d['st'])*D2R; R = np.array([-np.sin(f), 0, np.cos(f)]); v = T-sh
        z = np.clip(v[2]/R[2], -15, 15) if abs(R[2]) > .25 else o['s']
        v = v-R*z; d[s+'s'] = float(z); d[s+'r'] = float(min(29.5, np.hypot(v[0], v[1]))/KA); d[s+'a'] = float(np.arctan2(v[1], v[0])/D2R)
    a = (d[s+'a']-o['a']+180) % 360-180+o['a']
    d[s+'a'] = o['a']+(a-o['a'])*w; d[s+'r'] = o['r']+(d[s+'r']-o['r'])*w; d[s+'s'] = o['s']+(d[s+'s']-o['s'])*w
    return d
def ramp(i, a, b, c, e): return float(sm(np.clip((i-a)/(b-a), 0, 1))*(1-sm(np.clip((i-c)/(e-c), 0, 1))))
def pin(P, s, fn, a, b, c, e):
    """hand s travels to fn(joints, frame) between a and b, stays on it until c, lets go by e"""
    for i, d in enumerate(P):
        w = ramp(i, a, b, c, e)
        if w > 0: reach(d, s, fn(solve(d, B2), i), w)
    return P
def ends(P, a=None, b=None):
    """first and last drawing are exactly the stance"""
    for i, q in ((0, a), (-1, b)):
        if q is not None: P[i] = dict(REST, **q, **{k: v for k, v in P[i].items() if k not in q and k not in REST})
    return P
def brim(J, a=0., out=17.2):
    """a point on the edge of the straw hat, a = angle round from the front towards his right"""
    F = J['Fh'] @ rz(-8); o = J['hdb']-J['Fh'][:, 1]+J['Fh'][:, 0]*.5; c = o+J['Fh'][:, 1]*14.2*.8*.56+J['Fh'][:, 0]*.6
    return c+(F[:, 0]*np.cos(a*D2R)+F[:, 2]*np.sin(a*D2R))*out
SOFT = dict(yaw=-.6, pitch=-.4, y=-.5, x=-.4, st=.3, sb=.4, hp=1.4, hy=1.6, hr=1.6)

# ---- quiet, with the sword asleep
def hat():
    n = 40; S = STAND
    P = keyed([(0, S), (4, mk(S, y=49.0, x=-.8, yaw=31, sb=5.5, hp=8, ra=-88, rr=25.8, re=10)), (8, dict(ra=-52, rr=18, rs=-2, re=30, ropen=1., hp=5, sb=3)), (12, dict(hp=2, sb=1.5, y=49.4, x=-.6, re=26, yaw=27, st=0)),
        (15, dict(hp=5)), (20, dict(hp=27, sb=9, y=48.7, x=-1.2, yaw=25, st=-1, hy=13)), (27, dict(hp=29, sb=10, y=48.5, x=-1.5, hy=15, yaw=25, st=-1, re=24)), (31, dict(hp=24, sb=8, re=16, ra=-60, rr=19, rs=0, ropen=1., y=49.0, yaw=27, st=2)),
        (35, mk(S, ra=-94, rr=25.6, hp=10, sb=4.5, ropen=.6)), (38, mk(S, hp=5, ropen=0.))], n, lag=SOFT)
    pin(P, 'r', lambda J, i: brim(J, 24, 16.8)+np.array([-2.6, -2.2, 1.5]), 5, 12.5, 26.5, 34)
    return clip(ends(P, S, S), seg=[(13, .85), (8, .62), (7, .85), (12, 1.05)])
C['hat'] = hat()
def sky():
    n = 36; S = STAND; b = mk(S, y=50.4, x=-1.6, yaw=27, pitch=-4, sb=-8, st=3, hp=-30, hy=22, hr=3, ra=-90, rr=26.8, rs=3)
    P = keyed([(0, S), (4, mk(S, y=49.2, sb=6, hp=9)), (12, b), (17, mk(b, y=50.9, sb=-12, hp=-41, hr=4, rs=5, ra=-92)), (21, mk(b, y=50.7, sb=-11, hp=-41, hr=4)), (26, mk(b, y=49.6, sb=-1, hp=-22, x=-1.)), (31, mk(S, y=49.2, sb=6.5, hp=7, hy=14)), (34, S)], n, lag=SOFT)
    for i, d in enumerate(P): d['ropen'] = ramp(i, 5, 11, 26, 32); d['saya'] = 1.
    thumb = lambda J, i: J['koi']-J['sayad']*2.2+np.array([0, .6, -.6])
    for i, d in enumerate(P):       # the left hand slides up the scabbard until the thumb lies on the guard
        w = ramp(i, 7, 13, 27, 33)
        if w > 0: J = solve(d, B2); T = J['koi']+J['sayad']*1.5*(1-w)+(thumb(J, i)-J['koi'])*w; d['saya'] = 0.; d['lopen'] = 0.; reach(d, 'l', T); d['le'] = 26
    return clip(ends(P, S, S), seg=[(12, .85), (10, 1.15), (14, 1.25)])
C['sky'] = sky()
def scarf():
    n = 44; S = STAND
    P = keyed([(0, S), (4, mk(S, y=49.1, sb=5, hp=8, ra=-80, rr=24)), (9, dict(hp=-3, hr=-4, hy=16, sb=0, ra=-10, rr=15, rs=-3, re=36, la=-20, lr=15, ls=3, le=26, y=49.6)), (14, dict(hp=0, sb=2, re=36, le=26, st=4, yaw=50, hy=26)),
        (18, dict(hp=4, sb=1, re=46, le=30, y=49.4, st=6, yaw=54)), (21, dict(hp=17, sb=8, y=48.4, re=44, le=24, hr=0, yaw=52, hy=30)), (25, dict(hp=10, sb=4, hr=7, hy=10, re=40, st=8, y=48.9, yaw=44)), (29, dict(hp=6, sb=2, st=12, hy=4, hr=5, re=30, rr=19, ra=-10, rs=2, yaw=38)), (33, dict(ra=-30, rr=25, rs=5, re=20, st=6, hp=4, hr=0)),
        (37, mk(S, ra=-92, hp=9, sb=6, y=49.2, hy=14)), (41, S)], n, lag=SOFT)
    nk = lambda J: (J['nk'], J['Fn'][:, 0], J['Fn'][:, 1], J['Fn'][:, 2])
    def rt(J, i):     # right hand: throat, a pull outward, then over the shoulder with the loose end
        o, f, u, z = nk(J); a = o+f*9.2+z*3.0+u*.0; b = o+f*9.0+z*9.6-u*1.0; c = o+f*7.5+z*13.-u*2.; e = o-f*1.5+z*14.5-u*.5
        t = np.interp(i, [13, 14.5, 18, 20, 23, 25.5, 28, 30], [0, 0, 1, 1, 0.9, 2., 3., 3.]); k = int(min(t, 2)); v = sm(t-k); q = [a, b, c, e]; return q[k]*(1-v)+q[k+1]*v
    def lt(J, i):
        o, f, u, z = nk(J); a = o+f*9.8-z*2.6-u*.8; b = o+f*12.5-z*5.0-u*6.; v = sm(np.clip((i-14.5)/3.5, 0, 1)); return a*(1-v)+b*v
    pin(P, 'r', rt, 5, 13, 29, 35)
    for i, d in enumerate(P): d['saya'] = 1-ramp(i, 5, 7, 27, 32); d['lopen'] = 0.
    for i, d in enumerate(P):
        if d['saya'] < 1:
            J = solve(d, B2); w = ramp(i, 5, 13, 21, 31); reach(d, 'l', J['koi']+J['sayad']*1.5, 1.); reach(d, 'l', lt(J, i), w); d['saya'] = 0.
    return clip(ends(P, S, S), seg=[(14, .95), (8, .5), (9, .75), (13, 1.1)])
C['scarf'] = scarf()
GU = mk(F(17, -24, 0, -40), y=41.5, x=4, yaw=26, pitch=19, sb=14, st=-6, hp=15, hy=10, drawn=0., two=0., saya=1., ra=20, rr=22.5, rs=-3, re=4, le=26, ropen=1., rk=12, lk=14)
def gust():
    P = []
    for i in range(24):
        p = i/24; w = lambda k, o=0.: np.sin(2*np.pi*(k*p-o)); d = dict(REST, **GU); g = .62*w(1)+.38*w(2, .13); g2 = .62*w(1, .09)+.38*w(2, .27)
        d['x'] += 1.5*g; d['y'] -= 1.0*g; d['pitch'] += 2.2*g; d['sb'] += 1.6*g2; d['hp'] += 2.6*g2; d['ra'] += 3.*g2; d['rr'] -= .8*g; d['re'] += 4*g2; d['st'] += 1.5*g2; d['yaw'] += 1.2*g; d['lfp'] -= 4*g; P.append(d)
    return clip(P, loop=True, dur=1.5, vel=165.)
C['gust'] = gust()
C['gustin'] = clip(ends(steps(keyed([(0, STAND), (3, mk(GU, x=-1.5, y=48, pitch=-3, sb=2, hp=4, ra=-20, rr=18, re=14)), (7, mk(GU, x=4, y=42.2, pitch=15, sb=13)), (10, GU)], 11, lag=dict(ra=.4, hp=.6)), r=[(0, 5, 0), (6, 17, 0)], l=[(0, -6, 0), (1, -6, 0), (5, -24, -24), (8, -24, -40)]), STAND, GU), dur=.42, vel=110.)
C['gustout'] = clip(ends(steps(keyed([(0, GU), (4, mk(GU, x=1, y=46, pitch=7, sb=8, ra=0, rr=18, re=14, hp=8)), (9, mk(STAND, ra=-92, y=49, sb=5.5, hp=7)), (13, STAND)], 14, lag=dict(ra=.4, hp=.8)), r=[(2, 17, 0), (8, 5, 0)], l=[(5, -24, -40), (11, -6, 0)]), GU, STAND), dur=.62, vel=20.)

# ---- a second way of cutting. Same clock as the first; nothing else in common
def strike(keys, seg, t, r=None, l=None, lag=None, lr=1., ll=1., fy=None, post=None, a=None, b=GUARD, **k):
    nw, na, nr = seg; P = keyed(keys, nw+na+nr, lag=lag or dict(hp=.6, hy=.6)); steps(P, r=r, lift=lr); steps(P, l=l, lift=ll)
    if fy: footyaw(P, *fy)
    if post: post(P)
    return clip(ends(P, a, b), seg=[(nw, t[0]), (na, t[1]), (nr, t[2])], ev=nw, **k)
def dirs(az, el): # a direction in space -> the sword's two angles
    c = np.cos(el*D2R); return np.arctan2(np.sin(el*D2R), c*np.cos(az*D2R))/D2R, np.arcsin(np.clip(c*np.sin(az*D2R), -1, 1))/D2R
def round_(P):
    """turns: the hand is given as azimuth hz, distance hr_, height hh from the throat; the blade as azimuth bz and rise be"""
    for d in P:
        if 'hz' not in d: continue
        J = solve(d, B2); a = d.pop('hz')*D2R; q = d.pop('hd_'); h = d.pop('hh'); d['sa'], d['ss'] = dirs(d.pop('bz'), d.pop('be')); reach(d, 'r', J['nk']+np.array([np.cos(a)*q, h, np.sin(a)*q]))
# from the left hip, backhand, opening like a door
WB1 = mk(GUARD, y=40.5, x=-2, yaw=-12, st=-30, pitch=12, sb=15, ra=-80, rr=15, rs=-11, sa=200, ss=-14, re=16, le=14, hp=3, hy=8)
EB1 = mk(GUARD, y=40, x=12, yaw=40, st=16, pitch=4, sb=0, ra=20, rr=29, rs=3, sa=32, ss=14, re=18, two=0., la=-158, lr=25, ls=-3, le=12, lopen=1., hp=2, hy=8)
C['slash1b'] = strike([(0, mk(WB1, x=-1, y=42, st=-22, ra=-74, sa=188)), (1.5, WB1), (4, mk(EB1, x=7, y=39, yaw=16, st=-2, pitch=10, sb=8, ra=-24, rr=26, rs=-3, sa=0, ss=0, two=0., la=-100, lr=20)), (5.2, mk(EB1, x=10, y=39.4, yaw=30, st=8, ra=6, sa=20, ss=10, sb=0, la=-138)), (7, EB1),
    (9.5, mk(EB1, y=38.6, x=13, ra=28, rr=28.5, sa=44, ss=20, sb=-4, st=22)), (13, mk(EB1, y=39.4, x=12, ra=25, rr=28, sa=41, ss=18)), (16.5, mk(GUARD, y=43.5, x=5, ra=-10, rr=21, sa=50, two=.7)), (20, GUARD)], (4, 5, 13), (.07, .08, .24),
    r=[(0, 14, 6), (3.8, 35, 0), (12, 35, 0), (17, 17, 0)], l=[(0, -18, -20), (4, -20, -42), (13, -20, -40), (19, -17, -24)])
# level, and the shoulders walk through it: the left foot passes, his back comes round
WB2 = mk(GUARD, y=48, x=-2, yaw=52, st=26, pitch=-2, sb=0, ra=20, rr=12.5, rs=9, sa=6, ss=168, re=44, le=40, hp=5, hy=14)
EB2 = mk(GUARD, y=37.5, x=16, yaw=-14, st=-40, pitch=13, sb=6, ra=-38, rr=17.5, rs=-13, sa=1, ss=-158, re=30, le=30, hp=4, hy=-6)
C['slash2b'] = strike([(0, mk(WB2, x=0, y=47, yaw=40, st=16, ss=140)), (1.6, WB2), (4, mk(EB2, x=9, y=43, yaw=14, st=8, ra=-2, rr=26, rs=0, sa=3, ss=24)), (5.2, mk(EB2, x=13, y=40, yaw=-4, st=-14, ra=-12, rr=27.5, rs=-6, ss=-42, sa=0)), (7, EB2),
    (9.5, mk(EB2, x=17.5, y=36.6, yaw=-18, st=-46, ss=-170, sa=3)), (13, mk(EB2, x=15.5, y=38, yaw=-12, st=-38, ss=-164, sa=2)), (17, mk(GUARD, x=5, y=43.5, yaw=20, st=-10, ra=-34, rr=17, rs=-8, sa=24, ss=-40)), (21, GUARD)], (4, 5, 14), (.07, .08, .26),
    l=[(0, -14, -20), (4.6, 41, 0), (12, 41, 0), (17.5, -15, -22), (20.5, -17, -24)], r=[(0, 14, 0), (4, 6, -30), (5.6, -16, -50), (12, -16, -50), (13, -16, -46), (19.5, 17, 0)], lr=.25)
# once round and out the front
def spin():
    k = [(0, dict(yaw=-34, st=-26, hy=6, y=44, x=0, pitch=8, sb=10, hz=-88, hd_=15, hh=-13, bz=-150, be=8)), (1.6, dict(yaw=-62, st=-30, hy=-22, y=41, x=1, pitch=12, sb=16, hz=-112, hd_=13, hh=-15, bz=-160, be=2)), (3.4, dict(yaw=-140, st=-2, hy=-104, y=40, x=6, hz=-150, hd_=14, hh=-14, bz=-120, be=-4)),
        (4.4, dict(yaw=-190, st=10, hy=-222, y=40.4, x=8, hz=-182, hd_=15, hh=-14, bz=-124, be=-6)), (5.6, dict(yaw=-252, st=16, hy=-312, y=39, x=10, pitch=12, sb=14, hz=-232, hd_=18, hh=-14, bz=-184, be=-6)),
        (7, dict(yaw=-326, st=12, hy=-346, y=37, x=13, pitch=14, sb=14, hz=-340, hd_=26, hh=-16, bz=-318, be=-5)), (8.2, dict(yaw=-362, st=-4, hy=-350, y=35, x=16, hz=-378, hd_=27, hh=-18, bz=-388, be=-8)), (10, dict(yaw=-388, st=-26, hy=-356, y=32.5, x=18, pitch=16, sb=18, hz=-448, hd_=22, hh=-20, bz=-486, be=6)),
        (13, dict(yaw=-396, st=-34, hy=-358, y=31.5, x=18.5, pitch=17, sb=21, hz=-468, hd_=21, hh=-20, bz=-516, be=17)), (20, dict(yaw=-394, st=-32, hy=-356, y=32.2, x=18, sb=20, hz=-466, hd_=21, hh=-20, bz=-512, be=16)), (26, dict(yaw=-350, st=-14, hy=-347, y=41, x=8, pitch=8, sb=11, hz=-384, hd_=17, hh=-14, bz=-420, be=12))]
    J = solve(dict(REST, **GUARD), B2); v = J['rwr']-J['nk']; sd = J['sd']; g = dict(hz=np.arctan2(v[2], v[0])/D2R-360, hd_=np.hypot(v[0], v[2]), hh=v[1], bz=np.arctan2(sd[2], sd[0])/D2R-360, be=np.arcsin(sd[1])/D2R)
    k.append((31.5, dict({q: GUARD[q] for q in ('y', 'x', 'st', 'pitch', 'sb')}, yaw=34-360, hy=14-360, **g)))
    k[0] = (0, {**GUARD, **k[0][1]})
    return strike(k, (7, 6, 20), (.12, .10, .42), lag=dict(hp=.6), post=round_, r=[(0, 17, 0), (1.5, 17, -10), (3.6, 17, -26), (7.2, 38, 0, 6), (19, 38, 0, 6), (25, 17, 0)], l=[(0, -14, -20), (.4, -14, -20), (3.4, -9, -16, 5), (7, -11, -40, 3), (10, -19, -54, -5), (22, -19, -50), (30, -17, -24)], ll=.6,
        fy=([(0, 0), (1.5, -30), (3.6, -120), (7.2, -345), (33, -336)], [(0, -20), (3.4, -150), (7, -300), (10, -372), (33, -364)]))
C['slash3b'] = spin()
# heavy, from the ground up
GA = mk(GUARD, y=31, x=-8, yaw=44, st=0, pitch=20, sb=22, ra=-118, rr=21, rs=4, sa=-166, ss=14, re=14, le=20, hp=-2, hy=14, rk=18, lk=26)
UPP = mk(GUARD, y=49.5, x=17, yaw=14, st=4, pitch=13, sb=-10, ra=45, rr=28.5, rs=-3, sa=50, re=26, le=26, hp=-12, hy=10)
def fly(P):
    for i, d in enumerate(P):
        h = 5.*np.sin(np.pi*np.clip((i-21)/5.2, 0, 1)); d['rfy'] += h; d['lfy'] += h*1.1; d['y'] += h*.55
C['heavy2'] = strike([(0, GUARD), (4, mk(GUARD, y=44, x=-2, ra=-52, rr=20, sa=-2)), (8, mk(GA, y=38, x=-5, yaw=42, st=-4, sa=-92, ss=16, ra=-84, rr=20, pitch=11, sb=14)), (12.5, GA), (17, mk(GA, y=28.6, x=-10, yaw=50, st=-4, sa=-172, pitch=23, sb=25)), (18.6, mk(GA, y=33, x=-2, yaw=42, sa=-150, ra=-110)),
    (20, mk(UPP, y=41, x=7, yaw=26, st=-2, pitch=12, sb=10, ra=-38, rr=27, sa=-26, ss=6, hp=0)), (21.4, mk(UPP, y=46.6, x=11, ra=14, rr=29, sa=26, pitch=12, sb=0)), (23, UPP), (25, mk(UPP, y=46.5, x=18, ra=45, rr=28, sa=59, sb=-9, hp=-8)), (27.4, mk(UPP, y=38, x=14, ra=50, rr=26, sa=84, pitch=9, sb=4, hp=4)), (29, mk(UPP, y=35.5, x=13, ra=46, rr=25.5, sa=81, pitch=13, sb=9, hp=6)),
    (34, mk(UPP, y=36.5, x=12.5, ra=45, rr=25, sa=79, pitch=12, sb=8, hp=6)), (40, mk(GUARD, y=42, x=5, ra=2, rr=20.5, sa=54)), (44.4, GUARD)], (20, 6, 20), (.36, .10, .46), a=GUARD, post=fly, lag=dict(hp=.8, hy=.8),
    r=[(0, 17, 0), (17, 17, 0), (20, 30, -6), (21, 30, -30), (23, 30, -58), (26, 31, -6), (27, 31, 0), (35, 31, 0), (41, 17, 0)], l=[(0, -17, -24), (3, -17, -24), (8, -27, -24), (18, -27, -34), (20, -26, -56), (21, -25.6, -68), (25, -9, -66), (27, -16, -46), (34, -16, -46), (41, -17, -24)], ll=.8)
# inside his guard, and the blade is drawn back through him on the way past
IN2 = mk(GUARD, y=36, x=3, yaw=20, st=-8, pitch=20, sb=20, ra=-54, rr=14, rs=-6, sa=-6, ss=-6, re=24, le=24, hp=0, hy=10)
PA2 = mk(GUARD, y=31, x=23, yaw=58, st=26, pitch=18, sb=10, ra=-172, rr=27, rs=2, sa=-9, ss=172, re=14, two=0., la=-34, lr=25, ls=-3, le=14, lopen=1., hp=14, hy=30, rk=22, lk=16)
C['counter2'] = strike([(0, mk(IN2, y=39, x=0, ra=-40, sa=16)), (2.4, IN2), (5, mk(PA2, y=32, x=14, yaw=30, st=0, pitch=24, sb=18, ra=-46, rr=19, rs=6, sa=-8, ss=34, two=.7, hp=2, hy=12)), (6.4, mk(PA2, x=18, yaw=44, st=14, ra=-92, rr=20, rs=9, ss=92, two=0.)), (8.4, PA2), (12, mk(PA2, x=25, y=30, ss=184, ra=-178, st=30, sa=-14)), (19, mk(PA2, x=24, y=30.8, ss=181, ra=-177, st=29, sa=-12)),
    (24, mk(GUARD, x=9, y=41, yaw=38, st=2, ra=-96, rr=21, rs=6, sa=8, ss=96, two=.5, hp=8)), (28.4, GUARD)], (5, 7, 18), (.08, .12, .34), r=[(0, 17, 0), (.5, 17, 0), (5.2, 44, 0), (19.5, 44, 0), (25, 17, 0)], l=[(0, -17, -26), (4, -16, -44), (9, -19, -62), (20, -19, -60), (27, -17, -24)], ll=.4)
# thrown out of a full run
RL = mk(GUARD, y=46, x=2, yaw=26, st=8, pitch=20, sb=18, ra=-132, rr=26, rs=4, sa=15, ss=166, re=10, two=0., la=-26, lr=22, ls=-3, le=18, lopen=1., hp=0, hy=10)
LL = mk(GUARD, y=27.5, x=21, yaw=2, st=16, pitch=38, sb=14, ra=-8, rr=29, rs=2, sa=3, ss=-10, re=12, two=0., la=-164, lr=26, ls=-3, le=10, lopen=1., hp=-6, hy=8, rk=22, lk=8)
C['slashrun'] = strike([(0, RL), (1.6, mk(RL, y=45, x=5, yaw=34, st=14, ra=-140, ss=170, pitch=23)), (4, mk(LL, y=35, x=13, yaw=20, st=4, pitch=31, sb=17, ra=-38, rr=28, rs=6, sa=-9, ss=44, la=-90, lr=22)), (5.4, mk(LL, y=30, x=17, yaw=10, st=10, ra=-20, sa=-4, ss=14, la=-140)), (8, LL), (10.5, mk(LL, y=26.6, x=22, ss=-34, rs=-4, st=20, ra=-6)),
    (14, mk(LL, y=28, x=20.5, ss=-32, rs=-4, pitch=35)), (18.5, mk(GUARD, y=40, x=8, ra=-46, rr=22, sa=4, ss=-6, two=.7, pitch=12, sb=12)), (22.4, GUARD)], (4, 6, 14), (.07, .08, .24), r=[(0, 6, 0), (4.6, 47, 0), (14, 47, 0), (19, 17, 0)], l=[(0, -14, -46), (5, -20, -64), (14, -20, -66), (21, -17, -24)], ll=.5, lr=1.3)

# ---- taking it on the blade
HI = mk(KAMAE, y=34, x=-5, yaw=24, st=6, pitch=2, sb=2, ra=46, rr=28.5, rs=1, sa=168, ss=-4, re=12, le=12, hp=-8, hy=12, rk=14, lk=4)
def block2():
    P = keyed([(0, mk(HI, y=42, x=-5, ra=44, rr=28, sa=156, sb=-2, pitch=-2, mood=1.)), (1.4, mk(HI, y=38, sa=174, pitch=-1, mood=1.)), (3.2, mk(HI, y=28.5, x=-7, ra=47, rr=25.5, sa=179, pitch=6, sb=9, hp=0, mood=1.)), (5.4, mk(HI, y=30, x=-6.5, ra=46, rr=25.5, sa=170, pitch=7, sb=9, mood=.8)), (8, mk(KAMAE, y=39.5, x=-4, ra=18, rr=21, sa=126, mood=.3)), (10, mk(KAMAE, mood=0.))], 11, lag=dict(hp=.5))
    steps(P, r=[(0, 17, 0), (5.4, 17, 0), (8.6, 15, 0)], l=[(0, -19, -34), (3.2, -20, -74), (5.6, -20, -72), (9.4, -19, -18)], lift=.5)
    return clip(ends(P, None, KAMAE), fps=36)
C['block2'] = block2()
SHN = mk(KAMAE, y=38, x=-6, yaw=34, st=6, pitch=20, sb=23, ra=-16, rr=28, rs=2, sa=-84, ss=4, re=26, le=26, hp=24, hy=14)
C['block3'] = clip(ends(steps(keyed([(0, mk(SHN, x=-6, y=42.5, sa=-58, ra=-8, mood=1.)), (1.4, mk(SHN, sa=-88, mood=1.)), (3.2, mk(SHN, x=-9.5, y=36, sa=-101, ra=-20, rr=26.5, pitch=23, sb=26, mood=1.)), (5.4, mk(SHN, x=-7.5, y=37, sa=-92, mood=.8)), (7.8, mk(KAMAE, x=-5, y=41.5, ra=-20, rr=22, sa=-10, pitch=7, sb=11, hp=12, mood=.3)), (10, mk(KAMAE, mood=0.))], 11, lag=dict(hp=.5)),
    r=[(0, 13, 0), (3, 8, 10), (5.4, 8, 6), (8.6, 15, 0)], l=[(0, -19, -18), (3, -26, -20), (5.4, -26, -22), (9.4, -19, -18)], lift=.6), None, KAMAE), fps=36)
# two more answers. One strikes the blade down and out, the other lets it slide off over his head
DNP = mk(KAMAE, y=39.5, x=7, yaw=40, st=8, pitch=13, sb=15, ra=-52, rr=26, rs=7, sa=-26, ss=34, re=18, le=16, hp=12)
C['parry2'] = clip(ends(steps(keyed([(0, mk(KAMAE, x=0, y=45, ra=12, rr=20, sa=112)), (1.5, mk(DNP, x=4, y=42.5, ra=-14, rr=27, rs=3, sa=22, ss=16, pitch=8, sb=9, yaw=30, hp=8)), (3.2, mk(DNP, sa=-34, ss=42)), (4.6, mk(DNP, y=39, sa=-29, ra=-49)), (8.4, mk(DNP, x=6, y=40, sa=-24, ss=30)), (12.6, GUARD)], 14, lag=dict(hp=.4)),
    r=[(0, 15, 0), (2, 25, 0), (8, 25, 0), (12, 17, 0)], l=[(0, -19, -20), (3, -20, -40), (8, -20, -38), (13, -17, -24)], lift=.5), None, GUARD), fps=40)
OVH = mk(KAMAE, y=34.5, x=3, yaw=40, st=6, pitch=13, sb=12, ra=56, rr=28.5, rs=2, sa=204, ss=18, re=44, le=44, hp=8, hy=20)
C['parry3'] = clip(ends(steps(keyed([(0, mk(KAMAE, x=0, ra=14, rr=19, sa=112)), (1.5, mk(OVH, x=1.5, y=40, yaw=38, st=-2, pitch=8, sb=8, ra=44, rr=26.5, sa=160, ss=-6)), (4, OVH), (6.5, mk(OVH, y=34, x=4.5, yaw=46, st=12, ra=60, sa=208, ss=74)), (9, mk(OVH, y=38.5, x=4, yaw=40, st=4, ra=38, rr=25, sa=207, ss=132, re=34, le=34)), (12.4, mk(GUARD, sa=207, ss=180))], 14, lag=dict(hp=.4)),
    r=[(0, 15, 0), (1, 15, 0), (4.5, 27, 0), (9, 27, 0), (12.6, 17, 0)], l=[(0, -19, -18), (4, -23, -46), (8, -23, -46), (13, -17, -24)], lift=.6), None, GUARD), fps=40)

# ---- struck
C['hit2'] = clip(ends(steps(keyed([(0, mk(GUARD, y=46, x=5, yaw=28, pitch=2, sb=-16, st=16, hp=-24, hr=-8, two=.0, ra=-128, rr=22, rs=6, sa=-70, la=-140, lr=22, ls=-3, lopen=1., mood=1.)), (2.6, mk(GUARD, y=43, x=12, pitch=20, sb=8, st=8, hp=-10, two=0., ra=-96, rr=25, rs=7, sa=-44, la=-62, lr=24, ls=-4, lopen=1., mood=1.)), (5.2, mk(GUARD, y=35, x=16, pitch=33, sb=24, st=-2, hp=16, two=0., ra=-62, rr=26, rs=6, sa=-28, la=-50, lr=25, ls=-3, lopen=1., mood=1.)),
    (7.4, mk(GUARD, y=34, x=15.5, pitch=33, sb=27, st=-4, hp=26, two=0., ra=-62, rr=25, rs=5, sa=-22, la=-62, lr=23, ls=-3, lopen=1., mood=.9)), (11.4, mk(GUARD, y=41, x=6, pitch=14, sb=15, hp=14, ra=-52, rr=21, sa=8, two=.8, mood=.4)), (14.6, mk(GUARD, mood=0.))], 16, lag=dict(hp=.7, sa=.5, ra=.3)),
    r=[(0, 14, -14), (.4, 14, -14), (3.8, 36, 0), (8.4, 36, 0), (13, 17, 0)], l=[(0, -14, -36), (4, -15, -58), (8, -15, -56), (14, -17, -24)]), None, GUARD), dur=.36)
FO = mk(GUARD, y=42, x=-8, yaw=40, pitch=27, sb=33, st=-6, hp=30, hr=6, two=0., ra=-66, rr=25, rs=5, sa=-34, ss=8, la=-86, lr=14, ls=5, le=8, lopen=0., mood=1.)
C['hit3'] = clip(ends(steps(keyed([(0, mk(FO, y=46, x=-6, pitch=20, sb=24, hp=10, ra=-20, rr=25, sa=22)), (2.6, mk(FO, y=43, x=-12, pitch=29, sb=36, hp=26, ra=-48, sa=-10)), (5.6, mk(FO, y=36.5, x=-11, pitch=27, sb=35, hp=36, sa=-40)), (8, mk(FO, y=37, x=-9, pitch=24, sb=32, hp=32, hr=2, sa=-38, mood=.8)), (12, mk(GUARD, y=42.5, x=-3, pitch=9, sb=14, hp=14, ra=-54, rr=21, sa=2, two=.7, mood=.4)), (14.6, mk(GUARD, mood=0.))], 16, lag=dict(hp=.8, sa=.6, ra=.4)),
    r=[(0, 14, 0), (3, 14, 16), (4, 10, 0), (9.5, 10, 0), (13.4, 17, 0)], l=[(0, -16, 0), (.6, -16, 0), (4.4, -29, -8), (9, -29, -24), (14, -17, -24)]), None, GUARD), dur=.36)
# a hop backwards; the point never leaves the enemy
BK = mk(GUARD, y=45, x=-4, yaw=30, st=0, pitch=11, sb=10, ra=-20, rr=24, rs=-2, sa=6, ss=0, hp=3, hy=10, rk=18, lk=14)
def back():
    P = keyed([(0, mk(LOW, y=39.5, x=1, pitch=9, sb=11, sa=18)), (2, mk(BK, y=36.5, x=1, pitch=16, sb=15, ra=-34, rr=21, sa=12)), (5, mk(BK, y=46.5, x=-7, pitch=22, sb=10, ra=-10, rr=27, sa=-2, hp=0)), (9, mk(BK, y=49, x=-7, pitch=19, sb=16, ra=-14, rr=26, sa=2, hp=0)), (12, mk(BK, y=44, x=-5, pitch=8, sb=11, ra=-26, rr=22, sa=12)), (14.4, mk(BK, y=36, x=-3, pitch=14, sb=18, ra=-46, rr=20, sa=20)), (16, mk(BK, y=36.4, x=-3, pitch=13, sb=17, ra=-46, rr=20, sa=20)), (19.6, GUARD)], 21, lag=dict(hp=.4, sa=.3))
    a = lambda i, k: float(np.interp(i, [q[0] for q in k], [q[1] for q in k]))
    for i, d in enumerate(P):
        d.update(rfx=a(i, [(0, 19), (2.4, 19), (6, 21), (9, 20), (13.4, 17), (20, 17)]), rfy=10*np.sin(np.pi*np.clip((i-1.8)/12, 0, 1))**.8, rfp=a(i, [(0, 0), (2, -8), (3.4, -30), (6, 4), (9, 20), (13.4, 14), (15, 0), (20, 0)]), lfx=a(i, [(0, -19), (2.6, -19), (6, -15), (11.8, -21), (20, -17)]), lfy=10*np.sin(np.pi*np.clip((i-2.8)/9, 0, 1))**.8, lfp=a(i, [(0, -28), (3, -46), (7, -40), (11, -30), (14, -10), (20, -24)]))
    return clip(ends(P, None, GUARD), dur=.42, vel=-95.)
C['back'] = back()

# ---- he calls the wind
def gale():
    G = GUARD; low = dict(two=0., rs=5, re=10, drawn=1., saya=0., lopen=1.)
    CO = mk(G, y=38, x=-6, yaw=62, st=10, pitch=11, sb=16, ra=-124, rr=24, sa=16, ss=164, la=-128, lr=25, ls=-2, le=8, hp=2, hy=14, **low)
    PK = mk(G, y=39, x=9, yaw=2, st=-14, pitch=7, sb=-4, ra=-150, rr=28, sa=16, ss=172, la=8, lr=29, ls=-3, le=10, hp=-10, hy=6, **low)
    UPG = mk(PK, y=41.5, x=8, yaw=-6, st=-20, pitch=-3, sb=-13, ra=-146, sa=24, la=42, lr=29.5, hp=-15)
    P = keyed([(0, G), (2.2, mk(G, y=43, x=-2, yaw=44, st=0, ra=-74, rr=20, sa=0, ss=60, la=-92, lr=20, two=0., lopen=1., rs=4)), (5, CO), (6.6, mk(CO, y=39, x=-2, yaw=44, st=6, la=-92, lr=27)), (9, PK), (11.5, UPG), (15, mk(UPG, y=41.9, x=7, la=52, sb=-15, hp=-17)), (19.5, mk(G, y=43, x=4, yaw=22, st=-10, pitch=2, sb=2, ra=-104, rr=22, rs=5, sa=8, ss=100, two=0., la=10, lr=26, le=20, lopen=1., hp=0)),
        (23, mk(G, x=1, y=44.6, ra=-54, rr=20, sa=20, ss=24, la=-34, lr=21, two=.5)), (26, G)], 28, lag=dict(yaw=-.4, y=-.3, la=.3, sa=.4, hp=.8, hy=.6))
    steps(P, r=[(0, 17, 0), (5.4, 17, 0), (9, 34, 0), (17, 34, 0), (22, 17, 0)], l=[(0, -17, -24), (5, -17, -10), (9, -19, -54), (12, -19, -62), (19, -19, -44), (25, -17, -24)])
    return clip(ends(P, G, G), seg=[(9, .20), (7, .15), (12, .27)], ev=9)
C['gale'] = gale()
def gale0():
    S = STAND
    CO = mk(S, y=42, x=-5, yaw=58, st=22, pitch=9, sb=13, ra=-148, rr=26, rs=4, re=8, hp=4, hy=14, ropen=1.)
    PK = mk(S, y=41, x=7, yaw=10, st=-10, pitch=7, sb=-2, ra=6, rr=29, rs=-2, re=12, hp=-8, hy=8, ropen=1.)
    UPG = mk(PK, y=43.5, x=5, yaw=2, st=-18, pitch=-4, sb=-13, ra=42, rr=29.5, rs=0, hp=-15)
    P = keyed([(0, S), (2.2, mk(S, y=46.5, x=-2, yaw=42, st=12, ra=-108, rr=26, ropen=1.)), (5, CO), (6.8, mk(CO, y=42.5, x=-1, yaw=42, st=12, ra=-104, rr=28)), (9, PK), (11.5, UPG), (14.5, mk(UPG, y=44, x=4, ra=52, sb=-15, hp=-17)), (19, mk(S, y=47.6, x=2, yaw=22, st=0, sb=2, ra=10, rr=25, rs=2, re=20, ropen=1., hp=0)), (23, mk(S, y=49, x=0, sb=5, ra=-76, rr=25.5, ropen=.5, hp=6)), (26, S)], 28, lag=dict(yaw=-.4, y=-.3, ra=.3, hp=.8, hy=.6))
    steps(P, r=[(0, 5, 0), (5.2, 5, 0), (9, 28, 0), (16, 28, 0), (21, 5, 0)], l=[(0, -6, 0), (2, -6, 0), (5, -17, -6), (9, -17, -44), (12, -17, -54), (18, -17, -38), (24, -6, 0)])
    return clip(ends(P, S, S), seg=[(9, .20), (7, .15), (12, .27)], ev=9)
C['gale0'] = gale0()
# ---- after the cut: one flick, and then nothing at all
FL = mk(GUARD, F(17, -17, 0, -22), y=45, x=1, yaw=20, st=14, pitch=4, sb=5, two=0., ra=-58, rr=28, rs=7, re=10, sa=-44, ss=22, la=-96, lr=23, ls=-4, le=14, lopen=1., hp=12, hy=12)
C['chiburi'] = clip(ends(keyed([(0, GUARD), (3, mk(GUARD, y=46.5, x=-1, yaw=44, st=-2, two=0., ra=10, rr=19, rs=4, sa=84, re=34, la=-66, lr=19, le=20, hp=6)), (5.4, mk(GUARD, y=47.4, x=-2, yaw=54, st=4, pitch=0, sb=1, two=0., ra=62, rr=19, rs=7, sa=128, ss=10, re=48, la=-86, lr=22, lopen=1., hp=5)), (6.6, mk(FL, y=45.4, ra=2, rr=28, sa=28, sb=3)), (7.6, FL), (8.6, mk(FL, y=44.2, sa=-55, ra=-62, sb=7)), (10, mk(FL, sa=-43, ra=-57)),
    (17, mk(FL, sa=-45, ra=-58.5, y=44.7, hp=13)), (22, mk(GUARD, y=45.3, ra=-52, rr=22, sa=0, ss=8, two=.7, hp=8)), (24.6, GUARD)], 26, lag=dict(hp=.6, la=.4)), GUARD, GUARD), seg=[(6, .17), (3, .06), (9, .40), (8, .27)], ev=7)

# ---- how he stands when it is over
def zan1():     # stays down with his back half turned, a hand on the knee
    T = mk(SPLIT, y=33, x=12, yaw=-34, st=-20, pitch=17, sb=23, ra=-62, rr=26, rs=5, sa=-22, ss=6, re=12, two=0., la=-70, lr=21, ls=-1, le=26, lopen=0., hp=26, hy=-14, hr=0)
    P = keyed([(0, SPLIT), (4.5, mk(SPLIT, y=30.4, sb=28, hp=12)), (11, T), (16, mk(T, y=33.8, sb=18, hp=22, rr=25.5)), (20.5, mk(T, y=32.6, sb=24.5, hp=28)), (26, mk(GUARD, y=39.5, x=6, yaw=6, st=-10, pitch=11, sb=16, ra=-60, rr=23, rs=1, sa=-12, two=.6, hp=16, hy=4)), (32, GUARD)], 34, lag=SOFT)
    steps(P, r=[(0, 40, 0), (21.5, 40, 0), (28, 17, 0)], l=[(0, -24, -58), (12, -24, -64), (21, -24, -60), (31, -17, -24)], lift=.6)
    return clip(ends(P, SPLIT, GUARD), seg=[(5, .20), (16, .68), (13, .42)])
def zan2():     # gathers himself, the blade hangs, the head goes down
    T = mk(GUARD, y=48.5, x=2, yaw=30, st=4, pitch=4, sb=12, ra=-58, rr=27.5, rs=4, re=2, sa=-49, ss=6, two=0., la=-88, lr=26.5, ls=-1, le=2, lopen=1., hp=36, hy=16)
    P = keyed([(0, THR), (4, mk(THR, y=32.4, sb=22, x=19.5)), (9, mk(THR, y=39, x=12, yaw=20, st=12, pitch=14, sb=15, ra=-42, rr=27.5, sa=-30, la=-124, lr=25, hp=16)), (14.5, T), (18, mk(T, y=49.4, sb=7, hp=31, rr=26)), (22.5, mk(T, y=48.2, sb=14, hp=39)), (27.5, mk(GUARD, y=47.5, x=1, ra=-62, rr=22, sa=-14, two=.4, la=-66, lr=20, hp=16, sb=8)), (32, GUARD)], 34, lag=SOFT)
    steps(P, r=[(0, 44, 0), (5.5, 44, 0), (13, 11, 0), (24, 11, 0), (30, 17, 0)], l=[(0, -28, -64), (6, -28, -62), (9.5, -28, -48), (16, -9, -4), (24.5, -9, -4), (31, -17, -24)], lift=.7)
    return clip(ends(P, THR, GUARD), seg=[(5, .20), (18, .74), (11, .36)])
def zan3():     # lays the blade in the crook of his sleeve and draws it through
    T = mk(GUARD, y=43.5, x=4, yaw=34, st=2, pitch=6, sb=10, ra=-30, rr=16, rs=0, re=26, sa=10, ss=-6, two=0., la=-20, lr=17, ls=8, le=44, lopen=0., hp=18, hy=16)
    P = keyed([(0, END3), (3.5, mk(END3, y=35, x=15.5, ss=-50)), (9, T), (12, mk(T, y=43, sb=11)), (22.5, mk(T, y=44.8, x=1, yaw=50, st=12, sb=5, pitch=3, sa=15, ss=-10, hp=14, hr=-3)), (24.5, mk(T, y=45, x=1, yaw=48, st=8, sb=5, pitch=3, sa=24, hp=10)), (28.5, mk(GUARD, y=45.2, x=.5, two=.7, ra=-46, rr=19, sa=22, hp=7)), (32, GUARD)], 34, lag=dict(SOFT, hp=.8, y=0, x=0))
    steps(P, r=[(0, 37, 0), (4, 37, 0), (9.5, 19, 0), (25, 19, 0), (30, 17, 0)], l=[(0, -23, -52), (10, -23, -30), (24, -23, -26), (31, -17, -24)], lift=.7)
    crook = lambda J, i: J['nk']+J['Fn'][:, 0]*11.5-J['Fn'][:, 1]*9.5+np.array([5, 0, 3.])
    pin(P, 'l', lambda J, i: crook(J, i)+np.array([1.5, .2, 7.]), 4, 10, 23.5, 30)
    for i, d in enumerate(P): d['two'] = float(np.interp(i, [0, 26, 31], [0, 0, 1]))
    pin(P, 'r', lambda J, i: crook(J, i)+np.array([0, 2.2, 0])-J['sd']*np.interp(i, [10, 13, 16, 20, 22.5, 24], [10, 11, 20, 36, 44, 47]), 4, 10, 23, 28.5)
    return clip(ends(P, END3, GUARD), seg=[(4, .15), (7, .22), (12, .56), (11, .37)])
C['zan1'], C['zan2'], C['zan3'] = zan1(), zan2(), zan3()
def finish():
    for k in C.values():
        for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.); d.pop('F_', None)
finish()
