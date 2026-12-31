// The flank of SKADI V8: the black scoop from a point in the door to the back wheel, the hook behind the front wheel, the door, the sill, and the paint round the door glass.
// side(c, k): c = what vehicles.js hands to faces(c); k = curves of the body from skadi.js
import { ss, mix, clamp, belt } from './tools.js';

const { PI } = Math, CARBON = 3.36; // a dark grey, dull: SLOT.RUBBER and a shade lighter
export function side(c, { line, crest, off, RA, DOOR, END, S, hollow }) {
  const { m, Sd, hi, mid, lin, AX } = c, { PAINT, TRIM, RUBBER, RED } = c, [, [zr, wr, ar]] = AX;
  const on = (z, y, l) => { const p = Sd(z, c.hAt(z, y)); return [p[0] + l, y, p[2]]; }, out = (z, y, l) => [c.skin(z, c.hAt(z, y))[0] + l, y, z];
  // the edges of the black, read off the side of the car: where it starts, its upper line and its lower
  const TIP = -0.523, up = line([[TIP, 0.273], [-0.514, 0.298], [-0.483, 0.317], [-0.36, 0.357], [-0.144, 0.41], [0.193, 0.484], [0.503, 0.534], [0.772, 0.563], [1.06, 0.592]]), lo = line([[TIP, 0.273], [-0.514, 0.252], [-0.488, 0.226], [-0.452, 0.213], [-0.306, 0.204], [0.233, 0.185], [0.974, 0.165]]);
  // the back wheel's arch, and the front edge of the back wing, which leans forward going down and runs out flat along the bottom
  const rim = (y) => zr - Math.sqrt(Math.max(0, (ar + 0.002) ** 2 - (y - wr) ** 2)), edge = line([[0.16, 0.0], [0.19, 0.2], [0.207, 0.33], [0.236, 0.5], [0.294, 0.6], [0.41, 0.678], [0.55, 0.752], [0.62, 0.78]]);
  const wide = (z) => up(z) - lo(z), into = (z, y, l) => [c.skin(z, c.hAt(z, y))[0] - hollow(z, y) + l, y, z]; // the paint under it lies a finger deeper (skadi.js: cut)
  m.mirrorX(() => {
    // THE SCOOP, dark all the way: its skin lies on the hollow of the door
    const za = [TIP, -0.517, -0.502, -0.475, ...(hi ? lin(-0.43, 0.76, 17) : mid ? lin(-0.35, 0.76, 7) : lin(-0.35, 0.76, 6)), END[0] - 0.002];
    const deep = [TIP, 0.05, 0.2, 0.32, 0.43, 0.54, 0.65, END[0] - 0.002], dark = [0.362, 0.354, 0.346, 0.338, 0.33, 0.2, 0.22]; // it goes darker to its end
    for (let i = 0; i < 7; i++) m.surf((z, t) => into(z, lo(z) + wide(z) * t, hi ? 0.005 : mid ? 0.022 : 0.022 + 0.6 * hollow(z, lo(z) + wide(z) * t)), [deep[i], ...za.filter((z) => z > deep[i] + 0.004 && z < deep[i + 1] - 0.004), deep[i + 1]], hi ? [0, 0.05, 0.14, 0.28, 0.46, 0.64, 0.78, 0.86, 0.91, 0.96, 1] : mid ? [0, 0.12, 0.4, 0.88, 0.95, 1] : [0, 0.3, 0.75, 1], RUBBER + dark[i]);
    m.surf((y, k) => { const x = c.skin(0.797, c.hAt(0.797, y))[0]; return [mix(x - 0.012, x - hollow(0.797, y) - 0.01, k), y, 0.797]; }, lin(0.25, 0.572, hi ? 12 : 4), [0, 1], RUBBER); // and a dark wall where it ends
    if (hi) for (let i = 0; i < 12; i++) { const y = 0.36 + i * 0.0155, z1 = edge(y) + 0.02, z0 = z1 - 0.11; m.surf((z, k) => into(z, y + 0.006 * k, 0.006 + 0.012 * k * clamp((z - z0) / 0.05, 0, 1)), lin(z0, z1, 5), [0, 1], CARBON); } // slats at its end
    // THE BACK WING over the end of it: a dark panel as far as the wheel, its front edge rolled in
    const vv = hi ? [0, 0.04, 0.09, ...lin(0.16, 0.94, 11), 0.975, 1] : mid ? [0, 0.08, 0.2, 0.45, 0.7, 1] : [0, 0.12, 0.45, 1];
    const Y = (t, v) => { let z = 0.7, y = 0.4; for (let i = 0; i < 4; i++) { y = mix(lo(z), up(z), v); z = mix(edge(y), rim(y), t); } return [y, z]; }, skin = (t, v) => { const [y, z] = Y(t, v); return out(z, y, 0.008); };
    m.surf(skin, lin(0, 1, hi ? 10 : mid ? 5 : 3), vv, CARBON);
    m.surf((v, k) => { const p = skin(0, v * 0.985), g = k * PI * 0.5; return [p[0] - 0.03 * (1 - Math.cos(g)) - 0.02 * k, p[1], p[2] - 0.006 * Math.sin(g)]; }, vv, hi ? [0, 0.35, 0.7, 1] : [0, 0.6, 1], CARBON);
    m.surf((t, v) => { const p = skin(t * 0.5, v); return [p[0] - 0.045, p[1], p[2]]; }, lin(0, 1, 3), vv, RUBBER);
    // the black turns in round the edge of the arch, before the wheel and behind it, so no paint shows beside the tyre
    const lip = (d, y0, y1, l) => m.surf((v, k) => { const y = mix(y0, y1, v), R = k ? ar - 0.004 : ar + 0.003, z = zr + d * Math.sqrt(Math.max(0, R * R - (y - wr) ** 2)), p = out(z, y, l); return [p[0] - (k > 1 ? 0.06 : 0), p[1], p[2]]; }, lin(0, 1, hi ? 12 : 5), [0, 1, 2], CARBON);
    lip(-1, 0.17, 0.586, 0.009); lip(1, 0.188, 0.611, 0.012); m.surf((k, y) => [c.hw(zr + ar) + mix(-0.16, -0.006, k), y, zr + ar - 0.006], [0, 1], [0.188, 0.25, 0.34], RUBBER);
    if (mid) { // a hair of red round the black
      const n = hi ? 46 : 16, zz = lin(0, 1, n).map((t) => mix(TIP, rim(0.589), t ** 1.4)), g = 0.0045;
      for (const [f, d] of [[up, 1], [lo, -1]]) m.surf((z, k) => { const y = f(z) + d * g * k, e = z > 0.74 || d < 0 ? Math.max(on(z, y, 0.0095)[0], z > edge(y) ? out(z, y, 0.0105)[0] : -9) : on(z, y, 0.0095)[0]; return [e, y, z - (z < -0.5 ? 0.003 * k : 0)]; }, d < 0 ? zz.filter((z) => z < rim(0.166)) : zz, [-0.2, 1], RED);
    }
    // THE HOOK behind the front wheel: the skin by the wheel stands a finger proud of the door and ends in a dark step
    const HO = [[-0.795, 0.625], [-0.85, 0.619], [-0.9, 0.607], [-0.935, 0.583], [-0.944, 0.552], [-0.93, 0.497], [-0.896, 0.418], [-0.849, 0.327], [-0.8, 0.25], [-0.75, 0.216], [-0.7, 0.21], [-0.655, 0.214]], HI = [[-0.795, 0.616], [-0.845, 0.609], [-0.885, 0.599], [-0.911, 0.578], [-0.915, 0.548], [-0.898, 0.503], [-0.862, 0.424], [-0.818, 0.342], [-0.772, 0.27], [-0.733, 0.231], [-0.695, 0.222], [-0.655, 0.219]];
    const by = (P, n) => line(P.map((p, i) => [i, p[n]])), oz = by(HO, 0), oy = by(HO, 1), iz = by(HI, 0), iy = by(HI, 1), last = HO.length - 1, nH = lin(0, last, hi ? 34 : mid ? 12 : 7), slim = (i) => mix(1, 0.6, ss(3, 6, i)), h = (i) => 0.002 + 0.01 * Math.sin(PI * clamp(i / last, 0, 1)) ** 0.7;
    m.surf((i, k) => on(mix(oz(i), iz(i), k * slim(i)), mix(oy(i), iy(i), k * slim(i)), mix(h(i), 0.003, Math.max(k, 0) ** 0.6)), nH, hi ? [0, 0.12, 0.45, 1] : [0, 1], RUBBER);
    m.surf((i, k) => { const e = 0.05, a = clamp(i, e, last - e), tz = oz(a + e) - oz(a - e), ty = oy(a + e) - oy(a - e), q = Math.hypot(tz, ty) || 1, w = 0.09 * k; return on(oz(i) - (ty / q) * -w, oy(i) + (tz / q) * -w, mix(h(i), 0.0004, ss(0, 1, k))); }, nH, hi ? [0, 0.12, 0.35, 0.65, 1] : [0, 1], PAINT);
    if (mid) for (const [a, b] of [[-1.003, -0.936], [-0.894, -0.772]]) m.surf((z, k) => on(z, 0.4975 + 0.145 * (z + 0.988) + 0.004 * k, 0.006), lin(a, b, 4), [0, 1], TRIM);
    // THE DOOR: upright in front, a big round corner, then into the point of the scoop and through it; behind it bows out and leans forward going down
    if (mid) {
      const D = [[-0.685, 0.775], [-0.725, 0.745], [-0.751, 0.705], [-0.766, 0.61], [-0.77, 0.5], [-0.764, 0.42], [-0.752, 0.372], [-0.733, 0.329], [-0.703, 0.296], [-0.663, 0.279], [-0.612, 0.272], [-0.52, 0.272], [-0.35, 0.275], [-0.1, 0.28], [0.05, 0.285], [0.12, 0.305], [0.165, 0.37], [0.222, 0.458], [0.25, 0.494], [0.312, 0.578], [0.384, 0.665], [0.413, 0.72], [0.422, 0.78]], dz = line(D.map((p, i) => [i, p[0]])), dy = line(D.map((p, i) => [i, p[1]]));
      m.surf((i, k) => { const z = dz(i), y = dy(i), e = 0.05, tz = dz(i + e) - dz(i - e), ty = dy(i + e) - dy(i - e), l = Math.hypot(tz, ty) || 1; const Z = z + (ty / l) * 0.006 * k, Y = y - (tz / l) * 0.006 * k; return Z > TIP && Y < up(Z) && Y > lo(Z) ? into(Z, Y, 0.009) : on(Z, Y, 0.006); }, lin(0, D.length - 1, hi ? 78 : 23), [0, 1], RUBBER);
    }
    // the sill: a thin black blade between the wheels
    belt(c, -0.95, 0.955, c.low, (z) => c.low(z) + 0.014, TRIM, 0.004, 14, 2); m.tube([[c.hw(-0.9) - 0.085, 0.094, -0.985, 0.1, 0.027], [c.hw(0) - 0.05, 0.094, 0, 0.11, 0.027], [c.hw(0.9) - 0.065, 0.094, 0.98, 0.1, 0.027]], RUBBER, hi ? 10 : 6, 6);
    // THE DOOR GLASS ends in a round corner; the paint behind it is the door's own. s = how high on the glass, 0 at the foot
    const an = (s) => Math.asin(clamp(s, 0, 1) ** (1 / S.crown)), top = Math.sin(RA(0.36)) ** S.crown, zg = (s) => { const w = clamp((s - 0.12) / 0.6, 0, 1); return -0.01 + 0.342 * Math.sqrt(1 - (1 - w) ** 2); }, sv = (hi ? lin(0, 1, 15) : mid ? lin(0, 1, 7) : lin(0, 1, 4)).map((t) => mix(0.1, top, t ** 1.5));
    m.surf((t, s) => { const a = an(s); return off(mix(zg(s), DOOR(a) + 0.001, t), a, 0.0085); }, hi ? lin(0, 1, 6) : [0, 0.5, 1], sv, PAINT + 0.0012);
    if (mid) m.surf((s, k) => { const a = an(s); return off(zg(s) - 0.02 * k * (0.4 + 0.6 * clamp((s - 0.12) / 0.5, 0, 1)) + 0.002, a, 0.0045 + 0.004 * (1 - k)); }, sv, [0, 1], TRIM); // the dark rim of the glass along it
    m.surf((z, w) => { const b = c.ys(z) - 0.05, s = (crest(z) + mix(-0.03, 0.012 - 0.03 * clamp(z / 0.14, 0, 1), w) - b) / (c.roof(z) - b); return off(z, an(s), 0.004); }, lin(0, 1, hi ? 40 : 13).map((t) => mix(-0.95, 0.14, t)), [0, 1], TRIM); // the foot of the glass
    m.surf((z, w) => off(z, RA(z) + mix(-0.075, 0.012, w), 0.006), lin(-0.46, 0.352, hi ? 14 : 5), [0, 1], TRIM); // over the door glass
    m.surf((t, w) => { const zt = -0.27, z = mix(-0.545, zt, t) + w * mix(1, 1.25, t), s = mix(0.1, Math.sin(RA(zt)) ** S.crown, t), a = an(s); return off(z, a, 0.005); }, lin(0, 1, hi ? 9 : 4), [-0.02, 0, 0.02], TRIM); // the leaning pillar at the mirror
    if (mid) m.surf((s, k) => { const a = an(s); return off(DOOR(a) + 0.007 * k, a, 0.0105); }, sv, [0, 1], TRIM);
    // the back corner under the lamps is dark too, down to the floor that turns up behind the wheel (a tail of the car's own, S.end, brings its own)
    if (!S.end) {
      const zb = (y) => zr + Math.sqrt(Math.max(0, (ar + 0.002) ** 2 - (y - wr) ** 2)), yt = () => 0.6;
      m.surf((t, v) => { let z = 1.8, y = 0.4; for (let i = 0; i < 4; i++) { y = mix(Math.max(c.low(Math.max(z, 1.6)), 0.118), yt(z), v); z = mix(zb(y), c.Z1, t); } return on(z, y, 0.0085 + 0.008 * clamp((0.4 - y) / 0.1, 0, 1) + 0.014 * clamp((0.24 - y) / 0.06, 0, 1) * clamp((1.8 - z) / 0.06, 0, 1)); }, lin(0, 1, hi ? 9 : 5), lin(0, 1, hi ? 16 : 6), CARBON);
      if (mid) m.surf((t, k) => { const z = mix(zb(0.6), c.Z1, t); return on(z, yt(z) + 0.0045 * k, 0.0085); }, lin(0, 1, 9), [-0.2, 1], RED);
    if (mid) { // a seam along the dark corner and a slim lamp let into it
      m.surf((t, k) => on(mix(zb(0.467), c.Z1, t), 0.467 + 0.005 * k, 0.0085), lin(0, 1, 7), [0, 1], RUBBER);
      m.surf((t, k) => on(mix(1.745, 1.85, t), 0.42 + 0.009 * k * Math.min(1, 0.55 + 6 * Math.min(t, 1 - t)), 0.0105), lin(0, 1, 7), [-1, 1], c.METAL);
    } }
    // the mirror: an egg on a thin upright stalk, by the pillar and well out from the glass
    { const z = -0.42, X = 0.89, Y = 0.872; m.tube([[0.845, c.ys(z) - 0.02, z - 0.01, 0.02, 0.035], [0.855, 0.82, z, 0.012, 0.024], [X - 0.015, Y - 0.03, z + 0.01, 0.014, 0.024]], TRIM, hi ? 8 : 4, hi ? 8 : 5);
      m.tube([[X, Y - 0.006, z - 0.082, 0.01, 0.006], [X, Y - 0.004, z - 0.06, 0.056, 0.032], [X, Y, z - 0.01, 0.086, 0.05], [X, Y + 0.002, z + 0.055, 0.092, 0.055], [X, Y + 0.002, z + 0.075, 0.082, 0.048]], TRIM, hi ? 12 : 6, hi ? 18 : 9, 0.95); m.tube([[X, Y + 0.002, z + 0.071, 0.08, 0.046], [X, Y + 0.002, z + 0.0715, 0.002, 0.002]], c.LENS, 2, hi ? 18 : 9, 0.95); }
  });
  // the one wiper of the far form. The near form wears the one that moves (wipers.js)
  if (mid && !hi) { m.surf((z, k) => off(z, PI / 2 + k * mix(0.06, 0.022, (z + 1.36) / 0.62), 0.02 - 0.014 * Math.abs(k)), lin(-1.36, -0.74, hi ? 12 : 6), [-1, 0, 1], TRIM); }
}

// ---------------------------------------------------------------- its wheel: nine thin straight spokes, dark, from a small middle right out to the edge of the rim, one nut; nine bright arcs on the rim between them
export function fork({ m, r, rr, h, q, lin, lathe, BLUE, TRIM, RUBBER }) {
  const TAU = PI * 2, R = r * 0.834, R1 = r * 0.77, N = 9, near = q > 0.7; lathe([[h + 0.0085, R], [h + 0.009, R - 0.004], [h + 0.0085, R1], [h + 0.004, R1 - 0.006]], TRIM); lathe([[h + 0.004, R1 - 0.006], [h - 0.012, R1 - 0.014], [h - 0.09, R1 - 0.02]], RUBBER); lathe([[h - 0.102, r * 0.53], [h - 0.1, r * 0.72]], RUBBER);
  const hub = 0.034, D = 0.045, x = (t) => h - D + (D + 0.0095) * Math.max(0, t) ** 1.4, n = near ? 9 : 4, face = () => h + 0.0105;
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * TAU, f = (t, v) => { const d = hub + (R - 0.004 - hub) * t, u = (v - 0.5) * (0.042 - 0.018 * t) + 0.022 * Math.max(0, 1 - t) ** 1.5; return [Math.max(x(t), d > R1 ? face(d) + 0.001 : -9) - 0.006 * Math.abs(2 * v - 1), Math.cos(a0) * d - Math.sin(a0) * u, Math.sin(a0) * d + Math.cos(a0) * u]; };
    m.surf(f, lin(0, 1, n), [0, 0.5, 1], TRIM); if (near) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.03 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], TRIM);
    const g = 0.045; m.surf((s, w) => { const a = a0 + mix(g, TAU / N - g, s), d = mix(R1 + 0.0015, R - 0.0025, w); return [face(d), Math.cos(a) * d, Math.sin(a) * d]; }, lin(0, 1, near ? 6 : 3), [0, 1], BLUE); // skadi.js: hue
  }
  m.cyl(h - D + 0.004, 0, 0, 0.05, 0.062, 0.024, TRIM, 'x', near ? 18 : 9); m.cyl(h - D + 0.02, 0, 0, 0.026, 0.03, 0.014, RUBBER, 'x', near ? 9 : 6);
}
// low tyres on a rim smaller than the shared one: the side wall comes further in and covers its edge
fork.bed = 2; // the bed of the rim is dark (vehicles.js: SLOT.TRIM)
fork.tyre = (h, r) => [[-h, r * 0.79], [-h - 0.004, r * 0.82], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.022, r - 0.006], [h + 0.004, r - 0.03], [h + 0.0115, r * 0.9], [h + 0.012, r * 0.86], [h + 0.0105, r * 0.838], [h + 0.007, r * 0.83]];
