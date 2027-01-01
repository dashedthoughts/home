// The rider off his bike: one figure with real joints, for you, for the others and for the patrol. Forward is -z, right is +x, metres, the road is y = 0.
//   fly    thrown over the bars, arms out, turning about his own length   ·   slide   one roll, then on his back, feet coming round to the front
//   up     sits up, one hand on the road, one knee, the other foot, and stands   ·   run   a true gait   ·   mount   lifts the machine by the bar and the tail, swings a leg over
// He is posed by where his hips, hands and feet are to be; knees and elbows are worked out, so no bone ever gets longer and none bends the wrong way.
// A foot on the ground is held there: where it came down is kept as a place in the world till it leaves it again. No GL in here: test/figures-fight.test.mjs runs all of it.
import * as THREE from 'three';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, PI = Math.PI;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), to = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const Q = () => new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), W = new THREE.Vector3(), MM = new THREE.Matrix4();
/** pitch (+ looks up), yaw (+ turns left), roll (+ leans left) */
const turned = (p = 0, y = 0, r = 0) => Q().setFromEuler(EU.set(p, y, r, 'YXZ')), spun = (q, a) => { V.set(a[0], a[1], a[2]).applyQuaternion(q); return [V.x, V.y, V.z]; };

/** how he stands when nothing moves him: the right side. A man of 1.78 and 70 kg, in boots and a helmet: lengths and sections are the mean of measured men of that size */
export const REST = { hip: [0.092, 0.945, 0], knee: [0.1, 0.505, -0.01], ankle: [0.106, 0.085, 0.014], ball: [0.118, 0, -0.115], toe: [0.12, 0.01, -0.22], heel: [0.106, 0, 0.085], root: [0, 0.945, 0], waist: [0, 1.07, 0.012], neck: [0, 1.495, 0.018], head: [0, 1.68, -0.014], shoulder: [0.182, 1.43, 0.014], elbow: [0.262, 1.153, 0.03], wrist: [0.312, 0.895, -0.01], fist: [0.318, 0.815, -0.016] };
const on = (p, s) => [p[0] * s, p[1], p[2]], gap = (a, b) => len(sub(a, b));
export const BONES = { thigh: gap(REST.hip, REST.knee), shin: gap(REST.knee, REST.ankle), upper: gap(REST.shoulder, REST.elbow), fore: gap(REST.elbow, REST.wrist) }, LEG = BONES.thigh + BONES.shin, ARM = BONES.upper + BONES.fore;

/** the middle joint when both bones keep their length: it bends towards the direction h */
function joint(a, b, la, lb, h) {
  const d = sub(b, a), D = len(d) || 1e-6, u = [d[0] / D, d[1] / D, d[2] / D], L = clamp(D, Math.sqrt(la * la + lb * lb - 1.76 * la * lb) /* flesh is in the way: no limb folds flat */, (la + lb) * 0.9995), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), k = dot(h, u), p = unit([h[0] - u[0] * k, h[1] - u[1] * k, h[2] - u[2] * k]);
  return { mid: [a[0] + u[0] * f + p[0] * g, a[1] + u[1] * f + p[1] * g, a[2] + u[2] * f + p[2] * g], end: [a[0] + u[0] * L, a[1] + u[1] * L, a[2] + u[2] * L], axis: unit(cross(u, h)) };
}
/** a bone as a turn: it runs along dir, and axis is the hinge at its end (from his left to his right) */
function bone(dir, axis, out = Q()) { const y = unit([-dir[0], -dir[1], -dir[2]]), k = dot(axis, y), x = unit([axis[0] - y[0] * k, axis[1] - y[1] * k, axis[2] - y[2] * k]), z = cross(x, y); MM.set(x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, 0, 0, 0, 1); return out.setFromRotationMatrix(MM); }
const HOME = {}; for (const s of [-1, 1]) for (const [k, a, b] of [['thigh', 'hip', 'knee'], ['shin', 'knee', 'ankle'], ['upper', 'shoulder', 'elbow'], ['fore', 'elbow', 'wrist']]) HOME[k + s] = bone(sub(on(REST[b], s), on(REST[a], s)), [1, 0, 0]).invert();

// ---------------------------------------------------------------- what a pose is, and the skeleton it makes
/** a pose: p, q = the hips · c, h = chest and head · for each side (0 left, 1 right): a, k, f = ankle, which way the knee points, the foot · w, e = wrist, which way the elbow points. All in his own frame */
const blank = () => ({ p: [0, 0.94, 0], q: Q(), c: Q(), h: Q(), a: [[0, 0, 0], [0, 0, 0]], k: [[0, 0, -1], [0, 0, -1]], f: [Q(), Q()], w: [[0, 0, 0], [0, 0, 0]], e: [[0, 0, 1], [0, 0, 1]] });
function blend(A, B, t, o = blank()) { o.p = to(A.p, B.p, t); o.q.slerpQuaternions(A.q, B.q, t); o.c.slerpQuaternions(A.c, B.c, t); o.h.slerpQuaternions(A.h, B.h, t); for (let i = 0; i < 2; i++) { o.a[i] = to(A.a[i], B.a[i], t); o.k[i] = to(A.k[i], B.k[i], t); o.f[i].slerpQuaternions(A.f[i], B.f[i], t); o.w[i] = to(A.w[i], B.w[i], t); o.e[i] = to(A.e[i], B.e[i], t); } return o; }
/** the hinge of a knee as it is when a leg swings out from the hip that way and is not twisted: from his left to his right, carried along by the leg */
export function plainHinge(q, u) { return spun(TURN.setFromUnitVectors(FROM.set(...spun(q, [0, -1, 0])), TO.set(u[0], u[1], u[2])), spun(q, [1, 0, 0])); }
const TURN = new THREE.Quaternion(), FROM = new THREE.Vector3(), TO = new THREE.Vector3();
/** where a knee may point: where the pose wants it, as long as hip and foot go along. Between two poses it could else swing round behind him */
function kneeWay(T, i, H, A) { const u = unit(sub(A, H)), a = cross(u, T.k[i]), l = len(a), hinge = plainHinge(T.q, u), R = add(hinge, spun(T.f[i], [0.5, 0, 0])), k = dot(R, u), r = unit([R[0] - u[0] * k, R[1] - u[1] * k, R[2] - u[2] * k]); const x = l > 1e-4 ? a.map((v) => v / l) : r, w = Math.max(0, 0.72 - dot(x, r)) * 2.4; return cross(unit(add(x, r.map((v) => v * w))), u); }
/** a knee that would be in the road goes up; and where up would be backwards (the foot under him or behind him, or he lies on his face) it goes out to the side */
function liftWay(T, i, H, A) { const u = unit(sub(A, H)), up = dot(cross(u, [0, 1, 0]), plainHinge(T.q, u)), a = spun(T.q, [i * 2 - 1, 0, 0]), k = ss(0.1, 0.4, up), f = (0.62 * a[1]) / (Math.abs(a[1]) + 0.12); return [a[0] * f * (1 - k), mix(a[1] * f + 0.06, 0.45, k), a[2] * f * (1 - k)]; }
/** the places on his body the limbs hang from */
const hipOf = (T, i) => add(T.p, spun(T.q, sub(on(REST.hip, i * 2 - 1), REST.root))), waistOf = (T) => add(T.p, spun(T.q, sub(REST.waist, REST.root))), chestAt = (T, p) => add(waistOf(T), spun(T.c, sub(p, REST.waist))), shoulderOf = (T, i) => chestAt(T, on(REST.shoulder, i * 2 - 1));
/** the round things he is made of, for whoever asks how low he lies: [where in the rest pose, how thick, pelvis or chest or head] */
const BULK = [[[0, 0.93, 0.03], 0.125, 'q'], [[0.07, 0.9, 0.03], 0.105, 'q'], [[-0.07, 0.9, 0.03], 0.105, 'q'], [[0, 1.12, 0], 0.112, 'c'], [[0.07, 1.355, 0], 0.13, 'c'], [[-0.07, 1.355, 0], 0.13, 'c'], [[0, 1.365, 0.07], 0.1, 'c'], [[0.182, 1.43, 0.014], 0.075, 'c'], [[-0.182, 1.43, 0.014], 0.075, 'c'], [[0, 1.702, 0.012], 0.153, 'h'], [[0, 1.642, -0.03], 0.145, 'h']];
const lowOf = (T) => { const neck = chestAt(T, REST.neck); let low = 9; for (const [p, r, w] of BULK) { const y = (w === 'q' ? add(T.p, spun(T.q, sub(p, REST.root))) : w === 'c' ? chestAt(T, p) : add(neck, spun(T.h, sub(p, REST.neck))))[1] - r; if (y < low) low = y; } return low; };
const SOLE = [REST.ball, REST.heel, [0.106, 0.04, 0.086]], TIP = sub(REST.toe, REST.ball);
/** how far the foot reaches under its ankle, turned as it is. The toes are not asked: they bend */
const under = (q, s) => { let low = 0; for (const p of SOLE) low = Math.min(low, spun(q, sub(on(p, s), on(REST.ankle, s)))[1]); const up = spun(q, [0, 1, 0])[1], m = Math.max(ss(0.4, 0.1, up), ss(0.3, 0.65, Math.abs(spun(q, [1, 0, 0])[1]))); if (m > 0) low = mix(low, Math.min(low, spun(q, sub(on(REST.toe, s), on(REST.ankle, s)))[1]) - 0.04, m); /* on its edge or on its toes the whole boot counts, and it has a width */ return -low; };

/** from a pose to a skeleton: where every joint is, and how every bone is turned. Nothing of it gets under the road */
export function solve(T, floor = 0) {
  const K = { root: T.p, q: T.q, c: T.c, h: T.h, waist: waistOf(T), neck: null, leg: [], arm: [], bones: [] }; K.neck = chestAt(T, REST.neck); K.head = add(K.neck, spun(T.h, sub(REST.head, REST.neck)));
  const B = K.bones, put = (q, from, at) => B.push({ q, from, at }), half = (a, b) => Q().slerpQuaternions(a, b, 0.5);
  put(T.q, REST.root, T.p); put(half(T.q, T.c), REST.waist, K.waist); put(T.c, REST.waist, K.waist); put(half(T.c, T.h), REST.neck, K.neck); put(T.h, REST.neck, K.neck);
  /** a limb whose middle joint would lie in the road bends a little more upwards */
  const held = (a, b, la, lb, h, r, go = [0, 0.45, 0]) => { let L = joint(a, b, la, lb, h); for (let i = 1; i < 7 && L.mid[1] < floor + r - 1e-3; i++) L = joint(a, b, la, lb, add(unit(h), go.map((v) => v * i))); return L; };
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1, H = hipOf(T, i), A = [T.a[i][0], Math.max(T.a[i][1], floor + under(T.f[i], s)), T.a[i][2]], L = held(H, A, BONES.thigh, BONES.shin, kneeWay(T, i, H, A), 0.062, liftWay(T, i, H, A)), hinge = L.axis, foot = T.f[i];
    const th = bone(sub(L.mid, H), hinge).multiply(HOME['thigh' + s]), sh = bone(sub(L.end, L.mid), hinge).multiply(HOME['shin' + s]); K.leg.push({ hip: H, knee: L.mid, ankle: L.end, ball: add(L.end, spun(foot, sub(on(REST.ball, s), on(REST.ankle, s)))), axis: hinge, foot, toes: null }); const G = K.leg[i], tip = spun(foot, on(TIP, s)), need = floor + 0.004 - G.ball[1] - tip[1], toes = need > 0 ? foot.clone().multiply(turned(Math.min(1.25, Math.asin(clamp((floor + 0.004 - G.ball[1]) / len(TIP), -1, 1)) - Math.asin(clamp(tip[1] / len(TIP), -1, 1))), 0, 0)) : foot; G.toes = toes;
    const S = shoulderOf(T, i), w = [T.w[i][0], Math.max(T.w[i][1], floor + 0.05), T.w[i][2]]; let M, pin, up, fo; for (let g = 0; g < 4; g++) { M = held(S, w, BONES.upper, BONES.fore, T.e[i], 0.05); pin = [-M.axis[0], -M.axis[1], -M.axis[2]]; up = bone(sub(M.mid, S), pin).multiply(HOME['upper' + s]); fo = bone(sub(M.end, M.mid), pin).multiply(HOME['fore' + s]); const f = floor + 0.045 - M.end[1] - spun(fo, sub(on(REST.fist, s), on(REST.wrist, s)))[1]; if (f < 0.001) break; w[1] += f * 1.2; } // the fist hangs on beyond the wrist, and it stays over the road too
    K.arm.push({ shoulder: S, elbow: M.mid, wrist: M.end, axis: pin, fist: add(M.end, spun(fo, sub(on(REST.fist, s), on(REST.wrist, s)))), q: fo });
    put(th, on(REST.hip, s), H); put(half(th, sh), on(REST.knee, s), L.mid); put(sh, on(REST.knee, s), L.mid); put(half(sh, foot), on(REST.ankle, s), L.end); put(foot, on(REST.ankle, s), L.end); put(toes, on(REST.ball, s), G.ball);
    put(up, on(REST.shoulder, s), S); put(half(up, fo), on(REST.elbow, s), M.mid); put(fo, on(REST.elbow, s), M.mid);
  }
  return K;
}
/** the numbers of the bones in K.bones */
const PELVIS = 0, WAIST = 1, CHEST = 2, NECK = 3, HEAD = 4, SIDE = (s) => (s < 0 ? 5 : 14), THIGH = 0, KNEE = 1, SHIN = 2, HOCK = 3, FOOT = 4, TOES = 5, UPPER = 6, ELBOW = 7, FORE = 8;

// ---------------------------------------------------------------- the poses
/** an arm by its angles, in the frame of his chest: swing = forward (+), wide = away from the body, bend = the elbow, in = how far the forearm comes across him */
function reachOf(T, i, swing, wide, bend, cross_ = 0.25) {
  const s = i * 2 - 1, S = shoulderOf(T, i), cw = Math.cos(wide), up = [s * Math.sin(wide), -cw * Math.cos(swing), -cw * Math.sin(swing)], a = swing + bend, fo = unit([s * (Math.sin(wide) * 0.4 - cross_ * Math.sin(Math.min(bend, 1.6))), -Math.cos(a), -Math.sin(a)]), E = [up[0] * BONES.upper, up[1] * BONES.upper, up[2] * BONES.upper], w = [E[0] + fo[0] * BONES.fore, E[1] + fo[1] * BONES.fore, E[2] + fo[2] * BONES.fore], n = unit(w), k = dot(E, n);
  T.w[i] = add(S, spun(T.c, w)); T.e[i] = spun(T.c, len(sub(E, n.map((v) => v * k))) > 1e-3 ? sub(E, n.map((v) => v * k)) : [0, 0, 1]);
}
/** a leg by its angles, in the frame of his hips: swing = forward (+), wide, bend = the knee, flex = the toes up (+) */
function strideOf(T, i, swing, wide, bend, flex = 0) {
  const s = i * 2 - 1, H = hipOf(T, i), cw = Math.cos(wide), th = [s * Math.sin(wide), -cw * Math.cos(swing), -cw * Math.sin(swing)], a = swing - bend, sh = [s * Math.sin(wide) * 0.7, -Math.cos(a) * cw, -Math.sin(a) * cw], E = th.map((v) => v * BONES.thigh), w = E.map((v, j) => v + sh[j] * BONES.shin), n = unit(w), k = dot(E, n), p = sub(E, n.map((v) => v * k));
  T.a[i] = add(H, spun(T.q, w)); T.k[i] = spun(T.q, len(p) > 1e-3 ? p : [0, 0, -1]); T.f[i] = T.q.clone().multiply(turned(a + flex, 0, 0));
}
/** his length lies along the road, head to the front and face down; psi = turned round on the road, rho = rolled about his own length */
const laid = (psi, rho, tilt = 0) => turned(0, psi, 0).multiply(turned(-PI / 2 + tilt, 0, 0)).multiply(turned(0, rho, 0));

/** the whole of him, limbs and all, with his lowest point at a height, and his middle over the place the rules have him at */
function dropped(T, y) { const was = T.p; T.p = [0, 0, 0.25]; T.p[1] = y - lowOf(T); const d = sub(T.p, was); for (let i = 0; i < 2; i++) { T.a[i] = add(T.a[i], d); T.w[i] = add(T.w[i], d); } return T; }

/** through the air. t = seconds since he came off, u = how high he is */
function flying(f) {
  const T = blank(), t = f.t, s = f.side || 1, o = ss(0, 0.3, t), k = ss(0.45, 0.95, t), wave = Math.sin(t * 11), wave2 = Math.sin(t * 9 + 1);
  T.q = laid(s * 0.25 * o + 0.5 * s * k, s * (0.35 * o + 1.55 * k), mix(0.75, 0.12, o)); T.c = T.q.clone().multiply(turned(mix(-0.35, 0.28, o) - 0.45 * k, s * 0.2 * o, 0)); T.h = T.c.clone().multiply(turned(mix(0.5, 0.42, o) - 0.75 * k, 0, 0));
  for (let i = 0; i < 2; i++) { const e = i ? 1 : -1, near = e === s; // arms out before him and to the sides, never the same on both, then in for the landing
    reachOf(T, i, mix(1.25, near ? 2.35 : 1.9, o) - 0.9 * k + 0.16 * wave * e, mix(0.35, near ? 0.75 : 1.05, o) - 0.35 * k, mix(0.55, 0.42, o) + 0.9 * k + 0.12 * wave2 * e, 0.1); strideOf(T, i, mix(1.25, near ? 0.15 : 0.7, o) + 0.5 * k + 0.14 * wave2 * e, mix(0.35, 0.3, o), mix(1.5, near ? 0.75 : 1.35, o) + 0.1 * wave, -0.45 * o); }
  return dropped(T, Math.max(0, f.y || 0));
}
/** along the road: a roll about his own length if he comes down fast, then on his back, arms and heels off the ground, feet coming round to the front */
function sliding(f, fast = f.V > 7) {
  const T = blank(), t = f.t, s = f.side || 1, r = fast ? 0.85 : 0.35, u = clamp(t / r, 0, 1), k = 1 - (1 - u) ** 1.7, tuck = fast ? Math.sin(PI * clamp(t / r, 0, 1)) : 0, calm = ss(0, 5, f.V), b = Math.sin(t * 13) * 0.05 * calm, rho = mix(1.9, fast ? 3 * PI : PI, k), psi = mix(0.75, PI, ss(0.1, r + 0.5, t));
  T.q = laid(s * psi, s * rho, 0.04); T.c = T.q.clone().multiply(turned(-0.13 - 0.4 * tuck, 0, 0)); T.h = T.c.clone().multiply(turned(-0.34 - 0.3 * tuck, s * 0.14, 0));
  for (let i = 0; i < 2; i++) { const e = i ? 1 : -1, near = e === s; reachOf(T, i, mix(near ? 0.16 : 0.3, 0.95, tuck) + b * e * 2, mix(near ? 0.95 : 0.7, 0.12, tuck), mix(near ? 0.25 : 0.85, 1.9, tuck), 0.3); strideOf(T, i, mix(near ? 0.13 : 0.78, 0.75, tuck) + b * e, mix(near ? 0.3 : 0.16, 0.06, tuck), mix(near ? 0.12 : 1.22, 1.2, tuck), mix(near ? -0.2 : 0.2, -0.4, tuck)); }
  return dropped(T, Math.max(0, f.y || 0) + 0.004);
}
/** the keys of getting up, for one who has the knee of side -s on the road */
function rising(s) {
  const L = s < 0 ? 0 : 1, F = 1 - L, key = (p, q, c, h, set) => { const T = blank(); T.p = p; T.q = q; T.c = q.clone().multiply(c); T.h = h; set(T); return T; }, flat = (y = 0) => turned(0, y, 0);
  const back = sliding({ t: 9, side: s, V: 0, y: 0 }, false); // where the slide left him
  const sit = key([0, 0.135, 0.22], turned(0.42), turned(-0.62, s * 0.22, 0), turned(-0.1, -s * 0.1, 0), (T) => { T.a[L] = [s * 0.13, 0.085, -0.28]; T.a[F] = [-s * 0.2, 0.085, -0.4]; T.k[L] = [s * 0.2, 1, -0.5]; T.k[F] = [-s * 0.35, 1, -0.5]; T.f[L] = flat(-s * 0.1); T.f[F] = turned(0.12, s * 0.2, 0); T.w[L] = [s * 0.36, 0.055, 0.42]; T.e[L] = [s * 0.5, 0.2, 1]; T.w[F] = [-s * 0.2, 0.46, -0.16]; T.e[F] = [-s, -0.3, 0.4]; });
  const kneel = key([-s * 0.02, 0.5, 0.0], turned(-0.3, s * 0.08, 0), turned(-0.42, s * 0.12, 0), turned(-0.12), (T) => { T.a[L] = [s * 0.14, 0.085, -0.3]; T.k[L] = [s * 0.12, 0.5, -1]; T.f[L] = flat(-s * 0.08); T.a[F] = [-s * 0.11, 0.17, 0.42]; T.k[F] = [-s * 0.05, -0.6, -1]; T.f[F] = turned(-1.15, 0, 0); T.w[L] = [s * 0.16, 0.6, -0.36]; T.e[L] = [s, 0.1, 0.5]; T.w[F] = [-s * 0.34, 0.06, -0.42]; T.e[F] = [-s * 0.8, 0.1, 0.7]; });
  const push = key([0, 0.73, -0.1], turned(-0.55, s * 0.05, 0), turned(-0.35, s * 0.1, 0), turned(-0.02), (T) => { T.a[L] = [s * 0.13, 0.085, -0.26]; T.k[L] = [s * 0.08, 0.2, -1]; T.f[L] = flat(-s * 0.05); T.a[F] = [-s * 0.1, 0.16, 0.36]; T.k[F] = [-s * 0.05, -0.3, -1]; T.f[F] = turned(-0.95, 0, 0); T.w[L] = [s * 0.27, 0.7, -0.4]; T.e[L] = [s, 0, 0.8]; T.w[F] = [-s * 0.36, 0.5, -0.38]; T.e[F] = [-s, 0.2, 0.8]; });
  const off = key([0, 0.9, -0.06], turned(-0.2, 0, 0), turned(-0.06), turned(0), (T) => { T.a[L] = [s * 0.1, 0.13, 0.16]; T.k[L] = [0, 0, -1]; T.f[L] = turned(-0.5, 0, 0); T.a[F] = [-s * 0.09, 0.3, -0.22]; T.k[F] = [0, 0.3, -1]; T.f[F] = turned(-0.15, 0, 0); reachOf(T, L, 0.6, 0.2, 1.5); reachOf(T, F, -0.55, 0.25, 1.35); });
  return [[0, back], [0.27, sit], [0.58, kneel], [0.8, push], [1, off]];
}
const KEYS = {}, risen = (f, u) => { const s = f.side < 0 ? -1 : 1, K = (KEYS[s] ||= rising(s)); let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], k = ss(0, 1, (u - a) / (b - a)), T = blend(A, B, k); if (i === 1) { const F = f.side < 0 ? 1 : 0; T.a[F][1] += 0.1 * Math.sin(PI * k); T.p[1] += 0.11 * Math.sin(PI * k); } /* the foot he tucks under him is lifted over the road */ return T; };

// the run. L = metres from one print of a foot to the next of the same one · TREAD = how far he travels over a foot that stands
export const strideLen = (v) => 0.75 + 0.5 * v; const TREAD = 0.84, FORE_ = 0.415, dutyOf = (v) => clamp(TREAD / strideLen(v), 0.18, 0.66);
/** where in its step a foot is. ph 0..1: from its coming down to its coming down again */
function footAt(ph, v) { const d = dutyOf(v); return ph < d ? { down: true, u: ph / d } : { down: false, u: (ph - d) / (1 - d) }; }
const HOCKED = sub(REST.ankle, REST.ball); // from the ball of the foot to the ankle
function roll(u, v) { const e = ss(0.42, 1, u); return -(0.5 + 0.08 * Math.min(v, 6)) * e; } // the heel comes up over the ball, which stays where it is
function running(f, G, M, inv) {
  const T = blank(), v = Math.max(0, f.V), go = ss(0.15, 2.2, v), hard = ss(1.5, 5.5, v), d = dutyOf(v), a = G.ph * 2 * PI, sw = Math.cos(a - d * PI), bob = Math.cos(2 * (a - d * PI));
  T.p = [Math.sin(a - d * PI + PI / 2) * 0.012 * go, mix(0.925, 0.885, hard) - mix(0.008, 0.032, hard) * bob * go, -0.02 - 0.05 * hard]; const lean = -(0.03 + 0.17 * hard + 0.03 * clamp((G.push || 0) / 4, -1, 1.5));
  const twist = Math.sin(a - d * PI) * go; // which leg is forward: + his right one swings through
  T.q = turned(lean * 0.6, twist * 0.1, sw * 0.03 * go); T.c = turned(lean * 1.7, -twist * (0.1 + 0.16 * hard), -sw * 0.02 * go); T.h = turned(-0.05 * hard, -twist * 0.02, 0); // the helmet stays level and looks where he goes
  const ease = G.easy ? 1 - go : 0; if (ease) { T.p[0] += 0.034 * ease; T.p[1] -= 0.012 * ease; T.q.multiply(turned(0, 0.05 * ease, 0.055 * ease)); T.c.multiply(turned(0, -0.03 * ease, -0.035 * ease)); T.h.multiply(turned(0, 0.06 * ease, 0)); }
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1, P = G.feet[i], ph = (G.ph + i * 0.5) % 1, at = footAt(ph, v), wide = mix(0.1, 0.05, hard), Y = -FORE_; let ball, tip;
    if (go < 0.02) { ball = G.easy ? (i ? [0.125, 0, REST.ball[2] + 0.035] : [-0.215, 0, REST.ball[2] - 0.035]) : [s * 0.13, 0, REST.ball[2] + 0.02]; tip = 0; P.at = null; }
    else if (at.down) {
      if (!P.at) { const z = mix(Y, Y + TREAD, at.u); V.set(s * wide, 0, z).applyMatrix4(M); P.at = [V.x, V.y, V.z]; } // it comes down here, and here it stays
      V.set(...P.at).applyMatrix4(inv); ball = [V.x, V.y, V.z]; tip = roll(at.u, v); P.off = [ball[0], ball[1], ball[2], tip];
    } else {
      P.at = null; const o = P.off || [s * wide, 0, Y + TREAD, roll(1, v)], u = at.u, T_ = strideLen(v) * (1 - d) * 0.42, u2 = u * u, u3 = u2 * u, z = (2 * u3 - 3 * u2 + 1) * o[2] + (u3 - 2 * u2 + u) * T_ + (-2 * u3 + 3 * u2) * Y + (u3 - u2) * T_ * 0.8; // it leaves the road and meets it at the pace the road goes by
      const up = Math.sin(PI * u ** 0.72) ** 1.25; ball = [mix(o[0], s * wide, ss(0, 0.6, u)), o[1] * (1 - u) + mix(0.07, 0.34, hard) * up, z]; tip = mix(o[3], 0.16, ss(0.12, 0.92, u)) - 0.42 * hard * Math.sin(PI * clamp(u / 0.75, 0, 1)) * (1 - u); if (u > 0.9) tip *= 1 - ss(0.9, 1, u);
    }
    T.f[i] = turned(tip, -s * 0.06, 0); T.a[i] = add(ball, spun(T.f[i], on(HOCKED, s))); T.k[i] = [s * 0.05, 0.12, -1];
    const arm = -Math.cos(2 * PI * ph - d * PI + 1.48) * go; // each arm goes with the other leg
    reachOf(T, i, 0.05 + arm * mix(0.4, 0.78, hard) * (arm > 0 ? 0.85 : 1), 0.17 + 0.1 * hard, mix(0.35, 1.55, hard) + 0.22 * arm * hard, 0.32 * hard + 0.12);
  }
  // as high as the leg he stands on allows
  let most = 9; for (let i = 0; i < 2; i++) { if (!footAt((G.ph + i * 0.5) % 1, v).down && go > 0.02) continue; const H = hipOf(T, i), A = T.a[i], x = H[0] - A[0], z = H[2] - A[2], r = LEG * 0.994, y = Math.sqrt(Math.max(0.04, r * r - x * x - z * z)); most = Math.min(most, A[1] + y - (H[1] - T.p[1])); } if (most < T.p[1]) T.p[1] = most;
  return T;
}

/** the moments of the lifting, as shares of the whole: down to it, the machine comes up, he turns to the front, the leg goes over, he sits */
export const LIFT = { grip: 0.1, up: 0.46, turn: 0.52, over: 0.95 }, liftOf = (u) => ss(LIFT.grip, LIFT.up, u);
/** B = the machine: { J: the joints of its rider, at(p) => where a place on it is just now, in the frame of the machine on the road, side: the side it lies on } */
function mounting(u, B) {
  const { J, at, side: s } = B, L = s < 0 ? 0 : 1, F = 1 - L, k = liftOf(u), turn = ss(LIFT.up - 0.2, LIFT.turn + 0.08, u) /* he comes round while it still comes up */, over = clamp((u - LIFT.turn) / (LIFT.over - LIFT.turn), 0, 1), ov = ss(0, 1, over), home = ss(LIFT.over - 0.06, 1, u), hx = J.hips ?? 0.09, W_ = J.wrist || J.hand, seat = [0, J.hip[0], J.hip[1]], ride = Math.atan2(J.neck[1] - J.hip[1], J.neck[0] - J.hip[0]); // ride: how far his back leans forward in the saddle (minus)
  const T = blank(), deep = ss(0, LIFT.grip, u) * (1 - ss(LIFT.grip, LIFT.up, u)), zc = mix((W_[2] + J.hip[1]) / 2 + 0.06, J.hip[1], turn), out = mix(mix(1.22, 0.6, k), 0.36, turn);
  // facing the machine, then facing the front beside it, then on it
  const yaw = s * (PI / 2) * (1 - turn), stand = [s * out, mix(0.9, 0.55, deep) , zc], over0 = [s * 0.27, Math.max(0.84, J.hip[0] + 0.0), J.hip[1] + 0.02]; T.p = to(to(stand, over0, ss(0, 0.45, over)), seat, ss(0.4, 1, over)); T.p[1] += 0.05 * Math.sin(PI * ss(0.1, 0.9, over));
  const back = to([-(0.12 + 0.62 * deep), 0, 0], [-0.42 - 0.16 * Math.sin(PI * over), 0, 0], turn)[0]; T.q = turned(mix(back, ride * 0.85, home), yaw, s * 0.16 * Math.sin(PI * over)); T.c = T.q.clone().multiply(turned(mix(-0.12 - 0.42 * deep, ride * 0.2, home), 0, 0)); T.h = turned(mix(-0.25 - 0.35 * deep, -0.04, turn), yaw * 0.9, 0);
  const fz = zc, spread = 0.17;
  // the feet: apart along the machine while he lifts, two short steps in as it comes up; then the outer one stands and the inner one goes over
  const in1 = ss(0, 0.5, k), in2 = ss(0.45, 1, k), nearA = [s * mix(mix(1.2, 0.66, in1), 0.4, turn), 0.085 + 0.06 * Math.sin(PI * clamp(k * 2, 0, 1)) + 0.05 * Math.sin(PI * turn), mix(fz - spread, J.hip[1] + 0.02, turn)], farA = [s * mix(mix(1.26, 0.72, in2), 0.34, turn), 0.085 + 0.06 * Math.sin(PI * clamp(k * 2 - 1, 0, 1)) + 0.05 * Math.sin(PI * turn), mix(fz + spread, J.hip[1] + 0.24, turn)];
  const peg = (i) => { const e = i * 2 - 1; return [J.ankle[0] * e, J.ankle[1], J.ankle[2]]; }, toe = J.toe || [J.ankle[0], J.ankle[1] - 0.06, J.ankle[2] - 0.18], pegQ = turned(Math.atan2(toe[1] - J.ankle[1], -(toe[2] - J.ankle[2])) + 0.36, 0, 0), kneeOut = (e) => unit([J.knee[0] * e - hx * e, J.knee[1] - (J.hip[0] + J.ankle[1]) / 2, J.knee[2] - (J.hip[1] + J.ankle[2]) / 2]);
  { const i = L, e = s, A = to(nearA, peg(i), home); A[1] += 0.1 * Math.sin(PI * home); T.a[i] = A; T.k[i] = to(to([-s, 0.15, 0.0], [s * 0.15, 0.1, -1], turn), kneeOut(e), home); T.f[i] = turned(0, yaw, 0).slerp(pegQ, home); }
  { const i = F, e = -s, hy = Math.max(J.hip[0] + 0.2, 0.86), pts = [farA, [s * 0.3, 0.52, J.hip[1] + 0.52], [s * 0.02, hy + 0.13, J.hip[1] + 0.62], J.ankle[2] < J.hip[1] - 0.2 ? [-s * 0.78, hy - 0.22, J.hip[1] + 0.05] /* feet in front: nearly straight and wide round the side */ : [-s * 0.36, hy - 0.12, J.hip[1] + 0.4], peg(i)], g = ov * 4, j = Math.min(3, Math.floor(g)), r = g - j, c = (n) => pts[clamp(n, 0, 4)], A = [0, 1, 2].map((x) => { const p0 = c(j - 1)[x], p1 = c(j)[x], p2 = c(j + 1)[x], p3 = c(j + 2)[x]; return p1 + 0.5 * r * (p2 - p0 + r * (2 * p0 - 5 * p1 + 4 * p2 - p3 + r * (3 * (p1 - p2) + p3 - p0))); }); // round behind and over the tail in one curve
    T.a[i] = over > 0 ? A : farA; T.k[i] = to(to([-s, 0.15, 0.0], [-s * 0.1, 0.1, -1], turn), to([-s * 0.75, 0.25, -0.7], kneeOut(e), ss(0.3, 0.9, over)), ss(0.05, 0.4, over)); T.f[i] = turned(-0.75 * Math.sin(PI * ov), yaw, 0).slerp(pegQ, ss(0.65, 1, over)); }
  // the hands: one on the bar on the side it lies on, one on the tail; later both on the bars
  const bar = (e) => at([W_[0] * e, W_[1], W_[2]]), tail = at([s * 0.14, J.hip[0] - 0.06, J.hip[1] + 0.22]), reach = ss(0, LIFT.grip, u), iB = L, iT = F, hang = (i) => { const S = shoulderOf(T, i); return add(S, [0, -0.5, 0]); }; // he faces it: with the machine on its right side his right hand is the one towards the front
  T.w[iB] = to(hang(iB), bar(s), reach); T.e[iB] = to([s * 0.7, 0.1, -0.5], [s, -0.35, 0.45], turn); T.w[iT] = to(to(hang(iT), tail, reach), bar(-s), ss(LIFT.up - 0.04, LIFT.turn + 0.26, u)); T.e[iT] = to([s * 0.7, 0.1, 0.5], [-s, -0.3, 0.45], turn);
  if (home > 0) for (let i = 0; i < 2; i++) { const e = i * 2 - 1, S = J.shoulder, a = [S[0] * e, S[1], S[2]], b = [J.elbow[0] * e, J.elbow[1], J.elbow[2]], c = [W_[0] * e, W_[1], W_[2]], m = to(a, c, 0.5); T.e[i] = to(T.e[i], unit(sub(b, m)), home); }
  return T;
}

/** seconds of the phases that have a length of their own, if whoever moves him does not say (foot.dur) */
export const TIMES = { up: 0.7, mount: 0.7 };
/** The first picture of a fall is the last one in the saddle: how he sat, with his hands and shoulders where they were at that moment (sat: { hands, hips, shoulders }, taken off his points in the metres of the machine). From there he goes over into the flying pose */
function thrown(B) {
  const T = mounting(1, { ...B, at: (p) => p }), S = B.sat; if (!S) return T; T.p = add(T.p, sub(S.hips, [0, B.J.hip[0], B.J.hip[1]])); const now = to(shoulderOf(T, 0), shoulderOf(T, 1), 0.5), d = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...unit(sub(now, T.p))), new THREE.Vector3(...unit(sub(S.shoulders, T.p)))); for (const k of ['q', 'c', 'h']) T[k].premultiply(d);
  T.p = add(T.p, sub(S.shoulders, to(shoulderOf(T, 0), shoulderOf(T, 1), 0.5))); for (let i = 0; i < 2; i++) T.w[i] = S.hands[i]; return T;
}
/** one rider off his bike. step() is told where he is and hands back his skeleton; M = where his frame stands in the world (feet at 0, looking down -z), B = the machine, for the lifting */
/** easy: standing, he has his weight on one leg and the other foot out to the side */
export function createBody({ easy = false } = {}) {
  const G = { easy, ph: 0, V: 0, push: 0, feet: [{ at: null, off: null }, { at: null, off: null }] }, inv = new THREE.Matrix4(), was = { T: null }, now = {}; let phase = '', since = 9, last = null, fast = true;
  return {
    gait: G, get pose() { return last; }, reset() { phase = ''; last = null; since = 9; G.feet.forEach((p) => { p.at = p.off = null; }); },
    step(f, dt, M, B = null) {
      inv.copy(M).invert(); if (phase !== f.phase) { if (last && phase) { const other = f.phase === 'mount' || phase === 'mount'; was.T = other ? carry(last, now.M, inv) : last; was.off = null; since = 0; } else if (!last && f.phase === 'fly' && B && f.t < 0.1) { was.T = thrown(B); was.off = null; since = 0; } /* on his own way he takes his old pose along with him; only at the bike the place it is counted from is another */ if (f.phase === 'slide') fast = f.V > 7; if (f.phase === 'run') { G.feet.forEach((p) => { p.at = p.off = null; }); G.ph = f.side < 0 ? 0.02 : 0.52; G.V = f.V; } phase = f.phase; } else since += dt;
      if (f.phase === 'run') { if (dt > 0) { G.push += ((f.V - G.V) / dt - G.push) * Math.min(1, dt * 6); G.V = f.V; } G.ph = (G.ph + (Math.max(0, f.V) * dt) / strideLen(Math.max(0, f.V))) % 1; }
      const D = f.dur || TIMES[f.phase]; let T = f.phase === 'fly' ? flying(f) : f.phase === 'slide' ? sliding(f, fast) : f.phase === 'up' ? (f.t <= D ? risen(f, f.t / D) : blend(risen(f, 1), running({ V: 0 }, G, M, inv), ss(0, 0.35, f.t - D))) /* nobody lets him run yet: he stands */ : f.phase === 'mount' && B ? mounting(clamp(f.t / D, 0, 1), B) : running(f, G, M, inv);
      const fade = f.phase === 'mount' ? 0.3 : f.phase === 'run' ? 0.16 : f.phase === 'fly' ? 0.26 : 0.2; if (was.T && since < fade) { was.off ||= apart(was.T, T); T = nearer(T, was.off, 1 - ss(0, fade, since)); if (f.phase === 'mount') for (const a of T.a) a[1] += 0.05 * Math.sin(PI * since / fade); } else was.T = was.off = null;
      now.M = (now.M || new THREE.Matrix4()).copy(M); last = T; return solve(T);
    },
  };
}
/** how far the old pose is from the new one, limb by limb, and the new one with some of that left. What is left melts away while the new one already moves: a pose on its way between two others turned the long way round when he rolled fast */
function apart(A, B) { const q = (a, b) => a.clone().multiply(b.clone().invert()), v = (k) => A[k].map((a, i) => sub(a, B[k][i])); return { p: sub(A.p, B.p), q: q(A.q, B.q), c: q(A.c, B.c), h: q(A.h, B.h), f: A.f.map((a, i) => q(a, B.f[i])), a: v('a'), w: v('w'), k: v('k'), e: v('e') }; }
function nearer(T, D, k) { const o = blank(), q = (d, b) => Q().slerp(d, k).multiply(b), v = (n) => T[n].map((a, i) => to(a, add(a, D[n][i]), k)); o.p = to(T.p, add(T.p, D.p), k); o.q = q(D.q, T.q); o.c = q(D.c, T.c); o.h = q(D.h, T.h); o.f = T.f.map((a, i) => q(D.f[i], a)); o.a = v('a'); o.w = v('w'); o.k = v('k'); o.e = v('e'); return o; }
/** a pose out of one frame into another: he has moved on since */
function carry(T, from, inv) {
  MM.multiplyMatrices(inv, from); const q = Q().setFromRotationMatrix(MM), o = blank(), p = (a) => { V.set(...a).applyMatrix4(W_M); return [V.x, V.y, V.z]; }; W_M.copy(MM); o.p = p(T.p); o.q.copy(q).multiply(T.q); o.c.copy(q).multiply(T.c); o.h.copy(q).multiply(T.h);
  for (let i = 0; i < 2; i++) { o.a[i] = p(T.a[i]); o.w[i] = p(T.w[i]); o.k[i] = spun(q, T.k[i]); o.e[i] = spun(q, T.e[i]); o.f[i].copy(q).multiply(T.f[i]); } return o;
}
const W_M = new THREE.Matrix4();

// ---------------------------------------------------------------- his skin
/** the figure as it stands, drawn with the tools of the bikes (kit.js): K = kitOf(...). patrol = the plain one. Hands back { geo, skin } */
export function buildMan(K, patrol = false, word = null, spare = 1) { // spare = how finely his limbs are cut, 1 = as on foot: in the saddle the machine wants its share
  const { Mesh, SLOT, helmet, hi, lin, curve } = K, m = new Mesh(), C = SLOT.CLOTH, R = SLOT.RUBBER, D = SLOT.TRIM, P = SLOT.PAINT, HIDE = SLOT.PAINT + 0.12 /* leather in the colour of the machine: satin, no lacquer */, SEAM = SLOT.STRIPE + 0.12, PALE = SLOT.STRIPE + 0.12, N = hi ? 20 : 11, shell = Math.min(K.q, 0.85) /* the grade for the race */, parts = [], part = (name, f) => { const a = m.c; f(); parts.push([name, a, m.c]); }, tube = (pts, slot, seg = hi ? 12 : 7, ring = hi ? 14 : 8, pw = 1) => K.tube(m, pts, slot, Math.max(3, Math.round(seg * spare)), Math.max(5, Math.round(ring * spare)), pw);
  // height, middle, half width, how far to the front, how far to the back
  const ROWS = [[0.835, 0.012, 0.045, 0.04, 0.05], [0.862, 0.01, 0.112, 0.082, 0.1], [0.895, 0.008, 0.152, 0.094, 0.118], [0.932, 0.006, 0.167, 0.098, 0.126], [0.985, 0.004, 0.162, 0.1, 0.112], [1.04, 0.002, 0.15, 0.103, 0.096], [1.1, 0, 0.142, 0.107, 0.088], [1.155, 0, 0.139, 0.11, 0.09], [1.22, 0.002, 0.149, 0.116, 0.1], [1.285, 0.004, 0.174, 0.124, 0.113], [1.335, 0.005, 0.187, 0.124, 0.12], [1.38, 0.007, 0.193, 0.115, 0.12], [1.42, 0.01, 0.196, 0.101, 0.115], [1.452, 0.013, 0.189, 0.086, 0.104], [1.477, 0.014, 0.167, 0.077, 0.095], [1.5, 0.012, 0.133, 0.073, 0.088], [1.525, 0.007, 0.098, 0.069, 0.076], [1.55, 0.001, 0.08, 0.069, 0.071], [1.585, -0.008, 0.07, 0.067, 0.067]]; // hips, waist, ribs under the lats, the slope from the shoulders up to the collar
  const at = [1, 2, 3, 4].map((k) => curve(ROWS.map((r) => [r[0], r[k]]))), body = (y, a, e = 0) => { const c = Math.cos(a), s = Math.sin(a), cc = Math.sign(c) * Math.abs(c) ** 0.86, d = s < 0 ? at[2](y) : at[3](y); return [cc * (at[1](y) + e), y, at[0](y) + Math.sign(s) * Math.abs(s) ** 0.9 * (d + e)]; }, BACK = PI / 2, FRONT = -PI / 2;
  const laidOn = (y0, y1, a0, a1, slot, e, ny = hi ? 8 : 4, na = hi ? 10 : 5) => m.surf((u, w) => { const t = Math.min(1, 8 * Math.min(u, 1 - u, a1 - a0 > 6 ? 1 : w, a1 - a0 > 6 ? 1 : 1 - w)); return body(mix(y0, y1, u), mix(a0, a1, w), mix(-0.002, e, t)); }, lin(0, 1, hi ? ny + 2 : Math.max(4, ny)), hi ? lin(0, 1, na + 2) : lin(0, 1, na), slot);
  const ROUND = hi ? 28 : 16; // what goes all the way round is cut at the angles of the skin itself (laidOn adds two): cut anywhere else its straight pieces dip under. And its two edges lie under the skin, so it needs rows between them
  part('torso', () => {
    m.surf((y, a) => body(y, a), ROWS.map((r) => r[0]).filter((y, i) => hi || i % 2 === 0 || i === ROWS.length - 1), lin(0, 2 * PI, hi ? 30 : 16), C);
    if (!patrol) { if (!K.flat) /* flat: he leans against a seat */ tube([[0, 1.15, 0.082, 0.03, 0.012], [0, 1.23, 0.106, 0.064, 0.03], [0, 1.33, 0.132, 0.088, 0.046], [0, 1.42, 0.134, 0.08, 0.046], [0, 1.48, 0.112, 0.052, 0.034], [0, 1.512, 0.09, 0.02, 0.014]], P, 10, 10); for (const s of [-1, 1]) { laidOn(1.325, 1.45, s > 0 ? BACK - 1.42 : BACK + 0.3, s > 0 ? BACK - 0.3 : BACK + 1.42, HIDE, 0.0045); laidOn(0.93, 1.085, s > 0 ? BACK - 1.75 : BACK + 1.05, s > 0 ? BACK - 1.05 : BACK + 1.75, HIDE, 0.0045); }
      for (const s of [-1, 1]) laidOn(1.1, 1.385, s > 0 ? BACK - 0.62 : BACK + 0.62, s > 0 ? BACK - 1.12 : BACK + 1.12, D, 0.004); laidOn(1.225, 1.4, FRONT - 0.7, FRONT + 0.7, HIDE, 0.004); laidOn(1.17, 1.205, FRONT - 0.85, FRONT + 0.85, SEAM, 0.0045); laidOn(1.045, 1.075, 0, 2 * PI, D, hi ? 0.004 : 0.009, 2, ROUND); } // the hump, a yoke over the shoulders, the hips and the chest in the colours of his machine, stiff panels over the ribs, the belt
    else { laidOn(1.045, 1.085, 0, 2 * PI, D, 0.009, 2, ROUND); laidOn(1.165, 1.2, 0, 2 * PI, SLOT.CALIPER, 0.009, 2, ROUND); laidOn(1.33, 1.455, FRONT - 0.4, FRONT + 0.4, D, 0.003); for (const s of [-1, 1]) K.sheet && tube([[s * 0.135, 1.05, -0.02, 0.022, 0.03], [s * 0.15, 0.96, -0.02, 0.024, 0.032]], D, 4, 7, 0.6); word?.(m, (u, w) => body(mix(1.275, 1.38, w), mix(BACK + 0.86, BACK - 0.86, u)), SLOT.CALIPER); } // belt, one pale band, a pouch, the word across his shoulders
  });
  part('head', () => { if (patrol) { const n = m.s.length; helmet(m, { x: 0, y: REST.head[1], z: REST.head[2] }, 'bike', shell); plain(m.s, n, SLOT); } else helmet(m, { x: 0, y: REST.head[1], z: REST.head[2] }, K.lid || 'bike', shell); });
  const J = REST, along = (a, b, t, x = 0, y = 0, z = 0) => [mix(a[0], b[0], t) + x, mix(a[1], b[1], t) + y, mix(a[2], b[2], t) + z];
  part('leg', () => m.mirrorX(() => {
    // the thigh: fullest outside at a third of the way, inside low, just above the knee. The knee is thinner than both. The calf is all at the back, higher outside than inside
    tube([[0.078, 0.995, 0.012, 0.051, 0.0612], [0.086, 0.955, 0.03, 0.0816, 0.0959], [0.089, 0.9, 0.024, 0.0888, 0.102], [0.094, 0.845, 0.004, 0.0877, 0.101], [0.098, 0.79, -0.006, 0.0847, 0.0928], [0.097, 0.7, -0.009, 0.0765, 0.0847], [0.093, 0.615, -0.006, 0.0684, 0.0735], [0.096, 0.56, -0.004, 0.0612, 0.0673], [...J.knee, 0.0582, 0.0653], [0.102, 0.457, 0.002, 0.0531, 0.0582], [0.105, 0.405, 0.014, 0.0582, 0.0622], [0.1, 0.36, 0.016, 0.0582, 0.0622], [0.101, 0.3, 0.014, 0.05, 0.054], [0.104, 0.22, 0.012, 0.0419, 0.0469], [0.106, 0.13, 0.012, 0.0357, 0.0419]], C, hi ? 28 : 15, N);
    m.ball(J.knee[0] + 0.032, J.knee[1] - 0.005, J.knee[2] - 0.034, 0.036, 0.058, 0.036, D, 10, 8); tube([[0.103, 0.435, -0.036, 0.036, 0.02], [0.102, 0.32, -0.034, 0.034, 0.018]], D, 4, 7); // the slider on the knee, the guard on the shin
    if (!patrol) { tube([[0.17, 0.9, 0.004, 0.012, 0.032], [0.172, 0.86, 0.002, 0.019, 0.062], [0.169, 0.75, -0.006, 0.019, 0.062], [0.152, 0.635, -0.008, 0.017, 0.047], [0.147, 0.585, -0.008, 0.012, 0.03]], HIDE, 9, 9, 0.8); tube([[0.145, 0.445, 0.004, 0.012, 0.024], [0.15, 0.4, 0.01, 0.015, 0.036], [0.146, 0.34, 0.012, 0.014, 0.03]], SEAM, 5, 8, 0.8); } else tube([[0.176, 0.88, 0, 0.007, 0.02], [0.173, 0.76, -0.004, 0.007, 0.018], [0.152, 0.58, -0.006, 0.006, 0.014]], SLOT.CALIPER, 8, 6);
    tube([[0.101, 0.318, 0.014, 0.05, 0.055], [0.101, 0.308, 0.014, 0.057, 0.062], [0.103, 0.25, 0.013, 0.05, 0.056], [0.105, 0.17, 0.012, 0.042, 0.05], [0.106, 0.12, 0.012, 0.041, 0.05], [0.106, 0.07, 0.012, 0.043, 0.055]], R, hi ? 9 : 6, N); tube([[0.142, 0.295, 0.012, 0.017, 0.036], [0.138, 0.23, 0.012, 0.017, 0.036], [0.135, 0.135, 0.01, 0.015, 0.03]], patrol ? D : PALE, 6, 8, 0.8); // the boot: its shaft, a plate on the outside
  }));
  part('foot', () => m.mirrorX(() => {
    tube([[0.106, 0.052, 0.086, 0.012, 0.016], [0.106, 0.055, 0.078, 0.033, 0.038], [0.106, 0.062, 0.045, 0.041, 0.052], [0.107, 0.066, 0.0, 0.043, 0.056], [0.112, 0.056, -0.06, 0.045, 0.045], [0.118, 0.043, -0.125, 0.049, 0.033], [0.12, 0.036, -0.185, 0.042, 0.026], [0.12, 0.032, -0.214, 0.022, 0.017], [0.12, 0.031, -0.222, 0.006, 0.006]], R, hi ? 18 : 10, hi ? 14 : 8, 0.85); tube([[0.106, 0.012, 0.09, 0.02, 0.0105], [0.106, 0.012, 0.075, 0.038, 0.0115], [0.107, 0.013, 0.0, 0.037, 0.0125], [0.116, 0.012, -0.1, 0.05, 0.0115], [0.12, 0.013, -0.18, 0.045, 0.0115], [0.12, 0.015, -0.224, 0.016, 0.009]], D, hi ? 12 : 7, 8, 0.6);
  }));
  part('arm', () => m.mirrorX(() => {
    m.ball(0.176, 1.408, 0.014, 0.074, 0.072, 0.084, C, hi ? 14 : 9, hi ? 10 : 6); m.ball(0.195, 1.4, 0.014, 0.064, 0.07, 0.076, patrol ? D : HIDE, hi ? 12 : 8, hi ? 8 : 5); // the deltoid: the widest of him, a hand's breadth under the top of the shoulder
    tube([[...J.shoulder, 0.061, 0.0678], [...along(J.shoulder, J.elbow, 0.22), 0.0567, 0.0657], [...along(J.shoulder, J.elbow, 0.45, 0, 0, -0.002), 0.0492, 0.0583], [...along(J.shoulder, J.elbow, 0.62, 0, 0, -0.002), 0.0492, 0.0572], [...along(J.shoulder, J.elbow, 0.86), 0.0439, 0.0498], [...J.elbow, 0.0449, 0.0488], [...along(J.elbow, J.wrist, 0.13, 0.003), 0.048, 0.0465], [...along(J.elbow, J.wrist, 0.25, 0.004), 0.0495, 0.0455], [...along(J.elbow, J.wrist, 0.5), 0.0425, 0.0405], [...along(J.elbow, J.wrist, 0.76), 0.0335, 0.0345], [...J.wrist, 0.029, 0.028]], C, hi ? 24 : 13, hi ? 14 : 9); m.ball(J.elbow[0] + 0.012, J.elbow[1], J.elbow[2] + 0.024, 0.033, 0.05, 0.032, D, 9, 7);
    tube(patrol ? [[0.252, 1.355, 0.02, 0.006, 0.02], [0.288, 1.195, 0.026, 0.006, 0.016]] : [[0.248, 1.36, 0.018, 0.015, 0.036], [0.262, 1.295, 0.02, 0.015, 0.038], [0.284, 1.205, 0.026, 0.012, 0.026]], patrol ? SLOT.CALIPER : SEAM, 6, 8, 0.8); if (!patrol) tube([[0.314, 1.105, 0.024, 0.012, 0.024], [0.32, 1.045, 0.014, 0.014, 0.034], [0.325, 0.97, 0.002, 0.012, 0.027]], HIDE, 6, 8, 0.8);
    tube([[...along(J.elbow, J.wrist, 0.7), 0.036, 0.036], [...along(J.elbow, J.wrist, 0.73), 0.041, 0.039], [...J.wrist, 0.034, 0.034]], R, 5, 9); tube([[J.wrist[0], 0.9, -0.01, 0.03, 0.034], [0.317, 0.86, -0.013, 0.03, 0.042], [0.322, 0.815, -0.016, 0.033, 0.046], [0.319, 0.777, -0.018, 0.031, 0.044], [0.31, 0.763, -0.018, 0.018, 0.034], [0.302, 0.76, -0.018, 0.006, 0.012]], R, hi ? 12 : 8, hi ? 12 : 8, 0.8); tube([[0.3, 0.855, -0.045, 0.014, 0.015], [0.289, 0.815, -0.056, 0.015, 0.015], [0.287, 0.785, -0.046, 0.012, 0.012], [0.288, 0.775, -0.04, 0.004, 0.004]], R, 6, 7); if (hi) for (let i = 0; i < 4; i++) m.ball(0.343, 0.793, -0.05 + i * 0.022, 0.012, 0.014, 0.0105, D, 7, 5); // glove with a gauntlet, a loose fist, the thumb in front, knuckles
  }));
  return hung(m.build(), parts);
}
/** a figure that stands as REST says, hung on the bones: parts = [[name, from, to], ...], the points of each ('torso', 'head', 'leg', 'foot', 'arm') */
export function hung(geo, parts) {
  const J = REST, A = geo.attributes.position.array, n = A.length / 3, bones = new Uint8Array(n * 2), share = new Float32Array(n);
  /** which two bones a point hangs on, and how much of it on the second. Knee, elbow, waist: a bone of their own turned half as far, so nothing is pinched */
  const chain = (i, v, a, mid, b, r) => { const t = clamp(v / r, -1, 1); if (t < 0) { bones[i * 2] = a; bones[i * 2 + 1] = mid; share[i] = 1 + t; } else { bones[i * 2] = mid; bones[i * 2 + 1] = b; share[i] = t; } };
  for (const [name, from, end] of parts) for (let i = from; i < end; i++) { const x = A[i * 3], y = A[i * 3 + 1], b = SIDE(x < 0 ? -1 : 1);
    if (name === 'torso') { if (y > 1.465) chain(i, y - 1.53, CHEST, NECK, HEAD, 0.065); else chain(i, y - 1.09, PELVIS, WAIST, CHEST, 0.13); } else if (name === 'head') { bones[i * 2] = bones[i * 2 + 1] = HEAD; }
    else if (name === 'leg') { if (y > 0.3) chain(i, J.knee[1] - y, b + THIGH, b + KNEE, b + SHIN, 0.075); else chain(i, 0.115 - y, b + SHIN, b + HOCK, b + FOOT, 0.045); } else if (name === 'foot') { bones[i * 2] = b + FOOT; bones[i * 2 + 1] = b + TOES; share[i] = ss(-0.09, -0.14, A[i * 3 + 2]); } else chain(i, J.elbow[1] - y, b + UPPER, b + ELBOW, b + FORE, 0.06); }
  return { geo, bones, share };
}
/** the patrol's helmet: one colour, no drawing. What is glass, rubber or metal stays */
export function plain(S, from, SLOT, to_ = SLOT.PAINT) { for (let i = from; i < S.length; i++) { const k = Math.floor(S[i] + 0.0005); if (k === SLOT.STRIPE || k === SLOT.CALIPER || k === SLOT.LINE || k === SLOT.PAINT || k === SLOT.RIM) S[i] = to_; } }

/** the one word they wear, in letters of bars: f(u, v) => a place, u across as you read it, v up. ours, no force's */
const LETTERS = { P: [[0, 0, 0.22, 1], [0.22, 0.84, 0.8, 1], [0.22, 0.4, 0.8, 0.56], [0.78, 0.48, 1, 0.92]], A: [[0, 0, 0.22, 0.92], [0.78, 0, 1, 0.92], [0.12, 0.84, 0.88, 1], [0.22, 0.36, 0.78, 0.52]], T: [[0, 0.84, 1, 1], [0.39, 0, 0.61, 0.84]], O: [[0, 0.08, 0.22, 0.92], [0.78, 0.08, 1, 0.92], [0.12, 0, 0.88, 0.16], [0.12, 0.84, 0.88, 1]], L: [[0, 0, 0.22, 1], [0.22, 0, 1, 0.16]] }; LETTERS.R = [...LETTERS.P, [[0.42, 0.42], [0.68, 0.42], [1, 0], [0.74, 0]]];
export function patrolWord(m, f, slot, lift = 0.0035) {
  const text = 'PATROL', W_ = 1 / (text.length * 1.28 - 0.28), I = [0, 0.5, 1]; [...text].forEach((c, k) => { const x = k * 1.28 * W_; for (const q of LETTERS[c]) { const [a, b, d, e] = q.length === 4 && typeof q[0] === 'number' ? [[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]] : q; const at = (s, t) => { const u = mix(mix(a[0], b[0], s), mix(e[0], d[0], s), t), v = mix(mix(a[1], b[1], s), mix(e[1], d[1], s), t); return f(x + u * W_, v); }; m.surf(at, I, I, slot, -lift); } });
}

const MAT = new Float64Array(25 * 12);
/** put the skin on the skeleton: points and which way they look. n = only the first n points. This runs for every rider in every picture: one flat loop, nothing made anew */
export function dressed(man, K, geo, n = man.share.length) {
  const PA = geo.attributes.position, NA = geo.attributes.normal, P = PA.array, N = NA.array, P0 = man.geo.attributes.position.array, N0 = man.geo.attributes.normal.array, on_ = man.bones, share = man.share, M = MAT;
  for (let i = 0; i < 23; i++) { const b = K.bones[i], e = MM.makeRotationFromQuaternion(b.q).elements, f = b.from, j = i * 12; for (let r = 0; r < 3; r++) { const k = j + r * 4; M[k] = e[r]; M[k + 1] = e[4 + r]; M[k + 2] = e[8 + r]; M[k + 3] = b.at[r] - e[r] * f[0] - e[4 + r] * f[1] - e[8 + r] * f[2]; } }
  if (man.hands) { M.copyWithin(23 * 12, 13 * 12, 14 * 12); M.copyWithin(24 * 12, 22 * 12, 23 * 12); } // a finished body has hands of its own: they go with the forearms
  let m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0, m6 = 0, m7 = 0, m8 = 0, m9 = 0, mA = 0, mB = 0, wasA = -1, wasB = -1, wasW = -1; // most points hang on the same bone as the one before: then nothing has to be mixed again
  for (let i = 0, q = 0; i < n; i++, q += 3) {
    let w = share[i], a = on_[i * 2] * 12, b = on_[i * 2 + 1] * 12; if (w >= 1) { a = b; w = 0; } if (w <= 0) b = a; const x = P0[q], y = P0[q + 1], z = P0[q + 2], u = N0[q], s = N0[q + 1], t = N0[q + 2];
    if (a !== wasA || b !== wasB || w !== wasW) { wasA = a; wasB = b; wasW = w; m0 = M[a]; m1 = M[a + 1]; m2 = M[a + 2]; m3 = M[a + 3]; m4 = M[a + 4]; m5 = M[a + 5]; m6 = M[a + 6]; m7 = M[a + 7]; m8 = M[a + 8]; m9 = M[a + 9]; mA = M[a + 10]; mB = M[a + 11]; if (a !== b) { m0 += (M[b] - m0) * w; m1 += (M[b + 1] - m1) * w; m2 += (M[b + 2] - m2) * w; m3 += (M[b + 3] - m3) * w; m4 += (M[b + 4] - m4) * w; m5 += (M[b + 5] - m5) * w; m6 += (M[b + 6] - m6) * w; m7 += (M[b + 7] - m7) * w; m8 += (M[b + 8] - m8) * w; m9 += (M[b + 9] - m9) * w; mA += (M[b + 10] - mA) * w; mB += (M[b + 11] - mB) * w; } }
    P[q] = m0 * x + m1 * y + m2 * z + m3; P[q + 1] = m4 * x + m5 * y + m6 * z + m7; P[q + 2] = m8 * x + m9 * y + mA * z + mB; N[q] = m0 * u + m1 * s + m2 * t; N[q + 1] = m4 * u + m5 * s + m6 * t; N[q + 2] = m8 * u + m9 * s + mA * t;
  }
  if (n < share.length) { PA.clearUpdateRanges(); PA.addUpdateRange(0, n * 3); NA.clearUpdateRanges(); NA.addUpdateRange(0, n * 3); } PA.needsUpdate = NA.needsUpdate = true;
}

// ---------------------------------------------------------------- the machine on its side
/** the outermost points of it, some hundreds: what can touch a flat road, whichever way it lies */
export function shellPoints(list) {
  const pts = [], dirs = []; for (let i = 0; i < 60; i++) for (let j = 0; j < 11; j++) { const a = (i / 60) * 2 * PI, b = ((j + 0.5) / 11 - 0.5) * 1.1; /* it lies on its side and hardly on its nose: close together round it, a few along it */ dirs.push([Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]); }
  const far = new Float32Array(80 * 60), few = []; // most points are inside: of every slice of its length and every fifth degree round it only the outermost is asked further. A fall must not cost a picture
  for (const [P, dx, dy, dz] of list) for (let i = 0; i < P.length; i += 3) { const x = P[i] + dx, y = P[i + 1] + dy, z = P[i + 2] + dz, a = Math.atan2(y - 0.6, x), k = clamp(Math.floor((z + 1.4) / 0.035), 0, 79) * 60 + clamp(Math.floor((a / PI + 1) * 30), 0, 59), h = Math.hypot(x, y - 0.6); if (h > far[k] || !few[k]) { far[k] = h; few[k] = [x, y, z]; } }
  const best = dirs.map(() => -9), who = dirs.map(() => null); for (const c of few) if (c) { const [x, y, z] = c; for (let k = 0; k < dirs.length; k++) { const d = dirs[k], h = d[0] * x + d[1] * y + d[2] * z; if (h > best[k]) { best[k] = h; who[k] = c; } } }
  const seen = new Set(); for (const p of who) { const k = p.map((v) => v.toFixed(3)).join(); if (!seen.has(k)) { seen.add(k); pts.push(...p); } } return Float32Array.from(pts);
}
/** how far the machine has to stand off the road so that its lowest point just touches it: turned by roll (towards +x) and then by pitch */
export function liftFor(P, roll, pitch) { const c = Math.cos(roll), n = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch); let low = 9; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] * c - P[i] * n, h = y * cp - P[i + 2] * sp; if (h < low) low = h; } return -low; }
/** where it comes to rest on that side: the attitude in which its middle lies lowest, which is on a tyre or two, the bar and the flank */
export function lieOn(P, side, mid = [0, 0.52, 0]) {
  const high = (r, p) => liftFor(P, r, p) + (mid[1] * Math.cos(r) - mid[0] * Math.sin(r)) * Math.cos(p) - mid[2] * Math.sin(p); let r = side * 1.3, p = 0, best = high(r, p);
  for (let d = 0.12; d > 0.002; d *= 0.6) for (let go = true; go;) { go = false; for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const h = high(r + a, p + b * 0.5); if (h < best - 1e-6 && Math.abs(r + a) < 1.75 && Math.abs(r + a) > 0.9 && Math.abs(p + b * 0.5) < 0.25) { best = h; r += a; p += b * 0.5; go = true; } } }
  return { roll: r, pitch: p };
}
