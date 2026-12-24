import { clamp, ss, mix, gauss, cut, plate, foil, round, pipe, tag, mirror } from './tools.js';

// RYUSEI TT
// Soft shoulders, a long bonnet, a round glasshouse, and everything a tuner bolts to one: a mouth full of cooler, canards, skirts,
// a slotted bonnet and one big wing on swan necks.
export const ryusei = {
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
