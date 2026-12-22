"""Shared pieces every chapter uses: the written wind, mist, smoke, water glints, birds, the fox, ink clouds and floods."""
from kit import *
st = Stage(0, 'shared', (.972, .957, .918))
gust_set(st, 1., pig=INK); mists(st); ripples(st, D=1.5); smoke_set(st, .5); bird_set(st, D=2.4)

def storm(S, seed, D):  # two wet clouds hung from the top corners, with runs; the middle stays open for the sun (and for his name)
    ax = np.abs(S.xs()) / 500; hang = np.interp(ax, [0, .3, .52, .8, 1], [0, 0, .5, 1., 1.15])[None, :]; Y = S.ys()[:, None]; m = np.clip(1.5 * (1 - (Y - 6) / (205 * hang + 1e-3)), 0, 1.5) * (hang > .02); bloom(S, np.clip(m * (.65 + .7 * noise(1, S.w, 170 * S.s, RNG(seed), 3)[0][None, :]), 0, 1.25).astype(np.float32), D, INK, seed, 120, .7, .2, .55, .95, .6)
    for i in range(9): x = S.R.uniform(270, 470) * S.R.choice([-1, 1]); drip(S, x, S.R.uniform(60, 120), S.R.uniform(30, 110), D * .8, INK, S.R.uniform(1.4, 3), i)
    S.splat(S.R.choice([-1, 1]) * 330, 190, 40, 70, (.8, 4), D)
for i in range(2): st.sprite(f'storm{i}', 1000, 330, 500, 0, .85, lambda S, i=i: storm(S, 5 + i * 9, 1.9))
for i in range(3): st.sprite(f'blot{i}', 340, 340, 170, 170, 1.0, lambda S, i=i: (bloom(S, ell(S, 0, 0, 165, 165, 2) * 1.35, 2.6, INK, 31 + i * 5, 58, .5, .05, .42, .62, .35), S.splat(0, 0, 40, 90, (.8, 4), 2.4)))
def glow(S): X, Y = np.meshgrid(S.xs(), S.ys()); d = np.hypot(X, Y); n = S.noise(40, 4, seed=3); S.ink((np.exp(-(d / 42) ** 1.5) * np.clip((118 - d) / 60, 0, 1) * (.55 + .7 * n) * .62).astype(np.float32), AMBER)
st.sprite('glow', 240, 240, 120, 120, .6, glow)

# what lives along the whole road: posed in beast_cast.py and story_cast.py, drawn by the brush that draws the fighters
for n, s in (('crowsit', 1.6), ('crowfly', 1.5), ('crowup', 1.5), ('heronwalk', 1.2), ('heronfish', 1.2), ('heronup', 1.2), ('heron', 1.2), ('foxsit', 1.5), ('foxrun', 1.5), ('carpa', 1.1), ('carpb', 1.1), ('vbow', 1.9), ('wbow', 1.9), ('kidwave', 1.9), ('deergraze', 1.3), ('deerlook', 1.3), ('deerstand', 1.3), ('deerrun', 1.3)): st.cast(n, s=s)
st.cast('angler', tool='rod', s=1.9); st.cast('sweep', tool='broom', s=1.9)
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
