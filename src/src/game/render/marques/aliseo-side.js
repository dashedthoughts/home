// ALISEO V6: the side. The black sill, the mouth in the shoulder of the haunch with the hollow of the door that leads into it, the handle, the mirror on its leaning arm,
// and the broad black rail over the screen. Metres, forward is -z.
import { wall, push, sheet } from './cage.js';
import { ss, mix, clamp } from './tools.js';
const { sin, cos, PI, abs, hypot, max } = Math;
const pick = (L, k) => { const i = clamp(Math.floor(k), 0, L.length - 2); return mix(L[i], L[i + 1], k - i); };
const run = (P) => (x) => { let i = 1; while (i < P.length - 1 && x > P[i][0]) i++; const t = clamp((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1); return mix(P[i - 1][1], P[i][1], t); };

/** the upper edge of the black, by z: it climbs under the door to its crest below the shut line and falls again to the rear wheel */
const EDGE = [[-0.79, 0.191], [-0.5, 0.203], [-0.2, 0.215], [0.08, 0.232], [0.3, 0.249], [0.44, 0.257], [0.56, 0.258], [0.7, 0.248], [0.88, 0.222], [1.1, 0.178]];
export const SILL = EDGE.slice(1).map((b, i) => [[EDGE[i][0], 0.06], EDGE[i], b, [b[0], 0.06]]); // [z, y], cut into the skin a piece at a time
const edge = run(EDGE);
/** the blade that stands out below a dark groove: thin at the front wheel, a hand high under the door, thin again at the rear one */
export function sill(m, { side, lin, far, ss, z0, z1, slot, blade = slot }) {
  const at = (z, k) => { const e = ss(z0 - 0.01, z0 + 0.25, z) * (1 - ss(0.75, z1 + 0.01, z)), t = edge(z) - mix(0.012, 0.034, e), x = side(z, t)[0], w = 0.002 + 0.02 * e, f = 0.137 + 0.008 * ss(0.6, z1, z); return [[x - 0.012, t + 0.004, z], [x + w, t - 0.006, z], [x + w + 0.004, mix(t, f, 0.5), z], [x + w - 0.004, f + 0.006, z], [x - 0.02, f, z], [0.6, 0.134, z]][k]; };
  const Z = lin(z0, z1, far(18, 8)); m.surf((z, k) => at(z, Math.round(k)), Z, [0, 1], slot); m.surf((z, k) => at(z, Math.round(k)), Z, [1, 2, 3], blade); m.surf((z, k) => at(z, Math.round(k)), Z, [3, 4, 5], slot);
}

// ---------------------------------------------------------------- THE MOUTH IN THE SHOULDER. Seen along a line that falls on the shoulder at half past one, u = y - x: the lip of the haunch, from the end
// of the crease up and over to the foot of the sail. In front of it the door sinks away, deeper and deeper, so between its floor and the lip stands an opening that looks forward
const LIP = [[-0.235, 0.55], [-0.16, 0.632], [-0.07, 0.694], [0.02, 0.74], [0.105, 0.764], [0.175, 0.768]], FORE = [[0.168, 0.6], [0.085, 0.4], [-0.015, 0.2], [-0.115, 0.08], [-0.2, 0.1], [-0.268, 0.3], [-0.262, 0.46]];
const back = run(LIP), fore = run([[-0.268, 0.3], [-0.2, 0.1], [-0.115, 0.08], [-0.015, 0.2], [0.085, 0.4], [0.168, 0.6], [0.175, 0.7]]), DEEP = 0.145;
/** how deep the door is hollowed at a place on it */
const hollow = (u, z) => { if (u < -0.262 || u > 0.175 || z > back(u) + 0.004) return 0; const f = clamp((z - fore(u)) / (back(u) - fore(u)), 0, 1); return DEEP * ss(-0.25, -0.12, u) * (1 - ss(0.07, 0.176, u)) * f ** 2.6; };
const sinkBy = (p, d) => [p[0] - d * 0.88, p[1] - d * 0.42, p[2]];
/** a point of the skin, carried down into the hollow, the way it faces turned with it */
export function dent(p) {
  const d = hollow(p[1] - p[0], p[2]); if (d < 1e-5) return p; const n = [p[3], p[4], p[5]], e = 0.004, l = hypot(n[0], n[1]) || 1, a = [-n[1] / l, n[0] / l, 0], b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
  const go = (t, s) => { const q = [0, 1, 2].map((i) => p[i] + t[i] * e * s); return sinkBy(q, hollow(q[1] - q[0], Math.min(q[2], back(q[1] - q[0])))); }, [a1, a0, b1, b0] = [go(a, 1), go(a, -1), go(b, 1), go(b, -1)], u = a1.map((v, i) => v - a0[i]), v = b1.map((w, i) => w - b0[i]);
  const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = hypot(...c) || 1; return [...sinkBy(p, d), c[0] / k, c[1] / k, c[2] / k];
}
/** every triangle in four, the new corners shared */
const four = (T) => { const M = new Map(), id = new Map(), no = (p) => id.get(p) ?? (id.set(p, id.size), id.size - 1), mid = (p, q) => { const a = no(p), b = no(q), k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = M.get(k); if (!m) M.set(k, (m = p.map((v, i) => (v + q[i]) / 2))); return m; }; return T.flatMap(([a, b, c, s]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f, s], [d, b, e, s], [f, e, c, s], [d, e, f, s]]; }); };
export function ear({ sk, half, hi, fine, PAINT, RUBBER }) {
  for (const p of new Set(sk.t.flatMap((t) => [t[0], t[1], t[2]]))) p[6] = p[1] - p[0];
  const UZ = [6, 2], may = (x, y, z) => x > 0.6 && y > 0.5 && z > 0 && z < 0.9, L = hi ? LIP.slice(1).flatMap((q, i) => { const p = LIP[i]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; }).concat([LIP[LIP.length - 1]]) : LIP;
  const rims = [], take = (pts) => { const { out, rim } = sk.cut(pts, UZ, may); rims.push(...rim.filter(([p, q]) => [p, q].every((a) => abs(a[2] - back(a[6])) < 0.0015))); return out; };
  const dark = take([...LIP.slice(1), [0.05, 0.683], [-0.07, 0.636]]), door = take([...LIP, ...FORE]), carry = (T, slot) => { for (let k = fine ? 1 : 0; k > 0; k--) T = four(T); const M = new Map(), g = (p) => { let r = M.get(p); if (!r) M.set(p, (r = dent([p[0], p[1], Math.min(p[2], back(p[6])), p[3], p[4], p[5]]))); return r; }; return T.map(([a, b, c, s]) => [g(a), g(b), g(c), slot ?? s]); };
  half.push(...carry(door), ...carry(dark, RUBBER).map((t) => t.map((p) => (p.length ? [p[0], p[1], p[2], 0.55, -0.5, -0.67] : p)))); // the dark looks at the road, so no light lies on it
  // the lip: rolled over once in paint, then the dark behind it; and the floor runs on under it until they meet
  const r1 = (p) => [p[0] - p[3] * 0.005, p[1] - p[4] * 0.005, p[2] - 0.006], n1 = (p) => [p[3] * 0.4, p[4] * 0.4, -0.9], r2 = (p) => [p[0] - p[3] * 0.017, p[1] - p[4] * 0.017, p[2] - 0.002], n2 = (p) => [-p[3] * 0.6, -p[4] * 0.6, -0.8], skinN = (p) => [p[3], p[4], p[5]];
  for (const [p, q] of rims) { const a = [...p.slice(0, 3), ...skinN(p)], b = [...q.slice(0, 3), ...skinN(q)], a1 = [...r1(p), ...n1(p)], b1 = [...r1(q), ...n1(q)], a2 = [...r2(p), ...n2(p)], b2 = [...r2(q), ...n2(q)], far_ = (t) => [t[0] - t[3] * 0.09, t[1] - t[4] * 0.09, t[2] + 0.13, 0, 0, -1], a3 = far_(p), b3 = far_(q);
    half.push([a, b, b1, PAINT], [a, b1, a1, PAINT], [a1, b1, b2, PAINT], [a1, b2, a2, PAINT], [a2, b2, b3, RUBBER], [a2, b3, a3, RUBBER]);
    const d = (t) => { const o = dent(t.slice(0, 6)); return [o[0], o[1], o[2], 0.55, -0.5, -0.67]; }, a4 = d(p), b4 = d(q); half.push([a4, b4, b3, RUBBER], [a4, b3, a3, RUBBER]); }
}

/** the handle, let into the door just over the crease, and the round flap in the sail */
export function handle({ sk, half, hi, lin, PAINT, RUBBER }) {
  if (!hi) return; const on = (z, y, d) => { const p = sk.at(0, 1, y, z); return p && [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d, p[3], p[4], p[5]]; };
  const leaf = (t, k, s, b) => [0.3 + cos(t) * 0.052 * s, 0.667 + cos(t) * 0.006 + sin(t) * 0.0145 * s * (1 - 0.35 * cos(t) ** 2) * k + b], ring = (f, d, slot) => { const c = on(...f(0, 0), d), P = lin(0, 2 * PI, 17).map((t) => on(...f(t, 1), d)); for (let i = 0; i < 16; i++) if (c && P[i] && P[i + 1]) half.push([c, P[i], P[i + 1], slot]); };
  ring((t, k) => (k ? leaf(t, 1, 1, 0) : [0.3, 0.667]), 0.0014, RUBBER); ring((t, k) => (k ? leaf(t, sin(t) > 0 ? 0.35 : 1, 0.88, 0) : [0.3, 0.664]), 0.0045, PAINT);
  const G = lin(0, 2 * PI, 25).map((t) => [0.0725, 0.0752].map((r) => on(0.885 + cos(t) * r, 1.022 + sin(t) * r * 0.98, 0.0016))); for (let i = 0; i < 24; i++) { const [a, b] = G[i], [c, d] = G[i + 1]; if (a && b && c && d) half.push([a, b, d, RUBBER], [a, d, c, RUBBER]); }
}

/** the mirror: a wing swept back to a point outside, its cap in the colour of the car, black below, on a broad arm that leans forward out of the door */
export function mirror(m, { lin, far, PAINT, TRIM, LENS, RUBBER }) {
  const X = 1.02, Y = 0.831, rx = 0.103, ry = 0.06, gz = (x) => -0.509 + (x - 0.917) * 0.54, o = (a) => { const c = cos(a), s = sin(a), p = (v, e) => Math.sign(v) * abs(v) ** e; return [X + rx * p(c, 0.72), Y + ry * p(s, 0.8) - 0.012 * c * (s > 0 ? s : 0)]; }, a0 = -0.21;
  const f = (a, t) => { const [x, y] = o(a), c = cos(t), X_ = mix(0.985, x, c), Y_ = mix(0.82, y, max(0, c) ** 0.9); return [X_, Y_, gz(X_) - 0.172 * sin(t) * (1 - 0.3 * ss(1.0, 1.12, X_))]; }, T = lin(0, PI / 2, far(7, 4));
  m.surf(f, lin(a0, PI - a0, far(15, 8)), T, PAINT); m.surf((a, t) => { const p = f(a, t); return [mix(X, p[0], 0.97), p[1], p[2]]; }, lin(PI - a0, 2 * PI + a0, far(13, 6)), T, TRIM);
  m.surf((a, k) => { const [x, y] = o(a), s = pick([1, 0.95, 0.93], k); return [mix(X, x, s), mix(Y, y, s), gz(mix(X, x, s)) + pick([0, 0.004, -0.006], k)]; }, lin(0, 2 * PI, far(19, 11)), [0, 1, 2], TRIM); m.surf((a, k) => { const [x, y] = o(a), s = 0.93 - 0.91 * k; return [mix(X, x, s), mix(Y, y, s), gz(mix(X, x, s)) - 0.005]; }, lin(0, 2 * PI, far(19, 11)), [0, 1], LENS);
  m.tube([[0.915, 0.625, -0.498, 0.022, 0.042], [0.948, 0.645, -0.508, 0.022, 0.05], [0.96, 0.7, -0.535, 0.018, 0.05], [0.968, 0.75, -0.56, 0.021, 0.06], [0.99, 0.785, -0.572, 0.04, 0.066]], TRIM, far(7, 4), far(9, 6));
}

/** the rail over the screen: a broad black panel that stays standing when the roof is away, its rear edge rolled under. bar = the frame's own line, from one foot to the other */
export function rail(m, { bar, lin, far, TRIM, RUBBER }) {
  const P = bar.map((b) => b.p.clone().addScaledVector(b.o, 0.03).addScaledVector(b.n, 0.002)), mid = (bar.length - 1) / 2, n = P.findIndex((p) => p.y > 1.065), I = lin(n, bar.length - 1 - n, far(17, 11));
  const at = (i) => { const a = clamp(Math.floor(i), 0, P.length - 2), t = i - a; return P[a].clone().lerp(P[a + 1], t); }, w = (i) => 1 - (abs(i - mid) / (mid - n)) ** 8;
  const f = (i, t) => { const p = at(i), k = t * w(i), e = 0.225 * k; return [p.x * (1 - 0.05 * k), p.y - 0.006 + e * 0.1 - 0.014 * k * k * (abs(p.x) / 0.55) ** 2, p.z + e]; };
  m.surf(f, I, lin(0, 1, far(4, 3)), TRIM); m.surf((i, k) => { const p = f(i, 1); return [p[0], p[1] - pick([0, 0.01, 0.034, 0.044], k), p[2] + pick([0, 0.009, 0.007, -0.012], k)]; }, I, [0, 1, 2, 3], TRIM); m.surf((i, t) => { const p = f(i, t); return [p[0], p[1] - 0.044, p[2] - 0.012 * t]; }, I, [1, 0], RUBBER);
}
