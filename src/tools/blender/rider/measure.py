"""His sizes in numbers, before anybody draws him: python measure.py. Beside each the size I aimed at: a lean man of about 68 kg, plus some 5 mm of leather all round."""
import numpy as np, sys, time
import body as B
def ring(f, c, u, v, n=120, far=0.26):
    c, u, v = (np.asarray(a, np.float32) for a in (c, u, v)); r = np.arange(0.002, far, 0.001, dtype=np.float32); a = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
    P = (c + r[:, None, None] * D[None]).reshape(-1, 3).astype(np.float32); d = f(P).reshape(len(r), n); hit = np.argmax(d > 0, 0); hit = np.where((d > 0).any(0), hit, len(r) - 1); R = r[hit]; Q = np.stack([R * np.cos(a), R * np.sin(a)], 1); return Q, float(np.linalg.norm(Q - np.roll(Q, 1, 0), axis=1).sum())
def across(f, joint_a, joint_b, t): a, b = B.J[joint_a], B.J[joint_b]; w = B.unit(b - a); x = B.unit(np.array([1, 0, 0]) - w * w[0]); return ring(f, a + (b - a) * t, x, np.cross(w, x))
ROWS = []
def say(name, got, aim, tol=0.05): ROWS.append((name, got, aim, abs(got / aim - 1) <= tol)); print(f'{name:38s} {got * 100:6.1f} cm   aim {aim * 100:5.1f}   {"" if ROWS[-1][3] else "<<< " + format((got / aim - 1) * 100, "+.0f") + " %"}')
body = lambda P: np.minimum(B.suit(P), 1); bare = lambda P: B.trunk(P, 'bare')
for name, y, z, aim in (('chest, girth', 1.31, 0, 0.99), ('waist, girth', 1.09, 0, 0.80), ('hips, girth', 0.925, 0.02, 0.98)):
    Q, g = ring(bare, (0, y, z), (1, 0, 0), (0, 0, 1)); say(name, g, aim); w, dp = np.ptp(Q[:, 0]), np.ptp(Q[:, 1]); say(f'   {name.split(",")[0]} width', w, {'chest': 0.355, 'waist': 0.29, 'hips': 0.35}[name.split(',')[0]]); say(f'   {name.split(",")[0]} depth', dp, {'chest': 0.245, 'waist': 0.2, 'hips': 0.255}[name.split(',')[0]])
P = np.stack(np.meshgrid(np.arange(0, 0.32, 0.001), np.arange(1.30, 1.46, 0.004), [0.012], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); d = B.arm(P); say('shoulders, over the armour', 2 * float(P[d < 0, 0].max()), 0.515)
for name, f, a, b, t, aim in (('thigh, high', B.leg, 'hip', 'knee', 0.18, 0.565), ('thigh, middle', B.leg, 'hip', 'knee', 0.5, 0.50), ('knee with its armour', B.leg, 'knee', 'ankle', 0, 0.40), ('calf', B.leg, 'knee', 'ankle', 0.27, 0.385), ('upper arm', B.arm, 'shoulder', 'elbow', 0.45, 0.325), ('elbow with its armour', B.arm, 'shoulder', 'elbow', 1.0, 0.315), ('forearm', B.arm, 'elbow', 'wrist', 0.24, 0.295), ('glove at the wrist', B.glove, 'elbow', 'wrist', 0.96, 0.235), ('boot at the ankle', B.boot, 'knee', 'ankle', 0.84, 0.295)): say(name + ', girth', across(f, a, b, t)[1], aim)
Q, g = ring(bare, (0, 1.53, 0.005), (1, 0, 0), (0, 0, 1)); say('collar, girth', g, 0.39)
t0 = time.time(); step = 0.008; V = {}
for n, (f, _) in B.PARTS.items(): F, at = B.field(f, step); V[n] = F
whole = np.minimum.reduce(list(V.values())); x = at[0] + step * np.arange(whole.shape[0]); w = np.where(x > step / 2, 2, np.where(np.abs(x) <= step / 2, 1, 0)); vol = float(((whole < 0).sum((1, 2)) * w).sum()) * step ** 3
say('volume, as the side of a cube', vol ** (1 / 3), 0.0705 ** (1 / 3), 0.02); print(f'{vol * 1000:.1f} litres without the head; one part closed: {[n for n, a in V.items()]}, grid {whole.shape}, {time.time() - t0:.1f} s')
IN = np.argwhere(whole < 0); lo, hi = IN.min(0), IN.max(0); print('reaches: x to %.3f, y %.3f to %.3f, z %.3f to %.3f' % (at[0] + hi[0] * step, at[1] + lo[1] * step, at[1] + hi[1] * step, at[2] + lo[2] * step, at[2] + hi[2] * step))
z = lambda y, s: next((k for k in np.arange(0.3, -0.02, -0.001) if bare(np.array([[0.0 if s > 0 or True else 0, y, k * s]], np.float32))[0] < 0), 0)
print('side view, y: front | back (cm, on the middle line, without the hump)'); print('  '.join(f'{y:.2f}: {z(y, -1) * 100:.1f}|{z(y, 1) * 100:.1f}' for y in (0.9, 0.97, 1.03, 1.09, 1.15, 1.22, 1.29, 1.36, 1.42, 1.47, 1.53)))
print('OUTLINE from behind, half width of the trunk alone at each height (cm):', '  '.join(f'{y:.2f}:{ring(bare, (0, y, 0.02), (1, 0, 0), (0, 0, 1), 72)[0][:, 0].max() * 100:.1f}' for y in np.arange(0.9, 1.46, 0.05)))
sys.exit(0 if all(r[3] for r in ROWS) else 2)
