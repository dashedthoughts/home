// YORU 90, its side as it left the factory: full round hips with a plain rolled edge over each wheel, a door that sinks towards the hollow behind it, a black strip under the sill,
// one long teardrop of side glass with a post in it, a mirror on a painted arm, a flush handle.
import { mix, clamp, ss } from './tools.js';
import { round, wall, push, sheet, oval } from './cage.js';
import { widen, fine, skirt, duct } from './yoru-kit-side.js';

const PAINT_ = 0, lin_ = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), { PI, sin, cos, sqrt, abs, min, max, hypot } = Math, TAU = PI * 2, ZY = [2, 1], SIDE = (x) => x > 0.45;
const way = (P, x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; return mix(P[i][1], P[i + 1][1], clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1)); };
/** a soft curve through a few points */
const curve = (P, k = 5) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; o.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); } o.push(P[P.length - 1]); return o; };

// ---------------------------------------------------------------- the openings over the wheels
// Seen from the side, from the middle of the wheel: a round top, a leg straight down in front; behind, the edge swings out into the sill or the bumper. r, then that swing
const WELL = [
  { z: -1.335, y: 0.322, r: 0.35, back: curve([[0.338, 0.0909], [0.346, 0.03], [0.35, -0.03], [0.353, -0.09], [0.357, -0.15], [0.362, -0.2]], 3) },
  { z: 1.215, y: 0.322, r: 0.354, back: curve([[0.342, 0.0914], [0.351, 0.03], [0.357, -0.03], [0.364, -0.08], [0.374, -0.13], [0.386, -0.18]], 3) },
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
  half.push(...wall(rim, lip, PAINT + 0.22, soft), ...wall(push(rim, lip), (p) => [X, p[1], p[2]], RUBBER, soft));
  const O = [[-r, -0.17], ...top, ...B.map(([a, b]) => [a, max(b, -0.17)])], k = i ? 1.13 : 1.06; m.mirrorX(() => m.surf((s, j) => { const f = clamp(Math.floor(j), 0, O.length - 2), p = [0, 1].map((n) => mix(O[f][n], O[f + 1][n], j - f)); return [X, y + p[1] * s * k, z + p[0] * s * k]; }, [0, 1], O.map((_, j) => j), RUBBER));
}

// ---------------------------------------------------------------- what is pressed into the flank
const HI = curve([[-0.62, 0.335], [-0.2, 0.378], [0.15, 0.432], [0.4, 0.489], [0.62, 0.545], [0.8, 0.562]], 9), LO = [[-0.62, 0.293], [0.8, 0.311]], DEEP = curve([[-0.62, 0], [-0.25, 0.004], [0.1, 0.009], [0.35, 0.018], [0.5, 0.031], [0.62, 0.05], [0.68, 0.062], [0.8, 0.07]], 7);
const END = (y) => 0.6 + 0.133 * sqrt(max(0, 1 - ((y - 0.434) / 0.128) ** 2)); // the round back edge of the hollow
/** how far the metal lies inside the smooth skin at (z, y): the door sinks towards the hollow, the wings stand out a little round the wheels, a dish behind the handle */
function dent(z, y) {
  let d = 0;
  if (z > -0.62 && z < 0.74 && y > 0.28 && y < 0.567) { const u = way(HI, z), l = way(LO, z), t = ss(0.5, 0.66, z), eu = mix((u - l) * 0.75, 0.022, t), el = mix((u - l) * 0.28, 0.022, t); d += way(DEEP, z) * ss(0, eu, u - y) * ss(0, el, y - l) * (z > 0.55 ? ss(0, 0.017, END(y) - z) : 1); }
  for (const w of WELL) { const a = z - w.z, b = y - w.y, e = (b > 0 ? hypot(a, b) : abs(a)) - w.r; if (e < 0.075 && y < 0.8) d -= 0.0055 * (1 - ss(-0.01, 0.07, e)); }
  { const e = hypot((z - 0.478) / 0.125, (y - 0.757) / 0.026); if (e < 1) d += 0.015 * ss(0, 0.55, 1 - e); }
  return d;
}
const grain = (z, y) => { if (y > 0.86 || y < 0.15) return 9; if (z > 0.54 && z < 0.76 && y > 0.285 && y < 0.585) return 0.05; if (hypot((z - 0.478) / 0.14, (y - 0.757) / 0.034) < 1) return 0.06; if (z > -0.62 && z < 0.56 && y > 0.28 && y < 0.567) return z > 0.15 ? 0.03 : 0.05;
  for (const w of WELL) { const a = z - w.z, b = y - w.y, e = (b > 0 ? hypot(a, b) : abs(a)) - w.r; if (e > -0.04 && e < 0.08) return 0.06; } return 9; };
/** the same triangles, made smaller wherever they are longer than grain(z, y) */
function finer(T, grain, mine, hi) {
  const M = new Map(), half = (a, b) => { let g = M.get(a); if (!g) M.set(a, (g = new Map())); let r = g.get(b); if (r === undefined) { r = null; if (mine(a) && mine(b)) { const c = a.map((v, i) => (v + b[i]) / 2), l = hypot(a[1] - b[1], (a[2] - b[2]) * (c[2] < 0.54 && c[2] > -0.62 && c[1] < 0.51 ? 0.4 : 1)), G = (p) => grain(p[2], p[1]), w = [0.25, 0.75].map((t) => grain(mix(a[2], b[2], t), mix(a[1], b[1], t))); if (l > min(G(a), G(b), G(c), ...w) * (hi ? 1 : 2.6)) { const n = hypot(c[3], c[4], c[5]); r = [c[0], c[1], c[2], c[3] / n, c[4] / n, c[5] / n]; } } g.set(b, r); if (!M.has(b)) M.set(b, new Map()); M.get(b).set(a, r); } return r; };
  for (let k = 0; k < 7; k++) { const N = []; let any = 0; for (const t of T) { const [a, b, c, s] = t, e = half(a, b), f = half(b, c), g = half(c, a), n = !!e + !!f + !!g; if (!n) { N.push(t); continue; } any = 1;
    if (n === 3) N.push([a, e, g, s], [e, b, f, s], [g, f, c, s], [e, f, g, s]); else { const [p, q, r, x, y] = n === 1 ? (e ? [a, b, c, e] : f ? [b, c, a, f] : [c, a, b, g]) : !g ? [a, b, c, e, f] : !e ? [b, c, a, f, g] : [c, a, b, g, e]; if (n === 1) N.push([p, x, r, s], [x, q, r, s]); else N.push([x, q, y, s], [p, x, y, s], [p, y, r, s]); } } T = N; if (!any) break; }
  return T;
}
/** press all that into the finished skin, before anything is sawn out of it: the skin is made finer where it has to bend, and its light is turned to suit */
export function form(sk, hi) {
  sk.t = finer(sk.t, fine, (p) => p[0] > 0.5 && p[3] > 0.02, hi); widen(sk); // the back wings first, while every point is still shared
  // first along the hollow's own lines, so that its edges are edges and not teeth
  if (hi) { const Z = [-0.62, -0.4, -0.2, 0, 0.15, 0.4, 0.62, 0.74], f = (t) => (z) => mix(way(LO, z), way(HI, z), t); for (const t of [0, 0.14, 0.28, 0.46, 0.66, 0.86]) sk.cut([...Z.map((z) => [z, f(t)(z)]), ...Z.map((z) => [z, way(HI, z)]).reverse()], ZY, SIDE, PAINT_); for (const d of [0, 0.0045, 0.0085, 0.0125, 0.017]) sk.cut([[0.5, 0.309], ...Array.from({ length: 15 }, (_, i) => 0.3075 + (i / 14) * 0.2535).map((y) => [END(y) - d, y]), [0.5, 0.56]], ZY, SIDE, PAINT_); }
  if (hi) for (const e of [1, 0.86, 0.72, 0.58, 0.45]) sk.cut(oval(0.478, 0.757, 0.125 * e, 0.026 * e, 0, 22), ZY, (x, y) => x > 0.6 && y < 0.86, PAINT_);
  if (hi) for (const w of WELL) for (const e of [0.03, 0.072]) { const r = w.r + e; sk.cut([[w.z - r, -0.1], ...lin_(PI, 0, 18).map((a) => [w.z + cos(a) * r, w.y + sin(a) * r]), [w.z + r, -0.1]], ZY, (x, y) => x > 0.6 && y < 0.86, PAINT_); }
  const mine = (p) => p[0] > 0.6 && p[3] > 0.2, T = finer(sk.t, grain, mine, hi);
  const W = new Map(), h = 0.002, to = (p) => { let r = W.get(p); if (!r) { r = p; if (mine(p)) { const z = p[2], y = p[1], d = dent(z, y), dy = (dent(z, y + h) - dent(z, y - h)) / (2 * h), dz = (dent(z + h, y) - dent(z - h, y)) / (2 * h); if (d || dy || dz) { const n = [p[3], p[4] + p[3] * dy, p[5] + p[3] * dz], l = hypot(...n); r = [p[0] - d, y, z, n[0] / l, n[1] / l, n[2] / l]; } } W.set(p, r); } return r; };
  sk.t = sk.all = T.map(([a, b, c, s]) => [to(a), to(b), to(c), s]); sk.bins = {};
}

/** the black in the hollow, the black under the sill, the post in the glass, handle and mirror */
export function side({ sk, half, at, m, hi, mid, lin, PAINT, TRIM, RUBBER, RIM, METAL, THREE }) {
  sk.cut([[-1.1, 0.1], [0.422, 0.1], [0.422, 0.203], [-1.1, 0.193]], ZY, (x) => x > 0.5, TRIM); sk.cut([[0.422, 0.1], [0.95, 0.1], [0.95, 0.226], [0.422, 0.218]], ZY, (x) => x > 0.5, TRIM);
  m.mirrorX(() => m.surf((z, t) => { const p = at(0, 1, 0.185, z) || [0.83]; return [p[0] - 0.012 - 0.03 * t, mix(0.187, 0.182 - 0.026 * ss(-0.845, -0.7, z) - 0.012 * ss(0.3, 0.8, z), t), z]; }, lin(-0.845, 0.85, hi ? 14 : 5), [0, 1], TRIM));
  skirt({ m, hi, mid, lin, PAINT, TRIM, RUBBER, THREE }, at);
  if (!mid) return;
  duct({ sk, half, m, hi, lin, PAINT, TRIM, RUBBER }, END);
  const patch = (Z, y0, y1, slot, n) => { const G = Z.map((z) => lin(0, 1, n).map((t) => { const y = mix(y0(z), y1(z), t), o = at(0, 1, y, z); return [o[0] + o[3] * 0.003, o[1] + o[4] * 0.003, o[2]]; })); half.push(...sheet(G, slot)); };
  patch([0.592, 0.623, 0.654], () => 0.925, (z) => mix(1.164, 1.137, (z - 0.592) / 0.062), RUBBER, 9); // the post
  patch(lin(-0.47, -0.268, 6), (z) => mix(0.89, 0.898, (z + 0.47) / 0.202), (z) => mix(0.9, 1.013, (z + 0.47) / 0.202), RUBBER, 5); // the black corner behind the mirror
  m.mirrorX(() => {
    // the mirror: a pod swept back, its glass flat, on an arm of its own that grows out of the door
    const E = (u) => (u <= 0 || u >= 1 ? 0.02 : (1 - abs(2 * u - 1) ** 5) ** 0.42), zr = (u) => mix(-0.335, -0.25, u), y0 = (u) => 0.936 + 0.006 * u;
    m.surf((u, k) => { const c = [sin(k), 0.1 + 0.9 * cos(k)]; return [mix(0.8, 0.984, u), y0(u) + c[0] * 0.046 * E(u), zr(u) - c[1] * mix(0.105, 0.07, u) * (0.35 + 0.65 * E(u))]; }, hi ? [0, 0.008, 0.04, 0.11, 0.25, 0.5, 0.75, 0.89, 0.96, 0.992, 1] : [0, 0.05, 0.3, 0.7, 0.95, 1], lin(1.72, -1.72, hi ? 14 : 6), PAINT);
    for (const [e, d, slot] of [[0.0568, 0.002, TRIM], [0.052, 0.0035, RIM]]) m.surf((u, t) => [mix(0.892 - e * 1.6, 0.892 + e * 1.6, u), y0(u) + t * e * 0.8 * E(u), zr(mix(0.5 - e * 8.7, 0.5 + e * 8.7, u)) + d], hi ? [0.008, 0.04, 0.11, 0.25, 0.5, 0.75, 0.89, 0.96, 0.992] : [0.05, 0.5, 0.95], [-1, 0, 1], slot);
    m.tube([[0.87, 0.93, -0.36, 0.034, 0.03], [0.835, 0.905, -0.362, 0.024, 0.04], [0.79, 0.888, -0.37, 0.022, 0.05], [0.74, 0.876, -0.38, 0.02, 0.055]], PAINT, hi ? 7 : 3, hi ? 10 : 5);
    if (!hi) return;
    // the handle: a flush pull over a dish, the lock at its back end
    const x = (z, y) => at(0, 1, y, z)[0], x0 = x(0.35, 0.757), x1 = x(0.606, 0.757); m.surf((z, a) => { const e = clamp((z - 0.352) / 0.252, 0, 1), w = min(1, sin(PI * e) * 2.4) ** 0.6, X = mix(x0, x1, e); return [X - 0.004 + 0.011 * w * max(0, cos(a)), mix(0.768, 0.764, e) + 0.0125 * w * sin(a), z]; }, lin(0.352, 0.604, 15), lin(-1.7, 1.7, 7), PAINT);
    m.surf((z, t) => [x(z, 0.75) + 0.0015, 0.749 + t * 0.0055 * sqrt(max(0, 1 - ((z - 0.471) / 0.0595) ** 4)), z], lin(0.412, 0.53, 9), [-1, 1], RUBBER); m.ball(x(0.585, 0.766) + 0.006, 0.766, 0.585, 0.003, 0.007, 0.007, METAL, 8, 5);
  });
}

/** the cuts of the door, y and z: the front one bows forward, the back one bulges at the handle and sweeps in ahead of the hollow */
export const DOOR = [[[0.888, -0.53], [0.83, -0.6], [0.76, -0.652], [0.66, -0.678], [0.56, -0.676], [0.46, -0.656], [0.37, -0.622], [0.299, -0.592]], [[0.916, 0.592], [0.86, 0.628], [0.79, 0.664], [0.682, 0.684], [0.562, 0.664], [0.431, 0.613], [0.355, 0.556], [0.322, 0.515], [0.307, 0.46]], [[0.307, 0.46], [0.302, 0], [0.299, -0.592]]].map((p) => curve(p, 2));
