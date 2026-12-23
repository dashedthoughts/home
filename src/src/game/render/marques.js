// Four more cars for the garage, all our own: an eighties twelve with blades down its sides, a hybrid with the air running through
// it, a nineties twin turbo on a tuner's diet, and a northern one with a visor for a windscreen (marques/skadi.js). An era each, never a maker.
//
// Each spec is the same curves as the others in vehicles.js plus:  cut(z, H, y) = how deep the flank is cut in there, metres
// rake(z, y) = how far a point near the nose or the tail leans back or forward
// dip(z, a) = how far the deck drops, a = 0 on the centre line to 1 at the edge · zs = extra stations where the shape turns fast
// wrR, twR, archR = the rear axle's own sizes · poke, camber = how the wheels sit, front and rear · sz, seatUp = where the seats are
// visor = no painted pillars, rails or roof panel from the shared builder: faces(c) lays the roof and the engine cover round the glass itself
// faces(c) = everything laid on the body. Forward is -z, right is +x, metres. seat = what the cabin in cockpit.js needs.
import { clamp, ss, mix, gauss, cut, belt, corner, plate, foil, round, pipe, tag, mirror } from './marques/tools.js';
import { skadi, fork } from './marques/skadi.js';
export { tag };

// ---------------------------------------------------------------- VESPERA 12
// The LOOK was asked for by the owner, three times; how it DRIVES stays locked, every number of it in config.js, its wheels and where they stand, and
// the driver's seat. test/cars.test.mjs holds those (DRIVE).
// The eighties twelve everybody drew on their school books: a flat nose that drops to a full width black grille, a low square cabin set far
// forward, five straight strakes that leave the door skin behind and run into a black mouth, hips a hand wider than the shoulders, two thin
// sails either side of a slatted deck, and a blind across the whole tail with the lamps behind it. Proportion and mood only: every part is ours.
const vLo = (z) => mix(0.368, 0.33, ss(-0.8, 0.8, z)), vHi = (z) => mix(0.632, 0.742, clamp((z + 0.8) / 1.6, 0, 1)), vIn = (y) => -0.79 + (y - 0.36) * 0.3; // the channel: its bottom, its top, and where it starts at a height
const vespera = {
  L: 4.46, wr: 0.305, wrR: 0.34, zf: -1.29, zr: 1.26, tw: 0.225, twR: 0.33, arch: 0.338, archR: 0.375, sill: 0.15, tail0: 0.33, floor1: 0.16, nose0: 0.165, lip: 0.012, snout: 0.012,
  hw: [[-2.23, 0.785], [-2.18, 0.826], [-2.0, 0.862], [-1.6, 0.89], [-1.29, 0.9], [-0.9, 0.882], [-0.5, 0.884], [-0.1, 0.917], [0.4, 0.961], [0.8, 0.996], [1.0, 1.013], [1.26, 1.02], [1.75, 1.01], [2.08, 0.985], [2.18, 0.96], [2.23, 0.915]],
  ys: [[-2.23, 0.494], [-2.1, 0.55], [-1.7, 0.638], [-1.29, 0.704], [-0.9, 0.746], [-0.5, 0.774], [0.1, 0.812], [0.7, 0.848], [1.15, 0.862], [1.55, 0.86], [1.95, 0.843], [2.23, 0.822]],
  yc: [[-2.23, 0.494], [-2.1, 0.54], [-1.7, 0.62], [-1.29, 0.684], [-0.95, 0.73], [-0.5, 0.772], [0.6, 0.83], [1.1, 0.84], [2.23, 0.812]],
  // the whole front leans: the bumper is the furthest forward, the grille and the edge of the bonnet lie back from it, the chin tucks under. The tail tucks under too
  rake: (z, y) => (z < -1.7 ? (0.062 * Math.max(0, (y - 0.3) / 0.2) ** 1.3 + 0.05 * Math.max(0, (0.26 - y) / 0.1)) * (1 - ss(-2.23, -1.72, z)) : z > 1.75 ? -(0.075 * (1 - ss(0.33, 0.46, y)) + 0.02 * ss(0.5, 0.78, y)) * ss(1.75, 2.23, z) : 0),
  prof: [[0, 0.055], [0.1, 0.018], [0.35, 0.0], [0.62, 0.0], [0.86, 0.014], [0.955, 0.026], [1, 0.044]], scallop: 0, bulge: 0.085, bulgeR: 0.03, peak: 0.22,
  zs: [-0.82, -0.78, -0.72, -0.64, 0.735, 0.752, 0.765, 0.78, 0.795, 0.81],
  cut: (z, H, y) => (0.03 * ss(-0.8, -0.66, z) + 0.09 * ss(-0.5, 0.6, z)) * (1 - ss(0.768, 0.797, z)) * ss(vLo(z) - 0.02, vLo(z) + 0.008, y) * (1 - ss(vHi(z) - 0.008, vHi(z) + 0.018, y)), rows: (z) => [vLo(z) - 0.02, vLo(z) + 0.008, vHi(z) - 0.008, vHi(z) + 0.018],
  roof: [[-1.0, 0.715], [-0.55, 0.893], [-0.2, 1.03], [-0.03, 1.076], [0.16, 1.092], [0.4, 1.088], [0.56, 1.066], [0.7, 1.0], [0.92, 0.85]],
  cab: [[-1.0, 0.69], [-0.7, 0.735], [-0.2, 0.755], [0.4, 0.755], [0.7, 0.735], [0.92, 0.69]], cz: [-1.0, 0.92], tumble: 0.25, square: 0.5, crown: 0.52, // crown = how square the shoulders of the glass are
  rail: 0.8, railAt: (z) => mix(0.13, 0.8, clamp((z + 0.98) / 0.84, 0, 1)), screen: [-0.96, -0.1], roofPanel: [-0.05, 0.56], style: 'marque', wheel: 'five', rim: 0.71, sz: -0.12, mirrors: true, poke: [0.012, 0.012], amber: true,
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
      corner(c, -1, 0.166, 0.2, TRIM, 4); corner(c, -1, g0, g1, RUBBER, 4); corner(c, 1, 0.332, 0.402, TRIM, 4);
      // the line that ties it all together: the foot of the grille runs back to the front wheel, the foot of the blind from the back wheel to the tail
      if (mid) { belt(c, Z0 + 0.07, -1.64, at(g0), at(g0 + 0.008), RUBBER, 0.004, 14); belt(c, 1.642, Z1 - 0.04, at(0.504), at(0.512), RUBBER, 0.004, 14); }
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
      belt(c, Z0, -1.642, c.low, at(0.2), TRIM, 0.007, 14, 5); belt(c, 1.642, Z1, c.low, (z) => c.low(z) + 0.072, TRIM, 0.006, 12, 5);
      if (mid) { cut(c, Sd, [-0.87, 0.1], [-0.8, 0.995], [0.007, 0], 12); cut(c, Sd, [0.385, 0.885], [0.39, 0.995], [0.007, 0], 3); cut(c, Sd, [0.36, 0.1], [0.365, 0.225], [0.007, 0], 3); }
      m.patch(Sd, [on(0.12, 0.768), on(0.27, 0.776), on(0.27, 0.793), on(0.12, 0.785)], TRIM, 0.006, 3, 2); m.patch(Sd, [on(2.03, 0.6), on(2.13, 0.6), on(2.13, 0.632), on(2.03, 0.632)], RED, 0.005, 3, 2); m.patch(Sd, [on(-1.82, 0.4), on(-1.73, 0.4), on(-1.73, 0.428), on(-1.82, 0.428)], AMBER, 0.005, 3, 2);
      // glasshouse: an upright black pillar, a small quarter light behind it, then the sail. Outside it carries the line of the glass on to the hip, inside it drops to the deck
      m.patch(canopy, [[0.34, 0.06], [0.44, 0.06], [0.41, S.rail], [0.33, S.rail]], TRIM, 0.006, 4, 6);
      const top = c.curve([[0.3, 1.043], [0.56, 1.03], [1.1, 0.954], [1.6, 0.89], [2.08, 0.828]]), ox = c.curve([[0.3, 0.752], [0.8, 0.768], [2.0, 0.836]]), tx = c.curve([[0.3, 0.548], [0.62, 0.572], [1.2, 0.65], [2.0, 0.78]]), wd = (z) => mix(0.05, 0.06, ss(0.4, 1.5, z)) * (1 - 0.75 * ss(1.6, 2.08, z)), zz = lin(0.42, 2.08, hi ? 20 : 8), fl = (z, x) => deck(z, x / (c.hw(z) - 0.044))[1] - 0.012, out = (z, t) => [mix(ox(z), tx(z), Math.max(0, t) ** 1.15), mix(fl(z, ox(z)), top(z), t), z];
      m.surf(out, zz, hi ? [0, 0.33, 0.67, 1] : [0, 0.5, 1], PAINT); m.surf((z, t) => [tx(z) - wd(z) * t, top(z) + 0.005 * Math.sin(Math.PI * t), z], zz, [0, 0.5, 1], PAINT); m.surf((z, t) => { const x = tx(z) - wd(z) - 0.02 * t; return [x, mix(top(z), fl(z, x), t), z]; }, zz, [0, 1], PAINT); m.surf((t, k) => { const p = out(2.08, t); return [p[0] - k * wd(2.08), p[1], p[2]]; }, [0, 1], [0, 1], PAINT);
      m.patch(out, [[0.422, 0.1], [0.98, 0.12], [0.62, 0.85], [0.422, 0.85]], LENS, 0.007, 6, 4, new c.THREE.Vector3(1, 0, 0));
      // mirrors: a square-shouldered box on a black foot, close in, where the glass starts
      { const z = -0.5, X = c.hw(z) + 0.03, Y = c.ys(z) + 0.108, ring = [[-0.09, 0.034], [-0.078, 0.044], [0.062, 0.049], [0.084, 0.032], [0.084, -0.034], [0.068, -0.045], [-0.078, -0.043], [-0.09, -0.034], [-0.09, 0.034]];
        const R = (t, i) => { const q = ring[clamp(Math.round(i), 0, 8)], k = 1 - 0.42 * Math.max(0, t) ** 2.2; return [X + q[0] * k - 0.018 * t, Y + q[1] * k - 0.006 * t, z + 0.05 - 0.135 * t]; }; // a square-shouldered shell, narrower at the front
        for (let i = 0; i < 8; i++) m.surf((t, j) => { const a = R(t, i), b2 = R(t, i + 1); return [mix(a[0], b2[0], j), mix(a[1], b2[1], j), a[2]]; }, hi ? [0, 0.4, 0.75, 1] : [0, 1], [0, 1], PAINT); m.surf((i, r) => { const p = R(1, i); return [mix(X - 0.018, p[0], r), mix(Y - 0.006, p[1], r), p[2]]; }, lin(0, 8, 9), [0, 1], PAINT);
        m.surf((i, r) => { const p = R(0, i); return [mix(X, p[0], r), mix(Y, p[1], r), p[2] - 0.006]; }, lin(0, 8, 9), [0, 0.96], LENS); m.box(X - 0.075, Y - 0.075, z - 0.01, 0.13, 0.06, 0.075, TRIM, { rz: 0.35 }); }
      // behind the blind: one wide lamp each side, in three panes
      for (const [a, b] of [[0.38, 0.56], [0.572, 0.752], [0.764, 0.955]]) m.patch(tail, [[a, tv(0.545)], [b, tv(0.545)], [b, tv(0.735)], [a, tv(0.735)]], TAIL, hi ? 0.012 : 0.022, 3, hi ? 2 : 3); lamps.tail.push(tail(0.68, tv(0.64)));
      for (const u of [0.47, 0.575]) { const p = tail(u, 0.03); pipe(c, p[0], p[1] + 0.004, p[2] + 0.075, 0.04, 0.16); } { const p = tail(0.52, 0.03); lamps.pipe.push([p[0], p[1] + 0.004, p[2] + 0.16], [-p[0], p[1] + 0.004, p[2] + 0.16]); }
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
    // the tail: a black panel the whole width, thin slats right across it and the lamps behind them, a bar of paint above and one below, then a black valance
    m.patch(tail, [[-0.985, tv(0.512)], [0.985, tv(0.512)], [0.985, tv(0.768)], [-0.985, tv(0.768)]], RUBBER, 0.007, 14, hi ? 3 : 6);
    const ns = hi ? 8 : 5; for (let k = 0; k < ns; k++) { const y = 0.522 + (k * 0.236) / (ns - 1); m.surf((u, t) => { const p = tail(u * 0.968, tv(y)); return [p[0], y + (t < 0.5 ? 0.0062 : -0.0062), p[2] + (t < 0.25 || t > 0.75 ? 0.004 : 0.034)]; }, lin(-1, 1, 13), [0, 0.3, 0.7, 1], RUBBER); }
    m.patch(tail, [[-0.99, 0], [0.99, 0], [0.995, tv(0.402)], [-0.995, tv(0.402)]], TRIM, 0.008, 14, 5);
    // the edge of the deck: a crisp lip that shades the blind
    const lip = (u, t) => { const p = deck(Z1, u * 0.985); return [p[0], p[1] + 0.004 + 0.008 * t * t, p[2] - 0.12 * (1 - t) + 0.026 * t]; }; m.surf(lip, lin(-1, 1, 13), [0, 0.5, 1], PAINT); m.surf((u, t) => { const p = lip(u, 1); return [p[0], p[1] - 0.026 * t, p[2] - 0.014 * t]; }, lin(-1, 1, 13), [0, 1], PAINT);
    { const p = tail(0, tv(0.452)); tag(c, [0, p[1], p[2] + 0.014], 1, 'VES-12', 0.34, 0.088, 0.0075); }
    // the deck between the sails: flat, black, slatted from the back glass to the tail
    m.patch(deck, [[0.86, -0.585], [2.0, -0.63], [2.0, 0.63], [0.86, 0.585]], RUBBER, 0.004, 5, 5); // a black margin round the slats, or their ends saw into the paint
    for (let k = 0; k < (hi ? 11 : 5); k++) { const z = 0.93 + k * (hi ? 0.095 : 0.2), w = mix(0.545, 0.59, (z - 1) / 0.95); m.surf((u, t) => { const p = deck(z + 0.055 * t, u * w); return [p[0], p[1] + 0.007 + 0.015 * t, p[2]]; }, lin(-1, 1, 5), [0, 1], TRIM); m.surf((u, t) => { const p = deck(z + 0.055, u * w); return [p[0], p[1] + 0.022 - 0.018 * t, p[2]]; }, lin(-1, 1, 5), [0, 1], TRIM); }
  },
};

// ---------------------------------------------------------------- TENRAI HX
// A drop of glass set far forward, and round it a body with holes in it: air goes in at the nose and out over the bonnet, in at the
// door and out through the tail. Two struts bridge from the roof to the hips with daylight under them.
const tLo = (z) => mix(0.3, 0.3, ss(-0.8, 0.8, z)), tHi = (z) => mix(0.52, 0.795, ss(-0.75, 0.5, z));
const tSlot = (a) => -1.9 + 0.6 * a * a; // the slot in the bonnet: where its front lip ends, swept back like the leading edge of a wing
const tenrai = {
  L: 4.6, wr: 0.335, wrR: 0.352, zf: -1.36, zr: 1.27, tw: 0.25, twR: 0.335, arch: 0.368, archR: 0.386, sill: 0.13, tail0: 0.44, floor1: 0.24, nose0: 0.114, snout: -0.055, lip: 0.016,
  hw: [[-2.3, 0.7], [-2.25, 0.79], [-2.12, 0.87], [-1.8, 0.95], [-1.36, 0.985], [-0.95, 0.955], [-0.5, 0.89], [0, 0.9], [0.55, 0.97], [0.95, 1.0], [1.27, 1.005], [1.8, 0.965], [2.12, 0.88], [2.25, 0.8], [2.3, 0.72]],
  ys: [[-2.3, 0.405], [-2.05, 0.548], [-1.72, 0.7], [-1.36, 0.775], [-1.0, 0.75], [-0.4, 0.725], [0.2, 0.775], [0.8, 0.865], [1.27, 0.91], [1.8, 0.895], [2.3, 0.84]],
  yc: [[-2.3, 0.312], [-1.9, 0.44], [-1.5, 0.564], [-1.2, 0.648], [-1.0, 0.692], [-0.6, 0.77], [0.4, 0.83], [1.0, 0.8], [1.6, 0.775], [2.3, 0.8]],
  prof: [[0, 0.085], [0.08, 0.035], [0.3, 0.012], [0.55, 0], [0.8, 0.012], [0.92, 0.04], [1, 0.095]], scallop: 0, bulge: 0.13, bulgeR: 0.09, peak: 0.36,
  zs: [-1.9, -1.885, -1.42, -0.95, -0.9, -0.85, -0.75, -0.65, 0.78, 0.8, 0.82, 0.84, 0.86],
  cut: (z, H, y) => 0.2 * ss(-0.9, 0.2, z) * (1 - ss(0.815, 0.862, z)) * ss(tLo(z) - 0.035, tLo(z) + 0.05, y) * (1 - ss(tHi(z) - 0.05, tHi(z) + 0.02, y))
    + 0.095 * (z > -1.02 ? 1 - ss(-0.95, -0.7, z) : 0) * ss(0.2, 0.25, y) * (1 - ss(0.56, 0.64, y)), rows: // the second: where the front wheel breathes out
    (z) => [tLo(z) - 0.035, tLo(z) + 0.05, tHi(z) - 0.05, tHi(z) + 0.02],
  dip: (z, a) => 0.075 * ss(tSlot(a) - 0.05, tSlot(a) - 0.012, z) * (1 - ss(tSlot(a) + 0.03, tSlot(a) + 0.42, z)) * (1 - ss(0.34, 0.54, a)) + // the nose duct comes out behind a sharp lip, and the bonnet climbs back to its own line
    0.17 * gauss(a - 0.62, 0.17) * ss(0.05, 0.7, z) * (1 - 0.55 * ss(1.6, 2.2, z)),
  roof: [[-1.2, 0.67], [-0.8, 0.85], [-0.4, 1.01], [0, 1.092], [0.28, 1.1], [0.7, 1.05], [1.1, 0.965], [1.62, 0.84]],
  cab: [[-1.2, 0.5], [-0.9, 0.62], [-0.4, 0.715], [0, 0.715], [0.4, 0.62], [0.8, 0.45], [1.2, 0.29], [1.62, 0.15]], cz: [-1.2, 1.62], tumble: 0.25, square: 0.32,
  rail: 0.9, railAt: (z) => mix(0.2, 0.9, clamp((z + 1.18) / 1.0, 0, 1)), screen: [-1.14, -0.2], roofPanel: [-0.14, 0.62], roofSlot: 2, style: 'marque', wheel: 'blade', sz: -0.2, mirrors: true, wing: { at: [0, 0.9, 1.95], rise: 0.13, tilt: [-0.1, -0.98] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.64, -0.2], tilt: 0.38, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  faces(c) {
    const { m, aero, stay, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LINE, LENS, RED, CALIPER } = c;
    // THE FRONT, from the road up. A flat splitter with a real edge to it, standing out from under the nose; above it a sharp leading edge, low in the middle, and the face
    // set back in its shade. Air has three ways in and three ways out: the middle mouth cools the car and comes out of the slot in the bonnet, each corner duct feeds the
    // wheel and leaves behind it, and what goes under the splitter runs the length of the floor to the fins at the back
    c.slab(m, (x) => c.plan(x) - 0.062, 0.92, 0.088, 0.024, 0.85, TRIM, 0, S.zf - S.arch - 0.012);
    m.patch(nose, [[-0.53, 0.04], [0.53, 0.04], [0.4, 0.74], [-0.4, 0.74]], RUBBER, 0.005, 12, 5); if (hi) for (const v of [0.26, 0.5]) m.surf((u, t) => { const p = nose(u * (0.49 - 0.18 * v), v + 0.05 * t); return [p[0], p[1], p[2] - 0.008 - 0.022 * (1 - t)]; }, lin(-1, 1, 8), [0, 1], TRIM); // the coolers, two vanes across them
    m.mirrorX(() => {
      m.surf((u, v) => { const p = nose(mix(0.69, 0.56, v) + (1 - mix(0.69, 0.56, v)) * u, mix(0.04, 0.8, v)); return [p[0] + 0.01 * u ** 4, p[1], p[2] - 0.007 - 0.004 * u]; }, hi ? [0, 0.2, 0.4, 0.6, 0.75, 0.85, 0.93, 1] : [0, 0.4, 0.75, 1], lin(0, 1, hi ? 9 : 5), RUBBER); belt(c, Z0, -2.13, (z) => c.low(z) + 0.012, (z) => mix(0.35, 0.27, (z - Z0) / 0.17), RUBBER, 0.01, 6, hi ? 9 : 5); // the corner duct runs round on to the flank
      corner(c, -1, c.low(Z0) + 0.012, 0.35, RUBBER, 9);
      belt(c, -2.13, -1.735, c.low, (z) => c.low(z) + 0.045, TRIM, 0.006, 6, 4); // and the floor shows below it
      // the lamp: the tail's own line, seen from the front. Level under the leading edge, a kick up at the corner, then back along the wing the way the air goes, to a point
      const vAt = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const v = (a + b) / 2; if (nose(u, v)[1] < y) a = v; else b = v; } return (a + b) / 2; }, kick = (u) => 0.02 * Math.log(1 + Math.exp(Math.min(40, (u - 0.74) / 0.02)));
      const at = (s, dy, off) => { const k = clamp(s - 1, 0, 1), u = Math.min(s, 1), y = 0.283 + 0.24 * kick(u) + 0.235 * k + dy * (1 - k * k), z = mix(Z0, -1.86, k), p = s <= 1 ? nose(u, vAt(u, y)) : Sd(z, c.hAt(z, y)); return [p[0] + off * (s <= 1 ? 0.5 * u ** 8 : 1), p[1], p[2] - off * (1 - k)]; };
      const band = (lo, up, off, slot) => { for (const q of [hi ? [0.6, 0.66, 0.7, 0.74, 0.78, 0.84, 0.92, 1] : [0.6, 0.72, 0.8, 1], lin(1, 2, hi ? 9 : 4)]) m.surf((s, t) => at(s, mix(lo, up, t), off), q, [0, 1], slot); };
      band(-0.022, 0.02, hi ? 0.01 : 0.016, TRIM); band(-0.0075, 0.0075, hi ? 0.015 : 0.024, DRL);
      if (mid) for (const u of [0.7, 0.785, 0.87]) { const p = nose(u, vAt(u, 0.243)); m.box(p[0], 0.243, p[2] - 0.012, 0.042, 0.02, 0.02, HEAD, { ry: -0.3 }); } { const p = nose(0.785, vAt(0.785, 0.243)); lamps.head.push([p[0], 0.35, p[2] - 0.02]); lamps.halo = 0.5; } // where its glow hangs: a little over the lamp, clear of the road
      // the slot in the bonnet, under a lip that shades it
      m.surf((t, u) => { const p = deck(tSlot(u) - 0.02 + 0.36 * t, u); return [p[0], p[1] + (hi ? 0.01 : 0.024), p[2]]; }, lin(0, 1, hi ? 10 : 5), hi ? [0, 0.1, 0.2, 0.3, 0.36, 0.42, 0.47] : [0, 0.17, 0.33, 0.47], RUBBER);
      { const L = (t, u) => { const p = deck(tSlot(u) - 0.12, u), q = deck(tSlot(u) - 0.2, u), d = (p[1] - q[1]) / (p[2] - q[2]); return [p[0], p[1] + 0.001 + d * 0.135 * t + 0.009 * t, p[2] + 0.135 * t]; }; m.surf(L, [0, 0.5, 1], lin(0, 0.475, hi ? 8 : 4), PAINT); m.surf((k, u) => { const p = L(1, u); return [p[0], p[1] - 0.018 * k, p[2] - 0.01 * k]; }, [0, 1], lin(0, 0.475, hi ? 8 : 4), PAINT); }
      for (const wall of [0, 1]) m.surf((t, u) => { const z = tSlot(0) - 0.04 + 0.45 * t, w = 0.05 - 0.034 * t; return [wall ? w : w * u, deck(z, 0)[1] + S.dip(z, 0) + 0.008 - (wall ? 0.004 + 0.086 * u : 0.004 * u * u), z]; }, lin(0, 1, hi ? 8 : 4), [0, 1], PAINT); // a spine down the middle parts the two streams
      if (hi) m.surf((t, u) => { const z = tSlot(u) + 0.13 + 0.045 * t; return [deck(z, u)[0], deck(z, u)[1] + S.dip(z, u) * (0.62 + 0.3 * t), z]; }, [0, 0.5, 1], lin(0.05, 0.46, 7), PAINT); // and a vane across each half turns the air up and over the glass
      // the top of the arch cut into slats, level with the paint: the pressure the wheel pumps up gets out here
      for (let k = 0; k < (hi ? 5 : 2); k++) { const d = hi ? 0.066 : 0.15, z = -1.53 + k * d; m.patch(deck, [[z, 0.7], [z + d * 0.55, 0.7], [z + d * 0.55 + 0.012, 0.9], [z + 0.012, 0.9]], RUBBER, 0.004, 2, 3); }
      // the tunnel along the door, a floating rail across its mouth, the live line inside
      m.surf((z, t) => { const y = mix(tLo(z) + 0.035, tHi(z) - 0.03, 0.45 + (t - 0.45) * Math.max(0, ss(-0.55, 0.12, z)) ** 0.8), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.003, y, z]; }, lin(-0.53, 0.845, hi ? 26 : 8), lin(0, 1, hi ? 9 : 4), RUBBER);
      m.surf((z, t) => { const y = mix(tLo(z) + 0.09, tLo(z) + 0.105, t), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.006, y, z]; }, lin(-0.42, 0.8, hi ? 26 : 8), [0, 1], LINE);
      m.tube([[c.hw(-0.86) - 0.03, 0.42, -0.86, 0.012, 0.02], [c.hw(-0.5) + 0.028, 0.4, -0.5, 0.016, 0.045], [c.hw(0.1) + 0.05, 0.43, 0.1, 0.016, 0.055], [c.hw(0.6) + 0.024, 0.53, 0.6, 0.015, 0.05], [c.hw(0.9) - 0.03, 0.62, 0.92, 0.012, 0.03]], PAINT, hi ? 18 : 8, hi ? 10 : 6, 0.7);
      m.tube([[c.hw(-0.95) - 0.05, 0.102, -0.95, 0.09, 0.012], [c.hw(0) + 0.03, 0.102, 0, 0.1, 0.012], [c.hw(0.88) - 0.0, 0.102, 0.86, 0.09, 0.012]], TRIM, 10, 6); m.patch(Sd, [[-0.96, 0.0], [0.86, 0.0], [0.86, 0.16], [-0.96, 0.12]], TRIM, 0.004, 20, 3);
      if (mid) { cut(c, Sd, [-0.78, 0.13], [-0.66, 0.995], [0.007, 0], 16); cut(c, Sd, [0.3, 0.8], [0.4, 0.995], [0.007, 0], 5); cut(c, deck, [-1.24, 0.0], [-1.1, 0.62], [0.008, 0], 10); }
      { const end = (t) => mix(-0.835, -0.765, t), Y = (k, t) => mix(0.23, 0.605 - 0.045 * k, t); m.surf((k, t) => { const z = mix(-0.988, end(t), k), y = Y(k, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.004 : 0.01), y, z]; }, lin(0, 1, 5), lin(0, 1, hi ? 7 : 4), RUBBER);
        for (const v of hi ? [0.32, 0.62] : [0.5]) m.surf((k, t) => { const z = mix(-0.985, end(v) + 0.02, k), y = Y(k, v) + 0.012 * t + 0.03 * k; return [c.skin(z, c.hAt(z, y))[0] - 0.01 - 0.035 * t, y, z]; }, lin(0, 1, 4), [0, 1], TRIM); } // the way out behind the wheel: its back edge leans with the door line, vanes across it
      // struts: from the roof edge out to the hip, clear of the deck
      { const r0 = canopy(0.34, S.rail - 0.1), h1 = deck(1.62, 0.8), w = 0.11, T = (t, u, k) => { const z = mix(0.3, 1.66, t), bow = Math.sin(Math.PI * t) * 0.055; return [mix(r0[0], h1[0], Math.max(0, t) ** 1.25) + (u - 0.5) * mix(w, 0.16, t), mix(r0[1] - 0.012, h1[1] + 0.004, t) + bow - k * 0.02 + 0.012 * (1 - (2 * u - 1) ** 2), z]; };
        const tt = lin(0, 1, hi ? 18 : 8); m.surf((t, u) => T(t, u, 0), tt, lin(0, 1, 5), PAINT); m.surf((t, u) => T(t, u, 1), tt, [0, 1], TRIM); for (const u of [0, 1]) m.surf((t, k) => T(t, u, k), tt, [0, 1], PAINT); }
      m.patch(deck, [[0.55, 0.5], [2.1, 0.46], [2.1, 0.76], [0.5, 0.74]], TRIM, 0.004, 18, 7); // the floor of the channel beside the glass
      if (hi) for (let k = 0; k < 6; k++) m.surf((u, t) => { const p = deck(1.0 + k * 0.17 + 0.08 * t, u); return [p[0], p[1] + 0.008 + 0.024 * t, p[2]]; }, lin(0.5, 0.74, 5), [0, 1], RUBBER);
      // glasshouse: dark all round
      m.patch(canopy, [[0.36, 0.05], [0.56, 0.05], [0.44, S.rail], [0.3, S.rail]], TRIM, 0.006, 4, 6); m.patch(canopy, [[0.7, 0.05], [1.58, 0.05], [1.56, S.rail], [0.66, S.rail]], TRIM, 0.006, 8, 6);
      mirror(c, -0.74, { y: 0.15, x: 0.12, w: 0.1, h: 0.04 });
      // the tail lamp: ONE line of light either side of the pipes, dead level, that kicks up over the hip and runs out to a point on the flank.
      // Heights are in metres, so it stays straight while the bodywork above it rolls. A bright core in fluted red glass, in a smoked black channel
      { const vAt = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 13; i++) { const v = (a + b) / 2; if (tail(u, v)[1] < y) a = v; else b = v; } return (a + b) / 2; }, bend = (u) => 0.022 * Math.log(1 + Math.exp(Math.min(40, (u - 0.7) / 0.022)));
        const at = (s, dy, off) => { // s 0..1 from the middle to the corner, 1..2 along the flank
          const k = clamp(s - 1, 0, 1), u = Math.min(s, 1), y = 0.684 + 0.4 * bend(u) + 0.026 * k + dy * (1 - k * k), z = mix(Z1, 1.84, k), p = s <= 1 ? tail(u, vAt(u, y)) : Sd(z, c.hAt(z, y)), o = mix(0.6 * u ** 8, 1, ss(0, 0.4, k)), d = Math.hypot(1, o); return [p[0] + (off * o) / d, p[1], p[2] + (off * (1 - 0.8 * ss(0, 0.4, k))) / d]; };
        const n = hi ? [...lin(0.215, 0.64, 7), ...lin(0.66, 0.76, 6), ...lin(0.8, 1, 7)] : [0.215, 0.62, 0.69, 0.74, 0.88, 1], f = lin(1, 2, hi ? 9 : 4);
        const band = (lo, up, off, slot, crown = 0) => { for (const q of [n, f]) m.surf((s, t) => at(s, mix(lo, up, t), off + crown * (1 - (2 * t - 1) ** 2)), q, crown && hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 1], slot); };
        band(-0.044, 0.04, 0.02, LENS); band(-0.031, 0.03, 0.025, RED); band(-0.0145, 0.0135, 0.029, TAIL, 0.008);
        if (hi) for (let k = 0; k < 66; k++) { const s0 = 0.232 + k * 0.0195; m.surf((i, t) => at(s0 + 0.0085 * i + 0.009 * t, mix(-0.031, 0.03, t), 0.0265), [0, 1], [0, 1], CALIPER); } }
      { const p = tail(0.115, 0.7); pipe(c, p[0], p[1], p[2] + 0.0, 0.066, 0.13); lamps.pipe.push([p[0], p[1], p[2] + 0.06], [-p[0], p[1], p[2] + 0.06]); } lamps.tail.push(tail(0.8, 0.8));
      for (const u of [0.14, 0.38, 0.62, 0.86]) { const p = tail(u, 0); plate(c, m, p[0], [[Z1 - 0.62, 0.16], [Z1 + 0.02, 0.24], [Z1 + 0.05, 0.42], [Z1 - 0.1, 0.46], [Z1 - 0.62, 0.2]], 0.012, TRIM); }
    });
    m.patch(tail, [[-0.97, 0], [0.97, 0], [0.93, 0.8], [-0.93, 0.8]], RUBBER, 0.012, 20, 6); if (hi) for (let k = 0; k < 2; k++) m.patch(tail, [[-0.9, 0.36 + k * 0.1], [0.9, 0.36 + k * 0.1], [0.9, 0.375 + k * 0.1], [-0.9, 0.375 + k * 0.1]], TRIM, 0.022, 16, 2);
    { const p = tail(0, 0.27); tag(c, [0, p[1], p[2] + 0.05], 1, 'TNR-01', 0.32); }
    // a spine from the roof to the tail
    m.surf((z, t) => { const h = 0.05 * ss(0.62, 1.0, z) * (1 - 0.4 * ss(1.7, 2.15, z)), y = Math.max(z < 1.6 ? c.roof(z) : 0, deck(z, 0)[1]); return [0.012 * (1 - 2 * Math.abs(t)) * 0 + (t * 0.02) * (1 - 0.6 * (1 - Math.abs(t))), y - 0.02 + (h + 0.02) * (1 - Math.abs(t)), z]; }, lin(0.62, 2.16, hi ? 18 : 8), [-1, -0.2, 0, 0.2, 1], PAINT);
    // the wing that moves: its own part, hinged where it stands
    foil(c, aero, { half: 0.79, y: (x) => 0.035 - 0.02 * x * x, z: (x) => 0.03 - 0.05 * x * x, chord: 0.3, th: 0.02, camber: 0.022, slot: PAINT, tilt: 0.05 }); aero.surf((x, t) => [x * 0.77, 0.062 - 0.02 * x * x, 0.155 - 0.05 * x * x + 0.018 * t], lin(-1, 1, 11), [0, 1], TAIL);
    (hi ? stay : aero).mirrorX(() => { (hi ? stay : aero).box(0.42, -0.17, 0.0, 0.02, 0.4, 0.07, TRIM); }); /* legs of their own only where you see them */ aero.mirrorX(() => { aero.box(0.792, 0.02, 0.0, 0.012, 0.075, 0.32, TRIM); });
  },
};

// ---------------------------------------------------------------- RYUSEI TT
// Soft shoulders, a long bonnet, a round glasshouse, and everything a tuner bolts to one: a mouth full of cooler, canards, skirts,
// a slotted bonnet and one big wing on swan necks.
const ryusei = {
  L: 4.5, wr: 0.335, wrR: 0.342, zf: -1.35, zr: 1.2, tw: 0.25, twR: 0.29, arch: 0.372, archR: 0.38, sill: 0.15, tail0: 0.3, floor1: 0.15, nose0: 0.14, lip: 0.02,
  hw: [[-2.25, 0.58], [-2.2, 0.72], [-2.02, 0.855], [-1.75, 0.92], [-1.35, 0.95], [-0.93, 0.9], [-0.3, 0.858], [0.35, 0.868], [0.78, 0.925], [1.2, 0.97], [1.62, 0.94], [2.0, 0.865], [2.17, 0.77], [2.25, 0.66]],
  ys: [[-2.25, 0.55], [-2.0, 0.645], [-1.7, 0.745], [-1.35, 0.8], [-0.8, 0.805], [0, 0.84], [0.8, 0.905], [1.2, 0.925], [1.8, 0.92], [2.25, 0.875]],
  yc: [[-2.25, 0.56], [-1.9, 0.655], [-1.35, 0.775], [-0.85, 0.865], [-0.4, 0.9], [0.6, 0.93], [1.6, 0.965], [2.05, 0.985], [2.25, 0.95]],
  prof: [[0, 0.075], [0.13, 0.025], [0.38, 0.0], [0.62, 0.0], [0.8, 0.02], [0.92, 0.055], [1, 0.11]], scallop: 0.022, bulge: 0.2, bulgeR: 0.13, peak: 0.34,
  zs: [0.56, 0.62, 0.7, 0.76],
  cut: (z, H) => 0.05 * ss(0.38, 0.72, z) * (1 - ss(0.755, 0.81, z)) * ss(0.4, 0.5, H) * (1 - ss(0.74, 0.84, H)),
  dip: (z, a) => -0.028 * gauss(a, 0.26) * ss(-2.0, -1.5, z) * (1 - ss(-1.0, -0.7, z)),
  roof: [[-0.8, 0.865], [-0.52, 0.99], [-0.15, 1.145], [0.12, 1.212], [0.42, 1.23], [0.8, 1.195], [1.2, 1.105], [1.6, 1.01], [1.92, 0.955]],
  cab: [[-0.8, 0.62], [-0.45, 0.705], [0.05, 0.735], [0.55, 0.722], [1.05, 0.65], [1.55, 0.52], [1.92, 0.4]], cz: [-0.8, 1.92], tumble: 0.21, square: 0.36,
  rail: 0.9, screen: [-0.75, -0.02], roofPanel: [0.04, 0.95], style: 'marque', wheel: 'star', mirrors: true, poke: [0.014, 0.014], camber: [0.025, 0.02], seatUp: 0.06,
  seat: { eye: [0.36, 1.045, 0.35], tip: 0.12, base: [0.865, -0.77], head: [1.165, 0.0], wb: 0.74, wt: 0.6, wheel: [0.36, 0.69, -0.13], tilt: 0.38, rim: 0.178, dy: 0.1, style: 'box', cut: -0.76, roof: 1, sq: 0.55, hood: 1.12 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS } = c; void Z0;
    // a big open mouth with the cooler in it and its pipes going off either side
    m.patch(nose, [[-0.74, 0.08], [0.74, 0.08], [0.62, 0.62], [-0.62, 0.62]], RUBBER, 0.004, 18, 6); m.patch(nose, [[-0.6, 0.15], [0.6, 0.15], [0.55, 0.5], [-0.55, 0.5]], METAL, 0.01, 14, 4);
    if (hi) for (let k = 0; k < 7; k++) { const v = 0.17 + k * 0.05; m.patch(nose, [[-0.58, v], [0.58, v], [0.58, v + 0.014], [-0.58, v + 0.014]], RUBBER, 0.014, 12, 2); }
    m.patch(nose, [[-0.3, 0.74], [0.3, 0.74], [0.26, 0.84], [-0.26, 0.84]], RUBBER, 0.004, 9, 3);
    c.slab(m, (x) => c.plan(x) - 0.1, 0.92, 0.105, 0.02, 0.5, TRIM, 0, S.zf - S.arch - 0.012); c.slab(m, (x) => c.plan(x) - 0.06, 0.88, 0.16, 0.014, 0.3, STRIPE, 0, S.zf - S.arch - 0.012);
    m.mirrorX(() => {
      // slim lamps swept up into the wing: smoked glass, two small round lights, a line along the top
      m.patch(nose, [[0.48, 0.71], [1, 0.66], [1, 0.93], [0.52, 0.875]], LENS, 0.006, 10, 5); m.patch(Sd, [[-2.25, 0.665], [-2.08, 0.73], [-2.04, 0.88], [-2.25, 0.93]], LENS, 0.006, 8, 5);
      for (const [u, v, r] of [[0.66, 0.785, 0.038], [0.86, 0.79, 0.044]]) { const p = nose(u, v); m.geo(new c.THREE.TorusGeometry(r, 0.006, 6, hi ? 20 : 10).translate(p[0], p[1], p[2] - 0.012), METAL); m.ball(p[0], p[1], p[2] - 0.004, r * 0.72, r * 0.72, 0.022, HEAD, hi ? 14 : 8, hi ? 8 : 5); }
      m.patch(Sd, [[-2.2, 0.73], [-2.1, 0.76], [-2.09, 0.84], [-2.2, 0.85]], DRL, 0.01, 4, 2);
      m.patch(nose, [[0.8, 0.16], [0.99, 0.16], [0.99, 0.5], [0.76, 0.5]], RUBBER, 0.004, 5, 4); { const p = nose(0.88, 0.34); round(c, [p[0], p[1], p[2] - 0.02], 0.042, DRL, { d: -1 }); } lamps.head.push(nose(0.8, 0.78));
      // two canards on each corner
      for (const [y, l] of [[0.33, 0.3], [0.45, 0.22]]) m.surf((z, t) => { const p = Sd(z, c.hAt(z, y + (z + 1.9) * 0.18)); return [p[0] + t * 0.085 * Math.sin(Math.PI * clamp((z + 2.12) / (l + 0.02), 0, 1) ** 0.6), y + (z + 1.9) * 0.18 + t * 0.012, z]; }, lin(-2.12, -2.12 + l, hi ? 8 : 4), [0, 0.5, 1], TRIM);
      // bonnet: a black panel with slots, pins, shut lines
      m.patch(deck, [[-1.66, 0.12], [-1.2, 0.13], [-1.2, 0.4], [-1.66, 0.34]], RUBBER, 0.004, 8, 6); for (let k = 0; k < (hi ? 5 : 2); k++) { const z = -1.62 + k * (hi ? 0.09 : 0.2); m.surf((u, t) => { const p = deck(z + 0.07 * t, u); return [p[0], p[1] + 0.007 + 0.011 * t, p[2]]; }, lin(0.145, 0.33 + k * 0.012, 7), [0, 0.3, 0.6], PAINT); }
      if (mid) { cut(c, deck, [-2.02, 0.0], [-2.0, 0.66], [0.008, 0], 9); cut(c, deck, [-2.0, 0.66], [-0.86, 0.86], [0, 0.009], 14); { const p = deck(-1.9, 0.5); m.cyl(p[0], p[1] + 0.008, p[2], 0.016, 0.016, 0.014, METAL, 'y', 10); } }
      // flank: door, handle, duct ahead of the rear wheel, a deep skirt
      if (mid) { cut(c, Sd, [-0.66, 0.1], [-0.58, 0.995], [0.007, 0], 14); cut(c, Sd, [0.5, 0.1], [0.56, 0.995], [0.007, 0], 14); } m.patch(Sd, [[0.3, 0.8], [0.47, 0.8], [0.47, 0.84], [0.3, 0.84]], TRIM, 0.006, 4, 2);
      m.patch(Sd, [[0.6, 0.47], [0.79, 0.52], [0.79, 0.78], [0.66, 0.76]], RUBBER, 0.004, 5, 6); m.patch(Sd, [[-0.9, 0.42], [-0.8, 0.42], [-0.76, 0.78], [-0.88, 0.78]], RUBBER, 0.011, 6, 14); if (hi) for (let k = 0; k < 3; k++) m.patch(Sd, [[-0.888, 0.49 + k * 0.09], [-0.795, 0.5 + k * 0.09], [-0.795, 0.53 + k * 0.09], [-0.888, 0.52 + k * 0.09]], PAINT, 0.019, 4, 3);
      const sk = (z, t) => { const x = c.hw(z) + 0.03 * Math.sin(Math.PI * clamp((z + 0.98) / 1.8, 0, 1)); return [x - 0.012 + 0.03 * t * (1 - t) * 4 * 0.6, 0.095 + 0.105 * t, z]; }; m.surf(sk, lin(-0.97, 0.82, hi ? 18 : 8), lin(0, 1, 5), PAINT); m.surf((z, t) => { const p = sk(z, 0); return [p[0] + 0.05 * t - 0.03, 0.093, z]; }, lin(-0.97, 0.86, 12), [0, 1], TRIM); m.surf((z, t) => { const p = sk(z, 1); return [p[0] - 0.05 * t, p[1] + 0.012 * t, z]; }, lin(-0.97, 0.82, 12), [0, 1], PAINT); for (const z of [-0.97, 0.82]) m.surf((t, k) => { const p = sk(z, t); return [mix(p[0], c.hw(z) - 0.09, k), mix(p[1], 0.095 + 0.117 * t, k), z]; }, lin(0, 1, 5), [0, 1], PAINT);
      if (hi) m.patch(Sd, [[-0.55, 0.26], [0.46, 0.32], [0.46, 0.335], [-0.55, 0.275]], STRIPE, 0.004, 16, 2);
      // glasshouse
      m.patch(canopy, [[0.6, 0.06], [0.78, 0.06], [0.66, S.rail], [0.52, S.rail]], TRIM, 0.006, 4, 6); m.patch(canopy, [[1.12, 0.06], [1.9, 0.06], [1.86, S.rail], [1.0, S.rail]], PAINT, 0.007, 9, 6);
      mirror(c, -0.36, { y: 0.13, x: 0.075, w: 0.105, h: 0.062 });
      // tail: a smoked band with two short bars of light either side
      m.patch(Sd, [[1.98, 0.7], [2.25, 0.62], [2.25, 0.9], [2.0, 0.9]], LENS, 0.005, 7, 4); m.patch(Sd, [[2.06, 0.79], [2.25, 0.74], [2.25, 0.79], [2.06, 0.83]], TAIL, 0.01, 6, 2);
      for (const [a, b, v] of [[0.52, 0.985, 0.82], [0.6, 0.985, 0.71]]) m.patch(tail, [[a, v - 0.032], [b, v - 0.032], [b, v + 0.032], [a, v + 0.032]], TAIL, 0.019, 9, 3);
      { const p = tail(0.36, 0.765); round(c, [p[0], p[1], p[2] + 0.008], 0.032, DRL, { ring: METAL }); } lamps.tail.push(tail(0.76, 0.76));
      for (const u of [0.3, 0.58, 0.86]) { const p = tail(u, 0); plate(c, m, p[0], [[Z1 - 0.5, 0.13], [Z1 - 0.02, 0.17], [Z1 + 0.02, 0.3], [Z1 - 0.5, 0.2]], 0.012, TRIM); }
      m.patch(tail, [[0.72, 0.16], [0.9, 0.16], [0.9, 0.44], [0.76, 0.44]], RUBBER, 0.016, 4, 4);
      if (mid) { cut(c, deck, [1.98, 0.0], [1.96, 0.7], [0.008, 0], 8); }
      // swan necks: they rise from the boot and take the wing from above
      plate(c, m, 0.44, [[1.78, 0.93], [2.02, 0.93], [1.98, 1.1], [1.99, 1.28], [2.06, 1.4], [2.16, 1.425], [2.2, 1.4], [2.2, 1.385], [2.08, 1.36], [2.0, 1.25], [1.86, 1.1]].map(([z, y]) => [z, y]), 0.014, METAL);
      plate(c, m, 0.835, [[1.94, 1.26], [2.36, 1.3], [2.38, 1.44], [2.0, 1.4]], 0.014, STRIPE);
    });
    m.patch(tail, [[-1, 0.62], [1, 0.62], [1, 0.9], [-1, 0.9]], LENS, 0.011, 22, 5);
    m.patch(tail, [[-0.94, 0.02], [0.94, 0.02], [0.9, 0.2], [-0.9, 0.2]], TRIM, 0.012, 16, 4);
    { const p = tail(0, 0.46); tag(c, [0, p[1], p[2] + 0.014], 1, 'RYU-026'); }
    { const p = tail(-0.52, 0.14); pipe(c, p[0], p[1] + 0.01, p[2] + 0.06, 0.064, 0.24); lamps.pipe.push([p[0], p[1] + 0.01, p[2] + 0.18]); }
    foil(c, m, { half: 0.83, y: (x) => 1.345, z: (x) => 2.17, chord: 0.34, th: 0.026, camber: 0.045, slot: TRIM, tilt: 0.12 });
    if (hi) foil(c, m, { half: 0.82, y: () => 1.405, z: () => 2.33, chord: 0.12, th: 0.012, camber: 0.014, slot: PAINT, tilt: 0.45 });
    m.surf((u, t) => { const p = deck(Z1 - 0.16 + 0.2 * t, u * 0.94); return [p[0], p[1] + 0.006 + 0.03 * t * t, Z1 - 0.16 + 0.17 * t + S.bulgeR * (1 - u * u)]; }, lin(-1, 1, 13), lin(0, 1, 4), PAINT);
    m.surf((z, x) => { const p = canopy(z, Math.PI / 2 - x); return [p[0], p[1] + 0.004, p[2]]; }, lin(1.02, 1.8, 8), lin(-0.018, 0.018, 2), RUBBER); // a wiper's width of seam down the back glass
  },
};

export const MARQUES = { vespera, tenrai, ryusei, skadi };

/** what the cabin builder needs to seat the driver in each: the same shape as SEATS in cockpit.js */
export const COCKPITS = Object.fromEntries(Object.entries(MARQUES).map(([k, s]) => [k, s.seat]));

// ---------------------------------------------------------------- wheels: x = across, the outside face at +h
const TAU = Math.PI * 2;
export const WHEELS = {
  // a five pointed star: broad flat spokes in one face with the rim, five clear windows between them, one nut in the middle. The wide back wheel wears it deeper
  five({ m, rr, h, q, lin, lathe, RIM, TRIM, RUBBER, METAL }) {
    const R = rr * 0.87, D = h > 0.14 ? 0.05 : 0.026, n = q > 0.5 ? 7 : 3; lathe([[h - 0.001, rr], [h - 0.003, rr - 0.01], [h - 0.012, R + 0.012], [h - D, R - 0.004], [h - D - 0.03, R - 0.008]], RIM);
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * TAU, f = (t, v) => { const r = 0.02 + (R - 0.018) * t, u = (v - 0.5) * 2 * mix(0.044, 0.035, Math.min(1, Math.max(0, t) * 2.2)) * (1 + 0.75 * ss(0.7, 1, t)), x = h - D + 0.006 - 0.004 * (1 - Math.max(0, t)); return [x, Math.cos(a0) * r - Math.sin(a0) * u, Math.sin(a0) * r + Math.cos(a0) * u]; };
      m.surf(f, lin(0, 1, n), [0, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.045 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], TRIM);
    }
    m.cyl(h - D - 0.052, 0, 0, R, R, 0.006, RUBBER, 'x', q > 0.5 ? 20 : 10); m.cyl(h - D + 0.004, 0, 0, 0.044, 0.05, 0.02, RIM, 'x', 14); // dark behind the windows: this is what makes it a star m.cyl(h - D + 0.02, 0, 0, 0.022, 0.028, 0.03, METAL, 'x', 6);
  },
  // seven split blades from a small hub, dark, with a bright edge
  blade({ m, rr, h, q, lin, lathe, RIM, TRIM }) {
    lathe([[h - 0.006, rr - 0.004], [h - 0.02, rr - 0.03], [h - 0.05, rr - 0.034]], RIM);
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
      const a0 = (k / 7) * TAU, f = (t, v) => { const r = 0.036 + (rr - 0.05) * t, a = a0 + s * (0.05 + 0.13 * t * t) + 0.12 * t, u = (v - 0.5) * 0.032 * (1.25 - 0.55 * t), x = h - 0.055 + 0.044 * Math.max(0, t) ** 1.6 - 0.012 * Math.abs(v - 0.5) * 2; return [x, Math.cos(a) * r - Math.sin(a) * u, Math.sin(a) * r + Math.cos(a) * u]; };
      m.surf(f, lin(0, 1, q > 0.5 ? 8 : 3), [0, 0.5, 1], TRIM); if (q > 0.5) { m.surf((t, e) => { const p = f(t, s > 0 ? 1 : 0); return [p[0] - 0.03 * e, p[1], p[2]]; }, lin(0, 1, 6), [0, 1], TRIM); m.surf((t, e) => { const p = f(t, s > 0 ? 1 - 0.1 * e : 0.1 * e); return [p[0] + 0.002, p[1], p[2]]; }, lin(0.12, 0.98, 6), [0, 1], RIM); }
    }
    m.cyl(h - 0.036, 0, 0, 0.026, 0.044, 0.045, RIM, 'x', 12);
  },
  // six thick spokes sunk deep behind a polished lip
  star({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL }) {
    const R = rr * 0.84, D = 0.085; lathe([[h - 0.002, rr], [h - 0.006, rr - 0.014], [h - 0.05, R + 0.008], [h - D + 0.03, R], [h - D + 0.004, R - 0.004]], METAL);
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * TAU, f = (t, v) => { const r = 0.03 + (R - 0.024) * t, u = (v - 0.5) * 2 * 0.036 * (1 - 0.18 * Math.sin(Math.PI * t) + 0.3 * t ** 4), x = h - D - 0.006 + 0.03 * t * t - 0.012 * Math.abs(2 * v - 1) ** 2; return [x, Math.cos(a0) * r - Math.sin(a0) * u, Math.sin(a0) * r + Math.cos(a0) * u]; };
      m.surf(f, lin(0, 1, q > 0.5 ? 8 : 3), [0, 0.25, 0.5, 0.75, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.036 * e, p[1], p[2]]; }, lin(0, 1, 6), [0, 1], RIM);
      if (q > 0.7) { const a = a0 + Math.PI / 6; m.cyl(h - 0.034, Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), 0.007, 0.007, 0.012, TRIM, 'x', 6); }
    }
    m.cyl(h - D + 0.012, 0, 0, 0.036, 0.046, 0.05, RIM, 'x', 14); if (q > 0.7) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; m.cyl(h - D + 0.014, Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.0085, 0.0085, 0.03, TRIM, 'x', 6); }
  },
  fork, // SKADI V8, beside its drawing
};
