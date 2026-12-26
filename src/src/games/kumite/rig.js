// NEON KUMITE · from a solved skeleton (skel.js) to the bone matrices the sculpted body hangs on. Pure maths, no DOM.
// Every bone's matrix takes a point of the resting body (skel.js REST) to where it is in this drawing.
import { BODY, BONE as b, NBONE, REST, V } from './skel.js';
const { norm, cross, dot, mad } = V; const D2R = Math.PI / 180;
const clamp = (v, a, c) => (v < a ? a : v > c ? c : v), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const perp = (v, n) => norm(mad(v, n, -dot(v, n)));

// a rotation as nine numbers, rows first: R·v
const rot3 = (Xp, Yp, Zp, Xr, Yr, Zr) => { const R = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = Xp[i] * Xr[j] + Yp[i] * Yr[j] + Zp[i] * Zr[j]; return R; };
const quat = (m) => { const t = m[0] + m[4] + m[8]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; } return q; };
const mat = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
export const between = (A, B, t = 0.5) => { const p = quat(A), q = quat(B); const s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1; const r = p.map((v, i) => v * (1 - t) + q[i] * s * t), l = Math.hypot(...r) || 1; return mat(r.map((v) => v / l)); };
export const turn = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];

const rests = {}; export const restOf = (id) => rests[id] || (rests[id] = REST(BODY[id]));
const Xr = [-1, 0, 0], Yr = [0, 1, 0], Zr = [0, 0, 1];
export function makeRig(id) { return { id, m: new Float32Array(NBONE * 12), R: new Array(NBONE), O: new Array(NBONE), hand: [1, 1] }; }
// where a point of the resting body is now, riding on one bone
export const ride = (rig, bone, p) => { const o = bone * 12, m = rig.m; return [m[o] * p[0] + m[o + 1] * p[1] + m[o + 2] * p[2] + m[o + 3], m[o + 4] * p[0] + m[o + 5] * p[1] + m[o + 6] * p[2] + m[o + 7], m[o + 8] * p[0] + m[o + 9] * p[1] + m[o + 10] * p[2] + m[o + 11]]; };

export function poseRig(rig, J, kinds) {
  const Q = restOf(rig.id), m = rig.m;
  const set = (i, R, at, from) => { rig.R[i] = R; const t = turn(R, from), o = i * 12; for (let r = 0; r < 3; r++) { m[o + r * 4] = R[r * 3]; m[o + r * 4 + 1] = R[r * 3 + 1]; m[o + r * 4 + 2] = R[r * 3 + 2]; m[o + r * 4 + 3] = at[r] - t[r]; } };
  const body = (B) => rot3(B.r, B.u, B.f, Xr, Yr, Zr);
  const RP = body(J.pb), RC = body(J.cb); set(b.P, RP, J.P, Q.P); set(b.C, RC, J.W, Q.W); set(b.B, between(RP, RC), J.W, Q.W);
  // head: turn, nod about its own ears, tilt in the picture plane
  { const y = J.hyaw * D2R, p = J.hpit * D2R, t = -J.hrol * D2R + (J.rot || 0) * D2R; let f = [Math.sin(y), 0, Math.cos(y)], u = [0, 1, 0]; const r = [-Math.cos(y), 0, Math.sin(y)]; const f2 = mad([f[0] * Math.cos(p), f[1] * Math.cos(p), f[2] * Math.cos(p)], u, -Math.sin(p)), u2 = mad([0, Math.cos(p), 0], f, Math.sin(p)); const c = Math.cos(t), s = Math.sin(t), Z = (v) => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; const RH = rot3(Z(r), Z(u2), Z(f2), Xr, Yr, Zr); set(b.H, RH, J.H, Q.H); set(b.N, between(RC, RH, 0.45), J.N, Q.N); }
  // a limb bone: Y runs back up the limb, Z is its front
  const bone = (A, B, front, Ar, Br) => { const y = norm(sub(A, B)), z = perp(front, y), yr = norm(sub(Ar, Br)), zr = perp(Zr, yr); return rot3(cross(y, z), y, z, cross(yr, zr), yr, zr); };
  ['R', 'L'].forEach((k, i) => {
    const S = J['S' + k], E = J['E' + k], H = J['H' + k], ud = norm(sub(E, S)), fd = norm(sub(H, E));
    const fr = perp(fd, ud), RU = bone(S, E, fr, Q['S' + k], Q['E' + k]); const RF = bone(E, H, mad([0, 0, 0], ud, -1), Q['E' + k], Q['H' + k]);
    set(b['ua' + k], RU, S, Q['S' + k]); set(b['sh' + k], between(RC, RU, 0.55), S, Q['S' + k]); set(b['fa' + k], RF, E, Q['E' + k]); set(b['el' + k], between(RU, RF), E, Q['E' + k]);
    // the hand keeps its thumb up in the picture; a fist at full stretch rolls over, as a punch does
    const fl = clamp((H[0] - E[0] + 6) / 8, -1, 1); let th = perp([-fd[1] * fl, fd[0] * fl + 0.12, (1 - Math.abs(fl)) * 0.9 + 0.02], fd); const ext = sm((Math.hypot(...sub(H, S)) / (J.B.uarm + J.B.farm) - 0.8) / 0.16);
    if (kinds && kinds[i] === 1) { const a = (k === 'R' ? 1 : -1) * ext * 1.0 * (fl > 0 ? 1 : -1), c = cross(fd, th); th = norm([0, 1, 2].map((q) => th[q] * Math.cos(a) + c[q] * Math.sin(a))); }
    const yr = norm(sub(Q['E' + k], Q['H' + k])), y = [-fd[0], -fd[1], -fd[2]]; const RT = rot3(cross(y, th), y, th, cross(yr, Zr), yr, Zr); set(b['tw' + k], between(RF, RT, 0.8), E, Q['E' + k]);
    const w = (k === 'L' ? J.wL : J.wR) * D2R, c = Math.cos(w), s = Math.sin(w), Z = (v) => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; const y2 = Z(y), t2 = Z(th); set(b['ha' + k], rot3(cross(y2, t2), y2, t2, cross(yr, Zr), yr, Zr), H, Q['H' + k]);
    const Qh = J['Q' + k], K = J['K' + k], A = J['A' + k], td = norm(sub(K, Qh)), sd = norm(sub(A, K)); const RT2 = bone(Qh, K, perp(mad([0, 0, 0], sd, -1), td), Q['Q' + k], Q['K' + k]), RS = bone(K, A, perp(td, sd), Q['K' + k], Q['A' + k]);
    set(b['th' + k], RT2, Qh, Q['Q' + k]); set(b['hi' + k], between(RP, RT2), Qh, Q['Q' + k]); set(b['sn' + k], RS, K, Q['K' + k]); set(b['kn' + k], between(RT2, RS), K, Q['K' + k]);
    // the foot, and toes that stay on the floor while the heel lifts
    const f = J['fd' + k], u = J['fu' + k], R0 = rot3(cross(f, u), f, u, cross(Zr, Yr), Zr, Yr); set(b['ft' + k], R0, A, Q['A' + k]); const Bf = J['B' + k], hl = Math.hypot(f[0], f[2]); const flat = u[1] > 0.1 && f[1] < 0 ? 1 - sm((Bf[1] - 3) / 5) : 0; let RB = R0; if (flat > 0 && hl > 0.05) { const g = [f[0] / hl, 0, f[2] / hl]; RB = between(R0, rot3(cross(g, Yr), g, Yr, cross(Zr, Yr), Zr, Yr), flat); }
    const o = b['ft' + k], q = Q['F' + k]; set(b['to' + k], RB, ride(rig, o, q), q);
  });
  return rig;
}
