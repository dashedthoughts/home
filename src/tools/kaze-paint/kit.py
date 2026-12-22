"""Sprites more than one chapter uses: bamboo, grass, birds, wind marks, mist, falling things."""
from land import *

def grass_set(st, D=1.4, pig=INK, tint=None, s=1.5, n=4, h=26, name='tuft'):
    for i in range(n):
        def p(S, i=i):
            if tint: tuft(S, 0, 1, 7, h * 1.05, D * .55, tint, .5, 40 + i, 3.0, 1.2)
            tuft(S, 0, 1, 7 + i * 3, h * (.75 + .2 * i), D, pig, .45, 20 + i, 1.7, 1.05)
        st.sprite(f'{name}{i}', 110, h * 2 + 10, 50, h * 2, s, p)

def falling_leaf(st, name, pig, D=1.5, s=2., n=3, L=15):
    for i in range(n): st.sprite(f'{name}{i}', 26, 14, 13, 7, s, lambda S, i=i: leaf(S, -L / 2, 0, .06 * i, L, L * .24, D, pig, bend=.1 * (i - 1), dry=(0, .3), wet=.6))

def bird_set(st, name='bird', D=1.1, s=2., sz=1., pig=INK):
    """a far bird: two strokes and a body, six wing beats"""
    def p(S, i):
        a = math.cos(i / 6 * 6.28); k = 8 * sz
        for d in (-1, 1): S.stroke([(0, 0, .8), (d * k * .9, -a * k * .55 - k * .25, 1), (d * k * 2, -a * k * .95 + k * .2, .15)], 2.1 * sz, D * (1 if d > 0 else .8), dry=(0, .4), taper=(.05, .5), pig=pig, wet=.4)
        S.stroke([(-k * .5, k * .18, .3), (k * .1, 0, 1), (k * .8, -k * .06, .3)], 2.4 * sz, D, dry=(0, .2), taper=(.2, .4), pig=pig, wet=.5)
    st.sprite(name, 44 * sz, 34 * sz, 22 * sz, 19 * sz, s, p, frames=6)

def heron_set(st, D=1.2, s=1.8, name='heron'):
    """a white heron crossing low: paper body, ink only at the primaries, the bill and the trailing legs"""
    def p(S, i):
        a = math.cos(i / 6 * 6.28); lag = math.sin(i / 6 * 6.28)
        def wing(o, sh):
            tip = (-13 + o * 8, -30 * a - 5); mid = (-2 + o * 5, -16 * a - 7 + 3 * lag); poly = [(7 + o, -3), (mid[0] + 7, mid[1] - 2), tip, (mid[0] - 10, mid[1] + 6), (-8, 1)]; m = S.mask(poly, rough=.8, cell=8, blur=.35); S.cover(m, (1., .99, .97)); S.wash(m, sh, INK, edge=1.2, cell=10)
            for k in range(5): t = k / 4; bx, by = mid[0] + 3 - 12 * t, mid[1] + 1 + 5 * t; S.stroke([(bx, by, .5), (tip[0] - 5 * t, tip[1] + 9 * t, 1)], 2.2, D * (.35 + .75 * (k < 3)), dry=(.1, .7), taper=(.2, .2), wet=.4)
        wing(1.2, .22); m = S.mask([(-14, 1.5), (-4, -3.5), (8, -4), (16, -2.5), (13, 1.5), (2, 3.5), (-8, 3)], blur=.5); S.cover(m, (1., .99, .97)); S.wash(m, .16, INK, edge=1.6, cell=8)
        S.stroke([(12, -2, 1), (17, -6, .8), (21, -5, .8)], 3, .18, dry=(0, .2)); S.stroke([(21, -5.4, 1), (30, -3.6, .2)], 1.7, D, OCHRE and (0, .2), taper=(0, .6)); S.stroke([(20, -6.4, .6), (13, -8.4, 1), (9, -8, .1)], 1.2, D, dry=(0, .3))
        S.stroke([(-12, 1.5, 1), (-27, 3.4, .7), (-32, 3, .3)], 1.1, D * .8, dry=(0, .4)); wing(0, .1)
    st.sprite(name, 92, 90, 46, 48, s, p, frames=6)

def gust_set(st, D=.8, s=1.3, pig=INK):
    """the wind, written: one long loaded sweep that runs dry and lifts off in a curl"""
    for i in range(4):
        R = RNG(60 + i); L = [430, 360, 520, 300][i]; c = [26, 20, 34, 16][i]
        def p(S, L=L, c=c, R=R, i=i):
            P = [(-L + L * t, 14 * math.sin(t * 3.3 + i) * (1 - t * .4) - 10 * t, .35 + .9 * math.sin(math.pi * min(1, t * 1.05)) ** 1.3) for t in np.linspace(0, 1, 9)]; x, y = P[-1][:2]
            for j in range(1, 12): a = j / 11 * 5.1; r = c * (1 - j / 14); P.append((x + math.sin(a) * r, y - (1 - math.cos(a)) * r, max(.2, .95 - j * .055)))
            S.stroke(P, [15, 10, 19, 8][i], D, dry=(.2, .62), taper=(.3, .12), pig=pig, wet=.35, side=.6, seed=60 + i)
            for q in range(3): o = R.uniform(-26, 26); a = R.uniform(.05, .4); S.stroke([(-L * (1 - a) + L * (.55) * t, o + 8 * math.sin(t * 3 + i + q), 1) for t in np.linspace(0, 1, 6)], R.uniform(1.2, 3), D * .8, dry=(.2, .95), taper=(.3, .6), pig=pig, wet=.2)
        st.sprite(f'gust{i}', L + 90, 150, L + 20, 100, s, p)

def mists(st, col=None, a=.92):
    for i in range(3): st.sprite(f'mist{i}', [760, 620, 900][i], [120, 90, 150][i], [380, 310, 450][i], [60, 45, 75][i], .55, lambda S, i=i: mist(S, [740, 600, 880][i], [112, 84, 140][i], a, 11 + i, col))

def ripples(st, pig=INK, D=.7, s=1.3):
    for i in range(4): st.sprite(f'rip{i}', 170, 14, 85, 7, s, lambda S, i=i: [S.stroke([(-60 + 22 * j + i * 4, (j % 2) * 1.6 + k * 4 - 2, .4 + .8 * ((j + i + k) % 3 == 0)) for j in range(6)], [3.2, 2.2, 4, 1.6][i] * (1 - .4 * k), D, dry=(.05, .7), taper=(.3, .5), pig=pig, wet=.5) for k in range(1 + i % 2)])

def smoke_set(st, D=.34, s=.9, pig=INK):
    for i in range(3): st.sprite(f'smoke{i}', 90, 90, 45, 45, s, lambda S, i=i: S.wash(S.warp(np.exp(-((np.meshgrid(S.xs(), S.ys())[0] / 17) ** 2 + (np.meshgrid(S.xs(), S.ys())[1] / 14) ** 2))
        .astype(np.float32), 9, 26, 5 + i), D, pig, edge=.8, cloud=.8, cell=24, seed=i))

def bamboos(st, prefix, n, h, w, D, pig, lpig, s, leafD, L, seed=0, side=1.5, start=.28, wsp=250, ghost=None, dens=1., cov=0., tone=.55):
    """whole stalks, foliage included, each its own habit: where it leans, how high the leaves begin, which side is bare"""
    for i in range(n):
        def p(S, i=i):
            R = RNG(seed + i * 17); W = w * R.uniform(.8, 1.2); H = h * R.uniform(.9, 1.02); P = culm(S, 0, 0, H, W, D, pig, seed=seed + i, lean=R.uniform(-.035, .035), curve=R.uniform(-.05, .06), cov=cov, tone=tone); pref = 1 if i % 2 else -1
            for j, q in enumerate(P):
                t = -q[1] / H
                if t < start + R.uniform(-.08, .1) or R.random() > .42 * dens: continue
                d = pref if R.random() < .68 else -pref; a = -.55 * R.uniform(.4, 1.5); a = a if d > 0 else math.pi - a; l = L * R.uniform(.8, 2.)
                if ghost: spray(S, q[0], q[1] + 8, a + .25 * d, l * .9, int(R.integers(2, 4)), L * 1.1, leafD * .3, ghost, int(R.integers(1e9)), .4)
                spray(S, q[0], q[1], a, l, int(R.integers(2, 5)), L, leafD * R.uniform(.7, 1.15), lpig, int(R.integers(1e9)), .35)
        st.sprite(f'{prefix}{i}', wsp, h * 1.08 + 20, wsp / 2, h * 1.08, s, p)
