"""Timing. A clip is a list of drawings: extremes and breakdowns are posed by hand, the numbers between them ride curves.
Every channel can lead or drag (hips first, then chest, hands, sword, head), which is what makes a body look like it has weight."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from rig import *
CH = list(REST)
LAG = dict(y=0, x=0, pitch=0, yaw=0)     # overridden per clip

def curve(ts, vs, loop=None):
    ts = np.array(ts, float); vs = np.array(vs, float)
    if loop:
        ts = np.concatenate([ts-loop, ts, ts+loop]); vs = np.concatenate([vs]*3)
        from scipy.interpolate import CubicSpline
        return CubicSpline(ts, vs)
    if len(ts) == 1: return lambda t: vs[0]+0*np.asarray(t, float)
    return PchipInterpolator(ts, vs, extrapolate=True)

def keyed(keys, n, base=None, lag=None, loop=False, spline=False):
    """keys: [(frame, {channel: value})]; a channel left out of a key simply is not keyed there (it moves through)."""
    base = dict(REST, **(base or {})); lag = lag or {}; F = np.arange(n, dtype=float); out = [dict(base) for _ in range(n)]
    allch = set(k for _, d in keys for k in d)
    for c in allch:
        ks = [(t, d[c]) for t, d in keys if c in d]
        ts = [k[0] for k in ks]; vs = [k[1] for k in ks]
        if loop: f = curve(ts, vs, n)
        elif spline and len(ts) > 2:
            from scipy.interpolate import Akima1DInterpolator
            f = Akima1DInterpolator(ts, vs, method='makima')
        else: f = curve(ts, vs)
        q = F-lag.get(c, 0)
        if not loop: q = np.clip(q, ts[0], ts[-1])
        v = f(q)
        for i in range(n): out[i][c] = float(v[i])
    return out

# ---- measured running, averaged over eighteen runners at 3.5 m/s (Fukuchi, Fukuchi and Duarte 2017, CC BY), every 10% of a stride from heel strike
RUN = dict(hip=[38, 35, 22, 1, -6, -1, 13, 39, 53, 49], knee=[12, 36, 39, 18, 18, 54, 94, 108, 82, 36], ank=[2, 8, 22, 1, -23, -19, -13, -4, 0, 3])
WALK = dict(hip=[30, 27, 17, 5, -6, -10, -1, 18, 31, 33], knee=[5, 17, 15, 6, 5, 12, 38, 60, 54, 21], ank=[0, -5, 4, 8, 10, 4, -16, -8, 0, 2])
def gait_curves(G):
    t = np.arange(10)/10.
    return {k: curve(t, v, 1.0) for k, v in G.items()}

def leg_fk(pel, F, sg, hip, knee, ank, B, splay=4.):
    h = pel + F[:, 2]*sg*B['hipw'] - F[:, 1]*1.6
    a = hip*D2R; th = np.array([np.sin(a), -np.cos(a), 0])*B['thigh']; k = h+th
    b = (hip-knee)*D2R; an = k+np.array([np.sin(b), -np.cos(b), 0])*B['shank']
    fp = hip-knee+ank                        # foot pitch, + toes up
    return h, k, an, fp
def sole_low(an, fp, B):
    """lowest point of the foot under this ankle"""
    F = frame(0, -fp, 0); z = an-F[:, 1]*B['ankle']
    heel = z-F[:, 0]*B['heel']; ball = z+F[:, 0]*B['foot']*.72
    return min(heel[1], ball[1]), heel, ball

def gait(n, G, B=BODY, amp=None, stance=.38, lift=2.2, flex=0., hipadd=0., speed=1.0, upper=None):
    """Legs from measured curves, height from the planted foot. Returns poses and the ground covered by one stride."""
    C = gait_curves(G); amp = amp or {}
    hk = lambda p: (float(C['hip'](p % 1))*amp.get('hip', 1)+hipadd, float(C['knee'](p % 1))*amp.get('knee', 1)+flex, float(C['ank'](p % 1))*amp.get('ank', 1))
    low = []; ph = np.arange(n)/n; pel = np.array([0., 0, 0]); Fp = np.eye(3)
    M = 240; q = np.arange(M)/M; lo = np.zeros((M, 2)); fx = np.zeros((M, 2))
    for i, p in enumerate(q):
        for s, (sg, o) in enumerate(((1, 0.), (-1, .5))):
            h, k, an, fp = leg_fk(pel, Fp, sg, *hk(p+o), B); l, he, ba = sole_low(an, fp, B); lo[i, s] = l; fx[i, s] = (he if he[1] < ba[1] else ba)[0]
    # height: planted foot on the floor during stance, a smooth hop between stances
    y = np.full(M, np.nan)
    for i, p in enumerate(q):
        for s, o in enumerate((0., .5)):
            r = (p+o) % 1
            if r < stance: y[i] = max(-lo[i, s], y[i] if not np.isnan(y[i]) else -1e9)
    idx = np.where(~np.isnan(y))[0]
    if len(idx) < M:
        base = np.interp(q, np.concatenate([q[idx]-1, q[idx], q[idx]+1]), np.tile(y[idx], 3))
        gap = np.isnan(y); run = 0; hop = np.zeros(M)
        i = 0; g2 = np.concatenate([gap, gap]); 
        starts = [j for j in range(M) if gap[j] and not gap[j-1]]
        for st in starts:
            L = 0
            while g2[st+L]: L += 1
            for w in range(L): hop[(st+w) % M] = lift*4*((w+.5)/L)*(1-(w+.5)/L)
        y = base+hop
    k = np.fft.rfft(y); k[9:] = 0; y = np.fft.irfft(k, M)
    # keep both soles above ground
    y = np.maximum(y, -np.min(lo, 1)-.35)
    k = np.fft.rfft(y); k[13:] = 0; y = np.fft.irfft(k, M)
    # stride length: how fast the planted foot travels back under him
    v = []
    for i in range(M):
        r = q[i]
        if .06 < r < stance-.08: v.append(-(fx[(i+1) % M, 0]-fx[i-1, 0])*M/2)
    stride = float(np.median(v))
    out = []
    for i, p in enumerate(ph):
        d = dict(REST); d['y'] = float(np.interp(p, np.append(q, 1), np.append(y, y[0])))
        d['fk'] = (hk(p), hk(p+.5)); out.append(d)
    return out, stride

def add(poses, fn):
    n = len(poses)
    for i, d in enumerate(poses): d.update(fn(i/n, d))
    return poses
