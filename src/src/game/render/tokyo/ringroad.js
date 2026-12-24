// THE ROAD UNDER THE ROAD: the parts of the expressway that shut the sky out and let it back in. Closed, open, closed, open.
//   ribbed sound walls taller than the car, clear panels where there is something to see, square frames with hazard paint, a second deck
//   overhead on long steel beams with sodium lamps under it, striped posts in the gore, the deck over the river road, the ring round Daikoku.
// Everything is pulled along the road's own frames (or along a line of points), so it follows the map wherever the map goes.
//   const S = createRing(T);  yield* S.ring(); S.gore(); yield* S.river(); yield* S.daikoku();
import { main, map, paths, branches, sample, wrap, SCENE } from '../../track/circuit.js';
import { Kit, KIND, WALL, lin } from './kit/signbase.js';

const { GLOW } = KIND, STEEL = [0.17, 0.18, 0.185], DARK = [0.05, 0.05, 0.055], CONC = [0.3, 0.292, 0.28], RIB = [0.27, 0.275, 0.27], GIRD = [0.2, 0.23, 0.215], YEL = [0.62, 0.42, 0.01], BLK = [0.02, 0.02, 0.022], SODIUM = lin('#ff9a34'), PALE = lin('#ffe9c8');
const sin = Math.sin, cos = Math.cos;

/** a line of [x, y, z] points as a road without asphalt: rounded, measured, with a heading everywhere */
export function curve(pts, half = 4.6) {
  const N = pts.length, cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), out = []; let L = 0;
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14, p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(N - 1, i + 2)]]; out.push([0, 1, 2].map((j) => cat(p[0][j], p[1][j], p[2][j], p[3][j], t))); } out.push(pts[N - 1].slice());
  out[0][3] = 0; for (let i = 1; i < out.length; i++) { L += Math.hypot(out[i][0] - out[i - 1][0], out[i][2] - out[i - 1][2]); out[i][3] = L; }
  return { L, half, at(s, o) { let a = 0, b = out.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (out[m][3] <= s) a = m; else b = m; } const A = out[a], B = out[b], t = (s - A[3]) / Math.max(1e-6, B[3] - A[3]); o.x = A[0] + (B[0] - A[0]) * t; o.y = A[1] + (B[1] - A[1]) * t; o.z = A[2] + (B[2] - A[2]) * t; const A0 = out[Math.max(0, a - 1)], B1 = out[Math.min(out.length - 1, b + 1)]; o.h = Math.atan2(B1[0] - A0[0], -(B1[2] - A0[2])); o.wl = o.wr = half; o.cam = 0; return o; } };
}

export function createRing(T) {
  const { P: put, clearOfRoads, inWater, placed, lamps, q } = T, cells = new Map(), lean = q !== 'high', at = map.at, made = [], HAND = Math.sign(at.tower.deg) || 1;
  const kitAt = (x, z) => { const c = `${Math.floor(x / 90)},${Math.floor(z / 90)}`; if (!cells.has(c)) cells.set(c, new Kit(q === 'low' ? 'low' : 'mid')); return cells.get(c); };
  const lap = { L: map.LAP_LENGTH, at: (s, o) => sample(main, wrap(s), o) }, of = (path) => ({ L: path.L, at: (s, o) => sample(path, Math.max(0, Math.min(path.L, s)), o), edge: (s, side, o) => (side < 0 ? o.wl : o.wr) });
  const pt = (o, x, y, f = 0) => [o.x + cos(o.h) * x + sin(o.h) * f, o.y - sin(o.cam || 0) * x + y, o.z + sin(o.h) * x - cos(o.h) * f];
  /** pull a profile along a road. prof(o) gives [[x, y], ...]: going up faces right, going right faces down */
  function sweep(P, s0, s1, step, prof, c, opt = {}) { const a = {}, b = {}; for (let s = s0; s < s1 - 0.01; s += step) { const t = Math.min(s1, s + step); P.at(s, a); P.at(t, b); const k = kitAt(a.x, a.z), A = prof(a), B = prof(b); for (let i = 1; i < A.length; i++) k.quad(pt(a, ...A[i - 1]), pt(b, ...B[i - 1]), pt(b, ...B[i]), pt(a, ...A[i]), c, { u: s, v: A[i - 1][1], ...opt }); } }
  /** a box set square to the road: middle x, y, forward f; width, height, length */
  const cube = (o, x, y, f, w, h, l, c, opt = {}) => { const k = kitAt(o.x, o.z), p = pt(o, x, y, f); k.at(p[0], p[1], p[2], Math.PI - o.h, () => k.box(0, 0, 0, w, h, l, c, opt)); return k; };
  const lampBar = (o, x, y, c, power, len = 1.5) => { const k = cube(o, x, y, 0, 0.26, 0.12, len, c, { kind: GLOW, gain: 2.6 }), p = pt(o, x, y - 0.35); k.pool(p[0], p[1], p[2], c, power, { w: 1, h: 0.3, quiet: 1, radius: 9 }); if (!lean) k.halo(p[0], p[1] + 0.1, p[2], 0.6, 0.3, 1.5, c, 0.16, { ry: -o.h }); };
  /** hazard paint on the face of a post, slanting towards the road */
  const hazard = (o, x, y0, w, h, f) => { const k = kitAt(o.x, o.z), p = pt(o, x, y0, f), n = Math.round(h / 0.5), up = Math.sign(x); k.at(p[0], p[1], p[2], -o.h, () => { for (let i = 0; i < n; i++) { const a = (i * h) / n, b = a + h / n, t = 0.34 * -up; k.quad([-w / 2, a - (t > 0 ? 0 : -0.34), 0], [w / 2, a + (t > 0 ? 0.34 : 0), 0], [w / 2, b + (t > 0 ? 0.34 : 0), 0], [-w / 2, b - (t > 0 ? 0 : -0.34), 0], i % 2 ? BLK : YEL); } }); };

  /** what the walls beside the road are, from s0 to s1. high: top above the road; clear: metres of see-through panel at the top */
  function wall(P, s0, s1, side, { high = 4.4, clear = 0, c = RIB, posts = 4, glow = PALE, power = 7, every = 19 } = {}) {
    const e = (o) => side * ((side < 0 ? o.wl : o.wr) + 1.06), top = high - clear; sweep(P, s0, s1, 4, (o) => (side > 0 ? [[e(o), top], [e(o), 0.9]] : [[e(o), 0.9], [e(o), top]]), c, { wall: WALL.RIBS, div: 2.2 }); sweep(P, s0, s1, 8, (o) => (side > 0 ? [[e(o) + 0.16, -1.2], [e(o) + 0.16, high]] : [[e(o) - 0.16, high], [e(o) - 0.16, -1.2]]), [0.16, 0.16, 0.165]); sweep(P, s0, s1, 8, (o) => (side > 0 ? [[e(o) + 0.16, high], [e(o) - 0.02, high]] : [[e(o) + 0.02, high], [e(o) - 0.16, high]]), STEEL);
    const o = {}; for (let s = s0; s <= s1; s += posts) { P.at(s, o); cube(o, e(o) - side * 0.05, (high + 0.9) / 2, 0, 0.16, high - 0.9, 0.16, STEEL, { skip: 'td' + (side > 0 ? 'l' : 'r') }); } if (clear) for (const y of [top, high]) sweep(P, s0, s1, 8, (k) => { const x = e(k) - side * 0.05; return side > 0 ? [[x, y + 0.05], [x, y - 0.05]] : [[x, y - 0.05], [x, y + 0.05]]; }, STEEL);
    if (power) for (let s = s0 + every / 2; s < s1; s += every) { P.at(s, o); const p = pt(o, e(o) - side * 3.2, Math.min(8, high + 3)); kitAt(o.x, o.z).pool(p[0], p[1], p[2], glow, power, { w: 2, h: 0.5, quiet: 1, dry: 0, radius: 9 }); }
  }
  /** a square frame across the road: two columns and a deep beam, painted for the driver. y: its underside */
  function portal(P, s, { y = 6.9, deep = 1.35, thick = 1.5, out = 1.95, foot = true, over = 0, paint = false } = {}) {
    const o = {}; P.at(s, o); const xl = -(o.wl + out), xr = o.wr + out; for (const x of [xl, xr]) { const p = pt(o, x, 0); if (!clearOfRoads(p[0], p[2], 1.2, thick, o.h, 0.25)) return false; }
    for (const x of [xl, xr]) { const p = pt(o, x, 0), h = !foot ? 9 : inWater(p[0], p[2]) ? o.y - SCENE.water.y + 1 : o.y; cube(o, x, (y - h) / 2, 0, 1.25, y + h, thick, CONC, { skip: 'td', div: 2.4, wall: WALL.PANEL }); if (!lean) hazard(o, x, 0.95, 1.1, 2.5, -thick / 2 - 0.02); placed.push([p[0], p[2], 1.6]); }
    cube(o, (xl + xr) / 2, y + deep / 2, 0, xr - xl + 1.25, deep, thick, CONC, { div: 2.4, wall: WALL.PANEL }); if (over) cube(o, (xl + xr) / 2, y + deep + over / 2, 0, xr - xl + 1.25, over, thick, CONC, { skip: 'd' });
    if (paint) { const k = kitAt(o.x, o.z), p = pt(o, (xl + xr) / 2, y + 0.42, -thick / 2 - 0.02), W = xr - xl + 1, n = Math.round(W / 0.9); k.at(p[0], p[1], p[2], -o.h, () => { for (let i = 0; i < n; i++) { const x = -W / 2 + (i * W) / n, w = W / n; k.quad([x, -0.3, 0], [x + w, -0.3, 0], [x + w + 0.3, 0.3, 0], [x + 0.3, 0.3, 0], i % 2 ? BLK : YEL); } }); } return true;
  }
  /** the second deck: five long beams, cross frames, a slab, its own parapet, lamps between the beams and frames to carry it */
  function deck(P, s0, s1, { frames = 28, under = 7.55, lit = SODIUM } = {}) {
    const W = (o) => (o.wl + o.wr) / 2 + 2.5, m = (o) => (o.wr - o.wl) / 2, B = [-0.86, -0.43, 0, 0.43, 0.86], hi = under + 1.5;
    for (const u of B) sweep(P, s0, s1, 4, (o) => { const x = m(o) + u * W(o); return [[x - 0.24, hi], [x - 0.24, under], [x + 0.24, under], [x + 0.24, hi]]; }, GIRD, { div: 4 });
    sweep(P, s0, s1, 4, (o) => [[m(o) - W(o), hi], [m(o) + W(o), hi]], [0.24, 0.235, 0.225], { div: 4, wall: WALL.PANEL }); sweep(P, s0, s1, 8, (o) => [[m(o) + W(o), hi - 0.3], [m(o) + W(o), hi + 1.5]], CONC, { wall: WALL.PANEL }); sweep(P, s0, s1, 8, (o) => [[m(o) - W(o), hi + 1.5], [m(o) - W(o), hi - 0.3]], CONC, { wall: WALL.PANEL }); sweep(P, s0, s1, 8, (o) => [[m(o) + W(o), hi + 0.45], [m(o) - W(o), hi + 0.45]], DARK);
    const o = {}; for (let s = s0 + 3.5; s < s1; s += 7) { P.at(s, o); cube(o, m(o), under + 0.75, 0, W(o) * 1.72, 0.55, 0.22, GIRD, { skip: 't' }); }
    for (let s = s0 + 7, i = 0; s < s1; s += 14, i++) { P.at(s, o); for (const u of [-0.645, 0.645]) { lampBar(o, m(o) + u * W(o), under + 0.35, lit, 30); const x = m(o) + u * W(o), p = pt(o, x, 0.1); lamps.push({ x: p[0], y: p[1], z: p[2], lo: under, hi: under + 0.6, w: 0.9, c: lit.map((v) => v * 0.5) }); } }
    for (let s = s0 + 2; s < s1; s += frames) portal(P, s, { y: under - 1.05, deep: 1.05, over: 0.5, paint: s < s0 + 3 });
    // the ends: a deep edge beam, and a green lamp to say how high it is
    for (const s of [s0, s1]) { P.at(s, o); cube(o, m(o), hi + 0.1, 0, W(o) * 2, 1.7, 0.6, CONC, { div: 2.5 }); }
    made.push({ s0, s1 });
  }

  // ================================================================ the C1, piece by piece
  function* ring() {
    // CLOSED: up the ramp and into the offices, steel to the shoulder and over it, frames like doorways
    const a0 = at.climb.s0 + 44, a1 = at.offices.s0 + 118; for (const d of [-1, 1]) wall(lap, a0, a1, d, { high: 4.7, clear: d * HAND > 0 ? 1.3 : 0 }); for (let s = a0 + 20; s < a1 - 10; s += 31) if (Math.abs(s - at.offices.s0 - 40) > 12) portal(lap, s, { y: 7, paint: s < a0 + 24 }); yield;
    // OPEN: the avenue below. A low rail and clear panels
    wall(lap, a1 + 10, at.offices2.s0 - 8, -HAND, { high: 2.5, clear: 1.5, power: 4 });
    // CLOSED: the second deck comes in from nowhere and stays for three bends
    const b0 = SCENE.ring.deck[0][0], b1 = SCENE.ring.deck[0][1]; deck(lap, b0, b1); yield; for (const d of [-1, 1]) wall(lap, b0 - 26, b1 + 24, d, { high: 4.2, clear: d * HAND < 0 ? 1.4 : 0, power: 0 }); yield;
    // OPEN: one long look at the city, then CLOSED again round the two quick ones, and out at the Tower
    wall(lap, at.ring2.s0 + 30, at.ring2.s1 - 30, HAND, { high: 2.5, clear: 1.5, power: 4 }); const c0 = SCENE.ring.deck[1][0], c1 = SCENE.ring.deck[1][1]; deck(lap, c0, c1); yield; for (const d of [-1, 1]) wall(lap, c0 - 30, c1 + 6, d, { high: 4.4, clear: d * HAND > 0 ? 1.3 : 0, power: 0 });
    // the drop into Ginza: a wall on the outside, and two last frames
    wall(lap, at.offtower.s0, at.drop.s0 + 40, -HAND, { high: 3.6, clear: 1.2 }); for (const s of [at.drop.s0 + 34, at.drop.s0 + 66]) portal(lap, s, { y: 6.8, paint: true }); wall(lap, at.kasai.s0 + 10, at.kasai.s1, HAND, { high: 3.2, clear: 1.2 }); yield;
  }
  /** striped posts and a cushion where two roads part */
  function gore() {
    const o = {}, p = {}; for (const b of [branches[2], branches[3], branches[1]]) { let nose = 0; const sd = b.side || 1, E = (q2) => (sd > 0 ? q2.wr : q2.wl), I = (q2) => (sd > 0 ? q2.wl : q2.wr); for (let t = 4; t < 130; t += 2.4) { sample(b.path, t, p); let best = 1e9, s = 0; for (let u = b.s0; u < b.s0 + 170; u += 2) { sample(main, wrap(u), o); const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < best) { best = d; s = u; } } sample(main, wrap(s), o); const gap = best - E(o) - I(p); if (gap < 0.9) continue; if (gap > 4.6) break; const m = [o.x + cos(o.h) * sd * (E(o) + gap / 2), (o.y + p.y) / 2, o.z + sin(o.h) * sd * (E(o) + gap / 2)], k = kitAt(m[0], m[2]); if (gap < 2.6) { k.turned(m[0], m[1], m[2], [[0.13, 0], [0.09, 0.08], [0.06, 0.1], [0.06, 0.95], [0.01, 0.98]], 6, [0.8, 0.12, 0.01]); for (const y of [0.45, 0.72]) k.turned(m[0], m[1] + y, m[2], [[0.068, 0], [0.068, 0.13]], 6, [1, 0.9, 0.7], { kind: GLOW, gain: 0.5 }); } else if (!nose++) for (let i = 0; i < 5; i++) { const w = 0.55 + i * 0.12; cube(o, sd * (E(o) + gap / 2), 0.55, i * 0.95, w * 1.6, 1.1, 0.85, i % 2 ? BLK : YEL, { div: 1 }); } } }
  }
  /** a free-standing deck on round piers: the roads that go somewhere else. dots: a lamp on the parapet every so many metres */
  function flyover(C, { from = 0, to = C.L, piers = 30, dots = 21, deep = 1.7, clear = 1, legs = [0], beams = 0, bright = 1, tint = CONC, wash = 0 } = {}) {
    const w = C.half, o = {}; if (beams) { for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) sweep(C, from, to, 5, () => [[u * w - 0.25, -0.4], [u * w - 0.25, -deep], [u * w + 0.25, -deep], [u * w + 0.25, -0.4]], GIRD, { div: 5 }); sweep(C, from, to, 5, () => [[-w, -0.4], [w, -0.4]], [0.24, 0.235, 0.225], { div: 5, wall: WALL.PANEL }); sweep(C, from, to, 10, () => [[-w, 0.95], [-w, -0.4]], CONC, { wall: WALL.PANEL, div: 5 }); sweep(C, from, to, 10, () => [[w, -0.4], [w, 0.95]], CONC, { wall: WALL.PANEL, div: 5 }); for (let s = from + 3; s < to; s += 6.5) { C.at(s, o); cube(o, 0, -deep * 0.6, 0, w * 1.6, 0.5, 0.2, GIRD, { skip: 't' }); } }
    else sweep(C, from, to, 6, () => [[-w, 0.95], [-w, -0.35], [-w * 0.45, -deep], [w * 0.45, -deep], [w, -0.35], [w, 0.95]], tint, { div: 6, wall: WALL.PANEL }); sweep(C, from, to, 6, () => [[w, 0.95], [w - 0.3, 0.95], [w - 0.3, 0], [-w + 0.3, 0], [-w + 0.3, 0.95], [-w, 0.95]], [0.12, 0.118, 0.115]);
    for (let s = from + 7; s < to; s += 14) { C.at(s, o); if (!inWater(o.x, o.z)) T.claim(o.x, o.z, w * 2 + 3, 14, o.h, 0); }
    for (let s = from + piers / 2; s < to; s += piers) for (const nudge of [0, 6, -6, 11, -11]) { C.at(s + nudge, o); const u = legs.find((v) => { const p = pt(o, v, 0); return clearOfRoads(p[0], p[2], 2.6, 2.6, 0, clear); }); if (u === undefined) continue; const p = pt(o, u, 0), g = inWater(p[0], p[2]) ? SCENE.water.y - 1 : 0, H = o.y - deep - g, k = kitAt(p[0], p[2]); if (H < 1.5) break; k.turned(p[0], g, p[2], [[1.25, 0], [1.25, H - 2], [1.7, H - 0.7], [1.7, H]], lean ? 6 : 10, tint, { wall: WALL.PLAIN }); if (g < 0) { k.turned(p[0], g, p[2], [[2.8, 0], [2.8, 1.7], [1.3, 1.8]], 8, CONC); k.box(p[0], g + 3.4, p[2], 2.7, 0.5, 2.7, YEL); } placed.push([p[0], p[2], 2.4]); const far = Math.abs(u) > w * 0.6 ? Math.sign(u) * (Math.abs(u) + 1.6) : w * 0.8, lo = Math.min(-w * 0.8, far), hi = Math.max(w * 0.8, far); cube(o, (lo + hi) / 2, -deep - 0.75, 0, hi - lo, 1.5, 2, tint, { div: 3, wall: WALL.PANEL }); break; }
    for (let s = from + 6, i = 0; s < to; s += dots, i++) { C.at(s, o); if (T.rail?.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < w + 8)) continue; const u = (i % 2 ? 1 : -1) * (w - 0.2), k = kitAt(o.x, o.z), a = pt(o, u, 0.9), b = pt(o, u, 5.2), c = pt(o, u * 0.72, 5.5); k.bar(a, b, 0.12, STEEL); k.bar(b, c, 0.09, STEEL); k.box(c[0], c[1] - 0.05, c[2], 0.55, 0.14, 0.55, SODIUM, { kind: GLOW, gain: 3 }); k.halo(c[0], c[1], c[2], 0.6, 0.6, 2.6, SODIUM, 0.2 * bright, { ry: -o.h }); k.pool(c[0], c[1] - 0.4, c[2], SODIUM, 16, { w: 0.6, h: 0.3, quiet: 1 }); const d = pt(o, u + Math.sign(u) * 1.1, -0.9); k.pool(d[0], d[1], d[2], SODIUM, 3, { quiet: 1 }); if (wash) for (const v of [-1, 1]) { const e = pt(o, v * (w + 2), -deep - 1.5); k.pool(e[0], e[1], e[2], SODIUM, wash, { quiet: 1 }); } }
  }
  /** the expressway over the river road: it comes up the river, stands over the canal for a while and leaves across the harbour mouth */
  function* river() {
    const w = branches[3].path, C = of(w), o = {}, pts = [], a = 74, b = w.L - 128, Y = 7.6, by = (s, x, y) => { lap.at(s, o); return pt(o, x, y); }, r3 = at.river3.s0, e = at.river.s0 + 150;
    C.at(a, o); const S = { ...o }, back = (f, u, y) => pt({ ...S, y: 0, cam: 0 }, u, y, -f);
    pts.push(back(520, 130, 14), back(330, 70, 12), back(190, 26, 10.5), back(90, 4, 9.4), back(36, 1, 8.8)); for (let s = a; s <= b; s += 38) { C.at(s, o); pts.push(pt({ ...o, y: 0, cam: 0 }, 1.5, s < a + 30 ? 8.2 : Y)); }
    pts.push(by(r3 - 20, 27, 2.4), by(r3 + 50, 23, 1.6), by(r3 + 130, 22, 1), by(at.river4.s0 + 60, 21, 0.4), by(at.river.s0 + 10, 20, 0.2), by(at.river.s0 + 70, 17.5, 0), by(e, 14.2, 0));
    const D = curve(pts, 6.2); flyover(D, { piers: 27, dots: 24, deep: 2.2, clear: 0.3, legs: [0, 9.5, -9.5], beams: 1 }); yield;
    for (let s = a; s < b; s += 17) { C.at(s, o); lampBar(o, 0, Y - 2.5 - o.y, SODIUM, 22); const p = pt(o, 0, 0.1); lamps.push({ x: p[0], y: p[1], z: p[2], lo: Y - 3, hi: Y - 2, w: 0.9, c: SODIUM.map((v) => v * 0.45) }); } yield; // under it: lamps for whoever took the low road
  }
  /** DAIKOKU stands inside its own junction. The road comes down a great ring; a second deck runs round the outside of it, climbing where the road falls,
   *  and leaves for the Bayshore line. The side you look out of from the sea wall stays open */
  function* daikoku() {
    const p = at.spiral, c = SCENE.lot.spirals[0], turn = Math.sign(p.deg), o = {}, R = p.R + 19, w = at.wangan; lap.at(p.s0 + 40, o); const a0 = Math.atan2(o.z - c.z, o.x - c.x), on = (deg, r2, y) => { const a = a0 + turn * deg * Math.PI / 180; return [c.x + Math.cos(a) * r2, y, c.z + Math.sin(a) * r2]; }, join = (k, r2, y) => { lap.at(w.s0 + k, o); return pt(o, r2, y); };
    const near = (() => { lap.at(w.s0 + 500, o); return Math.sign((c.x - o.x) * cos(o.h) + (c.z - o.z) * sin(o.h)) || 1; })(), pts = [on(-62, R + 330, 11), on(-46, R + 190, 9.5), on(-26, R + 70, 9), on(-4, R + 8, 9)];
    for (let d = 14; d <= 104; d += 18) pts.push(on(d, R, 9 + ((d - 14) / 90) * 9.5)); pts.push(on(116, R + 26, 19.6), join(290, near * 62, 8.4), join(370, near * 41, 7.2), join(450, near * 27, 5), join(530, near * 17.5, 1.6), join(610, near * 14.6, 0.2));
    const up = curve(pts); flyover(up, { bright: 1.2, tint: [0.42, 0.29, 0.17], wash: 15 }); // the whole ring stands in sodium light, over cars under white lamps: that is how the place looks yield;
    // the ring you drive on gets the same sodium dots along its outer edge, so the two read as one thing from the bays
    for (let s = p.s0 + 12, i = 0; s < at.spiralin.s0 + 20; s += 19, i++) { lap.at(s, o); const e = -turn * ((turn > 0 ? o.wl : o.wr) + 0.9), k = kitAt(o.x, o.z), A = pt(o, e, 0.9), B = pt(o, e, 5.2), C2 = pt(o, e * 0.86, 5.5); k.bar(A, B, 0.12, STEEL); k.bar(B, C2, 0.09, STEEL); k.box(C2[0], C2[1] - 0.05, C2[2], 0.55, 0.14, 0.55, SODIUM, { kind: GLOW, gain: 3 }); k.halo(C2[0], C2[1], C2[2], 0.6, 0.6, 2.4, SODIUM, 0.2, { ry: -o.h }); { const e2 = pt(o, e * 1.25, -1.6); k.pool(e2[0], e2[1], e2[2], SODIUM, 13, { quiet: 1 }); } lamps.push({ x: C2[0], y: o.y, z: C2[2], lo: 5.2, hi: 5.6, w: 0.6, c: SODIUM.map((v) => v * 0.4) }); } yield;
  }
  function* done() { for (const k of cells.values()) if (k.n) { put(yield* k.doneSteps(), 0, 0, 0, Math.PI); yield; } }
  void paths; return { sweep, cube, wall, portal, deck, flyover, ring, gore, river, daikoku, done, kitAt, of, lap, made };
}
