# NEON KUMITE v4 · the body. An anatomical human (MakeHuman base mesh, shape targets and skin weights: all released as CC0, public domain)
# shaped by numbers into one of our four adults, then stood in the resting pose the game's skeleton expects (skel.js REST), in game units.
# Nothing of MakeHuman's program is used, only its CC0 data, fetched into a scratch folder: MHDIR.
import json, os, re, subprocess
import numpy as np
D = os.environ.get('MHDIR', '/tmp/claude-0/s/358011932596/scratchpad/mh')
_c = {}
def data():
    if _c: return _c
    V, UV, F, FT, G, g = [], [], [], [], {}, None
    for l in open(D + '/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l.split()[1]; G.setdefault(g, [])
        elif l.startswith('f '):
            q = [p.split('/') for p in l.split()[1:]]; F.append([int(a[0]) - 1 for a in q]); FT.append([int(a[1]) - 1 for a in q]); G[g].append(len(F) - 1)
    sk = json.load(open(D + '/default.mhskel')); w = json.load(open(D + '/default_weights.mhw'))['weights']
    _c.update(V=np.array(V), UV=np.array(UV), F=F, FT=FT, G=G, sk=sk, W=w, T=np.load(D + '/raw/makehuman/data/targets.npz'))
    return _c
def target(name):
    T = data()['T']; n = 'targets/' + name
    return T[n + '.index'].astype(int), T[n + '.vector'].astype(float) * 1e-3
def have(name): return 'targets/' + name + '.index' in data()['T']
def expand(k, v):
    # 'eyes/eye-scale' +0.4 → l and r …-incr at 0.4. '@' names a whole target as it is
    if k.startswith('@'): return [(k[1:], v)]
    d, n = k.split('/', 1) if '/' in k else ('', k); up, dn = {'trans-y': ('up', 'down'), 'trans-z': ('forward', 'backward'), 'trans-x': ('out', 'in')}.get('', ('incr', 'decr'))
    pairs = [('incr', 'decr'), ('up', 'down'), ('out', 'in'), ('forward', 'backward'), ('convex', 'concave')]; o = []
    for a, b in pairs:
        for s in ('', 'l-', 'r-'):
            m = f'{d}/{s}{n}-{a if v > 0 else b}'
            if have(m): o.append((m, abs(v)))
        if o: return o
    if have(k): return [(k, v)]
    for s in ('l-', 'r-'):
        if have(f'{d}/{s}{n}'): o.append((f'{d}/{s}{n}', v))
    if not o: raise KeyError(k)
    return o
def shape(S):
    """S: sex 'female'|'male', eth {asian,caucasian,african}, muscle 0..1, weight 0..1, ideal 0..1, height -1..1, cup 0..1, firm, old 0..1, mod {name: value}"""
    V = data()['V'].copy(); add = lambda n, w: V.__setitem__(slice(None), V) if w == 0 else V.__setitem__(target(n)[0], V[target(n)[0]] + target(n)[1] * w)
    sx = S['sex']; tri = lambda t, n: {f'min{n}': max(0, 1 - 2 * t), f'average{n}': 1 - abs(2 * t - 1), f'max{n}': max(0, 2 * t - 1)}
    ages = {'young': 1 - S.get('old', 0), 'old': S.get('old', 0)}; mu, we = tri(S.get('muscle', .5), 'muscle'), tri(S.get('weight', .5), 'weight')
    for a, x in ages.items():
        if not x: continue
        for e, y in S.get('eth', {'asian': 1}).items(): add(f'macrodetails/{e}-{sx}-{a}', x * y)
        for m, y in mu.items():
            for w, z in we.items():
                k = x * y * z
                if k < 1e-6: continue
                add(f'macrodetails/universal-{sx}-{a}-{m}-{w}', k); i = S.get('ideal', 0); add(f"macrodetails/proportions/{sx}-{a}-{m}-{w}-{'ideal' if i >= 0 else 'uncommon'}proportions", k * abs(i))
                h = S.get('height', 0); add(f"macrodetails/height/{sx}-{a}-{m}-{w}-{'max' if h >= 0 else 'min'}height", k * abs(h))
                if sx == 'female':
                    for c, u in tri(S.get('cup', .5), 'cup').items():
                        for f, t in tri(S.get('firm', .6), 'firmness').items():
                            n = f'breast/{sx}-{a}-{m}-{w}-{c}-{f}'
                            if u * t > 1e-6 and have(n): add(n, k * u * t)
    for k, v in S.get('mod', {}).items():
        for n, w in expand(k, v): add(n, w)
    return V
def deltas(name, w=1.0):
    d = np.zeros_like(data()['V']); i, v = target(name); d[i] = v * w; return d
def joint(V, n): return V[data()['sk']['joints'][data()['sk']['bones'][n.split(':')[0]]['tail' if n.endswith(':t') else 'head']]].mean(0)

# ---------------------------------------------------------------- the game's skeleton, read from the game itself
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../'))
def rest(id):
    js = f"import('{ROOT}/src/games/kumite/skel.js').then(m=>console.log(JSON.stringify([m.REST(m.BODY['{id}']),m.BODY['{id}'],m.BONE])))"
    J, B, b = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True)); return {k: np.array(v, float) for k, v in J.items()}, B, b
SEG = [('hand', r'^(wrist|metacarpal|finger)'), ('fore', r'^lowerarm'), ('upper', r'^upperarm'), ('toe', r'^toe'), ('foot', r'^foot'), ('shin', r'^lowerleg'), ('thigh', r'^upperleg'), ('head', r'^(head|jaw|eye|levator|oculi|orbic|oris|risor|special|tempor|tongue)'), ('neck', r'^neck'), ('clav', r'^(clavicle|shoulder01)'), ('pelvis', r'^(root|pelvis)'), ('spine', r'^(spine|breast)')]
def seg(n):
    s = '.L' if n.endswith('.L') else '.R' if n.endswith('.R') else ''
    for k, r in SEG:
        if re.match(r, n): return k + (s if k in ('hand', 'fore', 'upper', 'toe', 'foot', 'shin', 'thigh', 'clav') else '')
    raise KeyError(n)
def segweights():
    n = len(data()['V']); W = {}
    for b, l in data()['W'].items():
        k = seg(b); a = W.setdefault(k, np.zeros(n)); l = np.array(l); np.add.at(a, l[:, 0].astype(int), l[:, 1])
    t = sum(W.values()); t[t == 0] = 1
    return {k: v / t for k, v in W.items()}
nrm = lambda v: v / (np.linalg.norm(v) or 1)
def frame(d, z):  # y runs back along the limb, z is its front
    y = nrm(-d); z = nrm(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z])
def stand(V, id, girth=None):
    """morphed MakeHuman points → the resting body in game units. girth: thickness of each part against its natural one"""
    g = {'upper': 1, 'fore': 1, 'hand': 1, 'thigh': 1, 'shin': 1, 'foot': 1, 'torso': 1, 'head': 1, 'neck': 1, **(girth or {})}
    R, B, bone = rest(id); j = lambda n: joint(V, n); ZF = np.array([0, 0, 1.])
    hipm, neckm = (j('upperleg01.L') + j('upperleg01.R')) / 2, j('neck01'); top = V[data_group('body')][:, 1].max(); crown = j('head')
    ground = V[data_group('body')][:, 1].min(); s = (R['N'][1] + (R['H'][1] - R['N'][1]) + B['head'] * 1.0) / (top - ground)
    M = {}; aff = lambda A, a, b: (lambda p: (p - a) @ A.T + b)
    # torso: along the spine by its length, across by the shoulders
    ty = (R['N'][1] - (R['P'][1] - 3)) / (neckm[1] - hipm[1]); zc = (hipm[2] + neckm[2]) / 2
    shw = abs(j('upperarm01.L')[0]); hw = abs(j('upperleg01.L')[0]); kx = R['SL'][0] / shw; kh = R['QL'][0] / hw
    def torso(p):
        t = np.clip((p[:, 1] - hipm[1]) / (neckm[1] - hipm[1]), -0.2, 1.1); u = np.clip((t - .55) / .35, 0, 1); u = u * u * (3 - 2 * u); lo = np.clip(1 - t / .35, 0, 1); lo = lo * lo * (3 - 2 * lo); x = s * g['torso']; k = x + (kx - x) * u * .85 + (kh - x) * lo * .35
        return np.stack([p[:, 0] * k, (p[:, 1] - hipm[1]) * ty + R['P'][1] - 3, (p[:, 2] - zc) * s * g['torso']], 1)
    M['torso'] = torso; nk = R['H'] - R['N']; hm = j('head'); e = (V[data()['F'][data()['G']['helper-l-eye'][0]]].mean(0) + V[data()['F'][data()['G']['helper-r-eye'][0]]].mean(0)) / 2
    hs = s * g['head']; hc = np.array([0, e[1], (V[data_group('body')][V[data_group('body')][:, 1] > e[1]][:, 2].min() + V[data_group('body')][V[data_group('body')][:, 1] > e[1]][:, 2].max()) / 2]) # the skull's middle at eye height
    M['head'] = lambda p: (p - hc) * hs + R['H']; n0 = torso(neckm[None])[0]; n1 = M['head'](hm[None])[0]
    def neck(p): t = (p[:, 1] - neckm[1]) / (hm[1] - neckm[1]); c0 = neckm + (hm - neckm) * t[:, None]; return n0 + (n1 - n0) * t[:, None] + (p - c0) * s * g['neck'] * [1, 0, 1]
    M['neck'] = neck
    for S, q in (('.L', 'L'), ('.R', 'R')):
        for k, a, b, A, Bb, front in (('upper', 'upperarm01', 'lowerarm01', 'S', 'E', 0), ('fore', 'lowerarm01', 'wrist', 'E', 'H', 0), ('thigh', 'upperleg01', 'lowerleg01', 'Q', 'K', 0), ('shin', 'lowerleg01', 'foot', 'K', 'A', 0)):
            a0, b0, a1, b1 = j(a + S), j(b + S), R[A + q], R[Bb + q]; F0, F1 = frame(b0 - a0, ZF), frame(b1 - a1, ZF); r = np.linalg.norm(b1 - a1) / np.linalg.norm(b0 - a0); gg = s * g[k]
            M[k + S] = aff(F1.T @ np.diag([gg, r, gg]) @ F0, a0, a1)
        a0, b0 = j('lowerarm01' + S), j('wrist' + S); F0, F1 = frame(b0 - a0, ZF), frame(R['H' + q] - R['E' + q], ZF); M['hand' + S] = aff(F1.T @ F0 * s * g['hand'], b0, R['H' + q])
        A, bl = j('foot' + S), j('toe2-1' + S); d0 = bl - A; yaw = np.arctan2(d0[0], d0[2]); c, sn = np.cos(-yaw), np.sin(-yaw); Ry = np.array([[c, 0, sn], [0, 1, 0], [-sn, 0, c]]); lz = np.hypot(d0[0], d0[2]); fy = (R['A' + q][1]) / (A[1] - ground); fz = (R['F' + q][2]) / lz
        M['foot' + S] = aff(np.diag([s * g['foot'], fy, fz]) @ Ry, A, R['A' + q])
    out = np.zeros_like(V); W = segweights()
    for k, w in W.items():
        f = M['torso'] if k in ('spine', 'pelvis') or k.startswith('clav') else M['foot' + k[3:]] if k.startswith('toe') else M[k]
        i = w > 0; out[i] += f(V[i]) * w[i][:, None]
    info = dict(scale=s, R=R, B=B, bone=bone, head=M['head']); return out, info
def data_group(g): return np.unique([v for f in data()['G'][g] for v in data()['F'][f]])
def gameweights(P, R, bone):
    """MakeHuman's weights gathered onto the game's 29 bones, with its half bones in every joint"""
    W = segweights(); n = len(P); O = np.zeros((n, 29)); z = np.zeros(n); w = lambda k: W.get(k, z); sm = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
    def trio(a, b, A, M, Bn):  # share between two neighbours goes through the half bone
        t = a + b; u = np.where(t > 0, b / np.where(t > 0, t, 1), 0); O[:, A] += t * np.clip(1 - 2 * u, 0, 1); O[:, M] += t * (1 - np.abs(2 * u - 1)); O[:, Bn] += t * np.clip(2 * u - 1, 0, 1)
    tor = w('spine') + w('pelvis') + w('clav.L') + w('clav.R'); y = (P[:, 1] - R['P'][1]) / (R['N'][1] - R['P'][1]); up = sm((y - .1) / .55) # pelvis → chest along the spine
    side = lambda k: 'R' if k == '.R' else 'L'
    rem = tor.copy(); legs = {}
    for S in ('.L', '.R'):
        q = side(S); ua = w('upper' + S); near = np.where(P[:, 0] * (1 if q == 'L' else -1) > 0, 1, 0); a = tor * near * np.where(ua > 0, 1, 0); t = ua + a; u = np.where(t > 0, ua / np.where(t > 0, t, 1), 0)
        O[:, bone['ua' + q]] += t * np.clip(2 * u - 1, 0, 1) * (ua > 0); O[:, bone['sh' + q]] += t * (1 - np.abs(2 * u - 1)) * (ua > 0); ch = t * np.clip(1 - 2 * u, 0, 1) * (ua > 0); O[:, bone['C']] += ch; rem -= a
        th = w('thigh' + S); a = np.where(th > 0, np.clip(rem, 0, None), 0) * near; t = th + a; u = np.where(t > 0, th / np.where(t > 0, t, 1), 0); O[:, bone['th' + q]] += t * np.clip(2 * u - 1, 0, 1) * (th > 0); O[:, bone['hi' + q]] += t * (1 - np.abs(2 * u - 1)) * (th > 0); O[:, bone['P']] += t * np.clip(1 - 2 * u, 0, 1) * (th > 0); rem -= a
        # elbow: take the crossing share out of ua and hand it to el / fa / tw
        fa = w('fore' + S); t2 = ua + fa; m = (fa > 0) & (ua > 0); u = np.where(m, fa / np.where(t2 > 0, t2, 1), 0); 
        O[m, bone['ua' + q]] -= np.minimum(O[m, bone['ua' + q]], ua[m]); O[m, bone['ua' + q]] += (t2 * np.clip(1 - 2 * u, 0, 1))[m]; O[m, bone['el' + q]] += (t2 * (1 - np.abs(2 * u - 1)))[m]; f = np.where(m, t2 * np.clip(2 * u - 1, 0, 1), fa)
        ax = R['H' + q] - R['E' + q]; tt = sm(((P - R['E' + q]) @ ax) / (ax @ ax) * 1.1 - .05); O[:, bone['fa' + q]] += f * (1 - tt); O[:, bone['tw' + q]] += f * tt; O[:, bone['ha' + q]] += w('hand' + S)
        sn = w('shin' + S); t3 = th + sn; m = (sn > 0) & (th > 0); u = np.where(m, sn / np.where(t3 > 0, t3, 1), 0); O[m, bone['th' + q]] = 0; O[m, bone['th' + q]] += (t3 * np.clip(1 - 2 * u, 0, 1))[m]; O[m, bone['kn' + q]] += (t3 * (1 - np.abs(2 * u - 1)))[m]; O[:, bone['sn' + q]] += np.where(m, t3 * np.clip(2 * u - 1, 0, 1), sn)
        O[:, bone['ft' + q]] += w('foot' + S); O[:, bone['to' + q]] += w('toe' + S)
    rem = np.clip(rem, 0, None); O[:, bone['P']] += rem * np.clip(1 - 2 * up, 0, 1); O[:, bone['B']] += rem * (1 - np.abs(2 * up - 1)); O[:, bone['C']] += rem * np.clip(2 * up - 1, 0, 1); O[:, bone['N']] += w('neck'); O[:, bone['H']] += w('head')
    k = np.argsort(-O, 1)[:, :4]; v = np.take_along_axis(O, k, 1); v /= np.maximum(v.sum(1, keepdims=True), 1e-9); return k, v
def stand_joint(B, n):
    """where a MakeHuman joint has gone in the resting pose (B: cloth4.Body)"""
    i = data()['sk']['joints'][data()['sk']['bones'][n.split(':')[0]]['tail' if n.endswith(':t') else 'head']]; return stand_points(B, i)
def stand_points(B, i): return B.P[i].mean(0)
def nearwrist(B, v):
    d = B.R['HL'] - B.R['EL']; p = B.P[v] * [np.sign(B.P[v][0]), 1, 1]; return (p - B.R['EL']) @ d / (d @ d) > .66
