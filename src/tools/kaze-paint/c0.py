"""Shared pieces every chapter uses: the written wind, mist, smoke, water glints, birds, the fox, ink clouds and floods."""
from kit import *
st = Stage(0, 'shared', (.972, .957, .918))
gust_set(st, 1., pig=INK); mists(st); ripples(st, D=1.5); smoke_set(st, .5); bird_set(st, D=2.4); heron_set(st, D=2.2)

def storm(S, seed, D):  # two wet clouds hung from the top corners, with runs; the middle stays open for the sun (and for his name)
    ax = np.abs(S.xs()) / 500; hang = np.interp(ax, [0, .3, .52, .8, 1], [0, 0, .5, 1., 1.15])[None, :]; Y = S.ys()[:, None]; m = np.clip(1.5 * (1 - (Y - 6) / (205 * hang + 1e-3)), 0, 1.5) * (hang > .02); bloom(S, np.clip(m * (.65 + .7 * noise(1, S.w, 170 * S.s, RNG(seed), 3)[0][None, :]), 0, 1.25).astype(np.float32), D, INK, seed, 120, .7, .2, .55, .95, .6)
    for i in range(9): x = S.R.uniform(270, 470) * S.R.choice([-1, 1]); drip(S, x, S.R.uniform(60, 120), S.R.uniform(30, 110), D * .8, INK, S.R.uniform(1.4, 3), i)
    S.splat(S.R.choice([-1, 1]) * 330, 190, 40, 70, (.8, 4), D)
for i in range(2): st.sprite(f'storm{i}', 1000, 330, 500, 0, .85, lambda S, i=i: storm(S, 5 + i * 9, 1.9))
for i in range(3): st.sprite(f'blot{i}', 340, 340, 170, 170, 1.0, lambda S, i=i: (bloom(S, ell(S, 0, 0, 165, 165, 2) * 1.35, 2.6, INK, 31 + i * 5, 58, .5, .05, .42, .62, .35), S.splat(0, 0, 40, 90, (.8, 4), 2.4)))
person_set(st); st.sprite('crow', 60, 40, 28, 28, 2., crow, frames=2)
def glow(S): X, Y = np.meshgrid(S.xs(), S.ys()); d = np.hypot(X, Y); n = S.noise(40, 4, seed=3); S.ink((np.exp(-(d / 42) ** 1.5) * np.clip((118 - d) / 60, 0, 1) * (.55 + .7 * n) * .62).astype(np.float32), AMBER)
st.sprite('glow', 240, 240, 120, 120, .6, glow)

def fox_body(S, sp, hd, tail, legs, D=2.2, eye=True, ear=1.):
    """sp: spine points chest..hip (x, y, half thickness). Rust wash over paper, ink only at feet, ears, back line"""
    up = [(x, y - t) for x, y, t in sp]; dn = [(x, y + t) for x, y, t in sp]; F = mixp(RUST, OCHRE, .45)
    for pts, far in legs:
        S.stroke([(p[0], p[1], 1.25 - .3 * i) for i, p in enumerate(pts)], 4.2, 1.1 if far else 1.0, pig=F, dry=(0, .3), taper=(0, .1)); S.stroke([((pts[-2][0] + pts[-1][0]) / 2, (pts[-2][1] + pts[-1][1]) / 2, 1), pts[-1] + (.9,), (pts[-1][0] + 2.4, pts[-1][1], .7)], 3, D, dry=(0, .3), taper=(.1, .2))
    S.stroke([(tail[0][0], tail[0][1], .5)] + [(p[0], p[1], q) for p, q in zip(tail[1:-1], (1., 1.25, 1.1))] + [tail[-1] + (.15,)], 11, 1.05, pig=F, dry=(0, .75), taper=(.1, .25)); S.stroke([tail[-2] + (1,), tail[-1] + (.2,)], 7, D * .8, dry=(.1, .9), taper=(.2, .5))
    m = S.mask(up + dn[::-1], blur=.5); S.cover(m); S.wash(m, .8, F, edge=.7, cell=10); S.stroke([(x, y - t * .75, 1) for x, y, t in sp], 3.4, .9, pig=F, dry=(.1, .7)); S.stroke([(x, y - t, .8) for x, y, t in sp], 1.5, D * .7, dry=(.1, .8), taper=(.2, .4))
    S.stroke([(sp[0][0] - 3, sp[0][1] - 1, 1.1), (hd[0] - 3, hd[1] + 1.5, .8)], 7.5, .9, pig=F, dry=(0, .3), taper=(0, 0), wet=.6)
    x, y, a = hd; c, s = math.cos(a), math.sin(a); q = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    m = S.mask([q(-6, 4.4), q(-6.4, -3), q(-2, -5.4), q(3, -3.4), q(13.4, 2), q(12.6, 3.6), q(3, 5)], blur=.4); S.cover(m); S.wash(m, .85, F, edge=.8, cell=8); S.cover(S.mask([q(-3, 4.6), q(3, 1.8), q(11, 3), q(3, 5)], blur=.5) * .85)
    for e in (-4.6, -.6): S.cover(S.mask([q(e - 2, -4), q(e - 1.4, -12.5 * ear), q(e + 2.2, -4)])); S.stroke([q(e, -3.6) + (1.3,), q(e - 1, -12.4 * ear) + (.25,)], 3.8, D * (1.1 if e > -2 else .8), dry=(0, .2), taper=(0, .3))
    S.stroke([q(11.8, 1.6) + (1,), q(13.4, 2.2) + (1,)], 2.4, D * 1.2, dry=(0, 0), taper=(0, 0)); eye and S.stroke([q(3, -1.1) + (.7,), q(5.4, -.3) + (1,)], 1.5, D * 1.2, dry=(0, 0), taper=(0, 0))
def foxsit(S, i): fox_body(S, [(8, -27, 5.5), (5, -21, 7), (0, -13, 8), (-7, -6.5, 6.5), (-11, -4, 4)], (11, -35.5, .1 - .12 * i), [(-9, -4), (-20, -3), (-29, -7 - 3 * i), (-31, -15 - 4 * i), (-26, -22 - 3 * i)], [([(9, -20), (9.5, -9), (9, 0)], 1), ([(5, -18), (6, -8), (5, 0)], 0), ([(-5, -6), (1, -4), (3, 0)], 0)], ear=1 - .12 * i)
st.sprite('foxsit', 100, 70, 50, 62, 2.2, foxsit, frames=2)
def foxrun(S, i):
    a = i / 8 * 6.283; ex = math.cos(a); lift = max(0, math.sin(a)) * 5; y = -17 - lift; L = 15 + 4 * ex; arch = -3.4 * (1 - ex) * .5
    f = lambda ph, k: math.sin(a + ph) * k; sp = [(L, y + 1, 5.4), (L * .4, y + arch, 6), (-L * .4, y + arch - .5, 5.6), (-L, y + 1.5, 6)]
    fl = lambda x0, ph, d: ([(x0, y + 3), (x0 + 3 * d + (13 * ex + f(ph, 5)) * .5, y + 10 + f(ph + 1, 2)), (x0 + 13 * ex * (1 if d > 0 else -1) + f(ph, 6), min(0, y + 18 + f(ph + 1.4, 4)))])
    fox_body(S, sp, (L + 8, y - 6 - 2 * ex, .12 * ex), [(-L - 3, y + 1), (-L - 13, y - 1 - f(1, 2)), (-L - 24, y - 2 - f(.6, 4)), (-L - 34, y + 1 - f(.2, 6)), (-L - 43, y + 2 - f(-.2, 8))], [(fl(L - 2, .5, 1), 1), (fl(-L + 3, .5, -1), 1), (fl(L, 0, 1), 0), (fl(-L + 1, 0, -1), 0)], ear=.8)
st.sprite('foxrun', 150, 70, 76, 60, 2.2, foxrun, frames=8)
if __name__ == '__main__':
    K = os.environ.get('KAZE_OUT', '/tmp')
    def show():
        ims = [(n, s) for n, s in st.sprites.items()]; W = 1600; can = np.ones((1500, W, 3), np.float32) * np.float32(st.paper); x = y = rh = 0
        for n, s in ims:
            im = s['im'][:, :1000]; h, w = im.shape[:2]
            if x + w > W: x = 0; y += rh + 6; rh = 0
            if y + h > 1500: break
            a = im[..., 3:] / 255.; can[y:y + h, x:x + w] = can[y:y + h, x:x + w] * (1 - a) + im[..., :3] / 255. * a; x += w + 6; rh = max(rh, h)
        Image.fromarray((can * 255).astype(np.uint8)).save(f'{K}/c0.png')
    show()
    if '-p' in sys.argv: st.save()
