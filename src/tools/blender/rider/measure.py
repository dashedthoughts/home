"""His sizes in numbers, before anybody draws him: python measure.py. Beside each the size I aimed at: a lean man of about 68 kg, plus some 5 mm of leather all round."""
import numpy as np, sys, time
import body as B
def ring(f, c, u, v, n=120, far=0.26):
    c, u, v = (np.asarray(a, np.float32) for a in (c, u, v)); r = np.arange(0.002, far, 0.001, dtype=np.float32); a = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
    P = (c + r[:, None, None] * D[None]).reshape(-1, 3).astype(np.float32); d = f(P).reshape(len(r), n); hit = np.argmax(d > 0, 0); hit = np.where((d > 0).any(0), hit, len(r) - 1); R = r[hit]; Q = np.stack([R * np.cos(a), R * np.sin(a)], 1); return Q, float(np.linalg.norm(Q - np.roll(Q, 1, 0), axis=1).sum())
def across(f, joint_a, joint_b, t): a, b = B.J[joint_a], B.J[joint_b]; w = B.unit(b - a); x = B.unit(np.array([1, 0, 0]) - w * w[0]); return ring(f, a + (b - a) * t, x, np.cross(w, x))
ROWS = []
def say(name, got, aim, tol=0.04): ROWS.append((name, got, aim, abs(got / aim - 1) <= tol)); print(f'{name:38s} {got * 1000:6.0f} mm   aim {aim * 1000:5.0f}   {"" if ROWS[-1][3] else "<<< " + format((got / aim - 1) * 100, "+.0f") + " %"}')
bare = lambda P: B.trunk(P, 'bare'); low = lambda P: np.minimum(B.trunk(P, 'bare'), np.minimum(B.leg(np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)), 1))
def size(name, f, c, w, dp, x=(1, 0, 0), v=(0, 0, 1)): Q, g = ring(f, c, x, v); say(name + ', width', np.ptp(Q[:, 0]), w); say(name + ', depth', np.ptp(Q[:, 1]), dp)
size('collar', bare, (0, 1.545, 0.005), 0.128, 0.134); size('chest under the armpit', bare, (0, 1.350, 0), 0.356, 0.228); size('waist', bare, (0, 1.105, 0), 0.286, 0.203); size('hips', low, (0, 0.931, 0.01), 0.336, 0.222)
for n, f, y, c, w, dp in (('thigh, top', B.leg, 0.870, (0.088, 0), 0.172, 0.186), ('thigh, half way', B.leg, 0.710, (0.09, 0), 0.156, 0.174), ('thigh, above the knee', B.leg, 0.585, (0.092, 0), 0.120, 0.129), ('below the knee', B.leg, 0.455, (0.1, 0), 0.104, 0.116), ('calf', B.leg, 0.385, (0.1, 0.01), 0.117, 0.126), ('boot, ankle', B.boot, 0.150, (0.106, 0), 0.082, 0.100), ('upper arm', B.arm, 1.260, (0.23, 0.02), 0.094, 0.110), ('forearm', B.arm, 1.095, (0.275, 0.02), 0.098, 0.088)): size(n, f, (c[0], y, c[1]), w, dp)
P = np.stack(np.meshgrid(np.arange(0, 0.32, 0.001), np.arange(1.385, 1.46, 0.004), [0.012], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); d = B.arm(P); say('shoulders over the deltoids', 2 * float(P[d < 0, 0].max()), 0.50)
t0 = time.time(); step = 0.008; V = {}
for n, (f, _) in B.PARTS.items(): F, at = B.field(f, step); V[n] = F
whole = np.minimum.reduce(list(V.values())); x = at[0] + step * np.arange(whole.shape[0]); w = np.where(x > step / 2, 2, np.where(np.abs(x) <= step / 2, 1, 0)); vol = float(((whole < 0).sum((1, 2)) * w).sum()) * step ** 3
say('volume, as the side of a cube', vol ** (1 / 3), 0.0705 ** (1 / 3), 0.03); print(f'{vol * 1000:.1f} litres without the head; one part closed: {[n for n, a in V.items()]}, grid {whole.shape}, {time.time() - t0:.1f} s')
IN = np.argwhere(whole < 0); lo, hi = IN.min(0), IN.max(0); print('reaches: x to %.3f, y %.3f to %.3f, z %.3f to %.3f' % (at[0] + hi[0] * step, at[1] + lo[1] * step, at[1] + hi[1] * step, at[2] + lo[2] * step, at[2] + hi[2] * step))
z = lambda y, s: next((k for k in np.arange(0.3, -0.02, -0.001) if bare(np.array([[0.0 if s > 0 or True else 0, y, k * s]], np.float32))[0] < 0), 0)
print('side view, y: front | back (cm, on the middle line, without the hump)'); print('  '.join(f'{y:.2f}: {z(y, -1) * 100:.1f}|{z(y, 1) * 100:.1f}' for y in (0.9, 0.97, 1.03, 1.09, 1.15, 1.22, 1.29, 1.36, 1.42, 1.47, 1.53)))
sys.exit(0 if all(r[3] for r in ROWS) else 2)
