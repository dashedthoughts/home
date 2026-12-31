// STURM V8: the rear. The engine lies open under black mesh between the two humps: two pipes that look up and back, and one bright ribbed cover down the middle.
// Behind it a lip from side to side, thin red lamps under it, a half moon of mesh below each lamp, and a black tunnel under the bumper with fins. F = the kit of sturm.js.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink } from './cage.js';
import { night } from './sturm-front.js';
const { PI, cos, sin, abs, max, min } = Math, XY = [0, 1], XZ = [0, 2];
const EYE = [[0.424, 0.756, 0.012], [0.6, 0.776, 0.06], [0.77, 0.768, 0.05], [0.855, 0.735, 0.012], [0.857, 0.657, 0.015], [0.5, 0.655, 0.06], [0.43, 0.7, 0.04]];
const MOON = [[0.502, 0.598, 0.004], [0.513, 0.545, 0.03], [0.552, 0.486, 0.04], [0.612, 0.444, 0.04], [0.69, 0.426, 0.05], [0.775, 0.444, 0.05], [0.832, 0.492, 0.04], [0.857, 0.55, 0.03], [0.861, 0.598, 0.004]];
export const PIPE = [0.315, 1.0, 1.004], LEAN = [0, 0.74, 0.673], RP = 0.05;
/** how far the mesh lies under the skin: deep under the hoop, close to it at the tail */
const sag = (z) => 0.018 + 0.03 * (1 - ss(0.64, 0.95, z));

export function rearCut(F) {
  const { sk, half, R, hi, move, sink, wallIn, PAINT, TRIM, RUBBER, LENS } = F, back = (x, y, z) => z > 1.8, deck = (x, y, z) => z > 0.4 && y > 0.7;
  // THE DECK: the wide part, and the hump behind each seat; between the humps the valley with the small window
  const low = (p) => [p[0], p[1] - sag(p[2]), p[2]], O1 = [[-0.2, 0.862], [0.466, 0.862], [0.462, 1.05], [0.438, 1.45], [0.416, 1.9, 0.02], [0.4, 1.93], [-0.2, 1.93]], O2 = [[0.112, 0.862], [0.128, 0.755], [0.19, 0.66, 0.04], [0.28, 0.63, 0.04], [0.41, 0.636, 0.05], [0.463, 0.72, 0.05], [0.466, 0.862]];
  for (const O of [O1, O2]) { const { out, rim } = sk.cut(R(O), XZ, deck), r = rim.filter(([p, q]) => !(abs(p[2] - 0.862) < 1e-4 && abs(q[2] - 0.862) < 1e-4 && min(p[0], q[0]) > 0.111)); half.push(...wall(r, (p) => [p[0], p[1] - 0.012, p[2]], RUBBER), ...wall(push(r, (p) => [p[0], p[1] - 0.012, p[2]]), (p) => [p[0], p[1] - 0.1, p[2]], RUBBER), ...move(out, low, hi ? RUBBER : TRIM)); }
  { const { out, rim } = sk.cut(R([[-0.2, 0.475], [0.142, 0.475, 0.012], [0.118, 0.62], [0.082, 0.735, 0.02], [-0.2, 0.735]]), XZ, deck); half.push(...wall(rim, (p) => [p[0], p[1] - 0.012, p[2] - 0.006], TRIM)); (hi ? F.pane : half).push(...move(out, (p) => [p[0], p[1] - 0.008, p[2] - 0.004], LENS)); }
  // THE LAMP and the half moon below it
  { const { out, rim } = sk.cut(R(EYE), XY, back); half.push(...wall(rim, sink(0.03), RUBBER), ...night(move(out, sink(0.029), RUBBER))); }
  { const { out, rim } = sk.cut(R(MOON), XY, back), deep = (p) => [p[0] - 0.02, p[1], p[2] - 0.055]; wallIn(rim, (p) => [p[0] - p[3] * 0.008, p[1], p[2] - 0.008], deep, TRIM); half.push(...night(move(out, deep, RUBBER))); }
  // the shadow under the lip, the hollow for the plate, and the tunnel
  { const { out, rim } = sk.cut([[-0.2, 0.768], [0.424, 0.768], [0.424, 0.792], [-0.2, 0.793]], XY, back); half.push(...wall(rim, sink(0.012), RUBBER), ...night(move(out, sink(0.011), RUBBER))); }
  { const to = (p) => [p[0], p[1], p[2] - 0.014], { out, rim } = sk.cut(R([[-0.2, 0.577], [0.272, 0.57, 0.05], [0.352, 0.418, 0.012], [-0.2, 0.412]]), XY, back); half.push(...wall(rim, to, PAINT), ...move(out, to, PAINT)); }
  sk.cut(R([[-0.2, 0.03], [0.572, 0.03], [0.565, 0.2], [0.545, 0.275, 0.05], [0.46, 0.33, 0.05], [-0.2, 0.336]]), XY, back, TRIM);
  { const deep = (p) => [p[0], p[1] + 0.01, p[2] - 0.24], { out, rim } = sk.cut(R([[-0.2, 0.03], [0.545, 0.03], [0.54, 0.2], [0.52, 0.262, 0.05], [0.44, 0.314, 0.05], [-0.2, 0.32]]), XY, back); half.push(...wall(rim, deep, RUBBER), ...night(move(out, deep, RUBBER))); }
}

export function* rearIn(F) {
  const { THREE, m, sk, half, hi, some, fine, far, lin, S, R, bend, line, top, tailZ, lamps, stay, aero, PAINT, TRIM, RUBBER, METAL, TAIL, RIM, LENS } = F, on = (x, y, d) => { const p = sk.at(2, 1, abs(x), y, 0.1); return [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d]; }, UP = [0, 1, 0.3], BACK = [0, 0.1, 1], bed = (x, z) => top(x, z) - sag(z);
  // ---- on the deck: the mesh as two ways of fine threads, close by only
  if (fine) { const X0 = (z) => (z > 0.868 ? 0 : mix(0.128, 0.112, ss(0.755, 0.862, z)) + (z < 0.755 ? (0.755 - z) * 0.6 : 0)), X1 = (z) => (z > 0.8 ? mix(0.462, 0.412, ss(0.9, 1.9, z)) : z > 0.72 ? 0.46 : 0.41 + (z - 0.64) * 0.6); const thread = (f, n) => { let run = []; const flush = () => { if (run.length > 1) S((i, k) => { const [x, z, nx, nz] = run[i]; return [x + nx * 0.0016 * k, bed(x, z) + 0.0045, z + nz * 0.0016 * k]; }, run.map((_, i) => i), [-1, 1], TRIM + 0.32, UP); run = []; }; for (const t of lin(0, 1, n)) { const p = f(t), ok = p[1] > 0.66 && p[1] < 1.925 && p[0] > X0(p[1]) + 0.004 && p[0] < X1(p[1]) - 0.004 && !(p[0] < 0.14 && p[1] > 0.97 && p[1] < 1.64) && !(p[0] > 0.225 && p[0] < 0.405 && p[1] > 0.84 && p[1] < 1.47); if (ok) run.push(p); else flush(); } flush(); };
    for (let k = 0; k < 42; k++) thread((t) => [k * 0.0112 + 0.004, mix(0.63, 1.93, t), 1, 0], 27); yield; for (let k = 0; k < 74; k++) thread((t) => [0.47 * t, 0.65 + k * 0.0174, 0, 1], 13); yield; }
  // a pipe on each side, in a black housing that falls away behind it
  { const [px, py, pz] = PIPE, Z = [0.845, 0.865, 0.89, 0.93, 0.968, 0.985, 1.005, 1.022, 1.04, 1.11, 1.2, 1.32, 1.42, 1.455], w = (z) => mix(0.083, 0.07, ss(0.9, 1.45, z)) * (z < 0.86 || z > 1.45 ? 0.9 : 1), h = (z) => mix(0.002, 0.036, ss(0.845, 0.9, z)) * (1 - 0.8 * ss(0.962, 1.028, z)) + 0.008 * ss(1.04, 1.15, z) - (z > 1.45 ? 0.012 : 0), f = (z, u) => { const e = clamp((abs(u) - 0.72) / 0.28, 0, 1), x = px + u * w(z); return [x, bed(x, z) + h(z) * (1 - e * e) + 0.004, z]; };
    S(f, hi ? Z : [0.845, 0.93, 1.05, 1.2, 1.455], hi ? [-1, -0.94, -0.85, -0.72, 0, 0.72, 0.85, 0.94, 1] : [-1, -0.75, 0.75, 1], TRIM, UP);
    if (some) { const n = new THREE.Vector3(...LEAN), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), M = (d) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz).addScaledVector(n, d), q, new THREE.Vector3(1, 1, 1)), k = far(26, 10); m.mirrorX(() => { m.geo(new THREE.TorusGeometry(RP, 0.0075, far(7, 4), k).applyMatrix4(M(0)), RIM); m.geo(new THREE.CylinderGeometry(RP + 0.006, RP + 0.006, 0.09, k, 1, true).rotateX(PI / 2).applyMatrix4(M(-0.045)), TRIM); m.geo(new THREE.CircleGeometry(RP, k).applyMatrix4(M(-0.02)), RUBBER); }); }
    lamps.pipe?.push([px, py, pz]); }
  yield;
  // the ribbed cover over the middle, in two halves, with dark slots
  { const w = (z) => mix(0.1, 0.132, ss(0.985, 1.4, z)), y = (x, z) => bed(x, z) + 0.022 + 0.02 * sin(PI * clamp((z - 0.985) / 0.64, 0, 1)) - 0.012 * (x / 0.12) ** 2, Z = lin(0.985, 1.625, far(15, 5));
    S((z, u) => { const x = 0.0028 + u * (w(z) - 0.0028); return [x, y(x, z), z]; }, Z, lin(0, 1, far(6, 2)), RIM + 0.3, UP); S((z, k) => [w(z) + 0.002 * k, y(w(z), z) - 0.032 * k, z], Z, [0, 1], RIM + 0.2, [1, 0, 0]); S((x, k) => [x, y(x, 1.625) - 0.034 * k, 1.625], lin(0, w(1.625), 3), [0, 1], RIM + 0.2, BACK);
    if (some) for (const x of hi ? [0.027, 0.054, 0.081, 0.107] : [0.034, 0.085]) S((z, k) => { const e = min(1, sin(PI * clamp((z - 1.06) / 0.52, 0.02, 0.98)) * 5), X = x * (w(z) / 0.132) + 0.0078 * k * e; return [X, y(X, z) + 0.0016, z]; }, lin(1.06, 1.58, far(11, 3)), [-1, 1], RUBBER, UP); }
  if (hi) for (const x of [0.118]) S((z, k) => [x + 0.004 * k, bed(x, z) + 0.008, z], lin(1.635, 1.925, 5), [-1, 1], TRIM, UP);
  yield;
  // ---- THE LAMP: a red band round a dark heart, the lower half of it broad and ribbed
  const E = R(EYE), a_ = shrink(E, 0.005), b_ = shrink(E, 0.017), n = E.length, ring = (P, Q, d, s) => S((i, k) => { const p = P[i % n], q = Q[i % n]; return on(mix(p[0], q[0], k), mix(p[1], q[1], k), -d - 0.004 * abs(k - 0.5)); }, Array.from({ length: n + 1 }, (_, i) => i), hi ? [0, 0.5, 1] : [0, 1], s, BACK);
  ring(a_, b_, 0.006, TAIL + (hi ? 0.327 : 0.322)); if (some) { const lo = (x) => 0.674 + 0.03 * clamp((0.5 - x) / 0.05, 0, 1) ** 2; S((x, k) => on(x, lo(x) + 0.019 * k, -0.011 + 0.005 * k), lin(0.462, 0.835, far(17, 4)), [0, 1], TAIL + 0.2, BACK); S((x, k) => on(x, 0.7 + (0.033 + 0.012 * ss(0.8, 0.6, x)) * k, -0.014), lin(0.47, 0.832, far(9, 3)), [0, 1], LENS, BACK); }
  lamps.tail.push(on(0.66, 0.7, 0.02));
  // the red strip over the half moon, and the mesh in it
  S((x, k) => on(x, mix(0.578, 0.592, k), -0.01), lin(0.572, 0.848, far(9, 3)), [0, 1], TAIL + 0.08, BACK);
  if (fine) { const P = shrink(R(MOON), 0.02), box = (x, y) => { let d = 9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; d = min(d, ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)); } return d; }; for (const s of [-1, 1]) for (let k = -14; k < 46; k++) { const run = lin(0.43, 0.573, 14).map((y) => [0.5 + k * 0.0125 + s * (y - 0.5) * 0.58, y]).filter((p) => box(...p) > 0 && p[0] > 0.565); if (run.length > 1) S((i, h) => { const [x, y] = run[i], p = on(x, y, 0); return [p[0] + 0.0013 * h - 0.01, p[1], p[2] - 0.03]; }, run.map((_, i) => i), [-1, 1], TRIM + 0.2, BACK); } }
  yield;
  // the third light under the lip, the blank plate, the fog light, the fins
  m.surf((x, y) => { const p = on(x, y, -0.006); return [x, p[1], p[2]]; }, lin(-0.19, 0.19, far(9, 4)), [0.774, 0.786], TAIL + 0.1);
  { const z = tailZ(0, 0.49) - 0.004; m.box(0, 0.492, z, 0.42, 0.104, 0.012, TRIM); m.box(0, 0.492, z + 0.004, 0.4, 0.088, 0.012, RIM + 0.2); }
  m.box(0, 0.302, tailZ(0, 0.33) - 0.035, 0.27, 0.026, 0.03, RIM); m.mirrorX(() => { for (const [x, y0, y1, z0] of [[0.366, 0.1, 0.325, 1.98], [0.548, 0.098, 0.26, 1.96]]) F.plate(m, x, [[z0, 0.125], [2.18, y0], [2.268, y0 + 0.018], [2.255, y1], [z0, y1]], 0.011, RUBBER); });
  m.surf((x, t) => [x, mix(0.115, 0.31, max(0, t) ** 1.6), mix(1.93, 2.2, t)], [-0.545, 0.545], lin(0, 1, far(6, 3)), RUBBER);
  if (hi) {
    line(bend([[0.859, 0.79], [0.861, 0.7], [0.863, 0.61], [0.86, 0.54], [0.838, 0.472], [0.785, 0.42], [0.7, 0.385], [0.55, 0.367], [0.3, 0.36], [0, 0.358]], 6), 2, 1); line([[0.39, 0.613], [0.6, 0.6135], [0.86, 0.614]], 2, 1); line([[0.592, 0.17], [0.596, 0.25], [0.59, 0.325]], 2, 1, 0.004);
    line(bend([[0, 1.995], [0.3, 1.992], [0.46, 1.985], [0.53, 1.955], [0.6, 1.92], [0.72, 1.912], [0.82, 1.918]], 6), 1, 1);
  }
  yield;
  // ---- THE LIP: at rest it lies on the tail, one skin with it; it rises on two struts
  { const [, y0, z0] = F.wing, zE = (x) => 2.205 - 0.03 * (x / 0.45) ** 2 - 0.05 * max(0, (x - 0.45) / 0.33) ** 1.5, zA = (x) => 2.0 - 0.02 * (x / 0.5) ** 2, f = (X, t) => { const x = X, u = t < 1 ? t : 2 - t, z = mix(zA(abs(x)), zE(abs(x)), u), p = top(x, min(z, zE(abs(x)) - 0.018)); return [x, p + (t < 1 ? 0.0055 * ss(0, 0.1, u) + 0.004 * ss(0.8, 1, u) : -0.012) - y0, z - z0]; };
    aero.surf(f, lin(-0.735, 0.735, far(29, 9)), hi ? [0, 0.12, 0.4, 0.75, 0.995, 1.005, 1.5, 2] : [0, 0.5, 0.995, 1.005, 2], PAINT); if (hi) for (const s of [-1, 1]) F.plate(stay, s * 0.36, [[-0.06, -0.014], [0.02, -0.014], [0.0, -0.14], [-0.09, -0.14]], 0.016, TRIM); }
}
