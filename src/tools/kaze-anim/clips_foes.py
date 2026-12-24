"""Everyone he meets on the road. Silhouette first: you should know who it is from the shadow."""
from clips_ren import *
from figure import look, SASH, SCARF, COAT, HAK_R, HAK_L, TAIL, SLV_R, SLV_L, HAIR, BEARD, STRAW, HAT, ARMOR, SKIN, WRAP
PALE = {COAT:(.36,.85), HAK_R:(.84,.7), HAK_L:(1.02,.6), TAIL:(.42,.9), SLV_R:(.38,.85), SLV_L:(.60,.8)}
B = dict(scarf=False, red=[])
# trousers gathered at the knee blew up into balloons: rough men wear them long and torn off at the shin (haklen)
LOOKS = dict(
  bandit=look(**B, name='bandit', girth=1.12, hak='long', haklen=.76, hakw=.92, tails=20., sleeve=None, hat=None, hair='wild', headband=True, saya=False, blade=40., bladew=1.25, curve=3.2),
  spear=look(**B, name='spear', girth=1.0, hak='long', hakw=.92, tails=18., sleeve=.55, hat='jingasa', armor='light', weapon='spear', saya=False),
  archer=look(**B, name='archer', girth=.94, hak='long', hakw=1.0, tails=24., sleeve=.6, hat='kasa', weapon='bow', saya=False, mats={HAT:(1.05,.5)}),
  brute=look(**B, name='brute', girth=1.55, hak='long', haklen=.78, hakw=.98, bighand=True, tails=22., sleeve=None, hat=None, hair='wild', beard=.8, armor='heavy', weapon='club', saya=False, body=dict(head=.86, shw=13.5, upper=17., fore=15.5), blade=52.),
  duelist=look(**B, name='duelist', girth=.94, hak='long', hakw=1.0, tails=32., sleeve=.8, sleevew=1.1, hat=None, hair='knot', mane=26., saya=True, mats=PALE),
  gonroku=look(**B, name='gonroku', girth=1.4, hak='short', hakw=1.25, tails=24., sleeve=None, hat=None, hair='wild', beard=1.2, cape=40., saya=False, blade=52., bladew=2.7, curve=1.0, body=dict(head=.86, shw=12.6), headband=True),
  ono=look(**B, name='ono', girth=.98, hak='long', hakw=1.0, tails=26., sleeve=.8, hat='kasa', cape=52., weapon='spear', onearm=True, saya=False, blade=84., mats={HAT:(.9,1.1)}),
  shizu=look(**B, name='shizu', girth=.86, hak='long', hakw=1.12, tails=38., sleeve=.9, sleevew=1.35, hat=None, hair='long', mane=58., saya=True, blade=48., mats=PALE, body=dict(shw=9.2)),
  hyoe=look(**B, name='hyoe', girth=1.62, hak='long', hakw=1.35, tails=26., sleeve=None, hat='jingasa', beard=.7, armor='heavy', weapon='club', saya=False, body=dict(head=.88, shw=14., upper=17., fore=15.5), blade=58., cape=None),
  sotetsu=look(**B, name='sotetsu', girth=1.0, hak='long', hakw=1.2, tails=42., sleeve=.95, sleevew=1.45, hat=None, hair='old', mane=24., manepart=BEARD, beard=1.7, saya=True, blade=48., mats={**PALE, HAIR:(.2,.7), COAT:(.62,.7), TAIL:(.62,.75), SLV_R:(.60,.7)}),
)
for k in ('bandit', 'gonroku'): LOOKS[k]['bandtone'] = .02
LOOKS['shizu']['ribbonpart'] = LOOKS['duelist']['ribbonpart'] = SASH

NW, NA, NR = 18, 7, 19
def att(W, hold, con, end, G, nw=NW, na=NA, nr=NR, mid=None, over=None, lag=None):
    """windup (ease in, creeping hold, first of the swing) | the strike | overshoot, stuck there a moment, recover"""
    k = [(0, G)] + ([(nw*.28, W)] if W else []) + [(nw*.62, hold), (nw*.86, dict(hold, x=hold['x']-1.0, y=hold['y']-.7)), (nw, con)]
    if mid: k.append((nw+1.4, mid))
    k += [(nw+3.2, end), (nw+na-1, over or dict(end, x=end['x']+1.2, y=end['y']-.6)), (nw+na+nr*.42, dict(end, x=end['x']+.6)), (nw+na+nr*.75, mk(G, F(24, -18, 0, -30), x=5, y=G['y']-3)), (nw+na+nr-1, G)]
    return dict(clip(keyed(k, nw+na+nr, lag=lag or dict(hp=.8, hy=.8, sa=.3)), seg=[(nw, .55), (na, .12), (nr, .5)]), seg3=[nw, na, nr])
def ov(d, **k): return dict(d, **k)

HASSO = mk(GUARD, F(16, -19, 0, -14), y=45, x=-3, yaw=56, st=-24, pitch=1, sb=2, ra=26, rr=16.5, rs=2, sa=104, re=36, le=34, hp=5, hy=16)
def sword(G=GUARD, S=0.):
    c = {}
    c['cut'] = att(mk(HASSO, y=46.5), mk(HASSO, y=43.5, x=-6, yaw=62, st=-28, sa=124, ra=34), mk(END1, x=6, y=41, ra=16, rr=27, sa=30, st=2, yaw=24, sb=12, pitch=10), END1, G, mid=mk(END1, x=9, ra=-18, rr=27, sa=-12))
    c['cut2'] = att(None, mk(LOW2, x=2, y=37), mk(LOW2, F(29, -18, 0, -44), x=9, y=42, yaw=26, st=6, ra=-30, rr=27, rs=2, sa=-16, two=.4, sb=10, pitch=8), END2, mk(G, F(30, -18, 0, -38), y=39, x=6, ra=-56, sa=-50), nw=15, mid=mk(END2, x=12, y=46, ra=14, sa=30, two=0.))
    c['flurry'] = att(None, mk(UP1, x=-4, sa=142), mk(END1, x=6, y=41, ra=16, rr=27, sa=30, st=2, yaw=24, sb=12, pitch=10), mk(END1, y=40, sa=-36, ra=-42), G, nw=14, na=6, nr=8)
    c['flurry2'] = att(None, mk(LOW2, x=3, y=39), mk(LOW2, F(29, -18, 0, -44), x=9, y=42, yaw=26, st=6, ra=-30, rr=27, rs=2, sa=-16, two=.4, sb=10, pitch=8), END2, mk(G, F(30, -18, 0, -38), y=40, x=6, ra=-46, sa=-38), nw=13, na=6, nr=8, mid=mk(END2, x=12, y=46, ra=14, sa=30, two=0.))
    c['flurry3'] = att(None, mk(BK3, x=-3), mk(END3, F(33, -21, 0, -46), x=7, y=37.5, yaw=30, st=-2, ra=-20, rr=27, rs=8, sa=0, ss=62, two=.6), END3, mk(G, F(26, -18, 0, -34), y=46, x=6, ra=44, sa=70), nw=15, na=7, nr=20, mid=mk(END3, x=12, yaw=8, ra=-14, rr=28.5, rs=0, ss=4, two=0.))
    c['lunge'] = att(None, mk(CROUCH, y=31, x=-9, sa=184), mk(THR, x=6, y=33, yaw=20, ra=-24, sa=10, ss=60), mk(THR, y=31), G, nw=20, na=9, nr=22, mid=mk(THR, x=15, ss=16))
    c['rthrust'] = att(None, mk(GUARD, F(18, -20, 0, -36), y=38, x=-6, yaw=64, st=-26, pitch=10, sb=12, ra=-32, rr=13, rs=4, sa=2, ss=6, re=34, le=26), mk(THR, x=8, y=36, yaw=24, st=6, ra=-14, rr=23, sa=2, ss=3, two=.6), mk(THR, sa=1, ra=-8), G, nw=18, na=8, nr=20)
    c['thrust'] = c['rthrust']
    c['overhead'] = att(mk(JODAN, y=47), mk(JODAN, y=43, x=-7, sb=-9, ra=100, rr=17, sa=138, pitch=-7), mk(SPLIT, F(38, -23, 0, -50), y=38, x=12, pitch=13, sb=14, ra=26, rr=27, sa=44), SPLIT, G, nw=22, na=7, nr=22, mid=mk(SPLIT, y=33, x=15, ra=-14, rr=27.5, sa=-4))
    c['sweep'] = att(None, mk(BK3, y=36, x=-6, ra=-66, sa=-4, ss=164, pitch=14, sb=18), mk(END3, y=29, x=6, yaw=30, pitch=24, sb=26, st=0, ra=-52, rr=27, rs=6, sa=-24, ss=72, two=.4), mk(END3, y=28, x=12, pitch=26, sb=28, ra=-54, rr=27, sa=-22, ss=-50, rs=-10), G, nw=20, na=8, nr=21, mid=mk(END3, y=28, x=11, yaw=8, pitch=25, sb=27, ra=-52, rr=28, sa=-24, ss=8, two=0.))
    c['bash'] = att(None, mk(GUARD, F(16, -20, 0, -20), y=38, x=-9, yaw=60, st=-20, pitch=10, sb=14, ra=-40, rr=11, rs=2, sa=86, re=34, le=34), mk(GUARD, F(34, -22, 0, -50), y=38, x=10, yaw=24, st=8, pitch=20, sb=12, ra=-12, rr=22, sa=82), mk(GUARD, F(40, -24, 0, -58), y=36, x=17, yaw=14, st=14, pitch=26, sb=12, ra=-4, rr=26, sa=74), G, nw=18, na=8, nr=21)
    return c
SG = mk(GUARD, F(18, -18, 0, -16), y=45, yaw=44, st=6, pitch=4, sb=6, ra=-42, rr=19, rs=-1, sa=8, ss=0, grip=17., re=16, le=22, hp=5, hy=14)
def spear(G=SG):
    c = {}
    PULL = mk(SG, F(15, -22, 6, -10), y=40.5, x=-9, yaw=66, st=-8, pitch=2, sb=6, ra=-62, rr=11, rs=3, sa=5, grip=16., re=26, le=26)
    STAB = mk(SG, F(40, -25, 0, -58), y=34, x=18, yaw=14, st=22, pitch=20, sb=16, ra=-12, rr=28.5, rs=2, sa=1, grip=17., hp=4)
    c['thrust'] = att(mk(SG, y=43, x=-3), PULL, mk(STAB, x=8, y=37, yaw=30, ra=-22, rr=23), STAB, G, nw=18, na=7, nr=22)
    c['lunge'] = att(mk(SG, y=41, x=-5), mk(PULL, y=33, x=-11, pitch=16, sb=16, sa=2), mk(STAB, F(34, -26, 0, -60), x=8, y=32, ra=-20, rr=24, pitch=26), mk(STAB, F(44, -30, 0, -66), y=29, x=21, pitch=30), G, nw=20, na=9, nr=24)
    c['sweep'] = att(None, mk(SG, F(16, -20, 0, -16), y=38, x=-6, yaw=84, st=-30, pitch=8, sb=14, ra=-46, rr=17, rs=8, sa=2, ss=152, grip=15.), mk(SG, F(32, -22, 0, -46), y=31, x=6, yaw=36, st=0, pitch=20, sb=22, ra=-48, rr=25, rs=8, sa=-15, ss=78, grip=15.), mk(SG, F(34, -23, 0, -50), y=30, x=11, yaw=-4, st=26, pitch=20, sb=24, ra=-46, rr=25, rs=-8, sa=-15, ss=-40, grip=15.), G, nw=20, na=9, nr=23, mid=mk(SG, F(34, -23, 0, -50), y=30, x=10, yaw=14, st=12, pitch=20, sb=24, ra=-46, rr=27, rs=2, sa=-16, ss=14, grip=15.))
    return c
CG = mk(GUARD, F(19, -19, 0, -10), y=45.5, yaw=44, st=-8, pitch=7, sb=9, ra=-30, rr=17, rs=2, sa=74, re=30, le=30, grip=7.5)
def club(G=CG):
    s_ = sword(G); c = {k: s_[k] for k in ('overhead', 'bash', 'sweep', 'cut', 'cut2')}; return c

def react(G, S):
    """what every fighter needs besides his strikes"""
    c = {}
    c['idle'] = clip(breathe(G, 26, 1.3, .6), fps=15, loop=True)
    GD = mk(G, y=G['y']-1.5, x=-1, ra=G['ra']+18, rr=G['rr']-2, sa=G['sa']+(46 if S == 'sword' else 30 if S == 'spear' else 20), re=28, le=28)
    c['guard'] = clip(keyed([(0, G), (3, mk(GD, sa=GD['sa']+6)), (6, GD)], 7), fps=40)
    c['block'] = clip(keyed([(0, mk(GD, x=-8, y=GD['y']-3, pitch=-6, sb=-2, sa=GD['sa']+18, rr=GD['rr']-2)), (3, mk(GD, F(14, -23, 10, -20), x=-9, y=GD['y']-3.4, pitch=-7, sb=-3, sa=GD['sa']+20)), (7, mk(GD, x=-4)), (10, GD)], 11), dur=.3)
    HIT = dict(st=14, hp=-18, hr=8, two=0., ra=4, rr=22, sa=G['sa']+58, la=-14, lr=22, lopen=1.)
    if S == 'bow': HIT.update(two=0., sa=G['sa']+20)
    c['stun'] = clip(keyed([(0, mk(G, F(12, -20, 16, 0, 3, 0), y=43.5, x=-6, pitch=-16, sb=-14, **HIT)), (3, mk(G, F(10, -24, 22, 0, 5, 0), y=42, x=-10, pitch=-18, sb=-18, **ov(HIT, ra=12))), (8, mk(G, F(13, -24, 0, 0), y=40, x=-8, pitch=8, sb=15, hp=20, two=.4)), (13, mk(G, x=-2, y=G['y']-1)), (15, G)], 16, lag=dict(hp=.8, sa=.8, ra=.4)), dur=.4)
    LIMP = mk(G, F(15, -23, 0, -12), y=36, x=-10, yaw=40, pitch=14, sb=26, st=-4, hp=30, two=0., ra=-82, rr=26, rs=5, sa=-58, la=-70, lr=22, ls=3, le=10, lopen=1.)
    if S == 'bow': LIMP.update(sa=G['sa']-50)
    c['openin'] = clip(keyed([(0, mk(G, F(8, -22, 18, 0, 4, 0), y=43, x=-7, pitch=-14, sb=-16, **dict(HIT, ra=46, rr=25, sa=G['sa']+90))), (4, mk(G, F(8, -25, 24, 0, 6, 0), y=41, x=-13, pitch=-20, sb=-20, **dict(HIT, ra=66, rr=26, sa=G['sa']+112))), (10, mk(LIMP, y=38, x=-12, sb=14, hp=10)), (15, LIMP)], 16, lag=dict(hp=1., sa=1., ra=.6)), dur=.45)
    c['open'] = clip(breathe(LIMP, 22, 3.0, .8), fps=20, loop=True)
    # two ways to die
    c['die1'] = clip(keyed([(0, mk(G, F(11, -20, 16, 0, 3, 0), y=44, x=-5, pitch=-16, sb=-18, **HIT)), (5, mk(G, F(8, -24, 24, 0, 7, 0), y=43, x=-11, yaw=52, pitch=-20, sb=-24, **dict(HIT, ra=40, rr=26, la=22, lr=25, hp=-34, sa=G['sa']+80))), (11, mk(G, F(9, -20, 10, -20), y=36, x=-14, yaw=60, pitch=-16, sb=-18, **dict(HIT, ra=10, la=0, hp=-26, sa=G['sa']+30))),
        (17, mk(G, F(12, -8, 30, -50, 4, 0), y=22, x=-22, yaw=50, pitch=-44, sb=-12, **dict(HIT, ra=30, rr=26, la=40, hp=-50, sa=40))), (22, mk(G, F(16, 2, 60, 30, 5, 2), y=9, x=-28, yaw=40, pitch=-80, sb=-6, **dict(HIT, ra=80, rr=26, rs=8, la=110, lr=26, hp=-84, sa=100))), (25, mk(G, F(15, 4, 50, 40, 2, 1), y=8.4, x=-29, yaw=40, pitch=-84, sb=0, **dict(HIT, ra=120, rr=26, rs=10, la=140, lr=26, hp=-88, sa=172))),
        (28, mk(G, F(15, 5, 55, 45, 2, 1), y=9., x=-29, yaw=40, pitch=-83, sb=0, **dict(HIT, ra=124, rr=26, rs=10, la=142, lr=26, hp=-86, sa=176))), (32, mk(G, F(14, 6, 60, 50, 1, 1), y=8.2, x=-29, yaw=40, pitch=-85, sb=2, **dict(HIT, ra=126, rr=26, rs=10, la=144, lr=26, hp=-88, sa=178)))], 34, lag=dict(hp=1.2, ra=.8, la=.8, sa=1.2)), fps=34)
    d = C['dead']['poses']; q = keyed([(0, mk(G, F(11, -20, 16, 0, 3, 0), y=44, x=-5, pitch=-14, sb=-16, **HIT)), (5, mk(G, F(12, -21, 0, 0), y=41, x=-7, pitch=8, sb=20, hp=30, two=0., ra=-60, rr=20, sa=-20, la=-50, lr=14, ls=6)), (14, mk(G, F(12, -20, 0, -20), y=39, x=-5, pitch=10, sb=22, hp=34, two=0., ra=-66, rr=22, sa=-40, la=-50, lr=13, ls=6)),
        (22, mk(G, F(-8, -20, -76, -82, 1, 1), y=21, x=0, pitch=8, sb=18, hp=24, two=0., ra=-60, rr=24, sa=-62, la=-48, lr=13, ls=6)), (30, mk(G, F(-8, -20, -80, -84, 1, 1), y=20.4, x=0, pitch=12, sb=24, hp=40, two=0., ra=-62, rr=25, sa=-60, la=-52, lr=14, ls=5)), (38, mk(G, F(-20, -32, -86, -88, 1, 1), y=9.5, x=6, pitch=78, sb=10, hp=78, two=0., ra=-14, rr=26, sa=-6, la=-40, lr=14, ls=2, rs=6)), (40, mk(G, F(-22, -33, -86, -88, 1, 1), y=8.2, x=6, pitch=85, sb=3, hp=84, two=0., ra=-6, rr=26.5, sa=-1, la=-40, lr=14, ls=2, rs=6)), (45, mk(G, F(-22, -33, -86, -88, 1, 1), y=7.9, x=6, pitch=85, sb=3, hp=85, two=0., ra=-6, rr=26.5, sa=-1, la=-40, lr=14, ls=2, rs=6))], 46, lag=dict(hp=.9))
    c['die2'] = clip(q, fps=30)
    for k in ('die1', 'die2'): c[k]['hold'] = True
    P, st = gait(24, WALK, stance=.60, lift=0., hipadd=2, flex=10, amp=dict(hip=1.1, knee=.85, ank=.85))
    keep = {k: G[k] for k in G if k not in ('y', 'x', 'yaw', 'pitch', 'st', 'sb', 'roll') and not k.startswith(('rf', 'lf')) and k not in ('rk', 'lk', 'z')}
    def up(p, d):
        cc = np.cos(2*np.pi*p); s = np.sin(2*np.pi*p); c2 = np.cos(4*np.pi*(p-.1))
        return dict(keep, yaw=G['yaw']-5*cc, pitch=8, sb=G['sb']+2, st=G['st']+5*cc, roll=1.6*s, ra=G['ra']+1.6*c2, sa=G['sa']+2.4*np.cos(4*np.pi*(p-.2)))
    c['walk'] = clip(add(P, up), loop=True, stride=st, dur=st/105, vel=60)
    # the standoff: hand on the weapon, waiting; a twitch; the tell; the fall is die1
    return c
def standoff(G):
    W = mk(IAI, y=42, hy=16) ; T = mk(IAI, y=36.5, x=-4, pitch=16, sb=21, st=-20, ra=-56, rr=14)
    return dict(sowait=clip(breathe(W, 26, 1.), fps=12, loop=True), sotell=clip(keyed([(0, W), (3, mk(T, y=37.5)), (12, T)], 13), dur=.42),
        sofeint=clip(keyed([(0, W), (2, mk(W, y=40.8, ra=-50, st=-19)), (5, mk(W, y=41, ra=-52, st=-18)), (9, W)], 10), dur=.32),
        sostrike=clip(keyed([(0, mk(T, drawn=1., sa=188)), (3, mk(SLASHED, F(34, -26, 0, -56), y=32, yaw=26, st=0, ra=-26, rr=24, sa=4, ss=74)), (6, mk(SLASHED, ss=14, ra=2, sa=12)), (9, SLASHED), (19, mk(SLASHED, y=26.6)), (27, mk(GUARD, two=1., saya=0.))], 28), fps=36))
AG = mk(GUARD, F(15, -16, 0, -6), y=48, yaw=74, st=6, pitch=0, sb=2, ra=-84, rr=24, rs=2, two=0., lr=25, la=-40, ls=0, lopen=0., sa=0, hp=2, hy=20, draw=0., arrow=0., re=10, le=10)
def archer():
    c = {}
    NOCK = dict(draw=.25, arrow=1.); FULL = mk(AG, F(18, -17), y=46.5, yaw=84, st=4, pitch=-2, sb=0, la=4, lr=29, ra=8, rr=11.5, rs=0, re=44, sa=2, draw=1., arrow=1., hp=0, hy=8)
    k = [(0, AG), (5, mk(AG, la=-20, lr=27, ra=-30, rr=20, rs=-8, re=24)), (6, dict(arrow=1., draw=.1)), (9, mk(AG, la=0, lr=28, ra=-2, rr=20, rs=-14, re=36, draw=.2, arrow=1.)), (16, FULL), (21, mk(FULL, rr=11.2, y=46.3)), (22, dict(FULL)), (22.9, dict(arrow=1., draw=1.)), (23, mk(FULL, arrow=0., draw=0., ra=30, rr=20, rs=6, st=16)), (26, mk(FULL, arrow=0., draw=0., ra=44, rr=24, rs=10, st=20, lr=28.5)), (33, mk(FULL, arrow=0., draw=0., ra=30, rr=23, rs=8, st=16)), (43, AG)]
    c['shoot'] = dict(clip(keyed(k, 44), seg=[(23, .85), (3, .06), (18, .7)]), seg3=[23, 3, 18]); return c
def boss(G, S):
    """the leap back into his second stance, and the long bow of a beaten man"""
    AIR = mk(G, F(8, -16, -20, -50, 16, 12), y=50, x=0, pitch=16, sb=18, hp=0)
    c = dict(shift=clip(keyed([(0, mk(G, F(12, -20, 16, 0, 3, 0), y=42, pitch=-14, sb=-14, hp=-14)), (4, mk(G, y=34, pitch=14, sb=18)), (8, AIR), (14, mk(AIR, y=52)), (19, mk(G, F(22, -24, 0, -50), y=28, pitch=22, sb=24, hp=4)), (27, mk(G, F(22, -23, 0, -44), y=31, pitch=18, sb=20, hp=4)), (37, mk(G, F(20, -21, 0, -30), y=40, pitch=6, sb=6, ra=G['ra']+30, sa=G['sa']+40, hp=-4)), (44, mk(G, y=G['y']-2))], 45), dur=1.5))
    DN = mk(G, F(4, -16, 0, -80), y=25, x=0, pitch=12, sb=20, hp=30, two=0., saya=0., ra=-52, rr=24, sa=-78 if S != 'bow' else 0, la=-60, lr=20, ls=2, rk=18)
    c['fall'] = clip(keyed([(0, mk(G, F(11, -20, 16, 0, 3, 0), y=44, x=-5, pitch=-16, sb=-18, hp=-20, two=0., ra=10, rr=24, sa=G['sa']+60, la=-10, lr=22)), (6, mk(G, F(9, -24, 20, 0, 4, 0), y=42, x=-10, pitch=-18, sb=-20, hp=-28, two=0., ra=20, rr=25, sa=G['sa']+76, la=0, lr=23)), (18, mk(G, F(10, -22, 0, -10), y=39, x=-8, pitch=6, sb=16, hp=14, two=0., ra=-54, rr=25, sa=-50, la=-60, lr=18)), (30, mk(DN, y=27, sb=14)), (38, DN), (58, mk(DN, y=24.6, sb=23, hp=36))], 60, lag=dict(hp=1.)), fps=27)
    c['fall']['hold'] = True; c['down'] = clip(breathe(mk(DN, y=24.6, sb=23, hp=36), 28, 1.8), fps=11, loop=True)
    return c
def pick(d, *k): return {q: d[q] for q in k}
sw = sword(); sp = spear(); cl = club()
ALL = dict(
  bandit={**react(GUARD, 'sword'), **pick(sw, 'cut', 'cut2'), **standoff(GUARD)},
  spear={**react(SG, 'spear'), **pick(sp, 'thrust', 'lunge')},
  archer={**react(AG, 'bow'), **archer()},
  brute={**react(CG, 'club'), **pick(cl, 'overhead', 'bash')},
  duelist={**react(GUARD, 'sword'), **pick(sw, 'cut', 'flurry', 'flurry2', 'flurry3', 'rthrust'), **standoff(GUARD)},
  gonroku={**react(CG, 'sword'), **boss(CG, 'sword'), **pick(sword(CG), 'cut', 'cut2', 'flurry', 'flurry2', 'flurry3', 'lunge')},
  ono={**react(SG, 'spear'), **boss(SG, 'spear'), **pick(sp, 'thrust', 'lunge', 'sweep')},
  shizu={**react(GUARD, 'sword'), **boss(GUARD, 'sword'), **pick(sw, 'cut', 'cut2', 'flurry', 'flurry2', 'flurry3', 'rthrust')},
  hyoe={**react(CG, 'club'), **boss(CG, 'club'), **pick(cl, 'overhead', 'bash', 'sweep', 'cut', 'cut2')},
  sotetsu={**react(GUARD, 'sword'), **boss(GUARD, 'sword'), **pick(sw, 'cut', 'cut2', 'rthrust', 'flurry', 'flurry2', 'flurry3', 'lunge', 'sweep', 'overhead')},
)
import copy
for who, cs in ALL.items():
    for k in cs:
        c = cs[k] = copy.deepcopy(cs[k])
        for d in c['poses']:
            for q in ('mood', 'gourd', 'draw', 'arrow'): d.setdefault(q, 0.)
            if who == 'ono': d['two'] = 0.; d['saya'] = 0.; d['la'] = -88.; d['lr'] = 24.; d['ls'] = -2.; d['lopen'] = 1.
            if who in ('spear', 'archer', 'brute', 'bandit', 'gonroku', 'hyoe') : d['saya'] = 0.
            if who in ('spear', 'ono', 'brute', 'hyoe', 'archer'): d['drawn'] = 1.
            if who == 'bandit' and k.startswith('so') and d['drawn'] < .5: d['drawn'] = 1.; d['sa'] = 150.
if __name__ == '__main__':
    import clips_ren; a = sum(len(c['poses']) for c in clips_ren.C.values()); b = {w: sum(len(c['poses']) for c in v.values()) for w, v in ALL.items()}; print('ren', a, b, 'total', a+sum(b.values()))
