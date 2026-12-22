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
# Nobody leaves the ground when he dies. Three ways down, told by weight: the knees go first, then a hip, then a shoulder, and the head last.
# up: how long he is held upright by the blow before anything gives, in seconds; wp: where the weapon comes to lie (grip, angle). It drops out of the
# hand when the knees go and falls beside him
def _down(who, k, n, dur, wp, rel, hatk, name=None):
    k = sorted(k, key=lambda q: q[0]); f = (n-1)/dur; k = [(min(q[0]*f, n-1.),)+tuple(q[1:]) for q in k]; k = [q for i, q in enumerate(k) if i == len(k)-1 or q[0] < n-1.01]
    if k[-1][0] < n-1: k.append((n-1,)+tuple(k[-1][1:]))
    c = clip(step(K(k, n, dict(hp=.6, la=.4))), dur=dur); r = int(round(rel*f)); x1, a1 = wp if not bow(who) else (wp[0]+6, 90.)      # a bow is measured from upright
    let_go(c, who, r, max(4, int(round((7. if who != 'brute' else 6.)*f/30))), x1, a1, rattle=3.); c['hold'] = True
    if hatk: hat_off(c, who, int(round(hatk[0]*f)), max(6, int(round(.34*f))), hatk[1], hatk[2], g=300.)
    return c
def _marks(c, n, dur, T):
    """the drawings that are painted when the clip is held for a picture: (second, how long)"""
    f = (n-1)/dur; c['at'] = [(int(round(min(n-1, a*f))), b) for a, b in T]; return c
def lying(e, **k):
    """on his back with nothing held up: one arm thrown along the road past his head, the other beside his hip, the skull on the ground, his knees rolled over to one side"""
    x = e['x']; return mk(e, **mk(dict(y=8.4, pitch=-98., sb=2., hp=-98., hr=14., hy=34., ra=-7., rr=28., rs=11., re=0., la=196., lr=28.4, ls=-14., le=0., rfx=(x+47)/KF, lfx=(x+40)/KF, rfy=1., lfy=1., rfp=48., lfp=20., rfa=40., lfa=30., rk=150., lk=-70.), **k))
def slump(G, k, x, back=False, y=8.8, slow=1.):
    """a man who stayed sitting or kneeling when he died: a breath, and then he goes over too. Nobody is left upright on the road"""
    t = k[-1][0]; s = slow; e = lying(BACK(G, x), y=y-.4, la=-176., lr=20.) if back else FACE(G, x, r=(-50, 1, -84), l=(-44, 1, -84), y=y, pitch=91, sb=3, hr=14, ra=-8, rr=25, rs=9, re=0, la=-176, lr=28.4, ls=-7, le=0, rk=60, lk=80)
    p = k[-1][1]; m = mk(mix_(p, e, .62), y=(p['y']+e['y'])*.5+2.)
    return k+[(t+5*s, m, 'in'), (t+8*s, mk(e, y=y+1.6, rfy=3., lfy=3.), 'in'), (t+10*s, e), (t+15*s, e)]
def mix_(a, b, u): return {q: a[q]*(1-u)+b[q]*u if q in b and isinstance(a[q], (int, float)) else a[q] for q in a}
def arch_fall(who, G, n, dur, up=.22, wp=(34, 0.), end=None, hatk=None, back=0., marks=False):
    """opened from below: his chest goes up, his head goes back, and there he hangs from nothing; then both knees at once, and over on to a hip and his back"""
    z = LIMP; a = .07; b = a+up; e = end or BACK(G, -30, r=(24, 0, -10), l=(33, 0, -10), y=9.5, pitch=-90, sb=-6, rk=60, lk=50, ra=20, rr=27, rs=9, la=152, lr=27, ls=-9, hr=10)
    last = lying(e)      # and then it all goes out of him: hands, head and knees find the road
    U = full(G, z, F(G['rfx']-4 if G['rfx'] > 0 else G['rfx']-8, G['lfx']-8 if G['rfx'] > 0 else G['lfx']-4, 12 if G['rfx'] > 0 else -40, -40 if G['rfx'] > 0 else 12), dict(y=43, x=-9, yaw=26, pitch=-16+back, sb=-34, st=10, hp=-46, hy=14, hr=8, ra=-52, rr=27, rs=8, sa=-46, la=158, lr=26, ls=-7, le=10, rk=16, lk=20, mood=1.))
    k = [(0, mk(U, x=-4, y=41, pitch=-4, sb=-14, hp=-10, ra=-20, sa=-20, la=20)), (a, mk(U, sb=-30)), (a+.10, still(U, y=1.4, sb=-4, hp=-6, x=-2)), (b, still(U, y=.4, sb=-5, hp=-10, x=-3, ra=-10, la=-20)),
         (b+.15, KNP(G, -8, y=22.6, pitch=-4, sb=-4, hp=-6, hr=6, ra=-84, rr=27, la=-150, lr=26), 'in'), (b+.22, KNP(G, -9, y=25., pitch=-8, sb=-16, hp=-34, hr=10, ra=-92, rr=27, la=-124, lr=26)), (b+.40 if dur-b > .75 else b+.32, KNP(G, -10, y=24.6, pitch=-14, sb=-22, hp=-46, hr=14, ra=-98, rr=27, la=-112, lr=26))]
    t = k[-1][0]
    k += [(t+.12, mk(e, y=8., rfy=e.get('rfy', 0.)+6, lfy=e.get('lfy', 0.)+6, x=e['x']+5, yaw=30, pitch=-58, sb=-26, hp=-70, ra=8, la=120), 'in'), (t+.22, mk(e, x=e['x']+1, y=e['y']+1.6, pitch=-84, hp=-74)), (t+.31, e), (t+.42, mix_(e, last, .7), 'in'), (t+.52, last), (dur, last)]
    c = _down(who, k, n, dur, wp, b+.05, hatk and (t+.10, *hatk))
    return _marks(c, n, dur, [(a+.04, .12), (a+.12, up*.5), (b, up*.5), (b+.15, .10), (b+.25, .22), (t+.10, .10), (t+.22, .12), (t+.40, .12), (dur, max(.2, dur-t-.5))]) if marks else c
def fold_fall(who, G, n, dur, up=.22, wp=(38, 0.), end=None, hatk=None, marks=False):
    """hit in the belly: he closes round it like a hand and gives one step; one knee, the other knee, his shoulder, his cheek"""
    z = LIMP; a = .07; b = a+up; fr = G['rfx'] > 0; e = end or FACE(G, 13, r=(-52, 1, -84), l=(-44, 1, -84), y=8.8, pitch=90, sb=3, hr=14, ra=-8, rr=25, rs=9, re=0, la=-176, lr=28.4, ls=-7, le=0, rk=60, lk=80)
    near, far = (max(G['rfx'], G['lfx'])-12, min(G['rfx'], G['lfx'])-10); ft = F(near, far, 18, -30) if fr else F(far, near, -30, 18)
    U = full(G, z, ft, dict(y=38, x=-14, yaw=30, st=-4, pitch=38, sb=48, hp=46, hy=14, hr=6, ra=-58, rr=25, rs=4, sa=-24, la=-62, lr=13, ls=6, le=26, rk=18, lk=18, mood=1.))
    one_ = mk(U, F(near-6, far+2, 0, -78) if fr else F(far+2, near-6, -78, 0), y=26.5, x=-17, pitch=26, sb=44, hp=50, ra=-78, rr=26, sa=-30)
    k = [(0, mk(U, F(near+12, far) if fr else F(far, near+12), x=-5, y=39, pitch=20, sb=30, hp=14, ra=-34, la=-30)), (a, U), (a+.09, still(U, y=-1.4, sb=4, hp=6)), (b, still(U, y=-2., x=1, sb=5, hp=9)),
         (b+.14, one_, 'in'), (b+.27, KNP(G, -16, y=23., pitch=20, sb=36, hp=54, ra=-92, rr=26, la=-58, lr=14, ls=6, le=20), 'in'), (b+.33, KNP(G, -15, y=24.4, pitch=20, sb=32, hp=48, ra=-90, rr=26, la=-58, lr=14, ls=6, le=20))]
    t = b+.36 if dur-b < .75 else b+.44; k.append((t, KNP(G, -12, y=24.6, pitch=28, sb=32, hp=50, ra=-86, rr=26, la=-58, lr=14, ls=6, le=20)))
    k += [(t+.15, mk(e, x=6, y=19, pitch=72, sb=30, hp=74, rfx=(-26)/KF, lfx=(-31)/KF, ra=-10, rk=36, lk=40), 'in'), (t+.23, mk(e, y=12.5, x=10, pitch=86, sb=16, rfx=(-32)/KF, lfx=(-34)/KF)), (t+.33, e), (dur, e)]
    c = _down(who, k, n, dur, wp, b+.10, hatk and (t+.10, *hatk))
    return _marks(c, n, dur, [(a+.03, .12), (a+.12, up*.45), (b, up*.55), (b+.14, .12), (b+.29, .18), (t+.10, .10), (t+.21, .10), (dur, max(.2, dur-t-.3))]) if marks else c
def turn_fall(who, G, n, dur, up=.22, wp=(26, 0.), hatk=None, marks=False):
    """the blow turns him by the shoulder: he goes round on his own feet, one step, his back to the man who did it; stands there; and folds up slowly"""
    a = .20; b = a+up; A = lambda x, y, t, r, l, rp, lp, **q: mk(G, LIMP, F(r, l, rp, lp), TOE(t, t, t), mk(dict(x=x, y=y, yaw=t, st=0, sr=0, hr=0, lens=.25, rk=20, lk=16), **q))
    S0 = full(G, LIMP, dict(y=42, x=-6, yaw=52, st=30, pitch=-10, sb=-14, hp=-14, hy=26, ra=-6, rr=27, rs=6, sa=-8, la=166, lr=26)); X = -19.
    U = A(X, 44, 166, X-15, X+13, 6, -26, pitch=12, sb=6, hp=20, hy=158, hr=8, ra=-66, rr=27, rs=8, la=-112, lr=26, ls=-4, sa=-40)
    e = full(G, LIMP, FT(-46, 56, 50, -86, -84, 1, 1), TOE(168, 168, 168), dict(y=8.4, x=-46, yaw=168., pitch=86, sb=5, hp=80, hy=156., hr=12, ra=-150, rr=24, rs=6, la=-196, lr=23, ls=-7, re=8, le=8, rk=70, lk=70))
    k = [(0, S0), (.10, A(-14, 43, 112, X-15, min(G['lfx'], G['rfx']) if G['rfx'] > 0 else G['lfx'], -30, 0, st=22, pitch=-4, sb=-8, hp=-10, hy=84, ra=-18, rr=28, rs=6, la=-176, lr=27, sa=-20)), (a, U, 'out'), (a+.08, still(U, y=.6, sb=-3, hp=-6)), (b, still(U, y=-.6, sb=5, hp=12, pitch=3)),
         (b+.17, KNL(G, X-2, y=21.8, sb=24, pitch=6, hp=34, ra=-70, la=-104), 'in'), (b+.25, KNL(G, X-3, y=25, sb=16, pitch=10, hp=28, ra=-82, la=-98))]
    t = b+.28 if dur-b < .75 else b+.44; k.append((t, KNL(G, X-5, y=24.8, sb=22, pitch=20, hp=36, hr=8, ra=-80, la=-98)))
    k += [(t+.16, mk(e, y=17, x=X-18, pitch=68, sb=24, hp=66, rfx=(X+20)/KF, lfx=(X+15)/KF, rk=30, lk=34), 'in'), (t+.23, mk(e, x=X-23, y=11.5, pitch=83, sb=12, rfx=(X+24)/KF, lfx=(X+20)/KF)), (t+.33, e), (dur, e)]
    P0 = dict(rfa=0., lfa=0.); c = _down(who, k, n, dur, wp, b+.04, hatk and (t+.10, *hatk))
    return _marks(c, n, dur, [(.05, .10), (.14, .10), (a+.05, up*.5), (b, up*.5), (b+.17, .12), (b+.30, .18), (t+.10, .10), (t+.21, .10), (dur, max(.2, dur-t-.3))]) if marks else c
def falls(who, G, *names, **o):
    """fall_*: a man under a finishing cut. Struck; held upright for as long as the picture needs him; and down"""
    F_ = dict(arch=arch_fall, fold=fold_fall, turn=turn_fall); C = {}
    for q in names:
        dur, up = 1.9, .55; f = o.get(q, {}); C['fall_'+q] = c = F_[q](who, G, 58, dur, up=up, marks=True, **dict({k: v for k, v in o.items() if k == 'hatk'}, **f)); a = .20 if q == 'turn' else .07
        c['beats'] = [0., round(a, 2), round(a+up, 2), round(a+up+(.44 if q != 'arch' else .40)+.33, 2)]      # struck, upright, going down, down
    return C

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
def stride(G, who, S=100., T=1., up=None, run=False, vel=60, **k):
    """how he comes on: gaits.py does the feet, up() says what this man's back and arms do about it"""
    from gaits import stroll, RUNHELD, WALKHELD
    keep = {q: G[q] for q in G if q not in ('y', 'x', 'z') and not q.startswith(('rf', 'lf')) and q not in ('rk', 'lk')}
    fn = lambda p, d: dict(keep, **up(p, np.cos(2*np.pi*p), np.sin(2*np.pi*p), np.cos(4*np.pi*(p-.12)), G))
    P, c = stroll(bod(who), fn, S=S, T=T, run=run, held=RUNHELD if run else WALKHELD, **k); return clip(P, vel=vel, **c)
def seq(keys, n, dur, lag=None, ref=None, **k): return clip(step(K(keys, n, lag)), dur=dur, **k)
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
