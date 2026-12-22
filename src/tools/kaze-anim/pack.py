"""Bake: python3 pack.py who[,who] [clip,clip]   -> cache of painted clips;  python3 pack.py --merge outdir -> what the game loads."""
import sys, os, json, time, io, importlib, hashlib, struct, numpy as np, cv2
cv2.setNumThreads(1)
from multiprocessing import Pool
from PIL import Image
from prev import build
from ink import paint
CACHE = os.environ.get('KAZE_CACHE', '/tmp/claude-0/s/358011932596/scratchpad/kz/cache')
SD, SM = 2.2, 1.25
BOX = (-124, -10, 124, 152)
if os.environ.get('CINE'): SD, SM = 5., 2.6  # the close-ups of the grand scenes: x_<who>, every other drawing
CINE = {'ren': 'idle,heavy,dash,counter,guardin,sheathe,look,runsword', 'gonroku': 'idle,shift,cut,flurry,fall', 'ono': 'idle,shift,lunge,sweep,fall', 'shizu': 'idle,shift,flurry,rthrust,fall', 'hyoe': 'idle,shift,overhead,sweep,fall', 'sotetsu': 'idle,shift,rthrust,cut2,overhead,fall', 'r_split': 'guardidle', 'r_spear': 'guardidle', 'r_fans': 'guardidle'}
def atlas(imgs, maxw):
    """shelf packing; returns sheet and rects"""
    order = sorted(range(len(imgs)), key=lambda i: -imgs[i].shape[0]); W = min(maxw, max(max(i.shape[1] for i in imgs)+2, int(np.sqrt(sum((i.shape[0]+2)*(i.shape[1]+2) for i in imgs))*1.12))); x = y = h = 0; R = [None]*len(imgs)
    for i in order:
        ih, iw = imgs[i].shape[:2]
        if x+iw+2 > W: x = 0; y += h; h = 0
        R[i] = [x+1, y+1, iw, ih]; x += iw+2; h = max(h, ih+2)
    S = np.zeros((y+h, W, 4), np.uint8)
    for i, (a, b, w, k) in enumerate(R): S[b:b+k, a:a+w] = imgs[i]
    return S, R
def webp(S, q):
    b = io.BytesIO(); Image.fromarray(S).save(b, 'WEBP', quality=q, alpha_quality=32, method=5); return b.getvalue()
_src = None
def sig(who, name):
    """what a drawing was made from: the brush, the cloth, the camera and this move's own keys. Same signature, nothing to repaint"""
    global _src
    here = os.path.dirname(os.path.abspath(__file__))
    if _src is None: _src = b''.join(open(os.path.join(here, f+'.py'), 'rb').read() for f in ('rig', 'figure', 'cloth', 'fling', 'cam', 'raster', 'brush', 'ink'))
    m = importlib.import_module('clips_'+who.split(':')[0]); w = who.split(':')[1] if ':' in who else None
    c = (m.ALL[w] if w else m.C)[name]; L = m.LOOKS[w] if w else getattr(m, 'LOOK', None)
    f = lambda o: o.tolist() if hasattr(o, 'tolist') else sorted(o) if isinstance(o, (set, frozenset)) else repr(o)
    return hashlib.md5(_src+json.dumps([c, L, SD, SM, BOX], sort_keys=True, default=f).encode()).hexdigest()
def job(a):
    who, name = a; key = who.split(':')[-1] if ':' in who else 'ren'; pf = f"{CACHE}/{'x_' if os.environ.get('CINE') else ''}{key}/{name}"; sg = sig(who, name)
    if os.path.exists(pf+'.json') and os.path.exists(pf+'.sig') and open(pf+'.sig').read() == sg: return f'{key}/{name} same'
    t0 = time.time(); fig, c, JS, X = build(who, name); n = len(X); D = []
    pick = list(range(n)); dts = [float(d) for d in c['dt']]
    if os.environ.get('CINE'):
        key = 'x_'+key; pick = list(range(0, n, 2)); dts = [sum(dts[i:i+2]) for i in pick]; n = len(pick)
    D = []; M = []; OD = []; OM = []; tip = []; base = []; hd = []; nape = []
    for i in pick:
        im = paint(fig, JS[i], c['poses'][i], X[i], BOX, SD, seed=(i//2) % 4, trails=c['tr'][i], drops=c['dr'][i]); an = fig.anch
        small = cv2.resize(im.astype(np.float32)*np.dstack([im[..., 3:4]/255.]*3+[np.ones_like(im[..., 3:4], np.float32)]), None, fx=SM/SD, fy=SM/SD, interpolation=cv2.INTER_AREA); al = np.maximum(small[..., 3:4], 1e-3); small = np.dstack([np.clip(small[..., :3]*255/al, 0, 255), small[..., 3]]).astype(np.uint8)
        for g, sc, L, O in ((im, SD, D, OD), (small, SM, M, OM)):
            ys, xs = np.where(g[..., 3] > 12); x0, x1, y0, y1 = (xs.min(), xs.max()+1, ys.min(), ys.max()+1) if len(xs) else (0, 1, 0, 1)
            L.append(g[y0:y1, x0:x1].copy()); O.append([int(round(x0+BOX[0]*sc)), int(round(y0-BOX[3]*sc))])
        r = lambda v: [round(float(v[0]), 1), round(float(v[1]), 1)]
        tip.append(r(an['tip'])); base.append(r(an.get('guard', an['hilt']))); hd.append(r(JS[i]['hd']))
    out = {}
    os.makedirs(f'{CACHE}/{key}', exist_ok=True)
    for tag, L, O, q in (('d', D, OD, 46), ('m', M, OM, 50)):
        S, R = atlas(L, 4000); b = webp(S, q); open(f'{CACHE}/{key}/{name}.{tag}.webp', 'wb').write(b); out[tag] = dict(size=[S.shape[1], S.shape[0]], f=[r+o for r, o in zip(R, O)])
    m = dict(dt=[round(d, 4) for d in dts], loop=bool(c['loop']), tip=tip, base=base, head=hd, **out)
    for k in ('stride', 'seg3', 'ev', 'hold'):
        if c.get(k) is not None: m[k] = round(c[k], 2) if k == 'stride' else c[k]
    json.dump(m, open(f'{CACHE}/{key}/{name}.json', 'w'), separators=(',', ':')); open(f'{CACHE}/{key}/{name}.sig', 'w').write(sg); return f'{key}/{name} {n}f {time.time()-t0:.0f}s {os.path.getsize(f"{CACHE}/{key}/{name}.d.webp")//1024}k {os.path.getsize(f"{CACHE}/{key}/{name}.m.webp")//1024}k'
def home(w):
    """the files a character's moves live in: the first set, then the later ones"""
    M = ['ren', 'ren2'] if w == 'ren' else ['arms:'+w, 'arms2:'+w] if w.startswith('r_') else ['foes:'+w, 'foes2:'+w, 'boss2:'+w]
    M += ['k_ren'] if w == 'ren' else [f'k_{w}:{w}']   # the redrawn keys win over everything before them
    if os.environ.get('SET') == '1': M = M[:1]
    return [m for m in M if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f"clips_{m.split(':')[0]}.py")) and clips(m)]
def clips(m):
    q = importlib.import_module('clips_'+m.split(':')[0]); return q.C if ':' not in m else q.ALL.get(m.split(':')[1], {})
def merge(out):
    os.makedirs(out, exist_ok=True); tot = 0; nf = 0
    for who in sorted(os.listdir(CACHE)):
        ms = {}; blob = {'d': b'', 'm': b''}
        for f in sorted(os.listdir(f'{CACHE}/{who}')):
            if not f.endswith('.json'): continue
            k = f[:-5]; m = json.load(open(f'{CACHE}/{who}/{f}')); nf += len(m['dt'])
            for t in 'dm': b = open(f'{CACHE}/{who}/{k}.{t}.webp', 'rb').read(); m[t]['o'] = [len(blob[t]), len(b)]; blob[t] += b
            ms[k] = m
        for t in 'dm':
            J = json.dumps({k: {**{q: v for q, v in m.items() if q not in 'dm'}, **m[t]} for k, m in ms.items()}, separators=(',', ':')).encode()
            open(f'{out}/{who}.{t}.bin', 'wb').write(struct.pack('<I', len(J))+J+blob[t]); tot += len(J)+len(blob[t])
        print(who, len(ms), 'clips', *[os.path.getsize(f'{out}/{who}.{t}.bin')//1024 for t in 'dm'])
    print('frames', nf, 'total MB', round(tot/1e6, 1))
if __name__ == '__main__':
    if sys.argv[1] == '--merge': merge(sys.argv[2]); sys.exit()
    J = []
    for w in sys.argv[1].split(','):
        M = home(w); C = {k for m in M for k in clips(m)}; only = sys.argv[2].split(',') if len(sys.argv) > 2 else CINE[w].split(',') if os.environ.get('CINE') else C
        J += [(next(m for m in reversed(M) if k in clips(m)), k) for k in only if k in C]
    if os.environ.get('SKIP'): J = [j for j in J if not os.path.exists(f"{CACHE}/{'x_' if os.environ.get('CINE') else ''}{j[0].split(':')[-1] if ':' in j[0] else 'ren'}/{j[1]}.json")]
    J.sort(key=lambda j: not j[0].startswith('k_')) # the new drawings first
    t = time.time()
    with Pool(int(os.environ.get('NP', 4))) as p:
        for r in p.imap_unordered(job, J, chunksize=1): print(r, flush=True)
    print('done', len(J), 'clips', round(time.time()-t), 's')
