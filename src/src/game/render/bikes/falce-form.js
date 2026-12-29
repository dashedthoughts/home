// FALCE's tools are VELENO's (veleno-form.js) with another way to cut a panel: straight from its outline, corner to corner, instead of out of a grid. So every measured corner stays exactly where it is,
// the narrow bars of a bare frame hold together, and a flat panel costs next to nothing. Millimetres [z, y] or [x, y, z] as there.
import { Skin, outline, lay } from '../marques/skin.js';
import { tolerance as tell, abs } from './veleno-form.js';

export * from './veleno-form.js';
const { hypot, min, max } = Math;
let fine = 0.45; export const tolerance = (mm) => { fine = mm; tell(mm); };

/** triangles that fill a ring of points [a, b] with holes in it: ears are cut off one by one, then every inner edge that lies the long way across is turned */
function fill(P, ring, holes) {
  const X = (i, j, k) => (P[j][0] - P[i][0]) * (P[k][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[k][0] - P[i][0]), area = (r) => r.reduce((s, i, k) => { const j = r[(k + 1) % r.length]; return s + P[i][0] * P[j][1] - P[j][0] * P[i][1]; }, 0), far = (i, j) => hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  let R = area(ring) < 0 ? [...ring].reverse() : [...ring]; const H = holes.map((h) => (area(h) > 0 ? [...h].reverse() : [...h]));
  while (H.length) { let best = null; const E = [R, ...H].flatMap((r) => r.map((i, k) => [i, r[(k + 1) % r.length]])); // a hole is joined to the ring by the shortest way that crosses nothing
    H.forEach((h, n) => h.forEach((j, v) => R.forEach((i, u) => { const d = far(i, j); if ((!best || d < best.d) && !E.some(([p, q]) => p !== i && q !== i && p !== j && q !== j && X(i, j, p) > 0 !== X(i, j, q) > 0 && X(p, q, i) > 0 !== X(p, q, j) > 0)) best = { d, n, u, v }; })));
    const h = H.splice(best.n, 1)[0]; R = [...R.slice(0, best.u + 1), ...h.slice(best.v), ...h.slice(0, best.v + 1), ...R.slice(best.u)]; }
  const t = []; while (R.length > 3) { let best = -1, w = -2; for (let k = 0; k < R.length; k++) { const a = R[(k + R.length - 1) % R.length], b = R[k], c = R[(k + 1) % R.length], s = X(a, b, c); if (s <= 1e-12) continue; if (R.some((p) => p !== a && p !== b && p !== c && X(a, b, p) >= -1e-13 && X(b, c, p) >= -1e-13 && X(c, a, p) >= -1e-13)) continue; const q = s / max(far(a, b), far(b, c), far(c, a)) ** 2; if (q > w) { w = q; best = k; } }
    if (best < 0) { best = R.findIndex((b, k) => abs(X(R[(k + R.length - 1) % R.length], b, R[(k + 1) % R.length])) <= 1e-12); if (best < 0) break; R.splice(best, 1); continue; } t.push([R[(best + R.length - 1) % R.length], R[best], R[(best + 1) % R.length]]); R.splice(best, 1); }
  if (R.length === 3 && X(...R) > 1e-12) t.push([...R]);
  for (let round = 0, hit = 1; hit && round < 30; round++) { hit = 0; const M = new Map(); t.forEach((q, n) => q.forEach((i, k) => M.set(i * 1e5 + q[(k + 1) % 3], n))); // turned until no point lies in the circle of another triangle
    for (let n = 0; n < t.length && !hit; n++) for (let k = 0; k < 3; k++) { const i = t[n][k], j = t[n][(k + 1) % 3], a = t[n][(k + 2) % 3], o = M.get(j * 1e5 + i); if (o === undefined || o === n) continue; const b = t[o].find((p) => p !== i && p !== j); if (b === undefined || X(a, i, b) <= 1e-11 || X(b, j, a) <= 1e-11) continue; const ang = (p) => { const u = [P[i][0] - P[p][0], P[i][1] - P[p][1]], v = [P[j][0] - P[p][0], P[j][1] - P[p][1]]; return Math.atan2(abs(u[0] * v[1] - u[1] * v[0]), u[0] * v[0] + u[1] * v[1]); }; if (ang(a) + ang(b) > Math.PI + 1e-6) { t[n] = [a, i, b]; t[o] = [b, j, a]; hit = 1; round -= 0.97; break; } } }
  return t.flat();
}
/** parts the edges where the surface bends between their ends */
function bend(S, t, least, ridge) {
  const M = new Map(), at = (i, j) => { if (i > j) [i, j] = [j, i]; const key = i * 1e6 + j; let k = M.get(key); if (k !== undefined) return k; const p = S.p[i], q = S.p[j], a = (S.a[i] + S.a[j]) / 2, b = (S.b[i] + S.b[j]) / 2, l = hypot(S.a[i] - S.a[j], S.b[i] - S.b[j]) * 1000; k = -1; if (l > least) { const f = S.f(a, b); let off = 0; for (const w of [0.25, 0.5, 0.75]) off = max(off, abs(S.f(S.a[i] + (S.a[j] - S.a[i]) * w, S.b[i] + (S.b[j] - S.b[i]) * w)[0] - p[0] - (q[0] - p[0]) * w) * 1000); if (off > fine * 1.8 || (ridge && fine < 3 && l > least * 3 && ridge(a, b) < l * 0.5)) { k = S.p.length; S.p.push(f); S.a.push(a); S.b.push(b); } } M.set(key, k); return k; };
  for (let r = 0; r < 5; r++) { const o = []; let hit = 0; for (let n = 0; n < t.length; n += 3) { const v = [t[n], t[n + 1], t[n + 2]], e = [at(v[0], v[1]), at(v[1], v[2]), at(v[2], v[0])], c = (e[0] >= 0) + (e[1] >= 0) + (e[2] >= 0); if (!c) { o.push(...v); continue; } hit = 1; if (c === 3) { o.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], e[0], e[1], e[2]); continue; } const k = c === 1 ? e.findIndex((x) => x >= 0) : e.findIndex((x) => x < 0), A = v[k], B = v[(k + 1) % 3], C = v[(k + 2) % 3]; if (c === 1) o.push(A, e[k], C, e[k], B, C); else { const x = e[(k + 1) % 3], y = e[(k + 2) % 3]; o.push(A, B, x, A, x, y, y, x, C); } } t = o; if (!hit) break; }
  return t;
}
/** the free edges of a list of triangles, each the way its triangle runs */
const rim = (t) => { const E = new Set(); for (let n = 0; n < t.length; n += 3) for (let k = 0; k < 3; k++) E.add(t[n + k] * 1e6 + t[n + ((k + 1) % 3)]); const o = []; for (const e of E) { const i = Math.floor(e / 1e6), j = e % 1e6; if (!E.has(j * 1e6 + i)) o.push([i, j]); } return o; };
const run = (g) => { let r; while (!(r = g.next()).done); return r.value; };

/**
 * A panel. out = its outline [z, y, round corner], X(z, y) = how far out it stands, holes = [{ out, deep, slot, floor }] cut through it, with walls that go in; creases = lines it folds along,
 * th = how deep its edge is, d = no facet is made smaller than 0.4 of this by a bend in it, flip = -1: the left side
 */
export function panel(m, { out, X, slot, holes = [], creases = [], th = 5, d = 15, edge = slot, flip = 1 }) {
  const f = (z, y) => [(X(z * 1000, y * 1000) * flip) / 1000, y, z], S = new Skin(f, [], []), line = (o) => outline(o.map(([z, y, r = 0]) => [z / 1000, y / 1000, r / 1000]), fine < 3 ? 4 : 1).pts, add = (pts) => pts.map(([a, b]) => { S.a.push(a); S.b.push(b); S.p.push(f(a, b)); return S.p.length - 1; });
  const ring = add(line(out)), H = holes.map((h) => add(line(h.out))), P = S.a.map((a, i) => [a, S.b[i]]), fold = creases.length ? (a, b) => min(...creases.map((c) => abs(c(a * 1000, b * 1000)))) : null;
  let t = bend(S, fill(P, ring, H), d * 0.4, fold); for (const c of creases) t = S.along(t, (_, z, y) => c(z * 1000, y * 1000) / 1000);
  const E = rim(t), next = new Map(E), own = holes.map((h, k) => { const q = []; let i = H[k][0]; do { q.push([i, next.get(i)]); i = next.get(i); } while (i !== undefined && i !== H[k][0]); return q; }), taken = new Set(own.flat().map((e) => e[0])), wall = (seam, deep, s) => { if (deep && seam.length) lay(m, S.fold(seam, () => [(-deep * flip) / 1000, 0, 0]), s); };
  wall(E.filter((e) => !taken.has(e[0])), th, edge);
  holes.forEach((h, k) => { const deep = h.deep ?? 16; wall(own[k], deep, h.slot ?? slot); if (h.floor !== undefined) lay(m, run(S.take(fill(P, H[k], []), { f: (z, y) => { const q = f(z, y); return [q[0] - (flip * deep) / 1000, q[1], q[2]]; } })), h.floor); });
  lay(m, run(S.take(t)), slot);
}
