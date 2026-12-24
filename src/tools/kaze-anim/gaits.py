"""How they get about. One runner, from what filmed runners do: the foot comes down under a bent knee, a little ahead of the hips and already going
backwards; the hips sink over it; he drives off the ball with the leg nearly straight; a short low flight; the heel folds up under the seat while the
other thigh comes through. Every man is this runner with his own weight, stride and burden. A foot on the ground travels back exactly as fast as the
ground does, so the game can nail it there. Lengths are true units (a leg is 52 to the ankle), phases are of one whole stride, right foot down at 0."""
import numpy as np
from scipy.interpolate import CubicSpline
from rig import *
def ring_(ks):
    """a smooth closed curve through (phase, value) keys"""
    ks = sorted(ks); t = [k[0] for k in ks]+[ks[0][0]+1.]; v = [np.asarray(k[1], float) for k in ks]; v.append(v[0]); f = CubicSpline(t, np.array(v), bc_type='periodic'); return lambda p: f((p-t[0]) % 1.+t[0])
def wave_(p, a, late=0.): return a*np.cos(2*np.pi*(p-late))
# where the ankle is under the hip joint while the leg is in the air: (share of the swing, forward, down, foot pitch)
SWING = [(.13, -33, -34, -92), (.25, -31, -26, -100), (.37, -20, -21, -88), (.49, -6, -23, -62), (.60, 10, -26.5, -42), (.71, 22, -32, -24), (.82, 27, -39, -6), (.92, 23.5, -45, 2)]
def _base(ax, ay, fp, B, fwd):
    """ankle and foot pitch -> the footprint the rig is given"""
    a = fp*D2R; c, s = np.cos(a), np.sin(a); L = B['foot']*.72
    if fp < 0: return ax+(L*c+B['ankle']*s)*fwd-L*fwd, ay+L*s-B['ankle']*c
    return ax-(B['heel']*c-B['ankle']*s)*fwd+B['heel']*fwd, ay-B['heel']*s-B['ankle']*c      # over the heel, toes up
def legs(p, B, S, stance, x0, hip, swing=SWING, tall=False, ends=((.55, 38., -160.), (.35, -30., 0.)), roll=((0., 2.), (.10, 0.), (.46, 0.), (.74, -30.), (1., -74.)), kn=8., fwd=.98, width=3.2):
    """one leg at phase p of its own stride -> footprint in rig numbers. hip(p): (x, y) of the hip joint"""
    KL = (B['thigh']+B['shank']+B['ankle'])/51.6*1.06; p = p % 1.
    if p < stance:
        u = p/stance; return (x0-S*p)/KL, 0., float(np.interp(u, [r[0] for r in roll], [r[1] for r in roll]))
    u = (p-stance)/(1-stance); hx, hy = hip(p); L = B['foot']*.72
    def ank(x, fp):      # the ankle over a standing foot, seen from the hip
        a = fp*D2R; q = (x+(L-L*np.cos(a)-B['ankle']*np.sin(a))*fwd, -L*np.sin(a)+B['ankle']*np.cos(a)) if fp < 0 else (x-B['heel']+B['heel']*np.cos(a)-B['ankle']*np.sin(a), B['heel']*np.sin(a)+B['ankle']*np.cos(a)); return q
    x1, f1 = x0-S*stance, roll[-1][1]; a1 = ank(x1, f1); a0 = ank(x0, roll[0][1]); h1 = hip(stance); h0 = hip(0.)
    ks = [(0., a1[0]-h1[0], a1[1]-h1[1], f1)]+[(k[0], k[1], k[2]-(hip(stance+k[0]*(1-stance))[1] if tall else 0.), k[3]) for k in swing]+[(1., a0[0]-h0[0], a0[1]-h0[1], roll[0][1])]
    t = [k[0] for k in ks]; f = CubicSpline(t, np.array([k[1:] for k in ks]), bc_type=tuple((1, np.array([-S*(1-stance)*e[0], e[1], e[2]])) for e in ends)); ax, ay, fp = f(u)
    bx, by = _base(ax+hx, ay+hy, float(fp), B, fwd); return bx/KL, max(.25, by), float(fp)
def runner(B, n=48, S=206., stance=.265, x0=17., y=((0., 51.2), (.10, 48.8), (.27, 51.9), (.39, 53.4)), x=((0., -.6), (.14, -.8), (.29, 1.6), (.42, .6)), swing=SWING, body=None, width=3.2, turn=(2., 4.), knee=(8., 8.), **leg):
    """n drawings of one whole stride. y, x: the pelvis over half a stride (the other half is the same); body(p) -> every other number"""
    KL = (B['thigh']+B['shank']+B['ankle'])/51.6; k = B['thigh']+B['shank']+B['ankle']; k = k/56.   # his own leg length
    Y = ring_([(q*2, v*k) for q, v in y]); X = ring_([(q*2, v*k) for q, v in x]); sw = [(a, b*k, c*k, d) for a, b, c, d in swing]; out = []
    hip = lambda off: (lambda q: (float(X(((q+off)*2) % 1)), float(Y(((q+off)*2) % 1))-1.6))
    for i in range(n):
        p = i/n; d = dict(REST, x=float(X((p*2) % 1)), y=float(Y((p*2) % 1))/KL)
        for s, o in (('r', 0.), ('l', .5)):
            a, b, c = legs(p+o, B, S*k, stance, x0*k, hip(o), sw, width=width, **leg); d[s+'fx'], d[s+'fy'], d[s+'fp'] = a, b, c; d[s+'fz'] = width if s == 'r' else -width; d[s+'fa'] = turn[0] if s == 'r' else turn[1]; d[s+'k'] = knee[0 if s == 'r' else 1]
        d.update(body(p, d)); out.append({q: float(v) for q, v in d.items()})
    return out
# walking: the leg swings through low; here the third number is how high the ankle is over the ground
STEP = [(.14, -.25, 13.5, -58), (.32, -.12, 13., -44), (.5, .05, 9.5, -24), (.68, .20, 7.6, -4), (.85, .295, 7.4, 9)]
def walker(B, n=48, S=100., stance=.60, x0=.29, y=((0., 47.2), (.12, 46.6), (.30, 48.4), (.42, 48.)), x=((0., 0.), (.25, 0.)), swing=STEP, lift=1., heel=10., push=-52., **k):
    """the same man in no hurry: heel first, over the flat of the foot, off the toes; the hips hardly rise"""
    sw = [(a, b*S, 4+(c-4)*lift, d) for a, b, c, d in swing]; g = (B['thigh']+B['shank']+B['ankle'])/56.
    return runner(B, n, S, stance, x0*S, y, x, [(a, b, c/g, d) for a, b, c, d in sw], tall=True, ends=((.5, 22., -60.), (.1, -14., 0.)), roll=((0., heel), (.13, 0.), (.55, 0.), (.80, push*.42), (1., push)), **k)
def picks(n, half, T):
    """held drawings of a stride: half = [(phase, share)] for the step on the right foot; the left one is the same half a stride on"""
    w = sum(s for _, s in half)*2; return [(int(round((p+o)*n)) % n, T*s/w) for o in (0., .5) for p, s in half]

# A stride is painted sixteen times, evenly, every third of the 48 posed: the world goes by at sixty a second under him, and with eight drawings he tipped over each
# foot like a stake. Held drawings belong to the blows, not to the legs. The cloth is still thrown 24 times a stride (CLOTH, prev.py), as it was when there were
# eight: it falls the same way, and the old drawings are still among the new ones, line for line. Two lists, for the moves ask which of the two they were given
CLOTH = 24
WALKHELD = [(i/16, 1.) for i in range(8)]
RUNHELD = [(i/16, 1.) for i in range(8)]
# The ronin himself, whom the eye never leaves: at a full run the picture changes forty-five times while he takes two steps, so his stride has forty drawings,
# very nearly one for every picture; his walk and his stalk have thirty-two. The stride is no longer than a man's: 2.4 of his own heights, 160 footfalls a minute
HERORUN, HEROWALK = [(i/40, 1.) for i in range(20)], [(i/32, 1.) for i in range(16)]
HERO = dict(S=188., T=.80, stance=.275, x0=15., n=40, y=((0., 47.6), (.13, 45.2), (.29, 49.2), (.40, 50.6)), x=((0., -.6), (.15, -1.), (.32, 2.2), (.43, .8)))
# a long low lope: the thigh is thrown further forward, the heel comes up to the seat, and he hangs in the air a little longer than he stands
LOPE = [(.13, -36, -30, -96), (.25, -34, -21.5, -104), (.37, -22, -17.5, -92), (.49, -5, -20.5, -64), (.60, 13, -24.5, -40), (.71, 27, -30, -22), (.82, 32, -37, -4), (.92, 27, -43.5, 4)]
TROT = [(.13, -27, -37, -84), (.25, -26, -31, -88), (.37, -17, -28.5, -72), (.49, -5, -30, -50), (.60, 8, -33, -32), (.71, 17, -37, -16), (.82, 21, -42, -2), (.92, 19, -46, 3)]
def trot(B, n=48, S=136., x0=13.5, stance=.35, dip=0., bob=1., swing=TROT, **k):
    """a man running in a fight: the same mechanics with shorter steps, kept low"""
    m = 51.; y = [(q, m-dip+(v-m)*bob) for q, v in ((0., 50.8), (.11, 48.6), (.31, 51.8), (.42, 52.8))]; return runner(B, n, S, stance, x0, y, swing=swing, **k)
def ride(P, fn):
    """the rest of the body laid over the legs. fn(p, d) as ever; if it moves the hips forwards the feet go with them"""
    n = len(P); KL = 56./51.6*1.06
    for i, d in enumerate(P):
        x = d['x']; q = fn(i/n, d); d.update({k: float(v) for k, v in q.items()}); dx = (d['x']-x)/KL
        if abs(dx) > 1.: d['rfx'] += dx; d['lfx'] += dx
    return P
def stroll(B, fn, n=48, S=100., T=1., held=WALKHELD, run=False, y=0., **k):
    """a whole walking clip for the fighters of the road: y lowers the hips"""
    if run: P = trot(B, n, S, dip=-y, body=lambda p, d: {}, **k)
    else: P = walker(B, n, S, y=tuple((q, v+y) for q, v in k.pop('hips', ((0., 50.6), (.12, 50.2), (.30, 52.2), (.42, 51.8)))), body=lambda p, d: {}, **k)
    return ride(P, fn), dict(loop=True, stride=S, stance=k.get('stance', .35 if run else .60), dur=T, at=picks(n, held, T), cloth=CLOTH)
