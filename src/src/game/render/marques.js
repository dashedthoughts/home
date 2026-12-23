// Four more cars for the garage, all our own: an eighties twelve with blades down its sides, a hybrid with the air running through
// it, a nineties twin turbo on a tuner's diet, and a light saloon with bare steel arches. An era each, never a maker.
//
// Each spec is the same curves as the others in vehicles.js plus:  cut(z, H, y) = how deep the flank is cut in there, metres
// dip(z, a) = how far the deck drops, a = 0 on the centre line to 1 at the edge · zs = extra stations where the shape turns fast
// wrR, twR, archR = the rear axle's own sizes · poke, camber = how the wheels sit, front and rear · sz, seatUp = where the seats are
// faces(c) = everything laid on the body. Forward is -z, right is +x, metres. seat = what the cabin in cockpit.js needs.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, gauss = (x, w) => Math.exp(-((x / w) ** 2));

// ---------------------------------------------------------------- small tools shared by the four
/** a shut line, or any thin strip, along a path in a surface's own parameters; d = its width in the same parameters */
const cut = (c, f, p, q, d, n = 10, slot = c.RUBBER, lift = 0.003) => c.m.patch(f, [p, q, [q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]], slot, lift, n, 2);
/** a plate standing along the car at x, cut to an outline of [z, y] points */
function plate(c, M, x, pts, th, slot, lean = 0) {
  const s = new c.THREE.Shape(pts.map(([z, y]) => new c.THREE.Vector2(z, y))), g = new c.THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 4 });
  g.applyMatrix4(new c.THREE.Matrix4().set(0, 0, 1, x - th / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); if (lean) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + (P.getY(i) - pts[0][1]) * lean); g.computeVertexNormals(); }
  return M.geo(g, slot);
}
/** a wing across the car. y(x), z(x) take -1..1 */
function foil(c, M, { half, y, z, chord, th = 0.03, camber = 0.03, slot, tilt = 0 }) {
  const T = Math.PI * 2;
  M.surf((x, a) => { const co = Math.cos(a), t = 0.5 + 0.5 * co, up = th * Math.sin(a) * Math.sqrt(1 - 0.8 * t), Z = (t - 0.5) * chord, Y = up - camber * 4 * t * (1 - t) + tilt * (t - 0.5) * chord; return [x * half, y(x) + Y, z(x) + Z]; }, c.lin(-1, 1, c.hi ? 15 : 7), c.lin(0, T, c.hi ? 18 : 10), slot);
  for (const s of [-1, 1]) M.surf((t, k) => { const u = (1 - t) * Math.PI, up = th * Math.sin(u) * Math.sqrt(1 - 0.8 * t) * k; return [s * half, y(s) + up - camber * 4 * t * (1 - t) + tilt * (t - 0.5) * chord, z(s) + (t - 0.5) * chord]; }, c.lin(0, 1, 7), [-1, 1], slot);
}
/** a body-coloured blade standing over a channel: follows the uncut skin outside, the floor of the channel inside */
function blade(c, z0, z1, y0, y1, slot, { out = 0.004, rake = 0, inset = 0.02 } = {}) { // y0(z), y1(z) = bottom and top edge
  const n = c.hi ? 16 : 7, zs = c.lin(z0, z1, n), O = (z, t) => { const zz = z + rake * (t - 0.5), y = mix(y0(zz), y1(zz), t); return [c.skin(zz, c.hAt(zz, y))[0] + out, y, zz]; }, I = (z, t) => { const p = O(z, t); return [c.Sd(p[2], c.hAt(p[2], p[1]))[0] - inset, p[1], p[2]]; };
  c.m.surf(O, zs, [0, 0.5, 1], slot);
  for (const t of [0, 1]) c.m.surf((z, k) => { const a = O(z, t), b = I(z, t); return [mix(a[0], b[0], k), a[1], a[2]]; }, zs, [0, 1], slot);
  for (const z of [z0, z1]) c.m.surf((t, k) => { const a = O(z, t), b = I(z, t); return [mix(a[0], b[0], k), a[1], a[2]]; }, [0, 0.5, 1], [0, 1], slot);
}
const round = (c, p, r, slot, { ring = c.METAL, d = 1, glass = true } = {}) => { // a round lamp: bowl, ring, light in the middle. d = which way it looks
  const n = c.hi ? 22 : 10; if (glass) c.m.cyl(p[0], p[1], p[2] - d * 0.004, r, r, 0.012, c.LENS, 'z', n); if (ring != null) c.m.geo(new c.THREE.TorusGeometry(r, r * 0.11, 6, n).translate(p[0], p[1], p[2] + d * 0.006), ring);
  c.m.geo(new c.THREE.TorusGeometry(r * 0.68, r * 0.2, 6, n).translate(p[0], p[1], p[2] + d * 0.006), slot); c.m.ball(p[0], p[1], p[2] + d * 0.004, r * 0.3, r * 0.3, r * 0.18, slot, c.hi ? 10 : 6, c.hi ? 6 : 4);
};
const pipe = (c, x, y, z, r, len = 0.14, slot = c.METAL) => { const n = c.hi ? 22 : 10; c.m.cyl(x, y, z, r, r * 0.94, len, slot, 'z', n, true); c.m.cyl(x, y, z + len * 0.2, r * 0.84, r * 0.84, 0.01, c.RUBBER, 'z', n); c.m.geo(new c.THREE.TorusGeometry(r * 0.94, r * 0.09, 6, n).translate(x, y, z + len / 2), slot); };

// number plates: our own letters, a few strokes each, so they can be read from beside the car
const GL = { A: '0002 0221 0121 2120 0111', B: '0002 0212 1211 0111 1121 2120 0020', C: '2202 0200 0020', E: '2202 0200 0020 0111', H: '0002 2022 0121', I: '1012', K: '0002 0122 0120', L: '0200 0020', M: '0002 0211 1122 2220', N: '0002 0220 2022', O: '0002 0222 2220 2000', P: '0002 0222 2221 2101', R: '0002 0222 2221 2101 1120', S: '2202 0201 0121 2120 2000', T: '0222 1210', U: '0200 0020 2022', V: '0210 1022', X: '0022 0220', Y: '0211 2211 1110', Z: '0222 2200 0020', 0: '0002 0222 2220 2000', 1: '1012 1201', 2: '0222 2221 2101 0100 0020', 3: '0222 2220 2000 0121', 4: '0201 0121 2220', 5: '2202 0201 0121 2120 2000', 6: '2202 0200 0020 2021 2101', 7: '0222 2210', 8: '0002 0222 2220 2000 0121', 9: '0020 2022 2202 0201 0121', '-': '0121' };
export function tag(c, p, d, text, w = 0.34, h = 0.105, ink = 0.012) { // p = where, d = +1 looks back, -1 looks forward
  c.m.box(p[0], p[1], p[2], w, h, 0.012, c.RIM); if (!c.hi) return;
  const n = text.length, gw = (w * 0.84) / n, gh = h * 0.56, x0 = -(w * 0.84) / 2 + gw * 0.18, z = p[2] + d * ink, t = 0.0055;
  [...text].forEach((ch, k) => (GL[ch] || '').split(' ').filter(Boolean).forEach((s) => {
    const [a, b, e, f] = [...s].map(Number), sx = gw * 0.3, sy = gh / 2, X0 = x0 + k * gw + a * sx, Y0 = -gh / 2 + b * sy, X1 = x0 + k * gw + e * sx, Y1 = -gh / 2 + f * sy, L = Math.hypot(X1 - X0, Y1 - Y0) || 1, nx = (-(Y1 - Y0) / L) * t, ny = ((X1 - X0) / L) * t, ex = ((X1 - X0) / L) * t * 0.9, ey = ((Y1 - Y0) / L) * t * 0.9;
    c.m.surf((i, j) => [p[0] + d * (mix(X0 - ex, X1 + ex, i) + nx * (j * 2 - 1)), p[1] + mix(Y0 - ey, Y1 + ey, i) + ny * (j * 2 - 1), z], [0, 1], [0, 1], c.RUBBER);
  }));
}
/** a mirror on a thin arm */
function mirror(c, z, { y = 0.15, x = 0.08, w = 0.1, h = 0.055, slot = c.PAINT, arm = c.TRIM } = {}) {
  const X = c.hw(z) + x, Y = c.ys(z) + y, m = c.m; m.ball(X, Y, z, w, h, 0.07, slot, c.hi ? 16 : 8, c.hi ? 10 : 5); m.box(X, Y, z + 0.05, w * 1.55, h * 1.35, 0.018, c.LENS); m.tube([[c.hw(z) - 0.1, c.ys(z) - 0.01, z - 0.03, 0.016, 0.028], [X - w * 0.7, Y - h * 0.5, z - 0.005, 0.011, 0.024]], arm, 4, 6);
}

// ---------------------------------------------------------------- VESPERA 12
// A new look, asked for by the owner on 23 December. Only the LOOK is new: how it DRIVES stays locked, every number of it in config.js,
// its wheels and where they stand, and the driver's seat. test/cars.test.mjs holds those (DRIVE).
// An eighties twelve drawn with a ruler: a long flat bonnet with lamps that stand up out of it, five strakes from the front of the door
// into the side intake, a low roof whose back corners run on as two buttresses over a flat slatted deck, and a blind across the tail with the lamps behind it.
const vLo = (z) => mix(0.375, 0.325, ss(-0.8, 0.8, z)), vHi = (z) => mix(0.6, 0.735, clamp((z + 0.8) / 1.6, 0, 1)), vIn = (y) => -0.755 + (y - 0.36) * 0.24; // the channel: its bottom, its top, and where it starts at a height
const vespera = {
  L: 4.46, wr: 0.305, wrR: 0.34, zf: -1.29, zr: 1.26, tw: 0.225, twR: 0.33, arch: 0.338, archR: 0.375, sill: 0.15, tail0: 0.33, floor1: 0.16, nose0: 0.18, lip: 0.012,
  hw: [[-2.23, 0.79], [-2.18, 0.838], [-2.0, 0.872], [-1.6, 0.892], [-1.29, 0.9], [-0.85, 0.89], [-0.4, 0.886], [0.05, 0.905], [0.5, 0.955], [0.9, 1.003], [1.26, 1.02], [1.8, 1.012], [2.1, 0.99], [2.19, 0.965], [2.23, 0.925]],
  ys: [[-2.23, 0.505], [-2.12, 0.533], [-1.29, 0.672], [-1.02, 0.714], [-0.7, 0.742], [0.9, 0.848], [1.26, 0.862], [2.0, 0.868], [2.23, 0.866]],
  yc: [[-2.23, 0.505], [-2.12, 0.53], [-1.29, 0.662], [-1.02, 0.708], [-0.7, 0.745], [0.6, 0.832], [1.0, 0.846], [2.23, 0.858]],
  prof: [[0, 0.07], [0.1, 0.024], [0.38, 0.0], [0.6, 0.002], [0.88, 0.026], [0.96, 0.036], [1, 0.05]], scallop: 0, bulge: 0.075, bulgeR: 0.03, peak: 0.2,
  zs: [-0.8, -0.74, -0.68, -0.6, 0.79, 0.815, 0.835, 0.85, 0.866],
  cut: (z, H, y) => (0.03 * ss(-0.78, -0.64, z) + 0.085 * ss(-0.5, 0.6, z)) * (1 - ss(0.825, 0.868, z)) * ss(vLo(z) - 0.03, vLo(z) + 0.012, y) * (1 - ss(vHi(z) - 0.012, vHi(z) + 0.02, y)), rows: (z) => [vLo(z) - 0.03, vLo(z) + 0.012, vHi(z) - 0.012, vHi(z) + 0.02],
  roof: [[-1.06, 0.695], [-0.6, 0.875], [-0.2, 1.025], [0.02, 1.076], [0.25, 1.09], [0.5, 1.084], [0.66, 1.05], [0.9, 0.93], [1.06, 0.845]],
  cab: [[-1.06, 0.62], [-0.7, 0.7], [-0.2, 0.735], [0.4, 0.735], [0.75, 0.69], [1.06, 0.6]], cz: [-1.06, 1.06], tumble: 0.2, square: 0.5,
  rail: 0.86, screen: [-1.0, -0.12], roofPanel: [-0.06, 0.6], style: 'marque', wheel: 'five', sz: -0.12, mirrors: true, poke: [0.012, 0.012],
  seat: { eye: [0.36, 0.945, 0.31], tip: 0.105, base: [0.72, -1.02], head: [1.058, -0.1], wb: 0.78, wt: 0.61, wheel: [0.36, 0.617, -0.14], tilt: 0.42, rim: 0.18, dy: -0.015, style: 'gt', cut: -1.0, roof: 1, sq: 0.45, hood: 0.98 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RED } = c;
    const nv = (y) => (y - 0.18) / 0.325, tv = (y) => (y - 0.33) / 0.536, on = (z, y) => [z, c.hAt(z, y)]; // heights in metres on the nose, the tail and the side
    // the front: slats from edge to edge with a lamp behind each end, the same idea as the tail, and a black chin under a bar of paint
    m.patch(nose, [[-0.97, nv(0.315)], [0.97, nv(0.315)], [0.97, nv(0.435)], [-0.97, nv(0.435)]], RUBBER, 0.004, 14, 3);
    for (let k = 0; k < (hi ? 3 : 1); k++) { const y = hi ? 0.342 + k * 0.032 : 0.37; m.patch(nose, [[-0.69, nv(y)], [0.69, nv(y)], [0.69, nv(y + 0.012)], [-0.69, nv(y + 0.012)]], TRIM, 0.018, 9, 2); }
    m.patch(nose, [[-1, 0], [1, 0], [1, nv(0.235)], [-1, nv(0.235)]], TRIM, 0.004, 12, 2); c.slab(m, (x) => c.plan(x) - 0.018, 0.85, 0.13, 0.02, 0.4, RUBBER, 0, S.zf - S.arch - 0.012);
    m.mirrorX(() => {
      m.patch(nose, [[0.71, nv(0.328)], [0.955, nv(0.328)], [0.955, nv(0.422)], [0.71, nv(0.422)]], LENS, 0.01, 4, 2); m.patch(nose, [[0.735, nv(0.35)], [0.935, nv(0.35)], [0.935, nv(0.4)], [0.735, nv(0.4)]], DRL, 0.015, 4, 2);
      m.patch(Sd, [on(Z0 + 0.012, 0.328), on(Z0 + 0.17, 0.328), on(Z0 + 0.15, 0.422), on(Z0 + 0.012, 0.422)], LENS, 0.004, 4, 2); m.patch(Sd, [on(Z0 + 0.03, 0.35), on(Z0 + 0.13, 0.35), on(Z0 + 0.122, 0.4), on(Z0 + 0.03, 0.4)], DRL, 0.008, 3, 2);
      // lift-up lamps: a square-cut pod in body colour, two oblong glasses in a black face
      const a = 0.47, b = 0.83, zf = -1.84, zb = -1.5, up = 0.1, lid = (t, u) => { const p = deck(mix(zf, zb, t), mix(a, b, u)); return [p[0], p[1] + 0.012 + up * (1 - t), p[2]]; }, F = (u, k) => { const p = lid(0, u), q = deck(zf, mix(a, b, u)); return [p[0], mix(p[1] - 0.014, q[1], k), p[2] + 0.012]; };
      m.patch(deck, [[zf - 0.02, a - 0.018], [zb + 0.012, a - 0.018], [zb + 0.012, b + 0.018], [zf - 0.02, b + 0.018]], RUBBER, 0.003, 4, 3);
      m.surf(lid, [0, 0.5, 1], lin(0, 1, 4), PAINT); m.surf((u, k) => { const p = lid(0, u); return [p[0], p[1] - 0.016 * k, p[2]]; }, [0, 0.5, 1], [0, 1], PAINT); m.surf((u, k) => { const p = lid(0, u); return [p[0], p[1] - 0.016, p[2] + 0.02 * k]; }, [0, 1], [0, 1], TRIM);
      for (const u of [0, 1]) m.surf((t, k) => { const p = lid(t, u), q = deck(mix(zf, zb, t), mix(a, b, u)); return [p[0], mix(p[1], q[1], k), p[2]]; }, [0, 0.5, 1], [0, 1], PAINT);
      m.surf(F, lin(0, 1, 3), [0, 1], TRIM); for (const [u0, u1] of [[0.07, 0.475], [0.525, 0.93]]) { m.surf((u, k) => { const p = F(mix(u0, u1, u), mix(0.12, 0.84, k)); return [p[0], p[1], p[2] - 0.004]; }, [0, 1], [0, 1], METAL); m.surf((u, k) => { const p = F(mix(u0 + 0.025, u1 - 0.025, u), mix(0.19, 0.77, k)); return [p[0], p[1], p[2] - 0.007 - 0.012 * Math.sin(Math.PI * clamp(k, 0, 1)) * Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.5]; }, lin(0, 1, hi ? 7 : 3), lin(0, 1, hi ? 5 : 3), HEAD); }
      { const p = lid(0, 0.5); lamps.head.push([p[0], p[1] - 0.06, zf - 0.02]); }
      // bonnet: one shut line and a slatted vent under the screen
      if (mid) { cut(c, deck, [-2.12, 0.0], [-2.12, 0.42], [0.008, 0], 5); cut(c, deck, [-2.12, 0.42], [-1.225, 0.42], [0, 0.009], 12); }
      m.patch(deck, [[-1.225, 0], [-1.075, 0], [-1.075, 0.62], [-1.225, 0.6]], RUBBER, 0.003, 4, 6); for (let k = 0; k < (hi ? 3 : 1); k++) m.surf((u, t) => { const p = deck(-1.214 + k * 0.047 + 0.028 * t, u); return [p[0], p[1] + 0.004 + 0.01 * t, p[2]]; }, lin(0, 0.59, 5), [0, 1], TRIM);
      // the channel along the door, black, and the five strakes that run down it. They stop short of the hip, so the mouth behind them is open
      m.surf((s, t) => { const y1 = mix(0.38, 0.6, t), z = mix(vIn(y1), 0.856, s), y = mix(vLo(z) + 0.004, vHi(z) - 0.004, t), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.004, y, z]; }, [...lin(0, 0.93, hi ? 22 : 9), 0.96, 0.985, 1], lin(0, 1, hi ? 8 : 4), RUBBER);
      for (let k = 0; k < 5; k++) { const f = (k + 0.5) / 5, y = (z) => mix(vLo(z), vHi(z), f), w = (z) => mix(0.0125, 0.0215, ss(-0.8, 0.8, z)); blade(c, vIn(mix(0.38, 0.6, f)) + 0.02, 0.755, (z) => y(z) - w(z), (z) => y(z) + w(z), PAINT, { rake: 0.01, out: 0.005 }); }
      // flank: black below, a hair of colour over it, the door, its catch
      const low = (z) => c.hAt(z, 0.232); m.patch(Sd, [[-0.947, 0.0], [0.879, 0.0], [0.879, low(0.879)], [-0.947, low(-0.947)]], TRIM, 0.004, 20, 3); m.patch(Sd, [[-0.947, low(-0.947)], [0.879, low(0.879)], [0.879, low(0.879) + 0.014], [-0.947, low(-0.947) + 0.014]], STRIPE, 0.006, 20, 2);
      m.patch(Sd, [[Z0, 0], [-1.64, 0], on(-1.636, 0.235), on(Z0, 0.235)], TRIM, 0.005, 6, 2); m.patch(Sd, [[1.648, 0], [Z1, 0], on(Z1, 0.4), on(1.64, 0.4)], TRIM, 0.005, 6, 2);
      if (mid) { cut(c, Sd, [-0.83, 0.13], [-0.72, 0.995], [0.007, 0], 12); cut(c, Sd, [0.36, 0.86], [0.38, 0.995], [0.007, 0], 3); cut(c, Sd, [0.33, 0.13], [0.335, 0.26], [0.007, 0], 3); }
      m.patch(Sd, [on(0.14, 0.752), on(0.3, 0.763), on(0.3, 0.782), on(0.14, 0.771)], TRIM, 0.006, 3, 2); m.patch(Sd, [on(2.04, 0.6), on(2.16, 0.6), on(2.16, 0.64), on(2.04, 0.64)], RED, 0.005, 3, 2);
      // glasshouse: a black pillar, then the buttress. Outside it carries the line of the glass on to the hip, inside it drops to the deck
      m.patch(canopy, [[0.4, 0.06], [0.56, 0.06], [0.5, S.rail], [0.36, S.rail]], TRIM, 0.006, 4, 6);
      const top = c.curve([[0.34, 1.05], [0.62, 1.022], [1.2, 0.946], [1.98, 0.872]]), ox = c.curve([[0.34, 0.716], [0.8, 0.752], [1.98, 0.83]]), tx = c.curve([[0.34, 0.505], [0.62, 0.535], [1.2, 0.628], [1.98, 0.77]]), wd = (z) => mix(0.075, 0.1, ss(0.4, 1.9, z)), zz = lin(0.44, 1.98, hi ? 20 : 8), fl = (z, x) => deck(z, x / (c.hw(z) - 0.05))[1] - 0.012, out = (z, t) => [mix(ox(z), tx(z), t), mix(fl(z, ox(z)), top(z), t), z];
      m.surf(out, zz, [0, 0.5, 1], PAINT); m.surf((z, t) => [tx(z) - wd(z) * t, top(z) + 0.006 * Math.sin(Math.PI * t), z], zz, [0, 0.5, 1], PAINT); m.surf((z, t) => { const x = tx(z) - wd(z) - 0.03 * t; return [x, mix(top(z), fl(z, x), t), z]; }, zz, [0, 1], PAINT); m.surf((t, k) => { const p = out(1.98, t); return [p[0] - k * wd(1.98), p[1], p[2]]; }, [0, 1], [0, 1], PAINT);
      m.patch(out, [[0.58, 0.16], [1.18, 0.16], [0.74, 0.8], [0.6, 0.8]], LENS, 0.005, 6, 4, new c.THREE.Vector3(1, 0, 0));
      // mirrors: a square-shouldered box on a black foot
      { const z = -0.6, X = c.hw(z) + 0.075, Y = c.ys(z) + 0.125, ring = [[-0.095, 0.036], [-0.082, 0.05], [0.07, 0.058], [0.098, 0.036], [0.098, -0.04], [0.078, -0.054], [-0.082, -0.05], [-0.095, -0.036], [-0.095, 0.036]];
        const R = (t, i) => { const q = ring[clamp(Math.round(i), 0, 8)], k = 1 - 0.42 * Math.max(0, t) ** 2.2; return [X + q[0] * k - 0.018 * t, Y + q[1] * k - 0.006 * t, z + 0.05 - 0.135 * t]; }; // a square-shouldered shell, narrower at the front
        for (let i = 0; i < 8; i++) m.surf((t, j) => { const a = R(t, i), b2 = R(t, i + 1); return [mix(a[0], b2[0], j), mix(a[1], b2[1], j), a[2]]; }, hi ? [0, 0.4, 0.75, 1] : [0, 1], [0, 1], PAINT); m.surf((i, r) => { const p = R(1, i); return [mix(X - 0.018, p[0], r), mix(Y - 0.006, p[1], r), p[2]]; }, lin(0, 8, 9), [0, 1], PAINT);
        m.surf((i, r) => { const p = R(0, i); return [mix(X, p[0], r), mix(Y, p[1], r), p[2] - 0.006]; }, lin(0, 8, 9), [0, 0.96], LENS); m.box(X - 0.08, Y - 0.088, z, 0.17, 0.034, 0.085, TRIM, { rz: 0.5 }); }
      // behind the blind: one wide lamp each side
      m.patch(tail, [[0.4, tv(0.578)], [0.94, tv(0.578)], [0.94, tv(0.78)], [0.4, tv(0.78)]], TAIL, 0.017, hi ? 5 : 4, 2); lamps.tail.push(tail(0.68, tv(0.655)));
      for (const u of [0.5, 0.605]) { const p = tail(u, 0.02); pipe(c, p[0], p[1] + 0.012, p[2] + 0.07, 0.043, 0.17); } { const p = tail(0.55, 0.02); lamps.pipe.push([p[0], p[1] + 0.012, p[2] + 0.16], [-p[0], p[1] + 0.012, p[2] + 0.16]); }
    });
    // the tail: a black panel the whole width, slats across it, a bar of paint under it, black below that
    m.patch(tail, [[-0.975, tv(0.505)], [0.975, tv(0.505)], [0.965, tv(0.802)], [-0.965, tv(0.802)]], RUBBER, 0.011, 14, hi ? 3 : 6);
    const ns = hi ? 6 : 4; for (let k = 0; k < ns; k++) { const y = 0.525 + (k * 0.257) / (ns - 1); m.surf((u, t) => { const p = tail(u * 0.968, tv(y)); return [p[0], y + (t < 0.5 ? 0.0105 : -0.0105), p[2] + (t < 0.25 || t > 0.75 ? 0.006 : 0.036)]; }, lin(-1, 1, 13), [0, 0.3, 0.7, 1], RUBBER); }
    m.patch(tail, [[-0.99, 0], [0.99, 0], [0.99, tv(0.4)], [-0.99, tv(0.4)]], TRIM, 0.005, 14, 2);
    // the edge of the deck, turned up a finger's width
    const lip = (u, t) => { const p = deck(Z1, u * 0.985); return [p[0], p[1] + 0.006 + 0.03 * t * t, p[2] - 0.16 * (1 - t) + 0.022 * t]; }; m.surf(lip, lin(-1, 1, 13), [0, 0.5, 1], PAINT); m.surf((u, t) => { const p = lip(u, 1); return [p[0], p[1] - 0.045 * t, p[2] - 0.012 * t]; }, lin(-1, 1, 13), [0, 1], PAINT);
    { const p = tail(0, tv(0.44)); tag(c, [0, p[1], p[2] + 0.018], 1, 'VES-12', 0.34, 0.105, 0.0075); }
    // the deck between the buttresses: flat, black, slatted from the back glass to the tail
    m.patch(deck, [[1.0, -0.56], [1.96, -0.6], [1.96, 0.6], [1.0, 0.56]], RUBBER, 0.004, 5, 5);
    for (let k = 0; k < (hi ? 10 : 5); k++) { const z = 1.05 + k * (hi ? 0.09 : 0.18), w = mix(0.545, 0.585, (z - 1) / 0.95); m.surf((u, t) => { const p = deck(z + 0.055 * t, u * w); return [p[0], p[1] + 0.008 + 0.018 * t, p[2]]; }, lin(-1, 1, 5), [0, 1], TRIM); m.surf((u, t) => { const p = deck(z + 0.055, u * w); return [p[0], p[1] + 0.026 - 0.02 * t, p[2]]; }, lin(-1, 1, 5), [0, 1], TRIM); }
  },
};

// ---------------------------------------------------------------- TENRAI HX
// A drop of glass set far forward, and round it a body with holes in it: air goes in at the nose and out over the bonnet, in at the
// door and out through the tail. Two struts bridge from the roof to the hips with daylight under them.
const tLo = (z) => mix(0.3, 0.3, ss(-0.8, 0.8, z)), tHi = (z) => mix(0.52, 0.795, ss(-0.75, 0.5, z));
const tenrai = {
  L: 4.6, wr: 0.335, wrR: 0.352, zf: -1.36, zr: 1.27, tw: 0.25, twR: 0.335, arch: 0.368, archR: 0.386, sill: 0.13, tail0: 0.44, floor1: 0.24, nose0: 0.14, lip: 0.016,
  hw: [[-2.3, 0.42], [-2.25, 0.62], [-2.1, 0.8], [-1.8, 0.93], [-1.36, 0.985], [-0.95, 0.955], [-0.5, 0.89], [0, 0.9], [0.55, 0.97], [0.95, 1.0], [1.27, 1.005], [1.8, 0.965], [2.12, 0.88], [2.25, 0.8], [2.3, 0.72]],
  ys: [[-2.3, 0.37], [-2.05, 0.505], [-1.75, 0.69], [-1.36, 0.785], [-1.0, 0.75], [-0.4, 0.725], [0.2, 0.775], [0.8, 0.865], [1.27, 0.91], [1.8, 0.895], [2.3, 0.84]],
  yc: [[-2.3, 0.355], [-1.9, 0.445], [-1.4, 0.55], [-1.0, 0.69], [-0.6, 0.77], [0.4, 0.83], [1.0, 0.8], [1.6, 0.775], [2.3, 0.8]],
  prof: [[0, 0.085], [0.08, 0.035], [0.3, 0.012], [0.55, 0], [0.8, 0.012], [0.92, 0.04], [1, 0.095]], scallop: 0, bulge: 0.17, bulgeR: 0.09, peak: 0.36,
  zs: [-0.75, -0.65, 0.78, 0.8, 0.82, 0.84, 0.86],
  cut: (z, H, y) => 0.2 * ss(-0.9, 0.2, z) * (1 - ss(0.815, 0.862, z)) * ss(tLo(z) - 0.035, tLo(z) + 0.05, y) * (1 - ss(tHi(z) - 0.05, tHi(z) + 0.02, y)), rows: (z) => [tLo(z) - 0.035, tLo(z) + 0.05, tHi(z) - 0.05, tHi(z) + 0.02],
  dip: (z, a) => 0.085 * gauss(a - 0.36, 0.17) * ss(-2.0, -1.66, z) * (1 - ss(-1.42, -1.06, z)) + 0.17 * gauss(a - 0.62, 0.17) * ss(0.05, 0.7, z) * (1 - 0.55 * ss(1.6, 2.2, z)),
  roof: [[-1.2, 0.67], [-0.8, 0.85], [-0.4, 1.01], [0, 1.092], [0.28, 1.1], [0.7, 1.05], [1.1, 0.965], [1.62, 0.84]],
  cab: [[-1.2, 0.5], [-0.9, 0.62], [-0.4, 0.715], [0, 0.715], [0.4, 0.62], [0.8, 0.45], [1.2, 0.29], [1.62, 0.15]], cz: [-1.2, 1.62], tumble: 0.25, square: 0.32,
  rail: 0.9, screen: [-1.14, -0.2], roofPanel: [-0.14, 0.62], roofSlot: 2, style: 'marque', wheel: 'blade', sz: -0.2, mirrors: true, wing: { at: [0, 0.9, 1.95], rise: 0.13, tilt: [0.16, 0.62] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.602, -0.14], tilt: 0.42, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  faces(c) {
    const { m, aero, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LINE, LENS, RED, CALIPER } = c;
    // front: a low mouth split by a keel, a duct at each corner, the splitter standing off on two stays
    m.patch(nose, [[-0.97, 0.03], [0.97, 0.03], [0.84, 0.6], [-0.84, 0.6]], RUBBER, 0.004, 18, 5); if (hi) for (const v of [0.18, 0.34, 0.48]) m.patch(nose, [[-0.84, v], [0.84, v], [0.84, v + 0.03], [-0.84, v + 0.03]], TRIM, 0.016, 16, 2);
    m.patch(nose, [[-0.045, 0.04], [0.045, 0.04], [0.13, 0.66], [-0.13, 0.66]], PAINT, 0.03, 4, 6);
    c.slab(m, (x) => c.plan(x) - 0.075, 0.9, 0.095, 0.018, 0.5, TRIM, 0, S.zf - S.arch - 0.012);
    m.mirrorX(() => {
      const A = (z) => [z, 0]; void A;
      // lamps: one thin line up the edge of the wing, two small lights under it. By day it is just a crease
      const e0 = -2.2, e1 = -1.62; m.patch(deck, [[e0, 0.86], [e1, 0.8], [e1, 0.87], [e0, 0.96]], TRIM, 0.003, 14, 3); m.patch(deck, [[e0 - 0.02, 0.9], [e1 + 0.04, 0.83], [e1 + 0.04, 0.868], [e0 - 0.02, 0.965]], DRL, 0.01, 16, 2);
      m.patch(Sd, [[-2.28, 0.6], [-1.98, 0.7], [-1.84, 0.95], [-2.24, 0.95]], TRIM, 0.004, 8, 4); if (mid) for (const [z, h] of [[-2.13, 0.8], [-2.03, 0.83]]) { const p = Sd(z, h); m.ball(p[0] - 0.006, p[1], p[2] - 0.01, 0.03, 0.019, 0.036, HEAD, hi ? 10 : 6, hi ? 7 : 4); }
      m.patch(Sd, [[-2.29, 0.05], [-1.86, 0.07], [-1.84, 0.46], [-2.28, 0.5]], RUBBER, 0.004, 7, 4); m.patch(Sd, [[-2.12, 0.1], [-2.09, 0.1], [-2.06, 0.45], [-2.09, 0.45]], PAINT, 0.022, 2, 4);
      lamps.head.push([Sd(-2.08, 0.82)[0], Sd(-2.08, 0.82)[1], -2.12]);
      // where the nose air comes out: two deep nostrils with a lip in front
      m.patch(deck, [[-1.7, 0.2], [-1.36, 0.16], [-1.36, 0.55], [-1.7, 0.5]], RUBBER, 0.004, 8, 8); m.surf((u, t) => { const p = deck(-1.72 + 0.12 * t, u); return [p[0], p[1] + 0.012 + 0.03 * t, p[2]]; }, lin(0.17, 0.52, 7), [0, 0.5, 1], PAINT); if (hi) for (let k = 0; k < 2; k++) m.surf((u, t) => { const p = deck(-1.56 + k * 0.1 + 0.05 * t, u); return [p[0], p[1] + 0.01 + 0.022 * t, p[2]]; }, lin(0.2, 0.5, 5), [0, 1], TRIM);
      if (hi) for (let k = 0; k < 4; k++) m.patch(deck, [[-1.5 + k * 0.075, 0.74], [-1.47 + k * 0.075, 0.74], [-1.455 + k * 0.075, 0.92], [-1.485 + k * 0.075, 0.92]], RUBBER, 0.004, 2, 4); // over the wheel
      // the tunnel along the door, a floating rail across its mouth, the live line inside
      m.surf((z, t) => { const y = mix(tLo(z) + 0.035, tHi(z) - 0.03, 0.45 + (t - 0.45) * Math.max(0, ss(-0.55, 0.12, z)) ** 0.8), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.003, y, z]; }, lin(-0.53, 0.845, hi ? 26 : 8), lin(0, 1, hi ? 9 : 4), RUBBER);
      m.surf((z, t) => { const y = mix(tLo(z) + 0.09, tLo(z) + 0.105, t), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.006, y, z]; }, lin(-0.42, 0.8, hi ? 26 : 8), [0, 1], LINE);
      m.tube([[c.hw(-0.86) - 0.03, 0.42, -0.86, 0.012, 0.02], [c.hw(-0.5) + 0.028, 0.4, -0.5, 0.016, 0.045], [c.hw(0.1) + 0.05, 0.43, 0.1, 0.016, 0.055], [c.hw(0.6) + 0.024, 0.53, 0.6, 0.015, 0.05], [c.hw(0.9) - 0.03, 0.62, 0.92, 0.012, 0.03]], PAINT, hi ? 18 : 8, hi ? 10 : 6, 0.7);
      m.tube([[c.hw(-0.95) - 0.05, 0.12, -0.95, 0.09, 0.012], [c.hw(0) + 0.03, 0.11, 0, 0.1, 0.012], [c.hw(0.88) - 0.0, 0.12, 0.86, 0.09, 0.012]], TRIM, 10, 6); m.patch(Sd, [[-0.96, 0.0], [0.86, 0.0], [0.86, 0.16], [-0.96, 0.12]], TRIM, 0.004, 20, 3);
      if (mid) { cut(c, Sd, [-0.78, 0.13], [-0.66, 0.995], [0.007, 0], 16); cut(c, Sd, [0.3, 0.8], [0.4, 0.995], [0.007, 0], 5); cut(c, deck, [-1.24, 0.0], [-1.1, 0.62], [0.008, 0], 10); }
      m.patch(Sd, [[-0.97, 0.3], [-0.9, 0.3], [-0.86, 0.9], [-0.94, 0.9]], RUBBER, 0.005, 3, 6); // the wheel breathes out behind the arch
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
    aero.mirrorX(() => { aero.box(0.42, -0.08, 0.02, 0.02, 0.2, 0.07, TRIM, { rx: -0.1 }); aero.box(0.792, 0.02, 0.0, 0.012, 0.075, 0.32, TRIM); });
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
  seat: { eye: [0.36, 1.045, 0.35], tip: 0.12, base: [0.865, -0.77], head: [1.165, 0.0], wb: 0.74, wt: 0.6, wheel: [0.36, 0.727, -0.13], tilt: 0.38, rim: 0.182, dy: 0.1, style: 'box', cut: -0.76, roof: 1, sq: 0.55, hood: 1.12 },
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

// ---------------------------------------------------------------- HIBARI 18
// Four doors, a flat bonnet, big windows, nothing on it that does not need to be. The arches are bare steel, cut wide and welded on.
const hibari = {
  L: 4.22, wr: 0.302, zf: -1.27, zr: 1.18, tw: 0.215, twR: 0.225, arch: 0.352, sill: 0.17, tail0: 0.3, floor1: 0.12, nose0: 0.18, lip: 0,
  hw: [[-2.11, 0.7], [-2.07, 0.755], [-1.9, 0.778], [-1.0, 0.788], [0, 0.792], [1.6, 0.785], [2.03, 0.765], [2.08, 0.745], [2.11, 0.7]],
  ys: [[-2.11, 0.695], [-1.9, 0.722], [-1.27, 0.76], [-0.7, 0.79], [0.5, 0.825], [1.18, 0.842], [1.9, 0.848], [2.11, 0.835]],
  yc: [[-2.11, 0.71], [-1.9, 0.742], [-1.27, 0.79], [-0.75, 0.83], [0.5, 0.85], [1.18, 0.866], [1.9, 0.874], [2.11, 0.862]],
  prof: [[0, 0.05], [0.1, 0.014], [0.45, 0.0], [0.64, 0.0], [0.67, 0.014], [0.72, 0.018], [0.94, 0.026], [1, 0.05]], scallop: 0, bulge: 0.045, bulgeR: 0.03, peak: 0.12,
  roof: [[-0.82, 0.8], [-0.55, 0.945], [-0.12, 1.185], [0.02, 1.245], [0.3, 1.282], [0.78, 1.284], [1.06, 1.25], [1.32, 1.07], [1.5, 0.905]],
  cab: [[-0.82, 0.63], [-0.4, 0.69], [0.2, 0.705], [0.95, 0.692], [1.5, 0.62]], cz: [-0.82, 1.5], tumble: 0.14, square: 0.5,
  rail: 0.97, screen: [-0.79, -0.07], roofPanel: [-0.02, 0.97], style: 'marque', wheel: 'steel', mirrors: true, poke: [0.075, 0.085], camber: [0.05, 0.03], sz: -0.1, seatUp: 0.08, bench: 0.92,
  seat: { eye: [0.36, 1.075, 0.33], tip: 0.115, base: [0.815, -0.8], head: [1.215, -0.05], wb: 0.71, wt: 0.61, wheel: [0.36, 0.69, -0.13], tilt: 0.38, rim: 0.19, dy: 0.055, style: 'box', cut: -0.78, roof: 1, sq: 0.62, hood: 1.1 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S, AX } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RIM } = c; void RIM;
    // a black panel across the front: square lamps at the ends, bars between, a thin steel bumper
    m.patch(nose, [[-0.985, 0.58], [0.985, 0.58], [0.98, 0.93], [-0.98, 0.93]], RUBBER, 0.004, 14, 4); if (hi) for (let k = 0; k < 4; k++) m.patch(nose, [[-0.46, 0.63 + k * 0.068], [0.46, 0.63 + k * 0.068], [0.46, 0.65 + k * 0.068], [-0.46, 0.65 + k * 0.068]], TRIM, 0.014, 8, 2);
    m.patch(nose, [[-0.66, 0.08], [0.66, 0.08], [0.62, 0.34], [-0.62, 0.34]], RUBBER, 0.004, 12, 4); m.patch(nose, [[-0.36, 0.12], [0.36, 0.12], [0.36, 0.3], [-0.36, 0.3]], METAL, 0.01, 8, 3);
    c.slab(m, (x) => c.plan(x) - 0.07, 0.8, 0.12, 0.018, 0.36, TRIM, 0, S.zf - S.arch - 0.012);
    const bar = (y, r, z0, w) => m.tube([[-w, y, z0 + 0.3, r * 0.7, r], [-w + 0.02, y, z0 + 0.05, r * 0.75, r], [-w * 0.86, y, z0 - 0.035, r * 0.8, r], [0, y, z0 - 0.075, r * 0.8, r], [w * 0.86, y, z0 - 0.035, r * 0.8, r], [w - 0.02, y, z0 + 0.05, r * 0.75, r], [w, y, z0 + 0.3, r * 0.7, r]], METAL, hi ? 26 : 12, hi ? 10 : 6, 0.6);
    bar(0.445, 0.034, Z0, 0.79);
    m.mirrorX(() => {
      for (const [a, b] of [[0.5, 0.71], [0.735, 0.95]]) { m.patch(nose, [[a, 0.635], [b, 0.635], [b, 0.88], [a, 0.88]], METAL, 0.012, 4, 3); m.patch(nose, [[a + 0.012, 0.655], [b - 0.012, 0.655], [b - 0.012, 0.86], [a + 0.012, 0.86]], LENS, 0.016, 4, 3); m.patch(nose, [[a + 0.03, 0.69], [b - 0.03, 0.69], [b - 0.03, 0.82], [a + 0.03, 0.82]], HEAD, 0.02, 4, 3); }
      m.patch(Sd, [[Z0, 0.63], [Z0 + 0.13, 0.64], [Z0 + 0.13, 0.88], [Z0, 0.88]], LENS, 0.005, 3, 3); m.patch(Sd, [[Z0 + 0.02, 0.71], [Z0 + 0.1, 0.72], [Z0 + 0.1, 0.8], [Z0 + 0.02, 0.8]], DRL, 0.009, 2, 2); lamps.head.push(nose(0.76, 0.76));
      // two extra lamps on the bumper
      round(c, [0.21, 0.545, Z0 - 0.115], 0.074, DRL, { d: -1 }); m.cyl(0.21, 0.545, Z0 - 0.08, 0.074, 0.05, 0.06, TRIM, 'z', hi ? 20 : 10); m.box(0.21, 0.47, Z0 - 0.075, 0.03, 0.06, 0.03, METAL);
      // a tow strap
      m.surf((t, u) => [0.5 + 0.035 * (u - 0.5), 0.25 - 0.12 * t, Z0 - 0.05 - 0.03 * Math.sin(t * 3)], lin(0, 1, 6), [0, 1], STRIPE);
      // arches: a flat flare welded to the body, the weld, the turned lip
      for (const [w, r, A] of AX) {
        const n = hi ? 26 : 11, K = w < 0 ? 0 : 1, wide = 0.082 + 0.006 * K, a0 = -0.12, a1 = Math.PI + 0.12, B = (a, t) => { const R = A + 0.075 * (1 - t) - 0.004, y = Math.max(r - 0.06, r + Math.sin(a) * R); const z = w + Math.cos(a) * R; return [mix(c.skin(z, c.hAt(z, Math.min(y, c.ys(z) - 0.01)))[0] - 0.004, c.hw(w) + wide - 0.004 - 0.02 * Math.abs(Math.cos(a)) ** 4, clamp(t * 1.3, 0, 1) ** 0.8), y, z]; };
        m.surf(B, lin(a0, a1, n), hi ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.5, 1], METAL); m.surf((a, t) => { const p = B(a, 1); return [p[0] - 0.05 * t, p[1] - 0.003 * t, p[2]]; }, lin(a0, a1, n), [0, 1], METAL);
        if (hi) for (let k = 0; k < 15; k++) { const p = B(0.02 + (k / 14) * (Math.PI - 0.04), 0.0); m.ball(p[0] + 0.004, p[1], p[2], 0.009, 0.009, 0.009, RUBBER, 5, 4); }
      }
      // four doors, their handles, a black strip in the crease, colour along the sill
      if (mid) { cut(c, Sd, [-0.72, 0.06], [-0.7, 0.995], [0.008, 0], 10); cut(c, Sd, [0.2, 0.06], [0.2, 0.995], [0.008, 0], 10); cut(c, Sd, [0.74, 0.45], [0.96, 0.995], [0.008, 0], 10); } for (const z of [0.03, 0.72]) m.patch(Sd, [[z, 0.8], [z + 0.12, 0.8], [z + 0.12, 0.85], [z, 0.85]], TRIM, 0.01, 3, 2);
      const b = (z) => c.hAt(z, S.sill + 0.69 * (c.ys(z) - S.sill)); for (const [p, q] of [[-0.8, 0.72], [-2.05, -1.72], [1.64, 2.05]]) m.patch(Sd, [[p, b(p) - 0.028], [q, b(q) - 0.028], [q, b(q) + 0.028], [p, b(p) + 0.028]], RUBBER, 0.007, 10, 2);
      m.patch(Sd, [[-0.82, 0.06], [0.74, 0.06], [0.74, 0.13], [-0.82, 0.13]], STRIPE, 0.004, 14, 2);
      // windows: thin black frames, a pillar in the middle, one in the body's colour at the back
      m.patch(canopy, [[0.17, 0.05], [0.25, 0.05], [0.25, S.rail], [0.17, S.rail]], TRIM, 0.007, 3, 6); m.patch(canopy, [[0.9, 0.05], [0.95, 0.05], [0.94, S.rail], [0.9, S.rail]], TRIM, 0.006, 2, 6); m.patch(canopy, [[1.06, 0.05], [1.48, 0.05], [1.44, S.rail], [1.0, S.rail]], PAINT, 0.007, 6, 6);
      if (hi) m.tube([[canopy(-0.05, S.rail - 0.1)[0] + 0.004, canopy(-0.05, S.rail - 0.1)[1] + 0.012, -0.05, 0.008, 0.01], [canopy(0.45, S.rail - 0.1)[0] + 0.004, canopy(0.45, S.rail - 0.1)[1] + 0.012, 0.45, 0.008, 0.01], [canopy(1.0, S.rail - 0.1)[0] + 0.004, canopy(1.0, S.rail - 0.1)[1] + 0.012, 1.0, 0.008, 0.01]], METAL, 8, 5); // the gutter
      mirror(c, -0.5, { y: 0.1, x: 0.07, w: 0.078, h: 0.058, slot: TRIM });
      // bonnet and boot: shut lines, two pins, a row of slots
      if (mid) { cut(c, deck, [-2.04, 0.0], [-2.04, 0.9], [0.008, 0], 6); cut(c, deck, [-2.04, 0.9], [-0.88, 0.9], [0, 0.01], 12); cut(c, deck, [-0.88, 0.0], [-0.88, 0.9], [0.008, 0], 6); cut(c, deck, [1.56, 0.0], [1.56, 0.88], [0.008, 0], 6); cut(c, deck, [1.56, 0.88], [2.06, 0.88], [0, 0.01], 6); }
      { const p = deck(-1.94, 0.6); m.cyl(p[0], p[1] + 0.008, p[2], 0.018, 0.018, 0.014, METAL, 'y', 10); } if (hi) for (let k = 0; k < 5; k++) m.patch(deck, [[-1.36 + k * 0.075, 0.24], [-1.33 + k * 0.075, 0.24], [-1.33 + k * 0.075, 0.56], [-1.36 + k * 0.075, 0.56]], RUBBER, 0.004, 2, 4);
      // tail: a square lamp cut in three
      m.patch(tail, [[0.42, 0.56], [0.985, 0.56], [0.985, 0.88], [0.42, 0.88]], RUBBER, 0.01, 6, 4); for (const [a, b2, s] of [[0.45, 0.6, DRL], [0.62, 0.78, TAIL], [0.8, 0.965, TAIL]]) m.patch(tail, [[a, 0.6], [b2, 0.6], [b2, 0.84], [a, 0.84]], s === DRL ? METAL : s, 0.018, 3, 3); m.patch(Sd, [[Z1 - 0.13, 0.6], [Z1, 0.6], [Z1, 0.86], [Z1 - 0.13, 0.86]], TAIL, 0.006, 3, 2); lamps.tail.push(tail(0.79, 0.72));
      m.patch(tail, [[0, 0.0], [0.97, 0.0], [0.97, 0.16], [0, 0.16]], RUBBER, 0.012, 8, 3);
    });
    m.tube([[-0.79, 0.45, Z1 - 0.32, 0.026, 0.034], [-0.77, 0.45, Z1 - 0.04, 0.028, 0.034], [-0.66, 0.45, Z1 + 0.05, 0.028, 0.034], [0, 0.45, Z1 + 0.07, 0.028, 0.034], [0.66, 0.45, Z1 + 0.05, 0.028, 0.034], [0.77, 0.45, Z1 - 0.04, 0.028, 0.034], [0.79, 0.45, Z1 - 0.32, 0.026, 0.034]], METAL, hi ? 26 : 12, hi ? 10 : 6, 0.6);
    // a duck tail, the plate, one long pipe
    m.surf((u, t) => { const p = deck(Z1 - 0.2 + 0.2 * t, u * 0.97); return [p[0], p[1] + 0.006 + 0.085 * Math.max(0, t) ** 1.7 * (1 - 0.3 * u ** 6), Z1 - 0.2 + 0.24 * t + 0.03 * (1 - u * u)]; }, lin(-1, 1, 13), lin(0, 1, 6), PAINT); m.surf((u, t) => { const p = deck(Z1, u * 0.97); return [p[0], p[1] + (0.091 - 0.025 * u ** 6) * (1 - t) - 0.01 * t, Z1 + 0.04 + 0.03 * (1 - u * u) - 0.03 * t]; }, lin(-1, 1, 13), [0, 1], TRIM);
    { const p = tail(0, 0.72); tag(c, [0, p[1], p[2] + 0.014], 1, 'HIB-18', 0.32, 0.12); }
    { const p = tail(-0.6, 0.05); pipe(c, p[0], p[1] - 0.015, p[2] + 0.06, 0.05, 0.3); lamps.pipe.push([p[0], p[1] - 0.015, p[2] + 0.2]); }
    // the cage: a hoop behind the seats and two stays
    if (mid) { m.tube([[-0.6, 0.6, 0.62, 0.02, 0.02], [-0.5, 1.2, 0.62, 0.02, 0.02], [0.5, 1.2, 0.62, 0.02, 0.02], [0.6, 0.6, 0.62, 0.02, 0.02]], METAL, 16, 6); for (const s of [-1, 1]) m.tube([[s * 0.5, 1.18, 0.62, 0.018, 0.018], [s * 0.5, 0.84, 1.28, 0.018, 0.018]], METAL, 3, 6); }
  },
};

export const MARQUES = { vespera, tenrai, ryusei, hibari };

/** what the cabin builder needs to seat the driver in each: the same shape as SEATS in cockpit.js */
export const COCKPITS = Object.fromEntries(Object.entries(MARQUES).map(([k, s]) => [k, s.seat]));

// ---------------------------------------------------------------- wheels: x = across, the outside face at +h
const P2 = (x, r, a) => [x, Math.cos(a) * r, Math.sin(a) * r], TAU = Math.PI * 2;
export const WHEELS = {
  // five broad flat spokes that open towards the rim, set deep in a polished lip, one nut in the middle
  five({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL }) {
    const R = rr * 0.885, n = q > 0.5 ? 8 : 3; lathe([[h - 0.002, rr], [h - 0.004, rr - 0.012], [h - 0.03, R + 0.004], [h - 0.06, R - 0.002]], METAL);
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * TAU, f = (t, v) => { const r = 0.03 + (R - 0.026) * t, u = (v - 0.5) * 2 * (0.034 + 0.044 * Math.max(0, t) ** 2.2), x = h - 0.075 + 0.05 * Math.max(0, t) ** 1.4 - 0.006 * (2 * v - 1) ** 2; return [x, Math.cos(a0) * r - Math.sin(a0) * u, Math.sin(a0) * r + Math.cos(a0) * u]; };
      m.surf(f, lin(0, 1, n), [0, 0.5, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.04 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], RIM);
    }
    m.cyl(h - 0.066, 0, 0, 0.05, 0.056, 0.03, TRIM, 'x', 14); m.cyl(h - 0.046, 0, 0, 0.02, 0.026, 0.03, METAL, 'x', 6);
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
  // pressed steel: a deep dish with eight slots round it
  steel({ m, rr, h, q, lin, lathe, RIM, RUBBER, METAL }) {
    const R = rr * 0.9; lathe([[h, rr], [h - 0.006, rr - 0.016], [h - 0.06, R], [h - 0.085, R - 0.02]], RIM); lathe([[h - 0.085, R - 0.02], [h - 0.055, rr * 0.62], [h - 0.045, rr * 0.5], [h - 0.06, rr * 0.36], [h - 0.055, 0.01]], RIM);
    const n = 8; for (let k = 0; k < n; k++) { const a0 = (k / n) * TAU; m.surf((t, v) => { const a = a0 + (v - 0.5) * 0.44 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.35, r = rr * (0.655 + 0.15 * t); return P2(h - 0.055 - 0.03 * ((r - rr * 0.62) / (R - 0.02 - rr * 0.62)) + 0.0035, r, a); }, lin(0, 1, q > 0.5 ? 6 : 3), lin(0, 1, q > 0.5 ? 6 : 3), RUBBER); }
    m.ball(h - 0.052, 0, 0, 0.02, 0.05, 0.05, METAL, 14, 8); if (q > 0.7) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; m.cyl(h - 0.045, Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0.009, 0.009, 0.03, METAL, 'x', 6); }
  },
};
