"""clip -> drawings. Runs the cloth through the clip (twice round for loops), then paints every frame."""
import numpy as np
from PIL import Image, ImageDraw
from rig import *; from figure import *; from ink import paint
def cloth_run(fig, poses, dt, wind=(20, 0, 0), vel=None, loop=False, pre=None, settle=24, sub=1):
    """vel: ground speed (units/s) per frame, felt as wind from the front"""
    n = len(poses); JS = [solve(p, fig.B) for p in poses]; w0 = np.array(wind, float)
    vel = np.zeros(n) if vel is None else np.broadcast_to(np.asarray(vel, float), (n,))
    snaps = [None]*n
    if pre is not None:
        for g, x in zip(fig.g, pre): g.start(x)
        prev = JS[0]
    else:
        fig.reset(JS[0])
        for _ in range(settle): fig.simulate(JS[0], JS[0], 1/30, w0-np.array([vel[0], 0, 0]))
        prev = JS[0]
    for r in range(3 if loop else 1):
        for i in range(n):
            gust = np.array([np.sin(i*.9+r)*14, np.cos(i*.7)*5, np.sin(i*1.3)*6])
            fig.simulate(prev, JS[i], dt if (i or loop) else 1/60, w0-np.array([vel[i], 0, 0])+gust); prev = JS[i]; snaps[i] = fig.snapshot()
    if loop:   # close the loop: ease the last frames into the first pass
        k = max(2, n//5); first = snaps
        J0 = prev; extra = []
        for i in range(k):
            gust = np.array([np.sin(i*.9+3)*14, np.cos(i*.7)*5, np.sin(i*1.3)*6]); fig.simulate(J0, JS[i], dt, w0-np.array([vel[i], 0, 0])+gust); J0 = JS[i]; extra.append(fig.snapshot())
        for i in range(k):
            a = 1-(i+1)/(k+1)
            snaps[i] = [e*a+s*(1-a) for e, s in zip(extra[i], snaps[i])]
    return JS, snaps
def on(img, bg=(226, 217, 198)):
    b = Image.new('RGBA', (img.shape[1], img.shape[0]), bg+(255,)); b.alpha_composite(Image.fromarray(img)); return b.convert('RGB')
def sheet(imgs, cols, path, lab=None):
    w, h = imgs[0].size; r = -(-len(imgs)//cols); o = Image.new('RGB', (w*cols, h*r), (226, 217, 198)); d = ImageDraw.Draw(o)
    for i, m in enumerate(imgs): o.paste(m, ((i % cols)*w, i//cols*h)); d.text(((i % cols)*w+4, i//cols*h+3), str(lab[i] if lab else i), fill=(120, 60, 50))
    o.save(path)
