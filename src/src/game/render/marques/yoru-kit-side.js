// YORU 90, the wide street kit, its sides: wings that swell out of the body over each wheel, a skirt that rolls down from the door and ends in a fin, deep dished wheels in bronze.
import { mix, clamp, ss } from './tools.js';
import { wall, push } from './cage.js';

const { PI, sin, cos, abs, min, max } = Math, TAU = PI * 2;
const way = (P, x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const t = clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return mix(P[i][1], P[i + 1][1], t * t * (3 - 2 * t)); };

// ---------------------------------------------------------------- the back wings (the front ones are swollen with the bumper, in yoru-kit-front.js)
// where, how far out, how far they run to the front and to the back before they are gone, and between which heights they roll in under the shoulder
const SWELL = [{ z: 1.215, d: 0.063, a: 0.74, b: 0.74, y0: 0.64, y1: 0.915 }];
/** how far the kit pushes the skin out at (z, y) */
export const swell = (z, y) => { let o = 0; for (const w of SWELL) { const k = z - w.z, l = k < 0 ? w.a : w.b; if (abs(k) < l && y < w.y1) o += w.d * (1 - ss(0.27, l, abs(k))) * (1 - ss(w.y0, w.y1, y)); } return o; };
/** how fine the skin has to be there */
export const fine = (z, y) => (y > 0.5 && swell(z, y) > 0.0005 ? 0.06 : swell(z, y) > 0.0005 ? 0.1 : 9);
/** push the wings out of the finished skin, and turn its light to suit */
export function widen(sk) {
  const W = new Map(), h = 0.004, to = (p) => { let r = W.get(p); if (!r) { r = p; const [x, y, z, a, b, c] = p, k = x > 0.4 ? ss(0.04, 0.34, a) : 0; if (k) { const d = swell(z, y) * k; if (d) { const dy = (k * (swell(z, y + h) - swell(z, y - h))) / (2 * h), dz = (k * (swell(z + h, y) - swell(z - h, y))) / (2 * h), n = [a, b - a * dy, c - a * dz], l = Math.hypot(...n); r = [x + d, y, z, n[0] / l, n[1] / l, n[2] / l]; } } W.set(p, r); } return r; };
  sk.t = sk.all = sk.t.map(([a, b, c, s]) => [to(a), to(b), to(c), s]); sk.bins = {};
}

// ---------------------------------------------------------------- the skirt: it leaves the body under the door, swells out and down, and its lower edge lies on a black blade
const Z0 = -0.973, Z1 = 0.859, OUT = [[Z0, 0.94], [-0.55, 0.921], [0.3, 0.925], [Z1, 0.958]], TOP = 0.292;
export function skirt(c, at) {
  const { m, hi, mid, lin, PAINT, TRIM, RUBBER } = c, X = (z) => way(OUT, z), zs = hi ? [...lin(Z0, 0.5, 18), ...lin(0.5, Z1, 7).slice(1)] : lin(Z0, Z1, mid ? 10 : 5), ts = hi ? [0, 0.1, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.88, 0.94, 0.98, 1] : [0, 0.3, 0.6, 0.85, 1];
  const G = new Map(zs.map((z) => [z, (at(0, 1, TOP, z) || [0.86])[0]])), foot = (z) => { let i = 0; while (i < zs.length - 2 && z > zs[i + 1]) i++; return mix(G.get(zs[i]), G.get(zs[i + 1]), clamp((z - zs[i]) / (zs[i + 1] - zs[i]), 0, 1)); };
  const f = (z, t) => { const x0 = foot(z) - 0.002, x1 = max(X(z), x0 + 0.012); if (t < 0.8) { const k = t / 0.8; return [mix(x0, x1, ss(0.02, 0.98, k)), mix(TOP, 0.142, k), z]; } const a = ((t - 0.8) / 0.2) * PI * 0.5; return [x1 - 0.026 * (1 - cos(a)), 0.142 - 0.03 * sin(a), z]; };
  m.mirrorX(() => {
    m.surf(f, zs, ts, PAINT);
    m.surf((z, t) => { const x = f(z, 1)[0]; return t < 1.5 ? [x + 0.034 * (1 - t) - 0.004, 0.113 - 0.003 * t, z] : [x - 0.2, 0.108, z]; }, zs, [0, 1, 2], TRIM); // the blade
    m.surf((z, t) => [f(z, 1)[0] + 0.03, 0.113 - 0.012 * t, z], zs, [0, 1], TRIM); m.surf((z, t) => [f(z, 1)[0] + 0.03 - 0.24 * t, 0.101, z], zs, [0, 1], TRIM);
    for (const z of [Z0, Z1]) m.surf((t, k) => { const p = f(z, t); return [mix(p[0], 0.82, k), p[1], z]; }, ts, [0, 1], z < 0 ? PAINT : RUBBER); // closed towards the wheels
    if (mid) { // the fin: it grows out of the skirt and stands up ahead of the wheel
      const zf = hi ? [0.52, 0.6, 0.68, 0.74, 0.79, 0.825, 0.846, 0.857] : [0.52, 0.68, 0.79, 0.857], up = (z) => 0.15 + 0.125 * ss(0.5, 0.84, z) - 0.012 * ss(0.84, 0.857, z), xo = (z, y) => X(z) - 0.004 + 0.017 * ss(0.5, 0.74, z) * ss(0.13, 0.17, y);
      m.surf((z, t) => { const y = mix(0.118, up(z), t); return [xo(z, y), y, z]; }, zf, hi ? [0, 0.15, 0.35, 0.6, 1] : [0, 0.4, 1], PAINT); m.surf((z, t) => [xo(z, up(z)) - 0.013 * t, up(z), z], zf, [0, 1], PAINT); m.surf((z, t) => { const y = mix(0.118, up(z), t); return [xo(z, y) - 0.013, y, z]; }, zf, [0, 1], PAINT); m.surf((t, k) => { const y = mix(0.118, up(0.857), t); return [xo(0.857, y) - 0.013 * k, y, 0.857]; }, [0, 1], [0, 1], PAINT);
    }
  });
}

/** the duct between the door and the rear wing: sawn out along the hollow's round back edge, dark behind. end(y) = that edge */
export function duct({ sk, half, m, hi, lin, PAINT, TRIM, RUBBER }, end) {
  const o = [[0.664, 0.352], ...lin(0.334, 0.534, hi ? 16 : 6).map((y) => [end(y) + 0.003, y]), [0.66, 0.518]], { rim } = sk.cut(o, [2, 1], (x) => x > 0.6), lip = (p) => [p[0] - 0.012, p[1], p[2]];
  half.push(...wall(rim, lip, PAINT), ...wall(push(rim, lip), (p) => [0.8, p[1], p[2]], RUBBER)); m.mirrorX(() => { m.surf((z, y) => [0.802, y, z], [0.63, 0.75], [0.32, 0.55], RUBBER); if (hi) for (const y of [0.385, 0.433, 0.481]) m.box(0.832, y, 0.703, 0.05, 0.006, 0.066, TRIM); });
}

// ---------------------------------------------------------------- the wheel: a polished rim, six broad spokes in bronze (the slot of the calipers, which are bronze too) that sink towards the middle, a small nut. No cap, no mark
const RIMR = 0.985;
export function deep({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER, CALIPER: BRONZE }) {
  const R = rr * RIMR, good = q > 0.7, face = (r) => h - 0.1 + 0.064 * clamp((r - R * 0.2) / (R * 0.7), 0, 1) ** 1.5, wide = (r) => mix(0.034, 0.023, ss(R * 0.15, R * 0.5, r)) + 0.016 * ss(R * 0.68, R * 0.9, r), r1 = R * 0.9;
  lathe([[h + 0.004, R + 0.004], [h + 0.0095, R - 0.001], [h + 0.0085, R - 0.007], [h + 0.001, R - 0.0105]], RIM); lathe([[h + 0.001, R - 0.0105], [h - 0.03, R - 0.017], [h - 0.036, r1 + 0.001]], RIM); lathe([[h - 0.036, r1 + 0.001], [h - 0.1, r1 - 0.004]], METAL);
  lathe([[h - 0.122, R * 0.8], [h - 0.1215, R * 0.4]], METAL); lathe([[h - 0.121, R * 0.4], [h - 0.119, 0.001]], RUBBER); // the disc
  const T = good ? [R * 0.12, R * 0.22, R * 0.34, R * 0.46, R * 0.58, R * 0.7, R * 0.8, R * 0.87, r1 + 0.002] : [R * 0.12, R * 0.5, r1];
  for (let k = 0; k < 6; k++) { const a0 = (k / 6) * TAU, ca = cos(a0), sa = sin(a0), f = (r, v) => { const u = v * wide(r); return [face(r) - 0.005 * abs(v) ** 5, ca * r - sa * u, sa * r + ca * u]; };
    m.surf(f, T, good ? [-1, -0.8, 0, 0.8, 1] : [-1, 1], BRONZE); if (q > 0.5) for (const v of [-1, 1]) m.surf((r, e) => { const p = f(r, v); return [p[0] - 0.034 * e, p[1], p[2]]; }, T, [0, 1], BRONZE); }
  const c0 = face(R * 0.2); lathe([[c0 - 0.004, R * 0.27], [c0 + 0.004, R * 0.25], [c0 + 0.006, R * 0.15], [c0 - 0.002, R * 0.135]], BRONZE); lathe([[c0 - 0.002, R * 0.135], [c0 + 0.014, R * 0.1], [c0 + 0.016, 0.0005]], TRIM);
  if (good) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; m.cyl(c0 + 0.007, cos(a) * R * 0.2, sin(a) * R * 0.2, 0.0085, 0.0085, 0.014, METAL, 'x', 8); }
}
deep.bed = 2; deep.deep = 0.03; // the barrel is dark, the disc sits further in
deep.tyre = (h, r, rr) => { const R = rr * RIMR; return [[-h, rr], [-h - 0.004, rr + 0.02], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.02, r - 0.005], [h - 0.004, r - 0.019], [h + 0.004, r - 0.034], [h + 0.0075, rr + 0.014], [h + 0.007, R + 0.01], [h + 0.0045, R + 0.002], [h - 0.01, R]]; };
