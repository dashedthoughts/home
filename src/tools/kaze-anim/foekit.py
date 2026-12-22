"""What the redrawn men of the road share: keys that say everything, falls that fall, feet that step instead of sliding, and a lint."""
import copy
from clips_foes2 import *          # let_go, hat_off, lay_saya, lean_on, grab, low, SPAN and the loose-weapon gear
from anim import keyed as _pk
from cam import project
ZERO = dict(mood=0., gourd=0., draw=0., arrow=0., slide=0., cam=14., lens=.2)
def full(*ds, **k): return mk(REST, ZERO, *ds, **k)
def still(d, **k): return mk(d, **{q: d[q]+v for q, v in k.items()})      # the same drawing a breath later
def shorts(d, who):
    J = solve(d, bod(who)); return max(J.get('rshort', 0), J.get('lshort', 0))
def fit(d, who, tol=1.2, drop=2.):
    """hips sink until both feet reach the ground; what is left the feet give"""
    d = dict(d); y0 = d['y']
    while shorts(d, who) > tol and d['y'] > y0-drop: d['y'] -= .5
    n = 0
    while shorts(d, who) > tol and n < 40:
        J = solve(d, bod(who)); n += 1
        for s in 'rl':
            if J.get(s+'short', 0) > tol: d[s+'fx'] += .6*np.sign(d['x']/KF-d[s+'fx'])
    return d
def ease(kind, u):
    return u*u if kind == 'in' else 1-(1-u)**2 if kind == 'out' else u*u*u if kind == 'in3' else 1-(1-u)**3 if kind == 'out3' else u
def K(keys, n, lag=None, floaty=False):
    """keys (t, pose[, ease]): eased keys are reached in a straight line that speeds up ('in': a fall, a blow) or runs out ('out')"""
    ks = [(k[0], dict(k[1])) for k in keys]; ks = [(ks[0][0]-1, ks[0][1])]+ks+[(ks[-1][0]+1, ks[-1][1])]   # leaves gently, arrives gently
    P = _pk(ks, n, lag=lag or {})
    for a, b in zip(keys[:-1], keys[1:]):
        if len(b) < 3 or b[2] == 'pchip': continue
        for i in range(n):
            if a[0] <= i <= b[0]:
                u = ease(b[2], (i-a[0])/(b[0]-a[0]))
                for c in b[1]:
                    if c in a[1] and not (c in (lag or {}) ): P[i][c] = float(a[1][c]*(1-u)+b[1][c]*u)
    return P
def step(P, hmax=5.5, loop=False):
    """a foot that travels is lifted; one that stands stays"""
    n = len(P)
    for s in 'rl':
        x = np.array([d[s+'fx'] for d in P]); y = np.array([d[s+'fy'] for d in P]); mv = np.abs(np.diff(x)) > .22; i = 0
        while i < n-1:
            if not mv[i]: i += 1; continue
            j = i
            while j < n-1 and mv[j]: j += 1
            D = np.ptp(x[i:j+1]); h = min(hmax, .22*D)
            if D > 1.6 and j-i > 1:
                for q in range(i+1, j): u = (q-i)/(j-i); P[q][s+'fy'] = float(max(y[q], h*min(1., 7*u*(1-u))))
            i = j
    return P
def lint(who, C, ref, only=None):
    bad = 0
    for k, c in C.items():
        if only and k not in only: continue
        r = ref.get(k); T = sum(c['dt']); msg = []
        if r is not None:
            if abs(sum(r['dt'])-T) > .004 and not c['loop']: msg.append(f'DUR {T:.3f} not {sum(r["dt"]):.3f}')
            if bool(r['loop']) != bool(c['loop']): msg.append('LOOP')
            if r.get('seg3'):
                s, q = c.get('seg3'), r['seg3']; f = lambda c, s: [round(sum(c['dt'][a:b]), 3) for a, b in ((0, s[0]), (s[0], s[0]+s[1]), (s[0]+s[1], sum(s)))]
                if not s or sum(s) != len(c['poses']) or max(abs(a-b) for a, b in zip(f(c, s), f(r, q))) > .004: msg.append(f'SEG {s} {f(c, s) if s else 0} {f(r, q)}')
            if bool(r.get('hold')) != bool(c.get('hold')): msg.append('HOLD')
        else: msg.append('NEW NAME')
        B = bod(who); sh = []; out = 0; fl = 0
        for i, d in enumerate(c['poses']):
            J = solve(d, B); sh.append(max(J.get('rshort', 0), J.get('lshort', 0)) if 'fk' not in d else 0)
            if d.get('loose', 0) < .5:
                g, _ = grip_at(d, who); L = SPAN[who][0] if not bow(who) else 30; t = g+J['sd']*(L+d.get('slide', 0)); t = t if not bow(who) else g
                p = project(t, d); fl = min(fl, t[1])
                out = max(out, p[0]-122, -122-p[0], p[1]-150)
        if max(sh) > 3: msg.append('short '+' '.join(f'{i}:{q:.0f}' for i, q in enumerate(sh) if q > 3)[:90])
        if out > 0: msg.append(f'tip off sheet by {out:.0f}')
        if fl < -1: msg.append(f'weapon in floor {fl:.0f}')
        print(f'{who} {k} {len(c["poses"])}f {T:.2f}s', '; '.join(msg)); bad += bool(msg)
    return bad
def blow3(keys, S, secs, lag=None, **k):
    P = step(K(keys, sum(S), lag)); return dict(clip(P, seg=list(zip(S, secs))), seg3=list(S), **k)
def rest(c, G, k=1):
    for d in c['poses'][-k:]: d.clear(); d.update(G)
    return c
def offfloor(d, who):
    """a point that has gone under the road comes up on to it; a shaft that is planted stays planted"""
    if d.get('loose', 0) > .1 or bow(who) or abs((d['sa'] % 360)-270) < 25: return
    n = 0
    while tip_of(d, who)[1] < -.5 and n < 30: d['sa'] += .75*np.sign(np.cos(np.radians(d['sa'])) or 1); n += 1
def finish(who, D):
    for k, c in D.items():
        c = D[k] = copy.deepcopy(c)
        for d in c['poses']:
            for q in ZERO: d.setdefault(q, 0.)
            if who != 'duelist': d['saya'] = 0.; d['drawn'] = 1.
        if c['loop']: continue
        for i, d in enumerate(c['poses']):
            if 'fk' not in d and shorts(d, who) > 1.8 and not d.get('loose', 0) > .5: c['poses'][i] = fit(d, who, 1.6, 5.)
        if not c.get('hold'): step(c['poses'])
        for d in c['poses']: offfloor(d, who)
    return D

# ============================================================ falling bodies. Numbers are per fighter; the shapes are thrown, held, and then the ground arrives
LIMP = dict(two=0., lopen=1., saya=0.)
def BACK(G, x, y=8.2, r=(47, 1, 56), l=(45, 1, 54), **k): return full(G, LIMP, FT(x, r[0], l[0], r[2], l[2], r[1], l[1]), mk(dict(x=x, y=y, yaw=16., roll=0., pitch=-85., sb=-2., st=0., sr=0., hp=-86., hy=18., hr=0., ra=170., rr=26., rs=9., la=30., lr=24., ls=-6., re=8., le=8., rk=14., lk=14.), **k))
def FACE(G, x, y=8., r=(-60, 1, -86), l=(-57, 1, -88), **k): return full(G, LIMP, FT(x, r[0], l[0], r[2], l[2], r[1], l[1]), mk(dict(x=x, y=y, yaw=18., roll=0., pitch=85., sb=3., st=0., sr=0., hp=84., hy=20., hr=0., ra=0., rr=25., rs=8., la=170., lr=24., ls=-6., re=8., le=8., rk=70., lk=70.), **k))
def thrown_arch(who, G, n, dur, X=(-15, -29, -35, -43, -49), Y=(47, 49, 10), wp=(3, 18, 30, 540), tilt=0., end=None, hatk=None, arms=(60, 95), legs=(30, 20), pre=None):
    """cut open upwards: bent back like a drawn bow, feet leaving last, held against the sky, then flat on his back"""
    x0, x1, x2, x3, x4 = X; z = LIMP; e = end or BACK(G, x4)
    k = [(0, full(G, z, F(G['rfx'], G['lfx'], 20, -10), y=42, x=-6, yaw=G['yaw']*.6, pitch=-20, sb=-22, st=16, hp=-8, hy=14, hr=10, ra=30, rr=26, rs=6, la=8, lr=26, ls=-3, sa=G['sa'])),
         (2.5, full(G, z, FT(x0, 34, 6, 34, -50, 5, 1), y=Y[0], x=x0, yaw=26, pitch=-42, sb=-30, st=10, hp=-54, hy=14, hr=6, ra=arms[0]-30, rr=28, rs=6, la=arms[1]-60, lr=27, ls=-4)),
         (6, full(G, z, FT(x1, 41, 22, 30, -40, 14+legs[0]*.6, legs[1]*.6), y=Y[1], x=x1, yaw=18, pitch=-72+tilt, sb=-36, st=4, hp=-108, hy=14, ra=arms[0]+30, rr=28.4, rs=6, la=arms[1]+20, lr=28, ls=-5, rk=20, lk=30)),
         (9.5, full(G, z, FT(x2, 42, 24, 20, -46, 12+legs[0]*.6, legs[1]*.55), y=Y[1]-1.2, x=x2, yaw=17, pitch=-77+tilt, sb=-38, st=3, hp=-114, hy=14, ra=arms[0]+44, rr=28.4, rs=6, la=arms[1]+34, lr=28, ls=-5, rk=20, lk=30)),
         (13, full(G, z, FT(x3, 40, 34, 60, 40, legs[0]+6, legs[1]+4), y=Y[2], x=x3, yaw=16, pitch=-94, sb=2, st=0, hp=-78, hy=16, ra=arms[0]+10, rr=27, rs=8, la=arms[1]-10, lr=27, ls=-5), 'in'),
         (15, full(e, FT(x3-2, 45, 40, 60, 50, 12, 16), y=Y[2]+.4, x=x3-2, pitch=-88, ra=arms[0]+60, la=arms[1]-40), 'in'),
         (16.4, mk(e, x=x4+4, y=e['y']+2.8, pitch=-83, hp=-74, rfy=1, lfy=1)), (18, mk(e, x=x4+2, y=e['y'], lfy=5.)), (20, mk(e, x=x4+1, y=e['y']+.9, hp=e['hp']+4)), (23, e), (n-1, e)]
    s = (n-1)/33.; k = [((q[0] if q[0] < n-1 else n-1),)+tuple(q[1:]) for q in k]
    if pre: pre(k)
    c = clip(K(k, n, dict(hp=.5)), dur=dur); let_go(c, who, *wp); c['hold'] = True
    if hatk: hat_off(c, who, **hatk)
    return c
def thrown_fold(who, G, n, dur, X=(-15, -31, -37, -43, -47, -51), Y=(46, 51, 11), wp=(3, 19, 34, -540), end=None, hatk=None, up=1.):
    """hit in the belly: folded round the blow, flying seat first with arms and legs left behind, over on to his shoulders, heels last"""
    x0, x1, x2, x3, x4, x5 = X; z = LIMP; e = end or BACK(G, x5)
    k = [(0, full(G, z, F(G['rfx'], G['lfx'], 0, 0), y=40, x=-9, yaw=30, pitch=14, sb=44, st=0, hp=40, hy=14, ra=-14, rr=25, rs=2, la=-6, lr=25, ls=2, sa=G['sa'])),
         (2.5, full(G, z, FT(x0, 40, 24, 24, -20, 2, 1), y=Y[0], x=x0, yaw=26, pitch=-4, sb=50, hp=34, hy=14, ra=2, rr=28, rs=2, la=10, lr=28, ls=2)),
         (6, full(G, z, FT(x1, 47, 43, 30, 14, 26*up+4, 18*up+4), y=Y[1], x=x1, yaw=22, pitch=-22, sb=58, hp=22, hy=14, ra=10, rr=28.4, rs=2, la=20, lr=28.4, ls=2, rk=6, lk=6)),
         (9.5, full(G, z, FT(x2, 47, 42, 40, 24, 30*up+4, 22*up+4), y=Y[1]-1, x=x2, yaw=21, pitch=-28, sb=60, hp=14, hy=14, ra=16, rr=28.4, rs=2, la=28, lr=28.4, ls=2, rk=6, lk=6)),
         (13, full(G, z, FT(x3, 36, 42, 70, 56, 40*up, 30*up), y=Y[2], x=x3, yaw=18, pitch=-66, sb=26, hp=-40, hy=16, ra=34, rr=28, rs=6, la=50, lr=28, ls=-3), 'in'),
         (15.5, full(G, z, FT(x4, 4, 26, 110, 86, 54*up, 50*up), y=13.5, x=x4, yaw=16, pitch=-112, sb=12, hp=-70, hy=16, ra=80, rr=27, rs=8, la=110, lr=27, ls=-5), 'out'),
         (18, full(G, z, FT(x4-1, 22, 38, 90, 70, 48*up, 36*up), y=11.5, x=x4-1, yaw=16, pitch=-101, sb=4, hp=-80, hy=17, ra=130, rr=27, rs=8, la=70, lr=26, ls=-6)),
         (21, mk(e, FT(x5+1, 48, 46, 56, 54, 1, 7), y=e['y']+.2, x=x5+1), 'in'),
         (22.5, mk(e, y=e['y']+1.6, rfy=e['rfy']+5, lfy=1.)), (24.5, mk(e, y=e['y'], rfy=e['rfy'], lfy=2.2)), (26.5, e), (n-1, e)]
    c = clip(K(k, n, dict(hp=.5)), dur=dur); let_go(c, who, *wp); c['hold'] = True
    if hatk: hat_off(c, who, **hatk)
    return c

def LG(d, who, front=27., back='l', slack=.8):
    """a lunge: the back leg runs straight from hip to heel, the front knee stands over its own toes"""
    d = dict(d); f = 'r' if back == 'l' else 'l'; d[f+'fx'] = (d['x']+front)/KF; b = back+'fx'; d[b] = d['x']/KF-20
    for _ in range(140):
        if solve(d, bod(who)).get(back+'short', 0) > slack: break
        d[b] -= .25
    return d
def breath(G, n, a=1., dur=1.73, fn=None):
    """in quickly, a moment full, out for a long time"""
    out = []
    for i in range(n):
        p = i/n; w = float(np.interp(p, [0, .30, .42, 1.], [0, 1, 1, 0])); w = w*w*(3-2*w); q = float(np.interp((p-.08) % 1, [0, .30, .42, 1.], [0, 1, 1, 0])); q = q*q*(3-2*q); d = dict(G)
        d['y'] += .9*a*w; d['sb'] -= 3.*a*w; d['hp'] += 1.6*a*q; d['ra'] += 2.*a*q; d['sa'] += 2.6*a*q; d['la'] += 2.*a*q
        if fn: d.update(fn(p, w, q, d))
        out.append(d)
    return clip(out, dur=dur, loop=True)
def stride(G, who, n=24, kind=None, v=105, vel=60, up=None, stance=.60, lift=0., **k):
    P, st = gait(n, WALK if kind is None else kind, stance=stance, lift=lift, **k)
    keep = {q: G[q] for q in G if q not in ('y', 'x', 'z') and not q.startswith(('rf', 'lf')) and q not in ('rk', 'lk')}
    def fn(p, d):
        c = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p); return dict(keep, **up(p, c, s, np.cos(4*np.pi*(p-.12)), G))
    return clip(add(P, fn), loop=True, stride=st, dur=st/v, vel=vel)
def seq(keys, n, dur, lag=None, ref=None, **k): return clip(step(K(keys, n, lag)), dur=dur, **k)
def screw(P, a, b, phi, tilt, lag=1.):
    """drawings a..b: the body turns about its own length while it lies back in the air; phi(i) the turn, tilt(i) how far from upright"""
    def put(i, f, t, ks, last):
        M = rz(t) @ ry(-f); v = [np.degrees(np.arctan2(M[2, 0], M[0, 0])), -np.degrees(np.arcsin(np.clip(M[1, 0], -1, 1))), np.degrees(np.arctan2(-M[1, 2], M[1, 1]))]
        for k, x in zip(ks, v): x = float(x) if k in ('pitch', 'hp') else float(x+360*round((last.get(k, 0)-x)/360)); P[i][k] = x
    lp = P[a-1] if a else {}
    for i in range(a, b+1): put(i, phi(i), tilt(i), ('yaw', 'pitch', 'roll'), lp); put(i, phi(i-lag), tilt(i-lag)+8, ('hy', 'hp', 'hr'), lp); lp = P[i]
    o = {k: P[b][k] for k in ('yaw', 'hy')}
    for i in range(b+1, len(P)):
        for k, v in o.items(): P[i][k] = float(P[i][k]+360*round((v-P[i][k])/360))
def spun(who, G, n, dur, wp, turns=1, X=(-8, -20, -30, -44, -54), up=50, hatk=None, arm=28., t=(3, 7, 11, 15), lay=None):
    """the blow turns him: off the ground, round and round his own length with arms and weapon flung wide, flat on his face the other way"""
    x0, x1, x2, x3, x4 = X; Y = G['yaw']*.6; z = dict(LIMP, rfz=2, lfz=-2); t0, t1, t2, t3 = t
    e = full(G, LIMP, FT(x4, 60, 57, -86, -88, 1, 1), mk(dict(y=8., x=x4, yaw=168., pitch=85, sb=3, hp=84, hy=160., ra=-8, rr=24, rs=6, la=191, lr=26, ls=-7, re=8, le=8, rk=70, lk=70), **(lay or {})))
    k = [(0, full(G, z, F(G['rfx'], G['lfx'], 10, -20), y=41, x=-6, yaw=Y+20, st=34, pitch=-14, sb=-22, sr=10, hp=-24, hr=14, hy=34, ra=36, rr=arm, rs=4, la=160, lr=arm, ls=-4, sa=G['sa'])),
         (t0, full(G, z, FT(x0, 30, 8, -10, -50, 6, 1), y=46, x=x0, yaw=Y+60, st=30, pitch=-30, sb=-26, hp=-40, hy=70, ra=80, rr=arm, rs=4, la=130, lr=arm, ls=-4)),
         (t1, full(G, z, FT(x1, 40, 22, -20, -60, 24, 6), y=up, x=x1, st=22, sb=-28, ra=150, rr=arm, rs=2, la=40, lr=arm, ls=-2, rk=24, lk=24)),
         (t2, full(G, z, FT(x2, 40, 34, -50, -40, 34, 14), y=up-1.5, x=x2, st=14, sb=-28, ra=205, rr=arm, rs=2, la=90, lr=arm, ls=-2, rk=24, lk=24)),
         (t3, full(e, FT(x3, 38, 44, -70, -60, 22, 14), x=x3, y=e['y']+1.5, sb=-14, st=4, ra=-14, la=215), 'in'),
         (t3+1.6, mk(e, x=x3-4, y=e['y']+3.6, pitch=81, sb=8, hp=70, rfy=9, lfy=2.)), (t3+4, mk(e, x=x4+2, rfy=2, lfy=1)), (t3+5.6, mk(e, x=x4+1, y=e['y']+.9)), (t3+8, e), (n-1, e)]
    P = K(k, n); f1 = 180.+360*(turns-1)+(-12); u = lambda i, a, b: float(np.clip((i-a)/(b-a), 0, 1))
    screw(P, t0, t3, lambda i: Y+60+(f1-Y-60)*u(i, t0, t3), lambda i: 30+48*(1-(1-u(i, t0, t1+1))**2)+8*u(i, t2, t3))
    for d in P[t0:]: d['rfa'] = d['yaw']*.65; d['lfa'] = -d['yaw']*.65
    c = clip(P, dur=dur); let_go(c, who, *wp); c['hold'] = True
    if hatk: hat_off(c, who, **hatk)
    return c
def tip_of(d, who, J=None):
    g, J = grip_at(d, who); L = SPAN[who][0] if not bow(who) else 0; return project(g+J['sd']*(L+d.get('slide', 0)), d)
def onsheet(c, who, m=121.):
    """a point that would leave the paper turns towards the eye, and the lens steps back a little"""
    for d in c['poses']:
        if d.get('loose', 0) > .5: continue
        p = tip_of(d, who); n = 0; s0 = d['ss']; l0 = d['lens'] = min(d.get('lens', .2), .28); off = lambda p: max(abs(p[0])-m, p[1]-149, 0)
        while off(p) > 0 and n < 40:
            n += 1; d['lens'] = max(.06, l0-.03*n); q = dict(d, ss=d['ss']+(1.5 if d['ss'] >= 0 else -1.5)); a = tip_of(q, who)
            q2 = dict(d, ss=-abs(d['ss'])-1.5) if n == 1 and abs(d['ss']) < 12 else q; d['ss'] = min((q, q2), key=lambda z: off(tip_of(z, who)))['ss'] if abs(d['ss']) < 48 else d['ss']; p = tip_of(d, who)
    return c

def turned(d, a):
    """the same drawing after a whole turn: nothing on the paper changes, the numbers go on"""
    return mk(d, yaw=d['yaw']+a, hy=d['hy']+a, rfa=d['rfa']-.35*a, lfa=d['lfa']+.35*a)
def KNP(G, x, y=25., r=-22, l=-27, **q):
    """on both knees; r and l are how far behind the hips the toes are"""
    return mk(G, LIMP, F((x+r)/KF, (x+l)/KF), dict(rfp=-82, lfp=-84, rfy=1, lfy=1, rk=26, lk=26), mk(dict(x=x, y=y, yaw=28, st=0, sr=0, hr=0, pitch=0, sb=8, hp=20, hy=14, ra=-96, rr=26, rs=6, la=-84, lr=25, ls=-2), **q))
def KNL(G, x, y=25., r=22, l=27, turn=168., **q):
    """on both knees with his back to you, looking the other way"""
    return mk(G, LIMP, F((x+r)/KF, (x+l)/KF), TOE(turn, turn, turn), dict(rfp=-82, lfp=-84, rfy=1, lfy=1, rk=26, lk=26), mk(dict(x=x, y=y, yaw=turn, st=0, sr=0, roll=0, hr=0, pitch=0, sb=8, hp=20, hy=turn-6, ra=-84, rr=26, rs=6, la=-96, lr=25, ls=-2), **q))
def tree(G, th, xt, way=1, y=8., **q):
    """stiff as a post about his own toes (way 1: on to his face) or heels (way -1: on to his back)"""
    s, c = np.sin(th*D2R), np.cos(th*D2R); x = xt+way*(49.+(10. if way > 0 else 4.)*s*s)*s; h = 50.6*c+y*s**3
    ft = dict(rfx=(xt+3*s)/KF, lfx=(xt-3+3*s)/KF, rfp=-way*th*(.98 if way > 0 else .7), lfp=-way*th*(1. if way > 0 else .66), rfy=.3, lfy=.3)
    return mk(G, LIMP, ft, mk(dict(x=float(x), y=float(h), pitch=way*(th-2.), rk=60, lk=60, st=0, sr=0, hr=0), **q))
def topple(G, i0, i1, xt, way=1, a0=4., y=8., n=5, **q):
    """keys for that fall: slow to begin, then all at once. q: channel -> (from, to)"""
    out = []
    for u, th in zip((0, .38, .62, .80, .92, 1.), (a0, a0+8, a0+22, a0+42, 66, 87)):
        out.append((i0+(i1-i0)*u, tree(G, th, xt, way, y, **{k: v[0]+(v[1]-v[0])*(th-a0)/(87-a0) for k, v in q.items()})))
    return out

def hold_at(P, who, a, b, x, y, k='r', centre=None):
    """drawings a..b keep a hand at a point on the paper; centre: how high the middle of a planted shaft stays"""
    for i in range(a, b+1):
        grab(P[i], who, k, x(i) if callable(x) else x, y(i) if callable(y) else y, hold=True)
        if centre is not None: g, _ = grip_at(P[i], who); P[i]['slide'] = float(centre-g[1])
    return P
