"""Position-based cloth. Garments are grids of particles pinned to the body, pushed out by capsules, pulled by air."""
import numpy as np, numba as nb
from rig import unit

@nb.njit(cache=True, fastmath=True)
def pbd(X, PX, W, E, L0, KS, pinI, pinA, pinB, pinK, caA, caB, daA, daB, caR, g, wind, drag, h, sub, iters, damp, na, gA, gB, gR):
    n = X.shape[0]
    for ss in range(sub):
        a = (ss+1.0)/sub
        for i in range(n):
            if W[i] == 0: continue
            for k in range(3):
                v = (X[i,k]-PX[i,k])/h*damp
                v += ((wind[k]-v)*drag)*h
                if k == 1: v -= g*h
                PX[i,k] = X[i,k]; X[i,k] += v*h
        for it in range(iters):
            for e in range(E.shape[0]):
                i, j = E[e,0], E[e,1]; wi, wj = W[i], W[j]; w = wi+wj
                if w == 0: continue
                dx = X[j,0]-X[i,0]; dy = X[j,1]-X[i,1]; dz = X[j,2]-X[i,2]
                d = np.sqrt(dx*dx+dy*dy+dz*dz)+1e-9
                c = (d-L0[e])/d*KS[e]/w
                X[i,0] += dx*c*wi; X[i,1] += dy*c*wi; X[i,2] += dz*c*wi
                X[j,0] -= dx*c*wj; X[j,1] -= dy*c*wj; X[j,2] -= dz*c*wj
            # a trouser leg goes where the leg goes: no ring may leave its limb behind
            for r in range(gR.shape[0]):
                if gR[r] <= 0: continue
                cx = 0.; cy = 0.; cz = 0.
                for c in range(na): cx += X[r*na+c,0]; cy += X[r*na+c,1]; cz += X[r*na+c,2]
                dx = gA[r,0]*(1-a)+gB[r,0]*a-cx/na; dy = gA[r,1]*(1-a)+gB[r,1]*a-cy/na; dz = gA[r,2]*(1-a)+gB[r,2]*a-cz/na
                d = np.sqrt(dx*dx+dy*dy+dz*dz)
                if d > gR[r]:
                    f = (d-gR[r])/d
                    for c in range(na): X[r*na+c,0] += dx*f; X[r*na+c,1] += dy*f; X[r*na+c,2] += dz*f
            for q in range(pinI.shape[0]):
                i = pinI[q]
                for k in range(3):
                    t = pinA[q,k]*(1-a)+pinB[q,k]*a
                    X[i,k] += (t-X[i,k])*pinK[q]
            for c in range(caR.shape[0]):
                ax = caA[c,0]*(1-a)+daA[c,0]*a; ay = caA[c,1]*(1-a)+daA[c,1]*a; az = caA[c,2]*(1-a)+daA[c,2]*a
                bx = caB[c,0]*(1-a)+daB[c,0]*a; by = caB[c,1]*(1-a)+daB[c,1]*a; bz = caB[c,2]*(1-a)+daB[c,2]*a
                ux, uy, uz = bx-ax, by-ay, bz-az; L2 = ux*ux+uy*uy+uz*uz+1e-9; r = caR[c]
                for i in range(n):
                    if W[i] == 0: continue
                    px, py, pz = X[i,0]-ax, X[i,1]-ay, X[i,2]-az
                    t = (px*ux+py*uy+pz*uz)/L2; t = 0.0 if t < 0 else (1.0 if t > 1 else t)
                    qx, qy, qz = px-ux*t, py-uy*t, pz-uz*t; d2 = qx*qx+qy*qy+qz*qz
                    if d2 < r*r and d2 > 1e-9:
                        d = np.sqrt(d2); f = (r-d)/d; X[i,0] += qx*f; X[i,1] += qy*f; X[i,2] += qz*f
            for i in range(n):
                if W[i] > 0 and X[i,1] < .5:
                    X[i,1] = .5; X[i,0] += (PX[i,0]-X[i,0])*.3; X[i,2] += (PX[i,2]-X[i,2])*.3

class Grid:
    """nr rows (down the cloth) x na columns. closed = a tube."""
    def __init__(s, rest, closed, part, stiff=(1., 1., .25, .12)):
        nr, na = rest.shape[:2]; s.nr, s.na, s.closed, s.part = nr, na, closed, part
        R = rest.reshape(-1, 3); E, L, K = [], [], []
        def add(i, j, k, m=1.): E.append((i, j)); L.append(np.linalg.norm(R[i]-R[j])*m); K.append(k)
        I = lambda r, c: r*na + (c % na)
        for r in range(nr):
            for c in range(na):
                last = (c == na-1 and not closed)
                if r+1 < nr: add(I(r,c), I(r+1,c), stiff[0])
                if not last: add(I(r,c), I(r,c+1), stiff[1])
                if r+1 < nr and not last: add(I(r,c), I(r+1,c+1), stiff[2]); add(I(r,c+1), I(r+1,c), stiff[2])
                if r+2 < nr: add(I(r,c), I(r+2,c), stiff[3])
                if (closed or c+2 < na): add(I(r,c), I(r,c+2), stiff[3])
        s.E = np.array(E, np.int64); s.L = np.array(L); s.K = np.array(K, float)
        s.W = np.ones(nr*na); s.X = None; s.PX = None; s.rest = rest
        L0 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rest[:,0], axis=0), axis=1))])
        cc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([rest[nr//2], rest[nr//2][:1]]), axis=0), axis=1))])[:na]
        s.UV = np.stack([np.broadcast_to(L0[:,None], (nr, na)), np.broadcast_to(cc[None], (nr, na))], -1).reshape(-1, 2)
    def start(s, X): s.X = X.reshape(-1, 3).copy(); s.PX = s.X.copy()
    def step(s, pins0, pins1, caps0, caps1, dt, wind, sub=6, iters=7, g=576., drag=2.6, damp=.985, guide0=None, guide1=None):
        pi, pa, pk = pins0; _, pb, _ = pins1
        s.W[:] = 1.; s.W[pi[pk >= 1]] = 0.
        h = dt/sub
        pbd(s.X, s.PX, s.W, s.E, s.L, s.K, pi, pa, pb, pk, caps0[0], caps0[1], caps1[0], caps1[1], caps0[2], g, wind, drag, h, sub, iters, damp, s.na, *((guide0[0], guide1[0], guide0[1]) if guide0 is not None else (np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0))))

def ring(c, ax, az, a, b, na, p=2.0, th0=0., th1=2*np.pi, closed=True):
    th = np.linspace(th0, th1, na, endpoint=not closed); co, si = np.cos(th), np.sin(th)
    if p != 2.0: q = (np.abs(co)**p+np.abs(si)**p)**(-1/p); co, si = co*q, si*q
    return c + np.outer(co*a, ax) + np.outer(si*b, az)
