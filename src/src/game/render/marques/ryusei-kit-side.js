// RYUSEI TT, the wide kit along its side: the deep polished wheel, the mirror, the little marker behind the front wheel.
import { ss, mix } from './tools.js';
const { PI, sin, cos, abs } = Math, TAU = PI * 2;

/** five plain flat broad spokes between a round cap and a wide polished lip with a ring of small bolts. The wide back wheel wears it deeper */
export function star({ m, r: T, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER }) {
  const R = T - 0.041, W = R - 0.045, back = h > 0.14, top = h + 0.012, sg = q > 0.9 ? 56 : undefined, D = back ? 0.058 : 0.03, F = top - D, n = q > 0.5 ? 8 : 3, up = top - (back ? 0.03 : 0.016);
  lathe([[h - 0.012, R + 0.003], [top - 0.003, R + 0.002], [top, R - 0.002], [top - 0.001, R - 0.006], [top - 0.007, R - 0.01], [up, R - 0.016], [up - 0.003, W + 0.008], [F - 0.002, W], [F - 0.05, W - 0.004], [-h * 0.6, Math.min(W, rr) - 0.012]], RIM, sg); // the lip, its step, and the barrel behind
  const half = (r) => mix(0.044, 0.0375, ss(0.05, 0.19, r)) + 0.012 * ss(W - 0.035, W + 0.004, r) ** 1.6, face = (r) => F + 0.004 - 0.006 * ss(0.05, W, r);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU, f = (t, v) => { const r = mix(0.03, W + 0.004, t), e = (v - 0.5) * 2, u = e * half(r); return [face(r) - 0.004 * e * e - 0.004 * ss(0.75, 1, abs(e)), cos(a) * r - sin(a) * u, sin(a) * r + cos(a) * u]; };
    m.surf(f, lin(0, 1, n), q > 0.5 ? [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1] : [0, 1], RIM);
    if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.026 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], RIM);
  }
  m.cyl(F + 0.002, 0, 0, 0.057, 0.061, 0.014, RIM, 'x', q > 0.5 ? 30 : 12);
  m.cyl(h - 0.0735, 0, 0, W - 0.01, W - 0.01, 0.004, RUBBER, 'x', q > 0.5 ? 30 : 12); if (q > 0.5) m.surf((r, a) => [h - 0.0705, cos(a) * r, sin(a) * r], [0.075, 0.158], lin(0, TAU, 30), METAL); // dark behind the windows, and the brake's disc
  if (q > 0.5) { m.cyl(F + 0.0095, 0, 0, 0.049, 0.049, 0.002, TRIM, 'x', 26); m.cyl(F + 0.011, 0, 0, 0.034, 0.045, 0.008, RIM, 'x', 24); }
  if (q > 0.7) for (let k = 0; k < 30; k++) { const a = ((k + 0.5) / 30) * TAU, s = (R - 0.016 + W + 0.008) / 2; m.cyl(up + 0.001, cos(a) * s, sin(a) * s, 0.0034, 0.0042, 0.008, METAL, 'x', 5); }
}
/** a thin tyre: nineteen inches of rim */
star.tyre = (h, r, rr) => { const R = r - 0.041; return [[-h, rr], [-h - 0.004, rr + 0.02], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.022, r - 0.004], [h - 0.004, r - 0.012], [h + 0.007, r - 0.026], [h + 0.009, R + 0.006], [h + 0.002, R - 0.002]]; };

/** a drop of a mirror, painted, on a painted arm that leans out of the door */
export function mirror({ m, PAINT, LENS, TRIM, hi }) {
  const x = 0.822, y = 0.9, z = -0.33, far = (a, b) => (hi ? a : b);
  m.tube([[x - 0.013, y - 0.004, z - 0.117, 0.002, 0.002], [x - 0.011, y - 0.004, z - 0.109, 0.024, 0.015], [x - 0.006, y - 0.002, z - 0.088, 0.05, 0.031], [x, y, z - 0.035, 0.08, 0.049], [x + 0.002, y, z + 0.03, 0.086, 0.053], [x + 0.002, y, z + 0.046, 0.08, 0.048]], PAINT, far(12, 5), far(20, 8), 0.8);
  m.tube([[x + 0.002, y, z + 0.0462, 0.079, 0.047], [x + 0.002, y, z + 0.04, 0.073, 0.041]], TRIM, 2, far(20, 8), 0.8); m.tube([[x + 0.002, y, z + 0.0405, 0.075, 0.043], [x + 0.002, y, z + 0.042, 0.002, 0.002]], LENS, 2, far(20, 8), 0.8);
  m.tube([[0.735, 0.79, z - 0.05, 0.024, 0.056], [0.752, 0.825, z - 0.04, 0.02, 0.046], [0.775, 0.86, z - 0.025, 0.02, 0.038], [0.8, 0.885, z - 0.01, 0.02, 0.034]], PAINT, far(8, 4), far(12, 7));
}
/** the oval marker low in the wing, behind the front wheel: a pale lens in a dark seat */
export function marker({ m, hi, mid, lin, TRIM, RIM, DRL }, at) {
  if (!mid) return; const z = -0.795, y = 0.285, el = (a, b, up, slot) => m.surf((k, t) => { const Z = z + a * k * cos(t), Y = y + b * k * sin(t), p = at(0, 1, Y, Z); return [p[0] + up * (1.15 - k * k), Y, Z]; }, [0.02, 0.5, 0.8, 1], lin(0, TAU, hi ? 24 : 10), slot);
  el(0.047, 0.022, 0.003, TRIM); el(0.044, 0.0195, 0.006, RIM);
}
/** our own crest, a small shield with three slashes of a claw, on the nose and on the tail. zOf(x, y) = the skin, d = which way it looks */
export function crest({ m, hi, lin, RIM, RUBBER }, zOf, y0, d) {
  if (!hi) return; const wide = (v) => 0.021 * (v < 0.4 ? 1 - 0.1 * sin(v * 7.8) : Math.max(0, 1 - ((v - 0.4) / 0.6) ** 2.2) ** 0.8), put = (x, y, up) => [x, y, zOf(x, y) + d * up];
  for (const [k, up, s] of [[1, 0.003, RIM], [0.84, 0.0045, RUBBER]]) m.surf((u, v) => put(-d * -u * wide(v) * k, y0 + (0.5 - v) * 0.056 * k, up), [-1, 0, 1], lin(0, 1, 13), s);
  for (const i of [-1, 0, 1]) m.surf((u, v) => put(d * (i * 0.0088 + (0.5 - v) * 0.009 + u * 0.0024 * sin(PI * mix(0.12, 0.95, v))), y0 + 0.002 + (0.5 - v) * (0.034 - 0.006 * abs(i)), 0.0062), [-1, 1], lin(0, 1, 6), RIM);
}
