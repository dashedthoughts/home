"""The skin of a solid that was asked on a grid. Each cell is cut into six pyramids that fit those of its neighbours, so the skin has no hole and no edge with more than two faces, also where fingers touch."""
import numpy as np
CORNER = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]])
TETS = [(0, 1, 3, 7), (0, 3, 2, 7), (0, 2, 6, 7), (0, 6, 4, 7), (0, 4, 5, 7), (0, 5, 1, 7)]
def skin(F, at, step):
    """-> points, triangles; the outside is where F > 0"""
    F = np.where(np.abs(F) < step * 1e-3, step * 1e-3, F); s = F.shape; I = F > 0; c = np.zeros(tuple(n - 1 for n in s), np.uint8)
    for x, y, z in CORNER: c += I[x:s[0] - 1 + x, y:s[1] - 1 + y, z:s[2] - 1 + z]
    cell = np.argwhere((c > 0) & (c < 8)); flat = lambda q: (q[..., 0] * s[1] + q[..., 1]) * s[2] + q[..., 2]; ids = flat(cell[:, None] + CORNER[None]); val = F.ravel(); tri = []; way = []; xyz = lambda q: np.stack(np.unravel_index(q, s), -1).astype(np.float64)
    def side(w, o): p = xyz(w); return (p * o[..., None]).sum(1) / o.sum(1)[:, None] - (p * ~o[..., None]).sum(1) / (~o).sum(1)[:, None]  # from the middle of the inner corners to that of the outer ones
    for t in TETS:
        v = ids[:, list(t)]; out = val[v] > 0; n = out.sum(1)
        for lone, k in ((True, 1), (False, 3)):
            w = v[n == k]; o = out[n == k] == lone
            if len(w): i = np.argmax(o, 1); r = np.arange(len(w)); rest = np.array([[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]])[i]; a = w[r, i]; tri.append(np.stack([np.stack([a, w[r, rest[:, j]]], 1) for j in range(3)], 1)); way.append(side(w, out[n == k]))
        w = v[n == 2]; o = out[n == 2]
        if len(w): q = np.argsort(~o, 1, kind='stable'); r = np.arange(len(w)); a, b, c_, d = (w[r, q[:, j]] for j in range(4)); e = [np.stack(p, 1) for p in ((a, c_), (a, d), (b, d), (b, c_))]; tri += [np.stack([e[0], e[1], e[2]], 1), np.stack([e[0], e[2], e[3]], 1)]; way += [side(w, o)] * 2
    E = np.sort(np.concatenate(tri), 2).reshape(-1, 2); key, inv = np.unique(E[:, 0] * int(np.prod(s)) + E[:, 1], return_inverse=True); a, b = key // int(np.prod(s)), key % int(np.prod(s)); place = lambda q: np.stack(np.unravel_index(q, s), 1).astype(np.float64)
    k = val[a] / (val[a] - val[b]); P = place(a) + (place(b) - place(a)) * k[:, None]; T = inv.reshape(-1, 3)
    wrong = (np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * np.concatenate(way)).sum(1) < 0; T[wrong] = T[wrong][:, ::-1]  # all turned to the outside
    return (P * step + np.array(at)).astype(np.float32), T
if __name__ == '__main__':
    n = 40; g = np.stack(np.meshgrid(*[np.linspace(-1, 1, n)] * 3, indexing='ij'), -1); F = np.minimum(np.linalg.norm(g - (0.3, 0, 0), axis=-1), np.linalg.norm(g + (0.3, 0, 0), axis=-1)) - 0.5; P, T = skin(F.astype(np.float32), (-1, -1, -1), 2 / (n - 1))
    e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); _, c = np.unique(e, axis=0, return_counts=True); vol = np.einsum('ij,ij->i', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum() / 6; want = 4 / 3 * np.pi * 0.125 * 2 - 2 * np.pi * 0.2 ** 2 * (0.5 - 0.2 / 3)
    _, d = np.unique(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=0, return_counts=True); assert (d == 1).all(); print('points', len(P), 'triangles', len(T), 'every edge has two faces:', bool((c == 2).all()), 'volume', round(float(vol), 4), 'of', round(want, 4)); assert (c == 2).all() and abs(vol / want - 1) < 0.02
