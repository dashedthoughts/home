"""Held drawings, and feet that stand still. A clip is posed and its cloth is thrown at thirty drawings a second and more; what is painted is a few of
those, each held: on threes and fours, longest where he lands and where he stops, one or two drawings for a blow. Nothing here moves a moment the
game counts on: the wind-up, the blow and the way back keep their length to the hundredth, and a hit still falls on the first drawing of the blow."""
import numpy as np
from rig import solve, BODY, REST
from cam import project
TOUCH = 1.6     # a sole nearer the ground than this is standing on it
def sole(J, s, B):
    F = J['F'+s]; z = J[s+'an']-F[:, 1]*B['ankle']; return z-F[:, 0]*B['heel'], z+F[:, 0]*B['foot']*.72, F
def feet(c, JS=None, B=BODY):
    """per drawing [right, left]: where the ball of a standing foot is on the paper, in units from his own middle; None while it is in the air"""
    JS = JS or [solve(p, B) for p in c['poses']]; out = []; n = len(JS); st = c.get('stance')          # a stride knows which foot carries him: a foot that glides forward low is not standing
    for i, (p, J) in enumerate(zip(c['poses'], JS)):
        r = []
        for s in 'rl':
            if st and (i/n+(0. if s == 'r' else .5)) % 1 >= st-1e-6: r.append(None); continue
            he, ba, F = sole(J, s, B); down = min(he[1], ba[1]) < (3.2 if st else TOUCH) and p.get('loose_feet', 0) < .5
            if not down: r.append(None); continue
            f = np.array([F[0, 0], 0, F[2, 0]]); f = f/max(1e-6, np.linalg.norm(f)); q = ba if ba[1] <= he[1]+.6 else he+f*(B['heel']+B['foot']*.72)
            r.append(round(float(project(np.array([q[0], 0., q[2]]), dict(REST, **p))[0]), 1))
        out.append(r)
    return out
def stride(c, JS=None, B=BODY):
    """the ground one whole cycle covers, on the paper: what the standing foot travels back under him"""
    F = feet(c, JS, B); n = len(F); T = np.cumsum([0]+list(c['dt'])); v = []
    for s in (0, 1):
        for i in range(n):
            a, b = F[i][s], F[(i+1) % n][s]
            if a is not None and b is not None: v.append((a-b)/(c['dt'][i]/T[-1]))
    return float(np.median(v)) if v else float(c.get('stride') or 0)
KEYS_ = ('pel', 'nk', 'hd', 'rel', 'rwr', 'lel', 'lwr', 'rkn', 'ran', 'lkn', 'lan')
def _pts(J, p): d = p.get('drawn', 1.) > .5; return np.array([J[k] for k in KEYS_]+[J['rwr']+J['sd']*(34. if d else 6.)]*2)[:, :2].ravel()
def split(X, dt, n, least):
    """cut a stretch of drawings into n holds so that the least movement is lost; each hold shows the drawing nearest to where he rests. -> [(first, end, shown)]"""
    m = len(X); T = np.concatenate([[0], np.cumsum(dt)]); n = max(1, min(n, m)); sp = np.zeros(m)
    if m > 1: g = np.linalg.norm(np.diff(X, axis=0), axis=1)/np.maximum(dt[:-1], 1e-4); sp = np.r_[g, g[-1]]*.5+np.r_[g[0], g]*.5
    w = dt*(1.+3./(1.+sp/(np.median(sp)*.6+20.)))          # where he slows, that is the drawing to keep
    D = ((X[:, None]-X[None])**2).sum(-1); C = np.full((m, m+1), np.inf); R = np.zeros((m, m+1), int)
    for a in range(m):
        acc = np.zeros(m)
        for b in range(a+1, m+1):
            acc += w[b-1]*D[b-1]; r = a+int(np.argmin(acc[a:b])); C[a, b] = acc[r]+(1e5*(least-(T[b]-T[a])) if T[b]-T[a] < least-1e-6 else 0.); R[a, b] = r
    F = np.full((n+1, m+1), np.inf); B = np.zeros((n+1, m+1), int); F[0, 0] = 0.
    for k in range(1, n+1):
        for b in range(k, m+1):
            q = F[k-1, :b]+C[np.arange(b), b]; j = int(np.argmin(q)); F[k, b] = q[j]; B[k, b] = j
    out = []; b = m
    for k in range(n, 0, -1): a = B[k, b]; out.append((a, b, R[a, b])); b = a
    return out[::-1]
def path(c, H, tip, base):
    """the blade's own way through a blow, posed drawing by posed drawing, for the ink that follows it: one or two held drawings are too few to bend an arc
    round. d: on which held drawing the ink has come so far; k: where the blow begins (before it is the end of the wind-up)"""
    S = H.get('blow')
    if not S: return None
    a = max(0, S[0]-5); b = min(len(tip)-1, S[0]+max(2, int(np.ceil(S[1]*.48)))); k = max(0, S[0]-1-a); q = np.array(H['pick'], float)
    return dict(tip=[tip[i] for i in range(a, b+1)], base=[base[i] for i in range(a, b+1)], d=[round(float(np.interp(i, q+.4, np.arange(len(q))+1.)), 2) for i in range(a, b+1)], k=int(k))
RATE = 8.       # drawings a second; a move that must flow names its own (`rate`)
def held(c, B=BODY, JS=None):
    """which drawings are painted and how long each is held: dict(pick, dt, seg3, ev). `at` in a clip names them outright: [(drawing, seconds)..]; `swap` puts one drawing in the place of another"""
    n = len(c['poses']); dt = np.array(c['dt'], float); JS = JS or [solve(p, B) for p in c['poses']]; ev = c.get('ev'); T = np.concatenate([[0], np.cumsum(dt)])
    if c.get('at'):
        pick = [int(a) for a, _ in c['at']]; d = [float(b) for _, b in c['at']]; S = c.get('seg3')
        if S:                                 # a blow whose drawings are named keeps its three lengths to the hundredth
            q = np.array([0 if i < S[0] else 1 if i < S[0]+S[1] else 2 for i in pick]); L = [dt[:S[0]].sum(), dt[S[0]:S[0]+S[1]].sum(), dt[S[0]+S[1]:].sum()]; d = np.array(d)
            for j in range(3): d[q == j] *= L[j]/d[q == j].sum()
            cnt = [int((q == j).sum()) for j in range(3)]; return dict(pick=pick, dt=[float(x) for x in d], seg3=cnt, ev=cnt[0], JS=JS, B=B, blow=S)
        k = dt.sum()/sum(d); return dict(pick=pick, dt=[x*k for x in d], seg3=None, ev=next((i for i, q in enumerate(pick) if q >= ev), None) if isinstance(ev, (int, float)) and ev > 0 else None, JS=JS, B=B)
    X = np.array([_pts(J, p) for J, p in zip(JS, c['poses'])]); S = c.get('seg3'); L = []; rate = c.get('rate') or RATE; fine = rate > RATE; least = .066*RATE/rate
    if not S and isinstance(ev, (int, float)) and ev > 0 and c.get('segs'): S = [ev, c['segs'][1], n-ev-c['segs'][1]]
    cuts = [0, S[0], S[0]+S[1], n] if S else [0, n]; cnt = []
    for q, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
        if b <= a: cnt.append(0); continue
        D = T[b]-T[a]; blow = S and q == 1
        if c['loop']: k = max(3, int(round(D*rate*.52+.4))); H = split(X[a:b], dt[a:b], k, min(.13, D/k*.8))
        elif blow: H = split(X[a:b], dt[a:b], 1 if D < .075 else 2 if D < .3 else 3, .03)
        else:
            k = max(2 if fine and b-a > 1 else 1, int(round(D*rate+(.45 if D < .5 else .2)))); e = b
            if S and q == 2 and k > 1:            # the end of a cut is held: nearly half the way back is one drawing (a third, where he flows)
                stay = .24 if rate > 20 else .34 if fine else .44
                e = a+max(1, int(np.searchsorted(T[a:b+1]-T[a], stay*D-1e-6))); e = min(e, b-1); H = [(0, e-a, split(X[a:e], dt[a:e], 1, 0.)[0][2])]+[(x+e-a, y+e-a, z+e-a) for x, y, z in split(X[e:b], dt[e:b], max(1, int(round((D-stay*D)*rate+.2))), min(least, (1-stay)*D/k*.75))]
            else: H = split(X[a:b], dt[a:b], k, min(least, D/k*.75))
            if S and q == 0:                      # the last drawing before the blow is the one wound furthest from it
                x, y, z = H[-1]; far = np.linalg.norm(X[a+x:a+y]-X[min(n-1, cuts[2]-1)], axis=1); H[-1] = (x, y, x+int(np.argmax(far+.02*np.arange(y-x))))
        L += [(a+int(x), a+int(y), a+int(z)) for x, y, z in H]; cnt.append(len(H))
    if not c['loop']: L[-1] = (L[-1][0], L[-1][1], n-1)     # it ends where the next move begins
    pick = [(c.get('swap') or {}).get(z, z) for _, _, z in L]; d = [float(T[y]-T[x]) for x, y, _ in L]; w = lambda i: next(k for k, (x, y, _) in enumerate(L) if x <= i < y)
    return dict(pick=pick, dt=d, seg3=cnt if c.get('seg3') else None, ev=w(int(ev)) if isinstance(ev, (int, float)) else None, JS=JS, B=B, spans=[(x, y) for x, y, _ in L], blow=S)
