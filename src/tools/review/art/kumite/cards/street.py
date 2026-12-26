# NEON KUMITE · the four backdrops of the large views: our own painted streets, set up in depth and photographed far out of focus.
# python street.py <media/kumite>   writes back-tunnel, back-bar, back-city, back-dusk (.webp). The ground line is the lower edge of each picture.
from PIL import Image, ImageDraw
import numpy as np, sys, os
from scipy.signal import fftconvolve
from scipy.ndimage import gaussian_filter
M = sys.argv[1].rstrip('/') + '/'; W, H = 1500, 780; OW = 1000
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
def pic(n): return Image.open(M + n + '.webp').convert('RGBA')
def lens(r, soft=.34):  # a round opening with a very soft edge: small lamps swell, no ring is left
    n = int(r * 2.2) + 2; y, x = np.mgrid[-n:n + 1, -n:n + 1]; k = 1 / (1 + np.exp((np.hypot(x, y) - r) / (r * soft))); return k / k.sum()
def blur(a, r):
    k = lens(r); p = len(k) // 2; b = np.pad(a, ((p, p), (p, p), (0, 0)), 'edge'); return np.stack([np.maximum(0, fftconvolve(b[..., i], k, 'valid')) for i in range(a.shape[2])], -1)
def light(im, gain, knee=.45, tint=(1, 1, 1)):  # premultiplied light. Lamps are far brighter than paper can say
    a = np.asarray(im).astype(float) / 255; c = lin(a[..., :3]); l = c.max(-1, keepdims=True); c = c * (1 + gain * np.clip((l - knee) / (1 - knee), 0, 1) ** 1.6) * np.array(tint); return np.concatenate([c * a[..., 3:], a[..., 3:]], -1)
def over(b, f): return b * (1 - f[..., 3:]) + f[..., :3]
def place(im, box, size=(W, H)):  # box: x0 y0 x1 y1 on the canvas
    o = Image.new('RGBA', size, (0, 0, 0, 0)); q = im.resize((round(box[2] - box[0]), round(box[3] - box[1])), Image.LANCZOS); o.paste(q, (round(box[0]), round(box[1]))); return o
def crowd(name, at, h):  # onlookers half way between the wall and us, only their shapes
    s = pic(name); cw, ch = s.width / 6, s.height / 3; o = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for v, pose, x, k in at:
        q = s.crop((round(v * cw), round(pose * ch), round((v + 1) * cw), round((pose + 1) * ch))); hh = round(h * k); q = q.resize((round(hh * cw / ch), hh), Image.LANCZOS); o.alpha_composite(q, (round(x - q.width / 2), max(0, H - hh + round(hh * .02))))
    return o
def finish(c, name, tone, amt, expo=1., haze=None, side=None):
    y, x = np.mgrid[0:H, 0:W]; u, v = x / W, y / H
    if haze is not None: hc, ha, hy, hs = haze; g = ha * np.exp(-((v - hy) / hs) ** 2)[..., None]; c = c * (1 - g * .6) + lin(np.array(hc)) * g
    if side is not None:
        for sx, w, col, a in side:  # something near and dark at the edge of the frame, and the light that falls past it
            m = (a / (1 + np.exp((np.abs(u - sx) - w) / .016)))[..., None]; c = c * (1 - m) + lin(np.array(col)) * m
    l = (c * [.25, .65, .1]).sum(-1, keepdims=True); c = c * (1 - amt) + l * np.array(tone) * amt; c = c * expo; c = c / (1 + c * .55)
    c = c + gaussian_filter(c, (38, 38, 0)) * .28  # the glow of wet air
    im = Image.fromarray((np.clip(srgb(np.clip(c, 0, 1)), 0, 1) * 255).round().astype('u1')).resize((OW, round(OW * H / W)), Image.LANCZOS)
    f = M + f'back-{name}.webp'; im.save(f, 'WEBP', quality=84, method=6); print(name, im.size, os.path.getsize(f))
def wall(n, x0, w, top=.2):  # the wall w times as wide as the frame, its foot on the lower edge, seen from x0 (part of the wall)
    i = pic(n); ww = W * w; hh = ww * i.height / i.width; f = (H * (1 - top)) / hh * 1.0; return place(i.resize((round(ww), round(H * (1 - top)))), (-x0 * ww, H * top, -x0 * ww + ww, H))
base = np.zeros((H, W, 3)) + lin(np.array([.02, .035, .055]))
far = lambda n, box, r, g, tint=(1, 1, 1): over(base, blur(light(place(pic(n), box), g, .5, tint), r))
which = sys.argv[2:] or ['tunnel', 'bar', 'city', 'dusk']
if 'tunnel' in which:  # one lamp on the brick, and the cold mouth of the underpass
    b = far('alley-far', (0, 60, W, 700), 20, 3); b = over(b, blur(light(wall('alley-wall', .12, 2.0, -.16), 3.2, .42, (1.5, .62, .27)), 15)); b = over(b, blur(light(crowd('alley-crowd', [(3, 0, 1090, .62), (0, 0, 1200, .66)], H * .8), 0, .5, (.5, .7, .8)), 8))
    finish(b, 'tunnel', (.72, 1.05, 1.18), .17, 1.9, ((.13, .27, .33), .5, .78, .3))
if 'bar' in which:  # the lit doors under the tracks
    b = far('viaduct-far', (0, 0, W, 640), 20, 3); b = over(b, blur(light(wall('viaduct-wall', .16, 2.1, .06), 4, .5, (1, .74, .5)), 17)); b = over(b, blur(light(crowd('viaduct-crowd', [(1, 0, 330, .66), (4, 0, 1180, .64), (0, 0, 1290, .68)], H * .8), 0, .5, (.6, .5, .5)), 8))
    finish(b, 'bar', (1.25, .92, .7), .26, .52, ((.34, .17, .1), .32, .8, .3))
if 'city' in which:  # high up: a hundred windows and the red lamps on the roofs
    b = far('viaduct-far', (-300, -60, W + 300, H + 90), 24, 70, (.62, .8, 1.25)); b = over(b, blur(light(wall('roof-wall', .5, 2.0, .3), 10, .5, (.45, .55, .9)), 11))
    finish(b, 'city', (.62, .85, 1.45), .35, .5, ((.12, .19, .38), .45, .95, .3))
if 'dusk' in which:  # the last red behind the tank
    b = far('roof-far', (-200, -120, W + 200, H + 60), 14, 5, (.9, .72, 1.0)); b = over(b, blur(light(wall('roof-wall', .16, 1.75, .1), 8, .5), 11))
    finish(b, 'dusk', (1.1, .74, 1.12), .3, .62, ((.4, .16, .3), .3, .85, .25))
