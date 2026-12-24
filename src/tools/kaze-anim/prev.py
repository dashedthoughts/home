"""quick contact sheets: python3 prev.py <who> clip clip ... [--s 2]"""
import os, sys, importlib, numpy as np
from multiprocessing import Pool
from bake import *
from fling import fling
from cloth import scarf, broad
S = os.environ.get('KAZE_OUT', '/tmp/kaze-anim/'); os.makedirs(S, exist_ok=True)
def fold(fig, J, X):
    """a cape thrown upwards falls back over the shoulders: it never stands on his head"""
    for g, x in zip(fig.g, X):
        if g.kind != 'cape': continue
        x = x.reshape(-1, 3); ex = np.maximum(0, x[:,1]-(J['nk'][1]-1.5)); x[:,1] -= ex; x[:,0] -= ex*.85
    return X
_built = {}
def bridge(who, c, L):
    """from a drawing of one move to a drawing of another: the cloth starts as it hung in the first, and the scarf is on its way to where the second has it"""
    fig = Figure(L); P = c['poses']; JS = [solve(p, fig.B) for p in P]; X = []; k = len(P)//len(c['via'])
    for q, (a, i, b, j, turns) in enumerate(c['via']):
        for nm in (a, b): nm in _built or _built.__setitem__(nm, build(who, nm)[2:])
        (JA, XA), (JB, XB) = _built[a], _built[b]
        if turns: JA, XA, i = JB, XB, j      # turned round, the cloth still flies the old way: it hangs as it will in the turn
        prev = JA[i]
        for g, x in zip(fig.g, XA[i]): g.start(np.array(x, float))
        for u in range(k):
            J = JS[q*k+u]; fig.simulate(prev, J, c['dt'][0], np.array([-60., 0, 0])); prev = J; x = fold(fig, J, fig.snapshot()); w = (u+1)/(k+1)
            for h, g in enumerate(fig.g):
                if g.kind == 'scarf': x[h] = ((np.array(XA[i][h], float).reshape(-1, 3)-JA[i]['nk'])*(1-w)+(np.array(XB[j][h], float).reshape(-1, 3)-JB[j]['nk'])*w+J['nk']).reshape(np.shape(x[h]))
            X.append(broad(fig, x, P[q*k+u]))
    c['tr'] = [[] for _ in P]; c['dr'] = [[] for _ in P]; return fig, c, JS, X
def build(who, name, every=1):
    m = importlib.import_module('clips_'+who.split(':')[0]); from links import moves; D = moves(who); c = D[name]; L = getattr(m, 'LOOK', None) or look()
    if ':' in who: L = m.LOOKS[who.split(':')[1]]
    if c.get('via'): return bridge(who, c, L)
    fig = Figure(L); n = len(c['poses']); 
    JS = [solve(p, fig.B) for p in c['poses']]
    fig.reset(JS[0]); X = []
    vel = c['vel'] or 0
    for _ in range(20): fig.simulate(JS[0], JS[0], 1/30, np.array([-8.-vel, 0, 0]))
    prev = JS[0]
    e = n//(c.get('cloth') or n)      # a stride is posed finer than its cloth is thrown: one throw for every e drawings
    for r in range(2 if c['loop'] else 1):
        X = []
        for i in range(0, n, e): fig.simulate(prev, JS[i], c['dt'][i]*e, np.array([-8.-vel+np.sin(i//e)*10, 0, 0])); prev = JS[i]; X.append(fold(fig, JS[i], fig.snapshot()))
    if e > 1:      # between two throws every thread is on its way from one to the next
        K = [[np.asarray(x[g]) for x in X] for g in range(len(fig.g))]; m = len(X); q = lambda k, j, u: k[j]+.5*u*(k[(j+1) % m]-k[j-1]+u*(2*k[j-1]-5*k[j]+4*k[(j+1) % m]-k[(j+2) % m]+u*(3*(k[j]-k[(j+1) % m])+k[(j+2) % m]-k[j-1])))
        X = [[q(k, i//e, i % e/e) if i % e else k[i//e] for k in K] for i in range(n)]
    T = sum(c['dt']); cyc = max(1, round(T/.62)) if c['loop'] else T/.62
    loft = lambda v: float(np.clip(.12+abs(v)/190., 0, 1)) if not c.get('calm') else 0.
    X = [[b if g.kind == 'scarf' else a for a, b, g in zip(fig.wave(x, cyc*i/n), scarf(fig, x, cyc*i/n+c.get('ph', 0.), loft(vel if vel else c['air'][i] if isinstance(c.get('air'), list) else c.get('air', 60.))), fig.g)] for i, x in enumerate(X)]
    X = [broad(fig, x, p) for x, p in zip(X, c['poses'])]
    if c.get('sweep'):      # turned round: the scarf still flies the old way, drops, and comes round after him. per drawing, how much of it lies on the new side
        for x, J, w in zip(X, JS, c['sweep']):
            for j, g in enumerate(fig.g):
                if g.kind == 'scarf': q = np.array(x[j], float).reshape(-1, 3); r = q[:, 0]-J['nk'][0]; q[:, 2] += np.abs(r)*(1-abs(w))*.6; q[:, 1] -= np.abs(r)*(1-abs(w))*.35; q[:, 0] = J['nk'][0]+r*w; x[j] = q.reshape(np.shape(x[j]))
    if c.get('rest') and not c['loop']:      # he comes to stand: over the second half of his way back the scarf is already on its way to where the stance has it
        _, _, J0, X0 = build(who, c['rest']); t = np.cumsum([0]+list(c['dt'])[:-1]); S = c.get('seg3'); t0 = max(.4*T, t[S[0]+S[1]] if S and S[0]+S[1] < n else 0.)
        for x, J, u in zip(X, JS, np.clip((t-t0)/max(1e-6, t[-1]-t0), 0, 1)):
            w = .8*u*u*(3-2*u)
            for j, g in enumerate(fig.g):
                if g.kind == 'scarf' and w > 0: q = np.array(x[j], float).reshape(-1, 3); q = (q-J['nk'])*(1-w)+(np.array(X0[0][j], float).reshape(-1, 3)-J0[0]['nk'])*w+J['nk']; x[j] = q.reshape(np.shape(x[j]))
    c['tr'], c['dr'] = fling(fig, JS, X, c['dt'], vel, c['loop'])
    return fig, c, JS, X
def job(a):
    who, name, sc, box, mx = a; fig, c, JS, X = build(who, name); n = len(X); idx = range(n) if n <= mx else sorted(set(np.linspace(0, n-1, mx).round().astype(int)))
    return [on(paint(fig, JS[i], c['poses'][i], X[i], box, sc, seed=(i//2) % 4, trails=c['tr'][i], drops=c['dr'][i])) for i in idx], [f'{name} {i}' for i in idx], [max(JS[i].get('rshort', 0), JS[i].get('lshort', 0)) for i in range(n)]
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('-')]; who = a[0]; names = a[1:]
    sc = 1.7; box = (-72, -4, 84, 128); mx = 12
    for x in sys.argv:
        if x.startswith('--s='): sc = float(x[4:])
        if x.startswith('--n='): mx = int(x[4:])
        if x.startswith('--box='): box = tuple(float(q) for q in x[6:].split(','))
    with Pool(4) as p: R = p.map(job, [(who, k, sc, box, mx) for k in names], chunksize=1)
    im = []; lb = []
    for (g, l, sh), k in zip(R, names):
        while len(im) % mx: im.append(Image.new('RGB', im[0].size, (226, 217, 198))); lb.append('')
        im += g; lb += l
        if max(sh) > 1: print(k, 'leg reach short by', [round(float(q), 1) for q in sh])
    sheet(im, mx if mx <= 12 else 12, S+__import__('os').environ.get('OUT', 'prev')+'.png', lb)
