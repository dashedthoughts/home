// STURM V8: the front. Two lamps that lie back in the wings like dark drops: under clear glass a deep bowl, in it a rounded frame with four small projectors, and a black tip
// that runs down towards the nose. Below them a deep intake in each corner, set into a rolled edge, and in the middle a low wide mouth in a black frame that bends out into
// the lip and runs round to the wheels. Places and depths measured from seven solved photographs. F = the kit of sturm.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink, round } from './cage.js';
import { frame, lathe, barrel } from './lamps.js';
const { PI, cos, sin, abs, min, max, hypot, sign } = Math;
/** the floor of a hole looks down, away from the light: so it is black by day as well */
export const night = (T) => T.map(([a, b, d, s]) => [...[a, b, d].map((p) => [p[0], p[1], p[2], 0, -0.95, -0.3]), s === 3 ? 3.3 : s]); // 3.3 = the darkest black rubber there is
/** where a level line enters and leaves a convex outline */
export const across = (P, y) => { let a = 9, b = -9; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); a = min(a, x); b = max(b, x); } }); return [a, b]; };

const XY = [0, 1], XZ = [0, 2], ZY = [2, 1];
const LAMP = [[0.566, -2.075, 0.02], [0.557, -1.985, 0.04], [0.579, -1.89, 0.05], [0.626, -1.8, 0.05], [0.695, -1.752, 0.04], [0.775, -1.742, 0.03], [0.83, -1.758, 0.03], [0.846, -1.805, 0.04], [0.83, -1.88, 0.04], [0.795, -1.948, 0.04], [0.745, -2.022, 0.04], [0.675, -2.088, 0.04], [0.6, -2.112, 0.025]]; // from above
const CORNER = [[0.388, 0.376, 0.012], [0.42, 0.393, 0.02], [0.555, 0.405, 0.05], [0.77, 0.41, 0.03], [0.791, 0.385, 0.02], [0.786, 0.33, 0.04], [0.745, 0.246, 0.05], [0.697, 0.209, 0.03], [0.55, 0.203, 0.06], [0.49, 0.213, 0.02], [0.452, 0.253, 0.03]], EDGE = [[0.36, 0.38, 0.012], [0.387, 0.41, 0.02], [0.552, 0.428, 0.05], [0.787, 0.428, 0.03], [0.811, 0.4, 0.02], [0.806, 0.345, 0.04], [0.766, 0.248, 0.05], [0.703, 0.192, 0.03], [0.55, 0.187, 0.06], [0.482, 0.196, 0.02], [0.434, 0.24, 0.03]]; // from ahead: the black of it
const EYES = [[0.768, 0.665], [0.672, 0.663], [0.769, 0.589], [0.673, 0.586]], MID = [0.721, 0.626]; // the four projectors, from ahead
/** the rounded frame round the four, from ahead */
const RINGS = (a, k = 1) => { const c = cos(a), s = sin(a), e = (abs(c) ** 3.4 + abs(s) ** 3.4) ** (-1 / 3.4), y = s * e; return [MID[0] + (0.1 * c * e + 0.012 * y) * k, MID[1] - 0.002 + 0.0835 * y * k]; };

export function frontCut(F) {
  const { sk, half, pane, R, hi, some, move, sink, wallIn, PAINT, TRIM, RUBBER, LENS } = F, nose = (x, y, z) => z < -1.95, ahead = (x, y, z) => z < -1.6;
  // the black lip: level round to the wheel, and up and over the mouth
  sk.cut([[-0.2, 0.04], [0.99, 0.04], [0.99, 0.158], [-0.2, 0.158]], XY, ahead, TRIM);
  sk.cut(R([[-0.2, 0.158], [0.452, 0.158], [0.338, 0.27, 0.03], [0.3, 0.288, 0.03], [-0.2, 0.292]]), XY, nose, TRIM);
  { const lip = (p) => [p[0] * 0.985, p[1] - 0.004, p[2] + 0.02], deep = (p) => [p[0] * 0.96, p[1] - 0.012, p[2] + 0.2], { out, rim } = sk.cut(R([[-0.2, 0.166], [0.408, 0.166, 0.015], [0.312, 0.254, 0.03], [0.28, 0.268, 0.03], [-0.2, 0.271]]), XY, nose); half.push(...wall(rim, lip, TRIM), ...wall(push(rim, lip), deep, RUBBER + 0.3), ...night(move(out, deep, RUBBER))); }
  // the corners: the paint rolls 3 cm in, from its own edge to the edge of the black (two measured outlines, point for point), then a deep black box
  { const n = hi ? 6 : some ? 2 : 1, A = round(EDGE, n), B = round(CORNER, n), { out, rim } = sk.cut(shrink(A, 0), XY, ahead), M = new Map();
    const mate = (p) => { let r = M.get(p); if (r) return r; let best = 9; for (let i = 0; i < A.length; i++) { const a = A[i], j = (i + 1) % A.length, b = A[j], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1), 0, 1), d = hypot(a[0] + u * t - p[0], a[1] + v * t - p[1]); if (d < best) { best = d; r = [mix(B[i][0], B[j][0], t), mix(B[i][1], B[j][1], t)]; } } M.set(p, r); return r; };
    const at = (p, f) => { const [x, y] = mate(p), g = sin(f * PI / 2), nx = x - p[0], ny = y - p[1], l = hypot(nx, ny) || 1, w = [0, 1, 2].map((d) => mix(p[3 + d], [nx / l, ny / l, -0.12][d], f)), k = hypot(...w) || 1; return [mix(p[0], x, g), mix(p[1], y, g), p[2] + 0.034 * (1 - cos(f * PI / 2)), w[0] / k, w[1] / k, w[2] / k]; };
    const F_ = hi ? [0, 0.3, 0.6, 1] : [0, 1]; if (some) for (const [p, q] of rim) for (let i = 1; i < F_.length; i++) { const [f, g] = [F_[i - 1], F_[i]], a = at(p, f), b = at(q, f), c = at(q, g), d = at(p, g); half.push([a, b, c, PAINT], [a, c, d, PAINT]); }
    const end = (p) => at(p, 1), deep = (p) => { const [x, y] = mate(p); return [x - 0.02, y, p[2] + 0.2]; }; half.push(...wall(push(rim, (p) => (some ? end(p) : p).slice(0, 3)).map((r, i) => [r[0], r[1], r[2], rim[i]]), (q) => [q[0] - 0.02, q[1], q[2] + 0.17], RUBBER + 0.3)); half.push(...night(move(out, deep, RUBBER))); }
  // the lamps: a deep bowl of one direction (back, down and in), black, with a cover of clear glass that lies in the skin
  { const into = (p) => { const k = 0.03 + 0.055 * ss(-2.09, -1.98, p[2]); return [p[0] - 0.12 * k, p[1] - 0.62 * k, p[2] + 0.5 * k]; }, { out, rim } = sk.cut(R(LAMP), XZ, (x, y, z) => z < -1.6 && x > 0.5 && y > 0.42), edge = sink(0.004);
    half.push(...wall(rim, edge, RUBBER), ...wall(push(rim, edge), into, TRIM), ...night(move(out, into, some ? RUBBER : LENS))); if (some) pane.push(...move(out, sink(0.0025), LENS)); }
  // the slim light at the front of the wheel
  if (some) { const { out, rim } = sk.cut(R([[-1.768, 0.586], [-1.6, 0.592], [-1.6, 0.564], [-1.725, 0.568, 0.02]]), ZY, (x) => x > 0.8), to = sink(0.005); half.push(...wall(rim, to, RUBBER), ...move(out, to, TRIM)); }
}

export function frontIn(F) {
  const { m, sk, half, hi, some, fine, far, lin, S, R, lamps, line, noseZ, HEAD, DRL, RIM, TRIM, METAL, RUBBER, LENS, BLUE } = F, FRONT = [0, 0.2, -1], P = R(CORNER);
  // the blades of the corners stand 6 cm back, black on black; two posts behind them
  if (some) for (const y of hi ? [0.236, 0.277, 0.318, 0.359] : [0.27, 0.33]) { const [a, b] = across(P, y); S((x, k) => { const z = noseZ(x, y) + 0.06; return [[x, y + 0.004, z], [x, y - 0.005, z - 0.003], [x, y - 0.008, z + 0.04]][Math.round(k)]; }, lin(a + 0.008, b - 0.012, far(9, 3)), [0, 1, 2], RUBBER + 0.1, FRONT); }
  if (hi) for (const x of [0.555, 0.68]) S((y, k) => [x + 0.005 * k, y, noseZ(x, y) + 0.075], lin(0.215, 0.385, 4), [-1, 1], RUBBER, FRONT);
  // one blade across the mouth
  S((x, k) => [x, 0.213 - 0.012 * k, noseZ(min(x, 0.36), 0.2) + 0.05 + 0.03 * k], lin(0, 0.34, far(7, 3)), [0, 1], RUBBER, FRONT);
  if (some) {
    // the rounded frame: a bright band close under the glass, a chrome funnel behind it, and the dark plate the four sit in
    const A = lin(0, 2 * PI, far(41, 15)), at = (a, k, d) => { const [x, y] = RINGS(a, k), s = noseZ(x, y); return [x - 0.12 * d, y - 0.3 * d, s + d]; }, SKY = [0.1, 0.5, -1];
    S((a, k) => at(a, 1.03 - 0.075 * k, 0.006 + 0.002 * k), A, [0, 1], RIM + 0.35, SKY); S((a, k) => at(a, 0.955 - 0.09 * k, 0.008 + 0.034 * k), A, [0, 0.5, 1], METAL, SKY); S((a, k) => at(a, 1.03 + 0.012 * k, 0.007 + 0.02 * k), A, [0, 1], TRIM, SKY);
    S((a, k) => at(a, 0.865 * k + 0.01, 0.043), lin(0, 2 * PI, far(25, 11)), [0, 0.5, 1], METAL + 0.28, SKY);
    // the four projectors look straight ahead, each in its own tube; two bars tie them together
    for (const [x, y] of EYES) { const f = frame([x - 0.004, y - 0.008, noseZ(x, y) + 0.026], [0.05, 0.04, -1]); m.mirrorX(() => { barrel(m, f, 0.0205, F.c, { tint: null, fine: hi, n: far(22, 10), eye: 0.74 }); if (hi) lathe(m, f, [[0.0242, -0.0085], [0.026, -0.03]], TRIM, { n: 18 }); }); }
    if (hi) for (const [a, b] of [[0, 1], [2, 3]]) { const [p, q] = [EYES[a], EYES[b]]; for (const h of [-0.011, 0.011]) S((t, k) => { const x = mix(p[0] - 0.025, q[0] + 0.025, t), y = p[1] + h; return [x, y + 0.0016 * k, noseZ(x, y) + 0.036]; }, lin(0, 1, 4), [-1, 1], METAL + 0.2, SKY); }
    // the fine ribs in the lower front corner of the frame, and the black tip in front of it: a glossy shell with one soft fold
    if (hi) for (let i = 0; i < 6; i++) S((t, k) => { const x = 0.655 + 0.1 * t, y = 0.556 - 0.0052 * i + 0.01 * t; return [x, y + 0.0011 * k, noseZ(x, y) + 0.022]; }, lin(0, 1, 5), [-1, 1], METAL, SKY);
    S((t, k) => { const z = mix(-2.058, -1.9, t), x0 = mix(0.578, 0.606, t), x1 = mix(0.625, 0.765, t ** 0.8), x = mix(x0, x1, k), p = sk.at(1, 1, x, z, 0.1), d = 0.009 + 0.014 * abs(k - 0.42); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; }, lin(0, 1, far(9, 4)), [0, 0.2, 0.42, 0.7, 1], LENS, [0, 1, -0.6]);
  } else { S((a, k) => { const [x, y] = RINGS(a, k); return [x, y, noseZ(x, y) - 0.002]; }, lin(0, 2 * PI, 9), [0.02, 0.6], HEAD, [0, 0.4, -1]); }
  lamps.head.push([MID[0], MID[1], noseZ(...MID) + 0.02]);
  if (some) S((z, k) => { const p = sk.at(0, 1, mix(0.5745, 0.578, (z + 1.75) / 0.14) + 0.0055 * k, z, 0.1); return [p[0] - 0.001, p[1], p[2]]; }, lin(-1.735, -1.61, far(6, 3)), [-1, 1], RIM + 0.35, [1, 0, 0]);
  void DRL; void fine; void hypot; void sign; void line; void BLUE; void clamp;
}
