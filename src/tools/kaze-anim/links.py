"""The drawings between the moves. A move that ends far from the stance it returns to pops; here it is given the few drawings it lacks:
a man coming out of a blow gathers his feet and his sword, fast at first and then slowly. Added when the moves are read, so no key drawing changes."""
import numpy as np
from rig import solve, REST
from figure import look
LIN = {'x', 'y', 'rr', 'lr', 'rs', 'ls', 'rk', 'lk', 'rfx', 'lfx', 'rfy', 'lfy', 'two', 'saya', 'drawn', 'hat', 'lopen', 'mood', 'gourd', 'lens', 'cam', 'curl'}
_pt = {}
def pts(p, B):
    k = (id(p), id(B))
    if k not in _pt: _pt[k] = (p, _pts(p, B))
    return _pt[k][1]
def _pts(p, B): return np.array([np.asarray(v, float) for k, v in sorted(solve(p, B).items()) if np.asarray(v).shape == (3,)])
def dist(a, b, B): return float(np.linalg.norm((pts(a, B)-pts(b, B))[:, :2], axis=1).mean())
def mix(a, b, u, drag=None):
    o = dict(b)
    for k in set(a) | set(b):
        p, q = a.get(k, REST.get(k)), b.get(k, REST.get(k))
        if not isinstance(p, (int, float, np.floating)) or not isinstance(q, (int, float, np.floating)): o[k] = p if u < .5 and p is not None else q; continue
        if k not in LIN:
            q = p+((q-p+180.) % 360.-180.)
            if k == 'sa' and abs(q-p) > 125 and np.sin(np.radians((p+q)/2)) > 0: q += -360. if q > p else 360.      # a blade turned right round goes past his knees, not over his hat
        w = u if not drag else float(np.clip(u*(1+drag.get(k, 0.))-drag.get(k, 0.)*(1 if u < 1 else 0), 0, 1)); o[k] = p+(q-p)*w
    return {k: v for k, v in o.items() if v is not None}      # legs given by angles in one and by footprints in the other: only one of them may speak
DRAG = dict(ra=.18, rr=.12, sa=.34, ss=.3, hp=.2, la=.16)       # the body leads, the hand follows, the point arrives last
def clear(P, B, L):
    """a point that would go through the road swings out towards us"""
    for d in P:
        if d.get('drawn', 1.) < .5 or d.get('loose', 0) > .5: continue
        h = solve(d, B)['rwr'][1]; q = np.sin(np.radians(d['sa']))*L
        if h+q*np.cos(np.radians(d['ss'])) < 1.: d['ss'] = float(np.sign(d['ss'] or 1)*max(abs(d['ss']), min(80., np.degrees(np.arccos(np.clip((h-1.)/max(-q, 1e-6), 0, 1))))))
    return P
def tween(a, b, n, out=True, lift=1.):
    """n drawings strictly between a and b; the feet go one after the other, each lifted while it travels"""
    P = []
    for i in range(1, n+1):
        t = i/(n+1); u = 1-(1-t)**2.1 if out else t**1.5; d = mix(a, b, u, DRAG)
        for s, lo in (('r', 0.), ('l', .38)):
            f = float(np.clip((t-lo)/.62, 0, 1)); f = f*f*(3-2*f)
            for k in 'xpaz': 
                if s+'f'+k in a and s+'f'+k in b: d[s+'f'+k] = a[s+'f'+k]+(b[s+'f'+k]-a[s+'f'+k])*f
            step = abs(b[s+'fx']-a[s+'fx']); d[s+'fy'] = a[s+'fy']+(b[s+'fy']-a[s+'fy'])*f+min(5., .3*step)*4*f*(1-f)*.5*lift
        P.append(d)
    return P
def extend(C, L):
    """returns the moves with their missing joins"""
    if not C: return C
    B = (L or look())['B']; C = {k: v for k, v in C.items()}; foe = 'idle' in C and 'guardidle' not in C
    if foe:
        ST = [C['idle']['poses'][0]]+([C['idle2']['poses'][0]] if 'walk2' in C and 'idle2' in C else [])      # a master has two stances: his first, and the one his second phase fights from
        home = lambda p: min(ST, key=lambda q: dist(p, q, B)); one = [k for k in C if C[k].get('seg3')]
        into = {k for k in one if k[-1].isdigit()}; follows = {q for q in into for k in one if k != q and dist(C[k]['poses'][-1], C[q]['poses'][0], B) < 6}; leads = {k for k in one for q in follows if k != q and dist(C[k]['poses'][-1], C[q]['poses'][0], B) < 6}
        for k, c in list(C.items()):
            if c['loop']: continue
            if c.get('seg3'):
                P = list(c['poses']); dt = list(c['dt']); S = list(c['seg3']); I, Z = home(P[0]), home(P[-1]); a = dist(P[0], I, B); z = dist(P[-1], Z, B); na = 0 if a < 9 or k in follows else 2 if a < 18 else 3; nz = 0 if z < 9 or k in leads else 3 if z < 18 else 5
                if not (na or nz): continue
                P = tween(I, P[0], na, False)+P+tween(P[-1], Z, nz); dt = [.035]*na+dt+[.045]*nz
                C[k] = dict(c, poses=P, dt=dt, seg3=[S[0]+na, S[1], S[2]+nz]); 
                if isinstance(c.get('ev'), (int, float)): C[k]['ev'] = c['ev']+na
            elif k in ('shift', 'enter', 'taunt') and dist(c['poses'][-1], home(c['poses'][-1]), B) > 9:   # timed by the game: the last held drawings become the way back
                I = home(c['poses'][-1]); m = min(5, len(c['poses'])//3); P = list(c['poses']); C[k] = dict(c, poses=P[:-m]+tween(P[-m-1], I, m-1)+[dict(I)])
        if len(ST) > 1 and dist(ST[0], ST[1], B) > 9:      # the way from one stance to the other, both ways; and each move knows which it starts and ends in
            for nm, a, b in (('to2', ST[0], ST[1]), ('to1', ST[1], ST[0])): C[nm] = dict(poses=tween(a, b, 5)+[dict(b)], dt=[.03, .03, .034, .038, .042, .046], loop=False, vel=0)
            side = lambda p: (lambda d: 1+int(np.argmin(d)) if min(d) < 9 else 0)([dist(p, q, B) for q in ST])
            for k, c in list(C.items()):
                if not c['loop'] and k not in ('to1', 'to2'): C[k] = dict(c, sa=side(c['poses'][0]), sz=side(c['poses'][-1]))
    if 'guardidle' in C and 'runsword' in C:
        G = C['guardidle']['poses'][0]; R = C['runsword']['poses']; n = len(R); BL = (L or look()).get('blade') or 51.5; one = lambda P, dt: dict(poses=P, dt=dt, loop=False, vel=0, **{})
        for nm, a in (('swstop', R[0]), ('swstop2', R[n//2])):
            sk = mix(dict(G, pitch=G['pitch']-26, y=G['y']-1.5, x=G['x']-9, sb=G['sb']-8, rfx=G['rfx']+9, lfx=G['lfx']-1), a, .12)
            for s in 'rl': sk[s+'fy'] = 0.; sk[s+'fp'] = G[s+'fp']
            sk['rfp'] = 14.; low = mix(sk, G, .55); low['y'] = G['y']-3.
            P = clear(tween(a, sk, 2, False)+[sk, mix(sk, low, .25)]+tween(sk, low, 2, lift=0.)+[low]+tween(low, G, 4, lift=0.)+[dict(G)], B, BL); C[nm] = one(P, [.028, .028, .05, .05, .035, .035, .04, .035, .035, .04, .045, .05])
        for nm, q in (('swstart', n//8),):
            a = R[q]; P = clear(tween(G, a, 3, False), B, BL); C[nm] = dict(one(P, [.035, .03, .028]), at=[(0, .04), (1, .035), (2, .035)])
        for nm, src, m in (('dashend', 'dash', 6), ('airend', 'airslash', 5), ('swland', 'land', 6)):
            if src in C:
                p = C[src]['poses']
                if src == 'land': k = min(range(len(p)), key=lambda i: p[i]['y']); q = [dict(d, **{c: G[c] for c in ('drawn', 'saya', 'two', 'ra', 'rr', 'rs', 'sa', 'ss', 're', 'le', 'hr') if c in G}) for d in p[:k+2]]; C[nm] = one(q+tween(q[-1], G, m)+[dict(G)], list(C[src]['dt'][:k+2])+[.034+.004*i for i in range(m+1)])
                else: C[nm] = one(clear(tween(p[-1], G, m)+[dict(G)], B, BL), [.03+.004*i for i in range(m+1)])
    return C
_got = {}
def moves(m):
    """'k_ren' or 'k_ono:ono' -> every move of that set, joins included"""
    if m not in _got:
        import importlib
        f, _, w = m.partition(':'); M = importlib.import_module('clips_'+f); C = M.ALL.get(w, {}) if w else M.C; L = M.LOOKS.get(w) if w else getattr(M, 'LOOK', None)
        _got[m] = C = extend(C, L) if f.startswith('k_') else C
        arm = w.startswith('r_') and f.startswith('k_'); R = importlib.import_module('clips_k_ren') if arm else M; still = ('idle', 'guardidle', 'guard') if arm else ()      # another weapon, the same man
        for k in getattr(R, 'FLOW', ('stun', 'stun2', 'hurt', 'openin') if w else ()):       # what he does with his whole body is painted nearly twice as often
            if k in C and k not in still: C[k] = dict(C[k], rate=16. if C[k]['loop'] else 14.)
        for k in C if w and not arm and f.startswith('k_') else ():       # their blows half as often again: half of a fight is watching them come
            if C[k].get('seg3') and not C[k].get('rate'): C[k] = dict(C[k], rate=12.)
        for k, q in getattr(R, 'REST_IN', {}).items():       # the stance he comes back to
            if k in C and (q in C or 'guardidle' in C): C[k] = dict(C[k], rest=q if q in C else 'guardidle')
    return _got[m]
