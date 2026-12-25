# SUZU, drone engineer. A close midnight suit with light lines, a short teal shell jacket whose tails are simulated in the game, white ceramic guards.
import numpy as np
import cloth4 as C
from cloth4 import ramp, nrm
from paint4 import Paint, noise, words, drawn, hexc
from build import Piece, Sheet
MX, MN, AB = np.maximum, np.minimum, np.abs
INK, NAVY, SLATE, TEAL, TEAL2, WHITE, CYAN, STEEL, LEATHER = '#171b27', '#232c42', '#303d58', '#1f6f7e', '#174f60', '#e6e9ec', '#46e6f2', '#8f9aa8', '#181a22'
fine = lambda m, n=3: C.mod(m, None, ('SUBSURF', dict(subdivision_type='SIMPLE', levels=n, render_levels=n))) # flat faces need points of their own for the painter to read the form from
def dense(m): O = np.zeros((len(m.P), 29)); np.add.at(O, (np.arange(len(m.P))[:, None], m.K), m.W); return O
def bind(m, O): m.K = np.argsort(-O, 1)[:, :4]; W = np.take_along_axis(O, m.K, 1); m.W = W / W.sum(1, keepdims=True); return m
def stiff(B, m, k, src=None, soft=0):
    """a plate that stays on the cloth below it: the weights of what it lies on (src), evened, and mixed with the mean of them by k (1 = all of one piece)"""
    m.K, m.W = B.skin(m.P, src=src); O = dense(m); O = C.laplace(m, O, soft) if soft else O; return bind(m, O + (O.mean(0) - O) * k)
def hoop(B, src, O, up, w, off=.3, t=.8, n=44, sel=None, ev=3, bev=.3):
    """a strap: a band of one width round a limb, measured on what it is worn over, evened, lofted. O: middle, up: the way it is threaded on, w: half its width"""
    up = nrm(np.asarray(up, float)); e1 = nrm(np.cross(up, [0, 0, 1.])); e2 = np.cross(e1, up); q = src.P - O; h = q @ up; an = np.arctan2(q @ e2, q @ e1); rad = np.hypot(q @ e1, q @ e2); g = np.arange(n) / n * 2 * np.pi; ok = np.ones(len(q), bool) if sel is None else sel; rr = np.zeros((2, n))
    for i, d in enumerate((-w * .85, w * .85)):
        for j, x in enumerate(g): k = ok & (AB(h - d) < .95) & (AB((an - x + np.pi) % (2 * np.pi) - np.pi) < 4.5 / n); rr[i, j] = rad[k].max() if k.any() else np.nan
        b = np.isnan(rr[i]); rr[i, b] = np.interp(g[b], g[~b], rr[i, ~b], period=2 * np.pi)
        for _ in range(ev): rr[i] = MX(rr[i], rr[i] * .5 + (np.roll(rr[i], 1) + np.roll(rr[i], -1)) * .25)
        for _ in range(ev): rr[i] = rr[i] * .5 + (np.roll(rr[i], 1) + np.roll(rr[i], -1)) * .25
    P = [(off - .5, -w), (off + t - bev, -w), (off + t, -w + bev), (off + t, w - bev), (off + t - bev, w), (off - .5, w)]; m = C.loft([O + ((rr[0] + (rr[1] - rr[0]) * (y / w / 1.7 + .5) + o)[:, None] * (np.cos(g)[:, None] * e1 + np.sin(g)[:, None] * e2)) + up * y for o, y in P], caps=False); m.T = m.T if (m.N * (m.P - O)).sum() > 0 else m.T[:, ::-1]; m.K, m.W = B.skin(m.P, src=src); return m
def make(B):
    R = B.R; Ny = R['N'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k))
    onL = lambda m: m.take(m.P[m.T][:, :, 0].mean(1) > 0)
    # ---- the suit
    def suit(T):
        a = T.a; p = Paint(T, INK, .62); leg, la, arm, aa, up, ang = a['leg'], a['lega'], a['arm'], a['arma'], a['up'], a['ang']; onleg = a['lw'] > .5; onarm = a['aw'] > .5
        side = MX(AB(AB(ang) - 90) - 26, up - .84) # ribbed flank
        rib = ((AB(ang) > 62) & (AB(ang) < 122) & (up < .8) & (up > .16) & ~onarm & ~onleg) | (onleg & (leg < 1.25) & (AB(la) > 128)) | (onarm & (AB(aa) > 120) & (arm > .75) & (arm < 1.3))
        w = np.where(~onleg & ~onarm, AB(up - .30 - .025 * np.cos(np.radians(ang))) * 50 - 1.25, 9); rib &= w > .1
        p.lay(rib, '#0f121b', .8); p.weave('rib', .55, 2.2, rib * 1.); p.weave('hex', .5, .6, 1. * ~rib); w2 = (onleg & (AB(la) < 128) & (leg > 1.02)) | (~onleg & ~onarm & (up > .16) & (AB(ang) < 62)); p.lay(w2, '#1d2333', .5)
        # raised panels on the thighs, belly and chest
        q = MX(AB(la - 18) - 42 + 10 * leg, AB(leg - .47) * 46 - 15); m = p.raise_(np.where(onleg, q * .35, 9), .32, .3); p.lay(m, NAVY, .42); p.weave('carbon', .5, .5, m)
        line = (la - 88 + 22 * np.sin(leg * 3.1)) * .13; q = MX(MX((63 - 10 * leg - la) * .13, (la - 134 + 26 * leg) * .13), MX(.06 - leg, leg - .9 - .0009 * (la - 90)) * 46); m = p.raise_(np.where(onleg, q, 9), .3, .3); p.lay(m, SLATE, .6); p.weave('ripstop', .4, .7, m); p.stitch(np.where(onleg & (q < 0), q + .55, 9), leg * 46 + la * .1, 0, '#51617f')
        q = MX(AB(ang) - 24 - 40 * AB(up - .5), AB(up - .55) * 50 - 6.5); m = p.raise_(np.where(~onleg & ~onarm, q * .3, 9), .25, .3); p.lay(m, NAVY, .45)
        m = p.raise_(w, .34, .16); p.lay(m, SLATE, .5); p.stitch(np.where(w < 0, w + .4, 9), ang * .17, 0, '#51617f') # the waistband: one clean line round the middle
        for c in (.46, .52): p.groove(np.where(~onarm & ~onleg & (AB(ang) < 30), (up - c - .0006 * AB(ang)) * 50, 9), .22, .22)
        # light lines: outer leg, and round the thigh panel
        d = np.where(onleg & (leg > .1) & (leg < .95), (la - 88 + 22 * np.sin(leg * 3.1)) * .13, 9); p.seam(np.where(onleg, line, 9), .5, .12, .2); p.piping(d, .27, CYAN, 1, .12, .3)
        d = np.where(onleg, (leg - .86 - .0012 * AB(la)) * 46, 9); p.groove(d, .3, .3)
        d = np.where(~onleg & ~onarm & (up > .1) & (up < .8), (AB(ang) - 58) * .2, 9); p.seam(d, .2, .2); p.stitch(d, a['y'], .5, None)
        return p.vary(.1, 6).grime(.25)
    trim = lambda a: MX(MX(a['y'] - Ny - 5.0 + .12 * a['z'], a['arm'] - 1.87), np.where(a['lw'] > .5, a['leg'] - 1.5, -1))
    s = C.shell(B, B.suit, trim, .22, .5, .2, even=3)
    def softhip(m): O = dense(m); t = np.exp(-((m.P[:, 1] - R['QL'][1] + 3) / 10) ** 2)[:, None]; return bind(m, O + (C.laplace(m, O, 60) - O) * t) # a high kick stretches the seat instead of folding it
    def lean(m): a = B.at(m); O = dense(m); k = (ramp(.72, .5, a['up']) * ramp(.3, .45, a['up']) * ramp(.45, .2, a['aw']))[:, None]; O *= 1 - k; O[:, B.bone['B']] += k[:, 0]; return bind(m, O) # the waist moves with the bone the tails hang on: suit, plate and jacket alike, so that none comes through the other
    sw = s = lean(softhip(s)) # the whole suit: everything above is fitted on it
    fork = R['QL'][1] - 9.5 # where the legs part
    def own(m, side=None): # below the fork nothing may hang on the other leg, however near the two thighs are
        O = dense(m); k = ramp(fork + 1.5, fork - 1.0, m.P[:, 1]); [O.__setitem__((slice(None), B.bone[b + q]), O[:, B.bone[b + q]] * (1 - k * ((m.P[:, 0] if side is None else side) * sd > 0))) for b in ('hi', 'th', 'kn', 'sn', 'ft', 'to') for q, sd in (('R', 1), ('L', -1))]; return bind(m, O)
    def game(m, tris, side=None): return own(C.reduce(m, B, tris), side)
    # ---- jacket: short, open, wide collar, real folds
    front = lambda a: 3.1 + 5.2 * ramp(.98, .5, a['up']) + 2.2 * ramp(.62, .42, a['up'])
    hemline = lambda g: .47 + (.015 + .084 * C.sm((1 - np.cos(np.radians(g))) / 2)) * ramp(62, 84, AB(g)) # behind, the hem lies just under the line the tails hang from (cloth.js: 0.53 at the side to 0.575 at the back), so that they come out below it all round
    def jf(a): hem = (hemline(a['ang']) - a['up']) * 50; return MX(MX(np.where((a['z'] > 0) & (a['aw'] < .5), (front(a) - AB(a['x'])), -9), np.where(a['aw'] < .5, hem, -9)), MX(a['arm'] - 1.72, (a['y'] - Ny - 1.3 - .2 * -a['z'])))
    deep = lambda a: MX(MX(np.where((a['z'] > 0) & (a['aw'] < .5), front(a) - AB(a['x']), -9), np.where(a['aw'] < .5, (hemline(a['ang']) - a['up']) * 50, -9)), MX((a['arm'] - 1.72) * 27, a['y'] - Ny - 1.3 + .2 * a['z']))
    add('suit', lean(softhip(C.shell(B, B.suit, lambda a: MX(trim(a), -3.4 - deep(a)), lambda a: .22 - .55 * ramp(-.4, -2.2, deep(a)), .5, .2, even=3))), suit, tris=4900) # what lies well under the jacket is left out: nothing there can come through in a reach
    q = next(q for q in P0 if q.name == 'suit'); q.mesh = game(q.hi, q.tris); q.keep = True
    tn = C.shell(B, B.suit, lambda a: MX(AB(a['y'] - Ny - 2.4 + .12 * a['z']) - 2.8, np.where(a['aw'] > .3, 9, -9)), .42, .5, .2, even=12) # the roll neck, clear of the skin in every turn of the head
    def roll(T): p = Paint(T, '#1b2030', .7); y = T.P[:, 1] - Ny - 2.7 + .12 * T.P[:, 2]; p.weave('rib', .5, 1.6); p.seam(y - 1.7, .2, .25); return p.vary(.08, 5)
    add('neck', tn, roll, tris=420)
    j = C.cut(B.suit, jf, B); j = C.smoothedge(j, 10); a = B.at(j); j.P = C.laplace(j, j.P, 30, pin=C.isedge(j)); j.P += j.N * (1.15 + .5 * ramp(.3, 1.2, a['arm']) * (a['aw'] > .3))[:, None]
    hold = MX(ramp(.93, 1.0, a['up']) * (a['aw'] < .6), MX(C.isedge(j) * (a['aw'] < .5) * 1., MX(ramp(1.6, 1.7, a['arm']), ramp(.12, .0, AB(a['arm'] - .02)) * .55)))
    j = C.drape(B, j, hold, frames=26, shrink=-.06, stiff=7); j.P = C.laplace(j, j.P, 2); C.outside(j, s, .45); a = B.at(j); k = ramp(.045, .0, a['up'] - hemline(a['ang'])) * (a['aw'] < .4) * ramp(60, 85, AB(a['ang'])); j.P += nrm(j.P * [1, 0, 1]) * (.8 * k)[:, None] # the hem stands off over the tails that come out below it
    B.rebind(j, 6); cr = C.crotch(B, j); C.slim(B, j); C.sleevefolds(B, j); C.armhole(B, j, at=cr); lean(j); jh = C.rim(j, .7, .3, 1.2)
    u = q.mesh; d = deep(B.at(u)); k = ramp(.6, -1.0, d)[:, None]; k[(u.P[:, 1] < Ny - 22) & (d > -.5)] = 0; K_, W_ = B.skin(u.P, src=j); O = dense(u) * (1 - k); np.add.at(O, (np.arange(len(u.P))[:, None], K_), W_ * k); bind(u, O) # the edge of the suit that lies under the jacket moves with the jacket, or it comes through at the shoulder
    def jacket(T):
        a = T.a; p = Paint(T, TEAL, .56); arm, aa, up, ang = a['arm'], a['arma'], a['up'], a['ang']; on = a['aw'] > .5; p.weave('ripstop', .5, .8)
        yoke = MX(Ny - 9.5 + .16 * AB(a['x']) - a['y'], np.where(a['aw'] > .02, (arm - .2) * 29, -5)); m = p.raise_(yoke, .22, .25); p.lay(m, TEAL2, .5); p.stitch(yoke - .35, a['x'] + a['z'], 0, None)
        el = np.where(on, MX(AB(arm - 1.02) * 28 - 7, AB(AB(aa) - 130) * .16 - 7), 9); m = p.raise_(el, .3, .3); p.lay(m, '#12313c', .75); p.weave('rib', .6, 1.8, m)
        e = np.where(on, 9, AB(AB(a['x']) - front(a)) * 1.); e = np.where(a['z'] > 0, e, 9); p.lay(ramp(1.3, 1.1, e), '#0f2a35', .45); p.stitch(e - 1.55, a['y'], 0, '#8fd0d6')
        c = np.where(on & (arm > 1.55), 1., 0); p.lay(c, '#0f2a35', .8); p.weave('rib', .5, 2.4, c); p.piping(np.where(on, (arm - 1.545) * 27, 9), .22, CYAN, 1, .1, .3)
        for q in (.42,): p.seam(np.where(on, (arm - q) * 29, 9), .2, .25); p.stitch(np.where(on, (arm - q) * 29, 9), aa * .1, .45)
        h = np.where(~on, (up - hemline(ang) - .036) * 50, 9); p.lay(ramp(.9, .7, AB(h + .6)) * 0 + (h < .4) * (~on), '#0f2a35', .5); p.stitch(np.where(~on, h - .8, 9), ang * .16, 0, '#8fd0d6')
        band = np.where(on & (a['side'] < 0), (AB(arm - .56) - .075) * 29, 9); p.lay(ramp(.1, -.1, band), WHITE, .5); p.lay(ramp(.1, -.1, np.where(on & (a['side'] < 0), (AB(arm - .67) - .016) * 29, 9)), '#ff6a52', .5)
        def bell(d, k): d.ellipse([20 * k, 20 * k, 236 * k, 236 * k], outline=255, width=9 * k); d.pieslice([64 * k, 58 * k, 192 * k, 186 * k], 180, 360, fill=255); d.rectangle([64 * k, 121 * k, 192 * k, 150 * k], fill=255); d.rectangle([52 * k, 150 * k, 204 * k, 166 * k], fill=255); d.ellipse([112 * k, 172 * k, 144 * k, 204 * k], fill=255); d.rectangle([124 * k, 40 * k, 132 * k, 60 * k], fill=255); [d.line([(x * k, 104 * k), (x * k, 140 * k)], fill=0, width=6 * k) for x in (96, 128, 160)]
        p.print_(drawn(256, 256, bell), [0, Ny - 11.3, -9], [-1, 0, 0], [0, 1, 0], 12.4, '#d9f4f2', 9, .5, h=.05); p.print_(words('SUZU // DRONE UNIT', 90), [0, Ny - 19.3, -9], [-1, 0, 0], [0, 1, 0], 16, '#d9f4f2', 9, .5)
        for sd in (1, -1):
            X, Y = (a['x'] * sd - 8.6), a['y'] - (Ny - 15.4); bx = MX(AB(X) - 2.5, AB(Y + .08 * X) - 2.4); bx = np.where((a['z'] > 0) & ~on, bx, 9); m = p.raise_(bx, .28, .2); p.lay(m, TEAL2, .52); p.stitch(np.where(bx < 1, bx + .35, 9), X + Y, 0, '#8fd0d6'); p.groove(np.where(bx < 0, Y - .9, 9), .16, .25); p.lay((MX(AB(X) - .5, AB(Y - .4) - .75) < 0) & (bx < 0), '#ff6a52', .5, h=.1)
        w = words('07', 160); p.print_(w, R['SL'] + (R['EL'] - R['SL']) * .5 + np.array([6, 0, 0]), nrm(np.array([0, 0, -1.])), nrm(R['SL'] - R['EL']), 6.5, WHITE, 6, .5)
        k = np.exp(-((arm - .06) / .26) ** 2) * ramp(60, 130, AB((aa + 90 + 180) % 360 - 180) * -1 + 180) * (aw_ := ramp(.02, .3, a['aw'])); p.ao *= 1 - .55 * k; p.rough = np.clip(p.rough + .2 * k, 0, 1) # the armpit stays in the shade when the arm goes up
        g = C.gusset(B, T.P, cr); m = p.raise_(g, -.1, .2); p.lay(m, '#102c36', .8); p.weave('rib', .6, 1.4, m); p.stitch(np.where(g > 0, g - .45, 9), a['y'], 0, '#5fa7b0'); C.foldpaint(p, j); C.underarm(p, B, cr, .9)
        return p.vary(.08, 9).wear('#6fb3b8', .08).grime(.05)
    add('jacket', jh, jacket, tris=5300, two=True)
    # collar: stands away from the neck
    th = np.radians(np.linspace(38, 322, 40)); prof = [(0., 0.), (.5, 2.2), (1.35, 4.6), (2.1, 6.4), (2.5, 6.8), (2.2, 6.6), (1.2, 4.4), (.2, 1.8), (-.4, -.2)]; rings = []
    for q in th: d = np.array([np.sin(q), 0, np.cos(q)]); rad = np.array([7.6, 0, 7.0]); lo = np.array([0, Ny - .6 + 1.6 * -np.cos(q), -1.6]); tall = .72 + .28 * ramp(-1, .3, -np.cos(q)); rings.append([lo + d * (rad + o) + [0, y * tall, 0] for o, y in prof])
    m = C.loft(rings, closed=False, caps=False); k = C.mod(m, None, ('SUBSURF', dict(levels=1, render_levels=1))); B.rebind(k, 3); O = k.K[:, 0] * 0; k.K[:] = 0; k.K[:, 0] = B.bone['C']; k.K[:, 1] = B.bone['N']; u = np.clip((k.P[:, 1] - Ny) / 14, 0, .35); k.W = np.stack([1 - u, u, 0 * u, 0 * u], 1)
    def collar(T): p = Paint(T, TEAL2, .52); p.weave('ripstop', .5, .8); y = T.P[:, 1] - Ny; p.piping(y - 5.3 + 1.2 * ramp(0, 8, T.P[:, 2]), .18, CYAN, .9, .08, .3); p.stitch(y - 1.6, T.P[:, 0] + T.P[:, 2], 0, '#8fd0d6'); return p.vary(.1, 6)
    add('collar', k, collar, tris=600, two=True)
    # ---- harness under the jacket and the belt that carries the tails
    def leather(T): p = Paint(T, LEATHER, .52); p.grain(.5, .6); return p.vary(.08, 5).wear('#3a3a44', .2).grime(.12)
    a = B.at(sw); g = np.radians(np.arange(72) * 5.); by0 = lambda q: B.R['P'][1] + (.37 + .025 * np.cos(q)) * (Ny - B.R['P'][1]); rr = np.zeros((2, 72)) # a belt is a band of one width: measured on the waist, evened, then lofted
    for i, dy in enumerate((-1.9, 1.9)):
        for n, q in enumerate(g): k = (AB(a['y'] - by0(q) - dy) < 1.1) & (a['aw'] < .3) & (AB((np.radians(a['ang']) - q + np.pi) % (2 * np.pi) - np.pi) < .12); rr[i, n] = np.hypot(a['x'][k], a['z'][k]).max()
        for _ in range(6): rr[i] = MX(rr[i], 0) * .5 + (np.roll(rr[i], 1) + np.roll(rr[i], -1)) * .25
    prof = [(.1, -2.0), (.75, -2.1), (1.1, -1.75), (1.15, 0), (1.1, 1.75), (.75, 2.1), (.1, 2.0)]; b = C.loft([np.stack([np.sin(g) * (rr[0] + (rr[1] - rr[0]) * (y / 3.8 + .5) + .35 + o), by0(g) + y, np.cos(g) * (rr[0] + (rr[1] - rr[0]) * (y / 3.8 + .5) + .35 + o)], 1) for o, y in prof], caps=False); b.K, b.W = B.skin(b.P, src=sw)
    def belt(T): p = leather(T); y = (T.a['up'] - .37 - .025 * np.cos(np.radians(T.a['ang']))) * 50; p.stitch(AB(y) - 1.4, T.a['ang'] * .18, 0, '#7a8496'); return p
    add('belt', b, belt, 'leather', tris=700, hi=fine(b, 1))
    ceramic = lambda col=WHITE: (lambda T: Paint(T, col, .28).vary(.03, 8).grain(.8, .2).wear('#8a93a0', .16, .4, .2).scratch(.25).grime(.12))
    metal = lambda col=STEEL: (lambda T: Paint(T, col, .32, 1.).vary(.1, 3).wear('#e8ecf2', .7, .2).scratch(.6).grime(.2))
    bz = b.P[AB(b.P[:, 0]) < 1.5][:, 2].max(); by = b.P[(AB(b.P[:, 0]) < 1.5) & (b.P[:, 2] > 0)][:, 1].mean()
    bk = C.join(C.box([6.0, 5.0, 1.0], [0, by, bz + .2], bev=.35, seg=2), C.box([.8, 2.0, .6], [1.0, by, bz + .82], bev=.15, seg=1)); B.rigid(bk, 'B')
    def clasp(T): p = Paint(T, '#aeb7c2', .34, 1.); bar = (AB(T.P[:, 0] - 1.0) < .45) & (AB(T.P[:, 1] - by) < 1.05) & (T.P[:, 2] > bz + .75); m = ramp(.12, -.12, MX(AB(T.P[:, 0]) - 2.0, AB(T.P[:, 1] - by) - 1.5)) * (T.P[:, 2] > bz + .4) * ~bar; p.lay(m, '#252b38', .45, h=-.25); p.lay(bar, CYAN, .3, 0, glow=.8); return p.scratch(.3)
    add('buckle', bk, clasp, 'metal', keep=True, density=3, hi=fine(bk))
    # pouches on the hip
    a = B.at(s); lay = []
    for ang, w, hh, d in ((-50, 5.2, 6.0, 2.2), (54, 4.4, 5.4, 2.2)):
        i = np.argmin(AB(a['ang'] - ang) * .3 + AB(a['up'] - .27) * 60 + 99 * (a['aw'] > .3)); n = nrm(s.N[i] * [1, 0, 1]); x = nrm(np.cross([0, 1, 0], n)); at = s.P[i] + n * (d / 2 + .4); lay += [C.box([w, hh, d], at, [x, [0, 1, 0], n], .7, 3), C.box([w + .5, hh * .42, d + .6], at + np.array([0, hh * .33, 0]), [x, [0, 1, 0], n], .5, 3), C.box([1.5, 1.3, .5], at + n * (d / 2 + .3) + np.array([0, hh * .08, 0]), [x, [0, 1, 0], n], .2)]
    pz = B.rebind(C.join(*lay)); hz = fine(pz); pz.K[:] = 0; pz.K[:, 0] = B.bone['P']; pz.K[:, 1] = B.bone['B']; pz.W = np.tile([.7, .3, 0, 0], (len(pz.P), 1))
    def pouch(T): p = Paint(T, '#1d2735', .7); p.weave('twill', .5, 1.2); return p.vary(.12, 5).wear('#55657a', .3).grime(.2)
    add('pouches', pz, pouch, tris=480, hi=hz)
    # ---- breast plate, hip plates, thigh strap with the drone's hand control
    bp = C.shell(B, B.suit, lambda a: MX(MX(AB(a['x']) - 3.0 - 1.7 * ramp(.62, .9, a['up']), AB(a['up'] - .765) * 50 - 6.3 + .5 * AB(a['x'])), np.where((a['z'] < 0) | (a['aw'] > .4), 9, -9)), 1.0, 1.0, .4, even=50, edge=16)
    bp.K, bp.W = B.skin(bp.P, src=sw)
    def breast(T): p = ceramic()(T); d = (T.a['up'] - .80) * 50 - .35 * AB(T.a['x']); p.groove(d, .2, .3); c = np.hypot(T.P[:, 0], (T.a['up'] - .755) * 50); p.lay(ramp(1.35, 1.2, c), '#0d1016', .3, h=-.2); p.piping(c - .85, .2, CYAN, 1, .1, .2); p.lay(ramp(.35, .25, c), CYAN, .2, glow=1); return p
    add('breast', bp, breast, 'metal', tris=480, density=1.5)
    hp = C.shell(B, B.suit, lambda a: MX(MX((AB(a['lega'] - 84) - 36 + 90 * MX(a['leg'] - .2, 0)) * .13, (a['leg'] - .375) * 46), np.where(a['aw'] > .05, 9, (a['up'] - .235) * 50)), 1.75, 1.2, .45, even=60, edge=16); hp = hp.take(hp.P[hp.T][:, :, 0].mean(1) > 0); stiff(B, hp, .25, sw, 10)
    def hip(T): p = ceramic()(T); a = T.a; p.groove((a['leg'] - .2) * 46 + .05 * AB(a['lega'] - 84), .22, .3); p.piping(np.where(AB(a['lega'] - 84) < 16, (a['leg'] - .085) * 46, 9), .25, CYAN, 1, .06, .25); return p
    add('hip', hp, hip, 'metal', tris=520, mirror=True, density=1.3)
    ax_ = nrm(R['QR'] - R['KR']); ts = C.join(*[hoop(B, sw, R['QR'] + (R['KR'] - R['QR']) * u, ax_ + np.array([.05, 0, 0]), w, .3, .7, sel=(a['lw'] > .5) & (a['x'] < 0)) for a in [B.at(sw)] for u, w in ((.505, 1.25), (.625, .9))])
    add('strap', game(ts, 640, -1), leather, 'leather', keep=True, hi=fine(ts, 1))
    a = B.at(s); i = np.argmin(AB(a['lega'] - 82) + AB(a['leg'] - .565) * 200 + 999 * (a['x'] > 0)); n = nrm(s.N[i] * [1, .1, 1]); up_ = nrm(R['QR'] - R['KR']); up_ = nrm(up_ - n * (up_ @ n)); x = np.cross(up_, n); at = s.P[i] + n * 1.6; ax = [x, up_, n]
    ctl = C.join(C.box([5.0, 8.6, 2.0], at, ax, .7, 3), C.box([4.0, 5.2, .5], at + n * 1.25 + up_ * 1.2, ax, .2), C.box([1.3, 1.3, .9], at + n * 1.3 - up_ * 3.0 + x * 1.1, ax, .4, 3), C.box([1.3, 1.3, .9], at + n * 1.3 - up_ * 3.0 - x * 1.1, ax, .4, 3), C.box([.7, 1.6, .7], at + up_ * 4.6 + x * 1.6, ax, .3)); B.rigid(ctl, 'thR')
    def control(T, at=at, x=x, up_=up_, n=n): p = Paint(T, '#20242e', .45); q = (T.P - at); u, v, w = q @ x, q @ up_ - 1.2, q @ n; scr = (AB(u) < 1.75) & (AB(v) < 2.35) & (w > 1.3); p.lay(scr, '#0a2530', .1); g = scr & (np.minimum(AB((u * 1.6) % 1 - .5), AB((v * 1.6) % 1 - .5)) < .05); p.lay(g, '#1c8893', glow=.35); r = np.hypot(u, v); p.lay(scr & (AB(r - 1.1) < .09), CYAN, glow=1); p.lay(scr & (np.hypot(u - .5, v - .6) < .2), '#ff5a7a', glow=1); return p.wear('#8b95a5', .6)
    add('control', ctl, control, 'metal', tris=420, density=2, hi=fine(ctl))
    # ---- ceramic guards
    pad = C.shell(B, B.suit, lambda a: MX(MX((AB(a['arm'] - .03) - .22) * 29, (AB(a['arma'] - 88) - 56 + 50 * AB(a['arm'])) * .13), np.where(a['aw'] < .35, 9, -9)), lambda a: 1.8 + .9 * np.clip(1 - ((a['arm'] - .03) / .23) ** 2, 0, 1) * np.clip(1 - ((a['arma'] - 88) / 60) ** 2, 0, 1), 2.0, .5, even=60, edge=14); pad = pad.take(pad.P[pad.T][:, :, 0].mean(1) > 0); C.outside(pad, j, .3); stiff(B, pad, .12, j, 12)
    def guard(T): p = ceramic()(T); a = T.a; d = (a['arm'] - .06) * 29; p.groove(d - 2.2, .22, .3); p.groove(d + 2.4, .22, .3); p.piping(np.where(AB(a['arma'] - 88) < 40, d, 9), .3, CYAN, 1, .05, .25); return p
    add('shoulder', pad, guard, 'metal', tris=560, density=1.4)
    fa = C.shell(B, B.suit, lambda a: MX((AB(a['arm'] - 1.545) - .205) * 27, (AB(AB(a['arma'] - 70) - 0) - 78 + 70 * AB(a['arm'] - 1.53)) * .08) + np.where(a['aw'] < .5, 9, 0), 1.9, 1.1, .4, even=30, edge=12); fa = fa.take(fa.P[fa.T][:, :, 0].mean(1) > 0); C.outside(fa, j, .6); stiff(B, fa, .9, sw, 6)
    def bracer(T): p = ceramic()(T); a = T.a; p.groove((a['arma'] - 70) * .08, .2, .25); p.groove(np.where(AB(a['arma'] - 70) < 45, (a['arm'] - 1.42) * 27, 9), .22, .3); p.piping(np.where(AB(a['arma'] - 100) < 9, (a['arm'] - 1.55) * 5, 9), .4, CYAN, 1, .05, .25); return p
    add('bracer', fa, bracer, 'metal', tris=620, mirror=True, density=1.3)
    # ---- boots
    l = C.last(B, .55, shaft=1.12); ank = R['AL'][1]; a = B.at(l); x, y, z = l.P.T; cx = R['AL'][0]; n = l.N; g = lambda v, c, w: np.exp(-((v - c) / w) ** 2)
    back_ = np.clip(-n[:, 2], 0, 1); side_ = AB(n[:, 0]); l.P -= n * (g(y, ank + 6.5, 4.2) * (1.0 * back_ + .75 * side_ + .25))[:, None]                                       # taken in at the ankle, most of all over the heel cord
    l.P += n * (.55 * g(y, ank - 3.2, 3.0) * back_ * (z < 2))[:, None]; l.P[:, 1] += 1.0 * g(x - cx, 0, 2.6) * g(z, 7.0, 4.5) * (n[:, 1] > .1); l.P += n * (.35 * ramp(10.5, 13, z) * (y > 2.2))[:, None]; l.P = C.laplace(l, l.P, 12)   # heel, the ridge of the instep, a roomy toe
    bt = C.shell(B, l, lambda a: (1.18 - .05 * np.cos(np.radians(a['lega'])) - a['leg']) * 48, .1, .9, .4, even=4)
    def boot(T):
        a = T.a; x, y, z = T.P.T; p = Paint(T, LEATHER, .52); p.grain(.5, .5); sh = y > ank + 3.5; la = AB(a['lega'])
        c = p.raise_((a['leg'] - 1.265 + .05 * np.cos(np.radians(a['lega']))) * 48, .35, .2); p.lay(c, '#252a38', .6); p.weave('rib', .7, 1.6, c)                                         # padded top
        p.groove(np.where(sh, AB(la - 64) * .1, 9), .2, .3); p.stitch(np.where(sh, (la - 64) * .1, 9), y, .5, '#4a5365')
        v = MX(AB(x - cx) - 2.1 - .12 * MX(12 - z, 0), MX(ank * .2 - y, z - 10.6)); m = p.raise_(np.where((z > 1) & (a['leg'] > 1.7), v, 9), .3, .2); p.lay(m, '#252a38', .6); [p.groove(np.where(m > .9, y - .35 * z - c, 9), .2, .3) for c in (3.2, 5.6, 8.0, 10.4)] # tongue
        p.piping(np.where(AB(a['lega'] - 100) < 12, AB(a['leg'] - 1.42) * 48 - 7, 9), .25, CYAN, 1, .06, .3); return p.vary(.06, 6).wear('#3d3e4a', .18).grime(.2)
    add('boot', bt, boot, 'leather', tris=1250, mirror=True)
    mid = l.P[(AB(l.P[:, 1] - ank - 6.6) < 1)].mean(0); st = []; bx = []
    for O_, up_, w in ((np.array([cx, ank + 6.6, mid[2]]), [0, 1, -.1], .95), (np.array([cx, 7.8, 0.]), [0, 1, -.46], 1.0)):
        st.append(hoop(B, l, O_, up_, w, .12, .4, n=36, ev=1)); m = st[-1]; up_ = nrm(np.array(up_, float)); q = m.P - O_; i = np.argmin(AB(q @ up_) + AB(np.arctan2(q[:, 2] - (q @ up_) * up_[2], q[:, 0]) - .35) * 9); n = q[i] - up_ * (q[i] @ up_); n = nrm(m.N[i] - up_ * (m.N[i] @ up_)); bx.append(C.box([1.9, 2.6, .7], m.P[i] - up_ * (q[i] @ up_) + n * .25, [np.cross(up_, n), up_, n], .28, 2))
    st = C.join(*st)
    bk2 = C.join(*bx); bk2.K, bk2.W = B.skin(bk2.P, src=l); add('bootstraps', st, leather, 'leather', tris=430, mirror=True, hi=fine(st, 1)); add('bootclips', bk2, metal('#7d8794'), 'metal', tris=110, mirror=True, hi=fine(bk2))
    o = l.P[(l.P[:, 1] < 3.4)]; ring = []
    from scipy.spatial import ConvexHull
    hu = o[ConvexHull(o[:, [0, 2]]).vertices][:, [0, 2]]; t = np.linspace(0, 1, 57)[:-1]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[hu, hu[:1]], axis=0), axis=1))]; out = np.stack([np.interp(t * per[-1], per, np.r_[hu[:, i], hu[:1, i]]) for i in (0, 1)], 1); c0 = out.mean(0)
    for _ in range(3): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    on_ = nrm(np.stack([np.roll(out, -1, 0)[:, 1] - np.roll(out, 1, 0)[:, 1], -(np.roll(out, -1, 0)[:, 0] - np.roll(out, 1, 0)[:, 0])], 1)); on_ *= np.sign((on_ * (out - c0)).sum(1).mean())
    lift = lambda z: .9 * ramp(7, 14, z) ** 1.5; tall = lambda z: 1.28 - .38 * ramp(-2, 9, z); cup = lambda z: 1.1 * ramp(0, -5, z); arch = lambda z: .55 * g(z, 2.2, 1.7)      # a wedge: high at the heel, thin at the toe, open under the arch, the heel held in a cup
    lip = lambda a: -.25 + 2.75 * tall(a['z']) + cup(a['z']) + lift(a['z']) + .25 - a['y'] # the caps end on the lip of the sole
    tc = C.shell(B, l, lambda a: MX(10.9 - a['z'] - .05 * (a['x'] - cx) ** 2, lip(a)), .34, .5, .22, even=6, edge=10); hc = C.shell(B, l, lambda a: MX(MX(a['z'] + 1.2 + .28 * (a['y'] - 4), a['y'] - 9.6), lip(a)), .34, .5, .22, even=6, edge=10)
    def rubber(T): p = Paint(T, '#2b303d', .55); p.grain(.5, .5); y, z = T.P[:, 1], T.P[:, 2]; p.groove(np.where(z > 5, z - 12.4 - .05 * (T.P[:, 0] - cx) ** 2, 9), .2, .3); p.groove(np.where(z < 2, y - 6.2, 9), .2, .3); return p.vary(.06, 4).wear('#4b5160', .3).grime(.25)
    caps = C.join(onL(tc), onL(hc)); add('bootcaps', caps, rubber, 'leather', tris=400, mirror=True)
    SOLE = [(-1.6, 0, 0), (-.1, 0, 0), (.3, .12, 0), (.42, .6, 0), (.3, .75, 0), (0, .82, 0), (0, .98, 0), (.45, 1.08, .1), (.68, 1.4, .25), (.6, 1.9, .55), (.25, 2.25, .8), (.3, 2.5, 1), (.22, 2.75, 1), (-.7, 2.8, 1)]
    for g_, y, cu in SOLE: z = out[:, 1]; q = out + on_ * (g_ + .18 * ramp(0, -5, z) * (.1 < y < 2))[:, None]; ring.append(np.stack([q[:, 0], -.25 + y * tall(z) + cu * cup(z) + lift(z) + arch(z) * (y < .5), q[:, 1]], 1))
    so = C.loft(ring); so.K, so.W = B.skin(so.P)
    def sole(T):
        z = T.P[:, 2]; y = (T.P[:, 1] + .25 - lift(z)) / tall(z); p = Paint(T, '#eceff1', .5); top = 0 * ramp(2.05, 2.25, (T.P[:, 1] + .25 - lift(z) - cup(z)) / tall(z)); dark = ramp(1.0, .9, y); an = np.arctan2(T.P[:, 0] - c0[0], z - c0[1]) * 9
        p.lay(top, '#b4bcc6', .6); p.lay(dark, '#1a1d26', .82); p.groove(np.where(y < .8, AB((an / 1.5) % 1 - .5) * 1.5, 9), .26, .5); cut = np.where((y > 1.02) & (y - cup(z) * .6 < 2.1) & (z < 4), AB(((z + .9 * T.P[:, 1]) / 1.7) % 1 - .5) * 1.7, 9); p.groove(cut, .2, .35); p.groove((T.P[:, 1] + .25 - lift(z) - .85 * cup(z)) / tall(z) - 2.28, .16, .25); return p.vary(.04, 5).grime(.15)
    add('sole', so, sole, 'leather', tris=960, mirror=True, hi=fine(so, 1))
    sg = C.shell(B, l, lambda a: MX(MX((AB(a['lega'] - 4) - 58 + 26 * AB(a['leg'] - 1.35)) * .1, (AB(a['leg'] - 1.42) - .27) * 48), -9), .75, 1.1, .4, even=20, edge=12)
    def shin(T): p = ceramic()(T); a = T.a; p.groove((a['leg'] - 1.32) * 48 - .05 * AB(a['lega']), .24, .35); p.groove((a['leg'] - 1.56) * 48 + .05 * AB(a['lega']), .24, .35); m = ramp(.3, 0, (AB(a['lega'] - 4) - 9) * .1) * (AB(a['leg'] - 1.44) < .115); p.lay(m, TEAL2, .35); p.piping(np.where(AB(a['leg'] - 1.44) < .09, (a['lega'] - 4) * .1, 9), .22, CYAN, 1, .05, .25); return p
    add('shin', sg, shin, 'metal', tris=560, mirror=True, density=1.2)
    kb = onL(C.shell(B, B.suit, lambda a: MX((AB(a['leg'] - .97) - .165 + .0011 * AB(a['lega'])) * 48, (AB(a['lega']) - 68) * .11), .7, .7, .25, even=20, edge=12)); B.rebind(kb) # a soft pad that bends with the leg
    def pad2(T): p = Paint(T, '#1d2330', .72); a = T.a; e = AB(AB(a['leg'] - .97) - .055) * 48; p.weave('twill', .5, .9); [p.groove((a['leg'] - c) * 48, .26, .4) for c in (.85, .885, 1.055, 1.09)]; return p.vary(.08, 4)
    add('kneepad', kb, pad2, 'leather', tris=460, mirror=True)
    ak = B.at(B.suit); kc = B.suit.P[(ak['x'] > 0) & (AB(ak['leg'] - .965) < .02) & (AB(ak['lega']) < 7)].mean(0) # its middle; measured in plain space, since the limb's own measure jumps where thigh turns to shin
    cap = lambda a: np.where(a['z'] < kc[2] - 6.5, 3, np.hypot((a['y'] - kc[1]) / 4.7, (AB(a['x']) - kc[0]) / 4.5)); q = B.suit.P[(cap(ak) < 1.1) & (ak['x'] > 0)] - kc; f = lambda x, y: np.stack([1 + 0 * x, x, y, x * x, y * y, x * y], -1); co = np.linalg.lstsq(f(q[:, 0], q[:, 1]), q[:, 2], rcond=None)[0] # the knee as one even curve, so that the cap is a clean dome
    prof = np.array([(.96, .3), (1.0, 1.15), (.95, 1.55), (.78, 1.95), (.5, 2.25), (.22, 2.38), (.001, 2.4)])
    def dome(n, k):
        t = np.arange(0, 6 + 1e-6, 1 / k); g = np.arange(n) / n * 2 * np.pi; pr = np.stack([np.interp(t, np.arange(7), prof[:, i]) for i in (0, 1)], 1); rings = []
        for _ in range(3 * (k > 1)): pr[1:-1] = pr[1:-1] * .5 + (pr[2:] + pr[:-2]) * .25
        for r, h in pr: x, y = 4.5 * r * np.cos(g), 4.7 * r * np.sin(g); nn = nrm(np.stack([-(co[1] + 2 * co[3] * x + co[5] * y), -(co[2] + 2 * co[4] * y + co[5] * x), 1 + 0 * x], 1)); rings.append(kc + np.stack([x, y, f(x, y) @ co], 1) + nn * h)
        m = C.loft(rings, caps=False); T = m.T; p = m.P; out = (np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]])[:, 2]).sum() > 0; m.T = T if out else T[:, ::-1]; return m
    kn, kh = dome(18, 1), dome(54, 4) # it only follows the knee
    r = cap(B.at(kn)); K, W = B.skin(kn.P); O = np.zeros((len(kn.P), 29)); np.add.at(O, (np.arange(len(kn.P))[:, None], K), W); f = .3 + .6 * ramp(.35, 1.05, r); O *= f[:, None]; O[:, B.bone['knL']] += 1 - f; kn.K = np.argsort(-O, 1)[:, :4]; kn.W = np.take_along_axis(O, kn.K, 1); kn.W /= kn.W.sum(1, keepdims=True)
    def knee(T): return ceramic()(T)
    add('knee', kn, knee, 'metal', keep=True, mirror=True, density=1.2, hi=kh)
    # ---- gloves
    hd = C.Hand(B); bare = hd.bare(1.80); g = bare.copy(); g.P = g.P + g.N * .16; g = C.rim(g, .3, .15, .4)
    def glove(T): p = Paint(T, '#191c26', .6); p.grain(.4, .8); a = T.a; p.weave('knit', .4, 1.2, (a['arm'] < 2.1) * 1.); p.piping((a['arm'] - 1.945) * 27, .3, CYAN, .9, .06, .3); return p.vary(.1, 3).wear('#3b414f', .35)
    H.append(Piece('glove', g, glove, 'leather', tris=1420, density=1.3))
    return dict(pieces=P0, hands=H, sheets=[Sheet('skirt', 70, 74, tail, .5), Sheet('skirtIn', 20, 20, lining)])
def tail(T):
    a = (T.P[:, 0]); y = T.P[:, 1]; p = Paint(T, TEAL, .56); p.weave('ripstop', .5, .8); T.P = T.P + [300, 0, 0]; e = MN(MN(AB(T.u), AB(1 - T.u)) * 70, (1 - T.v) * 74); p.lay(ramp(3.4, 3.2, (1 - T.v) * 74), '#0f2a35', .45); p.piping((1 - T.v) * 74 - 3.7, .3, CYAN, 1, .1, .3); p.stitch(e - .8, a + y, 0, '#8fd0d6')
    for c in (.25, .5, .75): p.seam((T.u - c) * 70, .22, .22); p.stitch((T.u - c) * 70, y, .5)
    return p.vary(.13, 8).grime(.0)
def lining(T): p = Paint(T, '#0f2733', .5); p.weave('twill', .6, 1); return p.vary(.1, 6)
