// COLOSSE: the side. The bright arc, the panel behind the door that turns inwards and leaves a tall dark gap in front of the arc, the window, the mirror, the seams.
import { ss, mix, clamp } from './tools.js';
import { wall, push } from './cage.js';
const { PI, cos, sin, hypot, abs, max, min } = Math, ZY = [2, 1];
/** the outer edge of the arc, [x, y, z], from the front arch low along the door, up behind it, over the window and down the pillar. Measured */
export const ARC = [[0.983, 0.253, -0.963], [0.98, 0.253, -0.87], [0.953, 0.261, -0.567], [0.948, 0.267, -0.325], [0.952, 0.283, -0.13], [0.953, 0.303, 0.007], [0.967, 0.324, 0.129], [0.965, 0.357, 0.251], [0.969, 0.406, 0.373], [0.975, 0.471, 0.495], [0.969, 0.553, 0.617], [0.954, 0.609, 0.679], [0.936, 0.687, 0.742], [0.913, 0.772, 0.777], [0.894, 0.833, 0.785], [0.877, 0.894, 0.78], [0.856, 0.953, 0.76], [0.843, 1.003, 0.727], [0.832, 1.046, 0.673], [0.801, 1.092, 0.567], [0.773, 1.115, 0.457], [0.709, 1.13, 0.26], [0.7, 1.132, 0.013], [0.702, 1.117, -0.2], [0.695, 1.091, -0.324], [0.701, 1.056, -0.448], [0.719, 1.01, -0.571], [0.739, 0.954, -0.694], [0.75, 0.914, -0.772], [0.768, 0.858, -0.866]];
const wide = (z, y) => mix(0.021, 0.035, ss(0.25, 0.7, z) * ss(1.1, 0.95, y)), SEAM = [[0.375, 0.841], [0.354, 0.776], [0.316, 0.691], [0.266, 0.595], [0.216, 0.504], [0.154, 0.401], [0.122, 0.344], [0.107, 0.315]];
const CREST = [[0.8, 0.806, 0.69], [0.746, 0.743, 0.74], [0.715, 0.673, 0.746], [0.7, 0.58, 0.704], [0.664, 0.502, 0.662], [0.587, 0.425, 0.651], [0.4, 0.33, 0.7]]; // where the panel turns in: z, y, x
const BELT = [[0.71, 0.826], [0.543, 0.833], [0.375, 0.841], [0.194, 0.846], [0.012, 0.85], [-0.076, 0.853], [-0.309, 0.856], [-0.542, 0.858], [-0.704, 0.856], [-0.867, 0.854]];
const along = (P, y, a, b) => { let i = 0; while (i < P.length - 2 && P[i + 1][b] > y) i++; const p = P[i], q = P[i + 1]; return mix(p[a], q[a], clamp((y - p[b]) / (q[b] - p[b]), 0, 1)); };
/** a smooth way through points, k steps between two of them */
const bow = (P, k) => { const o = [], n = P.length; for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)]; o.push(b.map((_, h) => 0.5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t ** 3))); } o.push(P[n - 1]); return o; };
/** the arc as pairs on the skin: its outer edge and a place w further in, seen from the side */
const inner = (P, i, w) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], p = P[i], tz = b[2] - a[2], ty = b[1] - a[1], l = hypot(tz, ty) || 1; return [p[2] - (ty / l) * w, p[1] + (tz / l) * w]; };

export function sideCut(F) {
  const { sk, half, move, some, PAINT, TRIM, RUBBER } = F, out_ = (x) => x > 0.6, A = ARC.map((p, i) => inner(ARC, i, wide(p[2], p[1])));
  // everything over the belt and inside the arc is black, the frame of the window too
  sk.cut([...BELT.slice().reverse(), [0.79, 0.826], ...ARC.filter((p) => p[1] > 0.83).map((p) => [p[2], p[1]])], ZY, out_, TRIM);
  // THE GAP: behind the door the skin leaves the outer line and turns in, far enough for a hand between it and the arc; the arc stays outside. Behind it is dark
  { const O = [[0.107, 0.327], ...A.filter((p, i) => ARC[i][2] > 0.13 && ARC[i][1] < 0.82 && ARC[i][1] < 1), [0.752, 0.826], [0.375, 0.841]], { out, rim } = sk.cut(O, ZY, out_), in_ = (p) => { const zs = along(SEAM, p[1], 0, 1), zc = along(CREST, p[1], 0, 1), xc = along(CREST, p[1], 2, 1), x0 = sk.at(0, 1, p[1], zs, 0.1)[0], t = clamp((p[2] - zs) / (zc - zs), 0, 1.25), w = t < 1 ? t * t * (1.6 - 0.6 * t) : 1 + (t - 1) * 1.6; return [min(p[0], mix(x0, xc, w)), p[1], p[2]]; };
    const M = new Map(), at = (p) => { let r = M.get(p); if (!r) { const a = in_(p), b = in_([p[0], p[1], p[2] + 0.01]), d = in_([p[0], p[1] + 0.01, p[2]]), n = [1, -(d[0] - a[0]) / 0.01, -(b[0] - a[0]) / 0.01], l = hypot(...n); M.set(p, (r = [...a, ...n.map((v) => v / l)])); } return r; }; half.push(...out.map(([a, b, d]) => [at(a), at(b), at(d), PAINT]));
    const far_ = rim.filter(([p, q]) => (p[2] + q[2]) / 2 > along(SEAM, (p[1] + q[1]) / 2, 0, 1) + 0.03 && (p[1] + q[1]) / 2 < 0.8255); half.push(...wall(far_, (p) => [p[0] - 0.02, p[1], p[2]], TRIM), ...wall(push(far_, (p) => [p[0] - 0.02, p[1], p[2]]), (p) => [min(p[0], in_(p)[0]) - 0.1, p[1], p[2] + 0.04], RUBBER)); }
  // the plate over the belt behind the window: 2 cm lower than the arc, black, with a hollow under its fin
  if (some) { const { out, rim } = sk.cut([[0.33, 0.858], [0.745, 0.85], [0.748, 0.893], [0.73, 0.945], [0.69, 0.995], [0.62, 1.035], [0.51, 1.06], [0.42, 1.03]], ZY, out_), to = (p) => [p[0] - 0.03 * ss(0.33, 0.5, p[2]) - 0.05 * ss(0.55, 0.75, p[2]), p[1], p[2]]; half.push(...wall(rim, to, RUBBER), ...move(out, to, TRIM + 0.2)); }
}

export function sideIn(F, saw) {
  const { sk, half, hi, some, far, lin, line, S, R, move, sink, TRIM, RUBBER, METAL, LENS, DRL } = F, OUT = [1, 0.2, 0]; void DRL;
  // THE WINDOW
  { const W = [[0.262, 0.862, 0.02], [0.4, 1.068, 0.05], [0.26, 1.09], [0.013, 1.093], [-0.2, 1.077], [-0.324, 1.05], [-0.448, 1.012], [-0.571, 0.964], [-0.694, 0.905], [-0.775, 0.866, 0.01], [-0.542, 0.874], [-0.076, 0.869]], { out, rim } = sk.cut(R(W), ZY, (x, y) => x > 0.5 && y > 0.84); half.push(...wall(rim, sink(0.012), RUBBER)); (some ? saw.glass : half).push(...move(out, sink(0.002), LENS)); }
  // THE ARC: a round bright band that stands 9 mm out of the skin
  { const P = bow(ARC, hi ? 5 : some ? 2 : 1), n = P.length, prof = hi ? [[-0.1, -0.004], [0, 0.0055], [0.25, 0.0095], [0.75, 0.0095], [1, 0.0055], [1.08, -0.01]] : [[0, 0], [0.5, 0.009], [1, 0]], on = (i, u, d) => { const [z, y] = inner(P, i, wide(P[i][2], P[i][1]) * u), e = sk.at(0, 1, P[i][1] - 0.001, P[i][2], 0.1), p = sk.at(0, 1, y, z, 0.1) || e; return [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d]; };
    S((i, k) => on(i, ...prof[k]), P.map((_, i) => i), prof.map((_, k) => k), METAL + 0.36, OUT); }
  if (hi) {
    line(bow([[-0.867, 0.854], [-0.885, 0.808], [-0.897, 0.765], [-0.902, 0.704], [-0.903, 0.607], [-0.9, 0.51], [-0.891, 0.413], [-0.88, 0.328], [-0.868, 0.279]], 3), 0, 1); line(bow(SEAM, 3), 0, 1); line(bow(BELT.slice(2), 2), 0, 1, 0.003);
    line([[-0.9, 0.6], [-0.985, 0.6], [-1.075, 0.592]], 0, 1); line(bow([[0.785, 0.87], [0.9, 0.86], [1.0, 0.8], [1.08, 0.735]], 5), 0, 1);
    S((a, r) => { const p = sk.at(0, 1, 0.68 + sin(a) * 0.012 * r, 0.167 + cos(a) * 0.075 * r, 0.1); return [p[0] + 0.0015, p[1], p[2]]; }, lin(0, 2 * PI, 25), [0.01, 1], RUBBER, OUT); // the grip
  }
  void TRIM; void far; void abs;
}

/** the mirror: black above, a silver strip, paint below; it stands on a slim foot on the door */
export function mirror(m, { lin, far, TRIM, LENS, METAL, PAINT }) {
  const X = 0.985, Y = 0.908, rx = 0.1, ry = 0.052, Z = -0.555, o = (a) => { const c = cos(a), s = sin(a), p = (v, e) => Math.sign(v) * abs(v) ** e; return [X + rx * p(c, 0.75), Y + ry * p(s, 0.8) * (1 - 0.18 * c) - 0.012 * c]; };
  const shell = (a, t) => { const [x, y] = o(a), c = max(0, cos(t)); return [mix(X - 0.02, x, c ** 0.8), mix(Y - 0.004, y, c ** 0.8), Z - 0.12 * sin(t) - 0.03 * ((x - X) / rx) * c]; }, T = lin(0, PI / 2 - 0.001, far(8, 3));
  m.surf(shell, lin(0, PI, far(15, 6)), T, TRIM); m.surf(shell, lin(PI, 2 * PI, far(15, 6)), T, PAINT); m.surf((a, k) => { const [x, y] = o(a), s = k; return [mix(X, x, s), mix(Y, y, s), Z - 0.03 * ((x - X) / rx) * s + 0.001]; }, lin(0, 2 * PI, far(25, 9)), [0.01, 1], LENS);
  m.surf((t, k) => { const [x, y] = o(k < 0 ? PI : 0), c = cos(t); return [mix(X - 0.02, x, c ** 0.8) + 0.0015 * k, mix(Y, y, c) + 0.004 * (k < 0 ? -1 : 1), Z - 0.121 * sin(t)]; }, T, [-1, 1], METAL);
  m.tube([[0.862, 0.842, -0.79, 0.004, 0.008], [0.895, 0.85, -0.72, 0.011, 0.03], [0.925, 0.868, -0.66, 0.011, 0.03], [0.955, 0.888, -0.6, 0.015, 0.03]], PAINT, far(8, 3), far(11, 5));
}
