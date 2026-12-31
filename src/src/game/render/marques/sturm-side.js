// STURM V8: the side. The door sinks away towards its back edge and leaves a tall dark mouth in front of the haunch, a ramp of a vent behind the front wheel,
// a long hollow over the sill, the round flap in the sail, the mirror, and the seams. F = the kit of sturm.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push } from './cage.js';
const { PI, cos, sin, hypot, abs, min } = Math, ZY = [2, 1];
/** where the skin of the door turns in, and the front edge of the haunch, [z, y], from the belt down to the sill */
const DOOR = [[0.478, 0.822], [0.477, 0.783], [0.473, 0.745], [0.468, 0.7], [0.45, 0.645], [0.421, 0.58], [0.384, 0.505], [0.34, 0.425], [0.31, 0.383], [0.285, 0.345], [0.262, 0.312]], EDGE = [[0.505, 0.832], [0.583, 0.795], [0.601, 0.76], [0.592, 0.71], [0.578, 0.66], [0.547, 0.58], [0.51, 0.5], [0.466, 0.42], [0.427, 0.36], [0.358, 0.3], [0.292, 0.276]];
const VENT = [[-0.994, 0.714, 0.004], [-0.9, 0.7195, 0.03], [-0.76, 0.7155, 0.02], [-0.735, 0.685, 0.03], [-0.76, 0.635, 0.02], [-0.86, 0.6365, 0.03], [-0.9, 0.643, 0.02], [-0.93, 0.657, 0.02], [-0.96, 0.677, 0.02], [-0.985, 0.702, 0.01]]; // a drop: its point in front

export function sideCut(F) {
  const { sk, half, R, hi, far, bend, S, lin, move, PAINT, RUBBER } = F, out_ = (x) => x > 0.6, n = far(6, 2), D = bend(DOOR, n), E = bend(EDGE, n), L = D.length - 1;
  // THE HAUNCH stays one full curve right up to its front edge: the skin before it falls into the hollow of the door, so behind the edge every point is set back out
  { const Y = lin(0.2, 0.78, 30), X = Y.map((y) => sk.at(0, 1, y, 0.7, 0.1)[0]), full = (y, z) => { const t = clamp((y - 0.2) / 0.02, 0, 28.999), i = Math.floor(t); return mix(X[i], X[i + 1], t - i) - 0.07 * (0.7 - z) - 0.3 * (0.7 - z) ** 2; }, B = [...EDGE, [0.335, 0.27]], late = (y) => { let k = 0; while (k < B.length - 2 && B[k + 1][1] > y) k++; const a = B[k], b = B[k + 1]; return mix(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1]), 0, 1)); }, seen = new Set();
    for (const t of sk.t) for (let j = 0; j < 3; j++) { const p = t[j]; if (seen.has(p)) continue; seen.add(p); const [x, y, z] = p; if (x < 0.6 || y < 0.2 || y > 0.77 || z < 0.2 || z > 0.7) continue; const w = ss(-0.045, -0.025, z - late(y)) * ss(0.77, 0.7, y) * ss(0.19, 0.36, y) * ss(0.2, 0.3, z); if (!w) continue; const e = 0.004, X0 = full(y, z), dy = (full(y + e, z) - full(y - e, z)) / (2 * e), dz = (full(y, z + e) - full(y, z - e)) / (2 * e), l = hypot(1, dy, dz); p[0] = mix(x, X0, w); const n = [1 / l, -dy / l, -dz / l].map((v, i) => mix(p[i + 3], v, w)), h = hypot(...n) || 1; for (let i = 0; i < 3; i++) p[i + 3] = n[i] / h; } }
  // THE CHANNEL: the skin of the door turns in and runs on behind the front edge of the haunch, so from the side there is no black at all; it is black only deep inside
  const rims = []; for (let i = 0; i < L; i++) { const { rim } = sk.cut([D[i], D[i + 1], E[i + 1], E[i]], ZY, out_); const a = E[i], b = E[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), off = (p) => abs((p[2] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l; rims.push(...rim.filter(([p, q]) => off(p) < 1e-4 && off(q) < 1e-4)); }
  const r1 = (p) => [p[0] - 0.004, p[1], p[2] + 0.0015], r2 = (p) => [p[0] - 0.013, p[1], p[2] + 0.009], back = (p) => [p[0] - 0.02, p[1], p[2] + 0.17];
  if (hi) half.push(...wall(rims, r1, PAINT, (p) => [0.75, 0, -0.66]), ...wall(push(rims, r1), (p) => [p[0] - 0.009, p[1], p[2] + 0.0075], PAINT)); half.push(...wall(push(rims, r2), (p) => [p[0] - 0.007, p[1], p[2] + 0.161], RUBBER));
  const pick = (P, k) => { const i = clamp(Math.floor(k), 0, L - 1); return [0, 1].map((d) => mix(P[i][d], P[i + 1][d], k - i)); }, I = Array.from({ length: L + 1 }, (_, i) => i), deep = (k) => 0.024 + 0.066 * (1 - ss(0.74, 1, k / L)) - 0.03 * (1 - ss(0, 0.22, k / L));
  const at = (k, s) => { const d = pick(D, k), e = pick(E, k), z = mix(d[0], e[0] + 0.035, s), y = mix(d[1], e[1], min(1, s)), p = sk.at(0, 1, d[1], d[0] - 0.004, 0.1); return [p[0] - deep(k) * s ** 1.6, y, z]; };
  S(at, I, [0, 0.12, ...lin(0.25, 1, far(6, 3))], PAINT, [1, 0, 0]); S((k, t) => { const a = at(k, 1), e = pick(E, k), q = sk.at(0, 1, e[1], e[0] + 0.006, 0.1); return t < 2 ? [a[0] - 0.12 * t, a[1], a[2] + 0.07 * t] : [q[0] - 0.02, e[1], e[0] + 0.17]; }, I, [0, 1, 2], RUBBER, [0.3, -1, 0]);
  // THE VENT behind the front wheel: a ramp of paint that starts at the skin at its back edge and is 5 cm deep at the front, where the dark wall stands
  { const d = (p) => 0.055 * clamp((-0.755 - p[2]) / 0.15, 0, 1) ** 1.1 + 0.014 * ss(0.65, 0.71, p[1]), to = (p) => [p[0] - d(p) - 0.002, p[1], p[2]], { out, rim } = sk.cut(R(VENT), ZY, out_), M = new Map(), g = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...to(p), p[3], p[4], p[5] - 0.45])); return r; }; half.push(...wall(rim.filter(([p, q]) => (p[2] + q[2]) / 2 > -0.885), to, PAINT), ...wall(rim.filter(([p, q]) => (p[2] + q[2]) / 2 <= -0.885), to, RUBBER)); half.push(...out.map(([a, b, c]) => [g(a), g(b), g(c), (a[2] + b[2] + c[2]) / 3 < -0.885 ? RUBBER : PAINT])); }
  // THE GRIP: a small sickle pressed into the back edge of the door
  if (hi) { const { out, rim } = sk.cut(R([[0.395, 0.745, 0.01], [0.44, 0.737, 0.02], [0.459, 0.707, 0.03], [0.458, 0.67, 0.01], [0.435, 0.68, 0.03], [0.417, 0.713, 0.03]]), ZY, out_), to = (p) => [p[0] - 0.012, p[1], p[2]]; half.push(...wall(rim, to, PAINT), ...move(out, to, RUBBER)); }
}

export function sideIn(F) {
  const { m, sk, half, hi, some, far, lin, line, bend, S, PAINT, RUBBER, METAL } = F, OUT = [1, 0.2, 0];
  if (hi) {
    line(bend([[-0.702, 0.258], [-0.72, 0.324], [-0.734, 0.413], [-0.741, 0.502], [-0.741, 0.591], [-0.731, 0.633], [-0.705, 0.683], [-0.672, 0.733], [-0.655, 0.765]], 6), 0, 1); // the door: its front, its foot, and the back edge where the skin turns in
    line(bend([[-0.702, 0.258], [-0.5, 0.262], [-0.3, 0.272], [-0.1, 0.283], [0.05, 0.294], [0.15, 0.307], [0.23, 0.327], [0.298, 0.38], [0.336, 0.43], [0.379, 0.507], [0.416, 0.582], [0.444, 0.646], [0.462, 0.7], [0.467, 0.745]], 6), 0, 1);
    line([[-0.743, 0.592], [-0.87, 0.59], [-0.99, 0.587]], 0, 1); // across the wing to the wheel
    line(bend([[0.605, 1.085], [0.7, 0.985], [0.79, 0.895], [0.9, 0.8], [0.955, 0.723], [1.02, 0.66], [1.08, 0.637], [1.15, 0.633]], 7), 0, 1); // the seam of the great rear lid
    line([[-1.822, 0.59], [-1.795, 0.58], [-1.75, 0.578]], 0, 1, 0.0014); line(bend([[1.69, 0.69], [1.8, 0.72], [1.905, 0.749]], 4), 0, 1);
    // THE FLAP in the sail: a bright ring round a black lid with one bar
    const C = [0.588, 0.957], disc = (r0, r1, d, s) => S((a, r) => { const p = sk.at(0, 1, C[1] + sin(a) * r, C[0] + cos(a) * r, 0.1); return [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d]; }, lin(0, 2 * PI, 25), [r0, r1], s, OUT); disc(0.001, 0.047, 0.002, RUBBER); disc(0.048, 0.0555, 0.004, METAL); disc(0.056, 0.061, 0.0015, RUBBER);
    S((z, y) => { const p = sk.at(0, 1, y, z, 0.1); return [p[0] + 0.006, p[1] + 0.003, p[2]]; }, lin(C[0] - 0.045, C[0] + 0.045, 5), [C[1] - 0.012, C[1] + 0.012], METAL, OUT);
  }
}

/** the mirror: a big painted shell with a black frame, flat at the back, that stands out on a slab of an arm from the front corner of the window */
export function mirror(m, { lin, far, PAINT, TRIM, LENS }) {
  const X = 0.925, Y = 0.818, rx = 0.104, ry = 0.061, Z = -0.425, o = (a) => { const c = cos(a), s = sin(a), p = (v, e) => Math.sign(v) * abs(v) ** e; return [X + rx * p(c, 0.72), Y + ry * p(s, 0.74) * (1 - 0.14 * c) + 0.006 * c]; };
  m.surf((a, t) => { const [x, y] = o(a), c = Math.max(0, cos(t)); return [mix(X - 0.02, x, c ** 0.85), mix(Y - 0.004, y, c ** 0.8), Z - 0.125 * sin(t) - 0.03 * ((x - X) / rx) * c]; }, lin(0, 2 * PI, far(25, 9)), lin(0, PI / 2 - 0.001, far(8, 3)), PAINT);
  m.surf((a, k) => { const [x, y] = o(a), s = 1 - 0.07 * k; return [mix(X, x, s), mix(Y, y, s), Z - 0.03 * ((x - X) / rx) + 0.004 * sin(PI * k)]; }, lin(0, 2 * PI, far(25, 9)), [1, 0.5, 0], TRIM); m.surf((a, k) => { const [x, y] = o(a), s = 0.93 * k; return [mix(X, x, s), mix(Y, y, s), Z - 0.03 * ((x - X) / rx) * s - 0.004]; }, lin(0, 2 * PI, far(25, 9)), [0.01, 1], LENS);
  m.tube([[0.782, 0.742, -0.7, 0.004, 0.006], [0.8, 0.746, -0.655, 0.0095, 0.024], [0.84, 0.763, -0.6, 0.0105, 0.031], [0.88, 0.78, -0.565, 0.0105, 0.031], [0.92, 0.797, -0.515, 0.015, 0.032]], PAINT, far(8, 3), far(11, 5));
}
