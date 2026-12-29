// How a rider fights: laid over whatever pose the lean has already given him (kit.js swing, vehicles.js hang). Forward is -z, right is +x, metres.
// One arm lets go of the bar, draws back behind the shoulder, goes out with the whole upper body behind it and comes back to the grip. The other hand never lets go.
// What he may have in that hand is drawn at the end of this file: a bat, a chain that swings by itself, a baton. One drawing each, and only for him who has one.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), to = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** TSUBAME is drawn by hand and carries no list of joints: these are his */
export const TSUBAME = { hip: [0.97, 0.42], neck: [1.22, -0.24], head: { y: 1.33, z: -0.33 }, hips: 0.09, shoulder: [0.16, 1.23, -0.1], elbow: [0.31, 1.04, -0.05], hand: [0.285, 0.88, -0.34], knee: [0.25, 0.79, -0.02], ankle: [0.2, 0.44, 0.36], toe: [0.2, 0.38, 0.18] };

/** the middle joint when both bones keep their length. It bends towards h */
function joint(a, b, la, lb, h) {
  let d = sub(b, a), L = len(d) || 1e-6; const u = d.map((v) => v / L); L = clamp(L, Math.abs(la - lb) + 1e-3, (la + lb) * 0.999);
  const f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), w = sub(h, a), k = dot(w, u), p = [0, 1, 2].map((i) => w[i] - u[i] * k), q = g / (len(p) || 1);
  return [0, 1, 2].map((i) => a[i] + u[i] * f + p[i] * q);
}
/** the turn that takes one direction into another, as nine numbers */
function turn(a, b) {
  const A = len(a) || 1, B = len(b) || 1, u = a.map((v) => v / A), w = b.map((v) => v / B), x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0], c = clamp(dot(u, w), -0.999, 1), k = 1 / (1 + c);
  return [c + x * x * k, x * y * k - z, x * z * k + y, x * y * k + z, c + y * y * k, y * z * k - x, x * z * k - y, y * z * k + x, c + z * z * k];
}
const by = (M, p, o, n) => { const x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2]; return [n[0] + M[0] * x + M[1] * y + M[2] * z, n[1] + M[3] * x + M[4] * y + M[5] * z, n[2] + M[6] * x + M[7] * y + M[8] * z]; };

/** the turn that takes a pair of directions (along, up) into another pair */
function frame(a, u, b, v) {
  const f = (d, w) => { const y = unit(d), k = dot(w, y), z = unit([w[0] - y[0] * k, w[1] - y[1] * k, w[2] - y[2] * k]); return [cross(y, z), y, z]; }, A = f(a, u), B = f(b, v), M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j]); return M;
}
const spin = (M, N, k, w = 1) => { const x = N[k], y = N[k + 1], z = N[k + 2], v = 1 - w; N[k] = x * v + w * (M[0] * x + M[1] * y + M[2] * z); N[k + 1] = y * v + w * (M[3] * x + M[4] * y + M[5] * z); N[k + 2] = z * v + w * (M[6] * x + M[7] * y + M[8] * z); };

/** once for each rider: which bone every point of his limbs hangs on, and the few points that say where a joint is just now */
export function fighter(rest, parts, J) {
  const w = J.wrist || J.hand, H = [J.hips ?? 0.09, J.hip[0], J.hip[1]], limbs = {}, seg = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d), 0, 1); return [t, len(sub(p, to(a, b, t)))]; };
  for (const [name, a, b, c] of [['arm', J.shoulder, J.elbow, w], ['leg', H, J.knee, J.ankle]]) for (const side of [-1, 1]) {
    const at = [], on = [], foot = [], near = [[], [], []], P = [a, b, c].map((p) => [p[0] * side, p[1], p[2]]);
    for (const [n, from, end] of parts) if (n === name || (name === 'leg' && (n === 'thigh' || n === 'shin' || n === 'foot'))) for (let i = from; i < end; i++) {
      const p = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]]; if (p[0] * side <= 0) continue; const [t, u] = seg(p, P[0], P[1]), [v, q] = seg(p, P[1], P[2]);
      if (n === 'foot') foot.push(i); else { at.push(i); on.push(u < q ? 0.5 * ss(0.72, 1, t) : 0.5 + 0.5 * ss(0, 0.28, v)); } P.forEach((o, k) => { if (len(sub(p, o)) < 0.085) near[k].push(i); });
    }
    limbs[name + side] = { at, on, foot, near, P, la: len(sub(P[1], P[0])), lb: len(sub(P[2], P[1])) };
  }
  return { limbs, J, rest, parts, grip: { at: [0, 0, 0], dir: [0, -1, 0], hand: [0, 0, 0] } };
}

/** how far he is with it, by its kind: when the arm is back, when it is out, when it has gone through, when it starts home (shares of the whole swing) */
const ARMS = new Set(['bat', 'chain', 'baton']), STAGES = { bat: [0.26, 0.42, 0.62, 0.68], chain: [0.26, 0.42, 0.64, 0.7], baton: [0.26, 0.4, 0.58, 0.64] };
/** where the thing points while the hand goes through the places of a swing: back over the shoulder, out at him, through and down in front. [across, up, along], + across is towards him he hits */
const WAYS = { bat: [[0.42, 0.86, 0.3], [0.96, -0.1, -0.24], [0.1, -0.42, -0.9]], chain: [[0.5, 0.62, 0.6], [0.99, 0.02, -0.1], [0.3, -0.5, -0.8]], baton: [[0.12, 0.9, 0.42], [0.95, 0.12, -0.28], [0.16, -0.5, -0.86]] };
const HANDS = { bat: [[0.36, 0.1, 0.16], [0.52, -0.12, -0.2], [0.02, -0.26, -0.42]], chain: [[0.33, 0.2, 0.16], [0.54, -0.04, -0.16], [0.1, -0.24, -0.42]], baton: [[0.24, 0.24, 0.1], [0.5, -0.06, -0.24], [0.06, -0.24, -0.42]] };
/** and while he only rides with it: down beside the fork, in the fist that holds the bar too. A machine with the feet in front has no room there: then it points to the back */
const LOW = { bat: [0.1, -0.8, -0.6], chain: [0.12, -0.99, 0.05], baton: [0.12, -0.72, -0.68] }, LOWB = { bat: [0.34, -0.55, 0.76], chain: [0.2, -0.97, 0.15], baton: [0.3, -0.6, 0.74] };
export const lowWay = (J, arm, s) => { const d = (J.ankle[2] < (J.wrist || J.hand)[2] ? LOWB : LOW)[arm] || LOW.bat; return unit([d[0] * s, d[1], d[2]]); };

/** f = { side, u: 0..1 how far the blow is, kind, sway: -1..1 thrown to a side by a blow he took, arm: what is in his hand, hand: which hand, -1 or 1, show: 0..1 carried on the shoulder, for everybody to see } · Q = his points as the lean left them, changed here · N = the way they look */
export function fight(F, Q, f, N = null) {
  const { J, rest, parts, limbs } = F, s = f.side || 1, u = f.u ?? 1, on = u < 1, arm = f.arm || null, armed = on && ARMS.has(f.kind), kick = on && f.kind === 'kick', back_ = on && f.kind === 'backhand', at = armed ? STAGES[f.kind] : null, w1 = on ? ss(0, 0.26, u) : 0, w2 = on ? (at ? ss(at[0], at[1], u) : ss(0.27, 0.4, u)) : 0, w3 = on ? (at ? ss(at[3], 1, u) : ss(0.58, 1, u)) : 1, w4 = at ? ss(at[1] + 0.03, at[2], u) : 0, back = w1 * (1 - w2), out = w2 * (1 - w3), sway = f.sway || 0;
  const H = J.hip, D = J.neck, dy = D[0] - H[0], dz = D[1] - H[1], tall = dy * dy + dz * dz, busy = Math.max(back, out), hz = J.head.z, show = on ? (f.show || 0) * (1 - w1) : f.show || 0, hs = f.hand || s;
  const joints = {}; for (const k in limbs) { const L = limbs[k]; joints[k] = L.P.map((p, j) => { const o = [0, 0, 0], n = L.near[j].length || 1; for (const i of L.near[j]) for (let e = 0; e < 3; e++) o[e] += (Q[i * 3 + e] - rest[i * 3 + e]) / n; return add(p, o); }); } // where they are just now, before anything is moved
  // the upper body: up out of the crouch, over to that side, the shoulder drawn back and then thrown out. For a kick he goes the other way, off the seat and against his own leg. A club takes all of him round
  const big = armed ? 1.2 : 1; let rise = (armed ? 0.13 : 0.09) * busy + 0.07 * Math.abs(sway) + 0.05 * show, side = s * (kick ? -0.3 * out - 0.1 * back : back_ ? 0.13 * out - 0.04 * back : armed ? 0.2 * out * (1 - 0.5 * w4) + 0.03 * back : 0.17 * out + 0.03 * back) + sway * 0.27, yaw = (kick ? s * 0.2 * out : back_ ? s * (-0.5 * back + 0.35 * out) : s * (0.42 * big * back - (0.5 * big + 0.35 * w4) * out)) + sway * 0.2;
  const cz = mix(H[1], D[1], 0.8), hipX = kick ? -s * (0.13 * out + 0.03 * back) : 0, hipY = kick ? 0.03 * out : 0; // the seat of his trousers slides off to the other side
  const upper = (p, h) => { const a = yaw * h, c = Math.cos(a), n = Math.sin(a), x = p[0], z = p[2] - cz; return [x * c - z * n * 0.6 + side * h + hipX * (1 - h), p[1] + rise * h - 0.05 * Math.abs(side) * h - (kick ? (0.12 * out * h + s * x * -0.35 * out * h) : 0) + hipY * (1 - h), cz + z * c + x * n]; };
  // no further than the arm that holds on reaches: on a machine with a wide bar he turns less
  { const Y = yaw, X = side, Z = rise, set = (g) => { yaw = Y * g; side = X * g; rise = Z * g; }, holds = () => [-1, 1].every((o) => (on && !kick && o === s) || (show > 0 && o === hs) || len(sub(joints['arm' + o][2], upper(joints['arm' + o][0], 1))) < (limbs['arm' + o].la + limbs['arm' + o].lb) * 0.998); if (!holds()) { let a = 0, b = 1; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; set(m); if (holds()) a = m; else b = m; } set(a); } }
  const high = (p) => ss(0, 1, ((p[1] - H[0]) * dy + (p[2] - H[1]) * dz) / tall);
  // the head looks at the one he hits, and is knocked over by the one who hits him
  const hy = -s * (kick ? 0.95 : 0.85) * Math.max(back * 0.8, out * (1 - 0.6 * w4)) - sway * 0.35, hr = -sway * 0.5 + s * (kick ? 0.32 * out : 0), cy = Math.cos(hy), sy = Math.sin(hy), cr = Math.cos(hr), sr = Math.sin(hr);
  for (const [n, a, b] of parts) if (n === 'back' || n === 'head') for (let i = a * 3; i < b * 3; i += 3) {
    let p = [Q[i], Q[i + 1], Q[i + 2]];
    if (n === 'head') { const Y = p[1] - J.head.y + 0.08, Z = p[2] - hz - 0.05, X = p[0] * cy - Z * sy, z = p[0] * sy + Z * cy; p = [X * cr + Y * sr, -X * sr + Y * cr + J.head.y - 0.08, z + hz + 0.05]; const m = upper([0, J.head.y, hz], 1); p = [p[0] + m[0], p[1] + m[1] - J.head.y, p[2] + m[2] - hz]; if (N) { const x = N[i] * cy - N[i + 2] * sy, z2 = N[i] * sy + N[i + 2] * cy, y = N[i + 1]; N[i] = x * cr + y * sr; N[i + 1] = -x * sr + y * cr; N[i + 2] = z2; } } else { const h = high(p); p = upper(p, h); if (N) { const a = yaw * h, c = Math.cos(a), g = Math.sin(a), x = N[i], z = N[i + 2]; N[i] = x * c - z * g; N[i + 2] = z * c + x * g; } }
    Q[i] = p[0]; Q[i + 1] = p[1]; Q[i + 2] = p[2];
  }
  const lay = (L, was, is, foot = null) => { const A = turn(sub(was[1], was[0]), sub(is[1], is[0])), B = turn(sub(was[2], was[1]), sub(is[2], is[1])), C = foot || B; L.at.forEach((i, k) => { const p = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], w = L.on[k], q = to(by(A, p, was[0], is[0]), by(B, p, was[1], is[1]), w); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; if (N) spin(w < 0.5 ? A : B, N, i * 3); });
    for (const i of L.foot) { const q = by(C, [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], was[2], is[2]); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; if (N) spin(C, N, i * 3); } };
  for (const o of [-1, 1]) {
    const L = limbs['arm' + o], j = joints['arm' + o], S = upper(j[0], 1), full = L.la + L.lb; let W = j[2], E = add(j[1], [o * 0.03 * busy, 0.4 * (S[1] - j[0][1]), 0]);
    if (show > 0 && o === hs && !(on && o !== s)) { W = to(W, add(S, [o * 0.15, -0.13, -0.19]), show); E = to(E, add(S, [o * 0.3, -0.45, 0.12]), show); } // carried on the shoulder, elbow down
    if (on && !kick && o === s) {
      if (armed) { const P = HANDS[f.kind].map((h) => add(S, [o * h[0] * full / 0.56, h[1], h[2] * full / 0.56])), wind = P[0], w = to(to(to(W, wind, w1), P[1], w2), P[2], w4); W = to(w, j[2], w3); E = to(to(to(E, add(S, [o * 0.55, -0.12, 0.3]), w1), add(S, [o * 0.3, 0.05, 0.5]), w2), j[1], w3); }
      else if (back_) { const wind = add(S, [-o * 0.27, -0.03, -0.27]), hit = add(S, [o * 0.97 * full, 0.03, -0.12]); W = to(to(to(W, wind, w1), hit, w2), W, w3); E = to(to(E, add(S, [o * 0.35, 0.12, -0.35]), Math.min(1, w1 * 1.2)), E, w3); } // across his own chest first, elbow to the front; the back of the fist leads
      else { const wind = add(S, [o * 0.13, -0.05, 0.27]), hit = add(S, [o * 0.985 * full, 0.0, -0.1]); W = to(to(to(W, wind, w1), hit, w2), W, w3); E = to(to(E, add(S, [o * 0.4, 0.05, 0.4]), Math.min(1, w1 * 1.2)), E, w3); }
    }
    const M = joint(S, W, L.la, L.lb, E); W = add(S, sub(W, S)); const far = len(sub(W, S)), most = full * 0.999; if (far > most) W = to(S, W, most / far); lay(L, j, [S, M, W]); // an arm is as long as it is
    if (arm && o === hs) { // what he has in his hand
      const g = F.grip, low = lowWay(J, arm, o), sho = unit([-o * 0.16, 0.5, 0.85]); let d = unit(to(low, sho, show)); if (armed && o === s) { const K = WAYS[f.kind].map((k) => [k[0] * o, k[1], k[2]]); d = unit(to(to(to(d, K[0], w1), K[1], w2), K[2], w4)); d = unit(to(d, low, w3)); } if (f.whirl) d = unit([Math.cos(f.whirl) * o, 0.38, Math.sin(f.whirl)]); /* he swings it round over his head while he waits */
      const fore = unit(sub(W, M)); g.dir = d; g.at = add(W, fore.map((v) => v * 0.045)); g.hand = fore; }
  }
  if (kick) { // the leg goes out from the hip: knee up and drawn in first, then straight, the sole first and the toes up
    const L = limbs['leg' + s], j = joints['leg' + s], full = L.la + L.lb, K = add(j[0], [hipX * 0.8, hipY + 0.02 * out, 0]), cock = add(K, [s * 0.3, -0.16, -0.16]), hit = add(K, [s * 0.94 * full, 0.02, -0.2]), A = to(to(to(j[2], cock, w1), hit, w2), j[2], w3), M = joint(K, A, L.la, L.lb, to(j[1], add(K, [s * 0.35, 0.55, -0.6]), busy)), toe = J.toe || add(J.ankle, [0, -0.06, -0.18]), t0 = sub([toe[0] * s, toe[1], toe[2]], [J.ankle[0] * s, J.ankle[1], J.ankle[2]]), sh = unit(sub(A, M)), k = Math.max(w1 * 0.7 * (1 - w2), w2) * (1 - w3);
    const up0 = unit(cross(t0, [1, 0, 0])), t1 = unit(to(t0, [s * 0.12, 0.62, -0.78], k)), sole = to([0, -1, 0].map((v, i) => (up0[1] > 0 ? -up0[i] : up0[i])), sh, k); lay(L, j, [K, M, A], frame(t0, up0[1] > 0 ? up0.map((v) => -v) : up0, t1, sole));
    const I = limbs['leg' + -s], q = joints['leg' + -s], K2 = add(q[0], [hipX * 0.8, hipY, 0]); lay(I, q, [K2, joint(K2, q[2], I.la, I.lb, add(q[1], [hipX, 0, 0])), q[2]], [1, 0, 0, 0, 1, 0, 0, 0, 1]); // the other one stays on its peg
  }
}

// ---------------------------------------------------------------- what he may have in his hand
/** colours and surfaces of the three, for the slots of the vehicle shader: [slot name, colour, mirror, roughness] */
export const WARES = [['PAINT', '#a8713c', 0.045, 0.42], ['STRIPE', '#201d1d', 0.03, 0.9], ['TRIM', '#0c0d10', 0.05, 0.3], ['RUBBER', '#17171a', 0.03, 0.85], ['METAL', '#868c96', 0.5, 0.34], ['RIM', '#c9ced6', 0.5, 0.25], ['CALIPER', '#7a1c18', 0.04, 0.5]];
const TAU = Math.PI * 2, LINK = { n: 19, pitch: 0.044, wire: 0.0072, half: 0.0165 };
/** a thing as a mesh, its grip at 0 and its length along +y. m = a Mesh of vehicles.js. Hands back how long it is */
export function ware(m, name, SLOT, lin) {
  const turned = (rows, slot, seg = 14, shade = null) => { const a = m.c; m.surf((i, t) => { const k = clamp(Math.floor(i), 0, rows.length - 2), u = i - k, r = mix(rows[k][1], rows[k + 1][1], u * u * (3 - 2 * u)), y = mix(rows[k][0], rows[k + 1][0], u); return [Math.cos(t) * r, y, Math.sin(t) * r]; }, lin(0, rows.length - 1, (rows.length - 1) * 2 + 1), lin(0, TAU, seg + 1), slot); if (shade) { const w = seg + 1; for (let i = a; i < m.c; i++) m.s[i] = slot + shade(Math.floor((i - a) / w), (i - a) % w); } };
  if (name === 'bat') { // turned ash: a knob, a thin handle under worn tape, a barrel that has met a few things
    turned([[-0.105, 0.002], [-0.104, 0.019], [-0.096, 0.026], [-0.087, 0.0235], [-0.079, 0.0165], [-0.06, 0.0145], [0.17, 0.0155], [0.26, 0.019], [0.36, 0.0265], [0.46, 0.0322], [0.6, 0.0338], [0.68, 0.0334], [0.705, 0.03], [0.716, 0.019], [0.718, 0.001]], SLOT.PAINT, 16, (i, t) => { const grain = ((t * 7 + (i >> 2)) % 5) * 0.012, scuff = i > 18 && ((t * 13 + i * 7) % 11) < 3 ? 0.17 : 0, worn = i > 19 && ((t * 5 + i * 3) % 13) < 2; return worn ? 0.345 : Math.min(0.29, 0.02 + grain + scuff + (i < 9 ? 0.1 : 0)); });
    for (let k = 0; k < 11; k++) { const y = -0.066 + k * 0.021; m.surf((v, t) => { const r = 0.0162 + 0.0012 * Math.sin(v * Math.PI) + (k > 8 ? 0.0006 : 0); return [Math.cos(t) * r, y + v * 0.0225 + (t / TAU) * 0.021, Math.sin(t) * r]; }, lin(0, 1, 3), lin(0, TAU, 11), SLOT.STRIPE + (k === 4 || k === 7 ? 0.12 : 0)); } // the tape, wound upwards, rubbed bare in two places
    turned([[0.505, 0.0336], [0.507, 0.0343], [0.512, 0.0343], [0.514, 0.0336]], SLOT.STRIPE, 16); turned([[0.522, 0.0336], [0.524, 0.0343], [0.527, 0.0343], [0.529, 0.0336]], SLOT.STRIPE, 16); return 0.72;
  }
  if (name === 'baton') { turned([[-0.075, 0.001], [-0.074, 0.012], [-0.066, 0.0175], [-0.054, 0.0155], [0.09, 0.0155], [0.1, 0.021], [0.112, 0.021], [0.12, 0.0145], [0.3, 0.0142], [0.47, 0.0158], [0.492, 0.0145], [0.498, 0.001]], SLOT.TRIM, 14); for (let k = 0; k < 6; k++) turned([[-0.045 + k * 0.022, 0.0152], [-0.041 + k * 0.022, 0.0176], [-0.034 + k * 0.022, 0.0176], [-0.03 + k * 0.022, 0.0152]], SLOT.RUBBER, 12); turned([[0.104, 0.0212], [0.106, 0.0222], [0.108, 0.0212]], SLOT.METAL, 14); return 0.5; }
  // a chain: every link a ring of its own, the next one turned by a quarter. The first three lie round his glove
  for (let k = 0; k < LINK.n; k++) { const flat = k % 2; m.surf((a, t) => { const c = Math.cos(a), n = Math.sin(a), r = LINK.wire, L = LINK.pitch * 0.32, x = c * (LINK.half + r * Math.cos(t)), y = n * (LINK.half + r * Math.cos(t)) + Math.sign(n) * L * Math.min(1, Math.abs(n) * 3), z = r * Math.sin(t); return flat ? [z, y, x] : [x, y, z]; }, lin(0, TAU, 11), lin(0, TAU, 6), SLOT.METAL + (k % 5 === 2 ? 0.14 : k % 3 === 1 ? 0.05 : 0)); }
  return LINK.n * LINK.pitch;
}
/** the chain as a line of points with weight: they keep their distance, the first is in his fist, the wind and the swing do the rest. All in the metres of the machine */
export function createRope(n = LINK.n, pitch = LINK.pitch) {
  const P = Array.from({ length: n + 1 }, () => [0, 0, 0]), O = P.map((p) => [...p]); let set = false;
  return { P, pitch, reset() { set = false; },
    /** at, dir = the fist and which way it points · pull = 0..1 how hard the swing throws it that way · wind = m/s from the front · ground = the height nothing gets under */
    step(at, dir, dt, pull = 0, wind = 0, ground = 0.02) {
      if (!set) { set = true; const hang = pull > 0.2 ? dir : unit([dir[0] * 0.5, dir[1] - 0.6, dir[2] * 0.5 + 0.1]); P.forEach((p, i) => { for (let e = 0; e < 3; e++) p[e] = O[i][e] = at[e] + hang[e] * i * pitch; }); }
      const N = dt > 0 ? Math.max(1, Math.min(4, Math.ceil(dt * 120))) : 0, h = N ? Math.min(0.05, dt) / N : 0, drag = Math.exp(-h * (1.6 + wind * 0.05));
      for (let k = 0; k < N; k++) {
        for (let i = 1; i <= n; i++) { const p = P[i], o = O[i], t = i / n, a = [0, -9.8, Math.min(9, wind * 0.16) * t]; for (let e = 0; e < 3; e++) { const v = (p[e] - o[e]) * drag; o[e] = p[e]; p[e] += v + a[e] * h * h + (pull > 0 ? (at[e] + dir[e] * i * pitch - p[e]) * Math.min(0.5, pull * h * (20 - 9 * t)) : 0); } }
        for (let r = 0; r < 6; r++) { for (let e = 0; e < 3; e++) P[0][e] = at[e]; for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[i], d = sub(b, a), l = len(d) || 1e-6, m = (l - pitch) / l, w = i === 1 ? 1 : 0.5; for (let e = 0; e < 3; e++) { b[e] -= d[e] * m * w; if (i > 1) a[e] += d[e] * m * (1 - w); } if (b[1] < ground) b[1] = ground; } }
      }
      for (let e = 0; e < 3; e++) P[0][e] = at[e]; for (let i = 1; i <= n; i++) { const d = sub(P[i], P[i - 1]), l = len(d) || 1; for (let e = 0; e < 3; e++) P[i][e] = P[i - 1][e] + (d[e] / l) * pitch; } return P; // no link is ever longer than it is
    } };
}
/** the links laid along those points. rest = the chain as ware() drew it, every link round 0 */
export function linked(geo, rest, P) {
  const A = geo.attributes.position.array, N = geo.attributes.normal.array, R = rest.attributes.position.array, S = rest.attributes.normal.array, per = R.length / 3 / LINK.n; let side = [1, 0, 0];
  for (let k = 0; k < LINK.n; k++) { const a = P[k], b = P[k + 1], y = unit(sub(b, a)); let q = dot(side, y); side = unit([side[0] - y[0] * q, side[1] - y[1] * q, side[2] - y[2] * q]); const z = cross(side, y), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (let i = k * per; i < (k + 1) * per; i++) { const j = i * 3; for (let e = 0; e < 3; e++) { A[j + e] = c[e] + side[e] * R[j] + y[e] * R[j + 1] + z[e] * R[j + 2]; N[j + e] = side[e] * S[j] + y[e] * S[j + 1] + z[e] * S[j + 2]; } } }
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
}
