// YORU 90, its side as it left the factory: full round hips with a plain rolled edge over each wheel, a door that sinks towards the hollow behind it, a black strip under the sill,
// one long teardrop of side glass with a post in it, a mirror on a painted arm, a flush handle.
import { mix, clamp, ss } from './tools.js';
import { round, wall, push, sheet, oval } from './cage.js';

const PAINT_ = 0, lin_ = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), { PI, sin, cos, sqrt, abs, min, max, hypot } = Math, TAU = PI * 2, ZY = [2, 1], SIDE = (x) => x > 0.45;
const way = (P, x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; return mix(P[i][1], P[i + 1][1], clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1)); };
/** a soft curve through a few points */
const curve = (P, k = 5) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; o.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); } o.push(P[P.length - 1]); return o; };

// ---------------------------------------------------------------- the openings over the wheels
// Seen from the side, from the middle of the wheel: a round top, a leg straight down in front; behind, the edge swings out into the sill or the bumper. r, then that swing
const WELL = [
  { z: -1.335, y: 0.322, r: 0.36, back: curve([[0.348, 0.092], [0.369, 0.02], [0.391, -0.04], [0.43, -0.092], [0.48, -0.122], [0.54, -0.14], [0.62, -0.158]], 3) },
  { z: 1.215, y: 0.322, r: 0.366, back: curve([[0.35, 0.107], [0.374, 0.05], [0.4, -0.004], [0.437, -0.05], [0.488, -0.082], [0.55, -0.098], [0.62, -0.104]], 3) },
];
/** an opening over a wheel: sawn out, its edge rolled in, dark behind */
export function arch({ sk, half, hi, mid, m, PAINT, RUBBER }, i, X) {
  const { z, y, r, back } = WELL[i], [bz, by] = back[0], a1 = Math.atan2(by, bz), n = hi ? 30 : mid ? 16 : 10, may = (x, h) => x > 0.45 && h < 0.86, B = hi ? back : back.filter((_, k) => k % 3 === 0);
  const top = Array.from({ length: n + 1 }, (_, k) => { const a = mix(PI, a1, k / n); return [cos(a) * r, sin(a) * r]; }), at = ([a, b]) => [z + a, y + b];
  let rim = sk.cut([[-r, -0.3], ...top, [bz, -0.3]].map(at), ZY, may).rim.filter(([p, q]) => { const c = (p[2] + q[2]) / 2 - z, h = (p[1] + q[1]) / 2 - y; return c < 0 || h > by; });
  for (let k = 0; k < B.length - 1; k++) { const [a, b] = [B[k], B[k + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), off = (p) => abs(((p[2] - z - a[0]) * (b[1] - a[1]) - (p[1] - y - a[1]) * (b[0] - a[0])) / l) < 2e-4;
    rim = rim.concat(sk.cut([a, b, [r - 0.02, b[1]], [r - 0.02, a[1]]].map(at), ZY, may).rim.filter(([p, q]) => off(p) && off(q))); }
  { const e = B[B.length - 1]; sk.cut([[r - 0.02, e[1]], e, [e[0], -0.3], [r - 0.02, -0.3]].map(at), ZY, may); }
  const lip = (p) => [p[0] - 0.022, p[1], p[2]], soft = (p) => { const a = p[2] - z, b = p[1] - y; if (a > 0 && b < by) { let u = [0, 1, 0], d = 9; for (let k = 0; k < back.length - 1; k++) { const s = back[k], t = back[k + 1], e = hypot((s[0] + t[0]) / 2 - a, (s[1] + t[1]) / 2 - b); if (e < d) { d = e; const l = hypot(t[0] - s[0], t[1] - s[1]); u = [0, (s[0] - t[0]) / l, (t[1] - s[1]) / l]; } } return u; } if (b < 0) return [0, 0, a < 0 ? 1 : -1]; const l = hypot(a, b) || 1; return [0, -b / l, -a / l]; };
  half.push(...wall(rim, lip, PAINT, soft), ...wall(push(rim, lip), (p) => [X, p[1], p[2]], RUBBER, soft));
  const O = [[-r, -0.17], ...top, ...B.map(([a, b]) => [a, max(b, -0.17)])], k = hi ? 1.012 : 1.05; m.mirrorX(() => m.surf((s, j) => { const f = clamp(Math.floor(j), 0, O.length - 2), p = [0, 1].map((n) => mix(O[f][n], O[f + 1][n], j - f)); return [X, y + p[1] * s * k, z + p[0] * s * k]; }, [0, 1], O.map((_, j) => j), RUBBER));
}

// ---------------------------------------------------------------- what is pressed into the flank
const HI = curve([[-0.62, 0.335], [-0.2, 0.378], [0.15, 0.432], [0.4, 0.475], [0.62, 0.502], [0.8, 0.506]], 9), LO = [[-0.62, 0.293], [0.8, 0.311]], DEEP = curve([[-0.62, 0], [-0.25, 0.004], [0.1, 0.009], [0.35, 0.018], [0.5, 0.031], [0.62, 0.048], [0.68, 0.056], [0.8, 0.06]], 7);
const END = (y) => 0.6 + 0.133 * sqrt(max(0, 1 - ((y - 0.406) / 0.1) ** 2)); // the round back edge of the hollow
/** how far the metal lies inside the smooth skin at (z, y): the door sinks towards the hollow, the wings stand out a little round the wheels, a dish behind the handle */
function dent(z, y) {
  let d = 0;
  if (z > -0.62 && z < 0.74 && y > 0.28 && y < 0.51) { const u = way(HI, z), l = way(LO, z), t = ss(0.5, 0.66, z), eu = mix((u - l) * 0.75, 0.022, t), el = mix((u - l) * 0.28, 0.022, t); d += way(DEEP, z) * ss(0, eu, u - y) * ss(0, el, y - l) * (z > 0.55 ? ss(0, 0.017, END(y) - z) : 1); }
  for (const w of WELL) { const a = z - w.z, b = y - w.y, e = (b > 0 ? hypot(a, b) : abs(a)) - w.r; if (e < 0.075 && y < 0.8) d -= 0.0055 * (1 - ss(-0.01, 0.07, e)); }
  { const e = hypot((z - 0.478) / 0.125, (y - 0.757) / 0.026); if (e < 1) d += 0.015 * ss(0, 0.55, 1 - e); }
  return d;
}
const grain = (z, y) => { if (y > 0.86 || y < 0.15) return 9; if (z > 0.54 && z < 0.76 && y > 0.285 && y < 0.525) return 0.05; if (hypot((z - 0.478) / 0.14, (y - 0.757) / 0.034) < 1) return 0.06; if (z > -0.62 && z < 0.56 && y > 0.28 && y < 0.51) return z > 0.15 ? 0.03 : 0.05;
  for (const w of WELL) { const a = z - w.z, b = y - w.y, e = (b > 0 ? hypot(a, b) : abs(a)) - w.r; if (e > -0.04 && e < 0.08) return 0.075; } return 9; };
/** press all that into the finished skin, before anything is sawn out of it: the skin is made finer where it has to bend, and its light is turned to suit */
export function form(sk, hi) {
  // first along the hollow's own lines, so that its edges are edges and not teeth
  if (hi) { const Z = [-0.62, -0.4, -0.2, 0, 0.15, 0.4, 0.62, 0.74], f = (t) => (z) => mix(way(LO, z), way(HI, z), t); for (const t of [0, 0.14, 0.28, 0.46, 0.66, 0.86]) sk.cut([...Z.map((z) => [z, f(t)(z)]), ...Z.map((z) => [z, way(HI, z)]).reverse()], ZY, SIDE, PAINT_); for (const d of [0, 0.0045, 0.0085, 0.0125, 0.017]) sk.cut([[0.5, 0.309], ...Array.from({ length: 15 }, (_, i) => 0.3075 + (i / 14) * 0.197).map((y) => [END(y) - d, y]), [0.5, 0.503]], ZY, SIDE, PAINT_); }
  if (hi) for (const e of [1, 0.86, 0.72, 0.58, 0.45]) sk.cut(oval(0.478, 0.757, 0.125 * e, 0.026 * e, 0, 22), ZY, (x, y) => x > 0.6 && y < 0.86, PAINT_);
  if (hi) for (const w of WELL) for (const e of [0.03, 0.072]) { const r = w.r + e; sk.cut([[w.z - r, -0.1], ...lin_(PI, 0, 18).map((a) => [w.z + cos(a) * r, w.y + sin(a) * r]), [w.z + r, -0.1]], ZY, (x, y) => x > 0.6 && y < 0.86, PAINT_); }
  let T = sk.t; const M = new Map(), mine = (p) => p[0] > 0.6 && p[3] > 0.25, half = (a, b) => { let g = M.get(a); if (!g) M.set(a, (g = new Map())); let r = g.get(b); if (r === undefined) { r = null; if (mine(a) && mine(b)) { const c = a.map((v, i) => (v + b[i]) / 2), l = hypot(a[1] - b[1], (a[2] - b[2]) * (c[2] < 0.54 && c[2] > -0.62 && c[1] < 0.51 ? 0.4 : 1)), G = (p) => grain(p[2], p[1]), w = [0.25, 0.75].map((t) => grain(mix(a[2], b[2], t), mix(a[1], b[1], t))); if (l > min(G(a), G(b), G(c), ...w) * (hi ? 1 : 2.6)) { const n = hypot(c[3], c[4], c[5]); r = [c[0], c[1], c[2], c[3] / n, c[4] / n, c[5] / n]; } } g.set(b, r); if (!M.has(b)) M.set(b, new Map()); M.get(b).set(a, r); } return r; };
  for (let k = 0; k < 7; k++) { const N = []; let any = 0; for (const t of T) { const [a, b, c, s] = t, e = half(a, b), f = half(b, c), g = half(c, a), n = !!e + !!f + !!g; if (!n) { N.push(t); continue; } any = 1;
    if (n === 3) N.push([a, e, g, s], [e, b, f, s], [g, f, c, s], [e, f, g, s]); else { const [p, q, r, x, y] = n === 1 ? (e ? [a, b, c, e] : f ? [b, c, a, f] : [c, a, b, g]) : !g ? [a, b, c, e, f] : !e ? [b, c, a, f, g] : [c, a, b, g, e]; if (n === 1) N.push([p, x, r, s], [x, q, r, s]); else N.push([x, q, y, s], [p, x, y, s], [p, y, r, s]); } } T = N; if (!any) break; }
  const W = new Map(), h = 0.002, to = (p) => { let r = W.get(p); if (!r) { r = p; if (mine(p)) { const z = p[2], y = p[1], d = dent(z, y), dy = (dent(z, y + h) - dent(z, y - h)) / (2 * h), dz = (dent(z + h, y) - dent(z - h, y)) / (2 * h); if (d || dy || dz) { const n = [p[3], p[4] + p[3] * dy, p[5] + p[3] * dz], l = hypot(...n); r = [p[0] - d, y, z, n[0] / l, n[1] / l, n[2] / l]; } } W.set(p, r); } return r; };
  sk.t = sk.all = T.map(([a, b, c, s]) => [to(a), to(b), to(c), s]); sk.bins = {};
}

/** the black in the hollow, the black under the sill, the post in the glass, handle and mirror */
export function side({ sk, half, at, m, hi, mid, lin, PAINT, TRIM, RUBBER, LENS, METAL, BLUE }) {
  sk.cut([[-1.1, 0.1], [0.422, 0.1], [0.422, 0.203], [-1.1, 0.193]], ZY, (x) => x > 0.5, TRIM); sk.cut([[0.422, 0.1], [0.95, 0.1], [0.95, 0.226], [0.422, 0.218]], ZY, (x) => x > 0.5, TRIM);
  m.mirrorX(() => m.surf((z, t) => { const p = at(0, 1, 0.185, z) || [0.83]; return [p[0] - 0.012 - 0.03 * t, mix(0.187, 0.182 - 0.026 * ss(-0.845, -0.7, z) - 0.012 * ss(0.3, 0.8, z), t), z]; }, lin(-0.845, 0.85, hi ? 14 : 5), [0, 1], TRIM));
  if (!mid) return;
  { const ys = lin(0.342, 0.482, hi ? 9 : 5), P = ys.map((y) => [END(y) - 0.0055, y]); sk.cut([[0.656, 0.356], ...P, [0.646, 0.47]], ZY, SIDE, RUBBER); }
  const patch = (Z, y0, y1, slot, n) => { const G = Z.map((z) => lin(0, 1, n).map((t) => { const y = mix(y0(z), y1(z), t), o = at(0, 1, y, z); return [o[0] + o[3] * 0.003, o[1] + o[4] * 0.003, o[2]]; })); half.push(...sheet(G, slot)); };
  patch([0.592, 0.623, 0.654], () => 0.925, (z) => mix(1.164, 1.137, (z - 0.592) / 0.062), RUBBER, 9); // the post
  patch(lin(-0.47, -0.268, 6), (z) => mix(0.89, 0.898, (z + 0.47) / 0.202), (z) => mix(0.9, 1.013, (z + 0.47) / 0.202), RUBBER, 5); // the black corner behind the mirror
  m.mirrorX(() => {
    // the small lamp on the flank: amber ahead of the front wheel (the red one behind is drawn with the bumper)
    for (const [z, y, w, h, slot] of [[-1.774, 0.486, 0.062, 0.022, BLUE]]) for (const [k, up, s] of hi ? [[1.09, 0.0012, RUBBER], [1, 0.006, slot]] : [[1, 0.004, slot]]) m.surf((r, a) => { const c = cos(a), n = sin(a), f = (abs(c) ** 3.6 + abs(n) ** 3.6) ** (-1 / 3.6) * r * k, Z = z + w * f * c, Y = y + h * f * n, o = at(0, 1, Y, Z), e = up * sqrt(max(0, 1 - r ** 6)) + 0.0006; return [o[0] + o[3] * e, o[1] + o[4] * e, o[2] + o[5] * e]; }, hi ? [0.001, 0.6, 0.86, 0.96, 1] : [0.001, 1], lin(0, TAU, hi ? 25 : 9), s);
    // the mirror: a pod swept back, its glass flat, on an arm of its own that grows out of the door
    const E = (u) => (u <= 0 || u >= 1 ? 0.02 : (1 - abs(2 * u - 1) ** 5) ** 0.42), zr = (u) => mix(-0.335, -0.25, u), y0 = (u) => 0.936 + 0.006 * u;
    m.surf((u, k) => { const c = [sin(k), 0.1 + 0.9 * cos(k)]; return [mix(0.782, 0.958, u), y0(u) + c[0] * 0.057 * E(u), zr(u) - c[1] * mix(0.105, 0.07, u) * (0.35 + 0.65 * E(u))]; }, hi ? [0, 0.008, 0.04, 0.11, 0.25, 0.5, 0.75, 0.89, 0.96, 0.992, 1] : [0, 0.05, 0.3, 0.7, 0.95, 1], lin(1.72, -1.72, hi ? 14 : 6), PAINT);
    for (const [e, d, slot] of [[0.0568, 0.002, TRIM], [0.049, 0.0035, LENS]]) m.surf((u, t) => [mix(0.87 - e * 1.55, 0.87 + e * 1.55, u), y0(u) + t * e * E(u), zr(mix(0.5 - e * 8.7, 0.5 + e * 8.7, u)) + d], hi ? [0.008, 0.04, 0.11, 0.25, 0.5, 0.75, 0.89, 0.96, 0.992] : [0.05, 0.5, 0.95], [-1, 0, 1], slot);
    m.tube([[0.862, 0.905, -0.375, 0.04, 0.03], [0.85, 0.872, -0.348, 0.026, 0.034], [0.85, 0.842, -0.318, 0.018, 0.036], [0.854, 0.815, -0.29, 0.008, 0.022]], PAINT, hi ? 7 : 3, hi ? 10 : 5);
    if (!hi) return;
    // the handle: a flush pull over a dish, the lock at its back end
    const x = (z, y) => at(0, 1, y, z)[0], x0 = x(0.35, 0.757), x1 = x(0.606, 0.757); m.surf((z, a) => { const e = clamp((z - 0.352) / 0.252, 0, 1), w = min(1, sin(PI * e) * 2.4) ** 0.6, X = mix(x0, x1, e); return [X - 0.004 + 0.011 * w * max(0, cos(a)), mix(0.768, 0.764, e) + 0.0125 * w * sin(a), z]; }, lin(0.352, 0.604, 15), lin(-1.7, 1.7, 7), PAINT);
    m.surf((z, t) => [x(z, 0.75) + 0.0015, 0.749 + t * 0.0055 * sqrt(max(0, 1 - ((z - 0.471) / 0.0595) ** 4)), z], lin(0.412, 0.53, 9), [-1, 1], RUBBER); m.ball(x(0.585, 0.766) + 0.006, 0.766, 0.585, 0.003, 0.007, 0.007, METAL, 8, 5);
  });
}

/** the cuts of the door, y and z: the front one bows forward, the back one bulges at the handle and sweeps in ahead of the hollow. And the two cuts down through the sill */
export const DOOR = [[[0.888, -0.53], [0.83, -0.6], [0.76, -0.652], [0.66, -0.678], [0.56, -0.676], [0.46, -0.656], [0.37, -0.622], [0.299, -0.592]], [[0.916, 0.592], [0.86, 0.628], [0.79, 0.664], [0.682, 0.684], [0.562, 0.664], [0.431, 0.613], [0.355, 0.556], [0.322, 0.515], [0.307, 0.46]], [[0.307, 0.46], [0.302, 0], [0.299, -0.592]], [[0.299, -0.592], [0.194, -0.588]], [[0.306, 0.422], [0.204, 0.422]]].map((p) => curve(p, 2));

// ---------------------------------------------------------------- the wheel: five broad flat spokes that flow into a wide hub, a big plain cap over it, a round window between each two
const RIMR = 0.948; // the bright rim against the tyre's own foot: the tyre's wall stands over the rest
export function dish({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER }) {
  const R = rr * RIMR, fine = q > 0.7, r0 = R * 0.455, r1 = R * 0.925, face = (r) => h - 0.012 - 0.011 * sin(PI * clamp((r - R * 0.3) / (R * 0.7), 0, 1)), win = (r) => { const s = clamp((r - r0) / ((r1 - r0) * 0.62), 0, 1); return 0.415 * sqrt(max(0, 1 - (1 - s) ** 2)) * (r > r0 ? 1 : 0); };
  lathe([[h + 0.004, R + 0.004], [h + 0.0085, R - 0.001], [h + 0.0075, R - 0.006], [h - 0.004, R - 0.01], [h - 0.0105, r1], [h - 0.05, r1 - 0.004]], RIM);
  if (fine) lathe([[h - 0.056, R * 0.885], [h - 0.05, R * 0.873], [h - 0.05, R * 0.858], [h - 0.062, R * 0.85]], RIM); // the step inside the rim, seen through the windows
  lathe([[h - 0.069, R * 0.91], [h - 0.069, R * 0.8]], TRIM); lathe([[h - 0.069, R * 0.8], [h - 0.0685, R * 0.44]], METAL); lathe([[h - 0.068, R * 0.44], [h - 0.066, 0.001]], RUBBER); // the disc
  const T = fine ? [R * 0.3, r0 * 0.985, r0 + 0.0015, r0 + 0.006, r0 + 0.014, r0 + 0.026, r0 + 0.042, r0 + 0.058, r1 - 0.012, r1 + 0.001] : [R * 0.3, r0, r0 + 0.012, r0 + 0.04, r1];
  for (let k = 0; k < 5; k++) {
    const a0 = (k / 5) * TAU, f = (r, v) => { const w = PI / 5 - win(r) + (r > r1 - 0.002 ? 0.05 : 0), a = a0 + v * w; return [face(r) - 0.004 * abs(v) ** 6 * (r > r0 ? 1 : 0), cos(a) * r, sin(a) * r]; };
    m.surf(f, T, fine ? [-1, -0.88, -0.4, 0, 0.4, 0.88, 1] : [-1, 0, 1], RIM);
    if (q > 0.5) for (const v of [-1, 1]) m.surf((r, e) => { const p = f(r, v); return [p[0] - 0.042 * e, p[1], p[2]]; }, T.slice(fine ? 2 : 1), [0, 1], RIM);
  }
  const c = R * 0.335; lathe([[h - 0.02, c + 0.003], [h - 0.004, c], [h + 0.001, c - 0.006], [h + 0.004, c * 0.6], [h + 0.005, 0.0005]], RIM); if (fine) lathe([[face(c) + 0.0012, c + 0.002], [face(c) + 0.0012, c]], TRIM); // the cap, no mark on it
}
dish.bed = 2; // the barrel is dark
dish.tyre = (h, r, rr) => { const R = rr * RIMR; return [[-h, rr], [-h - 0.004, rr + 0.02], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.02, r - 0.005], [h - 0.004, r - 0.019], [h + 0.005, r - 0.036], [h + 0.0085, rr + 0.012], [h + 0.0085, R + 0.012], [h + 0.0045, R + 0.002], [h - 0.01, R]]; };
