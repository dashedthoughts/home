"""More life for the five ordinary foes: a fidget, a fright, a charge, three more deaths, a second recoil, a second way to throw the main blow.
Tempers: the bandit is jumpy and showy, the archer patient and cold, the spearman drilled and stiff, the duelist quiet and proud, the brute heavy and slow.

A pose may say a few extra things here (opt-in, nothing changes for a pose that does not say them):
  slide          the shaft runs this far through the right hand (a spear can be stood on its butt)
  loose, wx..wz  the weapon has left the hand and lies or flies with its grip at this point, turned by sa/ss as always
  hatoff, hx..hz the hat has left the head: its crown sits over this point, turned by ha (0 upright, 180 on its crown)
  lie            the empty scabbard settles along the ground, towards +x or -x, instead of standing up out of a fallen man"""
import copy
from clips_foes import *
from clips_foes import LOOKS
import figure as _fig
if not getattr(_fig.Figure, 'can_drop', False):
    _gear = _fig.Figure.gear
    def _gear2(s, m, C, J, P):
        if P.get('loose', 0) > .5:
            W = np.array([P['wx'], P['wy'], P['wz']]); e = np.array([0., 1., 0]); J = dict(J)
            if s.L['weapon'] == 'bow': J['lwr'], J['lel'] = W-e*2, W-e*3
            else: J['rwr'], J['rel'] = W-e*1.9, W-e*2.9
        elif P.get('slide', 0): d = J['sd']*P['slide']; J = dict(J); J['rwr'], J['rel'] = J['rwr']+d, J['rel']+d
        if P.get('lie', 0):
            J = dict(J); w = abs(P['lie']); d = J['sayad']*(1-w)+np.array([np.sign(P['lie']), .02, .12])*w; k0 = J['koi']; d = unit(d); ln = 43.
            if k0[1]+d[1]*ln < 1.6: h = np.array([d[0], 0, d[2]]); d[1] = np.clip((1.6-k0[1])/ln, -1, 1); d[[0, 2]] = unit(h if np.linalg.norm(h) > .05 else np.array([np.sign(P['lie']), 0, 0]))[[0, 2]]*np.sqrt(1-d[1]**2)
            J['sayad'] = d
        if P.get('hatoff', 0) > .5:
            R, Hh = HATS[s.L['hat']]; q = rz(P['ha']) @ rx(P.get('hb', 14.)); hx, hu, hz = q[:, 0], q[:, 1], q[:, 2]; c0 = np.array([P['hx'], P['hy'], P['hz']])
            rr = np.array([.01, .07, .30, .62, .87, 1.0])*R; yy = np.array([1.06, .97, .68, .33, .09, -.04])*Hh
            _fig.loft(m, [c0+hu*y for y in yy], [hx]*6, [hz]*6, rr, rr, HAT, na=48, cap=False); m.N[-1] = m.N[-1]*np.sign((m.N[-1]@hu).sum())
            _fig.loft(m, [c0+hu*(y-.55) for y in yy], [hx]*6, [hz]*6, rr*.985, rr*.985, _fig.HATIN, na=48, cap=False); m.N[-1] = -m.N[-1]*np.sign((m.N[-1]@hu).sum())
        return _gear(s, m, C, J, P)
    _fig.Figure.gear = _gear2; _fig.Figure.can_drop = True
HATS = dict(kasa=(17.2, 8.3), jingasa=(10.4, 5.3))
_keyed = keyed
def keyed(keys, n, **k):
    """a key that is a guard stance says everything: nothing (a rolled head, a twisted rib cage) may be left over from the move"""
    full = [(t, dict({q: v for q, v in REST.items()}, **d)) if any(all(d.get(q) == v for q, v in g.items()) for g in GS.values()) and t in (0, keys[-1][0], keys[-2][0]) else (t, d) for t, d in keys]
    return _keyed(full, n, **k)

FOES = ('bandit', 'archer', 'spear', 'duelist', 'brute')
GS = dict(bandit=GUARD, archer=AG, spear=SG, duelist=GUARD, brute=CG)
KF = (56/51.6)*1.06                                   # a foot channel of 1 is this many units on the paper
def bod(who): return LOOKS[who]['B']
def bow(who): return who == 'archer'
def FT(x, r, l, rp=0, lp=0, ry_=0, ly=0, **k):        # feet given from the hip, for a body that is off them
    return dict(rfx=(x+r)/KF, lfx=(x+l)/KF, rfp=rp, lfp=lp, rfy=ry_, lfy=ly, **k)
def TOE(yaw, r, l): return dict(rfa=r-.35*yaw, lfa=.35*yaw-l)      # which way the feet point, whatever the hips do
def grip_at(p, who):
    J = solve(p, bod(who)); a = 'l' if bow(who) else 'r'; return J[a+'wr']+unit(J[a+'wr']-J[a+'el'])*(2. if bow(who) else 1.9), J
def grab(p, who, k, x, y, z=None, hold=False):
    """put a hand (or what it holds) at a point: solves the polar numbers of that arm"""
    B = bod(who); ka = (B['upper']+B['fore'])/28.4; T = np.array([x, y, 0.])
    for _ in range(7):
        J = solve(p, B); sh = J[k+'sh']; Z = frame(p['yaw']+p['st'], 0, 0)[:, 2]; t = T.copy()
        if hold: t = t-unit(J[k+'wr']-J[k+'el'])*1.9
        if z is not None and abs(Z[2]) > .3: p[k+'s'] = float(np.clip((z-sh[2])/Z[2], -16, 16))
        d = t-sh-Z*p[k+'s']; a = np.degrees(np.arctan2(d[1], d[0])); a += 360*round((p[k+'a']-a)/360); p[k+'a'] = float(a); p[k+'r'] = float(np.hypot(d[0], d[1])/ka)
    return p
HATTED = ('archer', 'spear')
SPAN = dict(bandit=(43.6, 10.4, 1.1), duelist=(48.6, 10.4, 1.1), spear=(78., 42., 1.3), brute=(52., 10., 3.6))     # tip, butt, half thickness
def low(who, a):
    """how high the grip has to be for nothing to go through the floor"""
    s, c = np.sin(a*D2R), np.cos(a*D2R)
    if bow(who): return max(-(37*c-7*s), 29*c+7*s, 0)+1.2
    t, b, r = SPAN[who]; return max(-t*s, b*s, 0)+r
def let_go(c, who, rel, T, x1, a1, z1=9., ss1=0., rattle=5.):
    """from drawing `rel` on the weapon is on its own: it falls as things fall, one end strikes first, then it lies down"""
    P = c['poses']; n = len(P); g0, _ = grip_at(P[rel], who); a0, s0 = P[rel]['sa'], P[rel]['ss']; dt = c['dt'][rel]; g = 600*dt*dt; yg = low(who, a0+(a1-a0)*.9); vy = (yg-g0[1])/T+g*T/2
    for i in range(rel, n):
        t = i-rel; u = min(1., t/T); q = max(0., t-T)
        f = .9*u if t <= T else 1-.1*max(0., 1-q/3.)**2; a = a0+(a1-a0)*f
        if q > 0: a += rattle*np.exp(-q/2.6)*np.sin(q*1.9)*np.sign(a1-a0 or 1)
        y = g0[1]+vy*t-g*t*t/2 if t <= T else low(who, a)+rattle*.45*abs(np.sin(q*.75))*np.exp(-q/2.4)
        x = g0[0]+(x1-g0[0])*(.92*u if t <= T else 1-.08*np.exp(-q/2.2))
        P[i].update(loose=1., wx=float(x), wy=float(max(y, low(who, a))), wz=float(g0[2]+(z1-g0[2])*u), sa=float(a), ss=float(s0+(ss1-s0)*u), two=0., drawn=1., draw=0., arrow=0., slide=0.)
        P[i]['lopen' if bow(who) else 'ropen'] = 1.
    return c
def hat_off(c, who, rel, T, x1, a1, z1=-9., g=420.):
    """from drawing `rel` on the hat goes its own way, tumbles, and rocks to rest"""
    P = c['poses']; n = len(P); R, Hh = HATS[LOOKS[who]['hat']]; J = solve(P[rel], bod(who)); F = J['Fh']; H = 14.2*bod(who)['head']; p0 = J['hdb']-F[:, 1]+F[:, 0]*.5+F[:, 1]*H*.56+F[:, 0]*.6; u = (F @ rz(-8))[:, 1]
    a0 = np.degrees(np.arctan2(-u[0], u[1])); a0 += 360*round((-P[rel]['hp']-a0)/360); dt = c['dt'][rel]; g = g*dt*dt; lo = lambda a: max(R*abs(np.sin(a*D2R)), -1.06*Hh*np.cos(a*D2R))+.5
    vy = (lo(a0+(a1-a0)*.92)-p0[1])/T+g*T/2
    for i in range(rel, n):
        t = i-rel; w = min(1., t/T); q = max(0., t-T); a = a0+(a1-a0)*(.92*w if t <= T else 1-.08*np.exp(-q/2.)*np.cos(q*1.1))
        y = p0[1]+vy*t-g*t*t/2 if t <= T else 0.; P[i].update(hat=1., hatoff=1., hx=float(p0[0]+(x1-p0[0])*(.93*w if t <= T else 1-.07*np.exp(-q/2.))), hy=float(max(y, lo(a))), hz=float(p0[2]+(z1-p0[2])*w), ha=float(a), hb=float(14*w))
    return c
def lay_saya(c, sg):
    for p in c['poses']: w = float(np.clip((abs(p['pitch'])-30)/45, 0, 1)); p['lie'] = sg*w*w*(3-2*w)
    return c
def lean_on(c, who, a, b, tip, ang, k='r', ease=3):
    """drawings a..b: the hand stays on a weapon whose point rests on the ground at `tip`; ang(i) is how it stands"""
    P = c['poses']; L = SPAN[who][0]
    for i in range(a, b+1):
        s = ang(i) if callable(ang) else ang; P[i]['sa'] = float(s); P[i]['ss'] = 0.; w = min(1., (i-a+1)/ease); q = dict(P[i])
        grab(q, who, k, tip[0]-np.cos(s*D2R)*L, tip[1]-np.sin(s*D2R)*L, hold=True)
        for h in (k+'a', k+'r'): P[i][h] = float(P[i][h]*(1-w)+q[h]*w)
    return c
def clear(c, who):
    """a held weapon never goes through the floor: turn it the least that keeps it out"""
    for p in c['poses']:
        if p.get('loose', 0) > .5: continue
        g, J = grip_at(p, who); y = g[1]+J['sd'][1]*p.get('slide', 0); up = 1 if J['sd'][1] < 0 else -1
        for q in np.arange(0, 100, 1.5):
            a = [z for z in (p['sa']+q, p['sa']-q) if low(who, z) <= y+.2]
            if a: p['sa'] = float(a[0]); break
    return c

# ============================================================ fidgets
def idle2(who):
    G = GS[who]; n = 36
    if who == 'bandit':   # the blade goes up on the shoulder, his toe going, and his free hand says come on, come on; chin out; then a twirl and back to guard
        S = mk(G, F(8, -16, 0, 0), y=47.6, x=-2, yaw=38, pitch=-9, sb=-6, st=-2, two=0., ra=-18, rr=17, rs=2, re=24, sa=151, la=-24, lr=24, ls=0, le=12, lopen=1., hp=-6, hy=12)
        k = [(0, G), (3, mk(G, y=43, x=1.5, ra=-58, sa=4, sb=14, pitch=10, two=1.)), (6.5, mk(S, F(11, -17, -6, -6, 4, 0), y=47, x=0, sa=104, ra=4, rr=22, two=.1, la=-60)), (9.5, mk(S, y=46.6, sa=154)), (11, mk(S, y=47.4, sa=149, la=-4, lr=25)),
             (13, mk(S, la=6, lr=28, rfp=20, hp=-12)), (15.5, mk(S, la=34, lr=15.5, le=22, sa=142, ra=-12, hp=2, y=46.8, pitch=-6)), (18, mk(S, la=4, lr=28, rfp=20, sa=152, hp=-12)), (20.5, mk(S, la=36, lr=15, le=22, sa=142, ra=-12, hp=2, y=46.8, pitch=-6)),
             (23, mk(S, la=-16, lr=27, hr=14, hp=-14, pitch=-13, sb=-8, x=-3)), (26, mk(S, la=-20, lr=26, hr=15, hp=-15, pitch=-13, sb=-8, x=-3.4)), (28, mk(S, y=45.5, sa=205, ra=-40, rr=22, rs=7, pitch=-2, sb=5, la=-60, x=0)), (30, mk(G, F(13, -17, -4, -14, 4, 0), y=44, x=2, sa=318, ra=-46, rr=24, rs=5, two=.1, sb=11, la=-60)), (32.3, mk(G, y=43.4, x=2, sa=398, ra=-38, two=1., sb=11)), (34, mk(G, sa=387)), (35, mk(G, sa=387))]
        c = clip(keyed(k, n, lag=dict(hr=.6, hp=.4)), dur=2.6)
        for d in c['poses'][-2:]: d.update({**REST, **G})
        return c
    if who == 'archer':   # brings the bow up, bends an ear to it, plucks once, waits, plucks again, nods
        U = mk(G, y=47.7, x=-1.2, yaw=66, st=2, la=-10, lr=23, sa=14, ra=-14, rr=14, rs=0, re=34, hp=8, hy=26, hr=10, sb=4, lopen=0.); P = []
        k = [(0, G), (7, mk(U, la=-4, sa=20)), (10, U), (24, mk(U, hr=12)), (28, mk(U, la=-26, hr=0, hp=3, ra=-50, rr=20)), (34, G), (35, G)]; q = keyed(k, n, lag=dict(hp=.8, hr=1.))
        pull = keyed([(0, dict(w=0., d=0.)), (6, dict(w=0., d=0.)), (9, dict(w=1., d=0.)), (12, dict(w=1., d=5.5)), (12.99, dict(w=1., d=5.8)), (13, dict(w=1., d=-1.)), (15, dict(w=.75, d=-3.)), (18, dict(w=1., d=0.)), (21, dict(w=1., d=8.)), (22.99, dict(w=1., d=8.4)), (23, dict(w=1., d=-1.)), (25, dict(w=.6, d=-3.)), (29, dict(w=0., d=0.)), (35, dict(w=0., d=0.))], n)
        for i, (p, m) in enumerate(zip(q, pull)):
            if m['w'] <= 0: continue
            h, J = grip_at(p, who); sd = J['sd']; up = np.array([-sd[1], sd[0], 0]); t = h+up*4-sd*(7+max(0, m['d'])); e = grab(dict(p), who, 'r', t[0], t[1], h[2]+1)
            for z in ('ra', 'rr', 'rs'): p[z] = p[z]*(1-m['w'])+e[z]*m['w']
            if m['d'] > .5 and m['w'] > .9: p['draw'] = .1
        for i in (13, 14, 23, 24): q[i]['ropen'] = 1.
        return clip(q, dur=2.7)
    if who == 'spear':    # drill: heels together, the butt goes down like a stamp, eyes front, and on guard again
        A = mk(G, F(4, -8, 0, 0), y=50.3, x=-3, yaw=30, pitch=-1, sb=0, st=2, two=0., sa=90, ra=-34, rr=20.5, rs=3, re=6, la=-88, lr=27, ls=-1, le=6, lopen=0., hp=0, hy=8, slide=-22.6)
        k = [(0, mk(G, slide=0.)), (3, mk(G, y=44, sa=16, ra=-46, slide=0., two=1.)), (6, mk(A, F(11, -17, 0, -10, 3.5, 0), y=47.5, x=-3, sa=62, ra=-20, rr=21, slide=-8, two=0., la=-60, lr=22)), (9, mk(A, F(4, -16, 0, -8), y=48.6, x=-4, ra=-14, rr=20, sa=88)), (11.5, mk(A, F(4, -12, 0, -6, 0, 3), y=50.5, ra=-8, rr=20.5)), (13.4, mk(A, y=50, ra=-36, rr=20.6, sb=3, hp=5)), (14.5, mk(A, y=50.1, ra=-35)), (17, A), (25, mk(A, y=50.5, hp=-3, sb=-1)),
             (28, mk(A, F(4, -8, 0, 0), y=48.5, ra=-22, rr=20, sa=80, slide=-16, sb=4)), (30.5, mk(G, F(12, -13, 0, -6, 3.5, 2), y=46.5, sa=36, ra=-34, slide=-4, two=.6, x=-1)), (32.3, mk(G, F(18, -15, 0, -10, 0, 2.5), y=43.6, x=1, sa=4, slide=0., two=1.)), (34, mk(G, slide=0.)), (35, mk(G, slide=0.))]
        c = clip(keyed(k, n, lag=dict(hp=.5)), dur=2.6)
        for i in range(13, 26): grab(c['poses'][i], who, 'r', 14.5+c['poses'][i]['x']*.0, 64.6-1.9*.5, hold=False); g, _ = grip_at(c['poses'][i], who); c['poses'][i]['slide'] = float(43.4-g[1]); c['poses'][i]['sa'] = 90.
        return c
    if who == 'duelist':  # he straightens, opens his chest and lets the point sink: come, then
        I = mk(G, F(7, -11, 0, 0), y=50.3, x=-3, yaw=22, pitch=-3, sb=-3, st=12, two=0., ra=-58, rr=27, rs=8, re=4, sa=-50, saya=1., la=-70, lr=18, hp=-7, hy=6)
        k = [(0, G), (3.5, mk(G, y=46, x=-2, sa=34, ra=-38)), (6.5, mk(I, F(11, -17, 0, -10, 2.6, 0), y=48, sa=26, ra=-36, rr=25, saya=.4, sb=1, hp=0, two=.2)), (9, mk(I, F(7, -17, 0, -10), y=49.4, sa=14, ra=-40)), (11, mk(I, F(7, -14, 0, -8, 0, 2.4), sa=-4, ra=-46)), (13, mk(I, sa=-22, ra=-52)), (19, mk(I, sa=-47)), (22, I), (26, mk(I, sa=-53, y=50.7, hp=-10, sb=-4, ra=-59)), (28, mk(I, F(8, -12, 0, -6, 1, 0), sa=-46, ra=-56, y=49, hp=-3)), (30, mk(G, F(13, -13, 0, -10, 2.6, 0), y=47, x=-1, sa=-16, ra=-50, rr=24, two=.3, saya=.4)), (32, mk(G, F(17, -15, 0, -16, 0, 2.2), y=45, sa=20, ra=-46, rr=21, two=.9, saya=0.)), (34, G), (35, G)]
        return clip(keyed(k, n, lag=dict(hp=1.2, hy=.8, sa=.4)), dur=2.9)
    # brute: a slow breath, up goes the club, one knock on the rim of the shield, and he glowers over it
    B0 = mk(G, two=0., la=-34, lr=21, ls=4, le=26, lopen=0.); HIT = mk(B0, y=43, x=2, yaw=30, st=4, pitch=12, sb=15, ra=-18, rr=23, rs=0, sa=6, hp=12)
    k = [(0, G), (6, mk(G, y=45.4, x=-1.5, sb=5, pitch=4, sa=84, two=1., hp=0)), (12, mk(B0, y=44.8, x=-4, yaw=56, st=-16, pitch=1, sb=0, ra=34, rr=19, sa=112, hp=-4, rs=6)), (15, mk(B0, y=44.6, x=-4.6, yaw=58, st=-18, pitch=0, sb=-1, ra=40, rr=19, sa=120, hp=-5, rs=6)), (17.6, mk(HIT, sa=12, ra=-12)), (18.5, HIT), (20.5, mk(HIT, sa=30, ra=-4, y=43.6, x=1)), (23, mk(HIT, sa=20, ra=-10, y=43)),
         (29, mk(HIT, sa=26, ra=-12, y=42.6, sb=18, pitch=14, hp=4, x=3)), (32, mk(G, y=44.6, x=1, sa=58, two=.8, ra=-26)), (34, G), (35, G)]
    return clip(keyed(k, n, lag=dict(hp=1., sa=.4)), dur=2.9)

# ============================================================ the man beside him falls
def fear(who):
    G = GS[who]; n = 26; BK = F(12, -26, 6, -18)
    if who == 'bandit':   # he jumps out of his skin, blade anywhere, an arm over his face; peeks; scrabbles for the hilt
        J_ = mk(G, F(10, -26, 14, -22, 4, 0), y=45.5, x=-10, yaw=58, st=-8, pitch=-17, sb=-12, two=0., ra=-140, rr=25, rs=5, re=20, sa=194, la=32, lr=20, ls=5, le=44, lopen=1., hp=6, hy=-14, hr=-10); D_ = mk(J_, F(10, -26, 0, -28), y=39.5, x=-11, pitch=2, sb=12, la=42, lr=17, ra=-134, sa=186, hp=20)
        k = [(0, G), (1.6, mk(G, F(15, -20, 12, -20, 3, 4), y=48.5, x=-3, pitch=-6, sb=-4, sa=84, ra=-14, rr=20, two=.4, la=-10, lr=20, ls=4)), (4, J_), (7, D_), (8.6, mk(D_, y=40.6, hr=7, la=39)), (10, mk(D_, y=39.7, hr=-8, la=42)), (11.6, mk(D_, y=40.4, hr=2, la=36)), (14, mk(D_, F(12, -26, 0, -28), y=42, x=-8, la=2, lr=19, hy=22, hp=-4, hr=0, sb=6, sa=170, ra=-112, rr=22)),
             (16.5, mk(G, F(14, -25, 0, -28, 2.5, 0), y=42.5, x=-5, sa=92, ra=-26, rr=17, two=.8, la=-30, lr=20, sb=10)), (19, mk(G, F(18, -23, 0, -28, 0, 0), y=42.5, x=-1, sa=12, ra=-46, sb=11)), (21.5, mk(G, F(17, -19, 0, -28, 0, 2.5), y=44.5, sa=34)), (24, G), (25, G)]; d = .95
    elif who == 'archer': # the bow comes in across his body, one step, a look, nothing
        S = mk(G, F(9, -24, 0, -16), y=46.5, x=-8, yaw=52, st=-8, pitch=-7, sb=-5, la=6, lr=17, ls=3, le=30, sa=26, ra=-24, rr=15, rs=-6, re=26, hp=-4, hy=-26)
        k = [(0, G), (2, mk(G, F(15, -21, 0, -10, 0, 3), y=47, x=-3, la=-24, lr=21)), (4.6, mk(S, F(12, -24, 8, -14, 1, 0))), (7, S), (12, mk(S, y=46, hy=-22, hp=0, sb=-2)), (16, mk(S, F(12, -24, 0, -16, 2, 0), y=46.4, x=-5, la=-18, lr=21, hy=8, pitch=-2, sa=12)), (19, mk(G, F(15, -22, 0, -14), y=46.8, x=-2)), (21.5, mk(G, F(15, -18, 0, -14, 0, 2.5))), (24, G), (25, G)]; d = 1.
    elif who == 'spear':  # everything he was taught goes, the shaft comes up in front of his face; then it comes back
        S = mk(G, F(10, -27, 0, -22), y=42.5, x=-10, yaw=54, st=-6, pitch=-12, sb=-8, ra=-8, rr=15, rs=0, sa=64, grip=15, re=34, le=34, hp=6, hy=-10)
        k = [(0, G), (1.8, mk(G, F(16, -23, 8, -14, 1, 4), y=46, x=-4, pitch=-5, sb=-2, sa=30)), (4.4, S), (7, mk(S, y=41.5, sb=2, pitch=-7, hp=12, sa=69)), (11, mk(S, y=42, sb=0, pitch=-8, hp=8, sa=66, hy=8)), (15, mk(G, F(14, -27, 0, -22, 2.5, 0), y=42.5, x=-6, sa=34, ra=-24, rr=18)), (17.5, mk(G, F(18, -26, 0, -24), y=42.6, x=-2, sa=2, ra=-44)), (20.5, mk(G, F(18, -20, 0, -22, 0, 2.5), y=44, sa=10)), (23, G), (25, G)]; d = .95
    elif who == 'duelist':# half a step, the point drops an inch; he looks, and lifts it again
        S = mk(G, F(10, -23, 0, -20), y=45.5, x=-8, yaw=56, st=-14, pitch=-4, sb=0, ra=-60, rr=18, sa=-22, rs=-3, hp=8, hy=-22)
        k = [(0, G), (2.5, mk(G, F(16, -20, 4, -18, 0, 2.5), y=45, x=-3, sa=36, pitch=0)), (4.4, dict(rfy=1.8, lfy=0)), (6, S), (13, mk(S, y=45.2, hp=14, sa=-27, ra=-62)), (16.5, mk(G, F(14, -23, 0, -20, 2, 0), y=45, x=-5, sa=6, hp=4, hy=8)), (19, mk(G, F(17, -22, 0, -24), y=45, x=-1.5, sa=33)), (21.5, mk(G, F(17, -19, 0, -26, 0, 2))), (24, G), (25, G)]; d = 1.
    else:                 # it takes him a while to understand; the club sinks; then his head goes down, he shakes it off and heaves the thing back up
        S = mk(G, F(13, -28, 0, -14), y=43.5, x=-9, yaw=52, st=-6, pitch=-8, sb=-4, two=0., ra=-60, rr=24, rs=7, re=22, sa=-36, la=16, lr=24, ls=2, le=30, lopen=1., hp=-6, hy=-12)
        k = [(0, G), (3.2, mk(G, F(18, -24, 0, -8, 0, 3), y=45, x=-3, pitch=0, sb=0, two=.3, sa=52, ra=-34, rr=20)), (5.3, dict(rfy=2.2)), (7, S), (10.5, mk(S, y=42.4, sb=4, pitch=-3, hp=12, hy=-4, la=-12, lr=22, sa=-41)), (12.5, mk(S, y=42, sb=11, pitch=2, hp=18, hy=18, hr=11, la=-40, sa=-41)), (14.3, mk(S, y=42, sb=12, pitch=3, hp=18, hy=-8, hr=-11, la=-48, sa=-40)), (16, mk(S, F(15, -28, 0, -14, 2.5, 0), y=41.6, x=-7, sb=14, pitch=6, hp=14, hy=12, hr=3, two=.4, sa=-30, ra=-58)),
             (18.6, mk(G, F(19, -27, 0, -16), y=42.6, x=-2, two=1., sa=42, ra=-38, sb=10, hp=2)), (20.6, mk(G, F(19, -24, 0, -14, 0, 2), y=45, x=0, sa=84, ra=-24, sb=4, pitch=3)), (23.6, G), (25, G)]; d = 1.05
    return clip(keyed(k, n, lag=dict(hy=.6, hp=.5)), dur=d)

# ============================================================ closing a long distance
def charge(who):
    G = GS[who]; n = 20; T = 2*np.pi; keep = dict(drawn=1., saya=0.)
    if who == 'bandit':   # leaps more than he runs, blade high and wild, the other arm sawing the air
        P, st = gait(n, RUN, stance=.31, lift=5.2, hipadd=-9, amp=dict(hip=1.34, knee=1.06)); v = 190
        def up(p, d): c, s, c2 = np.cos(T*p), np.sin(T*p), np.cos(2*T*(p-.12)); return dict(keep, yaw=34-8*c, pitch=9, sb=10+3*c2, st=-6+10*np.cos(T*(p-.03)), roll=2.5*s, hp=0+2*c2, hy=8, two=0., ra=78+5*c2, rr=23, rs=5, re=34, sa=150+9*np.cos(2*T*(p-.2)), ss=8, la=-60+58*c, lr=20, ls=-3, le=26, lopen=1.)
    elif who == 'archer': # low and level, the bow lying along his side, nothing wasted
        P, st = gait(n, RUN, stance=.36, lift=1.8, hipadd=-12, flex=6, amp=dict(hip=1.16, knee=.94)); v = 180
        def up(p, d): c, s, c2 = np.cos(T*p), np.sin(T*p), np.cos(2*T*(p-.12)); return dict(keep, yaw=26-6*c, pitch=17, sb=13+c2, st=8*np.cos(T*(p-.03)), roll=1.6*s, hp=1, hy=10, two=0., la=-74+6*c, lr=23, ls=-4, le=14, lopen=0., sa=80+3*c2, ss=-4, ra=-84-46*c, rr=21, rs=1, re=18, ropen=0., draw=0., arrow=0.)
    elif who == 'spear':  # the drill book: point level, back straight, knees up
        P, st = gait(n, RUN, stance=.34, lift=2.4, hipadd=2, flex=4, amp=dict(hip=1.12, knee=1.05)); v = 175
        def up(p, d): c, s, c2 = np.cos(T*p), np.sin(T*p), np.cos(2*T*(p-.12)); return dict(keep, yaw=40-4*c, pitch=9, sb=5+c2, st=4+4*np.cos(T*(p-.03)), roll=1.2*s, hp=4, hy=12, two=1., ra=-40+2*c2, rr=17.5, rs=-1, re=20, le=26, sa=3+1.6*c2, ss=0, grip=17.)
    elif who == 'duelist':# he glides: the blade out of sight behind his hip, the head never rising
        P, st = gait(n, RUN, stance=.38, lift=1.0, hipadd=-14, flex=12, amp=dict(hip=1.22, knee=.9)); v = 205
        def up(p, d): c, s, c2 = np.cos(T*p), np.sin(T*p), np.cos(2*T*(p-.12)); return dict(keep, yaw=52-4*c, pitch=22, sb=17+c2, st=-20+4*np.cos(T*(p-.03)), roll=1.2*s, hp=0, hy=10, two=1., ra=-92+2*c2, rr=20.5, rs=0, re=18, le=22, sa=193+2*c2, ss=10, grip=6.8)
    else:                 # shoulder first, rolling from foot to foot like a loaded cart
        P, st = gait(n, RUN, stance=.42, lift=1.2, hipadd=0, flex=9, amp=dict(hip=1.0, knee=.82)); v = 165
        def up(p, d): c, s, c2 = np.cos(T*p), np.sin(T*p), np.cos(2*T*(p-.12)); return dict(keep, yaw=20-5*c, pitch=19, sb=19+3*c2, st=16+5*np.cos(T*(p-.03)), roll=6*np.sin(T*(p-.05)), hp=6+2*c2, hy=8, hr=-3*s, two=0., ra=-108+5*c2, rr=22, rs=7, re=26, sa=168+5*c2, ss=10, la=-22+5*c2, lr=19, ls=5, le=30, lopen=0.)
    return clip(add(P, up), loop=True, stride=st, dur=st/v, vel=v)

# ============================================================ struck from the other side: he folds and is turned away from it
def stun2(who):
    G = GS[who]; H = dict(two=0., lopen=1., hy=-20); mid = {'bandit': 118, 'duelist': -8, 'spear': -6, 'brute': 132, 'archer': -18}[who]
    A = {'bandit': dict(ra=-128, rr=26, rs=6, sa=206, la=-34, lr=17, ls=5), 'duelist': dict(ra=-66, rr=22, rs=6, sa=-26, la=-46, lr=13, ls=6), 'spear': dict(ra=-70, rr=25, rs=5, sa=-22, la=30, lr=20, ls=4),
         'brute': dict(ra=-118, rr=25, rs=7, sa=202, la=52, lr=17, ls=6), 'archer': dict(ra=-50, rr=13, rs=-6, la=-96, lr=25, sa=-34, lopen=0.)}[who]
    fat = 5 if who == 'brute' else 0; a = mk(G, F(16, -18, 0, 0), y=43.5, x=-4, yaw=G['yaw']+12, st=14, pitch=10, sb=20, sr=-8, hp=24, hr=-14, **dict(H, **A))
    b = mk(a, F(15, -27, 0, -14), x=-13, y=39.5, yaw=G['yaw']+26, st=26, pitch=25-fat, sb=36-fat, sr=-16, hp=50, hr=-6, ra=A['ra']-14, rr=min(27, A['rr']+3), sa=A['sa']-6)
    k = [(0, a), (1.6, mk(a, F(16, -23, 0, -6, 0, 3.5), x=-8.5, y=42, pitch=17, sb=28, hp=38)), (4, b), (7, mk(b, y=38.4, x=-12.5, sb=37-fat, pitch=23-fat, hp=44)), (10.3, mk(G, F(16, -26, 0, -16), y=41.5, x=-7, st=4, pitch=9, sb=15, hp=6, hr=0, sr=-3, two=.5 if G['two'] else 0., sa=mid)), (12.4, mk(G, F(G['rfx'], (G['lfx']-26)/2, 0, -14, 0, 2.5), y=43.5, x=-2, two=.9 if G['two'] else 0.)), (14.4, G), (15, G)]
    return clip(keyed(k, 16, lag=dict(hp=.5, sa=.3, ra=.2)), dur=.4)

# ============================================================ three more ways to go down
PRONE = dict(rfp=-86, lfp=-88, rfy=1, lfy=1, rk=10, lk=10)
def die3(who):
    """the blow spins him: he turns on his heels, the weapon goes its own way, one step on nothing, and he falls his whole length, face down, away from it"""
    G = GS[who]; n = 40; Y = G['yaw']; z = dict(rfz=5, lfz=-5); zt = dict(rfz=-4, lfz=5)
    V = dict(bandit=dict(up=1., arm=1.), archer=dict(up=.7, arm=.6), spear=dict(up=.6, arm=-.25), duelist=dict(up=.4, arm=.3), brute=dict(up=.7, arm=.9))[who]; a = V['arm']
    R, L = G['rfx'], G['lfx']
    k = [(0, mk(G, F(R, L, 8, -10), y=43, x=-4, yaw=Y+22, st=16, pitch=-8, sb=-10, hp=-14, hr=8, hy=10, two=0., lopen=1., ra=10+20*a, rr=23, rs=3, sa=G['sa']+30, la=-10, lr=22, **z)),
         (4, mk(G, F(R, L, 14, -26), y=43, x=-7, yaw=Y+62, st=26, pitch=-6, sb=-12, sr=8, hp=-20, hr=12, hy=50, two=0., lopen=1., ra=40*a, rr=27, rs=8, sa=G['sa']+20, la=60*a-20, lr=26, ls=-4, **z, **TOE(Y+62, 50, 40))),
         (9, mk(G, F(R, L, -24, -10), y=44, x=-8, yaw=138, st=22, pitch=-4, sb=-6, sr=4, hp=-14, hy=120, two=0., lopen=1., ra=-30+20*a, rr=26, rs=8, la=30*a+140, lr=26, ls=-3, rfz=1, lfz=0, **TOE(138, 130, 120))),
         (14, mk(G, F(2, L, -34, 0, 5, 0), y=45, x=-11, yaw=178, st=6, pitch=2, sb=8, hp=8, hy=172, two=0., lopen=1., ra=-60, rr=25, rs=4, la=230, lr=25, ls=-2, **zt, **TOE(178, 176, 178))),
         (18, mk(G, F(-22, L, 0, 0, 0, 0), y=41, x=-15, yaw=184, st=-8, pitch=13, sb=20, hp=30, hy=178, two=0., lopen=1., ra=-104, rr=24, rs=3, la=250, lr=23, ls=-1, **zt, **TOE(184, 180, 182))),
         (23, mk(G, F(-22, L, -14, -14, 0, 0), y=47.4, x=-15.5, yaw=184, st=-2, pitch=-10, sb=-15, hp=-32, hy=178, two=0., lopen=1., ra=-44, rr=26, rs=6, la=302, lr=26, ls=-4, **zt, **TOE(184, 180, 182)))]
    Z = dict(two=0., lopen=1., yaw=184, hy=178, rk=60, lk=60, **zt, **TOE(184, 180, 182)); fwd = who in ('bandit', 'spear', 'brute')
    def tip(th, x, y, slip, ra, la, **q): return mk(G, F((-20+slip)/KF, (-15+slip)/KF, -th*.98, -th*.98, .3, .3), x=x, y=y/1.0853, pitch=th-4, st=-2, ra=ra, rr=26, rs=6, la=la, lr=26, ls=-4, **Z, **q)
    k += [(26.4, tip(9, -20.5, 50, 0, -62, 292, sb=-8, hp=-26)), (29.6, tip(23, -31, 47.4, 1, -84 if fwd else -66, 284, sb=2, hp=-4)), (32.4, tip(47, -47.5, 37, 4, -116 if fwd else -70, 280, sb=6, hp=24)), (34, tip(71, -56.5, 22.5, 9, -142 if fwd else -56, 292, sb=8, hp=50))]
    E = tip(88, -63, 8.8, 16, -174 if fwd else -8, 356, sb=3, hp=84, hr=0, sr=0); E.update(pitch=85, rfx=(-63+60)/KF, lfx=(-63+56)/KF, rs=9, ls=-8, hy=184, rr=21 if fwd else 26)
    k += [(35.2, mk(E, y=8.4)), (36.7, mk(E, y=9.7, pitch=83, sb=5)), (38, E), (39, E)]
    up0 = {'spear': 86}.get(who, G['sa']+20); k = [(t, {**d, 'sa': d['sa'] if t < 3 else up0}) for t, d in k]
    c = clip(keyed(k, n, lag=dict(hp=.6, hy=.7)), fps=29 if who != 'brute' else 26)
    T = dict(bandit=(5, 19, 34, 27+20-720-27-20), archer=(6, 17, 52, 90), spear=(5, 17, 20, 0), duelist=(7, 16, 30, 0-360), brute=(6, 17, 34, -180))[who]
    let_go(c, who, T[0], T[1], T[2], T[3]); c['hold'] = True
    if who == 'archer': hat_off(c, who, 6, 20, 24, 360, g=360.)
    if who == 'spear': hat_off(c, who, 31, 6, -100, 180, z1=8.)
    return lay_saya(c, 1) if who == 'duelist' else c

def die4(who):
    """to his knees; there he stays, long enough to think it; then forward"""
    G = GS[who]; n = 50; KN = dict(rfp=-80, lfp=-84, rfy=1, lfy=1)
    a = mk(G, F(15, -19, 0, 0), y=43, x=-5, yaw=G['yaw']+6, st=8, pitch=12, sb=22, hp=28, two=0., lopen=1., ra=-62, rr=19, rs=3, sa=G['sa']-30, la=-50, lr=13, ls=7)
    b = mk(a, F(15, -20, 0, -22), y=37, x=-5, pitch=14, sb=24, hp=34)
    K = mk(G, F(-16, -23), **{**KN}, y=25.4, x=1, yaw=22, st=2, pitch=2, sb=6, hp=20, hy=14, two=0., lopen=1.)
    LOOSE = dict(ra=-80, rr=27, rs=5, re=6, la=-96, lr=27, ls=-3, le=6)
    if who == 'bandit':     # looks at his own hand, does not believe it
        m = [(15, mk(K, y=23.4, sb=14, hp=26, ra=-60, rr=24, sa=-34, la=-56, lr=14, ls=6)), (18, mk(K, y=24.8, sb=10, ra=-66, rr=25, la=-50, lr=14, ls=6)), (24, mk(K, y=25, sb=8, **{**LOOSE, 'la': -10, 'lr': 17, 'ls': 5, 'le': 30}, hp=26)), (31, mk(K, y=25, sb=9, **{**LOOSE, 'la': 2, 'lr': 18, 'ls': 5, 'le': 30}, hp=22)), (35, mk(K, y=25.8, sb=0, pitch=-2, **{**LOOSE, 'la': -60, 'lr': 22}, hp=-14))]; T = (19, 8, 34, 0)
    elif who == 'archer':   # sits back on his heels, head down, quite still
        m = [(15, mk(K, y=23.4, sb=12, hp=26, ra=-52, rr=14, rs=-6, la=-50, lr=24, sa=-10, lopen=0.)), (20, mk(K, F(-20, -26), **KN, y=23.1, x=-2, sb=14, pitch=2, hp=34, ra=-50, rr=14, rs=-6, la=-62, lr=25, sa=-4, lopen=0.)), (28, mk(K, F(-20, -26), **KN, y=22.6, x=-2, sb=19, pitch=4, hp=44, ra=-50, rr=14, rs=-6, la=-70, lr=26)), (36, mk(K, F(-20, -26), **KN, y=22.8, x=-1, sb=21, pitch=6, hp=48, ra=-54, rr=15, rs=-5, la=-76, lr=26))]; T = (25, 6, 36, 90)
    elif who == 'spear':    # holds himself up on the shaft, hand over hand going down it
        m = [(15, mk(K, y=23.6, sb=10, hp=24, ra=0, rr=20, sa=88, la=-46, lr=14, ls=6)), (18, mk(K, y=25, sb=8, hp=22, ra=0, rr=20, sa=89, la=-46, lr=14, ls=6)), (27, mk(K, y=25.6, sb=2, pitch=-1, hp=-6, ra=0, rr=20, sa=90, la=-60, lr=17, ls=4)), (35, mk(K, y=24.6, sb=10, pitch=4, hp=26, ra=-10, rr=22, sa=88, la=-80, lr=24, ls=0))]; T = (36, 13, 6, 0)
    elif who == 'duelist':  # kneels as he was taught to, lays the sword down, bows
        m = [(15, mk(K, y=23.6, sb=8, hp=20, ra=-54, rr=24, sa=-20, la=-60, lr=16, ls=6)), (21, mk(K, F(-20, -26), **KN, y=23.6, x=-1, sb=3, pitch=1, hp=6, ra=-56, rr=24, sa=-10, la=-64, lr=22, ls=1)), (27, mk(K, F(-20, -26), **KN, y=23.1, x=-1, sb=14, pitch=16, hp=26, ra=-58, rr=28, sa=-3, la=-64, lr=22, ls=1)), (32, mk(K, F(-20, -26), **KN, y=23.6, x=-1, sb=2, pitch=0, hp=2, ra=-64, rr=23, sa=0, la=-64, lr=22, ls=1)), (37, mk(K, F(-20, -26), **KN, y=23.6, x=-1, sb=3, pitch=2, hp=8, ra=-66, rr=22, la=-66, lr=22, ls=1))]; T = (27, 3, 44, 0)
    else:                   # the ground shakes when his knees reach it; he props on the club, and it goes
        m = [(14, mk(K, y=22.8, sb=20, hp=30, ra=-40, rr=24, sa=-70, la=-60, lr=20, ls=6)), (17, mk(K, y=25, sb=16, pitch=4, hp=26, ra=-40, rr=24, sa=-72, la=-60, lr=20, ls=6)), (25, mk(K, y=24.6, sb=20, pitch=8, hp=34, ra=-40, rr=24, sa=-74, la=-66, lr=22, ls=5)), (30, mk(K, y=25.6, sb=8, pitch=1, hp=2, ra=-40, rr=24, sa=-72, la=-70, lr=23, ls=4)), (36, mk(K, y=25.2, sb=12, pitch=5, hp=16, ra=-46, rr=24, sa=-62, la=-80, lr=25, ls=2))]; T = (37, 8, 52, 0)
    E = mk(G, F(-26, -23), **{**KN, 'rfp': -86, 'lfp': -88}, y=8, x=30, rk=70, lk=70, yaw=24, st=0, pitch=85, sb=3, hp=85, hy=24, two=0., lopen=1., ra=-172, rr=25, rs=9, la=-186, lr=25, ls=-7, re=8, le=8)
    if who in ('spear', 'duelist'): E.update(la=8, lr=22, ls=-5)
    if who == 'archer': E.update(ra=2, rr=22, rs=8)
    lst = m[-1][1]; f1 = mk(lst, F(-17, -24), **KN, y=25, x=13, pitch=26, sb=22, hp=34, ra=-100, rr=26, rs=6, la=-104, lr=26); f2 = mk(E, F(-22, -26), **KN, y=16, x=24, pitch=62, sb=16, hp=60, ra=-140, rr=26, la=-150 if E['la'] < -90 else -60, lr=25)
    if who == 'archer': f1, f2 = mk(f1, ra=-66, rr=22, rs=0), mk(f2, ra=-46, rr=24, rs=5)
    k = [(0, a), (4, mk(a, F(15, -20, 0, -8), y=41.5, x=-7)), (8, b), (10.5, dict(rfy=5.))]+m+[(40, f1), (43, f2), (45, E), (46.4, mk(E, y=9.2, pitch=83, sb=5)), (48, E), (49, E)]
    c = clip(keyed(k, n, lag=dict(hp=.8)), fps=28)
    if who == 'brute': lean_on(c, who, 13, 36, (48, 3.6), lambda i: -66+3*np.sin((i-14)*.2)+max(0, i-31)*2.2)
    if who == 'spear':
        for i in range(8, 37):
            p = c['poses'][i]; w = min(1., (i-7)/7.); q = grab(dict(p), who, 'r', 24, 62-.55*max(0, i-15), hold=True); u = w*w*(3-2*w)
            for h in ('ra', 'rr'): p[h] = p[h]*(1-u)+q[h]*u
            p['sa'] = float((G['sa']-30)*(1-u)+(90-(i-15)*.0)*u); g, _ = grip_at(p, who); p['slide'] = float(u*(43.5-g[1])) if u > .99 else float(-12*u)
    let_go(c, who, *T, z1=12. if who != 'brute' else 16.); c['hold'] = True
    if who in HATTED: hat_off(c, who, 42, 5, 82, -180, z1=6.)
    return lay_saya(c, -1) if who == 'duelist' else c

def die5(who):
    """lifted off his feet and thrown back; he lands on his shoulders, slides, and his heels come down last"""
    G = GS[who]; n = 38; Y = G['yaw']
    h, d, kick, fps = dict(bandit=(1.25, 1., 1.2, 31), archer=(1.05, .95, .8, 31), spear=(.95, .95, .6, 31), duelist=(.9, 1.05, .7, 32), brute=(.45, .7, .45, 28))[who]
    H = dict(two=0., lopen=1.); x = lambda v: v*d
    a = mk(G, F(13, -16, 0, 0), y=43.5, x=-6, yaw=Y, st=-4, pitch=6, sb=24, hp=24, **H, ra=-8, rr=25, rs=4, la=-18, lr=25, ls=0, sa=G['sa']+20)     # folded round the blow
    k = [(0, a), (2.2, mk(a, FT(x(-15), 24, 6, 10, -20, 2, 2), y=45+2*h, x=x(-15), pitch=-8, sb=22, hp=16, ra=-2, rr=27, la=-6, lr=27)),
         (5.5, mk(a, FT(x(-26), 40, 22, 14, -6, 12*h+4, 6*h+2), y=44+7*h, x=x(-26), yaw=Y+4, pitch=-34, sb=18, hp=-8, ra=14, rr=28, la=8, lr=28)),
         (9.5, mk(a, FT(x(-36), 44, 34, 40, 20, 34*h+6, 20*h+4), y=34+7*h, x=x(-36), yaw=Y+6, pitch=-66, sb=8, hp=-44, ra=34, rr=28, la=30, lr=28)),
         (13, mk(a, FT(x(-43), 26, 41, 56+20*kick, 44, 44+9*kick, 28+8*kick), y=17, x=x(-43), yaw=Y+6, pitch=-94, sb=6, hp=-74, ra=58, rr=27, la=64, lr=27)),
         (15, mk(a, FT(x(-46), 20, 40, 66+20*kick, 54, 45+9*kick, 25+8*kick), y=11.5, x=x(-46), yaw=Y+4, pitch=-98, sb=2, hp=-84, ra=70, rr=27, rs=8, la=50, lr=26)),
         (19, mk(a, FT(x(-51), 41, 46, 64, 56, 22+7*kick, 6+6*kick), y=9.2, x=x(-51), yaw=Y+4, pitch=-90, sb=0, hp=-86, ra=30, rr=27, rs=10, la=18, lr=25, ls=-6)),
         (22, mk(a, FT(x(-53), 46, 46, 58, 54, 1, 1), y=8.2, x=x(-53), yaw=Y+4, pitch=-85, sb=-2, hp=-86, ra=0, rr=27, rs=11, la=2, lr=25, ls=-6)),
         (24, mk(a, FT(x(-54), 44, 45, 58, 54, 5*kick, 3*kick), y=9., x=x(-54), yaw=Y+4, pitch=-84, sb=-1, hp=-84, ra=8, rr=27, rs=11, la=8, lr=25, ls=-6)),
         (27, mk(a, FT(x(-54.5), 50, 51, 56, 52, 1, 1), y=8.2, x=x(-54.5), yaw=Y+4, pitch=-85, sb=1, hp=-88, hr=0, ra=0, rr=27, rs=11, la=2, lr=25, ls=-6))]
    if who in ('archer', 'spear', 'duelist'):    # long skirts: the legs stay long, or he turns into a bundle
        for i, (r, l) in ((4, ((40, 38), (47, 24))), (5, ((40, 37), (49, 21))), (6, ((47, 14), (50, 4)))): q = FT(x((-43, -46, -51)[i-4]), r[0], l[0], 0, 0, r[1], l[1]); k[i][1].update({z: q[z] for z in ('rfx', 'lfx', 'rfy', 'lfy')})
    E = mk(k[-1][1])
    if who in ('bandit', 'duelist'):    # one knee stays up a moment, then lets go
        k[-2] = (24, mk(k[-2][1], FT(x(-54), 26, 45, 10, 54, 1, 3*kick))); k[-1] = (27, mk(E, FT(x(-54.5), 25, 49, 6, 52, 0, 1))); E = mk(E, FT(x(-54.5), 47, 51, 50, 52, 0, 1), rk=48, hy=30); k.append((30, mk(E, FT(x(-54.5), 27, 50, 8, 52, 0, 1))))
    k += [(35, E), (37, E)]
    c = clip(keyed(k, n, lag=dict(hp=.8, ra=.5, la=.7, sa=.6)), fps=fps)
    T = dict(bandit=(4, 21, 22, 360+180), archer=(4, 17, 48, -270), spear=(4, 15, 26, 0), duelist=(3, 18, 40, -180), brute=(3, 14, 30, 0))[who]
    let_go(c, who, *T); c['hold'] = True
    if who in HATTED: hat_off(c, who, 5, 17 if who == 'archer' else 15, 24 if who == 'archer' else -8, -360 if who == 'archer' else -180, g=360.)
    return lay_saya(c, 1) if who == 'duelist' else c

# ============================================================ the main blow, thrown another way: same answer, same time to read it
def blow(k, S, secs, G, lag=None): return dict(clip(keyed(k+[(sum(S)-2, G), (sum(S)-1, G)], sum(S), lag=lag or dict(hp=.7, hy=.7, sa=.3)), seg=list(zip(S, secs))), seg3=list(S))
def atk_b(who):
    G = GS[who]
    if who == 'bandit':   # one hand, up on the back leg like a crane, the other hand calling him on; then the foot stamps and it all comes down
        W = mk(G, F(5, -19, -30, 0, 25, 0), y=46.6, x=-11, yaw=66, st=-14, pitch=-8, sb=-6, two=0., lopen=1., ra=104, rr=24, rs=4, re=40, sa=168, la=6, lr=27, ls=2, le=14, hp=4, hy=12)
        M = mk(G, F(32, -19, 0, -34), y=41.5, x=5, yaw=32, st=2, pitch=9, sb=10, two=0., lopen=1., ra=34, rr=27.5, rs=5, sa=58, la=-46, lr=22, hp=10); E = mk(M, F(32, -19, 0, -48), y=36.5, x=12.5, yaw=4, st=22, pitch=20, sb=22, ra=-54, rr=27, rs=-2, sa=-50, la=-158, lr=25, ls=-3, hp=12, hy=12)
        k = [(0, G), (3.5, mk(G, y=41.5, x=2.5, pitch=10, sb=13, ra=-66, rr=18, sa=-6, two=.8)), (6.5, mk(W, F(12, -19, -26, -6, 10, 0), y=45.5, x=-5, ra=30, rr=25, sa=92, la=-40, lr=22)), (10.5, W), (15.5, mk(W, y=45.6, x=-12, sa=178, ra=108, la=10, lr=28, rfy=27)), (18, M), (19.4, mk(E, x=9, y=39, yaw=18, st=12, pitch=14, sb=15, ra=-8, rr=28, sa=2, la=-110)), (21.4, E), (24, mk(E, x=13.6, y=35.6, ra=-60, sa=-58)), (31, mk(E, x=13, y=36.4, ra=-59, sa=-55, sb=21)),
             (35, mk(G, F(27, -19, -6, -38, 3.5, 0), y=40.5, x=8, two=.2, ra=-52, rr=23, sa=-26, la=-100, lr=20)), (38.5, mk(G, F(17, -18, 0, -30), y=42.5, x=2, two=1., sa=34)), (41, mk(G, y=45, sa=30))]
        return blow(k, (18, 7, 20), (.55, .12, .52), G)
    if who == 'duelist':  # feet together, his back to you, the blade over the far shoulder; then he turns round through it, one hand
        W = mk(G, F(6, -14, 0, -6), y=49.6, x=-7, yaw=-34, st=-26, pitch=1, sb=2, ra=34, rr=17, rs=-6, re=36, le=40, sa=158, ss=-14, two=1., hp=2, hy=4)
        M = mk(G, F(33, -16, 0, -30), y=43, x=6, yaw=10, st=2, pitch=7, sb=8, two=.2, saya=.3, ra=24, rr=27, rs=2, sa=52, hp=8); E = mk(M, F(33, -16, 0, -46), y=40, x=12, yaw=46, st=16, pitch=8, sb=10, two=0., saya=1., ra=-46, rr=27.5, rs=6, sa=-44, hp=6, hy=8, le=26)
        k = [(0, G), (4, mk(G, F(15, -17, 0, -20, 2.4, 0), y=46.5, x=-2, yaw=14, sa=62, ra=-28, rs=-7, rr=17)), (8, mk(W, y=48.6, sa=138)), (11, W), (16, mk(W, y=48.4, x=-8, yaw=-40, st=-28, sa=166)), (17, mk(W, F(16, -15, 6, -14, 3.5, 0), y=47, x=-3, yaw=-24, st=-20, sa=140, ss=-6, two=.8)), (18, M), (19.4, mk(E, x=9.5, y=41, yaw=30, st=10, ra=-6, rr=28.5, sa=4)), (21.2, E), (24, mk(E, x=12.6, y=39.6, ra=-50, sa=-52)), (31, mk(E, x=12, y=40.4, ra=-51, sa=-51, sb=8)),
             (35, mk(G, F(27, -17, -4, -34, 3, 0), y=43, x=7, yaw=40, st=4, two=.3, saya=.5, ra=-48, rr=23, sa=-18)), (38, mk(G, F(17, -17, 0, -26), y=44, x=1, sa=22)), (41, mk(G, sa=29))]
        return blow(k, (18, 7, 19), (.55, .12, .5), G)
    if who == 'archer':   # lifts the bow over his head, unhurried, and sinks on one knee as it opens
        N = dict(arrow=1., draw=.12); UP = mk(G, F(16, -16, 0, -6), y=47.4, x=-1, yaw=80, st=4, pitch=-3, sb=-4, la=52, lr=27, ra=44, rr=25, rs=-9, re=36, sa=8, hp=-6, hy=14)
        FULL = mk(G, F(20, -20, 0, -62, 0, 1), y=27.5, x=-3, yaw=82, st=4, pitch=0, sb=1, la=15, lr=29, ra=20, rr=11.5, rs=0, re=44, sa=3, hp=0, hy=8, lk=6, draw=1., arrow=1.); LET = dict(arrow=0., draw=0.)
        k = [(0, G), (4, mk(G, F(16, -16, 0, -6), la=-14, lr=23, ra=-30, rr=20, rs=-7, re=24)), (4.9, dict(arrow=0.)), (5, dict(arrow=1., draw=.1)), (8.5, mk(UP, **N)), (11, mk(UP, y=47.6, la=54, **{**N, 'draw': .16})), (12.5, dict(rfy=2.5)), (14, mk(FULL, F(20, -19, 0, -36, 0, 0), y=40, la=32, lr=28.5, ra=32, rr=17, rs=-4, draw=.55, sb=-2, hp=-4, sa=7)), (17.5, FULL), (22, mk(FULL, y=27.1, rr=11.2)), (22.9, dict(arrow=1., draw=1.)), (23, mk(FULL, **LET, ra=16, rr=10, rs=11, st=10)), (25.5, mk(FULL, **LET, ra=14, rr=7, rs=24, st=14, la=17, sa=8)), (32, mk(FULL, **LET, y=27.6, ra=-14, rr=8, rs=22, st=12, la=10)),
             (37, mk(G, F(18, -18, 0, -30), y=38, x=-1, pitch=5, sb=8, ra=-52, rr=19, rs=8, la=-24))]
        return blow(k, (23, 3, 18), (.85, .06, .7), G, dict(hp=.5))
    if who == 'spear':    # both hands over his helmet, the point looking down the slope of it; stamp, and it drives down and through
        W = mk(G, F(11, -19, -14, 0, 15, 0), y=46.2, x=-9, yaw=60, st=-6, pitch=-4, sb=-5, ra=78, rr=25, rs=0, re=46, le=44, sa=-12, grip=16., hp=8)
        M = mk(G, F(28, -20, 0, -30), y=42, x=1, yaw=36, st=6, pitch=10, sb=8, ra=28, rr=26, rs=3, re=36, le=36, sa=-16, grip=16., hp=4); E = mk(M, F(28, -20, 0, -48), y=36.5, x=7, yaw=14, st=22, pitch=22, sb=15, ra=-17, rr=28, rs=2, sa=-17, grip=17., hp=2)
        k = [(0, G), (4, mk(G, y=42, x=-1, ra=-52, sa=16)), (7, mk(W, F(16, -19, 0, -10, 1, 0), y=45, x=-5, ra=22, rr=22, sa=16, rfp=0)), (10.5, W), (16, mk(W, y=45.6, x=-10, sa=-14, ra=82, rr=24.4, rfy=17)), (18, M), (19.5, mk(E, x=5, y=38, yaw=20, st=16, ra=2, rr=28.5, sa=-18)), (21, E), (24, mk(E, x=8, y=35.8, rr=28.5)), (32, mk(E, x=7, y=36.8, rr=27.5, sa=-17)),
             (36, mk(G, F(25, -20, -4, -36, 3, 0), y=40, x=4, ra=-30, rr=19, sa=-2)), (40, mk(G, F(18, -19, 0, -24), y=42.5, x=1, sa=10)), (43, mk(G, y=45))]
        return blow(k, (18, 7, 22), (.55, .12, .52), G, dict(hp=.6))
    # brute: like splitting a stump. The club hangs down his back, a knee comes up, and then the ground pays for it
    W = mk(G, F(12, -20, -14, 0, 20, 0), y=46.2, x=-9, yaw=50, st=-8, pitch=-8, sb=-13, ra=108, rr=17.5, rs=-3, re=46, le=44, sa=214, hp=14, hy=12)
    M = mk(G, F(33, -20, 0, -30), y=39, x=8, yaw=26, st=0, pitch=12, sb=14, ra=34, rr=27, rs=-2, sa=58, hp=8); E = mk(M, F(33, -20, 0, -48), y=30.5, x=13, yaw=12, st=4, pitch=27, sb=27, ra=-52, rr=27, rs=-3, sa=-28, hp=6)
    k = [(0, G), (5, mk(G, y=41.5, x=2, pitch=12, sb=16, ra=-48, rr=18, sa=48)), (9.5, mk(W, F(19, -20, 0, 0, 0, 0), y=46, x=-4, ra=62, rr=21, sa=132, sb=-4, pitch=-3)), (14, W), (19.5, mk(W, y=45.4, x=-10.5, sa=222, sb=-16, pitch=-9, ra=112, rfy=22)), (20.4, mk(W, F(22, -20, -4, -14, 13, 0), x=-3, y=45.5, ra=102, rr=20.5, sa=182, sb=-8)), (21.2, mk(W, F(28, -20, -2, -22, 5, 0), x=3, y=43, yaw=38, ra=74, rr=25, sa=124, sb=2, pitch=2)), (22, M), (23.4, mk(E, y=34, x=12, ra=-10, rr=28, sa=6, sb=22, pitch=21)), (25, E), (27, mk(E, y=29.6, sb=30, ra=-55)), (36, mk(E, y=30.4, sb=27)),
         (41, mk(G, F(27, -20, 0, -30, 2.5, 0), y=39, x=6, sa=20, ra=-46, rr=20, sb=18)), (44.5, mk(G, F(19, -20, 0, -16), y=42.5, x=1, sa=62)), (47, mk(G, y=45))]
    return blow(k, (22, 7, 22), (.6, .12, .56), G, dict(hp=.8, sa=.4))

NEW = ('idle2', 'fear', 'charge', 'stun2', 'die3', 'die4', 'die5', 'atk_b')
ALL = {w: {k: globals()[k](w) for k in NEW} for w in FOES}
for who, cs in ALL.items():
    for k in cs:
        c = cs[k] = clear(copy.deepcopy(cs[k]), who) if k != 'charge' else copy.deepcopy(cs[k])
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d['drawn'] = 1.
            if who != 'duelist': d['saya'] = 0.
