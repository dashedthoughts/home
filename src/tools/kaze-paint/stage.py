"""KAZE stage: collects painted layers, sprites and prop placements of one chapter, slices and packs them to WebP under
media/kaze/, writes the manifest the game reads, and can compose preview frames offline (same maths as world.js)."""
import json, os, re, sys, math, io, numpy as np, cv2
from PIL import Image
from ink import *
from flora import *
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '../../..')); OUT = os.path.join(ROOT, 'media/kaze'); MAN = os.path.join(HERE, '../../src/games/kaze/painted.json')
CACHE = os.environ.get('KAZE_CACHE', '/tmp/kaze-cache'); PEOPLE = os.path.join(HERE, '../../src/games/kaze/people.json')
GP = {1: [[0, 0], [1500, 10], [2400, -10], [3300, 20], [4200, 46], [4750, 46], [5200, 20], [6600, 20]],
      2: [[0, 0], [800, 0], [900, -22], [1700, -22], [1800, -44], [2600, -44], [2700, -22], [3600, -22], [3700, 0], [4800, 0], [4900, 22], [6900, 22]],
      3: [[0, 0], [600, 0], [1400, 120], [1850, 120], [2600, 250], [3050, 250], [3800, 370], [4350, 370], [5100, 480], [6600, 480], [6900, 480]],
      4: [[0, 0], [1000, 30], [2000, 10], [3000, 60], [4000, 40], [5000, 80], [6000, 60], [7000, 60]],
      5: [[0, 0], [1900, 0], [2300, 14], [4200, 30], [6200, 14], [6700, 14]]}
LEN = {1: 6600, 2: 6900, 3: 6900, 4: 7000, 5: 6700}
PAD = 620
def gh(ch, x):
    P = GP[ch]; x = np.asarray(x, float); out = np.full(x.shape, P[0][1], float)
    for a, b in zip(P, P[1:]): t = np.clip((x - a[0]) / (b[0] - a[0]), 0, 1); u = t * t * (3 - 2 * t); out = np.where(x > a[0], a[1] + (b[1] - a[1]) * u, out)
    return out
def G(ch, x): return -float(gh(ch, x))

def view(S, x0, y0, x1, y1):
    """a window onto a sheet: same paper, cheap local work"""
    a, b = int(max(0, math.floor(S.X(x0)))), int(min(S.w, math.ceil(S.X(x1)))); c, d = int(max(0, math.floor(S.Y(y0)))), int(min(S.h, math.ceil(S.Y(y1))))
    V = Sheet.__new__(Sheet); V.s = S.s; V.x0, V.y0 = S.x0 + a / S.s, S.y0 + c / S.s; V.x1, V.y1 = S.x0 + b / S.s, S.y0 + d / S.s; V.w, V.h = b - a, d - c
    V.A, V.B, V.C = S.A[c:d, a:b], S.B[c:d, a:b], S.C[c:d, a:b]; V.paper = S.paper; V.R = S.R; V.seed = S.seed; V._tooth = S.tooth[c:d, a:b]; return V

class Stage:
    def __init__(self, n, key, paper):
        self.n, self.key, self.paper = n, key, paper; self.layers = []; self.sprites = {}; self.props = []; self.skies = []; self.extra = {}
        self.only = [a for a in sys.argv[1:] if not a.startswith('-')]; os.makedirs(CACHE, exist_ok=True)
    def _cached(self, name, fn):
        p = f'{CACHE}/c{self.n}-{name}.npz'
        if os.path.exists(p) and self.only and not any(name.startswith(o) for o in self.only): z = np.load(p); return z['im'], z['meta']
        import time; t = time.time(); r = fn(); im, meta = r; np.savez(p, im=im, meta=meta); print(f'  {name} {im.shape} {time.time() - t:.1f}s', flush=True); return im, meta
    @staticmethod
    def px(S): rgb, a = S.rgba(); return (np.dstack([rgb, a]) * 255 + .5).astype(np.uint8)
    def layer(self, name, f, fy, x0, y0, x1, y1, s, paint, q=66, z=0):
        def go(): S = Sheet(x0, y0, x1, y1, s, self.paper, seed=self.n * 100 + len(name)); paint(S); return self.px(S), np.array([x0, y0, s], float)
        im, m = self._cached('L' + name, go); self.layers.append(dict(name=name, f=f, fy=fy, im=im, x0=m[0], y0=m[1], s=m[2], q=q, z=z))
    def piece(self, layer, name, x, y0, w, h, s, paint, q=70):
        """a landmark: a picture of its own, set into a layer at x (its left edge), y0 (its top)"""
        def go(): S = Sheet(x, y0, x + w, y0 + h, s, self.paper, seed=self.n * 100 + 7 + len(name)); paint(S); return self.px(S), np.array([x, y0, s], float)
        im, m = self._cached('P' + name, go); L = [l for l in self.layers if l['name'] == layer]
        if not L: L = [dict(name=layer, f=1, fy=1, im=None, x0=0, y0=0, s=1, q=q, z=0)]; self.layers.append(L[0])
        L[0].setdefault('pieces', []).append(dict(name=name, im=im, x0=m[0], y0=m[1], s=m[2], q=q))
    def sprite(self, name, w, h, ax, ay, s, paint, frames=1, paper=None):
        """frames share a name: name, name.1, name.2 ..."""
        for i in range(frames):
            nm = name if i == 0 else f'{name}.{i}'
            def go(): S = Sheet(-ax, -ay, w - ax, h - ay, s, paper or self.paper, seed=self.n * 100 + sum(map(ord, nm))); (paint(S, i) if frames > 1 else paint(S)); return self.px(S), np.array([ax, ay, s], float)
            im, m = self._cached('S' + nm, go); a = im[..., 3]; ys, xs = np.where(a.max(1) > 3)[0], np.where(a.max(0) > 3)[0]
            if not len(ys): raise SystemExit('empty sprite ' + nm)
            y0, y1, x0_, x1_ = max(0, ys[0] - 1), min(im.shape[0], ys[-1] + 2), max(0, xs[0] - 1), min(im.shape[1], xs[-1] + 2)
            self.sprites[nm] = dict(im=im[y0:y1, x0_:x1_], ax=m[0] - x0_ / m[2], ay=m[1] - y0 / m[2], s=m[2])
    def cast(self, name, src=None, s=None, frames=None, step=1, tool=None):
        """posed frames from beast_cast.py / story_cast.py; they go to an atlas of their own, which is fetched after the landscape"""
        import pickle; D = pickle.load(open(f'{CACHE}/story/{src or name}.pkl', 'rb')); bx, by, bX, bY = D['box']; k = (s or D['s']) / D['s']
        for i, (im, J) in enumerate(D['f'][::step][:frames]):
            if tool: import tools; T = tools.Pen(im, D['box'], D['s']); getattr(tools, tool)(T, J, i * step, len(D['f'])); im = T.im; bx, by, bX, bY = T.box
            p = im.astype(np.float32) / 255; p[..., :3] *= p[..., 3:]; p = p if k == 1 else cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); a = p[..., 3:]; im = (np.dstack([np.clip(p[..., :3] / np.maximum(a, 1e-3), 0, 1), a]) * 255 + .5).astype(np.uint8)
            ys, xs = np.where(im[..., 3].max(1) > 5)[0], np.where(im[..., 3].max(0) > 5)[0]; y0, y1, x0, x1 = max(0, ys[0] - 1), ys[-1] + 2, max(0, xs[0] - 1), xs[-1] + 2; q = D['s'] * k
            self.sprites[f'{name}.{i}' if i else name] = dict(im=im[y0:y1, x0:x1], ax=-bx - x0 / q, ay=bY - y0 / q, s=round(q, 3), life=1)
    # who and what lives here. Sizes come from people.json: a share of a grown man, who is 96.3 * 1.15 road units tall like the ronin
    qa = 71; MAN = 96.3 * 1.15; TALL = dict(crow=42.7, heron=123., deer=142., fox=71., cat=63., carp=97., banner=172.)
    def beast(self, k, x, y=0, p=2, d=1, **kw):
        c = json.load(open(PEOPLE))['beasts'][k]; self.extra.setdefault('beasts', []).append(dict(k=k, x=x, y=y, p=p, d=d, sc=round(self.MAN * c / self.TALL[k], 3), **kw))
    def folk(self, who, x, w, b=None, y=-3, d=1, src=None, k='man', **kw):
        import pickle; c = json.load(open(PEOPLE))['chart'][who]; h = pickle.load(open(f'{CACHE}/story/{src or w}.pkl', 'rb'))['stand']
        e = dict(k=k, x=x, y=y, p=2, d=d, w=w, sc=round(self.MAN * c / h, 3), **kw); e.update(dict(b=b) if b else {}); self.extra.setdefault('beasts', []).append(e)
    def prop(self, sp, x, z='back', f=1., dy=0., sc=1., flip=0, a=1., flex=.05, **k):
        """z: near (behind the path, parallax f), back (at the path, behind people), grass (in front of feet), front (close to the lens, hung from the bottom edge), top (hung from the top)"""
        self.props.append(dict(sp=sp, x=round(float(x), 1), z=z, f=f, dy=round(float(dy), 1), sc=round(float(sc), 3), flip=int(flip), a=round(float(a), 2), flex=flex, **k))
    def sky(self, x, name, w, h, paint, q=73):
        def go(): S = Sheet(0, 0, w, h, 1, self.paper, seed=self.n * 10 + len(name)); paint(S); im = S.over(np.ones((S.h, S.w, 3), np.float32) * S.paper); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), np.array([x, 0, 1.])
        im, m = self._cached('K' + name, go); self.skies.append(dict(x=x, im=im, q=q, name=name))
    # ---------- pack ----------
    def empty(self):
        if getattr(self, 'cleared', 0): return
        self.cleared = 1
        # THE EMPTY PAPER: nothing hangs at the lens or overhead, half the grass is enough, and what no longer stands anywhere is not shipped
        cut = {re.sub(r'\d+$', '', p['sp']) for p in self.props if p['z'] in ('front', 'top')}; tuft = 0; keep = []
        for p in sorted(self.props, key=lambda p: p['x']):
            if p['z'] in ('front', 'top'): continue
            if p['sp'].startswith('tuft'): tuft += 1
            if p['sp'].startswith('tuft') and tuft % 2: continue
            keep.append(p)
        self.props = keep; cut -= {re.sub(r'\d+$', '', p['sp']) for p in keep}; self.sprites = {k: v for k, v in self.sprites.items() if re.sub(r'\d+$', '', k) not in cut}
    def save(self, tw=1024):
        self.empty()
        os.makedirs(OUT, exist_ok=True); n = self.n; old = json.load(open(MAN)) if os.path.exists(MAN) else {}; total = [0, 0]
        for f in os.listdir(OUT):
            if f.startswith(f'c{n}-'): os.remove(os.path.join(OUT, f))
        def put(name, im, q, aq=72):
            for half in (0, 1):
                I = im if not half else cv2.resize(im, (max(1, (im.shape[1] + 1) // 2), max(1, (im.shape[0] + 1) // 2)), interpolation=cv2.INTER_AREA)
                p = f'{OUT}/c{n}-{name}{"-h" if half else ""}.webp'; Image.fromarray(I).save(p, 'WEBP', quality=q, alpha_quality=aq, method=6); total[half] += os.path.getsize(p)
        out = dict(key=self.key, paper=list(map(float, self.paper)), skies=[], layers=[], sprites={}, props=[], **self.extra)
        for k in self.skies: put('sky' + k['name'], k['im'], k['q']); out['skies'].append([k['x'], 'sky' + k['name']])
        for l in self.layers:
            T = []; ims = [] if l['im'] is None else [(l['name'], l['im'], l['x0'], l['y0'], l['s'], l['q'])]
            ims += [(p['name'], p['im'], p['x0'], p['y0'], p['s'], p['q']) for p in l.get('pieces', [])]
            for nm, im, x0, y0, s, q in ims:
                if l['f'] < 1 and im is l['im'] and (im[0, :, 3] > 20).mean() > .05:  # stems that run off the top of their sheet dry out before its edge: a tall screen sees over it
                    im = im.copy(); u = np.clip(np.arange(im.shape[0]) / (130 * s), 0, 1); im[..., 3] = (im[..., 3] * (u * u * (3 - 2 * u))[:, None]).astype(np.uint8)
                W = im.shape[1]; cnt = max(1, round(W / tw)); ed = [round(W * i / cnt / 2) * 2 for i in range(cnt + 1)]; ed[-1] = W
                for i in range(cnt):
                    lap = 48 if n == 9 and cnt > 1 else 0; e0 = ed[i] - (lap if i else 0); t = im[:, e0:ed[i + 1]]
                    if lap:  # two halves of one picture are packed apart and never match to the last tone: each fades into the next, and thin paint stays as thin as it was
                        t = t.copy(); A = t[..., 3].astype(np.float32) / 255; f = np.clip((np.arange(lap) + .5) / lap, 0, 1); f = (f * f * (3 - 2 * f))[None]
                        if i + 1 < cnt: q_ = A[:, -lap:]; A[:, -lap:] = q_ * (1 - f * (1 - q_ ** 8))
                        if i: q_ = A[:, :lap].copy(); A1 = q_ * (1 - f * (1 - q_ ** 8)); A[:, :lap] = np.maximum((q_ - A1) / np.maximum(1e-4, 1 - A1), f * q_ ** 8)
                        t[..., 3] = (A * 255 + .5).astype(np.uint8)
                    a = t[..., 3]; ys = np.where(a.max(1) > 2)[0]
                    if not len(ys): continue
                    a0, a1 = ys[0] // 2 * 2, ys[-1] + 1; t = t[a0:a1]; tn = f'{nm}{i}' if cnt > 1 else nm
                    put(tn, t, q); T.append([tn, round(x0 + e0 / s, 2), round(y0 + a0 / s, 2), round(t.shape[1] / s, 2), round(t.shape[0] / s, 2)])
            out['layers'].append(dict(name=l['name'], f=l['f'], fy=l['fy'], t=T))
        # shelf-pack the sprites: the landscape's own, and everything alive
        for an, al in (('atlas', 0), ('life', 1)):
            sp = sorted(((k, v) for k, v in self.sprites.items() if v.get('life', 0) == al), key=lambda kv: -kv[1]['im'].shape[0]); AW = 2048; x = y = rh = 0; pos = {}
            if not sp: continue
            for nm, S in sp:
                h, w = S['im'].shape[:2]
                if x + w > AW: x = 0; y += rh + 4; rh = 0
                pos[nm] = (x, y); x += (w + 5) // 4 * 4 + 4; rh = max(rh, h)
            H = (y + rh + 3) // 4 * 4; atlas = np.zeros((H, AW, 4), np.uint8)
            for nm, S in sp: px, py = pos[nm]; h, w = S['im'].shape[:2]; atlas[py:py + h, px:px + w] = S['im']; out['sprites'][nm] = [px, py, w, h, round(S['ax'], 2), round(S['ay'], 2), S['s']] + ([1] if al else [])
            used = max(pos[n_][0] + S['im'].shape[1] for n_, S in sp); t0 = total[0]; put(an, atlas[:, :used], 54 if al else self.qa, 54 if al else 100); out[an] = [used, H]; print(f'  {an} {used}x{H} {(total[0] - t0) / 1024:.0f} KB')
        z = dict(near=0, back=1, grass=2, front=3, top=4); out['props'] = [[p['sp'], p['x'], z[p['z']], p['f'], p['dy'], p['sc'], p['flip'], p['a'], p['flex']] for p in sorted(self.props, key=lambda p: (z[p['z']], p['f'], 0))]
        old[str(n)] = out; json.dump(old, open(MAN, 'w'), separators=(',', ':'), ensure_ascii=False)
        print(f'chapter {n}: full {total[0] / 1024:.0f} KB, half {total[1] / 1024:.0f} KB, {len(self.props)} props')
    # ---------- preview ----------
    def shot(self, camX, W=1280, H=720, k=None, gy=.72, man=True, path=None):
        k = k or H / 467; cy = H * gy - 100 * k; camY = G(self.n, camX); im = np.ones((H, W, 3), np.float32) * np.float32(self.paper)
        if self.skies:
            i = max([j for j, q in enumerate(self.skies) if q['x'] <= camX] or [0]); a = self.skies[i]['im']; r = max(W / a.shape[1], H / a.shape[0]); b = cv2.resize(a, None, fx=r, fy=r)
            ox, oy = (b.shape[1] - W) // 2, 0; im = b[oy:oy + H, ox:ox + W].astype(np.float32) / 255
        def blit(src, x, y, sx, sy=None, a=1.):  # src top-left at screen x, y; scale px->screen
            sy = sy or sx; M = np.float32([[sx, 0, x], [0, sy, y]]); w_, h_ = src.shape[1] * abs(sx), src.shape[0] * sy; x0 = x if sx > 0 else x - w_
            X0, X1, Y0, Y1 = int(max(0, x0)), int(min(W, x0 + w_ + 1)), int(max(0, y)), int(min(H, y + h_ + 1))
            if X1 <= X0 or Y1 <= Y0: return
            M[0, 2] -= X0; M[1, 2] -= Y0; p = src.astype(np.float32) / 255; p[..., :3] *= p[..., 3:]; w = cv2.warpAffine(p, M, (X1 - X0, Y1 - Y0), flags=cv2.INTER_AREA if abs(sx) < .7 else cv2.INTER_LINEAR) * a
            im[Y0:Y1, X0:X1] = im[Y0:Y1, X0:X1] * (1 - w[..., 3:]) + w[..., :3]
        E = self.extra
        if 'sun' in E and 'sun' in self.sprites:
            q = max([w for w in E['sun'] if w[0] <= camX], key=lambda w: w[0]); S = self.sprites['sun']; blit(S['im'], q[1] * W - S['ax'] * q[3] * k, q[2] * H - S['ay'] * q[3] * k, q[3] * k / S['s'], a=q[4])
        def lay(l):
            for q in ([l] if l['im'] is not None else []) + l.get('pieces', []): blit(q['im'], W / 2 + (q['x0'] - camX * l['f']) * k, cy + (q['y0'] - camY * l['fy'] + 100) * k, k / q['s'])
        def props(z, f=None):
            for p in self.props:
                if p['z'] != z or (f is not None and p['f'] != f): continue
                S = self.sprites[p['sp']]; sc = p['sc'] * k / S['s']; sx = W / 2 + (p['x'] - camX * p['f']) * k; fl = -1 if p['flip'] else 1
                if z == 'front': y = H + p['dy'] * k
                elif z == 'top': y = p['dy'] * k
                else: y = cy + ((G(self.n, p['x']) if p['f'] == 1 else 0) + p['dy'] - camY * p['f'] + 100) * k
                blit(S['im'], sx - fl * S['ax'] * p['sc'] * k, y - S['ay'] * p['sc'] * k, fl * sc, sc, p['a'])
        for l in self.layers:
            if l['name'] == 'near': props('near')
            if l['name'] == 'back':
                v = E.get('veil', .55); yy = np.arange(H); y0 = cy + 100 * k; t = (y0 - yy) / k; al = v * np.clip(np.minimum(t / 30 + 1, (210 - t) / 150), 0, 1) ** 1.2; im[:] = im * (1 - al[:, None, None]) + np.float32(self.paper) * al[:, None, None]
            if l['name'] == 'ground':
                props('back'); lay(l); yb = int(cy + 100 * k + 185 * k)
                if yb < H: im[yb:] = np.float32(self.paper)
                if man:
                    fx, fy = int(W / 2 - 60 * k), int(cy + (G(self.n, camX - 60) - camY + 100) * k); im[fy - int(100 * k):fy, fx - int(9 * k):fx + int(9 * k)] = .07; cv2.circle(im, (fx, fy - int(110 * k)), int(11 * k), (.07, .07, .07), -1, cv2.LINE_AA)
                props('grass')
            elif l['name'] != 'over': lay(l)
        for l in self.layers:
            if l['name'] == 'over': lay(l)
        props('front'); props('top')
        o = (np.clip(im, 0, 1) * 255).astype(np.uint8)
        if path: Image.fromarray(o).save(path)
        return o
    def sheet(self, xs, path, cols=2, W=1280, H=720, w=800):
        self.empty()
        I = [cv2.resize(self.shot(x, W, H), (w, int(w * H / W)), interpolation=cv2.INTER_AREA) for x in xs]
        while len(I) % cols: I.append(np.zeros_like(I[0]) + 255)
        Image.fromarray(np.vstack([np.hstack([np.pad(i, ((3, 3), (3, 3), (0, 0))) for i in I[r:r + cols]]) for r in range(0, len(I), cols)])).save(path)
