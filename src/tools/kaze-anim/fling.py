"""Ink thrown by movement. Follows hems, sleeve corners, hat rim and heels through the air and lays a dry stroke where they have been;
fast corners also shed drops. Everything is a function of the clip, so a loop still loops."""
import numpy as np
from rig import unit
def tracks(fig, JS, X):
    """named points per frame -> array (n, m, 3), half widths"""
    T = []; W = []
    for gi, g in enumerate(fig.g):
        na, nr = g.na, g.nr; q = lambda r, c: np.array([x[gi][r*na+c % na] for x in X])
        if g.kind == 'hak':
            for c, r in ((na//2, nr-1), (na//2-3, nr-2), (na//2+4, nr-1), (na//4, nr-1), (na//2+1, nr-4)): T.append(q(r, c)); W.append(2.0)
        elif g.kind == 'tail':
            for c, r in ((na//2, nr-1), (na//2-4, nr-1), (na//2+4, nr-2)): T.append(q(r, c)); W.append(2.2)
        elif g.kind == 'slv': T.append(q(nr-1, 0)); W.append(1.7); T.append(q(nr-1, na//2)); W.append(1.0)
        elif g.kind == 'mane': T.append(q(nr-1, na//2)); W.append(1.4)
        elif g.kind == 'cape':
            for c in (4, na//2, na-5): T.append(q(nr-1, c)); W.append(2.6)
    for k in 'rl': T.append(np.array([j[k+'an']-j['F'+k][:, 0]*4 for j in JS])); W.append(1.3)
    T.append(np.array([j['hd']-j['Fh'][:, 0]*13+j['Fh'][:, 1]*3 for j in JS])); W.append(1.1)
    return np.stack(T, 1), np.array(W)
def fling(fig, JS, X, dt, vel, loop, span=.085, floor=170., amount=1.0, seed=3):
    T, W = tracks(fig, JS, X); n, m, _ = T.shape; vel = np.broadcast_to(np.asarray(vel, float), (n,)); dt = np.asarray(dt)
    R = np.random.RandomState(seed); trails = [[] for _ in range(n)]; drops = [[] for _ in range(n)]
    cum = np.concatenate([[0], np.cumsum(dt)]); tot = cum[-1]
    def at(k, i, back):      # where point k was `back` seconds before frame i, in frame i's view
        t = cum[i]-back; sh = -vel[i]*back
        if loop: t = t % tot
        else: t = max(0., t)
        f = np.interp(t, cum[:n], np.arange(n)) if not loop else np.interp(t, cum, np.arange(n+1)); a = int(f); b = min(a+1, n-1) if not loop else (a+1) % n; a = min(a, n-1); f -= int(f)
        return T[a, k]*(1-f)+T[b, k]*f+np.array([sh, 0, 0])
    for i in range(n):
        for k in range(m):
            p0 = T[i, k]; p1 = at(k, i, .016); v = (p0-p1)/.016; sp = np.linalg.norm(v[:2])
            if sp < floor: continue
            g = min(1., (sp-floor)/420.); sp_ = span*(.6+.6*g)*(.75+.5*((k*37 % 11)/11)); 
            P = np.array([at(k, i, b) for b in np.linspace(0, sp_, 11)]); P[:, 2] -= 3
            from scipy.ndimage import gaussian_filter1d
            u_ = np.linspace(0, 10, 28); P = np.stack([np.interp(u_, np.arange(11), P[:, q]) for q in range(3)], 1); e0 = P[0].copy(); P = gaussian_filter1d(P, 3.2, axis=0, mode='nearest'); P += (e0-P[0])*np.exp(-np.arange(28)/5.)[:, None]
            h = W[k]*(.45+.75*g)*amount; ww = h*np.interp(np.linspace(0, 1, 28), [0, .25, 1], [.75, 1, .25])
            trails[i].append((P, ww, .52-.12*g, 1.0, True, False))
            if g > .25 and R.rand() < .30*g*amount:      # it sheds a drop
                a = R.uniform(-.6, .6); s_ = R.uniform(.15, .5); c, s2 = np.cos(a), np.sin(a); u = np.array([v[0]*c-v[1]*s2, v[0]*s2+v[1]*c])*s_; r = .35+.75*R.rand()**3; life = R.uniform(.07, .17); t = 0.; j = i
                while t < life:
                    x = p0[0]+(u[0]-vel[i]*1.0)*t; y = p0[1]+u[1]*t-260*t*t
                    if y > .5: drops[j % n].append((x, y, r*(1-.5*t/life), u[0]-vel[i], u[1]-520*t)) if True else 0
                    t += dt[j % n]; j += 1
                    if not loop and j >= n: break
    # hold the number of strokes down: a few confident ones
    for i in range(n):
        trails[i].sort(key=lambda q: -np.linalg.norm(q[0][0]-q[0][-1])*q[1].max()); trails[i] = trails[i][:5]
    return trails, drops
