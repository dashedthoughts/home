"""What the people of the road hold in their hands: drawn over the posed frames of story_cast.py with one loaded stroke each."""
import math, numpy as np, cv2
class Pen:
    def __init__(s, im, box, k):
        x0, y0, x1, y1 = box; X0, Y0, X1, Y1 = min(x0, -78), min(y0, -46), max(x1, 128), max(y1, 176); s.box = (X0, Y0, X1, Y1); s.k = k; W, H = int((X1 - X0) * k), int((Y1 - Y0) * k)
        s.im = np.zeros((H, W, 4), np.uint8); a, b = int(round((x0 - X0) * k)), int(round((Y1 - y1) * k)); s.im[b:b + im.shape[0], a:a + im.shape[1]] = im; s.R = np.random.RandomState(5)
    def line(s, P, w, dry=0., n=40, col=(20, 18, 24)):
        """a stroke through the points; w is a width or a list of widths along it, in units"""
        P = np.array([q[:2] for q in P], float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = np.linspace(0, d[-1], n)
        if len(P) > 2:
            from scipy.interpolate import CubicSpline; Q = CubicSpline(d, P)(u)
        else: Q = np.stack([np.interp(u, d, P[:, i]) for i in (0, 1)], 1)
        w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w)) * (1 + s.R.uniform(-.12, .12, n)); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1)
        O = np.vstack([Q + N * w[:, None] / 2, (Q - N * w[:, None] / 2)[::-1]]); O = np.stack([(O[:, 0] - s.box[0]) * s.k, (s.box[3] - O[:, 1]) * s.k], 1); m = np.zeros(s.im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(O * 16)], 255, cv2.LINE_AA, 4); a = m[..., None] / 255.
        A = s.im[..., 3:] / 255.; o = a + A * (1 - a); s.im = np.dstack([(np.array(col) * a + s.im[..., :3] * A * (1 - a)) / np.maximum(o, 1e-3), o * 255]).clip(0, 255).astype(np.uint8)
PAPER = (244, 238, 226)
def hoe(p, J, i, n):
    c = ((J['rwr'][0] + J['lwr'][0]) / 2, (J['rwr'][1] + J['lwr'][1]) / 2); a = math.radians(np.interp(i, [0, 4, 8, 10, 11, 12, 13.4, 16], [-28, 30, 122, 146, 70, -18, -33, -28])); q = lambda u, v=0: (c[0] + math.cos(a) * u - math.sin(a) * v, c[1] + math.sin(a) * u + math.cos(a) * v)
    p.line([q(-20), q(20, .8), q(58)], [2.2, 2.6, 2.4]); p.line([q(55, 1), q(56, -8), q(50, -17)], [5, 7.5, 3.])
def broom(p, J, i, n):
    sw = math.sin(i / n * 6.283); t, h = J['lwr'], J['rwr']; e = (46 + 15 * sw, 13); v = (t[0] - e[0], t[1] - e[1]); p.line([(t[0] + v[0] * .28, t[1] + v[1] * .28), e], [1.8, 2.2, 2.4])
    for j in range(8): p.line([(e[0] - 2, e[1] + 3), (e[0] + (j - 3.5) * 1.6 + 3 * sw, 6), (e[0] + (j - 3.5) * 3.2 - 5 * sw, .4)], [1.6, 1.5, .5], n=12)
def rod(p, J, i, n):
    b = 1.6 * math.sin(i / n * 6.283); h, l = J['rwr'], J['lwr']; tip = (112, 70 + b); p.line([(h[0] - 12, h[1] - 4), (l[0] + 34, 56), tip], [2.4, 2., 1.3, .6]); p.line([tip, (115, 30), (113 + b * .4, -34)], .55); p.line([(113 + b * .4, -33), (113.4 + b * .4, -38)], [2.6, 1.8], n=8)
def yoke(p, J, i, n):
    b = 1.8 * math.cos(i / n * 12.566); y = J['rsh'][1] + 1; A, B = (-52, y - 5 - 2 * b), (72, y - 6 - 2 * b); p.line([A, (-20, y + .5), (10, y + 2), (42, y), B], [1.6, 2.8, 3.2, 2.8, 1.6])
    for (x, yy), f in ((A, 1), (B, -1)):
        s = 2.4 * math.sin(i / n * 6.283 - .9); g = yy - 44
        for q in (-9, 0, 9): p.line([(x, yy), (x + q + s, g + 9)], .8, n=8)
        p.line([(x - 12 + s, g + 6), (x + s, g + 4.6), (x + 12 + s, g + 6)], [9, 13, 9], n=20); p.line([(x - 9 + s, g - 1), (x + 8 + s, g - 1.6)], [6, 5], n=12); [p.line([(x + q + s, g + 9), (x + q * 1.5 + s, g + 17 + (q % 3))], [2.4, .6], n=8) for q in (-7, -3, 1, 5, 8)]; p.line([(x - 9 + s, g + 6.5), (x + 9 + s, g + 6.5)], .9, col=PAPER)
