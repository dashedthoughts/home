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
# three ages, each with its own bones: a child is not a small man. Head to height: ten years 1 to 5.5, five years 1 to 5, a grown man 1 to 8.4
CH = dict(BASEL, ribbon=False, hat=None, hak='short', hakw=.92, sleeve=.72, wraps=False, saya=False, weapon='none', young=True)
ten = dict(CH, hair='knot', tails=11., girth=.70, body=dict(head=.91, headr=5.4, thigh=16.6, shank=15.8, ankle=3.2, foot=6.6, toe=3.2, heel=2.5, hipw=3.7, waist=6.6, chest=8.9, neckb=6.6, neck=1.7, shw=7.0, shy=-1.2, upper=11.2, fore=9.8, hand=2.3))
five = dict(CH, hair='knot', tails=9., girth=.62, body=dict(head=.84, headr=5.0, thigh=13.2, shank=12.6, ankle=2.8, foot=5.6, toe=2.7, heel=2.1, hipw=3.2, waist=5.8, chest=7.6, neckb=5.6, neck=1.2, shw=6.0, shy=-1., upper=9.2, fore=8.2, hand=2.0))
lad = dict(CH, hair='tail', mane=20., hak='long', haklen=.74, hakw=.80, tails=17., sleeve=.62, girth=.82, body=dict(head=.80, thigh=24.9, shank=23.9, ankle=3.8, waist=8., chest=10.8, neckb=8., shw=9.2, upper=15., fore=13.1)); kid = ten
N = dict(two=0., saya=0., drawn=0., mood=0., gourd=0., hat=1., draw=0., arrow=0.)
walkP = lambda **k: [mk(p, N, k) for p in C['walk']['poses'][::2]]
runP = lambda **k: [mk(p, N, k) for p in C['run']['poses'][::2]]
S0 = mk(REST, STAND, N)
KN = mk(REST, C['seiza']['poses'][0] if 'seiza' in C else STAND, N)
J = {}  # name: (look, poses, dt, scale px per unit, box, wind)
Bx = (-62, -4, 62, 128)
J['gon'] = (L('gonroku', weapon='none', cape=None, tails=30., sleeve=.95, sleevew=1.2), [mk(S0, F(10, -9, 0, -14, 1, 0), yaw=80, pitch=3, sb=7, st=0, hp=14, hy=62, ra=-112, rr=22, rs=0, re=34, la=-68, lr=22, ls=0, le=34, y=47)], 1/24, 3.4, (-62, -4, 62, 124), (-30, 10, 0))
HUG = dict(two=0., ra=-4, rr=16, rs=3, la=6, lr=16, ls=-3, re=6, le=8, lopen=0., ropen=0.)
J['kid0'] = (look(**ten), [mk(S0, F(7, -8, 0, -14), y=47, x=2, yaw=24, pitch=9, sb=12, hp=30, hy=8, **HUG)], 1/24, 3.4, (-40, -4, 46, 96), (-26, 4, 0))   # face hidden against him
J['kid1'] = (look(**five), [mk(S0, F(6, -7, 0, -16), y=48, x=1, yaw=30, pitch=2, sb=0, hp=-34, hy=14, **{**HUG, 'ra': 34, 'la': 26})], 1/24, 3.8, (-40, -4, 46, 80), (-20, 4, 0))   # looks up at him
J['kid2'] = (look(**ten), [mk(S0, F(8, -9, 0, -10), y=47.5, yaw=34, pitch=5, sb=8, st=10, hp=-8, hy=128, **{**HUG, 'la': -4})], 1/24, 3.4, (-40, -4, 46, 96), (-26, 4, 0))   # holds on, looks back at the fire
J['kid3'] = (look(**five), [mk(S0, F(5, -7, 0, -10), y=47.6, x=2, yaw=20, pitch=9, sb=12, hp=20, hy=10, **{**HUG, 'ra': -12, 'la': 0})], 1/24, 4.2, (-40, -4, 46, 80), (-16, 0, 0))   # pressed into her side
J['kid4'] = (look(**ten), [mk(S0, F(6, -7, 0, -8), y=48.5, yaw=34, pitch=3, sb=5, hp=-12, hy=16, two=0., ra=-26, rr=20, rs=1, la=-80, lr=21, ls=-1, re=8, le=6, lopen=0.)], 1/24, 4.2, (-40, -4, 46, 96), (-16, 0, 0))   # a hand on her shoulder, eyes on the soldier
SPW = lambda **k: mk(S0, F(8, -9, 0, 0), y=49, sa=78, ra=-40, rr=18, rs=2, two=0., la=-84, lr=25, ls=-2, hat=0., yaw=36, pitch=2, sb=6, **k)
J['spearask'] = (LOOKS['spear'], keyed([(0, SPW(hp=6, hy=14)), (7, mk(SPW(hp=30, hy=4), sb=15, pitch=6, x=2)), (11, mk(SPW(hp=30, hy=4), sb=15.6, pitch=6, x=2))], 12), 1/12, 3.4, (-60, -4, 80, 190), (-20, 0, 0))   # he stops, and bends to see
J['spearwalk'] = (LOOKS['spear'], [mk(p, sa=58, ra=-46, rr=17, rs=2, two=0., la=-86 + 14 * math.sin(i / 12 * 6.283), lr=25, ls=-2, hat=0.) for i, p in enumerate(ALL['spear']['walk']['poses'][::2])], 1/20, 2.5, (-60, -4, 110, 178), (-40, 0, 0))
J['ladrun'] = (look(**lad), runP(ra=-40, rr=13, rs=-3, la=-22, lr=14, ls=2, re=14, le=20, hy=20), 1/24, 2.6, Bx, (-160, 10, 0))
J['ladlook'] = (look(**lad), [mk(S0, F(16, -15, 0, -30), y=45, yaw=30, pitch=8, sb=10, hy=158, hp=4, ra=-40, rr=13, rs=-3, la=-20, lr=14, ls=2)], 1/24, 3.2, Bx, (-150, 14, 0))
J['ladtake'] = (look(**lad), [mk(S0, F(8, -7), y=48.5, yaw=24, pitch=12, sb=12, hp=26, hy=14, ra=-40, rr=21, rs=2, la=-36, lr=21, ls=-1, re=6, le=6)], 1/24, 3.2, Bx, (-70, 30, 0))
J['master'] = (L('sotetsu', weapon='none', saya=False), [mk(S0, F(13, -11, 0, -12), y=46.5, yaw=32, pitch=12, sb=20, st=-4, hp=24, hy=16, ra=-52, rr=23, rs=2, la=-48, lr=23, ls=-2, re=8, le=8)], 1/24, 3.4, Bx, (-80, 30, 0))
J['hyoe'] = (L('hyoe', weapon='none', cape=46.), [mk(S0, F(9, -10), y=48, yaw=34, pitch=2, sb=5, hp=8, hy=20, ra=14, rr=27, rs=3, la=-84, lr=26, ls=-3, hat=0.)], 1/24, 3.2, (-62, -4, 70, 128), (-60, 0, 0))
J['pilgrim'] = (look(**dict(BASEL, weapon='none', saya=False, hat='kasa', hair='knot', hak='long', hakw=.8, tails=40., sleeve=.9, sleevew=1.2, girth=1.05)), walkP(ra=-34, rr=20, rs=1, sb=12, pitch=7, hp=14, hat=0.), 1/20, 1.5, (-50, -4, 60, 128), (-60, 0, 0))
J['ferry'] = (look(**dict(BASEL, weapon='none', saya=False, hat='kasa', hak='short', hakw=.95, tails=24., sleeve=.7, girth=1.0)), [mk(S0, F(15, -13, 0, -10), y=46 - 1.6 * math.sin(i / 12 * 6.283), yaw=36, pitch=9 + 5 * math.sin(i / 12 * 6.283), sb=12 + 5 * math.sin(i / 12 * 6.283), hp=12, hy=18, ra=6 - 9 * math.sin(i / 12 * 6.283), rr=21, rs=-4, la=-34 - 9 * math.sin(i / 12 * 6.283), lr=20, ls=5, re=24, le=16, hat=0.) for i in range(12)], 1/8, 2.4, Bx, (-40, 0, 0))
J['rensit'] = (look(), [mk(KN, hat=0., drawn=0., saya=0., two=0., ra=-60, rr=20, la=-60, lr=20, hp=14)], 1/24, 2.4, (-90, -4, 62, 100), (90, 10, 0))
J['renhome'] = (look(scarf=False, saya=False, weapon='none'), [mk(KN, hat=1., ra=-44, rr=21, la=-44, lr=21, hp=16, hy=18, pitch=4, sb=9)], 1/24, 3., (-60, -4, 62, 100), (-10, 0, 0))
J['oldsit'] = (L('sotetsu', weapon='none', saya=False), [mk(KN, hat=1., ra=-40, rr=21, la=-46, lr=20, hp=10, hy=20, pitch=2, sb=6)], 1/24, 3., (-60, -4, 62, 100), (-10, 0, 0))
J['mother'] = (look(**dict(BASEL, weapon='none', saya=False, hat=None, hair='long', mane=46., hak='long', hakw=.95, tails=34., sleeve=.95, sleevew=1.3, girth=.84, body=dict(shw=9.))), [mk(KN, hat=1., yaw=34, pitch=6, sb=10, hp=2, hy=16, ra=-34, rr=20, rs=-2, la=-52, lr=18, ls=3, lopen=0.)], 1/24, 3.2, (-70, -4, 62, 100), (-10, 0, 0))
# the people of the road: they work, and bow when he goes by
VL = dict(BASEL, weapon='none', saya=False, hat='kasa', hak='short', hakw=.98, tails=26., sleeve=.72, girth=1.02); WM = dict(BASEL, weapon='none', saya=False, hat='kasa', hair='knot', hak='long', hakw=.86, tails=30., sleeve=.9, sleevew=1.15, girth=.88, body=dict(shw=9.))
SV = mk(S0, F(8, -8, 0, -10), y=48.5, yaw=34, pitch=4, sb=8, hp=10, hy=14, ra=-66, rr=22, rs=1, la=-74, lr=22, ls=-1, re=14, le=18, hat=0.)
HU = mk(SV, F(13, -12, 0, -14), y=47.5, yaw=36, pitch=-3, sb=-4, ra=62, rr=22, la=44, lr=22, hp=0); HD = mk(SV, F(17, -13, 0, -22), y=42, x=3, yaw=30, pitch=22, sb=30, ra=-34, rr=26, la=-48, lr=24, hp=26); HP = mk(HD, y=43.5, x=0, pitch=18, sb=26, ra=-50, rr=22, la=-64, lr=21)
J['hoe'] = (look(**VL), keyed([(0, HP), (4, mk(SV, y=47, ra=-10, la=-24, sb=12, pitch=6)), (8, HU), (10, mk(HU, ra=70, la=52)), (12, HD), (13.4, mk(HD, y=41)), (16, HP)], 17)[:16], 1/14, 2.2, (-50, -4, 74, 130), (-30, 6, 0))
def bows(y): return keyed([(0, SV), (4, mk(SV, F(4, -4), yaw=24, pitch=4, sb=6, ra=-86, la=-88, rr=25, lr=25)), (9, mk(SV, F(4, -4), y=48, x=-3, yaw=18, pitch=26, sb=34, hp=40, ra=-84, rr=26, la=-88, lr=26)), (12, mk(SV, F(4, -4), y=47.6, x=-3, yaw=18, pitch=28, sb=36, hp=42, ra=-84, rr=26, la=-88, lr=26)), (15, mk(SV, F(4, -4), y=48, x=-3, yaw=18, pitch=26, sb=34, hp=40, ra=-84, rr=26, la=-88, lr=26))], 16)
J['vbow'] = (look(**VL), bows(0), 1/14, 2.2, (-50, -4, 74, 130), (-20, 0, 0)); J['wbow'] = (look(**WM), bows(0), 1/14, 2.2, (-50, -4, 74, 130), (-20, 0, 0))
J['sweep'] = (look(**WM), [mk(SV, F(9, -8, 0, -12), y=46.5, yaw=34 + 16 * math.sin(i / 12 * 6.283), pitch=10, sb=16, hp=20, ra=-48 + 20 * math.sin(i / 12 * 6.283), rr=23, rs=3, la=-20 + 14 * math.sin(i / 12 * 6.283), lr=17, ls=2) for i in range(12)], 1/12, 2.2, (-50, -4, 74, 130), (-20, 0, 0))
J['angler'] = (look(**VL), [mk(KN, hat=0., y=KN['y'], yaw=30, pitch=3, sb=10 + 1.2 * math.sin(i / 12 * 6.283), hp=10 + 3 * math.sin(i / 12 * 6.283 - .6), ra=-14 + 2.5 * math.sin(i / 12 * 6.283), rr=23, rs=1, la=-30 + 2 * math.sin(i / 12 * 6.283), lr=20, ls=-1) for i in range(12)], 1/10, 2.2, (-60, -4, 70, 100), (-30, 0, 0))
J['kidwave'] = (look(**kid), [mk(S0, F(6, -5), y=46 + 7 * max(0, math.sin(i / 12 * 6.283)), yaw=40, pitch=-2, sb=0, hp=-6, hy=18, ra=78 + 24 * math.sin(i / 12 * 12.566), rr=24, rs=4, la=-70 + 30 * max(0, math.sin(i / 12 * 6.283)), lr=22, ls=-3, two=0., **({'rfy': 5 * max(0, math.sin(i / 12 * 6.283)), 'lfy': 5 * max(0, math.sin(i / 12 * 6.283))})) for i in range(12)], 1/14, 2.2, (-46, -4, 60, 132), (-20, 0, 0))
J['porter'] = (look(**VL), walkP(ra=34, rr=19, rs=2, la=-50, sb=8, pitch=5, hp=8, hat=0.), 1/16, 2.2, (-50, -4, 60, 130), (-40, 0, 0))
def stand(B): j = solve(mk(S0, F(4, -4), y=50.5, yaw=20, pitch=0, sb=0, hp=0), B); return float(j['hdb'][1] - 1. + 14.2 * B['head'])   # sole to crown of this body, standing straight
def job(k):
    lk, P, dt, sc, box, w = J[k]; fig = Figure(lk); n = len(P); P = [mk(REST, dict(mood=0., gourd=0., draw=0., arrow=0.), p) for p in P]; JS, X = cloth_run(fig, P, dt, wind=w, loop=n > 1, settle=50); F_ = []
    for i in range(n): im = paint(fig, JS[i], P[i], X[i], box, sc, seed=i % 3); F_.append((im, {q: tuple(map(float, JS[i][q])) for q in ('rwr', 'lwr', 'hd', 'nk', 'pel', 'rsh', 'lsh')}))
    pickle.dump(dict(s=sc, box=box, f=F_, stand=stand(fig.B)), open(f'{OUT}/{k}.pkl', 'wb')); return k
if __name__ == '__main__':
    ks = [k for k in J if not sys.argv[1:] or any(k.startswith(a) for a in sys.argv[1:])]
    with Pool(4) as p: print(*p.imap_unordered(job, ks))
    im = []
    for k in (ks if sys.argv[1:] else J):
        if not os.path.exists(f'{OUT}/{k}.pkl'): continue
        d = pickle.load(open(f'{OUT}/{k}.pkl', 'rb')); 
        for i in ([0, 4] if len(d['f']) > 1 else [0]): a = on(d['f'][i][0], (244, 238, 226)); r = 300 / a.height; im.append(a.resize((int(a.width * r), 300)).crop((0, 0, 260, 300)))
    sheet(im, 7, os.environ.get('KAZE_OUT', '/tmp') + '/cast.png')
