"""The brush. Takes the raster buffers of one drawing and paints it the way a wash painter would, in three loads:
a pale wash over the whole man, a grey one on every plane that turns from the light, and black, pooled at the belt, the hips and
the deep folds. The edges of the two dark loads break into bristles that run down the limb or the fall of the cloth.
Every mark is read off the cloth itself (uv), so it rides on the garment from drawing to drawing and never boils.
Lines are kept for the face, the hands and the hem. Nothing is laid outside the figure."""
import numpy as np, numba as nb, cv2
from figure import *
from raster import raster, vn
from brush import stroke, blob
from cam import project, turn

@nb.njit(cache=True, fastmath=True)
def ss_(a, b, x):
    t = (x-a)/(b-a); t = 0. if t < 0 else 1. if t > 1 else t; return t*t*(3-2*t)
@nb.njit(cache=True, fastmath=True)
def washes(pid, zb, li, ls, uv, cav, behind, thr, amp, kind, ulen, s, bx, by, br, oy, wide, vlen, young=False):
    """-> tone (0 paper .. 1 ink) and bite (how far the dry brush eats into the outline, 0..1).
    kind: 0 cloth, 1 skin, 2 hat, 3 hair, 4 hard thing, 5 blade, 6 face, 7 wrapping, 8 red cloth, 9 straw, 10 always black, 11 always paper"""
    H, W = pid.shape; T = np.zeros((H, W), np.float32); E = np.zeros((H, W), np.float32); r1 = max(1, int(round(s*.42))); r0 = max(1, int(round(s*.30))); fz = max(1., s/4.4)**.95; fb = max(1., s/4.4)**.5      # a close-up is painted on the same paper: finer grain, more hairs
    for y in range(H):
        for x in range(W):
            p = pid[y, x]
            if p == 0: continue
            k = kind[p]; u, v = uv[y, x, 0], uv[y, x, 1]
            if k == 11: T[y, x] = .04; continue
            sh = li[y, x] if k in (2, 9) else li[y, x]*.28+ls[y, x]*1.02      # (the smoothing flattens the light a little: give it back)
            if k == 5:             # the blade: a hair of ink on paper, a hair of paper on ink, one glint
                f = u/max(ulen[p], 1.); g = ss_(.58, .62, f)*(1-ss_(.65, .72, f)); on = behind[y, x] < .52; t = .93 if on else .06; e = abs(v/vlen-.5) > .27   # e: the cutting edge
                if wide and e: t = .10+.7*ss_(.10, .22, vn(u*.05, v*1.6, 71)-.5)                 # a broad blade shows its polished side
                if e: t = t*(1-g)+.02*g
                T[y, x] = t; continue
            q = p*17.3
            gr = vn(u*1.5*fz+q, v*2.1*fz, 5)*.65+vn(u*.6*fz+q, v*1.3*fz, 6)*.35-.5                 # tooth of the paper, carried by the cloth
            br1 = vn(u*.040+q, v*.80, 31)*.6+vn(u*.07+q, v*2.2*fb, 32)*.4-.5            # bristles, along the limb
            fo = vn(u*.028+q, v*.27+q, 11)-.5                                           # the fall of the folds
            bl = vn(u*.13+q, v*.13, 21)*.6+vn(u*.45+q, v*.45, 22)*.4-.5                 # where the water went
            a = amp[p]
            ld = .50-(sh-thr[p])*.95+cav[y, x]; f = min(1., u/ulen[p]) if ulen[p] > 0 else 0.; pool = 0.
            if k == 10: T[y, x] = .92+.10*br1-.10*max(0., gr); continue
            if k in (0, 4, 8):     # cloth: black at the belt and hips, thinner towards the hem
                dx = (x-bx)/(br*1.2); dy = (y-by)/br; pool = np.exp(-(dx*dx+dy*dy)*1.2); ld += .74*pool-.26*ss_(.35, 1., f)
            elif k == 1:
                hy = (oy-y)/s; ld += .7*(1-ss_(3.5, 8., hy))                              # feet stand in ink
            ld += fo*.60*a+bl*.18*a
            # an edge with something well behind it keeps a sliver of light, here and there
            rim = 0.
            out = 0.
            for m in range(4):
                ax = (r1, -r1, 0, 0)[m]; ay = (0, 0, r1, -r1)[m]; yy = y+ay; xx = x+ax
                if 0 <= yy < H and 0 <= xx < W and pid[yy, xx] != 0 and zb[y, x]-zb[yy, xx] > 5.: rim = 1.
                ax = ax*r0//r1; ay = ay*r0//r1; yy = y+ay; xx = x+ax
                if 0 <= yy < H and 0 <= xx < W and pid[yy, xx] == 0: out = 1.
            wet = .012+.20*ss_(.52, .80, vn(u*.07+q, v*.10, 23))                             # some edges bleed, some are cut clean
            t = .03+.055*ss_(.05, .20, ld+bl*.35)                                               # first wash
            x2 = ld+br1*.46*a+gr*.13+bl*.22; e2 = ss_(.425-wet, .445+wet, x2); t += (.29+.18*ss_(.50, .62, x2)+.08*(1-ss_(.445, .49, x2))-t)*e2     # the grey
            x3 = ld+br1*.56*a+gr*.20+bl*.26; e3 = ss_(.645-wet*.8, .665+wet*.8, x3); t += (.88+.10*ss_(.70, 1., ld)-t)*e3   # the black
            t -= e3*max(0., br1*1.7+gr*.25-.10)*(1.-ss_(.80, 1.2, ld))*1.1                # the hairs that ran out inside the black
            if k == 2:             # a hat is woven: spokes from the crown, rings across them, a loaded rim
                sp = vn(v*1.2, u*.05, 41)*.6+vn(v*2.6, u*.12, 42)*.4; rg = abs(((u*.40+vn(v*.12, 3., 43)*.7) % 1.)-.5)*2
                t = .10+.55*ss_(.12, .85, ld+(.5-sp)*.9); t += .28*ss_(.66, .92, rg)*sp*(.4+t); t += (.92-t)*ss_(.90, .97, f+(sp-.5)*.10)+.5*(1-ss_(.03, .12, f))
                t = min(.95, max(.05, t))
            elif k == 9:           # straw: long blades laid one over the other
                sp = vn(v*1.6, u*.05, 45)*.6+vn(v*3.2, u*.09, 46)*.4; t = min(.95, max(.05, .30+ld*.55+(.5-sp)*1.35))
            elif k == 3:           # hair: wet at the root, split at the ends
                sp = vn(v*1.9+q, u*.06, 47); t = min(.98, max(.04, 1.05-(sh-thr[p]+.75)*.35-(sp-.35)*.75*ss_(.1, .9, u/max(ulen[p], 12.)))) if thr[p] > .5 else min(.8, max(.03, .16+(.55-sp)*.9+cav[y, x]))
            elif k == 6:           # the face, laid in like the cloth: bare paper in front, and the brush dragged back from the jaw and the temple
                hh = u/14.2; fa_ = abs(v)*.2; bf = (vn(u*.9*fb+q, v*.16, 63)-.5)*(.62 if young else .20)+gr*(.22 if young else .16); w_ = (fa_-(1.12 if young else 1.20))*.95+.85*max(0., .36-hh)+(ld-.55)*.42+bf*.8
                t = .035+.20*ss_(-.06, .10, w_)+.26*ss_(.16, .24, w_)+.36*ss_(.44, .54, w_)-.30*max(0., bf)*ss_(.1, .3, w_)+(.52*ss_(.44, .64, f+br1*.12) if ulen[p] > 0 else 0.); t = max(.03, t)     # and the shade of the hat
            elif k == 7:           # wrapped shins
                bd = abs(((u*.30+v*.05) % 1.)-.5)*2; t += .22*ss_(.82, .95, bd)*(1-e3)
            t -= rim*.50*(1-ss_(.72, .84, f))*ss_(.3, .8, t)*ss_(-.02, .16, fo+br1*.9+gr*.2)
            t -= .62*max(0., gr-.09)*(.2+.8*t)*(1.-.70*ss_(.9, 1.25, ld))                                               # paper through the ink
            if out > 0 and t < .6 and k in (0, 1, 6, 7): t += (.86-t)*ss_(.46, .56, vn(u*.045+q, v*.09, 61) if k == 0 else .55)     # where paper meets air a line holds it, then lets go
            if k == 8: t = .87+.13*ss_(.30, .75, ld+br1*.3)-.46*max(0., br1-.08)-.18*max(0., gr)
            T[y, x] = min(1., max(0., t)); E[y, x] = (.25+1.6*max(0., br1+.12+fo*.4))*(1.-.8*pool)*(0. if p == SASH else 1. if k in (0, 9) else .22 if k == 8 else 0.)
    return T, E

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

@nb.njit(cache=True, fastmath=True)
def lay(t, a, red, ink, paper, rc, ss):
    """tone, coverage and red -> the drawing at its final size, colours clean to the very edge"""
    H, W = t.shape[0]//ss, t.shape[1]//ss; O = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            A = 0.; c0 = 0.; c1 = 0.; c2 = 0.
            for j in range(ss):
                for i in range(ss):
                    yy = y*ss+j; xx = x*ss+i; w = min(1., a[yy, xx])
                    if w <= 0.: continue
                    q = min(1., max(0., t[yy, xx])); r = min(1., max(0., red[yy, xx])); m = min(1., q*1.12); k = 1.-.24*max(0., q-.86)/.14; A += w
                    c0 += w*((paper[0]+(ink[0]-paper[0])*q)*(1-r)+(paper[0]+(rc[0]-paper[0])*m)*k*r)
                    c1 += w*((paper[1]+(ink[1]-paper[1])*q)*(1-r)+(paper[1]+(rc[1]-paper[1])*m)*k*r)
                    c2 += w*((paper[2]+(ink[2]-paper[2])*q)*(1-r)+(paper[2]+(rc[2]-paper[2])*m)*k*r)
            if A > .004: O[y, x, 0] = int(c0/A+.5); O[y, x, 1] = int(c1/A+.5); O[y, x, 2] = int(c2/A+.5); O[y, x, 3] = int(A/(ss*ss)*255+.5)
    return O
@nb.njit(cache=True, fastmath=True)
def light(pid, nrm, L):
    H, W = pid.shape; S = np.zeros((H, W), np.float32)
    for y in range(H):
        for x in range(W):
            if pid[y, x]: n0, n1, n2 = nrm[y, x, 0], nrm[y, x, 1], nrm[y, x, 2]; b = 1. if n2 >= 0 else -.75; S[y, x] = b*(n0*L[0]+n1*L[1]+n2*L[2])/(np.sqrt(n0*n0+n1*n1+n2*n2)+1e-6)   # the inside of a sleeve takes a little light, or a tear in it reads as a hole
    return S
#       threshold (light needed to leave paper: >1 = always ink), bristle strength
MAT = {SKIN:(.42,.5), HAIR:(1.05,.35), COAT:(.60,1.), HAK_R:(.62,1.), HAK_L:(.98,.9), WRAP:(.34,.6), SANDAL:(.95,.3), SASH:(.95,.6), HAT:(.62,1.), BLADE:(0.,0.), HILT:(1.0,.3),
       SAYA:(.95,.4), TAIL:(.74,1.), SLV_R:(.54,1.), SLV_L:(.80,.9), ARMOR:(.74,.6), BEARD:(.35,.6), STRAP:(2,0), SCARF:(.62,.5), WOOD:(.80,.6), STRAW:(.5,.8), EYE:(.52,.3), HATIN:(2,0), COLLAR:(0,0), PROP:(.6,.4)}
KIND = {SKIN:1, HAIR:3, HAT:2, BLADE:5, EYE:6, WRAP:7, STRAW:9, HATIN:10, HILT:10, COLLAR:11, BEARD:3, SAYA:4, WOOD:4, PROP:4, SANDAL:10, STRAP:10}
INK = np.array([20, 19, 23.]); PAPER = np.array([249, 244, 232.])

_noise = {}
def noise(k, H, W, cell):
    """soft random fields over the whole sheet, kept: a drawing uses the part it covers"""
    q = (k, H, W, cell)
    if q not in _noise: _noise[q] = cv2.resize(np.random.RandomState(k).rand(int(H/cell)+3, int(W/cell)+3).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    return _noise[q]
def paint(fig, J, P, X, box, scale, seed=0, ss=2, trails=None, drops=None, mats=None):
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
        if not (g.kind == 'hak' and not g.long): hem[g.part] = g.UV[:, 0].max(); fray[g.part] = {'slv': .11, 'tail': .36, 'hak': .32, 'cape': .38, 'scarf': .22, 'ribbon': .2, 'mane': .45}[g.kind]
    zb, pid, nr, uv = raster(V, N, UV, T, PT, W, H, s, ox, oy, hem, fray, seed)
    # a weapon driven into the earth ends where the earth begins (a little ragged, never sliced by the edge of the sheet)
    gy = max(0, int(oy+4.*s))
    if gy < H:
        low = np.isin(pid[gy:], (BLADE, WOOD, PROP, HILT)); jag = (np.random.RandomState(77+seed).rand(W)*1.1*s).astype(int); jag = cv2.blur(jag.astype(np.float32).reshape(1, -1), (max(3, int(s*.5)), 1)).ravel()
        low &= np.arange(H-gy)[:, None] >= jag[None]; pid[gy:][low] = 0; zb[gy:][low] = -1e9
    M = dict(MAT); M.update(fig.L.get('mats') or {}); M.update(mats or {}); reds = fig.L.get('red', [SASH])
    thr = np.zeros(32); amp = np.zeros(32); kind = np.zeros(32, np.int64); ulen = np.zeros(32)
    for k, (c0, c1) in M.items(): thr[k], amp[k] = c0, c1
    for k, c0 in KIND.items(): kind[k] = c0
    for k in reds: kind[k] = 8
    for g in fig.g: ulen[g.part] = max(ulen[g.part], g.UV[:, 0].max())
    cov = pid > 0; cf = cov.astype(np.float32); bl = pid == BLADE
    for k in (HAT, BLADE):
        q = PT == k
        if q.any(): ulen[k] = float(UV[T[q].ravel(), 0].max())
    wide = fig.L.get('bladew', 1.) > 1.6 and fig.L['weapon'] == 'katana' or fig.L['weapon'] == 'spear'; vlen = float(UV[T[PT == BLADE].ravel(), 1].max()) if bl.any() else 1.
    if ulen[HAT]: ulen[EYE] = 14.2*fig.B['head']
    # how deep a point lies under what is round it: folds, armpits, the back leg behind the front one
    k = 4; lw = (max(1, W//k), max(1, H//k)); zz = np.where(cov, np.maximum(zb, -40.), 0.).astype(np.float32); w0 = cv2.resize(cf, lw, interpolation=cv2.INTER_AREA); z0 = cv2.resize(zz, lw, interpolation=cv2.INTER_AREA); sg = s*2.6/k
    cav = cv2.resize(cv2.GaussianBlur(z0, (0, 0), sg)/np.maximum(cv2.GaussianBlur(w0, (0, 0), sg), .02), (W, H), interpolation=cv2.INTER_LINEAR)-zz; cav = np.clip(cav*.055, -.16, .42).astype(np.float32)
    be = project((J['pel']+J['Fw'][:, 1]*2.)[None], P)[0]; bx, by, br = ox+be[0]*s, oy-be[1]*s, 15.*s*(.6+.4*fig.L['girth'])
    behind = np.zeros((H, W), np.float32)
    if bl.any():     # what the blade is seen against: air, or his own dark cloth
        o = (cov & ~bl).astype(np.float32); behind = cv2.blur(o, (int(s*3)|1,)*2)
    # one body, not a doll of parts: the light is read from the smoothed form, so shoulder, sleeve and chest are one plane
    li = light(pid, nr, np.array([.55, .76, .34])); sg = s*1.7/k; ls = cv2.GaussianBlur(cv2.resize(li, lw, interpolation=cv2.INTER_AREA), (0, 0), sg)/np.maximum(cv2.GaussianBlur(w0, (0, 0), sg), .02); ls = cv2.resize(ls, (W, H), interpolation=cv2.INTER_LINEAR)
    tone, bite = washes(pid, zb, li, ls, uv, cav, behind, thr, amp, kind, ulen, s, bx, by, br, oy, wide, vlen, bool(fig.L.get('young')))
    # the outline: clean where the brush was wet, broken where it ran dry. The breaks ride on the cloth too
    a = cv2.GaussianBlur(cf, (0, 0), s*.18); a = np.clip((a-.46)/.16, 0, 1)
    dry = cv2.GaussianBlur(cf, (0, 0), s*.8); a = np.minimum(a, np.clip((dry-(.30+.44*bite))/.09, 0, 1)*(bite > 0)+(bite <= 0))
    if bl.any(): a = np.maximum(a, cv2.GaussianBlur(bl.astype(np.float32), (0, 0), .5))
    red = np.isin(pid, reds).astype(np.float32)
    zc = np.where(cov, zb, -1e9).astype(np.float32); free = np.full((H, W), -1e9, np.float32)
    # small marks on the body
    A = np.zeros((H, W), np.float32); TT = np.zeros((H, W), np.float32); zf = np.where(np.isin(pid, (EYE, SKIN, HAIR)), zc, 1e9).astype(np.float32)   # a stroke of the face stays on the face
    for c in C:
        pp = np.array(c['p']); pp = np.array(smooth(pp, 10)) if (2 < len(pp) <= 4 and not c.get('straight')) else pp
        q = np.stack([ox+pp[:, 0]*s, oy-pp[:, 1]*s], 1); f = np.linspace(0, 1, len(pp)); r = np.maximum(c['w']*.5*s*((1-f**1.5) if c.get('root') else 1-c.get('taper', .55)*np.abs(2*f-1)**1.6), .6)
        if c.get('red'): B = np.zeros((H, W), np.float32); stamp(B, TT*0, zc, q, r, pp[:, 2], 1., c['b'], W, H, seed); red = np.maximum(red, B); A = np.maximum(A, B); TT = np.where(B > .3, 1., TT)
        else: stamp(A, TT, zf if c.get('k') == 'face' else zc, q, r, pp[:, 2], c['t'], c['b'], W, H, seed)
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
    red = cv2.GaussianBlur(red, (0, 0), s*.05); out = np.zeros((FH//ss, FW//ss, 4), np.uint8); y0, x0 = cy//ss, cx//ss
    out[y0:y0+H//ss, x0:x0+W//ss] = lay(tone.astype(np.float32), a.astype(np.float32), red, INK, PAPER, np.array(fig.L.get('accent', [176, 24, 26.])), ss)
    return out
