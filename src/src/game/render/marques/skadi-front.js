// SKADI V8, its face: a short round nose with one wide low mouth, and a leaning opening at each corner. The bonnet ends in one line from lamp to lamp. The lamps are leaves that lie
// back over the wings: a low sharp point inside, a row of small round lights all along the upper edge, one round glass in the wide part. A hollow in front of each wheel lets the air
// out, a slot lies across the bonnet and a slatted leaf on top of each wing.
import { ss, mix, clamp } from './tools.js';

const { PI } = Math, Z0 = -2.01, QX = 0.66; // q runs in metres from the middle of the nose to its corner at QX, then back along the flank
/** a line through points, straight between them, t = 0..1 by length */
const way = (P) => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const e = s[s.length - 1]; return (t) => { const d = t * e; let i = 0; while (i < P.length - 2 && d > s[i + 1]) i++; const k = (d - s[i]) / (s[i + 1] - s[i]); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; }; };
/** a soft line through the points: the same, with the corners between them rounded off */
const soft = (P) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); } } out.push(P[P.length - 1]); return way(out); };

// THE LAMP seen from in front, [x, y] in metres, every line from the sharp corner back on the wing to the blunt point at the nose: its upper and its lower edge, where the black frame
// ends inside, the two edges of the bar of light along the top, those of the frosted strip down the outside, and the lid of the washer under it
const UP = soft([[0.870, 0.673], [0.846, 0.671], [0.798, 0.668], [0.749, 0.662], [0.702, 0.652], [0.657, 0.637], [0.632, 0.620], [0.602, 0.597], [0.573, 0.567], [0.542, 0.536], [0.524, 0.508], [0.506, 0.474]]), LOW = soft([[0.870, 0.673], [0.872, 0.655], [0.868, 0.636], [0.861, 0.614], [0.850, 0.593], [0.828, 0.560], [0.798, 0.534], [0.753, 0.516], [0.722, 0.508], [0.675, 0.501], [0.621, 0.493], [0.559, 0.478], [0.506, 0.474]]);
const INNER = soft([[0.857, 0.663], [0.857, 0.651], [0.844, 0.630], [0.830, 0.608], [0.817, 0.585], [0.797, 0.559], [0.770, 0.539], [0.746, 0.528], [0.710, 0.516], [0.666, 0.508], [0.618, 0.502], [0.575, 0.497], [0.531, 0.498]]), BAR = soft([[0.857, 0.663], [0.802, 0.658], [0.746, 0.650], [0.711, 0.643], [0.677, 0.633], [0.653, 0.621], [0.628, 0.604], [0.598, 0.575], [0.564, 0.538], [0.531, 0.498]]), BAR2 = soft([[0.856, 0.650], [0.806, 0.645], [0.759, 0.638], [0.716, 0.631], [0.683, 0.618], [0.656, 0.601], [0.634, 0.580], [0.612, 0.557], [0.575, 0.521], [0.539, 0.496]]);
const STRIP = soft([[0.837, 0.641], [0.838, 0.622], [0.826, 0.595], [0.811, 0.573], [0.792, 0.555], [0.767, 0.540], [0.746, 0.532], [0.730, 0.528]]), STRIP2 = soft([[0.778, 0.637], [0.777, 0.620], [0.764, 0.600], [0.748, 0.574], [0.722, 0.553]]), LID = way([[0.773, 0.513], [0.757, 0.509], [0.738, 0.503], [0.729, 0.497], [0.717, 0.487], [0.710, 0.474], [0.718, 0.468], [0.740, 0.470], [0.763, 0.475], [0.773, 0.483], [0.781, 0.497], [0.782, 0.509], [0.773, 0.513]]);
// THE HOLLOW IN FRONT OF THE WHEEL: its front edge, [z, y] from its top at the wheel round to its foot. The skin sinks behind that edge and comes up again to the wheel arch
const EDGE = [[-1.71, 0.478], [-1.775, 0.468], [-1.84, 0.443], [-1.878, 0.405], [-1.886, 0.35], [-1.872, 0.29], [-1.846, 0.225], [-1.835, 0.212], [-1.77, 0.205], [-1.71, 0.202]], edge = soft(EDGE), EY = [[0.212, -1.838], [0.25, -1.856], [0.29, -1.872], [0.35, -1.886], [0.405, -1.878], [0.443, -1.84], [0.468, -1.775]];
const fore = (y) => { let i = 0; while (i < EY.length - 2 && y > EY[i + 1][0]) i++; return mix(EY[i][1], EY[i + 1][1], clamp((y - EY[i][0]) / (EY[i + 1][0] - EY[i][0]), 0, 1)); };
const GD = 0.036, back = soft([[0.2, -1.838], [0.235, -1.822], [0.31, -1.803], [0.385, -1.765], [0.44, -1.733], [0.474, -1.698]]); // back = how far the dark reaches behind that edge
/** how deep the flank sinks there, for the cut of the body */
export const gill = (z, y) => (z > -1.69 || z < -1.92 ? 0 : GD * clamp((-1.695 - z) / 0.125, 0, 1) * ss(fore(y) - 0.034, fore(y) - 0.012, z) * ss(0.186, 0.202, y) * (1 - ss(0.472, 0.49, y)));
// THE FOOT OF THE FACE, [q, y]: where the paint folds under, and where under it the black begins. In the middle both rise over the mouth
const FOLD = soft([[0, 0.284], [0.12, 0.283], [0.215, 0.28], [0.275, 0.264], [0.34, 0.231], [0.405, 0.2], [0.46, 0.186], [0.56, 0.175], [0.75, 0.169], [0.982, 0.162]]), DARK = soft([[0, 0.265], [0.12, 0.264], [0.205, 0.26], [0.255, 0.243], [0.32, 0.206], [0.385, 0.171], [0.445, 0.156], [0.56, 0.142], [0.75, 0.136], [0.982, 0.13]]);

export function front(c, over) {
  const { m, nose, Sd, deck, hi, mid, lin, lamps } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, DRL, LENS } = c, L = hi ? 0.004 : mid ? 0.012 : 0.022;
  const lo = c.low(Z0), hh = c.ys(Z0) - lo;
  const F0 = (q, y) => { if (q <= QX) return nose(q / QX, (y - lo) / hh); const z = Z0 + q - QX, p = Sd(z, c.hAt(z, y)); return [p[0] + gill(z, y), p[1], p[2]]; };
  const F = (q, y, d = 0) => { const p = F0(q, y), a = F0(q - 0.02, y), b = F0(Math.min(0.982, q + 0.02), y), tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1; return [p[0] + (tz / l) * d, p[1], p[2] - (tx / l) * d]; }; // the skin, lifted by d
  // the skin at a point [x, y] of the front view, and the way it faces there: on the nose, or higher up on the bonnet and the wing
  const find = (x, y) => {
    if (over(c, Z0, x)[1] > y) { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const v = (a + b) / 2, e = Sd(Z0, v)[0]; if (nose(clamp(x / e, 0, 1), v)[1] < y) a = v; else b = v; } const v = (a + b) / 2; return nose(clamp(x / Sd(Z0, v)[0], 0, 1), v); }
    let a = Z0, b = -1.45; for (let i = 0; i < 13; i++) { const z = (a + b) / 2; if (over(c, z, x)[1] < y) a = z; else b = z; } return over(c, (a + b) / 2, x);
  };
  // looked up once on a net of points, then read between them by a soft curve
  const GX = 0.36, GY = 0.4, ST = hi ? 0.0125 : 0.025, NX = Math.ceil(0.56 / ST) + 1, NY = Math.ceil(0.3 / ST) + 1, net = []; let last = 0;
  const w4 = (t) => [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2];
  const at = (x, y) => {
    if (!last) { last = 1; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) net.push(find(GX + i * ST, GY + j * ST));
      const id = (i, j) => clamp(i, 0, NX - 1) * NY + clamp(j, 0, NY - 1); for (const [a, b] of hi ? [[1, 0], [0, 1], [1, 0], [0, 1], [1, 0], [0, 1], [1, 0], [0, 1]] : [[1, 0]]) { const was = net.slice(); for (let i = 1; i < NX - 1; i++) for (let j = 1; j < NY - 1; j++) net[id(i, j)] = was[id(i, j)].map((v, k) => v / 2 + (was[id(i + a, j + b)][k] + was[id(i - a, j - b)][k]) / 4); } } // the glass runs over the corner of the body without a fold
    const u = (x - GX) / ST, v = (y - GY) / ST, i = clamp(Math.floor(u), 1, NX - 3), j = clamp(Math.floor(v), 1, NY - 3), A = w4(u - i), B = w4(v - j), o = [0, 0, 0]; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const p = net[(i + a - 1) * NY + j + b - 1], w = A[a] * B[b]; o[0] += p[0] * w; o[1] += p[1] * w; o[2] += p[2] * w; } return o;
  };
  const lift = (x, y, l) => { const h = 0.03, p = at(x, y), a = at(x - h, y), b = at(x + h, y), d = at(x, y - h), e = at(x, y + h), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], s = (n[2] > 0 ? -1 : 1) / (Math.hypot(...n) || 1) * l; return [p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s]; };
  // a thin line, or a band, along a way f(t) = [a, b] on a skin S(a, b, lift): w0..w1 = how far to its left
  const band = (S, f, n, w0, w1, slot, l, ks = [0, 1], rise = null) => m.surf((t, k) => { const e = 0.004, p = f(t), a = f(Math.max(0, t - e)), b = f(Math.min(1, t + e)), x = b[0] - a[0], y = b[1] - a[1], s = Math.hypot(x, y) || 1, w = mix(w0, w1, k); return S(p[0] - (y / s) * w, p[1] + (x / s) * w, l + (rise ? rise(k, t) : 0)); }, Array.isArray(n) ? n : lin(0, 1, n), ks, slot);
  // a black opening in the face, corners [q, y, how round], going round to the left. A soft painted lip runs round it
  const hole = (P, slats) => {
    const per = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], to = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(0.48, p[2] / l); return [mix(p[0], o[0], k), mix(p[1], o[1], k)]; }, A = to(a), B = to(b), n = hi ? 6 : mid ? 2 : 1; for (let j = 0; j <= n; j++) { const t = j / n; per.push([mix(mix(A[0], p[0], t), mix(p[0], B[0], t), t), mix(mix(A[1], p[1], t), mix(p[1], B[1], t), t)]); } });
    const f = way([...per, per[0]]), mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length, n = hi ? 49 : mid ? 16 : 11;
    m.surf((k, t) => { const p = f(t); return F(mix(mx, p[0], k), mix(my, p[1], k), L); }, hi ? [0, 0.35, 0.7, 1] : [0, 0.5, 1], lin(0, 1, n), RUBBER);
    if (hi) for (const y of slats) { let a = 9, b = -9; for (const p of per) if (Math.abs(p[1] - y) < 0.02) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); } if (b - a > 0.05) m.surf((s, w) => F(mix(a + 0.012, b - 0.012, s), y + 0.002 * w, L + 0.002), lin(0, 1, 10), [-1, 1], TRIM); }
    if (mid) { const W = [0.003, 0, -0.004, -0.013], D = [0, 0.002, 0.002, -0.003]; m.surf((t, k) => { const i = clamp(Math.floor(k), 0, 2), g = k - i, e = 0.004, p = f(t), a = f((t + 1 - e) % 1), b = f((t + e) % 1), x = b[0] - a[0], y = b[1] - a[1], s = Math.hypot(x, y) || 1, w = mix(W[i], W[i + 1], g); return F(p[0] - (y / s) * w, p[1] + (x / s) * w, L + mix(D[i], D[i + 1], g)); }, lin(0, 1, n), hi ? [0, 1, 2, 3] : [0, 1, 3], PAINT); }
  };

  // THE SPLITTER, one bare blade from corner to corner, standing a hand in front of the face
  // where the bonnet ends: from the point of one lamp down, level, up over the middle and back to the other
  const brow = (x, y) => { const v = (y - lo) / hh, e = Sd(Z0, clamp(v, 0, 1))[0]; let a = 0.6, b = 1; const X = clamp(x / e, -1, 1); for (let i = 0; i < 10; i++) { const k = (a + b) / 2; if (nose(X, k)[1] < y) a = k; else b = k; } return nose(X, (a + b) / 2); };
  const seam = [[0.506, 0.474], [0.45, 0.472], [0.38, 0.471], [0.2, 0.472], [0, 0.473]];
  if (mid) band((x, y, l) => { const p = brow(x, y); return [p[0], p[1] + l * 0.6, p[2] - l]; }, soft([...seam, ...seam.slice(0, -1).reverse().map(([x, y]) => [-x, y])]), hi ? 81 : 17, -0.0022, 0.0022, RUBBER, hi ? 0.0055 : 0.01);
  if (mid) m.surf((x, k) => { const u = Math.abs(x), p = k < 1 ? nose(u, mix(0.9, 1, k)) : deck(mix(Z0, Z0 + 0.035, k - 1), u), l = 0.003 * (1 - Math.abs(k - 1)); return [x < 0 ? -p[0] : p[0], p[1] + l, p[2] - l]; }, lin(-0.99, 0.99, hi ? 45 : 11), hi ? [0, 0.5, 1, 1.5, 2] : [0, 1, 2], PAINT); // and over that the face rolls into the bonnet
  // the slot across the bonnet, its front lip a little raised, and the dark foot of the wiper at the screen
  const across = (z0, z1, w, bow, slot, l = L) => m.surf((x, t) => { const z = mix(z0, z1, t) + bow * (1 - x * x) * t, X = Math.abs(x) * w, q = over(c, z, X); return [x < 0 ? -q[0] : q[0], q[1] + (typeof l === 'function' ? l(t, x) : l), q[2]]; }, lin(-1, 1, hi ? 13 : 5), lin(0, 1, hi ? 5 : 3), slot);
  across(-1.648, -1.582, 0.118, 0.012, RUBBER, (t) => (mid ? 0.003 + 0.013 * (1 - t) : L)); if (hi) m.surf((x, t) => { const X = Math.abs(x) * 0.118, a = over(c, -1.648, X), b = over(c, -1.664, X); return [x < 0 ? -X : X, mix(b[1] + 0.003, a[1] + 0.016, t), mix(b[2], a[2], t)]; }, lin(-1, 1, 9), [0, 1], RUBBER); if (mid) across(-1.415, -1.345, 0.112, 0, TRIM, hi ? 0.005 : 0.012);
  m.mirrorX(() => {
    { const B = [[-0.16, 0.104], [0.02, 0.112], [0, 0.1], [-0.003, 0.09], [-0.16, 0.086]], ks = lin(0, 4, 5); m.surf((t, k) => { const q = 0.98 * t, i = clamp(Math.floor(k), 0, 3), g = k - i, o = 0.041 + 0.012 * ss(0.4, 0.62, q) - 0.028 * ss(0.8, 0.98, q), p = F(q, 0.15, 0), n0 = F(Math.min(q, 0.94), 0.15, 0), n1 = F(Math.min(q, 0.94), 0.15, 1), n = [p[0] + n1[0] - n0[0], 0, p[2] + n1[2] - n0[2]], w = mix(B[i][0], B[i + 1][0], g) + (i === 0 ? mix(0, o - 0.04, g) : i === 3 ? mix(o, 0, g) : o - (i === 1 ? mix(0.04, 0, g) : 0)); return [Math.max(0, p[0] + (n[0] - p[0]) * w), mix(B[i][1], B[i + 1][1], g), p[2] + (n[2] - p[2]) * w]; }, lin(0, 1, hi ? 29 : mid ? 10 : 8), ks, RUBBER); }
    // THE FOOT: the paint folds under, and the black beneath it, which in the middle is the mouth
    const n = hi ? 41 : mid ? 13 : 9, ts = lin(0, 1, n);
    m.surf((t, k) => { const a = DARK(t), y = mix(0.1, a[1], k); return F(a[0], y, L); }, ts, hi ? lin(0, 1, 6) : [0, 0.5, 1], RUBBER);
    if (hi) for (const y of [0.185, 0.225]) m.surf((s, w) => F(s * (y < 0.2 ? 0.345 : 0.275), y + 0.002 * w, L + 0.002), lin(0, 1, 9), [-1, 1], TRIM);
    if (mid) m.surf((t, k) => { const a = DARK(t), b = FOLD(t); if (k <= 1) return F(mix(a[0], b[0], k), mix(a[1], b[1], k), L + mix(-0.001, 0.007, k)); const u = k - 1; return F(b[0] + 0.014 * u * ss(0, 0.2, b[0]), b[1] + 0.045 * u, mix(L + 0.007, -0.002, ss(0, 1, u))); }, ts, hi ? [0, 0.5, 1, 1.25, 1.5, 1.75, 2] : [0, 1, 1.4, 2], PAINT);
    // the leaning opening at the corner
    hole([[0.375, 0.298, 0.03], [0.377, 0.372, 0.022], [0.588, 0.374, 0.05], [0.685, 0.243, 0.014]].reverse(), [0.275, 0.305, 0.335]);
    // THE HOLLOW IN FRONT OF THE WHEEL: the body sinks there (gill). Here its sharp edge, with the skin round it
    { const G = (z, y, l) => { const p = Sd(z, c.hAt(z, y)); return [p[0] + gill(z, y) + l, p[1], p[2]]; };
      if (mid) band(G, edge, hi ? 33 : 10, 0, -0.06, PAINT, 0, hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], (k, t) => mix(-0.012, 0.004 - 0.008 * ss(0, 1, k), ss(0, 0.1, t) * (1 - ss(0.9, 1, t))));
      if (mid) m.surf((t, k) => { const e = edge(t), p = G(e[0], e[1], mix(-0.012, 0.005, ss(0, 0.1, t) * (1 - ss(0.9, 1, t)))); return [p[0] - k * (0.004 + GD * clamp((-1.695 - e[0]) / 0.125, 0, 1)), p[1], p[2] + 0.006 * k]; }, lin(0, 1, hi ? 33 : 13), [0, 1], TRIM); else m.surf((t, y) => { const Y = mix(0.23, 0.45, y), z = mix(fore(Y), fore(Y) + 0.06, t), p = Sd(z, c.hAt(z, Y)); return [p[0] + L, p[1], p[2]]; }, [0, 1], lin(0, 1, 4), RUBBER); }
    const G2 = (z, y, l) => { const p = Sd(z, c.hAt(z, y)); return [p[0] + l, p[1], p[2]]; };
    if (mid) m.surf((t, v) => { const [Y, zb] = back(v), a = Math.min(fore(Y) + 0.001, zb), z = mix(a, zb, t), p = Sd(z, c.hAt(z, Y)), g = gill(z, Y), d = GD * clamp((-1.695 - zb) / 0.125, 0, 1) * t; return [p[0] + g - Math.min(d, Math.max(g, 0.004)) + 0.004, p[1], p[2]]; }, lin(0, 1, hi ? 7 : 3), lin(0, 1, hi ? 25 : 7), RUBBER); if (hi) band(G2, way([[-1.832, 0.216], [-1.75, 0.204]]), 7, -0.003, 0.003, RUBBER, 0.003); // the slot at its foot, and the dark of it: level with the skin in front, down on the sunk skin behind
    // THE LAMP. a..b = from one line to another, k = 0..1 between them, h = how high it stands over the skin
    const g = hi ? 0 : mid ? 0.006 : 0.014, n1 = lin(0, 1, hi ? 40 : mid ? 14 : 9), h2 = hi ? [0, 0.5, 1] : [0, 1], lay = (a, b, ts, ks, h, slot) => m.surf((t, k) => { const p = a(t), q = b(t); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), (typeof h === 'function' ? h(k, t) : h) + g); }, ts, ks, slot);
    // the black frame, a round bead that falls to the glass inside; then the smoky dark, one glossy skin
    const bead = (k) => (hi ? mix(0.0035, 0.0105, ss(0, 0.3, k)) - 0.0035 * ss(0.62, 1, k) : 0.0075), ks = hi ? [0, 0.15, 0.3, 0.6, 0.8, 1] : [0, 1];
    lay(UP, BAR, n1, ks, bead, RUBBER + 0.25); lay(INNER, LOW, n1, ks.map((k) => 1 - k).reverse(), (k) => bead(1 - k), RUBBER + 0.25);
    lay(BAR, INNER, n1, lin(0, 1, hi ? 9 : 3), 0.007, TRIM);
    // the bar of light: broad and white all along the top and down to the point, made of small blocks that touch, with fine teeth on its inner side
    lay(BAR, BAR2, lin(0, 1, hi ? 46 : mid ? 14 : 9), h2, hi ? (k) => 0.0092 + 0.0022 * Math.sin(PI * k) : 0.013, DRL);
    if (hi) { const on = (t, k, l) => { const p = BAR(t), q = BAR2(t); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), l); };
      for (let i = 1; i < 25; i++) { const t = i / 25; m.surf((u, k) => on(t + 0.0022 * (u - 0.5), k, 0.0122), [0, 1], [0.12, 0.5, 0.88], DRL + 0.15); }
      for (let i = 0; i < 27; i++) { const t = mix(0.47, 0.955, i / 26); m.surf((u, k) => on(t + 0.0095 * (u - 0.5) * (1 - 0.35 * k) + 0.004 * k, 0.96 + k * mix(0.34, 0.5, ss(0.5, 0.95, t)), 0.0098), [0, 1], [0, 1], DRL); } }
    // the frosted strip down the outside: white, its inner third greyer and ribbed, cut off slanting. It meets the bar in the corner
    const part = (k) => (t) => { const p = STRIP(t), q = STRIP2(t); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }, S1 = part(0.66), n2 = lin(0, 1, hi ? 22 : mid ? 7 : 5);
    lay(S1, STRIP, n2, h2, hi ? (k) => 0.009 + 0.002 * Math.sin(PI * k) : 0.0125, DRL); lay(STRIP2, S1, n2, [0, 1], hi ? 0.0088 : 0.012, DRL + 0.17);
    if (hi) for (let i = 1; i < 30; i++) { const t = i / 30; m.surf((u, k) => { const p = STRIP2(t + 0.012 * (u - 0.5)), q = S1(t + 0.012 * (u - 0.5)); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), 0.0094); }, [0, 1], [0, 0.9], DRL); }
    if (hi) { const foot = (t) => { const p = INNER(mix(0.5, 0.97, t)), q = BAR2(mix(0.5, 0.97, t)); return [mix(p[0], q[0], 0.1), mix(p[1], q[1], 0.1)]; }; band(lift, foot, 21, -0.0009, 0.0009, METAL, 0.0078); } // the step of the bowl along the foot of the lamp
    // one black ball of glass in a fine silver ring, close under the bar; far inside it a small bright core
    { const X = 0.709, Y = 0.599, o = lift(X, Y, 0.008 + g), a = lift(X + 0.02, Y, 0.008 + g), b = lift(X, Y + 0.02, 0.008 + g), e1 = a.map((v, i) => v - o[i]), l1 = Math.hypot(...e1); e1.forEach((v, i) => { e1[i] = v / l1; }); const e2 = b.map((v, i) => v - o[i]), d = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]; e2.forEach((v, i) => { e2[i] = v - d * e1[i]; }); const l2 = Math.hypot(...e2); e2.forEach((v, i) => { e2[i] /= l2; });
      const N = [e1[2] * e2[1] - e1[1] * e2[2], e1[0] * e2[2] - e1[2] * e2[0], e1[1] * e2[0] - e1[0] * e2[1]], disc = (r0, r1, h, s, kn = 2) => m.surf((A, k) => { const r = mix(r0, r1, k); return o.map((v, i) => v + (e1[i] * Math.cos(A) + e2[i] * Math.sin(A) * 1.1) * r + N[i] * h(k)); }, lin(0, 2 * PI, hi ? 33 : 11), hi ? lin(0, 1, kn) : [0, 1], s);
      disc(0.0375, 0.0405, (k) => 0.0045 - 0.002 * k, METAL + 0.34); if (hi) disc(0.0405, 0.043, () => 0.0012, RUBBER); disc(0.0055, 0.0375, (k) => 0.0045 + 0.0065 * Math.sqrt(1 - k * k * 0.99), LENS, 7); disc(0.0002, 0.0055, () => 0.0112, HEAD + 0.1); lamps.head.push(o.map((v, i) => v + N[i] * 0.01)); }
    if (mid) { // the lid of the lamp washer under it, and the line that leaves its outer point over the wing to the wheel
      band(lift, LID, hi ? 37 : 13, -0.0011, 0.0011, TRIM, hi ? 0.0045 : 0.01);
      const W = way([[-1.645, 0.669], [-1.598, 0.638], [-1.545, 0.594]]); m.surf((t, k) => { const p = W(t), z = p[0] + 0.0045 * k, q = Sd(z, c.hAt(z, Math.min(p[1], c.ys(z)))); return [q[0] + 0.004, q[1] + 0.001, q[2]]; }, lin(0, 1, hi ? 9 : 4), [0, 1], TRIM);
    }
    // THE SLATTED LEAF on top of the wing: a point in front and inside, blunt at the front outside, drawn out behind
    { const A = soft([[-1.519, 0.684], [-1.42, 0.7], [-1.31, 0.722], [-1.2, 0.765], [-1.078, 0.872]]), B = soft([[-1.519, 0.684], [-1.48, 0.75], [-1.43, 0.812], [-1.37, 0.856], [-1.27, 0.874], [-1.078, 0.872]]), V = (s, k, l) => { const a = A(s), b = B(s), p = over(c, mix(a[0], b[0], k), mix(a[1], b[1], k)); return [p[0], p[1] + l, p[2]]; };
      m.surf((s, k) => V(s, k, L), lin(0, 1, hi ? 17 : 7), lin(0, 1, hi ? 7 : 4), RUBBER);
      if (hi) for (let j = 0; j < 7; j++) { const s = 0.2 + j * 0.095; m.surf((k, t) => V(s + 0.05 * t, k, L + 0.001 + 0.004 * t), lin(0.05, 0.95, 6), [0, 1], TRIM); } }
  });
}
