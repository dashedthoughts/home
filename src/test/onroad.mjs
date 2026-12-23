// For the checks: does anything drawn stand in a lane somebody can drive in?
/** a bag the drawing code can fill without a screen */
export const bag = () => ({ a: { position: [], normal: [], aC: [], uv: [], aG: [] }, idx: [], n: 0 });
/** every spot where the triangles stand between 'low' and 'high' metres above a road of the open map, at least 'edge' metres inside it: [path number, s, x, height] */
export function standing(T, b, { low = 0.25, high = 3, edge = 0.45, own = null } = {}) {
  const P = b.a.position, cell = 8, grid = new Map(), o = {}, hits = [];
  T.paths.forEach((path, pi) => { for (let s = 0; s < path.L; s += 2) { T.sample(path, s, o); const k = `${Math.floor(o.x / cell)},${Math.floor(o.z / cell)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([pi, s, o.x, o.y, o.z]); } });
  const seen = new Set(), at = (x, y, z) => {
    const key = `${Math.round(x * 3)},${Math.round(y * 3)},${Math.round(z * 3)}`; if (seen.has(key)) return; seen.add(key); const best = new Map(), i = Math.floor(x / cell), j = Math.floor(z / cell);
    for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (const q of grid.get(`${i + a},${j + c}`) || []) { if (Math.abs(q[3] - y) > 6) continue; const d = (q[2] - x) ** 2 + (q[4] - z) ** 2, key = q[0] * 1e4 + Math.floor(q[1] / 80), was = best.get(key); if (!was || d < was[0]) best.set(key, [d, q[1], q[0]]); }
    for (const [, s0, pi] of best.values()) { const path = T.paths[pi]; let s = s0;
      for (let k = 0; k < 3; k++) { T.sample(path, path.closed ? T.wrap(s) : Math.max(0, Math.min(path.L, s)), o); s += (x - o.x) * Math.sin(o.h) - (z - o.z) * Math.cos(o.h); }
      if (!path.closed && (s < 0 || s > path.L)) continue; T.sample(path, path.closed ? T.wrap(s) : s, o);
      const X = (x - o.x) * Math.cos(o.h) + (z - o.z) * Math.sin(o.h), h = y - (o.y - Math.sin(o.cam) * X); if (X > -o.wl + edge && X < o.wr - edge && h > low && h < high) hits.push([pi, Math.round(path.closed ? T.wrap(s) : s), +X.toFixed(1), +h.toFixed(2)]); }
  };
  for (let t = 0; t < b.idx.length; t += 3) {
    const [A, B, C] = [0, 1, 2].map((k) => { const v = b.idx[t + k] * 3; return [P[v], P[v + 1], P[v + 2]]; }), n = Math.max(1, Math.ceil(Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]), Math.hypot(B[0] - C[0], B[1] - C[1], B[2] - C[2])) / 0.5));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; at(A[0] * w + B[0] * u + C[0] * v, A[1] * w + B[1] * u + C[1] * v, A[2] * w + B[2] * u + C[2] * v); }
  }
  return hits;
}
/** neighbouring spots as one line of text */
export function spots(hits) { const m = new Map(); for (const [p, s, x, h] of hits) { const k = `path ${p} s ${Math.floor(s / 20) * 20}`, q = m.get(k) || [99, -99, 0, 99]; m.set(k, [Math.min(q[0], x), Math.max(q[1], x), Math.max(q[2], h), Math.min(q[3], h)]); } return [...m].map(([k, q]) => `${k}: x ${q[0]} to ${q[1]}, ${q[3]} to ${q[2]} m up`); }
