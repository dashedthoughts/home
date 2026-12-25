#!/usr/bin/env python3
# NEON KUMITE v4 · puts one fighter together:  python build.py suzu --out <folder> [--size 2048] [--view shot.jpg] [--quick]
#   fighters/<id>.py  make(B) -> { 'pieces': [Piece...], 'hands': [Piece...], 'sheets': [Sheet...] }   (the costume)
#   faces.py, hair.py: head and hair. Writes <id>.fig, <id>-c/n/m.webp (and -s for phones) as SPEC.md says.
import sys, os, importlib, argparse, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from scipy.spatial import cKDTree
from PIL import Image
import look as L, pack4 as PK, cloth4 as C, paint4 as Q, human as H
from cloth4 import nrm
from tight import tight
class Piece:
    """mesh: cloth4.Mesh in full detail. paint(T) -> paint4.Paint. tris: budget in the game. mirror: also made for the other side, with the same picture. density: how much of the atlas it gets per area (1 normal)
    keep: do not reduce. hi: another mesh to take the fine normals from. two: seen from both sides. bone: rides on this one bone only"""
    def __init__(s, name, mesh, paint, mat='cloth', tris=1200, mirror=False, density=1., two=False, hi=None, keep=False, bone=None): s.__dict__.update(name=name, mesh=mesh, paint=paint, mat=mat, tris=tris, mirror=mirror, density=density, two=two, hi=hi or mesh, keep=keep, bone=bone)
class Sheet:
    """a flat place in the atlas for loose things made in the game: w x h in game units; paint(T) with T.u, T.v 0..1 (v runs down)"""
    def __init__(s, name, w, h, paint, density=1.): s.__dict__.update(name=name, w=w, h=h, paint=paint, density=density)
def charts(m, uv):
    """smart charts first, then small scraps (rims, folds) are given to the neighbour they share most edge with → a chart number for each triangle"""
    T = m.T; n = len(T); key = np.round(uv * 1e5).astype(int); E = {}; par = np.arange(n)
    def fi(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in range(n):
        for k in range(3): a, b = T[t][k], T[t][(k + 1) % 3]; E.setdefault((min(a, b), max(a, b)), []).append((t, k))
    adj = []
    for e, l in E.items():
        for (t, k), (r, q) in zip(l, l[1:]):
            c = {tuple(key[t][k]), tuple(key[t][(k + 1) % 3])}; d = {tuple(key[r][q]), tuple(key[r][(q + 1) % 3])}; adj.append((t, r, np.linalg.norm(m.P[e[0]] - m.P[e[1]])))
            if c == d: par[fi(t)] = fi(r)
    P = m.P[T]; A = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; lab = np.array([fi(t) for t in range(n)]); N = nrm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])); tot = A.sum(); adjT = np.array([(a, b) for a, b, _ in adj]).reshape(-1, 2); L_ = np.array([w for *_, w in adj])
    for _ in range(60):
        ids, inv = np.unique(lab, return_inverse=True); ar = np.bincount(inv, A); small = ar < max(tot * .035, 6)
        if not small.any() or len(ids) == 1: break
        x, y = inv[adjT[:, 0]], inv[adjT[:, 1]]; k = x != y; W = {}
        for a, b, w in zip(x[k], y[k], L_[k]): W.setdefault(a, {}); W[a][b] = W[a].get(b, 0) + w; W.setdefault(b, {}); W[b][a] = W[b].get(a, 0) + w
        did = set(); mp = np.arange(len(ids))
        for a in np.argsort(ar):
            if not small[a] or a in did or a not in W: continue
            b = max(W[a], key=lambda q: W[a][q] * (1 + min(ar[q] / tot, .3)))
            if b in did: continue
            mp[a] = b; did |= {a, b}
        if not did: break
        lab = ids[mp[inv]]
    return lab, E
def unwrap(ms, dens, flats, margin=.0025):
    """cloth-like unwrapping of every piece and one tidy atlas for all. → list of (corner uv (t,3,2)), list of rects"""
    obs = []
    def go(o, *ops): bpy.context.view_layer.objects.active = o; [q.select_set(False) for q in bpy.context.selected_objects]; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); [f() for f in ops]; bpy.ops.object.mode_set(mode='OBJECT'); uv = np.zeros(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', uv); return uv.reshape(-1, 3, 2)
    for m, d in zip(ms, dens):
        o = C.obj(m); o.data.uv_layers.new(name='uv'); uv = go(o, lambda: bpy.ops.uv.smart_project(angle_limit=np.radians(66), island_margin=.001, area_weight=.4)); lab, E = charts(m, uv); me = o.data; ev = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ev); seam = [len({lab[t] for t, _ in E[(min(a, b), max(a, b))]}) > 1 or len(E[(min(a, b), max(a, b))]) > 2 for a, b in ev.reshape(-1, 2)]; at = me.attributes.get('uv_seam') or me.attributes.new('uv_seam', 'BOOLEAN', 'EDGE'); at.data.foreach_set('value', seam)
        uv = go(o, lambda: bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', iterations=12, margin=.001)); P = m.P[m.T]; a3 = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; q = uv[:, 1:] - uv[:, :1]; a2 = np.abs(q[:, 0, 0] * q[:, 1, 1] - q[:, 0, 1] * q[:, 1, 0]) / 2; s3, s2 = np.zeros(lab.max() + 1), np.zeros(lab.max() + 1); np.add.at(s3, lab, a3); np.add.at(s2, lab, a2); uv = uv * (np.sqrt(s3 / np.maximum(s2, 1e-12)) * .01 * np.sqrt(d))[lab][:, None, None]; o.data.uv_layers[0].data.foreach_set('uv', uv.ravel()); obs.append(o)
    for f in flats:
        w, h = f.w * .01 * np.sqrt(f.density), f.h * .01 * np.sqrt(f.density); me = bpy.data.meshes.new('f'); me.from_pydata([(0, 0, 0), (w, 0, 0), (w, h, 0), (0, h, 0)], [], [(0, 1, 2, 3)]); me.uv_layers.new(name='uv'); me.uv_layers[0].data.foreach_set('uv', [0, 0, w, 0, w, h, 0, h]); o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o); obs.append(o)
    [q.select_set(False) for q in bpy.context.selected_objects]; [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=not flats, rotate_method='CARDINAL' if flats else 'ANY', scale=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); out, rects = [], []
    for i, o in enumerate(obs):
        uv = np.zeros(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * [1, -1] + [0, 1]
        if i < len(ms): out.append(uv.reshape(-1, 3, 2))
        else: rects.append([float(x) for x in (uv[0][0], uv[2][1], uv[2][0], uv[0][1])]) # u0 v0 (top left) u1 v1
    for o in obs: bpy.data.objects.remove(o)
    return out, rects
def curvature(m): Lp = C.laplace(m, m.P, 3) - m.P; return np.clip(-(Lp * m.N).sum(1) * 6, -1, 1)
def paintall(B, items, size, log=print):
    """items: (piece, low mesh with vertex uv) → three float pictures"""
    c = np.full((size, size, 3), .5); nm = np.full((size, size, 3), 0.5); nm[..., 2] = 0; mm = np.zeros((size, size, 3)); mm[..., 0] = 1; mm[..., 1] = .7; done = np.zeros((size, size), bool)
    for pc, P, N, UV, T, K, W in items:
        t0 = time.time(); ids, bar = Q.raster(UV, T, size); ok = ids >= 0; ii = ids[ok]; b = np.maximum(bar[ok], 0); b = b / b.sum(1, keepdims=True); mix = lambda X: (X[T[ii]] * b[:, :, None]).sum(1) if X.ndim == 2 else (X[T[ii]] * b).sum(1); p, n = mix(P), nrm(mix(N)); 
        # measures of the cloth in this picture: how far a step right and a step down go in the world
        grid = np.full((size, size), -1); grid[ok] = np.arange(len(p)); r, q = np.where(ok)
        def step(dr, dq): a = grid[np.clip(r + dr, 0, size - 1), np.clip(q + dq, 0, size - 1)]; z = grid[np.clip(r - dr, 0, size - 1), np.clip(q - dq, 0, size - 1)]; me = np.arange(len(p)); a = np.where(a < 0, me, a); z = np.where(z < 0, me, z); return a, z
        ax, zx = step(0, 1); ay, zy = step(1, 0); du = p[ax] - p[zx]; dv = p[ay] - p[zy]; lu = np.linalg.norm(du, axis=1); lv = np.linalg.norm(dv, axis=1); med = np.median(np.r_[lu[lu > 0], [1e-3]]); bad = (lu > med * 6) | (lv > med * 6) | (lu < 1e-9) | (lv < 1e-9); unit = med / 2
        if isinstance(pc, Sheet): T4 = Q.Texels(P=p, N=n, a={}, s=q * unit, t=r * unit, curv=np.zeros(len(p)), u=mix(UV * 0 + pc._uv)[:, 0], v=mix(UV * 0 + pc._uv)[:, 1], unit=unit)
        else: k = b.argmax(1); vi = T[ii, k]; a = B.at((p, n, K[vi], W[vi])); av = B.at((P, N, K, W)); [a.__setitem__(q, (av[q][T[ii]] * b).sum(1)) for q in ('aw', 'lw', 'hw', 'nw')]
        if not isinstance(pc, Sheet):
            hm = pc.hi; cv = curvature(hm); tr = cKDTree(hm.P); d, j = tr.query(p, 3); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); NH = hm.N; good = (NH[j] * n[:, None]).sum(2) > .2; w = np.where(good, w, 1e-6); w /= w.sum(1, keepdims=True); hn = nrm((NH[j] * w[:, :, None]).sum(1)); curv = (cv[j] * w).sum(1)
            Wt = (W[T[ii]] * b[:, :, None]); T4 = Q.Texels(P=p, N=n, a=a, s=q * unit, t=r * unit, curv=curv, u=q / size, v=r / size, unit=unit)
        y = pc.paint(T4); h = y.h; gx = np.where(bad, 0, (h[ax] - h[zx]) / np.maximum(lu, 1e-9)); gy = np.where(bad, 0, (h[ay] - h[zy]) / np.maximum(lv, 1e-9)); nx, ny = -gx, gy
        if not isinstance(pc, Sheet): # the forms of the full piece, seen on the reduced one
            tu = nrm(du - n * (du * n).sum(1, keepdims=True)); tv = nrm(-(dv - n * (dv * n).sum(1, keepdims=True))); z = np.maximum((hn * n).sum(1), .3); nx = nx + np.where(bad, 0, (hn * tu).sum(1) / z); ny = ny + np.where(bad, 0, (hn * tv).sum(1) / z)
        l = np.sqrt(nx * nx + ny * ny + 1); c[ok] = np.clip(y.col, 0, 1); nm[ok, 0] = nx / l * .5 + .5; nm[ok, 1] = ny / l * .5 + .5; nm[ok, 2] = np.clip(y.glow, 0, 1); mm[ok] = np.clip(np.stack([y.ao, y.rough, y.metal], 1), 0, 1); done |= ok; log(f'  {pc.name}: {ok.sum()} texels {time.time() - t0:.1f} s')
    return [Q.dilate(x, done) for x in (c, nm, mm)], done.mean()
def occlusion(items, reach=14, rays=40, only=None):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    P, T, o = [], [], 0
    for x in items: P.append(x[0]); T.append(x[2] + o); o += len(x[0])
    P = np.concatenate(P); T = np.concatenate(T); tree = BVHTree.FromPolygons(P.tolist(), T.tolist()); rg = np.random.default_rng(1); D = nrm(rg.normal(size=(rays, 3))); out = []
    for x in items:
        N = x[1]; a = np.ones(len(x[0]))
        for i, (p, n) in enumerate(zip(x[0], N)):
            d = D + n * 1.02; s = 0; org = Vector(p + n * .12)
            for q in d: h = tree.ray_cast(org, Vector(q), reach); s += 0 if h[0] is None else (1 - h[3] / reach) ** .7
            a[i] = max(0, 1 - s / rays * 1.25)
        out.append(a)
    return out
def save(pic, path, small): im = Image.fromarray((np.clip(pic, 0, 1) * 255 + .5).astype(np.uint8)); q = 90 if path[-6:] == 'n.webp' else 86; im.save(path, quality=q, method=5); im.resize((small, small), Image.LANCZOS).save(path[:-5] + '-s.webp', quality=q, method=5)
def build(id, out, size=2048, quick=False, head=True, view=None, shots=None):
    t0 = time.time(); L.reset(); B = C.Body(id); F = importlib.import_module('fighters.' + id); G = F.make(B); pieces, handp, sheets = list(G['pieces']), list(G.get('hands', [])), list(G.get('sheets', [])); headparts, hairparts = [], []; print(f'costume cut {time.time() - t0:.1f} s')
    if head:
        try: import faces; headparts = faces.head(id); eyes = getattr(faces, 'EYES', {}).get(id, []); hrects = getattr(faces, 'RECTS', {}).get(id, {})
        except Exception as e: print('no head:', repr(e)); headparts, eyes, hrects = [], [], {}
        try:
            import hair; hairparts = hair.build(id); wear = [p for p in hairparts if p.tex == 'b']; hairparts = [p for p in hairparts if p.tex != 'b']; hp = hair.paint(id)
            for p in wear: m = C.Mesh(p.P, p.T, p.K, p.W); pc = Piece(p.name, m, None, mat=p.mat, keep=True, two=p.two); fn = hp[p.name] if isinstance(hp, dict) else hp; pc.src = p; pc.paint = headwear(fn, p); pieces.append(pc)
        except Exception as e: print('no hair:', repr(e))
    low = []
    for p in pieces + handp:
        m = p.mesh if p.keep else C.reduce(p.mesh, B, p.tris if not quick else p.tris)
        if p.bone: B.rigid(m, p.bone)
        low.append(m)
    uv, rects = unwrap(low, [p.density for p in pieces + handp], sheets); uv, rects = (uv, rects) if quick else tight(uv, rects); print(f'unwrapped {time.time() - t0:.1f} s'); items = []; V = []
    for p, m, u in zip(pieces + handp, low, uv):
        cu = u.reshape(-1, 2); key = np.concatenate([m.T.reshape(-1, 1), np.round(cu * 65535).astype(int)], 1); k, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = k[:, 0]; UV = cu[first]; T = inv.reshape(-1, 3); N = m.N[vi]; V.append((m.P[vi], N, UV, T, m.K[vi], m.W[vi], vi)); items.append((p, m.P[vi], N, UV, T, m.K[vi], m.W[vi]))
    for s, r in zip(sheets, rects): UV = np.array([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]); s._uv = np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]); items.append((s, np.array([[0, s.h, 0], [s.w, s.h, 0], [s.w, 0, 0], [0, 0, 0]], float), np.tile([0, 0, 1.], (4, 1)), UV, np.array([[0, 1, 2], [0, 2, 3]]), None, None))
    pics, full = paintall(B, items, size if not quick else size // 2); print(f'painted {time.time() - t0:.1f} s, atlas {full:.0%} used'); os.makedirs(out, exist_ok=True)
    for n, x in zip('cnm', pics): save(x, f'{out}/{id}-{n}.webp', 1024 if not quick else 512)
    parts, occ, own = [], [], []; hand = C.Hand(B) if handp else None
    for j, (p, v) in enumerate(zip(pieces + handp, V)):
        P, N, UV, T, K, W, vi = v
        def put(nm, m, side=None, kind=None): own.append(len(parts)); parts.append(PK.Part(nm, m.P[vi], m.N[vi], UV, T if m.T is not None and not getattr(m, 'flip', 0) else T[:, ::-1], m.K[vi], m.W[vi], p.mat, two=p.two, hand=kind, side=side))
        m0 = low[j]
        if j < len(pieces):
            put(p.name, m0)
            if p.mirror: r = C.mirror(m0, B); r.flip = 1; put(p.name + '-R', r)
        else:
            for kd in C.CURL:
                h = hand.pose(m0, kd); side = getattr(p, 'side', 'LR')
                if 'L' in side: put(p.name + ':' + kd, h, 'L', kd)
                if 'R' in side: r = C.mirror(h, B); r.flip = 1; put(p.name + ':' + kd + 'R', r, 'R', kd)
    st = [q for q in parts if q.hand in (None, 'open')] + headparts + hairparts
    if not quick:
        solid = [q for q in st if q.mat not in ('hair', 'lash', 'glass')]; ao = occlusion([(q.P, q.N, q.T) for q in solid])
        for q, a in zip(solid, ao): q.ao = np.asarray(q.ao) if q.name == 'mouth' else a * np.asarray(q.ao) if q in headparts else a
        op = {q.name.split(':')[0] + (q.side or ''): q.ao for q in parts if q.hand == 'open'}
        for q in parts:
            if q.hand and q.hand != 'open': q.ao = op[q.name.split(':')[0] + q.side]
    allp = parts + headparts + hairparts; R = {s.name: [round(x, 5) for x in r] for s, r in zip(sheets, rects)}; R.update(hrects if head else {}); info = PK.write(f'{out}/{id}.fig', id, [*B.R['H'], B.B['head']], allp, eyes if head else [], R)
    print(id, info, {'costume': sum(len(q.T) for q in parts if q.hand in (None, 'open')), 'head': sum(len(q.T) for q in headparts), 'hair': sum(len(q.T) for q in hairparts)}, f'{time.time() - t0:.1f} s')
    if head: import faces; faces.write_textures(id, out, 1024 if quick else 2048)
    if view: import view4; view4.show(B, st, out, id, view, shots)
    return allp
def headwear(fn, part):
    def f(T):
        y = fn(T.P, T.N, np.stack([T.u, T.v], 1)) if callable(fn) else fn; p = Q.Paint(T, '#808080')
        for k, a in (('color', 'col'), ('col', 'col'), ('rough', 'rough'), ('metal', 'metal'), ('height', 'h'), ('glow', 'glow')):
            if k in y: v = np.asarray(y[k], float); setattr(p, a, np.broadcast_to(v, getattr(p, a).shape).copy())
        return p
    return f
if __name__ == '__main__':
    A = argparse.ArgumentParser(); A.add_argument('id'); A.add_argument('--out', default='/home/user/home/media/kumite'); A.add_argument('--size', type=int, default=2048); A.add_argument('--quick', action='store_true'); A.add_argument('--nohead', action='store_true'); A.add_argument('--view'); A.add_argument('--shots'); a = A.parse_args(); import build as M; M.build(a.id, a.out, a.size, a.quick, not a.nohead, a.view, a.shots)
