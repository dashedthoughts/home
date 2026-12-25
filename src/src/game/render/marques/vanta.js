// VANTA GT, the grand tourer: a long bonnet with the front wheels right at the end of it, a cabin that sits back over the rear half, and a roof that never stops until it is the tail.
// The body is one skin (cage.js) and every opening is sawn out of it. Its face is in vanta-front.js: one very large mouth full of level blades, and leaning lamps,
// its flank with the long vent in vanta-side.js, and its back with a hook of red at each corner in vanta-rear.js.
import { ss, mix, clamp } from './tools.js';
import { Skin, round, shrink, wall, push, sheet, lay } from './cage.js';
import { saw, fill } from './vanta-front.js';
import { vent } from './vanta-side.js';
import { HATCH, rearCuts, rearParts } from './vanta-rear.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2;
// THE SHAPE, station by station. z = where it stands at the flank, bow = how far its middle stands before that, seen from above.
// flank: seven points [x, y] from the sill to the crest of the wing (along the door the second is the sill's edge and the next two the crease where the door ends) · deck: foot of the glass, middle of the glass, rail, half way in [x, y] · then the height of the middle
const ROWS = [
  [-2.064, -0.29, [[0.735, 0.165], [0.785, 0.25], [0.796, 0.315], [0.8, 0.38], [0.795, 0.49], [0.775, 0.57], [0.735, 0.628]], [[0.63, 0.636], [0.5, 0.638], [0.36, 0.641], [0.19, 0.643]], 0.642],
  [-1.98, -0.275, [[0.83, 0.16], [0.86, 0.26], [0.869, 0.335], [0.87, 0.41], [0.868, 0.53], [0.848, 0.63], [0.795, 0.7]], [[0.67, 0.712], [0.52, 0.712], [0.37, 0.71], [0.2, 0.708]], 0.708],
  [-1.84, -0.22, [[0.9, 0.155], [0.928, 0.27], [0.939, 0.35], [0.941, 0.43], [0.939, 0.57], [0.919, 0.69], [0.85, 0.774]], [[0.72, 0.795], [0.55, 0.797], [0.39, 0.798], [0.21, 0.801]], 0.802],
  [-1.66, -0.15, [[0.925, 0.15], [0.952, 0.27], [0.963, 0.355], [0.966, 0.44], [0.971, 0.61], [0.954, 0.735], [0.875, 0.821]], [[0.73, 0.846], [0.56, 0.858], [0.4, 0.867], [0.21, 0.875]], 0.878],
  [-1.4375, -0.09, [[0.925, 0.15], [0.953, 0.27], [0.964, 0.36], [0.967, 0.45], [0.974, 0.64], [0.958, 0.765], [0.88, 0.846]], [[0.74, 0.876], [0.57, 0.895], [0.4, 0.91], [0.21, 0.92]], 0.923],
  [-1.2, -0.085, [[0.92, 0.15], [0.95, 0.27], [0.96, 0.36], [0.961, 0.45], [0.97, 0.65], [0.954, 0.78], [0.88, 0.862]], [[0.75, 0.889], [0.58, 0.911], [0.41, 0.928], [0.21, 0.94]], 0.943],
  [-0.95, -0.13, [[0.928, 0.15], [0.938, 0.215], [0.93, 0.23], [0.932, 0.275], [0.957, 0.66], [0.943, 0.795], [0.878, 0.875]], [[0.765, 0.9], [0.6, 0.92], [0.42, 0.937], [0.22, 0.947]], 0.95],
  [-0.735, -0.18, [[0.912, 0.15], [0.922, 0.215], [0.904, 0.288], [0.902, 0.333], [0.946, 0.67], [0.934, 0.805], [0.875, 0.885]], [[0.785, 0.912], [0.65, 0.926], [0.45, 0.942], [0.23, 0.95]], 0.953],
  [-0.63, -0.2, [[0.904, 0.15], [0.914, 0.215], [0.892, 0.295], [0.89, 0.34], [0.94, 0.67], [0.93, 0.808], [0.873, 0.892]], [[0.79, 0.922], [0.73, 0.943], [0.52, 0.953], [0.26, 0.961]], 0.965],
  [-0.45, -0.17, [[0.896, 0.15], [0.906, 0.215], [0.879, 0.302], [0.877, 0.347], [0.928, 0.67], [0.92, 0.81], [0.87, 0.898]], [[0.803, 0.938], [0.765, 0.985], [0.685, 1.035], [0.37, 1.062]], 1.07],
  [-0.2, -0.12, [[0.89, 0.15], [0.9, 0.215], [0.865, 0.315], [0.863, 0.36], [0.915, 0.67], [0.908, 0.812], [0.862, 0.9]], [[0.805, 0.945], [0.738, 1.045], [0.644, 1.143], [0.35, 1.182]], 1.193],
  [0.06, -0.08, [[0.887, 0.15], [0.897, 0.215], [0.857, 0.328], [0.855, 0.373], [0.907, 0.67], [0.901, 0.814], [0.858, 0.902]], [[0.805, 0.948], [0.731, 1.075], [0.619, 1.217], [0.335, 1.26]], 1.272],
  [0.4, -0.02, [[0.888, 0.15], [0.898, 0.215], [0.854, 0.35], [0.852, 0.395], [0.902, 0.67], [0.897, 0.816], [0.857, 0.904]], [[0.803, 0.95], [0.726, 1.09], [0.604, 1.241], [0.325, 1.283]], 1.295],
  [0.74, 0.01, [[0.897, 0.15], [0.907, 0.215], [0.866, 0.382], [0.864, 0.427], [0.905, 0.67], [0.9, 0.82], [0.862, 0.908]], [[0.79, 0.955], [0.701, 1.09], [0.574, 1.219], [0.31, 1.265]], 1.279],
  [0.94, 0.03, [[0.91, 0.152], [0.92, 0.215], [0.9, 0.39], [0.902, 0.435], [0.945, 0.67], [0.928, 0.823], [0.875, 0.914]], [[0.785, 0.965], [0.69, 1.08], [0.545, 1.194], [0.295, 1.246]], 1.262],
  [1.13, 0.045, [[0.909, 0.158], [0.941, 0.27], [0.961, 0.36], [0.968, 0.45], [0.985, 0.67], [0.957, 0.818], [0.88, 0.91]], [[0.775, 0.97], [0.665, 1.066], [0.52, 1.154], [0.28, 1.203]], 1.218],
  [1.3675, 0.065, [[0.914, 0.17], [0.949, 0.285], [0.972, 0.372], [0.982, 0.46], [0.999, 0.67], [0.969, 0.816], [0.888, 0.907]], [[0.765, 0.963], [0.64, 1.028], [0.49, 1.089], [0.262, 1.13]], 1.143],
  [1.61, 0.099, [[0.909, 0.19], [0.939, 0.305], [0.961, 0.387], [0.971, 0.47], [0.99, 0.66], [0.958, 0.809], [0.872, 0.898]], [[0.735, 0.949], [0.595, 0.993], [0.45, 1.033], [0.24, 1.064]], 1.075],
  [1.85, 0.151, [[0.864, 0.215], [0.892, 0.325], [0.905, 0.402], [0.911, 0.48], [0.924, 0.65], [0.892, 0.794], [0.81, 0.88]], [[0.675, 0.926], [0.54, 0.952], [0.405, 0.972], [0.215, 0.992]], 0.998],
  [2.028, 0.204, [[0.755, 0.235], [0.785, 0.34], [0.798, 0.412], [0.804, 0.485], [0.812, 0.635], [0.788, 0.782], [0.722, 0.868]], [[0.595, 0.904], [0.475, 0.922], [0.355, 0.936], [0.188, 0.946]], 0.95],
  [2.132, 0.229, [[0.655, 0.245], [0.69, 0.35], [0.704, 0.42], [0.71, 0.49], [0.718, 0.62], [0.7, 0.765], [0.652, 0.852]], [[0.535, 0.884], [0.425, 0.898], [0.315, 0.906], [0.166, 0.911]], 0.913],
];
const NOSE = [0.02, 0.035, 0.034, 0.03, 0.012, 0, 0], TAIL = [-0.15, -0.07, -0.043, -0.022, 0, -0.06, -0.045]; // the lean of the front and the back face, bottom to top
/** the cage: the flank, the deck, and the two faces that close it */
function cage() {
  const P = [], Q = [], N = ROWS.length, H = 7, put = (x, y, z) => P.push([x, y, z]) - 1, S = [], T = [], zAt = (i, x, w) => ROWS[i][0] + ROWS[i][1] * (1 - (x / w) ** 2);
  ROWS.forEach(([z, , side, deck, y0], i) => { const e = i === 0 ? NOSE : i === N - 1 ? TAIL : [0, 0, 0, 0, 0, 0, 0], w = side[H - 1][0]; S.push(side.map(([x, y], h) => put(x, y, z + e[h]))); T.push([S[i][H - 1], ...[...deck, [0, y0]].map(([x, y]) => put(x, y, zAt(i, x, w) + e[H - 1]))]); });
  const face = (i, e) => { const F = [], top = P[S[i][H - 1]]; for (let h = 0; h < H; h++) F.push(h === H - 1 ? T[i] : T[i].map((t, k) => { if (!k) return S[i][h]; const p = P[t], q = P[S[i][h]], x = p[0] * (q[0] / top[0]); return put(x, q[1] + (p[1] - top[1]) * (h === 5 ? 0.75 : h === 4 ? 0.35 : 0), ROWS[i][0] + ROWS[i][1] * (1 - (x / q[0]) ** 2) + e[h]); })); return F; };
  const A = face(0, NOSE), B = face(N - 1, TAIL);
  for (let i = 0; i < N - 1; i++) { for (let h = 0; h < H - 1; h++) Q.push([S[i][h], S[i][h + 1], S[i + 1][h + 1], S[i + 1][h]]); for (let k = 0; k < 5; k++) Q.push([T[i][k], T[i][k + 1], T[i + 1][k + 1], T[i + 1][k]]); }
  for (let h = 0; h < H - 1; h++) for (let k = 0; k < 5; k++) { Q.push([A[h][k + 1], A[h + 1][k + 1], A[h + 1][k], A[h][k]]); Q.push([B[h][k], B[h + 1][k], B[h + 1][k + 1], B[h][k + 1]]); }
  return [P, Q];
}

const ZY = [2, 1], XY = [0, 1], XZ = [0, 2], SIDE = (x) => x > 0.45, FRONT = (x, y, z) => z < -1.6;
const circle = (z, y, r, n) => Array.from({ length: n }, (_, i) => [z + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);
// outlines. Side: z, y. Front and back: x, y. From above: x, z. The last number is how round the corner is
const GLASS = [[-0.555, 0.95, 0.02], [0.63, 0.954, 0.12], [1.1, 1.046, 0.08], [1.195, 1.08, 0.008], [1.06, 1.13, 0.12], [0.76, 1.195, 0.3], [0.38, 1.226, 0.3], [0.04, 1.188, 0.25], [-0.28, 1.075, 0.1]];
const COWL = [[-0.2, -0.905], [0.2, -0.89], [0.45, -0.835], [0.66, -0.74, 0.05], [0.735, -0.655, 0.04], [0.62, -0.3], [-0.2, -0.3]];
const SCREEN = [[-0.2, -0.8], [0.2, -0.785], [0.44, -0.728], [0.655, -0.625, 0.05], [0.668, -0.565, 0.03], [0.565, -0.075, 0.05], [0.3, -0.085], [-0.2, -0.09]];

function* own(c) {
  const { m, g, hi, mid, lin, S, lamps, driver, police, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL, LENS, RED, BLUE } = c, sk = yield* Skin.make(...cage(), hi ? 3 : mid ? 2 : 1, hi ? 0.9905 : mid ? 0.95 : 0.88), half = [], pane = [];
  const at = (w, sg, a, b, near) => sk.at(w, sg, a, b, near), sideX = (z, y) => at(0, 1, y, z)?.[0] ?? 0.88, topY = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.9, noseZ = (x, y) => at(2, -1, abs(x), y)?.[2] ?? -2.1, tailZ = (x, y) => at(2, 1, abs(x), y)?.[2] ?? 2.1;
  const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); };
  const bend = (pts, k = 6) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
  /** a ribbon that lies on the skin along a path: a shut line, a seal, a line of light. w = the axis it is pushed onto, sg = from which side, wd = half its width (or a function along it), up = how far it stands off */
  const line = (pts, w, sg, wd = 0.003, slot = RUBBER, up = w === 1 ? 0.0042 : 0.0022) => { const L = pts.length, W = typeof wd === 'function' ? wd : () => wd, Q = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), P = pts.map((p, i) => [-1, 1].map((s) => { const d = W(i / (L - 1)), o = at(w, sg, p[0] + Q[i][0] * d * s, p[1] + Q[i][1] * d * s); return o && [o[0] + o[3] * up, o[1] + o[4] * up, o[2] + o[5] * up, o[3], o[4], o[5]]; })), T = []; for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) T.push([a, b, e, slot], [a, e, d, slot]); } half.push(...T); };
  /** a closed outline as a path with a point every few centimetres */
  const ringOf = (o, step) => { const E = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / step); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); return E; }, flip = (p) => p.map(([z, y]) => [y, z]);
  const seal = (o, sg, wd = 0.004, slot = RUBBER) => line(ringOf(shrink(o, -wd), 0.03), 2, sg, wd, slot);
  /** a turned part: rings [radius, how far out] about a point, looking along d */
  const turn = (M, p, d, prof, slot, seg = 24) => { const l = hypot(...d), z = d.map((v) => v / l), a = abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]], lx = hypot(...x); for (let i = 0; i < 3; i++) x[i] /= lx; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = prof.length;
    return M.surf((i, t) => { const k = clamp(Math.floor(i), 0, N - 2), f = i - k, r = mix(prof[k][0], prof[k + 1][0], f), h = mix(prof[k][1], prof[k + 1][1], f); return [0, 1, 2].map((j) => p[j] + z[j] * h + (x[j] * cos(t) + y[j] * sin(t)) * r); }, prof.map((_, i) => i + (i === N - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, TAU, hi ? Math.round(seg * 0.62) + 1 : max(7, Math.round(seg * 0.36))), slot); };
  const rod = (pts, r, slot, seg = 6, M = m) => M.tube(pts.map((p) => [...p, r, r]), slot, mid ? max(2, (pts.length - 1) * (hi ? 3 : 2)) : 2, hi ? min(9, seg + 1) : 5);
  const WH = [[S.zf, S.wr, S.arch], [S.zr, S.wrR, S.archR]], n = hi ? 5 : mid ? 2 : 1;

  // ---- paint first: all of it is sawn into the skin, so an edge of colour is as sharp as an edge of metal
  sk.cut(round(COWL, n), XZ, (x, y, z) => y > 0.88 && z < -0.3, TRIM); // black from the back edge of the bonnet on: the wipers sleep there
  if (mid) {
    if (police) { sk.cut([[-0.72, 0.24], [0.9, 0.24], [0.94, 0.9], [-0.72, 0.9]], ZY, SIDE, STRIPE); }
  }
  sk.cut([[-1.1, 0.1], [1.1, 0.1], [1.1, 0.172], [-1.1, 0.168]], ZY, SIDE, TRIM); // the sill is paint, only its foot is black
  yield;
  // ---- glass, set in black, a finger's width under the paint
  const window_ = (pts, ax, may, d = 0.014) => { const o = round(pts, hi ? 5 : 2); if (hi) { const F = ringOf(shrink(o, -0.006), 0.05).filter((p) => ax === ZY || p[0] > -0.03); line(ax === ZY ? flip(F) : F, ax === ZY ? 0 : 1, 1, 0.0075, RUBBER); if (ax === ZY) line(flip(ringOf(shrink(o, -0.0155), 0.05)), 0, 1, 0.0028, RUBBER, 0.003); } const { out, rim } = sk.cut(o, ax, may), sink = (k) => (p) => [p[0] - p[3] * k, p[1] - p[4] * k, p[2] - p[5] * k]; pane.push(...move(out, sink(0.005), LENS)); if (hi) half.push(...wall(rim, sink(d), TRIM)); };
  window_(GLASS, ZY, (x, y) => x > 0.42 && y > 0.9); window_(SCREEN, XZ, (x, y, z) => y > 0.9 && z < 0.1); window_(HATCH, XZ, (x, y, z) => y > 0.9 && z > 0.9); yield;
  if (mid) line(flip(lin(0, 1, 7).map((t) => [mix(0.625, 0.745, t), mix(0.95, 1.205, t)])), 0, 1, 0.017, RUBBER, 0.004); // the post behind the door
  // ---- the wheels' openings: a clean edge with a lip rolled in behind it, then the well
  vent(c, sk, half, sideX); // the long vent runs into the front wheel's opening: vanta-side.js
  for (const [z, y, r] of WH) {
    const { rim } = sk.cut(circle(z, y, r, hi ? 44 : mid ? 24 : 14), ZY, (x, h) => x > 0.45 && h < 0.86), a0 = Math.asin((y - 0.155) / r), A = lin(-a0, PI + a0, hi ? 35 : mid ? 17 : 11), pt = (a, x) => [x, y + sin(a) * r, z + cos(a) * r];
    if (hi) half.push(...wall(rim, (p) => [p[0] - 0.022, p[1], p[2]], PAINT));
    half.push(...sheet(A.map((a) => { const p = pt(a, 0); return [[sideX(p[2], max(p[1], z > 0 ? 0.2 : 0.17)) - (hi ? 0.02 : 0.004), p[1], p[2]], [0.47, p[1], p[2]]]; }), RUBBER, [0, -1, 0]));
    m.mirrorX(() => m.surf((q, t) => [0.47, y + sin(t) * r * q * 1.03, z + cos(t) * r * q * 1.03], [0, 1], lin(-0.7, PI + 0.7, hi ? 19 : 11), RUBBER));
  } yield;

  saw({ c, sk, half, pane, n, seal, move }); // ---- the front: vanta-front.js
  rearCuts({ c, sk, half, n }); // ---- the back: vanta-rear.js
  yield;
  lay(m, sk.t); lay(m, half.splice(0)); lay(g, pane); yield;
  // ---- what is behind the openings
  const glow = (pts, w, sg, wd, slot, up) => line(bend(pts, hi ? 5 : 2), w, sg, wd, slot, up);
  fill({ c, half, at, line, bend, turn, noseZ, glow });
  // the splitter: a thin black plate that follows the bow, out to the front wheel
  { const E = bend([[0, -2.3625], [0.2, -2.343], [0.4, -2.279], [0.58, -2.178], [0.71, -2.08], [0.81, -1.985], [0.88, -1.885], [0.912, -1.815]], hi ? 3 : 1), R = [[0.24, 0.16], [0.004, 0.16], [0, 0.147], [0.004, 0.133], [0.24, 0.133]], L = E.length - 1, f = (i, k) => { const s = i < 0 ? -1 : 1, a = min(L, abs(i)), j = min(L - 1, Math.floor(a)), q = a - j, x = mix(E[j][0], E[j + 1][0], q), z = mix(E[j][1], E[j + 1][1], q), kk = min(R.length - 2, max(0, Math.floor(k))), e = clamp(k - kk, 0, 1), d = mix(R[kk][0], R[kk + 1][0], e), y = mix(R[kk][1], R[kk + 1][1], e); return [s * x * (1 - d * 0.5), y, z + d]; };
    m.surf(f, lin(-L, L, L * 2 + 1), lin(R.length - 1, 0, hi ? 9 : 5), TRIM); }
  rearParts({ c, at, line, bend, turn, topY, tailZ });
  // ---- shut lines and the handle that lies flush
  if (mid) {
    const g0 = hi ? 0.0032 : 0.005, sl = (o, k = hi ? 6 : 2) => line(flip(bend(o, k)), 0, 1, g0, RUBBER);
    sl([[-0.665, 0.928], [-0.712, 0.82], [-0.735, 0.6], [-0.732, 0.42], [-0.712, 0.33], [-0.65, 0.298], [-0.2, 0.32], [0.2, 0.348], [0.38, 0.375], [0.475, 0.44], [0.565, 0.6], [0.638, 0.8], [0.676, 0.935]]);
    if (hi) { const h = round([[0.375, 0.797, 0.013], [0.555, 0.797, 0.013], [0.555, 0.824, 0.013], [0.375, 0.824, 0.013]], 4), F = ringOf(h, 0.02); line(flip(F), 0, 1, 0.0022, RUBBER); line([[0.8105, 0.395], [0.8105, 0.535]], 0, 1, 0.0016, METAL, 0.003); }
  }
  // ---- mirrors on thin arms
  m.mirrorX(() => { const x = 0.972, y = 0.988, z = -0.285; m.surf((a, b) => { const u = sin(b), front = cos(b), k = cos(a), s = sin(a); return [x + k * u * 0.094, y + s * u * (0.062 - 0.014 * k) + 0.006 * k, z + (front > 0 ? -front * 0.1 : -front * 0.012) + k * u * 0.018]; }, lin(TAU, 0, hi ? 23 : mid ? 13 : 7), lin(0.02, PI - 0.02, hi ? 13 : 6), PAINT); if (mid) { m.surf((a, r) => [x + cos(a) * r * 0.08, y + sin(a) * r * (0.051 - 0.012 * cos(a)) + 0.006 * cos(a) * r, z + 0.0145 + cos(a) * r * 0.018], lin(TAU, 0, hi ? 23 : 9), [1, 0.01], LENS); m.tube([[0.8, 0.93, -0.36, 0.011, 0.045], [0.875, 0.937, -0.345, 0.009, 0.036], [0.95, 0.944, -0.32, 0.011, 0.034]], TRIM, hi ? 6 : 2, hi ? 10 : 5); } });
  lay(m, half.splice(0)); yield;
  // ---- wipers, asleep in the black
  if (hi) for (const [a, b] of [[[0.6, -0.72], [0.02, -0.832]], [[-0.1, -0.86], [-0.6, -0.735]]]) { const P = lin(0, 1, 6).map((t) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t) - 0.012 * sin(PI * t); return [x, topY(x, z) + 0.011, z]; }); rod(P, 0.0055, RUBBER, 6); }
  // ---- through the glass: a dark tub, the dash, two seats, a wheel and somebody at it
  { const fl = 0.56; m.surf((x, z) => [x * 0.8, fl, z], [-1, 1], [-0.7, 1.9], TRIM); m.surf((x, t) => [x * 0.78, mix(0.93, fl, t), -0.72 + 0.42 * (t > 0.01 ? 1 : 0) + 0.06 * abs(x)], lin(-1, 1, hi ? 9 : 3), [0, 0.02, 1], RUBBER); m.surf((x, t) => [x * 0.74, mix(0.945, 0.9, t), mix(1.0, 1.92, t)], [-1, 1], [0, 1], TRIM); m.surf((x, t) => [x * 0.74, mix(fl, 0.945, t), 1.0], [1, -1], [0, 1], TRIM); m.mirrorX(() => m.surf((z, t) => [0.8, mix(fl, 0.93, t), z], [-0.6, 1.0], [1, 0], TRIM)); }
  if (mid) {
    m.mirrorX(() => { m.tube([[0.36, 0.6, 0.42, 0.21, 0.06], [0.36, 0.8, 0.5, 0.225, 0.062], [0.36, 0.95, 0.56, 0.17, 0.052], [0.36, 1.03, 0.585, 0.115, 0.045], [0.36, 1.1, 0.6, 0.095, 0.03]], CLOTH, hi ? 12 : 5, hi ? 14 : 7); });
    m.geo(new c.THREE.TorusGeometry(0.172, 0.014, hi ? 8 : 5, hi ? 28 : 14).rotateX(-0.42).translate(0.36, 0.75, -0.142), RUBBER); m.tube([[0.36, 0.75, -0.14, 0.045, 0.045], [0.36, 0.7, -0.27, 0.05, 0.05]], RUBBER, 3, 7);
    if (driver) { m.tube([[0.36, 0.6, 0.36, 0.19, 0.11], [0.36, 0.8, 0.41, 0.215, 0.115], [0.36, 0.9, 0.43, 0.15, 0.09], [0.36, 0.95, 0.43, 0.07, 0.07]], CLOTH, hi ? 10 : 6, hi ? 12 : 8); m.ball(0.36, 1.065, 0.41, 0.12, 0.13, 0.145, PAINT, hi ? 20 : 12, hi ? 14 : 8); m.ball(0.36, 1.07, 0.375, 0.11, 0.066, 0.127, LENS, hi ? 16 : 10, 8); for (const [a, b, e] of [[0.17, 0.155, 0.235], [0.55, 0.57, 0.485]]) m.tube([[a, 0.86, 0.4, 0.052, 0.052], [b, 0.72, 0.13, 0.043, 0.043], [e, 0.845, -0.13, 0.034, 0.034]], CLOTH, hi ? 8 : 4, hi ? 9 : 6); }
  }
  // ---- the patrol's light bar
  if (police) { const y = 1.332; m.box(0, y, 0.45, 1.1, 0.03, 0.3, TRIM); m.box(-0.31, y + 0.06, 0.45, 0.44, 0.1, 0.24, RED); m.box(0.31, y + 0.06, 0.45, 0.44, 0.1, 0.24, BLUE); m.box(0, y + 0.05, 0.45, 0.16, 0.08, 0.2, TRIM); }

  // ---- under it all
  { const w = [[-2.2, 0.45], [-2.0, 0.72], [-1.83, 0.86], [-1.82, 0.47], [-1.05, 0.47], [-1.04, 0.87], [0.96, 0.87], [0.97, 0.47], [1.77, 0.47], [1.775, 0.74], [1.9, 0.6], [2.12, 0.42]]; m.surf((i, x) => { const k = clamp(Math.floor(i), 0, w.length - 2), f = clamp(i - k, 0, 1), z = mix(w[k][0], w[k + 1][0], f); return [x * mix(w[k][1], w[k + 1][1], f), 0.155 + 0.13 * ss(1.76, 2.12, z), z]; }, w.map((_, i) => i), [-1, 1], RUBBER); }
  lamps.head.push([0.66, 0.65, noseZ(0.66, 0.65)]);
  c.shut.body = m.i.length; c.shut.glass = g.i.length;
}

export const vanta = {
  L: 4.725, wr: 0.363, wrR: 0.369, zf: -1.4375, zr: 1.3675, tw: 0.275, twR: 0.315, arch: 0.389, archR: 0.396, sill: 0.15, nose0: 0.165, tail0: 0.25, wheel: 'split', poke: [0.0175, 0.0165],
  hw: [[-2.3625, 0.55], [-2.2, 0.72], [-2.06, 0.8], [-1.84, 0.937], [-1.66, 0.967], [-1.4375, 0.97], [-0.95, 0.957], [-0.45, 0.928], [0.06, 0.907], [0.74, 0.905], [0.94, 0.94], [1.13, 0.98], [1.3675, 0.99], [1.61, 0.985], [1.85, 0.924], [2.028, 0.812], [2.132, 0.718], [2.3625, 0.5]],
  ys: [[-2.3625, 0.6], [-2.06, 0.628], [-1.84, 0.774], [-1.66, 0.821], [-1.4375, 0.846], [-0.95, 0.875], [0.4, 0.904], [1.13, 0.916], [1.6, 0.904], [2.0, 0.868], [2.3625, 0.84]],
  yc: [[-2.3625, 0.64], [-2.255, 0.708], [-2.06, 0.802], [-1.81, 0.878], [-1.53, 0.923], [-0.9, 0.953], [0.74, 0.97], [1.6, 0.96], [2.3625, 0.9]],
  prof: [[0, 0.05], [0.2, 0.03], [0.45, 0.02], [0.68, 0], [0.88, 0.02], [1, 0.09]],
  roof: [[-0.83, 0.965], [-0.62, 1.07], [-0.32, 1.193], [-0.02, 1.272], [0.38, 1.295], [0.75, 1.279], [0.97, 1.262], [1.175, 1.218], [1.43, 1.143], [1.709, 1.075], [2.0, 0.998]],
  cab: [[-0.83, 0.5], [-0.45, 0.76], [0.4, 0.74], [1.13, 0.6], [1.975, 0.35]], cz: [-0.83, 1.975], screen: [-0.86, -0.08], roofPanel: [0.0, 1.12], rail: 0.9,
  seat: { eye: [0.36, 1.085, 0.355], tip: 0.115, base: [0.945, -0.86], head: [1.245, -0.06], wb: 0.76, wt: 0.6, wheel: [0.36, 0.724, -0.142], tilt: 0.42, rim: 0.174, dy: 0.11, style: 'gt', cut: -0.86, roof: 1, sq: 0.42, hood: 1.03 },
  own,
};
