"""The sculpted man brought into the rest pose of our skeleton, and asked for his distance on a grid: blender -b --factory-startup --python man.py -- <out>  (reads base.npz, writes man.npz)
Everything for the right half; he is the same on both sides."""
import numpy as np, os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import body as B
T0 = time.time(); OUT = os.path.abspath(sys.argv[-1]); WOMAN = 'woman' in sys.argv; d = np.load(OUT + '/base.npz'); P, T = d['P'].astype(np.float64), d['T']; side = np.where(P[:, 0] < 0, -1.0, 1.0); A = P * np.stack([side, side * 0 + 1, side * 0 + 1], 1); x, y, z = A.T
# where the joints are as the sculptor left him or her, and where ours are
OLD = {k: np.array(v) for k, v in dict(hip=(0.098, 0.835, 0.0), knee=(0.146, 0.452, 0.024), ankle=(0.181, 0.076, 0.062), shoulder=(0.176, 1.335, 0.012), elbow=(0.292, 1.083, 0.024), wrist=(0.362, 0.866, -0.060)).items()}; NEW = {k: v.astype(np.float64) for k, v in B.J.items()}
if WOMAN: OLD = {k: np.array(v) for k, v in dict(hip=(0.090, 0.820, 0.004), knee=(0.105, 0.455, 0.004), ankle=(0.126, 0.076, 0.036), shoulder=(0.160, 1.318, 0.016), elbow=(0.236, 1.070, 0.030), wrist=(0.342, 0.858, -0.034)).items()}
PIT = (0.147, 1.215, 0.20) if WOMAN else (0.186, 1.235, 0.30)  # the pit of the arm, and how the gap beside it widens downwards
up = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def limb(a, b, wide, shift=(0, 0, 0)):
    """a straight piece from joint to joint: turned, made as long as ours, and as thick as asked"""
    p, q, P2, Q2 = OLD[a], OLD[b], NEW[a], NEW[b]; u, v = q - p, Q2 - P2; L, M = np.linalg.norm(u), np.linalg.norm(v); u, v = u / L, v / M; c = np.cross(u, v); K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); R = np.eye(3) + K + K @ K / (1 + u @ v)
    r = A - p; t = (r @ u)[:, None]; return ((r - t * u) * wide + t * u * M / L) @ R.T + P2 + np.array(shift)
# the trunk: height by landmarks (crotch, hip, navel, armpit, top of the shoulder, neck, top of the head), depth moved so that his middle is ours
H = np.array([(0.0, 0.10), (0.755, 0.882), (0.835, 0.945), (1.015, 1.100), (1.240, 1.345), (1.375, 1.468), (1.440, 1.535), (1.684, 1.795)]); H = np.array([(0.0, 0.10), (0.762, 0.884), (0.820, 0.945), (1.050, 1.165), (1.215, 1.342), (1.360, 1.462), (1.410, 1.530), (1.641, 1.790)]) if WOMAN else H; Y = np.interp(y, H[:, 0], H[:, 1]); near = (x < 0.05)
ys = np.linspace(0.80, 1.50, 60); mid = np.array([(lambda q: (q.min() + q.max()) / 2)(z[(x < 0.02 if WOMAN else near) & (np.abs(y - v) < 0.012)]) for v in ys]); TR = np.array([(r[0], (r[3] - r[2]) / 2) for r in B.TRUNK]); want = np.interp(np.interp(ys, H[:, 0], H[:, 1]), TR[:, 0], TR[:, 1]); s = np.convolve(np.pad(want - mid, 6, 'edge'), np.ones(13) / 13, 'valid')
wx = np.interp(Y, [0.88, 0.95, 1.10, 1.25, 1.36, 1.47], [0.98, 0.98, 0.95, 0.98, 1.00, 1.02]); wx = np.interp(Y, [0.88, 0.95, 1.10, 1.17, 1.30, 1.36, 1.47], [1.02, 1.03, 1.05, 1.07, 1.05, 1.06, 1.03]) if WOMAN else wx; trunk = np.stack([x * wx, Y, z * (1.02 if WOMAN else 0.97) + np.interp(y, ys, s)], 1)
e = OLD['elbow'] - OLD['shoulder']; L = np.linalg.norm(e); along = (A - OLD['shoulder']) @ (e / L); gap = x - (PIT[0] + PIT[2] * (PIT[1] - y)) - WOMAN * 0.9 * np.maximum(-z - 0.030, 0); wa = up(-0.055, 0.075, along) * np.where(y < PIT[1], up(-0.012, 0.012, gap), up(-0.06 - 0.5 * (y - PIT[1]), 0.02, gap)) # arm or trunk
fore = up(-0.045, 0.045, (A - OLD['elbow']) @ B.unit(OLD['wrist'] - OLD['shoulder'])); arm = limb('shoulder', 'elbow', 1.0) * (1 - fore)[:, None] + limb('elbow', 'wrist', 1.02) * fore[:, None]
wl = (1 - up(-0.085, 0.055, y - 0.80 - 0.45 * np.minimum(x, 0.17) * (z < 0) - 0.12 * np.minimum(x, 0.17))) * (1 - wa); shin = 1 - up(-0.05, 0.05, y - OLD['knee'][1]); leg = limb('hip', 'knee', 1.0) * (1 - shin)[:, None] + limb('knee', 'ankle', 1.03) * shin[:, None]
Q = trunk * (1 - wa - wl)[:, None] + arm * wa[:, None] + leg * wl[:, None]; Q[np.abs(P[:, 0]) < 1e-5, 0] = 0; Q[:, 0] = np.where(side > 0, np.maximum(Q[:, 0], 0), -np.maximum(Q[:, 0], 0))
far = (A - OLD['elbow']) @ B.unit(OLD['wrist'] - OLD['elbow']) - np.linalg.norm(OLD['wrist'] - OLD['elbow']); T = T[(np.where(wa > 0.5, far, -1.0)[T] < 0.012).all(1)]  # the hands go: the gloves have their own, and open fingers hang beside the thigh
seen = set(map(tuple, np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]).tolist())); rim = np.array([(b, a) for a, b in seen if (b, a) not in seen and abs(P[a, 0]) > 0.2])  # a lid on each open wrist, else nobody knows what is inside
for k in (rim[P[rim[:, 0], 0] > 0], rim[P[rim[:, 0], 0] < 0]): T = np.vstack([T, np.c_[k, np.full(len(k), len(Q))]]).astype(np.int32); Q = np.vstack([Q, Q[k[:, 0]].mean(0)]); wa = np.append(wa, 1.0)
from mathutils.bvhtree import BVHTree; from mathutils import Vector
step = 0.005; box = ((-0.02, 0.44), (0.12, 1.70), (-0.36, 0.36)); ax = [np.arange(a, b, step) for a, b in box]; shape = tuple(len(a) for a in ax); from cover import sample
def grid(T):
    """first roughly, every fourth point; then all points that can be within 5 cm of him"""
    tree = BVHTree.FromPolygons(Q.tolist(), T.tolist())
    def ask(p): p = Vector(p); c, n, _, r = tree.find_nearest(p); return r if (p - c).dot(n) >= 0 else -r
    ro = [a[::4] for a in ax]; C = np.array([ask(p) for p in np.stack(np.meshgrid(*ro, indexing='ij'), -1).reshape(-1, 3).tolist()], np.float32).reshape([len(a) for a in ro]); G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32)
    F = sample(C, G[0], step * 4, G); m = np.abs(F) < 0.055; F[m] = [ask(p) for p in G[m].tolist()]; return F.reshape(shape).astype(np.float32)
at = np.array([a[0] for a in ax], np.float32); F = grid(T); body = grid(T[wa[T].mean(1) < 0.5])  # him whole, and him without arms: big balls must not touch the arms
np.savez_compressed(OUT + '/man.npz', F=F, body=body, at=at, step=step, P=Q.astype(np.float32), T=T.astype(np.int32)); print('MAN grid', shape, round(time.time() - T0, 1), 's')
