// VESPERA 12, its side: the hollow in the door, the mouth it ends in, the five blades over both, and the wheel.
import { clamp, ss, mix } from './tools.js';
import { shade } from './vespera-nose.js';

const K = 5, DOOR = 0.247; // the blades, and where the door ends
/** where the hollow starts at a height, and where its mouth ends: a back edge that leans, with round corners */
const from = (y) => -0.7 + (y - 0.3) * 0.5;
export function sideOf(c, lo, hi_) {
  const { m, hi, lin, Sd } = c, { PAINT, RUBBER, TRIM } = c, at = (z, y) => c.skin(z, c.hAt(z, y)), inn = (z, y) => Sd(z, c.hAt(z, y));
  const end = (t) => 0.742 + 0.045 * t - 0.04 * (Math.abs(2 * t - 1) ** 5), Y = (z, t) => mix(lo(z), hi_(z), t); // t: 0 the foot of the hollow, 1 its top
  // the hollow: door paint that falls into its own shadow, then the black mouth behind the door
  const T = lin(0, 1, hi ? 9 : 4);
  if (hi) { const zs = lin(-0.62, DOOR, 16), st = m.c; m.surf((z, t) => { const p = inn(z, Y(z, t)); return [p[0] + 0.003, p[1], z]; }, zs, T, PAINT); shade(m, st, PAINT, zs, T, (z) => 0.02 + 0.29 * ss(-0.62, 0.16, z)); }
  m.surf((s, t) => { const z = mix(hi ? DOOR - 0.085 : 0.05, 0.795, s), p = inn(z, Y(z, t)); return [p[0] + 0.006, p[1], z]; }, lin(0, 1, hi ? 9 : 4), T, RUBBER);
  if (hi) m.surf((s, t) => { const z = DOOR - 0.012 + 0.024 * s, y = Y(z, t), p = inn(z, y); return [p[0] + 0.03, y, z]; }, [0, 1], T, TRIM); // the back edge of the door, seen in the dark
  // behind the mouth the flank comes back out: its skin, and the edge it turns in on
  const V = hi ? [-0.03, 0, 0.02, 0.06, 0.12, 0.25, 0.5, 0.75, 0.88, 0.94, 0.98, 1, 1.03] : [-0.03, 0.1, 0.5, 0.9, 1.03], E = (t) => end(clamp(t, 0, 1));
  m.surf((s, t) => { const z = mix(E(t), 0.815, s), y = Y(z, t), p = at(z, y); return [p[0] + mix(0.0025, 0.0004, s), p[1], z]; }, lin(0, 1, hi ? 7 : 3), V, PAINT);
  m.surf((q, t) => { const z = E(t), y = Y(z, t), p = at(z, y); return [p[0] + 0.0025 - 0.1 * q, p[1], z + 0.012 * q]; }, [0, 1], V, PAINT);
  // the shadow under every blade: a dark line at the front, all of it by the time the door ends
  for (let k = 0; k < K; k++) { const f = (k + 0.62) / (K + 0.24), z0 = from(mix(0.33, 0.6, f)) + 0.03, s = (z) => mix(0.0085, 0.036, ss(-0.5, 0.2, z)); m.surf((z, q) => { const p = inn(z, Y(z, f) - 0.001 - s(z) * q); return [p[0] + (hi ? 0.0055 : 0.009), p[1], z]; }, lin(z0, hi ? DOOR - 0.06 : 0.09, hi ? 12 : 3), [0, 1], RUBBER); }
  // the blades: out of the door skin as a hair, dead straight, and proud of the flank by the time they cross the mouth
  for (let k = 0; k < K; k++) {
    const f = (k + 0.62) / (K + 0.24), z0 = from(mix(0.33, 0.6, f)), z1 = end(f) + 0.004, y = (z) => Y(z, f), w = (z) => mix(0.002, mix(0.0062, 0.0098, ss(-0.4, 0.5, z)), ss(z0, z0 + 0.2, z));
    const O = (z, t) => { const yy = y(z) + w(z) * t; return [at(z, yy)[0] + mix(0.001, 0.007, ss(z0, z0 + 0.5, z)), yy, z]; }, zz = [z0, z0 + 0.07, ...lin(z0 + 0.16, z1, hi ? 15 : 3)];
    m.surf(O, zz, [-1, 1], PAINT);
    m.surf((z, q) => { const a = O(z, 1); return [mix(a[0], inn(z, a[1])[0] - 0.01, q), a[1], z]; }, zz, [0, 1], PAINT);
    m.surf((z, q) => { const a = O(z, -1); return [mix(a[0], inn(z, a[1])[0] - 0.01, q), a[1] - 0.002 * q, z]; }, zz, [0, 1], TRIM);
  }
}

/** the wheel: a wide flat polished rim with a step in it, a star of five flat spokes that narrow outwards, five round-cornered windows, and a big domed cap in the middle */
export function starWheel({ m, rr, h, q, lin, lathe, RIM, RUBBER, METAL, TRIM }) {
  const TAU = Math.PI * 2, L = 0.335, W = RIM + L, fine = q > 0.7, D = h > 0.12 ? 0.02 : 0.012, u = rr / 135, R = 104 * u, X = h - D;
  lathe(fine ? [[h + 0.004, rr], [h + 0.007, rr - 0.004], [h + 0.005, 116 * u], [h - 0.002, 113 * u], [h - 0.004, 107 * u], [X, R], [X - 0.03, R - 0.004]] : [[h + 0.004, rr], [h + 0.005, 116 * u], [X, R], [X - 0.03, R - 0.004]], W);
  const A = Math.PI / 5, C = Math.cos(A), S = Math.sin(A), I = 58; // I = where two spokes meet
  const N = fine ? [0, 0.08, 0.2, 0.45, 0.7, 0.84, 0.92, 0.97, 1] : [0, 0.8, 1];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU, co = Math.cos(a), si = Math.sin(a), half = (t) => mix(I * S, 17, t) + 13 * ss(0.8, 1, t) ** 2, f = (t, v, o = 0) => { const r = mix(I * C, 104, t) * u, w = half(t) * v * u; return [X + 0.003 - (Math.abs(v) > 0.86 ? 0.005 : 0) - o, co * r - si * w, si * r + co * w]; };
    m.surf(f, N, fine ? [-1, -0.85, 0.85, 1] : [-1, 1], W);
    if (fine) for (const v of [-1, 1]) m.surf((t, e) => f(t, v, 0.04 * e), N, [0, 1], RIM);
  }
  m.cyl(X - 0.002, 0, 0, I * u, I * u, 0.01, W, 'x', fine ? 30 : 10);
  lathe([[X + 0.002, 46 * u], [X + 0.012, 45 * u], ...(fine ? [[X + 0.014, 36 * u], [X + 0.02, 27 * u], [X + 0.012, 24 * u], [X + 0.018, 14 * u]] : []), [X + 0.021, 0.001]], METAL + L);
  m.cyl(X - 0.05, 0, 0, R, R, 0.006, RUBBER, 'x', fine ? 24 : 10);
}
