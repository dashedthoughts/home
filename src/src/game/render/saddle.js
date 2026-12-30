// The rider in the saddle: from how he moves (../ride.js) to the joints of the man of afoot.js. What touches the machine is held: hands on the grips, feet on the pegs, hips on the seat, knees on the tank.
// Everything between is worked out, so no bone gets longer. No GL in here: test/ride.test.mjs runs all of it.
import * as THREE from 'three';
import { REST, BONES, solve, dressed } from './afoot.js';
import { createRide } from '../ride.js';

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
  const { J, G } = F, bow = clamp(-F.chest / 1.3, 0, 1) * (0.45 + 0.55 * clamp(s.crane, -0.8, 1)), T = { p: null, q: null, c: null, h: null, a: [], k: [], f: [], w: [], e: [] }, back = J.neck[1] > J.hip[1], free = back ? 0.4 : 1; // who leans against a seat moves little
  const off = Math.abs(s.hipX); T.p = [s.hipX * G.hip, F.hip[1] + s.hipY * free - 0.3 * G.drop * Math.min(1, off), F.hip[2] + s.hipZ * free];
  const low = G.drop * Math.min(1, Math.abs(s.chestX)) * F.fall; let up = s.pitch * free;
  // his chest goes out to the side by turning over at the waist, as far as his hips have not brought it there already
  const long = len(sub(REST.neck, REST.waist)), side = clamp((s.chestX * G.chest - s.hipX * G.hip) / long, -0.6, 0.6);
  for (let n = 0; n < 40; n++) {
    T.q = turned(F.pelvis + up * 0.8, -s.hipYaw, -s.hipRoll * 0.6); T.c = chestTo(T, F.chest + up - low * 0.6, s.chestX * G.chest, -s.chestRoll, side); T.h = turned(J.head.pitch * 0.6 + s.nod * 0.3 - 0.3 * bow, -s.look, s.level); /* bent forward he pushes his chin out and looks from under his brow */
    const w = add(T.p, spun(T.q, sub(REST.waist, REST.root))); let far = -9, deep = -9;
    for (let i = 0; i < 2; i++) { const S = add(w, spun(T.c, sub(on(REST.shoulder, i * 2 - 1), REST.waist))); far = Math.max(far, len(sub(on(J.hand, i * 2 - 1), S)) - ARM - FIST * 0.8); }
    if (F.top) for (const [p, r] of [[[0, 1.2, -0.06], 0.06], [[0, 1.33, -0.06], 0.065]]) { const q = add(w, spun(T.c, sub(p, REST.waist))); if (Math.abs(q[0]) < F.tank) deep = Math.max(deep, F.top(q[2]) + r - q[1]); }
    if (far > 0 && !(deep > 0.002)) { const w0 = up; up += reachBy(F, T, up, far, J); if (Math.abs(up - w0) > 1e-4) continue; } // his arms are straight: he comes up no further
    if (deep > 0.002 && far < -0.01) { up += Math.max(0.004, deep * 0.9); continue; } break; // and he lies no lower than the tank lets him
  }
  for (let i = 0; i < 2; i++) {
    const e = i * 2 - 1, open = i ? s.kneeR : s.kneeL, foot = clamp(i ? s.footR : s.footL, 0, 1), P = on(J.ankle, e), road = [e * 0.31, REST.ankle[1], mix(J.hip[1], J.ankle[2], 0.1) - 0.02];
    // from the peg to the road he swings the foot out and round the machine, never through it
    const u = ss(0, 1, foot), wide = Math.sin(Math.PI * u) * 0.09; T.a[i] = [mix(P[0], road[0], u) + e * wide, mix(P[1], road[1], u), mix(P[2], road[2], u)]; T.f[i] = turned(mix(F.foot, 0, u), -e * 0.1, 0); const in_ = ss(0.86, 1.1, e * lean) * (1 - u); /* far over he draws the inside boot in and up, on the ball of the foot */ if (in_ > 0) { T.a[i][0] -= e * 0.045 * in_; T.a[i][1] += 0.05 * in_; T.a[i][2] += 0.02 * in_; T.f[i] = turned(F.foot - 0.3 * in_, -e * 0.1, e * 0.5 * in_); }
    const H = add(T.p, spun(T.q, sub(on(REST.hip, e), REST.root))), aim = mix(F.tank + KNEE, Math.abs(J.knee[0]) + 0.05, u) + open * G.knee; T.k[i] = kneePole(H, T.a[i], e, aim, back);
    const grip = on(J.hand, e), w = add(T.p, spun(T.q, sub(REST.waist, REST.root))), S = add(w, spun(T.c, sub(on(REST.shoulder, e), REST.waist))); T.e[i] = unit([e * (0.75 + 0.45 * s.elbow), -0.75 + 0.5 * Math.max(0, s.elbow), 0.35]);
    let W = add(grip, [0, 0.02, FIST * 0.9]); for (let n = 0; n < 4; n++) { const d = unit(sub(grip, elbowOf(S, W, T.e[i]))); W = sub(grip, d.map((v) => v * FIST)); } T.w[i] = W;
  }
  return T;
}
/** his chest, turned so that his neck is that far out to the side, whatever his hips did before it */
function chestTo(T, pitch, x, roll, y) {
  const w = add(T.p, spun(T.q, sub(REST.waist, REST.root))), d = sub(REST.neck, REST.waist), at = (a) => w[0] + spun(turned(pitch, -a * Math.sin(-pitch), roll - a * Math.cos(pitch)), d)[0] - x; let a = y, b = y + 0.05, fa = at(a), fb = at(b);
  for (let i = 0; i < 6 && Math.abs(fb) > 1e-5 && Math.abs(fb - fa) > 1e-9; i++) { const c = clamp(b - (fb * (b - a)) / (fb - fa), -0.9, 0.9); a = b; fa = fb; b = c; fb = at(b); } return turned(pitch, -b * Math.sin(-pitch), roll - b * Math.cos(pitch));
}
/** which way his chest has to turn so that his hands reach: down if he sits up too far, up if he hangs too low */
function reachBy(F, T, up, far, J) { const w = add(T.p, spun(T.q, sub(REST.waist, REST.root))), S = add(w, spun(T.c, sub([0, REST.shoulder[1], REST.shoulder[2]], REST.waist))), r = sub(S, w), g = [0, J.hand[1] - S[1], J.hand[2] - S[2]], turn = r[1] * g[2] - r[2] * g[1]; return Math.sign(turn) * clamp(far * 0.8, 0.004, 0.05); }
function elbowOf(S, W, way) { const d = sub(W, S), D = len(d), u = unit(d), la = BONES.upper, lb = BONES.fore, L = Math.min(D, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), k = way[0] * u[0] + way[1] * u[1] + way[2] * u[2], p = unit([way[0] - u[0] * k, way[1] - u[1] * k, way[2] - u[2] * k]); return [0, 1, 2].map((j) => S[j] + u[j] * f + p[j] * g); }
/** which way a knee points so that it is that far from the middle of the machine: on the tank, or open to the inside of the bend */
function kneePole(H, A, e, aim, back) {
  const d = sub(A, H), D = len(d), u = unit(d), la = BONES.thigh, lb = BONES.shin, L = Math.min(D, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), out = unit(sub([e, 0, 0], u.map((v) => v * u[0] * e))), fro = [u[1] * out[2] - u[2] * out[1], u[2] * out[0] - u[0] * out[2], u[0] * out[1] - u[1] * out[0]], s = fro[2] < 0 || (back && fro[1] > 0) ? 1 : -1;
  const x = clamp((e * aim - H[0] - u[0] * f) / (g * out[0] || 1e-6), -0.96, 0.96), y = Math.sqrt(1 - x * x) * s; return [0, 1, 2].map((j) => out[j] * x + fro[j] * y);
}
/** the round things of him that come near the road in a bend: [bone of the skeleton, how thick] */
const lowest = (K, lean, up) => { const c = Math.cos(lean), n = Math.sin(lean), y = (p, r) => p[1] * c - p[0] * n + up - r; let body = Math.min(y(K.head, 0.16), ...K.arm.map((a) => Math.min(y(a.shoulder, 0.08), y(a.elbow, 0.055)))), knee = Math.min(...K.leg.map((l) => y(l.knee, 0.068))); return [body, knee]; };
/**
 * The skeleton of it. In a bend the road is the limit: his body stays off it and the slider on his knee just touches. lean = how far the machine lies over, up = how far a wide one has rolled up on its edge.
 * The less room there is the less he goes off, without a step: the share is found anew from where he is, and it only depends on that
 */
export function seated(F, s, lean = 0, up = 0) {
  let K = solve(poseOf(F, s, lean), -9); if (Math.abs(lean) < 0.25) return K; let [b, k] = lowest(K, lean, up); if (b >= 0.1 && k >= 0.004) return K;
  const at = (m, q) => ({ ...s, hipX: s.hipX * m, chestX: s.chestX * m, chestRoll: s.chestRoll * m, chestYaw: s.chestYaw * m, elbow: s.elbow * m, kneeL: s.kneeL * q, kneeR: s.kneeR * q }); let m = 1, q = 1;
  if (b < 0.1) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { m = (lo + hi) / 2; if (lowest(solve(poseOf(F, at(m, 1), lean), -9), lean, up)[0] < 0.1) hi = m; else lo = m; } m = lo; }
  if (lowest(solve(poseOf(F, at(m, 1), lean), -9), lean, up)[1] < 0.004) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { q = (lo + hi) / 2; if (lowest(solve(poseOf(F, at(m, q), lean), -9), lean, up)[1] < 0.004) hi = q; else lo = q; } q = lo; }
  return solve(poseOf(F, at(m, q), lean), -9);
}

// ---------------------------------------------------------------- his body on this machine
/** how he sits when he just rides along: everything he wears is kept in this pose, and what he does is told from it */
export const CALM = { V: 25, throttle: 0.4 };
const Q0 = new THREE.Quaternion();
/** the bones of a pose, told from another pose instead of from how he stands */
const since = (K, home) => ({ bones: K.bones.map((b, i) => ({ q: b.q.clone().multiply(Q0.copy(home.bones[i].q).invert()), from: home.bones[i].at, at: b.at })) });
/** the man of afoot.js sat down on one machine: { rider, parts, joints, bones, share, F, home }. The parts have the names every rider has (fight.js, entrance.js), and the joints are where they truly are */
export function sitDown(man, J0, fit) {
  const F = fitOf(J0, fit), home = seated(F, createRide().rest(CALM), 0), g = man.geo, n = man.share.length, name = new Uint8Array(n), NAMES = ['back', 'head', 'arm', 'thigh', 'shin', 'foot'];
  for (let i = 0; i < n; i++) { const a = man.bones[i * 2], b = man.bones[i * 2 + 1], k = a < 5 ? -1 : (a - 5) % 9, t = b < 5 ? -1 : (b - 5) % 9; name[i] = k < 0 ? (a === 4 ? 1 : 0) : k >= 6 ? 2 : k === 0 || (k === 1 && t === 1) ? 3 : k === 4 || t === 5 ? 5 : 4; }
  const to = new Uint32Array(n), order = [], parts = []; for (let k = 0; k < 6; k++) { const a = order.length; for (let i = 0; i < n; i++) if (name[i] === k) { to[i] = order.length; order.push(i); } parts.push([NAMES[k], a, order.length]); }
  const geo = new THREE.BufferGeometry(), pick = (A, w) => { const o = new A.constructor(A.length); order.forEach((i, j) => { for (let e = 0; e < w; e++) o[j * w + e] = A[i * w + e]; }); return o; };
  for (const [k, w] of [['position', 3], ['normal', 3], ['aS', 1]]) geo.setAttribute(k, new THREE.BufferAttribute(pick(g.attributes[k].array, w), w)); const I = g.index.array, O = new I.constructor(I.length); for (let i = 0; i < I.length; i++) O[i] = to[I[i]]; geo.setIndex(new THREE.BufferAttribute(O, 1));
  const bones = pick(man.bones, 2), share = pick(man.share, 1), stood = { geo: geo.clone(), bones, share }; dressed(stood, home, geo); geo.computeBoundingSphere(); const L = home.leg[1], A = home.arm[1], yz = (p) => [p[1], p[2]];
  const joints = { ...J0, hip: yz(home.root), neck: yz(home.neck), chest: yz([0, 1, 2].map((e) => (home.root[e] + home.neck[e]) / 2)), head: { ...J0.head, y: home.head[1], z: home.head[2] }, shoulder: A.shoulder, elbow: A.elbow, wrist: A.wrist, hand: A.fist, knee: L.knee, ankle: L.ankle, toe: L.ankle.map((v, e) => v + spun(L.foot, sub(REST.toe, REST.ankle))[e]), hips: L.hip[0] };
  return { rider: geo, parts, joints, bones, share, F, home };
}
/** wear a state of ride.js: points and which way they look. sat = what sitDown handed back */
export function wear(sat, s, lean, up, geo) { const K = seated(sat.F, s, lean, up); dressed({ geo: sat.rider, bones: sat.bones, share: sat.share }, since(K, sat.home), geo); return K; }

/** a rider who was drawn for his machine alone keeps his own clothes: his points are hung on the same bones, by the part they belong to and how far along it they lie */
export function hangOn(G, fit) {
  const J = G.joints, F = fitOf(J, fit), home = seated(F, createRide().rest(CALM), 0), P = G.rider.attributes.position.array, n = P.length / 3, bones = new Uint8Array(n * 2), share = new Float32Array(n), w = J.wrist || J.hand, H = [J.hips ?? 0.09, ...J.hip];
  const past = (p, a, b) => { const v = sub(b, a), l = len(v); return ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / l - l; }; // metres beyond the end b of a bone, along it
  const chain = (i, v, a, mid, b, r) => { const t = clamp(v / r, -1, 1); if (t < 0) { bones[i * 2] = a; bones[i * 2 + 1] = mid; share[i] = 1 + t; } else { bones[i * 2] = mid; bones[i * 2 + 1] = b; share[i] = t; } }, waist = home.waist, neck = [0, ...J.neck];
  for (const [name, from, to] of G.parts) for (let i = from; i < to; i++) {
    const x = Math.abs(P[i * 3]), p = [x, P[i * 3 + 1], P[i * 3 + 2]], q = [0, p[1], p[2]], b = P[i * 3] < 0 ? 5 : 14;
    if (name === 'head') bones[i * 2] = bones[i * 2 + 1] = 4; else if (name === 'back') { const u = past(q, waist, neck); if (u > -0.05) chain(i, u - 0.02, 2, 3, 4, 0.07); else chain(i, past(q, home.root, waist), 0, 1, 2, 0.12); }
    else if (name === 'arm') chain(i, past(p, J.shoulder, J.elbow), b + 6, b + 7, b + 8, 0.06); else if (name === 'thigh') chain(i, Math.min(0, past(p, H, J.knee)), b, b + 1, b + 2, 0.075); else if (name === 'shin') { const u = past(p, J.knee, J.ankle); if (u > -0.06) chain(i, u, b + 2, b + 3, b + 4, 0.05); else chain(i, Math.max(0, past(p, H, J.knee)), b, b + 1, b + 2, 0.075); }
    else bones[i * 2] = bones[i * 2 + 1] = b + 4;
  }
  return { rider: G.rider, parts: G.parts, joints: J, bones, share, F, home };
}
