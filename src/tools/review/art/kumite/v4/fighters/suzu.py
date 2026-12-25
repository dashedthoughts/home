# SUZU, drone engineer. A close midnight suit with light lines, a short teal shell jacket whose tails are simulated in the game, white ceramic guards.
import numpy as np
import cloth4 as C
from cloth4 import ramp, nrm
from paint4 import Paint, noise, words, drawn, hexc
from build import Piece, Sheet
MX, MN, AB = np.maximum, np.minimum, np.abs
INK, NAVY, TEAL, TEAL2, WHITE, CYAN, STEEL, LEATHER = '#171b27', '#232c42', '#1f6f7e', '#174f60', '#e6e9ec', '#46e6f2', '#8f9aa8', '#14151b'

def make(B):
    R = B.R; Ny = R['N'][1]; P0 = []; H = []; add = lambda *a, **k: P0.append(Piece(*a, **k))
    # ---- the suit
    def suit(T):
        a = T.a; p = Paint(T, INK, .62); leg, la, arm, aa, up, ang = a['leg'], a['lega'], a['arm'], a['arma'], a['up'], a['ang']; onleg = a['lw'] > .5; onarm = a['aw'] > .5
        side = MX(AB(AB(ang) - 90) - 26, up - .84) # ribbed flank
        rib = ((AB(ang) > 62) & (AB(ang) < 122) & (up < .8) & (up > .16) & ~onarm & ~onleg) | (onleg & (leg < 1.25) & (AB(la) > 128)) | (onarm & (AB(aa) > 120) & (arm > .75) & (arm < 1.3))
        p.lay(rib, '#0f121b', .8); p.weave('rib', .55, 2.2, rib * 1.); p.weave('hex', .75, 1.2, 1. * ~rib); w2 = (onleg & (AB(la) < 128) & (leg > 1.02)) | (~onleg & ~onarm & (up > .16) & (AB(ang) < 62)); p.lay(w2, '#1d2333', .5)
        # raised panels on the thighs, belly and chest
        q = MX(AB(la - 18) - 42 + 10 * leg, AB(leg - .47) * 46 - 15); m = p.raise_(np.where(onleg, q * .35, 9), .32, .3); p.lay(m, NAVY, .42); p.weave('carbon', .8, .8, m)
        q = MX(AB(ang) - 24 - 40 * AB(up - .5), AB(up - .42) * 50 - 9); m = p.raise_(np.where(~onleg & ~onarm, q * .3, 9), .25, .3); p.lay(m, NAVY, .45)
        for c in (.28, .36, .44, .52): p.groove(np.where(~onarm & ~onleg & (AB(ang) < 30), (up - c - .0006 * AB(ang)) * 50, 9), .22, .22)
        # light lines: outer leg, and round the thigh panel
        d = np.where(onleg & (leg > .1) & (leg < .98), (la - 88 + 22 * np.sin(leg * 3.1)) * .13, 9); p.seam(np.where(onleg, (la - 88 + 22 * np.sin(leg * 3.1)) * .13, 9), .5, .12, .2); p.piping(d, .2, CYAN, 1, .12, .3)
        d = np.where(onleg, (leg - .86 - .0012 * AB(la)) * 46, 9); p.groove(d, .3, .3)
        d = np.where(~onleg & ~onarm & (up > .1) & (up < .8), (AB(ang) - 58) * .2, 9); p.seam(d, .2, .2); p.stitch(d, a['y'], .5, None)
        return p.vary(.1, 6).grime(.25)
    s = C.shell(B, B.suit, lambda a: MX(MX(a['y'] - Ny - 5.2 + .12 * a['z'], a['arm'] - 1.9), np.where(a['lw'] > .5, a['leg'] - 1.5, -1)), .22, .5, .2, even=3); add('suit', s, suit, tris=6200)
    # ---- jacket: short, open, wide collar, real folds
    front = lambda a: 3.1 + 5.2 * ramp(.98, .5, a['up']) + 2.2 * ramp(.62, .42, a['up'])
    def jf(a): hem = (.47 + .05 * ramp(150, 180, AB(a['ang'])) - a['up']) * 50; return MX(MX(np.where((a['z'] > 0) & (a['aw'] < .5), (front(a) - AB(a['x'])), -9), np.where(a['aw'] < .5, hem, -9)), MX(a['arm'] - 1.72, (a['y'] - Ny - .2 - .2 * -a['z'])))
    j = C.cut(B.suit, jf, B); j = C.smoothedge(j, 10); a = B.at(j); j.P = C.laplace(j, j.P, 30, pin=C.isedge(j)); j.P += j.N * (1.15 + .5 * ramp(.3, 1.2, a['arm']) * (a['aw'] > .3))[:, None]
    hold = MX(ramp(.93, 1.0, a['up']) * (a['aw'] < .6), MX(C.isedge(j) * (a['aw'] < .5) * 1., MX(ramp(1.6, 1.7, a['arm']), ramp(.12, .0, AB(a['arm'] - .02)) * .55)))
    j = C.drape(B, j, hold, frames=26, shrink=-.09, stiff=6); j.P = C.laplace(j, j.P, 2); C.outside(j, s, .45); B.rebind(j, 4); jh = C.rim(j, .7, .3, 1.2)
    def jacket(T):
        a = T.a; p = Paint(T, TEAL, .56); arm, aa, up, ang = a['arm'], a['arma'], a['up'], a['ang']; on = a['aw'] > .5; p.weave('ripstop', .5, .8)
        yoke = MX(Ny - 9.5 + .16 * AB(a['x']) - a['y'], np.where(a['aw'] > .02, (arm - .2) * 29, -5)); m = p.raise_(yoke, .22, .25); p.lay(m, TEAL2, .5); p.stitch(yoke - .35, a['x'] + a['z'], 0, None)
        el = np.where(on, MX(AB(arm - 1.02) * 28 - 7, AB(AB(aa) - 130) * .16 - 7), 9); m = p.raise_(el, .3, .3); p.lay(m, '#12313c', .75); p.weave('rib', .6, 1.8, m)
        e = np.where(on, 9, AB(AB(a['x']) - front(a)) * 1.); e = np.where(a['z'] > 0, e, 9); p.lay(ramp(1.3, 1.1, e), '#0f2a35', .45); p.stitch(e - 1.55, a['y'], 0, '#8fd0d6')
        c = np.where(on & (arm > 1.55), 1., 0); p.lay(c, '#0f2a35', .8); p.weave('rib', .5, 2.4, c); p.piping(np.where(on, (arm - 1.545) * 27, 9), .22, CYAN, 1, .1, .3)
        for q in (.42,): p.seam(np.where(on, (arm - q) * 29, 9), .2, .25); p.stitch(np.where(on, (arm - q) * 29, 9), aa * .1, .45)
        h = np.where(~on, (up - .505) * 50, 9); p.lay(ramp(.9, .7, AB(h + .6)) * 0 + (h < .4) * (~on), '#0f2a35', .5); p.stitch(np.where(~on, h - .8, 9), ang * .16, 0, '#8fd0d6')
        band = np.where(on & (a['side'] < 0), (AB(arm - .56) - .075) * 29, 9); p.lay(ramp(.1, -.1, band), WHITE, .5); p.lay(ramp(.1, -.1, np.where(on & (a['side'] < 0), (AB(arm - .67) - .016) * 29, 9)), '#ff6a52', .5)
        def bell(d, k): d.ellipse([20 * k, 20 * k, 236 * k, 236 * k], outline=255, width=9 * k); d.pieslice([64 * k, 58 * k, 192 * k, 186 * k], 180, 360, fill=255); d.rectangle([64 * k, 121 * k, 192 * k, 150 * k], fill=255); d.rectangle([52 * k, 150 * k, 204 * k, 166 * k], fill=255); d.ellipse([112 * k, 172 * k, 144 * k, 204 * k], fill=255); d.rectangle([124 * k, 40 * k, 132 * k, 60 * k], fill=255); [d.line([(x * k, 104 * k), (x * k, 140 * k)], fill=0, width=6 * k) for x in (96, 128, 160)]
        p.print_(drawn(256, 256, bell), [0, Ny - 14, -9], [-1, 0, 0], [0, 1, 0], 15, '#d9f4f2', 9, .5, h=.05); p.print_(words('SUZU // DRONE UNIT', 90), [0, Ny - 23.4, -9], [-1, 0, 0], [0, 1, 0], 17, '#d9f4f2', 9, .5)
        for sd in (1, -1):
            X, Y = (a['x'] * sd - 8.6), a['y'] - (Ny - 15.4); bx = MX(AB(X) - 2.5, AB(Y + .08 * X) - 2.4); bx = np.where((a['z'] > 0) & ~on, bx, 9); m = p.raise_(bx, .28, .2); p.lay(m, TEAL2, .52); p.stitch(np.where(bx < 1, bx + .35, 9), X + Y, 0, '#8fd0d6'); p.groove(np.where(bx < 0, Y - .9, 9), .16, .25); p.lay((MX(AB(X) - .5, AB(Y - .4) - .75) < 0) & (bx < 0), '#ff6a52', .5, h=.1)
        w = words('07', 160); p.print_(w, R['SL'] + (R['EL'] - R['SL']) * .5 + np.array([6, 0, 0]), nrm(np.array([0, 0, -1.])), nrm(R['SL'] - R['EL']), 6.5, WHITE, 6, .5)
        return p.vary(.12, 7).wear('#6fb3b8', .12).grime(.06)
    add('jacket', jh, jacket, tris=5600, two=True)
    # collar: stands away from the neck
    th = np.radians(np.linspace(38, 322, 40)); prof = [(0., 0.), (.5, 2.2), (1.35, 4.6), (2.1, 6.4), (2.5, 6.8), (2.2, 6.6), (1.2, 4.4), (.2, 1.8), (-.4, -.2)]; rings = []
    for q in th: d = np.array([np.sin(q), 0, np.cos(q)]); rad = np.array([7.6, 0, 7.0]); lo = np.array([0, Ny - .6 + 1.6 * -np.cos(q), -1.6]); tall = .72 + .28 * ramp(-1, .3, -np.cos(q)); rings.append([lo + d * (rad + o) + [0, y * tall, 0] for o, y in prof])
    m = C.loft(rings, closed=False, caps=False); k = C.mod(m, None, ('SUBSURF', dict(levels=1, render_levels=1))); B.rebind(k, 3); O = k.K[:, 0] * 0; k.K[:] = 0; k.K[:, 0] = B.bone['C']; k.K[:, 1] = B.bone['N']; u = np.clip((k.P[:, 1] - Ny) / 14, 0, .35); k.W = np.stack([1 - u, u, 0 * u, 0 * u], 1)
    def collar(T): p = Paint(T, TEAL2, .52); p.weave('ripstop', .5, .8); y = T.P[:, 1] - Ny; p.piping(y - 5.3 + 1.2 * ramp(0, 8, T.P[:, 2]), .18, CYAN, .9, .08, .3); p.stitch(y - 1.6, T.P[:, 0] + T.P[:, 2], 0, '#8fd0d6'); return p.vary(.1, 6)
    add('collar', k, collar, tris=700, two=True)
    # ---- harness under the jacket and the belt that carries the tails
    def strapfield(a): return MX(MN(AB(a['up'] - .60 - .02 * np.cos(np.radians(a['ang']))) * 50 - 1.5, np.where(a['z'] > 0, AB(AB(a['x']) - 2.2 - 6 * ramp(.62, .9, a['up'])) - .75, 99) + np.where((a['up'] > .6) & (a['up'] < .99), 0, 99)), np.where(a['aw'] > .4, 9, -9))
    h = C.shell(B, s, strapfield, .28, .5, .18, even=2, edge=8)
    def leather(T): p = Paint(T, LEATHER, .44); p.grain(.55, 1.2); return p.vary(.15, 4).wear('#4a4650', .7).grime(.15)
    add('harness', h, leather, 'leather', tris=900)
    b = C.shell(B, s, lambda a: MX(AB((a['up'] - .37 - .025 * np.cos(np.radians(a['ang']))) * 50) - 2.1, np.where(a['aw'] > .4, 9, -9)), .7, 1.0, .35, even=26)
    def belt(T): p = leather(T); y = (T.a['up'] - .37 - .025 * np.cos(np.radians(T.a['ang']))) * 50; p.stitch(AB(y) - 1.55, T.a['ang'] * .18, 0, '#566070'); p.groove(y, .16, .12); return p
    add('belt', b, belt, 'leather', tris=900)
    ceramic = lambda col=WHITE: (lambda T: Paint(T, col, .28).vary(.03, 8).grain(.8, .25).wear('#6d7683', .5, .45, .4).scratch(.35).grime(.25))
    metal = lambda col=STEEL: (lambda T: Paint(T, col, .32, 1.).vary(.1, 3).wear('#e8ecf2', .7, .2).scratch(.6).grime(.2))
    bz = b.P[AB(b.P[:, 0]) < 1.5][:, 2].max(); by = b.P[(AB(b.P[:, 0]) < 1.5) & (b.P[:, 2] > 0)][:, 1].mean()
    bk = C.join(C.box([6.2, 4.6, 1.1], [0, by, bz + .3], bev=.45, seg=3), C.box([3.6, 2.0, .6], [0, by, bz + 1.0], bev=.25)); B.rebind(bk); B.rigid(bk, 'B'); add('buckle', bk, metal('#c4ccd6'), 'metal', tris=260)
    # pouches on the hip
    a = B.at(s); lay = []
    for ang, w, hh, d in ((78, 6.2, 7.2, 3.0), (112, 4.6, 6.2, 2.6), (-104, 6.0, 5.4, 2.6)):
        i = np.argmin(AB(a['ang'] - ang) * .3 + AB(a['up'] - .27) * 60 + 99 * (a['aw'] > .3)); n = nrm(s.N[i] * [1, 0, 1]); x = nrm(np.cross([0, 1, 0], n)); at = s.P[i] + n * (d / 2 + .4); lay += [C.box([w, hh, d], at, [x, [0, 1, 0], n], .7, 3), C.box([w + .5, hh * .42, d + .6], at + np.array([0, hh * .33, 0]), [x, [0, 1, 0], n], .5, 3), C.box([1.5, 1.3, .5], at + n * (d / 2 + .3) + np.array([0, hh * .08, 0]), [x, [0, 1, 0], n], .2)]
    pz = B.rebind(C.join(*lay)); pz.K[:] = 0; pz.K[:, 0] = B.bone['P']; pz.K[:, 1] = B.bone['B']; pz.W = np.tile([.7, .3, 0, 0], (len(pz.P), 1))
    def pouch(T): p = Paint(T, '#1d2735', .7); p.weave('twill', .5, 1.2); return p.vary(.12, 5).wear('#55657a', .6).grime(.2)
    add('pouches', pz, pouch, tris=700)
    # ---- breast plate, hip plates, thigh strap with the drone's hand control
    bp = C.shell(B, B.suit, lambda a: MX(MX(AB(a['x']) - 3.0 - 1.7 * ramp(.62, .9, a['up']), AB(a['up'] - .765) * 50 - 6.3 + .5 * AB(a['x'])), np.where((a['z'] < 0) | (a['aw'] > .4), 9, -9)), 1.0, 1.0, .4, even=50, edge=16)
    def breast(T): p = ceramic()(T); d = (T.a['up'] - .80) * 50 - .35 * AB(T.a['x']); p.groove(d, .2, .3); c = np.hypot(T.P[:, 0], (T.a['up'] - .755) * 50); p.lay(ramp(1.35, 1.2, c), '#0d1016', .3, h=-.2); p.piping(c - .85, .2, CYAN, 1, .1, .2); p.lay(ramp(.35, .25, c), CYAN, .2, glow=1); return p
    add('breast', bp, breast, 'metal', tris=600, density=1.5)
    hp = C.shell(B, B.suit, lambda a: MX(MX((AB(a['lega'] - 84) - 36 + 90 * MX(a['leg'] - .2, 0)) * .13, (a['leg'] - .40) * 46), np.where(a['aw'] > .05, 9, (a['up'] - .235) * 50)), 1.5, 1.0, .45, even=60, edge=16); hp = hp.take(hp.P[hp.T][:, :, 0].mean(1) > 0); B.rebind(hp, 6)
    def hip(T): p = ceramic()(T); a = T.a; p.groove((a['leg'] - .2) * 46 + .05 * AB(a['lega'] - 84), .22, .3); p.piping(np.where(AB(a['lega'] - 84) < 16, (a['leg'] - .085) * 46, 9), .25, CYAN, 1, .06, .25); return p
    add('hip', hp, hip, 'metal', tris=700, mirror=True, density=1.3)
    ts = C.shell(B, s, lambda a: MN(AB((a['leg'] - .50) * 46 + .8 * np.sin(np.radians(a['lega']))) - 1.25, AB((a['leg'] - .60) * 46 + .8 * np.sin(np.radians(a['lega']))) - .7) + np.where((a['lw'] < .5) | (a['x'] > 0), 9, 0), .35, .6, .2, even=4)
    add('strap', ts, leather, 'leather', tris=700)
    a = B.at(s); i = np.argmin(AB(a['lega'] - 82) + AB(a['leg'] - .54) * 200 + 999 * (a['x'] > 0)); n = nrm(s.N[i] * [1, .1, 1]); up_ = nrm(R['QR'] - R['KR']); up_ = nrm(up_ - n * (up_ @ n)); x = np.cross(up_, n); at = s.P[i] + n * 1.6; ax = [x, up_, n]
    ctl = C.join(C.box([5.2, 9.4, 2.2], at, ax, .7, 3), C.box([4.0, 5.2, .5], at + n * 1.25 + up_ * 1.2, ax, .2), C.box([1.3, 1.3, .9], at + n * 1.3 - up_ * 3.0 + x * 1.1, ax, .4, 3), C.box([1.3, 1.3, .9], at + n * 1.3 - up_ * 3.0 - x * 1.1, ax, .4, 3), C.box([.7, 3.4, .7], at + up_ * 5.6 + x * 1.7, ax, .3)); B.rebind(ctl); B.rigid(ctl, 'thR')
    def control(T): p = Paint(T, '#20242e', .45); q = (T.P - at); u, v, w = q @ x, q @ up_ - 1.2, q @ n; scr = (AB(u) < 1.75) & (AB(v) < 2.35) & (w > 1.3); p.lay(scr, '#0a2530', .1); g = scr & (np.minimum(AB((u * 1.6) % 1 - .5), AB((v * 1.6) % 1 - .5)) < .05); p.lay(g, '#1c8893', glow=.35); r = np.hypot(u, v); p.lay(scr & (AB(r - 1.1) < .09), CYAN, glow=1); p.lay(scr & (np.hypot(u - .5, v - .6) < .2), '#ff5a7a', glow=1); return p.wear('#8b95a5', .6)
    add('control', ctl, control, 'metal', tris=520, density=2)
    # ---- ceramic guards
    pad = C.shell(B, B.suit, lambda a: MX(MX((AB(a['arm'] - .02) - .24) * 29, (AB(a['arma'] - 88) - 62 + 60 * AB(a['arm'])) * .13), np.where(a['aw'] < .35, 9, -9)), 2.3, 1.3, .5, even=60, edge=14); pad = pad.take(pad.P[pad.T][:, :, 0].mean(1) > 0); B.rebind(pad); pad.K[:] = 0; pad.K[:, 0] = B.bone['shL']; pad.K[:, 1] = B.bone['uaL']; pad.W = np.tile([.6, .4, 0, 0], (len(pad.P), 1))
    def guard(T): p = ceramic()(T); a = T.a; d = (a['arm'] - .06) * 29; p.groove(d - 2.2, .22, .3); p.groove(d + 2.4, .22, .3); p.piping(np.where(AB(a['arma'] - 88) < 40, d, 9), .3, CYAN, 1, .05, .25); return p
    add('shoulder', pad, guard, 'metal', tris=800, density=1.4)
    fa = C.shell(B, B.suit, lambda a: MX((AB(a['arm'] - 1.52) - .23) * 27, (AB(AB(a['arma'] - 70) - 0) - 78 + 70 * AB(a['arm'] - 1.5)) * .08) + np.where(a['aw'] < .5, 9, 0), 1.9, 1.1, .4, even=30, edge=12); fa = fa.take(fa.P[fa.T][:, :, 0].mean(1) > 0); C.outside(fa, j, .5)
    def bracer(T): p = ceramic()(T); a = T.a; p.groove((a['arma'] - 70) * .08, .2, .25); p.groove(np.where(AB(a['arma'] - 70) < 45, (a['arm'] - 1.42) * 27, 9), .22, .3); p.piping(np.where(AB(a['arma'] - 100) < 9, (a['arm'] - 1.55) * 5, 9), .4, CYAN, 1, .05, .25); return p
    add('bracer', fa, bracer, 'metal', tris=700, mirror=True, density=1.3)
    # ---- boots
    l = C.last(B, .55, shaft=1.12); ank = R['AL'][1]
    bt = C.shell(B, l, lambda a: (1.16 + .05 * np.cos(np.radians(a['lega'])) - a['leg']) * 48, .1, .8, .35, even=4)
    def boot(T):
        a = T.a; y, z = T.P[:, 1], T.P[:, 2]; p = Paint(T, LEATHER, .4); p.grain(.6, 1); sh = y > ank * 1.5
        p.groove(np.where(sh, AB(AB(a['lega']) - 64) * .1, 9), .2, .3); p.stitch(np.where(sh, (AB(a['lega']) - 64) * .1, 9), y, .5, '#3e4756'); toe = z - 6.6 + .25 * y; p.seam(toe, .22, .3); p.stitch(toe, T.P[:, 0], .5, '#3e4756')
        for c in (12.5, 15.4, 18.3): m = p.raise_(AB(y - c - .25 * z) - .85, .4, .2); p.lay(m, '#20232d', .5); p.lay(ramp(1.1, .8, AB(AB(a['lega']) - 78) * .1) * m, STEEL, .3, 1)
        p.piping(np.where(AB(a['lega'] - 100) < 12, AB(a['leg'] - 1.42) * 48 - 7, 9), .2, CYAN, 1, .06, .3); return p.vary(.15, 4).wear('#4d4a55', .6).grime(.5)
    add('boot', bt, boot, 'leather', tris=1700, mirror=True)
    o = l.P[(l.P[:, 1] < 2.2)]; cx = o[:, 0].mean(); ring = []
    from scipy.spatial import ConvexHull
    hu = o[ConvexHull(o[:, [0, 2]]).vertices][:, [0, 2]]; t = np.linspace(0, 1, 49)[:-1]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[hu, hu[:1]], axis=0), axis=1))]; out = np.stack([np.interp(t * per[-1], per, np.r_[hu[:, i], hu[:1, i]]) for i in (0, 1)], 1); c0 = out.mean(0)
    for _ in range(3): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    lift = lambda q: .9 * ramp(7, 14, q[:, 1]) ** 1.5
    for g, y in ((.2, -.6), (.75, -.45), (.95, .2), (.85, 1.0), (.95, 1.9), (.55, 2.35), (-.6, 2.4)): q = c0 + (out - c0) * (1 + g / 5.2); ring.append(np.stack([q[:, 0], y + .35 + lift(q) + .5 * ramp(1, -5, q[:, 1]) * (y > 1), q[:, 1]], 1))
    so = C.loft(ring); so.K, so.W = B.skin(so.P)
    def sole(T): p = Paint(T, '#e2e5e8', .55); y = T.P[:, 1] - .9 * ramp(7, 14, T.P[:, 2]) ** 1.5; p.lay(ramp(1.15, .95, y), '#1c2029', .8); an = np.arctan2(T.P[:, 0] - c0[0], T.P[:, 2] - c0[1]) * 9; p.groove(np.where(y < 1.0, AB((an / 1.3) % 1 - .5) * 1.3, 9), .22, .5); p.piping(y - 1.15, .16, CYAN, .8, .03, .3); return p.vary(.05, 5).grime(.7)
    add('sole', so, sole, 'leather', tris=700, mirror=True)
    sg = C.shell(B, l, lambda a: MX(MX((AB(a['lega'] - 4) - 58 + 26 * AB(a['leg'] - 1.35)) * .1, (AB(a['leg'] - 1.42) - .27) * 48), -9), .75, 1.1, .4, even=20, edge=12)
    def shin(T): p = ceramic()(T); a = T.a; p.groove((a['leg'] - 1.32) * 48 - .05 * AB(a['lega']), .24, .35); p.groove((a['leg'] - 1.56) * 48 + .05 * AB(a['lega']), .24, .35); m = ramp(.3, 0, (AB(a['lega'] - 4) - 9) * .1) * (AB(a['leg'] - 1.44) < .115); p.lay(m, TEAL2, .35); p.piping(np.where(AB(a['leg'] - 1.44) < .09, (a['lega'] - 4) * .1, 9), .22, CYAN, 1, .05, .25); return p
    add('shin', sg, shin, 'metal', tris=800, mirror=True, density=1.2)
    kn = C.shell(B, B.suit, lambda a: MX((AB(a['leg'] - .985) - .125 + .0009 * AB(a['lega'])) * 48, (AB(a['lega']) - 52) * .11), 1.1, 1.0, .4, even=40, edge=12); kn = kn.take(kn.P[kn.T][:, :, 0].mean(1) > 0); kn.K[:] = 0; kn.K[:, 0] = B.bone['knL']; kn.W = np.tile([1., 0, 0, 0], (len(kn.P), 1))
    def knee(T): p = Paint(T, '#20283a', .45); a = T.a; p.groove((a['leg'] - .985) * 48, .25, .35); p.weave('carbon', .8, .8); return p.wear('#667188', .7).grime(.3)
    add('knee', kn, knee, 'leather', tris=420, mirror=True)
    # ---- gloves
    hd = C.Hand(B); bare = hd.bare(1.80); g = bare.copy(); g.P = g.P + g.N * .16; g = C.rim(g, .3, .15, .4)
    def glove(T): p = Paint(T, '#191c26', .6); p.grain(.4, .8); a = T.a; p.weave('knit', .4, 1.2, (a['arm'] < 2.1) * 1.); p.piping((a['arm'] - 1.9) * 27, .2, CYAN, .9, .06, .3); return p.vary(.12, 3).wear('#454c5c', .5)
    H.append(Piece('glove', g, glove, 'leather', tris=1500, density=1.3))
    return dict(pieces=P0, hands=H, sheets=[Sheet('skirt', 70, 74, tail, .5), Sheet('skirtIn', 20, 20, lining)])
def tail(T):
    a = (T.P[:, 0]); y = T.P[:, 1]; p = Paint(T, TEAL, .56); p.weave('ripstop', .5, .8); T.P = T.P + [300, 0, 0]; e = MN(MN(AB(T.u), AB(1 - T.u)) * 70, (1 - T.v) * 74); p.lay(ramp(3.4, 3.2, (1 - T.v) * 74), '#0f2a35', .45); p.piping((1 - T.v) * 74 - 3.7, .3, CYAN, 1, .1, .3); p.stitch(e - .8, a + y, 0, '#8fd0d6')
    for c in (.25, .5, .75): p.seam((T.u - c) * 70, .22, .22); p.stitch((T.u - c) * 70, y, .5)
    return p.vary(.13, 8).grime(.0)
def lining(T): p = Paint(T, '#0f2733', .5); p.weave('twill', .6, 1); return p.vary(.1, 6)
