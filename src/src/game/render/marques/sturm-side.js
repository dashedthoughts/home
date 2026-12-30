// STURM V8: the side. The door sinks away towards its back edge and leaves a tall dark mouth in front of the haunch, a leaf shaped vent behind the front wheel,
// a long hollow over the sill, the round flap in the sail, the mirror, and the seams. F = the kit of sturm.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push } from './cage.js';
const { PI, cos, sin, hypot, max, min } = Math, ZY = [2, 1];
/** the back edge of the door and the front edge of the haunch, [z, y], from the belt down to the sill */
const DOOR = [[0.44, 0.8], [0.469, 0.752], [0.476, 0.7], [0.455, 0.618], [0.412, 0.515], [0.366, 0.435], [0.325, 0.392]], EDGE = [[0.598, 0.8], [0.601, 0.755], [0.585, 0.69], [0.553, 0.6], [0.506, 0.5], [0.468, 0.43], [0.436, 0.386]];
const VENT = [[-0.996, 0.724, 0.01], [-0.9, 0.728], [-0.71, 0.714, 0.01], [-0.745, 0.628, 0.02], [-0.86, 0.637, 0.03], [-0.945, 0.665, 0.03], [-0.985, 0.7, 0.02]];

export function sideCut(F) {
  const { sk, half, R, hi, far, bend, S, lin, wallIn, PAINT, RUBBER } = F, out_ = (x) => x > 0.6, n = far(6, 2), D = bend(DOOR, n), E = bend(EDGE, n), L = D.length - 1;
  // THE MOUTH: sawn out a piece at a time; only the haunch gets an edge, the door runs into it in one bend
  const rims = []; for (let i = 0; i < L; i++) { const { rim } = sk.cut([D[i], D[i + 1], E[i + 1], E[i]], ZY, out_); const a = E[i], b = E[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), off = (p) => abs((p[2] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l; rims.push(...rim.filter(([p, q]) => off(p) < 1e-4 && off(q) < 1e-4 || (i === L - 1 && max(p[1], q[1]) < 0.394))); }
  wallIn(rims, (p) => [p[0] - 0.013, p[1], p[2] - 0.003], (p) => [p[0] - 0.13, p[1], p[2] + 0.05]);
  const pick = (P, k) => { const i = clamp(Math.floor(k), 0, L - 1); return [0, 1].map((d) => mix(P[i][d], P[i + 1][d], k - i)); }, I = Array.from({ length: L + 1 }, (_, i) => i), deep = (k) => 0.35 + 0.65 * (1 - ss(0.55, 1, k / L)), at = (k, s) => { const d = pick(D, k), e = pick(E, k), z = mix(d[0], e[0], s), y = mix(d[1], e[1], s), p = sk.at(0, 1, y, z, 0.1); return [p[0] - 0.105 * deep(k) * s ** 1.7, y, z]; };
  S(at, I, lin(0, 0.66, far(8, 3)), PAINT, [1, 0, 0]); S(at, I, lin(0.66, 1.25, far(4, 2)), RUBBER, [1, 0, 0]);
  // THE VENT behind the wheel: a ramp that comes back out to the skin, black at its front end
  { const d = (z) => 0.05 * (1 - ss(-0.95, -0.73, z)), to = (p) => [p[0] - d(p[2]), p[1], p[2]], { out, rim } = sk.cut(R(VENT), ZY, out_); half.push(...wall(rim, to, PAINT)); const M = new Map(), g = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...to(p), p[3], p[4], p[5] - 0.2])); return r; }; half.push(...out.map(([a, b, c]) => { const z = (a[2] + b[2] + c[2]) / 3; return [g(a), g(b), g(c), z < -0.915 ? RUBBER : PAINT]; })); }
  void push;
}
const { abs } = Math;

export function sideIn(F) {
  const { m, sk, half, hi, some, far, lin, line, bend, S, PAINT, RUBBER, TRIM, RIM, LENS, TAIL } = F, OUT = [1, 0.2, 0];
  if (hi) {
    line(bend([[-0.69, 0.255], [-0.728, 0.4], [-0.738, 0.52], [-0.735, 0.6], [-0.718, 0.665], [-0.688, 0.718], [-0.64, 0.765]], 6), 0, 1); line(bend([[-0.69, 0.255], [-0.4, 0.268], [0, 0.29], [0.14, 0.306], [0.24, 0.338], [0.325, 0.392]], 6), 0, 1); // the door
    line(bend([[0.605, 1.085], [0.7, 0.985], [0.79, 0.872], [0.9, 0.752], [0.985, 0.675], [1.045, 0.638], [1.1, 0.624]], 7), 0, 1); // the seam of the great rear lid
    line([[-1.905, 0.578], [-1.84, 0.58], [-1.775, 0.58]], 0, 1); line(bend([[1.75, 0.692], [1.85, 0.718], [1.935, 0.748]], 4), 0, 1);
    // THE FLAP in the sail: a bright ring round a black lid with one bar
    const C = [0.607, 0.965], disc = (r0, r1, d, s) => S((a, r) => { const p = sk.at(0, 1, C[1] + sin(a) * r, C[0] + cos(a) * r, 0.1); return [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d]; }, lin(0, 2 * PI, 25), [r0, r1], s, OUT); disc(0.001, 0.058, 0.0025, TRIM); disc(0.05, 0.068, 0.004, RIM); disc(0.068, 0.0755, 0.002, RUBBER);
    S((z, y) => { const p = sk.at(0, 1, y, z, 0.1); return [p[0] + 0.006, p[1] + 0.003, p[2]]; }, lin(C[0] - 0.048, C[0] + 0.048, 5), [C[1] - 0.011, C[1] + 0.011], RIM, OUT);
  }
  if (some) S((z, k) => { const y = 0.608 + 0.018 * k + (z - 1.81) * 0.12, p = sk.at(0, 1, y, z, 0.1); return [p[0] + 0.0025, p[1], p[2]]; }, lin(1.815, 1.93, far(6, 2)), [0, 1], TAIL + 0.1, OUT); // the red marker behind the wheel
}

/** the mirror: a rounded shell on a short arm that leans out of the door */
export function mirror(m, { lin, far, PAINT, TRIM, LENS }) {
  const X = 0.945, Y = 0.826, rx = 0.09, ry = 0.056, Z = -0.462, o = (a) => { const c = cos(a), s = sin(a), p = (v, e) => Math.sign(v) * abs(v) ** e; return [X + rx * p(c, 0.8), Y + ry * p(s, 0.85) + 0.012 * c]; };
  m.surf((a, t) => { const [x, y] = o(a), c = cos(t); return [mix(X - 0.012, x, c), mix(Y - 0.006, y, max(0, c) ** 0.9), Z - 0.13 * sin(t) - 0.02 * (x - X) / rx * c]; }, lin(0, 2 * PI, far(21, 9)), lin(0, PI / 2, far(7, 3)), PAINT);
  m.surf((a, k) => { const [x, y] = o(a), s = 1 - 0.09 * k; return [mix(X, x, s), mix(Y, y, s), Z - 0.02 * (x - X) / rx + 0.004 * sin(PI * k)]; }, lin(0, 2 * PI, far(21, 9)), [1, 0.5, 0], TRIM); m.surf((a, k) => { const [x, y] = o(a), s = 0.91 * k; return [mix(X, x, s), mix(Y, y, s), Z - 0.02 * (x - X) / rx * s - 0.004]; }, lin(0, 2 * PI, far(21, 9)), [0.01, 1], LENS);
  m.tube([[0.792, 0.757, -0.655, 0.014, 0.038], [0.835, 0.768, -0.62, 0.013, 0.036], [0.878, 0.785, -0.575, 0.013, 0.036], [0.915, 0.8, -0.535, 0.02, 0.036]], TRIM, far(7, 3), far(9, 5));
}
void min;
