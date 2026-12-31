// STURM V8: the front. Two lamps that lie back in the wings like dark drops: under clear glass a deep bowl, in it a rounded frame with four small projectors, and a black tip
// that runs down towards the nose. Below them a deep intake in each corner, set into a rolled edge, and in the middle a low wide mouth in a black frame that bends out into
// the lip and runs round to the wheels. Places and depths measured from seven solved photographs. F = the kit of sturm.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink } from './cage.js';
import { frame, lathe, barrel } from './lamps.js';
const { PI, cos, sin, abs, min, max, hypot, sign } = Math;
/** the floor of a hole looks down, away from the light: so it is black by day as well */
export const night = (T) => T.map(([a, b, d, s]) => [...[a, b, d].map((p) => [p[0], p[1], p[2], 0, -0.95, -0.3]), s]);
/** where a level line enters and leaves a convex outline */
export const across = (P, y) => { let a = 9, b = -9; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); a = min(a, x); b = max(b, x); } }); return [a, b]; };

const XY = [0, 1], XZ = [0, 2], ZY = [2, 1];
const LAMP = [[0.562, -2.068, 0.02], [0.584, -1.945, 0.05], [0.634, -1.82, 0.06], [0.7, -1.735, 0.05], [0.775, -1.7, 0.035], [0.83, -1.716, 0.04], [0.836, -1.82, 0.06], [0.784, -1.95, 0.08], [0.69, -2.04, 0.05], [0.595, -2.083, 0.03]]; // from above
const CORNER = [[0.387, 0.367, 0.018], [0.408, 0.39, 0.015], [0.762, 0.41, 0.03], [0.79, 0.372, 0.045], [0.752, 0.25, 0.06], [0.7, 0.203, 0.045], [0.585, 0.194, 0.045], [0.497, 0.212, 0.05]]; // from ahead: the black of it
const EYES = [[0.768, 0.665], [0.672, 0.663], [0.769, 0.589], [0.673, 0.586]], MID = [0.721, 0.626]; // the four projectors, from ahead
/** the rounded frame round the four, from ahead */
const RINGS = (a, k = 1) => { const c = cos(a), s = sin(a), e = (abs(c) ** 3.4 + abs(s) ** 3.4) ** (-1 / 3.4), y = s * e; return [MID[0] + (0.1 * c * e + 0.012 * y) * k, MID[1] - 0.002 + 0.0835 * y * k]; };

export function frontCut(F) {
  const { sk, half, pane, R, hi, some, move, sink, wallIn, PAINT, TRIM, RUBBER, LENS } = F, nose = (x, y, z) => z < -1.95, ahead = (x, y, z) => z < -1.6;
  // the black lip: level round to the wheel, and up and over the mouth
  sk.cut([[-0.2, 0.04], [0.99, 0.04], [0.99, 0.158], [-0.2, 0.158]], XY, ahead, TRIM);
  sk.cut(R([[-0.2, 0.158], [0.452, 0.158], [0.338, 0.27, 0.03], [0.3, 0.288, 0.03], [-0.2, 0.292]]), XY, nose, TRIM);
  { const lip = (p) => [p[0] * 0.985, p[1] - 0.004, p[2] + 0.02], deep = (p) => [p[0] * 0.96, p[1] - 0.012, p[2] + 0.2], { out, rim } = sk.cut(R([[-0.2, 0.166], [0.408, 0.166, 0.015], [0.312, 0.254, 0.03], [0.28, 0.268, 0.03], [-0.2, 0.271]]), XY, nose); half.push(...wall(rim, lip, TRIM), ...wall(push(rim, lip), deep, RUBBER), ...night(move(out, deep, RUBBER))); }
  // the corners: the paint rolls 3 cm in over a soft edge, all round, then a deep black box
  { const c = [0.6, 0.302], lip = (p) => [c[0] + (p[0] - c[0]) * 0.93, c[1] + (p[1] - c[1]) * 0.86, p[2] + 0.034], roll = (p) => [mix(p[0], lip(p)[0], 0.38), mix(p[1], lip(p)[1], 0.38), p[2] + 0.007], deep = (p) => { const q = lip(p); return [q[0] - 0.02, q[1], q[2] + 0.17]; }, { out, rim } = sk.cut(R(shrink(CORNER, -0.0135)), XY, ahead);
    if (some) half.push(...wall(rim, roll), ...wall(push(rim, roll).map(([a, b, n, s], i) => [a, b, n, s]), (q) => { const x = (q[0] - c[0]) / (1 - 0.07 * 0.38), y = (q[1] - c[1]) / (1 - 0.14 * 0.38); return [c[0] + x * 0.93, c[1] + y * 0.86, q[2] + 0.027]; }), ...wall(push(rim, lip), (q) => [q[0] - 0.02, q[1], q[2] + 0.17], RUBBER)); else half.push(...wall(rim, deep, RUBBER)); half.push(...night(move(out, deep, RUBBER))); }
  // the lamps: a deep bowl of one direction (back, down and in), black, with a cover of clear glass that lies in the skin
  { const into = (p) => { const k = 0.028 + 0.052 * ss(-2.06, -1.86, p[2]); return [p[0] - 0.12 * k, p[1] - 0.62 * k, p[2] + 0.5 * k]; }, { out, rim } = sk.cut(R(LAMP), XZ, (x, y, z) => z < -1.6 && x > 0.5 && y > 0.42), edge = sink(0.004);
    half.push(...wall(rim, edge, RUBBER), ...wall(push(rim, edge), into, TRIM), ...night(move(out, into, some ? RUBBER : LENS))); if (some) pane.push(...move(out, sink(0.0025), LENS)); }
  // the slim light at the front of the wheel
  if (some) { const { out, rim } = sk.cut(R([[-1.768, 0.586], [-1.6, 0.592], [-1.6, 0.564], [-1.725, 0.568, 0.02]]), ZY, (x) => x > 0.8), to = sink(0.005); half.push(...wall(rim, to, RUBBER), ...move(out, to, TRIM)); }
}

export function frontIn(F) {
  const { m, sk, half, hi, some, fine, far, lin, S, R, lamps, line, noseZ, HEAD, DRL, RIM, TRIM, METAL, RUBBER, LENS, BLUE } = F, FRONT = [0, 0.2, -1], P = R(CORNER);
  // the blades of the corners stand 6 cm back, black on black; two posts behind them
  if (some) for (const y of hi ? [0.236, 0.277, 0.318, 0.359] : [0.27, 0.33]) { const [a, b] = across(P, y); S((x, k) => { const z = noseZ(x, y) + 0.06; return [[x, y + 0.004, z], [x, y - 0.005, z - 0.003], [x, y - 0.008, z + 0.04]][Math.round(k)]; }, lin(a + 0.008, b - 0.012, far(9, 3)), [0, 1, 2], TRIM + 0.1, FRONT); }
  if (hi) for (const x of [0.555, 0.68]) S((y, k) => [x + 0.005 * k, y, noseZ(x, y) + 0.075], lin(0.215, 0.385, 4), [-1, 1], RUBBER, FRONT);
  // one blade across the mouth
  S((x, k) => [x, 0.213 - 0.012 * k, noseZ(min(x, 0.36), 0.2) + 0.05 + 0.03 * k], lin(0, 0.34, far(7, 3)), [0, 1], RUBBER, FRONT);
  if (some) {
    // the rounded frame: a bright band close under the glass, a chrome funnel behind it, and the dark plate the four sit in
    const A = lin(0, 2 * PI, far(41, 15)), at = (a, k, d) => { const [x, y] = RINGS(a, k), s = noseZ(x, y); return [x - 0.12 * d, y - 0.3 * d, s + d]; }, SKY = [0.1, 0.5, -1];
    S((a, k) => at(a, 1.03 - 0.035 * k, 0.007 + 0.002 * k), A, [0, 1], RIM + 0.35, SKY); S((a, k) => at(a, 0.995 - 0.1 * k, 0.009 + 0.032 * k), A, [0, 0.5, 1], METAL, SKY); S((a, k) => at(a, 1.03 + 0.012 * k, 0.007 + 0.02 * k), A, [0, 1], TRIM, SKY);
    S((a, k) => at(a, 0.895 * k + 0.01, 0.043), lin(0, 2 * PI, far(25, 11)), [0, 0.5, 1], TRIM + 0.15, SKY);
    // the four projectors look straight ahead, each in its own tube; two bars tie them together
    for (const [x, y] of EYES) { const f = frame([x - 0.004, y - 0.008, noseZ(x, y) + 0.03], [0.05, 0.04, -1]); m.mirrorX(() => { barrel(m, f, 0.0172, F.c, { tint: null, fine: hi, n: far(22, 10), eye: 0.42 }); if (hi) lathe(m, f, [[0.0206, -0.0085], [0.0225, -0.03]], TRIM, { n: 18 }); }); }
    if (hi) for (const [a, b] of [[0, 1], [2, 3]]) { const [p, q] = [EYES[a], EYES[b]]; for (const h of [-0.011, 0.011]) S((t, k) => { const x = mix(p[0] - 0.021, q[0] + 0.021, t), y = p[1] + h; return [x, y + 0.0016 * k, noseZ(x, y) + 0.036]; }, lin(0, 1, 4), [-1, 1], METAL + 0.2, SKY); }
    // the fine ribs in the lower front corner of the frame, and the black tip in front of it: a glossy shell with one soft fold
    if (hi) for (let i = 0; i < 6; i++) S((t, k) => { const x = 0.655 + 0.1 * t, y = 0.556 - 0.0052 * i + 0.01 * t; return [x, y + 0.0011 * k, noseZ(x, y) + 0.022]; }, lin(0, 1, 5), [-1, 1], METAL, SKY);
    S((t, k) => { const z = mix(-2.058, -1.9, t), x0 = mix(0.578, 0.606, t), x1 = mix(0.625, 0.765, t ** 0.8), x = mix(x0, x1, k), p = sk.at(1, 1, x, z, 0.1), d = 0.009 + 0.014 * abs(k - 0.42); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; }, lin(0, 1, far(9, 4)), [0, 0.2, 0.42, 0.7, 1], LENS, [0, 1, -0.6]);
  } else { S((a, k) => { const [x, y] = RINGS(a, k); return [x, y, noseZ(x, y) - 0.002]; }, lin(0, 2 * PI, 9), [0.02, 0.6], HEAD, [0, 0.4, -1]); }
  lamps.head.push([MID[0], MID[1], noseZ(...MID) + 0.02]);
  if (some) S((z, k) => { const p = sk.at(0, 1, mix(0.5745, 0.578, (z + 1.75) / 0.14) + 0.0055 * k, z, 0.1); return [p[0] - 0.001, p[1], p[2]]; }, lin(-1.735, -1.61, far(6, 3)), [-1, 1], RIM + 0.35, [1, 0, 0]);
  void DRL; void fine; void hypot; void sign; void line; void BLUE; void clamp;
}
