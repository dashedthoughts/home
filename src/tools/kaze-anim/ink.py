"""The brush. Takes the raster buffers of one drawing and paints it: loaded black, wet edges, dry streaks, bare paper.
Noise lives on the cloth (uv), so the brushwork belongs to the garment, and it holds still: the man moves, the ink on him does not flicker.
Few, large shapes: a black mass, two or three open planes of paper, a clean edge."""
import numpy as np, numba as nb, cv2
from figure import *
from raster import raster, vn
from brush import stroke, blob
from cam import project, turn

@nb.njit(cache=True)
def tones(pid, nrm, uv, thr, amp, L, s, seed):
    """0 paper .. 1 ink. Light is laid as dry strokes: where a plane faces the light the bristles skip and leave paper."""
    H, W = pid.shape; T = np.zeros((H, W), np.float32)
    for y in range(H):
        for x in range(W):
            p = pid[y, x]
            if p == 0: continue
            n0, n1, n2 = nrm[y, x, 0], nrm[y, x, 1], nrm[y, x, 2]; l = np.sqrt(n0*n0+n1*n1+n2*n2)+1e-6
            sh = (n0*L[0]+n1*L[1]+n2*L[2])/l; u, v = uv[y, x, 0], uv[y, x, 1]
            big = vn(u*.035+p*7, v*.13+p, 11)-.5                       # which strokes the painter chose to leave open
            bri = vn(u*.035+p*5, v*.62, 31+seed)*.62+vn(u*.07, v*1.7+p*9, 32+seed)*.38-.5
            q = sh-thr[p]+big*.75*amp[p]+bri*.42*amp[p]
            t = 1.-min(1., max(0., q*5.5+.5))
            T[y, x] = t
    return T

@nb.njit(cache=True)
def stamp(A, TT, zb, P, R, Z, tone, bias, W, H, seed):
    """a tapered stroke as overlapping discs, hidden where the body is in front"""
    for i in range(P.shape[0]-1):
        x0, y0, x1, y1 = P[i,0], P[i,1], P[i+1,0], P[i+1,1]; L = np.hypot(x1-x0, y1-y0); n = max(1, int(L*1.6))
        for k in range(n+1):
            f = k/n; x = x0+(x1-x0)*f; y = y0+(y1-y0)*f; r = R[i]*(1-f)+R[i+1]*f; z = Z[i]*(1-f)+Z[i+1]*f
            r *= .86+.28*vn(x*.13, y*.13, 71+seed)
            for yy in range(max(0, int(y-r-1)), min(H, int(y+r+2))):
                for xx in range(max(0, int(x-r-1)), min(W, int(x+r+2))):
                    if zb[yy, xx] > z+bias: continue
                    d = np.hypot(xx+.5-x, yy+.5-y); c = min(1., max(0., r-d+.5))
                    if c > A[yy, xx]: A[yy, xx] = c; TT[yy, xx] = tone

#       threshold (light needed to leave paper: >1 = always ink), bristle strength
MAT = {SKIN:(.50,.42), HAIR:(1.05,.35), COAT:(.68,.66), HAK_R:(.80,.74), HAK_L:(.94,.62), WRAP:(.46,.5), SANDAL:(.9,.3), SASH:(.9,.5), HAT:(1.0,.95), BLADE:(-9.,0.), HILT:(1.0,.3),
       SAYA:(.80,.35), TAIL:(.84,.72), SLV_R:(.70,.68), SLV_L:(.88,.58), ARMOR:(.66,.45), BEARD:(.35,.6), STRAP:(2,0), SCARF:(1.0,.4), WOOD:(.72,.4), STRAW:(.55,.8), EYE:(.93,.30), HATIN:(2,0), COLLAR:(-9,0), PROP:(.6,.4)}
DARK = set(MAT)-{BLADE, COLLAR}
INK = np.array([20, 18, 22.]); PAPER = np.array([244, 238, 226.])

_noise = {}
def noise(k, H, W, cell):
    """soft random fields over the whole sheet, kept: a drawing uses the part it covers"""
    q = (k, H, W, cell)
    if q not in _noise: _noise[q] = cv2.resize(np.random.RandomState(k).rand(int(H/cell)+3, int(W/cell)+3).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    return _noise[q]
def paint(fig, J, P, X, box, scale, seed=0, ss=2, trails=None, drops=None, mats=None, wash=.0):
    """box = (x0, y0, x1, y1) in units. Returns RGBA uint8 at `scale` px per unit.
    trails: ink the body has flung behind it this instant: [(points, half width, dryness, tone)]. drops: [(x, y, r, vx, vy)]."""
    seed = 0; s = scale*ss; W = int(round((box[2]-box[0])*s)); H = int(round((box[3]-box[1])*s)); ox, oy = -box[0]*s, box[3]*s
    (V, N, UV, T, PT), C = fig.mesh(J, P, X)
    C = [c for c in C if np.max(np.asarray(c['p'], float)[:, 1]) > -1.4]; C = [dict(c, p=project(c['p'], P)) for c in C]; V = project(V, P); N = turn(N, P)
    fig.anch = {k: project(v, P) for k, v in fig.anch.items()}
    # work only where there is something to paint (even edges, a margin for wet ink), then lay it back on the full sheet
    FW, FH = W, H; P2 = [V[:, :2]]; sw = [(project(q[0], P),)+tuple(q[1:]) for q in fig.sweeps(J, X)]; trails = [(project(q[0], P),)+tuple(q[1:]) for q in trails] if trails else trails; drops = [tuple(project(np.array([d[0], d[1], 0.]), P)[:2])+tuple(d[2:]) for d in drops] if drops else drops; P2 += [np.asarray(q[0], float)[:, :2] for q in sw]+[np.asarray(c['p'], float)[:, :2] for c in C]
    m = 6.+max([float(np.max(q[1])) for q in sw]+[0.])*1.2
    if trails: P2 += [np.asarray(q[0], float)[:, :2] for q in trails]; m = max(m, 4.+1.3*max(float(np.max(q[1])) for q in trails))
    if drops: P2.append(np.array([(d[0]+k*8*d[2], d[1]+l*8*d[2]) for d in drops for k in (-1, 1) for l in (-1, 1)]))
    P2 = np.concatenate(P2); lo = P2.min(0)-m; hi = P2.max(0)+m; ev = lambda v, n: int(min(max(v, 0), n))//ss*ss
    cx = ev(np.floor(ox+lo[0]*s), W); cy = ev(np.floor(oy-hi[1]*s), H); W = max(ss*8, ev(np.ceil(ox+hi[0]*s)+ss, FW)-cx); H = max(ss*8, ev(np.ceil(oy-lo[1]*s)+ss, FH)-cy); ox -= cx; oy -= cy
    cut = lambda a: a[cy:cy+H, cx:cx+W]
    hem = np.zeros(32); fray = np.full(32, .3)
    for g in fig.g:
        if not (g.kind == 'hak' and not g.long): hem[g.part] = g.UV[:, 0].max(); fray[g.part] = {'slv': .16, 'tail': .36, 'hak': .32, 'cape': .38, 'scarf': .22, 'ribbon': .2, 'mane': .45}[g.kind]
    zb, pid, nr, uv = raster(V, N, UV, T, PT, W, H, s, ox, oy, hem, fray, seed)
    # a weapon driven into the earth ends where the earth begins (a little ragged, never sliced by the edge of the sheet)
    gy = max(0, int(oy+4.*s))
    if gy < H:
        low = np.isin(pid[gy:], (BLADE, WOOD, PROP, HILT)); jag = (np.random.RandomState(77+seed).rand(W)*1.1*s).astype(int); jag = cv2.blur(jag.astype(np.float32).reshape(1, -1), (max(3, int(s*.5)), 1)).ravel()
        low &= np.arange(H-gy)[:, None] >= jag[None]; pid[gy:][low] = 0; zb[gy:][low] = -1e9
    M = dict(MAT); M.update(fig.L.get('mats') or {}); M.update(mats or {})
    thr = np.zeros(32); amp = np.zeros(32)
    for k, (a, b) in M.items(): thr[k], amp[k] = a, b
    tn = tones(pid, nr, uv, thr, amp, np.array([.62, .66, .42]), s, seed)
    cov = pid > 0; dk = cov & (pid != BLADE) & (pid != COLLAR)
    zz = np.where(cov, zb, -60.); e = np.zeros((H, W), np.float32)
    for dx, dy in ((1, 0), (0, 1), (1, 1), (1, -1)):
        a = np.roll(zz, (dy, dx), (0, 1)); p2 = np.roll(pid, (dy, dx), (0, 1)); e = np.maximum(e, (np.abs(a-zz) > 4.2) & (a > -50) & (zz > -50) | ((p2 != pid) & (a > -50) & (zz > -50) & (np.abs(a-zz) > 1.3)))
    e[:2] = 0; e[:, :2] = 0
    gn = cut(noise(500+seed, FH, FW, s*6))
    # inside the black a form is found by a sliver of paper, never a full outline
    cov8 = cov.astype(np.uint8); ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*max(1, int(round(r)))+1,)*2)
    gap = cv2.GaussianBlur(cv2.dilate(e*(tn > .5), ell(s*.24)), (0, 0), s*.10); tn = tn*(1-np.clip(gap*1.7-.2, 0, 1)*np.clip((gn-.40)*4, 0, 1))
    tn = cv2.GaussianBlur(tn, (0, 0), s*.06); tn = np.clip((tn-.5)*2.2+.5, 0, 1)
    # calm: a chip of paper smaller than a thumb is painted over, a chip of ink inside an open plane is left out
    for inv in (0, 1):
        b = ((tn < .5) if not inv else (tn >= .5)) & cov & (pid != BLADE); n, lb, st, _ = cv2.connectedComponentsWithStats(b.astype(np.uint8), 8); small = st[:, cv2.CC_STAT_AREA] < (24. if not inv else 12.)*s*s; small[0] = False; k = small[lb] & ~np.isin(pid, (EYE, COLLAR)); tn = np.where(k, 0. if inv else 1., tn)
    tn = np.clip((cv2.GaussianBlur(tn.astype(np.float32), (0, 0), s*.16)-.5)*3.2+.5, 0, 1)
    # the blade: a sliver of paper held by two lines of ink
    bl = (pid == BLADE).astype(np.uint8)
    if bl.any(): core = cv2.erode(bl, ell(s*.18)); out = cv2.dilate(bl, ell(s*.16)); tn = np.where(core > 0, .04, np.where((out > 0) & (zb < 1e8) & (cov | (out > 0)) & (bl > 0), .96, tn)); 
    # where bare paper meets the air, a broken line of ink holds the edge
    if fig.L.get('contour', True):
        inn = cv2.erode(cov8, ell(s*.42)); edge = cv2.GaussianBlur(((cov8 > inn) & (bl == 0)).astype(np.float32), (0, 0), s*.08)*np.clip((gn-.30)*5, 0, 1); tn = np.maximum(tn, edge)
    # ragged silhouette
    f1 = cut(noise(900+seed, FH, FW, s*1.1))
    f2 = cut(noise(910, FH, FW, s*4))
    a = cv2.GaussianBlur(cov.astype(np.float32), (0, 0), s*.24); a = np.clip((a-(.46+.10*(f1-.5)+.22*(f2-.5)))/.14, 0, 1)
    if bl.any(): a = np.maximum(a, cv2.GaussianBlur(cv2.dilate(bl, ell(s*.10)).astype(np.float32), (0, 0), .6)); tn = np.where((cv2.dilate(bl, ell(s*.12)) > 0) & ~cov, .96, tn)
    red = np.isin(pid, fig.L.get('red', [SASH])).astype(np.float32); tone = tn.astype(np.float32)
    zc = np.where(cov, zb, -1e9).astype(np.float32); free = np.full((H, W), -1e9, np.float32)
    # small marks on the body
    A = np.zeros((H, W), np.float32); TT = np.zeros((H, W), np.float32)
    for c in C:
        pp = np.array(c['p']); pp = np.array(smooth(pp, 10)) if (2 < len(pp) <= 4 and not c.get('straight')) else pp
        q = np.stack([ox+pp[:, 0]*s, oy-pp[:, 1]*s], 1); f = np.linspace(0, 1, len(pp)); r = np.maximum(c['w']*.5*s*(1-c.get('taper', .55)*np.abs(2*f-1)**1.6), .6)
        if c.get('red'): B = np.zeros((H, W), np.float32); stamp(B, TT*0, zc, q, r, pp[:, 2], 1., c['b'], W, H, seed); red = np.maximum(red, B); A = np.maximum(A, B); TT = np.where(B > .3, 1., TT)
        else: stamp(A, TT, zc, q, r, pp[:, 2], c['t'], c['b'], W, H, seed)
    A = np.minimum(A, 1); tone = tone*(1-A)+TT*A; a = np.maximum(a, A)
    # the garment itself is laid in with a loaded brush that runs past its own hem
    for i, (pts, hw, d0, d1, zb_) in enumerate(sw):
        q = np.stack([ox+pts[:, 0]*s, oy-pts[:, 1]*s], 1); B = np.zeros((H, W), np.float32)
        stroke(B, zc, q, hw*s, pts[:, 2]-zb_, 1., d0, d1, .5, s, 700+i*17+seed, 1.6, 1.3); new = B*(1-a); tone = np.where(a > .5, tone, 1.); a = np.maximum(a, B)
    # flung ink: long bristle strokes behind whatever is moving
    if trails:
        for i, (pts, hw, d0, d1, back, rd) in enumerate(trails):
            pts = np.asarray(pts, float); q = np.stack([ox+pts[:, 0]*s, oy-pts[:, 1]*s], 1); B = np.zeros((H, W), np.float32)
            stroke(B, zc if back else free, q, np.asarray(hw, float)*s, pts[:, 2] if pts.shape[1] > 2 else np.zeros(len(pts)), 1., d0, d1, .5, s, 200+i*13+seed)
            new = B*(1-a) if back else B; tone = tone*(1-B)+B if not back else np.where(a > .5, tone, 1.); a = np.maximum(a, B)
            if rd: red = np.maximum(red, new)
    if drops:
        D = np.zeros((H, W), np.float32)
        for i, (x, y, r, vx, vy) in enumerate(drops): blob(D, ox+x*s, oy-y*s, max(.7, r*s), vx*s, -vy*s, 300+i)
        tone = np.where(D > a, 1., tone); a = np.maximum(a, D)
    t = tone[..., None]; col = PAPER+(INK-PAPER)*t
    red = np.clip(cv2.GaussianBlur(red, (0, 0), s*.05), 0, 1)[..., None]; rc = np.array(fig.L.get('accent', [176, 24, 26.])); col = col*(1-red*t)+rc*red*t
    img = np.dstack([np.clip(col, 0, 255)*a[..., None], a*255]).astype(np.float32)
    img = cv2.resize(img, (W//ss, H//ss), interpolation=cv2.INTER_AREA); al = img[..., 3:4]/255
    out = np.zeros((FH//ss, FW//ss, 4), np.uint8); y0, x0 = cy//ss, cx//ss
    out[y0:y0+H//ss, x0:x0+W//ss] = np.dstack([np.clip(np.where(al > 1e-3, img[..., :3]/np.maximum(al, 1e-3), 0), 0, 255), img[..., 3]]).astype(np.uint8)
    return out
