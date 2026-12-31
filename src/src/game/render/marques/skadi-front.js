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
const STRIP = soft([[0.837, 0.641], [0.838, 0.622], [0.826, 0.595], [0.811, 0.573], [0.792, 0.555], [0.767, 0.540], [0.746, 0.532], [0.730, 0.528]]), STRIP2 = soft([[0.778, 0.637], [0.777, 0.620], [0.764, 0.600], [0.748, 0.574], [0.722, 0.553]]), LID = soft([[0.812, 0.524], [0.806, 0.502], [0.794, 0.47], [0.78, 0.453], [0.76, 0.447], [0.716, 0.447], [0.713, 0.454]]);
const EYE = [0.688, 0.5615]; // the middle of its one round glass: low, and well inside
// what is cut out of the skin under the lamp: along the middle of its black frame, all the way round
const HOLE = [...Array.from({ length: 41 }, (_, i) => { const a = UP(i / 40), b = BAR(i / 40); return [mix(a[0], b[0], 0.6), mix(a[1], b[1], 0.6)]; }), ...Array.from({ length: 41 }, (_, i) => { const a = LOW(1 - i / 40), b = INNER(1 - i / 40); return [mix(a[0], b[0], 0.6), mix(a[1], b[1], 0.6)]; })];
/** how far a point of the front view lies from the edge of that hole, below nothing inside it */
const gap = (x, y) => { let on = false, d = 9; for (let i = 0, j = HOLE.length - 1; i < HOLE.length; j = i++) { const [ax, ay] = HOLE[j], [bx, by] = HOLE[i], u = bx - ax, v = by - ay, l = u * u + v * v, t = l < 1e-12 ? 0 : clamp(((x - ax) * u + (y - ay) * v) / l, 0, 1); d = Math.min(d, Math.hypot(x - ax - u * t, y - ay - v * t)); if (ay > y !== by > y && x < (u * (y - ay)) / v + ax) on = !on; } return on ? -d : d; };
// THE HOLLOW IN FRONT OF THE WHEEL: its front edge, [z, y] from its top at the wheel round to its foot. The flank drops behind that edge and comes up again to the wheel arch
const RIM = soft([[-1.712, 0.464], [-1.76, 0.456], [-1.82, 0.44], [-1.872, 0.415], [-1.898, 0.382], [-1.902, 0.34], [-1.887, 0.285], [-1.866, 0.24], [-1.848, 0.219], [-1.82, 0.21], [-1.78, 0.21], [-1.73, 0.214]]), RIMS = Array.from({ length: 101 }, (_, i) => RIM(i / 100));
const fore = (y) => { let i = 0; while (i < 99 && RIMS[i + 1][1] > y) i++; const a = RIMS[i], b = RIMS[i + 1]; return mix(a[0], b[0], clamp((a[1] - y) / (a[1] - b[1] || 1), 0, 1)); }, FOOT = RIMS.findIndex((p) => p[1] < 0.236) / 100;
const deep = (z, y) => 0.072 * (1 - ss(0.38, 0.464, y)) * Math.max(0, (-1.71 - z) / 0.19) ** 1.3; // how far its painted floor lies under the skin
/** the body itself is cut away under it */
export const gill = (z, y) => (z > -1.69 || z < -1.95 ? 0 : 0.14 * clamp((-1.692 - z) / 0.018, 0, 1) * ss(fore(y) - 0.034, fore(y) - 0.02, z) * ss(0.206, 0.22, y) * (1 - ss(0.464, 0.476, y)));
// THE FOOT OF THE FACE, [q, y]: where the paint folds under, and where under it the black begins. In the middle both rise over the mouth
const FOLD = soft([[0, 0.284], [0.12, 0.283], [0.215, 0.28], [0.275, 0.264], [0.34, 0.231], [0.405, 0.2], [0.46, 0.186], [0.56, 0.175], [0.75, 0.169], [0.982, 0.162]]), DARK = soft([[0, 0.265], [0.12, 0.264], [0.205, 0.26], [0.255, 0.243], [0.32, 0.206], [0.385, 0.171], [0.445, 0.156], [0.56, 0.142], [0.75, 0.136], [0.982, 0.13]]);

export function front(c, over) {
  const tris = c.m.i.length; // what is drawn so far: the shared skin, opened below where the nose has a hole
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
  const band = (S, f, n, w0, w1, slot, l, ks = [0, 1], rise = null, wide = null) => m.surf((t, k) => { const e = 0.004, p = f(t), a = f(Math.max(0, t - e)), b = f(Math.min(1, t + e)), x = b[0] - a[0], y = b[1] - a[1], s = Math.hypot(x, y) || 1, w = mix(w0, w1, k) * (wide ? wide(t) : 1); return S(p[0] - (y / s) * w, p[1] + (x / s) * w, l + (rise ? rise(k, t) : 0)); }, Array.isArray(n) ? n : lin(0, 1, n), ks, slot);
  // a black opening in the face, corners [q, y, how round], going round to the left. A soft painted lip runs round it
  // from close by it is a real hole: a crisp lip, dark walls that lead in, a mesh of thin bars at the back
  const holes = [], hollow = (f) => {
    const at = lin(0, 1, 49), mid_ = at.slice(0, -1).map(f).reduce((s, p) => [s[0] + p[0] / 48, s[1] + p[1] / 48], [0, 0]), in_ = (t, k) => { const p = f((t + 1) % 1); return F(mix(p[0], mid_[0], 0.2 * k), mix(p[1], mid_[1], 0.2 * k), 0.0005 - 0.004 * Math.min(1, k * 20) - 0.085 * k); };
    holes.push(at.slice(0, -1).map(f)); m.surf((t, k) => { const e = 0.006, p = f((t + 1) % 1), a = f((t + 1 - e) % 1), b = f((t + e) % 1), x = b[0] - a[0], y = b[1] - a[1], s = Math.hypot(x, y) || 1, w = k * k; return F(p[0] + (y / s) * 0.085 * w, p[1] - (x / s) * 0.046 * w, 0.002 - 0.0015 * (1 - Math.min(1, k * 6)) - 0.001 * k); }, at, [0, 0.16, 0.4, 0.7, 1], PAINT);
    m.surf(in_, at, [0, 0.05, 1], RUBBER + 0.25); m.surf((k, t) => { const p = f(t); return F(mix(p[0], mid_[0], 0.2 + 0.8 * k), mix(p[1], mid_[1], 0.2 + 0.8 * k), -0.0885); }, [0, 0.5, 1], at, RUBBER);
    for (let j = 1; j < 6; j++) { const y = mix(0.262, 0.366, j / 6); let a = 9, b = -9; for (const p of holes[0].map((p) => [mix(p[0], mid_[0], 0.2), mix(p[1], mid_[1], 0.2)])) if (Math.abs(p[1] - y) < 0.012) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); } if (b - a > 0.05) m.surf((s, w) => F(mix(a, b, s), y + 0.0015 * w, -0.082), lin(0, 1, 7), [-1, 1], TRIM); }
  };
  const hole = (P, slats) => {
    const per = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], to = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(0.48, p[2] / l); return [mix(p[0], o[0], k), mix(p[1], o[1], k)]; }, A = to(a), B = to(b), n = hi ? 6 : mid ? 2 : 1; for (let j = 0; j <= n; j++) { const t = j / n; per.push([mix(mix(A[0], p[0], t), mix(p[0], B[0], t), t), mix(mix(A[1], p[1], t), mix(p[1], B[1], t), t)]); } });
    const f = way([...per, per[0]]); if (hi) { hollow(f); return; } const mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length, n = hi ? 49 : mid ? 16 : 11;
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
if (!hi) across(-1.65, -1.578, 0.116, 0, RUBBER); else { // from close by: a groove, a point in front and as wide as the slot behind, sinks into the bonnet; there the dark mouth opens under the edge of a bare black panel
    const wide = (z) => mix(0.02, 0.112, ss(-1.825, -1.655, z)), edge = (x) => -1.645 + 0.012 * (1 - x * x), on = (x, z, l) => { const p = over(c, z, Math.abs(x)); return [x < 0 ? -p[0] : p[0], p[1] + l, p[2]]; }, sunk = (x, z) => 0.019 * ss(-1.795, -1.655, z) * (1 - ss(-1.63, -1.605, z)) * (1 - ss(wide(z) - 0.012, wide(z), Math.abs(x)));
    m.surf((u, z) => { const a = Math.abs(u), w = wide(z), x = (u < 0 ? -1 : 1) * (a > 1 ? mix(w, 0.23, a - 1) : a > 0.5 ? mix(w * 0.5, w - 0.012, Math.min(1, (a - 0.5) / 0.3)) + 0.012 * Math.max(0, (a - 0.8) / 0.2) : a * w); return on(x, z, 0.001 - sunk(x, z)); }, [-2, -1.6, -1.25, -1, -0.93, -0.87, -0.8, -0.5, -0.25, 0, 0.25, 0.5, 0.8, 0.87, 0.93, 1, 1.25, 1.6, 2], [-1.9, -1.815, -1.785, -1.755, -1.725, -1.695, -1.675, -1.655, -1.63, -1.605, -1.55, -1.48], PAINT);
    const W = (z) => mix(0.112, 0.121, (z + 1.645) / 0.066), xs = lin(-1, 1, 13); m.surf((x, t) => { const z = mix(edge(x), -1.579, t); return on(x * W(z), z, 0.0045); }, xs, [0, 0.5, 1], TRIM); m.surf((x, k) => { const z = edge(x); return on(x * W(z), z + 0.004 * (1 - k), mix(-0.02, 0.0045, k)); }, xs, [0, 1], RUBBER);
    m.surf((x, k) => on(x * 0.108, edge(x) + 0.01 - 0.02 * k, 0.003 - sunk(x * 0.108, edge(x) + 0.01 - 0.02 * k)), xs, [1, 0], RUBBER); } // the shadow under that edge
  m.mirrorX(() => {
    { const B = [[-0.16, 0.104], [0.02, 0.112], [0, 0.1], [-0.003, 0.09], [-0.16, 0.086]], ks = lin(0, 4, 5); m.surf((t, k) => { const q = 0.98 * t, i = clamp(Math.floor(k), 0, 3), g = k - i, o = 0.036 + 0.012 * ss(0.4, 0.62, q) - 0.028 * ss(0.8, 0.98, q), p = F(q, 0.15, 0), n0 = F(Math.min(q, 0.94), 0.15, 0), n1 = F(Math.min(q, 0.94), 0.15, 1), n = [p[0] + n1[0] - n0[0], 0, p[2] + n1[2] - n0[2]], w = mix(B[i][0], B[i + 1][0], g) + (i === 0 ? mix(0, o - 0.04, g) : i === 3 ? mix(o, 0, g) : o - (i === 1 ? mix(0.04, 0, g) : 0)); return [Math.max(0, p[0] + (n[0] - p[0]) * w), mix(B[i][1], B[i + 1][1], g), p[2] + (n[2] - p[2]) * w]; }, lin(0, 1, hi ? 29 : mid ? 10 : 8), ks, RUBBER); }
    // THE FOOT: the paint folds under, and the black beneath it, which in the middle is the mouth
    const n = hi ? 41 : mid ? 13 : 9, ts = lin(0, 1, n);
    const far = (q) => (hi ? 0.11 * (1 - ss(0.26, 0.42, q)) : 0); // how far the mouth goes in
    m.surf((t, k) => { const a = DARK(t); return F(a[0], mix(0.1, a[1], k), L - far(a[0])); }, ts, hi ? lin(0, 1, 6) : [0, 0.5, 1], RUBBER); if (hi) m.surf((t, k) => { const a = DARK(t); return F(a[0], a[1] + 0.001, L - far(a[0]) * k); }, ts, [0, 1], RUBBER + 0.25);
    if (hi) for (const y of [0.165, 0.195, 0.225]) m.surf((s, w) => { const q = s * mix(0.37, 0.27, (y - 0.165) / 0.06); return F(q, y + 0.002 * w, 0.012 - far(q)); }, lin(0, 1, 11), [-1, 1], TRIM);
    if (mid) m.surf((t, k) => { const a = DARK(t), b = FOLD(t); if (k <= 1) return F(mix(a[0], b[0], k), mix(a[1], b[1], k), L + mix(-0.002, 0.0005, k)); const u = k - 1; return F(b[0] + 0.014 * u * ss(0, 0.2, b[0]), b[1] + 0.045 * u, mix(L + 0.0005, 0.0005, ss(0, 1, u))); }, ts, hi ? [0, 0.5, 1, 1.25, 1.5, 1.75, 2] : [0, 1, 1.4, 2], PAINT);
    // the leaning opening at the corner
    hole([[0.375, 0.298, 0.03], [0.377, 0.372, 0.022], [0.588, 0.374, 0.05], [0.685, 0.243, 0.014]].reverse(), [0.275, 0.305, 0.335]);
    // THE HOLLOW IN FRONT OF THE WHEEL: the skin round it with a rounded lip, the wall behind the lip, black in front and paint at its foot, and the painted floor that comes up to the wheel
    { const G = (z, y, l) => { const p = Sd(z, c.hAt(z, y)); return [p[0] + gill(z, y) + l, p[1], p[2]]; }, n = hi ? 45 : mid ? 17 : 9, on = (t) => ss(0, 0.16, t) * (1 - ss(0.86, 1, t)), wall = (t, k) => { const e = RIM(t); return G(e[0], e[1], mix(0.0015 - 0.0045 * on(t), 0.001 - 0.006 * on(t) - deep(e[0], e[1]), k)); };
      band(G, RIM, n, 0, -1, PAINT, 0, hi ? [0, 0.04, 0.1, 0.3, 0.6, 1] : mid ? [0, 0.1, 0.5, 1] : [0, 1], (k, t) => 0.002 - on(t) * (hi ? 0.0055 * (1 - ss(0, 0.05, k)) : 0) + 0.0015 * on(t) * ss(0, 0.1, k) * (1 - ss(0.3, 1, k)), (t) => mix(0.082, 0.03, ss(0.62, 0.8, t)));
      m.surf(wall, lin(0, FOOT, hi ? 25 : mid ? 11 : 6), [0, 1], RUBBER); if (hi) m.surf(wall, lin(FOOT, 1, 13), [0, 1], PAINT);
      const floor = (y, k, l = 0) => { const z = mix(fore(y), -1.672, k); return G(z, y, 0.0025 - 0.003 * (1 - ss(0, 0.6, k)) * ss(0.225, 0.25, y) * (1 - ss(0.4, 0.45, y)) - deep(z, y) + l); }; m.surf((y, k) => floor(y, k), lin(0.209, 0.535, hi ? 19 : mid ? 9 : 5), lin(0, 1, hi ? 13 : mid ? 6 : 4), PAINT);
      m.surf((y, k) => floor(y, k * 0.17 * ss(0.236, 0.3, y) * (1 - ss(0.33, 0.405, y)), L * 0.5), lin(0.236, 0.405, hi ? 13 : 5), [0, 1], RUBBER); }
    // THE LAMP. a..b = from one line to another, k = 0..1 between them, h = how high it stands over the skin
    const g = hi ? 0 : mid ? 0.006 : 0.014, n1 = lin(0, 1, hi ? 40 : mid ? 14 : 9), h2 = hi ? [0, 0.5, 1] : [0, 1], lay = (a, b, ts, ks, h, slot) => m.surf((t, k) => { const p = a(t), q = b(t); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), (typeof h === 'function' ? h(k, t) : h) + g); }, ts, ks, slot);
    // the black frame, a round bead that falls to the glass inside; then the smoky dark, one glossy skin
    const bead = (k) => (hi ? mix(0.0035, 0.0105, ss(0, 0.3, k)) - 0.0035 * ss(0.62, 1, k) : 0.0075), ks = hi ? [0, 0.15, 0.3, 0.6, 0.8, 1] : [0, 1];
    lay(UP, BAR, n1, ks, bead, RUBBER + 0.25); lay(INNER, LOW, n1, ks.map((k) => 1 - k).reverse(), (k) => bead(1 - k), RUBBER + 0.25);
    const bowl = () => {
      // a piece inside the lamp: at(x, y) set back by d metres. It is turned so that its face looks out at the front
      const into = (x, y, d) => { const p = at(x, y); return [p[0], p[1], p[2] + d]; }, FWD = [0, 0.35, -1];
      const face = (f, as, bs, slot, look = FWD) => { const i = (as.length - 1) >> 1, j = (bs.length - 1) >> 1, o = f(as[i], bs[j]), a = f(as[i + 1], bs[j]).map((v, k) => v - o[k]), b = f(as[i], bs[j + 1]).map((v, k) => v - o[k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; return m.surf(f, as, n[0] * look[0] + n[1] * look[1] + n[2] * look[2] < 0 ? bs.slice().reverse() : bs, slot); };
      const mid2 = (A, B, k) => (t) => { const p = A(t), q = B(t); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }, end = (t) => Math.sqrt(Math.max(0, Math.sin(PI * clamp(t, 0, 1)))), deep = (t) => 0.018 + 0.092 * end(t); // 11 cm deep in the middle, shallow in its two points
      const N1 = lin(0, 1, 40);
      // its walls: from the inner edge of the frame straight back, the upper one looking down and the lower one up
      for (const [E, look] of [[BAR, [-0.4, -1, 0]], [INNER, [-0.4, 1, 0]]]) face((t, k) => { const p = E(t), q = lift(p[0], p[1], 0.0068), r = into(p[0], p[1], deep(t)); return q.map((v, i) => mix(v, r[i], k)); }, N1, [0, 0.12, 1], RUBBER + 0.2, look);
      // its floor, a little hollow itself, ribbed by fine steps as the real one
      face((t, k) => { const p = mid2(BAR, INNER, k)(t); return into(p[0], p[1], deep(t) + 0.012 * Math.sin(PI * k) * end(t)); }, N1, lin(0, 1, 7), TRIM);
      for (let i = 1; i < 11; i++) face((t, u) => { const p = mid2(BAR, INNER, 0.36 + i * 0.052 + 0.012 * u)(t), e = mix(0.46, 0.93, (t - 0.46) / 0.47); return into(p[0], p[1], deep(e) * (0.93 - 0.02 * i * 0.3) - 0.002); }, lin(0.46, 0.93, 13), [0, 1], TRIM + 0.35);
      // the rail of light: a piece of its own that stands free under the upper edge, a centimetre behind the frame, with a side you can see
      const F0 = 0.004, rail = (t, k, d) => { const p = mid2(BAR, BAR2, k)(t); return into(p[0], p[1], F0 + d); };
      face((t, k) => rail(t, mix(0.02, 1, k), 0), lin(0, 1, 34), [0, 0.5, 1], METAL + 0.2); face((t, k) => rail(t, 1, 0.02 * k * end(t)), lin(0, 1, 34), [0, 1], METAL + 0.3, [-0.4, -1, 0]);
      for (let i = 0; i < 34; i++) { const t = mix(0.03, 0.965, i / 33); face((u, k) => rail(t + 0.0155 * (u - 0.5), mix(0.2, 0.78, k), -0.0016), [0, 1], [0, 1], DRL); }
      // the reflector down the outside: bright, in steps, falling from the glass into the depth behind the round lens
      const cup = (t, k, d = 0) => { const p = STRIP(t), q = STRIP2(t); return into(mix(p[0], q[0], k), mix(p[1], q[1], k), mix(0.012, 0.072, Math.max(0, k) ** 0.8) + d); };
      face(cup, lin(0, 1, 23), [0, 0.3, 0.65, 1], METAL + 0.14); for (let i = 1; i < 15; i++) { const t = i / 15; face((u, k) => cup(t + 0.02 * (u - 0.5), k, -0.0022 - 0.003 * u), [0, 1], [0.04, 0.96], METAL + 0.05); }
      // the round lens: a barrel that comes up out of the floor, a silver ring, a ball of glass, and the burner far inside it. It looks at the road ahead and stands behind the skin all round
      const r0 = 0.0365, w = [0.1, 0.12, -1], l = Math.hypot(...w), W = w.map((v) => v / l), e1 = [-W[2], 0, W[0]].map((v, i, q) => v / Math.hypot(q[0], q[2])), e2 = [W[1] * e1[2] - W[2] * e1[1], W[2] * e1[0] - W[0] * e1[2], W[0] * e1[1] - W[1] * e1[0]]; let back = -9; for (let i = 0; i < 16; i++) { const A = (i * PI) / 8, x = EYE[0] + Math.cos(A) * 0.043, y = EYE[1] + Math.sin(A) * 0.043; back = Math.max(back, at(x, y)[2]); }
      const o = [EYE[0], EYE[1], back + 0.012], up2 = e2[1] < 0 ? -1 : 1, spin = (rows, slot) => { for (let i = 0; i < rows.length - 1; i++) { const [ra, da] = rows[i], [rb, db] = rows[i + 1], f = (A, k) => { const r = mix(ra, rb, k), d = mix(da, db, k); return o.map((v, j) => v + (e1[j] * Math.cos(A) + e2[j] * up2 * Math.sin(A)) * r + W[j] * d); }; const out = rb < ra - 1e-5 || Math.abs(da - db) < Math.abs(ra - rb) ? W : null, p = f(0, 0.5); face(f, lin(0, 2 * PI, 37), [0, 1], slot, out || p.map((v, j) => v - o[j])); } };
      spin([[r0 + 0.0065, -0.07], [r0 + 0.0065, 0]], TRIM + 0.3); spin([[r0 + 0.0065, 0], [r0 + 0.004, 0.003], [r0 + 0.001, 0.002], [r0, -0.004]], METAL + 0.1);
      const ball = (r) => -0.004 + 0.017 * Math.sqrt(Math.max(0, 1 - (r / r0) ** 2)); spin([1, 0.96, 0.86, 0.7, 0.5, 0.33].map((k) => [r0 * k, ball(r0 * k)]), LENS); spin([[r0 * 0.33, ball(r0 * 0.33)], [r0 * 0.16, ball(r0 * 0.16)], [0.0002, ball(0)]], HEAD + 0.1);
      lamps.head.push(o.map((v, j) => v + W[j] * 0.012));
    };
    if (!hi) {
    lay(BAR, INNER, n1, lin(0, 1, hi ? 9 : 3), 0.007, TRIM);
    // along the top and down to the point a slim dark rail, and on it a line of points of light. Under it nothing but the dark of the bowl
    lay(BAR, BAR2, lin(0, 1, hi ? 30 : mid ? 14 : 9), h2, hi ? (k) => 0.0085 + 0.0012 * Math.sin(PI * k) : 0.0105, METAL + 0.2); if (!hi) lay((t) => { const p = BAR(t), q = BAR2(t); return [mix(p[0], q[0], 0.25), mix(p[1], q[1], 0.25)]; }, (t) => { const p = BAR(t), q = BAR2(t); return [mix(p[0], q[0], 0.7), mix(p[1], q[1], 0.7)]; }, lin(0, 1, mid ? 14 : 9), [0, 1], 0.014, DRL);
    if (hi) { const on = (t, k, l) => { const p = BAR(t), q = BAR2(t); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), l); };
      for (let i = 0; i < 34; i++) { const t = mix(0.03, 0.965, i / 33); m.surf((u, k) => on(t + 0.0155 * (u - 0.5), mix(0.2, 0.78, k), 0.0112), [0, 1], [0, 1], DRL); }
      for (let i = 0; i < 27; i++) { const t = mix(0.47, 0.955, i / 26); m.surf((u, k) => on(t + 0.0095 * (u - 0.5) * (1 - 0.35 * k) + 0.004 * k, 0.96 + k * mix(0.34, 0.5, ss(0.5, 0.95, t)), 0.0098), [0, 1], [0, 1], METAL + 0.05); } }
    // the reflector down the outside: grey, its inner third darker and ribbed, cut off slanting. It gives no light of its own
    const part = (k) => (t) => { const p = STRIP(t), q = STRIP2(t); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }, S1 = part(0.66), n2 = lin(0, 1, hi ? 22 : mid ? 7 : 5);
    lay(S1, STRIP, n2, h2, hi ? (k) => 0.009 + 0.002 * Math.sin(PI * k) : 0.0095, METAL + 0.16); lay(STRIP2, S1, n2, [0, 1], hi ? 0.0088 : 0.009, METAL + 0.27);
    if (hi) for (let i = 1; i < 30; i++) { const t = i / 30; m.surf((u, k) => { const p = STRIP2(t + 0.012 * (u - 0.5)), q = S1(t + 0.012 * (u - 0.5)); return lift(mix(p[0], q[0], k), mix(p[1], q[1], k), 0.0094); }, [0, 1], [0, 0.9], METAL); }
    if (hi) { const foot = (t) => { const p = INNER(mix(0.5, 0.97, t)), q = BAR2(mix(0.5, 0.97, t)); return [mix(p[0], q[0], 0.1), mix(p[1], q[1], 0.1)]; }; band(lift, foot, 21, -0.0009, 0.0009, METAL, 0.0078); } // the step of the bowl along the foot of the lamp
    }
    // one black ball of glass in a fine silver ring, close under the bar; far inside it a small bright core
    if (hi) bowl(); else { const X = EYE[0], Y = EYE[1], o = lift(X, Y, 0.008 + g), a = lift(X + 0.02, Y, 0.008 + g), b = lift(X, Y + 0.02, 0.008 + g), e1 = a.map((v, i) => v - o[i]), l1 = Math.hypot(...e1); e1.forEach((v, i) => { e1[i] = v / l1; }); const e2 = b.map((v, i) => v - o[i]), d = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]; e2.forEach((v, i) => { e2[i] = v - d * e1[i]; }); const l2 = Math.hypot(...e2); e2.forEach((v, i) => { e2[i] /= l2; });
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
  const spare = hi ? 900 : 0, first = m.c; if (hi) { for (let i = 0; i < spare; i++) m.s.push(PAINT); m.room(spare, (P, N) => { for (let i = first; i < first + spare; i++) { P[i * 3 + 1] = 0.3; P[i * 3 + 2] = -1.5; N[i * 3 + 1] = 1; } }); } // room for the points along the edge of the hole for the lamp
  if (hi) m.room(0, (P, N) => {
    // the place of a point of the skin as [q, y]
    const back = (i) => { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; return z > Z0 + 5e-4 ? [QX + z - Z0, y] : [(QX * x) / Sd(Z0, c.hAt(Z0, y))[0], y]; };
    const inside = (G, x, y) => { let on = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) if (G[i][1] > y !== G[j][1] > y && x < ((G[j][0] - G[i][0]) * (y - G[i][1])) / (G[j][1] - G[i][1]) + G[i][0]) on = !on; return on; }, dark = Array.from({ length: 41 }, (_, i) => DARK(i / 40)).filter((p) => p[0] < 0.44), mouth = [...dark, [dark[dark.length - 1][0], 0], [-0.1, 0], [-0.1, dark[0][1]]];
    // the edge of the hole for the lamp: triangles that cross it are parted there
    const G = new Map(), E = new Map(), more = []; let next = first; const far = (i) => { let v = G.get(i); if (v === undefined) { v = P[i * 3 + 2] > -1.55 ? 9 : gap(Math.abs(P[i * 3]), P[i * 3 + 1]); G.set(i, v); } return v; };
    const part = (i, j) => { if (i > j) [i, j] = [j, i]; const key = i * 1e6 + j; let at = E.get(key); if (at !== undefined) return at; if (next >= first + spare) return i; let lo = 0, hi2 = 1; const inside = far(i) < 0; for (let s = 0; s < 14; s++) { const t = (lo + hi2) / 2, x = mix(P[i * 3], P[j * 3], t), y = mix(P[i * 3 + 1], P[j * 3 + 1], t); if (gap(Math.abs(x), y) < 0 === inside) lo = t; else hi2 = t; } at = next++; for (let s = 0; s < 3; s++) { P[at * 3 + s] = mix(P[i * 3 + s], P[j * 3 + s], lo); N[at * 3 + s] = mix(N[i * 3 + s], N[j * 3 + s], lo); } E.set(key, at); return at; };
    // what lies over a hole goes
    const I = m.i; let w = 0; for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], d = I[k + 2]; let go = false;
      if (k < tris && P[a * 3 + 2] < -1.9 && P[b * 3 + 2] < -1.9 && P[a * 3 + 1] < 0.45 && m.s[a] === PAINT) { const A = back(a), B = back(b), D = back(d); for (let i = 0; i <= 4 && !go; i++) for (let j = 0; j <= 4 - i && !go; j++) { const u = i / 4, v = j / 4, x = A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, y = A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v; go = [...holes, mouth].some((G) => inside(G, x, y)); } }
      if (k < tris && !go && m.s[a] === PAINT) go = [a, b, d].some((i) => Math.abs(P[i * 3]) < 0.125 && P[i * 3 + 2] > -1.795 && P[i * 3 + 2] < -1.585 && P[i * 3 + 1] > 0.6);
      if (k < tris && !go && m.s[a] === PAINT && [a, b, d].some((i) => P[i * 3 + 2] < -1.6 && Math.abs(P[i * 3]) > 0.48 && P[i * 3 + 1] > 0.45)) { const q = [a, b, d], v = q.map(far), n = (v[0] < 0) + (v[1] < 0) + (v[2] < 0); if (n === 3) go = true; else if (n) { go = true; const j = v.findIndex((e) => (e < 0) === (n === 1)), A = q[j], B = q[(j + 1) % 3], D = q[(j + 2) % 3], x = part(A, B), y = part(A, D); if (n === 1) more.push(x, B, D, x, D, y); else more.push(A, x, y); } }
      if (!go) { I[w] = a; I[w + 1] = b; I[w + 2] = d; w += 3; } } I.length = w; for (const i of more) I.push(i);
    // the light runs round the corner of the nose without a fold
    for (let i = 0, n = P.length / 3; i < n; i++) if (P[i * 3 + 2] < -1.93 && P[i * 3 + 1] < 0.465 && P[i * 3 + 1] > 0.15 && m.s[i] === PAINT && Math.abs(P[i * 3]) > 0.6) { const [q, y] = back(i), k = (1 - ss(0.02, 0.075, Math.abs(q - QX))) * (1 - ss(0.41, 0.462, y)); if (k <= 0) continue; const h = 0.05, a = F0(q - h, y), b = F0(q + h, y), u = F0(q, y - 0.02), v = F0(q, y + 0.02), A = b.map((e, j) => e - a[j]), B = v.map((e, j) => e - u[j]), g = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...g) * (g[0] < 0 ? -1 : 1), sx = Math.sign(P[i * 3]), o = [(g[0] / l) * sx, g[1] / l, g[2] / l], r = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; if (o[0] * r[0] + o[1] * r[1] + o[2] * r[2] < 0.75) continue; const t = o.map((e, j) => mix(r[j], e, k)), T = Math.hypot(...t); t.forEach((e, j) => { N[i * 3 + j] = e / T; }); }
  });
}
