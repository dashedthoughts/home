"""One big drawing per key pose, for judging silhouettes before any in-betweens. python3 poses.py out.png  (reads KEYS from the module named in argv[2], default keys_ren)"""
import sys, importlib, numpy as np
from multiprocessing import Pool
from bake import *; from rig import *
def one(a):
    L, name, d, v = a; P = dict(REST, **d); [P.setdefault(k, 0.) for k in ('mood', 'gourd', 'draw', 'arrow')]
    fig = Figure(L); J = solve(P, fig.B); fig.reset(J)
    for _ in range(26): fig.simulate(J, J, 1/30, np.array([-8.-v, 0, 0]))
    X = fig.wave(fig.snapshot(), .3); sh = max(J.get('rshort', 0), J.get('lshort', 0))
    return on(paint(fig, J, P, X, (-84, -14, 96, 122), 3.0)), name+(f' SHORT {sh:.0f}' if sh > 1 else '')
if __name__ == '__main__':
    m = importlib.import_module(sys.argv[2] if len(sys.argv) > 2 else 'keys_ren'); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    J = [(m.LOOK, k, d, v) for k, (d, v) in m.KEYS.items() if not only or k in only]
    with Pool(4) as p: R = p.map(one, J, chunksize=1)
    sheet([r[0] for r in R], 4, sys.argv[1], [r[1] for r in R])
