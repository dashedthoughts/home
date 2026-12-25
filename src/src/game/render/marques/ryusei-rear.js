// RYUSEI TT: the back, what stands on it: the number in the black floor, one big pipe on the right, a black spine down the back glass and a black blade of a wing on two legs.
// k = what the body lends: its skin, and the tools that lay things on it. What is sawn into the skin is in ryusei-kit-rear.js.
import { ss, mix, plateText } from './tools.js';
import { pieces, floorZ } from './ryusei-kit-rear.js';
const { PI, sin, cos, abs, max, sqrt } = Math, TAU = PI * 2;

export function rear(c, { at, turn, tailZ, topY, rod }) {
  const { m, hi, mid, lin, lamps, TRIM, RUBBER, METAL, RIM } = c, far = (a, b) => (hi ? a : b);
  pieces(c, { at, tailZ });
  plateText(c, [0, 0.405, floorZ(tailZ, 0, 0.405) + 0.014], 'RYU-026', 0.31, 0.15, RIM, RUBBER);
  // what closes it below, and the pipe
  m.surf((x, t) => [x * 0.655, mix(0.17, 0.2, t * t), mix(1.5, 1.96, t) - 0.05 * x ** 4 * t], lin(-1, 1, far(9, 5)), lin(0, 1, 4), TRIM);
  { const X = 0.5, y = 0.268, d = [0, 0.03, 1], r = 0.072; if (mid) rod([[X, y - 0.01, 1.6], [X, y - 0.003, 1.92]], 0.06, METAL, 12); turn([X, y, 1.94], d, [[r - 0.002, -0.06], [r, 0.145], [r + 0.003, 0.156], [r - 0.002, 0.161], [r - 0.007, 0.147]], METAL, 30); turn([X, y, 1.94], d, [[r - 0.007, 0.152], [r - 0.008, 0.02], [0.0005, 0.02]], RUBBER, 24); lamps.pipe.push([X, y, 2.09]); }

  // the wing: a black blade as wide as the tail, bowed up in the middle, its ends bent down; two legs lean in and back from the edges of the hatch
  { const B = 0.785, y = (x) => 1.03 + 0.03 * (1 - (x / B) ** 2), z = (x) => 1.9 - 0.03 * x * x, Z = 0.25, // the blade up to B, then the ends
      edge = (s) => { if (s < B) return [s, y(s), 0]; const l = s - B, k = max(0, l - 0.02); return [B + l * 0.95 - 0.42 * k, y(B) - 0.35 * (l - k) - 0.84 * k, ss(0, 0.05, l)]; },
      skin = (s, a) => { const q = abs(s), [ex, ey, e] = edge(q), t = 0.5 + 0.5 * cos(a), ch = Z * (1 - 0.12 * e), up = 0.017 * sin(a) * sqrt(1 - 0.8 * t) - 0.036 * t * (1 - t) + 0.036 * (t - 0.5), nx = e * 0.75; return [Math.sign(s) * (ex + up * nx), ey + up * (1 - 0.3 * e), z(q) + (t - 0.5) * ch + 0.1 * max(0, q - B)]; },
      S = hi ? [0, 0.16, 0.32, 0.48, 0.62, 0.72, 0.78, 0.8, 0.82, 0.845, 0.87, 0.9, 0.93] : [0, 0.4, 0.78, 0.85, 0.93], A = lin(0, TAU, far(20, 10));
    m.surf(skin, [...S.slice(1).reverse().map((v) => -v), ...S], A, TRIM); for (const s of [-1, 1]) m.surf((t, k) => skin(s * 0.93, mix(PI, 0, t) * (k ? 1 : -1)), lin(0, 1, far(9, 5)), [0, 1], TRIM);
    m.mirrorX(() => m.surf((t, a) => { const zc = mix(1.7, 1.91, max(0, t) ** 0.8), w = mix(0.115, 0.062, ss(0, 0.7, t)), x = mix(0.602, 0.505, t); return [x + 0.0095 * sin(a), mix(topY(0.602, 1.7) - 0.025, y(0.505) + 0.004, t), zc + w * cos(a)]; }, lin(0, 1, far(12, 5)), lin(0, TAU, far(16, 8)), TRIM)); }
  if (mid) m.surf((x, t) => { const z = mix(0.8, 1.63, t), X = x * mix(0.075, 0.06, t); return [X, topY(X, z) + 0.003, z]; }, [-1, 0, 1], lin(0, 1, far(18, 8)), TRIM); // the spine of the back glass
}
