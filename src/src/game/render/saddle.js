// The rider in the saddle: from how he moves (../ride.js) to the joints of the man of afoot.js. What touches the machine is held: hands on the grips, feet on the pegs, hips on the seat, knees on the tank.
// Everything between is worked out, so no bone gets longer. No GL in here: test/ride.test.mjs runs all of it.
import { press, easing, dive, back } from './suit/press.js'; import { laid } from './suit/ribbon.js';
import * as THREE from 'three';
import { REST, BONES, dressed } from './afoot.js';
import { createRide } from '../ride.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Every picture asks for every rider, so nothing here is made anew: places and turns are borrowed from a drawer and handed back when the next rider is worked out. What has to last is copied (kept).
const VS = [], QS = []; let iv = 0, iq = 0; const fresh = () => { iv = iq = 0; }, vec = (x, y, z) => { const o = VS[iv] || (VS[iv] = [0.5, 0.5, 0.5]); iv++; o[0] = x; o[1] = y; o[2] = z; return o; }, quat = () => { const q = QS[iq] || (QS[iq] = new THREE.Quaternion()); iq++; return q; };
const add = (a, b) => vec(a[0] + b[0], a[1] + b[1], a[2] + b[2]), sub = (a, b) => vec(a[0] - b[0], a[1] - b[1], a[2] - b[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), unit = (a) => { const l = len(a) || 1; return vec(a[0] / l, a[1] / l, a[2] / l); };
/** a + b * k */
const past = (a, b, k) => vec(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k);
const EU = new THREE.Euler(), V = new THREE.Vector3(), MM = new THREE.Matrix4(), turned = (p = 0, y = 0, r = 0) => quat().setFromEuler(EU.set(p, y, r, 'YXZ')), spun = (q, a) => { V.set(a[0], a[1], a[2]).applyQuaternion(q); return vec(V.x, V.y, V.z); }, half = (a, b, t = 0.5) => quat().slerpQuaternions(a, b, t);
const ARM = (BONES.upper + BONES.fore) * 0.985, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), FIST = gap(REST.fist, REST.wrist), KNEE = 0.06, on = (p, s) => vec(p[0] * s, p[1], p[2]);
const off_ = (a, b) => a.map((v, i) => v - b[i]), side_ = (p, s) => [p[0] * s, p[1], p[2]], both = (a, b) => [-1, 1].map((s) => off_(side_(REST[a], s), side_(REST[b], s))), WAIST = off_(REST.waist, REST.root), NECK = off_(REST.neck, REST.waist), SHOULDER = both('shoulder', 'waist'), HIP = both('hip', 'root'), FISTS = both('fist', 'wrist'), BALLS = both('ball', 'ankle'), LOW = [[0, 1.12, -0.105], [0, 1.22, -0.114], [0, 1.32, -0.117], [0, 1.42, -0.095]].map((q) => off_(q, REST.waist)) /* the front of him */, SEAT = [[0, 0.822, 0], [0, 0.85, 0.075], [0, 0.89, 0.122], [0, 0.94, 0.134]].map((q) => off_(q, REST.root)) /* what he sits on */;
/** from the root of his neck to the middle of his helmet. In the saddle the head hangs forward from between the shoulders, it does not stand on them */
const HEAD = [0, 0.142, -0.048];
/** how far his chest leans forward when he waits, radians */
const UPRIGHT = -0.24;

/** the ball of the foot stands on the peg and the heel is up, radians */
const HEEL = -0.35;

/**
 * How he fits one machine, worked out once. J = the joints of its rider (bikes/*.js), tank = half as wide as the tank is between his knees, top = [z, y] how high seat and tank are on the middle line, as drawn,
 * G = how far he goes off at most, metres { hip, chest, head, drop, knee }, deep = he sits or lies in the machine and not on it: his boots stay on their rests however far it leans. trunk = [y and z of his hips, how far hips and chest lean back] for who has a back rest, road = [x, z] of the ankle when he has a foot down, back = how far he can push himself back before the step of the seat stops him, peg = the middle of the drawn peg, on top: there the ball of his foot stands
 * lies = he lies in it on his belly: { mood(s, out) = what of the state of ride.js he can do there, give = the share of his pelvis when the chest comes up, rest = where his hands lie while he waits, face (beside lies, for a finished body) = [up, ahead, radians, least, low]: how much higher and further out he holds his head, how much more he looks up, how far up he looks at least, and how low his neck may come (metres): with a whole helmet on his chin would lie in the hood }
 */
export function fitOf(J, { tank = 0.15, top = null, G = {}, own = false, deep = own, trunk = null, road = null, peg = null, back = 0.09, lies = null, sink = 0 } = {}) {
  const F = { J, tank, sink, top: top && heightOf(top), deep, lies, give: lies ? lies.give : 0.8, G: { hip: 0.14, chest: 0.26, head: 0.33, drop: 0.1, knee: 0.27, ...G }, hip: [0, J.hip[0], J.hip[1]], pelvis: 0, chest: 0, foot: 0 };
  // his back: the hips lie over less than the chest does, and together they bring his neck to where this machine wants it
  let best = 9; for (let c = 0.35; c > -1.6; c -= 0.01) { fresh(); const N = neckOf(F.hip, c * 0.74, c), d = Math.hypot(N[1] - J.neck[0], N[2] - J.neck[1]); if (d < best) { best = d; F.chest = c; F.pelvis = c * 0.74; } }
  if (trunk) { F.hip = [0, trunk[0], trunk[1]]; F.pelvis = trunk[2]; F.chest = trunk[3]; }
  if (top) { let z = 0.35; while (z < 0.6 && F.top(z) < F.top(0.35) + 0.06) z += 0.005; F.hip[2] = Math.min(F.hip[2], z - 0.11); } // in front of the step at the back of the seat
  F.front = -0.2; F.back = back; if (top) { let z = 0.35; while (z > 0 && F.top(z) < F.top(0.35) + 0.035) z -= 0.005; F.front = Math.min(0, z + 0.15 - F.hip[2]); } /* how far he may slide up to the tank */
  F.peg = peg; F.road = road || (top ? [0.285, F.hip[2] - 0.093] : [0.3, F.hip[2] - 0.17]); F.miss = best; F.fall = clamp((F.chest + 1.62) / 0.35, 0, 1); /* who lies flat already has nowhere to go down to */ const a = Math.atan2(J.ankle[1] - J.toe[1], J.ankle[2] - J.toe[2]), b = Math.atan2(REST.ankle[1] - REST.toe[1], REST.ankle[2] - REST.toe[2]); F.foot = b - a; F.heel = J.neck[1] > J.hip[1] ? F.foot : Math.min(F.foot, HEEL); F.upright = UPRIGHT - (top ? 0.09 : 0) - F.chest; return F;
}
const heightOf = (L) => (z) => { let i = 0; while (i < L.length - 2 && z > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]]; return mix(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); };
const neckOf = (p, pelvis, chest) => { return add(add(p, spun(turned(pelvis), WAIST)), spun(turned(chest), NECK)); };

const MOOD = {}, HOLD = [0.5, 0.5, 0.5], T = { up: 0, p: [0.5, 0.5, 0.5], q: new THREE.Quaternion(), c: new THREE.Quaternion(), h: new THREE.Quaternion(), a: [null, null], k: [null, null], f: [null, null], w: [null, null], e: [null, null] };
/** a pose: s = the state of ride.js, lean = how far the machine lies over just now, m and q = how much of his body and of his knees he may put out to the side. Lent: it lasts till the next one */
function poseOf(F, s, lean, m, q, lift = 0) {
  if (F.lies) s = F.lies.mood(s, MOOD); T.up = F.lies?.face ? 1 - s.stand : 0; const hold = F.lies ? HOLD : F.J.hand; if (F.lies) for (let n = 0; n < 3; n++) HOLD[n] = mix(F.J.hand[n], F.lies.rest[n], s.stand);
  const { J, G } = F, cl = Math.cos(lean), sl = Math.sin(lean), bow = clamp(-F.chest / 1.3, 0, 1) * (0.45 + 0.55 * clamp(s.crane, -0.8, 1)), back = J.neck[1] > J.hip[1], free = back ? 0 : 1, m_ = back ? 0.3 : 1; // who leans against a seat stays in it: only his shoulders come forward a little, and his head turns
  fresh(); const hipX = s.hipX * m, chestX = s.chestX * m, elbow = s.elbow * m; T.p[0] = hipX * G.hip; T.p[1] = F.hip[1] + s.hipY * free + (F.top ? 0.02 : -0.3 * G.drop) * Math.min(1, Math.abs(hipX)); T.p[2] = F.hip[2] + (s.hipZ > 0 ? F.back * (1 - Math.exp(-s.hipZ / F.back)) : Math.max(s.hipZ, F.front)) * free + (F.top ? 0.033 : 0) * Math.min(1, Math.abs(hipX)); const sit = T.p[1];
  // waiting he leans over to the foot he has on the road. At ease the hand on that side lies on his thigh and the other one on the tank, so he can sit up
  const by = s.footL > s.footR ? 0 : 1, ease = back ? 0 : s.ease, tilt = back ? 0 : s.stand * (by * 2 - 1); T.p[0] += (F.top ? 0.115 : F.lies ? 0.035 : 0.05) * tilt + (s.sway || 0) * 0.03 * ease;
  const low = G.drop * Math.min(1, Math.abs(chestX)) * F.fall; let up = back ? (0.05 - Math.sqrt(s.pitch * s.pitch + 0.0025)) * 0.65 * (1 - s.stand) : mix(s.pitch, F.upright - (F.lies ? 0.28 * s.ease : 0) /* at ease he leans forward on his hand */, s.stand);
  // his chest goes out to the side by turning over at the waist, as far as his hips have not brought it there already
  const side = clamp((chestX * G.chest - hipX * G.hip) / len(NECK), -0.6, 0.6), iv0 = iv, iq0 = iq; let w = null;
  for (let n = 0; n < 40; n++) {
    iv = iv0; iq = iq0; T.q.copy(turned(F.pelvis + (back ? 0 : up * mix(F.give, 0.8, s.stand)) + s.curl * free + 0.3 * ease, -s.hipYaw * free * (F.top ? 0.22 : 1), -s.hipRoll * 0.6 * free - (0.13 + 0.09 * ease) * tilt)); T.c.copy(chestTo(F.chest + up - low * 0.6, chestX * G.chest + 0.02 * tilt, -s.chestRoll * m * m_ + 0.05 * ease * tilt, side, 0.3 * ease * (1 - by * 2))); if (F.top) { let h = Math.max(-0.03, F.top(T.p[2] - 0.01) + 0.121 - 0.02 * s.stand - sit) /* his thighs */; for (let i = 0; i < 4; i++) { const p = spun(T.q, SEAT[i]); h = Math.max(h, F.top(T.p[2] + p[2]) - 0.02 - sit - p[1]); } T.p[1] = sit + h - 0.004 * s.stand - F.sink /* flatter than he is below */; } /* he sits on the seat and not in it */ w = add(T.p, spun(T.q, WAIST)); let far = -9, deep = -9;
    for (let i = 0; i < 2; i++) far = Math.max(far, gap(on(hold, i * 2 - 1), add(w, spun(T.c, SHOULDER[i]))) - ARM - FIST * 0.8 - 0.012 * s.stand - (i === by ? ease : 0));
    if (F.top) for (let i = 0; i < 4; i++) { const p = add(w, spun(T.c, LOW[i])); if (Math.abs(p[0]) < F.tank) deep = Math.max(deep, F.top(p[2]) + 0.013 - p[1]); }
    if (far > 0 && !(deep > 0.002)) { const w0 = up; up += reachBy(w, far, hold); if (Math.abs(up - w0) > 1e-4) continue; } // his arms are straight: he comes up no further
    if (deep > 0.002 && far < -0.01) { up += Math.max(0.004, deep * 2); continue; } break; // and he lies no lower than the tank lets him
  }
  T.h.copy(turned(J.head.pitch * 0.6 + s.nod * 0.3 - 0.3 * bow, -s.look, s.level)); // bent forward he pushes his chin out and looks from under his brow
  for (let i = 0; i < 2; i++) {
    const e = i * 2 - 1, open = (i ? s.kneeR : s.kneeL) * q, foot = clamp(i ? s.footR : s.footL, 0, 1), P = on(J.ankle, e), u = ss(0, 1, foot), wide = Math.sin(Math.PI * u) * 0.09;
    // from the peg to the road he swings the foot out and round the machine, never through it. Far over he draws the inside boot in and up, on the ball of the foot
    const low_ = F.deep ? 0 : 1 - u, in_ = ss(0.79, 0.97, e * lean) * low_, high = ss(F.peg ? 0.92 : 0.95, F.peg ? 1.12 : 1.1, e * lean) * low_, out = -e * (0.1 + (back ? 0 : F.peg ? 0.16 : 0.4) * Math.min(1, open) * (1 - u)), B1 = spun(F.peg ? turned(F.heel + (F.peg ? 0.15 : 0.2) * in_, out, e * ((F.peg ? 0.25 : 0.5) * in_ + 0.2 * high)) : turned(F.heel, out), BALLS[i]), B0 = F.peg ? on(F.peg, e) : add(P, spun(turned(F.foot, -e * 0.1), BALLS[i])); for (let n = 0; n < 3; n++) P[n] = B0[n] - B1[n]; const wx = F.road[0] * e, wy = REST.ankle[1] - lift; /* the road, seen from a machine that leans */ T.a[i] = vec(mix(P[0], wx * cl - wy * sl, u) + e * (wide + (F.peg ? 0.01 : -0.045) * in_ - (F.peg ? 0.05 : 0) * high), mix(P[1], wx * sl + wy * cl, u) + (F.peg ? 0 : 0.052) * in_ + (F.peg ? 0.085 : 0.075) * high, mix(P[2], F.road[1], u) + (F.peg ? 0 : 0.02) * in_ + 0.02 * high); T.f[i] = turned(mix(F.heel, 0, u) + (F.peg ? 0.15 : 0.2) * in_, out, lean * u + e * ((F.peg ? 0.25 : 0.5) * in_ + 0.2 * high));
    const H = add(T.p, spun(T.q, HIP[i])), aim = mix(F.tank + KNEE + (F.top ? 0.02 + 0.077 * s.stand : 0), Math.abs(J.knee[0]) + (back ? 0.13 : F.top ? 0.1 : 0.05), u) + open * G.knee + (F.top ? 0.025 * Math.max(0, -e * hipX) : 0); T.k[i] = kneePole(H, T.a[i], e, aim, back);
    const grip = on(hold, e), S = add(w, spun(T.c, SHOULDER[i])); T.e[i] = unit(vec(e * (0.75 + 0.45 * elbow), -0.75 + 0.5 * Math.max(0, elbow), 0.35));
    let W = vec(grip[0], grip[1] + 0.02, grip[2] + FIST * 0.9); for (let n = 0; n < 4; n++) W = past(grip, unit(sub(grip, elbowOf(S, W, T.e[i]))), -FIST); T.w[i] = W;
    if (i === by && ease > 0) { // at ease that hand lies on his thigh, the elbow out to the side
      const k = bent(H, T.a[i], BONES.thigh, BONES.shin, T.k[i]), v = ss(0, 1, ease), u_ = unit(sub(k, H)), fro = unit(past(T.k[i], u_, -dot(T.k[i], u_))), C = past(past(H, sub(k, H), 0.3), fro, 0.115); C[0] += e * 0.02;
      T.e[i] = unit(vec(mix(T.e[i][0], e * 0.95, v), mix(T.e[i][1], -0.15, v), mix(T.e[i][2], 0.75, v))); let L = past(C, vec(e * 0.4, 0.8, 0.4), FIST); for (let n = 0; n < 4; n++) L = past(C, unit(sub(C, elbowOf(S, L, T.e[i]))), -FIST);
      T.w[i] = vec(mix(W[0], L[0], v), mix(W[1], L[1], v) + 0.06 * Math.sin(Math.PI * v), mix(W[2], L[2], v)); }
  }
  return w;
}
/** his chest, turned so that his neck is that far out to the side, whatever his hips did before it */
function chestTo(pitch, x, roll, y, yaw = 0) {
  const w0 = T.p[0] + spun(T.q, WAIST)[0] - x, n = Math.sin(-pitch), c = Math.cos(pitch), at = (a) => w0 + spun(turned(pitch, yaw - a * n, roll - a * c), NECK)[0]; let a = y, b = y + 0.05, fa = at(a), fb = at(b);
  for (let i = 0; i < 6 && Math.abs(fb) > 1e-5 && Math.abs(fb - fa) > 1e-9; i++) { const g = clamp(b - (fb * (b - a)) / (fb - fa), -0.9, 0.9); a = b; fa = fb; b = g; fb = at(b); } return turned(pitch, yaw - b * n, roll - b * c);
}
/** which way his chest has to turn so that his hands reach: down if he sits up too far, up if he hangs too low */
function reachBy(w, far, hand) { V.set(0, SHOULDER[1][1], SHOULDER[1][2]).applyQuaternion(T.c); const y = V.y, z = V.z, turn = y * (hand[2] - w[2] - z) - z * (hand[1] - w[1] - y); return Math.sign(turn) * clamp(far * 0.8, 0.004, 0.05); }
const ZERO = [0, 0, 0], END = { at: null, u: null }, SIDE = [1, 0, 0], FROM = new THREE.Vector3(), TO = new THREE.Vector3();
/** the middle joint of two bones that keep their length, bent towards the direction h */
function bent(A, B, la, lb, h) { const d = sub(B, A), D = len(d) || 1e-6, u = past(ZERO, d, 1 / D), L = clamp(D, Math.sqrt(la * la + lb * lb - 1.76 * la * lb) /* flesh is in the way */, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)); END.at = past(A, u, L); END.u = u; return past(past(A, u, f), unit(past(h, u, -dot(h, u))), g); }
const elbowOf = (S, W, way) => bent(S, W, BONES.upper, BONES.fore, way);
/** which way a knee points so that it is that far from the middle of the machine: on the tank, or open to the inside of the bend */
function kneePole(H, A, e, aim, back) {
  const d = sub(A, H), D = len(d), u = unit(d), la = BONES.thigh, lb = BONES.shin, L = Math.min(D, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), out = unit(vec(e - u[0] * u[0] * e, -u[1] * u[0] * e, -u[2] * u[0] * e)), fro = cross(u, out), s = fro[2] < 0 || (back && fro[1] > 0) ? 1 : -1;
  const x = clamp((e * aim - H[0] - u[0] * f) / (g * out[0] || 1e-6), -0.96, 0.96); return past(past(ZERO, out, x), fro, Math.sqrt(1 - x * x) * s);
}
/** where a knee may point: where the pose wants it, as long as hip and foot go along (kneeWay of afoot.js) */
function kneeOf(i, H, A) { const u = unit(sub(A, H)), a = cross(u, T.k[i]), l = len(a), h = spun(quat().setFromUnitVectors(FROM.set(0, -1, 0).applyQuaternion(T.q), TO.set(u[0], u[1], u[2])), spun(T.q, SIDE)), R = past(h, spun(T.f[i], SIDE), 0.5), r = unit(past(R, u, -dot(R, u))), x = l > 1e-4 ? past(ZERO, a, 1 / l) : r, w = Math.max(0, 0.72 - dot(x, r)) * 2.4; return cross(unit(past(x, r, w)), u); }
/** a bone as a turn, told from how it lies when he stands (bone of afoot.js) */
function bone(A, B, axis, home) { const y = unit(sub(A, B)), x = unit(past(axis, y, -dot(axis, y))), z = cross(x, y); MM.set(x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, 0, 0, 0, 1); const q = quat().setFromRotationMatrix(MM); return home ? q.multiply(home) : q; }
const HOME = [-1, 1].map((s) => { const g = (a, b) => bone(side_(REST[a], s), side_(REST[b], s), SIDE).clone().invert(); return { thigh: g('hip', 'knee'), shin: g('knee', 'ankle'), upper: g('shoulder', 'elbow'), fore: g('elbow', 'wrist') }; });
/** a skeleton: where every joint is and how each of the 23 bones is turned (their numbers are those of afoot.js). bones[i].from = where the bone turns when he stands */
const TRUNK = ['root', 'waist', 'waist', 'neck', 'head'], LIMB = ['hip', 'knee', 'knee', 'ankle', 'ankle', 'ball', 'shoulder', 'elbow', 'elbow'], K_ = { root: T.p, waist: null, neck: null, head: null, leg: [0, 1].map(() => ({ hip: null, knee: null, ankle: null, foot: null, way: null, u: null })), arm: [0, 1].map(() => ({ shoulder: null, elbow: null, wrist: null, fist: null, u: null })), bones: Array.from({ length: 23 }, (_, i) => ({ q: null, at: null, from: side_(REST[i < 5 ? TRUNK[i] : LIMB[(i - 5) % 9]], i >= 5 && i < 14 ? -1 : 1) })) };
const put = (i, q, at) => { const b = K_.bones[i]; b.q = q; b.at = at; };
/** the joints of a pose, all that the road asks about. The turns of the bones come after (turns) */
function solve(F, s, lean, m, q, lift) {
  const w = poseOf(F, s, lean, m, q, lift), K = K_; K.waist = w; K.neck = add(w, spun(T.c, NECK)); K.head = add(K.neck, spun(half(T.c, T.h, 0.45), HEAD)); if (T.up) { const f = F.lies.face; K.head[1] += Math.max(f[0], f[4] - K.head[1]) * T.up; K.head[2] -= f[1] * T.up; }
  for (let i = 0; i < 2; i++) { const L = K.leg[i], A = K.arm[i]; L.hip = add(T.p, spun(T.q, HIP[i])); L.way = kneeOf(i, L.hip, T.a[i]); L.knee = bent(L.hip, T.a[i], BONES.thigh, BONES.shin, L.way); L.ankle = END.at; L.u = END.u; L.foot = T.f[i]; A.shoulder = add(w, spun(T.c, SHOULDER[i])); A.elbow = bent(A.shoulder, T.w[i], BONES.upper, BONES.fore, T.e[i]); A.wrist = END.at; A.u = END.u; }
  return K;
}
function turns(F) {
  const K = K_, f = F.lies?.face; if (T.up) T.h.multiply(turned(Math.max(f[2], f[3] - Math.asin(Math.max(-1, Math.min(1, -2 * (T.h.y * T.h.z - T.h.w * T.h.x))))) * T.up)); put(0, T.q, T.p); put(1, half(T.q, T.c), K.waist); put(2, T.c, K.waist); put(3, half(T.c, T.h, 0.45), K.neck); put(4, T.h, K.head);
  for (let i = 0; i < 2; i++) {
    const b = 5 + i * 9, L = K.leg[i], A = K.arm[i], x = unit(cross(L.u, L.way)), th = bone(L.hip, L.knee, x, HOME[i].thigh), sh = bone(L.knee, L.ankle, x, HOME[i].shin), y = unit(cross(T.e[i], A.u)), up = bone(A.shoulder, A.elbow, y, HOME[i].upper), fo = bone(A.elbow, A.wrist, y, HOME[i].fore);
    put(b, th, L.hip); put(b + 1, half(th, sh), L.knee); put(b + 2, sh, L.knee); put(b + 3, half(sh, L.foot), L.ankle); put(b + 4, L.foot, L.ankle); put(b + 5, L.foot, add(L.ankle, spun(L.foot, BALLS[i]))); put(b + 6, up, A.shoulder); put(b + 7, half(up, fo), A.elbow); put(b + 8, fo, A.elbow); A.fist = add(A.wrist, spun(fo, FISTS[i]));
  }
  return K;
}
/** the round things of him that come near the road in a bend: his head, his shoulders and elbows, and his knees with the sliders on them */
const over = (p, r, c, n, up) => p[1] * c - p[0] * n + up - r, bodyOver = (K, c, n, up) => Math.min(over(K.head, 0.16, c, n, up), over(K.arm[0].shoulder, 0.08, c, n, up), over(K.arm[1].shoulder, 0.08, c, n, up), over(K.arm[0].elbow, 0.055, c, n, up), over(K.arm[1].elbow, 0.055, c, n, up)), kneeOver = (K, c, n, up) => Math.min(over(K.leg[0].knee, 0.068, c, n, up), over(K.leg[1].knee, 0.068, c, n, up));
/** the largest share from 0 to 1 at which f is not below the limit, always on the safe side of it. f1 = f(1), which is below: straight guesses between the last good and the last bad one */
function share(f, limit, f1) { let a = 0, fa = f(0) - limit, b = 1, fb = f1 - limit, last = 0; if (fa <= 0) return 0; for (let i = 0; i < 6 && b - a > 0.004 && fa > 0.0004; i++) { const x = clamp((a * fb - b * fa) / (fb - fa), a + (b - a) * 0.04, b - (b - a) * 0.04), y = f(x) - limit; if (y < 0) { b = x; fb = y; if (last < 0) fa /= 2; last = -1; } else { a = x; fa = y; if (last > 0) fb /= 2; last = 1; } } return a; }
/**
 * The skeleton of it, lent till the next rider asks. In a bend the road is the limit: his body stays off it and the slider on his knee just touches. lean = how far the machine lies over, up = how far a wide one has rolled up on its edge.
 * The less room there is the less he goes off, without a step: the share is found anew from where he is, and it only depends on that
 */
function sits(F, s, lean, up) {
  let K = solve(F, s, lean, 1, 1, up); if (Math.abs(lean) < 0.25) return turns(F); const c = Math.cos(lean), n = Math.sin(lean), b = bodyOver(K, c, n, up); let m = 1;
  if (b < 0.1) { m = share((x) => bodyOver(solve(F, s, lean, x, 1), c, n, up), 0.1, b); K = solve(F, s, lean, m, 1); }
  const k = kneeOver(K, c, n, up); if (k < 0.004) solve(F, s, lean, m, share((x) => kneeOver(solve(F, s, lean, m, x), c, n, up), 0.004, k)); return turns(F);
}
const kept = (K) => ({ root: [...K.root], waist: [...K.waist], neck: [...K.neck], head: [...K.head], leg: K.leg.map((l) => ({ hip: [...l.hip], knee: [...l.knee], ankle: [...l.ankle], foot: l.foot.clone() })), arm: K.arm.map((a) => ({ shoulder: [...a.shoulder], elbow: [...a.elbow], wrist: [...a.wrist], fist: [...a.fist] })), bones: K.bones.map((b) => ({ q: b.q.clone(), at: [...b.at], from: b.from })) });
/** the same to keep */
export const seated = (F, s, lean = 0, up = 0) => kept(sits(F, s, lean, up));

// ---------------------------------------------------------------- his body on this machine
/** how he sits when he just rides along: everything he wears is kept in this pose, and what he does is told from it */
export const CALM = { V: 25, throttle: 0.4 };
const FREE = { bones: Array.from({ length: 23 }, () => ({ q: new THREE.Quaternion(), from: null, at: null })) }, Q0 = new THREE.Quaternion();
/** the bones of a pose, told from another pose instead of from how he stands */
const since = (K, home) => { for (let i = 0; i < 23; i++) { const b = FREE.bones[i]; b.q.copy(K.bones[i].q).multiply(Q0.copy(home.bones[i].q).invert()); b.from = home.bones[i].at; b.at = K.bones[i].at; } return FREE; };
/** the man of afoot.js sat down on one machine: { rider, parts, joints, bones, share, F, home }. The parts have the names every rider has (fight.js, entrance.js), and the joints are where they truly are */
export function sitDown(man, J0, fit, hull = null) {
  if (man.hands) { const w = laidDown(man, J0, fit, hull); for (;;) { const r = w.next(); if (r.done) return r.value; } }
  const F = fitOf(J0, fit), home = seated(F, createRide().rest(CALM), 0), g = man.geo, n = man.share.length, name = new Uint8Array(n), NAMES = ['back', 'head', 'arm', 'thigh', 'shin', 'foot'];
  for (let i = 0; i < n; i++) { const a = man.bones[i * 2], b = man.bones[i * 2 + 1], k = a < 5 ? -1 : a > 22 ? 8 : (a - 5) % 9, t = b < 5 ? -1 : b > 22 ? 8 : (b - 5) % 9; name[i] = k < 0 ? (a === 4 ? 1 : 0) : k >= 6 ? 2 : k === 0 || (k === 1 && t === 1) ? 3 : k === 4 || t === 5 ? 5 : 4; }
  const to = new Uint32Array(n), order = [], parts = []; for (let k = 0; k < 6; k++) { const a = order.length; for (let i = 0; i < n; i++) if (name[i] === k) { to[i] = order.length; order.push(i); } parts.push([NAMES[k], a, order.length]); }
  const geo = new THREE.BufferGeometry(), pick = (A, w) => { const o = new A.constructor(A.length); order.forEach((i, j) => { for (let e = 0; e < w; e++) o[j * w + e] = A[i * w + e]; }); return o; };
  for (const [k, w] of [['position', 3], ['normal', 3], ['aS', 1]]) geo.setAttribute(k, new THREE.BufferAttribute(pick(g.attributes[k].array, w), w)); const I = g.index.array, O = new I.constructor(I.length); for (let i = 0; i < I.length; i++) O[i] = to[I[i]]; geo.setIndex(new THREE.BufferAttribute(O, 1));
  const bones = pick(man.bones, 2), share = pick(man.share, 1), stood = { geo: geo.clone(), bones, share }; dressed(stood, home, geo); geo.computeBoundingSphere(); const L = home.leg[1], A = home.arm[1], yz = (p) => [p[1], p[2]];
  const joints = { ...J0, hip: yz(home.root), neck: yz(home.neck), chest: yz([0, 1, 2].map((e) => (home.root[e] + home.neck[e]) / 2)), head: { ...J0.head, y: home.head[1], z: home.head[2] }, shoulder: A.shoulder, elbow: A.elbow, wrist: A.wrist, hand: A.fist, knee: L.knee, ankle: L.ankle, toe: L.ankle.map((v, e) => v + spun(L.foot, off_(REST.toe, REST.ankle))[e]), hips: L.hip[0] };
  return { rider: geo, parts, joints, bones, share, F, home };
}
/** the bones of a skinned rider, in this order: the 23 of afoot.js (0 pelvis, 1 waist, 2 chest, 3 neck, 4 head, then 9 for each leg and arm, left first: thigh, knee, shin, hock, foot, toes, upper, elbow, fore), then the left and the right hand */
export const LIMBS = 25;
const TILT = 0.16, BACK = 0.22, HAND = [new THREE.Quaternion(), new THREE.Quaternion()], ARM_ = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
/**
 * WHERE A SKINNED BODY TAKES OVER: the same rider as wear() draws, as 25 matrices (4 x 4, column by column, in the frame of the machine) that move a point of the standing man (afoot.js, REST) to where it is now. They go into a skin as they are, without inverse matrices.
 * s, lean, up as for wear(). The hands close round the grips and bend at the wrist, which the rider drawn here cannot do
 */
export function limbs(F, s, lean, up, out = new Float32Array(LIMBS * 16)) {
  const K = sits(F, s, lean, up), by = s.footL > s.footR ? 0 : 1, put_ = (n, q, from, at) => { V.set(-from[0], -from[1], -from[2]).applyQuaternion(q); MM.makeRotationFromQuaternion(q).setPosition(at[0] + V.x, at[1] + V.y, at[2] + V.z).toArray(out, n * 16); }; for (let n = 0; n < 5; n++) put_(n, K.bones[n].q, K.bones[n].from, K.bones[n].at);
  for (let i = 0; i < 2; i++) {
    const e = i * 2 - 1, b = 5 + i * 9, A = K.arm[i], G = on(F.lies ? HOLD : F.J.hand, e), Z = F.J.axis ? unit(on(F.J.axis, e)) : unit(vec(e, -TILT, BACK)), free = F.J.neck[1] <= F.J.hip[1] && i === by ? ss(0, 1, s.ease) : 0, H = HAND[i], home = vec(REST.wrist[0] * e, REST.wrist[1], REST.wrist[2]), back = vec(-FISTS[i][0], -FISTS[i][1], -FISTS[i][2]); let E = A.elbow, W = A.wrist;
    for (let n = 0; n < 4; n++) { const d = sub(E, G), y = unit(past(d, Z, -dot(d, Z))), x = cross(y, Z); MM.set(x[0], y[0], Z[0], 0, x[1], y[1], Z[1], 0, x[2], y[2], Z[2], 0, 0, 0, 0, 1); H.setFromRotationMatrix(MM); if (free) H.slerp(K.bones[b + 8].q, free); if (free < 1) { const w = add(G, spun(H, back)); W = past(past(ZERO, A.wrist, free), w, 1 - free); E = elbowOf(A.shoulder, W, T.e[i]); W = END.at; } }
    const y = unit(cross(T.e[i], unit(sub(W, A.shoulder)))), [Q1, Q2, Q3] = ARM_; Q1.copy(bone(A.shoulder, E, y, HOME[i].upper)); Q3.copy(bone(E, W, y, HOME[i].fore)); Q2.slerpQuaternions(Q1, Q3, 0.5);
    for (let n = 0; n < 6; n++) put_(b + n, K.bones[b + n].q, K.bones[b + n].from, K.bones[b + n].at); put_(b + 6, Q1, K.bones[b + 6].from, A.shoulder); put_(b + 7, Q2, K.bones[b + 7].from, E); put_(b + 8, Q3, K.bones[b + 8].from, E); put_(23 + i, H, home, W);
  }
  return out;
}
const LM = new Float32Array(LIMBS * 16);
/** which two bones a point hangs on and how much on each: thousands of points, a few hundred answers. Each is there once, numbered as they are met: [first bone, second bone, share ...], the number of each point, and how many the first n points need */
function blendsOf(man) {
  const on_ = man.bones, share = man.share, N = share.length, of = new (N > 65535 ? Uint32Array : Uint16Array)(N), list = [], seen = new Map();
  for (let i = 0; i < N; i++) { const a = on_[i * 2], b = on_[i * 2 + 1], key = (a * 64 + b) * 2 + share[i] / 2; let k = seen.get(key); if (k === undefined) { k = list.length / 3; seen.set(key, k); list.push(a * 16, b * 16, share[i]); } of[i] = k; }
  return { of, list: Float64Array.from(list), some: new Map() };
}
const needs = (B, n) => { let k = B.some.get(n); if (k === undefined) { k = 0; for (let i = 0; i < n; i++) if (B.of[i] >= k) k = B.of[i] + 1; B.some.set(n, k); } return k; };
let MIX = new Float64Array(12 * 2048);
/** the points of a finished body on its 25 bones, straight from how he stands: M as limbs() writes it. n = how many of them, all if it is left out. First every blend of two bones, once, then the points */
export function hung(man, M, geo, n = man.share.length) {
  const PA = geo.attributes.position, NA = geo.attributes.normal, P = PA.array, N = NA.array, P0 = man.geo.attributes.position.array, N0 = man.geo.attributes.normal.array, B = (man.blends ||= blendsOf(man)), of = B.of, L = B.list, many = needs(B, n); if (MIX.length < many * 12) MIX = new Float64Array(many * 12); const X = MIX;
  for (let j = 0, l = 0, o = 0; j < many; j++, l += 3, o += 12) { const a = L[l], b = L[l + 1], w = L[l + 2], k = 1 - w; X[o] = M[a] * k + M[b] * w; X[o + 1] = M[a + 1] * k + M[b + 1] * w; X[o + 2] = M[a + 2] * k + M[b + 2] * w; X[o + 3] = M[a + 4] * k + M[b + 4] * w; X[o + 4] = M[a + 5] * k + M[b + 5] * w; X[o + 5] = M[a + 6] * k + M[b + 6] * w; X[o + 6] = M[a + 8] * k + M[b + 8] * w; X[o + 7] = M[a + 9] * k + M[b + 9] * w; X[o + 8] = M[a + 10] * k + M[b + 10] * w; X[o + 9] = M[a + 12] * k + M[b + 12] * w; X[o + 10] = M[a + 13] * k + M[b + 13] * w; X[o + 11] = M[a + 14] * k + M[b + 14] * w; }
  for (let i = 0, q = 0; i < n; i++, q += 3) {
    const o = of[i] * 12, x = P0[q], y = P0[q + 1], z = P0[q + 2], u = N0[q], s = N0[q + 1], t = N0[q + 2], m0 = X[o], m1 = X[o + 1], m2 = X[o + 2], m4 = X[o + 3], m5 = X[o + 4], m6 = X[o + 5], m8 = X[o + 6], m9 = X[o + 7], mA = X[o + 8];
    P[q] = m0 * x + m4 * y + m8 * z + X[o + 9]; P[q + 1] = m1 * x + m5 * y + m9 * z + X[o + 10]; P[q + 2] = m2 * x + m6 * y + mA * z + X[o + 11]; N[q] = m0 * u + m4 * s + m8 * t; N[q + 1] = m1 * u + m5 * s + m9 * t; N[q + 2] = m2 * u + m6 * s + mA * t;
  }
  PA.clearUpdateRanges(); NA.clearUpdateRanges(); if (n < man.share.length) { PA.addUpdateRange(0, n * 3); NA.addUpdateRange(0, n * 3); } PA.needsUpdate = NA.needsUpdate = true;
}
/** how much of what gives way under him does so just now: k 1 lying, 0 sitting up. D = [lying, sitting up]: point -> how far (suit/press.js) */
const NONE = [0, 0, 0];
function gave(man, D, k) { const P = man.geo.attributes.position.array, F = (man.flat ||= new Map()); for (const m of D) for (const i of m.keys()) if (!F.has(i)) F.set(i, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); for (const [i, f] of F) { const a = D[0].get(i) || NONE, b = D[1].get(i) || NONE; for (let e = 0; e < 3; e++) P[i * 3 + e] = f[e] + a[e] * k + b[e] * (1 - k); } man.gave = k; man.D = D; }
/** the same as sitDown for a finished body (suit/read.js). Nothing of him is kept bent: every pose is told from how he stands. What he shares with everybody who wears the same (his slots, his maps, his triangles) is there once */
export function* laidDown(man, J0, fit, hull) { // piece by piece: up close he is a tenth of a second of work
  const F = fitOf(J0, { ...fit, lies: fit.lies && { ...fit.lies, face: fit.face } }), home = seated(F, createRide().rest(CALM), 0), g = man.geo, n = man.share.length, [far, cut] = man.road, NAMES = ['back', 'head', 'arm', 'thigh', 'shin', 'foot'], name = (i) => { const a = man.bones[i * 2], b = man.bones[i * 2 + 1], k = a < 5 ? -1 : a > 22 ? 8 : (a - 5) % 9, t = b < 5 ? -1 : b > 22 ? 8 : (b - 5) % 9; return k < 0 ? (a === 4 || (a === 3 && b === 4 && man.share[i] > 0.5) ? 1 : t >= 6 && man.share[i] > 0.5 ? 2 : t === 0 && man.share[i] > 0.5 ? 3 : 0) : k >= 6 ? 2 : k === 0 || (k === 1 && t === 1) ? 3 : k === 4 || t === 5 ? 5 : 4; };
  const to = new Uint32Array(n), order = [], sorts = (a, b) => { const o = []; for (let k = 0; k < 6; k++) { const s = order.length; for (let i = a; i < b; i++) if (name(i) === k) { to[i] = order.length; order.push(i); } o.push([NAMES[k], s, order.length]); } return o; }, parts = sorts(0, far), all = far < n ? [...parts, ...sorts(far, n)] : parts; yield;
  const pick = (A, w) => { const o = new A.constructor(A.length); order.forEach((i, j) => { for (let e = 0; e < w; e++) o[j * w + e] = A[i * w + e]; }); return o; }, stand = new THREE.BufferGeometry(); for (const k in g.attributes) { const q = g.attributes[k]; stand.setAttribute(k, new THREE.BufferAttribute(pick(q.array, q.itemSize), q.itemSize)); yield; } stand.setIndex(new THREE.BufferAttribute(g.index.array.map((i) => to[i]), 1)); stand.computeBoundingSphere();
  const stood = { geo: stand, bones: pick(man.bones, 2), share: pick(man.share, 1) }, geo = ownOf(stand); yield;
  { const P = stand.attributes.position.array, N = stand.attributes.normal.array; for (let i = 0; i < n; i++) { const w_ = 1 - ss(0.07, 0.15, P[i * 3 + 1]); if (!w_) continue; const e = P[i * 3] < 0 ? -1 : 1, t = -e * (fit.toes || 0) * w_, c = Math.cos(t), q = Math.sin(t), x = P[i * 3] - REST.ankle[0] * e, z = P[i * 3 + 2] - REST.ankle[2], u = N[i * 3], w = N[i * 3 + 2]; P[i * 3] = REST.ankle[0] * e + x * c - z * q; P[i * 3 + 2] = REST.ankle[2] + x * q + z * c; N[i * 3] = u * c - w * q; N[i * 3 + 2] = u * q + w * c; } } // his boots point outwards as he stands; on their rests they lie along the machine
  const D = [new Map(), new Map()], ride = createRide(); limbs(F, ride.rest({ V: 60, throttle: 1 }), 0, 0, LM); hung(stood, LM, geo); { const line = stand.attributes.aS.array; yield* easing(geo.attributes.position.array, LM.slice() /* others use it between two pieces */, stood, D[0], (i) => Math.floor(line[i]) === 7 && stand.attributes.position.array[i * 3 + 1] > 1.05); } if (hull) for (const [i, lean] of [[{ V: 0, side: -1 }, 0], [{ V: 0, side: -1 }, 0], [CALM, 0], [{ V: 65, throttle: 1 }, 0], [{ V: 40, brake: 1 }, 0], [{ V: 35, lean: 0.95 }, 0.95], [{ V: 35, lean: -0.95 }, -0.95], [{ V: 35, lean: 0.85 }, 0.85], [{ V: 35, lean: -0.85 }, -0.85], [{ V: 25, throttle: 1, up: 0.7 }, 0], [{ V: 65, throttle: 1 }, 0]]) { const t = ride.rest(i), up = t.stand > 0.5 ? 1 : 0; gave(stood, D, 1 - up); limbs(F, t, lean, hull.rise(lean), LM); hung(stood, LM, geo); press(hull, geo.attributes.position.array, LM, stood, D[up]); yield; } gave(stood, D, 1);
  if (man.bands) { const line = stand.attributes.aS.array, cloth = (i) => Math.floor(line[i]) === 7, on = new Set(); for (const [B, a] of man.bands) for (let i = 0; i < B.n; i++) on.add(to[a + i]); for (const [k, i] of [[0, { V: 60, throttle: 1 }], [1, { V: 0, side: -1 }]]) { dive(stood, D[k], cloth, (i) => on.has(i), 0.0005, 0.03, 0); gave(stood, D, 1 - k); limbs(F, ride.rest(i), 0, 0, LM); hung(stood, LM, geo); const M = LM.slice(); yield* laid(man.bands, (i) => to[i], geo, cloth, (i, d) => back(M, stood, i, d, D[k])); } gave(stood, D, 1); } // the light on him is laid on his cloth as it runs now
  limbs(F, createRide().rest(CALM), 0, 0, LM); hung(stood, LM, geo); geo.computeBoundingSphere(); const L = home.leg[1], A = home.arm[1], yz = (p) => [p[1], p[2]];
  const joints = { ...J0, hip: yz(home.root), neck: yz(home.neck), chest: yz([0, 1, 2].map((e) => (home.root[e] + home.neck[e]) / 2)), head: { ...J0.head, y: home.head[1], z: home.head[2] }, shoulder: A.shoulder, elbow: A.elbow, wrist: A.wrist, hand: A.fist, knee: L.knee, ankle: L.ankle, toe: L.ankle.map((v, e) => v + spun(L.foot, off_(REST.toe, REST.ankle))[e]), hips: L.hip[0] };
  return { rider: geo, parts, joints, bones: stood.bones, share: stood.share, F, home, hands: true, look: man.look, stood, all, points: far, tris: far < n ? { road: [0, cut], close: [cut, g.index.count - cut] } : null };
}
/** a rider's drawing of his own: only his points and which way they look are his, all else is the one it was made from */
export const ownOf = (g) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const q = g.attributes[k]; o.setAttribute(k, k === 'position' || k === 'normal' ? new THREE.BufferAttribute(q.array.slice(), 3).setUsage(THREE.DynamicDrawUsage) : q); } o.setIndex(g.index); o.boundingSphere = g.boundingSphere?.clone() || null; return o; };
/** wear a state of ride.js: points and which way they look. sat = what sitDown handed back. n = how many of his points, all if it is left out */
export function wear(sat, s, lean, up, geo, n) { if (sat.hands) { const k = 1 - s.stand; if (sat.stood.gave !== k) gave(sat.stood, sat.stood.D, k); limbs(sat.F, s, lean, up, LM); hung(sat.stood, LM, geo, n); } else dressed(sat.skin ||= { geo: sat.rider, bones: sat.bones, share: sat.share }, since(sits(sat.F, s, lean, up), sat.home), geo, n); }

/**
 * Two helmets in one rider: the plainer one for the road, and the full one, whose points and triangles lie at the end of the list, for when the lens is close. Which one is drawn is only a matter of where the list begins and ends.
 * full(mesh) puts the full one into a mesh, placed = where he sits already, else where he stands. Changes sat: rider, parts (as they are on the road), all (with both), points, tris { road: [from, count], close: [from, count] }
 */
export function twoHelmets(sat, m, full, placed = false) {
  const g = sat.rider, n = sat.share.length, I = g.index.array, [, a, b] = sat.parts.find((p) => p[0] === 'head'), first = [], rest = []; for (let i = 0; i < I.length; i += 3) (I[i] >= a && I[i] < b ? first : rest).push(I[i], I[i + 1], I[i + 2]);
  full(m); const h = m.build(), P = h.attributes.position, k = P.count, H = sat.home.bones[4], v = new THREE.Vector3(), Z = placed ? null : H.from, Y = H.at, N = h.attributes.normal; for (let i = 0; i < k; i++) { v.fromBufferAttribute(P, i); if (Z) { v.set(v.x - Z[0], v.y - Z[1], v.z - Z[2]).applyQuaternion(H.q); v.set(v.x + Y[0], v.y + Y[1], v.z + Y[2]); } P.setXYZ(i, v.x, v.y, v.z); if (Z) { v.fromBufferAttribute(N, i).applyQuaternion(H.q); N.setXYZ(i, v.x, v.y, v.z); } }
  const o = new THREE.BufferGeometry(), join = (A, B) => { const C = new A.constructor(A.length + B.length); C.set(A); C.set(B, A.length); return C; }; for (const [name, w] of [['position', 3], ['normal', 3], ['aS', 1]]) o.setAttribute(name, new THREE.BufferAttribute(join(g.attributes[name].array, h.attributes[name].array), w));
  o.setIndex(new THREE.BufferAttribute(Uint32Array.from([...first, ...rest, ...Array.from(h.index.array, (i) => i + n)]), 1)); o.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); const bones = new Uint8Array((n + k) * 2), share_ = new Float32Array(n + k); bones.set(sat.bones); bones.fill(4, n * 2); share_.set(sat.share);
  return Object.assign(sat, { rider: o, bones, share: share_, skin: null, all: [...sat.parts, ['head', n, n + k]], points: n, tris: { road: [0, first.length + rest.length], close: [first.length, rest.length + h.index.count] } });
}

/** a rider who was drawn for his machine alone keeps his own clothes: his points are hung on the same bones, by the part they belong to and how far along it they lie */
export function hangOn(G, fit) {
  const J = G.joints, F = fitOf(J, fit), home = seated(F, createRide().rest(CALM), 0), P = G.rider.attributes.position.array, n = P.length / 3, bones = new Uint8Array(n * 2), share = new Float32Array(n), w = J.wrist || J.hand, H = [J.hips ?? 0.09, ...J.hip];
  const past = (p, a, b) => { const v = off_(b, a), l = len(v); return ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / l - l; }; // metres beyond the end b of a bone, along it
  const chain = (i, v, a, mid, b, r) => { const t = clamp(v / r, -1, 1); if (t < 0) { bones[i * 2] = a; bones[i * 2 + 1] = mid; share[i] = 1 + t; } else { bones[i * 2] = mid; bones[i * 2 + 1] = b; share[i] = t; } }, waist = home.waist, neck = [0, ...J.neck];
  for (const [name, from, to] of G.parts) for (let i = from; i < to; i++) {
    const x = Math.abs(P[i * 3]), p = [x, P[i * 3 + 1], P[i * 3 + 2]], q = [0, p[1], p[2]], b = P[i * 3] < 0 ? 5 : 14;
    if (name === 'head') bones[i * 2] = bones[i * 2 + 1] = 4; else if (name === 'back') { const u = past(q, waist, neck); if (u > -0.05) chain(i, u - 0.02, 2, 3, 4, 0.07); else chain(i, past(q, home.root, waist), 0, 1, 2, 0.12); }
    else if (name === 'arm') chain(i, past(p, J.shoulder, J.elbow), b + 6, b + 7, b + 8, 0.06); else if (name === 'thigh') chain(i, Math.min(0, past(p, H, J.knee)), b, b + 1, b + 2, 0.075); else if (name === 'shin') { const u = past(p, J.knee, J.ankle); if (u > -0.06) chain(i, u, b + 2, b + 3, b + 4, 0.05); else chain(i, Math.max(0, past(p, H, J.knee)), b, b + 1, b + 2, 0.075); }
    else bones[i * 2] = bones[i * 2 + 1] = b + 4;
  }
  return { rider: G.rider, parts: G.parts, joints: J, bones, share, F, home };
}
