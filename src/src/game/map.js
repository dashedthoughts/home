// The loops as drawings: one outline each for the minimap, the garage and the results. North is up.
import { getMap, mapOf, paths, sample, MAPS } from './track/circuit.js';
import { GATES, planOf } from './track/routes.js';

const R = (v) => Math.round(v), step = 6;
const line = (p) => { let d = ''; for (let i = 0; i <= p.n; i += step) d += `${i ? 'L' : 'M'}${R(p.X[i])} ${R(p.Z[i])}`; if (!p.closed) d += `L${R(p.X[p.n])} ${R(p.Z[p.n])}`; return d + (p.closed ? 'Z' : ''); };
const part = (p, a, b) => { let d = ''; const i0 = Math.max(0, Math.round(a / p.ds)), i1 = Math.min(p.n, Math.round(b / p.ds)); for (let i = i0; i < i1; i += 4) d += `${i > i0 ? 'L' : 'M'}${R(p.X[i])} ${R(p.Z[i])}`; return d + `L${R(p.X[i1])} ${R(p.Z[i1])}`; };
const done = {};
/** everything the page needs to draw a map: { name, LOOP, CUTS, VIEW, ASPECT, PARTS (cut into districts), LABELS, START, SECTORS, FILES, km,
 *  LINKS (the slip roads, as far as their tunnels), SPOTS (drift spots, speed cameras, garages, lookouts), box } */
export function art(id) {
  id = mapOf(id); if (done[id]) return done[id];
  const M = getMap(id), { main, branches, DISTRICTS } = M;
  const xs = Array.from(main.X), zs = Array.from(main.Z), pad = 110;
  const x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, w = Math.max(...xs) + pad - x0, h = Math.max(...zs) + pad - z0;
  const PARTS = []; let cur = null;
  for (let i = 0; i <= main.n; i += step) { const d = main.D[i]; if (!cur || DISTRICTS[cur.id].color !== DISTRICTS[d].color) { if (cur) cur.d += `L${R(main.X[i])} ${R(main.Z[i])}`; cur = { id: d, ...DISTRICTS[d], d: `M${R(main.X[i])} ${R(main.Z[i])}` }; PARTS.push(cur); } else cur.d += `L${R(main.X[i])} ${R(main.Z[i])}`; }
  PARTS[PARTS.length - 1].d += `L${R(main.X[0])} ${R(main.Z[0])}`;
  const at = (path, s, x) => { const o = sample(path, s, {}); return [o.x + Math.cos(o.h) * x, o.z + Math.sin(o.h) * x]; }, a = at(main, 0, -34), b = at(main, 0, 34);
  return (done[id] = {
    id, name: M.name, LOOP: line(main), CUTS: branches.map((c) => ({ id: c.id, name: c.name, back: c.back, d: line(c.path) })), VIEW: `${R(x0)} ${R(z0)} ${R(w)} ${R(h)}`, ASPECT: w / h, PARTS, LABELS: M.LABELS,
    START: `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, SECTORS: M.SECTORS, FILES: M.FILE_SPOTS.map((f) => at(M.paths[f.p], f.s, f.x)), km: (M.LAP_LENGTH / 1000).toFixed(1),
    LINKS: M.links.map((l) => ({ id: l.id, to: l.to, road: l.road, d: [l.out, l.in].map((e) => part(e.path, ...(e === l.out ? [0, e.path.mouth] : [e.path.mouth, e.path.L]))).join(''), all: line(l.out.path) + line(l.in.path), out: sample(l.out.path, l.out.path.mouth, {}), in: sample(l.in.path, l.in.path.mouth, {}) })),
    SPOTS: [...M.ZONES.map((z) => ({ kind: 'drift', id: z.id, name: z.name, at: at(M.paths[z.p || 0], (z.from + z.to) / 2, 0), s: z.p ? [M.branches[z.p - 1].s0, M.branches[z.p - 1].s1] : [z.from, z.to] })), ...M.CAMERAS.map((c) => ({ kind: 'camera', id: c.id, name: c.name, at: at(main, c.s, 0), s: [c.s, c.s] })), ...(M.HOUSES || []).map((c) => ({ kind: 'safe', id: c.id, name: c.name, at: at(main, c.s, c.side * 16), s: [c.s, c.s] })), ...M.STOPS.map((c) => ({ kind: c.kind, id: c.id, name: c.name, at: at(main, c.s, 0), s: [c.s, c.s] }))],
    RACES: GATES[id].map((g) => ({ kind: 'race', id: g.route, name: g.name, at: at(main, g.s, 0), s: [g.s, g.s], back: g.back })),
    box: [x0, z0, w, h], L: M.LAP_LENGTH, home: M.HOME.s,
  });
}
const flat = {};
/** the map in the garage: a box of W by H that nothing leaves. A tall map lies on its side; every name finds a place beside its road, off the lines and off the other names.
 *  { W, H, move (the transform of the drawing), turn, NAMES: [[text, x, y]] } */
export function plan(id, W = 330, H = 190) {
  const A = art(id), [bx, bz, bw, bh] = A.box, turn = bh > bw * 1.12, w = turn ? bh : bw, h = turn ? bw : bh, key = `${A.id}:${W}:${H}`; if (flat[key]) return flat[key];
  const gapX = 26, gapY = 22, k = Math.min((W - gapX * 2) / (w - 220), (H - gapY * 2) / (h - 220)), cx = bx + bw / 2, cz = bz + bh / 2; // 220 = the edge art() leaves round the road
  const to = (x, z) => (turn ? [W / 2 + (z - cz) * k, H / 2 - (x - cx) * k] : [W / 2 + (x - cx) * k, H / 2 + (z - cz) * k]), road = [...A.LOOP.matchAll(/(-?\d+) (-?\d+)/g)].map((q) => to(+q[1], +q[2])), dot = Math.hypot(road[4][0] - road[3][0], road[4][1] - road[3][1]), NAMES = [], held = [];
  for (const [text, x, z, side] of A.LABELS) {
    const w2 = text.length * 3.35 + 3, own = to(x, z), at = to(x + (side === 'end' ? -170 : side === 'start' ? 170 : 0), z), near = road.reduce((m, q) => (Math.hypot(q[0] - own[0], q[1] - own[1]) < Math.hypot(m[0] - own[0], m[1] - own[1]) ? q : m)); let best = null;
    const fx = (v) => Math.min(W - w2 - 1, Math.max(w2 + 1, v)), fy = (v) => Math.min(H - 8, Math.max(8, v)), l = fx(near[0] - 25 - w2) - w2 - 6, r_ = fx(near[0] + 25 + w2) + w2 + 6, t = fy(near[1] - 25) - 13, b = fy(near[1] + 25) + 13, close = road.filter((q) => q[0] > l && q[0] < r_ && q[1] > t && q[1] < b); // only this much of the road can lie under the name
    for (let r = 12; r <= 24; r += 3) for (let i = 0; i < 24; i++) { // the nearest free place round the road's nearest point
      const a = (i / 24) * Math.PI * 2, X = Math.min(W - w2 - 1, Math.max(w2 + 1, near[0] + Math.cos(a) * (r + w2 * Math.abs(Math.cos(a))))), Y = Math.min(H - 8, Math.max(8, near[1] + Math.sin(a) * r));
      let cost = r * 0.5 + Math.hypot(X - at[0], Y - at[1]) * 0.12; for (const q of close) if (Math.abs(q[0] - X) < w2 + 5 && Math.abs(q[1] - Y) < 12) cost += 3 * dot; for (const o of held) if (Math.abs(o[0] - X) < w2 + o[2] + 6 && Math.abs(o[1] - Y) < 14) cost += 400;
      if (!best || cost < best[3]) best = [X, Y, w2, cost];
    }
    if (best[3] > 90) continue; // no free place: the map reads better without that name
    held.push(best); NAMES.push([text, +best[0].toFixed(1), +(best[1] + 4.4).toFixed(1)]);
  }
  return (flat[key] = { W, H, k, turn, NAMES, move: `translate(${W / 2} ${H / 2}) ${turn ? 'rotate(-90) ' : ''}scale(${k.toFixed(4)}) translate(${R(-cx)} ${R(-cz)})` });
}
const drawn = {};
/** one race as a drawing: { d (its road), START, END (a line across it, none on laps), VIEW (just that part of the map), K (how much bigger that is than the whole map: lines keep their weight) } */
export function routeArt(r) {
  if (drawn[r.id]) return drawn[r.id]; const { line: l, high, low, up, down, len, laps } = planOf(r), A = art(r.map), shut = r.full || r.loop, xs = l.map((q) => q[0]), zs = l.map((q) => q[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0, full = Math.max(A.box[2], A.box[3]), K = Math.max(0.24, (Math.max(w, h) * 1.24) / full), S = full * K, pad = S * 0.09;
  const across = (i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(-(b[1] - a[1]) / n) * 60 * K, ((b[0] - a[0]) / n) * 60 * K], c = l[i]; return `M${R(c[0] - u[0])} ${R(c[1] - u[1])}L${R(c[0] + u[0])} ${R(c[1] + u[1])}`; };
  return (drawn[r.id] = { d: l.filter((_, i) => i % 2 === 0 || i === l.length - 1).map((q, i) => `${i ? 'L' : 'M'}${R(q[0])} ${R(q[1])}`).join('') + (shut ? 'Z' : ''), START: across(0), END: shut ? '' : across(l.length - 1), A: l[0].map(R), Z: l[l.length - 1].map(R), K, VIEW: `${R(x0 - pad)} ${R(z0 - pad)} ${R(w + 2 * pad)} ${R(h + 2 * pad)}`, km: (len / 1000).toFixed(1), laps, lift: down - up > 40 ? `drops ${R(down - up)} m` : up - down > 40 ? `climbs ${R(up - down)} m` : `${R(high - low)} m up and down` });
}
const o = {};
/** a place on the map in use, for the moving marks */
export const spot = (pi, s, x = 0) => { sample(paths[pi], s, o); return [o.x + Math.cos(o.h) * x, o.z + Math.sin(o.h) * x, o.h]; };

// ---------------------------------------------------------------- free drive: all the maps on one sheet
/**
 * where each map lies on the sheet, all to one scale: { at: { id: [x, z] }, VIEW, SIZE, ROADS (the tunnels between them: line = its corners), NAMES: { id: [x, z] } }.
 * shape: 'tall' (or true) = one above the other, for a phone held upright · 'row' = side by side, for one on its side · anything else = two columns
 */
const sheets = {};
export function sheet(shape) {
  shape = shape === true ? 'tall' : shape || 'wide'; if (sheets[shape]) return sheets[shape];
  const all = Object.keys(MAPS), gap = shape === 'row' ? 460 : 640;
  const lay = (ids) => {
    const at = {}, NAMES = {}, cols = shape === 'tall' ? [ids] : shape === 'row' ? ids.map((i) => [i]) : [ids.filter((_, i) => i % 4 === 1 || i % 4 === 2), ids.filter((_, i) => i % 4 === 0 || i % 4 === 3)];
    const size = cols.map((c) => [Math.max(...c.map((i) => art(i).box[2])), c.reduce((n, i) => n + art(i).box[3] + gap, -gap)]), H = Math.max(...size.map((s) => s[1])); let x = 0;
    cols.forEach((c, k) => { let z = (H - size[k][1]) / 2; for (const i of c) { const b = art(i).box; at[i] = [x + (size[k][0] - b[2]) / 2 - b[0], z - b[1]]; NAMES[i] = [x + size[k][0] / 2, z + b[3] + 130]; z += b[3] + gap; } x += size[k][0] + gap; });
    let far = 0; for (const a of ids) for (const l of art(a).LINKS) { const e = art(l.to).LINKS.find((q) => q.to === a); if (e) far += Math.min(...[l.out, l.in].flatMap((p) => [e.out, e.in].map((q) => Math.hypot(p.x + at[a][0] - q.x - at[l.to][0], p.z + at[a][1] - q.z - at[l.to][1])))); }
    return { ids, at, NAMES, x, H, far };
  };
  const orders = (l) => (l.length < 2 ? [l] : l.flatMap((q, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [q, ...r]))); // which map goes where: the order that leaves the least tunnel between them (with a great many maps, as they come)
  const { ids, at, NAMES, x, H } = (all.length < 6 ? orders(all) : [all]).map(lay).reduce((a, b) => (b.far < a.far - 1 ? b : a));
  const pairs = []; for (const a of ids) for (const l of art(a).LINKS) { if (ids.indexOf(l.to) < ids.indexOf(a)) continue; const e = art(l.to).LINKS.find((q) => q.to === a); if (e) pairs.push({ id: `${a}-${l.to}`, road: l.road, from: a, to: l.to, ends: [[l.out, l.in], [e.out, e.in]].map((two, i) => two.map((q) => { const o = at[i ? l.to : a]; return [q.x + o[0], q.z + o[1]]; })) }); }
  const ROADS = routes(pairs, { ids, at, NAMES, W: x - gap, H }); for (const r of ROADS) r.d = 'M' + r.line.map((q) => q.map(R).join(' ')).join('L');
  const xs = ROADS.flatMap((r) => r.line.map((q) => q[0])), zs = ROADS.flatMap((r) => r.line.map((q) => q[1])), x0 = Math.min(0, ...xs) - 40, z0 = Math.min(0, ...zs) - 40, w = Math.max(x - gap, ...xs) + 40 - x0, h = Math.max(H + 200, ...zs) + 40 - z0;
  return (sheets[shape] = { at, ROADS, NAMES, SIZE: [w, h], VIEW: `${R(x0)} ${R(z0)} ${R(w)} ${R(h)}` });
}
/** a line for every tunnel, round the outside of everything. It is laid square by square: crossing a road, a name or another line is allowed but dear, and so is
 *  running close to one. The two mouths it joins, of the four there are, are the two that make it cheapest */
function routes(pairs, { ids, at, NAMES, W, H }) {
  const Q = 40, M = 420, nx = Math.ceil((W + 2 * M) / Q), nz = Math.ceil((H + 200 + 2 * M) / Q), cost = new Float64Array(nx * nz).fill(1), cell = (x, z) => [Math.round((x + M) / Q), Math.round((z + M) / Q)], ok = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz;
  const ink = (x, z, c, near) => { const [i, j] = cell(x, z); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (ok(i + a, j + b)) { const k = (j + b) * nx + i + a, d = Math.max(Math.abs(a), Math.abs(b)); cost[k] = Math.max(cost[k], d < 2 ? c : near / d); } };
  for (const id of ids) { const A = getMap(id), [x, z] = at[id]; A.paths.slice(0, A.branches.length + 1).forEach((p) => { for (let i = 0; i <= p.n; i += 4) ink(p.X[i] + x, p.Z[i] + z, 60, 9); }); for (let q = -520; q <= 520; q += Q) for (const y of [-80, -40, 0]) ink(NAMES[id][0] + q, NAMES[id][1] + y, 40, 3); }
  return pairs.map(({ ends, ...r }) => {
    const [from, to] = ends.map((two) => two.map((q) => { const [i, j] = cell(...q); return j * nx + i; })), D = new Float64Array(nx * nz).fill(1e9), via = new Int32Array(nx * nz).fill(-1), heap = []; // the nearest unfinished square first
    const push = (k, d) => { let i = heap.push([d, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
    for (const k of from) { D[k] = 0; push(k, 0); } let end = -1;
    while (heap.length) { const [d, k] = pop(); if (d > D[k]) continue; if (to.includes(k)) { end = k; break; } const i = k % nx, j = (k - i) / nx; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && ok(i + a, j + b)) { const n = (j + b) * nx + i + a, e = d + cost[n] * (a && b ? 1.414 : 1); if (e < D[n]) { D[n] = e; via[n] = k; push(n, e); } } }
    let cells = []; for (let k = end; k >= 0; k = via[k]) cells.unshift(k); const a = ends[0][from.indexOf(cells[0])], b = ends[1][to.indexOf(end)];
    for (const k of cells.slice(4, -4)) ink((k % nx) * Q - M, Math.floor(k / nx) * Q - M, 30, 12);
    let line = [a, ...cells.slice(1, -1).map((k) => [(k % nx) * Q - M, Math.floor(k / nx) * Q - M]), b];
    line = line.filter((_, i) => i % 3 === 0 || i === line.length - 1); for (let t = 0; t < 2; t++) line = line.flatMap((q, i) => (i ? [[0.75, 0.25], [0.25, 0.75]].map(([u, v]) => [line[i - 1][0] * u + q[0] * v, line[i - 1][1] * u + q[1] * v]) : [])), line = [a, ...line, b];
    return { ...r, line };
  });
}
/** where on such a line, t of the way along: [x, z, heading] */
export function along(line, t) {
  const n = line.slice(1).map((q, i) => Math.hypot(q[0] - line[i][0], q[1] - line[i][1])); let u = Math.max(0, Math.min(1, t)) * n.reduce((a, b) => a + b, 0), i = 0; while (i < n.length - 1 && u > n[i]) u -= n[i++];
  const a = line[i], b = line[i + 1], f = n[i] ? u / n[i] : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[0] - a[0], a[1] - b[1])];
}
/** the place on a map's lap nearest to a point: { s, off } */
export function nearest(id, x, z) { const p = getMap(id).main; let s = 0, d = 1e18; for (let i = 0; i < p.n; i += 2) { const q = (p.X[i] - x) ** 2 + (p.Z[i] - z) ** 2; if (q < d) { d = q; s = i * p.ds; } } return { s, off: Math.sqrt(d) }; }
/** a place on any map, whether it is the one in use or not. s along the lap the usual way round */
export function placeOn(id, s) { const M = getMap(id), q = sample(M.main, ((s % M.LAP_LENGTH) + M.LAP_LENGTH) % M.LAP_LENGTH, {}), D = M.DISTRICTS[M.main.D[Math.min(M.main.n, Math.round((((s % M.LAP_LENGTH) + M.LAP_LENGTH) % M.LAP_LENGTH) / M.main.ds))]]; return { x: q.x, z: q.z, h: q.h, name: D.name }; }
/** the road you have been down, as a line. Cells of 100 m: the number along the lap, or 1000 a shortcut */
export const CELL = 100;
export const cellOf = (pi, s) => pi * 1000 + Math.floor(s / CELL);
export function driven(id, cells) {
  const M = getMap(id), on = new Set(cells); let d = '';
  for (const k of on) { const pi = Math.floor(k / 1000), p = pi <= M.branches.length && M.paths[pi], a = (k % 1000) * CELL; if (p && a < p.L) d += part(p, a, Math.min(p.L, a + CELL)); }
  return d;
}
const named = {};
/** a map's roads by name: [{ name, cells, done }]. The lap is cut where the district changes its name; a shortcut is a road of its own. done = driven, but for a cell in ten */
export function roads(id, cells = []) {
  const M = getMap(id), on = new Set(cells); const all = (named[id] ||= (() => {
    const by = new Map(), m = M.main; for (let k = 0; k < Math.ceil((m.L - 30) / CELL); k++) { const n = M.DISTRICTS[m.D[Math.min(m.n, Math.round((k * CELL + 50) / m.ds))]].name; if (!by.has(n)) by.set(n, []); by.get(n).push(k); }
    return [...[...by].map(([name, c]) => ({ name, cells: c })), ...M.branches.map((b, i) => ({ name: b.name, cells: Array.from({ length: Math.max(1, Math.ceil((b.path.L - 30) / CELL)) }, (_, k) => (i + 1) * 1000 + k) }))];
  })()); return all.map((r) => ({ ...r, done: r.cells.filter((k) => !on.has(k)).length <= r.cells.length * 0.1 }));
}
/** how much of a map's road that is, 0..1. A last few metres that you would cross between two looks do not count */
export function share(id, cells) { const M = getMap(id), len = M.paths.slice(0, M.branches.length + 1).map((p) => Math.max(1, Math.ceil((p.L - 30) / CELL))), all = len.reduce((a, b) => a + b, 0); return [...new Set(cells)].filter((k) => k % 1000 < len[Math.floor(k / 1000)]).length / all; }
