import { clamp, ss, mix, cut, belt } from './tools.js';
import { tailOf, sailsOf, mirrorOf } from './vespera-tail.js';
import { sideOf } from './vespera-side.js';
import { noseOf, bonnetOf, trough, shade, fall, CHIN } from './vespera-nose.js';

// VESPERA 12
// The LOOK was asked for by the owner, more than once, and the last time as a likeness in every part but the names on it. How it DRIVES stays locked: every number
// of it in config.js, where its axles stand, and the driver's seat. test/cars.test.mjs holds those (DRIVE).
// The eighties twelve everybody drew on their school books: a long flat front deck that ends in a low upright nose, a small cabin with a bowed, steep screen and side
// windows that stand almost straight, five strakes that leave the door skin behind and run into a black mouth, a body that widens like a wedge all the way to the hips,
// two sails that carry the roof down either side of a flat slatted deck, and a tail cut off square: a blind across all of it with the lamps behind, and a bumper that
// is cut away under it towards the wheels. Sills and chin are black. Every length and height here was measured, in metres, z from the middle of the car.
const vLo = (z) => mix(0.335, 0.298, ss(-0.8, 0.8, z)), vHi = (z) => mix(0.55, 0.632, clamp((z + 0.8) / 1.6, 0, 1)); // the channel: its bottom and its top
const foot_ = (z) => mix(0.172, 0.33, clamp((z - 1.63) / 0.32, 0, 1)); // the bottom edge behind the back wheel: low at the arch, climbing all the way to the tail
/** a smooth line through points, no overshoot */
const line = (p) => { const n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (i < 1 ? d[0] : i > n - 2 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t; return u * u * (1 + 2 * t) * p[i][1] + u * u * t * h * m[i] + t * t * (3 - 2 * t) * p[i + 1][1] - t * t * u * h * m[i + 1]; }; };
// The body has two lines along it. YS is the shoulder, where the flank ends: up over the front wheel, down in the door, up again and level over the hip. YC is what lies inside it:
// the bonnet, the foot of the side windows, the deck behind. From one to the other it goes round in a hand's width (dip), rounder over the wheels and flatter along the door, and between the sails the deck lies a step lower.
const YS = [[-2.25, 0.494], [-2.1, 0.545], [-1.9, 0.605], [-1.65, 0.67], [-1.45, 0.714], [-1.29, 0.727], [-1.1, 0.718], [-0.85, 0.694], [-0.55, 0.678], [-0.2, 0.68], [0.1, 0.695], [0.4, 0.727], [0.7, 0.764], [1.0, 0.788], [1.3, 0.796], [1.7, 0.793], [2.25, 0.787]];
const YC = [[-2.25, 0.494], [-2.1, 0.58], [-1.9, 0.65], [-1.65, 0.717], [-1.4, 0.762], [-1.2, 0.8], [-1.08, 0.812], [-0.95, 0.797], [-0.8, 0.773], [-0.55, 0.759], [0, 0.758], [0.3, 0.78], [0.72, 0.824], [1.0, 0.836], [1.3, 0.834], [1.6, 0.81], [1.85, 0.784], [2.25, 0.778]];
const LOW = line(YS), HIGH = line(YC), dip_ = (z, a) => { const v = 1 - a, w = Math.min(1, v / 0.15), g = w * (1 + (1 - w) * mix(1, 0.35, ss(-1.05, -0.7, z) * (1 - ss(0.1, 0.8, z)))); return -(HIGH(z) - LOW(z)) * (g - ss(0, 0.28, v)) + 0.055 * ss(0.68, 0.6, a) * ss(0.78, 0.92, z) * (1 - ss(1.4, 1.85, z)); };
const winTop = line([[-0.88, 0.775], [-0.81, 0.79], [-0.56, 0.905], [-0.28, 1.044], [-0.13, 1.079], [0.07, 1.089], [0.37, 1.073], [0.72, 1.047]]); // the upper edge of the side windows: up the screen pillar, then level under the roof
export const vespera = {
  L: 4.5, wr: 0.316, wrR: 0.331, zf: -1.29, zr: 1.26, tw: 0.225, twR: 0.255, arch: 0.36, archR: 0.372, sill: 0.14, tail0: 0.15, floor1: 0.05, end: 1.7, foot: foot_, nose0: 0.165, lip: 0.012, snout: 0.004,
  // from above it is a wedge: narrow at the nose, wider all the way to the back wheels, and hardly in again behind them
  hw: [[-2.25, 0.73], [-2.2, 0.775], [-2.12, 0.805], [-1.95, 0.843], [-1.65, 0.879], [-1.29, 0.905], [-0.95, 0.91], [-0.5, 0.914], [-0.1, 0.929], [0.25, 0.948], [0.6, 0.971], [0.92, 0.978], [1.26, 0.971], [1.7, 0.95], [1.95, 0.931], [2.25, 0.918]],
  ys: YS, yc: YC, dip: dip_,
  // the nose stands almost upright under the edge of the bonnet, and the chin starts well back under it and comes forward again to a lip.
  rake: (z, y) => (z < -1.7 ? (0.012 * Math.max(0, (y - 0.3) / 0.2) ** 1.3 + 0.045 * ss(0.29, 0.262, y) * (1 - 0.85 * ss(0.245, 0.18, y))) * (1 - ss(-2.25, -1.72, z)) + trough(z, y) : 0),
  prof: [[0, 0.045], [0.1, 0.014], [0.3, 0.0], [0.78, 0.0], [0.92, 0.009], [1, 0.03]], scallop: 0, bulge: 0.121, bulgeR: 0, peak: 0,
  zs: [-2.225, -2.155, -0.82, -0.78, -0.72, -0.64, 0.735, 0.752, 0.765, 0.78, 0.795, 0.81],
  cut: (z, H, y) => (0.03 * ss(-0.76, -0.3, z) + 0.09 * ss(-0.5, 0.6, z)) * (1 - ss(0.768, 0.797, z)) * ss(vLo(z) - 0.02, vLo(z) + 0.008, y) * (1 - ss(vHi(z) - 0.008, vHi(z) + 0.018, y)), rows: (z) => [vLo(z) - 0.02, vLo(z) + 0.008, vHi(z) - 0.008, vHi(z) + 0.018],
  roof: [[-1.15, 0.798], [-1.06, 0.832], [-0.9, 0.886], [-0.7, 0.952], [-0.5, 1.018], [-0.3, 1.074], [-0.2, 1.096], [-0.08, 1.113], [0.1, 1.122], [0.3, 1.12], [0.5, 1.107], [0.7, 1.081], [0.74, 1.063], [0.79, 0.96], [0.86, 0.79]],
  cab: [[-1.15, 0.3], [-1.1, 0.46], [-1.0, 0.63], [-0.92, 0.73], [-0.83, 0.785], [-0.65, 0.795], [-0.3, 0.788], [0.7, 0.785], [0.86, 0.77]], cz: [-1.15, 0.86], tumble: 0.34, square: 0.5, crown: 0.16, // crown = how square the shoulders of the glass are: here a flat roof over side windows that are flat too
  rail: 0.6, visor: true, even: true, screen: [-1.06, -0.26], roofPanel: [-0.24, 0.7], style: 'marque', wheel: 'five', brakes: [1, 1], rim: 0.71, sz: -0.12, helm: 0.15, mirrors: true, poke: [-0.0105, 0.018], amber: true, blind: true, tread: true, calm: true, opts: { drl: '#b89f74', head: '#fff0d6', tail: { isColor: true, r: 1.05, g: 0.005, b: 0.006 } }, // warm bulbs in bowls that stay dark, and a red low enough that braking is seen as a step up, not a pink burn
  seat: { eye: [0.36, 0.945, 0.31], tip: 0.105, base: [0.72, -1.02], head: [1.058, -0.1], wb: 0.78, wt: 0.61, wheel: [0.36, 0.617, -0.14], tilt: 0.42, rim: 0.18, dy: -0.015, style: 'gt', cut: -1.0, roof: 1, sq: 0.45, hood: 0.98 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RED, BLUE: AMBER } = c; // this car has no blue lamp, so that slot is its amber one (amber: true)
    const nv = (y) => (y - 0.165) / 0.329, tv = (y) => (y - 0.33) / 0.492, on = (z, y) => [z, c.hAt(z, y)]; // heights in metres on the nose, the tail and the side
    // THE GLASSHOUSE. One pane over the lot (canopy), and on it the pillars and the roof: a slim painted pillar up either side of the screen, a flat roof, a black post behind the door,
    // a small upright window after it, and from there on it is paint. by = where on the glass a height in metres lies
    const by = (z, y) => { const b = Math.min(c.ys(z), c.yc(z)) - 0.05; return Math.asin(clamp((y - b) / (c.roof(z) - b), 0, 1) ** (1 / S.crown)); }, pane = (z, a, o) => { const p = canopy(z, a); return [p[0] * (1 + o / 0.7), p[1] + o * 0.6, p[2]]; }, sill = (z) => c.yc(z) + 0.006;
    const foot = c.curve([[0, -1.19], [0.2, -1.17], [0.38, -1.105], [0.58, -1.0], [0.7, -0.895], [0.755, -0.83]]);
    const house = () => {
      m.surf((z, t) => pane(z, by(z, winTop(z)) + 0.13 * t, 0.007), lin(-0.87, -0.22, hi ? 18 : 7), [0, 0.5, 1], PAINT); // the pillar beside the screen
      const flat = (z0, z1, y0, y1, slot, o, n) => m.surf((s, t) => { const z = mix(mix(z0[0], z1[0], s), mix(z0[1], z1[1], s), t); return pane(z, by(z, mix(y0(z), y1(z), t)), o); }, lin(0, 1, n), hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], slot), up = (d) => (z) => winTop(z) + d, dn = (d) => (z) => sill(z) + d;
      flat([-0.84, -0.84], [0.72, 0.72], dn(-0.03), dn(0.014), RUBBER, 0.004, hi ? 22 : 8); flat([-0.8, -0.8], [0.72, 0.72], up(-0.016), up(0.002), RUBBER, 0.004, hi ? 24 : 9); // the black frame of the windows
      flat([0.235, 0.35], [0.275, 0.39], dn(0), up(0), TRIM, 0.0045, 2); flat([0.705, 0.7], [0.728, 0.728], dn(0), up(0), TRIM, 0.0045, 2);
    };
    m.surf((z, t) => { const a = by(z, winTop(z)), p = canopy(z, mix(a, Math.PI - a, t)); return [p[0] * 1.01, p[1] + 0.008, p[2]]; }, lin(-0.24, 0.71, hi ? 14 : 6), hi ? [0, 0.04, 0.09, 0.15, 0.23, 0.33, 0.44, 0.56, 0.67, 0.77, 0.85, 0.91, 0.96, 1] : lin(0, 1, 7), PAINT);
    m.surf((z, t) => { const a = by(-0.25, winTop(-0.25)) + 0.1, p = canopy(z, mix(a, Math.PI - a, t)); return [p[0], p[1] + 0.006, p[2]]; }, [-0.272, -0.236], lin(0, 1, hi ? 11 : 5), TRIM);
    if (mid) { m.surf((t, x) => { const z = mix(foot(Math.abs(x)) + 0.1, 0.76, t), w = mix(1, 0.98, t) * x, p = deck(z, w / (c.hw(z) - 0.03)); return [w, p[1] + 0.012, z]; }, [0, 0.08, 0.2, 0.4, 0.7, 1], hi ? [-0.755, -0.65, -0.45, -0.2, 0, 0.2, 0.45, 0.65, 0.755] : [-0.755, -0.45, 0, 0.45, 0.755], RUBBER); m.box(0, 0.775, -0.66, 1.3, 0.09, 0.3, RUBBER, { rx: 0.12 }); } // it is dark in there, and the dash lies close under the glass
    // THE NOSE. An opening from edge to edge with thin slats across it and the lamps in the dark behind them (vespera-nose.js). Paint above and below, a black chin
    const front = noseOf(c); bonnetOf(c);
    m.patch(nose, [[-1, 0], [1, 0], [1, nv(CHIN)], [-1, nv(CHIN)]], TRIM, 0.007, 14, hi ? 11 : 4); m.patch(nose, [[-0.66, nv(0.2)], [0.66, nv(0.2)], [0.62, nv(0.246)], [-0.62, nv(0.246)]], RUBBER, 0.004, 8, 2);
    c.slab(m, (x) => c.plan(x) + 0.075, 0.8, 0.146, 0.016, 0.3, TRIM, 0, S.zf - S.arch - 0.012);
    m.mirrorX(() => {
      const at = (y) => () => y;
      m.surf((k, t) => { const y = mix(0.166, CHIN - 0.002, t), q = nose(mix(0.985, 1, Math.min(1, k)), nv(y)), s = Sd(Z0 + 0.02 * Math.max(0, k - 1), c.hAt(Z0, y)); return k <= 1 ? [q[0] + 0.002 * k, y, q[2] - 0.0075] : [s[0] + 0.007, y, s[2] - 0.0075 * (2 - k)]; }, [0, 1, 2], lin(0, 1, hi ? 12 : 4), TRIM);
      m.surf((x, t) => { const z = foot(x) + 0.13 * t, p = deck(z, x / (c.hw(z) - 0.03)); return [x, p[1] + 0.004, p[2]]; }, lin(0, 0.755, hi ? 14 : 6), [0, 0.5, 1], RUBBER); // black round the foot of the screen
      sideOf(c, vLo, vHi); // the hollow in the door, its mouth and the five blades
      // flank: a black sill, the door, its catch in the shadow of the top strake
      belt(c, -0.9296, 0.8876, c.low, at(0.216), TRIM, 0.005, 20, 4);
      belt(c, Z0, -1.654, c.low, at(CHIN), TRIM, 0.007, 14, 12);
      if (mid) { cut(c, Sd, [-0.868, 0.16], [-0.868, 0.995], [0.007, 0], 12); cut(c, Sd, [0.247, 0.95], [0.247, 0.995], [0.007, 0], 3); cut(c, Sd, [0.247, 0.16], [0.247, 0.24], [0.007, 0], 3); }
      m.patch(Sd, [on(0.12, 0.768), on(0.27, 0.776), on(0.27, 0.793), on(0.12, 0.785)], TRIM, 0.006, 3, 2); m.patch(Sd, [on(1.8, 0.462), on(1.9, 0.462), on(1.9, 0.49), on(1.8, 0.49)], RED, 0.005, 3, 2); m.patch(Sd, [on(-1.84, 0.448), on(-1.74, 0.448), on(-1.74, 0.482), on(-1.84, 0.482)], AMBER, 0.005, 3, 2);
      house();
    });
    mirrorOf(c); // one mirror, high up on the driver's door, as the first cars had it
    // lift-up lamps: square lids that lie flush in the bonnet by day and stand up when the lamps are lit. Drawn shut; lift() in vehicles.js turns them about their back edge
    { const a = 0.505, b = 0.87, zf = -2.1, zb = -1.8, phi = 0.3, at0 = m.c, hy = deck(zb, 0.66)[1] + 0.006, spin = (p, w) => { const dy = p[1] - hy, dz = zb - p[2], C = Math.cos(w), Q = Math.sin(w); return [p[0], hy + dy * C + dz * Q, zb - (dz * C - dy * Q)]; };
      const lid = (t, u) => { const p = deck(mix(zf, zb, t), mix(a, b, u)); return [p[0], p[1] + 0.006, p[2]]; }, F = (u, k, o = 0) => { const p = spin(lid(0, u), phi); return spin([p[0], p[1] - 0.012 - 0.094 * k, p[2] + 0.004 - o], -phi); };
      m.mirrorX(() => {
        m.surf(lid, [0, 0.5, 1], lin(0, 1, 4), PAINT); m.surf((u, k) => { const p = lid(0, u); return spin([spin(p, phi)[0], spin(p, phi)[1] - 0.014 * k, spin(p, phi)[2]], -phi); }, [0, 0.5, 1], [0, 1], PAINT);
        for (const u of [0, 1]) m.surf((t, k) => { const p = spin(lid(t, u), phi); return spin([p[0], p[1] - 0.106 * k * (1 - 0.7 * t), p[2]], -phi); }, [0, 0.5, 1], [0, 1], PAINT);
        // its face when it stands: a black frame with two bowls sunk in it, dark but for the bulb and what it leaves round it
        const K = [0.13, 0.86], U = [[0.05, 0.485], [0.515, 0.95]]; for (const [a, b, e, f] of [[0, 1, 0, K[0]], [0, 1, K[1], 1], [0, U[0][0], ...K], [U[0][1], U[1][0], ...K], [U[1][1], 1, ...K]]) m.surf((u, k) => F(u, k), [a, b], [e, f], TRIM);
        for (const [u0, u1] of U) { const A = lin(-1, 1, hi ? 13 : 5), B = lin(-1, 1, hi ? 9 : 3), st = m.c, uc = (u0 + u1) / 2, uw = (u1 - u0) / 2, kc = (K[0] + K[1]) / 2, kw = (K[1] - K[0]) / 2; m.surf((x, y) => F(uc + uw * x, kc + kw * y, -0.03 * (1 - Math.max(Math.abs(x) ** 4, Math.abs(y) ** 4))), A, B, DRL); shade(m, st, DRL, A, B, (x, y) => fall(x, y, 0.42, 0.62));
          m.surf((r, w) => F(uc + uw * 0.2 * r * Math.cos(w), kc + kw * 0.42 * r * Math.sin(w), -0.02 + 0.006 * (1 - r * r)), hi ? [0, 0.6, 1] : [0, 1], lin(0, Math.PI * 2, hi ? 15 : 7), HEAD); }
      });
      const g = front.F(0.573, 0.392), p = spin(lid(0, 0.5), phi); lamps.head.push([g[0], 0.46, g[2] - 0.02]); c.lids.push({ from: at0, to: m.c, y: hy, z: zb, phi, lamp: lamps.head[0], shut: [...lamps.head[0]], open: [p[0], p[1] - 0.055, p[2] - 0.02] });
      m.mirrorX(() => m.patch(deck, [[zf - 0.012, a - 0.013], [zb + 0.01, a - 0.013], [zb + 0.01, b + 0.013], [zf - 0.012, b + 0.013]], RUBBER, 0.003, 4, 3)); }
    // what you see through the back window: two dark headrests against the light and the mirror between them
    if (hi) { m.mirrorX(() => m.tube([[0.34, 0.9, 0.545, 0.02, 0.02], [0.34, 0.905, 0.545, 0.12, 0.045], [0.34, 0.97, 0.55, 0.13, 0.05], [0.34, 1.03, 0.555, 0.115, 0.045], [0.34, 1.045, 0.555, 0.02, 0.02]], RUBBER, 9, 12, 0.6)); m.box(0, 1.03, -0.22, 0.19, 0.052, 0.025, RUBBER); m.box(0, 1.064, -0.21, 0.03, 0.04, 0.02, RUBBER); }
    sailsOf(c, tailOf(c));
  },
};
