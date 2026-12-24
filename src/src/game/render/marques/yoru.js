// YORU 90, a drift car built for the job: the rounded nineties coupe with a long low nose, a short glasshouse that runs out into the tail and wide hips, then taken to a
// workshop. Bolted on fenders over deep wheels, the bumper sawn open round a crash bar and a cooler, a wing on tall legs. The body is one skin (cage.js) and every opening is sawn out of it.
import { ss, mix, clamp, GL } from './tools.js';
import { Skin, round, oval, shrink, wall, push, sheet, lay } from './cage.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2;
//  z      bottom  half width  shoulder | foot of the glass x y | middle of it x y | rail x y | towards the middle y | middle y | waist: how far the door is drawn in | how high the flank turns over
const ROWS = [
  [-1.98, 0.19, 0.655, 0.56, 0.54, 0.583, 0.42, 0.592, 0.29, 0.596, 0.6, 0.602, 0, 0.8],
  [-1.8, 0.17, 0.805, 0.672, 0.66, 0.704, 0.52, 0.698, 0.36, 0.688, 0.688, 0.69, 0, 0.8],
  [-1.58, 0.165, 0.876, 0.765, 0.715, 0.792, 0.57, 0.782, 0.41, 0.772, 0.776, 0.78, 0, 0.8],
  [-1.32, 0.165, 0.908, 0.815, 0.745, 0.848, 0.6, 0.842, 0.44, 0.834, 0.842, 0.85, 0, 0.8],
  [-0.95, 0.165, 0.888, 0.835, 0.755, 0.873, 0.62, 0.875, 0.45, 0.878, 0.892, 0.902, 0.004, 0.8],
  [-0.62, 0.165, 0.866, 0.84, 0.765, 0.895, 0.66, 0.912, 0.49, 0.925, 0.938, 0.945, 0.014, 0.8],
  [-0.3, 0.165, 0.852, 0.843, 0.772, 0.906, 0.7, 0.985, 0.555, 1.055, 1.088, 1.098, 0.026, 0.8],
  [0.05, 0.165, 0.845, 0.848, 0.772, 0.91, 0.695, 1.055, 0.55, 1.185, 1.228, 1.24, 0.034, 0.8],
  [0.4, 0.165, 0.85, 0.854, 0.768, 0.914, 0.685, 1.078, 0.535, 1.217, 1.262, 1.274, 0.032, 0.8],
  [0.8, 0.165, 0.9, 0.868, 0.768, 0.922, 0.668, 1.07, 0.522, 1.193, 1.236, 1.249, 0.012, 0.8],
  [1.2, 0.17, 0.95, 0.886, 0.775, 0.936, 0.65, 1.03, 0.5, 1.112, 1.15, 1.163, 0, 0.8],
  [1.55, 0.2, 0.94, 0.9, 0.755, 0.934, 0.622, 0.978, 0.47, 1.02, 1.045, 1.055, 0, 0.82],
  [1.83, 0.25, 0.89, 0.904, 0.715, 0.926, 0.585, 0.942, 0.43, 0.956, 0.966, 0.971, 0, 0.86],
  [2.0, 0.285, 0.815, 0.9, 0.66, 0.92, 0.535, 0.934, 0.39, 0.945, 0.953, 0.956, 0, 0.9],
  [2.065, 0.3, 0.755, 0.884, 0.605, 0.903, 0.485, 0.914, 0.355, 0.922, 0.928, 0.93, 0, 0.9],
];
const BOW = [-0.195, -0.12, -0.055, -0.015, 0, 0, 0, 0, 0, 0, 0, 0.012, 0.045, 0.088, 0.105]; // how far the middle stands before the corners, seen from above
const NOSE = [0.05, 0.004, -0.022, -0.018, 0.012], TAIL = [-0.1, -0.02, 0.026, 0.006, 0]; // the lean of the front and the back face, bottom to top
/** the cage: the flank (five heights), the deck (six across) and the two faces that close it */
function cage() {
  const P = [], Q = [], N = ROWS.length, put = (x, y, z) => P.push([x, y, z]) - 1, S = [], T = [], zAt = (i, x, w) => ROWS[i][0] + BOW[i] * (1 - (x / w) ** 2);
  ROWS.forEach(([z, b, w, s, x1, y1, x2, y2, x3, y3, y4, y5, waist, turn], i) => {
    const e = i === 0 ? NOSE : i === N - 1 ? TAIL : [0, 0, 0, 0, 0], end = i === 0 || i === N - 1;
    S.push([[w - 0.06 - waist * 0.5, b], [w - 0.018 - waist, b + 0.1], [w - 0.004 - waist, mix(b, s, 0.48)], [w, mix(b, s, turn)], [w - (end ? 0.02 : 0.035), s]].map(([x, y], h) => put(x, y, z + e[h])));
    T.push([S[i][4], ...[[x1, y1], [x2, y2], [x3, y3], [x3 * 0.52, y4], [0, y5]].map(([x, y]) => put(x, y, zAt(i, x, w) + e[4]))]);
  });
  const face = (i, e) => { const F = []; for (let h = 0; h < 5; h++) F.push(h === 4 ? T[i] : T[i].map((t, k) => { if (!k) return S[i][h]; const p = P[T[i][k]], q = P[S[i][h]], x = p[0] * (P[S[i][h]][0] / P[S[i][4]][0]), w = q[0]; return put(x, q[1] + (h === 3 && i ? (p[1] - P[S[i][4]][1]) * 0.8 : 0), ROWS[i][0] + BOW[i] * (1 - (x / w) ** 2) + e[h]); })); return F; };
  const A = face(0, NOSE), B = face(N - 1, TAIL);
  for (let i = 0; i < N - 1; i++) { for (let h = 0; h < 4; h++) Q.push([S[i][h], S[i][h + 1], S[i + 1][h + 1], S[i + 1][h]]); for (let k = 0; k < 5; k++) Q.push([T[i][k], T[i][k + 1], T[i + 1][k + 1], T[i + 1][k]]); }
  for (let h = 0; h < 4; h++) for (let k = 0; k < 5; k++) { Q.push([A[h][k + 1], A[h + 1][k + 1], A[h + 1][k], A[h][k]]); Q.push([B[h][k], B[h + 1][k], B[h + 1][k + 1], B[h][k + 1]]); }
  return [P, Q];
}

const ZY = [2, 1], XY = [0, 1], XZ = [0, 2], SIDE = (x) => x > 0.45, FRONT = (x, y, z) => z < -1.5, REAR = (x, y, z) => z > 1.6, TOP = (x, y) => y > 0.58;
const ARCH = 0.363, WY = 0.33, FLANGE = ARCH + 0.105; // how big the wheel's opening is, how high its middle, how far out the fender is bolted on
const circle = (z, y, r, n) => Array.from({ length: n }, (_, i) => [z + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);
// outlines. Side: z, y. Front and back: x, y. From above: x, z. The last number is how round the corner is
const DOORGLASS = [[-0.51, 0.926, 0.02], [1.0, 0.95, 0.03], [1.12, 0.985, 0.07], [1.06, 1.085, 0.1], [0.72, 1.176, 0.16], [0.32, 1.2, 0.16], [0.03, 1.156, 0.1]];
const SCREEN = [[-0.2, -0.655], [0.33, -0.64, 0.1], [0.69, -0.52, 0.05], [0.675, -0.45, 0.03], [0.5, 0.01, 0.06], [0.3, 0.035, 0.1], [-0.2, 0.045]];
const HATCH = [[-0.2, 0.615], [0.42, 0.64, 0.1], [0.545, 0.86, 0.12], [0.565, 1.2, 0.2], [0.52, 1.56, 0.12], [0.4, 1.675, 0.1], [-0.2, 1.7]]; // one long pane, from the middle of the roof to the feet of the wing
const LAMPS = [[-0.28, 0.6, 0.03], [0.27, 0.632, 0.045], [0.76, 0.62, 0.06], [0.808, 0.7, 0.05], [0.79, 0.792, 0.055], [0.28, 0.79, 0.045]];
const TAILS = [[0.712, 0.706, 0.07], [0.565, 0.707, 0.06], [0.437, 0.708, 0.05], [0.33, 0.709, 0.04]]; // x, y, size: four of them, each smaller than the one outside it
const MOUTH = [[-0.2, 0.222], [0.45, 0.222, 0.05], [0.49, 0.3, 0.05], [0.425, 0.445, 0.05], [-0.2, 0.445]], DUCT = [[0.56, 0.24, 0.03], [0.715, 0.25, 0.04], [0.735, 0.4, 0.045], [0.54, 0.43, 0.045]];
const EYE = [[0.462, 0.535, 0.06], [0.6, 0.507, 0.09], [0.772, 0.516, 0.07], [0.803, 0.61, 0.08], [0.772, 0.695, 0.07], [0.62, 0.68, 0.1], [0.462, 0.625, 0.06]], EYES = [[0.678, 0.6, 0.064], [0.533, 0.578, 0.04]]; // the front lamp: tallest where it wraps on to the fender, round where it ends
const VENT = [[-0.2, -1.64], [0.25, -1.62, 0.04], [0.33, -1.2, 0.04], [-0.2, -1.18]], CUT = [[-0.2, 0.545], [0.53, 0.545, 0.05], [0.67, 0.41, 0.06], [0.7, 0.12], [-0.2, 0.12]];

function* body(c) {
  const { m, g, hi, mid, lin, wheels, lamps, driver, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL, LENS, CALIPER, RED, BLUE, RIM } = c, sk = yield* Skin.make(...cage(), hi ? 3 : mid ? 2 : 1, hi ? 0.9905 : mid ? 0.93 : 0.85), half = [], pane = [];
  const at = (w, sg, a, b, near) => sk.at(w, sg, a, b, near), sideX = (z, y) => at(0, 1, y, z)?.[0] ?? 0.86, topY = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.9, noseZ = (x, y) => at(2, -1, abs(x), y)?.[2] ?? -2, tailZ = (x, y) => at(2, 1, abs(x), y)?.[2] ?? 2;
  const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); };
  /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto, sg = from which side */
  const line = (pts, w, sg, wd = 0.003, slot = RUBBER) => { const L = pts.length, up = w === 1 ? 0.0042 : 0.0022, Q = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), P = pts.map((p, i) => [-1, 1].map((s) => { const o = at(w, sg, p[0] + Q[i][0] * wd * s, p[1] + Q[i][1] * wd * s); return o && [o[0] + o[3] * up, o[1] + o[4] * up, o[2] + o[5] * up, o[3], o[4], o[5]]; })), T = []; for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) T.push([a, b, e, slot], [a, e, d, slot]); } half.push(...T); };
  const bend = (pts, k = 6) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
  /** a turned part: rings [radius, how far out] about a point, looking along d */
  const turn = (M, p, d, prof, slot, seg = 24) => { const l = hypot(...d), z = d.map((v) => v / l), a = abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]], lx = hypot(...x); for (let i = 0; i < 3; i++) x[i] /= lx; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = prof.length;
    return M.surf((i, t) => { const k = clamp(Math.floor(i), 0, N - 2), f = i - k, r = mix(prof[k][0], prof[k + 1][0], f), h = mix(prof[k][1], prof[k + 1][1], f); return [0, 1, 2].map((j) => p[j] + z[j] * h + (x[j] * cos(t) + y[j] * sin(t)) * r); }, prof.map((_, i) => i + (i === N - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, TAU, hi ? Math.round(seg * 0.62) + 1 : max(7, Math.round(seg * 0.36))), slot); };
  const rod = (pts, r, slot, seg = 6, M = m) => M.tube(pts.map((p) => [...p, r, r]), slot, mid ? max(2, (pts.length - 1) * (hi ? 3 : 2)) : 2, hi ? min(8, seg + 1) : 5);

  // ---- paint first: all of it is sawn into the skin, so an edge of colour is as sharp as an edge of metal
  if (mid) {
    const lift = (x, y, z) => x > 0.5 && y < 1.1 && z < 1.75;
    sk.cut([[-0.655, 0.1], [0.9, 0.1], [0.9, 0.63]], ZY, lift, TRIM); // black from the sill up
    sk.cut([[-0.98, 0.1], [-0.7, 0.1], [1.32, 0.98], [0.86, 0.98]], ZY, lift, STRIPE); // the slash, from the front wheel over the hip
    sk.cut([[-1.06, 0.1], [-1.02, 0.1], [0.82, 0.98], [0.75, 0.98]], ZY, lift, STRIPE); // and a hair line in front of it
    const hood = (x, y, z) => y > 0.32 && z < -0.5 && x < 0.7; sk.cut([[0.27, -2.3], [0.37, -2.3], [0.61, -0.5], [0.35, -0.5]], XZ, hood, STRIPE); sk.cut([[0.395, -2.3], [0.41, -2.3], [0.655, -0.5], [0.637, -0.5]], XZ, hood, STRIPE); // two blades up the bonnet
  }
  // panel gaps
  if (hi) { const door = (p) => p.map(([z, y]) => [y, z]);
    line(door(bend([[-0.5, 0.17], [-0.51, 0.45], [-0.49, 0.72], [-0.51, 0.86], [-0.53, 0.91]])), 0, 1); line(door(bend([[0.6, 0.17], [0.625, 0.4], [0.645, 0.6], [0.62, 0.8], [0.58, 0.93]])), 0, 1); // the door
    line([...bend([[0.665, -0.6], [0.665, -0.95], [0.645, -1.35], [0.565, -1.66], [0.45, -1.88]]), ...bend([[0.45, -1.88], [0.3, -1.965], [0, -2.01]], 4).slice(1)], 1, 1); line([[0.665, -0.6], [0.7, -0.555]], 1, 1); // the bonnet
    line([...bend([[0.618, 1.1], [0.622, 1.3], [0.605, 1.6], [0.555, 1.78]]), ...bend([[0.555, 1.78], [0.46, 1.87], [0.25, 1.92], [0, 1.935]]).slice(1)], 1, 1); // the hatch
    line(door(lin(0, 1, 6).map((t) => [mix(0.63, 0.6, t), mix(0.945, 1.185, t)])), 0, 1, 0.017, TRIM); // the post behind the door
  }
  yield;
  /** a thin black seal round an opening in the front (sg -1) or the back (+1) */
  const seal = (o, sg, wd = 0.0045) => { const E = []; shrink(o, -wd).forEach((p, i, a) => { const b = a[(i + 1) % a.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.03); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); line(E, 2, sg, wd, RUBBER); };
  // ---- glass, set in black, a finger's width under the paint
  const window_ = (pts, ax, may, d = 0.016) => { const o = round(pts, hi ? 4 : 2); if (hi) { const e = shrink(o, -0.006), E = []; e.forEach((p, i) => { const b = e[(i + 1) % e.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.05); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); const F = E.filter((p) => ax === ZY || p[0] > -0.03); line(ax === ZY ? F.map(([z, y]) => [y, z]) : F, ax === ZY ? 0 : 1, 1, 0.0085, TRIM); } const { out, rim } = sk.cut(o, ax, may), sink = (k) => (p) => [p[0] - p[3] * k, p[1] - p[4] * k, p[2] - p[5] * k]; pane.push(...move(out, sink(0.006), LENS)); if (hi) half.push(...wall(rim, sink(d), TRIM)); };
  window_(DOORGLASS, ZY, (x, y) => x > 0.42 && y > 0.88); window_(SCREEN, XZ, (x, y, z) => y > 0.9 && z < 0.1); window_(HATCH, XZ, (x, y, z) => y > 0.9 && z > 0.5); yield;
  // ---- the wheels' openings
  wheels.filter((w) => w[3] > 0).forEach(([, y, z], i) => {
    const X = i ? 0.5 : 0.45; sk.cut(circle(z, y, FLANGE - 0.022, hi ? 36 : mid ? 22 : 14), ZY, (x, h, k) => x > 0.45 && h < 0.86); // under the bolted on fender there is no body left to come through it
    m.mirrorX(() => m.surf((r, t) => [X, y + sin(t) * ARCH * r * (hi ? 1.01 : 1.05), z + cos(t) * ARCH * r * (hi ? 1.01 : 1.05)], [0, 1], lin(-0.78, PI + 0.78, hi ? 19 : 11), RUBBER));
  }); yield;
  // ---- the back: one dark window a side with four round lamps sunk in it, the body colour between them
  { const o = round(LAMPS.slice(1), hi ? 5 : 2); if (hi) seal(o, 1); const { out, rim } = sk.cut(o, XY, REAR), back = (d) => (p) => [p[0] - max(0, p[3]) * d * 0.5, p[1], p[2] - d]; half.push(...wall(rim, back(0.085), TRIM), ...move(out, back(0.08), RUBBER)); }
  // ---- the bumper is sawn off under them
  { const { rim } = sk.cut(round(CUT, hi ? 4 : 2), XY, REAR), to = (d) => (p) => [p[0], p[1], p[2] - d]; if (hi) half.push(...wall(rim, to(0.014), TRIM)); half.push(...wall(hi ? push(rim, to(0.014)) : rim, (p) => [p[0], p[1], 1.72], RUBBER)); }
  // ---- the front: a mouth, a duct at each corner, oval lamps
  { const { rim } = sk.cut(round(MOUTH, hi ? 4 : 2), XY, FRONT), to = (d) => (p) => [p[0], p[1], p[2] + d]; if (hi) half.push(...wall(rim, to(0.014), PAINT)); half.push(...wall(hi ? push(rim, to(0.014)) : rim, (p) => [p[0], p[1], -1.86], RUBBER)); }
  { const { out, rim } = sk.cut(round(DUCT, hi ? 4 : 1), XY, FRONT), lip = (p) => [p[0] - 0.004, p[1], p[2] + 0.011], to = (d) => (p) => [p[0] - d * 0.35, p[1], p[2] + d]; if (hi) half.push(...wall(rim, lip, PAINT)); half.push(...wall(hi ? push(rim, lip) : rim, to(0.075), TRIM), ...move(out, to(0.062), METAL)); // a little cooler stands in each
    if (mid) m.mirrorX(() => { const k = hi ? 7 : 3; for (let i = 0; i < k; i++) { const y = mix(0.262, 0.405, i / (k - 1)); m.surf((x, t) => [x - 0.02, y + (t - 0.5) * (hi ? 0.008 : 0.02), noseZ(x, y) + 0.05], lin(0.54, 0.735, 4), [0, 1], RUBBER); } }); }
  // the lamps: a bowl behind clear glass, as deep as the lamps in it need
  const eyes = EYES.map(([x, y, r]) => { const p = at(2, -1, x, y), d = [p[3] * 0.45, p[4] * 0.45, -1], l = hypot(...d), n = d.map((v) => v / l); let z = p[2]; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, X = x + cos(a) * r * 1.04, Y = y + sin(a) * r * 1.04, dz = (cos(a) * r * n[0] + sin(a) * r * n[1]); z = max(z, noseZ(X, Y) + 0.012 - dz); } return [[x, y, z], n, r]; });
  { const o = round(EYE, hi ? 5 : 2); if (hi) seal(o, -1); const { out, rim } = sk.cut(o, XY, (X, Y, Z) => Z < -1.4), zb = (x) => mix(eyes[1][0][2], eyes[0][0][2], (x - EYES[1][0]) / (EYES[0][0] - EYES[1][0])) + 0.012, to = (e) => (p) => [p[0], p[1], max(p[2] + 0.012, zb(p[0])) + e]; half.push(...wall(rim, to(0.01), TRIM), ...move(out, to(0), TRIM)); if (hi) pane.push(...move(out, (p) => [p[0] - p[3] * 0.003, p[1] - p[4] * 0.003, p[2] - p[5] * 0.003], LENS)); }
  // ---- the bonnet lets the heat out
  { const o = round(VENT, hi ? 4 : 1), { out, rim } = sk.cut(o, XZ, TOP), to = (d) => (p) => [p[0], p[1] - d, p[2]]; half.push(...wall(rim, to(0.09), RUBBER), ...move(out, to(0.085), TRIM));
    if (hi) { const E = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.06); for (let j = 0; j < k; j++) { const q = [mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]; if (q[0] > -0.03) E.push(q); } }); // a rolled lip stands round it
      const mid_ = [0, -1.41], ring = E.map((q) => { const l = hypot(q[0] - mid_[0], q[1] - mid_[1]), u = [(q[0] - mid_[0]) / l, (q[1] - mid_[1]) / l]; return [[0.016, -0.001], [0.012, 0.007], [0.004, 0.0095], [-0.003, 0.006], [-0.004, -0.02]].map(([a, h]) => { const x = q[0] + u[0] * a, z = q[1] + u[1] * a; return [x, topY(x, z) + h, z]; }); }); half.push(...sheet(ring.filter((r) => r[0][0] >= -0.03), PAINT, [0, 1, 0])); } }
  // behind the front wheel
  if (mid) { const { out, rim } = sk.cut(round([[-0.8, 0.44, 0.02], [-0.655, 0.46, 0.03], [-0.6, 0.67, 0.03], [-0.775, 0.69, 0.03]], hi ? 3 : 1), ZY, SIDE), to = (d) => (p) => [p[0] - d, p[1], p[2]]; if (hi) half.push(...wall(rim, to(0.01), PAINT)); half.push(...wall(hi ? push(rim, to(0.01)) : rim, to(0.06), RUBBER), ...move(out, to(0.055), RUBBER)); }
  yield;
  lay(m, sk.t); lay(m, half.splice(0)); lay(g, pane); yield;

  // ---- under it all
  { const y = 0.172, w = [[-1.98, 0.5], [-1.72, 0.74], [-1.7, 0.45], [-0.94, 0.45], [-0.93, 0.8], [0.8, 0.8], [0.81, 0.5], [1.59, 0.5], [1.6, 0.7], [1.75, 0.68]]; m.surf((i, x) => { const k = clamp(Math.floor(i), 0, w.length - 2), f = clamp(i - k, 0, 1); return [x * mix(w[k][1], w[k + 1][1], f), y, mix(w[k][0], w[k + 1][0], f)]; }, w.map((_, i) => i), [-1, 1], RUBBER); }
  m.box(0, 0.38, -1.84, 1.3, 0.44, 0.02, RUBBER); m.box(0, 0.36, 1.72, 1.42, 0.4, 0.02, RUBBER);

  // ---- bolted on fenders: a flange that lies on the skin with its rivets, from there the sheet leans out and swells over the tyre to a rolled lip. Its ends run into sill and bumper
  const flare = (z, X, Xe, E0, E1) => { // X = the lip over the wheel, Xe = the lip at its back and front end. E0, E1 = how high over the road its two ends stop, behind and in front
    const F = 0.03, ang = (r, k) => mix(Math.asin((E0 - WY) / r), PI - Math.asin((E1 - WY) / r), k), skin = (r, a) => { const y = max(a < PI / 2 && z > 0 ? 0.27 : 0.215, WY + sin(a) * r); return sideX(z + cos(a) * r, y); };
    const A = lin(0, 1, hi ? 45 : mid ? 19 : 11), raw = A.map((k) => { const r = FLANGE - F; return skin(r, ang(r, k)); }), soft = raw.map((v, i) => (raw[max(0, i - 1)] + 2 * v + raw[min(A.length - 1, i + 1)]) / 4), foot = (k) => { const f = k * (A.length - 1), i = min(A.length - 2, Math.floor(f)); return max(mix(soft[i], soft[i + 1], f - i), mix(raw[i], raw[i + 1], f - i)) + 0.008; };
    const lip = (k) => { const e = abs(k * 2 - 1); return mix(X, k < 0.5 ? Xe[0] : Xe[1], ss(0.35, 1, e)); };
    // across it: [distance from the hub, how far between flange and lip, how far back in]
    const T = (hi ? [[0, 0], [0.12, 0.05], [0.28, 0.2], [0.45, 0.44], [0.62, 0.69], [0.78, 0.88], [0.9, 0.98], [0.96, 1]] : mid ? [[0, 0], [0.4, 0.36], [0.92, 1]] : [[0, 0], [1, 1]]).map(([u, s]) => [mix(FLANGE - F, ARCH + 0.001, u), s, 0]); if (hi) T.push([ARCH, 1, 0.004], [ARCH - 0.001, 1, 0.02]);
    const pt = (k, [r, s, d]) => { const a = ang(r, k), b = foot(k); return [mix(b, max(lip(k), b + 0.012), s) - d, WY + sin(a) * r, z + cos(a) * r]; }, edge = (k, r, up) => { const a = ang(r, k); return [skin(r, a) + up, WY + sin(a) * r, z + cos(a) * r]; };
    const G = A.map((k) => [...(hi ? [edge(k, FLANGE + 0.001, -0.002), edge(k, FLANGE, 0.007), edge(k, FLANGE - F * 0.5, 0.008)] : [edge(k, FLANGE, 0.004)]), ...T.map((t) => pt(k, t))]); half.push(...sheet(G, PAINT));
    if (hi) line([...A].map((k) => { const r = FLANGE + 0.004, a = ang(r, k); return [max(0.2, WY + sin(a) * r), z + cos(a) * r]; }), 0, 1, 0.0035); // the shadow under its edge
    half.push(...sheet(A.map((k) => { const p = pt(k, T[T.length - 1]); return [p, [0.45, p[1] - 0.07 * ss(0.8, 1, abs(k * 2 - 1)), p[2]]]; }), RUBBER, [0, -1, 0])); // the well, a little deeper inside than the lip
    for (const g of [G[0], G[G.length - 1]]) half.push(...sheet([g, g.map((p) => [min(p[0], 0.62), p[1], p[2]])], TRIM, [0, -1, 0])); // closed at both ends
    if (hi) m.mirrorX(() => { for (let k = 0; k < 13; k++) { const p = edge(mix(0.025, 0.975, k / 12), FLANGE - F * 0.5, 0.008), q = at(0, 1, p[1], p[2]) || [0, 0, 0, 1, 0, 0]; turn(m, p, [q[3], q[4], q[5]], [[0.0095, -0.002], [0.008, 0.003], [0.0005, 0.005]], METAL, 9); } });
  };
  flare(c.S.zf, 0.962, [0.93, 0.915], 0.136, 0.15); flare(c.S.zr, 0.988, [0.955, 0.945], 0.236, 0.136); lay(m, half.splice(0)); yield;

  // ---- the lamps
  m.mirrorX(() => {
    TAILS.forEach(([x, y, r], i) => {
      const p = at(2, 1, x, y), d = [max(0, p[3]) * 0.8, 0.02, 1], l = hypot(...d), s = i === 2 ? RIM : RED; let zz = p[2]; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, X = cos(a) * r; zz = min(zz, tailZ(x + X, y + sin(a) * r) + X * (d[0] / l) - 0.012); } const o = [x - (d[0] / l) * 0.04, y, zz - 0.04]; // wholly behind the smoked cover, turned with the corner
      turn(m, o, d, [[r, 0], [r, 0.034]], METAL, 28); turn(m, o, d, [[r, 0.034], [r - 0.005, 0.037], [r - 0.008, 0.032]], METAL, 28); turn(m, o, d, [[r - 0.007, 0.03], [r * 0.5, 0.017], [r * 0.16, 0.014], [0.0005, 0.014]], s, 28);
      if (i < 2) { turn(m, o, d, [[r * 0.84, 0.03], [r * 0.8, 0.037], [r * 0.64, 0.037], [r * 0.58, 0.028]], TAIL, 28); turn(m, o, d, [[r * 0.3, 0.018], [r * 0.24, 0.027], [0.0005, 0.03]], TAIL, 16); } else if (i === 3) turn(m, o, d, [[r * 0.72, 0.022], [r * 0.5, 0.034], [0.0005, 0.038]], TAIL, 16); else turn(m, o, d, [[r * 0.34, 0.012], [r * 0.3, 0.028], [0.0005, 0.032]], LENS, 14);
    });
    lamps.tail.push([0.63, 0.708, tailZ(0.6, 0.7)]);
    eyes.forEach(([p, d, r], i) => { const o = p.map((v, k) => v - d[k] * 0.026), big = !i; turn(m, o, d, [[r, -0.02], [r, 0.022], [r - 0.004, 0.025], [r - 0.008, 0.019]], METAL, 30); turn(m, o, d, [[r - 0.007, 0.019], [r * 0.62, -0.004], [r * 0.4, -0.008]], big ? RIM : LENS, 28); turn(m, o, d, [[r * 0.6, -0.002], [r * 0.5, 0.012], [r * 0.25, 0.018], [0.0005, 0.02]], big ? HEAD : DRL, 22); if (big && hi) turn(m, o, d, [[r * 0.92, 0.018], [r * 0.88, 0.0225], [r * 0.79, 0.021]], DRL, 30); });
    lamps.head.push([0.665, 0.6, noseZ(0.665, 0.6)]);
  });
  yield;

  // ---- behind the mouth: a cooler from side to side. Behind the tail: the bar, another cooler, the pipe
  const cooler = (z, x, y0, y1, d) => { m.box(0, (y0 + y1) / 2, z, x * 2, y1 - y0, 0.02, METAL); const k = hi ? 6 : 3; for (let i = 0; i < k; i++) m.box(0, mix(y0, y1, (i + 0.5) / k), z + d * 0.014, x * 2, ((y1 - y0) / k) * 0.42, 0.014, RIM); if (hi) for (const s of [-1, 1]) m.box(s * (x + 0.012), (y0 + y1) / 2, z, 0.03, y1 - y0 + 0.02, 0.05, RIM); };
  cooler(-2.0, 0.4, 0.232, 0.435, -1); m.box(0, 0.455, -1.99, 0.9, 0.016, 0.1, RUBBER);
  cooler(1.88, 0.42, 0.25, 0.47, 1); if (hi) m.mirrorX(() => { turn(m, [0.2, 0.36, 1.9], [0, 0, 1], [[0.1, 0], [0.1, 0.03], [0.092, 0.03], [0.092, 0]], TRIM, 26); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; m.box(0.2 + cos(a) * 0.055, 0.36 + sin(a) * 0.055, 1.914, 0.074, 0.02, 0.006, TRIM, { rz: a }); } turn(m, [0.2, 0.36, 1.9], [0, 0, 1], [[0.03, 0.004], [0.028, 0.026], [0.0005, 0.028]], TRIM, 14); });
  const bar = (x) => 2.1 - 0.12 * (x / 0.62) ** 2 - 0.1 * (x / 0.62) ** 8;
  rod([-0.68, -0.6, -0.45, -0.2, 0.2, 0.45, 0.6, 0.68].map((x) => [x, 0.452, bar(x) - 0.03]), 0.024, RIM, 8); if (mid) { rod(lin(-0.5, 0.5, 5).map((x) => [x, 0.27, bar(x) - 0.07]), 0.018, RIM, 8); m.mirrorX(() => { for (const x of [0.13, 0.42]) rod([[x, 0.455, bar(x) - 0.03], [x, 0.27, bar(x) - 0.07]], 0.015, RIM); rod([[0.45, 0.452, bar(0.45) - 0.03], [0.5, 0.42, 1.74]], 0.018, RIM); }); }
  { // the pipe: out under the left corner, a little up and a little out
    const o = [-0.5, 0.315, 1.98], d = [-0.16, 0.16, 1], r = 0.06; turn(m, o, d, [[r, -0.2], [r, 0.225]], METAL, 28); turn(m, o, d, [[r, 0.225], [r + 0.001, 0.262]], BLUE, 28); turn(m, o, d, [[r + 0.001, 0.262], [r + 0.004, 0.29], [r + 0.003, 0.296], [r - 0.004, 0.294], [r - 0.006, 0.28]], METAL, 28); turn(m, o, d, [[r - 0.006, 0.29], [r - 0.006, 0.12], [0.0005, 0.12]], RUBBER, 24); const l = hypot(...d); lamps.pipe.push([o[0] + (d[0] / l) * 0.3, o[1] + (d[1] / l) * 0.3, o[2] + (d[2] / l) * 0.3]);
  }
  // the diffuser: it carries on where the floor stops, closed to the bumper at its sides, two stays up to the bar
  { const D = (x, t, h = 0) => [x * 0.64, mix(0.158, 0.25, t * t) + h, mix(1.6, 2.04, t) - 0.07 * x * x * t], X = lin(-1, 1, hi ? 9 : 5), Tt = lin(0, 1, 4); m.surf((x, t) => D(x, t), X, Tt, TRIM); if (mid) { m.surf((x, t) => D(x, t, 0.01), X, Tt, RUBBER); m.surf((x, t) => D(x, 1, 0.01 * t), X, [0, 1], TRIM); for (const x of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) m.surf((t, k) => { const p = D(x, t); return [p[0], mix(p[1], 0.125 + 0.05 * t * t, k), p[2] - 0.02 * k]; }, lin(0.06, 0.985, 4), [0, 1], TRIM);
      m.mirrorX(() => { for (const e of [0, 0.008]) m.surf((t, k) => { const p = D(1, t); return [0.64 + e + 0.03 * k, mix(p[1] - 0.05 * (1 - k * 0), 0.37, k), p[2] - 0.05 * k * t]; }, lin(0, 1, 4), [0, 1], RUBBER); m.surf((e, k) => [0.64 + 0.008 * e + 0.03 * k, mix(0.2, 0.37, k), 1.97 - 0.05 * k], [0, 1], [0, 1], RUBBER); if (hi) rod([[0.3, 0.255, 2.0], [0.3, 0.45, bar(0.3) - 0.03]], 0.007, METAL, 5); }); } }
  // tow straps, red, front and back
  if (mid) for (const [x, y, z, s] of [[0.3, 0.25, -2.1, -1], [0.28, 0.44, 2.1, 1]]) { const f = (t, v) => { const a = t * PI * 1.7 - 0.5; return [x + (v - 0.5) * 0.045 + 0.012 * sin(a), y - 0.075 * (1 - cos(a)) * 0.55, z + s * (0.05 * sin(a) + 0.012)]; }; m.surf(f, lin(0, 1, hi ? 16 : 7), [0, 1], CALIPER); if (hi) m.surf((t, v) => { const p = f(t, v), a = t * PI * 1.7 - 0.5; return [p[0], p[1] + 0.006 * cos(a), p[2] + s * 0.006 * sin(a)]; }, lin(0, 1, 16), [0, 1], CALIPER); }
  yield;

  // ---- the edge of the car seen from above, a hand over the road: what the splitter follows
  const rimAt = (y) => { const o = []; for (const x of lin(0, 0.62, hi ? 9 : 5)) o.push([x, noseZ(x, y)]); const z0 = o[o.length - 1][1]; for (const z of lin(z0 + 0.05, -1.73, hi ? 4 : 2)) { const p = at(0, 1, y, z, 0.03); if (p) o.push([p[0], z]); } return o; }, edge = rimAt(0.27);
  const plate = (y, th, off, inn) => { const n_ = edge.length, nrm = edge.map((p, i) => { const a = edge[max(0, i - 1)], b = edge[min(n_ - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return i ? [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] : [0, 1]; }), P = (i, d) => { const k = clamp(Math.floor(i), 0, n_ - 2), f = i - k, a = [0, 1].map((j) => edge[k][j] - nrm[k][j] * d), b = [0, 1].map((j) => edge[k + 1][j] - nrm[k + 1][j] * d); return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; }, I = lin(0, n_ - 1, n_);
    const d = (i) => off * (1 - 0.35 * ss(0.75, 1, i / (n_ - 1))); m.mirrorX(() => { for (const h of [0, th]) m.surf((i, k) => { const p = P(i, mix(-inn, d(i), k)); return [p[0], y + h, p[1]]; }, I, [0, 1], TRIM); m.surf((i, k) => { const p = P(i, d(i)); return [p[0], y + th * k, p[1]]; }, I, [0, 1], TRIM); }); return P; };
  const lipAt = plate(0.112, 0.014, 0.085, 0.2), nE = edge.length - 1;
  m.mirrorX(() => {
    m.surf((i, k) => { const p = lipAt(i, -0.028 - 0.006 * k); return [p[0], mix(0.12, 0.25, k), p[1]]; }, lin(0, nE, nE + 1), [0, 1], TRIM); // the dam: between bumper and plate there is no air
    if (hi) { const z1 = noseZ(0.3, 0.27), z0 = z1 - 0.062; rod([[0.3, 0.128, z0], [0.3, 0.272, z1 - 0.004]], 0.005, RIM, 5); m.box(0.3, 0.13, z0, 0.03, 0.01, 0.035, METAL); m.box(0.3, 0.272, z1 - 0.001, 0.03, 0.034, 0.012, METAL); } // stays, with a foot at each end
    // little wings at the corner of the bumper: a blade that climbs to the back, its outer edge turned up, bolted at the foot. They stop before the fender
    for (const [y0, y1, z0, z1, w] of mid ? [[0.45, 0.525, -1.975, -1.8, 0.1], [0.22, 0.285, -1.95, -1.815, 0.115]] : []) { const f = (t, k, h = 0) => { const y = mix(y0, y1, max(0, t) ** 1.4), z = mix(z0, z1, t), p = at(0, 1, y, z) || at(0, 1, y, z + 0.02) || [0.66, y, z, 1, 0, 0], l = hypot(p[3], p[5]) || 1, d = w * min(k, 0.94) * sin(PI * clamp(0.14 + 0.62 * t, 0, 1)) ** 0.8 - 0.005; return [p[0] + (p[3] / l) * d, y + h + 0.012 * k * k + (k > 0.95 ? 0.022 * ss(0, 0.5, t) : 0), z + (p[5] / l) * d]; }, Tt = lin(0, 1, hi ? 9 : 5), K = [0, 0.5, 0.94, 1]; for (const h of [0, 0.007]) m.surf((t, k) => f(t, k, h), Tt, K, TRIM); for (const t of [0, 1]) m.surf((k, h) => f(t, k, h * 0.007), K, [0, 1], TRIM); m.surf((t, h) => f(t, 1, 0.007 * h), Tt, [0, 1], TRIM); }
    // the sill: a blade that carries on the line of the splitter
    { const f = (z, k, h) => { const o = 0.05 * ss(-0.9, -0.7, z) + 0.03 * ss(0.3, 0.75, z); return [mix(0.76, 0.87 + o, k), 0.118 + h, z]; }, Z = lin(-0.9, 0.79, hi ? 11 : 5); for (const h of [0, 0.014]) m.surf((z, k) => f(z, k, h), Z, [0, 1], TRIM); m.surf((z, k) => f(z, 1, 0.014 * k), Z, [0, 1], TRIM); m.surf((z, k) => [mix(0.9, 0.815, k), mix(0.13, 0.2, k), z], Z, [0, 1], TRIM); }
    // blades in the opening behind the front wheel
    if (hi) for (let k = 0; k < 3; k++) m.surf((z, t) => { const y = 0.485 + k * 0.066 + (z + 0.7) * 0.1, x = sideX(z, y + t * 0.045); return [x - 0.004 - 0.045 * (1 - t), y + t * 0.05, z]; }, lin(-0.785, -0.63, 5), [0, 0.5, 1], PAINT);
    // mirrors
    { const z = -0.4, y = 1.0, x = 0.93; m.ball(x, y, z, 0.088, 0.052, 0.07, PAINT, hi ? 16 : 8, hi ? 10 : 5); m.box(x, y, z + 0.052, 0.13, 0.07, 0.016, LENS); m.tube([[0.755, 0.92, z - 0.02, 0.022, 0.012], [x - 0.05, y - 0.03, z - 0.004, 0.016, 0.01]], TRIM, 4, 6); }
    if (hi) { for (const [x, z] of [[0.4, -1.82], [0.55, -0.72]]) { const y = topY(x, z); turn(m, [x, y, z], [0, 1, 0], [[0.017, -0.004], [0.017, 0.003], [0.013, 0.0045], [0.0005, 0.0045]], METAL, 14); turn(m, [x, y, z], [0, 1, 0], [[0.006, 0.003], [0.005, 0.016], [0.0005, 0.018]], METAL, 8); } // bonnet pins
      { const z = 0.42, y = 0.735, X = sideX(z, y); m.box(X + 0.002, y, z, 0.012, 0.022, 0.13, TRIM); } }
  });
  // the seam over the bumper, and its name between the lamps
  if (hi) { line([...lin(0, 0.72, 26).map((x) => [x, 0.592]), ...lin(0.735, 0.79, 6).map((x) => [x, 0.592])], 2, 1); lay(m, half.splice(0)); [...'YORU'].forEach((ch, k) => (ch === 'R' ? '0002 0222 2221 2111 1120' : GL[ch]).split(' ').forEach((t) => { const [a, b, d, e] = [...t].map(Number), X = (u, v) => (k - 1.5) * 0.108 + (u / 2 - 0.5) * 0.062 + (v - 1) * 0.008, Y = (v) => 0.715 + (v - 1) * 0.031, w = 0.0062, x0 = X(a, b), x1 = X(d, e), l = hypot(x1 - x0, Y(e) - Y(b)) || 1, ux = ((x1 - x0) / l) * w, uy = ((Y(e) - Y(b)) / l) * w; m.surf((i, j) => { const x = mix(x0 - ux, x1 + ux, i) - uy * (j * 2 - 1), y = mix(Y(b) - uy, Y(e) + uy, i) + ux * (j * 2 - 1); return [x, y, tailZ(x, y) + 0.003]; }, [0, 1], [0, 1], STRIPE); })); }
  // the number on the doors: it reads the right way round on both sides
  if (mid) for (const s of [-1, 1]) { const w = 0.042, H = 0.165, B = 0.215, W = 0.105, at_ = (u, v) => { const z = -s * (u + v * 0.22) + 0.41, y = B + v, p = at(0, 1, y, z); return p && [s * (p[0] + p[3] * 0.003), p[1], p[2], s * p[3], p[4], p[5]]; };
    const N9 = [[0, 1, 1, 1], [0, 0.45, 1, 0.45], [0, 0, 1, 0], [0, 0.45, 0, 1], [1, 0, 1, 1]], N0 = [[0, 1, 1, 1], [0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1]], T = [];
    [N9, N0].forEach((N, k) => { const o = (k ? 0.035 : -W - 0.035); for (const [a, b, d, e] of N) { const flat = b === e, K = 4, pt = (t, j) => (flat ? at_(o + mix(-w / 2, W + w / 2, t), b * H + (j - 0.5) * w) : at_(o + a * W + (j - 0.5) * w, mix(b * H - w / 2, e * H + w / 2, t))), g_ = lin(0, 1, K + 1).map((t) => [pt(t, 0), pt(t, 1)]); for (let i = 0; i < K; i++) { const [p, q_] = g_[i], [r, v] = g_[i + 1]; if (p && q_ && r && v) T.push([p, q_, v, PAINT + 0.0005], [p, v, r, PAINT + 0.0005]); } } }); lay(m, T, false); } // the hair over PAINT marks the car's own number: a livery brings its own (vehicles.js)
  // blades across the vent in the bonnet
  { const k = hi ? 5 : mid ? 3 : 2, p0 = 0.44 / k; for (let i = 0; i < k; i++) { const z0 = -1.632 + p0 * i, z1 = z0 + p0 * 0.76, w = (z) => mix(0.246, 0.326, clamp((z + 1.62) / 0.42, 0, 1)); // each one starts deep and climbs out over the skin, so from the front you see the blades and from the back the slots
      const f = (h) => (x, t) => { const z = mix(z0, z1, t), X = x * w(z); return [X, topY(X, z) + mix(-0.034, 0.005, sin(t * PI * 0.5)) - h, z]; }; m.surf(f(0), lin(-1, 1, hi ? 9 : 5), hi ? [0, 0.3, 0.65, 1] : [0, 1], PAINT); if (hi) { m.surf(f(0.005), lin(-1, 1, 7), [0, 0.5, 1], TRIM); m.surf((x, h) => f(h * 0.005)(x, 1), lin(-1, 1, 9), [0, 1], PAINT); } } }
  yield;

  // ---- the wing: two tall plates off the frame, a deep blade, end plates
  { const y = 1.41, z = 2.03, H = 0.86, C = 0.33, sec = (x, a) => { const co = cos(a), t = 0.5 + 0.5 * co, up = 0.03 * sin(a) * Math.sqrt(max(0, 1 - 0.8 * t)), cam = 0.05 * 4 * t * (1 - t); return [x * H, y + up - cam + 0.2 * (t - 0.5) * C + 0.012 * (1 - x * x), z + (t - 0.5) * C]; };
    m.surf(sec, lin(-1, 1, hi ? 9 : 5), lin(0, TAU, hi ? 17 : 9), TRIM); if (mid) { m.box(0, y + 0.052, z + C * 0.5 + 0.004, H * 2, 0.035, 0.008, TRIM, { rx: -0.1 }); }
    m.mirrorX(() => {
      const solid = (pts, x, th, slot, lean = 0) => { const s = new c.THREE.Shape(pts.map(([a, b]) => new c.THREE.Vector2(a, b))), G = new c.THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 4 }); G.applyMatrix4(new c.THREE.Matrix4().set(0, 0, 1, x - th / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); if (lean) { const P = G.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + (P.getY(i) - y) * lean); G.computeVertexNormals(); } m.geo(G, slot); };
      solid(round([[1.85, 1.31, 0.03], [2.22, 1.29, 0.05], [2.25, 1.51, 0.05], [1.87, 1.47, 0.03]], hi ? 3 : 1), H + 0.006, 0.01, STRIPE);
      const x = 0.4; if (hi) { // each leg is a frame: cut through, so the sky stands in it
        const leg = [[1.72, 0.9], [1.95, 0.9], [2.11, 1.385], [1.95, 1.4]], inn = [[1.795, 0.965], [1.905, 0.965], [2.03, 1.33], [1.965, 1.335]], s = new c.THREE.Shape(round(leg.map((p) => [...p, 0.02]), 2).map(([a, b]) => new c.THREE.Vector2(a, b))); for (const [a, b] of [[0, 0.44], [0.56, 1]]) { const L = (t) => [0, 1].map((j) => mix(inn[0][j], inn[3][j], t)), R = (t) => [0, 1].map((j) => mix(inn[1][j], inn[2][j], t)); s.holes.push(new c.THREE.Path(round([L(a), R(a), R(b), L(b)].map((p) => [...p, 0.018]), 2).reverse().map(([u, v]) => new c.THREE.Vector2(u, v)))); }
        const G = new c.THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); G.applyMatrix4(new c.THREE.Matrix4().set(0, 0, 1, x - 0.006, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); m.geo(G, TRIM);
        for (const z_ of [1.76, 1.91]) turn(m, [x + 0.022, topY(x, z_) + 0.004, z_], [0, 1, 0], [[0.009, 0], [0.009, 0.006], [0.0005, 0.007]], METAL, 6); m.box(x + 0.016, topY(x, 1.84) + 0.003, 1.84, 0.045, 0.008, 0.22, TRIM);
      } else solid([[1.72, 0.9], [1.95, 0.9], [2.11, 1.385], [1.95, 1.4]], x, 0.012, TRIM);
    }); }
  yield;

  // ---- through the glass: a bare cabin, one seat, a cage
  if (mid) {
    m.box(0, 0.6, 0.5, 1.5, 0.02, 2.2, RUBBER); m.box(0, 0.86, -0.42, 1.36, 0.08, 0.36, CLOTH, { rx: 0.12 }); m.box(0, 0.7, -0.6, 1.4, 0.36, 0.02, RUBBER);
    const T = (pts, r = 0.021) => rod(pts, r, METAL, 7); T([[-0.6, 0.6, 0.6], [-0.585, 0.95, 0.6], [-0.49, 1.14, 0.6], [-0.36, 1.19, 0.6], [0, 1.205, 0.6], [0.36, 1.19, 0.6], [0.49, 1.14, 0.6], [0.585, 0.95, 0.6], [0.6, 0.6, 0.6]]);
    m.mirrorX(() => { T([[0.48, 1.14, 0.6], [0.5, 1.13, 0.05], [0.56, 1.03, -0.25], [0.64, 0.88, -0.5]], 0.018); T([[0.47, 1.14, 0.62], [0.5, 0.86, 1.36]]); T([[0.62, 0.64, -0.35], [0.61, 0.82, 0.58]], 0.018); }); T([[-0.56, 0.68, 0.61], [0.46, 1.14, 0.61]], 0.018); if (hi) { T([[-0.57, 0.93, 0.61], [0.57, 0.93, 0.61]], 0.018); T([[-0.48, 0.88, 1.32], [0.46, 1.12, 0.66]], 0.016); T([[-0.47, 1.12, 0.04], [0.47, 1.12, 0.04]], 0.018); }
    const st = 0.36; m.tube([[st, 0.62, 0.0, 0.22, 0.07], [st, 0.63, 0.34, 0.23, 0.09], [st, 0.72, 0.5, 0.24, 0.08], [st, 0.93, 0.57, 0.21, 0.07], [st, 1.07, 0.6, 0.15, 0.06], [st, 1.12, 0.61, 0.02, 0.02]], STRIPE, hi ? 12 : 6, hi ? 10 : 6, 0.7);
    m.geo(new c.THREE.TorusGeometry(0.165, 0.016, 6, hi ? 22 : 10).rotateX(-0.4).translate(st, 0.93, -0.1), RUBBER); if (hi) { rod([[0.17, 0.62, -0.1], [0.14, 0.93, -0.06]], 0.009, RIM); m.ball(0.14, 0.94, -0.06, 0.022, 0.026, 0.022, TRIM, 10, 7); }
    if (driver) { m.tube([[st, 0.66, 0.36, 0.2, 0.12], [st, 0.84, 0.4, 0.22, 0.12], [st, 0.98, 0.4, 0.09, 0.08]], CLOTH, 6, 8); m.ball(st, 1.07, 0.37, 0.12, 0.128, 0.142, PAINT, 14, 10); m.ball(st, 1.075, 0.34, 0.108, 0.066, 0.124, LENS, 14, 8); m.tube([[0.18, 0.86, 0.36, 0.05, 0.05], [0.16, 0.78, 0.12, 0.042, 0.042], [0.24, 0.96, -0.08, 0.034, 0.034]], CLOTH, 5, 6); m.tube([[0.54, 0.86, 0.36, 0.05, 0.05], [0.57, 0.78, 0.12, 0.042, 0.042], [0.48, 0.96, -0.08, 0.034, 0.034]], CLOTH, 5, 6); }
  }
}

export const yoru = {
  L: 4.35, wr: 0.33, zf: -1.32, zr: 1.2, tw: 0.26, twR: 0.29, arch: 0.363, wheel: 'dish', camber: [-0.105, -0.06], poke: [0.03, 0.03], hue: ['#27315e', 0.5, 0.22, 0, 0], // hue: what the blue slot is here, the burnt tip of the pipe
 
  hw: [[-2.175, 0.6], [-1.32, 0.93], [0, 0.865], [1.2, 0.94], [2.175, 0.72]], body,
};

// ---------------------------------------------------------------- the wheel: six spokes at the bottom of a deep polished dish, a tyre pulled out narrow over a wide rim
export function dish({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER, STRIPE }) {
  const R = rr * 0.86, D = h > 0.135 ? 0.115 : 0.07, fine = q > 0.7; lathe([[h + 0.004, rr + 0.006], [h + 0.007, rr - 0.005], [h - 0.006, R + 0.01], [h - D + 0.012, R], [h - D - 0.01, R - 0.004]], METAL);
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * TAU, f = (t, v) => { const r = 0.03 + (R - 0.026) * t, u = (v - 0.5) * 2 * (0.05 - 0.018 * sin(PI * clamp(t, 0, 1) * 0.9) + 0.03 * max(0, t) ** 5), x = h - D + 0.026 - 0.022 * sin(PI * 0.5 * clamp(t, 0, 1)) - 0.011 * abs(2 * v - 1) ** 2.5; return [x, cos(a0) * r - sin(a0) * u, sin(a0) * r + cos(a0) * u]; };
    m.surf(f, lin(0, 1, fine ? 5 : 3), fine ? [0, 0.12, 0.5, 0.88, 1] : [0, 1], RIM); if (fine) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.04 * e, p[1], p[2]]; }, lin(0, 1, 4), [0, 1], RIM);
    if (q > 0.7) { const a = a0 + PI / 6; m.cyl(h - 0.012, cos(a) * (R + 0.012), sin(a) * (R + 0.012), 0.006, 0.006, 0.012, TRIM, 'x', 5); }
  }
  // on the slanted wall of the pulled tyre: two rows of pale marks, no word, only the rhythm of one. They show how far in the tread stands
  if (fine) for (const a0 of [0.9, 0.9 + PI]) [0.05, 0.05, 0.02, 0.06, 0.05, 0.05].reduce((a, w) => { m.surf((t, k) => { const r = rr + mix(0.019, 0.036, k), x = h - mix(0.0085, 0.0195, k) + 0.0012; return [x, cos(a + t * w * 1.25) * r, sin(a + t * w * 1.25) * r]; }, [0, 0.5, 1], [0, 1], RIM); return a + w * 1.25 + 0.035; }, a0);
  m.cyl(h - D + 0.03, 0, 0, 0.04, 0.052, 0.03, RIM, 'x', 14); if (fine) { m.cyl(h - D + 0.05, 0, 0, 0.026, 0.03, 0.012, TRIM, 'x', 14); m.cyl(h - D + 0.06, 0, 0, 0.013, 0.02, 0.012, STRIPE, 'x', 6); if (q > 0.7) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; m.cyl(h - D + 0.03, cos(a) * 0.062, sin(a) * 0.062, 0.008, 0.009, 0.02, METAL, 'x', 5); } }
}
dish.deep = 0.06; // the brakes stand this much further in
dish.tyre = (h, r, rr, q) => q < 0.7 ? [[-h, rr], [-h + 0.035, r - 0.012], [-h + 0.066, r], [h - 0.066, r], [h - 0.035, r - 0.012], [h, rr]] : [[-h, rr], [-h + 0.03, r - 0.018], [-h + 0.066, r], [h - 0.066, r], [h - 0.044, r - 0.006], [h - 0.026, r - 0.028], [h - 0.004, rr + 0.012], [h, rr]];

// ---------------------------------------------------------------- the boxy coupe YORU 90 used to be. It still stands parked in the streets (tokyo/kit/parked.js)
export const shoebox = {
  L: 4.35, wr: 0.33, zf: -1.32, zr: 1.2, tw: 0.26, arch: 0.385, sill: 0.16, tail0: 0.36, floor1: 0.17, nose0: 0.16,
  hw: [[-2.175, 0.74], [-2.12, 0.79], [-1.95, 0.82], [-1.72, 0.835], [-1.6, 0.915], [-1.32, 0.93], [-1.02, 0.915], [-0.88, 0.835], [0, 0.83], [0.72, 0.84], [0.86, 0.92], [1.2, 0.94], [1.52, 0.925], [1.66, 0.84], [2.05, 0.82], [2.13, 0.79], [2.175, 0.74]],
  ys: [[-2.175, 0.69], [-1.95, 0.735], [-1.32, 0.8], [-0.7, 0.83], [0.3, 0.86], [1.2, 0.9], [1.9, 0.905], [2.175, 0.88]],
  yc: [[-2.175, 0.71], [-1.95, 0.755], [-1.32, 0.825], [-0.7, 0.875], [0.3, 0.9], [1.2, 0.93], [1.9, 0.935], [2.175, 0.91]],
  prof: [[0, 0.03], [0.1, 0.0], [0.45, 0.008], [0.66, 0.0], [0.7, 0.016], [0.9, 0.022], [1, 0.05]], scallop: 0.0, bulge: 0.05, bulgeR: 0.03, peak: 0.12,
  roof: [[-0.72, 0.86], [-0.5, 0.965], [-0.05, 1.215], [0.12, 1.285], [0.4, 1.305], [0.8, 1.29], [0.98, 1.24], [1.35, 1.04], [1.55, 0.92]],
  cab: [[-0.72, 0.66], [-0.5, 0.71], [0, 0.735], [0.6, 0.73], [1.1, 0.7], [1.55, 0.62]], cz: [-0.72, 1.55], tumble: 0.17, square: 0.5,
  rail: 0.92, screen: [-0.7, 0.02], roofPanel: [0.08, 0.95], style: 'box',
};
