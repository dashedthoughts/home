import { clamp, ss, mix, cut, belt, corner } from './tools.js';
import { tailOf, sailsOf, mirrorOf, FOOT } from './vespera-tail.js';

// VESPERA 12
// The LOOK was asked for by the owner, three times; how it DRIVES stays locked, every number of it in config.js, its wheels and where they stand, and
// the driver's seat. test/cars.test.mjs holds those (DRIVE).
// The eighties twelve everybody drew on their school books: a flat nose that drops to a full width black grille, a low square cabin set far
// forward, five straight strakes that leave the door skin behind and run into a black mouth, hips a hand wider than the shoulders, two thin
// sails either side of a slatted deck, and a blind across the whole tail with the lamps behind it. Proportion and mood only: every part is ours.
const vLo = (z) => mix(0.368, 0.33, ss(-0.8, 0.8, z)), vHi = (z) => mix(0.632, 0.742, clamp((z + 0.8) / 1.6, 0, 1)), vIn = (y) => -0.79 + (y - 0.36) * 0.3; // the channel: its bottom, its top, and where it starts at a height
const foot_ = (z) => mix(0.42, 0.262, ss(1.6, 2.12, z)); // the bottom edge behind the back wheel: high at the arch, down to the corner of the bumper
export const vespera = {
  L: 4.46, wr: 0.305, wrR: 0.34, zf: -1.29, zr: 1.26, tw: 0.225, twR: 0.33, arch: 0.338, archR: 0.375, sill: 0.15, tail0: 0.15, floor1: 0.05, end: 1.7, foot: foot_, nose0: 0.165, lip: 0.012, snout: 0.012,
  hw: [[-2.23, 0.785], [-2.18, 0.826], [-2.0, 0.862], [-1.6, 0.89], [-1.29, 0.9], [-0.9, 0.882], [-0.5, 0.884], [-0.1, 0.917], [0.4, 0.961], [0.8, 0.996], [1.0, 1.013], [1.26, 1.02], [1.75, 1.01], [2.08, 0.988], [2.23, 0.974]],
  ys: [[-2.23, 0.494], [-2.1, 0.55], [-1.7, 0.638], [-1.29, 0.704], [-0.9, 0.746], [-0.5, 0.774], [0.1, 0.812], [0.7, 0.848], [1.15, 0.862], [1.55, 0.86], [1.95, 0.843], [2.23, 0.822]],
  yc: [[-2.23, 0.494], [-2.1, 0.54], [-1.7, 0.62], [-1.29, 0.684], [-0.95, 0.73], [-0.5, 0.772], [0.6, 0.83], [1.1, 0.84], [2.23, 0.812]],
  // the whole front leans: the bumper is the furthest forward, the grille and the edge of the bonnet lie back from it, the chin tucks under.
  rake: (z, y) => (z < -1.7 ? (0.062 * Math.max(0, (y - 0.3) / 0.2) ** 1.3 + 0.05 * Math.max(0, (0.26 - y) / 0.1)) * (1 - ss(-2.23, -1.72, z)) : 0),
  prof: [[0, 0.055], [0.1, 0.018], [0.35, 0.0], [0.62, 0.0], [0.86, 0.014], [0.955, 0.026], [1, 0.044]], scallop: 0, bulge: 0.085, bulgeR: 0, peak: 0.22,
  zs: [-0.82, -0.78, -0.72, -0.64, 0.735, 0.752, 0.765, 0.78, 0.795, 0.81],
  cut: (z, H, y) => (0.03 * ss(-0.8, -0.66, z) + 0.09 * ss(-0.5, 0.6, z)) * (1 - ss(0.768, 0.797, z)) * ss(vLo(z) - 0.02, vLo(z) + 0.008, y) * (1 - ss(vHi(z) - 0.008, vHi(z) + 0.018, y)), rows: (z) => [vLo(z) - 0.02, vLo(z) + 0.008, vHi(z) - 0.008, vHi(z) + 0.018],
  roof: [[-1.0, 0.715], [-0.55, 0.92], [-0.2, 1.087], [-0.03, 1.143], [0.16, 1.163], [0.4, 1.16], [0.56, 1.14], [0.7, 1.05], [0.92, 0.81]],
  cab: [[-1.0, 0.7], [-0.7, 0.758], [-0.2, 0.788], [0.4, 0.79], [0.7, 0.77], [0.92, 0.72]], cz: [-1.0, 0.92], tumble: 0.25, square: 0.5, crown: 0.36, // crown = how square the shoulders of the glass are
  rail: 0.8, railAt: (z) => mix(0.13, 0.8, clamp((z + 0.98) / 0.84, 0, 1)), screen: [-0.96, -0.1], roofPanel: [-0.05, 0.56], style: 'marque', wheel: 'five', rim: 0.71, sz: -0.12, mirrors: true, poke: [0.012, 0.012], amber: true, blind: true, tread: true, calm: true,
  seat: { eye: [0.36, 0.945, 0.31], tip: 0.105, base: [0.72, -1.02], head: [1.058, -0.1], wb: 0.78, wt: 0.61, wheel: [0.36, 0.617, -0.14], tilt: 0.42, rim: 0.18, dy: -0.015, style: 'gt', cut: -1.0, roof: 1, sq: 0.45, hood: 0.98 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RED, BLUE: AMBER } = c; // this car has no blue lamp, so that slot is its amber one (amber: true)
    const nv = (y) => (y - 0.165) / 0.329, tv = (y) => (y - 0.33) / 0.492, on = (z, y) => [z, c.hAt(z, y)]; // heights in metres on the nose, the tail and the side
    // THE NOSE. A black band from edge to edge, a wide lamp and an amber corner behind each end of it, and thin slats across the lot. Paint above and below, a black chin
    const g0 = 0.342, g1 = 0.442; m.patch(nose, [[-1, nv(g0)], [1, nv(g0)], [1, nv(g1)], [-1, nv(g1)]], RUBBER, 0.004, 14, 3);
    { const ns = hi ? 5 : 3; for (let k = 0; k < ns; k++) { const y = g0 + 0.008 + (k * (g1 - g0 - 0.016)) / (ns - 1); m.surf((u, t) => { const p = nose(u, nv(y)); return [p[0], y + (t < 0.5 ? 0.0042 : -0.0042), p[2] - (t < 0.25 || t > 0.75 ? 0.004 : 0.026)]; }, lin(-0.985, 0.985, 13), [0, 0.3, 0.7, 1], TRIM); } }
    m.patch(nose, [[-1, 0], [1, 0], [1, nv(0.2)], [-1, nv(0.2)]], TRIM, 0.007, 14, 4); m.patch(nose, [[-0.66, nv(0.2)], [0.66, nv(0.2)], [0.62, nv(0.246)], [-0.62, nv(0.246)]], RUBBER, 0.004, 8, 2);
    c.slab(m, (x) => c.plan(x) + 0.075, 0.8, 0.146, 0.016, 0.3, TRIM, 0, S.zf - S.arch - 0.012);
    m.mirrorX(() => {
      m.patch(nose, [[0.6, nv(g0 + 0.014)], [0.865, nv(g0 + 0.014)], [0.865, nv(g1 - 0.014)], [0.6, nv(g1 - 0.014)]], DRL, 0.009, 4, 2); m.patch(nose, [[0.885, nv(g0 + 0.014)], [0.985, nv(g0 + 0.014)], [0.985, nv(g1 - 0.014)], [0.885, nv(g1 - 0.014)]], AMBER, 0.009, 3, 2);
      const at = (y) => () => y; belt(c, Z0, Z0 + 0.07, at(g0), at(g1), RUBBER, 0.004, 3); belt(c, Z0 + 0.006, Z0 + 0.058, at(g0 + 0.016), at(g1 - 0.016), AMBER, 0.008, 3); // the corner lamp looks round the side a little
      corner(c, -1, 0.166, 0.2, TRIM, 4); corner(c, -1, g0, g1, RUBBER, 4);
      // the line that ties it all together: the foot of the grille runs back to the front wheel, the foot of the blind from the back wheel to the tail
      if (mid) { belt(c, Z0 + 0.07, -1.64, at(g0), at(g0 + 0.008), RUBBER, 0.004, 14); belt(c, 1.642, 2.036, at(FOOT - 0.009), at(FOOT - 0.002), RUBBER, 0.004, 14); }
      // bonnet: a wide lid between the lamps, and a black scuttle under the glass, sunk level with the paint
      if (mid) { cut(c, deck, [-2.115, 0.0], [-2.115, 0.455], [0.007, 0], 5); cut(c, deck, [-2.115, 0.455], [-1.06, 0.6], [0, 0.0085], 12); }
      m.patch(deck, [[-1.1, 0], [-0.9, 0], [-0.86, 0.8], [-1.03, 0.76]], RUBBER, 0.003, 4, 8); if (hi) for (let k = 0; k < 3; k++) m.patch(deck, [[-1.085 + k * 0.045, 0], [-1.065 + k * 0.045, 0], [-1.02 + k * 0.045, 0.7], [-1.04 + k * 0.045, 0.7]], TRIM, 0.007, 2, 8);
      // the channel along the door, black, and the strakes that run down it: dead straight, starting on a slant out of the door skin itself, and by the
      // time they reach the mouth the body has fallen a hand's width away behind them
      m.surf((s, t) => { const y1 = mix(0.38, 0.62, t), z = s > 1 ? s - 1 : mix(vIn(y1), 0.735, s), y = mix(vLo(z) + 0.002, vHi(z) - 0.002, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.004 : 0.008), y, z]; }, [...lin(0, 1, hi ? 19 : 8), 1.752, 1.765, 1.78, 1.795], lin(0, 1, hi ? 8 : 4), RUBBER); // past s = 1 it steps where the body steps, so no paint comes through the corner
      for (let k = 0; k < 5; k++) { const f = (k + 0.5) / 5, z0 = vIn(mix(0.37, 0.64, f)) - 0.02, z1 = 0.772, w = (z) => mix(0.003, mix(0.0115, 0.0168, ss(-0.7, 0.8, z)), ss(z0, z0 + 0.16, z)), y = (z) => mix(vLo(z), vHi(z), f), n = hi ? 15 : 7;
        const O = (z, t) => { const yy = y(z) + w(z) * t; return [c.skin(z, c.hAt(z, yy))[0] + 0.003, yy, z]; }, zz = [z0, z0 + 0.08, ...lin(z0 + 0.18, z1, n)]; // a strake: a flat face, a lit top edge, a dark underside
        m.surf(O, zz, [-1, 1], PAINT); for (const t of [-1, 1]) m.surf((z, q) => { const a = O(z, t); return [mix(a[0], c.Sd(z, c.hAt(z, a[1]))[0] - 0.012, q), a[1] - (t > 0 ? 0 : 0.002 * q), z]; }, zz, [0, 1], t > 0 ? PAINT : TRIM); m.surf((q, t) => { const a = O(z1, t); return [a[0] - 0.12 * q, a[1], z1]; }, [0, 1], [-1, 1], PAINT); }
      // flank: a black sill, the door, its catch in the shadow of the top strake
      const low = (z) => c.hAt(z, 0.205); m.patch(Sd, [[-0.947, 0.0], [0.879, 0.0], [0.879, low(0.879)], [-0.947, low(-0.947)]], TRIM, 0.004, 20, 3);
      belt(c, Z0, -1.642, c.low, at(0.2), TRIM, 0.007, 14, 5);
      if (mid) { cut(c, Sd, [-0.87, 0.1], [-0.8, 0.995], [0.007, 0], 12); cut(c, Sd, [0.385, 0.885], [0.39, 0.995], [0.007, 0], 3); cut(c, Sd, [0.36, 0.1], [0.365, 0.225], [0.007, 0], 3); }
      m.patch(Sd, [on(0.12, 0.768), on(0.27, 0.776), on(0.27, 0.793), on(0.12, 0.785)], TRIM, 0.006, 3, 2); m.patch(Sd, [on(1.8, 0.462), on(1.9, 0.462), on(1.9, 0.49), on(1.8, 0.49)], RED, 0.005, 3, 2); m.patch(Sd, [on(-1.82, 0.4), on(-1.73, 0.4), on(-1.73, 0.428), on(-1.82, 0.428)], AMBER, 0.005, 3, 2);
      // glasshouse: an upright black pillar, a small quarter light behind it, then the sail. Outside it carries the line of the glass on to the hip, inside it drops to the deck
      m.patch(canopy, [[0.34, 0.06], [0.44, 0.06], [0.41, S.rail], [0.33, S.rail]], TRIM, 0.006, 4, 6);
      mirrorOf(c);
    });
    // lift-up lamps: square lids that lie flush in the bonnet by day and stand up when the lamps are lit. Drawn shut; lift() in vehicles.js turns them about their back edge
    { const a = 0.485, b = 0.835, zf = -1.9, zb = -1.575, phi = 0.3, at0 = m.c, hy = deck(zb, 0.66)[1] + 0.006, spin = (p, w) => { const dy = p[1] - hy, dz = zb - p[2], C = Math.cos(w), Q = Math.sin(w); return [p[0], hy + dy * C + dz * Q, zb - (dz * C - dy * Q)]; };
      const lid = (t, u) => { const p = deck(mix(zf, zb, t), mix(a, b, u)); return [p[0], p[1] + 0.006, p[2]]; }, F = (u, k, o = 0) => { const p = spin(lid(0, u), phi); return spin([p[0], p[1] - 0.012 - 0.094 * k, p[2] + 0.004 - o], -phi); };
      m.mirrorX(() => {
        m.surf(lid, [0, 0.5, 1], lin(0, 1, 4), PAINT); m.surf((u, k) => { const p = lid(0, u); return spin([spin(p, phi)[0], spin(p, phi)[1] - 0.014 * k, spin(p, phi)[2]], -phi); }, [0, 0.5, 1], [0, 1], PAINT);
        for (const u of [0, 1]) m.surf((t, k) => { const p = spin(lid(t, u), phi); return spin([p[0], p[1] - 0.106 * k * (1 - 0.7 * t), p[2]], -phi); }, [0, 0.5, 1], [0, 1], PAINT);
        m.surf(F, lin(0, 1, 3), [0, 1], TRIM); for (const [u0, u1] of [[0.06, 0.48], [0.52, 0.94]]) { m.surf((u, k) => F(mix(u0, u1, u), mix(0.06, 0.8, k), 0.005), [0, 1], [0, 1], METAL); m.surf((u, k) => F(mix(u0 + 0.022, u1 - 0.022, u), mix(0.12, 0.74, k), 0.008 + 0.01 * Math.sin(Math.PI * clamp(k, 0, 1)) * Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.5), lin(0, 1, hi ? 7 : 3), lin(0, 1, hi ? 5 : 3), HEAD); }
      });
      const g = nose(0.73, nv(0.392)), p = spin(lid(0, 0.5), phi); lamps.head.push([g[0], 0.46, g[2] - 0.02]); c.lids.push({ from: at0, to: m.c, y: hy, z: zb, phi, lamp: lamps.head[0], shut: [...lamps.head[0]], open: [p[0], p[1] - 0.055, p[2] - 0.02] });
      m.mirrorX(() => m.patch(deck, [[zf - 0.012, a - 0.013], [zb + 0.01, a - 0.013], [zb + 0.01, b + 0.013], [zf - 0.012, b + 0.013]], RUBBER, 0.003, 4, 3)); }
    // what you see through the back window: two dark headrests against the light and the mirror between them
    if (hi) { m.mirrorX(() => m.tube([[0.34, 0.9, 0.545, 0.02, 0.02], [0.34, 0.905, 0.545, 0.12, 0.045], [0.34, 0.97, 0.55, 0.13, 0.05], [0.34, 1.03, 0.555, 0.115, 0.045], [0.34, 1.045, 0.555, 0.02, 0.02]], RUBBER, 9, 12, 0.6)); m.box(0, 1.045, -0.22, 0.19, 0.052, 0.025, RUBBER); m.box(0, 1.085, -0.21, 0.03, 0.05, 0.02, RUBBER); }
    sailsOf(c, tailOf(c));
  },
};
