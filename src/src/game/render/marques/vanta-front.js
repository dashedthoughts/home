// The face of VANTA: one very large mouth whose shoulders dip in a soft S to a narrow top, thin level blades in it with thinner uprights behind, a tall black intake at each corner that sweeps
// into a slot over the splitter, a splitter in the colour of the car, leaning lamps with a drawn out tail, and a bonnet in one piece with long creases that fan out to the screen.
// saw() opens the skin, fill() puts in what stands behind the openings. k = the tools vanta.js already has in its hands.
import { mix, ss, clamp } from './tools.js';
import { round, shrink, wall, push, sheet } from './cage.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2, XY = [0, 1], XZ = [0, 2], UV = [6, 7], FRONT = (x, y, z) => z < -1.6;
// outlines seen from the front, x and y, a smooth line runs through the points: they start and end on the far side of the middle
const MOUTH = [[-0.15, 0.252], [0.15, 0.253], [0.34, 0.257], [0.5, 0.265], [0.6, 0.277], [0.655, 0.294], [0.681, 0.322], [0.684, 0.358], [0.672, 0.405], [0.648, 0.455], [0.613, 0.496], [0.565, 0.523], [0.5, 0.545], [0.445, 0.566], [0.402, 0.59], [0.362, 0.611], [0.31, 0.623], [0.15, 0.629], [-0.15, 0.629]];
const AIR = [[-0.15, 0.194], [0.3, 0.194], [0.65, 0.195], [0.83, 0.198], [0.874, 0.206], [0.888, 0.235], [0.887, 0.3], [0.881, 0.365], [0.872, 0.42], [0.86, 0.45], [0.843, 0.432], [0.822, 0.382], [0.802, 0.334], [0.776, 0.291], [0.735, 0.26], [0.66, 0.243], [0.5, 0.234], [0.3, 0.229], [-0.15, 0.227]];
const VENT = [[0.21, -1.775, 0.01], [0.238, -1.785, 0.01], [0.322, -1.262, 0.012], [0.29, -1.242, 0.012]];
// the lamp lies over the corner of the car, so its outline is given in space and cut from where one looks straight at it: U runs along it to the tail, V across it to the bonnet
const LAMP = [[0.555, 0.65, -2.18], [0.586, 0.616, -2.18], [0.638, 0.608, -2.146], [0.705, 0.621, -2.087], [0.782, 0.658, -2.016], [0.832, 0.703, -1.943], [0.868, 0.748, -1.85], [0.89, 0.788, -1.735], [0.896, 0.813, -1.64], [0.891, 0.826, -1.576], [0.874, 0.835, -1.549], [0.852, 0.84, -1.575], [0.827, 0.836, -1.655], [0.788, 0.822, -1.765], [0.735, 0.801, -1.87], [0.67, 0.775, -1.968], [0.61, 0.738, -2.062], [0.567, 0.692, -2.138]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const D = unit([0.46, 0.62, -0.64]), E = [0.3, 0.232, 0.62], U = unit(E.map((v, i) => v - D[i] * dot(D, E))), V = cross(U, D), uv = (p) => [dot(p, U), dot(p, V)];

/** a smooth line through points, k pieces between two; shut = it closes on itself */
const curve = (P, k, shut) => { const n = P.length, o = [], g = (i) => (shut ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]); for (let i = 0; i < (shut ? n : n - 1); i++) for (let j = 0; j < k; j++) { const t = j / k, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); o.push([0, 1].map((h) => 0.5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t ** 3))); } if (!shut) o.push(P[n - 1]); return o; };
const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
/** saw out (or paint: as = a slot) an outline that also bends inward: it is sliced across its long way (m = 0 or 1) wherever it does, and each slice is a plain cut. Gives back what came out and the rim, without the slices' own edges */
function carve(sk, o, ax, may, m, as = null) {
  if (area(o) < 0) o = [...o].reverse(); const n = o.length, B = []; let lo = 9, hi = -9; o.forEach((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n]; lo = min(lo, p[m]); hi = max(hi, p[m]); if ((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) < -1e-8) B.push(p[m]); });
  const S = [lo - 1]; B.sort((a, b) => a - b).forEach((v) => { if (v - S[S.length - 1] > 0.0004 && v > lo + 0.0004 && v < hi - 0.0004) S.push(v); }); S.push(hi + 1);
  const clip = (P, v, s) => { const r = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[m] - v) * s, b = (q[m] - v) * s; if (a >= 0) r.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; c[m] = v; r.push(c); } }); return r; }, out = [];
  for (let i = 0; i < S.length - 1; i++) { const p = clip(clip(o, S[i], 1), S[i + 1], -1); if (p.length < 3) continue; const r = sk.cut(p, ax, may, as); if (as != null) continue; out.push(...r.out); }
  // the rim is every edge of what came out that has no neighbour, but for the slices' own and the middle of the car
  const K = (p) => `${p[0].toFixed(5)},${p[1].toFixed(5)},${p[2].toFixed(5)}`, M = new Map(), [u, v] = ax; for (const t of out) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], x = K(a), y = K(b); if (x === y) continue; const e = x < y ? x + y : y + x; M.set(e, M.has(e) ? null : [a, b, t[(i + 2) % 3], t[3]]); }
  const far = (x, y) => !o.some((p, i) => { const q = o[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(x - p[0] - dx * t, y - p[1] - dy * t) < 6e-4; }), rim = []; for (const e of M.values()) { if (!e) continue; const [a, b, c, s] = e; if ((a[0] < 1e-6 && b[0] < 1e-6) || far((a[u] + b[u]) / 2, (a[v] + b[v]) / 2)) continue; const dx = b[u] - a[u], dy = b[v] - a[v], l = hypot(dx, dy) || 1, g = dx * (c[v] - a[v]) - dy * (c[u] - a[u]) < 0 ? -1 : 1, N = [0, 0, 0]; N[u] = (-dy / l) * g; N[v] = (dx / l) * g; rim.push([a, b, N, s]); }
  return { out, rim };
}
/** two triangles, turned to look the way their own points say */
const quad = (T, a, b, c, d, slot) => { const n = cross([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]); if (dot(n, [a[3], a[4], a[5]]) >= 0) T.push([a, b, c, slot], [a, c, d, slot]); else T.push([a, c, b, slot], [a, d, c, slot]); };

let mouth = null, lens = []; // what saw() leaves for fill()
/** how far out the mouth reaches at a height */
const reach = (y) => { let w = 0; mouth.forEach((p, i) => { const q = mouth[(i + 1) % mouth.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) w = max(w, p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])); }); return w; };

export function saw({ c, sk, half, pane, n, move }) {
  const { hi, mid, PAINT, TRIM, RUBBER, LENS } = c, back = (d) => (p) => [p[0], p[1], p[2] + d], down = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], k = hi ? 4 : mid ? 2 : 1;
  { const { rim } = carve(sk, (mouth = curve(MOUTH, k)), XY, FRONT, 1); if (hi) half.push(...wall(rim, back(0.016), PAINT)); half.push(...wall(hi ? push(rim, back(0.016)) : rim, (p) => [p[0], p[1], -1.96], RUBBER)); }
  { const { out, rim } = carve(sk, curve(AIR, k), XY, FRONT, 1); half.push(...wall(rim, back(0.07), RUBBER), ...move(out, back(0.068), RUBBER)); }
  for (const t of sk.t) for (let i = 0; i < 3; i++) { const p = t[i]; if (p.length < 8) { p[6] = dot(p, U); p[7] = dot(p, V); } }
  { const o = curve(LAMP.map(uv), k, true), may = (x, y, z) => z < -1.4 && x > 0.45 && y > 0.5; if (mid) carve(sk, shrink(o, -0.0085), UV, may, 0, RUBBER); const { out, rim } = carve(sk, o, UV, may, 0); for (const r of rim) r[2] = [0, 1, 2].map((i) => r[2][6] * U[i] + r[2][7] * V[i]); lens = out;
    if (hi) { half.push(...wall(rim, down(0.036), TRIM), ...move(out, down(0.035), TRIM)); pane.push(...move(out, down(0.002), LENS)); } else half.push(...move(out, down(0), LENS)); }
  if (mid) { const { out, rim } = sk.cut(round(VENT, n), XZ, (x, y, z) => y > 0.7 && z < -1), to = (d) => (p) => [p[0], p[1] - d, p[2]]; half.push(...wall(rim, to(0.03), RUBBER), ...move(out, to(0.029), RUBBER)); }
}

/** the point of the lamp's glass under (u, v) */
const on = (u, v) => { for (const [a, b, c] of lens) { const d = (b[7] - c[7]) * (a[6] - c[6]) + (c[6] - b[6]) * (a[7] - c[7]); if (abs(d) < 1e-12) continue; const l = ((b[7] - c[7]) * (u - c[6]) + (c[6] - b[6]) * (v - c[7])) / d, m = ((c[7] - a[7]) * (u - c[6]) + (a[6] - c[6]) * (v - c[7])) / d, k = 1 - l - m; if (l < -1e-5 || m < -1e-5 || k < -1e-5) continue; return [0, 1, 2, 3, 4, 5].map((i) => a[i] * l + b[i] * m + c[i] * k); } return null; };
function lamp({ c, half }) {
  const { hi, mid, METAL, HEAD, DRL } = c, A = uv([0.577, 0.692, -2.13]), B = uv([0.876, 0.756, -1.84]), len = hypot(B[0] - A[0], B[1] - A[1]), S = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], R = [S[1], -S[0]].map((v, _, a) => (a[0] > 0 ? v : -v));
  // s = along the blade from the bonnet outward, 0 to 1; t = from the blade toward the tail, in metres
  const at = (s, t) => [A[0] + S[0] * s * len + R[0] * t, A[1] + S[1] * s * len + R[1] * t], up = hi ? 0.0006 : 0.004;
  const rib = (P, wd, slot, u = up) => { const L = P.length, W = typeof wd === 'function' ? wd : () => wd, G = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = W(i / (L - 1)); return [-1, 1].map((s) => { const o = on(p[0] - ((b[1] - a[1]) / l) * w * s, p[1] + ((b[0] - a[0]) / l) * w * s); return o && [o[0] + o[3] * u, o[1] + o[4] * u, o[2] + o[5] * u, o[3], o[4], o[5]]; }); }); for (let i = 0; i < L - 1; i++) { const [a, b] = G[i], [d, e] = G[i + 1]; if (a && b && d && e) quad(half, a, b, e, d, slot); } };
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)), way = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) o.push(at(mix(P[i][0], P[i + 1][0], j / n), mix(P[i][1], P[i + 1][1], j / n))); o.push(at(...P[P.length - 1])); return o; };
  if (!mid) { rib(lin(0.12, 0.88, 4).map((s) => at(s, 0)), 0.02, HEAD); return; }
  rib(lin(0, 1.05, hi ? 18 : 7).map((s) => at(s, 0.006 * sin(PI * s))), (q) => 0.0105 - 0.004 * abs(q * 2 - 1) ** 3, METAL); // the straight blade from corner to corner
  for (const [s, h] of [[0.31, 0.03], [0.54, 0.042], [0.77, 0.05]]) { const w = 0.085, t = 0.021, j = hi ? 3 : 1, k = 0.035; rib(way([[s + w + k, t + h], [s + w, t], [s - w, t], [s - w + k, t + h]], j), 0.004, DRL); if (hi) rib(way([[s - w + k * 0.55, t + h * 0.55], [s + w * 0.75, t + h * 0.55]], 3), 0.0028, DRL); } // three brackets of light over it
  if (hi) { const C = uv([0.7, 0.7, -2.04]), P = curve(LAMP.map(uv), 4, true).map(([u, v]) => [mix(u, C[0], 0.13), mix(v, C[1], 0.13)]), n = P.length, k = (i) => P[(i + n) % n]; rib(lin(-5, 18, 24).map(k), (q) => 0.006 * ss(0, 0.15, q) * (1 - ss(0.7, 1, q)) + 0.001, METAL, -0.006); } // the pale band that curls round the bowl
  for (const [s, t, r] of [[0.27, -0.056, 0.027], [0.57, -0.047, 0.025]]) { // two eyes in the dark bowl: a round glass with its ring, under the lens, and the spark in it that is seen from afar
    const C = at(s, t), n = hi ? 24 : 12, pt = (a, q, u, h = q) => { const x = cos(a) * r * q, y = sin(a) * r * h, o = on(C[0] + S[0] * x + R[0] * y, C[1] + S[1] * x + R[1] * y); return o && [o[0] + o[3] * u, o[1] + o[4] * u, o[2] + o[5] * u, o[3], o[4], o[5]]; }, put = (p, slot) => { if (p.every(Boolean)) quad(half, ...p, slot); }, u = hi ? -0.0045 : up - 0.001;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, e = (a + b) / 2; if (hi) put([pt(a, 0.86, u), pt(b, 0.86, u), pt(b, 1.08, u + 0.001), pt(a, 1.08, u + 0.001)], METAL); if (hi) put([pt(a, 0.78, u), pt(e, 0.78, u), pt(b, 0.78, u), pt(0, 0, u)], HEAD); put([pt(a, 0.62, up, 0.26), pt(e, 0.62, up, 0.26), pt(b, 0.62, up, 0.26), pt(0, 0, up)], HEAD); }
  }
}

export function fill({ c, half, at, line, bend, noseZ }) {
  const { m, hi, mid, lin, PAINT, TRIM, RUBBER, METAL } = c;
  lamp({ c, half });
  // ---- the mouth: seven thin level blades, bowed a little, over a black hole, and ten thinner uprights behind them
  const N = mid ? 7 : 4, zf = (x, y) => noseZ(x, clamp(y, 0.262, 0.62)), bow = (q, x) => 0.02 * (1 - q) * (x / 0.68) ** 2 - 0.012 * q * (x / 0.5) ** 2;
  for (let i = 0; i < N; i++) { const q = (i + 0.6) / (N + 0.2), y0 = mix(0.254, 0.628, q); let w = reach(y0); for (let j = 0; j < 4; j++) w = reach(y0 + bow(q, w)); w -= 0.003;
    m.surf((t, a) => { const x = t * w, y = y0 + bow(q, x); return [x, y + 0.0055 * sin(a), zf(x, y) + 0.034 - 0.015 * cos(a)]; }, lin(-1, 1, hi ? 27 : 9), lin(TAU, 0, hi ? 9 : 4), METAL); }
  if (mid) m.mirrorX(() => { for (const x of [0.08, 0.235, 0.37, 0.5, 0.608]) { let y0 = 0.45, y1 = 0.45; while (y0 > 0.25 && reach(y0) > x + 0.004) y0 -= 0.004; while (y1 < 0.636 && reach(y1) > x + 0.004) y1 += 0.004; m.surf((y, t) => [x + 0.0026 * (1 - 2 * t), y, zf(x, y) + 0.046], lin(max(y0, 0.253), y1, hi ? 7 : 3), [0, 1], METAL); } });
  m.surf((x, y) => [x, y, zf(min(0.66, abs(x)), y) + 0.056 + max(0, abs(x) - 0.66)], lin(0.71, -0.71, hi ? 25 : 13), lin(0.235, 0.645, hi ? 6 : 3), RUBBER);
  if (mid) m.box(0, 0.246, noseZ(0, 0.24) + 0.027, 0.18, 0.082, 0.06, TRIM); // the eye of the car's own brakes: a black box in the middle, from the mouth down over the slot
  // ---- the splitter: a lip in the colour of the car that grows out of the face under the slot and runs round to the front wheel, black underneath
  { const P = []; for (const x of hi ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.58, 0.65, 0.71, 0.76, 0.8, 0.83, 0.855, 0.872] : [0, 0.25, 0.45, 0.65, 0.8, 0.86]) P.push(at(2, -1, x, 0.196)); for (const z of hi ? [-1.92, -1.89, -1.86, -1.83, -1.8, -1.776] : [-1.88, -1.83, -1.776]) P.push(at(0, 1, 0.196, z));
    const Q = P.filter(Boolean), L = Q.length - 1, row = (R) => Q.map((p, i) => { const n = unit([i ? p[3] : 0, 0, p[5]]), e = 1 - ss(-1.83, -1.776, p[2]), k = mix(0.83, 0.55, ss(0.45, 0.85, i / L)) * e; return R.map(([d, y]) => [p[0] + n[0] * d * k, mix(0.165, y, mix(0.35, 1, e)), p[2] + n[2] * d * k]); });
    half.push(...sheet(row([[-0.012, 0.206], [0.004, 0.1985], [0.018, 0.1925], [0.031, 0.187], [0.039, 0.1825], [0.042, 0.177], [0.0405, 0.171], [0.035, 0.1645], [0.024, 0.157], [0.01, 0.151]]), PAINT, [0.3, 0, -1]), ...sheet(row([[0.012, 0.1525], [0.006, 0.142], [-0.004, 0.134], [-0.02, 0.131], [-0.2, 0.131]]), TRIM, [0.3, -1, -1])); }
  // ---- the bonnet: its front edge runs from lamp to lamp, its sides from the lamps back to the screen, and the creases fan out over it from the shoulders of the mouth
  if (!mid) return;
  const g0 = hi ? 0.0032 : 0.005, k = hi ? 6 : 2;
  line(bend([[0.0005, -2.2465], [0.04, -2.2465], [0.2, -2.236], [0.32, -2.212], [0.4, -2.17], [0.47, -2.125], [0.553, -2.09]], k), 1, 1, g0, RUBBER, 0.0068); line(bend([[0.868, -1.54], [0.858, -1.4], [0.838, -1.15], [0.8, -0.9], [0.742, -0.7]], k), 1, 1, g0, RUBBER);
  line(bend([[0.744, -1.79], [0.725, -1.71], [0.7, -1.632]], k), 0, 1, g0, RUBBER); // and the joint from the lamp to the wheel's opening
  if (!hi) return;
  for (const [w, sg, a, b] of [[2, -1, 0.722, 0.444], [0, 1, 0.527, -1.862]]) line(lin(0, TAU, 17).map((t) => [a + cos(t) * 0.0115, b + sin(t) * 0.0115]), w, sg, 0.0014, RUBBER); // the round eyes for parking
  for (const [path, wi, wo, up] of [[[[0.348, -2.245], [0.37, -2.185], [0.487, -1.93], [0.608, -1.61], [0.69, -1.325], [0.743, -1.08], [0.775, -0.88]], 0.11, 0.05, 0.0085], [[[0.253, -2.13], [0.374, -1.76], [0.472, -1.39], [0.555, -1.02], [0.575, -0.9]], 0.07, 0.04, 0.0065], [[[0.098, -2.215], [0.155, -1.76], [0.19, -1.39], [0.223, -0.92]], 0.07, 0.03, 0.0045]]) {
    const P = bend(path, 8), L = P.length - 1, T = [-1, -0.72, -0.45, -0.22, -0.07, 0, 0.07, 0.25, 0.55, 1], G = P.map(([x, z], i) => { const a = P[max(0, i - 1)], b = P[min(L, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, f = up * ss(0.04, 0.26, i / L) * (1 - ss(0.75, 1, i / L));
      return T.map((s) => { const w = s < 0 ? wi : wo, e = s < 0 ? 1.4 : 1.9, o = at(1, 1, max(0, x + s * nx * w), z + s * nz * w), q = 1 - abs(s), h = 0.0014 * min(1, q * 4) - 0.0010 + f * q ** e, k = s ? ((s < 0 ? 1 : -1) * f * e * q ** (e - 1)) / w : (f * 0.5 * (1.4 / wi - 1.9 / wo)); return o && [o[0], o[1] + h, o[2], ...unit([o[3] - k * nx, o[4], o[5] - k * nz])]; }); });
    for (let i = 0; i < L; i++) for (let j = 0; j < T.length - 1; j++) { const p = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; if (p.every(Boolean)) quad(half, ...p, PAINT); }
  }
}
