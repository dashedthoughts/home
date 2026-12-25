// ALISEO V6: the front. Two soft crests from the lamps to the corners of the screen, a slim mouth with a black tray below it and a slot round each end of it, and the lamps:
// a clear kite on the wing, and inside of it, toward the nose, a black hollow for air with one white bar of light lying on its upper edge like a brow.
import { ss, mix, clamp } from './tools.js';
import { push, wall } from './cage.js';

const { abs, exp, floor, max, min } = Math;
/** the net of the body with the crests drawn up out of the bonnet and the middle between them let down a little */
export const crest = ([P, Q]) => {
  for (const p of P) { const [x, y, z] = p; if (z < -1.9 && y < 0.56 && y > 0.36) p[2] += 0.04 * exp(-(((y - 0.46) / 0.05) ** 2)) * ss(0.35, 0.62, x); if (z > -0.95 || y < 0.5) continue; const a = ss(-2.05, -1.75, z) * (1 - ss(-1.3, -1.0, z)), c = mix(0.6, 0.52, ss(-1.9, -1.1, z)); p[1] += a * (0.013 * exp(-(((x - c) / 0.085) ** 2)) - 0.02 * (1 - ss(0.28, 0.52, x))); }
  return [P, Q];
};

/** the tray under the mouth, and the slim slot that curls round each end of it: cut and lined with black */
export const mouth = ({ sk, half, R, hi, move }, NOSE, XY, RUBBER) => {
  const hole = (pts, d, ax = XY, on = NOSE) => { const { out, rim } = sk.cut(R(pts), ax, on), lip = (p) => [p[0] - 0.006 * p[3], p[1], p[2] - 0.006 * p[5]], deep = (p) => [p[0] - 0.06 * max(0, p[3]), p[1], p[2] + d]; half.push(...(hi ? [...wall(rim, lip), ...wall(push(rim, lip), deep, RUBBER)] : wall(rim, deep, RUBBER)), ...move(out, deep, RUBBER)); };
  hole([[-0.2, 0.172], [0.3, 0.172, 0.01], [0.345, 0.205, 0.012], [-0.2, 0.205]], 0.09);
  hole([[-1.985, 0.385, 0.015], [-1.93, 0.405, 0.03], [-1.905, 0.33, 0.05], [-1.945, 0.245, 0.02], [-1.975, 0.25, 0.01], [-1.945, 0.33, 0.05]], 0.03, [2, 1], (x, y, z) => x > 0.6 && z < -1.8);
};

// the two halves of the lamp, seen from above [x, z]: they meet in a slanting line
export const HOLLOW = [[0.553, -2.057, 0.01], [0.655, -1.942, 0.3], [0.752, -1.822], [0.672, -2.052], [0.632, -2.075, 0.03]], KITE = [[0.67, -2.06, 0.006], [0.75, -1.826, 0.02], [0.91, -1.585, 0.012], [0.912, -1.79, 0.12], [0.785, -1.985, 0.08]];
/** cut both into the wing: the hollow deep and open, the kite shallow and under glass */
export const lampCut = ({ sk, half, pane, R, hi, move, sink }, XZ, { RUBBER, LENS }) => {
  const on = (x, y, z) => z < -1.4 && y > 0.4;
  { const { out, rim } = sk.cut(R(KITE), XZ, on); half.push(...wall(rim, sink(0.034), RUBBER), ...move(out, sink(0.032), RUBBER)); if (hi) pane.push(...move(out, sink(0.0015), LENS)); }
  { const { out, rim } = sk.cut(R(HOLLOW), XZ, on); half.push(...wall(rim, sink(0.05), RUBBER), ...move(out, sink(0.048), RUBBER)); }
};
/** what lies in them */
export const lampIn = ({ m, over_, lin, far, hi, some, lamps }, { HEAD, DRL, METAL, LENS, TRIM }) => m.mirrorX(() => {
  const on = (P, t) => { const v = clamp(t, 0, 1) * (P.length - 1), i = min(P.length - 2, floor(v)); return [0, 1].map((k) => mix(P[i][k], P[i + 1][k], v - i)); }, at = (x, z, d) => { const p = over_(x, z); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; };
  // the brow of light: a point at the nose, broad where it meets the glass, cut off along the slant
  const up = [[0.56, -2.05], [0.655, -1.938], [0.749, -1.822]], lo = [[0.563, -2.054], [0.66, -1.962], [0.742, -1.856]];
  m.surf((t, k) => { const a = on(up, t), b = on(lo, t); return at(mix(a[0], b[0], min(k, 1)), mix(a[1], b[1], min(k, 1)), k > 1 ? 0.03 : 0.0015 + 0.004 * k); }, lin(0, 1, far(15, 5)), [0, 0.5, 1, 1.01], DRL);
  // the kite: q runs from the slant to the far tip, e from the upper edge to the lower
  const A = [[0.75, -1.826], [0.83, -1.708], [0.904, -1.594]], B = [[0.68, -2.052], [0.785, -1.98], [0.875, -1.87], [0.908, -1.75], [0.909, -1.594]], go = (t, e) => { const a = on(A, t), b = on(B, t); return [mix(a[0], b[0], e), mix(a[1], b[1], e)]; };
  const tile = (t0, t1, e0, e1, d, s, n = 5) => m.surf((t, e) => at(...go(t, e), d), lin(t0, t1, n), [e0, mix(e0, e1, 0.5), e1], s);
  if (some) { tile(0.06, 0.6, 0.9, 0.955, 0.012, METAL, 9); // the bright floor of it, along the lower edge
    for (const [t0, t1, e0, e1] of [[0.3, 0.47, 0.16, 0.74], [0.54, 0.7, 0.16, 0.74]]) { tile(t0 - 0.025, t1 + 0.025, e0 - 0.06, e1 + 0.06, 0.021, METAL); tile(t0, t1, e0, e1, 0.017, LENS); tile(t0 + 0.02, t1 - 0.02, mix(e0, e1, 0.12), mix(e0, e1, 0.55), 0.013, HEAD); }
    tile(0.1, 0.2, 0.2, 0.55, 0.018, METAL); tile(0.76, 0.95, 0.12, 0.3, 0.014, DRL); }
  else tile(0.3, 0.7, 0.2, 0.7, 0.012, HEAD);
  lamps.head.push([0.73, 0.57, -1.94]);
});
