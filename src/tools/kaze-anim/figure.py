"""Turns joints into painted things: anatomy, cloth, head, hat, weapons, and the brush strokes laid over them."""
import numpy as np
from rig import *
from raster import Mesh, loft, vnormals, grid_tris
from cloth import Grid, ring
SKIN, HAIR, COAT, HAK_R, HAK_L, WRAP, SANDAL, SASH, HAT, BLADE, HILT, SAYA, TAIL, SLV_R, SLV_L, ARMOR, BEARD, STRAP, SCARF, WOOD, STRAW, EYE, HATIN, COLLAR, PROP = range(1, 26)

def look(**k):
    d = dict(name='ren', body={}, girth=1., hak='long', hakw=1.12, tails=22., sleeve=.74, sleevew=1., wraps=True, hat='kasa', hair='knot', beard=0, armor=None,
             scarf=True, red=[SCARF], weapon='katana', saya=True, bare=False, face='man', cape=None, headband=False, mask=None)
    d.update(k); d['B'] = dict(BODY); d['B'].update(d['body']); d['B']['girth'] = d['girth']; return d

def limb(m, a, b, prof, part, ref, na=12, bulge=None):
    """tapered limb from a to b. prof: [(t, r_front/back, r_side, offset along ref)]"""
    ax = unit(b-a); X = unit(ref - ax*np.dot(ref, ax)); Z = np.cross(X, ax)
    C = [a+(b-a)*t+X*o for t, _, _, o in prof]; n = len(prof)
    loft(m, C, [X]*n, [Z]*n, [p[1] for p in prof], [p[2] for p in prof], part, na=na)

class Figure:
    def __init__(s, L):
        s.L = L; s.B = L['B']; s.g = []; G = L['girth']
        # rest garments, straight-legged
        if L['hak']:
            nr = 12; na = 20; w = L['hakw']*(.5+.5*G); long = L['hak'] == 'long'
            H = (s.B['thigh']+s.B['shank'])*(.965*L.get('haklen', 1.) if long else .74)
            t = np.linspace(0, 1, nr)
            rad = np.interp(t, [0, .25, .55, .8, 1], [6.7, 8.3, 9.2, 10.2, 11.6] if long else [6.4, 8.0, 8.8, 7.8, 4.1])*w
            ln = H*(1.02 if long else 1.13)
            for sg, part in ((1, HAK_R), (-1, HAK_L)):
                R = np.stack([ring(np.array([0, -ln*ti, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), r, r*(.86+.1*ti), na) for ti, r in zip(t, rad)])
                g = Grid(R, True, part); g.kind = 'hak'; g.sg = sg; g.long = long; s.g.append(g)
        if L['tails']:
            nr = 10; na = 22; t = np.linspace(0, 1, nr)
            R = np.stack([ring(np.array([0, -L['tails']*ti, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), (7.0+4.5*ti)*G, (8.2+4.0*ti)*G, na, th0=.55, th1=2*np.pi-.55, closed=False) for ti in t])
            g = Grid(R, False, TAIL, stiff=(1., 1., .35, .2)); g.kind = 'tail'; s.g.append(g)
        if L['sleeve']:
            nr = 8; na = 14; t = np.linspace(0, 1, nr); ln = s.B['upper']+s.B['fore']*L['sleeve']
            for sg, part in ((1, SLV_R), (-1, SLV_L)):
                r = np.interp(t, [0, .14, 1], [3.6, 5.2, 8.4])*L['sleevew']*(.6+.4*G)
                R = np.stack([ring(np.array([0, -ln*ti, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), ri*1.15, ri*.9, na) for ti, ri in zip(t, r)])
                g = Grid(R, True, part, stiff=(1., 1., .3, .15)); g.kind = 'slv'; g.sg = sg; g.ln = ln; s.g.append(g)
        if L['cape']:
            nr = 11; na = 22; t = np.linspace(0, 1, nr)
            R = np.stack([ring(np.array([0, -L['cape']*ti, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), (6.5+7.5*ti)*G, (9.6+7.0*ti)*G, na, th0=.7, th1=2*np.pi-.7, closed=False) for ti in t])
            g = Grid(R, False, STRAW, stiff=(1., 1., .45, .3)); g.kind = 'cape'; s.g.append(g)

        if L.get('mane'):
            nr = 12; na = 12; t = np.linspace(0, 1, nr); wv = np.interp(t, [0, .3, .8, 1], [2.6, 3.3, 2.7, .7])*(L['mane']/45.)**.4
            R = np.stack([ring(np.array([0, -L['mane']*q, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), w_, w_*1.15, na) for q, w_ in zip(t, wv)]); g = Grid(R, True, HAIR if L.get('manepart') is None else L['manepart'], stiff=(1., .6, .25, .05)); g.kind = 'mane'; s.g.append(g)
        for k, part, ln, w in ([('scarf', SCARF, L.get('scarflen', 74.), 3.7)] if L['scarf'] else [])+[('ribbon', L.get('ribbonpart', SASH), 23., 1.25)]*(1 if L.get('ribbon', True) else 0):
            nr = 19 if k == 'scarf' else 8; t = np.linspace(0, 1, nr)
            R = np.stack([np.array([[-ln*q, 0, -w], [-ln*q, .15, 0], [-ln*q, 0, w]]) for q in t]); g = Grid(R, False, part, stiff=(1., 1., .5, .06)); g.kind = k; s.g.append(g)

    # ---- where each garment holds on to the body this instant
    def pins(s, g, J):
        G = s.L['girth']; na = g.na; I = np.arange(na)
        if g.kind == 'hak':
            F = J['Fp']; k = 'r' if g.sg > 0 else 'l'
            c = J['pel'] + F[:,1]*4.6 + F[:,2]*g.sg*3.3*G
            top = ring(c, F[:,0], F[:,2], 7.2*G, 5.4*G, na)
            if g.long: return I, top, np.ones(na)
            kn, an = J[k+'kn'], J[k+'an']; ax = unit(kn-an); X = unit(F[:,0]-ax*np.dot(F[:,0], ax)); Z = np.cross(X, ax)*-1
            bot = ring(kn+(an-kn)*.40, X, Z if np.dot(Z, F[:,2]) > 0 else -Z, 3.9, 3.7, na)
            return np.concatenate([I, I+(g.nr-1)*na]), np.vstack([top, bot]), np.ones(2*na)
        if g.kind == 'tail':
            F = J['Fw']; c = J['pel'] + F[:,1]*6.2
            return I, ring(c, F[:,0], F[:,2], 7.0*G, 8.0*G, na, th0=.55, th1=2*np.pi-.55, closed=False), np.ones(na)
        if g.kind == 'scarf':
            F = J['Fn']; c = J['nk']-F[:,0]*3.4+F[:,1]*.6; return I, np.array([c+F[:,1]*-1.3, c, c+F[:,1]*1.3]), np.ones(3)
        if g.kind == 'mane':
            F = J['Fh']; o = J['hdb']+F[:,1]*6.0-F[:,0]*4.4; return I, ring(o, F[:,1]*.8-F[:,0]*.6, F[:,2], 2.4, 2.8, na), np.ones(na)
        if g.kind == 'ribbon':
            F = J['Fw']; c = J['pel']+F[:,1]*4.6-F[:,0]*6.6*G+F[:,2]*3.4; return I, np.array([c-F[:,2]*1., c, c+F[:,2]*1.]), np.ones(3)
        if g.kind == 'cape':
            F = J['Fc'] if 'Fc' in J else J['Fn']; F = J['Fn']; c = J['nk'] + F[:,1]*-1.0
            return I, ring(c, F[:,0], F[:,2], 5.5*G, 8.8*G, na, th0=.7, th1=2*np.pi-.7, closed=False), np.ones(na)
        if g.kind == 'slv':
            k = 'r' if g.sg > 0 else 'l'; sh, el, wr = J[k+'sh'], J[k+'el'], J[k+'wr']; U = s.B['upper']; Fn = J['Fn']
            idx, P, K = [], [], []
            for r in range(g.nr):
                d = g.ln*r/(g.nr-1)
                if d <= U: c = sh+(el-sh)*(d/U); ax = unit(el-sh)
                else: c = el+(wr-el)*((d-U)/s.B['fore']); ax = unit(wr-el)
                X = unit(np.cross(ax, np.array([0, 0, 1.]))+1e-6); X = X if X[1] > 0 else -X   # X points up off the arm
                Z = np.cross(ax, X); rad = 3.7+(.7*r/(g.nr-1))
                rg = ring(c - X*0.0, -X, Z, rad*1.0, rad*.95, na)   # column 0 hangs below, na/2 rides on top of the arm
                if r == 0:
                    base = c - ax*1.2 - Fn[:,2]*g.sg*2.2 - Fn[:,1]*.4; rg = ring(base, -X, Z, 3.0*G, 3.0*G, na); idx += list(range(na)); P += list(rg); K += [1.]*na
                else:
                    top = [na//2-2, na//2-1, na//2, na//2+1, na//2+2]
                    for c_ in top: idx.append(r*na+c_); P.append(rg[c_]); K.append(.55)
            return np.array(idx), np.array(P), np.array(K)
    def guide(s, g, J):
        if g.kind != 'hak' or not g.long: return None
        k = 'r' if g.sg > 0 else 'l'; T, S = s.B['thigh'], s.B['shank']; P = np.zeros((g.nr, 3)); R = np.zeros(g.nr); L = np.linspace(0, 1, g.nr)*(T+S)*.98*s.L.get('haklen', 1.)
        for r in range(g.nr):
            d = L[r]; P[r] = J[k+'hip']+(J[k+'kn']-J[k+'hip'])*min(1, d/T)+(J[k+'an']-J[k+'kn'])*max(0, (d-T)/S)
            R[r] = np.interp(d, [0, 6, T*.6, T, T+S*.5, T+S], [0, 2.2, 2.6, 3.4, 6.5, 11.])
        return P, R
    def caps(s, J):
        G = s.L['girth']; A, Bq, R = [], [], []
        def c(a, b, r): A.append(a); Bq.append(b); R.append(r)
        for k in 'rl':
            c(J[k+'hip'], J[k+'kn'], 4.9*(.5+.5*G)); c(J[k+'kn'], J[k+'an'], 3.5); c(J[k+'sh'], J[k+'el'], 2.9); c(J[k+'el'], J[k+'wr'], 2.4)
        F = J['Fp']; c(J['pel']-F[:,2]*2.6, J['pel']+F[:,2]*2.6, 6.0*G); c(J['spine'][1], J['spine'][2], 6.4*G)
        return np.array(A), np.array(Bq), np.array(R)
    def reset(s, J):
        """drape: start every garment from its rest shape hung on the pose"""
        for g in s.g:
            i, P, K = s.pins(g, J); X = g.rest.copy().reshape(-1, 3); na = g.na
            if g.kind == 'hak' and not g.long:
                t = np.linspace(0, 1, g.nr)[:,None,None]; top = P[:na][None]; bot = P[na:][None]; k = 'r' if g.sg > 0 else 'l'
                mid = J[k+'kn']; c = np.where(t < .62, J[k+'hip']+(mid-J[k+'hip'])*(t/.62), mid+(P[na:].mean(0)-mid)*((t-.62)/.38))
                X = (g.rest - g.rest.mean(1, keepdims=True)) + c; X[0] = P[:na]; X[-1] = P[na:]
            elif g.kind == 'slv':
                k = 'r' if g.sg > 0 else 'l'; X = X.reshape(g.nr, na, 3)*0
                for r in range(g.nr):
                    q = g.ln*r/(g.nr-1); U = s.B['upper']; c = J[k+'sh']+(J[k+'el']-J[k+'sh'])*min(1, q/U)+(J[k+'wr']-J[k+'el'])*max(0, (q-U)/s.B['fore'])
                    a = np.linspace(0, 2*np.pi, na, endpoint=False); X[r] = c+np.stack([np.sin(a)*3, -np.cos(a)*4, np.cos(a)*2], -1)
            else: X = g.rest + P[:na].mean(0) - g.rest[0].mean(0)
            g.start(X)
    def simulate(s, J0, J1, dt, wind):
        c0, c1 = s.caps(J0), s.caps(J1); w0 = np.asarray(wind, float)
        for g in s.g:
            wind = w0+np.array([-300., 6., 0]) if g.kind == 'scarf' else w0+np.array([-34., 0, 0]) if g.kind == 'ribbon' else w0+np.array([-90., -150., 0]) if g.kind == 'mane' else w0
            sub, it = (5, 7)
            dr = 3.4 if g.kind in ('tail', 'cape') else 2.4
            if g.kind in ('scarf', 'ribbon', 'mane'): dr = 7.5 if g.kind == 'scarf' else 3.2 if g.kind == 'mane' else 5.
            g.step(s.pins(g, J0), s.pins(g, J1), c0, c1, dt, wind, sub=sub, iters=it, drag=dr, guide0=s.guide(g, J0), guide1=s.guide(g, J1))
    def snapshot(s):
        out = []
        for g in s.g:
            X = g.X.copy()
            if g.kind == 'scarf': # it may lift and whip, but never flies forward across the man in front of him
                x0 = X[:3, 0].mean(); f = X[:, 0]-x0; X[:, 0] = x0+np.where(f > 4, 4-.75*(f-4), f)  # it folds back over his shoulder
            if g.kind == 'mane': # long hair trails him; it never stands up on end like a paddle
                y0 = X[:g.na, 1].mean(); r = X[:, 1]-y0; ex = np.maximum(0, r-1.); X[:, 1] -= ex*.9; X[:, 0] -= ex*.6
            out.append(X)
        return out
    def wave(s, X, ph, amp=1.):
        X = list(X)
        for i, g in enumerate(s.g):
            if g.kind not in ('scarf', 'ribbon'): continue
            q = np.repeat(np.linspace(0, 1, g.nr), 3); x = X[i].copy(); m = x.reshape(g.nr, 3, 3).mean(1); d = np.gradient(m, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)+1e-6; nrm = np.stack([-d[:,1], d[:,0], 0*d[:,0]], 1).repeat(3, 0)
            a = (6.2 if g.kind == 'scarf' else 1.6)*amp*q**1.1; x += nrm*(a*np.sin(2*np.pi*(ph-1.35*q)))[:, None]; x[:, 2] += a*.8*np.cos(2*np.pi*(ph-1.35*q)+.6)
            tw = .9*np.sin(2*np.pi*(ph-1.1*q)+1.)*q; c = np.repeat(m, 3, 0); off = X[i]-c; x += off*0 + nrm*(off[:, 2:3]*tw[:, None])*.8
            X[i] = x
        return X

    def sweeps(s, J, X):
        return []      # the cloth ends where it ends: strokes laid past it read as clutter
        out = []
        for g, x in zip(s.g, X):
            G = x.reshape(g.nr, g.na, 3); na, nr = g.na, g.nr
            if g.kind == 'hak' and g.long: cols = [(0, 3.2), (na//8, 2.6), (na//4, 3.0), (na*3//8, 2.6), (na//2, 3.4), (na*5//8, 2.4), (na*7//8, 2.4)]; r0 = nr//2; ov = 1.41; h0 = .9
            elif g.kind == 'tail': cols = [(2, 2.2), (na//3, 2.8), (na//2, 3.2), (2*na//3, 2.8), (na-3, 2.2)]; r0 = nr//2; ov = 1.54; h0 = .9
            elif g.kind == 'slv': cols = [(0, 2.6), (1, 2.0), (na-2, 2.0)]; r0 = nr//2-1; ov = 1.27; h0 = .8
            elif g.kind == 'mane': cols = [(0, 1.8), (na//4, 1.5), (na//2, 2.2), (3*na//4, 1.5)]; r0 = nr//2; ov = 1.45; h0 = .9
            elif g.kind == 'cape': cols = [(c, 2.6) for c in range(1, na, 3)]; r0 = nr//2; ov = 1.36; h0 = .9
            else: continue
            for c, w in cols:
                p = G[r0:, c]; e = p[-1]-p[-2]; e2 = p[-1]-p[-3]; tip = [p[-1]+e*.5+e2*.25*q for q in np.linspace(.6, ov, 4)]; tip = [t if t[1] > .4 else np.array([t[0], .4, t[2]]) for t in tip]
                P = np.array(smooth(list(p)+tip, 26)); u = np.linspace(0, 1, 26); out.append((P, w*np.interp(u, [0, .3, .7, 1], [.5, 1, .95, .45]), h0*.12, .92, 1.2))
        return out
    # ---- geometry
    def mesh(s, J, P, X):
        L, B, G = s.L, s.B, s.L['girth']; m = Mesh(); C = []   # C: strokes
        Fp, Fw, Fc, Fn, Fh = J['Fp'], J['Fw'], J['Fc'], J['Fn'], J['Fh']; sp = J['spine']
        yup = np.array([0, 1., 0])
        # trunk: pelvis, waist, ribs, shoulders, one mass
        cs = [sp[0]-Fp[:,1]*4, sp[0], sp[1]-Fw[:,1]*1.5, sp[1]+Fc[:,1]*3, sp[2]-Fc[:,1]*2+Fc[:,0]*.6, sp[2]+Fn[:,1]*4+Fn[:,0]*.4, sp[3]-Fn[:,1]*2.2, sp[3]-Fn[:,1]*.2]
        fr = [Fp, Fp, Fw, Fc, Fc, Fn, Fn, Fn]
        A = np.array([5.9, 6.7, 6.3, 6.9, 7.3, 6.7, 5.0, 4.0])*(.35+.65*G); W_ = np.array([7.0, 8.2, 7.8, 9.1, 10.5, 10.4, 8.0, 5.0])*(.45+.55*G)
        loft(m, cs, [f[:,0] for f in fr], [f[:,2] for f in fr], A, W_, SKIN if L['bare'] else COAT, na=22, p=2.25)
        # sash
        cw = J['pel']+Fw[:,1]*5.2; loft(m, [cw-Fw[:,1]*2.4, cw-Fw[:,1]*1.2, cw+Fw[:,1]*1.2, cw+Fw[:,1]*2.4], [Fw[:,0]]*4, [Fw[:,2]]*4, np.array([7.8, 8.3, 8.3, 7.8])*G, np.array([8.9, 9.4, 9.4, 8.9])*G, SASH, na=20)
        # neck
        loft(m, [sp[3]-Fn[:,1]*2, J['hdb']+Fh[:,1]*1.5+Fh[:,0]*.4], [Fn[:,0], Fh[:,0]], [Fn[:,2], Fh[:,2]], [3.0*(.6+.4*G), 2.8*(.6+.4*G)], [3.1*(.6+.4*G), 2.8*(.6+.4*G)], SKIN, na=12)
        if L['scarf']:
            c0 = sp[3]-Fn[:,1]*.4; loft(m, [c0-Fn[:,1]*1.9, c0-Fn[:,1]*.4, c0+Fn[:,1]*1.4, c0+Fn[:,1]*2.6], [Fn[:,0]]*4, [Fn[:,2]]*4, [6.2, 6.8, 5.6, 3.8], [6.6, 7.4, 6.0, 4.0], SCARF, na=16)
        for k, sg in (('r', 1), ('l', -1)):
            sh, el, wr = J[k+'sh'], J[k+'el'], J[k+'wr']; gm = .55+.45*G
            loft_sph(m, sh-Fn[:,1]*1.5-Fn[:,2]*sg*2., 4.0*gm, SKIN if L['bare'] else (SLV_R if sg > 0 else SLV_L) if L['sleeve'] else COAT)
            back = -unit(np.cross(unit(el-sh), Fn[:,2]))
            limb(m, sh, el, [(0, 3.15*gm, 2.95*gm, 0), (.35, 3.15*gm, 2.8*gm, .2), (.7, 2.75*gm, 2.5*gm, .1), (1, 2.35*gm, 2.4*gm, 0)], (SLV_R if sg > 0 else SLV_L) if L['sleeve'] else SKIN, back)
            if sg < 0 and L.get('onearm'): continue
            wk = .70 if L.get('bighand') else 1.   # a heavy forearm swells under the elbow and is a wrist again before the hand
            limb(m, el, wr, [(0, 2.35*gm, 2.4*gm, 0), (.25, (2.95 if wk < 1 else 2.75)*gm, 2.55*gm, .2), (.6, 2.2*gm*(1+wk)/2, 2.1*gm*(1+wk)/2, .1), (1, 1.55*gm*wk, 1.75*gm*wk, 0)], SKIN, back)
            if L['wraps']: limb(m, el+(wr-el)*.38, wr+(wr-el)*.02, [(0, 2.75*gm, 2.65*gm, .1), (.5, 2.5*gm*(1+wk)/2, 2.4*gm*(1+wk)/2, .1), (1, 1.95*gm*wk, 2.05*gm*wk, 0)], WRAP, back)
            # hand: a heavy man's is as wide as his arm asks, or it reads as a stump
            fa = unit(wr-el); hs = .45+.55*G if L.get('bighand') else 1.
            gripping = (k == 'r' and P['drawn'] > .5 and P['ropen'] < .5) or (k == 'l' and (P['two'] > .5 or P['saya'] > .5 or P['lopen'] < .5))
            if gripping:
                ax = J['sd'] if (k == 'r' or P['two'] > .5) else (J['sayad'] if P['saya'] > .5 else unit(np.cross(fa, Fn[:,2])))
                c = wr + fa*1.9
                X_ = unit(fa-ax*np.dot(fa, ax)); Z_ = np.cross(X_, ax)
                loft(m, [c-ax*2.3, c-ax*1.6, c, c+ax*1.5, c+ax*2.2], [X_]*5, [Z_]*5, [hs*q for q in (1.6, 2.2, 2.35, 2.2, 1.5)], [hs*q for q in (1.3, 1.75, 1.85, 1.7, 1.2)], SKIN, na=12, p=2.6)
                for q in (-.7, .7): C.append(dict(p=[c+ax*q+X_*2.4+Z_*.5, c+ax*q+X_*1.2+Z_*1.9], w=.34, t=.72, b=.6, taper=.8))   # two fingers are enough for a fist
                limb(m, wr-fa*.6, wr+fa*1.6, [(0, 1.7*gm*wk, 1.8*gm*wk, 0), (1, 1.7, 1.7, 0)], SKIN, back)
            else:
                pn = unit(np.cross(fa, yup)+1e-6); up = np.cross(pn, fa); dr = unit(fa*.96 - np.sign(fa[0]+1e-6)*up*0 + np.array([0, -.18, 0]))
                # an open hand: the palm, two pairs of fingers a little apart, and a thumb that stands off it. (A closed paddle reads as a stump)
                loft(m, [wr-fa*.5, wr+fa*1.4, wr+fa*3.3, wr+fa*3.9], [up]*4, [pn]*4, [hs*q for q in (1.55, 1.95, 1.9, 1.5)], [hs*q for q in (1.35, 1.2, 1.05, .8)], SKIN, na=10)
                for q, l_ in ((.85*hs, 4.3*hs), (-.80*hs, 3.9*hs)): f0 = wr+fa*3.2+up*q; d_ = unit(dr+up*q*.30); loft(m, [f0, f0+d_*l_*.5, f0+d_*l_*.85-up*.15, f0+d_*l_-up*.3], [np.cross(pn, d_)]*4, [pn]*4, [hs*v for v in (.98, .86, .62, .25)], [hs*v for v in (.85, .75, .5, .25)], SKIN, na=8)
                tu_ = up*(1. if up[1] >= 0 else -1.); f0 = wr+fa*1.3+tu_*1.1+pn*.5; d_ = unit(fa*.62+tu_*.78+pn*.2); loft(m, [f0, f0+d_*1.7, f0+d_*2.9+fa*.5], [np.cross(pn, d_)]*3, [pn]*3, [.85, .66, .28], [.8, .62, .28], SKIN, na=8)
                C.append(dict(p=[wr+fa*3.4+pn*1.2, wr+fa*3.6+dr*4.0+pn*.8], w=.3, t=.5, b=.5))
        # legs and feet
        for k, sg in (('r', 1), ('l', -1)):
            hip, kn, an = J[k+'hip'], J[k+'kn'], J[k+'an']; gm = .6+.4*G; Ff = J['F'+k]
            fwd = unit(np.cross(unit(an-hip+np.array([1e-4, 0, 0])), -Ff[:,2])); 
            if np.dot(fwd, Ff[:,0]) < 0: fwd = -fwd
            under = .8 if L['hak'] == 'long' else 1.      # the thigh stays inside its cloth
            limb(m, hip, kn, [(0, 5.6*gm*under, 5.2*gm*under, 0), (.3, 5.3*gm*under, 4.9*gm*under, .4), (.7, 4.1*gm*under, 3.9*gm*under, .3), (1, 3.3*gm*under, 3.3*gm*under, .2)], SKIN if not L['hak'] else (HAK_R if sg > 0 else HAK_L), fwd, na=14)
            if L['hak'] == 'short': limb(m, kn+(hip-kn)*.18, kn+(an-kn)*.44, [(0, 4.4*gm, 4.2*gm, .2), (.35, 4.5*gm, 4.3*gm, .1), (.75, 4.2*gm, 4.0*gm, -.4), (1, 3.5*gm, 3.4*gm, -.4)], HAK_R if sg > 0 else HAK_L, fwd, na=14)
            limb(m, kn, an, [(0, 3.3*gm, 3.2*gm, .1), (.12, 3.2*gm, 3.1*gm, 0), (.33, 3.55*gm, 3.2*gm, -.9), (.62, 2.65*gm, 2.5*gm, -.5), (.88, 1.95*gm, 1.9*gm, -.1), (1, 2.0*gm, 1.9*gm, 0)], WRAP if L['wraps'] else SKIN, fwd, na=14)
            up = Ff[:,1]; f = Ff[:,0]; z = Ff[:,2]; a0 = an-up*B['ankle']
            ball = a0+f*B['foot']*.72; tu = J[k+'toeup']; ft = f*np.cos(tu*D2R)+up*np.sin(tu*D2R) if tu > 0 else f; upt = np.cross(z, ft)
            tip = ball+ft*(B['toe']+1.6)
            ft_ = 1
            cc = [a0-f*B['heel']+up*1.6, a0-f*(B['heel']-.6)+up*1.9, a0+up*2.3, a0+f*3.6+up*2.1, ball+up*1.35, ball+ft*3.4+upt*1.0, tip+upt*.8]
            hh = [.7, 1.8, 2.3, 2.0, 1.35, 1.0, .5]; ww = [.8, 1.7, 1.9, 2.1, 2.35, 2.1, .9]
            nx = [np.cross(z, unit(cc[min(i+1, 6)]-cc[max(i-1, 0)])) for i in range(7)]
            loft(m, cc, [n if np.dot(n, up) > 0 else -n for n in nx], [z]*7, hh, ww, SKIN, na=12, p=2.3)
            sc = [a0-f*(B['heel']+.7)+up*.35, a0+up*.35, ball+up*.35, ball+ft*3.4+upt*.35, tip+ft*.6+upt*.35]
            loft(m, sc, [up, up, up, upt, upt], [z]*5, [.45]*5, [1.6, 2.2, 2.7, 2.4, 1.2], SANDAL, na=8, p=3)
            C.append(dict(p=[ball+up*2.9+z*.2, an-up*.6+f*1.8, an+up*.5-f*.6+z*2.0], w=.55, t=.9, b=1.2)); C.append(dict(p=[ball+up*2.9+z*.2, ball+up*1.0+z*2.4], w=.5, t=.9, b=1.0))
            if False:
                ax = unit(an-kn)
                for q in np.linspace(.46, .95, 5): 
                    c0 = kn+(an-kn)*q; r = np.interp(q, [.46, .62, .95], [3.3, 2.8, 2.05])*gm; C.append(dict(p=[c0-fwd*r*1.0+z*.2, c0+z*r*1.05+ax*.7, c0+fwd*r*1.0+ax*1.6+z*.3], w=.32, t=.42, b=.7))
        # cloth
        for g, x in zip(s.g, X):
            T = grid_tris(g.nr, g.na, g.closed); N = vnormals(x, T)
            if g.closed: c = x.reshape(g.nr, g.na, 3).mean(1).repeat(g.na, 0); q = np.median(np.sign(((x-c)*N).sum(1))); N = N*(q if q else 1)
            else:
                c = J['spine'][1]-np.array([0, 10., 0]); q = np.median(np.sign(((x-c)*N).sum(1))); N = N*(q if q else 1)
            uv = g.UV
            if g.closed:       # one column more, the first again: no seam in the brush marks
                w = lambda a: np.concatenate([a.reshape(g.nr, g.na, -1), a.reshape(g.nr, g.na, -1)[:, :1]], 1); x = w(x); N = w(N).reshape(-1, 3); uv = w(uv); uv[:, -1, 1] = uv[:, -2, 1]*2-uv[:, -3, 1]; x = x.reshape(-1, 3); uv = uv.reshape(-1, 2); T = grid_tris(g.nr, g.na+1, False)
            m.add(x, T, uv, g.part, N)
        s.head(m, C, J, P); s.gear(m, C, J, P)
        # collar: the V of the kimono, left over right
        if not L['bare'] and not L['scarf']:      # (a scarf covers it)
            nk = sp[3]; f, u, z = Fn[:,0], Fn[:,1], Fn[:,2]; b = J['pel']+Fw[:,1]*7.5
            a1 = 6.6*(.35+.65*G)
            for sg, t in ((1, 0), (-1, 1)):
                pts = [nk+u*2.4-f*2.4+z*sg*2.6, nk+u*.6+f*2.2+z*sg*3.0, (nk-u*7)+f*(a1+.8)+z*sg*1.4, (nk-u*13)+f*(a1+1.0)-z*sg*1.4]
                C.append(dict(p=smooth(pts), w=.8, t=L.get('collar', .08), b=3., taper=.8, k='collar'))
        return m.bake(), C

    def head_young(s, m, C, J, P):
        L = s.L; F = J['Fh']; hs = s.B['head']; H = 14.2*hs; o = J['hdb'] - F[:,1]*1.0 + F[:,0]*.5
        f, u, z = F[:,0], F[:,1], F[:,2]
        h = np.linspace(0, 1, 34)
        fr = np.interp(h, [0, .03, .07, .12, .16, .19, .22, .255, .285, .315, .345, .40, .45, .50, .54, .60, .70, .80, .90, .97, 1], [3.4, 4.7, 5.35, 5.2, 5.0, 5.45, 5.15, 5.6, 5.35, 6.0, 6.0, 5.7, 5.25, 5.0, 5.55, 5.7, 5.55, 4.8, 3.2, 1.5, .1])
        bk = np.interp(h, [0, .06, .14, .25, .4, .55, .7, .82, .92, .98, 1], [.2, .6, 2.0, 4.2, 6.2, 7.2, 7.2, 6.0, 3.9, 1.6, .1])
        wd = np.interp(h, [0, .06, .15, .28, .42, .55, .68, .82, .92, .98, 1], [1.4, 2.6, 3.9, 4.8, 5.3, 5.5, 5.5, 4.7, 3.2, 1.4, .1])
        na = 40; th = np.linspace(-np.pi, np.pi, na, endpoint=False); c, sn = np.cos(th), np.sin(th)
        V = np.zeros((len(h), na, 3))
        nose = np.interp(h, [.27, .30, .325, .36, .42, .48], [0, .75, 1.15, .85, .4, 0], left=0, right=0)
        for i, hi in enumerate(h):
            fx = np.where(c > 0, fr[i], bk[i])*c*hs; zz = sn*wd[i]*hs
            fx = fx + nose[i]*np.exp(-(th/.17)**2)*hs
            # eye sockets
            fx = fx - .55*hs*np.exp(-((hi-.475)/.04)**2)*np.exp(-((np.abs(th)-.55)/.22)**2)
            V[i] = o + u*(hi*H) + np.outer(fx, f) + np.outer(zz, z)
        T = grid_tris(len(h), na); uv = np.stack(np.meshgrid(h*H, th*5, indexing='ij'), -1).reshape(-1, 2)
        hh = np.repeat(h, na); tt = np.tile(np.abs(th), len(h))
        # hairline: brow at the front, in front of the ear, nape at the back
        hl = np.interp(tt, [0, .7, 1.05, 1.25, 1.5, 2.2, 3.15], [.80, .76, .62, .44, .46, .24, .16])
        isH = hh > hl; part = np.where(isH[T].sum(1) >= 2, HAIR if L['hair'] != 'bald' else EYE, EYE)
        Vf = V.reshape(-1, 3).copy()
        if L['hair'] != 'bald':
            q = (Vf-o)-np.outer((Vf-o)@u, u); n = np.linalg.norm(q, axis=1, keepdims=True); Vf = Vf + np.where(isH[:,None], q/np.maximum(n, 1e-6)*.75*hs + u*.35*hs, 0)
        N = vnormals(Vf, T); q = np.median(np.sign(((Vf-(o+u*H*.5))*N).sum(1))); m.add(Vf, T, uv, part, N*q)
        at = lambda hi, a, d=0.: o+u*(hi*H)+f*((np.interp(hi, h, fr) if np.cos(a) > 0 else np.interp(hi, h, bk))*np.cos(a)*hs+d)+z*(np.interp(hi, h, wd)*np.sin(a)*hs*(1+d*.1))
        # ear
        for sg in (1, -1):
            e = at(.40, sg*1.62); loft(m, [e-u*1.6*hs, e-u*.8*hs, e+u*.6*hs, e+u*1.5*hs], [f]*4, [z]*4, np.array([.5, .95, 1.15, .6])*hs, np.array([.5, .8, .9, .6])*hs, EYE, na=8)
            C.append(dict(p=[at(.47, sg*1.56, .7*0), at(.44, sg*1.66), at(.37, sg*1.60)], w=.5*hs, t=.72, b=1.6, taper=.8, k='face'))   # the fold of the ear
            # the face is three strokes: brow and lid in one, the mouth, the line of the jaw. Age and effort bend them
            t = P.get('mood', 0.); br = .015*t; old = L['face'] == 'old' or L['hair'] == 'old'
            C.append(dict(p=[at(.545-br, sg*.20), at(.585-.02*old, sg*.52), at(.56-.03*old, sg*.98)], w=.86*hs, t=.95, b=.6, taper=.95, k='face'))
            C.append(dict(p=[at(.475, sg*.36), at(.49, sg*.56), at(.465-.015*old, sg*.84)], w=.8*hs, t=.95, b=.6, taper=.7, k='face'))
            C.append(dict(p=[at(.225, 0, .15), at(.228-.012*t, sg*.32), at(.212, sg*.55)], w=(.5+.35*t)*hs, t=.85, b=.6, taper=.6, k='face'))
            C.append(dict(p=[at(.12, sg*1.0), at(.17, sg*1.28), at(.32, sg*1.46)], w=.42*hs, t=.5, b=.5, taper=.9, k='face'))
            if old: C.append(dict(p=[at(.36, sg*.42), at(.27, sg*.66)], w=.36*hs, t=.5, b=.5, taper=.9, k='face'))
        top = o+u*H
        if L['hair'] in ('knot', 'wild', 'tail', 'old'):
            kb = o+u*H*.93-f*4.2*hs
            if L['hair'] in ('knot', 'old') and not (L['hat'] and P['hat'] < .5): loft(m, [kb-f*.2, kb+u*1.4-f*.9, kb+u*2.6-f*2.2, kb+u*2.9-f*4.0, kb+u*2.3-f*5.4], [u]*5, [z]*5, np.array([1.2, 1.5, 1.7, 1.3, .3])*hs, np.array([1.2, 1.4, 1.6, 1.2, .3])*hs, HAIR if L['hair'] == 'knot' else BEARD, na=9)
            if L['hair'] == 'wild':
                r = np.random.RandomState(5)
                for i in range(26):
                    a = r.uniform(.7, 3.14)*r.choice([-1, 1]); q = r.uniform(.45, .98); q = max(q, .74) if abs(a) < 1.3 else q; b0 = at(q, a, 0); d = unit(b0-(o+u*H*.55))+u*.25-f*.15; C.append(dict(p=[b0, b0+d*2.0*hs, b0+d*r.uniform(3.2, 5.2)*hs-u*1.0], w=1.5*hs, t=.96, b=.4, taper=1., k='hair'))
        s.anch = dict(nape=J['nk']-J['Fn'][:,0]*3.2+J['Fn'][:,1]*1.6, knot=o+u*H*.93-f*5*hs, face=at(.5, 0), mouth=at(.22, 0))
        if L['headband']:
            C.append(dict(p=[at(.68, a, .5) for a in np.linspace(-1.9, 1.9, 14)], w=1.7*hs, t=L.get('bandtone', .02), b=.9, taper=0., k='band'))
        if L['beard']:
            old = L['hair'] == 'old'
            for i in range(int(L['beard']*16)):
                a = -1.2+2.4*i/(L['beard']*16); b0 = at(.13+.05*abs(a), a, .1)
                if old: tip = at(.13, a*.35, .1)-u*(9.5-5.*abs(a))*L['beard']*hs*.8+f*.6; C.append(dict(p=[b0, (b0*.55+tip*.45)+f*.5, tip], w=1.5*hs, t=.04 if i % 5 else .20, b=9., taper=1., k='hair'))   # a long white beard that comes to a point
                else: C.append(dict(p=[b0, b0-u*3.2*hs*L['beard']+f*.7, b0-u*5.5*L['beard']*hs*(1-.4*abs(a))+f*.1], w=1.1*hs, t=L.get('beardtone', .9), b=.5, taper=1., k='hair'))
        hat = L['hat']
        if hat in ('kasa', 'jingasa') and P['hat'] < .5:
            tilt = frame(0, 0, 0); hf = F @ rz(L.get('hattilt', -8)); hu, hx, hz = hf[:,1], hf[:,0], hf[:,2]
            R, Hh = (21.5, 10.4) if hat == 'kasa' else (13.0, 6.6); R *= hs; Hh *= hs
            c0 = o+u*H*.56+f*.6
            tq = np.array([0, .06, .3, .6, .85, 1.0]); rr = np.array([.01, .07, .30, .62, .87, 1.0])*R; yy = np.array([1.06, .97, .68, .33, .09, -.04])*Hh
            Cn = [c0+hu*y for y in yy]; n0 = len(m.T); loft(m, Cn, [hx]*6, [hz]*6, rr, rr, HAT, na=48, cap=False)
            m.N[-1] = m.N[-1]*np.sign((m.N[-1]@hu).sum())
            loft(m, [c0+hu*(y-.55) for y in yy], [hx]*6, [hz]*6, rr*.985, rr*.985, HATIN, na=48, cap=False); m.N[-1] = -m.N[-1]*np.sign((m.N[-1]@hu).sum())
            for a in np.linspace(0, 2*np.pi, 0, endpoint=False):
                C.append(dict(p=[c0+hu*(y+.12)+(hx*np.cos(a)+hz*np.sin(a))*r for y, r in zip(yy[1:], rr[1:])], w=.34, t=.30, b=.25, k='weave', a=a))
            for rq, yq in ():
                C.append(dict(p=[c0+hu*(yq*Hh+.1)+(hx*np.cos(a)+hz*np.sin(a))*R*rq for a in np.linspace(-.3, np.pi+.3, 16)], w=.4, t=.35, b=.3, k='weave'))
            for sg in (1, -1): C.append(dict(p=[at(.62, sg*1.45, .3), at(.3, sg*1.25, .4), at(.03, sg*.4, .3)], w=.4, t=.9, b=.8, k='face'))
            s.anch['hat'] = c0

    def head(s, m, C, J, P):
        if s.L.get('young'): return s.head_young(m, C, J, P)      # children and the boy keep the head they were first given
        L = s.L; F = J['Fh']; hs = s.B['head']; H = 14.2*hs; o = J['hdb'] - F[:,1]*1.0 + F[:,0]*.5
        f, u, z = F[:,0], F[:,1], F[:,2]
        h = np.linspace(0, 1, 34)
        fr = np.interp(h, [0, .03, .07, .12, .16, .19, .22, .255, .285, .315, .345, .40, .45, .50, .54, .60, .70, .80, .90, .97, 1], [3.0, 4.5, 5.2, 5.05, 4.95, 5.32, 5.12, 5.45, 5.3, 5.6, 5.65, 5.5, 5.25, 5.15, 5.5, 5.7, 5.6, 4.9, 3.3, 1.5, .1])
        bk = np.interp(h, [0, .06, .14, .25, .4, .55, .7, .82, .92, .98, 1], [.2, .6, 2.0, 4.2, 6.2, 7.2, 7.2, 6.0, 3.9, 1.6, .1])
        wd = np.interp(h, [0, .06, .15, .28, .42, .55, .68, .82, .92, .98, 1], [1.0, 2.0, 3.25, 4.4, 5.15, 5.45, 5.5, 4.75, 3.25, 1.4, .1])
        na = 40; th = np.linspace(-np.pi, np.pi, na, endpoint=False); c, sn = np.cos(th), np.sin(th)
        V = np.zeros((len(h), na, 3))
        nose = np.interp(h, [.27, .30, .325, .36, .42, .48], [0, .42, .95, .62, .26, 0], left=0, right=0)
        for i, hi in enumerate(h):
            fx = np.where(c > 0, fr[i], bk[i])*c*hs; zz = sn*wd[i]*hs
            fx = fx + nose[i]*np.exp(-(th/.15)**2)*hs
            # eye sockets
            fx = fx - .55*hs*np.exp(-((hi-.475)/.04)**2)*np.exp(-((np.abs(th)-.55)/.22)**2)
            V[i] = o + u*(hi*H) + np.outer(fx, f) + np.outer(zz, z)
        T = grid_tris(len(h), na); uv = np.stack(np.meshgrid(h*H, th*5, indexing='ij'), -1).reshape(-1, 2)
        hh = np.repeat(h, na); tt = np.tile(np.abs(th), len(h))
        # hairline: brow at the front, in front of the ear, nape at the back
        hl = np.interp(tt, [0, .7, 1.05, 1.25, 1.5, 2.2, 3.15], [.80, .76, .62, .44, .46, .24, .16])
        isH = hh > hl; part = np.where(isH[T].sum(1) >= 2, HAIR if L['hair'] != 'bald' else EYE, EYE)
        Vf = V.reshape(-1, 3).copy()
        if L['hair'] != 'bald':
            q = (Vf-o)-np.outer((Vf-o)@u, u); n = np.linalg.norm(q, axis=1, keepdims=True); Vf = Vf + np.where(isH[:,None], q/np.maximum(n, 1e-6)*.75*hs + u*.35*hs, 0)
        N = vnormals(Vf, T); q = np.median(np.sign(((Vf-(o+u*H*.5))*N).sum(1))); m.add(Vf, T, uv, part, N*q)
        at = lambda hi, a, d=0.: o+u*(hi*H)+f*((np.interp(hi, h, fr) if np.cos(a) > 0 else np.interp(hi, h, bk))*np.cos(a)*hs+d)+z*(np.interp(hi, h, wd)*np.sin(a)*hs*(1+d*.1))
        # ear
        for sg in (1, -1):
            e = at(.40, sg*1.62); loft(m, [e-u*1.6*hs, e-u*.8*hs, e+u*.6*hs, e+u*1.5*hs], [f]*4, [z]*4, np.array([.5, .95, 1.15, .6])*hs, np.array([.5, .8, .9, .6])*hs, EYE, na=8)
            C.append(dict(p=[at(.47, sg*1.56, .7*0), at(.44, sg*1.66), at(.37, sg*1.60)], w=.5*hs, t=.72, b=1.6, taper=.8, k='face'))   # the fold of the ear
            # the face is three strokes: brow and lid in one, the mouth, the line of the jaw. Age and effort bend them
            t = P.get('mood', 0.); br = .015*t; old = L['face'] == 'old' or L['hair'] == 'old'
            # brow; upper lid, the strongest line, with its flick; the iris that hangs from it; a hint of the lower lid
            C.append(dict(p=[at(.565-br, sg*.20), at(.605-.02*old, sg*.55), at(.575-.03*old, sg*1.02)], w=(.62+.2*L.get('brow', 0))*hs, t=.95, b=.6, taper=.85, k='face'))
            C.append(dict(p=[at(.470, sg*.25), at(.512-.012*old, sg*.42), at(.512-.016*old, sg*.66), at(.470-.012*old, sg*.98)], w=.60*hs, t=.98, b=.7, taper=.6, k='face'))
            C.append(dict(p=[at(.500-.012*old, sg*.53, .05), at(.436, sg*.54, .05)], w=.78*hs, t=.93, b=.7, taper=.25, k='face'))
            C.append(dict(p=[at(.420, sg*.50), at(.426, sg*.72), at(.446, sg*.88)], w=.26*hs, t=.62, b=.6, taper=.8, k='face'))
            # the mouth: one line, a little deeper at the corner, and the shade under the lip
            C.append(dict(p=[at(.224, 0, .1), at(.225, sg*.22), at(.214-.014*max(0., t), sg*.45)], w=(.36+.40*t)*hs, t=.92, b=.6, taper=.5, k='face'))
            C.append(dict(p=[at(.172, 0, .1), at(.174, sg*.26)], w=.34*hs, t=.42, b=.6, taper=.8, k='face'))
            C.append(dict(p=[at(.292, sg*.10, .1), at(.300, sg*.24, .05)], w=.30*hs, t=.72, b=.7, taper=.6, k='face'))
            C.append(dict(p=[at(.10, sg*.95), at(.17, sg*1.28), at(.32, sg*1.46)], w=.36*hs, t=.6, b=.5, taper=.9, k='face'))
            if old: C.append(dict(p=[at(.36, sg*.42), at(.27, sg*.66)], w=.36*hs, t=.5, b=.5, taper=.9, k='face'))
        top = o+u*H
        if L['hair'] in ('knot', 'wild', 'tail', 'old'):
            kb = o+u*H*.93-f*4.2*hs
            if L['hair'] in ('knot', 'old') and not (L['hat'] and P['hat'] < .5): loft(m, [kb-f*.2, kb+u*1.1-f*1.0, kb+u*1.7-f*2.3, kb+u*1.3-f*3.9, kb+u*.1-f*5.3], [u]*5, [z]*5, np.array([1.2, 1.5, 1.7, 1.3, .3])*hs, np.array([1.2, 1.4, 1.6, 1.2, .3])*hs, HAIR if L['hair'] == 'knot' else BEARD, na=9)
            if L['hair'] == 'wild':
                r = np.random.RandomState(5)
                for q in (.62, .74, .85, .94):
                    for a in np.linspace(-2.9, 2.9, 11 if q < .9 else 7):
                        if abs(a) < 1.25 and q < .8: continue
                        a = a+r.uniform(-.14, .14); b0 = at(q, a, -.3); out = unit(b0-(o+u*H*.5)); ln = r.uniform(4.2, 6.4)*hs*(.75+.25*min(abs(a), 2.)); d1 = unit(out*.8+u*.55-f*.35); d2 = unit(out*.45-f*1.0+u*.05)
                        C.append(dict(p=[b0-out*.8*hs, b0+d1*ln*.42, b0+d1*ln*.42+d2*ln*.62], w=2.3*hs, t=.97, b=.6, root=1, k='hair'))
                for a, ln in ((-.75, 3.), (-.3, 3.6), (.2, 3.2), (.62, 3.9), (1.0, 4.6)): b0 = at(.84, a, .3); C.append(dict(p=[b0, at(.73, a*1.08, 1.0), at(.82-ln*.066, a*1.22, .7)], w=1.25*hs, t=.97, b=1.2, root=1, k='hair'))
        if L['hair'] in ('long', 'knot', 'tail') and not (L['hat'] and P['hat'] < .5):      # a lock or two that has come loose, in front of the ear
            w = 1.35 if L['hair'] == 'long' else .85
            for sg in (1, -1): C.append(dict(p=[at(.80, sg*.55, .3), at(.60, sg*1.12, .6), at(.34, sg*1.22, .5), at(.08 if L['hair'] == 'long' else .22, sg*1.12, .8)], w=w*hs, t=.97, b=1., root=1, k='hair')); C.append(dict(p=[at(.83, sg*.10, .3), at(.70, sg*.42, .8), at(.57, sg*.86, .7)], w=.8*w*hs, t=.97, b=1., root=1, k='hair'))
        s.anch = dict(nape=J['nk']-J['Fn'][:,0]*3.2+J['Fn'][:,1]*1.6, knot=o+u*H*.93-f*5*hs, face=at(.5, 0), mouth=at(.22, 0))
        if L['headband']:
            C.append(dict(p=[at(.68, a, .5) for a in np.linspace(-1.9, 1.9, 14)], w=1.7*hs, t=L.get('bandtone', .02), b=.9, taper=0., k='band'))
        if L['beard']:
            old = L['hair'] == 'old'
            for i in range(int(L['beard']*16)):
                a = -1.2+2.4*i/(L['beard']*16); b0 = at(.13+.05*abs(a), a, .1)
                if old: tip = at(.13, a*.35, .1)-u*(9.5-5.*abs(a))*L['beard']*hs*.8+f*.6; C.append(dict(p=[b0, (b0*.55+tip*.45)+f*.5, tip], w=1.5*hs, t=.04 if i % 5 else .20, b=9., taper=1., k='hair'))   # a long white beard that comes to a point
                else: C.append(dict(p=[b0, b0-u*3.2*hs*L['beard']+f*.7, b0-u*5.5*L['beard']*hs*(1-.4*abs(a))+f*.1], w=1.1*hs, t=L.get('beardtone', .9), b=.5, taper=1., k='hair'))
        hat = L['hat']
        if hat in ('kasa', 'jingasa') and P['hat'] < .5:
            tilt = frame(0, 0, 0); hf = F @ rz(L.get('hattilt', -8)); hu, hx, hz = hf[:,1], hf[:,0], hf[:,2]
            R, Hh = (21.5, 10.4) if hat == 'kasa' else (13.0, 6.6); R *= hs; Hh *= hs
            c0 = o+u*H*.56+f*.6
            tq = np.array([0, .06, .3, .6, .85, 1.0]); rr = np.array([.01, .07, .30, .62, .87, 1.0])*R; yy = np.array([1.06, .97, .68, .33, .09, -.04])*Hh
            Cn = [c0+hu*y for y in yy]; n0 = len(m.T); loft(m, Cn, [hx]*6, [hz]*6, rr, rr, HAT, na=48, cap=False)
            m.N[-1] = m.N[-1]*np.sign((m.N[-1]@hu).sum())
            loft(m, [c0+hu*(y-.55) for y in yy], [hx]*6, [hz]*6, rr*.985, rr*.985, HATIN, na=48, cap=False); m.N[-1] = -m.N[-1]*np.sign((m.N[-1]@hu).sum())
            for a in np.linspace(0, 2*np.pi, 0, endpoint=False):
                C.append(dict(p=[c0+hu*(y+.12)+(hx*np.cos(a)+hz*np.sin(a))*r for y, r in zip(yy[1:], rr[1:])], w=.34, t=.30, b=.25, k='weave', a=a))
            for rq, yq in ():
                C.append(dict(p=[c0+hu*(yq*Hh+.1)+(hx*np.cos(a)+hz*np.sin(a))*R*rq for a in np.linspace(-.3, np.pi+.3, 16)], w=.4, t=.35, b=.3, k='weave'))
            for sg in (1, -1): C.append(dict(p=[at(.62, sg*1.45, .3), at(.3, sg*1.25, .4), at(.03, sg*.4, .3)], w=.4, t=.9, b=.8, k='face'))
            s.anch['hat'] = c0

    def gear(s, m, C, J, P):
        L = s.L; sd = J['sd']; g0 = J['rwr']+unit(J['rwr']-J['rel'])*1.9
        edge = unit(np.array([sd[1], -sd[0], 0.])+1e-9); side = np.cross(sd, edge)
        s.anch['hilt'] = g0
        w = L['weapon']; s.anch['tip'] = g0+sd*50
        if w == 'katana' and P['drawn'] > .5:
            n = 14; t = np.linspace(0, 1, n); LN = L.get('blade', 45.); cv = L.get('curve', 2.4)
            base = g0+sd*3.6
            cen = [base+sd*LN*q+edge*(-cv*4*q*(1-q)*.0 + cv*(1-(2*q-1)**2)*.5 - cv*q*q*.9) for q in t]
            wd = np.interp(t, [0, .5, .9, 1], [.46, .42, .30, .04])*L.get('bladew', 1.); th = np.interp(t, [0, .9, 1], [.30, .24, .04])   # a hairline
            loft(m, cen, [edge]*n, [side]*n, wd, th, BLADE, na=8)
            loft(m, [g0-sd*(P['grip']+3.6), g0-sd*(P['grip']+3.0), g0+sd*2.6], [edge]*3, [side]*3, [.9, 1.05, 1.05], [.8, .9, .9], HILT, na=8)
            loft(m, [g0+sd*2.7, g0+sd*3.2], [edge]*2, [side]*2, [2.5, 2.5], [2.3, 2.3], HILT, na=12)
            s.anch['tip'] = cen[-1]; s.anch['guard'] = base
        elif w == 'spear':
            LN = L.get('blade', 78.); bk = L.get('butt', 42.)
            loft(m, [g0-sd*bk, g0, g0+sd*(LN-12)], [edge]*3, [side]*3, [.75, .85, .75], [.75, .85, .75], WOOD, na=8)
            n = 6; t = np.linspace(0, 1, n); loft(m, [g0+sd*(LN-12+12*q) for q in t], [edge]*n, [side]*n, [.7, 1.5, 1.35, 1.1, .7, .04], [.35]*5+[.04], BLADE, na=8)
            loft(m, [g0+sd*(LN-14.5), g0+sd*(LN-12)], [edge]*2, [side]*2, [1.25, 1.25], [1.25, 1.25], SASH, na=8)
            s.anch['tip'] = g0+sd*LN; s.anch['guard'] = g0+sd*(LN-12)
        elif w == 'club':
            LN = L.get('blade', 48.); t = np.linspace(0, 1, 8)
            loft(m, [g0-sd*10, g0+sd*4], [edge]*2, [side]*2, [1.2, 1.2], [1.2, 1.2], HILT, na=8)
            loft(m, [g0+sd*(4+(LN-4)*q) for q in t], [edge]*8, [side]*8, np.interp(t, [0, .2, .9, 1], [1.3, 2.2, 3.6, 2.6]), np.interp(t, [0, .2, .9, 1], [1.3, 2.2, 3.6, 2.6]), HILT, na=10, p=2.6)
            for q in np.linspace(.3, .9, 5):
                for a in (0, 1.57, 3.14, 4.71):
                    c = g0+sd*(4+(LN-4)*q); d = edge*np.cos(a)+side*np.sin(a); r = np.interp(q, [0, .2, .9, 1], [1.3, 2.2, 3.6, 2.6]); C.append(dict(p=[c+d*r*.9, c+d*(r+1.1)], w=1.0, t=.98, b=1., taper=1.))
            s.anch['tip'] = g0+sd*LN; s.anch['guard'] = g0+sd*4
        elif w == 'fans':
            # iron war fans, one in each hand: dark ribs, pale paper, a red edge
            ld = unit(J['lwr']-J['lel']); lg = J['lwr']+ld*1.9; R_ = L.get('blade', 19.); zz = np.array([0, 0, 1.])
            for c0, d0, tw in ((g0, sd, .22), (lg, unit(ld*np.array([1., 1., .25])), -.22)):
                e0 = unit(np.cross(zz, d0)); nn = unit(np.cross(d0, e0)); sp_ = 1.12; aa = np.linspace(-sp_, sp_, 15)
                for r0, r1, part in ((2.5, R_*.72, PROP), (R_*.72, R_, SCARF)):
                    rr_ = np.linspace(r0, r1, 4)
                    V = np.array([[c0+(d0*np.cos(a)+e0*np.sin(a))*r+nn*(.5*(j % 2)+tw*r*.12) for j, a in enumerate(aa)] for r in rr_])
                    uv = np.stack(np.meshgrid(rr_, aa*8, indexing='ij'), -1).reshape(-1, 2); T_ = grid_tris(4, 15, False)
                    for sg in (1, -1): m.add(V.reshape(-1, 3)+nn*.12*sg, T_ if sg > 0 else T_[:, ::-1], uv, part, np.tile(nn*sg, (60, 1)))
                for a in aa[::2]: C.append(dict(p=[c0+(d0*np.cos(a)+e0*np.sin(a))*r+nn*.7 for r in (1.5, R_*.5, R_*.98)], w=.55, t=.95, b=.8, straight=1))
            s.anch['tip'] = g0+sd*R_; s.anch['guard'] = g0+sd*3
        elif w == 'bow':
            h0 = J['lwr']+unit(J['lwr']-J['lel'])*2; up = unit(np.array([-sd[1], sd[0], 0.])); pull = P.get('draw', 0.)
            q = np.linspace(-1, 1, 15); LN = 33.
            limbp = [h0+up*(LN*k*(1-.10*pull))+up*4-sd*((abs(k)**2.0)*(7+9*pull)-2.0*(abs(k)>.85)*(abs(k)-.85)*10) for k in q]
            for a, b_ in zip(limbp[:-1], limbp[1:]): pass
            loft(m, limbp, [sd]*15, [np.array([0, 0, 1.])]*15, np.interp(np.abs(q), [0, .8, 1], [1.1, .8, .35]), np.interp(np.abs(q), [0, .8, 1], [.9, .7, .3]), HILT, na=8)
            sp_ = J['rwr'] if pull > .03 else (limbp[0]+limbp[-1])/2
            C.append(dict(p=[limbp[0], sp_, limbp[-1]], w=.28, t=.8, b=.6, straight=1))
            if P.get('arrow', 0) > .5: C.append(dict(p=[J['rwr'], h0+sd*8], w=.5, t=.95, b=.8, straight=1)); C.append(dict(p=[h0+sd*8, h0+sd*11], w=1.3, t=.98, b=.8, taper=1.))
            s.anch['tip'] = h0+sd*10; s.anch['guard'] = h0
        if L['saya'] and w == 'katana':
            k0, d = J['koi'], J['sayad']; ln = 46.; n = 7; t = np.linspace(0, 1, n); up = unit(np.array([-d[1], d[0], 0.])); up = up if up[1] > 0 else -up; z = np.cross(d, up)
            loft(m, [k0-d*3.5+d*ln*q-up*(1.8*(1-(2*q-1)**2)) for q in t], [up]*n, [z]*n, [1.35]*(n-1)+[1.0], [1.0]*(n-1)+[.7], SAYA, na=8)
            C.append(dict(p=[k0+d*5+z*1.2, k0+d*6.5-up*3, k0+d*3-up*4.5], w=.6, t=.9, b=.8))
            if P['drawn'] <= .5:
                h = k0-d*3.5; loft(m, [h-d*0, h-d*14.5], [up]*2, [z]*2, [1.05, .95], [.9, .8], HILT, na=8); loft(m, [h-d*.2, h-d*.7], [up]*2, [z]*2, [2.4, 2.4], [2.2, 2.2], HILT, na=12)
                s.anch['tip'] = h-d*14.5; s.anch['guard'] = h
        if P.get('gourd', 0) > .5:
            h = J['lwr']+unit(J['lwr']-J['lel'])*3; u = unit(np.array([-.8, .6, 0.])); X_ = np.array([.6, .8, 0.]); z = np.array([0, 0, 1.]); q = np.array([-4.5, -3.6, -1.8, 0, 1.4, 2.6, 4.2, 5.4]); r = np.array([.3, 2.2, 3.1, 2.6, 1.5, 1.9, .9, .6]); loft(m, [h+u*v for v in q], [X_]*8, [z]*8, r, r, PROP, na=12)
        a = L['armor']
        if a:
            sp = J['spine']; Fc, Fn = J['Fc'], J['Fn']; G = L['girth']
            cs = [J['pel']+J['Fw'][:,1]*7.5, sp[1]+Fc[:,1]*4, sp[2]-Fc[:,1]*1+Fc[:,0]*.5, sp[2]+Fn[:,1]*4.5+Fn[:,0]*.4]; fr = [J['Fw'], Fc, Fc, Fn]
            loft(m, cs, [q[:,0] for q in fr], [q[:,2] for q in fr], np.array([7.6, 8.0, 8.2, 6.8])*G, np.array([8.6, 9.0, 9.5, 8.2])*G, ARMOR, na=22, p=2.6)
            for q in (.25, .5, .75):
                c = cs[0]+(cs[2]-cs[0])*q; F = Fc; A_, B_ = 8.05*G, 9.15*G
                C.append(dict(p=[c+F[:,0]*np.cos(t)*A_+F[:,2]*np.sin(t)*B_ for t in np.linspace(-1.2, 2.9, 14)], w=.42, t=.24, b=.6, taper=.9, k='collar'))
            if a == 'heavy':
                for sg, k in ((1, 'r'), (-1, 'l')):
                    sh, el = J[k+'sh'], J[k+'el']; d = unit(el-sh); o_ = unit(Fn[:,2]*sg*.8+Fn[:,1]*.5); f = Fn[:,0]
                    V = np.array([[sh+o_*(3.6+.6*i)+Fn[:,1]*(3.4-2.0*i)+f*q*(4.6+.3*i)+d*(1.8*i) - o_*abs(q)**2*1.6 for q in np.linspace(-1, 1, 7)] for i in range(6)]).reshape(-1, 3)
                    m.add(V, grid_tris(6, 7, False), np.stack(np.meshgrid(np.arange(6)*2., np.arange(7)*1.5, indexing='ij'), -1).reshape(-1, 2), ARMOR, np.tile(o_, (42, 1)))
                    for i in range(1, 6): C.append(dict(p=[V.reshape(6, 7, 3)[i, j]+o_*.2 for j in range(7)], w=.38, t=.24, b=.6, taper=.9, k='collar'))

def loft_sph(m, c, r, part):
    t = np.linspace(-.98, .98, 7); X, Y, Z = np.eye(3)
    loft(m, [c+Y*r*q for q in t], [X]*7, [Z]*7, r*np.sqrt(1-t*t), r*np.sqrt(1-t*t), part, na=12)
def smooth(P, n=14):
    P = np.array(P); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, d[-1], n)
    if len(P) <= 4 and np.all(np.diff(d) > 0):      # through three or four points the spline is one polynomial: written out, it costs nothing
        w = np.ones((n, len(P)))
        for i in range(len(P)):
            for j in range(len(P)):
                if i != j: w[:, i] *= (t-d[j])/(d[i]-d[j])
        return list(w@P)
    from scipy.interpolate import CubicSpline
    return list(CubicSpline(d, P)(t))
