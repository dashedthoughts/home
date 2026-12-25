// YORU 90, the rounded nineties coupe as it left the factory: a long low nose, a short glasshouse that runs out into the tail, full hips, a hoop of a wing. The body is one skin
// (cage.js) and every opening is sawn out of it. Its face is in yoru-front.js, its sides and wheels in yoru-side.js, its back and wing in yoru-rear.js.
import { ss, mix, clamp } from './tools.js';
import { Skin, round, shrink, wall, lay } from './cage.js';
import { front } from './yoru-front.js';
import { side, arch, form, DOOR } from './yoru-side.js';
import { rear } from './yoru-rear.js';
export { dish } from './yoru-side.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2;
//  z      bottom  half width  shoulder | foot of the glass x y | middle of it x y | rail x y | towards the middle y | middle y | waist: how far the door is drawn in | how high the flank turns over
const ROWS = [
  [-2.093, 0.19, 0.672, 0.58, 0.53, 0.584, 0.42, 0.579, 0.3, 0.575, 0.573, 0.573, 0, 0.85],
  [-1.83, 0.17, 0.826, 0.68, 0.665, 0.705, 0.525, 0.704, 0.365, 0.7, 0.698, 0.698, 0, 0.82],
  [-1.59, 0.165, 0.882, 0.77, 0.725, 0.792, 0.63, 0.79, 0.435, 0.806, 0.813, 0.816, 0, 0.8],
  [-1.335, 0.165, 0.9, 0.832, 0.76, 0.852, 0.69, 0.846, 0.475, 0.864, 0.871, 0.874, 0, 0.8],
  [-1.0, 0.165, 0.902, 0.84, 0.768, 0.867, 0.705, 0.865, 0.488, 0.886, 0.893, 0.897, 0, 0.8],
  [-0.7, 0.165, 0.894, 0.842, 0.772, 0.881, 0.705, 0.89, 0.5, 0.914, 0.923, 0.927, 0.004, 0.8],
  [-0.52, 0.165, 0.888, 0.843, 0.773, 0.893, 0.69, 0.938, 0.505, 0.992, 1.013, 1.021, 0.007, 0.8],
  [-0.34, 0.165, 0.884, 0.845, 0.772, 0.901, 0.682, 1.012, 0.515, 1.076, 1.102, 1.11, 0.01, 0.8],
  [0.03, 0.165, 0.877, 0.848, 0.77, 0.908, 0.662, 1.092, 0.518, 1.203, 1.232, 1.238, 0.014, 0.8],
  [0.4, 0.165, 0.876, 0.852, 0.768, 0.912, 0.648, 1.108, 0.51, 1.234, 1.264, 1.271, 0.013, 0.8],
  [0.8, 0.165, 0.892, 0.86, 0.762, 0.918, 0.642, 1.082, 0.498, 1.194, 1.222, 1.23, 0.004, 0.8],
  [1.215, 0.17, 0.907, 0.868, 0.752, 0.92, 0.638, 1.01, 0.487, 1.09, 1.123, 1.136, 0, 0.8],
  [1.54, 0.2, 0.895, 0.878, 0.732, 0.925, 0.608, 0.975, 0.46, 1.024, 1.049, 1.058, 0, 0.82],
  [1.76, 0.245, 0.822, 0.903, 0.69, 0.932, 0.565, 0.96, 0.42, 0.99, 1.004, 1.01, 0, 0.85],
  [1.9, 0.275, 0.762, 0.895, 0.64, 0.922, 0.52, 0.95, 0.38, 0.973, 0.984, 0.988, 0, 0.88],
  [2.089, 0.3, 0.66, 0.878, 0.525, 0.924, 0.42, 0.955, 0.31, 0.978, 0.996, 1.003, 0, 0.92],
];
const BOW = [-0.177, -0.19, -0.085, -0.02, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.03, 0.085, 0.108]; // how far the middle stands before the corners, seen from above
// the lean of the front and the back face, bottom to top: the nose rolls back into the bonnet; the bumper stands out like a shelf under the lamps, over it the face leans forward up to the lip of the lid
const NOSE = [0.05, 0.004, -0.022, -0.022, -0.014, 0.004, 0.045], TAIL = [-0.07, 0.016, 0.018, 0.016, -0.082, -0.116, -0.182], LEAN = { 13: [0, 0, 0, 0, -0.012, -0.02, -0.035], 14: [0, 0, 0, 0, -0.045, -0.065, -0.1] };
const SHELF = [0.728, 0.815]; // where on the flank that shelf begins and ends at the very back; further forward it fades
/** the cage: the flank (seven heights), the deck (six across) and the two faces that close it */
function cage() {
  const P = [], Q = [], N = ROWS.length, H = 7, put = (x, y, z) => P.push([x, y, z]) - 1, S = [], T = [], bow = (i, u) => ROWS[i][0] + BOW[i] * (1 - (i < 4 ? u ** 3.2 : 0.62 * u * u + 0.38 * u ** 12)); // full at the corners, not a point: they turn on a hand's radius
  ROWS.forEach(([z, b, w, s, x1, y1, x2, y2, x3, y3, y4, y5, waist, turn], i) => {
    const e = i === 0 ? NOSE : i === N - 1 ? TAIL : LEAN[i] || [0, 0, 0, 0, 0, 0, 0], end = i === 0 || i === N - 1, k = clamp((z - 1.66) / 0.39, 0, 1), lo = mix(0.6, SHELF[0], k), hi = mix(0.7, SHELF[1], k), up = mix(0, 0.022, k), sh = end ? 0.02 : mix(mix(0.04, 0.072, ss(0.3, 1.2, z)), 0.045, ss(1.5, 1.9, z)); // sh: the hips roll over further than the front wings
    const q = ss(-1.95, -1.6, z) * (1 - ss(1.6, 1.95, z)), hip = ss(0.5, 1.15, z), over = mix(mix(0.095, 0.052, ss(-1.0, -0.4, z)), 0.1, hip); // q: how round the flank is: widest at mid height, tucked in below, rolled over above
    S.push([[w - 0.06 - 0.03 * q - waist * 0.5, b], [w - 0.02 - 0.024 * q - waist, b + 0.1], [w - 0.004 - 0.009 * q - waist, mix(b, s, 0.44)], [w - waist * 0.3, mix(b, s, lo)], [w - up - 0.005 * q, mix(b, s, hi)], [w - 0.004 - 0.016 * q - up * 1.1, mix(b, s, turn)], [w - mix(sh, over, q) - up, s]].map(([x, y], h) => put(x, y, z + e[h])));
    T.push([S[i][H - 1], ...[[x1, y1], [x2, y2], [x3, y3], [x3 * 0.52, y4], [0, y5]].map(([x, y]) => put(x, y, bow(i, x / w) + e[H - 1]))]);
  });
  const face = (i, e) => { const F = []; for (let h = 0; h < H; h++) F.push(h === H - 1 ? T[i] : T[i].map((t, k) => { if (!k) return S[i][h]; const p = P[T[i][k]], q = P[S[i][h]], x = p[0] * (q[0] / P[S[i][H - 1]][0]), w = q[0]; return put(x, q[1] + (h === H - 2 && i ? (p[1] - P[S[i][H - 1]][1]) * 0.7 : 0), bow(i, x / w) + e[h]); })); return F; };
  const A = face(0, NOSE), B = face(N - 1, TAIL);
  for (let i = 0; i < N - 1; i++) { for (let h = 0; h < H - 1; h++) Q.push([S[i][h], S[i][h + 1], S[i + 1][h + 1], S[i + 1][h]]); for (let k = 0; k < 5; k++) Q.push([T[i][k], T[i][k + 1], T[i + 1][k + 1], T[i + 1][k]]); }
  for (let h = 0; h < H - 1; h++) for (let k = 0; k < 5; k++) { Q.push([A[h][k + 1], A[h + 1][k + 1], A[h + 1][k], A[h][k]]); Q.push([B[h][k], B[h + 1][k], B[h + 1][k + 1], B[h][k + 1]]); }
  return [P, Q];
}

const ZY = [2, 1], XY = [0, 1], XZ = [0, 2];
// outlines. Side: z, y. Front and back: x, y. From above: x, z. The last number is how round the corner is
const DOORGLASS = [[-0.49, 0.889, 0.02], [0.4, 0.902], [0.855, 0.924, 0.05], [0.938, 0.968, 0.045], [0.932, 1.016, 0.04], [0.765, 1.106, 0.1], [0.578, 1.158, 0.16], [0.3, 1.2, 0.2], [0.09, 1.187, 0.1], [-0.01, 1.157, 0.06], [-0.289, 1.007]];
const SCREEN = [[-0.2, -0.735], [0.33, -0.7, 0.1], [0.7, -0.54, 0.05], [0.68, -0.46, 0.03], [0.535, -0.075, 0.06], [0.3, -0.06, 0.1], [-0.2, -0.055]];
const HATCH = [[-0.2, 0.886], [0.46, 0.886, 0.08], [0.53, 0.96, 0.1], [0.59, 1.42, 0.2], [0.5, 1.6, 0.12], [0.3, 1.715, 0.15], [-0.2, 1.745]]; // one long pane, from behind the roof to the lid between the feet of the wing

function* body(c) {
  const { m, g, hi, mid, lin, wheels, driver, PAINT, STRIPE, TRIM, RUBBER, METAL, CLOTH, LENS, RIM } = c, sk = yield* Skin.make(...cage(), hi ? 3 : mid ? 2 : 1, hi ? 0.9905 : mid ? 0.93 : 0.85), half = [], pane = [];
  if (mid) form(sk, hi); // what is pressed into the flank
  yield;
  const at = (w, sg, a, b, near) => sk.at(w, sg, a, b, near), sideX = (z, y) => at(0, 1, y, z)?.[0] ?? 0.86, topY = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.9, noseZ = (x, y) => at(2, -1, abs(x), y)?.[2] ?? -2, tailZ = (x, y) => at(2, 1, abs(x), y)?.[2] ?? 2;
  const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); };
  /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto, sg = from which side */
  const line = (pts, w, sg, wd = 0.003, slot = RUBBER) => { const L = pts.length, up = w === 1 ? 0.0042 : 0.0022, Q = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), P = pts.map((p, i) => [-1, 1].map((s) => { const o = at(w, sg, p[0] + Q[i][0] * wd * s, p[1] + Q[i][1] * wd * s); return o && [o[0] + o[3] * up, o[1] + o[4] * up, o[2] + o[5] * up, o[3], o[4], o[5]]; })), T = []; for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) T.push([a, b, e, slot], [a, e, d, slot]); } half.push(...T); };
  const bend = (pts, k = 6) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
  /** a turned part: rings [radius, how far out] about a point, looking along d */
  const turn = (M, p, d, prof, slot, seg = 24) => { const l = hypot(...d), z = d.map((v) => v / l), a = abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]], lx = hypot(...x); for (let i = 0; i < 3; i++) x[i] /= lx; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = prof.length;
    return M.surf((i, t) => { const k = clamp(Math.floor(i), 0, N - 2), f = i - k, r = mix(prof[k][0], prof[k + 1][0], f), h = mix(prof[k][1], prof[k + 1][1], f); return [0, 1, 2].map((j) => p[j] + z[j] * h + (x[j] * cos(t) + y[j] * sin(t)) * r); }, prof.map((_, i) => i + (i === N - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, TAU, hi ? Math.round(seg * 0.62) + 1 : max(7, Math.round(seg * 0.36))), slot); };
  const rod = (pts, r, slot, seg = 6, M = m) => M.tube(pts.map((p) => [...p, r, r]), slot, mid ? max(2, (pts.length - 1) * (hi ? 3 : 2)) : 2, hi ? min(8, seg + 1) : 5);

  // panel gaps
  if (hi) {
    for (const p of DOOR) line(bend(p), 0, 1); // the door
    line(bend([[0.752, -0.66], [0.765, -0.85], [0.758, -1.2], [0.727, -1.55], [0.678, -1.757], [0.654, -1.846], [0.624, -1.945]]), 1, 1, 0.0025); // the bonnet
    line(bend([[0, 0.767], [0.3, 0.767], [0.46, 0.777], [0.53, 0.83], [0.59, 0.97], [0.635, 1.2], [0.647, 1.45], [0.63, 1.7]]), 1, 1); // the hatch
  }
  yield;
  /** a thin black seal round an opening in the front (sg -1) or the back (+1) */
  const seal = (o, sg, wd = 0.0045) => { const E = []; shrink(o, -wd).forEach((p, i, a) => { const b = a[(i + 1) % a.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.03); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); line(E, 2, sg, wd, RUBBER); };
  // ---- glass, set in black, a finger's width under the paint
  const window_ = (pts, ax, may, d = 0.016) => { const o = round(pts, hi ? 4 : 2); if (hi) { const e = shrink(o, -0.006), E = []; e.forEach((p, i) => { const b = e[(i + 1) % e.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.05); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); const F = E.filter((p) => ax === ZY || p[0] > -0.03); line(ax === ZY ? F.map(([z, y]) => [y, z]) : F, ax === ZY ? 0 : 1, 1, 0.0085, RUBBER); } const { out, rim } = sk.cut(o, ax, may), sink = (k) => (p) => [p[0] - p[3] * k, p[1] - p[4] * k, p[2] - p[5] * k]; pane.push(...move(out, sink(0.006), LENS)); if (hi) half.push(...wall(rim, sink(d), TRIM)); };
  window_(DOORGLASS, ZY, (x, y) => x > 0.42 && y > 0.86); window_(SCREEN, XZ, (x, y, z) => y > 0.9 && z < 0.1); window_(HATCH, XZ, (x, y, z) => y > 0.9 && z > 0.5); if (hi) line([...shrink(round(HATCH, 5), 0.019)].filter((p) => p[0] > -0.03), 1, 1, 0.017, TRIM); yield; // black edge of the hatch's glass
  // ---- the wheels' openings
  for (const i of [0, 1]) arch({ sk, half, ...c }, i, i ? 0.5 : 0.45); yield;
  rear(c, { sk, half, pane, at, line, seal, turn, move, tailZ }); // ---- the back: lamps, bumper, pipe, wing
  front(c, { sk, half, pane, at, line, seal, turn, noseZ, move }); // ---- the front: mouth, scoops, lamps, lip
  side({ sk, half, at, ...c }); // ---- the hollow behind the door, the black under the sill
  yield;
  lay(m, sk.t); lay(m, half.splice(0)); lay(g, pane); yield;

  // ---- under it all
  { const y = 0.172, w = [[-2.06, 0.4], [-1.72, 0.74], [-1.7, 0.45], [-0.94, 0.45], [-0.93, 0.8], [0.8, 0.8], [0.81, 0.5], [1.59, 0.5], [1.6, 0.7], [1.75, 0.68]]; m.surf((i, x) => { const k = clamp(Math.floor(i), 0, w.length - 2), f = clamp(i - k, 0, 1); return [x * mix(w[k][1], w[k + 1][1], f), y, mix(w[k][0], w[k + 1][0], f)]; }, w.map((_, i) => i), [-1, 1], RUBBER); }
  m.box(0, 0.38, -1.84, 1.3, 0.44, 0.02, RUBBER); m.box(0, 0.42, 1.72, 1.36, 0.3, 0.02, RUBBER);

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
  opts: { rim: '#c4c7cc' }, // bright silver wheels
  L: 4.514, wr: 0.322, zf: -1.335, zr: 1.215, tw: 0.235, twR: 0.255, arch: 0.36, wheel: 'dish', camber: [-0.012, -0.018], poke: [0, 0.007], amber: true,
  hw: [[-2.25, 0.6], [-1.335, 0.9], [0, 0.872], [1.215, 0.905], [2.25, 0.6]], body,
};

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
