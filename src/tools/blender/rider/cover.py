"""What is worn lies over the man, it does not follow every muscle: a ball of radius r rolls over him, and where it cannot get in, the leather bridges the hollow. r differs from place to place.
   python cover.py <out> leather|armour   (reads man.npz, writes cover-<kind>.npz: the distance from the bridged surface, right half). Numpy only."""
import numpy as np, sys, time
def sample(F, at, step, P):
    """the grid asked anywhere, soft between its points"""
    q = np.clip((P - at) / step, 0, np.array(F.shape, np.float32) - 1.001).astype(np.float32); i = q.astype(np.int32); f = q - i; R = F.ravel(); sy, sx = F.shape[2], F.shape[1] * F.shape[2]; k = i[:, 0] * sx + i[:, 1] * sy + i[:, 2]; a, b, c = f.T
    l = lambda o: R[k + o] * (1 - c) + R[k + o + 1] * c
    return (l(0) * (1 - b) + l(sy) * b) * (1 - a) + (l(sx) * (1 - b) + l(sx + sy) * b) * a
def soft(F, n=1):
    for _ in range(n):
        for ax in range(3): G = np.moveaxis(F, ax, 0); H = G.copy(); H[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; F = np.moveaxis(H, 0, ax)
    return F
up = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
BALL = dict(  # the ball: on the limbs, chest, belly and small of the back, seat, under the arm
    leather=dict(limb=0.055, chest=0.17, belly=0.17, seat=0.12, pit=0.026), armour=dict(limb=0.030, chest=0.05, belly=0.04, seat=0.06, pit=0.018), close=dict(limb=0.034, chest=0.140, belly=0.070, seat=0.110, pit=0.018))
def roll(F, at, step, r, m, G, alone, dirs):
    """the ball rolls: the bridged distance at the points m, r = its radius at each"""
    n = np.arange(dirs) + 0.5; t = np.pi * (1 + 5 ** 0.5) * n; c = 1 - 0.55 * n / dirs; s = np.sqrt(1 - c * c); D = np.stack([np.cos(t) * s, np.sin(t) * s, c], 1).astype(np.float32); P = G[m]; best = np.full(len(P), -9.0, np.float32); r = r[m][:, None]
    S = soft(F, 3); N = np.stack([g.ravel()[m] for g in np.gradient(S)], 1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); U = np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.9, np.array([[0, 1, 0]], np.float32), np.array([[1, 0, 0]], np.float32))); U /= np.linalg.norm(U, axis=1, keepdims=True); V = np.cross(N, U)  # only the side it can come from
    for d in D: q = (P + r * (U * d[0] + V * d[1] + N * d[2])).astype(np.float32); over = np.maximum(-q[:, 0], 0) * alone[m]; q[:, 0] = np.where(over > 0, 0, np.abs(q[:, 0])); best = np.maximum(best, sample(F, at, step, q) + over)
    out = F.copy().ravel(); out[m] = np.minimum(best - r[:, 0], out[m]); return out
def cover(F, body, at, step, kind, dirs=150):
    b = BALL[kind]; G = np.stack(np.meshgrid(*[at[k] + step * np.arange(F.shape[k]) for k in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); x, y, z = np.abs(G[:, 0]), G[:, 1], G[:, 2]
    alone = 1 - up(0.845, 0.895, y)  # below the crotch each leg has its own leather: the other one is not there for it
    trunk = up(0.93, 1.02, y) * (1 - up(1.42, 1.50, y)); r = b['limb'] + (b['belly'] - b['limb']) * trunk; r += (b['chest'] - r) * trunk * up(1.16, 1.26, y); seat = up(0.84, 0.90, y) * (1 - up(1.00, 1.06, y)); r += (b['seat'] - r) * seat
    whole = np.minimum(np.full(len(G), b['limb'], np.float32), b['pit']) * 1.0; whole[(y < 0.80) | ((y < 1.24) & (x > 0.24)) | (y > 1.42)] = b['limb']; whole[(y < 1.24) & (y > 0.80)] = np.minimum(whole[(y < 1.24) & (y > 0.80)], 0.016)
    ok = G[:, 0] >= -0.012; one = roll(F, at, step, whole, (np.abs(F.ravel()) < 0.04) & ok, G, alone, dirs); two = roll(body, at, step, r, (np.abs(body.ravel()) < 0.06) & ok & (y > 0.80) & (y < 1.52), G, alone, dirs)
    w = up(0.80, 0.86, y) * (1 - up(1.42, 1.50, y)) * (1 - up(0.150, 0.185, x) * up(1.12, 1.24, y)) * (1 - up(0.168, 0.182, x) * up(0.98, 1.02, y)); F2 = ((one + (np.minimum(one, two) - one) * w).reshape(F.shape)); W = (up(0.98, 1.06, y) * (1 - up(1.40, 1.50, y)) * (1 - up(0.14, 0.17, x)))
    if kind == 'close': K = up(0.79, 0.84, y) * (1 - up(0.93, 0.97, y)) * (1 - up(0.03, 0.07, x)); F2 = F2 + (soft(F2, 40) - F2) * K.reshape(F.shape)  # one smooth piece where the legs meet
    return soft(F2, 2) + (soft(F2, 14) - soft(F2, 2)) * W.reshape(F.shape) * {'leather': 1.0, 'close': 0.5}.get(kind, 0.0)  # thick hide has no ripples
if __name__ == '__main__':
    out, kind = sys.argv[1:3]; t = time.time(); d = np.load(out + '/man.npz'); F = cover(d['F'], d['body'], d['at'], float(d['step']), kind); np.savez_compressed(f'{out}/cover-{kind}.npz', F=F.astype(np.float32), at=d['at'], step=d['step']); print('COVER', kind, 'fills in at most', round(float((d['F'] - F)[d['F'] < 0.05].max()) * 1000), 'mm,', round(time.time() - t, 1), 's')
