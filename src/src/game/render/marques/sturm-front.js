// STURM V8: the front. Two lamps that lie back in the wings like dark drops with four points of light in their clear end, a wide mouth low in the middle, bent up at both
// ends into one black lip that runs round to the wheels, and a slatted intake in each corner. F = the kit of sturm.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink } from './cage.js';
const { PI, cos, sin, abs, sign } = Math;
/** the floor of a hole looks down, away from the light: so it is black by day as well */
export const night = (T) => T.map(([a, b, d, s]) => [...[a, b, d].map((p) => [p[0], p[1], p[2], 0, -0.95, -0.3]), s]);
/** where a level line enters and leaves a convex outline */
export const across = (P, y) => { let a = 9, b = -9; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); a = Math.min(a, x); b = Math.max(b, x); } }); return [a, b]; };

const XY = [0, 1], XZ = [0, 2], ZY = [2, 1];
const LAMP = [[0.566, -2.075, 0.02], [0.588, -1.95, 0.05], [0.64, -1.825, 0.06], [0.71, -1.735, 0.05], [0.79, -1.7, 0.03], [0.842, -1.718, 0.04], [0.843, -1.82, 0.06], [0.79, -1.95, 0.08], [0.69, -2.045, 0.05], [0.6, -2.088, 0.03]]; // from above
const CORNER = [[0.388, 0.362, 0.02], [0.41, 0.394, 0.02], [0.77, 0.41, 0.03], [0.803, 0.37, 0.05], [0.762, 0.245, 0.06], [0.7, 0.197, 0.04], [0.58, 0.19, 0.04], [0.49, 0.212, 0.05]]; // from ahead
const EYE = [0.738, 0.624]; // the middle of the four points, from ahead

export function frontCut(F) {
  const { sk, half, R, hi, some, move, sink, wallIn, PAINT, TRIM, RUBBER, LENS } = F, nose = (x, y, z) => z < -1.95, ahead = (x, y, z) => z < -1.6;
  // the black lip: level round to the wheel, and up and over the mouth
  sk.cut([[-0.2, 0.04], [0.99, 0.04], [0.99, 0.156], [-0.2, 0.156]], XY, ahead, TRIM);
  sk.cut([[-0.2, 0.156], [0.466, 0.156], [0.345, 0.283], [0.31, 0.294], [-0.2, 0.294]], XY, nose, TRIM);
  { const deep = (p) => [p[0], p[1] - 0.012, p[2] + 0.17], { out, rim } = sk.cut(R([[-0.2, 0.172], [0.402, 0.172, 0.02], [0.305, 0.266, 0.03], [-0.2, 0.266]]), XY, nose); half.push(...wall(rim, deep, RUBBER), ...night(move(out, deep, RUBBER))); }
  // the corners: the paint rolls in over a small edge, then a deep dark box
  { const deep = (p) => [p[0] - 0.05 * clamp(p[0] - 0.4, 0, 1), p[1], p[2] + 0.15], { out, rim } = sk.cut(R(CORNER), XY, ahead); wallIn(rim, (p) => [p[0] - p[3] * 0.008, p[1], p[2] + 0.012], deep); half.push(...night(move(out, deep, RUBBER))); }
  // the lamps: a black drop, sunk in one step
  { const { out, rim } = sk.cut(R(LAMP), XZ, (x, y, z) => z < -1.6 && x > 0.5 && y > 0.42); half.push(...wall(rim, sink(0.024), TRIM), ...move(out, sink(0.015), LENS)); }
  // the slit of the side marker, and the seam from the lamp to the wheel
  if (some) sk.cut([[-1.775, 0.581], [-1.6, 0.581], [-1.6, 0.552], [-1.735, 0.552]], ZY, (x) => x > 0.8, hi ? RUBBER : TRIM);
}

export function frontIn(F) {
  const { THREE, m, sk, half, hi, some, fine, far, lin, S, R, lamps, line, noseZ, HEAD, DRL, RIM, TRIM, METAL, RUBBER, LENS } = F, FRONT = [0, 0.2, -1];
  // the slats of the corners, and the fin that stands behind them
  const P = R(CORNER); if (some) for (const y of hi ? [0.236, 0.277, 0.318, 0.359] : [0.27, 0.33]) { const [a, b] = across(P, y); S((x, k) => { const z = noseZ(x, y) + 0.022; return [[x, y + 0.006, z], [x, y - 0.007, z - 0.004], [x, y - 0.011, z + 0.05]][Math.round(k)]; }, lin(a + 0.004, b - 0.004, far(9, 3)), [0, 1, 2], TRIM + 0.2, FRONT); }
  if (hi) for (const x of [0.555, 0.695]) S((y, k) => [x + 0.006 * k, y, noseZ(x, y) + 0.05], lin(0.2, 0.395, 4), [-1, 1], TRIM, FRONT);
  // one blade across the mouth, and the splitter: a thin edge under the lip, from the middle round to the wheel
  S((x, k) => [x, 0.213 - 0.012 * k, noseZ(min(x, 0.36), 0.2) + 0.03 + 0.03 * k], lin(0, 0.35, far(7, 3)), [0, 1], RUBBER, FRONT);
  // the clear end of the drop: a bright plate over its rear half, along the lamp's own long axis, and four points of light in it, each in a black cup with a white ring
  const L0 = [0.583, -2.085], L1 = [0.822, -1.703], ax = L1[0] - L0[0], az = L1[1] - L0[1], O = R(LAMP).map(([x, z]) => { const n = ax * ax + az * az, dx = x - L0[0], dz = z - L0[1]; return [(dx * az - dz * ax) / n, (dx * ax + dz * az) / n]; }), T0 = min(...O.map((p) => p[1])) + 0.004, T1 = Math.max(...O.map((p) => p[1])) - 0.004, in_ = (t) => across(O, t); // the outline in the lamp's own two directions: across it, along it
  const on = (t, v, d, e = 0.93) => { const [a, b] = in_((t = clamp(t, T0, T1))), u = mix((a + b) / 2, v < 0 ? a : b, abs(v) * e), p = sk.at(1, 1, L0[0] + ax * t + az * u, L0[1] + az * t - ax * u, 0.1); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; }, SKY = [0.2, 1, -0.6];
  S((t, v) => on(t + 0.045 * v, v, 0.0125), lin(0.41, 0.955, far(13, 4)), lin(-1, 1, far(7, 3)), some ? METAL + 0.36 : HEAD, SKY);
  if (some) { for (const [t, v] of [[0.56, -0.37], [0.61, 0.4], [0.785, -0.37], [0.825, 0.38]]) { const c = on(t, v, 0.0125), q = sk.at(1, 1, c[0], c[2], 0.1), n = new THREE.Vector3(q[3] * 0.6 + 0.1, q[4] * 0.6 + 0.12, q[5] * 0.6 - 0.62).normalize(), M = new THREE.Matrix4().compose(new THREE.Vector3(c[0], c[1], c[2]).addScaledVector(n, 0.004), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1)), k = far(20, 8), ring = (a, b, z, s) => m.geo(new THREE.RingGeometry(a, b, k, 1).translate(0, 0, z).applyMatrix4(M), s); m.mirrorX(() => { ring(0.025, 0.0295, -0.001, RUBBER); ring(0.0205, 0.025, 0.0012, DRL); ring(0.0148, 0.0205, 0, RUBBER); m.geo(new THREE.CircleGeometry(0.015, k).translate(0, 0, 0.0008).applyMatrix4(M), HEAD); }); }
    if (hi) S((t, k) => on(t, 0.02 + 0.05 * k, 0.0105), lin(0.5, 0.92, 7), [-1, 1], RIM, SKY);
    // a bright guide along the lower edge of the dark part
    S((t, k) => { const x = mix(0.606, 0.69, t), z = mix(-2.064, -2.024, t) + 0.009 * k * sin(PI * clamp(t + 0.08, 0, 1)), p = sk.at(1, 1, x, z, 0.1); return [p[0] - p[3] * 0.011, p[1] - p[4] * 0.011, p[2] - p[5] * 0.011]; }, lin(0, 1, far(9, 3)), [0, 1], RIM + 0.2, [0, 1, -0.5]);
  }
  lamps.head.push([EYE[0], EYE[1], noseZ(...EYE) + 0.02]);
  if (hi) S((z, k) => { const p = sk.at(0, 1, 0.559 + 0.014 * k, z, 0.1); return [p[0] + 0.0015, p[1], p[2]]; }, lin(-1.725, -1.65, 5), [0, 1], RIM, [1, 0, 0]);
}
const { min } = Math; void ss; void push; void shrink;
