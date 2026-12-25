import { clamp, ss, mix } from './tools.js';
import { spline } from './skin.js';

// TENRAI HX, what belongs to its side: the cut of the door, the shade in the hollow, the mirrors and the wheel
const { cos, sin, max, min, abs, sqrt, sign, PI } = Math;

/** where the door ends: one line from the corner of the roof down to the sill, leaning forward as it falls. Height -> place along the car */
export const doorCut = spline([[0.12, 0.218], [0.315, 0.27], [0.45, 0.303], [0.64, 0.355], [0.72, 0.376], [0.9, 0.405], [1.0, 0.412]]);
/** where the paint of the hollow runs out and the black of the mouth begins, under the front lip of the hip */
export const mouthFrom = (y) => 0.438 - 0.1 * ss(0.5, 0.63, y);
/** the light in the hollow: none falls into it from above, so it is a darker red than the skin round it, and darkest where it goes in under the hip. A slot and a fraction is a shade of it */
export const dusk = (PAINT, ridge, brow) => (q) => { const z = q[2], up = q[1] - ridge(z), k = ss(0.045, 0.08, up) * (0.15 + 0.02 * ss(0.1, 0.01, brow(min(0, z)) - q[1])) + 0.12 * ss(0.15, 0.46, z) * ss(0.01, 0.06, up); return PAINT + (k < 0.07 ? 0 : clamp(k, 0.13, 0.29)); };

/** a mirror: half a drop, cut off behind by its glass, which looks in at the driver; deep and blunt towards the car, drawn out to a point at the outside; black below.
 *  It is carried by one flat blade, thin from the front and a hand wide from the side, that comes up from the foot of the screen */
export function mirror({ m, lin, hi, mid, PAINT, TRIM, RUBBER, LENS }) {
  const n = (a, b) => (hi ? a : b), C = [0.978, 0.926, -0.422], E = [0.84, 0.54], F = [0.54, -0.84]; // the middle of the glass, along the glass, and forward
  const P = (t, a, k = 1) => { const c = cos(a), s = sin(a), out = -0.1 + 0.208 * sqrt(max(0, 1 - max(0, t) ** 2.4)), inn = -0.09 - 0.012 * t, w = (out - inn) / 2, x = (out + inn) / 2 + w * k * sign(c) * abs(c) ** 0.72, u = clamp((x + 0.09) / 0.19, 0, 1), h = (s > 0 ? 0.062 * sqrt(1 - 0.88 * t ** 3) : 0.055 * sqrt(1 - 0.86 * t ** 3)) * (1 - 0.7 * u ** 1.8), d = 0.114 * t; return [C[0] + E[0] * x + F[0] * d, C[1] + k * h * sign(s) * abs(s) ** 0.72 - 0.006 * u + 0.008 * t, C[2] + E[1] * x + F[1] * d]; };
  const T = n([0, 0.12, 0.3, 0.48, 0.64, 0.78, 0.89, 0.96, 0.9999], [0, 0.4, 0.75, 0.9999]), low = 0.42;
  m.surf((t, a) => P(t, a), T, lin(-low, PI + low, n(17, 8)), PAINT); m.surf((t, a) => P(t, a), T, lin(PI + low, PI * 2 - low, n(9, 4)), TRIM);
  m.surf((k, a) => { const p = P(0, a, 1 - 0.07 * k); return [p[0] - F[0] * (0.004 - 0.009 * k), p[1], p[2] - F[1] * (0.004 - 0.009 * k)]; }, [0, 1], lin(0, PI * 2, n(25, 11)), RUBBER); m.surf((k, a) => P(0.03, a, max(k, 1e-3) * 0.95), [0, 1], lin(0, PI * 2, n(25, 11)), LENS);
  const arm = spline([[0, [0.975, 0.892, -0.53, 0.03]], [0.3, [0.89, 0.864, -0.55, 0.031]], [0.7, [0.77, 0.812, -0.566, 0.033]], [1, [0.7, 0.774, -0.582, 0.045]], [1.2, [0.665, 0.738, -0.598, 0.066]]]);
  m.surf((t, a) => { const [x, y, z, w] = arm(t), c = cos(a), s = sin(a), th = 0.0075 + 0.006 * ss(0.8, 1.2, t); return [x - 0.42 * th * s, y + 0.9 * th * s - 0.006 * c, z + w * c]; }, lin(0, 1.2, n(12, 5)), lin(0, PI * 2, n(11, 7)), TRIM); void mid;
}

/** a plain star of five: each spoke broad at the hub, drawn out almost to a point at the rim, with one sharp ridge down its middle; everything behind it lies open to the eye */
export function star({ m, r, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER }) {
  const T = PI * 2, back = h > 0.15, D = back ? 0.05 : 0.032, near = q > 0.7, n = q > 0.5 ? 9 : 3, RO = r * (back ? 0.79 : 0.828), RI = rr - 0.011, R0 = 0.03, R1 = RI + 0.004;
  lathe([[h + 0.003, RO + 0.001], [h + 0.0095, RO - 0.0025], [h + 0.0105, RO - 0.008], [h + 0.0078, RO - 0.012]], RIM); lathe([[h + 0.0078, RO - 0.012], [h + 0.0092, RI + 0.004], [h + 0.0065, RI], [h - 0.012, RI - 0.0045]], RIM); // the lip: a bright edge, a shallow step, and the fall into the bed
  if (near) { lathe([[h - 0.1035, rr * 0.38], [h - 0.1025, rr * 0.84]], METAL + 0.17); lathe([[h - 0.0738, rr * 0.2], [h - 0.0738, rr * 0.47], [h - 0.1035, rr * 0.51]], RUBBER); // the brake disc, nearly as large as the rim, and its dark bell
    const dot = (rad, a, s, x, slot) => m.surf((u, v) => [x, cos(a) * (rad + u * s) - sin(a) * v * s, sin(a) * (rad + u * s) + cos(a) * v * s], [-1, 1], [-1, 1], slot);
    for (let k = 0; k < 10; k++) dot(rr * 0.435, (k / 10) * T, 0.0045, h - 0.0726, METAL + 0.36); for (let k = 0; k < 36; k++) dot(rr * [0.58, 0.68, 0.78][k % 3], (k / 36) * T, 0.0034, h - 0.1012, RUBBER); } // the pins that hold it, and its holes
  const X = (t) => h - D + (D + 0.004) * max(0, t) ** 1.6, R = (t) => mix(R0, R1, t), W = (t) => mix(0.047, 0.0135, ss(-0.1, 1.0, t) * 0.4 + 0.6 * t) + 0.006 * ss(0.95, 1, t);
  for (let k = 0; k < 5; k++) {
    const a0 = (k / 5) * T + PI, put = (r_, u, x) => [x, cos(a0) * r_ - sin(a0) * u, sin(a0) * r_ + cos(a0) * u], f = (t, v) => put(R(t), v * W(t), X(t) - 0.024 * abs(v) * (1 - 0.5 * t));
    for (const s of [-1, 1]) m.surf((t, v) => f(t, s * v), lin(0, 1, n), [0, 1], RIM); // two flat faces that meet in the ridge
    if (q > 0.5) for (const s of [-1, 1]) m.surf((t, e) => { const p = f(t, s); return [p[0] - 0.03 * e, p[1], p[2]]; }, lin(0.1, 1, near ? 7 : 3), [0, 1], TRIM);
  }
  m.cyl(h - D - 0.004, 0, 0, 0.054, 0.066, 0.03, RIM, 'x', near ? 18 : 10); m.cyl(h - D + 0.014, 0, 0, 0.034, 0.04, 0.012, RIM, 'x', near ? 16 : 8); if (near) { m.cyl(h - D + 0.0215, 0, 0, 0.03, 0.032, 0.004, RIM + 0.36, 'x', 14); m.cyl(h - D + 0.0225, 0, 0, 0.0255, 0.0265, 0.005, TRIM, 'x', 14); }
}
star.bed = 13.16; // the barrel of the rim lies in the shade behind the spokes (vehicles.js: buildWheel, SLOT.RIM)
/** a low tyre: the front one stands lower over its rim than the back one, and the rim comes further out than the shared one */
star.tyre = (h, r, rr, q) => { const R = r * (h > 0.15 ? 0.79 : 0.828); return q < 0.7 ? [[-h, rr], [-h, r - 0.025], [-h + 0.045, r], [h - 0.045, r], [h, r - 0.025], [h + 0.003, R - 0.004]] : [[-h, rr], [-h - 0.003, rr + 0.02], [-h, r - 0.03], [-h + 0.018, r - 0.007], [-h + 0.045, r], [h - 0.045, r], [h - 0.018, r - 0.006], [h - 0.004, r - 0.018], [h + 0.003, r - 0.034], [h + 0.005, R + 0.003], [h + 0.002, R - 0.006]]; };
