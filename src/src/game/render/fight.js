// How a rider fights: laid over whatever pose the lean has already given him (kit.js, swing). Forward is -z, right is +x, metres.
// One arm lets go of the bar, draws back behind the shoulder, goes out with the whole upper body behind it and comes back to the grip. The other hand never lets go.
// What he may have in that hand is drawn at the end of this file: a bat, a chain that swings by itself, a baton. One drawing each, and only for him who has one.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), to = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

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
/** The share of a swing at which it meets him (WHEN), and the share up to which the arm is only drawn back (BACK). */
export const BACK = 0.265, WHEN = { punch: 0.4, backhand: 0.4, kick: 0.4, bat: 0.42, chain: 0.42, baton: 0.4 };
/** seconds of a swing into that share. The rules say when a blow lands (land); at that very moment the fist is there. drawn = his arm was back already (a rival shows it before he strikes): he lets go shortly before he lands */
export function shareOf(kind, gone, land, dur, drawn = false) {
  const C = WHEN[kind] ?? 0.4; if (gone >= land) return C + (1 - C) * clamp((gone - land) / Math.max(1e-3, dur - land), 0, 0.999); const from = drawn ? Math.max(0, land - 0.09) : Math.min(land * 0.65, dur * 0.26); /* so far it only goes back, and there it may wait for him (brawl.js) */
  return gone < from ? (drawn ? BACK : (BACK * gone) / from) : BACK + (C - BACK) * ((gone - from) / Math.max(1e-3, land - from));
}
/** who strikes brings his machine over with him, this much (radians); for a kick hardly at all: there he leans the other way himself */
export const over = (kind) => (kind === 'kick' ? 0.02 : 0.13);
/** How far two riders side by side lean in the picture. dx = metres from the first to the second (+ right), a and b = how far each would lean (right +). Their shoulders keep their distance: whoever would come through the other
 *  is held up, and gives him half of it. Two who lean the same way side by side touch nobody and lean as they like. Back: what is to be added to a and to b */
export function apart(dx, a, b) {
  const s = dx < 0 ? -1 : 1, top = (l) => 1.2 * Math.sin(l) + 0.27 * clamp(l / 0.85, -1, 1), room = Math.min(0.62, Math.abs(dx) * 0.6); let x = a, y = b;
  for (let i = 0; i < 4; i++) { const short = room - (Math.abs(dx) + (top(y) - top(x)) * s); if (short <= 1e-4) break; x -= (s * short * 0.5) / (1.2 * Math.cos(x) + 0.3); y += (s * short * 0.5) / (1.2 * Math.cos(y) + 0.3); } return [x - a, y - b];
}
/** The other way about: how much further towards each other the two lean while a blow is on its way, when their shoulders are further apart than it reaches. dd = metres along the road. The one who strikes does most of it */
const FAR = { punch: 0.98, backhand: 1.02, kick: 1.04, bat: 1.6, chain: 1.65, baton: 1.45 };
const MOST = 1, held = (x, was) => clamp(x, Math.min(-MOST, was), Math.max(MOST, was)); // radians: nobody tips over further than a machine leans, to strike or to be struck. Who leans more already stays as he is
export function meet(dx, dd, a, b, kind) {
  const s = dx < 0 ? -1 : 1, top = (l) => 1.2 * Math.sin(l) + 0.27 * clamp(l / 0.85, -1, 1), far = Math.sqrt(Math.max(0.36, (FAR[kind] || 1.12) ** 2 - Math.min(1, dd * dd))); let x = a, y = b;
  for (let i = 0; i < 4; i++) { const long = Math.abs(dx) + (top(y) - top(x)) * s - far; if (long <= 1e-4) break; x += (s * long * 0.65) / (1.2 * Math.cos(x) + 0.3); y -= (s * long * 0.35) / (1.2 * Math.cos(y) + 0.3); x = held(x, a); y = held(y, b); } return [clamp(x - a, -0.7, 0.7), clamp(y - b, -0.4, 0.4)];
}
const BENDS = 0.9; // radians: as far as he bends over from the hips to reach somebody
/** where the joints of a rider are just now */
export const jointsOf = (F, Q) => { const { limbs, rest } = F, joints = {}; for (const k in limbs) { const L = limbs[k]; joints[k] = L.P.map((p, j) => { const o = [0, 0, 0], n = L.near[j].length || 1; for (const i of L.near[j]) for (let e = 0; e < 3; e++) o[e] += (Q[i * 3 + e] - rest[i * 3 + e]) / n; return add(p, o); }); } return joints; };
/** a place on him somebody else aims at, on his side s: { p, r = from there to his skin }. Taken off his points as they are, so it goes with him wherever he leans */
export function markOf(F, Q, what, s) {
  if (what === 'head') { const [, a, b] = F.parts.find((q) => q[0] === 'head'), n = Math.max(1, Math.floor((b - a) / 48)), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = a; i < b; i += n) for (let e = 0; e < 3; e++) { const v = Q[i * 3 + e]; if (v < lo[e]) lo[e] = v; if (v > hi[e]) hi[e] = v; } return { p: to(lo, hi, 0.5), r: 0.12 }; }
  const j = jointsOf(F, Q), A = j['arm' + s], L = j['leg' + s]; if (what === 'thigh') return { p: add(to(L[0], L[1], 0.88), [0, 0.02, 0]), r: 0.08 }; if (what === 'guard') return { p: to(A[1], A[2], 0.4), r: 0.05 };
  return { p: add(A[0], [-s * 0.01, -0.07, 0.02]), r: 0.085 };
}
/** from the wrist to what strikes: the front of the fist, the back of the hand · from the grip to the part of the thing that meets him · from the ankle to the sole */
const FRONT = { punch: 0.115, backhand: 0.075, bat: 0.56, chain: 0.62, baton: 0.4, kick: 0.1 };
const ARMS = new Set(['bat', 'chain', 'baton']), STAGES = { bat: [0.26, 0.42, 0.62, 0.68], chain: [0.26, 0.42, 0.64, 0.7], baton: [0.26, 0.4, 0.58, 0.64] };
/** where the thing points while the hand goes through the places of a swing: back over the shoulder, out at him, through and down in front. [across, up, along], + across is towards him he hits */
const WAYS = { bat: [[0.42, 0.86, 0.3], [0.96, -0.1, -0.24], [0.1, -0.42, -0.9]], chain: [[0.5, 0.62, 0.6], [0.99, 0.02, -0.1], [0.3, -0.5, -0.8]], baton: [[0.12, 0.9, 0.42], [0.95, 0.12, -0.28], [0.16, -0.5, -0.86]] };
const HANDS = { bat: [[0.36, 0.1, 0.16], [0.52, -0.12, -0.2], [0.02, -0.26, -0.42]], chain: [[0.33, 0.2, 0.16], [0.54, -0.04, -0.16], [0.1, -0.24, -0.42]], baton: [[0.24, 0.24, 0.1], [0.5, -0.06, -0.24], [0.06, -0.24, -0.42]] };
/** and while he only rides with it: down beside the fork, in the fist that holds the bar too. A machine with the feet in front has no room there: then it points to the back */
const LOW = { bat: [0.1, -0.8, -0.6], chain: [0.12, -0.99, 0.05], baton: [0.12, -0.72, -0.68] }, LOWB = { bat: [0.34, -0.55, 0.76], chain: [0.2, -0.97, 0.15], baton: [0.3, -0.6, 0.74] };
export const lowWay = (J, arm, s) => { const d = (J.ankle[2] < (J.wrist || J.hand)[2] ? LOWB : LOW)[arm] || LOW.bat; return unit([d[0] * s, d[1], d[2]]); };

/** f = { side, u: 0..1 how far the blow is, kind, sway: -1..1 thrown to a side by a blow he took, arm: what is in his hand, hand: which hand, -1 or 1, show: 0..1 carried on the shoulder, for everybody to see,
 *  aim: { p, r } the place on the other man he strikes at, in the metres of this machine (null: nobody there), level: how far the machine leans (right +), so that a blow at nobody is level with the world,
 *  hit: what became of it: undefined = not there yet, 1 = it landed, 0 = through the air, guard: 0..1 he takes one on the raised arm } · Q = his points as the lean left them, changed here · N = the way they look */
export function fight(F, Q, f, N = null) {
  const { J, parts, limbs } = F, s = f.side || 1, u = f.u ?? 1, on = u < 1, arm = f.arm || null, armed = on && ARMS.has(f.kind), kick = on && f.kind === 'kick', back_ = on && f.kind === 'backhand', at = armed ? STAGES[f.kind] : null, w1 = on ? ss(0, 0.26, u) : 0, w2 = on ? clamp((u - BACK) / ((WHEN[f.kind] ?? 0.4) - BACK), 0, 1) ** 1.7 : 0, /* it is at its fastest when it gets there */ w3 = on ? (at ? ss(at[3], 1, u) : ss(0.58, 1, u)) : 1, w4 = (at ? ss(at[1] + 0.03, at[2], u) : on ? ss(0.42, 0.6, u) : 0) * (f.hit ? (at ? 0.1 : 0) : at ? 1 : f.hit === 0 ? 1 : 0), /* what meets a man stops there; what meets nobody goes on through and takes him with it */ back = w1 * (1 - w2), out = w2 * (1 - w3), sway = f.sway || 0;
  const H = J.hip, D = J.neck, dy = D[0] - H[0], dz = D[1] - H[1], tall = dy * dy + dz * dz, busy = Math.max(back, out), hz = J.head.z, show = on ? (f.show || 0) * (1 - w1) : f.show || 0, hs = f.hand || s;
  const joints = jointsOf(F, Q); // where they are just now, before anything is moved
  const lc = Math.cos(f.level || 0), ls = Math.sin(f.level || 0), level = (v) => [v[0] * lc - v[1] * ls, v[0] * ls + v[1] * lc, v[2]], A = on ? f.aim || null : null, hitAt = A ? A.r + (FRONT[f.kind] || 0) : 0; /* hitAt: how far from the middle of what he aims at his wrist, his grip or his ankle ends up */
  // the upper body: up out of the crouch, over to that side, the shoulder drawn back and then thrown out. For a kick he goes the other way, off the seat and against his own leg. A club takes all of him round
  const big = armed ? 1.2 : 1; let rise = (armed ? 0.13 : 0.09) * busy + 0.07 * Math.abs(sway) + 0.05 * show, side = s * (kick ? -0.3 * out - 0.1 * back : back_ ? 0.13 * out - 0.04 * back : armed ? 0.2 * out * (1 - 0.5 * w4) + 0.03 * back : 0.17 * out + 0.03 * back) + sway * 0.27, yaw = (kick ? s * 0.2 * out : back_ ? s * (-0.5 * back + 0.35 * out) : s * (0.42 * big * back - (0.5 * big + 0.35 * w4) * out)) + sway * 0.2;
  if (f.look) { const k = Math.abs(f.look) / 1.3; rise += 0.13 * k; yaw += f.look * 0.4; side += Math.sign(f.look) * 0.05 * k; } // a look over the shoulder: he comes up out of the crouch for it, and the shoulder goes back
  const cz = mix(H[1], D[1], 0.8), far_ = kick && A ? clamp(len(sub(A.p, add(joints['leg' + s][0], [-s * 0.1, 0, 0]))) - hitAt - 0.97 * (limbs['leg' + s].la + limbs['leg' + s].lb), 0, 0.42) : 0, hipX = kick ? -s * (0.13 * out + 0.03 * back) + s * far_ * out : 0, hipY = kick ? 0.03 * out : 0; // the seat of his trousers slides off to the other side, or after his foot when the other one is far away
  let ex = [0, 0, 0], lift = 0; // and as far over to him as it takes. lift: who lies in his machine (J.axis) cannot come up out of it, so he turns the shoulder up that strikes
  const upper = (p, h) => { const a = yaw * h, c = Math.cos(a), n = Math.sin(a), x = p[0], z = p[2] - cz; return [x * c - z * n * 0.6 + (side + ex[0]) * h + hipX * (1 - h), p[1] + (rise + ex[1] + lift * Math.max(0, x * s + 0.18)) * h - 0.05 * Math.abs(side) * h - (kick ? (0.12 * out * h + s * x * -0.35 * out * h) : 0) + hipY * (1 - h), cz + z * c + x * n + ex[2] * h]; };
  if (A && !kick && out > 0) { // he bends over to him from the hips: the shoulders go round them, his back is as long as it is. Pushed straight at the other one it was half as long at a great lean
    const L = limbs['arm' + s], S = upper(joints['arm' + s][0], 1), mid = (k) => to(joints[k + -1][0], joints[k + 1][0], 0.5), T = sub(upper(mid('arm'), 1), mid('leg')), l0 = len(T); let e = [0, 0, 0];
    for (let i = 0; i < 5; i++) { const d = sub(A.p, add(S, e)), D = len(d) || 1, need = clamp(D - hitAt - (L.la + L.lb) * 0.985, 0, 0.5), m = add(T, add(e, d.map((v) => (v / D) * need))), l = len(m) || 1, k = clamp(l, l0 * 0.94, l0 * 1.05) / l; e = sub(m.map((v) => v * k), T); }
    const m = add(T, e), lm = len(m) || 1, turn_ = Math.acos(clamp(dot(T, m) / (l0 * lm), -1, 1)), w = out * Math.min(1, BENDS / (turn_ || 1)), g = to(T, m, w), l = (l0 + (lm - l0) * w) / (len(g) || 1); ex = sub(g.map((v) => v * l), T); // along the arc, not across it
  }
  // no further than the arm that holds on reaches: on a machine with a wide bar he turns less
  { const Y = yaw, X = side, Z = rise, R = ex, set = (g) => { yaw = Y * g; side = X * g; rise = Z * g; ex = R.map((v) => v * g); }, holds = () => [-1, 1].every((o) => (on && !kick && o === s) || (show > 0 && o === hs) || len(sub(joints['arm' + o][2], upper(joints['arm' + o][0], 1))) < (limbs['arm' + o].la + limbs['arm' + o].lb) * 0.998); if (!holds()) { let a = 0, b = 1; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; set(m); if (holds()) a = m; else b = m; } set(a); } }
  if (J.axis && A && !kick && out > 0) { const L = limbs['arm' + s], d = sub(A.p, upper(joints['arm' + s][0], 1)), D = len(d), need = D - hitAt - (L.la + L.lb) * 0.985; if (need > 0 && d[1] > 0) lift = Math.min(0.55, (need * D) / d[1] / 0.36) * out; }
  const high = (p) => ss(0, 1, ((p[1] - H[0]) * dy + (p[2] - H[1]) * dz) / tall);
  // the head looks at the one he hits, and is knocked over by the one who hits him
  const hy = -s * (kick ? 0.95 : 0.85) * Math.max(back * 0.8, out * (1 - 0.6 * w4)) - sway * 0.35 + (f.look || 0), hr = -sway * 0.5 + s * (kick ? 0.32 * out : 0), cy = Math.cos(hy), sy = Math.sin(hy), cr = Math.cos(hr), sr = Math.sin(hr);
  for (const [n, a, b] of parts) if (n === 'back' || n === 'head') for (let i = a * 3; i < b * 3; i += 3) {
    let p = [Q[i], Q[i + 1], Q[i + 2]];
    if (n === 'head') { const Y = p[1] - J.head.y + 0.08, Z = p[2] - hz - 0.05, X = p[0] * cy - Z * sy, z = p[0] * sy + Z * cy; p = [X * cr + Y * sr, -X * sr + Y * cr + J.head.y - 0.08, z + hz + 0.05]; const m = upper([0, J.head.y, hz], 1); p = [p[0] + m[0], p[1] + m[1] - J.head.y, p[2] + m[2] - hz]; if (N) { const x = N[i] * cy - N[i + 2] * sy, z2 = N[i] * sy + N[i + 2] * cy, y = N[i + 1]; N[i] = x * cr + y * sr; N[i + 1] = -x * sr + y * cr; N[i + 2] = z2; } } else { const h = high(p); p = upper(p, h); if (N) { const a = yaw * h, c = Math.cos(a), g = Math.sin(a), x = N[i], z = N[i + 2]; N[i] = x * c - z * g; N[i + 2] = z * c + x * g; } }
    Q[i] = p[0]; Q[i + 1] = p[1]; Q[i + 2] = p[2];
  }
  const lay = (L, was, is, foot = null) => { const A = turn(sub(was[1], was[0]), sub(is[1], is[0])), B = turn(sub(was[2], was[1]), sub(is[2], is[1])), C = foot || B; L.at.forEach((i, k) => { const p = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], w = L.on[k], q = to(by(A, p, was[0], is[0]), by(B, p, was[1], is[1]), w); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; if (N) spin(w < 0.5 ? A : B, N, i * 3); });
    for (const i of L.foot) { const q = by(C, [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], was[2], is[2]); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; if (N) spin(C, N, i * 3); } };
  /** where the wrist is to be: at him, or straight out into the air. And when it meets nobody it goes on, forward and in */
  let swung = null; const at_ = (S, air) => { if (!A) return add(S, air); const d = sub(A.p, S), D = len(d) || 1; return add(S, d.map((v) => (v / D) * Math.max(0.2, D - hitAt))); }, through = (o) => (w4 ? level([-o * 0.2 * w4, -0.12 * w4, -0.4 * w4]) : [0, 0, 0]);
  for (const o of [-1, 1]) {
    const L = limbs['arm' + o], j = joints['arm' + o], S = upper(j[0], 1), full = L.la + L.lb; let W = j[2], E = add(j[1], [o * 0.03 * busy, 0.4 * (S[1] - j[0][1]), 0]);
    if (show > 0 && o === hs && !(on && o !== s)) { W = to(W, add(S, [o * 0.15, -0.13, -0.19]), show); E = to(E, add(S, [o * 0.3, -0.45, 0.12]), show); } // carried on the shoulder, elbow down
    if (on && !kick && o === s) {
      if (armed) { const P = HANDS[f.kind].map((h, i) => { const q = [o * h[0] * full / 0.56, h[1], h[2] * full / 0.56]; return add(S, i === 1 ? level(q) : q); }), D = A && sub(A.p, S), DL = A && (len(D) || 1); if (A) { const go = clamp(DL - hitAt, 0.16, full * 0.985), more = hitAt * hitAt - (DL - go) ** 2, w = D.map((v) => v / DL), up = [0, 0.4, 0.92], k = dot(up, w), b = more > 0 && DL - hitAt < 0.16 ? Math.min(0.45, Math.sqrt(more)) : 0; P[1] = add(S, w.map((v, i) => v * go + (b ? ((up[i] - v * k) / (Math.sqrt(1 - k * k) || 1)) * b : 0))); } /* somebody very near is not run through with it: the hand stays further back, and the same part of the thing meets him */ const wind = P[0], w = to(to(to(W, wind, w1), P[1], w2), P[2], w4); W = to(w, j[2], w3); swung = P[1]; E = to(to(to(E, add(S, [o * 0.55, -0.12, 0.3]), w1), add(S, [o * 0.3, 0.05, 0.5]), w2), j[1], w3); }
      else if (back_) { const wind = add(S, [-o * 0.27, -0.03, -0.27]), hit = add(at_(S, level([o * 0.97 * full, 0.03, -0.12])), through(o)); W = to(to(to(W, wind, w1), hit, w2), W, w3); E = to(to(E, add(S, [o * 0.35, 0.12, -0.35]), Math.min(1, w1 * 1.2)), E, w3); } // across his own chest first, elbow to the front; the back of the fist leads
      else { const wind = add(S, [o * 0.13, -0.05, 0.27]), hit = add(at_(S, level([o * 0.985 * full, 0.0, -0.1])), through(o)); W = to(to(to(W, wind, w1), hit, w2), W, w3); E = to(to(E, add(S, [o * 0.4, 0.05, 0.4]), Math.min(1, w1 * 1.2)), E, w3); }
    }
    if (f.guard > 0 && o === s && !(on && u > BACK + 0.02)) { W = to(W, add(S, level([o * 0.2, 0.12, -0.2])), f.guard); E = to(E, add(S, level([o * 0.34, -0.3, -0.12])), f.guard); } // the forearm up between them
    const M = joint(S, W, L.la, L.lb, E); W = add(S, sub(W, S)); const far = len(sub(W, S)), most = full * 0.999; if (far > most) W = to(S, W, most / far); lay(L, j, [S, M, W]); // an arm is as long as it is
    if (arm && o === hs) { // what he has in his hand
      const g = F.grip, low = lowWay(J, arm, o), sho = unit([-o * 0.16, 0.5, 0.85]); let d = unit(to(low, sho, show)); if (armed && o === s) { const K = WAYS[f.kind].map((k) => [k[0] * o, k[1], k[2]]); K[1] = A && swung ? unit(sub(A.p, swung)) : level(K[1]); F.at = A && swung ? A : null; d = unit(to(to(to(d, K[0], w1), K[1], w2), K[2], w4)); d = unit(to(d, low, w3)); } if (f.whirl) d = unit([Math.cos(f.whirl) * o, 0.38, Math.sin(f.whirl)]); /* he swings it round over his head while he waits */
      const fore = unit(sub(W, M)); g.dir = d; g.at = add(W, fore.map((v) => v * 0.045)); g.hand = fore; }
  }
  if (kick) { // the leg goes out from the hip: knee up and drawn in first, then straight, the sole first and the toes up
    const L = limbs['leg' + s], j = joints['leg' + s], full = L.la + L.lb, K = add(j[0], [hipX * 0.8, hipY + 0.02 * out, 0]), cock = add(K, [s * 0.3, -0.16, -0.16]), dk = A && sub(A.p, K), Dk = A && (len(dk) || 1), hit = A ? add(K, dk.map((v) => (v / Dk) * clamp(Dk - hitAt, 0.3, full * 0.985))) : add(add(K, level([s * 0.94 * full, 0.02, -0.2])), w4 ? level([0, -0.12 * w4, -0.3 * w4]) : [0, 0, 0]), An = to(to(to(j[2], cock, w1), hit, w2), j[2], w3), M = joint(K, An, L.la, L.lb, to(j[1], add(K, [s * 0.35, 0.55, -0.6]), busy)), toe = J.toe || add(J.ankle, [0, -0.06, -0.18]), t0 = sub([toe[0] * s, toe[1], toe[2]], [J.ankle[0] * s, J.ankle[1], J.ankle[2]]), sh = unit(sub(An, M)), k = Math.max(w1 * 0.7 * (1 - w2), w2) * (1 - w3);
    const up0 = unit(cross(t0, [1, 0, 0])), t1 = unit(to(t0, level([s * 0.12, 0.62, -0.78]), k)), sole = to([0, -1, 0].map((v, i) => (up0[1] > 0 ? -up0[i] : up0[i])), sh, k); lay(L, j, [K, M, An], frame(t0, up0[1] > 0 ? up0.map((v) => -v) : up0, t1, sole));
    const I = limbs['leg' + -s], q = joints['leg' + -s], K2 = add(q[0], [hipX * 0.8, hipY, 0]); lay(I, q, [K2, joint(K2, q[2], I.la, I.lb, add(q[1], [hipX, 0, 0])), q[2]], [1, 0, 0, 0, 1, 0, 0, 0, 1]); // the other one stays on its peg
  }
}

// ---------------------------------------------------------------- what he may have in his hand
/** colours and surfaces of the three, for the slots of the vehicle shader: [slot name, colour, mirror, roughness] */
export const WARES = [['PAINT', '#a8713c', 0.045, 0.42], ['STRIPE', '#201d1d', 0.03, 0.9], ['TRIM', '#0c0d10', 0.05, 0.3], ['RUBBER', '#17171a', 0.03, 0.85], ['METAL', '#c9cfd8', 0.5, 0.36], ['RIM', '#c9ced6', 0.5, 0.25], ['CALIPER', '#7a1c18', 0.04, 0.5]];
const TAU = Math.PI * 2, LINK = { n: 13, pitch: 0.071, wire: 0.0145, half: 0.029 };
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
    /** at, dir = the fist and which way it points · pull = 0..1 how hard the swing throws it that way · man = { p, r } a body it does not go through: it lies round him · wind = m/s from the front · ground = the height nothing gets under */
    step(at, dir, dt, pull = 0, wind = 0, ground = 0.02, man = null) {
      if (!set) { set = true; const hang = pull > 0.2 ? dir : unit([dir[0] * 0.5, dir[1] - 0.6, dir[2] * 0.5 + 0.1]); P.forEach((p, i) => { for (let e = 0; e < 3; e++) p[e] = O[i][e] = at[e] + hang[e] * i * pitch; }); }
      const N = dt > 0 ? Math.max(1, Math.min(4, Math.ceil(dt * 120))) : 0, h = N ? Math.min(0.05, dt) / N : 0, drag = Math.exp(-h * (1.6 + wind * 0.05)), calm = pull > 0 ? Math.exp(-h * 9 * pull) : 1; /* the swing leads it: it goes there and stays, and does not whip up and down about the line */
      for (let k = 0; k < N; k++) {
        for (let i = 1; i <= n; i++) { const p = P[i], o = O[i], t = i / n, a = [0, -9.8, Math.min(9, wind * 0.16) * t]; for (let e = 0; e < 3; e++) { const v = (p[e] - o[e]) * drag * calm, c = pull > 0 ? (at[e] + dir[e] * i * pitch - p[e]) * Math.min(0.5, pull * h * (20 - 9 * t)) : 0; o[e] = p[e] + c * 0.4; p[e] += v + a[e] * h * h + c; } }
        for (let r = 0; r < 6; r++) { for (let e = 0; e < 3; e++) P[0][e] = at[e]; for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[i], d = sub(b, a), l = len(d) || 1e-6, m = (l - pitch) / l, w = i === 1 ? 1 : 0.5; for (let e = 0; e < 3; e++) { b[e] -= d[e] * m * w; if (i > 1) a[e] += d[e] * m * (1 - w); } if (b[1] < ground) b[1] = ground; if (man) { const e = sub(b, man.p), q = len(e) || 1e-6, m = man.r + 0.02; if (q < m) for (let i = 0; i < 3; i++) b[i] += (e[i] / q) * (m - q); } } }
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
