// COLOSSE: the side. The bright arc, the panel behind the door that turns inwards and leaves a tall dark gap in front of the arc, the window, the mirror, the seams.
import { ss, mix, clamp } from './tools.js';
import { wall, push } from './cage.js';
const { PI, cos, sin, hypot, abs, max, min } = Math, ZY = [2, 1];
/** the outer edge of the arc, [x, y, z], from the front arch low along the door, up behind it, over the window and down the pillar. Measured */
export const ARC = [[0.983, 0.253, -0.963], [0.98, 0.253, -0.87], [0.953, 0.261, -0.567], [0.948, 0.267, -0.325], [0.952, 0.283, -0.13], [0.953, 0.303, 0.007], [0.967, 0.324, 0.129], [0.965, 0.357, 0.251], [0.969, 0.406, 0.373], [0.975, 0.471, 0.495], [0.969, 0.553, 0.617], [0.954, 0.609, 0.679], [0.936, 0.687, 0.742], [0.913, 0.772, 0.777], [0.894, 0.833, 0.785], [0.877, 0.894, 0.78], [0.856, 0.953, 0.76], [0.843, 1.003, 0.727], [0.832, 1.046, 0.673], [0.801, 1.092, 0.567], [0.773, 1.115, 0.457], [0.709, 1.13, 0.26], [0.7, 1.132, 0.013], [0.702, 1.117, -0.2], [0.695, 1.091, -0.324], [0.701, 1.056, -0.448], [0.719, 1.01, -0.571], [0.739, 0.954, -0.694], [0.75, 0.914, -0.772], [0.768, 0.858, -0.866]];
const wide = (z, y) => mix(0.021, 0.035, ss(0.25, 0.7, z) * ss(1.1, 0.95, y)), SEAM = [[0.375, 0.841], [0.354, 0.776], [0.316, 0.691], [0.266, 0.595], [0.216, 0.504], [0.154, 0.401], [0.122, 0.344], [0.107, 0.315]];
const CREST = [[0.8, 0.806, 0.69], [0.746, 0.743, 0.74], [0.715, 0.673, 0.746], [0.7, 0.58, 0.704], [0.664, 0.502, 0.662], [0.587, 0.425, 0.651], [0.4, 0.33, 0.7]]; // where the panel turns in: z, y, x
const EDGE = [[0.869, 0.809, 0.735], [0.845, 0.746, 0.764], [0.826, 0.665, 0.776], [0.812, 0.582, 0.762], [0.8, 0.493, 0.711], [0.758, 0.423, 0.691], [0.62, 0.33, 0.72]]; // where its paint ends, deep behind the arc
const UP = ARC.filter((p) => p[2] > 0.2 && p[1] < 0.9).reverse(); // the arc behind the door, from above down
const END = 2; // the paint goes as far as its measured edge
const BELT = [[0.71, 0.826], [0.543, 0.833], [0.375, 0.841], [0.194, 0.846], [0.012, 0.85], [-0.076, 0.853], [-0.309, 0.856], [-0.542, 0.858], [-0.704, 0.856], [-0.867, 0.854]];
const along = (P, y, a, b) => { let i = 0; while (i < P.length - 2 && P[i + 1][b] > y) i++; const p = P[i], q = P[i + 1]; return mix(p[a], q[a], clamp((y - p[b]) / (q[b] - p[b]), 0, 1)); };
/** a smooth way through points, k steps between two of them */
const bow = (P, k) => { const o = [], n = P.length; for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)]; o.push(b.map((_, h) => 0.5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t ** 3))); } o.push(P[n - 1]); return o; };
/** the arc as pairs on the skin: its outer edge and a place w further in, seen from the side */
const inner = (P, i, w) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], p = P[i], tz = b[2] - a[2], ty = b[1] - a[1], l = hypot(tz, ty) || 1; return [p[2] - (ty / l) * w, p[1] + (tz / l) * w]; };

/** at the foot of the pillar the arc runs out to a point */
const thin = (p) => (p[1] > 0.8 ? 1 - 0.85 * ss(-0.8, -0.862, p[2]) : 1);

export function sideCut(F) {
  const { sk, half, move, hi, some, far, lin, S, PAINT, TRIM, RUBBER, METAL } = F, out_ = (x) => x > 0.6, A = ARC.map((p, i) => inner(ARC, i, wide(p[2], p[1])));
  // everything over the belt and inside the arc is black, the frame of the window too
  sk.cut([...BELT.slice().reverse(), [0.79, 0.826], ...ARC.filter((p) => p[1] > 0.83).map((p) => [p[2], p[1]])], ZY, out_, TRIM);
  // THE GAP: behind the door the skin leaves the outer line and turns in, far enough for a hand between it and the arc; the arc stays outside. Behind it is dark
  { // the seam bows into the hole and the saw needs a convex outline, so it comes out in strips one above the other
    const B = A.filter((p, i) => ARC[i][2] > 0.1 && ARC[i][1] < 0.9), zB = (y) => { let i = 0; while (i < B.length - 2 && B[i + 1][1] < y) i++; return mix(B[i][0], B[i + 1][0], clamp((y - B[i][1]) / (B[i + 1][1] - B[i][1]), 0, 1)); }, LV = [0.352, 0.401, 0.504, 0.595, 0.691, 0.776, 0.826];
    for (let i = 0; i < 6; i++) { const [a, b] = [LV[i], LV[i + 1]]; sk.cut([[along(SEAM, a, 0, 1), a], [zB(a), a], ...B.filter((p) => p[1] > a + 0.004 && p[1] < b - 0.004), [zB(b), b], [along(SEAM, b, 0, 1), b]], ZY, out_); }
    const on = (y, t) => { const P = [[...sk.at(0, 1, y, along(SEAM, y, 0, 1), 0.1)], 0, 0]; const p0 = [P[0][0], P[0][2]], q = sk.at(0, 1, y, p0[1] - 0.04, 0.1), pm = [q[0], q[2]], p1 = [along(CREST, y, 2, 1), along(CREST, y, 0, 1)], p2 = [along(EDGE, y, 2, 1), along(EDGE, y, 0, 1)], p3 = [p2[0] + (p2[0] - p1[0]) * 0.5, p2[1] + (p2[1] - p1[1]) * 0.5], K = t < 1 ? [pm, p0, p1, p2] : [p0, p1, p2, p3], u = t < 1 ? t : t - 1, L = K.map((_, i) => i); void L;
      // through four places that stand at uneven steps, so the skin leaves the door without a kink
      const d = (i) => Math.hypot(K[i + 1][0] - K[i][0], K[i + 1][1] - K[i][1]) || 1e-3, [a0, a1, a2] = [d(0), d(1), d(2)]; return [0, 1].map((h) => { const m1 = a1 * ((K[1][h] - K[0][h]) / a0 - (K[2][h] - K[0][h]) / (a0 + a1) + (K[2][h] - K[1][h]) / a1), m2 = a1 * ((K[2][h] - K[1][h]) / a1 - (K[3][h] - K[1][h]) / (a1 + a2) + (K[3][h] - K[2][h]) / a2); return K[1][h] * (2 * u ** 3 - 3 * u * u + 1) + m1 * (u ** 3 - 2 * u * u + u) + K[2][h] * (3 * u * u - 2 * u ** 3) + m2 * (u ** 3 - u * u); }); };
    const Y = lin(0.352, 0.8262, far(17, 7)), at = (y, t) => { const [x, z] = on(y, t); return [x, y, z]; }; S(at, Y, hi ? lin(0, END, 11) : [0, 0.5, 1, END], PAINT, [1, 0, 0.3]);
    const foot = at(0.352, 0), low = (t) => { const p = at(0.352, t); return [mix(p[0], foot[0], 0.2), 0.325, mix(p[2], foot[2], 0.15)]; }; S((t, k) => { const p = at(0.352, t), q = low(t); return [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)]; }, lin(0, END, 6), [0, 1], PAINT, [1, 0.2, 0]);
    // black upright bars deep in the gap, and the dark behind them
    const e = (y) => { const [x, z] = on(y, END); return [x - 0.004, z + 0.012]; }, o = (y) => [along(UP, y, 0, 1) - 0.05, along(UP, y, 2, 1) + 0.05]; S((y, k) => { const a = e(y), b = o(y); return [mix(a[0], b[0], k), y, mix(a[1], b[1], k) + 0.03]; }, lin(0.462, 0.8262, far(13, 5)), [0, 1, 1.18], RUBBER, [0.6, 0, -1]);
    { const inn = (y) => { const z = zB(y), p = sk.at(0, 1, y, z + 0.012, 0.1); return [p[0] - 0.003, z + 0.004]; }; S((y, k) => { const [x, z] = inn(y); return [x - 0.075 * k, y, z + 0.035 * k]; }, lin(0.36, 0.8262, far(17, 6)), [0, 1], TRIM, [0, 0, -1]); } if (hi) for (const k of lin(0.08, 0.92, 8)) S((y, h) => { const a = e(y), b = o(y); return [mix(a[0], b[0], k) + 0.0026 * h, y, mix(a[1], b[1], k)]; }, lin(0.47, 0.822, 8), [-1, 1], METAL, [0.6, 0, -1]); }
  sk.cut([[-0.89, 0.81], [-0.8, 0.81], [-0.8, 0.858], [-0.83, 0.88], [-0.89, 0.88]], ZY, (x) => x > 0.785, PAINT);
  sk.cut([[0.655, 0.82], [0.82, 0.82], [0.82, 0.87], [0.5, 0.87]], ZY, out_, TRIM);
  for (const t of sk.t) if (t[3] === PAINT && (t[0][1] + t[1][1] + t[2][1]) / 3 > 0.87 && (t[0][2] + t[1][2] + t[2][2]) / 3 > -0.7) t[3] = TRIM; // no fleck of paint above the belt
  // the plate over the belt behind the window: 2 cm lower than the arc, black, with a hollow under its fin
  if (some) { const { out, rim } = sk.cut([[0.33, 0.858], [0.745, 0.85], [0.748, 0.893], [0.73, 0.945], [0.69, 0.995], [0.62, 1.035], [0.51, 1.06], [0.42, 1.03]], ZY, out_), to = (p) => [p[0] - 0.076 * ss(0.33, 0.5, p[2]) - 0.02 * ss(0.55, 0.75, p[2]), p[1], p[2]]; half.push(...wall(rim, to, RUBBER), ...move(out, to, TRIM + 0.2)); }
}

export function sideIn(F, saw) {
  const { sk, half, hi, some, far, lin, line, S, R, move, sink, TRIM, RUBBER, METAL, LENS, RIM } = F, OUT = [1, 0.2, 0]; void METAL;
  // THE WINDOW
  { const W = [[0.262, 0.862, 0.02], [0.4, 1.068, 0.05], [0.26, 1.09], [0.013, 1.093], [-0.2, 1.077], [-0.324, 1.05], [-0.448, 1.012], [-0.571, 0.964], [-0.694, 0.905], [-0.775, 0.866, 0.01], [-0.542, 0.874], [-0.076, 0.869]], { out, rim } = sk.cut(R(W), ZY, (x, y) => x > 0.5 && y > 0.84); half.push(...wall(rim, sink(0.012), RUBBER)); (some ? saw.glass : half).push(...move(out, sink(0.002), LENS)); }
  // THE ARC: a round bright band that stands 9 mm out of the skin
  { const P = bow(ARC, hi ? 5 : some ? 2 : 1), n = P.length, prof = hi ? [[-0.1, -0.004], [0, 0.0055], [0.25, 0.0095], [0.75, 0.0095], [1, 0.0055], [1.08, -0.01]] : [[0, 0], [0.5, 0.009], [1, 0]], on = (i, u, d) => { const [z, y] = inner(P, i, wide(P[i][2], P[i][1]) * u * thin(P[i])), e = sk.at(0, 1, P[i][1] - 0.001, P[i][2], 0.1), p = sk.at(0, 1, y, z, 0.1) || e; const h = d < 0 ? d : d * thin(P[i]), o = [p[0] + p[3] * h, p[1] + p[4] * h, p[2] + p[5] * h];
      // at the foot of the pillar the skin folds; there the strip keeps the line it came down on
      const w = P[i][1] > 0.8 ? ss(-0.72, -0.79, P[i][2]) : 0; if (!w) return o; const f = [P[i][0] + 0.004 - 0.32 * (y - P[i][1]) + 0.93 * h, y + 0.34 * h, z - 0.1 * h]; return o.map((v, n) => mix(v, f[n], w)); };
    S((i, k) => on(i, ...prof[k]), P.map((_, i) => i), prof.map((_, k) => k), RIM + 0.2, OUT); }
  if (hi) {
    line(bow([[-0.867, 0.854], [-0.885, 0.808], [-0.897, 0.765], [-0.902, 0.704], [-0.903, 0.607], [-0.9, 0.51], [-0.891, 0.413], [-0.88, 0.328], [-0.868, 0.279]], 3), 0, 1); line(bow(SEAM, 3), 0, 1);
    line(bow([[0.785, 0.87], [0.9, 0.86], [1.0, 0.8], [1.08, 0.735]], 5), 0, 1);
    S((a, r) => { const p = sk.at(0, 1, 0.68 + sin(a) * 0.012 * r, 0.167 + cos(a) * 0.075 * r, 0.1); return [p[0] + 0.0015, p[1], p[2]]; }, lin(0, 2 * PI, 25), [0.01, 1], RUBBER, OUT); // the grip
  }
  void TRIM; void far; void abs;
}

/** the mirror: a wedge that runs out to a point, black above, a silver strip all round its middle, paint below; it stands on a slim arm on the door */
export function mirror(m, { lin, far, TRIM, LENS, RIM, PAINT, RUBBER }) {
  const Z = -0.572, XM = 0.965, h = 0.0055, ys = (x) => mix(0.899, 0.885, clamp((x - 0.885) / 0.198, 0, 1)), sweep = (x) => 0.05 * (x - 1.083);
  const UPP = bow([[1.083, 0.8905], [1.07, 0.912], [1.035, 0.938], [0.98, 0.957], [0.925, 0.963], [0.897, 0.952], [0.886, 0.928], [0.884, 0.9045]], far(3, 1)), LOW = bow([[0.884, 0.8935], [0.888, 0.872], [0.905, 0.859], [0.95, 0.853], [1.01, 0.855], [1.055, 0.864], [1.077, 0.874], [1.083, 0.8795]], far(3, 1)), T = lin(0, PI / 2 - 0.001, far(9, 3)), I = (P) => P.map((_, i) => i), get = (P, i) => { const j = clamp(Math.floor(i), 0, P.length - 2), t = i - j; return P[0].length ? P[j].map((v, n) => mix(v, P[j + 1][n], t)) : mix(P[j], P[j + 1], t); };
  const c = (t) => max(0, cos(t)), px = (x, t) => mix(XM, x, c(t) ** 0.62), pz = (x, t) => Z + sweep(x) * c(t) - 0.125 * sin(t) * (1 - 0.25 * ss(0.95, 1.083, x) * c(t)), shell = (P, s) => (i, t) => { const [x, y] = get(P, i), q = px(x, t), b = ys(q) + s * h; return [q, b + max(0, s * (y - ys(x)) - h) * s * c(t) ** 0.72, pz(x, t)]; };
  m.surf(shell(UPP, 1), I(UPP), T, TRIM); m.surf(shell(LOW, -1), I(LOW), T, PAINT);
  for (const [x, d] of [[1.083, 1], [0.884, -1]]) m.surf((t, k) => { const q = px(x, t); return [q + d * 0.0012 * c(t), ys(q) - d * k * h, pz(x, t) - 0.0012 * sin(t)]; }, T, [-1, 1], RIM + 0.2);
  // the glass lies a little inside a black edge
  const O = [...UPP, ...LOW, UPP[0]], at = (i, k, dz) => { const [x, y] = get(O, i), f = get([1, 0.9, 0.88, 0.01], k); return [mix(0.98, x, f), mix(0.906, y, f), Z + sweep(mix(0.98, x, f)) + dz]; }, J = I(O); m.surf((i, k) => at(i, k, k ? 0.001 : 0), J, [0, 1], RUBBER); m.surf((i, k) => at(i, k, k > 2 ? -0.007 : -0.008 * (k - 1) + 0.001), J, [1, 2, 3], LENS);
  m.tube([[0.88, 0.822, -0.79, 0.004, 0.006], [0.91, 0.829, -0.745, 0.009, 0.03], [0.925, 0.845, -0.69, 0.0085, 0.027], [0.945, 0.866, -0.63, 0.01, 0.027]], PAINT, far(9, 3), far(11, 5));
}
