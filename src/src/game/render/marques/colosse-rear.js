// COLOSSE: the rear. One black hollow face inside a ring, a single line of light across the full width, two openings over the engine with the spine standing between them,
// a wide six cornered exhaust and a deep diffuser with two fins a side. F = the kit of colosse.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink } from './cage.js';
import { night } from './colosse-front.js';
const { PI, abs, max, min, sin, hypot } = Math, XY = [0, 1], XZ = [0, 2];
const TRIMRING = [[-0.2, 0.8], [0, 0.8], [0.4, 0.823], [0.493, 0.834], [0.587, 0.852], [0.7, 0.858], [0.747, 0.854], [0.821, 0.837], [0.868, 0.789], [0.906, 0.702], [0.928, 0.597], [0.933, 0.502], [0.933, 0.433], [0.917, 0.4], [0.878, 0.367], [0.831, 0.352], [0.681, 0.363], [0.51, 0.392], [0.307, 0.416], [0, 0.419], [-0.2, 0.419]];
const FACE = [[-0.2, 0.772], [0.4, 0.79], [0.587, 0.822], [0.72, 0.832], [0.803, 0.818, 0.03], [0.848, 0.775], [0.884, 0.695], [0.905, 0.595], [0.91, 0.502], [0.908, 0.437, 0.03], [0.87, 0.393, 0.02], [0.82, 0.378], [0.681, 0.389], [0.51, 0.417], [0.307, 0.44], [-0.2, 0.444]];
const TUNNEL = [[-0.2, 0.08], [0.822, 0.08], [0.812, 0.195], [0.772, 0.258], [0.717, 0.297], [0.635, 0.32], [0.494, 0.346], [0.363, 0.36], [-0.2, 0.36]], OPEN = [[0.024, 0.958], [0.2, 0.975], [0.405, 1.03, 0.03], [0.41, 1.3], [0.39, 1.6], [0.372, 1.8, 0.02], [0.024, 1.8]];
const BAR = [[0, 2.206], [0.3, 2.194], [0.49, 2.146], [0.65, 2.075], [0.818, 1.99], [0.904, 1.945]], barZ = (x) => { let i = 0; while (i < 4 && x > BAR[i + 1][0]) i++; const a = BAR[max(0, i - 1)], b = BAR[i], c = BAR[i + 1], d = BAR[min(5, i + 2)], h = c[0] - b[0], t = (x - b[0]) / h, m0 = i ? ((c[1] - a[1]) / (c[0] - a[0])) * h : 0, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h; return b[1] * (2 * t ** 3 - 3 * t * t + 1) + m0 * (t ** 3 - 2 * t * t + t) + c[1] * (3 * t * t - 2 * t ** 3) + m1 * (t ** 3 - t * t); };
/** how deep the face lies: 12 cm under the lip in the middle, 6 at the side */
const hollow = (p) => [p[0], p[1], p[2] - 0.002 - mix(0.12, 0.062, ss(0.3, 0.9, abs(p[0])))];

export function rearCut(F) {
  const { sk, half, R, move, TRIM, RUBBER, LENS, METAL } = F, back = (x, y, z) => z > 1.86, deck = (x, y, z) => z > 0.7 && y > 0.75;
  { const { out, rim } = sk.cut(R(FACE), XY, back); half.push(...wall(rim, (p) => [p[0], p[1], p[2] - 0.008], TRIM), ...wall(push(rim, (p) => [p[0], p[1], p[2] - 0.008]), hollow, RUBBER)); half.push(...move(out, hollow).map((t) => [t[0], t[1], t[2], (t[0][0] + t[1][0] + t[2][0]) / 3 > 0.482 ? RUBBER : TRIM + 0.3])); }
  { const { out, rim } = sk.cut(R(TUNNEL), XY, (x, y, z) => z > 1.8), lip = (p) => [p[0], p[1], p[2] - 0.012], deep = (p) => [p[0], mix(p[1], 0.3, 0.1), max(1.76, p[2] - 0.4)]; half.push(...wall(rim, lip, TRIM), ...night([...wall(push(rim, lip), deep, RUBBER), ...move(out, deep, RUBBER)])); }
  { const { out, rim } = sk.cut(R(OPEN), XZ, deck), deep = (p) => [p[0], min(p[1] - 0.03, mix(0.82, 0.74, ss(1, 1.8, p[2]))), p[2]]; half.push(...wall(rim, (p) => [p[0], p[1] - 0.014, p[2]], TRIM), ...night(wall(push(rim, (p) => [p[0], p[1] - 0.014, p[2]]), deep, RUBBER)), ...night(move(out, deep, RUBBER))); }
  { const { out, rim } = sk.cut([[0.6, 1.868], [0.735, 1.872], [0.752, 1.89], [0.6, 1.9]], XZ, (x, y, z) => z > 1.8 && y > 0.8), deep = (p) => [p[0], p[1] - 0.05, p[2]]; half.push(...wall(rim, deep, RUBBER), ...night(move(out, deep, RUBBER))); } void LENS; void METAL;
}

export function* rearIn(F) {
  const { m, sk, half, hi, some, fine, far, lin, S, R, line, top, tailZ, aero, stay, lamps, plate: _, TRIM, RUBBER, METAL, RED, TAIL, RIM } = F, BACK = [0, 0.1, 1], UP = [0, 1, 0.2]; void _;
  // THE LINE OF LIGHT: a bright bar 4 cm high over the whole width with a thin red line in it, and at each side a red bracket that closes round its end
  { const X = [...lin(0, 0.49, far(9, 3)), ...lin(0.52, 0.9, far(13, 4))], ins = 0.012, z = (x) => barZ(x) - ins, prof = [[-0.02, -0.03], [-0.02, 0], [-0.0065, 0.002], [-0.006, -0.005], [0.006, -0.005], [0.0065, 0.002], [0.02, 0], [0.02, -0.03]], y0 = (x) => 0.7 - 0.012 * ss(0.5, 0.9, x), T = (rows, s) => S((x, k) => [x, y0(x) + rows[k][0], z(x) + rows[k][1]], X, rows.map((_, i) => i), s, BACK); T(prof.slice(0, 4), RIM + 0.3); T(prof.slice(4), RIM + 0.3); T(prof.slice(3, 5), TAIL);
    const B = [[0.505, 0.735], [0.7, 0.735], [0.86, 0.732], [0.893, 0.722], [0.902, 0.69], [0.895, 0.662], [0.86, 0.655], [0.7, 0.655], [0.505, 0.658], [0.49, 0.67], [0.49, 0.722], [0.505, 0.735]], I = lin(0, B.length - 1, hi ? 45 : some ? 12 : 12), at = (i) => { const k = clamp(Math.floor(i), 0, B.length - 2), t = i - k; return [mix(B[k][0], B[k + 1][0], t), mix(B[k][1], B[k + 1][1], t)]; };
    const row = (i, u, d) => { const [x, y] = at(i), cx = clamp(x, 0.51, 0.88), nx = x - cx, ny = y - 0.695, l = hypot(nx, ny) || 1; return [x - (nx / l) * u, y - (ny / l) * u, z(x) + d]; }; for (const [r, s] of [[[[0, -0.03], [0, 0.004]], RED], [[[0, 0.004], [0.011, 0.004]], RED + 0.3], [[[0.011, 0.004], [0.012, -0.012]], RED + 0.1]]) S((i, k) => row(i, ...r[k]), I, [0, 1], s, BACK); }
  lamps.tail.push([0.69, 0.695, barZ(0.69) + 0.01]);
  // the mesh left and right of the middle panel
  if (fine) { const P = shrink(R(FACE), 0.006), inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const p = P[i], q = P[j]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; } return c; }, zf = (x, y) => tailZ(x, y) - mix(0.12, 0.062, ss(0.3, 0.9, x)) + 0.012; for (const s of [-1, 1]) for (let k = -16; k < 38; k++) { const run = lin(0.38, 0.83, 16).map((y) => [0.5 + k * 0.0225 + s * (y - 0.6) * 0.6, y]).filter(([x, y]) => x > 0.484 && inside(x, y)); if (run.length > 1) S((i, h) => { const [x, y] = run[i]; return [x + 0.0018 * h, y, zf(x, y)]; }, run.map((_, i) => i), [-1, 1], TRIM + 0.3, BACK); } }
  yield;
  // over the engine: two silver covers, and the spine between the openings
  { const f = (x, z) => [x, mix(0.905, 0.86, ss(1.0, 1.7, z)) - 0.05 * ((x - 0.2) / 0.105) ** 4 + 0.012 * sin((z - 1.1) * 26), z]; S((x, z) => f(x, z), lin(0.095, 0.305, far(9, 4)), lin(1.1, 1.68, far(33, 5)), RIM + 0.2, UP); S((t, z) => [mix(0.095, 0.095, t), mix(f(0.095, z)[1], 0.76, t), z], [0, 1], lin(1.1, 1.68, 5), RIM, [-1, 0, 0]); S((x, k) => [x, mix(f(x, 1.68)[1], 0.76, k), 1.68], lin(0.095, 0.305, 5), [0, 1], RIM, BACK); if (hi) for (const x of [0.15, 0.2, 0.25]) S((z, k) => { const p = f(x + 0.004 * k, z); return [p[0], p[1] + 0.003, p[2]]; }, lin(1.12, 1.66, 24), [-1, 1], RUBBER, UP); }
  // the exhaust: a six cornered frame of brushed metal, a wedge in the middle, a thin bar in each half
  { const E = [[0, 0.392], [0.232, 0.392], [0.264, 0.359], [0.181, 0.257], [0, 0.257]], z = (y) => mix(2.15, 2.222, ss(0.25, 0.4, y)), n = E.length, ins = [[0.012, 0.38], [0.226, 0.38], [0.249, 0.357], [0.175, 0.269], [0.034, 0.269]]; S((i, k) => { const p = k < 2 ? E[i] : ins[i], q = k === 0 ? -0.07 : k === 3 ? -0.2 : 0.004; return [p[0], p[1], z(p[1]) + q]; }, E.map((_, i) => i), [0, 1, 2, 3], METAL + 0.3, BACK); S((i, k) => [mix(0.13, ins[i % n][0], k), mix(0.325, ins[i % n][1], k), 2.03], [0, 1, 2, 3, 4, 5], [0.01, 1], RUBBER + 0.3, BACK); S((y, k) => [mix(0.016, 0.034, ss(0.38, 0.269, y)) * k, y, z(y) + 0.003], [0.269, 0.38], [0, 1], METAL + 0.3, BACK); if (some) S((x, k) => [x, 0.325 + 0.006 * k, 2.17], [0.03, 0.225], [-1, 1], METAL, BACK); lamps.pipe?.push([0.13, 0.325, 2.2]); }
  // the fins of the diffuser, its rising floor, the reflectors, the plate
  for (const [x, z1] of [[0.453, 2.1], [0.613, 2.03]]) for (const s of [-1, 1]) S((t, k) => { const p = [[1.8, 0.15], [1.86, 0.15], [z1, 0.24]][t], y = mix(p[1], 0.345, k); return [x + s * 0.006, y, p[0]]; }, [0, 1, 2], [0, 1], TRIM, [s, 0, 0]);
  for (const x of [0.453, 0.613]) S((k, s) => { const z1 = x < 0.5 ? 2.1 : 2.03; return [x + 0.006 * s, mix(0.15, 0.24, k), mix(1.86, z1, k)]; }, [0, 1], [-1, 1], TRIM, [0, -0.5, 1]);
  m.surf((x, t) => [x, mix(0.124, 0.33, max(0, t) ** 1.4), mix(1.78, 2.12, t) - 0.1 * (x / 0.8) ** 2], lin(-0.8, 0.8, far(7, 3)), lin(0, 1, far(7, 3)), RUBBER + 0.2);
  S((x, k) => { const y = mix(0.362, 0.331, (x - 0.511) / 0.197) + 0.011 * k + 0.012; return [x, y, tailZ(x, y) + 0.003]; }, lin(0.511, 0.708, far(9, 3)), [-1, 1], RED + 0.1, BACK);
  { const w = 0.27, z = (y) => mix(2.12, 2.1, (y - 0.48) / 0.153); S((x, y) => [x, y, z(y)], [0, w], [0.48, 0.633], TRIM, BACK); S((x, y) => [x, y, z(y) + 0.003], [0, w - 0.008], [0.488, 0.625], METAL + 0.2, BACK); S((k, y) => [w, y, z(y) - 0.04 * k], [0, 1], [0.48, 0.633], TRIM, [1, 0, 0]); }
  if (hi) { line([[0.0, 1.88], [0.3, 1.885], [0.6, 1.9]], 1, 1, 0.003); line([[0.024, 0.45], [0.3, 0.46], [0.535, 0.514], [0.7, 0.56]], 1, 1, 0.002); }
  yield;
  // ---- THE WING: at rest it closes the deck, one skin with it; it rises on two bright stays
  { const [, y0, z0] = F.wing, W = 0.735, zE = (x) => 2.165 - 0.16 * (x / 0.745) ** 2.2, zA = () => 1.905, f = (x_, t) => { const x = abs(x_), u = t < 1 ? t : 2 - t, z = mix(zA(x), zE(x), u), y = top(x, min(z, zE(x) - 0.004)) + 0.005 * min(1, u * 8); return [x_, (t < 1 ? y : y - 0.004 - 0.024 * max(0, sin(PI * clamp(u, 0, 1))) ** 0.7) - y0, z - z0]; }, X = lin(-W, W, hi ? 27 : some ? 11 : 5);
    aero.surf(f, X, hi ? [0, 0.1, 0.3, 0.5, 0.7, 0.88, 0.97, 1] : [0, 0.5, 1], TRIM); aero.surf(f, X, hi ? [1, 1.03, 1.2, 1.5, 1.8, 2] : [1, 1.5, 2], TRIM); aero.surf((x, t) => { const p = f(x, t); return [p[0], p[1] - 0.0015, p[2]]; }, lin(-0.16, 0.16, 7), [1.02, 1.05], RED + 0.3);
    if (some) for (const s of [-1, 1]) stay.box(s * 0.42, -0.1, -0.05, 0.024, 0.16, 0.08, METAL + 0.2); }
  void PI; void sk; void half; void TRIMRING;
}
