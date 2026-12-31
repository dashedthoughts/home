"""One rider as solids: the bridged man (cover.py) + the pattern (leather.py or armour.py) + hands and feet (body.py). For the mesh the big pieces count, for the relief also the fine ones."""
import numpy as np, body as B, pattern as K; from cover import sample, up
from importlib import import_module
TOP = dict(close=1.566, leather=1.548, armour=1.545); NECK = dict(close=(0.0585, 0.0560, 0.0625), leather=(0.0610, 0.0600, 0.0660))  # where the collar ends, and the neck in it: half width, front, back
class Outfit:
    def __init__(s, kind, out):
        d = np.load(f'{out}/cover-{kind if kind in ("leather", "close") else "armour"}.npz'); s.kind, s.F, s.at, s.step = kind, d['F'], d['at'], float(d['step']); s.pattern = import_module(kind); s.sheets = s.pattern.sheets(); s.thick = dict(leather=0.0045, close=0.0025).get(kind, 0.002)
        for S in s.sheets.values(): S.low = soft2(S.big, 3)
    def skin(s, A): return sample(s.F, s.at, s.step, A)
    def base(s, P):
        A = P.copy(); A[:, 0] = np.abs(A[:, 0]); d = s.skin(A) - s.thick; x, y = A[:, 0], A[:, 1]
        if s.kind == 'close': n = B.tube(A, [(1.38, 0.40, -0.40, 0.40, 0.40), (1.44, 0.26, -0.26, 0.26, 0.26), (1.475, 0.105, -0.105, 0.100, 0.110), (1.500, 0.074, -0.074, 0.067, 0.082), (1.60, 0.070, -0.070, 0.069, 0.074)], 2.1); d = np.where(y > 1.42, B.smax(d, n, 0.014), d)  # it stands close round the neck
        neck = up(1.485, 1.500, y) * (x < 0.12); d = d - 0.004 * neck; d = np.where(x < 0.13, B.smax(d, y - TOP[s.kind], 0.010), d)                       # the collar stands
        if s.kind in NECK: w, f, b = NECK[s.kind]; d = B.smin(d, B.smax(B.tube(A, [(1.50, w, -w, f, b + 0.002), (1.56, w, -w, f, b), (1.64, w, -w, f + 0.004, b - 0.006)], 2.1), y - 1.614, 0.012), 0.004)  # the neck is covered too, up into the helmet
        e = (A - B.J['elbow']) @ B.unit(B.J['wrist'] - B.J['elbow']) - 0.215; d = np.where((x > 0.225) & (y < 1.05), B.smax(d, e, 0.006), d); d = np.where(y < 0.5, B.smax(d, 0.225 - y, 0.006), d)
        if s.kind == 'leather': d = B.smin(d, B.tube(P, [(y_, w, -w, f, b) for y_, w, f, b in B.HUMP], 2.5), 0.016)
        return d
    def layers(s, P, names):
        A = P.copy(); A[:, 0] = np.abs(A[:, 0]); L = K.ask(s.sheets, names, A)
        if s.kind in NECK and 'edge-dark' in L: L['edge-dark'] = np.where(A[:, 0] < 0.12, np.minimum(L['edge-dark'], TOP[s.kind] - 0.004 - A[:, 1]), L['edge-dark'])  # above the collar all is the matt dark
        return L
    def suit(s, P):
        """the outline: the plates are part of it"""
        d = s.base(P); m = np.abs(d) < 0.03; d[m] -= s.layers(P[m], ['low'])['low']; return d
    def glove(s, P):
        """the closed hand, and a cuff that lies close on this arm"""
        A = P.copy(); A[:, 0] = np.abs(A[:, 0]); L = float(np.linalg.norm(B.J['wrist'] - B.J['elbow'])); t = (A - B.J['elbow']) @ B.unit(B.J['wrist'] - B.J['elbow']); c = np.where((A[:, 0] > 0.22) & (A[:, 1] < 1.08), s.skin(A) - s.thick - 0.0045, 0.05)
        return B.smin(B.smax(B.smax(c, 0.165 - t, 0.006), t - L - 0.006, 0.004), B.hand(P, 0.92 if s.kind == 'close' else 1.0), 0.016)
    def boot(s, P):
        """the foot, and a shaft that lies close on this calf"""
        A = P.copy(); A[:, 0] = np.abs(A[:, 0]); y = A[:, 1]; c = np.where(y < 0.45, s.skin(A) - s.thick - 0.0055 - 0.0025 * up(0.315, 0.330, y), 0.05); return B.smin(B.smax(B.smax(c, y - 0.338, 0.006), 0.112 - y, 0.020), B.smax(B.boot(P), y - 0.135, 0.045), 0.034)
def soft2(L, n):
    for _ in range(n): L = L.copy(); L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4; L[:, 1:-1] = (L[:, :-2] + 2 * L[:, 1:-1] + L[:, 2:]) / 4
    return L
