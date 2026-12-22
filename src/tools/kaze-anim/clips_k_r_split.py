"""Ren with the bamboo splitter. It is too heavy to hold up, so he lets it lie behind him; every cut starts in the back heel,
goes through the hips, and then the blade takes him along. Tools for all three handed-over weapons live here too."""
from clips_arms import LOOKS as _L
from clips_ren import *
from clips_ren import C as C0
from clips_ren2 import reach
from cam import project
sm = lambda u: u*u*(3-2*u)
def still(d, **k): return mk(d, **{q: d[q]+v for q, v in k.items()})   # the same drawing a breath later
def tk(keys, n, lag=None, up=1.):
    """keyed, but feet are laid down as footprints: the same place twice is planted, another place is a step through the air.
    rw / lw in a key = which way that foot points in the world (for turns). Turns may run past 360, they are wound back at the end."""
    keys = sorted(((t, dict(d)) for t, d in keys), key=lambda q: q[0]); full = []; cur = dict(REST)
    for t, d in keys: cur = dict(cur, **{q: v for q, v in d.items() if q not in ('rw', 'lw')}); full.append((t, dict(cur, **d)))
    P = keyed([(t, {q: v for q, v in d.items() if q not in ('rw', 'lw')}) for t, d in keys], n, lag=lag or {})
    turn = any('rw' in d or 'lw' in d for _, d in keys)
    for s, sg in (('r', 1), ('l', -1)):
        wy = lambda d: d.get(s+'w', d['yaw']*.35+sg*d[s+'fa'])
        for i, d in enumerate(P):
            j = max([q for q in range(len(full)) if full[q][0] <= i] or [0]); a = full[j]; b = full[min(j+1, len(full)-1)]
            u = 0. if b[0] <= a[0] else min(1., (i-a[0])/(b[0]-a[0])); e = sm(u); A, B = a[1], b[1]
            for q in ('fx', 'fz', 'fp', 'fy'): d[s+q] = A[s+q]+(B[s+q]-A[s+q])*e
            dx = abs(B[s+'fx']-A[s+'fx'])+abs(B[s+'fz']-A[s+'fz'])
            if dx > 1. and A[s+'fy'] < .5 and B[s+'fy'] < .5: d[s+'fy'] = up*min(6., .7+.12*dx)*np.sin(np.pi*u); d[s+'fp'] -= 14*np.sin(np.pi*u)*(1-.7*u)*min(1, dx/12)
            if turn: d['_'+s] = wy(A)+(wy(B)-wy(A))*e
    if turn:
        for d in P:
            r, l = d.pop('_r'), d.pop('_l'); k = 360*np.round(d['yaw']/360.) if abs(d['yaw']) > 200 else 0.
            d['yaw'] -= k; d['hy'] -= k; d['rfa'] = r-k-d['yaw']*.35; d['lfa'] = -(l-k-d['yaw']*.35)
    for d in P:
        # hands told where to be in the world, for turns: hh heading (0 = at him, 90 = at us), hq reach, he up or down, hw how strongly. qh.. the same for the left
        for s, k in (('r', 'h'), ('l', 'q')):
            w, h, r, e = (d.pop(k+c if k == 'h' else 'q'+c, 0.) for c in ('w', 'h', 'q', 'e'))
            if w > .01: J = solve(d); reach(d, s, J['nk']-np.array([0, 5., 0])+r*np.array([np.cos(h*D2R)*np.cos(e*D2R), np.sin(e*D2R), np.sin(h*D2R)*np.cos(e*D2R)]), min(1., w))
        w, q = d.pop('pw', 0.), d.pop('pd', 0.)
        if w > .01: J = solve(d); reach(d, 'l', J['rwr']+J['sd']*q, min(1., w))      # left palm laid on the weapon, q along it from the right hand
    return P
def fit(C, L, X=121., Y=149.):
    """nothing may leave the sheet of paper the game cuts the drawing from: turn the weapon out of the plane less, then bring the lens back"""
    w = L['weapon']; ln = L['blade']+(3.6 if w == 'katana' else 0); bk = L.get('butt', 42.) if w == 'spear' else 0
    for c in C.values():
        for d in c['poses']:
            for _ in range(60):
                J = solve(dict(REST, **d), L['B']); g = J['rwr']+unit(J['rwr']-J['rel'])*1.9; q = [project(g+J['sd']*ln, dict(REST, **d))]+([project(g-J['sd']*bk, dict(REST, **d))] if bk else [])
                m = max(max(abs(p[0])/X, p[1]/Y) for p in q)
                if m <= 1.: break
                if d.get('lens', .5) > .3: d['lens'] = d.get('lens', .5)-.05
                elif abs(np.sin(d['ss']*D2R)) > .15 and q[0][0] > 0 and d['ss'] > 0: d['ss'] -= 3.
                else: d['rr'] -= 1.
    return C
def mirror(d):
    """the same stance looking the other way, for a move that ends behind the enemy"""
    w = lambda s, sg: 180-(d['yaw']*.35+sg*d.get(s+'fa', REST[s+'fa']))
    return dict(d, x=-d['x'], yaw=180-d['yaw'], st=-d['st'], hy=180-d['hy'], rfx=-d['rfx'], lfx=-d['lfx'], rfz=-5., lfz=5., ra=-180-d['ra'], la=-180-d['la'] if 'la' in d else -105., sa=180-d['sa'] if d['sa'] > 0 else -180-d['sa'], rw=w('r', 1), lw=w('l', -1), ss=20., grip=max(d['grip'], -12.))
def ends(P, a=None, b=None):
    for i, q in ((0, a), (-1, b)):
        if q is not None: P[i] = tk([(0, q)], 1)[0]
    return P
def go(keys, nw, na, nr, w, a, r, first=None, last=None, lag=None, **k):
    """a strike: windup, active, recovery. The drawing at frame nw is the contact."""
    return clip(ends(tk(keys, nw+na+nr, lag), first, last), seg=[(nw, w), (na, a), (nr, r)], ev=nw, **k)
def qk(keys, n, T, first=None, last=None, lag=None, **k): return clip(ends(tk(keys, n, lag), first, last), dur=T, **k)
def finish(C):
    for c in C.values():
        c['poses'] = [dict(d) for d in c['poses']]
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d['drawn'] = 1.; d['saya'] = 0.; d.pop('F_', None)
    return C
def drop(d, *q): return {k: v for k, v in d.items() if k not in q}
def alive(base, n, a=1., sway=0., **k):
    """standing still is work: a slow breath from the hips up, the weapon a beat behind"""
    out = []
    for i in range(n):
        p = 2*np.pi*i/n; b = np.sin(p); b2 = np.sin(p-.8); b3 = np.sin(p-1.5); d = tk([(0, base)], 1)[0]
        d['y'] -= .9*a*(1-np.cos(p))*.5; d['x'] += sway*b; d['pitch'] += .6*a*b; d['sb'] -= 1.7*a*b2; d['st'] += .8*a*b2; d['ra'] += 1.3*a*b3; d['sa'] += k.get('sa', 1.6)*a*b3; d['la'] += 1.6*a*b3; d['hp'] += 1.3*a*b3; out.append(d)
    return out
import gaits
LB = _L['r_split']
LEGS = lambda q: q in ('x', 'y', 'z', 'rk', 'lk') or q.startswith(('rf', 'lf'))
def carried(G, P, S, T, held, base, o):
    """the same legs under every weapon; o says what this one does to his back and arms, on the two waves of the stride"""
    n = len(P); keep = {k: v for k, v in G.items() if k in REST and not LEGS(k)}; keep.update(cam=G.get('cam', 14.), lens=.5)
    for i, d in enumerate(P): p = i/n; w = (np.cos(2*np.pi*(p-.03)), np.sin(2*np.pi*(p-.03)), np.cos(4*np.pi*(p-.14))); d.update(keep); d.update(base(*w)); d.update({k: float(v(*w) if callable(v) else v) for k, v in o.items()})
    return clip(P, loop=True, stride=S, stance=.265 if held is RUNHELD else .60, dur=T, vel=S/T, at=gaits.picks(n, held, T))
WALKHELD = [(0., 1.35), (.125, 1.), (.27, 1.), (.40, 1.05)]; RUNHELD = [(0., 1.5), (.115, 1.), (.27, 1.35), (.40, 1.05)]
def stalker(G, hy=10, **o):
    """low and quiet: the hips ride level, the feet are put down and stay down, the weapon does not move"""
    P = gaits.walker(LB['B'], S=100., x0=.29, y=((0., 45.), (.12, 44.4), (.30, 45.2), (.42, 45.4)), lift=.72, heel=5., body=lambda p, d: {})
    return carried(G, P, 100., .95, WALKHELD, lambda c, s, c2: dict(yaw=G['yaw']*.5+18-6*c, pitch=21+c2, sb=15, st=G['st']*.6+5*c, roll=1.1*s, hp=3, hy=hy, ra=G['ra']+1.2*c2, sa=G['sa']+1.2*s), o)
def runner(G, S=206., T=.92, **o):
    """leaning from the ankles, the weapon trailing low with some give in the wrist"""
    P = gaits.runner(LB['B'], S=S, x0=14., body=lambda p, d: {})
    return carried(G, P, S, T, RUNHELD, lambda c, s, c2: dict(yaw=24-6*c, pitch=33+2*c2, sb=9+2*c2, st=2+10*c, sr=0., roll=1.6*s, hp=0., hy=10., hr=0.), o)
def sh(d, dx): return still(d, x=dx, rfx=dx/1.15, lfx=dx/1.15)      # the whole man moved over, so a long weapon still fits the paper
def sw(d):
    """the same legs, left foot leading"""
    d = dict(d); f = [k for k in ('fx', 'fy', 'fp', 'fa', 'k')]
    for k in f:
        a, b = d.get('r'+k, REST['r'+k]), d.get('l'+k, REST['l'+k]); d['r'+k], d['l'+k] = b, a
    return d
def moves(G, A, J0, JT, JF, GD, left=False):
    """what the body does when it is not striking. A = where the weapon goes in each of them, J0 JT JF = leaving the ground, tucked, falling"""
    c = {}; a = lambda k, d, **o: mk(G, d, A[k], o); q_ = sw if left else (lambda d: d)
    c['jump'] = qk([(0, a('sink', q_(dict(F(17, -20, 0, -40), y=26, x=-3, yaw=36, st=-10, pitch=34, sb=20, hp=-8, lens=.5)))), (1.6, J0), (4, still(J0, y=1)), (8, JT), (14, still(JT, y=.6, sb=3)), (22, JF)], 23, 23/40, None, JF)
    c['land'] = qk([(0, mk(JF, q_(F(18, -18, 0, -20)), y=36)), (1.4, a('slam', q_(dict(F(27, -24, 0, -58, 10, 20), y=18, x=2, yaw=34, st=-6, pitch=36, sb=30, hp=10, rk=34, lk=30, lens=.55)))), (4.4, a('slam', q_(dict(F(27, -24, 0, -56, 10, 20), y=18.6, x=2, yaw=34, st=-6, pitch=36, sb=28, hp=6, rk=34, lk=30, lens=.55)))), (10, G)], 11, 11/34, None, G)
    LO = a('low', dict(F(46, -34, 0, -72, 4, -8), y=19, x=8, yaw=22, st=-4, pitch=58, sb=16, hp=-16, rk=34, lk=4, lens=.65))
    c['dodge'] = qk([(0, mk(G, y=28, pitch=34)), (2.4, LO), (12, still(LO, y=-1, sb=3)), (16, mk(G, {} if left else F(36, -34, 0, -40), y=27, x=6, pitch=36, sb=18)), (20, G)], 21, .42, None, G, vel=300)
    P0 = a('draw', q_(dict(F(26, -32, 0, -40, 8, 14), y=24, x=-8, yaw=64, st=-26, pitch=42, sb=18, hp=-10, rk=26, lk=26, lens=.5)))
    P1 = a('pass', dict(F(47, -34, 0, -70, 6, -10), y=23, x=12, yaw=-8, st=24, pitch=46, sb=14, hp=-10, rk=24, lk=4, lens=.65)); P2 = a('past', dict(F(47, -34, 0, -70, 6, -10), y=21, x=14, yaw=-22, st=26, pitch=46, sb=18, hp=-6, rk=26, lk=4, lens=.65))
    M = mirror(G); T = a('turn', dict(F(18, -16, -16, -30, 0, 0), y=26, x=2, yaw=84, st=10, pitch=26, sb=18, hy=130, hp=4, rw=70, lw=60)); w = lambda d: dict(d, rw=d['yaw']*.35+d['rfa'], lw=d['yaw']*.35-d['lfa'])
    c['dash'] = clip(ends(tk([(0, w(P0)), (1.6, w(still(P0, y=-1))), (3, w(P1)), (4, w(P2)), (10, w(still(P2, y=-.8, sb=2))), (14, T), (17, mk(M, y=M['y']-5, sb=M['sb']+8)), (21, M)], 22), None, M), seg=[(8, .16), (14, .26)], vel=200)
    H1 = a('hurt', q_(dict(F(20, -32, 26, 0, 12, 14), y=36, x=-13, yaw=48, st=8, pitch=-26, sb=-26, hp=-30, hr=8, hy=14, rk=14, lk=30, mood=1., lens=.45))); H2 = a('fold', q_(dict(F(18, -33, 0, 0, 10, 16), y=28, x=-13, yaw=44, st=-8, pitch=26, sb=30, hp=26, rk=26, lk=30, mood=1.)))
    c['hit'] = qk([(0, mk(H1, y=38, x=-8, sb=-18, hp=-20)), (1, H1), (5, still(H1, y=-1.4, sb=-4, hp=-6)), (8, H2), (10, still(H2, y=-.8)), (15, dict(G, mood=0.))], 16, .36, None, G)
    c['guardin'] = clip(ends(tk([(0, G), (1.4, still(GD, x=-3, y=-2)), (4, GD)], 5), G, GD), fps=60); c['guard'] = clip(alive(GD, 20, 1., .3, sa=.6), fps=16, loop=True)
    K = still(GD, x=-12, y=1, pitch=-26, sb=-8, hp=8, st=-6, sa=A.get('jolt', 0)); K = mk(K, F(GD['rfx'], GD['lfx']-2, -6, 24, GD['rfa'], GD['lfa']) if left else F(GD['rfx']-2, GD['lfx'], 24, -6, GD['rfa'], GD['lfa']), mood=1., lens=.6)
    c['block'] = clip(ends(tk([(0, K), (1, still(K, x=-2.5, y=-1.5, pitch=-4)), (4.4, still(K, x=-3, y=-3)), (7, still(GD, x=-3, y=-3, sb=8, hp=8)), (10, dict(GD, mood=0.))], 11), None, GD), fps=36)
    return c
def dying(G, A, kneel, left=False):
    """thrown back, he catches himself on what he carries, hangs there, and lets go"""
    q_ = sw if left else (lambda d: d); H1 = mk(G, q_(dict(F(20, -32, 28, 0, 12, 14), rk=14, lk=30)), y=37, x=-12, yaw=48, st=8, pitch=-26, sb=-28, hp=-32, hr=8, hy=14, mood=1.); H1.update(A['hurt'])
    E = mk(G, F(-33, -38, -86, -88, 1, 1), y=9.6, x=17, yaw=18, st=-6, pitch=85, sb=3, hp=85, rk=16, lk=8, mood=1., lens=.5, la=-40, lr=14, ls=2, rs=6, ra=-6, rr=26.5, sa=-1, ss=0, two=0.); E.update(A.get('lie', {}))
    M = mk(E, F(-24, -31, -84, -86, 1, 1), y=21, x=4, pitch=52, sb=22, hp=58, ra=-30, rr=25, sa=-30); M.update(A.get('tip', {}))
    S = mk(G, q_(F(20, -26, 0, -20)), y=33, x=-4, yaw=44, st=-4, pitch=24, sb=26, hp=28, mood=1.); S.update({k: v for k, v in kneel.items() if k in ('ra', 'rr', 'rs', 're', 'sa', 'ss', 'la', 'lr', 'ls', 'le', 'two', 'grip', 'lopen', 'pw', 'pd')})
    k = [(0, still(H1, y=2, x=4, sb=8)), (1.5, H1), (6, still(H1, y=-1.5, sb=-3, hp=-5)), (10, S), (12.5, still(S, y=-1.5)), (15.5, still(kneel, y=-1.6, sb=5)), (18, kneel), (29, still(kneel, y=-.9, sb=4, hp=10)), (32.5, M), (35, E), (36.4, mk(E, y=9., pitch=83)), (38.5, E), (43, still(E, y=-.2))]
    return clip(tk(k, 44, up=.6), fps=30, hold=True)
def rooted(P, X, a, b, back=False):
    """between drawings a and b the weapon stands in the ground at X: whatever the hands do, it goes through that spot"""
    for i in range(a, b+1):
        d = P[i]; J = solve(d); g = J['rwr']; q = np.degrees(np.arctan2(-g[1], X-g[0])); q = q+180 if back else q; d['sa'] = q if q <= 180 else q-360; d['ss'] = 0.
    return P
# ------------------------------------------------------------------ the splitter
LOOKS = dict(r_split=_L['r_split']); C = {}
B = mk(GUARD, two=1., grip=7., hy=8, drawn=1., saya=0., lopen=0., la=-60, lr=20, ls=0, le=16, lens=.5, cam=14.)
one = dict(two=0., lopen=1.)
# the stance: long and low, the blade asleep on the ground behind him
G = mk(B, F(29, -34, 0, -24, 8, 18), y=32, x=3, yaw=42, st=-14, pitch=28, sb=16, ra=-140, rr=27, rs=4, sa=-150, ss=6, hp=2, re=12, le=14, rk=26, lk=20, la=-34, lr=22, ls=-4, two=0., lopen=.6)
COIL = mk(G, F(24, -34, 14, 0, 10, 20), y=26, x=-14, yaw=70, st=-28, pitch=30, sb=18, ra=-150, rr=27, rs=2, sa=-157, ss=-14, hp=-6, rk=28, lk=34, la=6, lr=27, ls=-3, le=8, **one)
RIP = mk(B, F(43, -34, 0, -62, 6, -4), y=29, x=4, yaw=14, st=10, pitch=26, sb=8, ra=-34, rr=28.4, rs=2, sa=-24, ss=4, hp=2, rk=16, lk=6, lens=.6)
SKY = mk(B, F(45, -33, 0, -68, 6, -6), y=32, x=14, yaw=-8, st=18, pitch=22, sb=-16, ra=50, rr=28.4, rs=2, sa=56, ss=2, hp=-18, re=30, le=30, lens=.5, rk=14, lk=6)
BACK = mk(B, F(30, -24, 22, -10, 6, 10), y=38, x=-12, yaw=50, st=-24, pitch=-18, sb=-24, ra=112, rr=20, rs=-2, sa=214, ss=8, hp=14, re=50, le=44, rk=20, lk=40, lens=.55)
DROP = mk(B, F(48, -34, 0, -66, 4, -8), y=28, x=10, yaw=8, st=10, pitch=38, sb=14, ra=6, rr=28.4, rs=0, sa=2, ss=2, hp=2, rk=14, lk=6, lens=.6)
STUCK = mk(B, F(48, -34, 0, -70, 4, -8), y=22, x=17, yaw=-2, st=14, pitch=48, sb=24, ra=-52, rr=28, rs=2, sa=-30, ss=12, hp=8, rk=26, lk=4, lens=.65)
# the flat one: wound right round, then thrown out to the end of one arm
FLAT = mk(B, F(46, -34, 0, -66, 8, -10), y=26, x=8, yaw=-22, st=40, pitch=30, sb=16, ra=-10, rr=28.4, rs=10, sa=-4, ss=30, hp=2, rk=24, lk=6, la=170, lr=28, ls=-6, le=10, lens=.65, **one)
GONE = mk(FLAT, F(46, -34, 0, -70, 8, -12), y=22, x=13, yaw=-44, st=30, pitch=34, sb=20, ra=-26, rr=28, rs=-8, sa=10, ss=-36, la=150)
# guard: the blade is a door and he stands behind it, palm on the flat, shoulder in
WALL = mk(B, F(22, -38, 0, -30, 8, 14), y=28, x=-2, yaw=50, st=-22, pitch=34, sb=10, ra=14, rr=22, rs=-6, sa=-80, ss=-4, hp=4, hy=10, re=40, le=20, rk=26, lk=16, two=0., lopen=1., la=-30, lr=24, pw=1., pd=27.)
# in the air
FALLZ = mk(B, F(21, -20, -14, -56, 10, 6), y=50, x=0, yaw=34, st=-12, pitch=16, sb=10, ra=-122, rr=25, rs=2, sa=-160, ss=-8, hp=8, la=14, lr=26, ls=-5, rk=26, lk=16, **one)
TUCK = mk(FALLZ, F(24, -17, -4, -72, 31, 19), y=51, pitch=30, sb=22, ra=-146, rr=27, sa=-176, la=34, lr=26, hp=-4, rk=30)

BOW = mk(BACK, F(27, -20, -6, -70, 31, 15), y=57, x=-2, pitch=-16, sb=-28, yaw=44, ra=116, sa=222, hp=8, rk=26, lk=8)
C['slash1'] = go([(0, G), (3, COIL), (5.6, still(COIL, y=-1, st=-3)), (7, mk(RIP, F(40, -34, 0, -50), sa=-40, ra=-46, y=28)), (8, mk(RIP, sa=6, ra=-6, y=32)), (9, mk(SKY, y=31, ra=30, sa=32)), (10, SKY), (18, still(SKY, y=-1, sb=-3, sa=5)), (22, mk(SKY, F(36, -33, 0, -40), y=35, x=4, pitch=8, sb=-4, ra=84, rr=24, sa=120)), (26, mk(G, F(31, -34), ra=-96, rr=22, sa=-100, y=35, st=0)), (29, G)], 7, 5, 18, .17, .10, .36, G, G)
C['slash2'] = go([(0, mk(SKY, F(38, -30, 0, -40), y=35, x=4, sa=100, ra=80, rr=25, pitch=4)), (3, BACK), (5.8, still(BACK, y=-1.6, sb=-4, sa=6)), (7, DROP), (8, mk(STUCK, y=26, ra=-30, sa=-12, x=15)), (9, STUCK), (18, still(STUCK, y=-.7, sb=2)), (22, mk(STUCK, F(40, -34, 0, -50), y=27, x=8, pitch=38, ra=-66, sa=-70, sb=20)), (26, mk(G, F(30, -34), ra=-104, sa=-120, y=33)), (29, G)], 7, 5, 18, .17, .10, .38, None, G)
C['slash3'] = go([(0, mk(STUCK, F(40, -30, 0, -40), y=28, x=8, yaw=-20, rw=6, lw=0, hw=1, hh=10, hq=30, he=-30, sa=-20, ss=0)),
    (2, mk(STUCK, F(26, -8, -30, 0, 4, -2), y=33, x=2, yaw=-100, st=20, pitch=14, sb=16, hy=-30, hp=6, rw=-60, lw=-90, hw=1, hh=-45, hq=28, he=-34, sa=0, ss=-50)),
    (4, mk(STUCK, F(-10, 12, 0, -30, -5, 6), y=33, x=0, yaw=-200, st=20, pitch=14, sb=16, hy=-170, hp=6, rw=-200, lw=-190, hw=1, hh=-150, hq=28, he=-34, sa=0, ss=-155)),
    (6, mk(COIL, F(22, -26, 0, -10), y=27, x=-8, yaw=-286, st=-26, pitch=26, sb=18, hy=-345, rw=-340, lw=-330, hw=1, hh=-215, hq=29, he=-34, sa=0, ss=-222, la=20, **one)),
    (8, mk(COIL, F(22, -28, 0, -10), y=25, x=-10, yaw=-284, st=-30, pitch=28, sb=20, hy=-350, rw=-340, lw=-330, hw=1, hh=-208, hq=29, he=-34, sa=0, ss=-216, la=10, **one)),
    (9, mk(FLAT, yaw=-352, hy=-352, st=20, rw=-352, lw=-366, hw=.4, hh=-320, hq=30, he=-14, ss=-330, sa=-4)), (10, mk(FLAT, yaw=-382, hy=-352, rw=-352, lw=-372, hw=0, hh=-350, hq=30, he=-8, ss=-362, sa=2)), (11.4, mk(GONE, yaw=-404, hy=-352, rw=-352, lw=-376, ss=-418, hw=0, hh=-360, hq=30, he=-8)),
    (22, still(mk(GONE, yaw=-404, hy=-352, rw=-352, lw=-376, ss=-418, hw=0, hh=-360, hq=30, he=-8), y=-.8, sb=2, la=-5)), (27, mk(G, F(36, -34, 0, -40), y=31, x=6, yaw=-350, st=6, hy=-352, rw=-350, lw=-366, hw=0, ra=-66, rr=24, ss=-368, sa=-90, two=.4)), (33, mk(G, yaw=G['yaw']-360, hy=G['hy']-360, ss=G['ss']-360, rw=G['yaw']*.35+8-360+4, lw=G['yaw']*.35-18-360+2, hw=0))], 9, 5, 20, .26, .12, .52, None, G)
C['heavy'] = go([(0, G), (4, mk(COIL, y=24, x=-10)), (7, still(COIL, y=-3, x=3, st=-3, pitch=6)), (9, mk(BOW, F(30, -38, -20, -76, 6, 4), y=48, x=2, pitch=8, sb=-6, ra=30, rr=26, sa=60, two=1.)), (11.5, BOW), (16.5, still(BOW, y=1.6, sb=-5, sa=10, pitch=-3)), (18, mk(DROP, F(34, -36, 6, -70, 14, 10), y=45, x=6, ra=70, sa=84, pitch=18, sb=2)),
    (19, DROP), (20, mk(STUCK, y=23, ra=-34, sa=-16)), (21, mk(STUCK, y=19.5, sb=28)), (24, STUCK), (34, still(STUCK, y=-1, sb=2)), (39, mk(STUCK, F(40, -34, 0, -50), y=27, x=8, pitch=38, ra=-66, sa=-70, sb=20)), (43, mk(G, F(31, -34), ra=-104, sa=-120)), (46, G)], 19, 5, 23, .48, .12, .58, G, G)
SCOOP = mk(RIP, F(50, -34, 0, -70, 4, -8), y=23, x=12, yaw=4, st=16, pitch=44, sb=12, ra=-30, sa=-18, ss=4, hp=-4)
HEAVE = mk(SCOOP, y=25, x=16, yaw=-10, st=22, pitch=30, sb=2, ra=26, sa=34, hp=-12, ss=4)
C['counter'] = go([(0, mk(COIL, y=31, x=-4)), (2.6, mk(COIL, y=24)), (3.6, still(COIL, y=-3, st=-3)), (5, SCOOP), (6, mk(HEAVE, ra=4, sa=8)), (7, HEAVE), (9, still(HEAVE, y=-.6, sa=4)), (17, still(HEAVE, y=-1.2, sb=-2, sa=5)), (22, mk(G, F(36, -34, 0, -40), y=31, x=7, yaw=20, st=0, ra=-40, rr=25, sa=-20)), (25, mk(G, F(31, -34), ra=-104, sa=-120)), (27, G)], 5, 5, 18, .10, .12, .36, None, G)
C['airslash'] = go([(0, mk(BOW, y=54)), (2.6, still(BOW, y=-2, sb=-4)), (4, mk(DROP, F(20, -30, -14, -76, 14, 14), y=50, x=2, pitch=30, sb=12)), (5, mk(DROP, F(18, -26, -20, -70, 14, 12), y=50, x=4, pitch=40, sb=22, ra=-46, sa=-50)), (6, mk(DROP, F(22, -16, 0, -60, 20, 12), y=50, x=3, pitch=46, sb=26, ra=-100, rr=27, sa=-166, hp=14)),
    (12, mk(DROP, F(22, -15, 0, -58, 18, 10), y=50, x=3, pitch=44, sb=26, ra=-104, rr=27, sa=-172, hp=14)), (18, FALLZ)], 4, 4, 11, .07, .08, .24, None, FALLZ)
C['guardidle'] = clip(alive(G, 28, 1.3, .7, sa=.5), fps=16, loop=True)
C['stalk'] = stalker(G, ra=-126, rr=25, rs=4, sa=lambda c, s, c2: -144+1.6*c2, la=lambda c, s, c2: -56+12*c, lopen=.4)
C['runsword'] = runner(mk(G, two=0.), ra=lambda c, s, c2: -132-5*c, rr=27, rs=4, sa=lambda c, s, c2: -149+5*c2, ss=-6, pitch=lambda c, s, c2: 34+3*c2, la=lambda c, s, c2: -80+42*c, lr=19.5, ls=-3, le=0, lb=1.8, lopen=.3, re=10)
J0 = mk(FALLZ, F(-2, -26, -40, -78, 5, 2), y=51, x=9, yaw=16, st=12, pitch=26, sb=-14, hp=-20, ra=-118, rr=28, sa=-128, la=54, lr=28, le=10)
AR = dict(
    sink=dict(ra=-128, rr=24, sa=-168), slam=dict(ra=-60, rr=26, rs=8, sa=-168, ss=14, two=0., la=-150, lr=25, ls=-6, lopen=1.), low=dict(ra=-168, rr=28, rs=6, sa=-176, ss=8, two=0., la=-40, lr=26, ls=-3, le=10, lopen=1.),
    draw=dict(ra=-150, rr=26, rs=2, sa=-166, ss=-10), past=dict(ra=16, rr=28, rs=-6, sa=34, ss=-20, two=0., la=168, lr=27, ls=-6, lopen=1.), turn=dict(ra=-60, rr=24, rs=6, sa=-74, ss=10, two=.6),
    hurt=dict(ra=-96, rr=26, rs=8, sa=-128, ss=-6, two=0., la=24, lr=26, ls=-8, lopen=1.), fold=dict(ra=-100, rr=22, rs=2, sa=-136, ss=-8, two=.5, la=-70, lr=18))
AR['jolt'] = -14
AR['pass'] = dict(ra=-10, rr=28.4, rs=8, sa=-4, ss=6, two=0., la=172, lr=27, ls=-6, lopen=1.)
C.update(moves(G, AR, J0, TUCK, FALLZ, WALL))
KNEEL = mk(G, F(24, -22, 0, -80, 6, 8), y=25, x=0, yaw=36, st=-6, pitch=18, sb=30, hp=34, ra=-18, rr=25, rs=0, re=26, sa=-88, ss=0, two=1., grip=6.5, rk=22, lk=14, mood=1.)
C['dead'] = dying(G, dict(hurt=AR['hurt'], tip=dict(ra=-28, sa=-50)), KNEEL); rooted(C['dead']['poses'], 27, 10, 29)
FLING = mk(WALL, F(36, -33, 0, -50, 8, 0), y=31, x=8, yaw=6, st=20, pitch=24, sb=-6, ra=34, rr=28, rs=6, sa=66, ss=20, hp=-6, pw=0., la=-140, lr=24, ls=-4, lens=.6)
C['parry'] = clip(ends(tk([(0, mk(WALL, x=1, sa=-60, pw=0.)), (1, mk(FLING, ra=6, sa=0)), (2, FLING), (7.4, still(FLING, y=-.7, sa=5, sb=-3)), (10.4, mk(G, F(33, -34), y=33, x=5, ra=-60, rr=23, sa=-70, two=.6)), (13, G)], 14), None, G), fps=40)
# the wind: the blade goes behind, the open hand goes out, one line from the tip through his back to the palm
CHAMB = mk(G, F(20, -34, 10, 0, 8, 20), y=26, x=-13, yaw=26, st=-34, pitch=20, sb=20, ra=-34, rr=22, rs=6, sa=-36, ss=10, la=-150, lr=16, ls=-6, le=30, hp=0, rk=24, lk=34, **one)
PALM = mk(G, F(47, -34, 0, -68, 6, -6), y=25, x=9, yaw=22, st=30, pitch=34, sb=6, ra=-158, rr=28, rs=4, sa=-164, ss=-10, la=8, lr=28.4, ls=0, le=8, hp=-6, rk=22, lk=6, lens=.7, **one)
C['gale'] = clip(ends(tk([(0, G), (3.6, CHAMB), (7.4, still(CHAMB, y=-1.6, st=-3)), (9, PALM), (15, still(PALM, y=-.8, la=3)), (20, still(PALM, y=.6, la=8, sb=-3)), (24, mk(G, F(33, -34), x=5, y=33, la=-20, lr=24, **one)), (27, G)], 28), G, G), seg=[(9, .20), (7, .15), (12, .27)], ev=9)
# afterwards: he stays down over it, leans on it to get up, and pulls it free
END = {k: v for k, v in C['heavy']['poses'][34].items()}
LEAN = mk(STUCK, y=29, x=14, yaw=12, st=4, pitch=26, sb=30, ra=-40, rr=24, sa=-54, hp=34, lens=.5, re=26)
Z = tk([(0, END), (4, still(END, sb=2, hp=6)), (10, LEAN), (14, still(LEAN, y=-1.2, sb=4, hp=6)), (19, still(LEAN, y=1.4, x=-1, sb=-6, hp=-18)), (22, still(LEAN, y=-3, x=-3, sb=2, hp=-20)), (24, mk(G, F(42, -34, 0, -40), y=31, x=8, yaw=30, st=-20, pitch=6, sb=0, ra=-50, rr=24, sa=-60)), (28, mk(G, F(29, -34), y=29, ra=-116, sa=-132)), (33, G)], 34)
C['zan1'] = clip(ends(rooted(Z, 84, 5, 22), C['heavy']['poses'][34], G), seg=[(5, .20), (17, .70), (12, .40)])
# ---- the last cut: he runs in under it, goes up with it, hangs there with the thing lying down his back; and comes down
from fins import fin
FA = mk(G, F(-30, -84, 10, -60), y=37, x=-56, yaw=32, st=-6, pitch=36, sb=16, ra=-146, rr=26, sa=-158, la=-50, lr=22); FB = mk(FA, F(-40, 2, -56, 8), y=29, x=-28, yaw=40, st=-14, pitch=44, sb=24, ra=-156, sa=-168, la=-100, hp=4, rk=24, lk=26)
FUP = mk(BOW, F(2, 0, -30, -70, 6, 4), rfy=16, lfy=5, y=52, x=-10, pitch=10, sb=-8, ra=30, rr=27, sa=70, hp=-6, two=1.)
FTOP = mk(BOW, F(22, -18, 4, -84, 10, 8), rfy=36, lfy=27, y=68, x=0, yaw=40, st=-22, pitch=-20, sb=-30, ra=122, rr=21, sa=232, ss=6, hp=22, hy=12, rk=22, lk=14, lens=.45)
FHIT = mk(DROP, F(52, -22, 0, -60), y=31, x=17, pitch=42, sb=18, ra=0, sa=-4, hp=6); FEND = mk(STUCK, F(54, -20, 0, -80, 6, -6), y=17, x=19, yaw=12, st=6, pitch=46, sb=26, ra=-40, rr=28, sa=-14, ss=2, hp=14, hy=10, rk=34, lk=10, lens=.5)
C['fin_split'] = fin(ends(tk([(0, FA), (5, FB), (7.4, still(FB, y=-3, sb=4)), (10, FUP), (13, FTOP), (18, still(FTOP, y=1, sa=6, sb=-3)), (20, FHIT), (21, mk(FEND, y=22, sb=20, ra=-24, sa=-10, hp=10)), (22, FEND), (24, still(FEND, y=-1, sb=2)), (46, still(FEND, y=-1.6, sb=4, hp=6)), (58, mk(STUCK, F(44, -30, 0, -50), y=26, x=8, pitch=40, ra=-66, sa=-60, sb=20)), (67, G)], 68), None, G),
    (20, 4, 44), (.66, .12, 1.95), ([(1, .11), (6, .15), (10, .09), (16, .31)], [(20, .05), (22, .07)], [(25, 1.0), (46, .5), (58, .2), (67, .25)]))
LOOKS_ = LOOKS['r_split']
ALL = dict(r_split=fit(finish(C), LOOKS_))
