// A STROKE OF LIGHT ON HIM IS A BAND OF ITS OWN: laid along a smooth line through a few points (strokes.js), the same width from end to end, a hair above his cloth. It is not cut out of the cloth: that is made of triangles, and where he bends they are drawn out and
// tear whatever is painted on them. It is laid three times: as he stands (bands), and when he sits on his machine once lying and once sitting up (laid), each time smoothed anew and put down on the cloth as it runs there. Between those it goes with his bones.
const CELL = 0.03, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], to = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, at3 = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];

/** a line through a few points, told in even steps */
function curve(C, step) {
  const n = C.length, p = (i) => (i < 0 ? to(C[0], sub(C[1], C[0]), -1) : i >= n ? to(C[n - 1], sub(C[n - 2], C[n - 1]), -1) : C[i]), fine = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); fine.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } fine.push(C[n - 1]);
  return even(fine, step);
}
function even(L, step, count) {
  const s = [0]; for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(...sub(L[i], L[i - 1]))); const all = s[s.length - 1], n = count || Math.max(3, Math.round(all / step) + 1), o = []; for (let k = 0, i = 0; k < n; k++) { const t = (all * k) / (n - 1); while (i < L.length - 2 && s[i + 1] < t) i++; o.push(to(L[i], sub(L[i + 1], L[i]), Math.min(1, (t - s[i]) / Math.max(1e-9, s[i + 1] - s[i])))); } return o;
}
/** rows of numbers evened along the line, the ends stay where they are. r = over how many rows */
function evened(V, r, free = false) {
  const n = V.length; if (r < 0.3 || n < 4) return V; const R = Math.ceil(r * 2.5), w = Array.from({ length: R + 1 }, (_, i) => Math.exp((-0.5 * i * i) / (r * r)));
  return V.map((v, i) => { const m = free ? R : Math.min(R, i, n - 1 - i); let all = w[0]; const o = v.map((x) => x * w[0]); for (let k = 1; k <= m; k++) for (const j of free ? [Math.max(0, i - k), Math.min(n - 1, i + k)] : [i - k, i + k]) { all += w[k]; for (let e = 0; e < o.length; e++) o[e] += V[j][e] * w[k]; } return o.map((x) => x / all); });
}
/** the cloth to lay it on: the triangles of him that lie near the lines, in boxes. on = which points count as cloth */
function clothOf(P, I, from, end, lines, on) {
  const key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, near = new Set(), box = new Map(), c = (v) => Math.floor(v / CELL); for (const L of lines) for (const p of L) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (let d = -2; d < 3; d++) near.add(key(c(p[0]) + a, c(p[1]) + b, c(p[2]) + d));
  for (let t = from; t < end; t += 3) { const i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3; if (!on(I[t])) continue; const lo = (e) => c(Math.min(P[i + e], P[j + e], P[k + e])), hi = (e) => c(Math.max(P[i + e], P[j + e], P[k + e])); for (let x = lo(0), X = hi(0); x <= X; x++) for (let y = lo(1), Y = hi(1); y <= Y; y++) for (let z = lo(2), Z = hi(2); z <= Z; z++) { const q = key(x, y, z); if (!near.has(q)) continue; const l = box.get(q); if (l) l.push(t); else box.set(q, [t]); } }
  return { /** the nearest point of the cloth: its number */ point(p) { let best = 1e9, hit = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) for (const t of box.get(key(c(p[0]) + a, c(p[1]) + b, c(p[2]) + d)) || []) for (let e = 0; e < 3; e++) { const i = I[t + e], q = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; if (q < best) { best = q; hit = i; } } return hit; },
    /** how far along d from p the cloth is that looks that way, the nearest to p. null = none within reach */
    height(p, d, reach) { let best = null; const seen = new Set(); for (let s = -reach; s <= reach + 1e-6; s += CELL / 2) { const q = to(p, d, s); for (const t of box.get(key(c(q[0]), c(q[1]), c(q[2]))) || []) { if (seen.has(t)) continue; seen.add(t); const a = at3(P, I[t]), u = sub(at3(P, I[t + 1]), a), v = sub(at3(P, I[t + 2]), a), m = cross(u, v), f = dot(m, d); if (f <= 0.15 * Math.hypot(...m)) continue; const h = dot(sub(a, p), m) / f; if (Math.abs(h) > reach || (best !== null && Math.abs(h) >= Math.abs(best))) continue; const w = sub(to(p, d, h), a), mm = dot(m, m), k = dot(cross(w, v), m) / mm, l = dot(cross(u, w), m) / mm; if (k >= -0.01 && l >= -0.01 && k + l <= 1.01) best = h; } } return best; } };
}
/** a band's points across, from its middle: near: a strip with a rounded back whose edges go into the cloth. road: flat */
const ACROSS = { near: [[-0.5, -0.0035], [-0.44, 0.002], [0, 0.0028], [0.44, 0.002], [0.5, -0.0035]], road: [[-0.5, 0.0035], [0.5, 0.0035]] };
/** C: middles as they are wished, M: which way out. Puts the band down on the cloth: [[points across], out] for every row */
function lay(skin, C, M, w, cols, step, round, reach) {
  const n = C.length, r = round / step; C = evened(C, r); M = evened(M, Math.max(1, r * 0.8), true).map(unit);
  const way = (L) => L.map((_, i) => unit(sub(L[Math.min(n - 1, i + 1)], L[Math.max(0, i - 1)]))), put = (H) => { let last = 0; const o = H.map((h) => (h === null ? NaN : h)); const first = o.find((h) => h === h) ?? 0; last = first; for (let i = 0; i < n; i++) { if (o[i] === o[i]) last = o[i]; else o[i] = last; } return o.map((_, i) => [Math.max(o[Math.max(0, i - 1)], o[i], o[Math.min(n - 1, i + 1)]) * 0.5 + o[i] * 0.5]); };
  for (let k = 0; k < 2; k++) { const H = evened(put(C.map((p, i) => skin.height(p, M[i], reach))), Math.max(0.8, r * 0.5), true); C = C.map((p, i) => to(p, M[i], H[i][0])); if (!k) C = evened(C, r * 0.6); }
  const T = way(C), S = T.map((t, i) => unit(cross(t, M[i]))), HL = evened(put(C.map((p, i) => skin.height(to(p, S[i], -w * 0.42), M[i], 0.012))), Math.max(0.8, r * 0.4), true), HR = evened(put(C.map((p, i) => skin.height(to(p, S[i], w * 0.42), M[i], 0.012))), Math.max(0.8, r * 0.4), true);
  return C.map((p, i) => { const a = HL[i][0], b = HR[i][0], s = unit(to(S[i], M[i], (b - a) / (w * 0.84))), m = unit(cross(s, T[i])), o = to(p, M[i], Math.max(0, (a + b) / 2)); const e = cols.length > 2 && (i === 0 || i === n - 1) ? 0.55 : 1; /* no sharp corners up close */ return [cols.map(([x, h]) => to(to(o, s, x * w * e), m, h)), m]; });
}
/** the bands of one drawing on a body as it stands: a mesh like those of read.js, and in rows how it is made: [first point, rows, width, step]. fine: up close */
export function bands(strokes, body, fine) {
  const cols = fine ? ACROSS.near : ACROSS.road, step = fine ? 0.013 : 0.024, lines = []; for (const [w, both, C] of strokes) for (const e of both ? [1, -1] : [1]) { const c = []; for (let i = 0; i < C.length; i += 3) c.push([(C[i] * e) / 1000, C[i + 1] / 1000, C[i + 2] / 1000]); lines.push([w / 1000, curve(c, step)]); }
  const skin = clothOf(body.P, body.I, 0, body.I.length, lines.map((l) => l[1]), () => true), P = [], N = [], I = [], bones = [], share = [], rows = [], K = cols.length;
  for (const [w, C] of lines) {
    const near = C.map((p) => Math.max(0, skin.point(p))), laid = lay(skin, C, near.map((i) => at3(body.N, i)), w, cols, step, 0.02, 0.03), from = P.length / 3, n = C.length, hangs = near.map((i) => [body.bones[i * 2], body.bones[i * 2 + 1], body.share[i]]);
    rows.push([from, n, w, step]);
    for (let i = 0; i < n; i++) { const [a, b] = hangs[i]; let s = 0, all = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { const h = hangs[j]; if (h[0] === a && h[1] === b) { s += h[2]; all++; } } for (const q of laid[i][0]) { P.push(...q); N.push(...laid[i][1]); bones.push(a, b); share.push(s / all); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < K - 1; k++) { const a = from + i * K + k, b = a + 1, c = a + K, d = c + 1; I.push(a, b, d, a, d, c); }
  }
  return { n: P.length / 3, P, N, slot: null, bones, share, uv: null, I, rows, cols: K };
}
/** and as he lies on his machine: P = all his points there, on = which of them are cloth, back(point, way) = keep how far one has to go. sets = [the bands, the first of their points, the triangles of the cloth under them: from, end] of the plain and of the fine one */
export function* laid(sets, at, geo, on, back) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, I = geo.index.array;
  for (const [B, first, from, end] of sets) {
    const K = B.cols, cols = K > 2 ? ACROSS.near : ACROSS.road, mid = (i) => { const o = [0, 0, 0]; for (let k = 0; k < K; k++) { const p = at3(P, at(first + i + k)); for (let e = 0; e < 3; e++) o[e] += p[e] / K; } return o; }, lines = B.rows.map(([a, n]) => Array.from({ length: n }, (_, i) => mid(a + i * K))), skin = clothOf(P, I, from, end, lines, on); yield;
    for (const [q, [a, , w, step]] of B.rows.entries()) { const C = lines[q], M = C.map((_, i) => at3(N, at(first + a + i * K))); lay(skin, C, M, w, cols, step, Math.min(0.06, step * C.length * 0.12), 0.05).forEach(([row], i) => row.forEach((p, k) => { const j = at(first + a + i * K + k); back(j, sub(p, at3(P, j))); })); } yield;
  }
}
