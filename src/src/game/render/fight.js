// How a rider fights: laid over whatever pose the lean has already given him (kit.js swing, vehicles.js hang). Forward is -z, right is +x, metres.
// One arm lets go of the bar, draws back behind the shoulder, goes out with the whole upper body behind it and comes back to the grip. The other hand never lets go.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), to = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** TSUBAME is drawn by hand and carries no list of joints: these are his */
export const TSUBAME = { hip: [0.97, 0.42], neck: [1.22, -0.24], head: { y: 1.33, z: -0.33 }, hips: 0.09, shoulder: [0.16, 1.23, -0.1], elbow: [0.31, 1.04, -0.05], hand: [0.285, 0.88, -0.34], knee: [0.25, 0.79, -0.02], ankle: [0.2, 0.44, 0.36] };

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

/** once for each rider: which bone every point of his limbs hangs on, and the few points that say where a joint is just now */
export function fighter(rest, parts, J) {
  const w = J.wrist || J.hand, H = [J.hips ?? 0.09, J.hip[0], J.hip[1]], limbs = {}, seg = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d), 0, 1); return [t, len(sub(p, to(a, b, t)))]; };
  for (const [name, a, b, c] of [['arm', J.shoulder, J.elbow, w], ['leg', H, J.knee, J.ankle]]) for (const side of [-1, 1]) {
    const at = [], on = [], near = [[], [], []], P = [a, b, c].map((p) => [p[0] * side, p[1], p[2]]);
    for (const [n, from, end] of parts) if (n === name || (name === 'leg' && (n === 'thigh' || n === 'shin' || n === 'foot'))) for (let i = from; i < end; i++) {
      const p = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]]; if (p[0] * side <= 0) continue; const [t, u] = seg(p, P[0], P[1]), [v, q] = seg(p, P[1], P[2]);
      at.push(i); on.push(n === 'foot' ? 1 : u < q ? 0.5 * ss(0.72, 1, t) : 0.5 + 0.5 * ss(0, 0.28, v)); P.forEach((o, k) => { if (len(sub(p, o)) < 0.085) near[k].push(i); });
    }
    limbs[name + side] = { at, on, near, P, la: len(sub(P[1], P[0])), lb: len(sub(P[2], P[1])) };
  }
  return { limbs, J, rest, parts };
}

/** f = { side, u: 0..1 how far the blow is, kind, sway: -1..1 thrown to a side by a blow he took, tuck: 0..1 } · Q = his points as the lean left them, changed here */
export function fight(F, Q, f) {
  const { J, rest, parts, limbs } = F, s = f.side || 1, u = f.u ?? 1, on = u < 1, kick = on && f.kind === 'kick', w1 = on ? ss(0, 0.26, u) : 0, w2 = on ? ss(0.27, 0.4, u) : 0, w3 = on ? ss(0.58, 1, u) : 1, back = w1 * (1 - w2), out = w2 * (1 - w3), sway = f.sway || 0;
  const H = J.hip, N = J.neck, dy = N[0] - H[0], dz = N[1] - H[1], tall = dy * dy + dz * dz, busy = Math.max(back, out), hz = J.head.z;
  // the upper body: up out of the crouch, over to that side, the shoulder drawn back and then thrown out
  const rise = 0.09 * busy + 0.07 * Math.abs(sway), side = s * (kick ? -0.1 * out - 0.05 * back : 0.17 * out + 0.03 * back) + sway * 0.27, yaw = (kick ? 0 : s * (0.42 * back - 0.5 * out)) + sway * 0.2, cz = mix(H[1], N[1], 0.8);
  const upper = (p, h) => { const a = yaw * h, c = Math.cos(a), n = Math.sin(a), x = p[0], z = p[2] - cz; return [x * c - z * n * 0.6 + side * h, p[1] + rise * h - 0.05 * Math.abs(side) * h, cz + z * c + x * n]; };
  const high = (p) => ss(0, 1, ((p[1] - H[0]) * dy + (p[2] - H[1]) * dz) / tall);
  const joints = {}; for (const k in limbs) { const L = limbs[k]; joints[k] = L.P.map((p, j) => { const o = [0, 0, 0], n = L.near[j].length || 1; for (const i of L.near[j]) for (let e = 0; e < 3; e++) o[e] += (Q[i * 3 + e] - rest[i * 3 + e]) / n; return add(p, o); }); } // where they are just now, before anything is moved
  // the head looks at the one he hits, and is knocked over by the one who hits him
  const hy = -s * 0.85 * Math.max(back * 0.8, out) - sway * 0.35, hr = -sway * 0.5, cy = Math.cos(hy), sy = Math.sin(hy), cr = Math.cos(hr), sr = Math.sin(hr);
  for (const [n, a, b] of parts) if (n === 'back' || n === 'head') for (let i = a * 3; i < b * 3; i += 3) {
    let p = [Q[i], Q[i + 1], Q[i + 2]];
    if (n === 'head') { const Y = p[1] - J.head.y + 0.08, Z = p[2] - hz - 0.05, X = p[0] * cy - Z * sy, z = p[0] * sy + Z * cy; p = [X * cr + Y * sr, -X * sr + Y * cr + J.head.y - 0.08, z + hz + 0.05]; const m = upper([0, J.head.y, hz], 1); p = [p[0] + m[0], p[1] + m[1] - J.head.y, p[2] + m[2] - hz]; } else p = upper(p, high(p));
    Q[i] = p[0]; Q[i + 1] = p[1]; Q[i + 2] = p[2];
  }
  const lay = (L, was, is) => { const A = turn(sub(was[1], was[0]), sub(is[1], is[0])), B = turn(sub(was[2], was[1]), sub(is[2], is[1])); L.at.forEach((i, k) => { const p = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], q = to(by(A, p, was[0], is[0]), by(B, p, was[1], is[1]), L.on[k]); Q[i * 3] = q[0]; Q[i * 3 + 1] = q[1]; Q[i * 3 + 2] = q[2]; }); };
  for (const o of [-1, 1]) {
    const L = limbs['arm' + o], j = joints['arm' + o], S = upper(j[0], 1); let W = j[2], E = add(j[1], [o * 0.03 * busy, 0.4 * (S[1] - j[0][1]), 0]);
    if (on && !kick && o === s) { const wind = add(S, [o * 0.13, -0.05, 0.27]), hit = add(S, [o * 0.985 * (L.la + L.lb), 0.0, -0.1]); W = to(to(to(W, wind, w1), hit, w2), W, w3); E = to(to(E, add(S, [o * 0.4, 0.05, 0.4]), Math.min(1, w1 * 1.2)), E, w3); }
    lay(L, j, [S, joint(S, W, L.la, L.lb, E), W]);
  }
  if (kick) {
    const L = limbs['leg' + s], j = joints['leg' + s], K = j[0], cock = add(K, [s * 0.24, -0.14, -0.1]), hit = add(K, [s * 0.95 * (L.la + L.lb), -0.12, -0.12]), A = to(to(to(j[2], cock, w1), hit, w2), j[2], w3);
    lay(L, j, [K, joint(K, A, L.la, L.lb, to(j[1], add(K, [s * 0.35, 0.3, -0.5]), busy)), A]);
  }
}
