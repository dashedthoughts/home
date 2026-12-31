"""The rider's body as a solid: for any point in space, how far it is from his surface (minus = inside). Only numpy, no Blender in here.
Metres, up is y, forward is -z, right is +x, the road is y = 0: the game's own space. Everything is drawn for the right side and mirrored.
He is one lean, trained man of 1.78 m and 70 kg in a leather race suit. Joints and sections are those of BODY.md (measured on 79 such men, plus the leather).
Three solids: the suit, the gloves, the boots. They overlap, so that each can have its own mesh and a clean rim."""
import numpy as np

J = dict(hip=(0.092, 0.945, 0), knee=(0.1, 0.505, -0.01), ankle=(0.106, 0.085, 0.014), ball=(0.118, 0, -0.115), toe=(0.12, 0.01, -0.22), heel=(0.106, 0, 0.085), root=(0, 0.945, 0), waist=(0, 1.07, 0.012), neck=(0, 1.495, 0.018),
         head=(0, 1.69, -0.014), shoulder=(0.182, 1.43, 0.014), elbow=(0.262, 1.153, 0.03), wrist=(0.312, 0.895, -0.01), fist=(0.318, 0.815, -0.016))
J = {k: np.array(v, np.float32) for k, v in J.items()}
GRIP = 0.017  # the bar he holds: 34 mm. Its middle is the joint `fist`, in the rest pose it runs from front to back
BOX = ((-0.012, 0.405), (-0.012, 1.608), (-0.245, 0.205))  # the right half, a little over the middle

# ---------------------------------------------------------------- tools
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def unit(v): v = np.asarray(v, np.float32); return v / np.linalg.norm(v)
def ball(P, c, r, turn=None):
    """an egg: middle, three half axes, turned by (about x, about y, about z) in degrees"""
    d = P - np.asarray(c, np.float32)
    if turn is not None: d = d @ rot(*turn)
    r = np.asarray(r, np.float32); a = np.linalg.norm(d / r, axis=1); b = np.linalg.norm(d / (r * r), axis=1)
    return a * (a - 1) / np.maximum(b, 1e-6)
def rot(x, y, z):
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(np.float32)
def rod(P, a, b, ra, rb):
    """a straight piece with a round end of its own size at each side"""
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def chain(P, pts, k=0.012):
    """a row of points with a thickness each: x, y, z, r"""
    out = None
    for p, q in zip(pts, pts[1:]): d = rod(P, p[:3], q[:3], p[3], q[3]); out = d if out is None else smin(out, d, k)
    return out
def curve(rows, n=240):
    """rows of numbers, the first says where along the length; a soft line through all of them"""
    R = np.asarray(rows, np.float64); t = R[:, 0]; T = np.linspace(t[0], t[-1], n); m = np.gradient(R, t, axis=0) if len(R) > 2 else np.repeat((R[1:] - R[:1]) / (t[1] - t[0]), 2, 0)
    i = np.clip(np.searchsorted(t, T, 'right') - 1, 0, len(t) - 2); h = t[i + 1] - t[i]; s = (T - t[i]) / h; s, h = s[:, None], h[:, None]
    V = (1 + 2 * s) * (1 - s) ** 2 * R[i] + s * (1 - s) ** 2 * h * m[i] + s * s * (3 - 2 * s) * R[i + 1] + s * s * (s - 1) * h * m[i + 1]; V[:, 0] = T; return V
def loft(t, u, v, rows, size=1.0):
    """a body along t. Each row: t, how far it reaches to +u, -u, +v, -v, how square it is (2 = round), and where its middle lies in u and v. size = metres for one t"""
    C = curve(rows); g = lambda i: np.interp(t, C[:, 0], C[:, i]).astype(np.float32); u, v = u - g(6), v - g(7); a, b, n = np.where(u > 0, g(1), g(2)), np.where(v > 0, g(3), g(4)), g(5)
    q = np.hypot(u, v); rho = np.maximum((np.abs(u) / a) ** n + (np.abs(v) / b) ** n, 1e-9) ** (1 / n); d = np.where(q < 1e-5, -np.minimum(a, b), q * (1 - 1 / rho))
    end = np.maximum(C[0, 0] - t, t - C[-1, 0]) * size; return np.where(end > 0, np.hypot(np.maximum(d, 0), end), np.maximum(d, end))  # both ends are flat
def bone(P, a, b, rows):
    """a limb from joint a to joint b, rows: t (0 at a, 1 at b), outer, inner, front, back, square, shift out, shift to the front"""
    a, b = J[a], J[b]; d = b - a; L = float(np.linalg.norm(d)); w = d / L; x = unit(np.array([1, 0, 0]) - w * w[0]); f = unit(np.cross(w, x)); f = f if f[2] < 0 else -f
    q = P - a; return loft((q @ w) / L, q @ x, q @ f, [(*r, 0, 0) if len(r) == 6 else r for r in rows], L)
def near(P, d, c, r, f):
    """only the points close to a small part are asked, the rest is far away anyway"""
    m = np.linalg.norm(P - np.asarray(c, np.float32), axis=1) < r; out = np.full(len(P), 1.0, np.float32)
    if m.any(): out[m] = f(P[m])
    return out

def edges(rows, square=2.15):
    """sections given by where their edges are: height, x outside, x inside, to the front, to the back -> rows for loft along y"""
    return [(y, (o - i) / 2, (o - i) / 2, (f + b) / 2, (f + b) / 2, square, (o + i) / 2, (f - b) / 2) for y, o, i, f, b in sorted(rows)]
def tube(P, rows, square=2.15): return loft(P[:, 1], P[:, 0], -P[:, 2], edges(rows, square))
def lip(P, d, top, soft): return smax(d, P[:, 1] - top, soft)  # a rim that is rounded off

# ---------------------------------------------------------------- the trunk: height, half width, front, back
TRUNK = [(0.872, 0.070, 0.060, 0.060), (0.900, 0.122, 0.084, 0.078), (0.943, 0.146, 0.093, 0.090), (1.000, 0.149, 0.097, 0.088), (1.055, 0.146, 0.101, 0.092), (1.105, 0.143, 0.105, 0.095), (1.158, 0.142, 0.109, 0.097), (1.230, 0.154, 0.112, 0.102), (1.300, 0.170, 0.112, 0.106),
         (1.355, 0.178, 0.109, 0.110), (1.400, 0.169, 0.103, 0.115), (1.440, 0.142, 0.083, 0.108), (1.475, 0.103, 0.068, 0.098), (1.505, 0.074, 0.060, 0.086), (1.545, 0.064, 0.062, 0.071), (1.592, 0.061, 0.063, 0.061)]
HUMP = [(1.195, 0.030, 0.02, 0.099), (1.250, 0.062, 0.02, 0.117), (1.320, 0.084, 0.02, 0.139), (1.400, 0.092, 0.02, 0.157), (1.460, 0.084, 0.02, 0.154), (1.510, 0.064, 0.02, 0.134), (1.548, 0.040, 0.02, 0.104)]
def trunk(P, part=None):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; A = np.stack([np.abs(x), y, z], 1); d = tube(A, [(y_, w, -w, f, b) for y_, w, f, b in TRUNK], 2.35)
    d = smin(d, chain(A, [(0.014, 1.522, 0.026, 0.026), (0.078, 1.494, 0.030, 0.029), (0.145, 1.470, 0.022, 0.034), (0.190, 1.448, 0.016, 0.034)], 0.03), 0.03)  # from half way up the neck in one slope to the shoulder
    d = smin(d, ball(A, (0.080, 1.360, -0.066), (0.090, 0.064, 0.044), (14, -10, -10)), 0.035)               # chest: a flat plate, no more
    d = smin(d, ball(A, (0.088, 1.372, 0.074), (0.058, 0.086, 0.040), (-8, 12, 10)), 0.035)                 # shoulder blade
    d = smin(d, chain(A, [(0.034, 0.990, 0.066, 0.024), (0.034, 1.110, 0.068, 0.028), (0.036, 1.250, 0.074, 0.028)], 0.02), 0.022)    # the two cords beside the spine
    d = smin(d, ball(A, (0.077, 0.928, 0.054), (0.080, 0.090, 0.070), (16, 0, 6)), 0.055)                    # seat
    d = smax(d, -rod(P, (0, 1.03, 0.114), (0, 1.22, 0.122), 0.016, 0.014), 0.035)                             # the furrow of the spine
    d = smax(d, -rod(P, (0, 0.905, 0.139), (0, 0.965, 0.130), 0.018, 0.006), 0.03)
    if part != 'bare': d = smin(d, tube(P, [(y_, w, -w, f, b) for y_, w, f, b in HUMP], 2.5), 0.022)          # the hump of the race suit: 4 to 5 cm, a long flat drop that runs out towards the neck
    return d

# ---------------------------------------------------------------- the arm in one piece: height, x outside, x inside, front, back
ARM = [(1.478, 0.190, 0.150, 0.012, 0.040), (1.464, 0.226, 0.130, 0.032, 0.058), (1.437, 0.249, 0.124, 0.047, 0.071), (1.400, 0.259, 0.130, 0.055, 0.079), (1.350, 0.264, 0.146, 0.051, 0.080), (1.300, 0.269, 0.167, 0.040, 0.079), (1.240, 0.283, 0.189, 0.029, 0.080), (1.190, 0.296, 0.208, 0.020, 0.076),
       (1.153, 0.305, 0.220, 0.015, 0.073), (1.095, 0.323, 0.227, 0.020, 0.062), (1.040, 0.331, 0.240, 0.027, 0.058), (0.980, 0.332, 0.260, 0.031, 0.042), (0.930, 0.337, 0.274, 0.033, 0.026), (0.895, 0.342, 0.282, 0.035, 0.016)]
def arm(P):
    d = tube(P, ARM); d = smin(d, near(P, d, (0.215, 1.425, 0.012), 0.18, lambda q: ball(q, (0.206, 1.418, 0.012), (0.047, 0.050, 0.060), (0, 0, -26))), 0.03)    # the shoulder and its armour
    e = J['elbow']; return smin(d, near(P, d, e, 0.17, lambda q: ball(q, e + np.array([0.006, 0.000, 0.026], np.float32), (0.032, 0.078, 0.024), (5, 20, -14))), 0.034)

# ---------------------------------------------------------------- the leg in one piece
LEG = [(1.060, 0.090, 0.060, 0.010, 0.000), (1.010, 0.128, 0.030, 0.060, 0.050), (0.943, 0.160, 0.008, 0.090, 0.088), (0.880, 0.170, 0.003, 0.099, 0.090), (0.800, 0.174, 0.010, 0.103, 0.080), (0.710, 0.168, 0.014, 0.098, 0.076), (0.630, 0.157, 0.021, 0.083, 0.066), (0.575, 0.151, 0.032, 0.068, 0.057), (0.521, 0.151, 0.046, 0.060, 0.052),
       (0.470, 0.153, 0.050, 0.050, 0.058), (0.410, 0.163, 0.048, 0.046, 0.079), (0.370, 0.161, 0.045, 0.043, 0.083), (0.300, 0.150, 0.054, 0.039, 0.066), (0.240, 0.143, 0.063, 0.036, 0.054), (0.200, 0.139, 0.069, 0.034, 0.048)]
def leg(P):
    d = tube(P, LEG); d = smin(d, near(P, d, (0.07, 0.6, -0.05), 0.2, lambda q: ball(q, (0.066, 0.606, -0.044), (0.030, 0.054, 0.032), (0, 0, -8))), 0.03)   # the muscle over the inside of the knee
    k = J['knee']; d = smin(d, near(P, d, k, 0.2, lambda q: ball(q, k + np.array([0.000, 0.010, -0.042], np.float32), (0.040, 0.082, 0.022), (-4, 0, 0))), 0.026)  # armour of the knee
    return smin(d, near(P, d, k, 0.2, lambda q: ball(q, k + np.array([0.046, 0.004, -0.018], np.float32), (0.017, 0.044, 0.032), (0, 24, 2))), 0.012)          # the slider on its outside

def suit(P):
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); B = A.copy(); B[:, 0] = -B[:, 0]; low = smin(leg(A), leg(B), 0.010); return smin(smin(trunk(P), low, 0.04), arm(A), 0.04)

# ---------------------------------------------------------------- the glove: a hand closed round the bar. Places from the middle of the bar: x out (the back of the hand), y up to the wrist, z to the back (the little finger)
def finger(z, long, r):
    """knuckle, two joints, tip: each at an angle round the bar, from the back of the hand over the front to the palm"""
    out = []
    for deg, far, thick in ((-8, 0.036, r + 0.0012), (74, 0.0365 * long, r + 0.0006), (146, 0.0325 * long, r), (196, 0.0295, r - 0.0008)):
        a = np.radians(deg); out.append((far * np.cos(a), -far * np.sin(a), z, thick))
    return out
FINGERS = [finger(-0.0325, 1.0, 0.0112), finger(-0.0108, 1.04, 0.0114), finger(0.0110, 1.0, 0.0110), finger(0.0315, 0.92, 0.0100)]
CUFF = [(0.62, 0.046, 0.045, 0.045, 0.045, 2.15), (0.70, 0.0445, 0.0425, 0.044, 0.044, 2.15), (0.84, 0.040, 0.037, 0.041, 0.040, 2.15), (0.95, 0.036, 0.033, 0.040, 0.038, 2.15), (1.02, 0.034, 0.031, 0.040, 0.038, 2.15)]
def hand(P, size=1.0):
    """the closed hand alone; the bar it holds stays 34 mm thick"""
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); q = (A - J['fist']) / size; m = np.linalg.norm(q, axis=1) < 0.17; e = np.full(len(P), 1.0, np.float32)
    if m.any():
        p = q[m]; h = chain(p, [(-0.004, 0.078, 0.004, 0.030), (0.012, 0.050, 0.000, 0.026)], 0.02)
        for f in FINGERS: h = smin(h, rod(p, (0.012, 0.056, f[0][2] * 0.62), f[0][:3], 0.017, 0.0135), 0.012)                                                                     # the bones of the hand
        h = smin(h, ball(p, (-0.006, 0.037, -0.030), (0.018, 0.030, 0.019), (0, 0, 14)), 0.014); h = smin(h, ball(p, (-0.004, 0.036, 0.026), (0.017, 0.032, 0.016), (0, 0, 8)), 0.014)  # the two pads of the palm
        f4 = None
        for f in FINGERS: c = chain(p, f, 0.004); f4 = c if f4 is None else smin(f4, c, 0.0025)
        h = smin(h, f4, 0.007); h = smin(h, chain(p, [(0.004, 0.058, -0.028, 0.0165), (-0.017, 0.034, -0.046, 0.0140), (-0.034, 0.006, -0.050, 0.0122), (-0.031, -0.018, -0.047, 0.0108)], 0.006), 0.009)  # the thumb, round the other way
        e[m] = smax(h, -(np.hypot(p[:, 0], p[:, 1]) - GRIP / size), 0.002)
    return e * size
def glove(P): A = P.copy(); A[:, 0] = np.abs(A[:, 0]); return smin(bone(A, 'elbow', 'wrist', CUFF), hand(P), 0.016)

# ---------------------------------------------------------------- the boot: a shaft to the middle of the shin, and a foot along z
SHAFT = [(0.330, 0.162, 0.043, 0.051, 0.082), (0.296, 0.157, 0.047, 0.047, 0.073), (0.240, 0.152, 0.055, 0.045, 0.063), (0.180, 0.149, 0.062, 0.046, 0.057), (0.120, 0.148, 0.064, 0.051, 0.061), (0.080, 0.146, 0.066, 0.056, 0.070), (0.050, 0.142, 0.070, 0.050, 0.070)]
#        -z      out    in     up     down   square  middle x, middle y
FOOT = [(-0.088, 0.024, 0.024, 0.030, 0.030, 2.4, 0.106, 0.034), (-0.070, 0.035, 0.034, 0.050, 0.046, 2.6, 0.106, 0.046), (-0.020, 0.038, 0.036, 0.062, 0.048, 2.6, 0.106, 0.048), (0.040, 0.040, 0.037, 0.048, 0.044, 2.6, 0.109, 0.044), (0.095, 0.049, 0.042, 0.034, 0.036, 2.7, 0.114, 0.036),
        (0.140, 0.051, 0.043, 0.028, 0.032, 2.7, 0.117, 0.032), (0.185, 0.042, 0.039, 0.022, 0.026, 2.6, 0.116, 0.028), (0.212, 0.026, 0.028, 0.014, 0.017, 2.4, 0.115, 0.026)]
def boot(P):
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); d = lip(A, tube(A, SHAFT), 0.312, 0.012); f = loft(-A[:, 2], A[:, 0], A[:, 1], FOOT); d = smin(d, f, 0.030)
    d = smin(d, near(A, d, J['ankle'], 0.12, lambda q: ball(q, (0.142, 0.092, 0.018), (0.014, 0.026, 0.024))), 0.012); d = smin(d, near(A, d, (0.1, 0.22, -0.04), 0.14, lambda q: ball(q, (0.104, 0.215, -0.040), (0.026, 0.085, 0.014), (3, 0, 0))), 0.012)
    s = loft(-A[:, 2], A[:, 0], A[:, 1], [(t, o + 0.005, i + 0.005, 0.011, 0.012, 3.2, cx, 0.011) for t, o, i, _, _, _, cx, _ in FOOT]); return smax(smin(d, s, 0.006), 0.0 - A[:, 1], 0.002)  # guards of ankle and shin; the sole stands out a little and is flat

PARTS = dict(suit=(suit, 'CLOTH'), glove=(glove, 'RUBBER'), boot=(boot, 'RUBBER'))
def field(f, step, box=BOX):
    """the solid asked on a grid: the grid, its corner and the step"""
    ax = [np.arange(a, b, step, dtype=np.float32) for a, b in box]; shape = tuple(len(a) for a in ax); out = np.empty(shape, np.float32); Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for i in range(0, shape[0], 8): xs = ax[0][i:i + 8]; P = np.stack([np.repeat(xs, Y.size), np.tile(Y.ravel(), len(xs)), np.tile(Z.ravel(), len(xs))], 1); out[i:i + 8] = f(P).reshape(len(xs), *Y.shape)
    return out, tuple(float(a[0]) for a in ax)
