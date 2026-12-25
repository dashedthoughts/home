// ALISEO V6: the front. Two soft crests from the lamps to the corners of the screen, a slim mouth with a black tray below it and a slot round each end of it, and the lamps:
// a clear kite on the wing, and inside of it, toward the nose, a black hollow for air with one white bar of light lying on its upper edge like a brow.
import { ss, mix, clamp } from './tools.js';
import { push, wall } from './cage.js';

const { exp, floor, min } = Math;
/** the floor of a hole looks down, away from the light: so it is black by day as well */
export const dark = (T) => T.map(([a, b, d, s]) => [...[a, b, d].map((p) => [p[0], p[1], p[2], 0, -0.95, -0.3]), s]);
/** the front ends of the long lines of the form (aliseo-form.js), [z, x, y]: F = the flank from the sill up, T = the top from the crown to the middle. F3 is the level edge of the beak with
 *  a line close under and over it, F5 and T0 are the lower and the upper edge of the lamp, T2 and T3 the high and the low side of the crease in the bonnet */
export const BEAK = {
  F2: [[-2.09, 0.7, 0.41], [-1.85, 0.9, 0.432], [-1.7, 0.945, 0.45], [-1.6, 0.96, 0.47]],
  F3: [[-2.11, 0.705, 0.44], [-1.85, 0.912, 0.468], [-1.7, 0.954, 0.49], [-1.6, 0.969, 0.51]],
  F4: [[-2.095, 0.69, 0.468], [-1.85, 0.888, 0.5], [-1.7, 0.943, 0.53], [-1.6, 0.961, 0.578]],
  F5: [[-2.055, 0.635, 0.505], [-1.85, 0.822, 0.532], [-1.7, 0.897, 0.575], [-1.6, 0.914, 0.642]],
  T0: [[-2.04, 0.565, 0.542], [-1.85, 0.735, 0.602], [-1.7, 0.815, 0.655], [-1.6, 0.832, 0.708]],
  T1: [[-2.1, 0.47, 0.542], [-1.85, 0.6, 0.632], [-1.7, 0.67, 0.68], [-1.6, 0.695, 0.706]],
  T2: [[-2.16, 0.37, 0.523], [-1.85, 0.46, 0.645], [-1.6, 0.53, 0.714], [-1.3, 0.622, 0.77]],
  T3: [[-2.205, 0.29, 0.503], [-1.85, 0.365, 0.655], [-1.6, 0.425, 0.722], [-1.3, 0.505, 0.779]],
};
/** the creases: outside the band between T2 and T3 the bonnet stands higher, inside of it the middle is let down a little */
export const crest = ([P, Q]) => {
  for (const p of P) { const [x, y, z] = p; if (z < -1.9 && y < 0.56 && y > 0.36) p[2] += 0.04 * exp(-(((y - 0.46) / 0.05) ** 2)) * ss(0.35, 0.62, x); if (z > -0.95 || y < 0.5) continue; const a = ss(-2.08, -1.8, z) * (1 - ss(-1.25, -0.97, z)), o = mix(0.46, 0.625, ss(-1.85, -1.3, z)); p[1] += a * (0.016 * exp(-(((x - o) / (x < o ? 0.05 : 0.14)) ** 2)) - 0.02 * (1 - ss(o - 0.2, o, x))); }
  return [P, Q];
};

/** the opening of the mouth at one side, and what lies round it: the black ramp under its thin middle, behind a lip of paint, and outside of each end, past a fin of paint, a slim slot like a C */
export const POD = [[0.3, 0.224], [0.3, 0.3], [0.41, 0.376, 0.06], [0.8, 0.385, 0.03], [0.845, 0.285, 0.05], [0.8, 0.232, 0.09], [0.47, 0.192, 0.12]], BAR = [[-0.2, 0.224], [0.33, 0.224], [0.33, 0.3], [-0.2, 0.3]];
const TRAY = [[-0.2, 0.17], [0.245, 0.17, 0.012], [0.3, 0.2241], [-0.2, 0.2241]], SLOT = [[0.83, 0.398, 0.006], [0.868, 0.396, 0.03], [0.916, 0.352, 0.05], [0.925, 0.286, 0.012], [0.9, 0.286, 0.01], [0.868, 0.33, 0.05]];
export const mouth = ({ sk, half, R, hi, some, move, m }, NOSE, XY, { RUBBER }) => {
  const lip = (p) => [p[0] - 0.006 * p[3], p[1], p[2] - 0.006 * p[5]];
  { const { out, rim } = sk.cut(R(TRAY), XY, NOSE), deep = (p) => [p[0], p[1] - 0.012, p[2] + 0.022]; half.push(...wall(rim.filter(([p, q]) => p[1] + q[1] < 0.446), deep, RUBBER), ...dark(move(out, deep, RUBBER))); }
  { const { out, rim } = sk.cut(R(SLOT), XY, (x, y, z) => x > 0.6 && z < -1.55), deep = (p) => [p[0] - 0.05, p[1], p[2] + 0.07]; half.push(...(hi ? [...wall(rim, lip), ...wall(push(rim, lip), deep, RUBBER)] : wall(rim, deep, RUBBER)), ...dark(move(out, deep, RUBBER))); }
};

// the two halves of the lamp. The clear kite is drawn from the side [z, y], the hollow and its brow from ahead [x, y]; the hollow runs on under the kite, so they share the slanting edge
export const KITE = [[-1.995, 0.498, 0.004], [-1.845, 0.604, 0.02], [-1.712, 0.637, 0.08], [-1.556, 0.645, 0.006], [-1.66, 0.573, 0.1], [-1.79, 0.528, 0.1]], HOLLOW = [[0.55, 0.549, 0.006], [0.735, 0.6046], [0.775, 0.575], [0.725, 0.5], [0.672, 0.479, 0.02], [0.6, 0.488, 0.04]];
/** cut both into the wing: the hollow deep and open, the kite shallow, its floor black glass. No clear pane lies over it: it would swallow the light of the lamps */
export const lampCut = ({ sk, half, R, hi, move, sink }, ZY, XY, { RUBBER, LENS }) => {
  { const { out, rim } = sk.cut(R(KITE), ZY, (x, y, z) => z < -1.5 && x > 0.6); half.push(...wall(rim, sink(0.034), RUBBER), ...move(out, sink(0.016), LENS)); }
  { const { out, rim } = sk.cut(R(HOLLOW), XY, (x, y, z) => z < -1.8 && x > 0.5), deep = (p) => [p[0], p[1] - 0.01, p[2] + 0.06]; half.push(...wall(rim, deep, RUBBER), ...dark(move(out, deep, RUBBER))); }
};
/** what lies in them */
export const lampIn = ({ m, sk, side, lin, far, hi, some, lamps }, { HEAD, DRL, RIM }) => m.mirrorX(() => {
  const on = (P, t) => { const v = clamp(t, 0, 1) * (P.length - 1), i = min(P.length - 2, floor(v)); return [0, 1].map((k) => mix(P[i][k], P[i + 1][k], v - i)); }, down = (p, d) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], at = (z, y, d) => down(side(z, y), d), ahead = (x, y, d) => down(sk.at(2, -1, x, y, 0.1), d);
  // the brow of light: a point at the nose, broad where it meets the glass, cut off along the slant
  const up = [[0.556, 0.5485], [0.645, 0.5765], [0.734, 0.6025]], lo = [[0.566, 0.541], [0.65, 0.557], [0.7255, 0.574]];
  m.surf((t, k) => { const a = on(up, t), b = on(lo, t); return ahead(mix(a[0], b[0], min(k, 1)), mix(a[1], b[1], min(k, 1)), k > 1 ? 0.03 : 0.0015 + 0.004 * k); }, lin(0, 1, far(15, 5)), [0, 0.5, 1, 1.01], DRL);
  // the kite: t runs from the slant to the far tip, e from the upper edge to the lower
  const A = [[-1.845, 0.604], [-1.775, 0.624], [-1.70, 0.637], [-1.63, 0.643], [-1.562, 0.644]], B = [[-1.99, 0.5], [-1.89, 0.512], [-1.785, 0.532], [-1.67, 0.572], [-1.562, 0.643]], go = (t, e) => { const a = on(A, t), b = on(B, t); return [mix(a[0], b[0], e), mix(a[1], b[1], e)]; };
  const tile = (t0, t1, e0, e1, d, s, n = 5) => m.surf((t, e) => at(...go(t, e), d), lin(t0, t1, n), [e0, mix(e0, e1, 0.5), e1], s);
  if (some) {
    // two lamps lie one over the other in the rear half, each a bright bowl in a thin dark frame, cut once across; a small one stands ahead of them
    for (const [t0, t1, e0, e1] of [[0.4, 0.81, 0.09, 0.43], [0.3, 0.71, 0.51, 0.83]]) { tile(t0, t1, e0, e1, 0.0125, RIM, 8); const q = mix(t0, t1, 0.6), a = mix(e0, e1, 0.2), b = mix(e0, e1, 0.72); tile(t0 + 0.03, q - 0.008, a, b, 0.009, HEAD, 6); tile(q + 0.008, t1 - 0.03, a, b, 0.009, HEAD, 4); }
    tile(0.15, 0.24, 0.22, 0.5, 0.012, RIM); tile(0.172, 0.218, 0.29, 0.43, 0.008, HEAD);
    // a guide of light in the lower corner, broad at the front, drawn out thin along the edge, and the clear end of the glass at the tip
    m.surf((t, e) => at(...go(mix(0.045, 0.62, t), mix(mix(0.905, 0.7, (1 - t) ** 2 * (t < 0.02 ? 0.6 : 1)), 0.93, e)), 0.01), [0, 0.04, 0.12, 0.22, 0.35, 0.5, 0.7, 1], [0, 1], RIM); tile(0.85, 0.94, 0.18, 0.45, 0.011, RIM, 4);
  } else tile(0.3, 0.76, 0.12, 0.75, 0.01, HEAD);
  lamps.head.push([0.8, 0.57, -1.83]);
});
