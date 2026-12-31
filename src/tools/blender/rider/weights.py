"""Which bone moves which point, and by how much. The order of the bones is that of BLENDER.md. Numpy only; the space is the game's."""
import numpy as np; import body as B
SIDE = ['thigh', 'knee', 'shin', 'hock', 'foot', 'toes', 'upper', 'elbow', 'fore']; BONES = ['pelvis', 'waist', 'chest', 'neck', 'head'] + [f'{n}.{s}' for s in 'LR' for n in SIDE] + ['hand.L', 'hand.R']; I = {n: i for i, n in enumerate(BONES)}
def up(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def three(x, mid, half, soft):
    """before, the helper on the joint, after; x grows towards 'before'"""
    a = up(mid + half - soft, mid + half + soft, x); c = 1 - up(mid - half - soft, mid - half + soft, x); return a, 1 - a - c, c
def weights(P, F, part, rounds=10):
    """P points, F faces, part = suit, glove or boot"""
    n = len(P); W = np.zeros((n, 25), np.float64); R = P[:, 0] >= 0; A = P.copy(); A[:, 0] = np.abs(A[:, 0]); x, y, z = A.T; J = B.J
    def put(name, w):
        for s, m in (('R', R), ('L', ~R)): W[m, I[f'{name}.{s}']] += (w if np.ndim(w) else np.full(n, w))[m]
    def leg(w): a, k, c = three(y, J['knee'][1], 0.045, 0.045); s, h, f = three(y - 0.55 * np.clip(z - 0.02, -0.12, 0.08), J['ankle'][1] + 0.01, 0.022, 0.025); put('thigh', w * a); put('knee', w * k); put('shin', w * c * s); put('hock', w * c * h); t = up(-0.095, -0.135, z) * up(0.09, 0.05, y); put('foot', w * c * f * (1 - t)); put('toes', w * c * f * t)
    e = J['elbow']; ax = B.unit(J['elbow'] - J['shoulder']); along = (A - J['shoulder']) @ ax                       # metres down the upper arm
    def arm(w): a, k, c = three(-((A - e) @ B.unit(J['wrist'] - J['shoulder'])), 0, 0.034, 0.036); put('upper', w * a); put('elbow', w * k); put('fore', w * c)
    if part == 'suit':
        dA, dT, dL = B.arm(A), B.trunk(P), B.leg(A); wa = up(-0.012, 0.022, dT - dA) * up(-0.035, 0.065, along + 0.25 * (x - 0.182)); wa = np.where(y < 1.2, up(-0.004, 0.004, dT - dA), wa); arm(wa)
        line = 0.905 + np.where(z < 0, 0.42, 0.10) * np.minimum(x, 0.17) - 0.02 * (z > 0); wl = (1 - up(line - 0.075, line + 0.065, y)) * (1 - wa); leg(wl); mid = up(-0.05, 0.05, P[:, 0])
        w = 1 - wa - wl; p = 1 - up(1.00, 1.09, y); c = up(1.07, 1.19, y); h = up(1.515, 1.56, y); k = up(1.475, 1.525, y) * (1 - h) * 0.9; W[:, I['pelvis']] += w * p; W[:, I['waist']] += w * (1 - p) * (1 - c); r = w * (1 - p) * c; W[:, I['head']] += r * h * 0.7; W[:, I['neck']] += r * (k + h * 0.3); W[:, I['chest']] += r * (1 - k - h)
        # in the middle both legs have a say, else the crotch tears
        close = np.exp(-(x / 0.022) ** 2) * 0.5
        for q in SIDE[:1]: a, b = I[q + '.L'], I[q + '.R']; own, oth = np.where(R, W[:, b], W[:, a]), None; W[:, a], W[:, b] = np.where(R, own * close, own * (1 - close)), np.where(R, own * (1 - close), own * close)
    elif part == 'glove':
        t = (A - J['wrist']) @ B.unit(J['fist'] - J['wrist']); g = up(-0.020, 0.026, t); arm(1 - g)
        for s, m in (('R', R), ('L', ~R)): W[m, I[f'hand.{s}']] += g[m]
    else: leg(np.ones(n))
    if part == 'suit' and rounds:  # the skin passes on what it does to its neighbours: nothing folds sharply
        E = np.concatenate([np.stack([f, np.roll(f, -1)], 1) for f in F]); a, b = E.T; deg = np.zeros(n); np.add.at(deg, a, 1); np.add.at(deg, b, 1)
        pit = 1 - up(0.05, 0.13, np.linalg.norm((A - np.array([0.168, 1.30, 0.015])) * np.array([1.0, 0.8, 0.7]), axis=1))  # under the arm chest and arm lie close together: there it takes many more rounds
        for r in range(rounds + 60): N = np.zeros_like(W); np.add.at(N, a, W[b]); np.add.at(N, b, W[a]); m = 0.5 if r < rounds else (0.5 * pit)[:, None]; W = (1 - m) * W + m * N / np.maximum(deg, 1)[:, None]
    least = -np.sort(-W, 1)[:, 3:4]; W = np.where(W >= least, W, 0); W[W < 0.004] = 0; k = (W > 0).sum(1) > 4
    for i in np.where(k)[0]: W[i, np.argsort(-W[i])[4:]] = 0
    return W / W.sum(1, keepdims=True)
def borrow(P, Q, F, W):
    """what lies on the suit moves as the suit does under it: from the three nearest points of the net"""
    out = np.zeros((len(P), 25))
    for i, p in enumerate(P):
        d = np.linalg.norm(Q - p, axis=1); k = np.argpartition(d, 3)[:3]; A = np.stack([Q[k[1]] - Q[k[0]], Q[k[2]] - Q[k[0]]], 1); t = np.linalg.lstsq(A, p - Q[k[0]], rcond=None)[0]; w = np.clip([1 - t.sum(), *t], 0, 1); w = w / w.sum(); out[i] = w @ W[k]; least = np.sort(out[i])[-4]; out[i][out[i] < least] = 0; order = np.argsort(-out[i]); out[i][order[4:]] = 0
    return out / out.sum(1, keepdims=True)
def bend(P, W, M):
    """M = 25 matrices, 4 x 4"""
    H = np.concatenate([P, np.ones((len(P), 1))], 1); return np.einsum('nb,bij,nj->ni', W, M, H)[:, :3]
