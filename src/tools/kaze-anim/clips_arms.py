"""What the road gives him. Three weapons handed over by people he has beaten, each with its own stance, weight and answers."""
import copy
from clips_foes import *
from figure import PROP
LOOKS = dict(
  r_split=look(name='r_split', weapon='katana', saya=False, blade=47., bladew=3.0, curve=.9),
  r_spear=look(name='r_spear', weapon='spear', saya=False, blade=66., butt=40.),
  r_fans=look(name='r_fans', weapon='fans', saya=False, blade=19., mats={PROP:(.30,.55)}),
)
ARM = ('two', 'ra', 'rr', 'rs', 're', 'sa', 'ss', 'la', 'lr', 'ls', 'le', 'lopen', 'grip')
def carry(name, A, keep=.2, legs=None, **k):
    """a move he already knows, with the new thing in his hands: his arms go to the carry, a little of the old swing stays"""
    c = copy.deepcopy(C[name]); m = {q: float(np.mean([d.get(q, 0.) for d in c['poses']])) for q in ('ra', 'rr', 'sa', 'la')}
    for d in c['poses']:
        o = {q: d.get(q, 0.)-m[q] for q in m}
        for q in ARM:
            if q in A: d[q] = A[q]+(o[q]*keep if q in ('ra', 'la') else o[q]*keep*.5 if q in ('rr', 'sa') else 0.)
        d['drawn'] = 1.; d['saya'] = 0.
        if legs: d.update(legs)
    c.update(k); return c
def hit(W, M, E, G, n, t, mid=None, over=None):
    nw, na, nr = n
    k = [(0, mk(G)), (nw*.62, W), (nw*.86, dict(W, x=W['x']-.8, y=W['y']-.6)), (nw, M)]
    if mid: k.append((nw+na*.35, mid))
    k += [(nw+na*.75, E), (nw+na+nr*.12, over or dict(E, x=E['x']+1., y=E['y']-.7)), (nw+na+nr*.46, dict(E, x=E['x']+.6)), (nw+na+nr*.8, mk(G, F(24, -18, 0, -28), x=4, y=G['y']-2.5)), (nw+na+nr-1, G)]
    return cut(k, nw, na, nr, *t)
def base(A, G, GD, blk, par, run):
    c = {}
    c['guardidle'] = clip(breathe(G, 28, 1.2, .5), fps=16, loop=True)
    c['stalk'] = carry('stalk', A); c['runsword'] = carry('runsword', run); c['jump'] = carry('jump', A); c['land'] = carry('land', A)
    c['dodge'] = carry('dodge', run, .1); c['dash'] = carry('dash', run, .1); c['hit'] = carry('hit', A, .5); c['dead'] = carry('dead', A, .5); c['dead']['hold'] = True
    c['guardin'] = clip(keyed([(0, G), (2, dict(GD, x=GD['x']-.6)), (4, GD)], 5), fps=60)
    c['guard'] = clip(breathe(GD, 20, .8), fps=16, loop=True)
    c['block'] = clip(keyed([(0, dict(blk, mood=1.)), (3, dict(blk, x=blk['x']-1.5, mood=1.)), (7, mk(GD, x=-5, mood=.4)), (10, mk(GD, mood=0.))], 11), fps=36)
    c['parry'] = clip(keyed([(0, GD), (1.5, par[0]), (4, par[1]), (9, dict(par[1], x=par[1]['x']-1.5)), (13, G)], 14), fps=40)
    return c

# ---- the splitter: Gonroku's bamboo blade. Everything starts at the hips and nothing stops early.
SPG = mk(CG, F(20, -20, 0, -12), y=44, yaw=46, st=-10, ra=-36, rr=18, sa=58, re=26, le=28)
KSP = dict(two=1., ra=-60, rr=20, rs=2, re=20, sa=158, ss=8, le=22, grip=7.5, la=-70, lr=18, ls=0, lopen=0.)     # over the shoulder
RSP = dict(KSP, ra=-112, rr=24, sa=-160, ss=10)
GDS = mk(SPG, F(18, -20, 0, -22), y=42, x=-3, yaw=36, st=-2, ra=0, rr=17, sa=92, ss=-10, re=32, le=34)
def split():
    c = base(KSP, SPG, GDS, mk(GDS, x=-11, y=39, sa=112, sb=-2, pitch=-7, hp=12), (mk(GDS, F(26, -21, 0, -38), x=7, y=41, yaw=24, st=12, ra=20, rr=26, sa=56), mk(GDS, F(28, -22, 0, -42), x=9, y=41, yaw=14, st=20, ra=30, rr=26, sa=26, ss=40)), RSP)
    H = mk(HASSO, y=42.5, x=-6, yaw=66, st=-30, sa=134, ra=40)
    c['slash1'] = hit(H, mk(END1, x=6, y=41, ra=18, rr=27, sa=34, yaw=26, st=0, sb=12, pitch=10), mk(END1, F(38, -21, 0, -50), y=34.5, x=14, sa=-52, ra=-56), SPG, (7, 6, 17), (.17, .10, .36), mid=mk(END1, x=10, ra=-16, sa=-8))
    c['slash2'] = hit(mk(LOW2, y=35.5, x=3), mk(LOW2, F(30, -18, 0, -44), x=9, y=40, yaw=26, st=6, ra=-30, rr=27, rs=2, sa=-16, sb=10, pitch=8), mk(END2, two=1., y=48, x=14, sa=92, ra=66, rr=23), SPG, (7, 6, 17), (.17, .10, .38), mid=mk(END2, two=1., x=12, y=45, ra=14, sa=30))
    c['slash3'] = hit(mk(JODAN, y=43, x=-7, sa=142, ra=100, rr=17, sb=-9), mk(SPLIT, F(38, -23, 0, -50), y=38, x=12, pitch=13, sb=14, ra=26, rr=27, sa=44), mk(SPLIT, y=29, x=19), SPG, (10, 7, 22), (.26, .12, .52), mid=mk(SPLIT, y=33, x=15, ra=-14, rr=27.5, sa=-4))
    LEAP = mk(JODAN, F(16, -14, -18, -50, 17, 14), y=54, x=6, sa=150, ra=104, sb=-14, pitch=-9)
    k = [(0, SPG), (6, mk(SPG, y=36, x=-6, ra=-46, rr=16, sa=70, pitch=16, sb=18)), (11, mk(LEAP, y=50)), (17, LEAP), (20, mk(SPLIT, F(38, -23, 0, -50, 3, 2), y=42, x=14, pitch=15, sb=16, ra=30, rr=27, sa=50)), (22, mk(SPLIT, y=31, x=19, ra=-14, sa=-4)), (24, mk(SPLIT, F(44, -26, 0, -62), y=27, x=22, sb=30, ra=-52, sa=-40)),
         (27, mk(SPLIT, F(44, -26, 0, -62), y=26, x=22, sb=33, ra=-56, sa=-46)), (38, mk(SPLIT, F(44, -26, 0, -62), y=27, x=21.5, sb=31, ra=-55, sa=-44)), (45, mk(SPG, F(29, -20, 0, -38), x=8, y=39)), (50, SPG)]
    c['heavy'] = cut(k, 20, 7, 24, .48, .12, .58); c['airslash'] = copy.deepcopy(C['airslash'])
    b = sword(SPG)['bash']; c['counter'] = cut([(0, SPG)], 1, 0, 0, .01, .01, .01) if 0 else dict(b, dt=[.10/b['seg3'][0]]*b['seg3'][0]+[.12/b['seg3'][1]]*b['seg3'][1]+[.36/b['seg3'][2]]*b['seg3'][2], ev=b['seg3'][0]); c['counter'].pop('seg3', None)
    return c

# ---- the spear: Ono's. Distance is the whole argument.
KSR = dict(two=1., ra=-72, rr=21, rs=4, re=16, sa=14, ss=6, le=20, grip=16., la=-70, lr=18, ls=0, lopen=0.)
RSR = dict(KSR, two=0., ra=-104, rr=25, rs=5, sa=8, ss=8, la=-40, lr=19, ls=-3)
WH = mk(SG, F(18, -20, 0, -22), y=43.5, x=-3, yaw=20, st=8, pitch=3, sb=5, two=0., ra=-6, rr=21, rs=-4, re=22, sa=30, ss=8, la=-70, lr=16, ls=-2, le=24, lopen=1., grip=6.)
def spr():
    c = base(KSR, SG, WH, mk(SG, F(14, -23, 8, -24), x=-10, y=40.5, yaw=30, pitch=-6, sb=0, ra=-4, rr=16, sa=86, grip=16., hp=12), (mk(SG, F(24, -20, 0, -36), x=5, y=42, yaw=28, st=12, ra=6, rr=22, sa=62, grip=16.), mk(SG, F(25, -20, 0, -38), x=6, y=42, yaw=18, st=20, ra=14, rr=23, sa=30, grip=16.)), RSR)
    n = 16; w = []   # the wheel: the shaft turns in front of him and nothing thin gets through
    for i in range(n):
        p = i/n; d = dict(REST, **WH); d['sa'] = 30+360*p; d['rr'] += 1.2*np.sin(2*np.pi*p); d['ra'] += 5*np.sin(2*np.pi*p); d['y'] += .5*np.cos(4*np.pi*p); w.append(d)
    c['guard'] = clip(w, fps=40, loop=True)
    P1 = mk(SG, F(15, -22, 6, -10), y=40.5, x=-9, yaw=66, st=-8, pitch=2, sb=6, ra=-62, rr=11, rs=3, sa=5, grip=16., re=26, le=26)
    ST = mk(SG, F(40, -25, 0, -58), y=34, x=18, yaw=14, st=22, pitch=20, sb=16, ra=-12, rr=28.5, rs=2, sa=1, grip=17., hp=4)
    c['slash1'] = hit(mk(P1, x=-6, y=42), mk(ST, x=8, y=37, yaw=30, ra=-22, rr=23), ST, SG, (5, 5, 14), (.11, .08, .28))
    c['slash2'] = hit(mk(P1, F(22, -20, 0, -24), x=2, y=37, ra=-84, sa=16, pitch=12), mk(ST, x=12, y=37, yaw=26, ra=-20, rr=24, sa=18), mk(ST, F(42, -26, 0, -58), y=39, x=20, ra=18, sa=26, pitch=10, sb=8), SG, (5, 5, 14), (.11, .08, .30))
    b = spear()['sweep']; S = b['seg3']; c['slash3'] = dict(b, dt=[.20/S[0]]*S[0]+[.12/S[1]]*S[1]+[.46/S[2]]*S[2], ev=S[0]); c['slash3'].pop('seg3')
    UPS = mk(SG, F(12, -20, 0, -12), y=47, x=-5, yaw=50, st=-12, pitch=-6, sb=-8, ra=88, rr=19, sa=128, grip=15., re=38, le=36)
    c['heavy'] = hit(UPS, mk(ST, F(34, -23, 0, -50), y=40, x=12, ra=30, rr=26, sa=48, pitch=12), mk(ST, F(42, -26, 0, -60), y=29, x=20, ra=-44, rr=26, sa=-14, pitch=26, sb=26), SG, (17, 6, 20), (.38, .10, .46), mid=mk(ST, y=33, x=17, ra=-10, rr=27, sa=12))
    b = spear()['lunge']; S = b['seg3']; c['counter'] = dict(b, dt=[.09/S[0]]*S[0]+[.12/S[1]]*S[1]+[.34/S[2]]*S[2], ev=S[0]); c['counter'].pop('seg3')
    c['airslash'] = hit(mk(UPS, F(16, -10, -14, -40, 16, 11), y=52), mk(ST, F(18, -14, -12, -50, 12, 9), y=50, x=4, ra=10, rr=26, sa=20, pitch=10), mk(ST, F(16, -16, -20, -54, 8, 7), y=49, x=6, ra=-46, rr=26, sa=-34, pitch=16), mk(SG, F(12, -11, -20, -30, 2, 2), y=49), (4, 5, 11), (.08, .08, .24))
    return c

# ---- the fans: Shizu's. Close, quick, and the air belongs to them.
FG = mk(GUARD, F(15, -15, 0, -20), y=46, yaw=24, st=6, pitch=3, sb=4, two=0., ra=-12, rr=22, rs=-3, re=20, sa=52, ss=8, la=-52, lr=18, ls=-5, le=22, lopen=0.)
KFA = dict(two=0., ra=-58, rr=22, rs=3, re=20, sa=-30, ss=8, la=-104, lr=22, ls=1, le=18, lopen=0., grip=6.8)
RFA = dict(KFA, ra=-140, rr=26, rs=5, sa=-160, la=-150, lr=25, ls=-2)
GDF = mk(FG, F(16, -18, 0, -20), y=44, x=-2, yaw=16, ra=6, rr=17, rs=-6, sa=74, ss=-6, la=-14, lr=18, ls=4, le=34)
def fan():
    c = base(KFA, FG, GDF, mk(GDF, x=-9, y=41, pitch=-6, sb=0, hp=12, rr=14, lr=14), (mk(GDF, F(22, -18, 0, -32), x=5, yaw=2, st=20, ra=20, rr=26, sa=40, la=-120, lr=23), mk(GDF, F(24, -19, 0, -36), x=7, yaw=-8, st=26, ra=44, rr=26, sa=60, la=-150, lr=25)), RFA)
    A = mk(FG, F(14, -17, 6, -14), x=-3, yaw=56, st=-22, ra=58, rr=21, sa=110, la=-30, lr=24)
    c['slash1'] = hit(A, mk(FG, F(28, -17, 0, -36), x=6, y=43, yaw=20, st=8, ra=14, rr=27, sa=10, la=-110, lr=22), mk(FG, F(30, -18, 0, -40), x=9, y=41, yaw=4, st=20, pitch=12, sb=12, ra=-46, rr=27, sa=-50, la=-160, lr=24), FG, (4, 4, 10), (.05, .07, .17))
    c['slash2'] = hit(mk(FG, F(29, -17, 0, -36), x=6, y=42, yaw=2, st=24, ra=-70, rr=21, sa=-60, la=-168, lr=23), mk(FG, F(29, -18, 0, -38), x=9, y=43, yaw=40, st=-6, la=-30, lr=27, ra=-96, rr=22, sa=-100), mk(FG, F(30, -19, 0, -42), x=11, y=45, yaw=70, st=-24, la=38, lr=27, ra=-130, rr=24, sa=-140), FG, (4, 4, 10), (.05, .07, .18))
    c['slash3'] = hit(mk(FG, F(20, -18, 0, -24), x=0, y=38, yaw=86, st=-30, pitch=8, sb=12, ra=-70, rr=15, ss=60, la=-60, lr=14), mk(FG, F(32, -20, 0, -46), x=9, y=42, yaw=26, st=6, ra=0, rr=28, sa=4, la=4, lr=22), mk(FG, F(34, -22, 0, -48), x=13, y=42, yaw=-14, st=30, ra=24, rr=28, sa=30, la=176, lr=28, ls=2), FG, (6, 5, 15), (.10, .09, .32))
    c['heavy'] = hit(mk(FG, F(16, -22, 0, -20), x=-7, y=35, yaw=84, st=-36, pitch=14, sb=20, ra=-130, rr=22, sa=-120, la=-110, lr=22), mk(FG, F(34, -21, 0, -48), x=8, y=44, yaw=26, st=8, ra=-20, rr=28, sa=-10, la=-36, lr=26), mk(FG, F(36, -23, 0, -52), x=14, y=50, yaw=-6, st=30, pitch=-4, sb=-8, ra=66, rr=28, sa=82, la=48, lr=27), FG, (14, 6, 18), (.30, .10, .40), mid=mk(FG, F(35, -22, 0, -50), x=12, y=47, yaw=8, st=20, ra=26, rr=29, sa=36, la=8, lr=27))
    c['counter'] = dict(copy.deepcopy(c['slash3']), dt=[.08/6]*6+[.12/5]*5+[.32/15]*15)
    c['airslash'] = hit(mk(A, F(16, -10, -14, -40, 16, 11), y=52), mk(FG, F(18, -14, -12, -50, 12, 9), y=50, x=4, ra=14, rr=27, sa=10, la=20, lr=24), mk(FG, F(16, -16, -20, -54, 8, 7), y=49, x=6, ra=-50, rr=27, sa=-56, la=-40, lr=25, pitch=16), mk(FG, F(12, -11, -20, -30, 2, 2), y=49), (4, 5, 11), (.06, .08, .22))
    return c
ALL = dict(r_split=split(), r_spear=spr(), r_fans=fan())
for w, cs in ALL.items():
    for k in list(cs):
        cs[k] = copy.deepcopy(cs[k])
        for d in cs[k]['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            d['drawn'] = 1.; d['saya'] = 0.; d.pop('F_', None)
if __name__ == '__main__': print({w: sum(len(c['poses']) for c in v.values()) for w, v in ALL.items()})
