// YORU 90, the wide kit seen from behind: hips that swell out of the body, a deep bumper with a vent in each corner, a black diffuser with four fins, one big pipe on the left, a wide wing on two plates.
import { ss, mix } from './tools.js';
import { round, wall, push } from './cage.js';

const { PI, sin, cos, sqrt, max, min, hypot } = Math, TAU = PI * 2, XY = [0, 1], ZR = 1.215, WY = 0.322, BACK = (x, y, z) => z > 1.9;
/** how far the hip stands out over the plain body: fullest over the wheel, gone about 0.35 further on */
export const hip = (x, y, z) => 0.07 * (1 - ss(0.39, 0.8, hypot((z - ZR) * (z > ZR ? 0.98 : 1.06), (y - WY) * (y > WY ? 1 : 0.55)))) * (1 - ss(0.6, 1.0, y)) * ss(0.4, 0.6, x);
let own = 1; // 0 when the skin that comes in is wide already (the sides of the kit push both wings out themselves)
const low = (z) => (z < 1.76 ? 0.055 * ss(1.5, 1.76, z) : mix(0.055, 0.112, min(1, (z - 1.76) / 0.3))); // how much deeper the bumper hangs than the plain one
const to = (p) => { const [x, y, z] = p, k = ss(1.72, 2.02, z), t = 1 - ss(0.3, 0.54, y); return [x + own * hip(x, y, z) + 0.012 * k * t * ss(0.4, 0.62, x), y - low(z) * t, z + 0.03 * k * t]; };

/** more points where the hips are to swell: every long edge there is halved, on both its sides alike */
export function ready(sk, hi, mid) {
  own = (sk.at(0, 1, 0.72, ZR)?.[0] ?? 0) > 0.94 ? 0 : 1; if (!own) return;
  const near = (p) => p[0] > 0.45 && p[1] < 1.02 && p[2] > 0.5 && p[2] < 2.1;
  for (const L of hi ? [0.16, 0.09, 0.06] : mid ? [0.16, 0.11] : []) {
    const M = new Map(), id = new Map(), at = new Map(), n = (p) => { let k = id.get(p); if (k == null) { const s = `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`; k = at.get(s); if (k == null) at.set(s, (k = at.size)); id.set(p, k); } return k; };
    const half = (p, q) => { if ((!near(p) && !near(q)) || hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < L) return null; const a = n(p), b = n(q), k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = M.get(k); if (!m) { m = p.map((v, i) => (v + q[i]) / 2); let g = 0, h = 0; for (let i = 0; i < 3; i++) { g += (m[i] - p[i]) * p[3 + i]; h += (m[i] - q[i]) * q[3 + i]; } for (let i = 0; i < 3; i++) m[i] -= p[2] > 1.6 || q[2] > 1.6 ? 0 : (g * p[3 + i] + h * q[3 + i]) * 0.25; const l = hypot(m[3], m[4], m[5]) || 1; for (let i = 3; i < 6; i++) m[i] /= l; M.set(k, m); } return m; };
    const o = []; for (const t of sk.t) { let [p, q, r, s] = t, a = half(p, q), b = half(q, r), d = half(r, p); const k = !!a + !!b + !!d; if (!k) { o.push(t); continue; } if (k === 3) { o.push([p, a, d, s], [a, q, b, s], [d, b, r, s], [a, b, d, s]); continue; }
      while (!(a && (k === 1 || b))) [p, q, r, a, b, d] = [q, r, p, b, d, a]; if (k === 1) o.push([p, a, r, s], [a, q, r, s]); else o.push([a, q, b, s], [p, a, b, s], [p, b, r, s]); } sk.t = o;
  }
}
/** where a point of one triangle lies in the middle of its neighbour's edge (a saw cut that ended there), the neighbour gets that point too: else the skin gapes when it is bent */
function sewn(T) {
  const near = (p) => p[2] > 1.42 && p[2] < 1.86 && p[0] > 0.45 && p[1] < 0.98, S = 0.05, G = new Map(), seen = new Set(), key = (y, z) => Math.floor(y / S) * 1000 + Math.floor(z / S);
  for (const t of T) for (let i = 0; i < 3; i++) { const p = t[i]; if (!near(p)) continue; const s = `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`; if (seen.has(s)) continue; seen.add(s); const k = key(p[1], p[2]); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
  const on = (a, b, c) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d); if (l < 0.002) return null; for (let y = Math.floor((min(a[1], b[1]) - 0.001) / S); y <= Math.floor((max(a[1], b[1]) + 0.001) / S); y++) for (let z = Math.floor((min(a[2], b[2]) - 0.001) / S); z <= Math.floor((max(a[2], b[2]) + 0.001) / S); z++) for (const p of G.get(y * 1000 + z) || []) { const v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (l * l); if (t * l < 0.001 || (1 - t) * l < 0.001 || p === c) continue; if (hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t) < 0.0001 && hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 0.0005) return p; } return null; };
  const todo = [], o = []; for (const t of T) near(t[0]) || near(t[1]) || near(t[2]) ? todo.push([...t, 0]) : o.push(t);
  while (todo.length) { const [a, b, d, s, n] = todo.pop(), k = n + 1; let p = null; if (n < 5) { if ((p = on(a, b, d))) todo.push([a, p, d, s, k], [p, b, d, s, k]); else if ((p = on(b, d, a))) todo.push([a, b, p, s, k], [a, p, d, s, k]); else if ((p = on(d, a, b))) todo.push([a, b, p, s, k], [p, b, d, s, k]); } if (!p) o.push([a, b, d, s]); }
  return o;
}
/** last of all: everything that lies on the skin moves out with it, and its light turns along */
export function swell(sk, half, hi) {
  if (hi) sk.t = sewn(sk.t); const lists = [sk.t, half], seen = new Set(), e = 0.004; for (const T of lists) for (const t of T) for (let i = 0; i < 3; i++) { const p = t[i]; if (seen.has(p)) continue; seen.add(p); if (p[2] < 0.4 || p[1] > 1) continue; const o = to(p); if (o[0] === p[0] && o[1] === p[1] && o[2] === p[2]) continue;
    const J = [0, 1, 2].map((a) => { const u = p.slice(0, 3), v = p.slice(0, 3); u[a] += e; v[a] -= e; const U = to(u), V = to(v); return U.map((x, j) => (x - V[j]) / (2 * e)); }), [A, B, C] = J, X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = [p[3], p[4], p[5]], bc = X(B, C), ca = X(C, A), ab = X(A, B), N = [0, 1, 2].map((j) => bc[j] * n[0] + ca[j] * n[1] + ab[j] * n[2]), l = hypot(...N) || 1;
    for (let j = 0; j < 3; j++) { p[j] = o[j]; if (n[0] || n[1] || n[2]) p[3 + j] = N[j] / l; } }
}

/** the openings of the bumper, sawn while the skin is still plain: the wide one under it, and a tall vent in each corner */
export function bumper(c, { sk, half, move, tailZ }) {
  const { hi, mid, PAINT, TRIM, RUBBER } = c, n = hi ? 5 : 2;
  { const { rim } = sk.cut([[-0.2, 0.1], [0.575, 0.1], [0.545, 0.33], [0.5, 0.394], [0.46, 0.408], [-0.2, 0.412]], XY, (x, y, z) => z > 1.75), lip = (p) => [p[0], p[1], p[2] - 0.03]; half.push(...wall(rim, lip, PAINT), ...wall(push(rim, lip), (p) => [p[0], p[1], p[2] - 0.12], RUBBER)); }
  if (!mid) return;
  const { out, rim } = sk.cut(round([[0.592, 0.372, 0.02], [0.664, 0.372, 0.03], [0.664, 0.56, 0.05], [0.565, 0.585, 0.03]], n), XY, BACK), lip = (p) => [p[0] - 0.014, p[1], p[2] - 0.014], deep = (p) => [p[0] - 0.045, p[1], p[2] - 0.05];
  half.push(...wall(rim, lip, PAINT), ...wall(push(rim, lip), deep, TRIM), ...move(out, deep, RUBBER));
  if (hi) c.m.mirrorX(() => { for (const y of [0.385, 0.45, 0.515]) { const k = (y - 0.385) * 0.12; c.m.box(0.607 - k, y - 0.022, tailZ(0.612 - k, y) - 0.028, 0.072, 0.007, 0.04, TRIM, { ry: 0.62 }); } }); // three slats in it
}

/** a plate standing along the car at x, cut to an outline of [z, y] */
function plate(c, M, x, pts, th, slot) {
  const g = new c.THREE.ExtrudeGeometry(new c.THREE.Shape(pts.map(([z, y]) => new c.THREE.Vector2(-z, y))), { depth: th, bevelEnabled: false }); return M.geo(g.rotateY(PI / 2).translate(x - th / 2, 0, 0), slot);
}
/** what is bolted on: the diffuser with its fins, the pipe, the wing and its stands */
export function parts(c, { turn, tailZ, at }) {
  const { m, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, RIM } = c, end = tailZ(0, 0.42);
  // the diffuser: flat under the car, then up and out under the bumper
  { const Y = (t) => 0.135 + 0.175 * ss(0, 1, t) ** 1.2, Z = (x, t) => mix(1.6, end - 0.02, t) - 0.12 * t * x * x;
    m.surf((x, t) => [x * mix(0.6, 0.545, t), Y(t), Z(x, t)], lin(-1, 1, hi ? 13 : 5), lin(0, 1, hi ? 9 : 4), RUBBER);
    m.surf((x, t) => [x * 0.545, mix(Y(1), Y(1) + 0.012, t), Z(x, 1) + 0.004 * t], lin(-1, 1, 7), [0, 1], TRIM);
    m.surf((x, t) => [x * 0.545, mix(Y(1), Y(1) + 0.1, t), Z(x, 1) - 0.03], lin(-1, 1, 7), [0, 1], RUBBER); // dark over it
    for (const x of [-0.29, -0.1, 0.1, 0.29]) plate(c, m, x, [[1.66, 0.13], [end - 0.01, 0.122], [end + 0.035, 0.15], [end + 0.03, 0.25], [end - 0.03, 0.312], [1.9, 0.25]], 0.011, TRIM);
    if (hi) m.mirrorX(() => plate(c, m, 0.548, [[1.66, 0.14], [end - 0.06, 0.15], [end - 0.03, 0.2], [end - 0.05, 0.3], [1.9, 0.25]], 0.011, TRIM)); }
  m.box(0, 0.25, 1.62, 1.24, 0.24, 0.02, RUBBER); m.box(0, 0.27, 1.86, 1.1, 0.14, 0.02, RUBBER); // dark walls under the tail, so nobody looks from one wheel through to the other
  // the pipe: one, as wide as a fist, its tip rolled and burnt
  { const o = [-0.42, 0.232, end - 0.19], d = [-0.03, 0.05, 1], r = 0.068; turn(m, o, d, [[r - 0.012, -0.14], [r - 0.006, -0.03], [r, 0], [r, 0.17]], METAL, 36); turn(m, o, d, [[r + 0.0005, 0.17], [r + 0.001, 0.222], [r + 0.004, 0.23], [r + 0.002, 0.237], [r - 0.004, 0.232], [r - 0.005, 0.19]], RIM, 36); turn(m, o, d, [[r - 0.005, 0.215], [r - 0.007, 0.05], [0.0005, 0.05]], RUBBER, 26); lamps.pipe.push([o[0] - 0.007, o[1] + 0.012, o[2] + 0.24]); }
  // the wing: one straight blade in black weave, a plate at each end, two stands on the lid
  { const half = 0.77, L = 0.3, zc = 2.1, top = 1.288, f = (x, a) => { const t = 0.5 + 0.5 * cos(a), h = 0.017 * sin(a) * sqrt(max(0, 1 - 0.85 * t)); return [x * half, top + 0.045 * (t - 0.5) - 0.03 * 4 * t * (1 - t) + 0.02 + h, zc + (t - 0.5) * L]; };
    m.surf(f, lin(-1, 1, hi ? 13 : 5), lin(0, TAU, hi ? 25 : 11), RUBBER);
    if (hi) { const over = (x, t) => { const p = f(x, PI * (1 - t)); return [p[0], p[1] + 0.0016, p[2]]; }, N = 100, K = 16; for (let k = 0; k < K; k++) for (let i = k % 4; i < N - 1; i += 4) m.surf((u, v) => over(-0.99 + (1.98 * (i + u * 2)) / N, 0.05 + (0.9 * (k + v)) / K), [0, 1], [0, 1], TRIM); // the weave
      m.surf((x, t) => { const p = f(x, 0); return [p[0], p[1] + 0.022 * t, p[2] + 0.006 * t - 0.002]; }, lin(-1, 1, 7), [0, 1], TRIM); }
    for (const s of [-1, 1]) plate(c, m, s * (half + 0.003), [[zc - L / 2 - 0.02, top - 0.03], [zc - L / 2 + 0.03, top - 0.085], [zc + L / 2 - 0.01, top - 0.085], [zc + L / 2 + 0.028, top - 0.02], [zc + L / 2 + 0.028, top + 0.075], [zc + L / 2 - 0.03, top + 0.075], [zc - L / 2 - 0.02, top + 0.012]], 0.007, TRIM);
    const X = 0.4, g = (z) => (at(1, 1, X, z)?.[1] ?? 0.97); for (const s of [-1, 1]) { plate(c, m, s * X, [[1.79, g(1.79) - 0.004], [1.985, g(1.985) - 0.004], [2.045, 1.07], [2.19, top - 0.004], [2.03, top - 0.02], [1.93, 1.12]], 0.011, METAL); if (hi) { m.box(s * (X + 0.014), (g(1.8) + g(1.97)) / 2 + 0.003, 1.887, 0.034, 0.008, 0.2, METAL, { rx: -Math.atan2(g(1.975) - g(1.8), 0.175) }); for (const z of [1.82, 1.955]) m.ball(s * (X + 0.02), g(z) + 0.009, z, 0.007, 0.005, 0.007, RUBBER, 8, 5); } } }
}
