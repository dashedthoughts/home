"""A strip of film for judging movement: python3 film.py out.png who:clip[,who:clip..] [--n=16] [--s=2] [--all] [--every=4]
Held drawings, in order, on one ground line. A red tick is the planted foot; the bar under a drawing is how long it is held. The lower band lays the same
drawings into the world at the speed the game moves him, each locked by its planted foot: a foot that slides leaves two ticks."""
import sys, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw
from bake import on; from ink import paint
import prev, holds
def job(a):
    who, name, n, sc, box, dense, every = a
    fig, c, JS, X = prev.build(who, name); H = holds.held(c, fig.B, JS); idx = list(range(len(X))) if dense else H['pick']; dt = c['dt'] if dense else H['dt']; idx, dt = idx[::every], [sum(dt[i:i+every]) for i in range(0, len(dt), every)]; F = holds.feet(c, JS)
    q = [i % len(idx) for i in range(n or len(idx))] if c['loop'] else list(range(min(n, len(idx)))) if n else range(len(idx))
    im = {}; 
    for i in sorted(set(q)): j = idx[i]; im[i] = paint(fig, JS[j], c['poses'][j], X[j], box, sc, seed=i % 4, trails=[], drops=[])
    return who+':'+name, [(im[i], float(dt[i]), F[idx[i]], idx[i]) for i in q], c, H
def strip(R, sc, box, cols=8, world=True):
    BG = (246, 241, 228); W = int((box[2]-box[0])*sc); Hh = int((box[3]-box[1])*sc)+16; rows = []
    for nm, L, c, H in R:
        k = min(cols, len(L)); r = -(-len(L)//k); S = Image.new('RGB', (k*W, r*Hh), BG); d = ImageDraw.Draw(S)
        for i, (im, dt, ft, j) in enumerate(L):
            x, y = i % k*W, i//k*Hh; gy = y+int(box[3]*sc); S.paste(Image.fromarray(im), (x, y), Image.fromarray(im)); d.line((x, gy, x+W, gy), fill=(150, 140, 120)); d.text((x+4, y+2), f"{nm} {j}  {dt*1000:.0f}ms", fill=(120, 60, 50)); d.rectangle((x+4, y+Hh-7, x+4+dt*300, y+Hh-3), fill=(150, 140, 120))
            for s, fx in enumerate(ft):
                if fx is not None: X = x+(fx-box[0])*sc; d.line((X, gy, X, gy+9), fill=(210, 30, 30) if s == 0 else (30, 90, 200), width=3)
        rows.append(S)
        if world and c['loop'] and c.get('stride'):
            st = holds.stride(c, H['JS'] if 'JS' in H else None, H['B']); T = sum(q[1] for q in L); v = st/T; t = 0.; pos = []; lock = None; wx = 0.
            for i, (im, dt, ft, j) in enumerate(L):
                mid = v*(t+dt*.5); s = lock[0] if lock and ft[lock[0]] is not None else next((q for q in (0, 1) if ft[q] is not None), None)
                if s is None: wx = mid; lock = None
                elif lock and lock[0] == s: wx = lock[1]-ft[s]
                else: wx = mid; lock = (s, mid+ft[s])
                pos.append((wx, mid)); t += dt
            s2 = sc*.62; Ww = int((pos[-1][0]+box[2]-box[0])*s2); B = Image.new('RGB', (max(Ww, k*W), int((box[3]-box[1])*s2)+14), BG); d = ImageDraw.Draw(B); gy = int(box[3]*s2)
            for (im, dt, ft, j), (wx, mid) in zip(L, pos):
                m = Image.fromarray(im); m = m.resize((int(m.width*.62), int(m.height*.62)), Image.LANCZOS); B.paste(m, (int(wx*s2), 0), m)
            d.line((0, gy, B.width, gy), fill=(150, 140, 120))
            for (im, dt, ft, j), (wx, mid) in zip(L, pos):
                for s, fx in enumerate(ft):
                    if fx is not None: X = (wx+fx-box[0])*s2; d.line((X, gy, X, gy+8), fill=(210, 30, 30) if s == 0 else (30, 90, 200), width=2)
            rows.append(B); print(nm, 'stride', round(st, 1), 'T', round(T, 3), 'v', round(v), 'drift max', round(max(abs(a-b) for a, b in pos), 1), 'drawings/s', round(len(L)/T, 1))
    O = Image.new('RGB', (max(r.width for r in rows), sum(r.height+6 for r in rows)), BG); y = 0
    for r in rows: O.paste(r, (0, y)); y += r.height+6
    return O
if __name__ == '__main__':
    opt = {a[2:].split('=')[0]: a.split('=')[1] if '=' in a else '1' for a in sys.argv if a.startswith('--')}; a = [x for x in sys.argv[1:] if not x.startswith('--')]
    sc = float(opt.get('s', 2)); box = tuple(float(v) for v in opt['box'].split(',')) if 'box' in opt else (-72, -6, 72, 116); n = int(opt.get('n', 16))
    J = [(*q.rsplit(':', 1), n, sc, box, 'all' in opt, int(opt.get('every', 1))) for q in a[1].split(',')]
    with Pool(int(opt.get('p', 3))) as p: R = p.map(job, J, chunksize=1)
    O = strip(R, sc, box, int(opt.get('c', 8))); m = float(opt.get('max', 2000)); O = O.resize((int(O.width*min(1, m/O.width)), int(O.height*min(1, m/O.width))), Image.LANCZOS); O.save(a[0]); print(O.size)
