// STURM V8: the rear. The engine lies open under black mesh between the two humps: two pipes that look up and back, and one bright ribbed cover down the middle.
// Behind it a lip from side to side, thin red lamps under it, a half moon of mesh below each lamp, and a black tunnel under the bumper with fins. F = the kit of sturm.js.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink } from './cage.js';
import { night } from './sturm-front.js';
const ZE = 1.86, { PI, cos, sin, abs, max, min } = Math, XY = [0, 1], XZ = [0, 2];
const EYE = [[0.439, 0.765, 0.02], [0.478, 0.79, 0.022], [0.6, 0.784, 0.05], [0.7, 0.774, 0.05], [0.834, 0.749, 0.008], [0.838, 0.676, 0.008], [0.7, 0.68, 0.05], [0.54, 0.687, 0.04], [0.466, 0.706, 0.03]]; // the lamp, from behind
const CORE = [[0.516, 0.76, 0.012], [0.61, 0.76, 0.04], [0.7, 0.75, 0.04], [0.816, 0.727, 0.004], [0.816, 0.7, 0.004], [0.7, 0.71, 0.05], [0.584, 0.723, 0.03], [0.53, 0.738, 0.015]]; // the black slot in the red
const MOON = [[0.492, 0.6, 0.022], [0.515, 0.626, 0.01], [0.62, 0.634, 0.05], [0.735, 0.637, 0.05], [0.836, 0.628, 0.005], [0.834, 0.58, 0.04], [0.79, 0.495, 0.05], [0.735, 0.453, 0.05], [0.66, 0.445, 0.05], [0.585, 0.468, 0.06], [0.52, 0.535, 0.06]];
const TUNNEL = [[-0.2, 0.1], [0.556, 0.1], [0.55, 0.262, 0.03], [0.536, 0.32, 0.03], [0.506, 0.36, 0.03], [0.455, 0.377, 0.03], [-0.2, 0.378]];
const SLOT = [[0.497, 1.9, 0.02], [0.53, 1.85, 0.02], [0.63, 1.848, 0.04], [0.755, 1.9, 0.04], [0.81, 1.916, 0.004], [0.782, 1.945, 0.01], [0.63, 1.972, 0.05], [0.5, 1.965, 0.01]]; // the black slit over the lamp, from above
export const PIPE = [0.315, 1.004, 1.016], LEAN = [0, 0.74, 0.673], RP = 0.05;
/** how far the mesh lies under the skin: deep under the hoop, close to it at the tail */
const sag = (z) => 0.018 + 0.03 * (1 - ss(0.64, 0.95, z));

export function rearCut(F) {
  const { sk, half, R, hi, some, move, sink, PAINT, TRIM, RUBBER, RED, LENS } = F, back = (x, y, z) => z > 1.8, deck = (x, y, z) => z > 0.4 && y > 0.7;
  // THE DECK: the wide part, and the hump behind each seat; between the humps the valley with the small window
  const low = (p) => [p[0], p[1] - sag(p[2]), p[2]], O1 = [[-0.2, 0.862], [0.466, 0.862], [0.462, 1.05], [0.438, 1.45], [0.416, 1.9, 0.02], [0.4, 1.93], [-0.2, 1.93]], O2 = [[0.112, 0.862], [0.114, 0.755], [0.182, 0.66, 0.04], [0.28, 0.63, 0.04], [0.41, 0.636, 0.05], [0.463, 0.72, 0.05], [0.466, 0.862]];
  for (const O of [O1, O2]) { const { out, rim } = sk.cut(R(O), XZ, deck), r = rim.filter(([p, q]) => !(abs(p[2] - 0.862) < 1e-4 && abs(q[2] - 0.862) < 1e-4 && min(p[0], q[0]) > 0.111)); half.push(...wall(r, (p) => [p[0], p[1] - 0.012, p[2]], RUBBER), ...wall(push(r, (p) => [p[0], p[1] - 0.012, p[2]]), (p) => [p[0], p[1] - 0.1, p[2]], RUBBER), ...move(out, low, hi ? RUBBER : TRIM)); }
  { const { out, rim } = sk.cut(R([[-0.2, 0.488], [0.134, 0.488, 0.01], [0.066, 0.66, 0.02], [-0.2, 0.66]]), XZ, deck); half.push(...wall(rim, (p) => [p[0], p[1] - 0.02, p[2] - 0.01], TRIM)); (hi ? F.pane : half).push(...move(out, (p) => [p[0], p[1] - 0.016, p[2] - 0.008], LENS)); }
  // THE LAMP: a dark gap, a red shell 8 mm under the skin, and in it a black slot 4 cm deep with red walls
  const again = (T) => { const k = Object.create(Object.getPrototypeOf(sk)); k.t = T; k.all = T; k.bins = {}; return k; };
  { const { out, rim } = sk.cut(R(EYE), XY, back), shell = again(move(out, sink(0.008))); half.push(...wall(rim, sink(0.02), RUBBER + 0.2)); if (some) { const { out: core, rim: r2 } = shell.cut(R(CORE), XY, () => true), deep = (p) => [p[0], p[1] - 0.004, p[2] - 0.04]; half.push(...wall(r2, deep, RUBBER + 0.3), ...night(move(core, deep, RUBBER))); } half.push(...shell.t.map(([a, b, d]) => [a, b, d, RED])); }
  // the slit over it, and the half moon below it: the paint turns in, a black dish falls 5 cm to the mesh
  if (some) { const { out, rim } = sk.cut(R(SLOT), XZ, (x, y, z) => z > 1.75 && y > 0.7), deep = (p) => [p[0], p[1] - 0.035, p[2] - 0.01]; half.push(...wall(rim, deep, RUBBER + 0.2), ...night(move(out, deep, RUBBER))); }
  { const { out, rim } = sk.cut(R(MOON), XY, back), lip = (p) => [p[0] - p[3] * 0.006, p[1] - p[4] * 0.006, p[2] - 0.006], deep = (p) => [mix(0.735, p[0], 0.8), mix(0.575, p[1], 0.82), p[2] - 0.055 + 0.25 * (p[0] - mix(0.735, p[0], 0.8))]; if (hi) half.push(...wall(rim, lip, PAINT)); half.push(...wall(push(rim, hi ? lip : (p) => p.slice(0, 3)).map((r, i) => [r[0], r[1], r[2], rim[i]]), (q) => [mix(0.735, q[0], 0.8), mix(0.575, q[1], 0.82), q[2] - 0.049 + 0.25 * (q[0] - mix(0.735, q[0], 0.8))], RUBBER), ...night(move(out, deep, RUBBER))); }
  // the hollow for the plate, 3 cm deep under its upper edge and running out below
  { const to = (p) => [p[0], p[1], p[2] - 0.005 - 0.03 * ss(0.42, 0.6, p[1])], { out, rim } = sk.cut(R([[-0.2, 0.607], [0.285, 0.602, 0.05], [0.375, 0.43, 0.02], [-0.2, 0.42]]), XY, back), M = new Map(), g = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...to(p), p[3] * 0.4, 0.17, 0.98])); return r; }; half.push(...wall(rim, to, PAINT), ...out.map(([a, b, d]) => [g(a), g(b), g(d), PAINT])); }
  // the tunnel: a black frame round it, then the dark
  sk.cut(R(TUNNEL), XY, back, TRIM);
  { const deep = (p) => [p[0], p[1] - 0.02, p[2] - 0.3], { out, rim } = sk.cut(R([[-0.2, 0.1], [0.54, 0.1], [0.533, 0.26, 0.03], [0.52, 0.31, 0.03], [0.493, 0.344, 0.03], [0.45, 0.358, 0.03], [-0.2, 0.359]]), XY, back); half.push(...wall(rim, deep, RUBBER + 0.3), ...night(move(out, deep, RUBBER))); }
}

export function* rearIn(F) {
  const { THREE, m, sk, half, hi, some, fine, far, lin, S, R, bend, line, top, tailZ, lamps, stay, aero, TRIM, RUBBER, METAL, TAIL, RED, RIM, PAINT } = F, on = (x, y, d) => { const p = sk.at(2, 1, abs(x), y, 0.1); return [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d]; }, UP = [0, 1, 0.3], BACK = [0, 0.1, 1], bed = (x, z) => top(x, z) - sag(z);
  // ---- on the deck: the mesh as two ways of fine threads, close by only
  if (fine) { const X0 = (z) => (z > 0.868 ? 0 : mix(0.114, 0.112, ss(0.755, 0.862, z)) + (z < 0.755 ? (0.755 - z) * 0.6 : 0)), X1 = (z) => (z > 0.8 ? mix(0.462, 0.412, ss(0.9, 1.9, z)) : z > 0.72 ? 0.46 : 0.41 + (z - 0.64) * 0.6); const thread = (f, n) => { let run = []; const flush = () => { if (run.length > 1) S((i, k) => { const [x, z, nx, nz] = run[i]; return [x + nx * 0.0016 * k, bed(x, z) + 0.0045, z + nz * 0.0016 * k]; }, run.map((_, i) => i), [-1, 1], METAL + 0.22, UP); run = []; }; for (const t of lin(0, 1, n)) { const p = f(t), ok = p[1] > 0.66 && p[1] < 1.925 && p[0] > X0(p[1]) + 0.004 && p[0] < X1(p[1]) - 0.004 && !(p[0] < 0.14 && p[1] > 0.97 && p[1] < 1.64) && !(p[0] > 0.225 && p[0] < 0.405 && p[1] > 0.84 && p[1] < 1.47); if (ok) run.push(p); else flush(); } flush(); };
    for (let k = 0; k < 42; k++) thread((t) => [k * 0.0112 + 0.004, mix(0.63, 1.93, t), 1, 0], 18); yield; for (let k = 0; k < 74; k++) thread((t) => [0.47 * t, 0.65 + k * 0.0174, 0, 1], 9); yield; }
  // a pipe on each side, in a black housing that falls away behind it
  { const [px, py, pz] = PIPE, Z = [0.845, 0.865, 0.89, 0.93, 0.968, 0.985, 1.005, 1.022, 1.04, 1.11, 1.2, 1.32, 1.42, 1.455], w = (z) => mix(0.09, 0.064, ss(0.95, 1.45, z)) * (z < 0.86 || z > 1.45 ? 0.9 : 1), h = (z) => mix(0.002, 0.036, ss(0.845, 0.9, z)) * (1 - 0.97 * ss(0.94, 1.0, z)) + 0.008 * ss(1.09, 1.2, z) - (z > 1.45 ? 0.012 : 0), f = (z, u) => { const e = clamp((abs(u) - 0.72) / 0.28, 0, 1), x = px + u * w(z); return [x, bed(x, z) + h(z) * (1 - e * e) + 0.004, z]; };
    S(f, hi ? Z : [0.845, 0.93, 1.05, 1.2, 1.455], hi ? [-1, -0.94, -0.85, -0.72, 0, 0.72, 0.85, 0.94, 1] : [-1, -0.75, 0.75, 1], TRIM, UP);
    if (some) { const n = new THREE.Vector3(...LEAN), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), M = (d) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz).addScaledVector(n, d), q, new THREE.Vector3(1, 1, 1)), k = far(26, 10); m.mirrorX(() => { const tube = (rows, slot) => m.geo(new THREE.LatheGeometry(rows.map(([r, d]) => new THREE.Vector2(r, d)), k).rotateX(PI / 2).applyMatrix4(M(0)), slot); tube([[RP + 0.0095, -0.1], [RP + 0.0095, -0.004]], TRIM); tube([[RP + 0.0095, -0.006], [RP + 0.007, 0.0015], [RP, 0.002], [RP - 0.003, -0.004]], RIM); m.geo(new THREE.CylinderGeometry(RP - 0.003, RP - 0.004, 0.06, k, 1, true).scale(-1, 1, 1).rotateX(PI / 2).applyMatrix4(M(-0.034)), RUBBER + 0.3); m.geo(new THREE.CircleGeometry(RP, k).applyMatrix4(M(-0.06)), RUBBER + 0.3); }); }
    lamps.pipe?.push([px, py, pz]); }
  yield;
  // the ribbed cover over the middle, in two halves, with dark slots
  { const w = (z) => mix(0.1, 0.132, ss(0.985, 1.4, z)), y = (x, z) => bed(x, z) + 0.014 + 0.018 * sin(PI * clamp((z - 0.985) / 0.64, 0, 1)) - 0.012 * (x / 0.12) ** 2, Z = lin(0.985, 1.625, far(15, 5));
    S((z, u) => { const x = 0.0028 + u * (w(z) - 0.0028); return [x, y(x, z), z]; }, Z, lin(0, 1, far(6, 2)), RIM + 0.3, UP); S((z, k) => [w(z) + 0.002 * k, y(w(z), z) - 0.032 * k, z], Z, [0, 1], RIM + 0.2, [1, 0, 0]); S((x, k) => [x, y(x, 1.625) - 0.034 * k, 1.625], lin(0, w(1.625), 3), [0, 1], RIM + 0.2, BACK);
    if (some) for (const x of hi ? [0.027, 0.054, 0.081, 0.107] : [0.034, 0.085]) S((z, k) => { const e = min(1, sin(PI * clamp((z - 1.06) / 0.52, 0.02, 0.98)) * 5), X = x * (w(z) / 0.132) + 0.0078 * k * e; return [X, y(X, z) + 0.0016, z]; }, lin(1.06, 1.58, far(11, 3)), [-1, 1], RUBBER, UP); }
  if (hi) for (const x of [0.118]) S((z, k) => [x + 0.004 * k, bed(x, z) + 0.008, z], lin(1.635, 1.925, 5), [-1, 1], TRIM, UP);
  yield;
  // ---- THE LAMP: one bright red line round the shell, one round the slot, and ribs in the lower half
  const E = R(EYE), H = R(CORE), n = E.length, ring = (P, Q, d, s) => S((i, k) => { const N = P.length, p = P[i % N], q = Q[i % N]; return on(mix(p[0], q[0], k), mix(p[1], q[1], k), -d); }, Array.from({ length: P.length + 1 }, (_, i) => i), [0, 1], s, BACK);
  ring(shrink(E, 0.009), shrink(E, hi ? 0.014 : 0.017), 0.0065, TAIL + 0.31); if (hi) ring(shrink(H, -0.008), shrink(H, -0.003), 0.007, RED + 0.33);
  if (some) S((x, k) => on(x, mix(0.6945 + 0.02 * clamp((0.54 - x) / 0.07, 0, 1), mix(0.729, 0.7, ss(0.58, 0.8, x)), k), -0.0068), lin(0.53, 0.815, far(13, 4)), [0, 1], RED + 0.33, BACK);
  if (fine) for (let i = 0; i < 15; i++) { const x = 0.55 + i * 0.0178; S((y, k) => on(x + (y - 0.7) * 0.5 + 0.0012 * k, y, -0.0062), [0.6955, mix(0.728, 0.701, ss(0.58, 0.8, x))], [-1, 1], RED + 0.3, BACK); }
  lamps.tail.push(on(0.66, 0.72, 0.02)); void n;
  // the red strip over the half moon, and the mesh in it
  S((x, k) => { const p = on(x, mix(0.609, 0.629, k), 0); return [p[0], p[1], p[2] - 0.012 - 0.006 * (1 - k)]; }, lin(0.6, 0.83, far(9, 3)), [0, 1], RED, BACK);
  if (fine) { const P = shrink(R(MOON), 0.03), box = (x, y) => { let d = 9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; d = min(d, ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * TURN / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)); } return d; }, TURN = P.reduce((v, p, i) => { const q = P[(i + 1) % P.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? -1 : 1; for (const s of [-1, 1]) for (let k = -14; k < 46; k++) { const run = lin(0.44, 0.61, 8).map((y) => [0.5 + k * 0.0115 + s * (y - 0.5) * 0.58, y]).filter((p) => box(...p) > 0 && p[0] > 0.59); if (run.length > 1) S((i, h) => { const [x, y] = run[i], p = on(x, y, 0); return [p[0] + 0.0011 * h - 0.012, p[1], p[2] - 0.045]; }, run.map((_, i) => i), [-1, 1], METAL + 0.27, BACK); } }
  // the slim red marker on the flank, in front of the lamp
  if (some) S((z, k) => { const t = (z - 1.79) / 0.14, p = sk.at(0, 1, mix(mix(0.621, 0.644, t), mix(0.644, 0.657, t), k), z + 0.012 * (1 - k) * (1 - t), 0.1); return [p[0] + p[3] * 0.0014, p[1] + p[4] * 0.0014, p[2] + p[5] * 0.0014]; }, lin(1.79, 1.93, far(7, 3)), [0, 1], RED, [1, 0, 0]);
  yield;
  const fin = (M, x, pts, th, slot) => { const s0 = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), e = new THREE.ExtrudeGeometry(s0, { depth: th, bevelEnabled: false }), q = e.attributes.position, v = e.attributes.normal, P = [], N = [], I = []; for (let i = 0; i < q.count; i++) { P.push(q.getZ(i) + x - th / 2, q.getY(i), q.getX(i)); N.push(v.getZ(i), v.getY(i), v.getX(i)); if (i % 3 === 2) I.push(i - 2, i, i - 1); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setIndex(I); M.geo(o, slot); };
  // the third light under the blade, the blank plate, the fog light, the fins
  m.surf((x, y) => { const p = on(x, y, 0.001); return [x, p[1], p[2]]; }, lin(-0.19, 0.19, far(9, 4)), [0.784, 0.791], RED + 0.3);
  { const z = tailZ(0, 0.46) - 0.014; m.box(0, 0.51, z, 0.42, 0.112, 0.012, TRIM); m.box(0, 0.51, z + 0.004, 0.408, 0.1, 0.012, METAL + 0.2); }
  { const z = tailZ(0, 0.4); m.box(0, 0.327, z - 0.012, 0.27, 0.026, 0.05, TRIM); m.box(0, 0.327, z + 0.0145, 0.25, 0.017, 0.006, RIM + 0.36); if (hi) fin(m, 0, [[2.2, 0.32], [2.33, 0.315], [2.324, 0.246], [2.302, 0.18], [2.2, 0.2]], 0.022, TRIM); m.box(0, 0.262, z - 0.075, 0.745, 0.012, 0.1, RUBBER); }
  m.mirrorX(() => { fin(m, 0.373, [[2.0, 0.24], [2.262, 0.215], [2.275, 0.345], [2.0, 0.345]], 0.011, TRIM); fin(m, 0.543, [[2.0, 0.235], [2.16, 0.2], [2.218, 0.197], [2.238, 0.31], [2.0, 0.34]], 0.012, TRIM); });
if (some) { const up = [[0.549, 0.352, 2.226], [0.585, 0.345, 2.214], [0.64, 0.337, 2.182], [0.71, 0.328, 2.13]], lo = [[0.556, 0.232, 2.168], [0.566, 0.226, 2.166], [0.586, 0.238, 2.15], [0.66, 0.3, 2.09]]; S((i, k) => [0, 1, 2].map((d) => mix(up[i][d], lo[i][d], k) + (d === 2 ? 0.008 * sin(PI * k) : 0)), [0, 1, 2, 3], hi ? [0, 0.3, 0.7, 1] : [0, 1], PAINT, [0.3, -0.2, 1]); S((i, k) => [lo[i][0], lo[i][1] + 0.05 * k, mix(lo[i][2], 1.98, k)], [0, 1, 2, 3], [0, 1], PAINT, [0.3, -1, 0]); } // the painted corner that points down beside the tunnel
  m.surf((x, t) => [x, mix(0.115, 0.34, max(0, t) ** 1.5), mix(ZE, 2.22, t)], [-0.54, 0.54], lin(0, 1, far(7, 3)), RUBBER + 0.2);
  void line; void bend;
  yield;
  // ---- THE BLADE: over the full width. At rest it closes the tail, one skin with it; it rises on two struts
  { const [, y0, z0] = F.wing, zE = (x) => 2.196 - 0.05 * (x / 0.5) ** 2 - 0.085 * max(0, (x - 0.5) / 0.32) ** 1.6, zA = (x) => (x < 0.56 ? 1.872 - 0.05 * (x / 0.56) ** 3 : mix(1.822, 1.905, ss(0.56, 0.84, x))), yE = (x) => 0.824 - 0.03 * (x / 0.82) ** 4, X = [0, 0.14, 0.28, 0.42, 0.54, 0.62, 0.7, 0.77, 0.82, 0.842], W = hi ? X : some ? [0, 0.3, 0.55, 0.72, 0.842] : [0, 0.55, 0.842];
    const f = (x_, t) => { const x = abs(x_), u = t < 1 ? t : 2 - t, z = mix(zA(x), zE(x), u), a = top(x, zA(x)) + 0.002, y = mix(a, yE(x), ss(0, 1, u) * 0.6 + u * 0.4) + 0.006 * sin(PI * u); return [x_, (t < 1 ? y : y - 0.004 - 0.02 * max(0, sin(PI * clamp(u * 1.02, 0, 1))) ** 0.7) - y0, z - z0]; };
    aero.surf(f, [...W.slice(1).reverse().map((x) => -x), ...W], hi ? [0, 0.08, 0.25, 0.5, 0.75, 0.92, 0.998, 1.002, 1.15, 1.5, 1.85, 2] : [0, 0.5, 0.995, 1.005, 1.5, 2], PAINT); if (hi) for (const s of [-1, 1]) fin(stay, s * 0.37, [[-0.14, -0.014], [-0.02, -0.014], [-0.03, -0.16], [-0.15, -0.16]], 0.02, TRIM); }
}
