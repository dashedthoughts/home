"""The five masters of the road: arrivals, taunts, wounds, and the second half of each duel.

What each second-phase attack stands in for (same answer, same hit moment, another drawing; the names are those of FORM2 in actors.js):
  gonroku  atk_b = lunge    (red, slip it)      drags the splitter, leaps, splits the ground about 68 units ahead
           atk_c = flurry   (parry; flurry2 follows)  winds right round until the blade lies behind him at arm's length, then mows flat
  ono      atk_b = thrust   (parry)             leans away on one leg, then falls forward behind an overhand stab
           atk_c = sweep    (red, low, jump it) turns his back, sinks, and unwinds a whole turn at the shins
  shizu    atk_b = flurry   (parry; flurry2 follows)  one full turn on her toes with the blade upright, then the falling cut
           atk_c = rthrust  (red, slip it)      sits back on one heel, blade level across her eyes, then the long thrust off one foot
  hyoe     atk_b = overhead (crushing, slip it) lifts one foot like a wrestler, stamps, and the club comes down with him
           atk_c = sweep    (red, low, jump it) heaves the club high behind, kneels, and mows
  sotetsu  atk_b = flurry   (parry; flurry2 follows)  draws a slow full moon with the point, then cuts it in half
           atk_c = lunge    (red, slip it)      puts the sword away, goes quite still, and draws through you
Stances: "enter", "taunt" and "hurt" end in the first stance (clips_foes: CG, SG, GUARD). "idle2", "atk_b" and "atk_c" live in the second (S2 below)."""
import copy
from clips_ren import *
from clips_foes import LOOKS, SG, CG
O1 = dict(two=0., la=-88., lr=24., ls=-2., lopen=1.)                      # Ono's empty sleeve
OG = mk(SG, O1)
FIRST = dict(gonroku=CG, ono=OG, shizu=GUARD, hyoe=CG, sotetsu=GUARD)

# ---------------------------------------------------------------- tools
def full(d): return dict(REST, **d)
def azel(sa, ss):
    """sword angles -> bearing on the ground (0 ahead, 90 towards the viewer) and height"""
    s = [np.cos(sa*D2R)*np.cos(ss*D2R), np.sin(sa*D2R)*np.cos(ss*D2R), np.sin(ss*D2R)]
    return float(np.arctan2(s[2], s[0])/D2R), float(np.arcsin(np.clip(s[1], -1, 1))/D2R)
def feet(P, steps):
    """explicit steps: (foot, from, to, x, {y, z, h, roll}). Between steps a foot does not move at all."""
    n = len(P)
    for s in 'rl':
        x, y, z = P[0][s+'fx'], P[0][s+'fy'], P[0][s+'fz']; X = np.full(n, float(x)); Y = np.full(n, float(y)); Z = np.full(n, float(z)); W = np.zeros(n)
        for st in sorted([q for q in steps if q[0] == s], key=lambda q: q[1]):
            _, a, b, x1 = st[:4]; o = st[4] if len(st) > 4 else {}; y1 = o.get('y', 0.); z1 = o.get('z', z); h = o.get('h', 1.8+.16*abs(x1-x)); r = o.get('roll', 1.)
            for i in range(n):
                u = (i-a)/(b-a)
                if u <= 0: continue
                u = min(u, 1.); e = u*u*(3-2*u); X[i] = x+(x1-x)*e; Y[i] = y+(y1-y)*e+h*max(0., np.sin(np.pi*u))**.9; Z[i] = z+(z1-z)*e
                W[i] = (r*(-30*np.sin(np.pi*u)*(1-u)*1.7+12*np.sin(np.pi*u)*u)*(1 if x1 >= x else .55)) if u < 1 else 0.
            x, y, z = x1, y1, z1
        for i in range(n): P[i][s+'fx'] = X[i]; P[i][s+'fy'] = Y[i]; P[i][s+'fz'] = Z[i]; P[i][s+'fp'] = float(np.clip(P[i][s+'fp']+W[i], -88, 60))
def reach(who): return LOOKS[who]['blade']+(3.6 if LOOKS[who]['weapon'] == 'katana' else 0.)
def tipof(who, d):
    J = solve(d, LOOKS[who]['B']); g = J['rwr']+unit(J['rwr']-J['rel'])*1.9; return g+J['sd']*reach(who), J
def ground(who, P):
    """the point may touch the earth but never goes into it"""
    for d in P:
        if d['drawn'] < .5 or tipof(who, d)[0][1] >= .8: continue
        for q in np.arange(.5, 90, .5):
            ok = [s for s in (1, -1) if tipof(who, dict(d, sa=d['sa']+s*q))[0][1] >= .8]
            if ok: d['sa'] += ok[0]*q; break
def pin(who, P, a, b, T, ein=2., eout=2.):
    """the point stands in the earth at T while the body moves around it"""
    for i, d in enumerate(P):
        w = min(1., max(0., (i-a+ein)/ein), max(0., (b+eout-i)/eout))
        if w <= 0: continue
        w = w*w*(3-2*w); r0, a0 = d['rr'], d['ra']; e = dict(d)
        for _ in range(8):
            t, _J = tipof(who, e); dx, dy = T[0]-t[0], T[1]-t[1]; x = e['rr']*np.cos(e['ra']*D2R)+dx*.9; y = e['rr']*np.sin(e['ra']*D2R)+dy*.9
            ang = np.arctan2(y, x)/D2R; ang += 360*np.round((e['ra']-ang)/360); e['rr'], e['ra'] = float(min(28.3, np.hypot(x, y))), float(ang)
        d['rr'] = r0+(e['rr']-r0)*w; d['ra'] = a0+(e['ra']-a0)*w
def stow(who, P, ks, ein=2., eout=2.):
    """his right hand travels along the line of the scabbard, k units out of its mouth: [(frame, k)...]. The blade lies along that line, so it goes in and comes out of the thing it lives in."""
    a, b = ks[0][0], ks[-1][0]; B = LOOKS[who]['B']; ka = (B['upper']+B['fore'])/28.4
    for i, d in enumerate(P):
        w = min(1., max(0., (i-a+ein)/ein), max(0., (b+eout-i)/eout))
        if w <= 0: continue
        w = w*w*(3-2*w); J = solve(d, B); T = J['koi']-J['sayad']*np.interp(i, *zip(*ks)); o = T-J['rsh']; z = frame(d['yaw']+d['st'], 0, 0)[:, 2]; s = o[2]/z[2] if abs(z[2]) > .25 else d['rs']
        x, y = o[0]-z[0]*s, o[1]-z[1]*s; r, q = float(np.hypot(x, y))/ka, float(np.arctan2(y, x)/D2R); q += 360*np.round((d['ra']-q)/360); v = J['sayad']; e = float(np.arctan2(v[1], v[0])/D2R); e += 360*np.round((d['sa']-e)/360)
        for k, g in (('rs', s), ('rr', r), ('ra', q), ('sa', e), ('ss', float(np.arcsin(v[2])/D2R))): d[k] += (g-d[k])*w
def seq(who, G, keys, n, steps=(), lag=None, live=.6, pins=(), stows=()):
    """keys: (frame, changes). Changes pile up; a key that is a whole stance is given as ('=', stance)."""
    cur = full(G); K = [(0, dict(cur))]; wild = any('az' in (k[1] if isinstance(k[1], dict) else {}) for k in keys)
    if wild: cur['az'], cur['el'] = azel(cur['sa'], cur['ss']); K = [(0, dict(cur))]
    for f, d in keys:
        if isinstance(d, tuple):
            if wild: q = full(d[1]); a, e = azel(q['sa'], q['ss']); a += 360*np.round((cur['az']-a)/360); cur = dict(q, az=float(a), el=e)
            else: cur = full(d[1])
            if len(d) > 2: cur.update(d[2])
        else: cur = dict(cur, **d)
        if f == 0: K = [(0, dict(cur))]
        else: K.append((f, dict(cur)))
    if K[-1][0] < n-1: K.append((n-1, dict(cur)))
    P = keyed(K, n, lag=dict(dict(hp=.8, hy=.8, sa=.3), **(lag or {})))
    for i, d in enumerate(P):
        w = max(0., np.sin(np.pi*i/(n-1)))**.6*live; s = np.sin(2*np.pi*i/23.); c = np.sin(2*np.pi*i/23.-.8)
        d['sb'] -= 1.0*w*s; d['ra'] += .9*w*c; d['hp'] += .7*w*c; d['y'] -= .25*w*(1-s)
        if wild:
            e, a = d.pop('el')*D2R, d.pop('az')*D2R; d['ss'] = float(np.arcsin(np.clip(np.cos(e)*np.sin(a), -1, 1))/D2R); d['sa'] = float(np.arctan2(np.sin(e), np.cos(e)*np.cos(a))/D2R)
        for s_, sg in (('r', 1), ('l', -1)):                              # a foot's bearing in the world, for turns
            if s_+'fw' in d: d[s_+'fa'] = sg*(d.pop(s_+'fw')-.35*d['yaw'])
        d['drawn'] = 1. if d['drawn'] > .5 else 0.; d['gourd'] = 1. if d.get('gourd', 0.) > .5 else 0.
    if steps is not None: feet(P, steps)
    for q in pins: pin(who, P, *q)
    for q in stows: stow(who, P, *q)
    ground(who, P); return P
def one(who, G, keys, n, dur, **k): return clip(seq(who, G, keys, n, **k), dur=dur)
def blow(who, G, keys, ns, ts, **k):
    c = clip(seq(who, G, keys, sum(ns), **k), seg=[(a, b) for a, b in zip(ns, ts)], ev=ns[0]); c['seg3'] = list(ns); return c
def pant(base, n, a, fn=None):
    """breath after a wound: quick in, long out"""
    out = []
    for i in range(n):
        p = i/n; q = p-.13*np.sin(2*np.pi*p); s = np.sin(2*np.pi*q); c = np.cos(2*np.pi*q); l = np.sin(2*np.pi*q-.8); d = full(base)
        d['y'] += .55*a*(s-1)*.5; d['sb'] -= 1.9*a*s; d['pitch'] -= .5*a*s; d['ra'] += 1.3*a*l; d['rr'] -= .35*a*l; d['hp'] += 1.5*a*l; d['sa'] += 1.2*a*l; d['la'] += 1.4*a*l; d['x'] += .3*a*c
        if fn: fn(d, p, s, l)
        out.append(d)
    return out
def prowl(S, up, vel=60., pace=95., **g):
    P, st = gait(24, WALK, **dict(dict(stance=.60, lift=0.), **g)); keep = {k: v for k, v in full(S).items() if k not in ('y', 'z') and not k.startswith(('rf', 'lf')) and k not in ('rk', 'lk')}
    def fn(p, d):
        c, s = np.cos(2*np.pi*p), np.sin(2*np.pi*p); q = dict(keep); q['x'] = 0.
        for k, v in up(p, c, s, np.cos(4*np.pi*(p-.1))).items(): q[k] = q.get(k, 0.)+v
        return q
    return clip(add(P, fn), loop=True, stride=st, dur=st/pace, vel=vel)

# ---------------------------------------------------------------- Gonroku. Ten years of anger and a blade made for bamboo.
S_GON = mk(CG, F(23, -23, 0, -20), y=39.5, x=-2, yaw=58, st=-20, pitch=12, sb=15, ra=-8, rr=13, rs=3, re=34, le=34, sa=148, ss=4, hp=-2, hy=14, rk=22, lk=20)
def gonroku():
    G, S, w = CG, S_GON, 'gonroku'; c = {}
    HIP = dict(la=-97., lr=19., ls=-5., le=70., lopen=0.)
    c['enter'] = one(w, mk(G, F(-13, -25), y=48.4, x=-17, yaw=30, st=8, pitch=-4, sb=0, two=0., ra=-40, rr=15, rs=3, re=26, sa=152, ss=6, hp=-8, hy=12, **HIP), [
        (3, dict(x=-13, pitch=5, y=47.6, st=2)), (9, dict(x=-2, y=42.5, pitch=7, sb=9, sa=142, st=14, hp=6)), (13, dict(x=1, y=46.6, pitch=-5, sb=-3, st=2, sa=152, hp=-12)), (15.5, dict(sa=134, rr=17, ra=-32, y=47, hr=6)), (17.5, dict(sa=153, rr=15, ra=-40, y=46.4)), (19.5, dict(sa=136, rr=17, ra=-33, y=47, hr=10)), (21.5, dict(sa=153, rr=15, ra=-40, y=46.4, sb=-4, hp=-14)),
        (26, dict(x=-1, y=46.5, yaw=46, st=-10, ra=66, rr=20, rs=4, re=36, sa=120, sb=-8, hr=0, hp=-4, la=-70, lr=22, ls=-3, le=24)), (30, dict(x=5, y=36, yaw=24, st=10, pitch=16, sb=22, ra=-42, rr=26, sa=-44, hp=4, la=-122, lr=23)),
        (32, dict(y=34.6, sb=25, hp=0)), (37, dict(y=36, sb=22, hp=-16, x=5)), (41, dict(y=36.5, x=2, yaw=38, st=0, ra=-52, rr=22, two=1., hp=-6)), (45, dict(x=-1, y=46, yaw=46, st=-10, pitch=0, sb=1, ra=-12, rr=18, sa=88, hp=0)), (48.5, ('=', G))],
        50, 2.4, steps=[('r', 1, 9, 19, dict(h=8)), ('l', 9, 14, -19)])
    BK = dict(la=34., lr=14., ls=1., le=18.)
    c['taunt'] = one(w, G, [(4, dict(y=46, ra=16, rr=17, sa=96, sb=2, x=-1.5)), (8.5, dict(two=0., y=44, x=4, yaw=24, st=6, pitch=10, sb=12, ra=-28, rr=21, sa=-92, la=-60, lr=20, ls=-3, hp=2)), (12, dict(y=45.4, x=6, pitch=9, sb=5, hp=-8, hr=-10, la=-4, lr=26, ls=2, le=14, roll=4)),
        (16, BK), (19, dict(la=-2, lr=26, sb=7)), (23, dict(BK, sb=4)), (26, dict(la=-4, lr=26, hr=-13)), (30, dict(two=1., y=43, x=3, hr=0, roll=0, pitch=12, sb=14, la=-30)), (34, dict(y=46.5, x=-2, yaw=44, st=-8, pitch=2, sb=3, ra=-14, rr=17, sa=92)), (38, ('=', G))],
        40, 2.0, steps=[('r', 4, 8, 11), ('r', 30, 35, 19)], pins=[(9, 30, (27., .8))])
    def f(d, p, s, l): d['rr'] += .4*s; d['hr'] += 1.5*l
    c['idle2'] = clip(pant(S, 28, 4.4, f), fps=19, loop=True)
    c['walk2'] = prowl(S, lambda p, C_, s, c2: dict(yaw=-6*C_, pitch=6, st=6*C_, roll=3.4*s, sr=2*s, sb=1.6*c2, sa=4*np.cos(4*np.pi*(p-.22)), ra=2.4*c2, hp=2*np.cos(4*np.pi*(p-.18))), hipadd=9, flex=24, amp=dict(hip=1.25, knee=.95, ank=.8))
    # drags it, leaps, splits the earth
    c['atk_b'] = blow(w, S, [(6, dict(x=-9, y=32.5, yaw=74, st=-28, pitch=20, sb=22, ra=-84, rr=19, rs=6, re=24, sa=228, ss=8, hp=-14)), (14.5, dict(x=-12, y=29, sa=233, sb=27, hp=-20)), (17, dict(x=-5, y=40, yaw=62, pitch=8, sb=6, ra=14, rr=17, sa=186, hp=-4, lfp=-50)),
        (20.4, dict(x=4, y=60, yaw=46, st=-14, pitch=-10, sb=-16, ra=104, rr=18, rs=0, sa=150, ss=0, hp=12)), (22, dict(x=9, y=55, yaw=34, pitch=4, sb=4, ra=66, rr=25, sa=92)), (24.6, dict(x=14, y=32, yaw=14, st=6, pitch=14, sb=15, ra=-38, rr=27.5, sa=-33, hp=-4)),
        (27.5, dict(x=15, y=27, pitch=16, sb=19, ra=-48, rr=27, sa=-34, hp=0)), (36, dict(y=28.4, pitch=19, sb=25, hp=-8)), (40, dict(x=8, y=35, yaw=34, st=-8, pitch=16, sb=20, ra=-46, rr=21, sa=6)), (44.5, dict(x=-3, y=42, yaw=56, st=-20, pitch=8, sb=8, ra=4, rr=15, sa=112, lfp=-20)), (48, ('=', S))],
        (22, 9, 19), (.75, .22, 1.0), steps=[('r', 15.6, 24, 42, dict(h=29)), ('l', 16.4, 24.8, -10, dict(h=27)), ('l', 34, 39, -23), ('r', 39, 44, 23)], live=.4)
    A = mk(S)
    c['atk_c'] = blow(w, A, [(0, dict(az=azel(148, 4)[0])), (5, dict(x=-6, y=42.5, yaw=80, st=-10, pitch=2, sb=8, ra=-30, rr=12, rs=6, az=170, el=30, hy=24)), (10, dict(x=-12, y=36, yaw=112, st=6, pitch=6, sb=14, ra=-158, rr=17, rs=2, re=20, le=10, az=190, el=6, hp=4, hy=34)), (19.5, dict(x=-15, y=31.5, yaw=120, st=10, pitch=8, sb=18, ra=-162, rr=19, az=200, el=-3, hp=6, hy=30)), (22, dict(x=-5, y=35, pitch=8, yaw=84, st=-8, ra=-110, rr=18, rs=6, az=150, el=0)),
        (24, dict(x=6, y=37, yaw=44, st=-4, pitch=12, sb=13, ra=-30, rr=25, rs=10, re=34, le=34, az=82, el=0)), (26.2, dict(x=11, y=35.5, yaw=16, st=16, ra=-14, rr=27.5, rs=0, az=6, el=-5, hy=12)), (29, dict(x=14, y=34, yaw=-2, st=30, pitch=16, sb=16, ra=-24, rr=26, rs=-8, az=-52, el=-12)), (32, dict(x=14.5, y=33.5, st=33, az=-62)),
        (37, dict(x=10, y=36, yaw=20, st=12, ra=-16, rr=22, rs=0, az=-20, el=34)), (42, dict(x=2, y=41, yaw=48, st=-12, pitch=10, sb=11, ra=2, rr=15, az=30, el=78)), (46.5, ('=', S))],
        (24, 8, 16), (.5, .1, .3), steps=[('r', 2, 7, 9), ('r', 19.5, 25.5, 37, dict(h=6)), ('r', 37, 43, 23)], live=.4)
    c['hurt'] = one(w, mk(G, y=42, x=-5, pitch=13, sb=20, st=6, two=0., ra=-24, rr=22, sa=40, la=-40, lr=17, ls=4, lopen=0., hp=22, hr=8, mood=1.), [(3.4, dict(x=-9, y=36, pitch=19, sb=30, ra=-46, rr=24, sa=-62, la=-62, lr=13, ls=8, hp=32)), (7.5, dict(x=-8, y=35, sb=28, hp=-8, hr=0)), (11, dict(x=-6, y=41, pitch=10, sb=14, hp=-10, two=.5, la=-46)), (14, dict(x=-2, y=46.5, pitch=2, sb=3, two=1., ra=-20, rr=18, sa=66, mood=.4)), (16.4, ('=', G, dict(mood=0.)))],
        18, .5, steps=[('l', 0, 4, -27), ('l', 10, 15, -19)], pins=[(4, 9, (24., .8), 1.5, 3.)], live=0.)
    return c

# ---------------------------------------------------------------- Ono. A thing on a pole in a field, until it moves.
S_ONO = mk(OG, F(11, 1, -28, 0, 21, 0, 8, 12), y=48.6, x=-1, yaw=50, st=-4, pitch=5, sb=8, ra=104, rr=23.5, rs=4, re=40, sa=-15, ss=2, hp=8, hy=14, rk=8, lk=12)
def ono():
    G, S, w = OG, S_ONO, 'ono'; c = {}
    POLE = mk(OG, F(1, 5, -30, 0, 21, 0, 0, 0, 5, -1), y=50.3, x=1, yaw=90, st=0, pitch=0, sb=0, ra=174, rr=19, rs=0, re=0, sa=1, ss=0, la=4, lr=26, ls=0, le=0, hp=40, hy=88, hr=7, rk=55, lk=6, rfw=70, lfw=70)
    c['enter'] = one(w, POLE, [(8, dict(hr=9, roll=1.)), (15, dict(hr=6, roll=-.6)), (17.5, dict(hp=-8, hr=-4, hy=62)), (23, dict(hp=-6, hr=-3, hy=58)), (25.5, dict(hy=20, y=48, sb=5)), (29, dict(yaw=60, x=5, y=42, pitch=8, sb=10, ra=20, rr=21, re=30, sa=20, ss=4, la=-60, rfw=30, lfw=20, rk=16, lk=18)),
        (31, dict(ra=-30, sa=88, ss=30)), (33, dict(yaw=46, x=3, ra=-34, rr=20, sa=178, ss=62, y=43, sb=8)), (36, dict(ra=-32, rr=21, sa=295, ss=60, la=-80)), (39, dict(yaw=36, st=12, x=5, y=39.5, pitch=9, sb=13, ra=-46, rr=22, sa=372, ss=3, hp=0, hy=12)), (43, dict(y=40.5, sa=364)), (48.5, ('=', G, dict(sa=368., rfw=.35*G['yaw']+12, lfw=.35*G['yaw']-16)))],
        51, 2.45, steps=[('r', 25, 30.5, 18, dict(h=4, z=5)), ('l', 31, 36, -18, dict(z=-5, h=4))], live=.2, lag=dict(hp=0, hy=0, hr=0))
    c['taunt'] = one(w, G, [(6, dict(x=-1, y=48.8, yaw=30, st=-4, pitch=-2, sb=0, ra=-46, rr=28, rs=2, sa=89, hp=6)), (9, dict(hr=3, hy=30)), (11.5, dict(hy=72, hr=36, hp=6, la=-52, lr=25)), (18, dict(hr=39, la=-46)), (20.5, dict(hr=-32, hp=2, la=-60)), (27, dict(hr=-35, la=-36)), (29.5, dict(hr=0, hy=14, hp=0)), (33, dict(y=43, x=3, yaw=40, ra=-34, rr=20, sa=20, sb=9, pitch=6, la=-80)), (38, ('=', G))],
        40, 2.0, steps=[('r', 1, 6, 6), ('l', 3, 8, -7), ('r', 29, 33, 18), ('l', 31, 36, -18)], live=.3)
    def f(d, p, s, l):
        d['roll'] += 3.4*np.sin(2*np.pi*p+.5); d['rfy'] += 2.6*s; d['rfx'] += 1.4*l; d['hr'] += 9*np.sin(2*np.pi*p-1.); d['x'] += 1.2*np.sin(2*np.pi*p+.5); d['sa'] += 1.2*s
    c['idle2'] = clip(pant(S, 28, 2.4, f), fps=17, loop=True)
    c['walk2'] = prowl(S, lambda p, C_, s, c2: dict(yaw=-7*C_, pitch=1, st=7*C_, roll=3.2*s, hr=-6*np.sin(2*np.pi*(p-.08)), sa=3*c2, ra=3*np.cos(4*np.pi*(p-.2)), la=14*C_), hipadd=8, flex=4, amp=dict(hip=1.35, knee=1.45, ank=1.1))
    c['atk_b'] = blow(w, S, [(6, dict(x=-5, y=48, yaw=82, st=-20, pitch=-13, sb=-8, ra=132, rr=20, rs=-2, re=46, sa=-3, hp=12, hy=18, la=-50)), (11, dict(roll=2.5, hr=10)), (17.5, dict(x=-7, y=46.6, pitch=-19, sb=-13, ra=141, rr=19, sa=3, la=-34, roll=-2.5, hr=-8, hp=16, rfx=16., rfy=27.)), (20, dict(x=0, y=47.5, yaw=66, st=-10, pitch=2, sb=2, ra=108, rr=22, sa=-6, roll=0, hr=0)),
        (22, dict(x=6, y=43, yaw=42, st=2, pitch=12, sb=9, ra=52, rr=26, rs=2, sa=-16, la=-120)), (25, dict(x=8, y=32.5, yaw=14, st=22, pitch=26, sb=17, ra=-4, rr=28, sa=-29, hp=0, la=-150, lr=25, lfp=-52)), (28, dict(x=8.6, y=31, ra=-12, sb=20, sa=-29)), (35, dict(y=31.6, x=8.6)),
        (39, dict(x=5, y=36, yaw=30, st=8, pitch=16, sb=14, ra=2, rr=22, sa=-14, la=-100)), (44, dict(x=-1, y=45, yaw=52, st=-6, pitch=6, sb=8, ra=70, rr=21, sa=-6, lfp=0)), (48.5, ('=', S))],
        (22, 8, 20), (.6, .14, .75), steps=[('r', 18, 23.6, 35, dict(h=2)), ('l', 20, 25, -14, dict(h=3)), ('l', 35, 40, 1, dict(h=3)), ('r', 39, 45.5, 11, dict(y=21, h=1))], live=.35)
    E = dict(rfw=6., lfw=-6.)
    c['atk_c'] = blow(w, mk(S, rfw=.35*S['yaw']+8, lfw=.35*S['yaw']-12), [(0, dict(az=2., el=-15.)), (5, dict(yaw=-10, st=-14, x=0, y=49, sb=3, ra=40, rr=20, az=-60, el=10, rfw=-40, lfw=-40, hy=0)), (11, dict(yaw=-104, st=-22, x=0, y=36, pitch=10, sb=14, ra=-40, rr=17, rs=2, az=-160, el=2, rfw=-90, lfw=-110, hy=-62, hp=8)),
        (19, dict(yaw=-122, st=-26, x=-3, y=28, pitch=14, sb=22, ra=-66, rr=20, az=-196, el=-7, rfw=-100, lfw=-120, hy=-50, hp=6)), (22, dict(yaw=-196, st=-8, x=2, y=25, pitch=16, sb=24, ra=-66, rr=25, az=-262, el=-10, rfw=-180, lfw=-190, hy=-130)), (24.4, dict(yaw=-290, st=0, x=6, y=24.5, ra=-58, rr=27, rs=4, az=-345, el=-12, rfw=-300, lfw=-310, hy=-300)),
        (27.5, dict(yaw=-352, st=20, x=9, y=24.5, ra=-56, rr=26, rs=-4, az=-400, el=-12, rfw=-346, lfw=-366, hy=-346, lfp=-46)), (31, dict(yaw=-358, st=28, az=-414)), (37, dict(y=25.5, az=-410)), (41, dict(yaw=-326, st=4, x=4, y=37, pitch=10, sb=12, ra=-20, rr=20, rs=0, az=-372, el=6, lfp=-10, rfw=-340, lfw=-356)), (47.5, ('=', dict(S, yaw=S['yaw']-360, hy=S['hy']-360, rfw=.35*S['yaw']+8-360, lfw=.35*S['yaw']-12-360)))],
        (22, 9, 19), (.7, .16, .85), steps=[('r', 6, 12, 14, dict(z=-7, h=0)), ('l', 9, 14, -9, dict(z=3)), ('l', 20, 25, -20, dict(z=-5)), ('r', 21, 26.5, 30, dict(z=5, h=4)), ('l', 36, 41, 1), ('r', 40, 46.5, 11, dict(y=21, h=1))], live=.3)
    c['hurt'] = one(w, mk(G, y=48, x=-9, pitch=-14, sb=-3, st=8, ra=20, rr=25, sa=34, la=-40, lr=25, hp=-14, hr=14, rfx=16, rfy=5, rfp=16, mood=1.), [(4.5, dict(x=-18, y=48.6, pitch=-27, sb=-3, ra=48, rr=26, sa=35, la=-10, hp=-24, hr=-10, lfp=12)), (7, dict(x=-19, y=48.4, pitch=-29, hr=-16, la=0)), (11.5, dict(x=-3, y=41, pitch=12, sb=12, ra=-30, rr=20, sa=6, la=-90, hp=16, hr=0, lfp=0)), (13, dict(y=40.5)), (16.4, ('=', G, dict(mood=0.)))],
        18, .5, steps=[('r', 0, 5.5, 14, dict(y=17, h=1)), ('r', 7, 11.5, 18, dict(h=0))], live=0., lag=dict(hp=.4))
    return c

# ---------------------------------------------------------------- Shizu. She has kept the gate, and the sandals, and count.
S_SHI = mk(GUARD, F(25, -25, 0, -36), y=37.5, x=2, yaw=40, st=-14, pitch=21, sb=14, two=0., saya=1., ra=-126, rr=26, rs=7, re=10, le=26, sa=-166, ss=12, hp=-6, hy=12, rk=20, lk=16)
def shizu():
    G, S, w = GUARD, S_SHI, 'shizu'; c = {}
    BOW = mk(STAND, F(4, -5), y=48.6, x=-7, yaw=44, st=0, pitch=30, sb=24, hp=58, ra=-98, rr=23, rs=-1, la=-88, lr=23, ls=1, re=6, le=6, ropen=1., lopen=1., saya=0., two=0.)
    c['enter'] = one(w, BOW, [(9, dict(pitch=32, sb=26, hp=62)), (14, dict(pitch=3, sb=4, y=49.6, x=-5, hp=2, ra=-84, rr=25, la=-70, lr=22)), (17, dict(pitch=2, sb=2, hp=-2, saya=.8, lopen=0., ra=-70, rr=22, ropen=0., yaw=48)), (22, dict(x=-1, y=30, pitch=14, sb=17, yaw=60, st=-16, saya=1., ra=-60, rr=15, rs=-9, hp=8, le=20, lfp=-62)), (24.5, dict(y=27, pitch=16, sb=19)), (24.7, dict(drawn=0.)), (25, dict(drawn=1., sa=188.)),
        (28, dict(x=5, y=30, yaw=18, st=14, pitch=11, sb=9, ra=-24, rr=28.2, rs=9, sa=0, re=4, hp=2)), (33, dict(y=30.6, sa=5, ra=-20, st=20)), (39, dict(x=1, y=45, yaw=30, st=4, pitch=0, sb=0, ra=56, rr=24, sa=100, hp=-2, saya=.8, lfp=-24)), (44, dict(y=46.2, yaw=36, st=-6, ra=-6, rr=18, rs=-3, sa=62, two=.9, saya=0., sb=3)), (49, ('=', G))],
        51, 2.45, steps=[('r', 16.5, 21, 18, dict(h=5)), ('l', 17, 22.5, -17, dict(h=2))], live=.35, lag=dict(sa=0), stows=[([(21, 4.), (24, 4.), (26, 20.)], 3., 1.5)])
    c['taunt'] = one(w, G, [(5, dict(two=0., y=48, yaw=88, st=6, pitch=1, sb=3, ra=-70, rr=24, rs=2, sa=-30, hy=110, hp=12, la=-88, lr=25, ls=-2, lopen=1.)), (10, dict(yaw=146, st=10, x=-1, y=49, sb=0, ra=-86, rr=27, sa=-54, hy=150, hp=10)), (14, dict(sb=-2)), (18, dict(yaw=138, st=-6, hy=54, hp=2, hr=-4)), (25, dict(hy=50, hp=-2)),
        (28, dict(yaw=120, y=46, sb=8, st=14, ra=-96, rr=24, sa=-90, hy=30)), (32, dict(yaw=34, st=10, x=4, y=42, pitch=8, sb=10, ra=-20, rr=26, rs=3, sa=0, hr=0, hy=14, hp=2, la=-120, lr=23)), (38, ('=', G))],
        40, 2.0, steps=[('r', 2, 7, 5), ('l', 4, 9, -6), ('r', 27, 31.5, 17), ('l', 28, 33.5, -17)], live=.4)
    def f(d, p, s, l): d['rs'] += .8*l; d['st'] += 1.6*s
    c['idle2'] = clip(pant(S, 28, 2.5, f), fps=18, loop=True)
    c['walk2'] = prowl(S, lambda p, C_, s, c2: dict(yaw=-4*C_, pitch=1, st=5*C_, roll=1.2*s, sa=2.5*np.cos(4*np.pi*(p-.2)), ra=2*c2), hipadd=10, flex=22, amp=dict(hip=1.3, knee=.6, ank=.7))
    Y = S['yaw']
    c['atk_b'] = blow(w, mk(S, rfw=.35*Y+12, lfw=.35*Y-16), [(4, dict(x=0, y=34.5, yaw=58, st=-24, sb=20, sa=-172, hp=0)), (9, dict(x=2, y=48, yaw=-30, st=-8, pitch=2, sb=0, saya=0., two=0., ra=-100, rr=21, rs=0, sa=-250, ss=0, rfw=-20, lfw=-40, rfp=-30, lfp=-30, hy=10, hp=2, la=-40, lr=22, ls=-6, lopen=1.)),
        (14, dict(x=3, y=50.5, yaw=-190, st=-10, sb=-5, ra=66, rr=17, sa=-266, rfw=-170, lfw=-190, rfp=-40, lfp=-40, hy=-150, la=10, lr=26)), (18, dict(x=1, y=50, yaw=-290, st=-16, sb=-6, ra=92, rr=19, sa=-248, rfw=-290, lfw=-310, hy=-330)), (21, dict(x=-1, y=48.5, yaw=-312, st=-22, sb=-8, ra=98, rr=20, sa=-228, rfw=-332, lfw=-360, rfp=0, lfp=-24, hy=-346, two=1., lopen=0., hp=4)),
        (24, dict(x=7, y=42, yaw=-334, st=0, pitch=11, sb=13, ra=24, rr=27, rs=0, sa=-322)), (26, dict(x=11, y=34, yaw=-346, st=10, pitch=17, sb=20, ra=-20, sa=-374)), (28.6, dict(x=13, y=28, yaw=-350, st=16, pitch=20, sb=25, ra=-54, rr=26, sa=-402, hp=8, lfp=-60)), (32, dict(y=27, sa=-404)), (36, dict(y=30, x=11, sb=22)),
        (41, dict(x=6, y=36, yaw=-326, st=-4, two=0., saya=1., ra=-96, rr=25, rs=6, sa=-476, sb=17, lfp=-40)), (46, ('=', dict(S, yaw=Y-360, hy=S['hy']-360, sa=S['sa']-360, rfw=.35*Y+12-360, lfw=.35*Y-16-360)))],
        (24, 8, 16), (.5, .1, .3), steps=[('l', 4, 9, -4, dict(z=-6, h=3)), ('r', 5, 10, 6, dict(z=5, h=3)), ('l', 10, 14, 7, dict(z=6, h=2)), ('r', 11, 15, -2, dict(z=-6, h=2)), ('l', 15, 20, -20, dict(z=-5, h=3)), ('r', 16, 20, 4, dict(z=5, h=2)), ('r', 21, 26, 32, dict(h=4)), ('r', 36, 42, 25), ('l', 38, 44, -25)], live=.3)
    c['atk_c'] = blow(w, S, [(6, dict(x=-9, y=36, yaw=66, st=-14, pitch=6, sb=8, saya=.3, ra=-120, rr=20, rs=3, re=26, sa=-60, ss=6, la=-34, lr=22, ls=0, hp=0)), (10, dict(x=-12, y=29, yaw=84, st=-8, pitch=2, sb=6, saya=0., lopen=1., ra=-192, rr=13, rs=6, re=50, sa=1, ss=3, la=2, lr=25, ls=2, le=14, hp=2, lfp=-44, rfp=16)), (18.6, dict(x=-14.5, y=26.6, pitch=-2, sb=8, rr=15, sa=-1, hp=6)),
        (20.6, dict(x=-5, y=36, yaw=54, pitch=14, rfp=0, lfp=-60, rr=9, ra=-250, re=40, la=-50)), (22, dict(x=5, y=43, yaw=28, st=4, pitch=26, sb=12, ra=-348, rr=23, rs=2, re=20, sa=3, la=-120, lr=22, lfp=-70)), (25, dict(x=14, y=46, yaw=6, st=20, pitch=45, sb=10, ra=-359, rr=28.2, sa=1, la=166, lr=26, ls=-2, hp=-8, lfp=-86)), (29, dict(x=15, y=46.4, pitch=48, ra=-357, sa=2)), (35, dict(x=14, y=45, pitch=44, sb=12, ra=-363, sa=-3)),
        (39, dict(x=8, y=40, yaw=26, st=6, pitch=24, sb=14, ra=-400, rr=25, rs=5, sa=-34, la=-130, lr=22, lfp=-50, hp=0)), (43, dict(x=4, y=37.5, yaw=36, saya=.8, ra=-456, rr=26, rs=7, sa=-120)), (47.5, ('=', dict(S, ra=S['ra']-360)))],
        (22, 8, 20), (.65, .16, .85), steps=[('l', 4, 9, -17), ('r', 18.5, 22.5, 27, dict(h=2)), ('l', 20.5, 25, -24, dict(y=42, h=2)), ('l', 34, 39.5, -25, dict(h=0)), ('r', 40, 44, 25)], live=.35)
    c['hurt'] = one(w, mk(G, y=42.5, x=-4, yaw=58, pitch=4, sb=10, st=18, sr=8, two=0., ra=-20, rr=24, rs=6, sa=20, ss=20, la=-60, lr=20, lopen=1., hp=10, hr=20, hy=50, mood=1.), [(4, dict(x=-5, y=30, yaw=62, pitch=18, sb=24, ra=-110, rr=24, rs=8, sa=-150, ss=12, la=-66, lr=26, ls=4, hp=36, hr=8, lfp=-66)), (7, dict(y=24, pitch=24, sb=28, hp=44, la=-72, lr=27.5, sa=-160)), (10, dict(y=25.5, hp=26, hr=0, hy=30)), (13.5, dict(x=-1, y=38, yaw=42, pitch=10, sb=14, st=0, ra=-66, rr=20, rs=0, sa=-40, ss=0, la=-80, lr=20, hp=6, hy=16, lfp=-36, two=.5)), (16.4, ('=', G, dict(mood=0.)))],
        18, .52, steps=[], live=0.)
    return c

# ---------------------------------------------------------------- Hyoe. He lit the way for them once. Everything he lifts is heavy.
S_HYO = mk(CG, F(23, -24, 0, -16), y=40, x=1, yaw=60, st=-16, pitch=16, sb=19, two=0., ra=-112, rr=24, rs=5, re=14, sa=-138, ss=12, la=-62, lr=25, ls=2, le=26, lopen=0., hp=-4, hy=14, rk=24, lk=20)
def hyoe():
    G, S, w = CG, S_HYO, 'hyoe'; c = {}
    VIG = mk(G, F(8, -9, 0, 0), y=49, x=0, yaw=42, st=0, pitch=2, sb=7, two=1., ra=-34, rr=22, rs=-3, sa=-90, ss=0, hp=36, hy=14)
    c['enter'] = one(w, VIG, [(9, dict(hp=39, sb=9)), (15, dict(two=0., la=8, lr=15, ls=7, le=46, lopen=1., hp=18, sb=4)), (20.5, dict(sb=-6, pitch=-4, hp=4, la=14, lr=13)), (22.5, dict(sb=-7, hp=3)), (25, dict(sb=19, pitch=8, hp=26, la=6, lr=20)), (28, dict(sb=20, hp=28, la=2, lr=23)), (31.5, dict(sb=2, pitch=0, hp=-6, la=-80, lr=24, ls=0, lopen=0.)), (34, dict(y=41, x=-2, pitch=9, sb=14, yaw=50, st=-10)),
        (37, dict(y=45, x=-2, ra=-10, rr=26, sa=-30, sb=4, pitch=0)), (40, dict(y=48, x=-4, yaw=54, st=-16, ra=24, rr=20, rs=2, sa=88, sb=-5, pitch=-5)), (43, dict(y=42.5, x=1, two=1., ra=-24, rr=16, sa=100, sb=12, pitch=8, hp=8)), (45, dict(y=42, sa=92)), (49, ('=', G))],
        52, 2.5, steps=[('l', 32, 36, -19), ('r', 37, 42, 19, dict(h=7))], pins=[(0, 34, (24., .8), 1., 2.)], live=.6)
    c['taunt'] = one(w, G, [(5, dict(x=-3, y=44, yaw=54, st=-16, ra=-14, rr=16, sa=104, sb=2, pitch=1)), (10.5, dict(x=1, y=45.5, two=0., yaw=22, st=8, pitch=-7, sb=-3, ra=-6, rr=27.5, rs=2, sa=2, la=-104, lr=22, ls=-5, lopen=0., hp=2)), (13, dict(sa=-3, y=45)), (16, dict(sa=2, hy=30, hp=8)), (20, dict(hy=0)), (24, dict(hy=26, sa=1)), (27, dict(hy=12, hp=0, sa=-2)), (30, dict(y=43, sb=6, pitch=2, sa=6, ra=-14)), (34, dict(x=-2, y=45.6, yaw=48, st=-12, ra=-16, rr=17, sa=92, two=1., sb=3)), (38, ('=', G))],
        40, 2.05, live=.5)
    def f(d, p, s, l): d['sr'] += 1.5*s; d['ls'] += .8*l
    c['idle2'] = clip(pant(S, 28, 3.6, f), fps=15, loop=True)
    c['walk2'] = prowl(S, lambda p, C_, s, c2: dict(yaw=-8*C_, pitch=2, st=8*C_, roll=5*s, sr=3*s, sb=1.6*c2, la=12*C_, ra=3*s, sa=3*np.cos(4*np.pi*(p-.25)), hr=-3*s, hp=2*c2), hipadd=6, flex=14, amp=dict(hip=1.0, knee=1.0, ank=.7), pace=70.)
    U = mk(S, sa=222.)
    c['atk_b'] = blow(w, U, [(5, dict(x=-3, y=37, sb=22, yaw=70, st=-24, sa=214)), (11, dict(x=-9, y=47.5, yaw=48, st=-8, pitch=-7, sb=-8, roll=2, two=1., ra=92, rr=20, rs=-2, re=40, sa=132, ss=0, hp=4, rk=44, lfp=0)), (14, dict(x=-10, y=47, sb=-11, sa=138)), (20, dict(x=-9.5, y=46.4, sb=-12, sa=142, pitch=-9)), (22.4, dict(x=-1, y=45, sa=134, pitch=0, sb=-4, rk=20, roll=0)), (24, dict(x=6, y=42, yaw=30, pitch=10, sb=10, ra=48, rr=26, sa=70)),
        (26.6, dict(x=12, y=28, yaw=12, st=6, pitch=24, sb=28, ra=-44, rr=26, sa=-30, hp=10, lfp=-58)), (29, dict(y=25, sb=33, ra=-52, x=13)), (31, dict(y=26.5, sb=30)), (37, dict(y=26, sb=32, hp=14)), (41, dict(x=7, y=33, yaw=34, st=-6, ra=-60, rr=22, sb=22, two=.6, sa=-52, hp=2, lfp=-30)), (45, dict(x=2, y=41, yaw=54, st=-16, two=0., ra=-92, rr=23, rs=4, sa=-110, sb=17, pitch=14, la=-60, lr=24)), (48, ('=', S))],
        (24, 8, 18), (.85, .14, .95), steps=[('l', 3, 8, -14, dict(h=2)), ('r', 6, 13, 24, dict(y=24, h=2, roll=.3)), ('r', 20, 24.5, 34, dict(h=0)), ('l', 23, 27, -19, dict(h=2)), ('l', 37, 42, -24), ('r', 40, 45, 23)], live=.5)
    # the recovery passes -30 -> -138 underneath him; the same turn of the club, written the long way
    c['atk_c'] = blow(w, S, [(0, dict(az=azel(S['sa'], S['ss'])[0]+0.)), (7, dict(x=-3, y=45.6, yaw=76, st=-22, pitch=-3, sb=-2, two=.7, ra=150, rr=17, rs=4, re=40, az=176, el=44, hp=0)), (10.5, dict(x=-4, y=46, yaw=80, st=-26, ra=138, el=52, two=1., sb=-4)), (15, dict(x=-8, y=30, yaw=86, st=-28, pitch=16, sb=20, ra=-104, rr=18, rs=6, az=184, el=-6, hp=4, lfp=-70)), (20, dict(x=-10, y=26.5, sb=24, az=190, el=-14)),
        (22, dict(x=-2, y=26, yaw=54, st=-10, pitch=20, sb=25, ra=-76, rr=24, rs=10, az=110, el=-17)), (24.6, dict(x=6, y=25, yaw=26, st=6, ra=-58, rr=27.5, rs=3, az=14, el=-20)), (28, dict(x=9, y=25, yaw=0, st=26, ra=-54, rr=26, rs=-8, az=-48, el=-14)), (31, dict(x=9.5, st=31, az=-66, el=-10)), (36, dict(y=26.5, az=-60)), (40, dict(x=5, y=36, yaw=30, st=4, pitch=12, sb=16, ra=-30, rr=20, rs=0, az=-10, el=40, two=.6, lfp=-30)), (44, dict(x=2, y=43, yaw=52, st=-12, two=0., ra=-86, rr=17, rs=6, az=100, el=20, la=-62, lr=24)), (47.6, ('=', S))],
        (22, 9, 19), (.7, .16, .85), steps=[('r', 1.5, 6.5, 14, dict(h=2)), ('l', 11, 15, -26, dict(h=2)), ('r', 20, 24.5, 33, dict(h=3)), ('r', 37, 42, 23), ('l', 40, 44.5, -24)], live=.4)
    c['hurt'] = one(w, mk(G, y=46.5, x=-6, pitch=-9, sb=-8, st=8, two=0., ra=20, rr=22, sa=96, la=-20, lr=23, ls=-4, lopen=1., hp=-6, rfp=14, mood=1.), [(4, dict(x=-14, y=44, pitch=-17, sb=-12, ra=58, rr=25, sa=128, la=24, lr=26, hp=-14, rfp=30)), (6.5, dict(x=-15, y=43, pitch=-19, sa=136)), (10.5, dict(x=-5, y=38.5, pitch=10, sb=20, ra=-24, rr=20, sa=62, la=-84, lr=23, hp=24, rfp=0)), (12.5, dict(y=38, sb=22, two=.6)), (16.4, ('=', G, dict(mood=0.)))],
        18, .56, steps=[('l', 0, 4.5, -30, dict(h=4)), ('r', .5, 5, 12, dict(h=1.5)), ('r', 7, 11, 19), ('l', 9.5, 14.5, -19)], live=0.)
    return c

# ---------------------------------------------------------------- Sotetsu. Nearly blind. He listens with the sword.
S_SOT = mk(GUARD, F(16, -9, -24, 0), y=45.4, x=-6, yaw=62, st=-8, pitch=0, sb=3, two=0., saya=0., ra=106, rr=23, rs=-1, re=44, sa=-9, ss=0, la=-6, lr=25, ls=3, le=12, lopen=1., hp=12, hy=44, hr=-9, rk=12, lk=22)
def sotetsu():
    G, S, w = GUARD, S_SOT, 'sotetsu'; c = {}
    PALM = mk(STAND, F(5, -6), y=49.4, yaw=40, st=6, sb=5, saya=0., la=-26, lr=22, ls=2, le=14, lopen=1., ra=-93, rr=26, rs=0, hp=-6, hy=34, hr=-6)
    c['enter'] = one(w, PALM, [(6, dict(hp=-20, hr=-9, sb=1)), (15, dict(hp=22, hr=2, sb=6, la=-22)), (20, dict(hp=24)), (22.5, dict(lopen=0., lr=17, la=-30)), (27, dict(lr=13, la=-44, ls=5, hp=34, sb=11, pitch=4)), (32, dict(saya=1., hp=14, hr=0, hy=20, sb=10, y=44.5, yaw=48, st=-10, ra=-60, rr=16, rs=-8, re=26, le=2)), (33.4, dict(drawn=0.)), (33.6, dict(drawn=1., sa=188.)),
        (38, dict(yaw=26, st=8, y=45.5, x=2, pitch=4, sb=6, ra=-10, rr=26.5, rs=3, sa=20, hp=6, hy=14)), (42, dict(ra=-4, sa=28)), (46, dict(yaw=34, st=-4, saya=.2, two=.8, x=0, ra=-26, rr=20, rs=-4, sa=40, y=45)), (50.5, ('=', G))],
        53, 2.5, steps=[('r', 28, 33.5, 17), ('l', 35, 41, -17)], live=.5, lag=dict(sa=0, hp=.4), stows=[([(31, 4.), (33.4, 4.), (35, 18.)], 3., 1.5)])
    c['taunt'] = one(w, G, [(4, dict(y=46.5, two=.5)), (10, dict(two=0., x=-1, y=49, yaw=46, st=8, pitch=-3, sb=-4, ra=-124, rr=27, rs=5, sa=-122, ss=8, la=-32, lr=27, ls=3, lopen=1., hp=4, hy=36, hr=-14, re=8)), (17, dict(sb=-6, hp=2, la=-28)), (20, dict(hp=20, sb=-3)), (23, dict(hp=3, sb=-6)), (28, dict(hr=-16)), (32, dict(y=46, x=1, yaw=38, st=2, pitch=3, sb=5, ra=-82, rr=23, rs=0, sa=-30, ss=0, two=.6, hr=0, hy=16, hp=6)), (38, ('=', G))],
        40, 2.05, steps=[('r', 3, 9, 8), ('l', 5, 11, -9), ('r', 27, 32, 17), ('l', 29, 34.5, -17)], live=.6)
    def f(d, p, s, l): d['hr'] += 3*np.sin(2*np.pi*p-1.4); d['lr'] += .8*l; d['ls'] += 1.2*np.sin(2*np.pi*p); d['rfy'] += .0
    c['idle2'] = clip(pant(S, 28, 2.1, f), fps=14, loop=True)
    c['walk2'] = prowl(S, lambda p, C_, s, c2: dict(yaw=-4*C_, pitch=2, st=4*C_, roll=1.4*s, sa=1.6*c2, la=3*np.cos(4*np.pi*(p-.25)), hr=2*s), hipadd=2, flex=11, amp=dict(hip=.95, knee=.75, ank=.7))
    c['atk_b'] = blow(w, S, [(4, dict(ra=40, rr=26, sa=-34, sb=5, x=-5, hr=-4)), (8, dict(ra=-18, rr=25, rs=2, sa=-96, x=-3, y=47, sb=4, la=-60, lr=20, yaw=54, st=2)), (11.5, dict(ra=-42, rr=19, rs=4, sa=-168, y=47.5, st=-8, sb=0, hy=30)), (15, dict(ra=44, rr=16, rs=0, sa=-228, y=48, yaw=56, st=-16, sb=-5, two=1., lopen=0., hy=18, hr=0, hp=6)), (18, dict(ra=92, rr=20, rs=-3, sa=-256, y=49, x=-5.5, sb=-8, pitch=-3, lfp=-24)), (21.4, dict(ra=97, sa=-245, y=49, x=-6, sb=-10)),
        (24, dict(x=6, y=43, yaw=30, st=0, pitch=9, sb=11, ra=32, rr=27, sa=-304, lfp=-40)), (26, dict(x=11, y=35, yaw=18, st=6, pitch=16, sb=19, ra=-14, rr=27.5, sa=-364)), (28.6, dict(x=13, y=30.5, yaw=12, st=10, pitch=19, sb=24, ra=-52, rr=25.5, sa=-398, hp=14, lfp=-56)), (32, dict(y=30, sa=-400)), (36, dict(x=10, y=34, ra=-36, sa=-388, sb=17)), (41, dict(x=-1, y=44, yaw=52, st=-6, pitch=4, sb=6, two=0., lopen=1., ra=64, rr=22, rs=0, sa=-352, la=-20, lr=23, ls=2, lfp=0, hy=40, hr=-6)), (46.5, ('=', dict(S, sa=S['sa']-360)))],
        (24, 8, 16), (.5, .1, .3), steps=[('l', 3, 9, -14), ('r', 9, 14, 9, dict(h=2)), ('r', 20.5, 25.5, 31, dict(h=5)), ('l', 24, 28, -20, dict(h=1.5)), ('r', 35, 41, 16), ('l', 37, 43, -9)], live=.35)
    IA2 = dict(saya=1., yaw=60, st=-18, pitch=18, sb=21, ra=-56, rr=15, rs=-9, re=26, le=-4, hp=14, hy=24, hr=-4, rk=20, lk=26)
    c['atk_c'] = blow(w, S, [(4, dict(ra=34, rr=20, rs=-2, sa=86, saya=.7, lopen=0., y=46.5, yaw=48, st=0, x=-4, hr=0, hy=24)), (7, dict(ra=-26, rr=22, rs=-3, sa=190, saya=1., le=0, yaw=44, st=-6, y=46, sb=8, hp=16)), (13, dict(ra=-48, rr=16, rs=-9, sa=200, yaw=48, st=-8, y=44.5, sb=12)), (13.3, dict(drawn=1.)), (13.6, dict(drawn=0.)), (16.5, dict(IA2, x=-4, y=33.5, lfp=-48, rfp=0)), (21.5, dict(x=-4.6, y=32.6, sb=23, hp=16)), (22.8, dict(drawn=0.)), (23, dict(drawn=1., sa=188.)),
        (24, dict(x=4, y=32, yaw=28, st=0, pitch=24, sb=17, ra=-24, rr=24, rs=0, sa=70, hp=4, hy=12, lfp=-60)), (26, dict(x=8, y=29, yaw=8, st=18, ra=-8, rr=27.5, rs=5, sa=14, lfp=-68)), (28.5, dict(x=9, y=27, yaw=-2, st=30, pitch=27, sb=16, ra=-3, rr=28.3, rs=8, sa=18)), (33, dict(x=9.5, y=26.6, ra=0, sa=23)), (38, dict(x=9, y=27.4, sa=28, hp=8)),
        (43, dict(x=1, y=38, yaw=34, st=6, pitch=10, sb=9, ra=62, rr=26, rs=4, sa=30, saya=.4, lfp=-30, hy=30)), (46, dict(x=-5, y=45, yaw=56, st=-4, pitch=2, sb=4, saya=0., lopen=1., ra=98, rr=23, rs=0, sa=0, hy=40)), (48.2, ('=', S))],
        (24, 9, 17), (.75, .22, 1.0), steps=[('l', 9, 15, -22), ('r', 10, 15.5, 18), ('r', 22, 25.5, 42, dict(h=3)), ('l', 23, 27, -31, dict(h=1.5)), ('l', 36, 41, -9, dict(h=4)), ('r', 39, 45, 16)], live=.15, lag=dict(sa=0), stows=[([(8, 20.), (10, 17.), (13, 4.), (22.5, 4.), (23.6, 14.)], 2.5, 1.2)])
    c['hurt'] = one(w, mk(G, F(15, -15, 10, 0), y=45, x=-6, yaw=50, st=14, pitch=-3, sb=6, two=0., ra=-60, rr=25, rs=5, sa=-60, la=-30, lr=22, lopen=1., hp=6, hr=10, hy=34, mood=1.), [(3.5, dict(x=-9, y=40.5, yaw=60, st=2, pitch=13, sb=25, ra=-112, rr=26, rs=6, sa=-136, la=8, lr=13, ls=8, le=44, lopen=0., hp=32, hr=0, rfp=0)), (6, dict(sb=20, hp=22)), (8, dict(y=39, sb=29, hp=38)), (10, dict(sb=23, hp=26)), (13.4, dict(x=-3, y=43.5, yaw=40, st=-4, pitch=6, sb=10, ra=-74, rr=21, rs=0, sa=-26, la=-50, lr=18, ls=0, two=.5, hp=10, hy=16)), (16.4, ('=', G, dict(mood=0.)))],
        18, .54, steps=[('r', 0, 4, 9), ('l', 1, 5, -21), ('r', 9, 14, 17), ('l', 11, 15.5, -17)], live=0.)
    return c

SECOND = dict(gonroku=S_GON, ono=S_ONO, shizu=S_SHI, hyoe=S_HYO, sotetsu=S_SOT)
ALL = dict(gonroku=gonroku(), ono=ono(), shizu=shizu(), hyoe=hyoe(), sotetsu=sotetsu())
LOOKS = {k: LOOKS[k] for k in ALL}
for who, cs in ALL.items():
    for k in cs:
        c = cs[k] = copy.deepcopy(cs[k])
        if k == 'idle2': ground(who, c['poses'])
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            if who in ('gonroku', 'hyoe', 'ono'): d['saya'] = 0.; d['drawn'] = 1.
            if who == 'ono': d['two'] = 0.
            d.pop('F_', None)
if __name__ == '__main__': print({w: {k: len(c['poses']) for k, c in v.items()} for w, v in ALL.items()}, sum(len(c['poses']) for v in ALL.values() for c in v.values()))
