// Surveys the real streets of Tokyo into one small module the game can read.
//   node tools/tokyo/survey.mjs <folder of OpenStreetMap extracts> <work folder> [place,place]
// The work folder keeps one result per place, so one place can be done again by itself; name no places to do all of them.
// Input: one OSM API extract per place (shibuya.json, omotesando.json ...). Output: src/game/render/tokyo/lots.js.
// How: walk each street's centre line in quarter-metre steps, look square to each side, and note the first building met. A run of steps that meets the
// same building is one frontage; a run that meets nothing is a gap, and if a road leaves through it, a side street.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLACES } from './places.mjs';
import { load, heights, box, dist, area, simplify, num } from './osm.mjs';
import { extras } from './extras.mjs';

const dir = process.argv[2], work = process.argv[3], only = process.argv[4]?.split(','), STEP = 0.25, r1 = (v) => Math.round(v * 10) / 10, med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const ROAD = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const layer = (t) => parseInt(t.layer || 0) || 0;

/** follow the mapped road through the via points; on a road of two halves, sit midway between them */
function centreline(M, st) {
  if (st.line) return st.via;
  const ok = new Set([...ROAD, ...(st.kinds || [])]); ok.delete('motorway');
  const G = new Map(), link = (a, b, d, n) => { if (!G.has(a)) G.set(a, []); G.get(a).push([b, d, n]); };
  for (const w of M.ways) if (ok.has(w.t.highway) && layer(w.t) >= 0 && w.t.area !== 'yes') for (let i = 1; i < w.ids.length; i++) { const d = dist(w.p[i - 1], w.p[i]); link(w.ids[i - 1], w.ids[i], d, w); link(w.ids[i], w.ids[i - 1], d, w); }
  const snap = (q) => { let b = null, bd = 1e9; for (const id of G.keys()) { const d = dist(M.node.get(id).p, q); if (d < bd) { bd = d; b = id; } } if (bd > 25) console.warn('   far snap', st.id, q, r1(bd)); return b; };
  const pts = [], stops = st.via.map(snap);
  for (let k = 1; k < stops.length; k++) {
    const D = new Map([[stops[k - 1], 0]]), P = new Map(), open = [stops[k - 1]], done = new Set();
    // stay near the straight line between the two stops, so that the route does not run round the block
    const A = M.node.get(stops[k - 1]).p, B = M.node.get(stops[k]).p, L = dist(A, B) || 1, off = (q) => Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / L;
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (D.get(open[i]) < D.get(open[bi])) bi = i; const a = open.splice(bi, 1)[0]; if (a === stops[k]) break; if (done.has(a)) continue; done.add(a); for (const [b, d] of G.get(a) || []) { const nd = D.get(a) + d * (1 + off(M.node.get(b).p) / 30); if (nd < (D.get(b) ?? 1e9)) { D.set(b, nd); P.set(b, a); open.push(b); } } }
    if (!D.has(stops[k])) { console.warn('   no route', st.id, k); if (!pts.length) pts.push(A); pts.push(B); continue; }
    const seg = []; for (let a = stops[k]; a !== undefined; a = P.get(a)) seg.unshift(M.node.get(a).p); pts.push(...(pts.length ? seg.slice(1) : seg));
  }
  return pts;
}
/** even steps along a polyline, corners rounded over a few metres: [x, z, ux, uz] */
function walk(p, step = STEP) {
  const q = [p[0]]; for (const a of p) if (dist(a, q[q.length - 1]) > 0.3) q.push(a);
  const out = []; let carry = 0;
  for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], L = dist(a, b); for (let s = carry; s < L; s += step) out.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]); carry = (carry - L) % step; if (carry < 0) carry += step; }
  const R = Math.round(4 / step), s = out.map((_, i) => { let x = 0, z = 0, n = 0; const r = Math.min(R, i, out.length - 1 - i); for (let j = i - r; j <= i + r; j++) { x += out[j][0]; z += out[j][1]; n++; } return [x / n, z / n]; });
  return s.map((o, i) => { const k = Math.min(R, i, s.length - 1 - i) || 1, a = s[Math.max(0, i - k)], b = s[Math.min(s.length - 1, i + k)], L = dist(a, b) || 1; return [o[0], o[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
}
const crossAt = (ax, az, dx, dz, p, q) => { const ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return null; const t = ((p[0] - ax) * ez - (p[1] - az) * ex) / den, u = ((p[0] - ax) * dz - (p[1] - az) * dx) / den; return t > 0 && u >= 0 && u <= 1 ? t : null; };
/** the two halves of a road join and part at big crossings, and the route can fold back on itself there: cut every fold */
function unfold(W) {
  const out = []; let i = 0;
  while (i < W.length) { out.push([W[i][0], W[i][1]]); let j = i + 1; for (let k = Math.min(W.length - 1, i + 800); k > i + 28; k--) if (Math.hypot(W[k][0] - W[i][0], W[k][1] - W[i][1]) < (k - i) * STEP * 0.42) { j = k; break; } i = j; }
  return out;
}
/** the other half of a divided road at this step: how far right of us (or null) */
function twin(M, st, o, names) {
  let best = null;
  for (const w of names) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], L = dist(a, b); if (L < 4) continue; if (Math.abs(((b[0] - a[0]) * o[2] + (b[1] - a[1]) * o[3]) / L) < 0.94) continue; for (const s of [1, -1]) { const t = crossAt(o[0], o[1], -o[3] * s, o[2] * s, a, b); if (t && t > 3 && t < 34 && (!best || t < Math.abs(best))) best = t * s; } }
  return best;
}

// not walls: canopies, things under the ground, and the glass boxes over station stairs that stand on the pavement
const skipB = (B, st) => /^(roof|bridge|construction|hut|shed)$/.test(B.t.building) || layer(B.t) < 0 || B.t.location === 'underground' || (!st.tight && !st.low && B.A < 70 && (B.src < 2 ? B.h < 6.5 : B.A < 25));
const cls = (B, st) => {
  const b = B.t.building, a = B.t.amenity || '';
  if (/temple|shrine|church|chapel|religious/.test(b) || a === 'place_of_worship') return 't';
  if (/train_station|transportation/.test(b) || B.t.railway || B.t.public_transport) return 'r';
  if (/hotel/.test(b) || B.t.tourism === 'hotel') return 'i';
  if (/school|university|college|public|hospital|government|civic|kindergarten/.test(b) || /school|university|college|townhall|library|hospital/.test(a)) return 'p';
  if (/apartments|house|detached|residential|dormitory|terrace/.test(b)) return B.biz > 1 ? 's' : 'h';
  if (/retail|supermarket|kiosk/.test(b) || B.t.shop) return 's';
  if (b === 'office' || B.t.office) return 'o';
  if (B.biz) return B.h > 60 && B.A > 900 && B.biz < 6 ? 'o' : 's';
  if (B.A > 700 && B.h > 28) return 'o';
  return st.cls;
};

function survey(whole, st, place) {
  let W = walk(centreline(whole, st));
  // only what lies near this street
  const x0 = Math.min(...W.map((o) => o[0])) - 70, x1 = Math.max(...W.map((o) => o[0])) + 70, z0 = Math.min(...W.map((o) => o[1])) - 70, z1 = Math.max(...W.map((o) => o[1])) + 70;
  const M = { ...whole, ways: whole.ways.filter((w) => w.t.highway && (w.bb ||= [0, 1].map((k) => [Math.min(...w.p.map((q) => q[k])), Math.max(...w.p.map((q) => q[k]))]))[0][0] < x1 && w.bb[0][1] > x0 && w.bb[1][0] < z1 && w.bb[1][1] > z0) };
  const [ox, oz] = place.origin;
  if (!st.line) {
    // which road names carry this street, then slide on to the middle of the pair
    const cnt = new Map(); for (let i = 0; i < W.length; i += 20) for (const w of M.ways) if (ROAD.has(w.t.highway) && w.t.highway !== 'motorway' && w.t.oneway === 'yes' && layer(w.t) >= 0) for (let k = 1; k < w.p.length; k++) { const a = w.p[k - 1], b = w.p[k]; const L = dist(a, b) || 1, t = Math.max(0, Math.min(1, ((W[i][0] - a[0]) * (b[0] - a[0]) + (W[i][1] - a[1]) * (b[1] - a[1])) / L / L)); if (Math.hypot(W[i][0] - a[0] - (b[0] - a[0]) * t, W[i][1] - a[1] - (b[1] - a[1]) * t) < 1.5) { cnt.set(w.t.name || '-', (cnt.get(w.t.name || '-') || 0) + 1); break; } }
    const main = [...cnt].filter((c) => c[0] !== '-').sort((a, b) => b[1] - a[1])[0];
    if (main && main[1] * 20 > W.length * 0.25) {
      const names = M.ways.filter((w) => w.t.name === main[0] && w.t.oneway === 'yes' && layer(w.t) >= 0 && w.t.highway !== 'motorway' && !/_link/.test(w.t.highway)), off = W.map((o, i) => (i % 8 ? undefined : twin(M, st, o, names)));
      const good = off.filter((v) => v !== undefined && v !== null); st.divided = good.length > off.filter((v) => v !== undefined).length * 0.4;
      if (st.divided) { // the middle of the pair, wherever there is a pair; our own line where there has been none for forty metres
        const P = []; let last = -999; for (let i = 0; i < W.length; i += 8) { const v = off[i]; if (v !== null) { P.push([W[i][0] - W[i][3] * v / 2, W[i][1] + W[i][2] * v / 2]); last = i; } else if ((i - last) * STEP > 40 && !off.slice(i, i + 160).some((q) => q)) P.push([W[i][0], W[i][1]]); }
        W = walk(P.map((q, i) => { const r = Math.min(4, i, P.length - 1 - i); let x = 0, z = 0; for (let j = i - r; j <= i + r; j++) { x += P[j][0]; z += P[j][1]; } return [x / (2 * r + 1), z / (2 * r + 1)]; })); st.half = Math.abs(med(good)); }
    }
    W = walk(unfold(W));
  }
  const N = W.length, max = st.tight ? 8 : 60, sides = [];
  const roads = M.ways.filter((w) => (ROAD.has(w.t.highway) || w.t.highway === 'pedestrian' || w.t.highway === 'service' || (w.t.highway === 'footway' && !w.t.footway) || w.t.highway === 'path') && w.t.highway !== 'motorway' && layer(w.t) >= 0 && layer(w.t) < 1 && w.t.area !== 'yes');
  for (const s of [-1, 1]) {
    const hit = new Array(N).fill(null);
    for (let i = 0; i < N; i++) {
      const [x, z, ux, uz] = W[i], dx = -uz * s, dz = ux * s, seen = new Set(); let bt = max, bb = null, ba = 0;
      for (let t = 0; t <= max + 25; t += 12) for (const B of M.near(x + dx * t, z + dz * t)) { if (seen.has(B) || skipB(B, st)) continue; seen.add(B); for (let k = 0, j = B.p.length - 1; k < B.p.length; j = k++) { const v = crossAt(x, z, dx, dz, B.p[j], B.p[k]); if (v && v < bt && v > (st.tight || st.low ? 0.6 : 2.2)) { bt = v; bb = B; const L = dist(B.p[j], B.p[k]) || 1, c = ((B.p[k][0] - B.p[j][0]) * ux + (B.p[k][1] - B.p[j][1]) * uz) / L, n = ((B.p[k][0] - B.p[j][0]) * dx + (B.p[k][1] - B.p[j][1]) * dz) / L; ba = Math.atan(n / (Math.abs(c) < 1e-3 ? 1e-3 : c)) * 180 / Math.PI; } } }
      if (bb) hit[i] = [bb, bt, ba];
    }
    const wall = med(hit.filter(Boolean).map((h) => h[1])), lim = st.tight ? 6 : wall + Math.max(7, wall * 0.45);
    for (let i = 0; i < N; i++) if (hit[i] && hit[i][1] > lim) hit[i] = null;
    // runs of the same building; a sliver seen deep between two neighbours is a gap
    let runs = []; for (let i = 0; i < N; i++) { const b = hit[i]?.[0] || null, l = runs[runs.length - 1]; if (l && l.b === b) l.j = i; else runs.push({ b, i, j: i }); }
    const W2 = (r) => (r.j - r.i + 1) * STEP, off = (r) => med(hit.slice(r.i, r.j + 1).map((h) => h[1]));
    for (const r of runs) if (r.b) { r.off = off(r); }
    runs = runs.map((r, k) => { const a = runs[k - 1], b = runs[k + 1], n = Math.min(a?.off ?? 99, b?.off ?? 99); return r.b && W2(r) < 1.6 && (r.off > n + 1.5 || W2(r) < 0.6) ? { ...r, b: null } : r; });
    const join = (L) => { const o = []; for (const r of L) { const l = o[o.length - 1]; if (l && l.b === r.b) l.j = r.j; else o.push({ ...r }); } return o; };
    runs = join(runs);
    for (let k = 1; k < runs.length - 1; k++) if (!runs[k].b && runs[k - 1].b === runs[k + 1].b && W2(runs[k]) < 5) runs[k].b = runs[k - 1].b;
    runs = join(runs);
    // does a road leave through this gap?
    for (const r of runs) if (!r.b) {
      r.w = W2(r); r.kind = r.w < 1.5 ? null : 'gap';
      if (r.w >= 1.5) { const a = W[Math.max(0, r.i - 4)], b = W[Math.min(N - 1, r.j + 4)], P = (o, t) => [o[0] - o[3] * s * t, o[1] + o[2] * s * t], A = P(a, wall + 1.5), B = P(b, wall + 1.5); let best = 0;
        for (const w of roads) for (let k = 1; k < w.p.length; k++) { const L = dist(A, B) || 1, t = crossAt(A[0], A[1], (B[0] - A[0]) / L, (B[1] - A[1]) / L, w.p[k - 1], w.p[k]); if (t && t < L) { const rank = ROAD.has(w.t.highway) ? 3 : w.t.highway === 'pedestrian' ? 2.5 : 2, d = dist(w.p[k - 1], w.p[k]) || 1, m = W[(r.i + r.j) >> 1], cs = ((w.p[k][0] - w.p[k - 1][0]) * m[2] + (w.p[k][1] - w.p[k - 1][1]) * m[3]) / d; if (Math.abs(cs) < 0.85 && rank > best) { best = rank; r.kind = rank === 3 ? 'road' : 'lane'; r.lean = Math.round(90 - Math.acos(Math.abs(cs)) * 180 / Math.PI); r.wd = num(w.t.width); } } }
        if (r.kind === 'gap' && r.w > 14) r.kind = 'open'; }
    }
    const lots = [];
    for (let k = 0; k < runs.length; k++) { const r = runs[k]; if (!r.b) { lots.push(r); continue; }
      const B = r.b, w = W2(r), m = W[(r.i + r.j) >> 1], nx = -m[3] * s, nz = m[2] * s, h = hit.slice(r.i, r.j + 1).filter((q) => q && q[0] === B); const o0 = med(h.map((q) => q[1]));
      let far = 0; for (const q of B.p) far = Math.max(far, (q[0] - m[0]) * nx + (q[1] - m[1]) * nz); const full = far - o0, c = cls(B, st);
      const turn = (q, dirn) => q && !q.b && (q.kind === 'road' || q.kind === 'lane') && q.w > 2.4;
      let H = B.h; if (B.src === 2 && st.cap) H = Math.min(H, st.cap);
      lots.push({ b: B, i: r.i, j: r.j, w, off: o0, d: Math.max(2, Math.min(full, B.A / w * 1.15, 120)), h: H, a: Math.round(med(h.map((q) => q[2]))), c, src: B.src, biz: Math.min(9, B.biz), k: (turn(runs[k - 1]) || k === 0 ? 1 : 0) + (turn(runs[k + 1]) || k === runs.length - 1 ? 2 : 0) });
    }
    sides.push({ wall, lots });
  }
  // pavements: the mapped footways that run along this street sit in the middle of them
  const walks = M.ways.filter((w) => w.t.footway === 'sidewalk'), pv = sides.map((S, k) => { const s = k ? 1 : -1, d = []; for (let i = 0; i < N; i += 24) { let b = null; for (const w of walks) for (let q = 1; q < w.p.length; q++) { const L = dist(w.p[q - 1], w.p[q]) || 1; if (Math.abs(((w.p[q][0] - w.p[q - 1][0]) * W[i][2] + (w.p[q][1] - w.p[q - 1][1]) * W[i][3]) / L) < 0.94) continue; const t = crossAt(W[i][0], W[i][1], -W[i][3] * s, W[i][2] * s, w.p[q - 1], w.p[q]); if (t && t < S.wall + 1 && (!b || t < b)) b = t; } if (b) d.push(b); } const v = 2 * (S.wall - med(d)); return d.length > N / 24 * 0.3 && v > 1 && v < 13 ? v : null; });
  // street trees within the pavements
  const tr = [[], []]; 
  for (const q of M.trees) { let b = null; for (let i = 0; i < N; i += 4) { const x = q[0] - W[i][0], z = q[1] - W[i][1], a = x * W[i][2] + z * W[i][3], o = -x * W[i][3] + z * W[i][2]; if (Math.abs(a) < 1 && Math.abs(o) < Math.max(sides[0].wall, sides[1].wall) + 1) { b = [i * STEP, o]; break; } } if (b) tr[b[1] < 0 ? 0 : 1].push(b); }
  const gaps = []; for (const t of tr) { t.sort((a, b) => a[0] - b[0]); for (let i = 1; i < t.length; i++) { const g = t[i][0] - t[i - 1][0]; if (g > 2 && g < 30) gaps.push(g); } }
  const trees = tr[0].length + tr[1].length > 5 ? { n: tr[0].length + tr[1].length, every: r1(med(gaps)), off: r1(med([...tr[0], ...tr[1]].map((q) => Math.abs(q[1])))) } : null;
  // ground: some buildings carry their ground height, enough to see a slope
  const el = []; for (const S of sides) for (const l of S.lots) if (l.b && num(l.b.t.ele) !== null) el.push([(l.i + l.j) / 2 * STEP, num(l.b.t.ele)]);
  let rise = null; if (el.length > 7) { const mx = el.reduce((a, q) => a + q[0], 0) / el.length, my = el.reduce((a, q) => a + q[1], 0) / el.length; let a = 0, b = 0; for (const q of el) { a += (q[0] - mx) * (q[1] - my); b += (q[0] - mx) ** 2; } rise = r1(a / b * 100); }
  const lanes = M.ways.filter((w) => ROAD.has(w.t.highway) && num(w.t.lanes) && layer(w.t) >= 0 && w.t.highway !== 'motorway' && w.p.some((q, k) => { const e = w.p[k + 1] || w.p[k - 1], L = dist(q, e) || 1; for (let i = 0; i < N; i += 8) if (Math.hypot(q[0] - W[i][0], q[1] - W[i][1]) < (st.divided ? st.half : 1.5) && Math.abs(((e[0] - q[0]) * W[i][2] + (e[1] - q[1]) * W[i][3]) / L) > 0.9) return true; return false; })).map((w) => num(w.t.lanes));
  return { st, W, sides, pv, trees, rise, len: N * STEP, lanes: lanes.length ? med(lanes) * (st.divided ? 2 : 1) : null, line: simplify(W.map((o) => [r1(o[0] - ox), r1(o[1] - oz)]), 0.8) };
}

// ---------------------------------------------------------------- pack
// A side is one string, items in the order you pass them. A building: "gap,width,setback,depth,height,turn,tag" with the gap, width and setback in tenths of a
// metre, depth and height in metres, turn in degrees, and tag = use letter + corner digit + height source digit + tenants digit. An opening: "=width,kind,lean".
// Ends, not widths, are rounded, so that nothing drifts along a long street.
const pack = (S) => { const out = []; let at = 0, gap = 0;
  for (const l of S.lots) { const e = Math.round((l.j + 1) * STEP * 10), w = e - at; at = e;
    if (!l.b) { if (l.kind) out.push(`=${w}${{ road: 'r', lane: 'l', gap: 'g', open: 'o' }[l.kind]}${l.lean || ''}`); else gap = w; continue; }
    out.push([gap || '', w, Math.abs(l.off - S.wall) < 0.25 ? '' : Math.round((l.off - S.wall) * 10), Math.round(l.d), Math.round(l.h), Math.abs(l.a) < 3 ? '' : l.a, l.c + l.k + l.src + l.biz].join(',')); gap = 0; }
  return out.join(';'); };

const out = {}, report = {}, D = {};
for (const [id, place] of Object.entries(PLACES)) {
  const keep = `${work}/${id}.json`;
  if (only && !only.includes(id)) { if (existsSync(keep)) { const k = JSON.parse(readFileSync(keep)); out[id] = k.out; report[id] = k.report; } continue; }
  const M = load(`${dir}/${id}.json`), hs = heights(M, { cap: id === 'ginza' ? 56 : id === 'daikoku' ? 20 : 150, low: id === 'omotesando' ? (B) => B.A < 130 && B.biz < 2 : id === 'tower' ? (B) => B.A < 90 && B.c[0] < -150 : id === 'kabukicho' ? (B) => ((B.A < 60 && B.c[0] > 195 && B.c[1] > -110 && B.c[1] < -10) || (B.c[0] < -198 && B.c[0] > -236 && B.c[1] > -5 && B.c[1] < 100) ? 2 : 0) : null });
  const rs = place.streets.map((st) => survey(M, st, place)), L = rs.flatMap((r) => r.sides.flatMap((s) => s.lots.filter((l) => l.b)));
  const share = [0, 1, 2].map((k) => Math.round(100 * L.filter((l) => l.src === k).length / Math.max(1, L.length)));
  report[id] = { lots: L.length, 'height from the map %': share[0], 'from floors %': share[1], 'guess %': share[2], 'floor height': r1(hs.floor), 'all buildings': M.builds.length, 'all guess %': Math.round(hs.share[2] * 100) };
  const X = extras(id, M, place, { box, simplify, dist, area, num, r1, layer });
  out[id] = { name: place.name, guess: share[2] / 100, floor: r1(hs.floor), streets: Object.fromEntries(rs.map((r) => { const st = r.st, [wl, wr] = r.sides.map((s) => r1(s.wall)), ww = wl + wr;
    // kerb to kerb: measured by hand where it matters; else what the mapped pavements leave; else the usual share. A lane under 10 metres has no pavement at all
    const n = st.lanes ?? r.lanes ?? 0, shared = ww < 10 || (st.kinds || []).includes('pedestrian') && st.id !== 'inokashira';
    let [pl, pr] = st.pave ?? r.pv, road = st.road ?? (pl && pr ? ww - pl - pr : 0), how = st.how || st.road ? st.how || 'aerial' : 'pavements';
    if (!st.road && (shared || road < Math.max(5, n * 2.75))) { road = shared ? ww : Math.min(ww - 4, n > 1 ? n * 3.1 : ww < 20 ? ww * 0.5 : ww * 0.6); pl = pr = null; how = shared ? 'shared' : 'guess'; }
    if (!pl || !pr) pl = pr = (ww - road) / 2;
    return [st.id, { name: st.name, len: Math.round(r.len), wall: [wl, wr], road: r1(road), lanes: n, pave: [r1(pl), r1(pr)], how, ...(r.rise !== null ? { rise: r.rise } : {}), ...(st.trees || r.trees ? { trees: st.trees || r.trees } : {}), line: r.line.flat(), L: pack(r.sides[0]), R: pack(r.sides[1]) }]; })), ...X };
  D[id] = { origin: place.origin, streets: rs.map((r) => ({ id: r.st.id, W: r.W.filter((_, i) => i % 2 === 0).map((o) => o.map((v) => +v.toFixed(3))), sides: r.sides.map((s) => ({ wall: s.wall, lots: s.lots.map((l) => ({ a: l.i * STEP, b: (l.j + 1) * STEP, off: l.off, d: l.d, h: l.h, src: l.src, kind: l.kind || null, w: l.w, c: l.c })) })) })) };
  writeFileSync(keep, JSON.stringify({ out: out[id], report: report[id], strips: D[id] }));
  for (const r of rs) { const f = (S) => { const l = S.lots.filter((q) => q.b), w = l.map((q) => q.w), h = l.map((q) => q.h), q = (a, p) => { const s = [...a].sort((x, y) => x - y); return r1(s[Math.floor(s.length * p)] ?? 0); }; return `${l.length} lots w ${q(w, 0.2)}/${q(w, 0.5)}/${q(w, 0.8)} h ${q(h, 0.2)}/${q(h, 0.5)}/${q(h, 0.8)} open ${S.lots.filter((x) => x.kind === 'road' || x.kind === 'lane').length}`; }; console.log(id.padEnd(10), r.st.id.padEnd(11), `len ${Math.round(r.len)}`, `wall ${r1(r.sides[0].wall)}+${r1(r.sides[1].wall)}`, `pave ${r.pv.map((v) => v && r1(v))}`, r.st.divided ? `divided ${r1(r.st.half)}` : '', `lanes ${r.lanes}`, 'rise', r.rise, 'trees', JSON.stringify(r.trees), '| L', f(r.sides[0]), '| R', f(r.sides[1])); }
}
console.table(report);
const js = (v) => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:');
const body = Object.entries(out).map(([k, v]) => { const { streets, ...rest } = v; return `  ${k}: { ${js(rest).slice(1, -1)}, streets: {\n${Object.entries(streets).map(([i, s]) => `    ${i}: ${js(s)},`).join('\n')}\n  } },`; }).join('\n');
const { HEAD, FOOT } = await import('./frame.mjs');
const file = fileURLToPath(new URL('../../src/game/render/tokyo/lots.js', import.meta.url)); const text = HEAD + `const RAW = {\n${body}\n};\n` + FOOT; writeFileSync(file, text); console.log('lots.js', (Buffer.byteLength(text) / 1024).toFixed(1), 'KB');
