import { lay } from './skin.js';
import { frame, place } from './lamps.js';

// THE TAIL LAMP OF TENRAI: a drum of deep ruby glass, longer than it is flat, that stands in a round hollow of the body and looks back and a little outwards. Measured in its own radius: r across, d along it, 0 = its front edge.
// Its side: a smooth clear band in front, two bands of hair fine ribs that run along it, two fine seams between them, and a dark end that goes into the hollow. Its face: a dark ring of cut glass, set deep, round a clear silvery glass of rings inside rings, which stands a little off towards the middle of the car.
// Shades: a slot and a fraction is darker, and a corner in RUBBER is black: so every rib and every facet has a red of its own. The cut glass is TAIL: that is the ring that burns by night and flares under the brakes; every other rib of the side is too, at one end, so the whole drum glows
const { cos, sin, PI, hypot, max, min, floor, exp, abs } = Math, T = PI * 2, hash = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); }, ss = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const DRUM = { c: [0.762, 0.698, 2.222], w: [0.08, 0.02, 1], r: 0.0965, gap: 0.0125 };
const axis = (q) => { const { c, w } = DRUM, k = q[2] - c[2]; return [q[0] - c[0] - k * w[0], q[1] - c[1] - k * w[1]]; };
/** the hollow: below nothing inside it. Round and close about the drum; upwards it opens the further back it gets, so its edge goes over the drum as an arch, like an eyelid */
export const hollowAt = (q) => { if (q[2] < 1.98 || q[0] < 0.5) return 0.2; const [x, y] = axis(q), l = hypot(x, y) || 1, R = DRUM.r + DRUM.gap + 0.006 * max(0, (y * 0.8 - x * 0.6) / l) ** 2, h = y > 0 ? 1 + max(0, q[2] - DRUM.lid) * (2.5 + 7.5 * max(0, min(1, x / R + 0.9))) : 1; return hypot(x, y / h) - R; };
DRUM.lid = 2.105;
/** lines from its middle outwards: laid through the body's triangles they make its edge round */
const spokes = [0.06, 0.18, 0.28, 0.37, 0.46, 0.55, 0.65, 0.76, 0.9].map((k) => (q) => { const [x, y] = axis(q), a = k * PI; return y * cos(a) - x * sin(a); });
/** lays them through the triangles near the edge only. A new point on the border of that patch lies on the straight side of the triangle next door, so no crack opens between them */
export const refine = (S, tris) => { const k = S.part(tris, (q) => abs(hollowAt(q)) - 0.02), from = S.p.length, near = S.along(k.in, ...spokes);
  for (let n = from; n < S.p.length; n++) for (const [i, j] of k.seam) { const A = S.a[j] - S.a[i], B = S.b[j] - S.b[i], a = S.a[n] - S.a[i], b = S.b[n] - S.b[i], t = (a * A + b * B) / (A * A + B * B || 1); if (t < 0 || t > 1 || abs(a - A * t) + abs(b - B * t) > 1e-6) continue; S.p[n] = S.p[i].map((v, e) => v + (S.p[j][e] - v) * t); break; }
  return k.out.concat(near); };
/** its edge: the skin turns over in a round roll of paint, goes on in a little as paint, and fades into the dark behind the drum. normal(k) = the light of the skin at point k, groove(q) = below nothing where the black joint runs out into it */
export function eyelid(m, S, seam, normal, groove, { PAINT, RUBBER, TRIM }) {
  const at = new Map(), p = [], N = [], I = [], s = [], turn = [0, 0.7, PI / 2], W = turn.length + 1, unit = (v) => { const l = hypot(...v) || 1; return v.map((k) => k / l); };
  const row = (k) => { let j = at.get(k); if (j !== undefined) return j; at.set(k, (j = p.length / 3)); const q = S.p[k], n = unit(normal(k)), [x, y] = axis(q), l = hypot(x, y) || 1, e = [-x / l, -y / l, 0.25 * max(0, y / l)], g = e[0] * n[0] + e[1] * n[1] + e[2] * n[2], t = unit(e.map((v, i) => v - g * n[i])), r = 0.0085 + 0.006 * max(0, y / l), dark = groove(q) < 0;
    for (const a of turn) { p.push(...q.map((v, i) => v + r * (t[i] * sin(a) - n[i] * (1 - cos(a))))); N.push(...n.map((v, i) => v * cos(a) + t[i] * sin(a))); s.push(dark ? RUBBER : a > 1.5 ? PAINT + 0.12 : PAINT); }
    const b = q.map((v, i) => v + r * (t[i] - n[i])), [u, v] = axis(b), to = DRUM.r * 1.012, L = hypot(u, v) || 1; { const d = b[2] - min(b[2] - 0.024, 2.1), o = to / L - 1; p.push(b[0] + u * o - d * DRUM.w[0], b[1] + v * o - d * DRUM.w[1], b[2] - d); N.push(...unit([0.3 * t[0], 0.3 * t[1], 1])); s.push(TRIM); } return j; };
  for (const [i, j] of seam) { const a = row(i), b = row(j); for (let k = 0; k < W - 1; k++) { const P = (c) => [p[c * 3], p[c * 3 + 1], p[c * 3 + 2]], [q, u, w] = [P(a + k), P(b + k), P(b + k + 1)], e = u.map((v, c) => v - q[c]), h = w.map((v, c) => v - q[c]), o = (e[1] * h[2] - e[2] * h[1]) * N[(b + k) * 3] + (e[2] * h[0] - e[0] * h[2]) * N[(b + k) * 3 + 1] + (e[0] * h[1] - e[1] * h[0]) * N[(b + k) * 3 + 2]; if (o > 0) I.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1); else I.push(a + k, b + k + 1, b + k, a + k, a + k + 1, b + k + 1); } }
  const st = m.c; lay(m, { p, n: N, i: I }, PAINT); s.forEach((v, k) => { m.s[st + k] = v; });
}
/** the cradle: a shelf of paint that comes back under the drum as far as its face and curls up on the side towards the middle of the car into a round horn. skin(x, y) = how far back the body stands there */
function cradle(m, F, skin, { PAINT, RUBBER }, n) {
  const A = Array.from({ length: n + 1 }, (_, i) => PI * (0.98 + (0.8 * i) / n)), R = DRUM.r, K = [0, 1, 2, 3, 4, 5, 6];
  const at = (a, k) => { const t = (a / PI - 0.98) / 0.8, horn = max(0.02, min(1, t / 0.12)) ** 0.5, end = 1 - ss(0.35, 0.92, t), wide = (0.2 + 0.16 * ss(0.1, 0.5, t)) * horn, c = cos(a), y = sin(a), r1 = 1.13 + wide, back = (r) => { const q = place(F, c * r * R, y * r * R, 0); return max(-1.2, (skin(q[0], q[1]) - DRUM.c[2]) / R); }, b0 = back(1.13), b1 = back(r1), top = b0 + (max(b0, -0.05) - 0.16 * (1 - horn) - b0) * end - 0.14 * (1 - end), low = b1 - 0.03 - 0.12 * (1 - end);
    const rows = [[1.11, top - 0.5], [1.13, top - 0.1], [1.13 + 0.06 * horn, top - 0.015], [1.13 + 0.3 * wide, top - 0.01], [1.13 + 0.62 * wide, top + (low - top) * 0.36], [r1, low], [r1 + 0.05, low - 0.5]], i = max(0, min(5, floor(k))), f = k - i, e = (j) => rows[i][j] + (rows[i + 1][j] - rows[i][j]) * f; return place(F, c * e(0) * R, y * e(0) * R, e(1) * R); };
  const st = m.c; m.surf((a, k) => at(a, k), A, K, PAINT); A.forEach((_, i) => { m.s[st + i * 7] = RUBBER; });
}

/** lays the lamp in the body's mesh m. skin(x, y) = how far back the body stands there */
export function tailLamp(m, c, { hi, mid, skin }) {
  const { RUBBER, TRIM, RED, TAIL, METAL, HEAD, BLUE } = c, F = frame(DRUM.c, DRUM.w), R = DRUM.r, near = (a, b, w) => { const d = ((a - b + PI * 3) % T) - PI; return exp(-d * d / (w * w)); };
  // one band from (r0, d0) to (r1, d1), cut into n cells that stand alone. tone(i, end, angle, side) = the slot of a corner; own light: glass looks back out of the drum, so it mirrors little of the sky; lean(i) = how far a cell leans to one side; ox = how far it lies off the axis
  const band = (n, [r0, d0], [r1, d1], tone, { lean = null, ox = 0, a0 = 0, a1 = T, light = null } = {}) => {
    const p = [], N = [], I = [], S = [], f = typeof tone === 'function' ? tone : () => tone, [lr, ld] = light || [r0 > 0.96 && r1 > 0.96 ? 0.3 : -0.12, 1];
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, t = lean ? lean(i) : 0, k = p.length / 3;
      for (const [g, r, d, e, z] of [[a, r0, d0, 0, 0], [b, r0, d0, 0, 1], [b, r1, d1, 1, 1], [a, r1, d1, 1, 0]]) { const C = cos(g), Y = sin(g); p.push(...place(F, (C * r + ox) * R, Y * r * R, d * R)); const x = C * lr - Y * t, y = Y * lr + C * t, L = hypot(x, y, ld); for (let j = 0; j < 3; j++) N.push((F.u[j] * x + F.v[j] * y + F.w[j] * ld) / L); S.push(f(i, e, g, z)); }
      const P = (j) => [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]], [q, u, w] = [P(k), P(k + 1), P(k + 2)], e = [0, 1, 2].map((j) => u[j] - q[j]), h = [0, 1, 2].map((j) => w[j] - q[j]), out = (e[1] * h[2] - e[2] * h[1]) * N[k * 3] + (e[2] * h[0] - e[0] * h[2]) * N[k * 3 + 1] + (e[0] * h[1] - e[1] * h[0]) * N[k * 3 + 2];
      if (out > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const st = m.c; lay(m, { p, n: N, i: I }, RED); for (let k = 0; k < S.length; k++) m.s[st + k] = S[k]; };
  const ox = -0.06;
  if (!hi) { // far off: the same drum in few pieces
    const n = mid ? 16 : 10; band(n, [1, -1.7], [1, -0.7], (i, e) => (e ? RED + 0.07 : RUBBER)); band(n, [1, -0.7], [1, 0], (i, e) => (e ? RED + 0.06 : TAIL + 0.05));
    band(n, [1, 0], [0.9, -0.1], RED + 0.07); band(n, [0.9, -0.1], [0.53, -0.16], (i) => TAIL + (i & 1 ? 0.1 : 0.05)); band(n, [0.53, -0.08], [0.4, -0.1], METAL + 0.33, { ox }); band(n, [0.4, -0.1], [0.002, -0.1], (i) => HEAD + (i & 1 ? 0.27 : 0.3), { ox }); return; }
  // THE SIDE
  const o = { a0: -1.75, a1: 2.9 }, dots = (n, d0, d1) => band(n, [1.002, d0], [1.002, d1], (i, e, a, z) => { const g = hash(i * 1.3 + d0 * 77); return g > 0.86 ? (z ? METAL + 0.33 : RED + 0.1) : g > 0.7 ? (z ? BLUE + 0.17 : RED + 0.08) : RED + (e ? 0.03 : 0.1); }, o); // a fine seam in the glass with a row of glints in it
  // hair fine ribs, each from red to darker red. Behind one group of them in each band a lamp throws amber, strongest in its middle
  const ribs = (n, d0, d1, seed, spots) => band(n, [1, d0], [1, d1], (i, e, a, z) => { const g = hash(i * 1.7 + seed), s = spots.reduce((t, [b, w]) => max(t, near(a, b, w)), 0) * (0.75 + 0.25 * g); if (s > 0.35) return z ? RED + 0.1 : s > 0.62 ? BLUE : RED + 0.14; return z ? RED + 0.032 + 0.012 * g : e ? RED + 0.062 + 0.018 * g : TAIL + 0.045; }, o);
  band(26, [1, -1.85], [1, -0.98], (i, e) => (e ? RED + 0.05 : TRIM), o); ribs(84, -0.98, -0.7, 5, [[0.98, 0.13], [2.3, 0.04]]);
  band(26, [1, -0.7], [1, -0.57], (i, e, a) => (e ? RED + 0.06 : TAIL + 0.05) + 0.012 * sin(a * 3), o); dots(46, -0.57, -0.542); dots(40, -0.53, -0.502); ribs(94, -0.506, -0.25, 23, [[0.86, 0.12], [-0.5, 0.04]]); dots(54, -0.25, -0.222);
  band(34, [1, -0.224], [1, -0.03], (i, e, a) => (e ? RED + 0.065 : TAIL + 0.035) + 0.03 * near(a, 0.9, 0.5), o);
  // the front edge: thin, crisp, a line of light high on it
  const shine = (a) => max(near(a, 1.9, 0.35), 0.8 * near(a, 0.75, 0.16), 0.7 * near(a, -2.2, 0.2));
  band(52, [1, -0.03], [0.965, 0], (i, e, a) => (e && shine(a) > 0.5 ? METAL + 0.34 : RED + (e ? 0.13 : 0.07)));
  // THE FACE goes in like a well: a smooth dark wall, a row of beads, then narrow prisms, each broken in two, with small sparks of amber
  band(52, [0.965, 0], [0.9, -0.15], (i, e) => RED + (e ? 0.02 : 0.08)); band(60, [0.9, -0.15], [0.865, -0.16], (i, e, a, z) => (z ? TRIM : TAIL + 0.07));
  const rows = [[0.865, -0.16], [0.7, -0.22], [0.52, -0.25]]; for (let j = 0; j < 2; j++) band(50, rows[j], rows[j + 1], (i, e, a, z) => { const g = hash(i * 2.3 + j * 31), h = hash(i * 7.7 + j * 13 + e * 3 + z * 5); return h < 0.24 ? TRIM : (h > 0.8 ? RED + 0.02 : TAIL + 0.015) + 0.045 * g; }, { lean: (i) => 0.4 * (hash(i * 5.1 + j * 17) - 0.5) });
  for (let k = 0; k < 16; k++) { const a = ((k + 0.8 * hash(k + 3)) / 16) * T, r = 0.6 + 0.2 * hash(k * 1.7 + 8), D = (v) => -0.16 - 0.09 * (0.865 - v) / 0.345 + 0.02; band(1, [r + 0.035, D(r + 0.035)], [r, D(r)], (i, e, _, z) => (z === e ? BLUE + 0.17 : RED + 0.12), { a0: a, a1: a + 0.02 + 0.02 * hash(k * 3.7) }); }
  // THE CLEAR MIDDLE: a wall you see the red through, a thin rim, a trough of mirrors with one streak of light, and shallow rings close together
  const streak = (a) => max(near(a, 0.95, 0.42), 0.75 * near(a, 4.05, 0.34));
  band(44, [0.525, -0.25], [0.515, -0.075], (i, e, a) => (e ? (streak(a) > 0.3 ? HEAD + 0.29 : METAL + 0.35) : RED + 0.06), { ox, light: [0.35, 0.9] });
  band(48, [0.515, -0.075], [0.49, -0.085], (i, e) => (e ? RED + 0.12 : HEAD + 0.29), { ox });
  band(44, [0.49, -0.085], [0.39, -0.12], (i, e, a) => { const s = streak(a), g = hash((i >> 2) * 1.9 + 3); return s > 0.5 ? HEAD + 0.3 : e ? (g > 0.6 ? METAL + 0.34 : HEAD + 0.24) : g > 0.45 ? METAL + 0.33 : RED + 0.12; }, { ox, light: [-0.5, 0.8] });
  band(44, [0.39, -0.12], [0.37, -0.085], (i, e) => (e ? HEAD + 0.29 : RED + 0.1), { ox });
  const K = 9; for (let j = 0; j < K; j++) { const e0 = 0.37 * (1 - j / K) ** 0.9, e1 = max(0.002, 0.37 * (1 - (j + 1) / K) ** 0.9); band(j > 7 ? 12 : 22, [e0, -0.085 - 0.002 * j], [e1, -0.087 - 0.002 * j], (i, e, a) => { const l = 0.5 + 0.5 * sin(a * 2 - 0.9 + 0.3 * sin(j * 2.1)); return e ? (l > 0.8 ? HEAD + 0.27 : j & 1 ? RED + 0.12 : METAL + 0.35) : HEAD + (l > 0.55 ? 0.3 : 0.24); }, { ox, light: [j & 1 ? 0.06 : -0.06, 1] }); }
  if (skin) cradle(m, F, skin, c, 18);
}
