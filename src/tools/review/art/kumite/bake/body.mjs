// NEON KUMITE · the anatomy every fighter is built on: rest skeleton, muscles, head and hands. The body stands at rest with straight legs and arms
// held 40 degrees out; +z is its front, its right side is at -x. Units are the skeleton's own (skel.js BODY).
import { add, sub, mul, dot, nrm, cross, clamp, mix, mix3, step01, sm, ball, cone, egg, box, sweep, curve, uni, cut, both, off, half, field, noise } from './sculpt.mjs';
import { BODY, REST, BONE } from '../../../../../src/games/kumite/skel.js';
export { BODY, BONE };
const S2 = [-1, 1]; // right, left

export function skeleton(id) { const B = BODY[id], J = REST(B); return { B, J, id }; }
// a point on a limb: t along it, `out` away from the body's middle, `fr` toward the front
export function limb(A, B, s, arm) { const d = nrm(sub(B, A)); const f = [0, 0, 1], o = arm ? nrm(cross(d, f)) : [1, 0, 0]; const k = o[0] * s >= 0 ? 1 : -1, O = mul(o, k); const L = Math.hypot(...sub(B, A)); const at = (t, out = 0, fr = 0) => add(add(add(A, mul(d, t * L)), mul(O, out)), mul(f, fr)); at.d = d; at.O = O; at.L = L; at.A = A; at.B = B; at.s = s; at.t = (p) => dot(sub(p, A), d) / L; at.ang = (p) => { const q = sub(p, A); return Math.atan2(dot(q, O), q[2]); }; at.on = (t, a, r) => at(t, Math.sin(a) * r, Math.cos(a) * r); return at; }

// ---------------------------------------------------------------- muscle. g: overall girth, m: how much muscle shows, fem: a woman's hips and ribs
export function anatomy(sk, o) {
  const { B, J } = sk, { g = 1, m = 1, fem = 0, seat = 1, trap = 1, chest = 1, fore = 1, th = 1, calf = 1 } = o; const R = {}, a = g * fore;
  for (const [i, s] of S2.entries()) { const k = i ? 'L' : 'R';
    const T = limb(J['Q' + k], J['K' + k], s), C = limb(J['K' + k], J['A' + k], s), U = limb(J['S' + k], J['E' + k], s, 1), E = limb(J['E' + k], J['H' + k], s, 1); R['T' + k] = T; R['C' + k] = C; R['U' + k] = U; R['E' + k] = E;
    R['leg' + k] = uni([
      cone(T(0, 0.6, 0), T(0.42, 0.2, 0.4), 7.6 * g * th, 6.3 * g * th), cone(T(0.42, 0.2, 0.4), T(1, 0, 0.3), 6.3 * g * th, 3.8 * g),
      egg(T(0.42, 0.6, 3 * g), [4.6 * g, 17, 4 * g], T.d), egg(T(0.4, 3.2 * g, 0.6), [3.6 * g, 16, 4.6 * g], T.d), ...(fem ? [] : [egg(T(0.76, -2.2 * g, 2.4 * g), [2.7 * g, 7, 2.6 * g], T.d), egg(T(0.78, 2 * g, 2.4 * g), [2.3 * g, 6.4, 2.4 * g], T.d)]), // quads
      egg(T(0.42, 0.4, -3.4 * g), [4.8 * g, 16, 3.8 * g], T.d), egg(T(0.16, -2.6 * g, -0.4), [4 * g, 10, 4.6 * g], T.d),
      egg(C(-0.01, 0, (fem ? 1.9 : 2.6) * g), [2.6 * g, 4.4, 2.2 * g], T.d), cone(C(0, 0, -0.6), C(0.1, 0, -0.6), 4.2 * g, 4 * g),
      cone(C(0.05, 0, 0.6), C(0.93, 0, 0), 3.4 * g, 2.05 * g), egg(C(0.27, -1.7 * g, -2.3 * g), [3 * g * calf, 11, 3.4 * g * calf], T.d), egg(C(0.24, 1.9 * g, -2.1 * g), [2.8 * g * calf, 10.4, 3.1 * g * calf], T.d), egg(C(0.3, 0.7, 1.6 * g), [2.3 * g, 11, 2.2 * g], T.d), cone(C(0.5, 0, -2.1 * g), C(1, 0, -2.6), 1.7 * g, 1.1),
      ball(C(0.97, -1.8, 0.2), 1.5), ball(C(0.99, 1.7, -0.2), 1.4)], 2.6);
    R['arm' + k] = uni([
      egg(U(0.1, 0.9 * g, 0), [4.6 * g, 8.4, 5 * g], U.d), egg(U(0.06, 0, 2.6 * g), [3 * g, 6.6, 2.8 * g], U.d), cone(U(0, -0.6, 0), U(1, 0, 0), 3.9 * g, 2.9 * g),
      egg(U(0.58, -0.2, 1.9 * g * m), [2.7 * g, 7.2, 2.4 * g * m], U.d), egg(U(0.5, 0.4, -2 * g * m), [3 * g, 8, 2.6 * g * m], U.d), ball(E(0, 0.2, -1.9 * g), 1.9 * g),
      cone(E(0, 0, 0), E(1, 0, 0), 2.9 * a, 1.9 * g), egg(E(0.24, 1.3 * a, 0.9 * a), [2.3 * a, 8, 2.6 * a], U.d), egg(E(0.26, -1.4 * a, 0.4), [2.2 * a, 7.4, 2.7 * a], U.d), egg(E(0.96, 0, 0), [1.7 * g, 4, 2.4 * g], U.d)], 2.6);
  }
  const P = J.P, W = J.W, N = J.N, t = B.torso, w = B.sw, h = B.hipw; const c = (x, y, z) => [x, y, z];
  const y = (u) => W[1] + (N[1] - W[1]) * u; // 0 at the waist joint, 1 at the base of the neck
  R.y = y; const wg = o.waist || 1;
  R.trunk = uni([
    egg(c(0, y(0.42), -0.4), [w * (fem ? 0.8 : 0.86), t * 0.33, w * (fem ? 0.58 : 0.6)]), egg(c(0, y(0.62), 0.6), [w * (fem ? 0.76 : 0.82), t * 0.24, w * 0.56]), // ribs
    ...S2.flatMap((s) => [egg(c(s * w * 0.42, y(0.62), w * (fem ? 0.36 : 0.36)), [w * 0.44, fem ? 6 : 6.4 * chest, fem ? 5 : 4.4 * chest], [s * 0.5, 0.6, 0]), fem ? egg(c(s * w * 0.4, y(0.52), w * 0.44), [5.7, 5.5, 5.2]) : null, // chest
      egg(c(s * w * 0.6, y(0.44), -w * 0.2), [w * 0.34, 13, w * 0.42], [s * 0.35, 1, 0]), // back
      cone(c(s * 3, N[1] + 2 + (trap - 1) * 7, -2), c(s * w * 0.8, N[1] - 5.4, -1), 3.4 * g * trap, 3.4 * g), // the slope of the neck into the shoulder
      cone(c(s * 1.6, N[1] - 5.5, w * 0.36), c(s * w * 0.9, N[1] - 4.6, 1.6), 1.3, 1.5), // collar bone
      egg(c(s * h * 0.78, P[1] - 4, -5.4 * seat), [7 * (fem ? 1.04 : 1), 8.4, 6.4 * seat]), egg(c(s * h * 0.92, P[1] - 1, 0.6), [7.2 * (fem ? 1.06 : 1), 9, 7])]),
    egg(c(0, y(-0.06), 0), [w * (fem ? 0.57 : 0.72) * wg, t * 0.24, w * 0.44 * wg]), egg(c(0, P[1] + 1, 0), [h + 5.4, 9.4, 7.6 * wg]), egg(c(0, y(0.02), w * 0.24), [w * 0.34 * wg, t * 0.27, 4 * wg])], 5);
  return R;
}

// ---------------------------------------------------------------- bone weights
const b = BONE;
export const wTrunk = (sk) => { const { J, B } = sk; return (p) => { const y = p[1]; const lo = J.P[1] + 3, mi = J.W[1], hi = J.W[1] + B.torso * 0.22; let W; if (y < mi) { const u = step01(lo, mi, y); W = [[b.P, 1 - u], [b.B, u]]; } else { const u = step01(mi, hi, y); W = [[b.B, 1 - u], [b.C, u]]; } return W; }; };
const over = (W, bone, k) => [...W.map(([q, v]) => [q, v * (1 - k)]), [bone, k]];
export const wArm = (sk, A, k) => { const U = A['U' + k], E = A['E' + k], tr = wTrunk(sk); return (p) => { // the shoulder rolls over, the elbow shares its bend with a half bone
  const t = U.t(p), e = E.t(p), out = dot(sub(p, U.A), U.O); if (e > -0.24) { if (e < 0.26) { const u = step01(-0.24, 0.02, e), v = step01(-0.02, 0.26, e); return over(over([[b['ua' + k], 1]], b['el' + k], u), b['fa' + k], v); } const u = step01(0.45, 0.98, e); return [[b['fa' + k], 1 - u], [b['tw' + k], u]]; } void out;
  const s = step01(-0.36, 0.1, t), v = step01(0.02, 0.42, t); return over(over(tr(p), b['sh' + k], s), b['ua' + k], v); }; };
export const wLeg = (sk, A) => { const L = {}, pel = wTrunk(sk); for (const k of ['R', 'L']) L[k] = [A['T' + k], A['C' + k]]; return (p) => { const k = p[0] < 0 ? 'R' : 'L', [T, C] = L[k]; const t = T.t(p), c = C.t(p); if (c > -0.2) { const u = step01(-0.17, 0.02, c), v = step01(-0.02, 0.18, c); let W = over(over([[b['th' + k], 1]], b['kn' + k], u), b['sn' + k], v); return W; } const mid = step01(0, 4.5, Math.abs(p[0])); const u = step01(-0.16, 0.06, t) * mix(0.35, 1, mid), v = step01(0.02, 0.24, t) * mix(0.5, 1, mid); return over(over(pel(p), b['hi' + k], u), b['th' + k], v); }; };
export const wNeck = (sk) => { const { J } = sk; return (p) => { const t = clamp((p[1] - J.N[1]) / (J.H[1] - J.N[1]), -1, 2), u = step01(-0.35, 0.28, t), v = step01(0.18, 0.66, t); return over(over([[b.C, 1]], b.N, u), b.H, v); }; };
export const wFoot = (sk, A) => (p) => { const k = p[0] < 0 ? 'R' : 'L'; const J = sk.J, y = p[1], z = p[2] - J['A' + k][2]; const bz = J['F' + k][2] - J['A' + k][2]; const u = step01(bz - 3, bz + 2.4, z), s = step01(J['A' + k][1] + 1, J['A' + k][1] + 7, y); return over([[b['ft' + k], 1 - u], [b['to' + k], u]], b['sn' + k], s); };
export const only = (n) => () => [[b[n], 1]];

// ---------------------------------------------------------------- the head, in units of its radius around the head joint
export function head(sk, o = {}) {
  const r = sk.B.head, H = sk.J.H, N = sk.J.N; const q = (x, y, z) => [H[0] + x * r, H[1] + y * r, H[2] + z * r], e = (x, y, z, a, b2, c, d, s) => egg(q(x, y, z), [a * r, b2 * r, c * r], d, s), n = (a, b2, ra, rb) => cone(q(...a), q(...b2), ra * r, rb * r);
  // a clean oval: the widest place is at the eyes, the cheeks fall straight to a small chin; the front is nearly flat, so that the drawn face keeps its shape when the head turns
  const { jaw = 1, chin = 1, nose = 1, cheek = 1, brow = 1, lip = 1, neck = 1 } = o; const cy = -0.8 * chin;
  const skull = uni([e(0, 0.28, -0.14, 0.79, 0.82, 0.95), e(0, 0.0, 0.12, 0.7, 0.72, 0.7), e(0, -0.29, 0.26, 0.48 * jaw, 0.4, 0.53),
    ...S2.flatMap((s) => [n([s * 0.49 * jaw, -0.24, 0.02], [s * 0.24 * jaw, cy * 0.76, 0.42], 0.14, 0.11), n([s * 0.24 * jaw, cy * 0.76, 0.42], [s * 0.025 * jaw, cy + 0.02, 0.615], 0.11, 0.07), e(s * 0.4, -0.14, 0.5, 0.25 * cheek, 0.2, 0.26)]), n([0, -0.35, 0.6], [0, cy + 0.03, 0.62], 0.16, 0.075)], 0.19 * r);
  const parts = uni([[skull, 0], [e(0, 0.19, 0.64, 0.46 * brow, 0.07 * brow, 0.13), 0.14 * r], [uni([n([0, -0.02, 0.765], [0, -0.2, 0.855 + 0.045 * nose], 0.02 * nose, 0.034 * nose), n([0, -0.2, 0.86 + 0.045 * nose], [0, -0.255, 0.82], 0.036 * nose, 0.03)], 0.04 * r), 0.07 * r], [e(0, -0.475, 0.745, 0.13, 0.03 * lip, 0.055), 0.06 * r], [e(0, -0.55, 0.735, 0.1, 0.035 * lip, 0.055), 0.06 * r]], 0.1 * r);
  const eyes = uni(S2.map((s) => e(s * 0.35, -0.06, 0.93, 0.2, 0.12, 0.17)), 0); const mouth = n([-0.09, -0.512, 0.86], [0.09, -0.512, 0.86], 0.008, 0.008);
  const ears = uni(S2.map((s) => cut(e(s * 0.8, -0.06, -0.06, 0.07, 0.25, 0.155, [s * 0.18, 1, -0.22], [1, 0, 0.45 * s]), e(s * 0.88, -0.03, -0.02, 0.06, 0.15, 0.085, [s * 0.18, 1, -0.22], [1, 0, 0.45 * s]), 0.05 * r)));
  const nk = neck; const neckF = uni([cone(q(0, -0.42, -0.24), add(N, [0, -3, -1.6]), 4.3 * nk, 5 * nk), ...S2.map((s) => cone(q(s * 0.44, -0.3, -0.24), add(N, [s * 1.4, -4, 3.2]), 1.4 * nk, 1.3 * nk))], 2.4);
  const f = uni([[cut(cut(parts, eyes, 0.13 * r), mouth, 0.05 * r), 0], [ears, 0.07 * r], [neckF, 0.22 * r]], 0); return { f, skull, q, r, H, neck: neckF };
}
// a lock of hair or a strap: a flat blade swept along points [x,y,z], width and thickness per point, lying against `centre`
export function blade(P, W, Tk, centre, n = 6) {
  const C = curve(P, n), m = C.length - 1; const at = (L, i) => { const u = (i / m) * (L.length - 1), a = Math.floor(u); return mix(L[a], L[Math.min(L.length - 1, a + 1)], u - a); }; const seg = [];
  for (let i = 0; i < m; i++) { const a = C[i], b2 = C[i + 1], d = nrm(sub(b2, a)); let nn = typeof centre === 'function' ? centre(a, i / m) : sub(a, centre); nn = nrm(sub(nn, mul(d, dot(nn, d)))); seg.push([a, sub(b2, a), nn, cross(d, nn), at(W, i), at(W, i + 1), at(Tk, i), at(Tk, i + 1)]); }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of C) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } const c = mul(add(lo, hi), 0.5), R = Math.hypot(...sub(hi, c)) + Math.max(...W) + 0.5;
  return field((x, y, z) => { let best = 1e3; for (const [a, d, nn, sd, w0, w1, t0, t1] of seg) { const px = x - a[0], py = y - a[1], pz = z - a[2], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2, 0, 1); const ox = px - d[0] * t, oy = py - d[1] * t, oz = pz - d[2] * t; const w = mix(w0, w1, t), k = mix(t0, t1, t); const u = ox * sd[0] + oy * sd[1] + oz * sd[2], v = ox * nn[0] + oy * nn[1] + oz * nn[2]; const l = Math.hypot(ox, oy, oz), e = Math.sqrt(Math.max(0, l * l - u * u - v * v)); const q = Math.hypot(u / w, (v + (u * u) / (w * 6)) / k, e / k); const s = q < 1e-4 ? -k : ((q - 1) * l) / q; const z2 = l < 1e-4 ? -k : s; if (z2 < best) best = z2; } return best; }, c, R);
}

// ---------------------------------------------------------------- hands: a palm and five fingers bent joint by joint. a: along the forearm, t: thumb side, k: back of the hand
const HANDS = { // [spread, then curl of the three joints] for index..little, then the thumb [out, in, bend, bend]
  open: { f: [[7, 16, 20, 12], [2, 20, 24, 14], [-4, 26, 28, 16], [-11, 32, 30, 18]], th: [44, 24, 14, 12] },
  fist: { f: [[0, 80, 100, 62], [0, 84, 102, 62], [0, 87, 102, 62], [0, 90, 102, 62]], th: [12, 60, 42, 44] },
  blade: { f: [[4, 4, 8, 6], [1, 3, 6, 5], [-3, 6, 9, 6], [-9, 12, 12, 8]], th: [24, 34, 24, 26] },
  claw: { f: [[13, 12, 46, 36], [4, 16, 50, 38], [-6, 20, 50, 38], [-17, 24, 46, 34]], th: [56, 34, 22, 36] },
  grab: { f: [[9, 34, 40, 26], [3, 36, 42, 26], [-4, 40, 42, 26], [-12, 44, 40, 26]], th: [50, 56, 22, 26] },
};
export const HAND_ORDER = ['open', 'fist', 'blade', 'claw', 'blade', 'grab']; // the clip numbers 0..5
export function hand(sk, side, kind, o = {}) {
  const { J, B } = sk, k = side; const W = J['H' + k], s = side === 'R' ? -1 : 1; const a = nrm(sub(J['H' + k], J['E' + k])), t = [0, 0, 1]; let bk = cross(a, t); if (bk[0] * s < 0) bk = mul(bk, -1);
  const g = o.g || 1, L = o.len || 1; const V = (x, y, z) => add(add(add(W, mul(a, x * L)), mul(t, y * g)), mul(bk, z * g)); const D = Math.PI / 180; const H = HANDS[kind];
  const palm = uni([egg(V(4.8, 0.1, 0), [3.7 * g, 5.6 * L, 1.6 * g], a, t), egg(V(3, 2.4, -0.9), [1.8 * g, 3.6 * L, 1.7 * g], add(a, mul(t, 0.4)), t), egg(V(3.4, -2.4, -0.8), [1.5 * g, 4 * L, 1.5 * g], a, t), cone(V(-1, 0, 0), V(3, 0, 0), 1.9 * g, 2 * g)], 1.8 * g);
  const fing = [], tips = [], kn = [];
  const base = [[8.4, 2.9], [8.9, 1.0], [8.5, -0.95], [7.6, -2.75]], len = [[4.7, 2.9, 2.3], [5.3, 3.3, 2.4], [4.9, 3.1, 2.3], [3.8, 2.3, 2]], rad = [0.98, 1.02, 0.95, 0.82];
  H.f.forEach((f, i) => { let p = [base[i][0], base[i][1], 0.15]; let c = 0; const sp = f[0] * D; const P = [p]; for (let j = 0; j < 3; j++) { c += f[j + 1] * D; const l = len[i][j]; p = [p[0] + Math.cos(c) * Math.cos(sp) * l, p[1] + Math.sin(sp) * Math.cos(c) * l, p[2] - Math.sin(c) * l]; P.push(p); } const q = P.map((v) => V(...v)), r = rad[i] * g; fing.push(uni([cone(q[0], q[1], r * 1.1, r), cone(q[1], q[2], r, r * 0.92), cone(q[2], q[3], r * 0.92, r * 0.78)], 0.3)); kn.push(ball(V(P[0][0], P[0][1], 0.5), r * 1.12)); tips.push(cone(mix3(q[1], q[2], 0.35), q[3], r * 1.5, r * 1.6)); });
  { const [ou, inn, b1, b2] = H.th; let p = [1.8, 2.9, -0.6]; let A = ou * D, I = inn * D; const P = [p]; const L3 = [4.2, 3.1, 2.7]; for (let j = 0; j < 3; j++) { const d = nrm([Math.cos(A) * Math.cos(I) , Math.sin(A), -Math.sin(I) * Math.cos(A)]); p = add(p, mul(d, L3[j])); P.push(p); if (j === 0) { A -= b1 * D; } else A -= b2 * D; } const q = P.map((v) => V(...v)); fing.push(uni([cone(q[0], q[1], 1.5 * g, 1.18 * g), cone(q[1], q[2], 1.12 * g, 1.02 * g), cone(q[2], q[3], 1.04 * g, 0.72 * g)], 0.4)); tips.push(cone(mix3(q[1], q[2], 0.5), q[3], 1.8 * g, 1.7 * g)); }
  return { f: uni([[palm, 0], [uni(kn, 0.4), 0.9 * g], ...fing.map((q) => [q, 0.16 * g])], 0.3), tips: uni(tips, 0), palm, V, a, t, bk };
}

// ---------------------------------------------------------------- cloth. Folds are laid on by hand: ridges from a to b over a surface, sharp on one side
export function folds(base, list) { // list: [points on or near the surface, radius, height]
  const L = list.map(([P, r, h]) => { const C = P.length > 2 ? curve(P, 5) : P; const n = C.length - 1; return [sweep(C, C.map((_, i) => r * Math.pow(Math.sin(Math.PI * clamp(0.1 + (0.8 * i) / n, 0, 1)), 0.7))), r, h * 0.55]; });
  return field((x, y, z) => { let d = base(x, y, z); if (d > 6) return d; let h = 0; for (const [f, r, a] of L) { if (Math.hypot(x - f.c[0], y - f.c[1], z - f.c[2]) - f.r > r * 1.6) continue; const e = f(x, y, z); if (e < r) { const u = 1 - clamp((e + r) / (2 * r), 0, 1); h += a * u * u * (3 - 2 * u); } } return d - h; }, base.c, base.r + 3);
}
// zigzag folds where a sleeve or trouser leg bends or stacks. at: limb frame, r(t): radius there
export function bunch(at, t0, t1, n, r, h, o = {}) { const out = []; const a0 = o.a0 ?? 0, sw = o.sweep ?? 1.5; for (let i = 0; i < n; i++) { const t = mix(t0, t1, (i + 0.5) / n), z = i % 2 ? 1 : -1, d = ((t1 - t0) / n) * (o.slant ?? 0.8) * z; const P = []; for (let j = 0; j <= 4; j++) { const u = j / 4 - 0.5; P.push(at.on(t + d * u * 2, a0 + sw * u * 2, r)); } out.push([P, o.w || 1.7, h * (0.8 + 0.4 * ((i * 7) % 3) / 2)]); } return out; }

// ---------------------------------------------------------------- helpers for clothes that cover trunk and arms together
export const onto = (f, p, d) => { let q = p; for (let i = 0; i < 40; i++) { const v = f(...q) - d; if (Math.abs(v) < 0.02) break; const e = 0.3, g = [f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)]; q = sub(q, mul(nrm(g), clamp(v * 0.8, -6, 6))); } return q; };
export const wCoat = (sk, A, o = {}) => { const w = { R: wArm(sk, A, 'R'), L: wArm(sk, A, 'L') }, t = wTrunk(sk), y = A.y, s0 = sk.B.sw; return (p) => { const k = p[0] < 0 ? 'R' : 'L', a = step01(s0 * 0.52, s0 * 0.98, Math.abs(p[0])) * step01(y(o.lo ?? 0.3), y(o.hi ?? 0.62), p[1] + Math.max(0, Math.abs(p[0]) - s0 * 1.06) * 9); if (a < 0.01) return t(p); const W = {}; for (const [q, v] of t(p)) W[q] = (W[q] || 0) + v * (1 - a); for (const [q, v] of w[k](p)) W[q] = (W[q] || 0) + v * a; return Object.entries(W).map(([q, v]) => [+q, v]); }; };
