// NEON KUMITE · skeleton. A small 3D figure (x toward the opponent, y up, z toward the viewer) posed by a flat list of channels.
// Bones never change length: hands and feet are targets, two-bone IK finds elbows and knees, and the bend side is fixed by anatomy.
// Pure maths, no DOM: the animation checker runs this file in Node.
const D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// lead = the side toward the opponent (far from the viewer), rear = the other side (near the viewer).
// l* / r* : hands, measured from the base of the neck. a* / b* : lead and rear foot, the BALL of the foot, measured from the root.
export const CH = ['hx', 'hy', 'hz', 'pyaw', 'plean', 'lean', 'side', 'cyaw', 'hyaw', 'hpit', 'hrol',
  'lx', 'ly', 'lz', 'le', 'lw', 'rx', 'ry', 'rz', 're', 'rw',
  'ax', 'ay', 'az', 'ap', 'aw', 'ak', 'bx', 'by', 'bz', 'bp', 'bw', 'bk', 'rot', 'alpha'];
export const CI = Object.fromEntries(CH.map((k, i) => [k, i]));
export const NCH = CH.length;

const DROP = 5.5; // the shoulder joint sits this far under the base of the neck
// Body measurements (local units; data.js `scale` takes them to world units).
export const BODY = {
  rin: { torso: 48, neck: 5.2, head: 12, sw: 18.4, hipw: 9.4, uarm: 29.5, farm: 25.5, thigh: 45, shin: 43, foot: 19.5, ankle: 8.2 },
  ganji: { torso: 55, neck: 4.6, head: 12.6, sw: 23, hipw: 11.8, uarm: 31, farm: 29, thigh: 46, shin: 44.5, foot: 22, ankle: 9.2 },
  suzu: { torso: 52.5, neck: 6, head: 12, sw: 19, hipw: 9.8, uarm: 31, farm: 27, thigh: 49, shin: 46.5, foot: 20.5, ankle: 9 },
  sayo: { torso: 49.5, neck: 5.6, head: 12, sw: 18.4, hipw: 9.5, uarm: 30, farm: 26.5, thigh: 46, shin: 44, foot: 19.5, ankle: 8.2 },
};

const norm = (v) => { const d = Math.hypot(v[0], v[1], v[2]) || 1e-6; return [v[0] / d, v[1] / d, v[2] / d]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// yaw 0 faces the viewer, 90 faces the opponent. lean tips the top toward the opponent, side tips it toward the viewer.
function basis(yaw, lean, side) {
  const y = yaw * D2R, l = lean * D2R, s = side * D2R;
  const cl = Math.cos(l), sl = Math.sin(l), cs = Math.cos(s), ss = Math.sin(s);
  const R = (v) => { // tip toward the viewer (about x), then toward the opponent (about z)
    const y1 = v[1] * cs - v[2] * ss, z1 = v[1] * ss + v[2] * cs;
    return [v[0] * cl + y1 * sl, -v[0] * sl + y1 * cl, z1];
  };
  return { u: R([0, 1, 0]), f: R([Math.sin(y), 0, Math.cos(y)]), r: R([-Math.cos(y), 0, Math.sin(y)]) };
}
// two-bone IK with a pole direction: returns [joint, end]
function ik(A, T, l1, l2, pole) {
  let v = [T[0] - A[0], T[1] - A[1], T[2] - A[2]]; let d = Math.hypot(v[0], v[1], v[2]) || 1e-6;
  const max = (l1 + l2) * 0.995, min = Math.max(Math.abs(l1 - l2) + 1, (l1 + l2) * 0.24);
  const n = [v[0] / d, v[1] / d, v[2] / d]; d = clamp(d, min, max);
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  let p = mad(pole, n, -dot(pole, n)); if (Math.hypot(p[0], p[1], p[2]) < 0.05) p = mad([-0.6, -0.8, 0.1], n, -dot([-0.6, -0.8, 0.1], n)); p = norm(p);
  return [[A[0] + (n[0] * c + p[0] * s) * l1, A[1] + (n[1] * c + p[1] * s) * l1, A[2] + (n[2] * c + p[2] * s) * l1], mad(A, n, d)];
}
const rotAbout = (v, a, ang) => { const c = Math.cos(ang), s = Math.sin(ang), k = dot(a, v) * (1 - c), x = cross(a, v); return [v[0] * c + x[0] * s + a[0] * k, v[1] * c + x[1] * s + a[1] * k, v[2] * c + x[2] * s + a[2] * k]; };

export function solve(id, p) {
  const B = BODY[id]; const g = (k) => p[CI[k]];
  const J = { id, B };
  const P = [g('hx'), g('hy'), g('hz')];
  const pb = basis(g('pyaw'), g('plean'), g('side') * 0.3), cb = basis(g('cyaw'), g('lean'), g('side'));
  J.pb = pb; J.cb = cb; J.P = P;
  J.W = mad(P, pb.u, B.torso * 0.4);
  J.N = mad(J.W, cb.u, B.torso * 0.6);
  J.hb = basis(g('hyaw'), 0, 0); J.hpit = g('hpit'); J.hrol = g('hrol'); J.hyaw = g('hyaw');
  // the neck follows half of the chest's tilt so the head stays level over a leaning body
  const hl = (g('lean') * 0.45 + g('hrol') * 0.5) * D2R, nl = B.neck + B.head * 0.78;
  J.H = [J.N[0] + Math.sin(hl) * nl + J.hb.f[0] * 2.2, J.N[1] + Math.cos(hl) * nl, J.N[2] + J.hb.f[2] * 2.2 + g('side') * 0.12];
  // arms: the shoulder girdle slides toward a reaching hand
  const arm = (sgn, hx, hy, hz, ea) => {
    let S = mad(mad(J.N, cb.r, sgn * B.sw), cb.u, -DROP);
    const T = [J.N[0] + hx, J.N[1] + hy, J.N[2] + hz];
    let v = [T[0] - S[0], T[1] - S[1], T[2] - S[2]]; const d = Math.hypot(v[0], v[1], v[2]) || 1; const ext = clamp((d / (B.uarm + B.farm) - 0.7) / 0.35, 0, 1);
    S = mad(S, v, (ext * B.sw * 0.34) / d); const raise = clamp(v[1] / d, 0, 1); S[1] += raise * 4;
    v = norm([T[0] - S[0], T[1] - S[1], T[2] - S[2]]);
    // elbow: hangs down and a touch behind the body, then swings outward by `ea` degrees about the shoulder-hand line
    let pole = [-0.42 * cb.f[0] - cb.u[0] * 0.9, -0.42 * cb.f[1] - cb.u[1] * 0.9 - 0.25, -0.42 * cb.f[2] - cb.u[2] * 0.9];
    pole = rotAbout(norm(mad(pole, v, -dot(pole, v))), v, -sgn * ea * D2R * (v[0] >= 0 ? 1 : 1));
    if (T[1] < 4) T[1] = 4;
    let [E, W] = ik(S, T, B.uarm, B.farm, pole);
    if (E[1] < 5) { let lo = 0, hi = 1; const at = (u) => ik(S, T, B.uarm, B.farm, norm([pole[0] * (1 - u), pole[1] * (1 - u) + u, pole[2] * (1 - u) + sgn * u * 0.4])); for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (at(m)[0][1] < 5) lo = m; else hi = m; } [E, W] = at(hi); }
    return [S, E, W];
  };
  [J.SR, J.ER, J.HR] = arm(1, g('rx'), g('ry'), g('rz'), g('re'));
  [J.SL, J.EL, J.HL] = arm(-1, g('lx'), g('ly'), g('lz'), g('le'));
  J.wL = g('lw'); J.wR = g('rw');
  const leg = (sgn, x, y, z, pit, yaw, k) => {
    const Q = mad(mad(P, pb.r, sgn * B.hipw), pb.u, -3);
    const a = pit * D2R, w = yaw * D2R; const fd = [Math.cos(w) * Math.cos(a), -Math.sin(a), Math.sin(w) * Math.cos(a)]; // toe direction
    const up = [Math.cos(w) * Math.sin(a), Math.cos(a), Math.sin(w) * Math.sin(a)];
    const ball = [x, y + 2.2, z];
    const A = mad(mad(ball, fd, -B.foot * 0.72), up, B.ankle - 2.2);
    const v = norm([A[0] - Q[0], A[1] - Q[1], A[2] - Q[2]]);
    let pole = norm([pb.f[0] + fd[0] * 0.5, pb.f[1] + fd[1] * 0.2 + 0.05, pb.f[2] * 0.75 + fd[2] * 0.5]);
    const lift = clamp((dot(v, pb.u) + 0.15) / 0.6, 0, 1), e = lift * lift * (3 - 2 * lift);
    if (e) { const h = cross(v, cross(pb.u, pb.f)), q = mad(pole, v, -dot(pole, v)); pole = norm([q[0] * (1 - e) + h[0] * e, q[1] * (1 - e) + h[1] * e, q[2] * (1 - e) + h[2] * e]); } // a leg lifted past the hip: the knee is a hinge, so it goes up and back over the thigh, never down in front
    if (k) pole = rotAbout(pole, v, k * D2R);
    let [K, A2] = ik(Q, A, B.thigh, B.shin, pole);
    if (K[1] < 8 && y > -2) { // a knee never sinks through the floor: swing it up and out instead
      let lo = 0, hi = 1; const at = (u) => ik(Q, A, B.thigh, B.shin, norm([pole[0] * (1 - u * 0.6), pole[1] + u * 3, pole[2] * (1 - u * 0.5) + u * 0.7]));
      for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (at(m)[0][1] < 8) lo = m; else hi = m; } [K, A2] = at(hi);
      const o = [K[0] - Q[0], K[1] - Q[1], K[2] - Q[2]], al = dot(o, v), back = (o[0] - v[0] * al) * (pb.f[0] * 0.8 + fd[0] * 0.4) + (o[1] - v[1] * al) * (pb.f[1] * 0.8 + fd[1] * 0.4) + (o[2] - v[2] * al) * (pb.f[2] * 0.8 + fd[2] * 0.4);
      if (back < 0) { let top = null; for (let i = 1; i <= 17 && (!top || top[0][1] < 8); i++) for (const sg of [1, -1]) { const e = ik(Q, A, B.thigh, B.shin, rotAbout(pole, v, i * 5 * sg * D2R)); if (!top || e[0][1] > top[0][1]) top = e; } if (top[0][1] > -2) [K, A2] = top; } // foot behind the hip: up would also be backwards, so the knee rolls out round the leg
    }
    const dx = [A2[0] - A[0], A2[1] - A[1], A2[2] - A[2]]; // out of reach: the whole foot follows the ankle
    return [Q, K, A2, [ball[0] + dx[0], ball[1] + dx[1], ball[2] + dx[2]], fd, up, Math.hypot(dx[0], dx[1], dx[2])];
  };
  [J.QL, J.KL, J.AL, J.BL, J.fdL, J.fuL, J.exL] = leg(-1, g('ax'), g('ay'), g('az'), g('ap'), g('aw'), g('ak'));
  [J.QR, J.KR, J.AR, J.BR, J.fdR, J.fuR, J.exR] = leg(1, g('bx'), g('by'), g('bz'), g('bp'), g('bw'), g('bk'));
  const rot = g('rot');
  J.rot = rot;
  if (rot) { // whole-body spin about the hips in the picture plane (flips and tumbles)
    const c = Math.cos(rot * D2R), s = Math.sin(rot * D2R), ox = P[0], oy = P[1] + 8;
    const Rp = (q) => { const x = q[0] - ox, y = q[1] - oy; q[0] = ox + x * c - y * s; q[1] = oy + x * s + y * c; };
    const Rv = (q) => { const x = q[0], y = q[1]; q[0] = x * c - y * s; q[1] = x * s + y * c; };
    const seen = new Set(); for (const k of ['P', 'W', 'N', 'H', 'SR', 'ER', 'HR', 'SL', 'EL', 'HL', 'QL', 'KL', 'AL', 'BL', 'QR', 'KR', 'AR', 'BR']) if (!seen.has(J[k])) { seen.add(J[k]); Rp(J[k]); }
    for (const b of [pb, cb]) for (const k of ['u', 'f', 'r']) Rv(b[k]);
    for (const k of ['fdL', 'fuL', 'fdR', 'fuR']) Rv(J[k]);
  }
  return J;
}
export const JOINTS = ['P', 'W', 'N', 'H', 'SR', 'ER', 'HR', 'SL', 'EL', 'HL', 'QL', 'KL', 'AL', 'BL', 'QR', 'KR', 'AR', 'BR'];
export const V = { norm, cross, dot, mad };

// The picture plane: a slight look down from above, so the near foot sits a touch lower than the far one.
export const TILT = 0.17;
export const pr = (q) => [q[0], q[1] - q[2] * TILT];
export const depth = (z) => clamp(1 + z * 0.0052, 0.72, 1.5);

// ---------------------------------------------------------------- the standing body the fighters are sculpted in (see tools/review/art/kumite/bake): joints at rest
export function REST(B) {
  const y = B.thigh + B.shin + B.ankle + 3, a = 40 * D2R, J = {}; const nl = B.neck + B.head * 0.78;
  J.P = [0, y, 0]; J.W = [0, y + B.torso * 0.4, 0]; J.N = [0, y + B.torso, 0]; J.H = [0, y + B.torso + nl, 2.2];
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const d = [s * Math.sin(a), -Math.cos(a), 0]; J['S' + k] = [s * B.sw, J.N[1] - DROP, 0]; J['E' + k] = mad(J['S' + k], d, B.uarm); J['H' + k] = mad(J['E' + k], d, B.farm);
    J['Q' + k] = [s * B.hipw, y - 3, 0]; J['K' + k] = [s * B.hipw, y - 3 - B.thigh, 0]; J['A' + k] = [s * B.hipw, B.ankle, 0]; J['F' + k] = [s * B.hipw, 2.2, B.foot * 0.72];
  }
  return J;
}
// the bones the sculpted body hangs on. Half bones sit in shoulders, elbows, hips and knees so a bend keeps its volume
const SIDE = ['sh', 'ua', 'el', 'fa', 'tw', 'ha', 'hi', 'th', 'kn', 'sn', 'ft', 'to'];
export const BONE = Object.fromEntries([['P', 0], ['B', 1], ['C', 2], ['N', 3], ['H', 4], ...['R', 'L'].flatMap((k, i) => SIDE.map((n, j) => [n + k, 5 + i * 12 + j]))]);
export const NBONE = 29;
