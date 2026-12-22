"""Poses the people of the story pictures with the game's own figure rig (src/tools/kaze-anim), so that a child under a coat is
drawn by the same hand as the men in the fights. Writes RGBA frames and a few joint positions to the cache; people.py and c9.py
set them into the paintings. Runs on its own because both tool folders have a module called ink."""
import os, sys, pickle, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../kaze-anim'))
import numpy as np
from multiprocessing import Pool
from clips_ren import *; from clips_foes import LOOKS, ALL, B as BASEL, PALE
from bake import *; from figure import *; from ink import paint
import clips_ren as CR
OUT = os.environ.get('KAZE_CACHE', '/tmp/kaze-cache') + '/story'; os.makedirs(OUT, exist_ok=True)
def L(who, **k): d = dict(LOOKS[who]) if who in LOOKS else look(); q = {**d, **k}; q.pop('B', None); q.pop('mats', None) if 'nomats' in k else 0; return look(**{a: b for a, b in q.items() if a != 'nomats'})
kid = dict(BASEL, hat=None, hair='wild', hak='short', hakw=.9, tails=16., sleeve=.7, wraps=False, saya=False, weapon='none', girth=.86, body=dict(head=1.12, shw=8.6, thigh=22., shank=21., upper=14., fore=12.))
lad = dict(BASEL, hat=None, hair='tail', mane=20., hak='short', hakw=.86, tails=18., sleeve=.6, wraps=False, saya=False, weapon='none', girth=.80, body=dict(head=.92, shw=9.2))
N = dict(two=0., saya=0., drawn=0., mood=0., gourd=0., hat=1., draw=0., arrow=0.)
walkP = lambda **k: [mk(p, N, k) for p in C['walk']['poses'][::2]]
runP = lambda **k: [mk(p, N, k) for p in C['run']['poses'][::2]]
S0 = mk(REST, STAND, N)
KN = mk(REST, C['seiza']['poses'][0] if 'seiza' in C else STAND, N)
J = {}  # name: (look, poses, dt, scale px per unit, box, wind)
Bx = (-62, -4, 62, 128)
J['gon'] = (L('gonroku', weapon='none', cape=None, tails=30.), [mk(S0, F(10, -9, 0, -14, 1, 0), yaw=80, pitch=3, sb=7, st=0, hp=14, hy=62, ra=-150, rr=27, rs=0, re=24, la=-30, lr=27, ls=0, le=24, y=47)], 1/24, 3.4, (-62, -4, 62, 124), (-30, 10, 0))
for i, (y, st, hy) in enumerate(((60, 1, 60), (78, -1, 88), (104, 1, 120), (64, -1, 70), (92, 1, 60), (110, 1, 140))): J[f'kid{i}'] = (look(**kid), [mk(S0, F(7 * st, -6 * st, 0, -10 if st > 0 else 0), y=47, yaw=y, pitch=5, sb=8, hp=6 + i * 2, hy=hy, ra=-60 + 9 * i, rr=20, rs=2, la=-64, lr=20, ls=-2, two=0.)], 1/24, 2.4, (-40, -4, 40, 118), (-20, 0, 0))
J['spearwalk'] = (LOOKS['spear'], [mk(p, sa=58, ra=-46, rr=17, rs=2, two=0., la=-86 + 14 * math.sin(i / 12 * 6.283), lr=25, ls=-2, hat=0.) for i, p in enumerate(ALL['spear']['walk']['poses'][::2])], 1/20, 2.5, (-60, -4, 110, 178), (-40, 0, 0))
J['ladrun'] = (look(**lad), runP(ra=-40, rr=13, rs=-3, la=-22, lr=14, ls=2, re=14, le=20, hy=20), 1/24, 2.6, Bx, (-160, 10, 0))
J['ladlook'] = (look(**lad), [mk(S0, F(16, -15, 0, -30), y=45, yaw=30, pitch=8, sb=10, hy=158, hp=4, ra=-40, rr=13, rs=-3, la=-20, lr=14, ls=2)], 1/24, 3.2, Bx, (-150, 14, 0))
J['ladtake'] = (look(**lad), [mk(S0, F(8, -7), y=48.5, yaw=24, pitch=-3, sb=-2, hp=-20, hy=14, ra=10, rr=23, rs=2, la=12, lr=23, ls=-1, re=6, le=6)], 1/24, 3.2, Bx, (-70, 30, 0))
J['master'] = (L('sotetsu', weapon='none', saya=False), [mk(S0, F(13, -11, 0, -12), y=46.5, yaw=32, pitch=10, sb=18, st=-4, hp=22, hy=16, ra=-24, rr=25, rs=2, la=-20, lr=25, ls=-2, re=8, le=8)], 1/24, 3.4, Bx, (-80, 30, 0))
J['hyoe'] = (L('hyoe', weapon='none', cape=46.), [mk(S0, F(9, -10), y=48, yaw=34, pitch=2, sb=5, hp=8, hy=20, ra=14, rr=27, rs=3, la=-84, lr=26, ls=-3, hat=0.)], 1/24, 3.2, (-62, -4, 70, 128), (-60, 0, 0))
J['pilgrim'] = (look(**dict(BASEL, weapon='none', saya=False, hat='kasa', hair='knot', hak='long', hakw=.8, tails=40., sleeve=.9, sleevew=1.2, girth=1.05)), walkP(ra=-34, rr=20, rs=1, sb=12, pitch=7, hp=14, hat=0.), 1/20, 1.5, (-50, -4, 60, 128), (-60, 0, 0))
J['ferry'] = (look(**dict(BASEL, weapon='none', saya=False, hat='kasa', hak='short', hakw=.95, tails=24., sleeve=.7, girth=1.0)), [mk(S0, F(15, -13, 0, -10), y=46 - 1.6 * math.sin(i / 12 * 6.283), yaw=36, pitch=9 + 5 * math.sin(i / 12 * 6.283), sb=12 + 5 * math.sin(i / 12 * 6.283), hp=12, hy=18, ra=6 - 9 * math.sin(i / 12 * 6.283), rr=21, rs=-4, la=-34 - 9 * math.sin(i / 12 * 6.283), lr=20, ls=5, re=24, le=16, hat=0.) for i in range(12)], 1/8, 2.4, Bx, (-40, 0, 0))
J['rensit'] = (look(), [mk(KN, hat=0., drawn=0., saya=0., two=0., ra=-60, rr=20, la=-60, lr=20, hp=14)], 1/24, 2.4, (-90, -4, 62, 100), (90, 10, 0))
J['renhome'] = (look(scarf=False, saya=False, weapon='none'), [mk(KN, hat=1., ra=-44, rr=21, la=-44, lr=21, hp=16, hy=18, pitch=4, sb=9)], 1/24, 3., (-60, -4, 62, 100), (-10, 0, 0))
J['oldsit'] = (L('sotetsu', weapon='none', saya=False), [mk(KN, hat=1., ra=-40, rr=21, la=-46, lr=20, hp=10, hy=20, pitch=2, sb=6)], 1/24, 3., (-60, -4, 62, 100), (-10, 0, 0))
J['mother'] = (look(**dict(BASEL, weapon='none', saya=False, hat=None, hair='long', mane=46., hak='long', hakw=.95, tails=34., sleeve=.95, sleevew=1.3, girth=.84, body=dict(shw=9.))), [mk(KN, hat=1., yaw=44, pitch=12, sb=22, hp=30, hy=30, ra=-52, rr=20, rs=-6, la=-40, lr=20, ls=4)], 1/24, 3.2, (-70, -4, 62, 100), (-10, 0, 0))
def job(k):
    lk, P, dt, sc, box, w = J[k]; fig = Figure(lk); n = len(P); P = [mk(REST, dict(mood=0., gourd=0., draw=0., arrow=0.), p) for p in P]; JS, X = cloth_run(fig, P, dt, wind=w, loop=n > 1, settle=50); F_ = []
    for i in range(n): im = paint(fig, JS[i], P[i], X[i], box, sc, seed=i % 3); F_.append((im, {q: tuple(map(float, JS[i][q])) for q in ('rwr', 'lwr', 'hd', 'nk', 'pel', 'rsh', 'lsh')}))
    pickle.dump(dict(s=sc, box=box, f=F_), open(f'{OUT}/{k}.pkl', 'wb')); return k
if __name__ == '__main__':
    ks = [k for k in J if not sys.argv[1:] or any(k.startswith(a) for a in sys.argv[1:])]
    with Pool(4) as p: print(*p.imap_unordered(job, ks))
    im = []
    for k in J:
        if not os.path.exists(f'{OUT}/{k}.pkl'): continue
        d = pickle.load(open(f'{OUT}/{k}.pkl', 'rb')); 
        for i in ([0, 4] if len(d['f']) > 1 else [0]): a = on(d['f'][i][0], (244, 238, 226)); r = 300 / a.height; im.append(a.resize((int(a.width * r), 300)).crop((0, 0, 260, 300)))
    sheet(im, 7, os.environ.get('KAZE_OUT', '/tmp') + '/cast.png')
