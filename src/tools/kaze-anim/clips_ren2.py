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
    P = keyed([(0, S), (4, mk(S, y=49.1, sb=5, hp=8, ra=-80, rr=24)), (9, dict(hp=-3, hr=-4, hy=16, sb=0, ra=-10, rr=15, rs=-3, re=44, la=-20, lr=15, ls=3, le=40, y=49.6)), (14, dict(hp=0, sb=2, re=52, le=52, st=4, yaw=50, hy=26)),
        (18, dict(hp=4, sb=1, re=80, le=80, y=49.4, st=6, yaw=54)), (21, dict(hp=17, sb=8, y=48.4, re=66, le=40, hr=0, yaw=52, hy=30)), (25, dict(hp=10, sb=4, hr=7, hy=10, re=40, st=8, y=48.9, yaw=44)), (29, dict(hp=6, sb=2, st=12, hy=4, hr=5, re=30, rr=19, ra=-10, rs=2, yaw=38)), (33, dict(ra=-30, rr=25, rs=5, re=20, st=6, hp=4, hr=0)),
        (37, mk(S, ra=-92, hp=9, sb=6, y=49.2, hy=14)), (41, S)], n, lag=SOFT)
    nk = lambda J: (J['nk'], J['Fn'][:, 0], J['Fn'][:, 1], J['Fn'][:, 2])
    def rt(J, i):     # right hand: throat, a pull outward, then over the shoulder with the loose end
        o, f, u, z = nk(J); a = o+f*9.2+z*3.0+u*.0; b = o+f*9.0+z*9.6-u*1.0; c = o+f*7.5+z*13.-u*2.; e = o-f*1.5+z*14.5-u*.5
        t = np.interp(i, [13, 14.5, 18, 20, 23, 25.5, 28, 30], [0, 0, 1, 1, 0.9, 2., 3., 3.]); k = int(min(t, 2)); v = sm(t-k); q = [a, b, c, e]; return q[k]*(1-v)+q[k+1]*v
    def lt(J, i):
        o, f, u, z = nk(J); a = o+f*9.8-z*2.6-u*.8; b = o+f*9.0-z*9.6-u*2.4; v = sm(np.clip((i-14.5)/3.5, 0, 1)); return a*(1-v)+b*v
    pin(P, 'r', rt, 5, 13, 29, 35)
    for i, d in enumerate(P): d['saya'] = 1-ramp(i, 5, 7, 27, 32); d['lopen'] = 0.
    for i, d in enumerate(P):
        if d['saya'] < 1:
            J = solve(d, B2); w = ramp(i, 5, 13, 21, 31); reach(d, 'l', J['koi']+J['sayad']*1.5, 1.); reach(d, 'l', lt(J, i), w); d['saya'] = 0.
    return clip(ends(P, S, S), seg=[(14, .95), (8, .5), (9, .75), (13, 1.1)])
C['scarf'] = scarf()
GU = mk(F(15, -21, 0, -34), y=43, x=4, yaw=30, pitch=17, sb=13, st=0, hp=13, hy=10, drawn=0., two=0., saya=1., ra=26, rr=25, rs=-5, re=34, le=26, ropen=1., rk=12, lk=14)
def gust():
    P = []
    for i in range(24):
        p = i/24; w = lambda k, o=0.: np.sin(2*np.pi*(k*p-o)); d = dict(REST, **GU); g = .62*w(1)+.38*w(2, .13); g2 = .62*w(1, .09)+.38*w(2, .27)
        d['x'] += 1.5*g; d['y'] -= 1.0*g; d['pitch'] += 2.2*g; d['sb'] += 1.6*g2; d['hp'] += 2.6*g2; d['ra'] += 3.*g2; d['rr'] -= .8*g; d['re'] += 4*g2; d['st'] += 1.5*g2; d['yaw'] += 1.2*g; d['lfp'] -= 4*g; P.append(d)
    return clip(P, loop=True, dur=1.5, vel=165.)
C['gust'] = gust()
C['gustin'] = clip(ends(steps(keyed([(0, STAND), (3, mk(GU, x=-1.5, y=48, pitch=-3, sb=2, hp=4, ra=-40, rr=20, re=30)), (7, mk(GU, x=4, y=43.6, pitch=15, sb=13)), (10, GU)], 11, lag=dict(ra=.4, hp=.6)), r=[(0, 5, 0), (6, 15, 0)], l=[(0, -6, 0), (1, -6, 0), (5, -21, -20), (8, -21, -34)]), STAND, GU), dur=.42, vel=110.)
C['gustout'] = clip(ends(steps(keyed([(0, GU), (4, mk(GU, x=1, y=46, pitch=7, sb=8, ra=-10, rr=20, re=30, hp=8)), (9, mk(STAND, ra=-92, y=49, sb=5.5, hp=7)), (13, STAND)], 14, lag=dict(ra=.4, hp=.8)), r=[(2, 15, 0), (8, 5, 0)], l=[(5, -21, -34), (11, -6, 0)]), GU, STAND), dur=.62, vel=20.)
def finish():
    for k in C.values():
        for d in k['poses']: d.setdefault('mood', 0.); d.setdefault('gourd', 0.); d.pop('F_', None)
finish()
