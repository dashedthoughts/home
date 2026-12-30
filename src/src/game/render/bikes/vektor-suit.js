// What the rider of VEKTOR wears: a dark undersuit, plates of dull steel over it with a gap at every joint, a flat shell on his back, and a few lines of light that run with the body.
// He is drawn standing, on the same joints and with the same measures as everybody else (../afoot.js), and hung on the same 23 bones. So he lies, falls, runs and gets on in the same clothes. A finer body takes his place up close (saddle.js, limbs).
import { REST } from '../afoot.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PELVIS = 0, WAIST = 1, CHEST = 2, NECK = 3, HEAD = 4;

/** the man in his suit, standing: { geo, bones, share }. K = the tools of kit.js */
export function suitOf(K) {
  const { Mesh, SLOT, hi, lin, curve, pipe } = K, m = new Mesh(), n = (a, b) => (hi ? a : b), J = REST, CLOTH = SLOT.CLOTH, RIB = SLOT.TRIM, PLATE = SLOT.CALIPER, DEEP = SLOT.CALIPER + 0.2, SOFT = SLOT.RUBBER, LINE = SLOT.LINE, BACK = PI / 2, FRONT = -PI / 2, parts = [], part = (name, f) => { const a = m.c; f(); parts.push([name, a, m.c]); };
  const tube = (pts, slot, seg, ring, pw = 1) => K.tube(m, pts, slot, seg, ring, pw), along = (a, b, t, x = 0, y = 0, z = 0) => [mix(a[0], b[0], t) + x, mix(a[1], b[1], t) + y, mix(a[2], b[2], t) + z];
  /** a plate on a skin f(t, a, e): e = how far it stands off. Its edge is rolled under, so there is a shadow round it */
  const plate = (f, t0, t1, a0, a1, slot, e = 0.006, nt = 6, na = 6) => { const E = [0, 0.03], rim = (c) => [...E, ...lin(0.03, 0.97, c).slice(1, -1), ...E.map((v) => 1 - v).reverse()], I = hi ? rim(nt) : [0, 0.03, ...lin(0.03, 0.97, Math.max(3, nt >> 1)).slice(1), 1], O = hi ? rim(na) : [0, 0.03, ...lin(0.03, 0.97, Math.max(3, na >> 1)).slice(1), 1]; m.surf((u, w) => { const d = Math.min(u, 1 - u, w, 1 - w); return f(mix(t0, t1, u), mix(a0, a1, w), d <= 0 ? -0.004 : d < 0.04 ? e * 0.75 : e); }, I, O, slot); };
  /** a line of light on such a skin, through [t, a] points, w = half as wide as this, metres. Five points across, always (vehicles.js, self) */
  const light = (f, P, e, w = 0.0045, seg = 14) => { const k = P.length - 1, at = (q) => { const i = clamp(Math.floor(q), 0, k - 1), u = q - i; return [mix(P[i][0], P[i + 1][0], u), mix(P[i][1], P[i + 1][1], u)]; }, len = (v) => Math.hypot(v[0], v[1], v[2]), wide = n(1, 1.35) * w;
    m.surf((q, v) => { const [t, a] = at(q), [t1, a1] = at(Math.min(k, q + 0.04)), [t0, a0] = at(Math.max(0, q - 0.04)), p = f(t, a, e), A = f(t1, a1, e), B = f(t0, a0, e), I = f(t, a, e + 0.01), o = [0, 1, 2].map((c) => I[c] - p[c]), d = [0, 1, 2].map((c) => A[c] - B[c]), s = [o[1] * d[2] - o[2] * d[1], o[2] * d[0] - o[0] * d[2], o[0] * d[1] - o[1] * d[0]], l = len(s) || 1, up = (0.0018 * (1 - v * v)) / (len(o) || 1); return [0, 1, 2].map((c) => p[c] + (s[c] / l) * v * wide + o[c] * up); }, lin(0, k, n(seg, Math.max(k + 1, seg >> 1))), [-1, -0.5, 0, 0.5, 1], LINE); };
  // ---- his trunk: height, middle, half width, how far to the front, how far to the back (the measured man of afoot.js)
  const ROWS = [[0.835, 0.012, 0.045, 0.04, 0.05], [0.862, 0.01, 0.112, 0.082, 0.1], [0.895, 0.008, 0.152, 0.094, 0.118], [0.932, 0.006, 0.167, 0.098, 0.126], [0.985, 0.004, 0.162, 0.1, 0.112], [1.04, 0.002, 0.15, 0.103, 0.096], [1.1, 0, 0.142, 0.107, 0.088], [1.155, 0, 0.139, 0.11, 0.09], [1.22, 0.002, 0.149, 0.116, 0.1], [1.285, 0.004, 0.169, 0.122, 0.111], [1.335, 0.005, 0.181, 0.122, 0.117], [1.38, 0.007, 0.187, 0.113, 0.117], [1.42, 0.01, 0.19, 0.099, 0.112], [1.452, 0.013, 0.184, 0.084, 0.1], [1.477, 0.014, 0.162, 0.074, 0.09], [1.5, 0.012, 0.128, 0.07, 0.083], [1.525, 0.007, 0.098, 0.069, 0.076], [1.55, 0.001, 0.08, 0.069, 0.071], [1.585, -0.008, 0.07, 0.067, 0.067]];
  const at = [1, 2, 3, 4].map((k) => curve(ROWS.map((r) => [r[0], r[k]]))), body = (y, a, e = 0) => { const c = Math.cos(a), s = Math.sin(a), cc = Math.sign(c) * Math.abs(c) ** 0.86, d = s < 0 ? at[2](y) : at[3](y); return [cc * (at[1](y) + e), y, at[0](y) + Math.sign(s) * Math.abs(s) ** 0.9 * (d + e)]; };
  part('torso', () => {
    m.surf((y, a) => body(y, a), ROWS.map((r) => r[0]).filter((_, i) => hi || i % 2 === 0 || i === ROWS.length - 1), lin(0, 2 * PI, n(28, 13)), CLOTH);
    // the shell on his back: three pieces, each a little under the one before it, flat as a slate. Side = how far round it goes
    const slate = (y0, y1, e0, e1, wide) => (y, a, e) => { const k = clamp((y - y0) / (y1 - y0), 0, 1), c = Math.abs(a - BACK) / wide; return body(y, a, e < 0 ? e : e * 0.4 + mix(e0, e1, k) * (1 - c ** 4)); }, shell = (y0, y1, e0, e1, wide, slot, nt) => plate(slate(y0, y1, e0, e1, wide), y0, y1, BACK - wide, BACK + wide, slot, 0.006, nt, 10);
    shell(1.262, 1.468, 0.026, 0.016, 0.86, SLOT.PAINT, 7); shell(1.128, 1.255, 0.014, 0.024, 0.74, SLOT.PAINT, 5); shell(0.955, 1.12, 0.007, 0.013, 0.8, SLOT.PAINT, 5);
    for (const s of [-1, 1]) light(slate(1.262, 1.468, 0.026, 0.016, 0.86), [[1.452, BACK + s * 0.42], [1.385, BACK + s * 0.42], [1.35, BACK + s * 0.22], [1.285, BACK + s * 0.22]], 0.011, 0.0042, 12);
    for (const s of [-1, 1]) { const g = (y, a, e) => body(y, s > 0 ? a : PI - a, e), side = (y0, y1, a0, a1, slot, e, nt) => plate(g, y0, y1, s > 0 ? a0 : a1, s > 0 ? a1 : a0, slot, e, nt, 6);
      side(1.225, 1.36, -0.42, 0.5, PLATE, 0.006, 6); side(1.12, 1.212, -0.5, 0.62, DEEP, 0.005, 5); side(0.945, 1.05, -0.15, 0.62, PLATE, 0.006, 5); // ribs, waist, hip
      side(1.235, 1.425, -1.5, -0.62, PLATE, 0.006, 7); side(1.11, 1.215, -1.5, -0.7, DEEP, 0.004, 5); // the chest and the belly, soft where he lies on it
      // the light: from the collar over the shoulder blade, one step outwards at the ribs, down the flank to the hip
      const l = [[1.472, 1.02], [1.41, 0.66], [1.262, 0.62], [1.232, 0.28], [1.09, 0.24], [1.05, 0.44], [0.925, 0.4]]; light(g, l, 0.0085, 0.0052, 24); light(g, [[1.41, -1.12], [1.3, -0.62], [1.235, -0.56]], 0.0085, 0.004, 10); }
    plate((y, a, e) => body(y, a, e), 1.055, 1.1, 0, 2 * PI, RIB, 0.004, 3, n(24, 14)); tube([[0, 1.49, 0.006, 0.142, 0.084], [0, 1.515, 0.002, 0.1, 0.08], [0, 1.545, -0.004, 0.084, 0.078]], RIB, n(6, 3), n(22, 12));
  });
  part('head', () => helm(m, { y: J.head[1], z: J.head[2], pitch: 0 }, K));
  /** the skin of a limb for plates and lights: t along its points, a round it (0 outside, a quarter turn = the front) */
  const skin = (pts) => { const f = pipe(pts); return (t, a, e = 0) => { const p = f(t, a), q = f(t, a + PI), d = [0, 1, 2].map((c) => (p[c] - q[c]) / 2), l = Math.hypot(...d) || 1; return p.map((v, c) => v + (d[c] / l) * e); }; };
  part('leg', () => m.mirrorX(() => {
    const L = [[0.078, 0.995, 0.012, 0.05, 0.06], [0.086, 0.955, 0.03, 0.08, 0.094], [0.089, 0.9, 0.024, 0.087, 0.1], [0.094, 0.845, 0.004, 0.086, 0.099], [0.098, 0.79, -0.006, 0.083, 0.091], [0.097, 0.7, -0.009, 0.075, 0.083], [0.093, 0.615, -0.006, 0.067, 0.072], [0.096, 0.56, -0.004, 0.06, 0.066], [...J.knee, 0.057, 0.064], [0.102, 0.457, 0.002, 0.052, 0.057], [0.105, 0.405, 0.014, 0.057, 0.061], [0.1, 0.36, 0.016, 0.057, 0.061], [0.101, 0.3, 0.014, 0.049, 0.053], [0.104, 0.22, 0.012, 0.041, 0.046], [0.106, 0.13, 0.012, 0.035, 0.041]], f = skin(L), F = FRONT_OF(f);
    tube(L, CLOTH, n(26, 13), n(17, 9));
    plate(f, 2.6, 6.7, -0.95, 0.85, PLATE, 0.006, 9, 8); plate(f, 3.3, 6.5, F * 1.0, F * 2.05, DEEP, 0.005, 7, 6); // the thigh: a plate outside, one in front
    m.ball(J.knee[0] + 0.004, J.knee[1] + 0.002, J.knee[2] - 0.04, 0.043, 0.056, 0.031, PLATE, n(14, 8), n(9, 6)); // the cap of the knee
    plate(f, 9.4, 12.2, -1.0, 1.0, PLATE, 0.006, 7, 8);
    light(f, [[3, 0.42], [4.6, 0.1], [6.5, 0.02], [6.75, -0.1]], 0.0085, 0.005, 16); light(f, [[7.45, 0.1], [8.6, 0.1]], 0.004, 0.0034, 6); light(f, [[9.5, 0.14], [10.6, 0.02], [12.1, -0.04]], 0.0085, 0.0046, 12);
    const B = [[0.101, 0.312, 0.014, 0.05, 0.055], [0.101, 0.304, 0.014, 0.057, 0.062], [0.103, 0.25, 0.013, 0.051, 0.057], [0.105, 0.17, 0.012, 0.044, 0.052], [0.106, 0.12, 0.012, 0.042, 0.052], [0.106, 0.07, 0.012, 0.043, 0.056]], b = skin(B); tube(B, RIB, n(12, 6), n(20, 11)); plate(b, 1.35, 3.6, -0.9, 0.9, DEEP, 0.005, 5, 7); light(b, [[1.5, 0.02], [3.4, 0.02]], 0.0075, 0.004, 8); // the boot
  }));
  part('foot', () => m.mirrorX(() => {
    tube([[0.106, 0.052, 0.086, 0.012, 0.016], [0.106, 0.055, 0.078, 0.033, 0.038], [0.106, 0.062, 0.045, 0.041, 0.052], [0.107, 0.066, 0.0, 0.043, 0.056], [0.112, 0.056, -0.06, 0.045, 0.045], [0.118, 0.043, -0.125, 0.049, 0.033], [0.12, 0.036, -0.185, 0.042, 0.026], [0.12, 0.032, -0.214, 0.022, 0.017], [0.12, 0.031, -0.222, 0.006, 0.006]], RIB, n(18, 10), n(14, 8), 0.85); tube([[0.106, 0.012, 0.09, 0.02, 0.0105], [0.106, 0.012, 0.075, 0.038, 0.0115], [0.107, 0.013, 0.0, 0.037, 0.0125], [0.116, 0.012, -0.1, 0.05, 0.0115], [0.12, 0.013, -0.18, 0.045, 0.0115], [0.12, 0.015, -0.224, 0.016, 0.009]], SOFT, n(12, 7), 8, 0.6); tube([[0.118, 0.052, -0.115, 0.047, 0.03], [0.119, 0.048, -0.15, 0.045, 0.026], [0.12, 0.042, -0.19, 0.036, 0.021]], PLATE, n(7, 4), n(12, 7), 0.85);
  }));
  part('arm', () => m.mirrorX(() => {
    const S = J.shoulder, E = J.elbow, W = J.wrist, A = [[...S, 0.057, 0.064], [...along(S, E, 0.22), 0.053, 0.062], [...along(S, E, 0.45, 0, 0, -0.002), 0.046, 0.055], [...along(S, E, 0.62, 0, 0, -0.002), 0.046, 0.054], [...along(S, E, 0.86), 0.041, 0.047], [...E, 0.042, 0.046], [...along(E, W, 0.13, 0.003), 0.047, 0.046], [...along(E, W, 0.25, 0.004), 0.049, 0.045], [...along(E, W, 0.5), 0.042, 0.04], [...along(E, W, 0.76), 0.033, 0.034], [...W, 0.029, 0.028]], f = skin(A);
    m.ball(0.174, 1.408, 0.014, 0.07, 0.068, 0.078, CLOTH, n(14, 9), n(10, 6)); m.ball(0.194, 1.402, 0.014, 0.061, 0.067, 0.072, PLATE, n(18, 9), n(12, 6)); // the cup of the shoulder
    tube(A, CLOTH, n(24, 12), n(16, 9)); plate(f, 1.55, 3.9, -1.15, 1.15, PLATE, 0.0055, 7, 8); plate(f, 6.0, 9.2, -1.3, 1.3, PLATE, 0.0055, 8, 9); m.ball(E[0] + 0.01, E[1], E[2] + 0.027, 0.031, 0.045, 0.027, DEEP, n(10, 7), n(8, 5));
    light(f, [[1.6, 0.3], [2.5, 0.06], [3.8, 0.04]], 0.008, 0.0046, 11); light(f, [[6.1, 0.1], [7.4, 0.1], [7.9, -0.1], [9.1, -0.1]], 0.008, 0.0044, 13);
    tube([[...along(E, W, 0.78), 0.036, 0.036], [...along(E, W, 0.81), 0.0405, 0.0395], [...W, 0.034, 0.034]], RIB, 5, n(14, 9)); tube([[W[0], 0.9, -0.01, 0.03, 0.034], [0.317, 0.86, -0.013, 0.03, 0.042], [0.322, 0.815, -0.016, 0.033, 0.046], [0.319, 0.777, -0.018, 0.031, 0.044], [0.31, 0.763, -0.018, 0.018, 0.034], [0.302, 0.76, -0.018, 0.006, 0.012]], RIB, n(12, 8), n(12, 8), 0.8); tube([[0.3, 0.855, -0.045, 0.014, 0.015], [0.289, 0.815, -0.056, 0.015, 0.015], [0.287, 0.785, -0.046, 0.012, 0.012], [0.288, 0.775, -0.04, 0.004, 0.004]], RIB, 6, 7); if (hi) { tube([[0.335, 0.878, -0.012, 0.01, 0.026], [0.347, 0.845, -0.014, 0.01, 0.034], [0.35, 0.812, -0.016, 0.009, 0.036]], PLATE, 6, 10, 0.7); for (let i = 0; i < 4; i++) m.ball(0.343, 0.793, -0.05 + i * 0.022, 0.012, 0.014, 0.0105, DEEP, 7, 5); }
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

/** his helmet: one smooth closed shell, a band of dark glass across the face with light round its edge, and one line that runs from the brow round to the nape */
export function helm(r, { y: Y, z: Z, pitch = 0 }, { hi, lin, TRIM, RUBBER, LENS, LINE, CALIPER }) {
  const rad = PI / 180, co = Math.cos(pitch), si = Math.sin(pitch), n = (a, b) => (hi ? a : b), jaw = (u) => -17 + 11 * ss(30, 96, Math.abs(u));
  /** u round the head from the face (0) to the nape (180), v up, both in degrees. The crown lies back over the nape, and under the visor the chin stands a little forward */
  const P = (u, v, o = 0) => { const cu = Math.cos(u * rad), su = Math.sin(u * rad), cv = Math.cos(v * rad), sv = Math.sin(v * rad), low = ss(-8, -52, v), k = 1 - 0.1 * low * ss(60, 130, Math.abs(u)), chin = 0.005 * ss(jaw(u) + 0.5, jaw(u) - 3, v) * ss(80, 40, Math.abs(u)), q = o + chin, x = (0.113 + q) * cv * su * k * (1 - 0.16 * low * Math.max(0, cu)), y = (v > 0 ? 0.113 + o : 0.126 + o) * sv, z = -((cu > 0 ? 0.139 + 0.026 * low : 0.176) + q) * cv * cu * k + 0.034 * Math.max(0, sv) ** 1.6; return [x, Y + y * co - z * si, Z + y * si + z * co]; };
  const halo = (u) => { const a = Math.abs(u); return 36 - 19 * ss(20, 110, a) - 26 * ss(95, 180, a); }, us = lin(-180, 180, n(53, 23)), brow = (u) => halo(u) - 6 - 5 * ss(60, 96, Math.abs(u));
  r.surf((v, u) => P(u, v), lin(90, -58, n(26, 11)), us, TRIM); r.surf((t, u) => { const p = P(u, -58), k = 1 - 0.32 * t; return [p[0] * k, p[1] + 0.02 * t, Z + (p[2] - Z) * k]; }, [0, 1], us, RUBBER);
  r.surf((t, u) => P(u, jaw(u) + (brow(u) - jaw(u)) * t, t <= 0 || t >= 1 ? 0 : 0.0032 * Math.sqrt(1 - (u / 97) ** 8)), hi ? [1, 0.99, 0.94, 0.8, 0.6, 0.4, 0.2, 0.06, 0.01, 0] : [1, 0.9, 0.5, 0.1, 0], lin(-96, 96, n(33, 11)), LENS);
  const rim = (f, o, w, seg, a, slot) => r.surf((k, u) => P(u, f(u) + (0.5 - k) * w, o), [0, 1], lin(-a, a, seg), slot); rim((u) => jaw(u) + 0.6, 0.0046, n(1.9, 3), n(33, 11), 93, LINE); rim((u) => brow(u) - 0.4, 0.0046, n(1.3, 2.2), n(33, 11), 93, LINE + 0.2); // the light round the glass: you see that there is a face, and which way it looks
  r.surf((t, u) => P(u, mix(-27, -47, t), Math.abs(t - 0.5) > 0.49 || Math.abs(u) > 61 ? -0.001 : 0.003), [0, 0.06, 0.5, 0.94, 1], [-62, ...lin(-59, 59, n(15, 7)), 62].reverse(), CALIPER); // the chin
  for (const s of [-1, 1]) r.surf((t, k) => P(s * mix(104, 172, t), halo(104 + 68 * t) + mix(-5, -21 + 9 * t, k), 0.0035), lin(0, 1, n(9, 4)), s > 0 ? [1, 0.5, 0] : [0, 0.5, 1], CALIPER); // a plate behind each ear
  r.surf((k, u) => P(u, halo(u) + (0.5 - k) * n(2.6, 4.5), 0.0022), [0, 1], [...lin(-180, -100, n(17, 6)), -99.9], LINE); r.surf((k, u) => P(u, halo(u) + (0.5 - k) * n(2.6, 4.5), 0.0022), [0, 1], lin(100, 180, n(17, 6)), LINE);
  r.surf((t, k) => P(k * mix(5, 11, t), 58 + 44 * t > 90 ? 90 : 58 + 32 * t, 0.003), lin(0, 1, n(7, 3)), [-1, 0, 1], CALIPER); // a flat ridge up to the crown
}
