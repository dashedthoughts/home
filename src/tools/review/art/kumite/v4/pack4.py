# writes the figure file described in SPEC.md
import json, struct, zlib, numpy as np
MAT = dict(cloth=0, skin=1, hair=2, eye=3, leather=4, metal=5, glass=6, lash=7)
class Part:
    """name, P (n,3), N (n,3), UV (n,2) v down, T (t,3) triangles, K (n,4) bones, W (n,4) weights, mat, ao (n) 0..1, morph {name: (n,3) deltas}"""
    def __init__(s, name, P, N, UV, T, K, W, mat='cloth', ao=None, two=False, hand=None, side=None, morph=None, morphN=None, tex='b'):
        s.name, s.P, s.N, s.UV, s.T, s.K, s.W, s.mat, s.two, s.hand, s.side = name, np.asarray(P, float), np.asarray(N, float), np.asarray(UV, float), np.asarray(T, int), np.asarray(K, int), np.asarray(W, float), mat, two, hand, side
        s.ao = np.ones(len(s.P)) if ao is None else np.asarray(ao, float); s.tex = tex; s.morph = morph or {}; s.morphN = morphN or {}
def write(path, id, head, parts, eyes=(), rects=None, alt=None):
    V, I, meta, M = [], [], [], {}; v0 = t0 = 0
    for p in parts:
        n = len(p.P); r = np.zeros(n, np.dtype([('p', '<i2', 3), ('s', '<u2'), ('n', 'i1', 4), ('uv', '<u2', 2), ('k', 'u1', 4), ('w', 'u1', 4), ('ao', 'u1'), ('x', 'u1', 3)])); assert r.dtype.itemsize == 28
        r['p'] = np.clip(np.round(p.P * 128), -32767, 32767); nn = p.N / np.maximum(np.linalg.norm(p.N, axis=1, keepdims=True), 1e-9); r['n'][:, :3] = np.round(nn * 127); r['uv'] = np.round(np.clip(p.UV, 0, 1) * 65535); r['k'] = p.K
        w = p.W / np.maximum(p.W.sum(1, keepdims=True), 1e-9); q = np.floor(w * 255).astype(int); q[np.arange(n), w.argmax(1)] += 255 - q.sum(1); r['w'] = q; r['ao'] = np.round(np.clip(p.ao, 0, 1) * 255); V.append(r.tobytes()); I.append(p.T.reshape(-1) + v0)
        m = dict(name=p.name, tex=p.tex, mat=MAT[p.mat] if isinstance(p.mat, str) else p.mat, at=int(t0), n=int(p.T.size)); m.update({k: v for k, v in dict(two=p.two, hand=p.hand, side=p.side).items() if v}); meta.append(m)
        for k, d in p.morph.items():
            i = np.where(np.abs(d).max(1) > .004)[0]; dn = p.morphN.get(k); q = np.zeros(len(i), np.dtype([('v', '<u4'), ('d', '<i2', 3), ('n', 'i1', 2)])); q['v'] = i + v0; q['d'] = np.clip(np.round(d[i] * 512), -32767, 32767)
            if dn is not None: q['n'] = np.clip(np.round(dn[i, :2] * 127), -127, 127)
            M.setdefault(k, []).append(q)
        v0 += n; t0 += p.T.size
    I = np.concatenate(I); i32 = bool(v0 > 65535); ib = I.astype('<u4' if i32 else '<u2').tobytes(); ib += b'\0' * (-len(ib) % 4); mo, mb, at = [], [], 0
    for k, l in M.items(): a = np.concatenate(l); mo.append(dict(name=k, at=at, n=len(a))); at += len(a); mb.append(a.tobytes())
    J = json.dumps(dict(v=4, id=id, H=[round(float(x), 3) for x in head], n=int(v0), t=int(t0), i32=i32, parts=meta, morphs=mo, eyes=list(eyes), rects=rects or {}, alt=alt or {}), separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    raw = struct.pack('<II', 0x3447464b, len(J)) + J + b''.join(V) + ib + b''.join(mb); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw) + c.flush(); open(path, 'wb').write(z); return dict(verts=v0, tris=t0 // 3, kb=len(z) // 1024)
def tris(F, FT=None):
    o, u = [], []
    for i, f in enumerate(F):
        for k in range(1, len(f) - 1): o.append([f[0], f[k], f[k + 1]]); (u.append([FT[i][0], FT[i][k], FT[i][k + 1]]) if FT is not None else 0)
    return np.array(o), (np.array(u) if FT is not None else None)
def split(T, TU):
    """corners with their own (point, uv) pair → welded vertex list. returns pi, ui, T2"""
    a = np.stack([T.reshape(-1), TU.reshape(-1)], 1); q, inv = np.unique(a, axis=0, return_inverse=True); return q[:, 0], q[:, 1], inv.reshape(-1, 3)
def normals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
