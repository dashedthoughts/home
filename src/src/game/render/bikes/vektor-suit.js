// What the rider of VEKTOR wears: one closed suit, matt black, tight on a trained body. Its armour is part of it, black on black: a shoulder cap, a shell on the forearm, a long panel on the thigh, knee, shin, boot and glove, a flat unit on his back.
// Light is sparse: a few thin strokes, and one band as broad as a hand from the shoulder over the flank to the hip, where the light in the flank of the machine goes on.
// He is drawn standing, on the same joints and with the same measures as everybody else (../afoot.js), and hung on the same 23 bones. So he lies, falls, runs and gets on in the same clothes. A finer body takes his place up close (saddle.js, limbs).
import { REST } from '../afoot.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PELVIS = 0, WAIST = 1, CHEST = 2, NECK = 3, HEAD = 4;

/** the man in his suit, standing: { geo, bones, share }. K = the tools of kit.js */
export function suitOf(K) {
  const { Mesh, SLOT, hi, lin, curve, pipe } = K, m = new Mesh(), n = (a, b) => (hi ? a : b), J = REST, CLOTH = SLOT.CLOTH, DULL = SLOT.TRIM, PLATE = SLOT.CALIPER, SOLE = SLOT.RUBBER, LINE = SLOT.LINE, BACK = PI / 2, FRONT = -PI / 2, parts = [], part = (name, f) => { const a = m.c; f(); parts.push([name, a, m.c]); };
  const tube = (pts, slot, seg, ring, pw = 1) => K.tube(m, pts, slot, seg, ring, pw), along = (a, b, t, x = 0, y = 0, z = 0) => [mix(a[0], b[0], t) + x, mix(a[1], b[1], t) + y, mix(a[2], b[2], t) + z];
  const way = (P) => (q) => { const i = clamp(Math.floor(q), 0, P.length - 2), u = q - i; return [mix(P[i][0], P[i + 1][0], u), mix(P[i][1], P[i + 1][1], u)]; };
  /** armour on a skin f(t, a, e), between two lines of [t, a] places. e = how far it stands off. Its edge is broken and goes down into the cloth, so nothing gapes */
  const armour = (f, A, B, slot, e = 0.005, nt = 3, na = 5) => { const a = way(A), b = way(B), c = A.length - 1, k = 0.07, ts = hi ? [0, k, 2 * k, ...lin(3 * k, c - 3 * k, c * nt), c - 2 * k, c - k, c] : [0, k * 2, ...lin(0.3, c - 0.3, c + 1), c - k * 2, c]; m.surf((t, w) => { const p = a(clamp(t, 0, c)), q = b(clamp(t, 0, c)), d = Math.min(w, 1 - w, t, c - t); return f(mix(p[0], q[0], w), mix(p[1], q[1], w), mix(-0.0025, e, Math.min(1, d / (k * 0.98)))); }, ts, hi ? [0, k, ...lin(2.4 * k, 1 - 2.4 * k, na), 1 - k, 1] : [0, k, 0.5, 1 - k, 1], slot); };
  const plate = (f, t0, t1, a0, a1, slot, e, nt, na) => armour(f, [[t0, a0], [mix(t0, t1, 0.5), a0], [t1, a0]], [[t0, a1], [mix(t0, t1, 0.5), a1], [t1, a1]], slot, e, nt, na);
  /** a line of light on such a skin, through [t, a] places, w = half as wide as this, metres. Five points across, always (vehicles.js, self) */
  const light = (f, P, e, w = 0.0038, seg = 14) => { const k = P.length - 1, at = way(P), len = (v) => Math.hypot(v[0], v[1], v[2]), wide = n(1, 1.35) * w;
    m.surf((q, v) => { const [t, a] = at(q), [t1, a1] = at(Math.min(k, q + 0.04)), [t0, a0] = at(Math.max(0, q - 0.04)), p = f(t, a, e), A = f(t1, a1, e), B = f(t0, a0, e), I = f(t, a, e + 0.01), o = [0, 1, 2].map((c) => I[c] - p[c]), d = [0, 1, 2].map((c) => A[c] - B[c]), s = [o[1] * d[2] - o[2] * d[1], o[2] * d[0] - o[0] * d[2], o[0] * d[1] - o[1] * d[0]], l = len(s) || 1, up = (0.0014 * (1 - v * v)) / (len(o) || 1); return [0, 1, 2].map((c) => p[c] + (s[c] / l) * v * wide + o[c] * up); }, lin(0, k, n(seg, Math.max(k + 1, seg >> 1))), [-1, -0.5, 0, 0.5, 1], LINE); };
  // ---- his trunk: height, middle, half width, how far to the front, how far to the back (the measured man of afoot.js, broader over the ribs and narrower in the waist)
  const ROWS = [[0.835, 0.012, 0.045, 0.04, 0.05], [0.862, 0.01, 0.112, 0.082, 0.1], [0.895, 0.008, 0.152, 0.094, 0.118], [0.932, 0.006, 0.166, 0.098, 0.126], [0.985, 0.004, 0.16, 0.1, 0.112], [1.04, 0.002, 0.145, 0.103, 0.096], [1.1, 0, 0.135, 0.107, 0.088], [1.155, 0, 0.135, 0.11, 0.09], [1.22, 0.002, 0.151, 0.116, 0.101], [1.285, 0.004, 0.175, 0.122, 0.113], [1.335, 0.005, 0.19, 0.122, 0.12], [1.38, 0.007, 0.196, 0.113, 0.12], [1.42, 0.01, 0.197, 0.099, 0.114], [1.452, 0.013, 0.188, 0.084, 0.102], [1.477, 0.014, 0.164, 0.074, 0.093], [1.5, 0.012, 0.126, 0.07, 0.085], [1.525, 0.007, 0.092, 0.069, 0.076], [1.55, 0.002, 0.07, 0.062, 0.067], [1.585, -0.004, 0.063, 0.058, 0.062], [1.64, -0.008, 0.06, 0.055, 0.06]];
  const at = [1, 2, 3, 4].map((k) => curve(ROWS.map((r) => [r[0], r[k]]))), body = (y, a, e = 0) => { const c = Math.cos(a), s = Math.sin(a), cc = Math.sign(c) * Math.abs(c) ** 0.86, d = s < 0 ? at[2](y) : at[3](y); return [cc * (at[1](y) + e), y, at[0](y) + Math.sign(s) * Math.abs(s) ** 0.9 * (d + e)]; };
  part('torso', () => {
    m.surf((y, a) => body(y, a), ROWS.map((r) => r[0]).filter((_, i) => hi || i % 2 === 0 || i === ROWS.length - 1), lin(0, 2 * PI, n(32, 13)), CLOTH);
    // the unit on his back: flat, low, six-sided, its edges broken at an angle. x across, metres
    const flat = (y, x, e) => { const w = at[1](y), c = clamp(Math.abs(x) / w, 0, 0.98) ** (1 / 0.86), p = body(y, Math.acos(c * Math.sign(x || 1)), 0); return [x, y, p[2] + e + 0.03 * (x / 0.12) ** 2 * (e > 0 ? 1 : 0)]; };
    { const Y = [1.468, 1.415, 1.31, 1.2, 1.148], X = [0.058, 0.103, 0.112, 0.082, 0.05], C = 4, a = way(Y.map((y, i) => [y, X[i]])); m.surf((t, w) => { const [y, x] = a(clamp(t, 0, C)), d = Math.min(1, Math.min(w, 1 - w, t * 0.5, (C - t) * 0.5) / 0.12); return flat(y, mix(-x, x, w), d <= 0 ? -0.004 : 0.022 * d); }, hi ? [0, 0.12, 0.24, 0.6, 1, 1.5, 2, 2.5, 3, 3.4, 3.76, 3.88, 4] : [0, 0.24, 1, 2, 3, 3.76, 4], hi ? [0, 0.06, 0.12, 0.3, 0.5, 0.7, 0.88, 0.94, 1] : [0, 0.12, 0.5, 0.88, 1], PLATE);
      if (hi) for (const [y0, y1, x0, x1] of [[1.395, 1.30, 0.05, 0.056], [1.285, 1.19, 0.054, 0.042]]) m.surf((t, w) => { const d = Math.min(t, 1 - t, w, 1 - w), x = mix(x0, x1, t); return flat(mix(y0, y1, t), mix(-x, x, w), d <= 0 ? 0.021 : 0.026); }, [0, 0.06, 0.5, 0.94, 1], [0, 0.05, 0.35, 0.65, 0.95, 1], DULL); } // two lids on it
    for (const s of [-1, 1]) light((t, x, e) => flat(t, x * s, e), s > 0 ? [[1.405, 0.074], [1.385, 0.087], [1.3, 0.09], [1.235, 0.077]] : [[1.235, 0.077], [1.3, 0.09], [1.385, 0.087], [1.405, 0.074]], 0.0235, 0.0038, 12);
    for (const s of [-1, 1]) { const g = (y, a, e) => body(y, s > 0 ? a : PI - a, e), o = (P) => P, on = (A, B, slot, e, nt, na) => (s > 0 ? armour(g, A, B, slot, e, nt, na) : armour(g, B, A, slot, e, nt, na));
      on([[1.44, -1.5], [1.33, -1.5], [1.245, -1.5]], [[1.44, -0.98], [1.33, -0.72], [1.245, -0.92]], PLATE, 0.0045, 3, 5); // the breast
      on([[1.225, -1.5], [1.16, -1.5], [1.095, -1.5]], [[1.225, -1.02], [1.16, -1.08], [1.095, -1.12]], PLATE, 0.003, 2, 4); // the belly, soft where he lies on it
      // the light on his front: from the collar down beside the breastbone, out at the ribs, back to the waist; a short one below it
      const l = o([[1.478, -1.24], [1.41, -1.14], [1.325, -0.9], [1.262, -0.56]]); light(g, l, 0.0062, 0.004, 24); light(g, [[1.135, -1.16], [1.108, -0.8], [1.05, -0.66]], 0.0052, 0.0034, 9);
      // the band, broad as a hand, in four pieces on a dark bed: over the shoulder, down the shoulder blade, and forward under the ribs to where the light in the flank of the machine begins
      const B = way([[1.474, 1.14], [1.41, 0.95], [1.31, 0.62], [1.215, 0.18], [1.17, -0.3], [1.2, -0.98]]), band = (q, v, w, e) => { const h = 0.02, [y, a] = B(q), [y1, a1] = B(Math.min(5, q + h)), [y0, a0] = B(Math.max(0, q - h)), r = 0.145, dy = y1 - y0, da = (a1 - a0) * r, k = Math.hypot(dy, da) || 1; return g(y + (da / k) * v * w * s, a - ((dy / k) * v * w * s) / r, e); };
      m.surf((q, v) => band(q, v, 0.044, Math.abs(v) > 0.99 ? -0.002 : 0.004), lin(0, 5, n(26, 11)), [-1, -0.9, -0.45, 0, 0.45, 0.9, 1], DULL); for (const [a, b] of [[0.06, 1.42], [1.47, 2.5], [2.55, 3.55], [3.6, 4.95]]) m.surf((q, v) => band(q, v, 0.034, 0.0062), lin(a, b, n(8, 4)), [-1, -0.5, 0, 0.5, 1], LINE); }
    if (hi) for (const y of [1.066, 1.078, 1.09]) m.surf((t, a) => body(y + t * 0.0045, a, t ? 0.0004 - 0.0004 * Math.abs(t) + (Math.abs(t) < 0.5 ? 0.0022 : 0) : 0.0022), [-1, 0, 1], lin(0.5, PI - 0.5, 15), DULL); // folds in the small of his back
    tube([[0, 1.488, 0.008, 0.142, 0.083], [0, 1.512, 0.004, 0.102, 0.074], [0, 1.54, 0.001, 0.079, 0.0695], [0, 1.543, 0.001, 0.07, 0.061]], DULL, n(7, 3), n(24, 12)); // the collar
  });
  part('head', () => helm(m, { y: J.head[1] + 0.002, z: J.head[2], pitch: -0.12 }, K));
  /** the skin of a limb for armour and lights: t along its points, a round it (0 outside, a quarter turn = the front) */
  const skin = (pts) => { const f = pipe(pts); return (t, a, e = 0) => { const p = f(t, a), q = f(t, a + PI), d = [0, 1, 2].map((c) => (p[c] - q[c]) / 2), l = Math.hypot(...d) || 1; return p.map((v, c) => v + (d[c] / l) * e); }; };
  /** folds in the bend of a joint: a few fine ribs across it, on the inside */
  const folds = (f, ts, a, w) => { if (hi) for (const t of ts) m.surf((k, q) => f(t + k * 0.075, a + q * w, k ? -0.001 : 0.0026 * (1 - q * q)), [-1, 0, 1], lin(-1, 1, 7), CLOTH); };
  part('leg', () => m.mirrorX(() => {
    const L = [[0.08, 0.978, 0.022, 0.036, 0.042], [0.078, 0.955, 0.026, 0.068, 0.077], [0.088, 0.9, 0.022, 0.085, 0.0965], [0.094, 0.845, 0.004, 0.088, 0.101], [0.098, 0.79, -0.006, 0.085, 0.094], [0.097, 0.7, -0.009, 0.077, 0.086], [0.093, 0.615, -0.006, 0.066, 0.072], [0.096, 0.56, -0.004, 0.059, 0.065], [...J.knee, 0.056, 0.063], [0.102, 0.457, 0.002, 0.052, 0.057], [0.1065, 0.405, 0.014, 0.056, 0.063], [0.1015, 0.36, 0.016, 0.0565, 0.063], [0.101, 0.3, 0.014, 0.05, 0.054], [0.104, 0.22, 0.012, 0.041, 0.046], [0.106, 0.13, 0.012, 0.035, 0.041]], f = skin(L), F = FRONT_OF(f);
    const q = (t, a, e) => f(t, F * a, e), on = (A, B, slot, e, nt, na) => (F < 0 ? armour(q, B, A, slot, e, nt, na) : armour(q, A, B, slot, e, nt, na)); // a = a quarter turn is always the front
    tube(L, CLOTH, n(28, 13), n(18, 9));
    on([[2.5, -0.35], [3.6, -0.5], [5, -0.5], [6.45, -0.2]], [[2.75, 0.75], [3.6, 1.0], [5, 1.05], [6.45, 0.95]], PLATE, 0.0055, 3, 5); // the long panel on the thigh
    on([[6.75, 0.75], [7.6, 0.55], [8.7, 0.95]], [[6.75, 1.9], [7.6, 1.95], [8.7, 1.85]], PLATE, 0.0065, 4, 6); // the knee
    on([[9.15, 0.75], [9.9, 0.3], [11, 0.25], [12.3, 0.35]], [[9.15, 1.9], [9.9, 1.95], [11, 2.0], [12.3, 2.0]], PLATE, 0.006, 3, 6); // the shin
    folds(q, [7.55, 7.8, 8.05, 8.3], -PI / 2, 0.75);
    light(q, [[3.1, 0.62], [4.3, 0.14], [5.7, 0.14], [6.5, 0.5]], 0.0075, 0.0042, 16); light(q, [[9.55, 0.62], [10.1, 0.38], [12.1, 0.42]], 0.0078, 0.0038, 10);
    const B = [[0.103, 0.318, 0.014, 0.05, 0.054], [0.1035, 0.312, 0.013, 0.0555, 0.0605], [0.1035, 0.288, 0.013, 0.055, 0.0605], [0.1045, 0.276, 0.012, 0.049, 0.054], [0.106, 0.17, 0.012, 0.045, 0.053], [0.106, 0.12, 0.012, 0.043, 0.053], [0.106, 0.07, 0.012, 0.045, 0.058]], b = skin(B); tube(B, DULL, n(14, 7), n(20, 11)); plate(b, 3.3, 5.3, -0.8, 0.8, PLATE, 0.0045, 3, 5); // the boot, with a cuff
  }));
  part('foot', () => m.mirrorX(() => {
    tube([[0.106, 0.052, 0.0865, 0.002, 0.003], [0.106, 0.052, 0.086, 0.014, 0.018], [0.106, 0.055, 0.079, 0.035, 0.04], [0.106, 0.064, 0.045, 0.044, 0.055], [0.107, 0.068, 0.0, 0.046, 0.058], [0.112, 0.058, -0.06, 0.047, 0.047], [0.118, 0.045, -0.125, 0.05, 0.035], [0.12, 0.038, -0.185, 0.043, 0.028], [0.12, 0.034, -0.214, 0.024, 0.02], [0.12, 0.033, -0.223, 0.006, 0.007]], DULL, n(18, 10), n(14, 8), 0.8);
    tube([[0.106, 0.0135, 0.0935, 0.004, 0.003], [0.106, 0.0135, 0.092, 0.022, 0.011], [0.106, 0.0135, 0.077, 0.042, 0.013], [0.107, 0.014, 0.0, 0.043, 0.0135], [0.116, 0.0135, -0.1, 0.053, 0.013], [0.12, 0.014, -0.18, 0.048, 0.013], [0.12, 0.017, -0.226, 0.02, 0.0105], [0.12, 0.018, -0.2285, 0.004, 0.003]], SOLE, n(12, 7), 8, 0.55);
    tube([[0.118, 0.055, -0.108, 0.048, 0.031], [0.119, 0.05, -0.15, 0.047, 0.028], [0.12, 0.044, -0.192, 0.038, 0.0235]], PLATE, n(7, 4), n(12, 7), 0.75);
  }));
  part('arm', () => m.mirrorX(() => {
    const S = J.shoulder, E = J.elbow, W = J.wrist, A = [[...S, 0.06, 0.066], [...along(S, E, 0.22), 0.0605, 0.068], [...along(S, E, 0.45, 0, 0, -0.003), 0.05, 0.059], [...along(S, E, 0.62, 0, 0, -0.003), 0.047, 0.055], [...along(S, E, 0.86), 0.041, 0.046], [...E, 0.041, 0.045], [...along(E, W, 0.13, 0.003), 0.047, 0.046], [...along(E, W, 0.25, 0.004), 0.05, 0.046], [...along(E, W, 0.5), 0.043, 0.041], [...along(E, W, 0.76), 0.033, 0.034], [...W, 0.029, 0.028]], f = skin(A), F = f(2, PI / 2)[2] < f(2, -PI / 2)[2] ? 1 : -1, q = (t, a, e) => f(t, F * a, e), on = (P, Q, slot, e, nt, na) => (F < 0 ? armour(q, Q, P, slot, e, nt, na) : armour(q, P, Q, slot, e, nt, na));
    { const C = [0.168, 1.402, 0.014], R = [0.076, 0.071, 0.078], X = [0.84, 0.54, 0], U = [0.54, -0.84, 0], dome = (o, w0) => (t, a) => { const w = w0 * (1 - t), c = Math.cos(w), s = Math.sin(w), k = 1 + (o * (t < 0.001 ? -0.6 : t < 0.07 ? 0.6 : 1)) / 0.075; return [0, 1, 2].map((i) => C[i] + R[i] * k * (X[i] * c + s * (U[i] * Math.cos(a) + (i === 2 ? Math.sin(a) : 0)))); };
      m.surf(dome(0, 1.85), lin(0, 1, n(10, 6)), lin(0, 2 * PI, n(22, 11)), CLOTH); m.surf(dome(0.005, 1.02), hi ? [0, 0.07, ...lin(0.16, 0.97, 6), 1] : [0, 0.07, 0.5, 1], lin(0, 2 * PI, n(24, 11)), PLATE); // the round of the shoulder, and the low cap on it
      const D = dome(0.0065, 1.02); light((t, a, e) => { const p = D(t, a), k = 1 + (e - 0.0065) / 0.075; return p.map((v, i) => C[i] + (v - C[i]) * k); }, [[0.72, -PI / 2 - 0.5], [0.2, -PI / 2 + 0.02], [0.12, -PI / 2 + 0.5]], 0.0078, 0.0038, 9); }
    tube(A, CLOTH, n(26, 12), n(16, 9)); folds(q, [4.6, 4.8, 5.0, 5.2, 5.4], PI / 2, 0.7);
    on([[1.75, -0.7], [2.6, -0.75], [3.7, -0.4]], [[1.75, 0.8], [2.6, 0.75], [3.7, 0.5]], PLATE, 0.0045, 3, 5); // the outside of the upper arm
    on([[4.7, -2.3], [5.2, -2.6], [5.85, -2.2]], [[4.7, -0.75], [5.2, -0.5], [5.85, -0.85]], PLATE, 0.007, 4, 5); // the elbow
    on([[6.0, -1.7], [7.2, -1.9], [8.4, -1.7], [9.3, -1.3]], [[6.0, 0.5], [7.2, 0.95], [8.4, 1.0], [9.3, 0.9]], PLATE, 0.006, 3, 7); // the shell of the forearm
    light(q, [[6.25, -0.15], [7.5, 0.25], [8.9, 0.25]], 0.0078, 0.0038, 11);
    tube([[...along(E, W, 0.76), 0.036, 0.036], [...along(E, W, 0.79), 0.0405, 0.0395], [...along(E, W, 0.9), 0.0385, 0.0375], [...W, 0.033, 0.033]], DULL, 6, n(14, 9)); tube([[W[0], 0.9, -0.01, 0.03, 0.034], [0.317, 0.86, -0.013, 0.03, 0.042], [0.322, 0.815, -0.016, 0.033, 0.046], [0.319, 0.777, -0.018, 0.031, 0.044], [0.31, 0.763, -0.018, 0.018, 0.034], [0.302, 0.76, -0.018, 0.006, 0.012]], DULL, n(12, 8), n(12, 8), 0.8); tube([[0.3, 0.855, -0.045, 0.014, 0.015], [0.289, 0.815, -0.056, 0.015, 0.015], [0.287, 0.785, -0.046, 0.012, 0.012], [0.288, 0.775, -0.04, 0.004, 0.004]], DULL, 6, 7);
    if (hi) { const G = [[0.335, 0.878, -0.012, 0.01, 0.026], [0.347, 0.845, -0.014, 0.01, 0.034], [0.35, 0.812, -0.016, 0.009, 0.036]]; tube(G, PLATE, 6, 10, 0.7); light(skin(G), [[0.1, 0], [1.7, 0]], 0.0022, 0.0034, 6); for (let i = 0; i < 4; i++) m.ball(0.343, 0.793, -0.05 + i * 0.022, 0.012, 0.014, 0.0105, PLATE, 7, 5); }
  }));
  // ---- which two bones a point hangs on, as on every rider (buildMan of afoot.js)
  const geo = m.build(), A = geo.attributes.position.array, N = A.length / 3, bones = new Uint8Array(N * 2), share = new Float32Array(N), chain = (i, v, a, mid, b, r) => { const t = clamp(v / r, -1, 1); if (t < 0) { bones[i * 2] = a; bones[i * 2 + 1] = mid; share[i] = 1 + t; } else { bones[i * 2] = mid; bones[i * 2 + 1] = b; share[i] = t; } };
  for (const [name, from, end] of parts) for (let i = from; i < end; i++) { const x = A[i * 3], y = A[i * 3 + 1], b = x < 0 ? 5 : 14;
    if (name === 'torso') { if (y > 1.465) chain(i, y - 1.53, CHEST, NECK, HEAD, 0.065); else chain(i, y - 1.09, PELVIS, WAIST, CHEST, 0.13); } else if (name === 'head') bones[i * 2] = bones[i * 2 + 1] = HEAD;
    else if (name === 'leg') { if (y > 0.3) chain(i, J.knee[1] - y, b, b + 1, b + 2, 0.075); else chain(i, 0.115 - y, b + 2, b + 3, b + 4, 0.045); } else if (name === 'foot') { bones[i * 2] = b + 4; bones[i * 2 + 1] = b + 5; share[i] = ss(-0.09, -0.14, A[i * 3 + 2]); } else chain(i, J.elbow[1] - y, b + 6, b + 7, b + 8, 0.06); }
  return { geo, bones, share };
}
/** which way round a limb its front lies: +1 or -1 (the skin of a tube may run either way round) */
const FRONT_OF = (f) => (f(4, PI / 2)[2] < f(4, -PI / 2)[2] ? 1 : -1);

/** his helmet, tall and smooth: seen from the side one curve falls from the crown to a blunt chin well below the mouth. The face is one piece of black glass, a black frame lies over the crown, cut off sharp behind.
 *  OUT = its outline from the side, [to the front, up] in metres from the middle of his head */
const OUT = [[0.056, -0.147], [0.085, -0.127], [0.117, -0.078], [0.131, -0.027], [0.132, 0.022], [0.113, 0.062], [0.077, 0.093], [0.03, 0.117], [-0.02, 0.132], [-0.074, 0.137], [-0.124, 0.131], [-0.172, 0.113], [-0.186, 0.104], [-0.191, 0.092], [-0.184, 0.066], [-0.155, 0.02], [-0.122, -0.03], [-0.075, -0.075], [-0.02, -0.105], [0.022, -0.1305]], MID = [-0.02, 0], HALF = 0.125, BLUNT = 2.5;
export function helm(r, { y: Y, z: Z, pitch = 0 }, { hi, lin, curve, TRIM, RUBBER, LENS, LINE, CALIPER, METAL }) {
  const co = Math.cos(pitch), si = Math.sin(pitch), n = (a, b) => (hi ? a : b), TAU = 2 * PI, turn = (t) => ((t % TAU) + TAU) % TAU, ang = (f, u) => turn(Math.atan2(u - MID[1], f - MID[0]));
  const rim = OUT.map(([f, u]) => [ang(f, u), Math.hypot(f - MID[0], u - MID[1])]).sort((a, b) => a[0] - b[0]), far = curve([...rim.slice(-4).map(([a, d]) => [a - TAU, d]), ...rim, ...rim.slice(0, 4).map(([a, d]) => [a + TAU, d])]), R = (t) => far(turn(t));
  const wide = (f, u) => HALF * (1 - 0.38 * ss(0.03, -0.16, u) - 0.05 * ss(0.05, 0.14, u)) * (1 - 0.1 * ss(0.03, 0.14, f)) * (1 - 0.12 * ss(-0.08, -0.19, f)), G = (x, f, u) => (x / wide(f, u)) ** 2 + (Math.hypot(f - MID[0], u - MID[1]) / R(Math.atan2(u - MID[1], f - MID[0]))) ** BLUNT;
  /** [aside, forward, up] on the shell => where that is, o metres off it */
  const put = ([x, f, u], o = 0) => { if (o) { const e = 5e-4, g = G(x, f, u), d = [G(x + e, f, u) - g, G(x, f + e, u) - g, G(x, f, u + e) - g], l = Math.hypot(...d) || 1; x += (d[0] / l) * o; f += (d[1] / l) * o; u += (d[2] / l) * o; } return [x, Y + u * co + f * si, Z - f * co + u * si]; };
  /** three ways to name a place on it: all round (t, w) · from the side (forward, up) · over the crown (angle of the outline, metres aside) */
  const all = (t, w) => { const k = Math.abs(Math.sin(w)) ** (2 / BLUNT) * R(t), f = MID[0] + k * Math.cos(t), u = MID[1] + k * Math.sin(t); return [Math.cos(w) * wide(f, u), f, u]; };
  const side = (f, u) => { const k = Math.hypot(f - MID[0], u - MID[1]) / R(Math.atan2(u - MID[1], f - MID[0])); return [Math.sqrt(Math.max(0, 1 - Math.min(1, k) ** BLUNT)) * wide(f, u), f, u]; };
  const over = (t, x) => { let k = 1, f, u; for (let i = 0; i < 3; i++) { f = MID[0] + k * R(t) * Math.cos(t); u = MID[1] + k * R(t) * Math.sin(t); k = Math.max(0, 1 - (x / wide(f, u)) ** 2) ** (1 / BLUNT); } return [x, MID[0] + k * R(t) * Math.cos(t), MID[1] + k * R(t) * Math.sin(t)]; };
  /** a surface with its face outwards */
  const lay = (f, as, bs, slot) => { const a = as[as.length >> 1], b = bs[bs.length >> 1], e = 1e-3, p = f(a, b), q = f(a + e, b), s = f(a, b + e), d = [0, 1, 2].map((k) => q[k] - p[k]), c = [0, 1, 2].map((k) => s[k] - p[k]), N = [d[1] * c[2] - d[2] * c[1], d[2] * c[0] - d[0] * c[2], d[0] * c[1] - d[1] * c[0]]; r.surf(f, as, N[0] * p[0] + N[1] * (p[1] - Y) + N[2] * (p[2] - Z) < 0 ? [...bs].reverse() : bs, slot); };
  const way = (P) => (t) => { const i = clamp(Math.floor(t), 0, P.length - 2), k = t - i; return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; };
  /** a piece of the frame between two lines of places, e thick, its edges broken */
  const piece = (map, A, B, slot, e = 0.006, nt = 3, nw = 3) => { const a = way(A), b = way(B), c = A.length - 1, E = 0.1; lay((t, w) => { const p = a(clamp(t, 0, c)), q = b(clamp(t, 0, c)), d = Math.min(w, 1 - w, t * 2, (c - t) * 2), v = [mix(p[0], q[0], w), mix(p[1], q[1], w)]; return put(map(...v), d <= 0.001 ? -0.003 : d < E * 1.01 ? e * 0.7 : e); }, [0, 0.06, ...lin(0.12, c - 0.12, c * n(nt, 1) + 1), c - 0.06, c], hi ? [0, E, ...lin(0.24, 0.76, nw), 1 - E, 1] : [0, E, 1 - E, 1], slot); };
  /** a strip along one line of places, w metres to each side: five points across, as all light is (vehicles.js, self) */
  const strip = (map, P, w, slot, o = 0.002, seg = 3) => { const at = way(P), c = P.length - 1, W = w * n(1, 1.3); lay((t, v) => { const e = 0.03, p = put(map(...at(t)), o), a = put(map(...at(Math.max(0, t - e))), o), b = put(map(...at(Math.min(c, t + e))), o), q = put(map(...at(t)), o + 0.01), N = [0, 1, 2].map((k) => q[k] - p[k]), d = [0, 1, 2].map((k) => b[k] - a[k]), s = [N[1] * d[2] - N[2] * d[1], N[2] * d[0] - N[0] * d[2], N[0] * d[1] - N[1] * d[0]], l = Math.hypot(...s) || 1, h = 0.12 * (1 - v * v); return [0, 1, 2].map((k) => p[k] + (s[k] / l) * v * W + N[k] * h); }, lin(0, c, c * n(seg, 1) + 1), [-1, -0.5, 0, 0.5, 1], slot); };
  // ---- the shell: glass from the brow to the chin and round to the temples; behind the cheek and under the cut it is dull black
  const ts = []; rim.forEach(([a], i) => { const b = i + 1 < rim.length ? rim[i + 1][0] : rim[0][0] + TAU; for (let k = 0; k < n(3, 1); k++) ts.push(a + ((b - a) * k) / n(3, 1)); }); ts.push(ts[0] + TAU);
  lay((t, w) => put(all(t, w)), ts, lin(0.012, PI - 0.012, n(25, 11)), LENS);
  // the frame over the crown: a cap behind with a sharp edge, two ribs from it to the brow, a rail along each side, and bars between them. What lies open between them is the deep glass
  const T = (f, u) => ang(f, u), brow = T(0.05, 0.11), a1 = T(-0.02, 0.132), a2 = T(-0.075, 0.137), a3 = T(-0.118, 0.13), cut = T(-0.189, 0.1);
  piece(over, [[a3, -0.112], [T(-0.15, 0.121), -0.108], [cut, -0.098]], [[a3, 0.112], [T(-0.15, 0.121), 0.108], [cut, 0.098]], TRIM, 0.007, 4, n(17, 7));
  piece(over, [[a2 - 0.09, -0.046], [a2 + 0.09, -0.046]], [[a2 - 0.09, 0.046], [a2 + 0.09, 0.046]], TRIM, 0.0062, 2, 7);
  { const g = lin(T(-0.186, 0.072), T(0.012, -0.129) + (T(0.012, -0.129) < T(-0.186, 0.072) ? TAU : 0), 7), w = [0.094, 0.094, 0.092, 0.088, 0.08, 0.07, 0.06]; piece(over, g.map((a, i) => [a, -w[i]]), g.map((a, i) => [a, w[i]]), RUBBER, 0.0025, 2, n(9, 5)); } // the nape: a short guard under the cut, dull
  r.mirrorX(() => {
    piece(over, [[brow, 0.06], [a1, 0.05], [a2, 0.044], [a3 + 0.05, 0.036]], [[brow + 0.05, 0.036], [a1, 0.029], [a2, 0.024], [a3 + 0.05, 0.018]], TRIM, 0.0072, 5, 3); // the rib
    piece(side, [[0.056, 0.086], [0.03, 0.073], [-0.02, 0.078], [-0.075, 0.082], [-0.125, 0.085]], [[0.044, 0.07], [0.018, 0.055], [-0.025, 0.062], [-0.08, 0.064], [-0.125, 0.052]], TRIM, 0.0068, 5, 3); // the rail over the temple
    for (const [f, w] of [[-0.03, 0.011], [-0.093, 0.014]]) piece(side, [[f + w, 0.07], [f + w * 0.6, 0.12]], [[f - w, 0.07], [f - w * 1.4, 0.12]], TRIM, 0.0064, 5, 2); // the bars
    piece(side, [[-0.114, 0.112], [-0.15, 0.104], [-0.183, 0.09]], [[-0.112, 0.03], [-0.138, 0.012], [-0.166, 0.044]], TRIM, 0.0068, 4, 4); // behind the ear
    { const p = put(side(-0.137, 0.058), 0.007), d = put(side(-0.137, 0.058), 0.012); r.ball(p[0], p[1], p[2], 0.006, 0.012, 0.012, CALIPER + 0.5, n(12, 7), n(6, 4)); r.ball(d[0], d[1], d[2], 0.003, 0.0055, 0.0055, RUBBER, 7, 4); }
    // the cheek: a strong edge from the temple down and forward to the jaw, dull behind it
    const C = [[-0.125, 0.024], [-0.112, -0.012], [-0.078, -0.052], [-0.03, -0.062], [0.003, -0.086]];
    piece(side, C.map(([f, u]) => [f + 0.0045, u + 0.006]), C.map(([f, u]) => [f - 0.005, u - 0.0065]), TRIM, 0.0062, 3, 2); strip(side, C, 0.0019, METAL + 0.1, 0.0064, 3);
    // pale edges in the openings, as on worked metal
    strip(side, [[-0.092, 0.041], [-0.052, 0.036], [-0.021, -0.01]], 0.0052, METAL + 0.1, 0.0022, 4); strip(over, [[brow + 0.02, 0.03], [a1 - 0.14, 0.0235], [a1 - 0.04, 0.011], [a1 - 0.04, 0]], 0.0068, METAL + 0.1, 0.0014, 3);
    // the light: one arrow at the temple that points forward, short strokes by it, and a thin one low along the jaw to the chin
    strip(side, [[0.014, 0.066], [0.03, 0.03], [-0.014, 0.004]], 0.0048, LINE, 0.0022, 4); strip(side, [[0.043, 0.026], [0.058, 0.019]], 0.0022, LINE, 0.002, 2); strip(side, [[0.018, -0.016], [0.005, -0.037]], 0.003, METAL + 0.1, 0.002, 2); strip(side, [[0.05, -0.1], [0.036, -0.087]], 0.0022, LINE, 0.002, 2);
    strip(side, [[0.005, -0.0875], [0.021, -0.105], [0.03, -0.122], [0.043, -0.139]], 0.003, LINE, 0.0045, 4);
  });
}
