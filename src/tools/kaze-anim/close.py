"""What only a close-up shows, laid over the finished figure: a hand that closes on the hilt, the sash cutting the black in two, the
one hard shadow the hat throws, and the folds of the sleeve. A clip asks for it with close=1 (clips_k_ren.py). It touches no other drawing."""
import numpy as np
from figure import SLV_R, COAT
from rig import unit
class Hold(dict):
    """he holds the hilt while the blade is still home: the hand is told he has a sword, the scabbard that it is full"""
    n = 0
    def __getitem__(s, k):
        if k == 'drawn' and not s.n: s.n = 1; return 1.
        return dict.__getitem__(s, k)
def grasp(J, k=8.):
    """where his wrist is when the hand is on the hilt, k units out of the mouth of the scabbard"""
    d = J['sayad']; return J['koi']-d*(3.5+k)
def up(fig, near=True):
    mesh = fig.mesh
    def m2(J, P, X):
        if P.get('hold', 0) > .5: J = dict(J, sd=-J['sayad']); P = Hold(P)
        M, C = mesh(J, P, X); return (M, C+(near_marks(fig, J, P, X) if near else []))
    fig.mesh = m2
def near_marks(fig, J, P, X):
    C = []; G = fig.L['girth']; Fw = J['Fw']; f, u, z = Fw[:, 0], Fw[:, 1], Fw[:, 2]; cw = J['pel']+u*5.2
    ring = lambda h, a0, a1, n=12, o=.5: [cw+u*(h+.35*np.sin(3*a))+f*np.cos(a)*(8.2*G+o)+z*np.sin(a)*(9.3*G+o) for a in np.linspace(a0, a1, n)]
    # the sash: the paper that runs above it and below it, a turn of cloth between them, and the knot
    for h, w, a0, a1, t in ((2.7, .8, -.5, 1.5, .10), (2.5, .5, 1.62, 2.2, .16), (-2.6, .55, -.5, .55, .14), (-2.7, 1., .66, 2.2, .08), (.9, .34, .1, 1.5, .22), (-.8, .28, .9, 2.2, .30)): C.append(dict(p=ring(h, a0, a1), w=w, t=t, b=2.2, taper=.75, straight=1))
    # the brim's shadow: one shape, hard at its lower edge. Under it the cheek and the nose keep the light
    F = J['Fh']; hs = fig.B['head']; H = 14.2*hs; o = J['hdb']-F[:, 1]+F[:, 0]*.5
    def at(h, th, out=.2):
        fr = np.interp(h, [.25, .345, .40, .45, .50, .54, .60, .70, .80], [5.6, 6.0, 5.7, 5.25, 5.0, 5.55, 5.7, 5.55, 4.8]); wd = np.interp(h, [.15, .28, .42, .55, .68, .82], [3.9, 4.8, 5.3, 5.5, 5.5, 4.7])
        return o+F[:, 1]*h*H+F[:, 0]*np.cos(th)*(fr*hs+out)+F[:, 2]*np.sin(th)*(wd*hs+out)
    for h, w in ((.74, 2.3), (.64, 2.3), (.555, 1.9)): C.append(dict(p=[at(h+.05*(a > 1.2)*(a-1.2), a) for a in np.linspace(-.5, 2.1, 12)], w=w, t=.93, b=1.4, taper=.12, k='face', straight=1))
    C.append(dict(p=[at(.40, a) for a in np.linspace(1.5, 2.3, 5)], w=1.6, t=.9, b=1.2, taper=.5, k='face', straight=1))
    C.append(dict(p=[at(.50, a, .35) for a in np.linspace(.42, .8, 5)], w=.42, t=.12, b=1.4, taper=.9, k='face', straight=1))   # the eye, all that shows of it
    for p, w in (([at(.35-.03*q, q, .25) for q in np.linspace(.28, 1.05, 7)], 1.5), ([at(.27, q, .25) for q in np.linspace(.5, .95, 6)], 1.1), ([at(q, 0., .9) for q in (.40, .365, .33)], 1.3)): C.append(dict(p=p, w=w, t=.05, b=1.6, taper=.6, k='face', straight=1))   # cheek and nose
    # the sleeve: three folds that hang from the crook of the arm
    for g, x in zip(fig.g, X):
        if g.part != SLV_R: continue
        x = np.asarray(x).reshape(g.nr, g.na, 3); c = x.mean(1); fr = np.argsort(-(x[g.nr//2, :, 2]))[:max(4, g.na//3)]; order = sorted(fr, key=lambda j: x[g.nr//2, j, 0])
        for j, r0, r1, w, t in zip([order[int(q*(len(order)-1))] for q in (.2, .5, .8)], (.18, .30, .10), (.80, .96, .66), (.62, .8, .5), (.93, .95, .9)):
            rows = np.arange(int(r0*(g.nr-1)), int(r1*(g.nr-1))+1); q = x[rows, j]; n = q-c[rows]; n /= np.linalg.norm(n, axis=1, keepdims=True)+1e-6; q = q+n*.3
            d = np.diff(q[:, :2], axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)+1e-6; bend = np.where((d[1:]*d[:-1]).sum(1) < .72)[0]      # a fold ends where the cloth breaks over the elbow, it does not turn a corner
            q = max(np.split(q, bend+1), key=len)
            if len(q) > 3: C.append(dict(p=list(q), w=w, t=t, b=1.6, taper=.97, straight=1)); k = len(q)//3; C.append(dict(p=list(q[k:]+np.array([w*.7, 0, 0])), w=w*.4, t=.16, b=1.2, taper=.97, straight=1))
    return C
