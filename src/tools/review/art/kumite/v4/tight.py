"""a tidier atlas for every costume: the islands Blender has cut, packed closer, so that the same 2048 square holds more cloth"""
import numpy as np
MX = np.maximum
def tight(out, rects, G=400, pad=1):
    """lays the islands of the atlas closer together than Blender's packer does: largest first, each at the lowest free place, upright or on its side, at the largest common scale that still fits"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.ndimage import binary_dilation; from scipy.fft import rfft2, irfft2; import paint4
    isl = []
    for j, u in enumerate(out):
        n = len(u); _, inv = np.unique(np.round(u.reshape(-1, 2) * 65535).astype(int), axis=0, return_inverse=True); c = inv.reshape(-1, 3); m = c.max() + 1; g = coo_matrix((np.ones(n * 2), (np.r_[c[:, 0], c[:, 1]], np.r_[c[:, 1], c[:, 2]])), (m, m)); l = connected_components(g, False)[1][c[:, 0]]
        for k in np.unique(l): t = np.where(l == k)[0]; isl.append((j, t, u[t]))
    for j, r in enumerate(rects): isl.append((-1 - j, None, np.array([[[r[0], r[1]], [r[2], r[1]], [r[2], r[3]]], [[r[0], r[1]], [r[2], r[3]], [r[0], r[3]]]])))
    isl = [(j, t, q - q.reshape(-1, 2).min(0)) for j, t, q in isl]; ext = [q.reshape(-1, 2).max(0) for *_, q in isl]; order = np.argsort([-(e[0] * e[1]) ** .5 - e.max() * .6 for e in ext]); raster = paint4.raster
    def shape(q, s, turn): # a quarter turn keeps the picture the right way round: (u, v) -> (h - v, u)
        q = q * s; q = np.stack([q[..., 1].max() - q[..., 1], q[..., 0]], -1) if turn else q; w, h = (np.ceil(q.reshape(-1, 2).max(0) * G) + 2 * pad + 1).astype(int); S = max(w, h); ids, _ = raster((q.reshape(-1, 2) * G + pad) / S, np.arange(len(q) * 3).reshape(-1, 3), S); return q, binary_dilation(ids >= 0, np.ones((3, 3)), iterations=pad)[:h, :w]
    def lay(s):
        full = np.zeros((G, G), np.float32); F = None; res = {}
        for i in order:
            j, t, q = isl[i]; best = None
            for turn in ((0,) if j < 0 else (0, 1)):
                p, m = shape(q, s, turn); h, w = m.shape
                if h > G or w > G: continue
                if F is None: F = rfft2(full, (2 * G, 2 * G))
                K = irfft2(F * np.conj(rfft2(m.astype(np.float32), (2 * G, 2 * G))), (2 * G, 2 * G))[:G - h + 1, :G - w + 1]; y, x = np.where(K < .5)
                if len(y): k = np.argmin((y + h) * 1. + x * .02); c = (y[k] + h) + x[k] * .02; best = (c, x[k], y[k], p, m) if best is None or c < best[0] else best
            if best is None: return None
            _, x, y, p, m = best; full[y:y + m.shape[0], x:x + m.shape[1]] = MX(full[y:y + m.shape[0], x:x + m.shape[1]], m); F = None; res[i] = (p + (np.array([x, y]) + pad) / G)
        return res
    ar = sum(np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])).sum() / 2 for *_, q in isl); got = None; s = (.66 / ar) ** .5
    for _ in range(9):
        got = lay(s)
        if got is not None or s < 1.02: break
        s *= .965
    print(f'islands {len(isl)}, closer by {s:.2f}, cover {ar * s * s:.0%}, fits {got is not None}')
    if got is None: return out, rects
    out = [u.copy() for u in out]; rects = [list(r) for r in rects]
    for i, q in got.items():
        j, t, _ = isl[i]
        if j >= 0: out[j][t] = q
        else: a = q.reshape(-1, 2); rects[-1 - j] = [float(a[:, 0].min()), float(a[:, 1].min()), float(a[:, 0].max()), float(a[:, 1].max())]
    return out, rects
