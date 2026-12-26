// How VELENO's bodywork is made: every panel is cut from its own outline as seen from the side, in millimetres, and stands as far out as the measured widths say.
// All of it takes millimetres [z, y] or [x, y, z]; forward is -z, right is +x, the road is y = 0. What goes into the mesh is metres.
import { Skin, outline, spline, lay } from '../marques/skin.js';

const { hypot, sin, cos, abs, sign, min, max, log, PI } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)), mm = (p) => [p[0] / 1000, p[1] / 1000, p[2] / 1000];
const run = (g) => { let r; while (!(r = g.next()).done); return r.value; };

/** a smooth field through measured points [z, y, value]: the thinnest plate that passes through all of them. slack > 0 lets it miss them by a hair and calms it */
export function field(pts, slack = 0.004) {
  const n = pts.length, N = n + 3, S = 0.01, A = [], q = pts.map(([z, y]) => [z * S, y * S]), U = (r2) => (r2 < 1e-9 ? 0 : r2 * log(r2));
  for (let i = 0; i < n; i++) { const r = new Float64Array(N + 1); for (let j = 0; j < n; j++) r[j] = U((q[i][0] - q[j][0]) ** 2 + (q[i][1] - q[j][1]) ** 2); r[i] += slack * 100; r[n] = 1; r[n + 1] = q[i][0]; r[n + 2] = q[i][1]; r[N] = pts[i][2]; A.push(r); }
  for (let k = 0; k < 3; k++) { const r = new Float64Array(N + 1); for (let j = 0; j < n; j++) r[j] = k ? q[j][k - 1] : 1; A.push(r); }
  for (let i = 0; i < N; i++) { let b = i; for (let k = i + 1; k < N; k++) if (abs(A[k][i]) > abs(A[b][i])) b = k; [A[i], A[b]] = [A[b], A[i]]; const p = A[i]; for (let k = i + 1; k < N; k++) { const f = A[k][i] / p[i]; if (f) for (let j = i; j <= N; j++) A[k][j] -= f * p[j]; } }
  const w = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let s = A[i][N]; for (let j = i + 1; j < N; j++) s -= A[i][j] * w[j]; w[i] = s / A[i][i]; }
  return (z, y) => { const a = z * S, b = y * S; let s = w[n] + w[n + 1] * a + w[n + 2] * b; for (let i = 0; i < n; i++) s += w[i] * U((a - q[i][0]) ** 2 + (b - q[i][1]) ** 2); return s; };
}

/** a line [z, y], ... as a distance in millimetres: plus on its left as you walk along it */
export const lineOf = (p) => (z, y) => { let d = 1e9, s = 1; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], ex = p[i + 1][0] - a, ey = p[i + 1][1] - b, t = clamp(((z - a) * ex + (y - b) * ey) / (ex * ex + ey * ey), 0, 1), q = hypot(z - a - ex * t, y - b - ey * t); if (q < d - 1e-9) { d = q; s = ex * (y - b) - ey * (z - a) < 0 ? -1 : 1; } } return s * d; };

const steps = (a, b, d, own) => { const n = max(1, Math.round((b - a) / d)), r = lin(a, b, n + 1); for (const v of own) { let k = 0; for (let i = 1; i < r.length; i++) if (abs(r[i] - v) < abs(r[k] - v)) k = i; if (k > 0 && k < r.length - 1 && !own.includes(r[k])) r[k] = v; else if (abs(r[k] - v) > d * 0.12) { r.push(v); r.sort((p, q) => p - q); } } return r; };
const corners = (pts, k) => pts.filter((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return !p[2] && abs(u[0] * v[1] - u[1] * v[0]) > 0.8 * hypot(...u) * hypot(...v); }).map((p) => p[k]);

let fine = 0.45; /** how many millimetres a facet may lie off the true surface; everything here follows it, so that a machine far off costs little */
export const tolerance = (mm) => { fine = mm; };
/** parts the edges of a list of triangles where the surface bends between their ends, or where they lie across a line that needs a close cut; what is flat stays large */
function refine(S, t, near, least) {
  const M = new Map(), at = (i, j) => { if (i > j) [i, j] = [j, i]; const key = i * 1e6 + j; let k = M.get(key); if (k !== undefined) return k; const p = S.p[i], q = S.p[j], a = (S.a[i] + S.a[j]) / 2, b = (S.b[i] + S.b[j]) / 2, l = hypot(S.a[i] - S.a[j], S.b[i] - S.b[j]) * 1000; k = -1; if (l > least) { const f = S.f(a, b), off = abs(f[0] - (p[0] + q[0]) / 2) * 1000; if (off > fine * 2.6 || (l > near(a, b, l))) { k = S.p.length; S.p.push(f); S.a.push(a); S.b.push(b); } } M.set(key, k); return k; };
  for (let r = 0; r < 4; r++) { const o = []; let hit = 0; for (let n = 0; n < t.length; n += 3) { const v = [t[n], t[n + 1], t[n + 2]], e = [at(v[0], v[1]), at(v[1], v[2]), at(v[2], v[0])], c = (e[0] >= 0) + (e[1] >= 0) + (e[2] >= 0); if (!c) { o.push(...v); continue; } hit = 1; if (c === 3) { o.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], e[0], e[1], e[2]); continue; } const k = c === 1 ? e.findIndex((x) => x >= 0) : e.findIndex((x) => x < 0), A = v[k], B = v[(k + 1) % 3], C = v[(k + 2) % 3]; if (c === 1) o.push(A, e[k], C, e[k], B, C); else { const x = e[(k + 1) % 3], y = e[(k + 2) % 3]; o.push(A, B, x, A, x, y, y, x, C); } } t = o; if (!hit) break; }
  return t;
}
/** how many facets each stretch of a curve needs: at(t) = points, ks = where its stretches begin and end */
const cutsOf = (at, ks, most, tol) => { const o = [ks[0]]; for (let i = 0; i < ks.length - 1; i++) { let d = 0; for (const w of [0.25, 0.5, 0.75]) { const a = at(ks[i]), b = at(ks[i + 1]), c = at(mix(ks[i], ks[i + 1], w)); for (let j = 0; j < c.length; j++) d = max(d, hypot(...[0, 1, 2].map((e) => c[j][e] - mix(a[j][e], b[j][e], w)))); } const n = clamp(Math.ceil(Math.sqrt(d / tol) * 0.9), 1, most); for (let k = 1; k <= n; k++) o.push(mix(ks[i], ks[i + 1], k / n)); } return o; };

/**
 * A panel. out = its outline [z, y, round corner], X(z, y) = how far out it stands, holes = [{ out, deep, slot }] cut through it, with walls that go in;
 * creases = lines it folds along, th = how thick its edge is, d = the size of its facets, back = 1: it is seen from behind too (its inside, dark)
 */
export function panel(m, { out, X, slot, holes = [], creases = [], th = 5, d = 15, edge = slot, flip = 1, floor = null, under = null, other = null }) {
  const O = outline(out.map(([z, y, r = 0]) => [z / 1000, y / 1000, r / 1000]), 4), zs = out.map((p) => p[0]), ys = out.map((p) => p[1]);
  const f = (z, y) => [(X(z * 1000, y * 1000) * flip) / 1000, y, z], S = new Skin(f, steps(min(...zs) - 1, max(...zs) + 1, d * 3, corners(out, 0)).map((v) => v / 1000), steps(min(...ys) - 1, max(...ys) + 1, d * 3, corners(out, 1)).map((v) => v / 1000));
  run(S.fill()); const bend = O.pts.filter((p, i, a) => { const u = a[(i + a.length - 1) % a.length], v = a[(i + 1) % a.length], A = hypot(p[0] - u[0], p[1] - u[1]), B = hypot(v[0] - p[0], v[1] - p[1]); return abs((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0])) > 0.3 * A * B; }), Hs = holes.map((h) => outline(h.out.map(([z, y, r = 0]) => [z / 1000, y / 1000, r / 1000]), 4)); let t = refine(S, S.tris, (a, b, l) => (Hs.some((h, i) => abs(h(a, b)) * 1000 < l * 0.5 && l > (holes[i].d ?? d) * 1.15) ? 0 : bend.some((p) => hypot(p[0] - a, p[1] - b) * 1000 < l * 0.5) ? d * 1.7 : 1e9), d * 0.4); for (const c of creases) t = S.along(t, (_, z, y) => c(z * 1000, y * 1000) / 1000);
  const wall = (seam, deep, s) => { if (deep) { const w = S.fold(seam, () => [(-deep * flip) / 1000, 0, 0]); lay(m, w, s); } };
  if (creases.length) t = refine(S, t, () => 1e9, d * 0.8); const E = S.part(t, (_, z, y) => O(z, y)); t = E.in; wall(E.seam, th, edge);
  for (const h of holes) { const H = outline(h.out.map(([z, y, r = 0]) => [z / 1000, y / 1000, r / 1000]), 4), P = S.part(t, (_, z, y) => -H(z, y)); t = P.in; wall(P.seam, h.deep ?? 16, h.slot ?? slot); if (h.floor !== undefined) { const G = run(S.take(P.out, { f: (z, y) => { const q = f(z, y); return [q[0] - (flip * (h.deep ?? 16)) / 1000, q[1], q[2]]; } })); lay(m, G, h.floor); } }
  if (under) { const P = S.part(t, (_, z, y) => under.g(z * 1000, y * 1000) / 1000), low = (z, y) => [(under.X(z * 1000, y * 1000) * flip) / 1000, y, z]; lay(m, run(S.take(P.in, { f: low })), slot); lay(m, S.fold(P.seam, (q, z, y) => [low(z, y)[0] - q[0], 0, 0]), slot); t = P.out; } // the lower of two layers, and the edge between them
  if (other) { const P = S.part(t, (_, z, y) => other.g(z * 1000, y * 1000) / 1000); lay(m, run(S.take(P.out)), other.slot); t = P.in; } // a part of it in another finish
  lay(m, run(S.take(t)), slot); if (floor !== null) lay(m, run(S.take(t, { f: (z, y) => { const q = f(z, y); return [q[0] - (th * flip) / 1000, q[1], q[2]]; } })), floor);
}

/** a surface through rows of points [x, y, z]; it is smooth both ways, except along the columns in creases, where it breaks. a, b = the most facets per row and per column; pin = from this row on the first column stays on the middle line */
export function loft(m, rows, slot, { a = 4, b = 3, creases = [], pin = null, lift = 0, u0 = 0, u1 = rows.length - 1 } = {}) {
  const tol = slot === 0 ? fine * 0.4 : fine, C = rows[0].length - 1, cuts = [0, ...creases, C], L = rows.map((r, i) => (i ? hypot(...[0, 1, 2].map((k) => r[C >> 1][k] - rows[i - 1][C >> 1][k])) : 0)); let s = 0; const T = L.map((v) => (s += max(v, 1))), at = (u) => { const i = clamp(Math.floor(u), 0, rows.length - 2); return mix(T[i], T[i + 1], u - i); };
  const col = rows[0].map((_, j) => spline(rows.map((r, i) => [T[i], r[j]])));
  for (let k = 0; k < cuts.length - 1; k++) { const j0 = cuts[k], j1 = cuts[k + 1], n = j1 - j0; let was = null, cur = null;
    const f = (u, v) => { if (was !== u) { const p = []; for (let j = j0; j <= j1; j++) { const c = col[j](at(u)); if (j === 0 && pin !== null && u >= pin) c[0] = 0; p.push(c); } let q = 0; cur = n < 2 ? (w) => [0, 1, 2].map((i) => mix(p[0][i], p[1][i], w)) : (() => { const g = spline(p.map((c, i) => { if (i) q += max(0.4, hypot(...[0, 1, 2].map((e) => c[e] - p[i - 1][e]))); return [q, c]; })), len = q; return (w) => g(w * len); })(); was = u; } return mm(cur(v)); };
    const rs = lin(u0, u1, max(2, Math.round(u1 - u0) + 1)), us = cutsOf((u) => lin(0, 1, n * 2 + 1).map((v) => { const q = f(u, v); return q.map((e) => e * 1000); }), rs, a, tol), vs = cutsOf((v) => rs.map((u) => f(u, v).map((e) => e * 1000)), lin(0, 1, n + 1), b, tol); m.surf(f, us, vs, slot, lift); }
}
/** a turned part on the x axis at [y, z]: profile [x, r], ... in millimetres */
export const turn = (m, [y, z], prof, slot, n = 32, a0 = 0, a1 = PI * 2) => { for (let k = 0; k < prof.length - 1; k++) { const N = max(7, Math.round(n * Math.sqrt(max(prof[k][1], prof[k + 1][1]) / 230))); m.surf((i, t) => { const x = mix(prof[k][0], prof[k + 1][0], i), r = mix(prof[k][1], prof[k + 1][1], i); return [x / 1000, (y + cos(t) * r) / 1000, (z + sin(t) * r) / 1000]; }, [0, 1], lin(a0, a1, N + 1), slot); } };
/** a bar along points [x, y, z, r, r2], its section squared off by power */
export const rod = (K, m, pts, slot, seg = 8, ring = 8, power = 1) => K.tube(m, pts.map(([x, y, z, r, s = r]) => [x / 1000, y / 1000, z / 1000, r / 1000, s / 1000]), slot, max(2, seg), min(ring, Math.round(2.1 * Math.sqrt(max(...pts.map((p) => max(p[3], p[4] ?? 0)))) + 1.5)), power);
/** the head of a bolt on a panel, looking out to the side */
export const bolt = (m, X, z, y, slot, r = 6, dark = null, h = 3) => { const x = X(z, y); m.cyl((x + h / 2) / 1000, y / 1000, z / 1000, (r * 0.86) / 1000, r / 1000, h / 1000, slot, 'x', 9, true); dot(m, x + h, y, z, r * 0.9, slot, 9); if (dark !== null) dot(m, x + h + 0.4, y, z, r * 0.5, dark); };
/** a small block of which only the outer side and the two edges are drawn: a link, a tooth. t = how far it is turned about x */
export const link = (m, x0, x1, y, z, h, l, slot, t) => { const c = cos(t), s = sin(t), at = (u, v) => [(v * h) / 2, (u * l) / 2]; for (const [a, b, xa, xb] of [[1, -1, x1, x1], [1, 1, x0, x1], [-1, -1, x0, x1]]) m.surf((k, u) => { const [p, q] = at(u, k ? b : a), x = k ? xb : xa; return [x / 1000, (y + p * c + q * s) / 1000, (z + q * c - p * s) / 1000]; }, [0, 1], [-1, 1], slot); };
/** a dark dot on the side of a disc: a hole that costs next to nothing */
export const dot = (m, x, y, z, r, slot, n = 6) => { const s = m.c; for (let k = 0; k < n; k++) m.s.push(slot); for (let k = 1; k < n - 1; k++) m.i.push(s, s + k, s + k + 1); return m.room(n, (P, N) => { for (let k = 0; k < n; k++) { const o = (s + k) * 3, a = (k / n) * PI * 2; P[o] = x / 1000; P[o + 1] = (y + cos(a) * r) / 1000; P[o + 2] = (z + sin(a) * r) / 1000; N[o] = sign(x); N[o + 1] = N[o + 2] = 0; } }); };
export { spline, outline, lin, mm, clamp, mix, abs, sign };
