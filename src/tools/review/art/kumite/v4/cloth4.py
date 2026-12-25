# NEON KUMITE v4 · the tailor. Garments, plates, gloves and boots, cut from the body (or from each other) along smooth lines, given thickness and a
# bevelled edge, draped by simulation where cloth is loose, then reduced for the game. Everything lives in the resting pose, in game units.
import numpy as np, bpy, bmesh
from scipy.spatial import cKDTree, ConvexHull
import human as H, look as L, pack4 as PK
from cast import CAST
sm = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1)); ramp = lambda a, b, x: sm((x - a) / (b - a)); nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

class Mesh:
    """P points, T triangles, K/W bones and weights (n,4), aw/lw: how much a point belongs to arm / leg"""
    def __init__(s, P, T, K, W, tag=None): s.P, s.T, s.K, s.W = np.asarray(P, float), np.asarray(T, int), np.asarray(K, int), np.asarray(W, float); s.tag = tag or {}
    @property
    def N(s): return PK.normals(s.P, s.T)
    def copy(s): return Mesh(s.P.copy(), s.T.copy(), s.K.copy(), s.W.copy(), dict(s.tag))
    def take(s, keep):  # keep: triangles
        T = s.T[keep]; u, inv = np.unique(T.reshape(-1), return_inverse=True); return Mesh(s.P[u], inv.reshape(-1, 3), s.K[u], s.W[u], s.tag)
def join(*ms):
    o = 0; T = []
    for m in ms: T.append(m.T + o); o += len(m.P)
    return Mesh(np.concatenate([m.P for m in ms]), np.concatenate(T), np.concatenate([m.K for m in ms]), np.concatenate([m.W for m in ms]), ms[0].tag)

class Body:
    def __init__(s, id):
        s.id = id; C = CAST[id]
        try: import faces; mod = {**C.get('mod', {}), **faces.MODS.get(id, {})}
        except Exception: mod = C.get('mod', {})
        s.C = {**C, 'mod': mod}; s.V = H.shape(s.C); s.P, s.I = H.stand(s.V, id, C['girth']); s.R, s.B, s.bone = s.I['R'], s.I['B'], s.I['bone']; s.K, s.W = H.gameweights(s.P, s.R, s.bone); D = H.data()
        f = [D['F'][i] for i in D['G']['body']]; T, _ = PK.tris(f); full = Mesh(s.P, T, s.K, s.W); s.raw = full.take(np.ones(len(T), bool)); s.names = {v: k for k, v in s.bone.items()}
        m = subdiv(s.raw, f, s.P, s.K, s.W); s.fine = m; s.suit = s.smoothed(m)
    def smoothed(s, m, sig=3.8):
        a = s.at(m); P = m.P; T = m.T; ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 6; A = np.zeros(len(P)); [np.add.at(A, T[:, k], ar) for k in range(3)]
        tor = 1 - np.clip(a['aw'] * .7 + a['hw'], 0, 1); y = a['up']; x = abs(P[:, 0]); bust = ramp(.46, .56, y) * (1 - ramp(.90, .98, y)) * ramp(-2, 4, P[:, 2]); cleft = (1 - ramp(2.5, 6, x)) * (1 - ramp(.12, .3, y)) * ramp(-.32, -.12, y); w = laplace(m, (np.maximum(bust, cleft) * tor)[:, None], 25)[:, 0]
        k = np.where(w > .01)[0]; t = cKDTree(P); d, i = t.query(P[k], 420); far = (np.einsum('nkj,nj->nk', m.N[i], m.N[k]) > -.2) * A[i]
        def G(Q, sg): g = np.exp(-.5 * (d / sg) ** 2) * far; o = Q.copy(); o[k] = (Q[i] * g[:, :, None]).sum(1) / g.sum(1, keepdims=True); return o  # evened by distance and area, so a dense spot is not left standing as a point
        q = G(P, sig); q = q + .35 * (q - G(q, sig)); q = laplace(m, q, 6); return Mesh(P + (q - P) * w[:, None], T, m.K, m.W, m.tag)
    def at(s, m, N=None):
        """the tailor's coordinates of points. m: Mesh or (P, N, K, W). x y z, n (normal), aw lw hw nw (arm, leg, hand, head and neck share), side (+1 its left, -1 its right),
        arm: 0 shoulder joint .. 1 elbow .. 2 wrist .. 3 finger tips · leg: 0 hip .. 1 knee .. 2 ankle · each with ..a, the angle round the limb in degrees (0 front, 90 outer side, 180 back, -90 inner side) and ..r, the distance from its bone
        up: 0 hips .. 1 base of the neck · ang: angle round the trunk (0 front, + its left)"""
        P, K, W = (m.P, m.K, m.W) if isinstance(m, Mesh) else (m[0], m[2], m[3]); N = m.N if N is None and isinstance(m, Mesh) else (m[1] if N is None else N); R, b = s.R, s.bone
        def share(ns): I = [b[n + q] if n + q in b else b[n] for n in ns for q in (('R', 'L') if n + 'R' in b else ('',))]; return (np.isin(K, I) * W).sum(1)
        side = np.where(P[:, 0] >= 0, 1., -1.); M = P * np.stack([side, np.ones(len(P)), np.ones(len(P))], 1); o = dict(x=P[:, 0], y=P[:, 1], z=P[:, 2], P=P, n=N, side=side, aw=share(['ua', 'el', 'fa', 'tw', 'ha']) + .5 * share(['sh']), lw=share(['th', 'kn', 'sn', 'ft', 'to']) + .5 * share(['hi']), hw=share(['ha']), nw=share(['N', 'H']))
        def limb(js):
            best = np.full(len(P), 1e9); t = np.zeros(len(P)); an = np.zeros(len(P)); r = np.zeros(len(P))
            for i in range(len(js) - 1):
                A, B2 = js[i], js[i + 1]; d = B2 - A; l = np.linalg.norm(d); d = d / l; u = (M - A) @ d / l; c = np.clip(u, -9 if i == 0 else 0, 9 if i == len(js) - 2 else 1); q = M - A - np.outer(c * l, d); D = np.linalg.norm(q, axis=1); z = nrm(np.array([0, 0, 1.]) - d * d[2]); x = np.cross(z, -d) * -1; x = x if x[0] > 0 else -x
                k = D < best; best[k] = D[k]; t[k] = (i + u)[k] if i in (0, len(js) - 2) else (i + np.clip(u, 0, 1))[k]; an[k] = np.degrees(np.arctan2(q @ x, q @ z))[k]; r[k] = np.hypot(q @ x, q @ z)[k]
            return t, an, r
        tip = R['HL'] + nrm(R['HL'] - R['EL']) * s.B['farm'] * .72; o['arm'], o['arma'], o['armr'] = limb([R['SL'], R['EL'], R['HL'], tip]); o['leg'], o['lega'], o['legr'] = limb([R['QL'], R['KL'], R['AL']])
        o['arm'] = np.where(o['aw'] > .015, o['arm'], -1.); o['leg'] = np.where(o['lw'] > .015, o['leg'], -1.); o['up'] = (P[:, 1] - R['P'][1]) / (R['N'][1] - R['P'][1]); o['ang'] = np.degrees(np.arctan2(P[:, 0], P[:, 2])); return o
    def skin(s, P, k=8, src=None):  # bones and weights for new points: from the nearest places of the body
        src = src or s.fine; d, i = cKDTree(src.P).query(P, k); w = 1 / (d + .4) ** 2; O = np.zeros((len(P), 29)); r = np.arange(len(P))[:, None, None]; np.add.at(O, (np.broadcast_to(r, i.shape + (4,)), src.K[i]), src.W[i] * w[:, :, None]); K = np.argsort(-O, 1)[:, :4]; W = np.take_along_axis(O, K, 1); return K, W / W.sum(1, keepdims=True)
    def rigid(s, m, bone): m.K = np.zeros((len(m.P), 4), int); m.K[:, 0] = s.bone[bone]; m.W = np.zeros((len(m.P), 4)); m.W[:, 0] = 1; return m
    def rebind(s, m, soft=0):  # fresh weights for a loose garment, evened out so that it bends without creases
        m.K, m.W = s.skin(m.P)
        if soft:
            O = np.zeros((len(m.P), 29)); np.add.at(O, (np.arange(len(m.P))[:, None], m.K), m.W); O = laplace(m, O, soft); m.K = np.argsort(-O, 1)[:, :4]; m.W = np.take_along_axis(O, m.K, 1); m.W /= m.W.sum(1, keepdims=True)
        return m

# ---------------------------------------------------------------- Blender in and out
def obj(m, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata(m.P.tolist(), [], m.T.tolist()); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def back(o, B, src=None, bind=True):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e); me.calc_loop_triangles(); P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); T = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); P = P.reshape(-1, 3); bpy.data.objects.remove(o); K, W = B.skin(P, src=src) if B is not None and bind else (np.zeros((len(P), 4), int), np.tile([1., 0, 0, 0], (len(P), 1))); return Mesh(P, T.reshape(-1, 3), K, W)
def mod(m, B, *mods, src=None):
    o = obj(m)
    for t, kw in mods:
        q = o.modifiers.new(t, t); [setattr(q, k, v) for k, v in kw.items()]
    return back(o, B, src)
def subdiv(raw, F, P, K, W):  # one smooth subdivision that carries the weights
    u = np.unique([v for f in F for v in f]); ix = np.full(len(P), -1); ix[u] = np.arange(len(u)); me = bpy.data.meshes.new('b'); me.from_pydata(P[u].tolist(), [], [[int(ix[v]) for v in f] for f in F]); O = np.zeros((len(u), 29)); np.add.at(O, (np.arange(len(u))[:, None], K[u]), W[u])
    for b in range(29): a = me.attributes.new(f'w{b}', 'FLOAT', 'POINT'); a.data.foreach_set('value', O[:, b])
    o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = bpy.data.meshes.new_from_object(e); m2.calc_loop_triangles(); n = len(m2.vertices); Q = np.zeros(n * 3); m2.vertices.foreach_get('co', Q); T = np.zeros(len(m2.loop_triangles) * 3, int); m2.loop_triangles.foreach_get('vertices', T); O2 = np.zeros((n, 29))
    for b in range(29): v = np.zeros(n); m2.attributes[f'w{b}'].data.foreach_get('value', v); O2[:, b] = v
    bpy.data.objects.remove(o); k = np.argsort(-O2, 1)[:, :4]; w = np.take_along_axis(O2, k, 1); return Mesh(Q.reshape(-1, 3), T.reshape(-1, 3), k, w / np.maximum(w.sum(1, keepdims=True), 1e-9))

# ---------------------------------------------------------------- plain mesh work
def edges(T): e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); return np.unique(e, axis=0, return_counts=True)
def laplace(m, X, n, k=.5, pin=None):
    from scipy.sparse import coo_matrix, diags
    e, _ = edges(m.T); N = len(m.P); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(N, N)).tocsr(); d = np.asarray(A.sum(1)).ravel(); D = diags(1 / np.maximum(d, 1)) @ A; Y = X.copy()
    for _ in range(n):
        Z = Y + (D @ Y - Y) * k; Y = Z if pin is None else np.where(pin[:, None], Y, Z)
    return Y
def cut(m, f, B):
    """keep where f(at) < 0, with a clean edge along f = 0. f may be an array (one number a point)"""
    v = f(B.at(m)) if callable(f) else f; v = np.where(np.abs(v) < 1e-4, 1e-4, v); s = v < 0; T = m.T; inn = s[T].sum(1); full = T[inn == 3]; mix = T[(inn == 1) | (inn == 2)]; P, K, W = [m.P], [m.K], [m.W]; mp = {}; n = len(m.P); add = []; out = []
    for t in mix:
        i = [k for k in range(3) if s[t[k]]]; one = len(i) == 1; k = i[0] if one else [k for k in range(3) if not s[t[k]]][0]; a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
        def mid(p, q):
            key = (p, q) if p < q else (q, p)
            if key not in mp: x, y = key; u = v[x] / (v[x] - v[y]); mp[key] = n + len(add); add.append((x, y, u))
            return mp[key]
        ab, ac = mid(a, b), mid(a, c)
        if one: out.append([a, ab, ac])
        else: out += [[ab, b, c], [ab, c, ac]]
    if add:
        a = np.array(add); x, y, u = a[:, 0].astype(int), a[:, 1].astype(int), a[:, 2:3]; P.append(m.P[x] * (1 - u) + m.P[y] * u); O = np.zeros((len(a), 29)); r = np.arange(len(a))[:, None]; np.add.at(O, (r, m.K[x]), m.W[x] * (1 - u)); np.add.at(O, (r, m.K[y]), m.W[y] * u); k = np.argsort(-O, 1)[:, :4]; w = np.take_along_axis(O, k, 1); K.append(k); W.append(w / w.sum(1, keepdims=True))
    g = Mesh(np.concatenate(P), np.concatenate([full, np.array(out, int).reshape(-1, 3)]), np.concatenate(K), np.concatenate(W), m.tag); g = g.take(np.ones(len(g.T), bool)); return weld(weld(g, .02), .2, True)
def weld(m, d, onlyedge=False):  # tiny slivers along a cut go
    t = cKDTree(m.P).query_pairs(d, output_type='ndarray')
    if onlyedge: e = isedge(m); t = t[e[t[:, 0]] & e[t[:, 1]]]
    t = t[np.argsort(t.min(1))] if len(t) else t; ix = np.arange(len(m.P))
    for a, b in t: ix[max(a, b)] = min(ix[a], ix[b], ix[max(a, b)])
    for _ in range(4): ix = ix[ix]
    T = ix[m.T]; k = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); return Mesh(m.P, T, m.K, m.W, m.tag).take(k)
def loops(m):  # directed boundary edges, chained
    E = np.concatenate([m.T[:, [0, 1]], m.T[:, [1, 2]], m.T[:, [2, 0]]]); S = {(a, b) for a, b in E}; nx = {a: b for a, b in S if (b, a) not in S}; o = []
    while nx:
        a, b = nx.popitem(); l = [a, b]
        while l[-1] in nx: l.append(nx.pop(l[-1]))
        if l[0] == l[-1]: l.pop(); o.append(np.array(l))
        else: o.append(np.array(l))
    return [l for l in o if len(l) > 5]
def smoothedge(m, n=6):  # evens the outline without moving it off its line much
    P = m.P.copy()
    for l in loops(m):
        for _ in range(n): P[l] = P[l] * .5 + (np.roll(P[l], 1, 0) + np.roll(P[l], -1, 0)) * .25
    m.P = P; return m
def rim(m, thick=.6, bev=.25, under=.8):
    """closes the outline with a rounded edge that goes down `thick` and a little back under"""
    N = m.N; P, T, K, W = [m.P], [m.T], [m.K], [m.W]; n = len(m.P)
    for l in loops(m):
        if len(l) < 6: continue
        p, nn = m.P[l], N[l]; ev = lambda v, n: v if n == 0 else ev(nrm(v * .5 + (np.roll(v, 1, 0) + np.roll(v, -1, 0)) * .25), n - 1); nn = ev(nn, 4); t = nrm(np.roll(p, -2, 0) - np.roll(p, 2, 0)); b = ev(nrm(np.cross(t, nn)), 3); rows = [l]; prof = [(bev * .62, -bev * .22), (bev, -bev * .8), (bev, -thick), (bev - under, -thick)] if under else [(bev * .62, -bev * .22), (bev, -bev * .8), (bev, -thick)]
        for x, y in prof: P.append(p + b * x + nn * y); K.append(m.K[l]); W.append(m.W[l]); rows.append(np.arange(n, n + len(l))); n += len(l)
        for a, c in zip(rows, rows[1:]): a2, c2 = np.roll(a, -1), np.roll(c, -1); T.append(np.stack([a, c, a2], 1)); T.append(np.stack([a2, c, c2], 1))
    return Mesh(np.concatenate(P), np.concatenate(T), np.concatenate(K), np.concatenate(W), m.tag)
def shell(B, src, f, off=.4, thick=.6, bev=.25, even=8, soft=0, under=.8, edge=6):
    """a piece of clothing or armour: the part of `src` where f < 0, lifted by off (number or function of at()), its forms evened `even` times, edges rounded"""
    m = cut(src, f, B); m = smoothedge(m, edge); a = B.at(m)
    if even: m.P = laplace(m, m.P, even, pin=isedge(m))
    o = off(a) if callable(off) else off; m.P = m.P + m.N * (np.asarray(o)[:, None] if np.ndim(o) else o)
    if soft: B.rebind(m, soft)
    return rim(m, thick, bev, under) if thick else m
def isedge(m): b = np.zeros(len(m.P), bool); [b.__setitem__(l, True) for l in loops(m)]; return b
def outside(m, src, gap=.25, n=3):
    """pushes m out of whatever it is worn over"""
    for _ in range(n):
        t = cKDTree(src.P); d, i = t.query(m.P, 4); N = src.N; q = ((m.P[:, None] - src.P[i]) * N[i]).sum(2).mean(1); k = (q < gap) & (d[:, 0] < 6); m.P[k] += nrm(N[i[k]].mean(1)) * (gap - q[k])[:, None]
    return m
def remesh(m, B, size=.35, smooth=6): return mod(m, B, ('REMESH', dict(mode='VOXEL', voxel_size=size)), ('SMOOTH', dict(factor=.5, iterations=smooth)))
def reduce(m, B, tris, keep=True):
    """for the game: fewer triangles, forms and outline kept, weights carried from the full piece"""
    if len(m.T) <= tris: return m
    o = obj(m); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = tris / len(m.T); q.use_collapse_triangulate = True; r = back(o, None, bind=False); d, i = cKDTree(m.P).query(r.P, 3); w = 1 / (d + .02); O = np.zeros((len(r.P), 29)); ii = np.arange(len(r.P))[:, None, None]; np.add.at(O, (np.broadcast_to(ii, i.shape + (4,)), m.K[i]), m.W[i] * w[:, :, None]); r.K = np.argsort(-O, 1)[:, :4]; r.W = np.take_along_axis(O, r.K, 1); r.W /= r.W.sum(1, keepdims=True); return r
def hull(P): h = ConvexHull(P); T = h.simplices.copy(); c = P[h.vertices].mean(0); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); k = (n * (P[T[:, 0]] - c)).sum(1) < 0; T[k] = T[k][:, ::-1]; u, inv = np.unique(T.reshape(-1), return_inverse=True); return Mesh(P[u], inv.reshape(-1, 3), np.zeros((len(u), 4), int), np.tile([1., 0, 0, 0], (len(u), 1)))
def loft(rings, closed=True, caps=True):
    """rings: (k, m, 3) points → a skin. each ring runs the same way round"""
    Rg = np.asarray(rings, float); k, n = Rg.shape[:2]; T = []
    for i in range(k - 1):
        for j in range(n if closed else n - 1): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; T += [[a, b, c], [b, d, c]]
    P = Rg.reshape(-1, 3)
    if caps:
        for i, fl in ((0, 1), (k - 1, 0)): c = len(P); P = np.concatenate([P, Rg[i].mean(0)[None]]); T += [[c, i * n + (j + 1) % n, i * n + j] if fl else [c, i * n + j, i * n + (j + 1) % n] for j in range(n)]
    m = Mesh(P, T, np.zeros((len(P), 4), int), np.tile([1., 0, 0, 0], (len(P), 1))); v = (np.einsum('ij,ij->i', m.P[m.T[:, 0]], np.cross(m.P[m.T[:, 1]], m.P[m.T[:, 2]]))).sum(); m.T = m.T if v > 0 else m.T[:, ::-1]; return m
def box(size, at=(0, 0, 0), axes=None, bev=.3, seg=2):
    """a bevelled block, for hardware. axes: 3 rows, its own x y z"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o)
    for v in me.vertices: v.co = [v.co[i] * size[i] for i in range(3)]
    q = o.modifiers.new('b', 'BEVEL'); q.width = min(bev, min(size) * .45); q.segments = seg; m = back(o, None, bind=False); A = np.eye(3) if axes is None else np.asarray(axes, float); m.P = m.P @ A + np.asarray(at, float); return m
def tube(pts, r, n=10, caps=True):
    """a round cord or pipe along points. r: number or one for each point"""
    P = np.asarray(pts, float); r = np.broadcast_to(r, (len(P),)); t = nrm(np.gradient(P, axis=0)); u = nrm(np.cross(t[0], [.3, .9, .2])); Rg = []
    for i in range(len(P)): u = nrm(u - t[i] * (u @ t[i])); w = np.cross(t[i], u); a = np.arange(n) / n * 2 * np.pi; Rg.append(P[i] + (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) * r[i])
    return loft(Rg, caps=caps)
def drape(B, m, hold, over=None, frames=30, shrink=0., stiff=8, wind=None, gravity=1., self_=False, size=None, press=0.):
    """lets cloth fall over the body and find its folds. hold: 0..1 for each point, 1 is sewn on. shrink > 0 takes the cloth in, < 0 gives extra cloth and so more folds"""
    s = bpy.context.scene; s.frame_start, s.frame_end = 1, frames; s.gravity = (0, -9.81 * gravity, 0); k = .1 # a tenth: Blender's cloth likes metres
    col = (over or B.suit); c = Mesh(col.P * k, col.T, col.K, col.W); c = c if len(c.T) < 60000 else reduce(c, B, 40000); co = obj(c, 'col'); co.modifiers.new('c', 'COLLISION'); co.collision.thickness_outer = .02; co.collision.cloth_friction = 12
    g = Mesh(m.P * k, m.T, m.K, m.W); o = obj(g, 'cl'); vg = o.vertex_groups.new(name='pin'); [vg.add([i], float(h), 'REPLACE') for i, h in enumerate(hold) if h > .003]
    q = o.modifiers.new('cl', 'CLOTH'); t = q.settings; t.quality = 8; t.mass = .25; t.tension_stiffness = t.compression_stiffness = 14; t.shear_stiffness = 6; t.bending_stiffness = stiff * .05; t.air_damping = 2; t.vertex_group_mass = 'pin'; t.shrink_min = shrink; q.collision_settings.collision_quality = 4; q.collision_settings.distance_min = .02; q.collision_settings.use_self_collision = self_; q.point_cache.frame_start, q.point_cache.frame_end = 1, frames
    if press: t.use_pressure = True; t.uniform_pressure_force = press
    for f in range(1, frames + 1): s.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e); P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); bpy.data.objects.remove(o); bpy.data.objects.remove(co); s.frame_set(1); r = m.copy(); r.P = P.reshape(-1, 3) / k; return r

# ---------------------------------------------------------------- hands in five shapes and feet to build boots on
CURL = {'open': ([12, 16, 10], 6, (8, 6)), 'fist': ([66, 88, 44], 0, (30, 40)), 'blade': ([3, 5, 4], -3, (20, 22)), 'claw': ([20, 52, 40], 10, (4, 26)), 'grab': ([42, 44, 30], 7, (10, 20))}
class Hand:
    """posing of a hand. pose(mesh, kind) bends anything that is worn on the LEFT hand in the resting pose (skin, glove, plates) into one of the five shapes"""
    def __init__(s, B): s.B = B; s.M = {k: s.mats(k) for k in CURL}; D = H.data(); hw = H.segweights(); s.v = np.where((hw['hand.L'] > .3) & (B.P[:, 0] > 0))[0]; s.v = s.v[np.isin(s.v, H.data_group('body'))]; s.tree = cKDTree(B.P[s.v])
    def mats(s, kind):
        B = s.B; W = H.data()['W']; n = len(B.V); cr, spread, th = CURL[kind]; J = lambda nm: H.stand_joint(B, nm); S = '.L'; wrist, mid = J('wrist.L'), J('finger3-1.L'); fwd = nrm(mid - wrist); idx, pin = J('finger2-1.L'), J('finger5-1.L'); acr = nrm(idx - pin); palm = nrm(np.cross(fwd, acr)); tot = np.zeros((n, 4, 4)); wsum = np.zeros(n)
        def rot(ax, a, c): a = np.radians(a); ax = nrm(ax); Kx = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); Rm = np.eye(3) + np.sin(a) * Kx + (1 - np.cos(a)) * Kx @ Kx; X = np.eye(4); X[:3, :3] = Rm; X[:3, 3] = c - Rm @ c; return X
        for f in range(1, 6):
            X = np.eye(4); aim = [nrm(fwd * .7 + palm * .75 + acr * .12), nrm(fwd * .5 - acr * .75 + palm * .42), nrm(-acr - fwd * .12 + palm * .02)] if kind == 'fist' else [nrm(fwd * .85 + acr * .38 + palm * .28), nrm(fwd * .95 + acr * .1 + palm * .2), nrm(fwd + palm * .1 - acr * .02)] if kind == 'blade' else None
            for j in (1, 2, 3):
                b = f'finger{f}-{j}{S}'; h, t = J(b), J(b + ':t'); d = nrm(t - h)
                if f == 1 and aim is not None: dn = X[:3, :3] @ d; ax = np.cross(dn, aim[j - 1]); X = rot(ax, np.degrees(np.arctan2(np.linalg.norm(ax), dn @ aim[j - 1])), (X @ np.append(h, 1))[:3]) @ X
                elif f == 1: ax = nrm(np.cross(d, nrm(palm + acr * -.4))); X = X @ rot(ax, [th[0] * .5, th[0], th[1]][j - 1], h); X = X @ rot(fwd, 6 if kind in ('claw', 'grab') else 0, h) if j == 1 else X
                else:
                    X = X @ rot(nrm(np.cross(d, palm)), cr[j - 1] * (1 + (f - 3) * .05 if kind != 'open' else 1 + (f - 2) * .28), h)
                    if j == 1: X = X @ rot(palm, (3 - f) * (spread - (4 if kind == 'fist' else 0)) * .8 * (2.6 if kind == 'blade' else -1), h)
                l = np.array(W.get(b, [])).reshape(-1, 2); i = l[:, 0].astype(int); tot[i] += X[None] * l[:, 1][:, None, None]; wsum[i] += l[:, 1]
        tot += np.eye(4)[None] * np.clip(1 - wsum, 0, 1)[:, None, None]; return tot / tot[:, 3:4, 3:4]
    def pose(s, m, kind): d, i = s.tree.query(m.P, 4); w = 1 / (d + .05) ** 2; w /= w.sum(1, keepdims=True); X = (s.M[kind][s.v[i]] * w[:, :, None, None]).sum(1); r = m.copy(); r.P = np.einsum('nij,nj->ni', X[:, :3, :3], m.P) + X[:, :3, 3]; return r
    def bare(s, at=1.86):
        """the left hand itself, resting, cut at `at` along the arm"""
        B = s.B; D = H.data(); hw = H.segweights(); keep = [f for f in (D['F'][i] for i in D['G']['body']) if all(B.P[v][0] > 0 and (hw['hand.L'][v] > .0005 or (hw['fore.L'][v] > .02 and H.nearwrist(B, v))) for v in f)]
        m = subdiv(None, keep, B.P, B.K, B.W); a = B.at(m); return cut(m, at - np.where(a['hw'] > .02, np.maximum(a['arm'], at + .04), a['arm']), B)
def last(B, grow=.5, toe=1., shaft=1.35):
    """the form a shoemaker works on, for its left foot (mirror gives the right): the foot with its toes and arch bridged, up the shin to leg = shaft"""
    P = B.fine.P; a = B.at(B.fine); k = (P[:, 0] > 0) & (a['lw'] > .5); P, y = P[k], P[k][:, 1]; leg = a['leg'][k]; ank = B.R['AL'][1]; f = P[y < ank * 1.05]; z0, z1 = f[:, 2].min(), f[:, 2].max(); hs = []; n = 7
    for i in range(n): lo, hi = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1.35) / n; q = f[(f[:, 2] >= lo - .4) & (f[:, 2] <= hi)]; q = np.concatenate([q, q * [1, 0, 1] + [0, .15, 0]]); hs.append(hull(q))
    for u in np.arange(shaft, 2.02, .035): q = P[(leg > u - .01) & (leg < u + .075)]; hs.append(hull(q)) if len(q) > 12 else 0
    m = join(*hs); m = remesh(m, None, .32, 5); m.P = laplace(m, m.P, 70); lo = np.clip(1 - m.P[:, 1] / ank, 0, 1) * ramp(z1 - 9, z1 - 4, m.P[:, 2]); m.P += (laplace(m, m.P, 160) - m.P) * lo[:, None]; m.P += m.N * (grow + .8); t = z1 - 3; m.P += m.N * (lo * .55)[:, None]; k = m.P[:, 2] > t; m.P[k, 2] = t + (m.P[k, 2] - t) * toe; m.P[:, 1] = np.maximum(m.P[:, 1], .05); m.K, m.W = B.skin(m.P); return m
def mirror(m, B): r = m.copy(); r.P = r.P * [-1, 1, 1]; r.T = r.T[:, ::-1]; n = B.names; sw = np.array([B.bone.get(n[i][:-1] + {'R': 'L', 'L': 'R'}[n[i][-1]], i) if n[i][-1] in 'RL' and len(n[i]) == 3 else i for i in range(29)]); r.K = sw[r.K]; return r
