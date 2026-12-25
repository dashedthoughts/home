// RYUSEI TT: the back, what stands on it: the number in the black floor, one big pipe on the right, a black spine down the back glass and a black blade of a wing on two legs.
// k = what the body lends: its skin, and the tools that lay things on it. What is sawn into the skin is in ryusei-kit-rear.js.
import { ss, mix, plateText } from './tools.js';
import { crest } from './ryusei-kit-side.js';
import { pieces, floorZ } from './ryusei-kit-rear.js';
import { TAIL as SWEEP, LIP } from './ryusei-form.js';
const { PI, sin, cos, abs, max, min, sqrt } = Math, TAU = PI * 2;

export function rear(c, { at, turn, tailZ, topY, rod, line }) {
  const { m, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, RIM } = c, far = (a, b) => (hi ? a : b);
  pieces(c, { at, tailZ });
  plateText(c, [0, 0.405, floorZ(tailZ, 0, 0.405) + 0.014], 'RYU-026', 0.31, 0.15, RIM, RUBBER);
  crest(c, (x, y) => tailZ(x, y), 0.735, 1);
  // what closes it below, and the pipe
  m.surf((x, t) => [x * 0.655, mix(0.17, 0.2, t * t), mix(1.5, 1.96, t) - 0.05 * x ** 4 * t], lin(-1, 1, far(9, 5)), lin(0, 1, 4), TRIM);
  { const X = 0.5, y = 0.275, d = [0, 0.03, 1], r = 0.074; if (mid) rod([[X, y - 0.01, 1.6], [X, y - 0.003, 1.92]], 0.06, METAL, 12); turn([X, y, 1.94], d, [[r - 0.002, -0.06], [r, 0.145], [r + 0.003, 0.16], [r - 0.002, 0.168], [r - 0.012, 0.164], [r - 0.015, 0.13]], RIM, 30); turn([X, y, 1.94], d, [[r - 0.015, 0.132], [r - 0.017, 0], [0.0005, 0]], RUBBER, 24); lamps.pipe.push([X, y, 2.09]); }

  // the lip along the tail's upper edge, arched up in the middle, with its own shadow under it
  { const W = 0.665, p = (x, t) => { const f = min(1, abs(x) / W), k = 1 - ss(0.86, 1, f), ze = 2.1 + SWEEP(abs(x)), yb = topY(x, ze - 0.12), e = LIP(abs(x)), h = k * (0.016 + 0.028 * (1 - f * f)); return [[x, yb - 0.002, ze - 0.12], [x, mix(yb, e, 0.45) + h * 0.32, ze - 0.065], [x, e + h * 0.8, ze - 0.015], [x, e + h + 0.001, ze + 0.024 * k], [x, e + h - 0.008 * k, ze + 0.03 * k], [x, e + h * 0.35 - 0.012 * k, ze + 0.012 * k], [x, e - 0.022, tailZ(x, e - 0.022) - 0.004]][Math.round(t)]; };
    m.surf(p, lin(W, -W, far(33, 11)), [0, 1, 2, 3], PAINT); m.surf(p, lin(W, -W, far(33, 11)), [3, 4], PAINT); m.surf(p, lin(W, -W, far(33, 11)), [4, 5, 6], PAINT); if (hi) for (const s of [-1, 1]) line(lin(0.002 * s, s * 0.53, 14).map((x) => [x, LIP(abs(x)) - 0.021]), 2, 1, 0.002); }

  // the wing: a black blade as wide as the tail, bowed up in the middle, its ends bent down; two legs lean in and back from the edges of the hatch
  { const B = 0.785, y = (x) => 1.03 + 0.03 * (1 - (x / B) ** 2), z = (x) => 1.9 - 0.03 * x * x, Z = 0.25, // the blade up to B, then the ends
      edge = (s) => { if (s < B) return [s, y(s), 0]; const l = s - B, a = min(1, l / 0.09) * 1.15, k = max(0, l - 0.09), R = 0.09 / 1.15; return [B + R * sin(a) + k * cos(1.15), y(B) - R * (1 - cos(a)) - k * sin(1.15), ss(0, 0.09, l)]; },
      skin = (s, a) => { const q = abs(s), [ex, ey, e] = edge(q), t = 0.5 + 0.5 * cos(a), ch = Z * (1 - 0.12 * e - 0.5 * ss(0.03, 0.15, q - B)), up = 0.0155 * (1 - 0.35 * e) * sin(a) * sqrt(1 - 0.8 * t) - 0.036 * t * (1 - t) + 0.036 * (t - 0.5), nx = e * 0.75; return [Math.sign(s) * (ex + up * nx), ey + up * (1 - 0.3 * e), z(q) + (t - 0.5) * ch + 0.1 * max(0, q - B)]; },
      S = hi ? [0, 0.16, 0.32, 0.48, 0.62, 0.72, 0.78, 0.8, 0.82, 0.845, 0.87, 0.9, 0.93] : [0, 0.4, 0.78, 0.85, 0.93], A = lin(0, TAU, far(20, 10));
    m.surf(skin, [...S.slice(1).reverse().map((v) => -v), ...S], A, TRIM); for (const s of [-1, 1]) for (const o of [[0, 1], [1, 0]]) m.surf((t, k) => skin(s * 0.93, mix(PI, 0, t) * (o[Math.round(k)] ? 1 : -1)), lin(0, 1, far(9, 5)), [0, 1], TRIM);
    m.mirrorX(() => m.surf((t, a) => { const zc = mix(1.7, 1.91, max(0, t) ** 0.8), w = mix(0.07, 0.036, ss(0, 0.6, t)), x = mix(0.602, 0.505, t); return [x + 0.0095 * sin(a), mix(topY(0.602, 1.7) - 0.025, y(0.505) + 0.004, t), zc + w * cos(a)]; }, lin(0, 1, far(12, 5)), lin(0, TAU, far(16, 8)), TRIM)); }
  if (mid) m.surf((x, t) => { const z = mix(0.8, 1.63, t), X = x * mix(0.075, 0.06, t); return [X, topY(X, z) + 0.003, z]; }, [-1, 0, 1], lin(0, 1, far(18, 8)), TRIM); // the spine of the back glass
}
