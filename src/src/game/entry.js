// REDLINE, the entrances of the two electric bikes. VEKTOR is drawn out of light round its rider while he leaps; KURENAI comes out of the dark, goes sideways and stops on its mark.
// Pure numbers, no three.js: where the machine is, how he holds himself and where the lens stands at t seconds. render/entrance.js puts them into the scene, engine.js keeps the time.
// The mark is the place where the machine stands when it is over. Everything is told from there in metres: x to its right, z behind it (forward is minus), y up. Yaw and lean: right is plus, radians.
export const LONG = { vektor: 2.6, kurenai: 2.8 };
export const enters = (car) => Object.hasOwn(LONG, car);
const { sin, cos, abs, min, max, hypot, atan2, asin, sqrt, PI } = Math, RAD = PI / 180;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); }, span = (t, a, b) => ease((t - a) / (b - a));
/** a value through keys [t, v]: smooth, at rest at both ends, and it never swings past a key by itself. An overshoot is a key of its own */
export function track(K) {
  const n = K.length, m = K.map((k, i) => { if (!i || i === n - 1) return 0; const a = (k[1] - K[i - 1][1]) / (k[0] - K[i - 1][0]), b = (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (t) => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, v = 1 - u; return K[i][1] * v * v * (1 + 2 * u) + m[i] * h * u * v * v + K[i + 1][1] * u * u * (3 - 2 * u) - m[i + 1] * h * u * u * v; };
}

// ---------------------------------------------------------------- where the machine is
/** VEKTOR: he runs, leaps and glides out in a straight line. How far he still has to go comes from his speed */
const PACE = track([[0, 4.7], [0.5, 4.7], [0.66, 5.3], [1.24, 5.1], [2.34, 0]]), STEP = 1 / 240, LEFT = (() => { const n = Math.round(LONG.vektor / STEP), a = new Float64Array(n + 1); for (let i = n - 1; i >= 0; i--) a[i] = a[i + 1] + PACE((i + 0.5) * STEP) * STEP; return (t) => { const u = clamp(t / STEP, 0, n), i = min(n - 1, u | 0); return mix(a[i], a[i + 1], u - i); }; })();
/** KURENAI: metres still to go. Steady till he throws it, then the tyres take the speed out of it */
const THROW = 0.68, STOP = 1.8, SLIDE = 6.6, FAST = (2 * SLIDE) / (STOP - THROW), far = (t) => (t < THROW ? SLIDE + (THROW - t) * FAST : t < STOP ? SLIDE * (1 - (t - THROW) / (STOP - THROW)) ** 2 : 0), rate = (t) => (t < THROW ? FAST : t < STOP ? FAST * (1 - (t - THROW) / (STOP - THROW)) : 0);
/** his line: on: the way he is going when he stops, curve: how much that turns with every metre before (all from the way the machine looks on its mark) */
const WAYS = {
  garage: { on: -66 * RAD, curve: 1 / 17, yaw: track([[0, 0], [0.66, 0], [0.8, -10], [1.12, 11], [1.4, 8], [1.84, -5], [2.06, 1.5], [2.3, 0]]), hug: track([[0, 1], [0.6, 1], [0.86, 0]]), lean: track([[0, -8], [0.5, -20], [0.74, -13], [1.0, 32], [1.3, 27], [1.62, 23], [1.9, -5], [2.12, 2.2], [2.36, 0]]) },
  // the other way round: from his right, close past the lens and into the bend. quay: the same in a tighter bend, a wall stands twelve metres off. lane: up from behind and round, between the wall and the boxes
  yard: { on: -66 * RAD, curve: -1 / 15, yaw: track([[0, 0], [0.66, 0], [1.12, 11], [1.4, 8], [1.84, -5], [2.06, 1.5], [2.3, 0]]), hug: track([[0, 1], [0.6, 1], [1.0, 0]]), lean: track([[0, 8], [0.5, 20], [0.74, 13], [1.0, 32], [1.3, 27], [1.62, 23], [1.9, -5], [2.12, 2.2], [2.36, 0]]) },
  quay: { on: -66 * RAD, curve: -1 / 9, yaw: track([[0, 0], [0.66, 0], [1.12, 11], [1.4, 8], [1.84, -5], [2.06, 1.5], [2.3, 0]]), hug: track([[0, 1], [0.6, 1], [1.0, 0]]), lean: track([[0, 20], [0.5, 29], [0.74, 20], [1.0, 32], [1.3, 27], [1.62, 23], [1.9, -5], [2.12, 2.2], [2.36, 0]]) },
  lane: { on: -66 * RAD, curve: 1 / 6.5, yaw: track([[0, 0], [0.66, 0], [1.12, 11], [1.4, 8], [1.84, -5], [2.06, 1.5], [2.3, 0]]), hug: track([[0, 1], [0.6, 1], [1.0, 0]]), lean: track([[0, -30], [0.5, -37], [0.73, -16], [1.0, 32], [1.3, 27], [1.62, 23], [1.9, -5], [2.12, 2.2], [2.36, 0]]) },
  drive: { on: 0, curve: 1 / 90, yaw: track([[0, 0], [0.6, 0], [0.76, -9], [1.08, 82], [1.34, 74], [1.56, 52], [1.9, -5], [2.1, 1.5], [2.32, 0]]), hug: track([[0, 1], [0.6, 1], [0.86, 0]]), lean: track([[0, 2], [0.5, 4], [0.72, -9], [1.0, 32], [1.3, 27], [1.56, 14], [1.86, -5], [2.08, 2], [2.32, 0]]) },
};
const STEER = track([[0, 0], [0.62, 0], [0.76, 0.25], [1.0, -1.15], [1.5, -1.0], [1.9, 0.12], [2.2, 0]]), DIP = track([[0, -0.012], [0.7, -0.012], [1.0, -0.04], [1.6, -0.035], [1.84, -0.055], [2.02, 0.022], [2.2, -0.009], [2.4, 0]]), NOD = track([[0, 0.012], [0.7, 0.012], [0.95, -0.03], [1.7, -0.03], [1.9, 0.02], [2.1, -0.007], [2.35, 0]]);
/** the machine at t. where: 'garage' or 'drive'. → { x, z, yaw, lean, heave, pitch, steer, v: metres a second, slip: how much of that goes sideways 0..1, rest: how far it has settled on its stand } */
export function ride(car, where, t, o = {}) {
  if (car === 'vektor') { const v = PACE(t), z = LEFT(t), c = where === 'shrine' ? 0.021 : 0; /* there he comes round a stone lantern */ return Object.assign(o, { x: -c * z * z, z, yaw: Math.atan(2 * c * z), lean: 0, heave: DIP_V(t), pitch: 0, steer: 0, v, slip: 0, rest: span(t, 2.0, 2.5) }); }
  const W = WAYS[where] || WAYS.garage, D = far(t), k = W.curve, a = W.on, b = a + D * k, way = b, v = rate(t), yaw = mix(W.yaw(t) * RAD, way, W.hug(t)); // the way he goes at D: on + D curve. Summed up from the mark back along the bend
  return Object.assign(o, { x: (cos(b) - cos(a)) / k, z: (sin(b) - sin(a)) / k, yaw, lean: W.lean(t) * RAD, heave: DIP(t), pitch: NOD(t), steer: STEER(t), v, slip: v > 0 ? abs(sin(yaw - way)) * min(1, v / 5) : 0, way, rest: span(t, 1.95, 2.4) });
}
const DIP_V = track([[0, 0], [1.22, 0], [1.33, -0.035], [1.5, 0.012], [1.66, 0]]);

// ---------------------------------------------------------------- what is there of VEKTOR
/** how far the lines have run (0..1), how far the skin has closed over them (0..1), and the two rings: the back one, then the front one. ring: how wide the pulse on the road is, metres. split: the rod, 0 whole .. 1 gone into the grips */
export const drawn = (t, o = {}) => Object.assign(o, { wire: clamp((t - 0.64) / 0.72, 0, 1), skin: span(t, 1.24, 1.92), rear: SNAP(t - 1.84), front: SNAP(t - 1.99), pulse: clamp((t - 2.0) / 0.6, 0, 1), split: span(t, 0.6, 0.86) });
const SNAP = track([[0, 0], [0.035, 2.6], [0.1, 0.55], [0.17, 1.5], [0.36, 1]]);

// ---------------------------------------------------------------- how he holds himself
// A pose is a set of directions, not of places: so no arm and no leg ever gets shorter between two keys. Angles in degrees. A limb: from straight down, forward is plus, and how far it stands out
// to its own side. The back: from straight up, forward is plus. REST is the riding pose of the bike itself, read from its joints
const REST = null, LIMBS = ['th', 'tho', 'sh', 'sho', 'ft', 'fto', 'up', 'upo', 'fo', 'foo'];
/** one leg of a run, from the moment the foot comes down: [part of the stride, thigh, shin, foot] */
const STRIDE = [[0, 34, 10, 96], [0.13, 10, -12, 90], [0.3, -26, -44, 42], [0.46, -8, -104, -22], [0.66, 46, -62, 18], [0.8, 66, -14, 66], [0.92, 50, 16, 96]], leg = [1, 2, 3].map((k) => { const f = track([...STRIDE.slice(-2).map((r) => [r[0] - 1, r[k]]), ...STRIDE.map((r) => [r[0], r[k]]), ...STRIDE.slice(0, 2).map((r) => [r[0] + 1, r[k]])]); return (p) => f(p - Math.floor(p)); });
const BEAT = 0.47, OFF = 0.56, runs = (k, half) => { const l = []; for (let t = 0; t < 0.53 - (half ? 0.03 : 0); t += 0.035) l.push([t, leg[k](0.3 + (t - OFF) / BEAT + half)]); return l; }; // the right foot pushes off at OFF
const MAN = {
  vektor: {
    feet: [[0, 1], [0.54, 1], [0.64, 0]], y: [[0, 0.02], [0.44, 0.0], [0.58, 0.9], [0.8, 1.2], [0.92, 1.18], [1.23, -0.05, 1], [1.36, 0.014, 1], [1.52, REST]], z: [[0, 0.3], [0.44, 0.36], [0.62, 0.24], [0.9, 0.3], [1.22, REST]],
    low: [[0, 25], [0.3, 23], [0.47, 35], [0.6, 26], [0.8, 60], [1.0, 84], [1.24, REST]], top: [[0, 34], [0.3, 31], [0.47, 48], [0.6, 30], [0.8, 60], [1.0, 74], [1.24, REST], [1.33, 6, 1], [1.5, REST]], twist: [[0, -7], [0.23, 8], [0.45, -6], [0.6, 4], [0.8, 0], [1.2, REST]], roll: [[0, 0]],
    nod: [[0, -4], [0.46, -12], [0.62, 6], [0.9, 12], [1.2, REST]], look: [[0, 0]],
    thR: [...runs(0, 0), [0.6, -36], [0.8, -34], [1.0, -20], [1.22, REST]], shR: [...runs(1, 0), [0.6, -48], [0.8, -66], [1.0, -84], [1.22, REST]], ftR: [...runs(2, 0), [0.62, 6], [0.9, -40], [1.22, REST]], thoR: [[0, 3], [0.6, 4], [0.9, 18], [1.2, REST]], shoR: [[0, 0], [0.7, 0], [1.2, REST]], ftoR: [[0, 4], [0.7, 4], [1.2, REST]],
    thL: [...runs(0, 0.5), [0.6, 74], [0.78, 16], [1.0, -14], [1.22, REST]], shL: [...runs(1, 0.5), [0.6, -8], [0.78, -52], [1.0, -84], [1.22, REST]], ftL: [...runs(2, 0.5), [0.62, 60], [0.9, -34], [1.22, REST]], thoL: [[0, 3], [0.6, 5], [0.9, 18], [1.2, REST]], shoL: [[0, 0], [0.7, 0], [1.2, REST]], ftoL: [[0, 4], [0.7, 4], [1.2, REST]],
    up: [[0, 30], [0.14, 24], [0.27, 31], [0.46, 2], [0.66, 116], [0.86, 106], [1.02, 86], [1.2, REST]], upo: [[0, -3], [0.46, 8], [0.62, 2], [0.86, 26], [1.04, 44], [1.2, REST]], fo: [[0, 92], [0.14, 86], [0.27, 93], [0.46, 66], [0.66, 104], [0.9, 98], [1.2, REST]], foo: [[0, -13], [0.46, -18], [0.62, -14], [0.86, 8], [1.2, REST]],
    hands: [[1.08, 0], [1.22, 1]], pegs: [[1.08, 0], [1.24, 1]], foot: [[0, 0]],
  },
  kurenai: {
    feet: [[0, 0]], y: [[0, -0.02, 1], [0.7, -0.02, 1], [1.0, 0.02, 1], [1.7, 0.01, 1], [1.88, -0.045, 1], [2.06, 0.012, 1], [2.24, REST]], z: [[0, -0.02, 1], [0.8, -0.02, 1], [2.2, REST]],
    low: [[0, 16, 1], [0.7, 18, 1], [1.0, 6, 1], [1.7, 5, 1], [2.1, REST]], top: [[0, 34, 1], [0.7, 36, 1], [0.98, 12, 1], [1.7, 9, 1], [1.9, 16, 1], [2.14, -3, 1], [2.36, REST]], twist: [[0, 0], [0.7, 0], [1.0, -17], [1.7, -13], [2.1, 9], [2.55, 5], [2.8, 0]], roll: [[0, 0], [0.5, 4], [0.74, -4], [1.02, -19], [1.6, -14], [1.95, 3], [2.2, 0]],
    nod: [[0, 0], [0.7, -4], [1.1, 2], [1.7, 0], [1.94, -9], [2.16, REST]], look: [[0, 0], [0.62, 0], [0.86, -38], [1.5, -30], [1.86, 6], [2.12, 44], [2.45, 44], [2.8, 0]],
    hands: [[0, 1]], pegs: [[0, 1]], foot: [[0, 0], [0.76, 0], [0.98, 1], [2.16, 1], [2.52, 0]],
  },
};
const dirOf = (a, out, s) => { const o = out * RAD, c = cos(o), r = a * RAD; return [sin(o) * s, -cos(r) * c, -sin(r) * c]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => hypot(a[0], a[1], a[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
// turning, as rows of three
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], by = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], mul = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]); return o; };
const about = (k, w) => { const [x, y, z] = k, c = cos(w), s = sin(w), d = 1 - c; return [c + x * x * d, x * y * d - z * s, x * z * d + y * s, y * x * d + z * s, c + y * y * d, y * z * d - x * s, z * x * d - y * s, z * y * d + x * s, c + z * z * d]; };
/** the shortest turn that takes a to b */
const swing = (a, b) => { const k = cross(a, b), s = len(k), c = dot(a, b); return s < 1e-9 ? ONE : about([k[0] / s, k[1] / s, k[2] / s], atan2(s, c)); };
/** two bones from a to as near b as they reach, bent towards pole. → [the joint between, the end] */
function bend(a, b, l1, l2, pole) {
  const d = sub(b, a), D = len(d) || 1e-6, L = clamp(D, abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9995), u = [d[0] / D, d[1] / D, d[2] / D], x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrt(max(0, l1 * l1 - x * x)), p = sub(pole, a), k = dot(p, u), n = unit([p[0] - u[0] * k, p[1] - u[1] * k, p[2] - u[2] * k]);
  return [[a[0] + u[0] * x + n[0] * h, a[1] + u[1] * x + n[1] * h, a[2] + u[2] * x + n[2] * h], add(a, u, L)];
}
export const BONES = ['low', 'top', 'head', 'upR', 'upL', 'foR', 'foL', 'thR', 'thL', 'shR', 'shL', 'ftR', 'ftL'];
/**
 * The rider of a bike, ready to move. J: the joints of his riding pose as kit.js has them (rider). → at(t, lean) = { joints, bones: for each of BONES [its turn, where it hangs from now, where it hung at rest] }
 * lean: of the machine, so that a foot put down finds the road
 */
export function body(car, J) {
  const S = [1, -1], P = (p, s) => [p[0] * s, p[1], p[2]], M = (p) => [0, p[0], p[1]], hw = J.hips ?? 0.09, hip = M(J.hip), chest = M(J.chest), neck = M(J.neck), head = [0, J.head.y, J.head.z], hipOf = (s) => [hw * s, J.hip[0], J.hip[1]], sideOf = (p, q) => { const d = unit(sub(q, p)); return [atan2(-d[2], -d[1]) / RAD, asin(clamp(d[0], -1, 1)) / RAD]; };
  const R = { feet: 0, y: J.hip[0], z: J.hip[1], low: atan2(-(chest[2] - hip[2]), chest[1] - hip[1]) / RAD, top: atan2(-(neck[2] - chest[2]), neck[1] - chest[1]) / RAD, twist: 0, roll: 0, nod: (J.head.pitch || 0) / RAD, look: 0, foot: 0, hands: 1, pegs: 1 };
  { const f = [[J.knee, hipOf(1), 'th'], [J.ankle, J.knee, 'sh'], [J.toe, J.ankle, 'ft'], [J.elbow, J.shoulder, 'up'], [J.hand, J.elbow, 'fo']]; for (const [b, a, k] of f) { const [w, o] = sideOf(a, b); R[k] = w; R[`${k}o`] = o; } }
  const T = {}, keys = MAN[car], rest = (n) => R[n] ?? R[n.slice(0, -1)]; for (const n of [...Object.keys(R), ...LIMBS.flatMap((k) => [`${k}R`, `${k}L`])]) { const K = keys[n]; if (K) T[n] = track(K.map(([t, v, off]) => [t, v === REST ? rest(n) : off ? rest(n) + v : v])); }
  const get = (n, t) => (T[n] ? T[n](t) : rest(n)), one = (n, s, t) => { const k = n + (s > 0 ? 'R' : 'L'); return T[k] ? T[k](t) : get(n, t); }, l = { low: len(sub(chest, hip)), top: len(sub(neck, chest)), th: len(sub(J.knee, hipOf(1))), sh: len(sub(J.ankle, J.knee)), ft: len(sub(J.toe, J.ankle)), up: len(sub(J.elbow, J.shoulder)), fo: len(sub(J.hand, J.elbow)) };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const legsAt = (t) => S.map((s) => [dirOf(one('th', s, t), one('tho', s, t), s), dirOf(one('sh', s, t), one('sho', s, t), s), dirOf(one('ft', s, t), one('fto', s, t), s)]), deep = (t) => -min(...legsAt(t).map(([a, b, c]) => { const k = a[1] * l.th + b[1] * l.sh; return min(k - 0.075, k + c[1] * l.ft - 0.035); }));
  // how high his hips are in the run: the lower foot stands on the road. A body has weight, so they do not jump from foot to foot: the highest within a fortieth of a second, smoothed over as long
  let floor = null; const tread = (t) => { if (!floor) { const n = 6, raw = [], up = []; for (let i = -2 * n; i < 180 + 2 * n; i++) raw.push(deep(max(0, i * STEP))); for (let i = n; i < raw.length - n; i++) up.push(max(...raw.slice(i - n, i + n + 1))); floor = []; for (let i = n; i < up.length - n; i++) { let a = 0, w = 0; for (let k = -n; k <= n; k++) { const q = 1 + cos((PI * k) / (n + 1)); a += up[i + k] * q; w += q; } floor.push(a / w); } } const u = clamp(t / STEP, 0, floor.length - 1.001), i = u | 0; return mix(floor[i], floor[i + 1], u - i); };
  return function at(t, lean = 0) {
    const low = get('low', t), top = get('top', t), roll = get('roll', t) * RAD, tilt = about(Z, -roll), twist = get('twist', t) * RAD, out = { bones: {}, joints: { R: {}, L: {} } }, B = out.bones, G = out.joints;
    const lowT = mul(tilt, about(X, -(low - R.low) * RAD)), topT = mul(tilt, mul(about(X, -(top - R.top) * RAD), about(unit(sub(neck, chest)), -twist)));
    // the legs first: in the run they say how high the hips are
    const legs = legsAt(t), g = get('feet', t), air = get('y', t);
    const hy = g > 0 ? mix(air, tread(t) + 0.02 * (1 - g), g) : air, H = [0, hy, get('z', t)], C = add(H, by(lowT, sub(chest, hip))), N = add(C, by(topT, sub(neck, chest)));
    const nod = get('nod', t) * RAD - (J.head.pitch || 0), headT = mul(about(Y, -get('look', t) * RAD), about(X, nod)), carry = mul(tilt, about(X, -(top - R.top) * RAD * 0.62)), E = add(N, by(carry, sub(head, neck)));
    Object.assign(G, { hip: H, chest: C, neck: N, head: E }); B.low = [lowT, H, hip]; B.top = [topT, C, chest]; B.head = [headT, E, head];
    const hands = get('hands', t), pegs = get('pegs', t), foot = get('foot', t);
    S.forEach((s, i) => {
      const n = s > 0 ? 'R' : 'L', sh0 = P(J.shoulder, s), el0 = P(J.elbow, s), ha0 = P(J.hand, s), a = add(C, by(topT, sub(sh0, chest)));
      let e = add(a, dirOf(one('up', s, t), one('upo', s, t), s), l.up), w = add(e, dirOf(one('fo', s, t), one('foo', s, t), s), l.fo); if (hands > 0) [e, w] = bend(a, hands < 1 ? lerp(w, ha0, hands) : ha0, l.up, l.fo, hands < 1 ? lerp(e, el0, hands) : el0);
      const upT = mul(swing(by(topT, unit(sub(el0, sh0))), unit(sub(e, a))), topT), foT = mul(swing(by(upT, unit(sub(ha0, el0))), unit(sub(w, e))), upT); B[`up${n}`] = [upT, a, sh0]; B[`fo${n}`] = [foT, e, el0];
      const h0 = hipOf(s), k0 = P(J.knee, s), an0 = P(J.ankle, s), to0 = P(J.toe, s), [da, db, dc] = legs[i], h = add(H, by(about(Z, -roll * 0.35), sub(h0, hip))); let k = add(h, da, l.th), an = add(k, db, l.sh), to = add(an, dc, l.ft);
      if (pegs > 0) { let to1 = to0, goal = an0, pole = k0; if (foot > 0 && s > 0) { const x = an0[0] + 0.3, z = an0[2] + 0.12, y = (0.085 + x * sin(lean)) / max(0.5, cos(lean)), up = sin(PI * foot) * 0.05; goal = lerp(an0, [x, y, z], foot); goal[1] += up; pole = lerp(k0, [k0[0] + 0.3, k0[1] + 0.12, k0[2] - 0.05], foot); to1 = add(goal, lerp(sub(to0, an0), [0.05, -0.02 + 0.1 * sin(lean), -0.13], foot)); } // his right foot comes off the board and goes along the road
        [k, an] = bend(h, pegs < 1 ? lerp(an, goal, pegs) : goal, l.th, l.sh, pegs < 1 ? lerp(k, pole, pegs) : pole); to = add(an, unit(lerp(unit(sub(to, sub(an, an))), unit(sub(to1, goal)), 1)), l.ft); if (pegs < 1) to = add(an, unit(lerp(dc, unit(sub(to0, an0)), pegs)), l.ft); }
      const thT = swing(unit(sub(k0, h0)), unit(sub(k, h))), shT = mul(swing(by(thT, unit(sub(an0, k0))), unit(sub(an, k))), thT), ftT = mul(swing(by(shT, unit(sub(to0, an0))), unit(sub(to, an))), shT); B[`th${n}`] = [thT, h, h0]; B[`sh${n}`] = [shT, k, k0]; B[`ft${n}`] = [ftT, an, an0];
      Object.assign(G[n], { shoulder: a, elbow: e, hand: w, hip: h, knee: k, ankle: an, toe: to });
    });
    return out;
  };
}

// ---------------------------------------------------------------- the lens
// Round the mark: az from ahead of the machine to its right, r metres off, y over the road; what it looks at (x, y, z), how much of the way there it follows the machine, and k: how far it has already gone over
// to the lens that takes over from it (the slow round of the garage, or the view behind)
/** which garage wants a way or a lens of its own. Everywhere else it is the common one */
const OWN = { suzuka: { kurenai: 'lane' }, tokyo: { kurenai: 'quay' }, kite: { kurenai: 'yard' }, pass: { vektor: 'shrine', kurenai: 'yard' } };
export const placeOf = (car, where, map) => (where === 'garage' && OWN[map]?.[car]) || where;
const LENS = {
  vektor: {
    garage: { az: track([[0, 1.12], [0.6, 0.98], [1.3, 1.02], [2.6, 0.8]]), r: track([[0, 2.7], [0.5, 2.9], [0.95, 3.9], [1.5, 3.9], [2.6, 4.7]]), y: track([[0, 0.46], [0.8, 0.38], [1.4, 0.34], [2.6, 0.6]]), ty: track([[0, 0.96], [0.5, 0.95], [0.82, 1.08], [1.3, 0.62], [2.6, 0.58]]), go: track([[0, 1], [1.2, 1]]), fov: track([[0, 38], [1.0, 40], [2.6, 34]]), k: track([[0, 0], [1.6, 0], [2.6, 1]]) },
    shrine: { az: track([[0, 0.4], [0.35, 0.46], [1.0, 0.94], [1.4, 1.02], [2.6, 0.8]]), r: track([[0, 2.7], [0.5, 2.9], [0.95, 3.9], [1.5, 3.9], [2.6, 4.7]]), y: track([[0, 0.46], [0.8, 0.38], [1.4, 0.34], [2.6, 0.6]]), ty: track([[0, 0.96], [0.5, 0.95], [0.82, 1.08], [1.3, 0.62], [2.6, 0.58]]), go: track([[0, 1], [1.2, 1]]), fov: track([[0, 38], [1.0, 40], [2.6, 34]]), k: track([[0, 0], [1.6, 0], [2.6, 1]]) }, // a stone lantern stands beside his run
    drive: { az: track([[0, 1.18], [0.6, 1.2], [1.3, 1.72], [2.6, 2.8]]), r: track([[0, 3.0], [0.55, 3.2], [1.0, 4.4], [2.6, 5.6]]), y: track([[0, 0.55], [0.8, 0.5], [1.4, 0.42], [2.6, 1.2]]), ty: track([[0, 0.96], [0.5, 0.95], [0.82, 1.08], [1.3, 0.64], [2.6, 0.8]]), go: track([[0, 1], [1.2, 1]]), fov: track([[0, 40], [1.0, 42], [2.6, 52]]), k: track([[0, 0], [1.45, 0], [2.6, 1]]) },
  },
  kurenai: {
    garage: { az: track([[0, 1.12], [2.8, 1.02]]), r: track([[0, 4.3], [0.9, 4.2], [1.9, 4.3], [2.8, 4.9]]), y: track([[0, 0.17], [1.2, 0.24], [2.0, 0.4], [2.8, 0.5]]), ty: track([[0, 0.62], [0.9, 0.5], [2.0, 0.55]]), go: track([[0, 0.9], [0.7, 0.94], [1.15, 0.9], [2, 1]]), fov: track([[0, 16], [0.5, 23], [0.76, 35], [1.02, 44], [1.9, 40], [2.8, 34]]), k: track([[0, 0], [1.95, 0], [2.8, 1]]), fix: 1 },
    drive: { az: track([[0, 2.45], [2.8, 2.6]]), r: track([[0, 5.2], [1.0, 5.2], [2.8, 5.8]]), y: track([[0, 0.24], [1.2, 0.28], [2.0, 0.7], [2.8, 1.4]]), ty: track([[0, 0.62], [0.9, 0.5], [2.0, 0.7]]), go: track([[0, 0.96], [0.7, 0.98], [1.15, 0.9], [2, 1]]), fov: track([[0, 19], [0.45, 32], [0.7, 46], [1.0, 50], [2.8, 54]]), k: track([[0, 0], [1.75, 0], [2.8, 1]]), fix: 1 },
  },
};
/** the lens at t; at = the machine now (ride). fix: it stands on the ground beside the mark and turns after him; otherwise it runs along */
export function lens(car, where, t, at, o = {}) {
  const L = LENS[car][where] || LENS[car].garage, a = L.az(t), r = L.r(t), go = L.go(t), bx = L.fix ? 0 : at.x, bz = L.fix ? 0 : at.z;
  return Object.assign(o, { x: bx + sin(a) * r, y: L.y(t), z: bz - cos(a) * r, tx: at.x * (L.fix ? go : 1), ty: L.ty(t), tz: at.z * (L.fix ? go : 1), fov: L.fov(t), k: L.k(t) });
}
/** the drive of KURENAI for the ear: revs, load and speed at t */
export const sounds = (t) => ({ rpm: t < THROW ? 0.72 + 0.12 * t : mix(0.8, 0.07, span(t, THROW, 1.95)), load: t < THROW - 0.1 ? 0.75 : t < 1.1 ? 0.35 : 0.05, V: rate(t) * 2.2, slide: t > THROW + 0.05 && t < STOP ? min(1, 0.35 + rate(t) / FAST) : 0 });
