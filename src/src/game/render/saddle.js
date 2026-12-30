// The rider in the saddle: from how he moves (../ride.js) to the joints of the man of afoot.js. What touches the machine is held: hands on the grips, feet on the pegs, hips on the seat, knees on the tank.
// Everything between is worked out, so no bone gets longer. No GL in here: test/ride.test.mjs runs all of it.
import * as THREE from 'three';
import { REST, BONES, solve } from './afoot.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const EU = new THREE.Euler(), V = new THREE.Vector3(), turned = (p = 0, y = 0, r = 0) => new THREE.Quaternion().setFromEuler(EU.set(p, y, r, 'YXZ')), spun = (q, a) => { V.set(a[0], a[1], a[2]).applyQuaternion(q); return [V.x, V.y, V.z]; };
const ARM = (BONES.upper + BONES.fore) * 0.985, FIST = len(sub(REST.fist, REST.wrist)), KNEE = 0.06, on = (p, s) => [p[0] * s, p[1], p[2]];

/**
 * How he fits one machine, worked out once. J = the joints of its rider (bikes/*.js), tank = half as wide as the tank is between his knees, top(z) = how high the machine is on the middle line,
 * G = how far he goes off at most, metres { hip, chest, head, drop, knee }
 */
export function fitOf(J, { tank = 0.15, top = null, G = {} } = {}) {
  const F = { J, tank, top, G: { hip: 0.14, chest: 0.26, head: 0.33, drop: 0.1, knee: 0.27, ...G }, hip: [0, J.hip[0], J.hip[1]], pelvis: 0, chest: 0, foot: 0 };
  // his back: the hips lie over less than the chest does, and together they bring his neck to where this machine wants it
  let best = 9; for (let c = 0.35; c > -1.6; c -= 0.01) { const N = neckOf(F.hip, c * 0.74, c), d = Math.hypot(N[1] - J.neck[0], N[2] - J.neck[1]); if (d < best) { best = d; F.chest = c; F.pelvis = c * 0.74; } }
  F.miss = best; F.fall = clamp((F.chest + 1.62) / 0.35, 0, 1); /* who lies flat already has nowhere to go down to */ const a = Math.atan2(J.ankle[1] - J.toe[1], J.ankle[2] - J.toe[2]), b = Math.atan2(REST.ankle[1] - REST.toe[1], REST.ankle[2] - REST.toe[2]); F.foot = b - a; return F;
}
const neckOf = (p, pelvis, chest) => { const w = add(p, spun(turned(pelvis), sub(REST.waist, REST.root))); return add(w, spun(turned(chest), sub(REST.neck, REST.waist))); };

/** a pose for solve(): s = the state of ride.js, lean = how far the machine lies over just now, floor(x) is not asked here */
export function poseOf(F, s, lean = 0) {
  const { J, G } = F, bow = clamp(-F.chest / 1.3, 0, 1) * (0.45 + 0.55 * clamp(s.crane, -0.8, 1)), T = { p: null, q: null, c: null, h: null, a: [], k: [], f: [], w: [], e: [] }, back = J.neck[1] > J.hip[1], free = back ? 0.25 : 1; // who leans against a seat moves little
  const off = Math.abs(s.hipX); T.p = [s.hipX * G.hip, F.hip[1] + s.hipY * free - 0.3 * G.drop * Math.min(1, off), F.hip[2] + s.hipZ * free];
  const low = G.drop * Math.min(1, Math.abs(s.chestX)) * F.fall; let up = s.pitch * free;
  // his chest goes out to the side by turning over at the waist, as far as his hips have not brought it there already
  const long = len(sub(REST.neck, REST.waist)), side = clamp((s.chestX * G.chest - s.hipX * G.hip) / long, -0.6, 0.6);
  for (let n = 0; n < 40; n++) {
    T.q = turned(F.pelvis + up * 0.8, -s.hipYaw, -s.hipRoll * 0.6); T.c = turned(F.chest + up - low * 0.6, -s.chestYaw - Math.asin(side) * Math.sin(-F.chest), -s.chestRoll - Math.asin(side) * Math.cos(F.chest)); T.h = turned(J.head.pitch * 0.6 + s.nod * 0.3 - 0.3 * bow, -s.look, s.level); /* bent forward he pushes his chin out and looks from under his brow */
    const w = add(T.p, spun(T.q, sub(REST.waist, REST.root))); let far = -9, deep = -9;
    for (let i = 0; i < 2; i++) { const S = add(w, spun(T.c, sub(on(REST.shoulder, i * 2 - 1), REST.waist))); far = Math.max(far, len(sub(on(J.hand, i * 2 - 1), S)) - ARM - FIST * 0.8); }
    if (F.top) for (const [p, r] of [[[0, 1.2, -0.06], 0.06], [[0, 1.33, -0.06], 0.065]]) { const q = add(w, spun(T.c, sub(p, REST.waist))); if (Math.abs(q[0]) < F.tank) deep = Math.max(deep, F.top(q[2]) + r - q[1]); }
    if (far > 0 && !(deep > 0.002)) { const w0 = up; up += reachBy(F, T, up, far, J); if (Math.abs(up - w0) > 1e-4) continue; } // his arms are straight: he comes up no further
    if (deep > 0.002 && far < -0.01) { up += Math.max(0.004, deep * 0.9); continue; } break; // and he lies no lower than the tank lets him
  }
  for (let i = 0; i < 2; i++) {
    const e = i * 2 - 1, open = i ? s.kneeR : s.kneeL, foot = clamp(i ? s.footR : s.footL, 0, 1), P = on(J.ankle, e), road = [e * 0.31, REST.ankle[1], mix(J.hip[1], J.ankle[2], 0.1) - 0.02];
    // from the peg to the road he swings the foot out and round the machine, never through it
    const u = ss(0, 1, foot), wide = Math.sin(Math.PI * u) * 0.09; T.a[i] = [mix(P[0], road[0], u) + e * wide, mix(P[1], road[1], u), mix(P[2], road[2], u)]; T.f[i] = turned(mix(F.foot, 0, u), -e * 0.1, 0);
    const H = add(T.p, spun(T.q, sub(on(REST.hip, e), REST.root))), aim = mix(F.tank + KNEE, Math.abs(J.knee[0]) + 0.05, u) + open * G.knee; T.k[i] = kneePole(H, T.a[i], e, aim, back);
    const grip = on(J.hand, e), w = add(T.p, spun(T.q, sub(REST.waist, REST.root))), S = add(w, spun(T.c, sub(on(REST.shoulder, e), REST.waist))); T.e[i] = unit([e * (0.75 + 0.45 * s.elbow), -0.75 + 0.5 * Math.max(0, s.elbow), 0.35]);
    let W = add(grip, [0, 0.02, FIST * 0.9]); for (let n = 0; n < 4; n++) { const d = unit(sub(grip, elbowOf(S, W, T.e[i]))); W = sub(grip, d.map((v) => v * FIST)); } T.w[i] = W;
  }
  return T;
}
/** which way his chest has to turn so that his hands reach: down if he sits up too far, up if he hangs too low */
function reachBy(F, T, up, far, J) { const w = add(T.p, spun(T.q, sub(REST.waist, REST.root))), S = add(w, spun(T.c, sub([0, REST.shoulder[1], REST.shoulder[2]], REST.waist))), r = sub(S, w), g = [0, J.hand[1] - S[1], J.hand[2] - S[2]], turn = r[1] * g[2] - r[2] * g[1]; return Math.sign(turn) * clamp(far * 0.8, 0.004, 0.05); }
function elbowOf(S, W, way) { const d = sub(W, S), D = len(d), u = unit(d), la = BONES.upper, lb = BONES.fore, L = Math.min(D, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), k = way[0] * u[0] + way[1] * u[1] + way[2] * u[2], p = unit([way[0] - u[0] * k, way[1] - u[1] * k, way[2] - u[2] * k]); return [0, 1, 2].map((j) => S[j] + u[j] * f + p[j] * g); }
/** which way a knee points so that it is that far from the middle of the machine: on the tank, or open to the inside of the bend */
function kneePole(H, A, e, aim, back) {
  const d = sub(A, H), D = len(d), u = unit(d), la = BONES.thigh, lb = BONES.shin, L = Math.min(D, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), out = unit(sub([e, 0, 0], u.map((v) => v * u[0] * e))), fro = [u[1] * out[2] - u[2] * out[1], u[2] * out[0] - u[0] * out[2], u[0] * out[1] - u[1] * out[0]], s = fro[2] < 0 || (back && fro[1] > 0) ? 1 : -1;
  const x = clamp((e * aim - H[0] - u[0] * f) / (g * out[0] || 1e-6), -0.96, 0.96), y = Math.sqrt(1 - x * x) * s; return [0, 1, 2].map((j) => out[j] * x + fro[j] * y);
}
/** the skeleton of it. Riding, nothing but his foot is near the road */
export const seated = (F, s, lean) => solve(poseOf(F, s, lean), -9);
