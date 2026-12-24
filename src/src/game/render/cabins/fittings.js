// The bigger pieces every cabin has in some form: seats, mirrors, pillars, a roof, legs, a steering wheel's rim. Each takes its shape and what it is
// made of from the car that uses it, so no two need look alike.
import { THREE, S, mat4, on, lin, ss, mix, spline, fillet, rrect, inset, panel, BEHIND_M, BEHIND_L, BEHIND_R } from './kit.js';

/** a seat in one skin from the front of the cushion over the hip and up the back. path = [y, z, half width, how high the sides stand, how thick]...
 *  to = how much of it is drawn (your own seat: only the cushion, you sit in the rest). Slots: middle, sides, shell */
export function chair(m, x, path, { to = 1, n = 18, mid = S.SEAT, side = S.SKIN, shell = S.CARBON, sew = true, waist = 0.62, sink = 0.014 } = {}) {
  const f = spline(path), T = new THREE.Vector3(), N = new THREE.Vector3(), front = [], back = [], prof = [-1, -0.97, -0.9, -0.82, -0.72, -waist, -waist * 0.5, 0, waist * 0.5, waist, 0.72, 0.82, 0.9, 0.97, 1];
  for (const t of lin(0, to, n)) { const [y, z, w, h, d] = f(t), a = f(Math.max(0, t - 0.01)), b = f(Math.min(1, t + 0.01)); T.set(0, b[0] - a[0], b[1] - a[1]).normalize(); N.set(0, T.z, -T.y); if (N.y < 0 && N.z > 0) N.negate(); // out of the seat: up from the cushion, forwards from the back
    const lift = (u) => { const q = Math.abs(u), up = ss(waist * 0.96, 0.86, q) * h; return q > 0.93 ? up * mix(1, 0.72, (q - 0.93) / 0.07) : up - sink * (1 - (u / waist) ** 2) * (q < waist); };
    front.push(prof.map((u) => [x + u * w, y + N.y * lift(u), z + N.z * lift(u)])); back.push([[-1, h * 0.72], [-0.9, -d * 0.7], [-0.6, -d], [0.6, -d], [0.9, -d * 0.7], [1, h * 0.72]].map(([u, k]) => [x + u * w, y + N.y * k, z + N.z * k])); }
  m.loft(front, (i) => (i > 4 && i < 9 ? mid : side), { hard: 70 }); m.loft(back, shell, { hard: 50 });
  if (sew) { const at = (u) => (t, o) => { const j = Math.min(front.length - 1.001, t * (front.length - 1)), k = Math.floor(j), i0 = prof.findIndex((q, i) => q <= u + o && prof[i + 1] >= u + o), e = (u + o - prof[i0]) / (prof[i0 + 1] - prof[i0]); return [0, 1, 2].map((d) => mix(mix(front[k][i0][d], front[k][i0 + 1][d], e), mix(front[k + 1][i0][d], front[k + 1][i0 + 1][d], e), j - k)); }; for (const s of [-1, 1]) m.seam(m.trace(at(s * waist * 1.03), [[0.02, 0], [0.98, 0]], n), side, { w: 0.013 }); }
  return front;
}
/** the mirror inside. M = the middle of the glass, stalk = where it hangs from */
export function roomMirror(m, mir, M, w, h, stalk, { r = 0.012, d = 0.014, frame = S.GLOSS, arm = S.DARK, edge = 0.0025 } = {}) {
  const o = rrect(w + edge * 2, h + edge * 2, r + edge, 5); m.plate(M, o, d * 0.45, frame, { bevel: 0.001 }); m.loft([o, inset(o, d * 0.35), inset(o, d)].map((q, j) => q.map((a) => [a[0], a[1], -d * [0.45, 0.8, 1][j]])), S.DARK, { loop: true, M }); panel(mir, on(M, 0, 0, 0.0004), w, h, BEHIND_M, 0, r);
  const a = new THREE.Vector3(0, h * 0.1, -d).applyMatrix4(M).toArray(); m.sweep([[...a, 1], [mix(a[0], stalk[0], 0.35), a[1] + 0.012, mix(a[2], stalk[2], 0.6), 0.9], [...stalk, 1.3]], fillet([[-0.007, -0.0035], [0.007, -0.0035], [0.007, 0.0035], [-0.007, 0.0035]], 0.003, 2), arm, { n: 7 }); m.turn(on(M, 0, h * 0.1, -d * 0.8, Math.PI), [[0.016, 0], [0.013, 0.006], [0.008, 0.009]], arm, { seg: 14 });
}
/** a mirror outside: a shell that narrows into the wind, the glass set in a thin dark edge. s = side, foot = where its arm leaves the door */
export function doorMirror(m, mir, s, [x, y, z], w, h, foot, { ry = 0.26, r = 0.02, deep = 0.075, shell = S.BODY, arm = S.CARBON, thick = 0.006, chord = 0.022 } = {}) {
  const M = mat4(x * s, y, z, 0, -s * ry), o = rrect(w + 0.012, h + 0.012, r + 0.004, 5), R = (k, zz, kx = k) => o.map((a) => [a[0] * kx + s * (1 - kx) * w * 0.12, a[1] * k, zz]);
  m.loft([R(0.985, 0.0035), R(1, 0.001), R(1.03, -0.012), R(1.0, -deep * 0.45, 1.01), R(0.78, -deep * 0.82, 0.86), R(0.4, -deep, 0.55), R(0.01, -deep * 1.03, 0.2)], shell, { loop: true, M, hard: 60 });
  m.plate(on(M, 0, 0, 0.001), inset(o, 0.0012), 0.003, S.GLOSS, { bevel: 0.0008 }); panel(mir, on(M, 0, 0, 0.0016), w - 0.004, h - 0.004, s > 0 ? BEHIND_R : BEHIND_L, 0, r);
  const a = new THREE.Vector3(-s * w * 0.3, -h * 0.46, -deep * 0.42).applyMatrix4(M).toArray(), f = [foot[0] * s, foot[1], foot[2]]; m.sweep([[...f, 1.25], [mix(f[0], a[0], 0.55), mix(f[1], a[1], 0.25), mix(f[2], a[2], 0.5), 1], [...a, 0.85]], fillet([[-chord, -thick / 2, 0.002], [chord * 0.6, -thick / 2, 0.003], [chord, thick / 2, 0.002], [-chord * 0.7, thick / 2, 0.003]], 0.002, 2), arm, { n: 8, cap: 0 });
}
/** a windscreen pillar: thin across your line of sight, deep along it. pts = [x, y, z]... from the scuttle to the roof, w = how wide you see it */
export function pillar(m, pts, w, d, slot, { eye = m.eye, r = 0.004, n = 14, seal = S.RUBBER } = {}) {
  const f = spline(pts), T = new THREE.Vector3(), E = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), prof = fillet([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], r, 2), rows = [];
  for (const t of lin(0, 1, n)) { const q = f(t), a = f(Math.max(0, t - 0.01)), b = f(Math.min(1, t + 0.01)), k = q[3] ?? 1; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); E.copy(eye).sub(P.set(q[0], q[1], q[2])).addScaledVector(T, -E.copy(eye).sub(P).dot(T)).normalize(); W.crossVectors(T, E); rows.push(prof.map(([u, v]) => [q[0] + W.x * u * k + E.x * v, q[1] + W.y * u * k + E.y * v, q[2] + W.z * u * k + E.z * v])); }
  m.loft(rows, (i) => (seal != null && rows[0].length && prof[i][1] < -d * 0.2 && prof[(i + 1) % prof.length][1] < -d * 0.2 ? seal : slot), { loop: true });
}
/** the legs that belong to the hands: thighs, knees, shins. x = middle, lift = as the seat is high */
export function legs(m, x, lift = 0, { apart = 0.13, slot = S.SLEEVE } = {}) { for (const s of [-1, 1]) m.tube([[x + s * apart * 0.8, 0.4 + lift, 0.5, 0.082, 0.078], [x + s * apart, 0.45 + lift, 0.16, 0.07, 0.068], [x + s * apart * 1.1, 0.475 + lift, -0.05, 0.056, 0.056], [x + s * apart * 1.05, 0.38 + lift, -0.2, 0.052, 0.054], [x + s * apart * 0.95, 0.24, -0.32, 0.044, 0.046]], slot, 15, 12); }
/** two pedals hung in the dark, and the rest for the left foot */
export function pedals(m, x, y, z, slot = S.METAL) { for (const [dx, w, h] of [[-0.05, 0.085, 0.05], [0.075, 0.05, 0.105]]) { const M = mat4(x + dx, y, z, -0.35), holes = []; for (let k = 0; k < 2; k++) holes.push(rrect(w * 0.5, 0.006, 0.0028, 2).map(([a, b]) => [a, b + (k - 0.5) * h * 0.42])); m.plate(M, rrect(w, h, 0.008, 3), 0.006, slot, { bevel: 0.001, holes }); m.sweep([[x + dx, y, z - 0.006, 1], [x + dx, y + 0.12, z - 0.06, 1]], rrect(0.012, 0.008, 0.002, 2), S.DARK, { n: 2, up: [1, 0, 0], cap: 0 }); } }
/** the rim of a steering wheel. at(a) = [x, y, how thick] at angle a, prof = its section [[out, towards you]], slot(a) = what it is wrapped in */
export function rim(w, at, prof, slot, { n = 72, hard = 60 } = {}) {
  const rows = lin(0, Math.PI * 2, n + 1).slice(0, n).map((a) => { const [x, y, k = 1] = at(a), p = at(a - 0.01), q = at(a + 0.01); let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l; return prof.map(([u, v]) => [x + ty * u * k, y - tx * u * k, v * k]); });
  if (typeof slot !== 'function') return w.loft(rows, slot, { loop: true, ring: true, hard });
  let from = 0; for (let j = 1; j <= n; j++) if (j === n || slot((j / n) * Math.PI * 2) !== slot((from / n) * Math.PI * 2)) { w.loft([...rows, rows[0]].slice(from, j + 1), slot(((from + 0.5) / n) * Math.PI * 2), { loop: true, hard }); from = j; } return w;
}
/** a circle whose bottom is cut flat: how far down it goes (1 = round) and how soft the corner is */
export const flatRim = (R, down = 0.8, soft = 0.018) => (a) => { const x = Math.cos(a) * R, y = Math.sin(a) * R, k = soft, b = -down * R, h = Math.max(0, k - Math.abs(y - b)) / k; return [x, Math.max(y, b) + h * h * k * 0.25]; };
