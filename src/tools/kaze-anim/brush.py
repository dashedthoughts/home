"""A real brush: a tuft of bristles, each with its own load of ink. Bristles run dry at different moments, split, and skip."""
import numpy as np, numba as nb
from raster import vn
@nb.njit(cache=True, fastmath=True)
def stroke(A, zb, P, W, Z, load, dry0, dry1, bias, s, seed, dens=1.6, rough=1.0):
    """A: coverage buffer (max-blended). P: path px. W: half width px per point. load: strength. dry0/dry1: dryness at start and end (0 wet, 1 bone dry)."""
    H, WW = A.shape; n = P.shape[0]
    L = np.zeros(n)
    for i in range(1, n): L[i] = L[i-1]+np.hypot(P[i,0]-P[i-1,0], P[i,1]-P[i-1,1])
    T = L[-1]
    if T < 1: return
    wm = W.max(); nbz = max(3, int(wm*2*dens/1.1)); st = .55; ns = int(T/st)+1
    k = 0
    for q in range(ns+1):
        d = min(q*st, T)
        while k < n-2 and L[k+1] < d: k += 1
        f = (d-L[k])/max(1e-6, L[k+1]-L[k]); f = min(1., max(0., f))
        x = P[k,0]+(P[k+1,0]-P[k,0])*f; y = P[k,1]+(P[k+1,1]-P[k,1])*f; z = Z[k]+(Z[k+1]-Z[k])*f; w = W[k]+(W[k+1]-W[k])*f
        # smoothed normal
        a = max(0, k-1); b = min(n-1, k+2); tx = P[b,0]-P[a,0]; ty = P[b,1]-P[a,1]; tl = np.hypot(tx, ty)+1e-6; nx, ny = -ty/tl, tx/tl
        u = d/T; dr = dry0+(dry1-dry0)*u
        for j in range(nbz):
            v = (j+.5)/nbz*2-1
            ink = vn(j*.9/s, d/s*.035, seed)*.62+vn(j*2.6/s, d/s*.07, seed+7)*.38       # this bristle, here
            ink -= .10*abs(v)*rough                                                 # the edge hairs give out first
            if ink < dr*.92-.02: continue
            off = v*w*(1+.10*rough*(vn(d/s*.25, 3.3, seed+9)-.5)) + (vn(d/s*.4, j*2.1, seed+3)-.5)*.5*s*.35
            px = x+nx*off; py = y+ny*off; r = .85
            for yy in range(max(0, int(py-r)), min(H, int(py+r+1.5))):
                for xx in range(max(0, int(px-r)), min(WW, int(px+r+1.5))):
                    if zb[yy, xx] > z+bias: continue
                    c = min(1., max(0., r-np.hypot(xx+.5-px, yy+.5-py)+.55))*load
                    if c > A[yy, xx]: A[yy, xx] = c
@nb.njit(cache=True)
def blob(A, x, y, r, sx, sy, seed):
    """a drop of ink, drawn out along its flight"""
    H, W = A.shape; l = np.hypot(sx, sy)+1e-6; ux, uy = sx/l, sy/l; ln = min(l, r*5)
    R = int(r+ln+2)
    for yy in range(max(0, int(y-R)), min(H, int(y+R+1))):
        for xx in range(max(0, int(x-R)), min(W, int(x+R+1))):
            dx, dy = xx+.5-x, yy+.5-y; a = dx*ux+dy*uy; b = -dx*uy+dy*ux
            if a < 0: a2 = a/(1+ln/r); rr = r*(1+a2/r*.55)
            else: a2 = a; rr = r
            if rr <= 0: continue
            d = np.hypot(a2, b*(r/max(rr, .2))); w = r*(.86+.3*vn(xx*.35, yy*.35, seed))
            c = min(1., max(0., w-d+.5))
            if c > A[yy, xx]: A[yy, xx] = c
