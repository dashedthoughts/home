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
const LAMP = [[0.56, -2.024], [0.561, -2.046, 0.01], [0.582, -2.056, 0.012], [0.613, -2.051], [0.646, -2.035], [0.679, -2.012], [0.717, -1.98], [0.744, -1.953], [0.77, -1.922], [0.791, -1.887], [0.808, -1.856], [0.821, -1.825], [0.83, -1.787], [0.834, -1.75], [0.829, -1.715], [0.806, -1.7, 0.012], [0.77, -1.708], [0.733, -1.718], [0.7, -1.73], [0.666, -1.758], [0.639, -1.795], [0.616, -1.833], [0.598, -1.874], [0.585, -1.914], [0.574, -1.951], [0.565, -1.985]]; // from above
const DROP = [[0.821, 0.597], [0.829, 0.623], [0.834, 0.649], [0.829, 0.673], [0.805, 0.689], [0.77, 0.697], [0.733, 0.695], [0.703, 0.687], [0.67, 0.674], [0.639, 0.66], [0.616, 0.639], [0.598, 0.616], [0.585, 0.593], [0.574, 0.569], [0.566, 0.544], [0.56, 0.52], [0.561, 0.496], [0.582, 0.483], [0.613, 0.483], [0.646, 0.486], [0.679, 0.488], [0.715, 0.494], [0.744, 0.508], [0.77, 0.526], [0.791, 0.548], [0.808, 0.572]]; // the same outline, from ahead
const CORNER = [[0.388, 0.352, 0.01], [0.42, 0.37, 0.02], [0.555, 0.382, 0.05], [0.755, 0.386, 0.02], [0.777, 0.366, 0.02], [0.774, 0.318, 0.04], [0.738, 0.243, 0.05], [0.692, 0.207, 0.03], [0.55, 0.2, 0.06], [0.49, 0.209, 0.02], [0.45, 0.245, 0.03]], EDGE = [[0.36, 0.357, 0.012], [0.387, 0.388, 0.02], [0.552, 0.404, 0.05], [0.773, 0.405, 0.03], [0.797, 0.378, 0.02], [0.794, 0.328, 0.04], [0.757, 0.243, 0.05], [0.698, 0.188, 0.03], [0.55, 0.181, 0.06], [0.482, 0.189, 0.02], [0.43, 0.232, 0.03]]; // from ahead: the black of it, and the edge where the paint begins to roll in
const EYES = [[0.766, 0.643], [0.673, 0.64], [0.769, 0.567], [0.674, 0.564]], EYE = -1.752, MID = [0.733, 0.605]; // the four projectors stand in one upright plane, 4 cm (above) to 12 cm (below) behind the glass
/** the rounded frame round the four, from ahead; it leans: its foot stands 14 cm further forward than its head */
const reach = (dx, dy) => { let t = 9; for (let i = 0, N = DROP.length; i < N; i++) { const p = DROP[i], q = DROP[(i + 1) % N], ex = q[0] - p[0], ey = q[1] - p[1], det = dx * ey - dy * ex; if (abs(det) < 1e-12) continue; const u = ((p[0] - MID[0]) * ey - (p[1] - MID[1]) * ex) / det, v = ((p[0] - MID[0]) * dy - (p[1] - MID[1]) * dx) / det; if (u > 0 && v >= -1e-9 && v <= 1 + 1e-9) t = min(t, u); } return t; }; // how far it is from the middle to the edge of the glass
const RINGS = (a, k = 1) => { const c = cos(a), s = sin(a), e = (abs(c) ** 2.9 + abs(s) ** 2.9) ** (-1 / 2.9), y = s * e, dx = 0.092 * c * e + 0.01 * y, dy = 0.071 * y, f = min(1, reach(dx, dy) - 0.07) * k; return [MID[0] + dx * f, MID[1] + dy * f]; }, LEAN = (y) => -1.747 - 0.95 * (0.677 - y);
/** the upper edge of the black lip from the middle outwards, from ahead: level over the mouth, down beside it, level again */
const LIP = [[0, 0.263], [0.09, 0.262], [0.18, 0.2595], [0.26, 0.2565], [0.305, 0.253], [0.335, 0.2455], [0.36, 0.232], [0.391, 0.206], [0.423, 0.172], [0.447, 0.149], [0.472, 0.134], [0.505, 0.127], [0.55, 0.1245], [0.6, 0.1235]];

export function frontCut(F) {
  const { sk, half, pane, R, hi, some, move, sink, wallIn, PAINT, TRIM, RUBBER, METAL, LENS } = F, nose = (x, y, z) => z < -1.95, ahead = (x, y, z) => z < -1.6;
  // under the black lip everything is black; the mouth is a deep hole below its bow
  sk.cut([[-0.2, 0.02], [0.99, 0.02], [0.99, 0.122], ...LIP.slice().reverse(), [-0.2, 0.263]], XY, ahead, TRIM);
  { const deep = (p) => [p[0] * 0.97, p[1] - 0.006, p[2] + 0.22], { out, rim } = sk.cut(R([[-0.2, 0.148], [0.405, 0.148, 0.01], [0.37, 0.19], [0.335, 0.218, 0.03], [0.29, 0.229, 0.03], [-0.2, 0.236]]), XY, nose); half.push(...night([...wall(rim, deep, RUBBER), ...move(out, deep, RUBBER)])); }
  // the corners: the paint rolls 3 cm in, from its own edge to the edge of the black (two measured outlines, point for point), then a deep black box
  { const n = hi ? 6 : some ? 2 : 1, A = round(EDGE, n), B = round(CORNER, n), { out, rim } = sk.cut(shrink(A, 0), XY, ahead), M = new Map();
    const mate = (p) => { let r = M.get(p); if (r) return r; let best = 9; for (let i = 0; i < A.length; i++) { const a = A[i], j = (i + 1) % A.length, b = A[j], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1), 0, 1), d = hypot(a[0] + u * t - p[0], a[1] + v * t - p[1]); if (d < best) { best = d; r = [mix(B[i][0], B[j][0], t), mix(B[i][1], B[j][1], t)]; } } M.set(p, r); return r; };
    const at = (p, f) => { const [x, y] = mate(p), g = sin(f * PI / 2), nx = x - p[0], ny = y - p[1], l = hypot(nx, ny) || 1, w = [0, 1, 2].map((d) => mix(p[3 + d], [nx / l, ny / l, -0.12][d], f)), k = hypot(...w) || 1; return [mix(p[0], x, g), mix(p[1], y, g), p[2] + 0.034 * (1 - cos(f * PI / 2)), w[0] / k, w[1] / k, w[2] / k]; };
    const F_ = hi ? [0, 0.3, 0.6, 1] : [0, 1]; if (some) for (const [p, q] of rim) for (let i = 1; i < F_.length; i++) { const [f, g] = [F_[i - 1], F_[i]], a = at(p, f), b = at(q, f), c = at(q, g), d = at(p, g); half.push([a, b, c, PAINT], [a, c, d, PAINT]); }
    const end = (p) => at(p, 1), deep = (p) => { const [x, y] = mate(p); return [x - 0.02, y, p[2] + 0.2]; }; half.push(...night(wall(push(rim, (p) => (some ? end(p) : p).slice(0, 3)).map((r, i) => [r[0], r[1], r[2], rim[i]]), (q) => [q[0] - 0.02, q[1], q[2] + 0.17], RUBBER))); half.push(...night(move(out, deep, RUBBER))); }
  // the lamps: a deep bowl of one direction (back, down and in), black, with a cover of clear glass that lies in the skin
  { const into = (p) => { const k = mix(0.014, 0.118, ss(-2.05, -1.88, p[2])); return [p[0] - 0.06 * k, p[1] - k, p[2] + 0.36 * k]; }, { out, rim } = sk.cut(R(LAMP), XZ, (x, y, z) => z < -1.6 && x > 0.5 && y > 0.42), edge = sink(0.004);
    half.push(...wall(rim, edge, RUBBER), ...wall(push(rim, edge), into, TRIM), ...night(move(out, into, some ? RUBBER : LENS))); if (some) pane.push(...move(out, sink(0.0025), METAL)); }
  // the slim light at the front of the wheel
  if (some) { const { out, rim } = sk.cut(R([[-1.752, 0.579], [-1.583, 0.587], [-1.583, 0.56], [-1.71, 0.561, 0.02]]), ZY, (x) => x > 0.8), to = sink(0.005); half.push(...wall(rim, to, RUBBER), ...move(out, to, TRIM)); }
}

export function frontIn(F) {
  const { m, sk, half, hi, some, fine, far, lin, S, R, lamps, line, noseZ, HEAD, DRL, RIM, TRIM, METAL, RUBBER, LENS, BLUE } = F, FRONT = [0, 0.2, -1], P = R(CORNER);
  // three blades in each corner, 3.5 cm behind the paint: a thin edge that catches the light, a black top that falls away behind it, nothing but black under it
  if (some) for (const y of [0.25, 0.296, 0.342]) { const [a, b] = across(P, y), X = lin(a + 0.004, b - 0.006, far(9, 3)), z = (x) => noseZ(x, y) + 0.035, row = (Q, col, n) => S((x, k) => [x, y + Q[k][0], z(x) + Q[k][1]], X, Q.map((_, k) => k), col, n);
    row([[0.0014, 0.0012], [0, 0], [-0.0012, 0.0008]], RIM + 0.3, [0, 0.4, -1]); row([[0.0014, 0.0012], [-0.001, 0.012], [-0.007, 0.04]], RUBBER + 0.2, [0, 1, -0.2]); row([[-0.0012, 0.0008], [-0.009, 0.04]], RUBBER, [0, -1, -0.2]); }
  // THE LIP: one black band, 4 cm high, that stands 12 mm out of the skin, bends up over the mouth and runs round to the wheels; the floor of the mouth
  { const L = LIP.filter((_, i) => hi || i % 2 === 0 || i > 11).map(([x, y]) => [x, y, noseZ(x, y - 0.004)]), way = [...L, ...lin(-2.04, -1.66, far(9, 4)).map((z) => [F.side(z, 0.135)[0], 0.122, z]).filter((p) => p[0] > 0.63)], n = way.length, prof = hi ? [[-0.004, -0.004], [0.002, 0.008], [0.01, 0.0125], [0.024, 0.0115], [0.03, 0.0065], [0.038, 0.009], [0.041, 0.004], [0.04, -0.05]] : [[-0.004, -0.004], [0.006, 0.012], [0.038, 0.009], [0.04, -0.05]];
    S((i, k) => { const p = way[i], a = way[max(0, i - 1)], b = way[min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(t[0], t[2]) || 1, d = i ? [t[2] / l, 0, -t[0] / l] : [0, 0, -1], q = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]], h = hypot(...q) || 1, w = q[1] > 0 ? -1 / h : 1 / h, [u, v] = prof[k], o = v * (i > n - 4 ? mix(0.35, 1, (n - 1 - i) / 3) : 1); return [i ? p[0] + q[0] * w * u + d[0] * o : 0, p[1] + q[1] * w * u, p[2] + q[2] * w * u + d[2] * o]; }, way.map((_, i) => i), prof.map((_, k) => k), TRIM, [0.2, 0.3, -1]);
    S((x, k) => { const z = noseZ(min(x, 0.36), 0.25) + 0.006; return [[x, 0.148, z + 0.03], [x, 0.138, z], [x, 0.124, z], [x, 0.118, z + 0.2]][k]; }, lin(0, 0.43, far(9, 4)), [0, 1, 2, 3], TRIM, FRONT); }
  if (some) {
    // the frame: a bright band, inside it a chrome funnel that runs back to the plate the four sit in, outside it a black glossy shell just under the glass
    const A = lin(0, 2 * PI, far(45, 17)), SKY = [0, 0.4, -1], safe = (x, y, z, d) => max(z, noseZ(x, y) + d), at = (a, k, d) => { const [x, y] = RINGS(a, k); return [x, y, safe(x, y, LEAN(y) + d, 0.006 + d)]; }, back = (a, k, z) => { const [x, y] = RINGS(a, k); return [x, y, z]; };
    S((a, k) => at(a, 1 - 0.07 * k, 0.003 * k), A, [0, 1], BLUE + 0.4, SKY); S((a, k) => { const p = at(a, 0.93, 0.003), q = back(a, 0.86, EYE + 0.012); return [0, 1, 2].map((d) => mix(p[d], d === 2 ? max(q[d], p[d] + 0.004) : q[d], k)); }, A, [0, 0.35, 0.7, 1], RIM + 0.2, SKY);
    S((a, k) => back(a, 0.865 * k + 0.01, EYE + 0.012), lin(0, 2 * PI, far(29, 13)), [0, 0.5, 1], TRIM, SKY);
    { const ray = (a) => { const [qx, qy] = RINGS(a, 1); return reach(qx - MID[0], qy - MID[1]); };
      S((a, k) => { const t = max(1.004, ray(a) - 0.03), [x, y] = RINGS(a, mix(1, t, k)); const g = at(a, 1, 0.002), d0 = max(0.008, g[2] - noseZ(g[0], g[1])); return [x, y, noseZ(x, y) + mix(0.008, d0, (1 - k) ** 1.6)]; }, lin(0, 2 * PI, far(61, 21)), [0, 0.2, 0.45, 0.72, 1], TRIM, [0, 1, -0.7]); }
    // the four projectors look straight ahead, each in its own tube; two bars tie them together
    for (const [x, y] of EYES) { const f = frame([x, y, EYE - 0.006], [0.03, 0.02, -1]); m.mirrorX(() => { barrel(m, f, 0.0205, F.c, { tint: null, fine: hi, n: far(22, 10), eye: 0.62 }); if (hi) lathe(m, f, [[0.0205, -0.002], [0.0222, 0.0036], [0.0242, 0.0032], [0.025, -0.0085]], BLUE + 0.34, { n: 22 }); if (hi) lathe(m, f, [[0.0242, -0.0085], [0.026, -0.03]], TRIM, { n: 18 }); }); }
    if (hi) for (const [a, b] of [[0, 1], [2, 3]]) { const [p, q] = [EYES[a], EYES[b]]; for (const h of [-0.011, 0.011]) S((t, k) => [mix(p[0] - 0.025, q[0] + 0.025, t), p[1] + h + 0.0016 * k, EYE - 0.004], [0, 1], [-1, 1], BLUE + 0.4, SKY); }
    // the fine ribs in the lower front corner of the frame
    if (hi) for (let i = 0; i < 6; i++) S((t, k) => { const x = 0.672 + 0.1 * t, y = 0.549 - 0.0035 * i; return [x, y + 0.0009 * k, LEAN(y) + 0.02 + 0.004 * i]; }, lin(0, 1, 3), [-1, 1], BLUE + 0.4, SKY);
  } else { S((a, k) => { const [x, y] = RINGS(a, k); return [x, y, noseZ(x, y) - 0.002]; }, lin(0, 2 * PI, 9), [0.02, 0.6], HEAD, [0, 0.4, -1]); }
  lamps.head.push([MID[0], MID[1], noseZ(...MID) + 0.02]); void LENS;
  if (some) S((z, k) => { const p = sk.at(0, 1, mix(0.569, 0.573, (z + 1.75) / 0.14) + 0.0055 * k, z, 0.1); return [p[0] - 0.001, p[1], p[2]]; }, lin(-1.72, -1.6, far(6, 3)), [-1, 1], RIM + 0.35, [1, 0, 0]);
  void DRL; void fine; void hypot; void sign; void line; void clamp;
}
