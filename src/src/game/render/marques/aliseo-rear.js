// ALISEO V6: the hollow of the tail. Under the lip the whole panel with the lamps lies a hand's breadth further in than the bumper: its edge starts over the lamp, runs down beside it in one
// crease, swings in under the dark band and comes back out as the shelf the plate hangs from. It is pressed into the finished skin before anything is sawn out of it.
import { clamp, ss, mix } from './tools.js';
import { round } from './cage.js';

const EDGE = [[-0.3, 0.517], [0.29, 0.523], [0.7, 0.562, 0.12], [0.846, 0.607, 0.07], [0.89, 0.69, 0.07], [0.868, 0.79, 0.06], [0.81, 0.863, 0.03], [-0.3, 0.868]], TOP = 0.868, DEEP = 0.036;
/** the outline drawn in by d */
const drawn = (P, d) => { const n = P.length, L = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }); return P.map((p, i) => { const a = L[(i + n - 1) % n], b = L[i], k = Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + ((a[0] + b[0]) / k) * d, p[1] + ((a[1] + b[1]) / k) * d]; }); };
/** how far from the crease a place lies; the lip is no crease */
const away = (P) => { const E = P.map((p, i) => [p, P[(i + 1) % P.length]]).filter(([p, q]) => p[1] < 0.86 || q[1] < 0.86).map(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l, ((q[1] - p[1]) * p[0] - (q[0] - p[0]) * p[1]) / l]; }); return (x, y) => { let d = 9; for (const [a, b, c] of E) d = Math.min(d, x * a + y * b + c); return Math.max(0, d); }; };

export function hollow(sk, hi, XY) {
  const P = round(EDGE, hi ? 4 : 2), far = away(P), deep = (x, y) => { const w = mix(0.13, 0.05, ss(0.62, 0.86, x)), t = clamp(far(x, y) / w, 0, 1), u = clamp((TOP - y) / 0.022, 0, 1); return DEEP * (1 - (1 - t) ** 2) * ss(0, 1, u); };
  const { out } = sk.cut(P, XY, (x, y, z) => z > 1.9), all = sk.t; sk.t = out; sk.cut(drawn(P, hi ? 0.024 : 0.03), XY, () => true, 0);
  const at = new Map(), to = (p) => { const k = p.map((v) => Math.round(v * 1e6)).join(); let q = at.get(k); if (q) return q; const [x, y, z, a, b, c] = p, e = 5e-4, s = far(x, y) < 1e-3 ? 1 : -1, d = deep(x, y), n = [a + ((deep(x + e, y) - deep(x - e, y)) / (2 * e)) * c * (s > 0 ? 2 : 1), b + ((deep(x, y + e) - deep(x, y - e)) / (2 * e)) * c * (s > 0 ? 2 : 1), c]; if (x === 0) n[0] = 0; const l = Math.hypot(...n) || 1; at.set(k, (q = [x, y, z - d, n[0] / l, n[1] / l, n[2] / l])); return q; };
  sk.t = all.concat(sk.t.map(([a, b, c, s]) => [to(a), to(b), to(c), s])); sk.all = sk.t; sk.bins = {};
}
