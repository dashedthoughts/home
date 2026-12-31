"""The riders of the six light machines, packed for the game: python3 -I pack.py <folder with the .bin, .npz, .png of the bodies> <src/game/render/suit>
Meshes: points in the order in which the triangles first use them, each told from the one before, every kind of number in a plane of its own, then deflated.
Pictures: grey WebP. As text in a module, like her-body.js, so that nothing but import() is needed to fetch them. render/suit/read.js reads all of it."""
import sys, io, struct, zlib, base64, json, numpy as np
from PIL import Image
G, OUT = sys.argv[1] + '/', sys.argv[2] + '/'
Q = 8000  # steps to a metre
def zig(d): d = d.astype(np.int32); return np.where(d < 0, -2 * d - 1, 2 * d).astype(np.uint32)
def planes(a): a = a.astype(np.uint32); assert a.max(initial=0) < 65536; return (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
def delta(a): return zig(np.diff(a.astype(np.int64), axis=0, prepend=np.zeros((1,) + a.shape[1:], np.int64)))
def octa(n):
    n = n / np.abs(n).sum(1, keepdims=True).clip(1e-9); x, y = n[:, 0].copy(), n[:, 1].copy(); f = n[:, 2] < 0; sx, sy = np.where(x < 0, -1, 1), np.where(y < 0, -1, 1); x, y = np.where(f, (1 - np.abs(y)) * sx, x), np.where(f, (1 - np.abs(x)) * sy, y); return np.round(np.stack([x, y], 1) * 127).astype(int)
def walk(T):
    """the triangles neighbour by neighbour, so that a new one mostly needs one new point"""
    edges = {}
    for t, (a, b, c) in enumerate(T.tolist()):
        for e in ((a, b), (b, c), (c, a)): edges.setdefault((min(e), max(e)), []).append(t)
    done = np.zeros(len(T), bool); out = []
    for s in range(len(T)):
        if done[s]: continue
        q = [s]; done[s] = True; i = 0
        while i < len(q):
            t = q[i]; i += 1; out.append(t); a, b, c = T[t].tolist()
            for e in ((a, b), (b, c), (c, a)):
                for u in edges[(min(e), max(e))]:
                    if not done[u]: done[u] = True; q.append(u)
    return np.array(out)
def mesh(P, N, T, slot=None, bones=None, uv=None):
    T = T[walk(T)].astype(np.int64); flat = T.ravel(); u, first = np.unique(flat, return_index=True); order = u[np.argsort(first)]; to = np.full(len(P), -1); to[order] = np.arange(len(order)); I = to[flat]
    high = np.maximum.accumulate(np.r_[-1, I[:-1]]) + 1; idx = high - I; assert (idx >= 0).all(); n = len(order)
    b = struct.pack('<HHB', n, len(T), (slot is not None) + 2 * (bones is not None) + 4 * (uv is not None)) + planes(delta(np.round(P[order] * Q)).T.ravel()) + planes(delta(octa(N[order])).T.ravel())
    if slot is not None: b += slot[order].astype(np.uint8).tobytes()
    if bones is not None: b += bones[order].T.astype(np.uint8).tobytes()
    if uv is not None: b += planes(delta(np.round(uv[order] * [4096, 8192])).T.ravel())
    return b + planes(idx)
def read(f):
    b = open(G + f + '.bin', 'rb').read(); n, t = struct.unpack('<HH', b[:4]); a = 4 + n * 6; P = np.frombuffer(b, '<i2', n * 3, 4).reshape(-1, 3) / 16000; N = np.frombuffer(b, 'i1', n * 3, a).reshape(-1, 3) / 127; s = np.frombuffer(b, 'u1', n * 4, a + n * 3).reshape(-1, 4); T = np.frombuffer(b, '<u2', t * 3, a + n * 7).reshape(-1, 3); uv = np.frombuffer(b, '<u2', n * 2, a + n * 7 + t * 6).reshape(-1, 2) / [32768, 65535] if len(b) > a + n * 7 + t * 6 else None
    B = s[:, 1:].copy(); w = np.round(B[:, 2] / 255 * 64).astype(int); swap = B[:, 0] > B[:, 1]; A_, B_ = np.where(swap, B[:, 1], B[:, 0]), np.where(swap, B[:, 0], B[:, 1]); w = np.where(swap, 64 - w, w); return P, N, T, np.stack([A_, B_, w], 1), uv
def text(b): c = zlib.compressobj(9, zlib.DEFLATED, -15); d = c.compress(b) + c.flush(); return base64.b64encode(d).decode()
def body(f): P, N, T, B, uv = read(f); return text(mesh(P, N, T, None, B, uv))
def light(f): P, N, T, B, _ = read(f); return text(mesh(P, N, T, None, B))
def lid(k, l): d = np.load(G + f'helmet-{k}-{l}.npz'); return text(mesh(d['P'].astype(float), d['N'].astype(float), d['T'], d['slot']))
def grey(a, q): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=6); return base64.b64encode(b.getvalue()).decode()
def small(a, w, h): return np.asarray(Image.fromarray(a).resize((w, h), Image.BOX))
def maps(b): n = np.asarray(Image.open(G + f'suit-normal-{b}.png')); m = np.asarray(Image.open(G + f'suit-mask-{b}.png')); return dict(nx=grey(n[..., 0], 55), ny=grey(n[..., 1], 55), seam=grey(small(m[..., 0], 512, 1024), 60), rough=grey(small(m[..., 1], 512, 1024), 60))
def glow(w, b): f = lambda s: grey(small(np.asarray(Image.open(G + f'light-{w}{s}-{b}.png').convert('L')), 256, 512), 75); return [f('-right'), f('-left')] if w == 'ROSE' else [f('')]
def drawing(w, b): return dict(near=light(f'light-{w}-{b}-near'), road=light(f'light-{w}-{b}-road'), glow=glow(w, b))
def put(name, say, d): t = f'// {say} Made by tools/suit/pack.py, read by read.js. Where the body comes from: README.md.\nexport default ' + json.dumps(d, separators=(',', ':')) + ';\n'; open(OUT + name, 'w').write(t); print(name, len(t), 'gzip', len(zlib.compress(t.encode(), 9)))
W = ('ICE', 'RED', 'AMBER', 'BLUE', 'GREEN', 'ROSE')
put('you.js', 'You: the man for the road, the relief of his suit, the full drawing, the first helmet.', dict(body=dict(man=dict(road=body('body-male-road'))), maps=dict(man=maps('male')), light=dict(man=dict(ice=drawing('ICE', 'male'))), lid=dict(drop=dict(near=lid('DROP', 'near'), road=lid('DROP', 'road')))))
put('you-near.js', 'The man close up.', dict(body=dict(man=dict(near=body('body-male-near')))))
put('six.js', 'The others: the woman for the road, the other drawings on both of them, two more helmets.', dict(body=dict(woman=dict(road=body('body-female-road'))), maps=dict(woman=maps('female')), light=dict(man={w.lower(): drawing(w, 'male') for w in W[1:]}, woman={w.lower(): drawing(w, 'female') for w in W}), lid={k.lower(): dict(near=lid(k, 'near'), road=lid(k, 'road')) for k in ('VISOR', 'BLADE')}))
put('woman-near.js', 'The woman close up.', dict(body=dict(woman=dict(near=body('body-female-near')))))
put('white.js', 'Where the white suit is graphite: gloves, boots, the soft parts.', dict(graphite=dict(man=grey(np.asarray(Image.open(G + 'suit-graphite-male.png').convert('L')), 70))))
