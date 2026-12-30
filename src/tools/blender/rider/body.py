"""The rider's body as a solid: for any point in space, how far it is from his surface (minus = inside). Only numpy, no Blender in here.
Metres, up is y, forward is -z, right is +x, the road is y = 0: the game's own space. Everything is drawn for the right side and mirrored.
He is one lean, strong man in a leather race suit, a little under 1.75 m without boots and helmet. The joints are those of BLENDER.md and stay as they are.
Three solids: the suit, the gloves, the boots. They overlap, so that each can have its own mesh and a clean rim."""
import numpy as np

J = dict(hip=(0.092, 0.945, 0), knee=(0.1, 0.505, -0.01), ankle=(0.106, 0.085, 0.014), ball=(0.118, 0, -0.115), toe=(0.12, 0.01, -0.22), heel=(0.106, 0, 0.085), root=(0, 0.945, 0), waist=(0, 1.07, 0.012), neck=(0, 1.47, 0.018),
         head=(0, 1.668, -0.014), shoulder=(0.182, 1.405, 0.014), elbow=(0.262, 1.128, 0.03), wrist=(0.312, 0.87, -0.01), fist=(0.318, 0.79, -0.016))
J = {k: np.array(v, np.float32) for k, v in J.items()}
GRIP = 0.017  # the bar he holds: 34 mm. Its middle is the joint `fist`, in the rest pose it runs from front to back
BOX = ((-0.012, 0.405), (-0.012, 1.588), (-0.245, 0.205))  # the right half, a little over the middle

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

# ---------------------------------------------------------------- the trunk
#        y      half width x2   front  back   square  -    middle in z (minus = forward), written as v = forward
TRUNK = [(0.850, 0.128, 0.128, 0.078, 0.092, 2.3, 0, -0.012), (0.885, 0.156, 0.156, 0.092, 0.106, 2.35, 0, -0.012), (0.930, 0.170, 0.170, 0.098, 0.110, 2.4, 0, -0.012), (0.980, 0.168, 0.168, 0.100, 0.102, 2.4, 0, -0.009),
         (1.030, 0.154, 0.154, 0.099, 0.090, 2.35, 0, -0.005), (1.085, 0.145, 0.145, 0.102, 0.086, 2.3, 0, -0.003), (1.140, 0.145, 0.145, 0.106, 0.084, 2.3, 0, -0.003), (1.210, 0.155, 0.155, 0.114, 0.096, 2.35, 0, -0.005),
         (1.280, 0.164, 0.164, 0.117, 0.108, 2.4, 0, -0.008), (1.340, 0.166, 0.166, 0.112, 0.113, 2.4, 0, -0.012), (1.395, 0.156, 0.156, 0.094, 0.108, 2.3, 0, -0.018), (1.440, 0.118, 0.118, 0.074, 0.090, 2.15, 0, -0.022), (1.475, 0.076, 0.076, 0.062, 0.072, 2.0, 0, -0.022)]
def trunk(P, part=None):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; A = np.stack([np.abs(x), y, z], 1); d = loft(y, x, -z, TRUNK)
    d = smin(d, ball(A, (0.108, 1.265, 0.040), (0.066, 0.135, 0.062), (8, 0, -9)), 0.045)                   # the broad muscle down the side of the back: it makes the V
    d = smin(d, ball(A, (0.088, 1.345, 0.092), (0.050, 0.078, 0.030), (-10, 14, 10)), 0.03)                  # shoulder blade
    d = smin(d, chain(A, [(0.020, 1.500, 0.030, 0.030), (0.080, 1.456, 0.034, 0.034), (0.160, 1.428, 0.022, 0.034)], 0.02), 0.04)  # from the neck to the shoulder
    d = smin(d, chain(A, [(0.036, 0.975, 0.066, 0.026), (0.034, 1.090, 0.054, 0.030), (0.036, 1.230, 0.072, 0.028)], 0.02), 0.03)    # the two cords beside the spine
    d = smin(d, ball(A, (0.074, 1.322, -0.082), (0.078, 0.058, 0.034), (12, -14, -12)), 0.04)               # chest
    d = smin(d, ball(A, (0.083, 0.910, 0.078), (0.083, 0.095, 0.080), (14, 0, 8)), 0.045)                    # seat
    d = smax(d, -rod(P, (0, 1.02, 0.112), (0, 1.27, 0.133), 0.021, 0.018), 0.035)                             # the furrow of the spine
    d = smin(d, loft(y, x, -z, [(1.455, 0.068, 0.068, 0.060, 0.066, 2, 0, -0.016), (1.505, 0.061, 0.061, 0.060, 0.061, 2, 0, -0.009), (1.572, 0.061, 0.061, 0.062, 0.060, 2, 0, 0.000)]), 0.028)  # neck and collar, it closes under the helmet
    if part != 'bare': d = smin(d, chain(P, [(0, 1.262, 0.098, 0.018), (0, 1.335, 0.118, 0.040), (0, 1.415, 0.130, 0.052), (0, 1.462, 0.118, 0.046)], 0.03), 0.03)  # the hump of the race suit, grown out of the leather
    return d

# ---------------------------------------------------------------- the arm: outer, inner, front, back
UPPER = [(-0.10, 0.034, 0.030, 0.034, 0.036, 2), (0.10, 0.050, 0.045, 0.049, 0.052, 2.1), (0.30, 0.051, 0.045, 0.053, 0.055, 2.1), (0.52, 0.047, 0.043, 0.054, 0.052, 2.1), (0.76, 0.043, 0.041, 0.047, 0.046, 2.1), (1.00, 0.043, 0.042, 0.042, 0.045, 2.1)]
FORE = [(-0.04, 0.043, 0.042, 0.042, 0.044, 2.1), (0.12, 0.048, 0.045, 0.046, 0.046, 2.1), (0.28, 0.049, 0.045, 0.048, 0.045, 2.1), (0.50, 0.043, 0.040, 0.044, 0.041, 2.1), (0.72, 0.035, 0.033, 0.038, 0.036, 2.1), (0.90, 0.030, 0.029, 0.035, 0.033, 2.1)]
def arm(P):
    d = smin(bone(P, 'shoulder', 'elbow', UPPER), bone(P, 'elbow', 'wrist', FORE), 0.022)
    d = smin(d, ball(P, (0.199, 1.376, 0.012), (0.053, 0.080, 0.061), (0, 0, 14)), 0.03)                      # the shoulder muscle
    d = smin(d, near(P, d, (0.21, 1.42, 0.01), 0.16, lambda q: ball(q, (0.207, 1.410, 0.012), (0.046, 0.040, 0.056), (0, 0, -24))), 0.018)  # its armour
    e = J['elbow']; return smin(d, near(P, d, e, 0.16, lambda q: ball(q, e + np.array([0.010, 0.004, 0.034], np.float32), (0.031, 0.060, 0.018), (6, 18, -14))), 0.014)

# ---------------------------------------------------------------- the leg
THIGH = [(-0.02, 0.080, 0.070, 0.080, 0.084, 2.1), (0.12, 0.087, 0.079, 0.090, 0.092, 2.15), (0.30, 0.084, 0.076, 0.093, 0.088, 2.15), (0.50, 0.077, 0.067, 0.088, 0.078, 2.15), (0.70, 0.066, 0.060, 0.075, 0.066, 2.15), (0.86, 0.059, 0.057, 0.063, 0.058, 2.2), (1.00, 0.057, 0.056, 0.058, 0.054, 2.2)]
SHIN = [(-0.03, 0.057, 0.056, 0.057, 0.054, 2.2), (0.10, 0.055, 0.053, 0.052, 0.057, 2.15), (0.27, 0.058, 0.055, 0.050, 0.072, 2.1), (0.45, 0.053, 0.050, 0.046, 0.065, 2.1), (0.62, 0.044, 0.042, 0.042, 0.050, 2.1), (0.78, 0.038, 0.037, 0.040, 0.043, 2.1)]
def leg(P):
    d = smin(bone(P, 'hip', 'knee', THIGH), bone(P, 'knee', 'ankle', SHIN), 0.025)
    d = smin(d, near(P, d, (0.09, 0.6, -0.05), 0.2, lambda q: ball(q, (0.074, 0.590, -0.040), (0.030, 0.056, 0.030), (0, 0, -8))), 0.025)   # the muscle over the inside of the knee
    k = J['knee']; return smin(d, near(P, d, k, 0.2, lambda q: ball(q, k + np.array([0.003, 0.004, -0.045], np.float32), (0.042, 0.078, 0.020), (-4, 0, 0))), 0.016)  # armour of the knee and the shin under it

def suit(P):
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); B = A.copy(); B[:, 0] = -B[:, 0]
    low = smin(leg(A), np.where(B[:, 0] > -0.09, bone(B, 'hip', 'knee', THIGH), 1).astype(np.float32), 0.012); return smin(smin(trunk(P), low, 0.042), arm(A), 0.034)

# ---------------------------------------------------------------- the glove: a hand closed round the bar. Places from the middle of the bar: x out (the back of the hand), y up to the wrist, z to the back (the little finger)
def finger(z, long, r):
    """knuckle, two joints, tip: each at an angle round the bar, from the back of the hand over the front to the palm"""
    out = []
    for deg, far, thick in ((-8, 0.036, r + 0.0012), (74, 0.0365 * long, r + 0.0006), (146, 0.0325 * long, r), (196, 0.0295, r - 0.0008)):
        a = np.radians(deg); out.append((far * np.cos(a), -far * np.sin(a), z, thick))
    return out
FINGERS = [finger(-0.0325, 1.0, 0.0112), finger(-0.0108, 1.04, 0.0114), finger(0.0110, 1.0, 0.0110), finger(0.0315, 0.92, 0.0100)]
CUFF = [(0.60, 0.047, 0.045, 0.049, 0.047, 2.1), (0.66, 0.0465, 0.0445, 0.049, 0.047, 2.1), (0.80, 0.041, 0.039, 0.045, 0.043, 2.1), (0.93, 0.036, 0.034, 0.041, 0.039, 2.1), (1.02, 0.034, 0.031, 0.040, 0.038, 2.1)]
def glove(P):
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); d = bone(A, 'elbow', 'wrist', CUFF); q = A - J['fist']; m = np.linalg.norm(q, axis=1) < 0.17; e = np.full(len(P), 1.0, np.float32)
    if m.any():
        p = q[m]; h = chain(p, [(-0.004, 0.078, 0.004, 0.030), (0.012, 0.050, 0.000, 0.026)], 0.02)
        for f in FINGERS: h = smin(h, rod(p, (0.012, 0.056, f[0][2] * 0.62), f[0][:3], 0.017, 0.0135), 0.012)                                                                     # the bones of the hand
        h = smin(h, ball(p, (-0.006, 0.037, -0.030), (0.018, 0.030, 0.019), (0, 0, 14)), 0.014); h = smin(h, ball(p, (-0.004, 0.036, 0.026), (0.017, 0.032, 0.016), (0, 0, 8)), 0.014)  # the two pads of the palm
        f4 = None
        for f in FINGERS: c = chain(p, f, 0.004); f4 = c if f4 is None else smin(f4, c, 0.0025)
        h = smin(h, f4, 0.007); h = smin(h, chain(p, [(0.004, 0.058, -0.028, 0.0165), (-0.017, 0.034, -0.046, 0.0140), (-0.034, 0.006, -0.050, 0.0122), (-0.031, -0.018, -0.047, 0.0108)], 0.006), 0.009)  # the thumb, round the other way
        e[m] = smax(h, -(np.hypot(p[:, 0], p[:, 1]) - GRIP), 0.002)
    return smin(d, e, 0.016)

# ---------------------------------------------------------------- the boot: a shaft to the middle of the shin, and a foot along z
SHAFT = [(0.50, 0.057, 0.054, 0.051, 0.066, 2.1), (0.56, 0.056, 0.053, 0.050, 0.063, 2.1), (0.70, 0.049, 0.047, 0.048, 0.054, 2.1), (0.84, 0.044, 0.042, 0.048, 0.050, 2.1), (1.00, 0.043, 0.041, 0.050, 0.050, 2.1)]
#        -z      out    in     up     down   square  middle x, middle y
FOOT = [(-0.088, 0.024, 0.024, 0.030, 0.030, 2.4, 0.106, 0.034), (-0.070, 0.035, 0.034, 0.050, 0.046, 2.6, 0.106, 0.046), (-0.020, 0.038, 0.036, 0.062, 0.048, 2.6, 0.106, 0.048), (0.040, 0.040, 0.037, 0.048, 0.044, 2.6, 0.109, 0.044), (0.095, 0.049, 0.042, 0.034, 0.036, 2.7, 0.114, 0.036),
        (0.140, 0.051, 0.043, 0.028, 0.032, 2.7, 0.117, 0.032), (0.185, 0.042, 0.039, 0.022, 0.026, 2.6, 0.116, 0.028), (0.212, 0.026, 0.028, 0.014, 0.017, 2.4, 0.115, 0.026)]
def boot(P):
    A = P.copy(); A[:, 0] = np.abs(A[:, 0]); d = bone(A, 'knee', 'ankle', SHAFT); f = loft(-A[:, 2], A[:, 0], A[:, 1], FOOT); d = smin(d, f, 0.030)
    d = smin(d, near(A, d, J['ankle'], 0.12, lambda q: ball(q, (0.142, 0.092, 0.018), (0.014, 0.026, 0.024))), 0.012); return smax(d, 0.0 - A[:, 1], 0.004)  # guard of the ankle; the sole is flat

PARTS = dict(suit=(suit, 'CLOTH'), glove=(glove, 'RUBBER'), boot=(boot, 'RUBBER'))
def field(f, step, box=BOX):
    """the solid asked on a grid: the grid, its corner and the step"""
    ax = [np.arange(a, b, step, dtype=np.float32) for a, b in box]; shape = tuple(len(a) for a in ax); out = np.empty(shape, np.float32); Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for i in range(0, shape[0], 8): xs = ax[0][i:i + 8]; P = np.stack([np.repeat(xs, Y.size), np.tile(Y.ravel(), len(xs)), np.tile(Z.ravel(), len(xs))], 1); out[i:i + 8] = f(P).reshape(len(xs), *Y.shape)
    return out, tuple(float(a[0]) for a in ax)
