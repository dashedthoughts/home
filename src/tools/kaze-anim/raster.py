"""Orthographic software rasteriser: triangles -> depth, part id, normal, uv buffers. Numba, no GPU."""
import numpy as np, numba as nb
@nb.njit(cache=True)
def _h(x, y, s):
    n = (x*374761393 + y*668265263 + s*982451653) & 0xffffffff
    n = ((n ^ (n >> 13))*1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff)/65535.0
@nb.njit(cache=True)
def vn(x, y, s):
    xi, yi = int(np.floor(x)), int(np.floor(y)); fx, fy = x-xi, y-yi
    fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy)
    a = _h(xi, yi, s)*(1-fx)+_h(xi+1, yi, s)*fx; b = _h(xi, yi+1, s)*(1-fx)+_h(xi+1, yi+1, s)*fx
    return a*(1-fy)+b*fy
@nb.njit(cache=True, fastmath=True)
def raster(V, N, UV, T, PT, W, H, s, ox, oy, hem, fray, seed):
    zb = np.full((H, W), -1e9, np.float32); pid = np.zeros((H, W), np.int16)
    nb_ = np.zeros((H, W, 3), np.float32); uvb = np.zeros((H, W, 2), np.float32)
    for t in range(T.shape[0]):
        a, b, c = T[t,0], T[t,1], T[t,2]
        x0, y0 = ox+V[a,0]*s, oy-V[a,1]*s; x1, y1 = ox+V[b,0]*s, oy-V[b,1]*s; x2, y2 = ox+V[c,0]*s, oy-V[c,1]*s
        ar = (x1-x0)*(y2-y0) - (x2-x0)*(y1-y0)
        if abs(ar) < 1e-6: continue
        lx = max(int(np.floor(min(x0, x1, x2))), 0); hx = min(int(np.ceil(max(x0, x1, x2))), W-1)
        ly = max(int(np.floor(min(y0, y1, y2))), 0); hy = min(int(np.ceil(max(y0, y1, y2))), H-1)
        if hx < lx or hy < ly: continue
        ia = 1.0/ar
        for y in range(ly, hy+1):
            for x in range(lx, hx+1):
                px, py = x+.5, y+.5
                w1 = ((px-x0)*(y2-y0) - (x2-x0)*(py-y0))*ia
                w2 = ((x1-x0)*(py-y0) - (px-x0)*(y1-y0))*ia
                w0 = 1-w1-w2
                if w0 < -1e-4 or w1 < -1e-4 or w2 < -1e-4: continue
                z = w0*V[a,2] + w1*V[b,2] + w2*V[c,2]
                if z > zb[y, x]:
                    p = PT[t]
                    if hem[p] > 0:                       # the brush runs dry before the hem: bristle gaps, so what is behind shows
                        u = w0*UV[a,0]+w1*UV[b,0]+w2*UV[c,0]; q = (u/hem[p]-(1-fray[p]))/fray[p]
                        if q > 0:
                            v = w0*UV[a,1]+w1*UV[b,1]+w2*UV[c,1]
                            if vn(u*.03+p*5, v*.30, 51+seed)*.42 + vn(u*.045, v*1.3+p*9, 52+seed)*.36 + vn(u*.09, v*3.1+p*9, 53+seed)*.22 < .16+.44*q*q: continue
                    zb[y, x] = z; pid[y, x] = PT[t]
                    for k in range(3): nb_[y, x, k] = w0*N[a,k] + w1*N[b,k] + w2*N[c,k]
                    for k in range(2): uvb[y, x, k] = w0*UV[a,k] + w1*UV[b,k] + w2*UV[c,k]
    return zb, pid, nb_, uvb

@nb.njit(cache=True)
def vnormals(V, T):
    N = np.zeros_like(V)
    for t in range(T.shape[0]):
        a, b, c = T[t]
        n = np.cross(V[b]-V[a], V[c]-V[a]); N[a] += n; N[b] += n; N[c] += n
    for i in range(N.shape[0]):
        l = np.sqrt((N[i]**2).sum())
        if l > 1e-9: N[i] /= l
    return N

class Mesh:
    def __init__(s): s.V, s.N, s.UV, s.T, s.P, s.n = [], [], [], [], [], 0
    def add(s, V, T, UV, part, N=None, flip=False):
        V = np.asarray(V, np.float64); T = np.asarray(T, np.int64)
        if N is None: N = vnormals(V, T)
        if flip: N = -N
        s.V.append(V); s.N.append(N); s.UV.append(np.asarray(UV, np.float64)); s.T.append(T + s.n)
        s.P.append(np.full(len(T), part, np.int16) if np.isscalar(part) else np.asarray(part, np.int16)); s.n += len(V)
    def bake(s): return np.concatenate(s.V), np.concatenate(s.N), np.concatenate(s.UV), np.concatenate(s.T), np.concatenate(s.P)

_grid = {}
def grid_tris(nr, na, closed=True):
    k = (nr, na, closed)
    if k not in _grid:
        T = []
        for i in range(nr-1):
            for j in range(na if closed else na-1):
                a = i*na+j; b = i*na+(j+1) % na; c = a+na; d = b+na
                T += [(a, c, b), (b, c, d)]
        _grid[k] = np.array(T, np.int64)
    return _grid[k]

def loft(mesh, C, X, Z, A, Bz, part, na=16, p=2.0, u0=0., u1=1., cap=True, off=None):
    """rings: centres C[i], half-axes along X[i] (A) and Z[i] (Bz). p>2 squares the section off."""
    C, X, Z = np.asarray(C), np.asarray(X), np.asarray(Z); nr = len(C); nc = na; na += 1    # the last column repeats the first, so the brush marks (uv) never fold back over one seam
    th = np.linspace(0, 2*np.pi, na); c, s = np.cos(th), np.sin(th)
    if p != 2.0: q = (np.abs(c)**p + np.abs(s)**p)**(-1/p); c, s = c*q, s*q
    A = np.broadcast_to(np.asarray(A, float), (nr,)); Bz = np.broadcast_to(np.asarray(Bz, float), (nr,))
    V = C[:,None,:] + X[:,None,:]*(A[:,None]*c[None])[:,:,None] + Z[:,None,:]*(Bz[:,None]*s[None])[:,:,None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    U = np.stack([np.broadcast_to(L[:,None], (nr, na)), np.broadcast_to(th[None]*np.mean((A+Bz)/2), (nr, na))], -1)
    V = V.reshape(-1, 3); U = U.reshape(-1, 2); T = grid_tris(nr, na, False)
    if cap:
        V = np.vstack([V, C[0], C[-1]]); U = np.vstack([U, [L[0], 0], [L[-1], 0]]); n = nr*na
        e0 = [(n, j, j+1) for j in range(nc)]; e1 = [(n+1, (nr-1)*na+j+1, (nr-1)*na+j) for j in range(nc)]
        T = np.vstack([T, e0, e1])
    N = vnormals(V, T); i0 = np.arange(nr)*na; w = N[i0]+N[i0+nc]; w /= np.linalg.norm(w, axis=1, keepdims=True)+1e-9; N[i0] = w; N[i0+nc] = w
    # point outwards whatever the winding: compare with the ring centre
    ref = np.vstack([np.repeat(C, na, 0), C[0]-(C[1]-C[0]), C[-1]-(C[-2]-C[-1])][:3 if cap else 1])
    if cap: ref[-2] = C[1]; ref[-1] = C[-2]
    sg = np.sign(((V-ref)*N).sum(1)); sg[sg == 0] = 1; N = N*np.median(sg[:nr*na])
    mesh.add(V, T, U, part, N)
    return V
