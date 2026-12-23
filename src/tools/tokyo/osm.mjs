// Reads one OpenStreetMap API extract (JSON) and turns it into plain metres: x east, z south, origin at the middle of the extract.
// Nothing here keeps a shop or company name: only shapes, heights, floors, classes and counts leave this file.
import { readFileSync } from 'node:fs';

export const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : null; };
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s) / 2; };
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const centre = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
/** the rectangle that fits a footprint best: { x, z, w (long side), d, h (heading of the long side, degrees) } */
export function box(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = dist(a, b); if (L < 1) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const q of p) { const s = q[0] * u[0] + q[1] * u[1], t = -q[0] * u[1] + q[1] * u[0]; x0 = Math.min(x0, s); x1 = Math.max(x1, s); z0 = Math.min(z0, t); z1 = Math.max(z1, t); }
    const A = (x1 - x0) * (z1 - z0); if (best && best.A <= A) continue;
    const cs = (x0 + x1) / 2, ct = (z0 + z1) / 2, long = x1 - x0 >= z1 - z0, v = long ? u : [-u[1], u[0]];
    best = { A, x: cs * u[0] - ct * u[1], z: cs * u[1] + ct * u[0], w: Math.max(x1 - x0, z1 - z0), d: Math.min(x1 - x0, z1 - z0), h: ((Math.atan2(v[0], -v[1]) * 180 / Math.PI) % 180 + 180) % 180 };
  }
  return best;
}
/** drop points that lie within tol metres of the line through their neighbours */
export function simplify(p, tol) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], L = dist(a, b) || 1e-6; let far = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const q = p[i], d = L < 0.01 ? dist(a, q) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (d > far) { far = d; k = i; } }
  return far <= tol ? [a, b] : [...simplify(p.slice(0, k + 1), tol).slice(0, -1), ...simplify(p.slice(k), tol)];
}

export function load(file) {
  const raw = JSON.parse(readFileSync(file, 'utf8')), b = raw.bounds, lat0 = (b.minlat + b.maxlat) / 2, lon0 = (b.minlon + b.maxlon) / 2;
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), kz = 110950, node = new Map(), ways = [], rels = [];
  for (const e of raw.elements) if (e.type === 'node') node.set(e.id, { p: [(e.lon - lon0) * kx, -(e.lat - lat0) * kz], t: e.tags || {} });
  const wayById = new Map();
  for (const e of raw.elements) if (e.type === 'way') { const ids = e.nodes.filter((i) => node.has(i)), w = { id: e.id, ids, p: ids.map((i) => node.get(i).p), t: e.tags || {}, whole: ids.length === e.nodes.length }; ways.push(w); wayById.set(e.id, w); }
  for (const e of raw.elements) if (e.type === 'relation') rels.push(e);

  // buildings: closed ways, and the outer rings of building relations
  const builds = [], parts = [], add = (id, p, t) => { if (p.length < 4) return; const q = dist(p[0], p[p.length - 1]) < 0.05 ? p.slice(0, -1) : p; if (area(q) < 8) return; (t.building ? builds : parts).push({ id, p: q, t, A: area(q), c: centre(q) }); };
  for (const w of ways) if ((w.t.building || w.t['building:part']) && w.whole) add(w.id, w.p, w.t);
  for (const r of rels) if (r.tags?.building && r.tags.type === 'multipolygon') {
    let segs = r.members.filter((m) => m.type === 'way' && m.role !== 'inner' && wayById.has(m.ref)).map((m) => wayById.get(m.ref)).filter((w) => w.whole).map((w) => [...w.ids]);
    while (segs.length) { const ring = segs.shift(); let go = true; while (go && ring[0] !== ring[ring.length - 1]) { go = false; for (let i = 0; i < segs.length; i++) { const s = segs[i], e = ring[ring.length - 1]; if (s[0] === e || s[s.length - 1] === e) { if (s[0] !== e) s.reverse(); ring.push(...s.slice(1)); segs.splice(i, 1); go = true; break; } } } if (ring[0] === ring[ring.length - 1]) add(r.id, ring.map((i) => node.get(i).p), r.tags); }
  }
  // how many places of business stand inside each footprint: a count, never a name
  const biz = []; for (const n of node.values()) if (n.t.shop || /restaurant|cafe|bar|pub|fast_food|nightclub|karaoke|bank|clinic|pharmacy|cinema|theatre|arcade/.test(n.t.amenity || '') || n.t.office || /amusement_arcade|hotel|gallery/.test((n.t.leisure || '') + (n.t.tourism || ''))) biz.push(n.p);
  const grid = new Map(), key = (x, z) => Math.floor(x / 25) + ',' + Math.floor(z / 25);
  for (const B of builds) { B.biz = 0; const x = B.p.map((q) => q[0]), z = B.p.map((q) => q[1]); B.bb = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; for (let i = Math.floor(B.bb[0] / 25); i <= Math.floor(B.bb[2] / 25); i++) for (let j = Math.floor(B.bb[1] / 25); j <= Math.floor(B.bb[3] / 25); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(B); } }
  const near = (x, z) => grid.get(key(x, z)) || [];
  for (const q of biz) for (const B of near(...q)) if (inside(B.p, ...q)) { B.biz++; break; }
  for (const P of parts) for (const B of near(...P.c)) if (inside(B.p, ...P.c)) { (B.parts ||= []).push(P); break; }
  const trees = [...node.values()].filter((n) => n.t.natural === 'tree').map((n) => n.p);
  for (const w of ways) if (w.t.natural === 'tree_row') w.row = true;
  return { node, ways, rels, builds, parts, trees, near, lat0, lon0, kx, kz };
}

const hash = (n) => { let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/**
 * Give every building a height and say where it came from: src 0 = a height in the map, 1 = its floors times the usual floor height here,
 * 2 = a guess, drawn from known neighbours of about the same footprint (a draw, not an average, so the ragged roofline of the street stays).
 */
export function heights(M, opts = {}) {
  const { cap = 999, low = null } = opts, r = [];
  for (const B of M.builds) {
    const ph = (B.parts || []).map((q) => num(q.t.height)).filter((v) => v > 3 && v < 700), h = num(B.t.height), l = num(B.t['building:levels']);
    B.levels = l > 0 && l < 80 ? l : null; B.h = h > 2.5 && h < 700 ? h : ph.length ? Math.max(...ph) : null; B.src = B.h ? 0 : 2;
    if (B.h && B.levels > 2 && B.h / B.levels > 2.4 && B.h / B.levels < 7) r.push((B.h - 2) / B.levels);
  }
  r.sort((a, b) => a - b); const floor = Math.min(4, r.length > 12 ? r[r.length >> 1] : 3.6);
  for (const B of M.builds) if (!B.h) { const pl = (B.parts || []).map((q) => num(q.t['building:levels'])).filter((v) => v > 0 && v < 80), l = B.levels || (pl.length ? Math.max(...pl) : null); if (l) { B.h = l * floor + 2; B.src = 1; B.levels = l; } }
  // the rows of shops built in under a railway or an expressway are as high as its deck, not as high as their neighbours
  const decks = []; for (const w of M.ways) if ((/^motorway/.test(w.t.highway || '') || (w.t.railway === 'rail' && num(w.t.layer) > 0)) && w.t.tunnel !== 'yes') for (let i = 1; i < w.p.length; i++) { const n = Math.ceil(dist(w.p[i - 1], w.p[i]) / 6); for (let k = 0; k < n; k++) decks.push([w.p[i - 1][0] + (w.p[i][0] - w.p[i - 1][0]) * k / n, w.p[i - 1][1] + (w.p[i][1] - w.p[i - 1][1]) * k / n]); }
  for (const q of decks) for (const B of M.near(...q)) if (B.src === 2 && !B.under && inside(B.p, ...q)) { B.under = true; B.h = 6.5; }
  const known = M.builds.filter((B) => B.src < 2 && B.h > 4);
  for (const B of M.builds) if (B.src === 2 && !B.under) {
    const w = known.map((K) => { const d = dist(K.c, B.c), a = Math.log(K.A / B.A); return Math.exp(-d / 70) * Math.exp(-a * a * 1.6); });
    let s = 0; for (const v of w) s += v; let u = hash(B.id % 2147483647) * s, k = 0; while (k < w.length - 1 && (u -= w[k]) > 0) k++;
    const small = low && low(B), bx = B.bx ||= box(B.p);
    B.h = small === 2 ? 5.4 + 2.2 * hash(B.id % 1999999973) : small ? 6.4 + 3.2 * Math.floor(hash(B.id % 1999999973) * 2.3) : Math.min(cap, (known[k]?.h || 14) * (0.94 + 0.12 * hash(B.id % 1000003)), 7 * Math.max(4, bx?.d || 4) + 4);
  }
  return { floor, share: [0, 1, 2].map((k) => M.builds.filter((B) => B.src === k).length / M.builds.length) };
}
