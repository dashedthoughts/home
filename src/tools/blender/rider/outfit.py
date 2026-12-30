"""One rider as solids: the bridged man (cover.py) + the pattern (leather.py or armour.py) + hands and feet (body.py). For the mesh the big pieces count, for the relief also the fine ones."""
import numpy as np, body as B, pattern as K; from cover import sample, up
from importlib import import_module
class Outfit:
    def __init__(s, kind, out):
        d = np.load(f'{out}/cover-{"leather" if kind == "leather" else "armour"}.npz'); s.kind, s.F, s.at, s.step = kind, d['F'], d['at'], float(d['step']); s.pattern = import_module(kind); s.sheets = s.pattern.sheets(); s.thick = 0.0045 if kind == 'leather' else 0.002
        for S in s.sheets.values(): S.low = soft2(S.big, 3)
    def base(s, P):
        A = P.copy(); A[:, 0] = np.abs(A[:, 0]); d = sample(s.F, s.at, s.step, A) - s.thick; x, y = A[:, 0], A[:, 1]
        neck = up(1.485, 1.500, y) * (x < 0.12); d = d - 0.004 * neck; d = np.where(x < 0.13, B.smax(d, y - 1.545, 0.010), d)                       # the collar stands
        e = (A - B.J['elbow']) @ B.unit(B.J['wrist'] - B.J['elbow']) - 0.215; d = np.where((x > 0.225) & (y < 1.05), B.smax(d, e, 0.006), d); d = np.where(y < 0.5, B.smax(d, 0.225 - y, 0.006), d)
        if s.kind == 'leather': d = B.smin(d, B.tube(P, [(y_, w, -w, f, b) for y_, w, f, b in B.HUMP], 2.5), 0.016)
        return d
    def layers(s, P, names): A = P.copy(); A[:, 0] = np.abs(A[:, 0]); return K.ask(s.sheets, names, A)
    def suit(s, P):
        """the outline: the plates are part of it"""
        d = s.base(P); m = np.abs(d) < 0.03; d[m] -= s.layers(P[m], ['low'])['low']; return d
    glove = staticmethod(B.glove); boot = staticmethod(B.boot)
def soft2(L, n):
    for _ in range(n): L = L.copy(); L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4; L[:, 1:-1] = (L[:, :-2] + 2 * L[:, 1:-1] + L[:, 2:]) / 4
    return L
