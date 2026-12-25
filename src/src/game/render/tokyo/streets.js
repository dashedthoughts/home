// THE STREETS: everything that lines the road and is not a landmark. Shibuya and the square, Omotesando's trees, Shinjuku and its
// alley, Cat Street, Ginza, the electric town, the offices round the C1, and the far city behind them all.
//   blocks.js   thirty buildings set down eight hundred times, near ones in full; pools and streaks of light on the ground
//   west.js     Shibuya, Omotesando, Cat Street, Shinjuku and its alley, laid from the surveyed lots by walls.js
//   houses.js   the buildings the kit does not have.   signs.js  gate, arches, boards, banners.   floor.js  paving and paint
//   kit/        fronts, signs, screens, people, clutter, parked cars, and the other signs (cards.js)
// Places come from SCENE (track/tokyo.js). Nothing here stands on the road, and the avenue keeps its view of the Tower.
import { main, map, KEEP, HOUSES, SCENE, DISTRICTS, sample, branches, inWater } from '../../track/circuit.js';
import { U, COMMON, roadUniforms } from '../lib.js';
import { kitUniforms, mergeSteps, Kit, lin } from './kit/signbase.js';
import { makeFront } from './kit/fronts.js';
import { makeScreen } from './kit/screens.js';
import { addBlade, addSign, findSign, signAtlas } from './kit/signs.js';
import { posePeople, makePeople } from './kit/people.js';
import { clutterSteps, heading } from './kit/clutter.js';
import { paintCards } from './kit/cardart.js';
import { makeParked, modelCars } from './kit/parked.js';
import { makeSuit, makeCards, makeArrow, makeCountdown, makeRules, makePlayers, makeBeam, makeShutters, makeCover, makeFlood, takeover, setCalm } from './kit/cards.js';
import { createYard, groundLight } from './blocks.js';
import { createFloor, GROUND } from './floor.js';
import { box, boards, streetGate, streetArch, roofBoard } from './signs.js';
import { buildEast } from './east.js';
import { trees as plant } from './marks.js';
import { glassSteps, screenHouse, station, boutique, store, clockHouse, banner } from './houses.js';
import { createWalls } from './walls.js';
import { keepClear, onSideRoad } from '../kit.js';
import { createKerb } from './kerbside.js';
import { buildWest, bent } from './west.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const NARROW = { // Shinjuku and its neighbours: six to ten storeys, one shop wide
  s1: { w: 7, floors: 8, shop: 'ramen', style: 'snack', density: 1.15, seed: 3 }, s2: { w: 8, floors: 9, shop: 'izakaya', style: 'tile', density: 1.1, seed: 11 }, s3: { w: 6.2, floors: 7, shop: 'bar', style: 'snack', density: 1.25, seed: 5 }, s4: { w: 10, floors: 8, shop: 'konbini', style: 'office', density: 1, seed: 8 },
  s5: { w: 9, floors: 7, shop: 'arcade', style: 'snack', density: 1.2, seed: 21 }, s6: { w: 7.5, floors: 10, shop: 'izakaya', style: 'flats', density: 0.95, seed: 14 }, s7: { w: 8.4, floors: 6, shop: 'drug', style: 'tile', density: 1.1, seed: 31 }, s8: { w: 6.6, floors: 9, shop: 'ramen', style: 'office', density: 1.2, seed: 44 }, s9: { w: 11, floors: 9, shop: 'arcade', style: 'glass', density: 1, seed: 52 }, s10: { w: 6, floors: 6, shop: 'shutter', style: 'flats', density: 1.1, seed: 60 },
};
const WIDE = { // the avenue and the streets round the square
  b1: { w: 14, floors: 8, shop: 'drug', style: 'glass', density: 0.9, seed: 71 }, b2: { w: 12, floors: 7, shop: 'konbini', style: 'office', density: 0.85, seed: 83 }, b3: { w: 15, floors: 9, shop: 'arcade', style: 'glass', density: 1, seed: 90 }, b4: { w: 11, floors: 8, shop: 'flower', style: 'tile', density: 0.9, seed: 101 }, b5: { w: 13, floors: 9, shop: 'bar', style: 'snack', density: 1, seed: 115 }, b6: { w: 12, floors: 8, shop: 'ramen', style: 'office', density: 1.05, seed: 127 },
};
const LOW = { // one and two storeys of old timber and tin
  a1: { w: 4.6, floors: 1, shop: 'izakaya', style: 'old', density: 0.9, seed: 7 }, a2: { w: 5.2, floors: 2, shop: 'ramen', style: 'old', density: 1, seed: 19 }, a3: { w: 4.4, floors: 1, shop: 'bar', style: 'old', density: 1, seed: 23 }, a4: { w: 5.6, floors: 2, shop: 'izakaya', style: 'snack', density: 1.1, seed: 37 }, a5: { w: 4.8, floors: 1, shop: 'shutter', style: 'old', density: 0.7, seed: 41 }, a6: { w: 5, floors: 2, shop: 'flower', style: 'old', density: 0.6, seed: 47 },
};

/** what stands at the station */
export const TAXIS = (q) => ({ quality: q === 'high' ? 'mid' : q, kinds: ['cab', 'kei'] });
export function* buildStreets(ctx) {
  const { add, ticks, r, lite, phone, clearOfRoads, placed } = ctx, { at } = map, C = SCENE.crossing, L = map.LAP_LENGTH, q = ctx.q || (phone ? 'low' : lite ? 'mid' : 'high'), lean = lite || phone;
  const HI = q === 'high' ? 'high' : 'mid', LO = 'low', air = ctx.air || { add() {} }, o = {}, o2 = {}, wants = (a, b) => (lean ? a.slice(0, b) : a);
  const loose = new Map(), kitAt = (x, z) => { const c = `${Math.floor(x / 70)},${Math.floor(z / 70)}`; if (!loose.has(c)) loose.set(c, new Kit(HI)); return loose.get(c); }; let blades = 0;
  for (const sheet = signAtlas({ quality: q === 'low' ? 'mid' : 'high', lazy: true }); !sheet.step(6);) yield;
  const yard = createYard(add, q === 'low' ? { near: 24, far: 300, puddle: 0 } : lite ? { near: 30, far: 420, puddle: 140 } : { near: 25, joined: true }), floor = createFloor(), parts = [], pools = [], lamps = [], items = [], theirs = placed.slice();

  yield;
  // ---------------------------------------------------------------- where things may stand
  const G = 16, grid = new Map(), rects = [];
  const corners = (x, z, w, d, h) => { const c = cos(h), s = sin(h); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (c * a * w + s * b * d) / 2, z + (s * a * w - c * b * d) / 2]); };
  const apart = (A, B, ax) => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * ax[0] + p[1] * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of B) { const v = p[0] * ax[0] + p[1] * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } return a1 <= b0 || b1 <= a0; };
  const found = []; let look = 0; const near = (x, z, R) => { found.length = 0; look++; for (let i = Math.floor((x - R) / G); i <= Math.floor((x + R) / G); i++) for (let j = Math.floor((z - R) / G); j <= Math.floor((z + R) / G); j++) { const L = grid.get(i * 65536 + j); if (L) for (let n = 0; n < L.length; n++) if (L[n].seen !== look) { L[n].seen = look; found.push(L[n]); } } return found; };
  /** may a w x d rectangle stand here? row: buildings of the same terrace may touch */
  /** park: true may stand in the park round the Tower, 2 may also stand under the view of it (low things), 'view' may close the view from the high road */
  function fits(x, z, w, d, h, row, park = false) { const A = corners(x, z, w - 0.5, d - 0.5, h), R = Math.hypot(w, d) / 2; for (let i = 0; i < theirs.length; i++) { const t = theirs[i], u = t[0] - x, v = t[1] - z, r = t[2] + R * 0.8; if (u * u + v * v < r * r && !(park === 'view' && t[2] === 9) && !(park && (park > 1 || t[2] >= 40) && Math.hypot(t[0] - SCENE.tower.x, t[1] - SCENE.tower.z) < 330)) return false; } for (const k of near(x, z, R)) { if (row && k.row === row && k.n > rects.length - 3) continue; if ((k.x - x) ** 2 + (k.z - z) ** 2 > (R + k.R) ** 2) continue; if (![[cos(h), sin(h)], [sin(h), -cos(h)], [cos(k.h), sin(k.h)], [sin(k.h), -cos(k.h)]].some((ax) => apart(A, k.P, ax))) return false; } return true; }
  function claim(x, z, w, d, h, row) { const k = { P: corners(x, z, w, d, h), h, row, n: rects.length, x, z, w, d, R: Math.hypot(w, d) / 2 }, R = k.R; rects.push(k); placed.push([x, z, (w + d) / 4]); for (let i = Math.floor((x - R) / G); i <= Math.floor((x + R) / G); i++) for (let j = Math.floor((z - R) / G); j <= Math.floor((z + R) / G); j++) { const c = i * 65536 + j; if (!grid.has(c)) grid.set(c, []); grid.get(c).push(k); } }

  yield;
  if (ctx.done.temple) claim(...ctx.done.temple, 0);
  // ---------------------------------------------------------------- light on the ground, summed from what a part gives off
  const glowOf = (ps) => { const low = [0, 0, 0], all = [0, 0, 0]; let best = []; for (const p of ps) { const e = p.strength / (6 + p.y * p.y * 0.3), f = p.strength / (30 + p.y * p.y * 0.12); for (let i = 0; i < 3; i++) { low[i] += p.color[i] * e; all[i] += p.color[i] * f; } if (p.y < 17) best.push(p); } best = best.sort((a, b) => b.strength - a.strength).slice(0, 4); return { low, all, best }; };
  const GAIN = 0.075, tidy = (c, k, top) => { const m = Math.max(...c, 1e-6), s = Math.min(k, top / m); return c.map((v) => v * s); }, rich = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => Math.max(0, m + (v - m) * k)); }, // many hues added up come out grey: pull the sum back towards its own colour
    HZ = (x, z, y, R, c0, k) => { const c = rich(c0, 2.4), m = Math.max(...c); if (m > 1e-4) air.add(x, y, z, R, c.map((v) => v / m), k * 0.3); };
  /** the light of a part whose front stands at x, z looking along `face` */
  function shine(gl, x, y, z, face, w, o3 = {}) {
    const f = [sin(face), -cos(face)], g = [-f[1], f[0]], reach = o3.reach || 1; pools.push({ x: x + f[0] * 2.4 * reach, y: y + 0.05, z: z + f[1] * 2.4 * reach, h: face, w: w * 0.62 + 1.6, d: 4.4 * reach, c: tidy(rich(gl.low, 1.9), GAIN, 0.1) }, { x: x + f[0] * 7 * reach, y: y - 0.1, z: z + f[1] * 7 * reach, h: face, w: w * 0.8 + 3, d: 8.5 * reach, c: tidy(rich(gl.all, 2.4), GAIN * 0.7, 0.03) });
    for (const p of gl.best) { const m = Math.max(...p.color, 1e-3), e = Math.min(1.1, 0.16 + p.strength * 0.1); lamps.push({ x: x - g[0] * p.x + f[0] * p.z, y: y - 0.12, z: z - g[1] * p.x + f[1] * p.z, lo: Math.max(0.2, p.y - p.h / 2), hi: p.y + p.h / 2, w: Math.min(3.4, 0.5 + p.w * 0.8), c: p.color.map((v) => (v / m) * e) }); }
    const own = Math.max(...gl.all, 1e-4), air2 = o3.hue ? gl.all.map((v, i) => v * 0.45 + own * o3.hue[i] * 0.5) : gl.all; HZ(x + f[0] * 3, z + f[1] * 3, 7, 15 + w, air2, o3.haze ?? 0.42);
  }

  yield;
  // ---------------------------------------------------------------- the buildings
  const T = new Map(), RECIPE = { ...NARROW, ...WIDE, ...LOW }, make = (n, quality) => (n[0] === 'o' ? boutique({ w: [13, 11, 12, 14][+n[1]], floors: [3, 2, 3, 3][+n[1]], look: +n[1], seed: 5 + +n[1] * 3, quality }) : n[0] === 'g' ? store({ w: [18, 15, 20][+n[1] % 3], floors: [7, 8, 6][+n[1] % 3], look: +n[1] % 3, seed: 4 + +n[1], quality }) : makeFront({ d: n[0] === 'a' ? 6 : 9, ...(n[0] === 'a' ? { fh: 2.8, entrance: false } : {}), ...RECIPE[n], quality }));
  const tpl = (n) => { if (T.has(n)) return T.get(n); const hi = make(n, HI), lo = make(n, LO), k = yard.kind(hi, lo, hi.size); k.glow = glowOf(hi.pools); T.set(n, k); return k; };
  const setDown = (k, x, y, z, face, row, haze, hue) => { claim(x - sin(face) * k.d / 2, z + cos(face) * k.d / 2, k.w, k.d, face, row); yard.put(k, x, y, z, face); shine(k.glow, x, y, z, face, k.w, { haze, hue }); };
  let rows = 0; const posters = new Map();
  /** the blank end of a terrace, turned towards the traffic: a painted-over wall is where a city hangs its biggest boards */
  function bare([k, x, y, z, face], u) {
    if (k.h < 15) return; const c = `${Math.floor(x / 70)},${Math.floor(z / 70)}`; if (!posters.has(c)) posters.set(c, new Kit(HI)); const w = k.d - 1.6, n = Math.min(3, Math.floor((k.h - 8) / (w * 0.42))), P = posters.get(c), K2 = kitAt(x, z);
    P.at(x, y, z, PI - face, () => P.at(u * (k.w / 2), 0, -k.d / 2, (u * PI) / 2, () => { for (let i = 0; i < n; i++) if (i !== 1) box(P, `b${(r() * 5) | 0}`, 0, k.h - 2.4 - i * w * 0.44, 0.25, w, w * 0.376, 0.3, 1.1, lin('#ffe8d0'), { halo: 0.05 }); }));
    if (n > 1) K2.at(x, y, z, PI - face, () => K2.at(u * (k.w / 2), 0, -k.d / 2, (u * PI) / 2, () => { for (const [q, h] of [[-w * 0.28, 5.6], [w * 0.02, 4.4], [w * 0.3, 6]]) { const sg = findSign(null, { shape: 'v', rnd: r }); addSign(K2, sg, q, k.h - 2.4 - w * 0.62 - h * 0.45, Math.min(1.7, h * 0.27), { z: 0.05, d: 0.24 }); } }));
  }
  /** a terrace along a road: fronts shoulder to shoulder, each square to its own few metres of kerb. dress(x, y, z, face, k, s) after each */
  function terrace(P, s0, s1, side, { pick, off, gap = 0.12, margin = 1.2, lift = 0.17, skip = 0, dress, haze, hues }) {
    const row = ++rows, pt = (s) => { P.at(s, o); const u = side * (P.edge(s, side, o) + off); return [o.x + cos(o.h) * u, o.z + sin(o.h) * u, o.y]; }; let s = s0, deck = [], prev = null, gone = 0;
    while (s < s1) {
      if (!deck.length) deck = pick.map((n) => [r(), n]).sort((a, b) => a[0] - b[0]).map((n) => n[1]); const n = deck[0], k = tpl(n), A = pt(s); let t = s + k.w, B = A; for (let i = 0; i < 4; i++) { B = pt(t); const l = Math.hypot(B[0] - A[0], B[1] - A[1]); t += (k.w - l) * 0.9; } if (t > s1 + 6 || !(t > s)) break;
      const face = Math.atan2(B[0] - A[0], -(B[1] - A[1])) - side * PI / 2, x = (A[0] + B[0]) / 2 - sin(face) * 0.08, z = (A[1] + B[1]) / 2 + cos(face) * 0.08, bx = x - sin(face) * k.d / 2, bz = z + cos(face) * k.d / 2;
      if (r() < skip || inWater(bx, bz) || !clearOfRoads(bx, bz, k.w, k.d, face, margin) || !fits(bx, bz, k.w, k.d, face, row)) { if (prev && gone++ > 0) { bare(prev, -side); prev = null; } s += 1.6; continue; }
      setDown(k, x, A[2] + lift, z, face, row, haze, hues && hues[Math.floor(s / 55 + (side > 0 ? 0.5 : 0)) % hues.length]); dress?.(x, A[2] + lift, z, face, k, (s + t) / 2); deck.shift(); const here = [k, x, A[2] + lift, z, face]; if (!prev) bare(here, side); prev = here; gone = 0; s = t + gap;
    } if (prev) bare(prev, -side);
  }
  const road = (path) => ({ L: path.L, at: (s, q2) => sample(path, path.closed ? ((s % path.L) + path.L) % path.L : Math.min(path.L, Math.max(0, s)), q2), edge: (s, side, q2) => (side < 0 ? q2.wl : q2.wr), D: (s) => path.D[Math.min(path.n, Math.round((((s % path.L) + path.L) % path.L) / path.ds))] });
  const straight = (a) => ({ L: a.len, at: (s, q2) => { q2.x = a.x + sin(a.h) * s; q2.z = a.z - cos(a.h) * s; q2.h = a.h; q2.y = C.y + 0.1; return q2; }, edge: () => a.half });
  const lap = road(main), spot = (P, s, side, off) => { P.at(s, o2); const u = side * (P.edge(s, side, o2) + off); return { x: o2.x + cos(o2.h) * u, z: o2.z + sin(o2.h) * u, y: o2.y + 0.18, face: o2.h - side * PI / 2, h: o2.h }; };
  const put = (part, x, y, z, face) => { part.group.position.set(x, y, z); part.group.rotation.y = PI - face; parts.push(part); return part; };
  /** put a part up and let it light the ground */
  const lit = (part, x, y, z, face, w, o3) => { put(part, x, y, z, face); shine(glowOf(part.pools || []), x, y, z, face, w, o3); return part; };
  const live = []; // screens: their light on the ground moves with the picture
  function screen(opt, x, y, z, face, k = 1) { const s = makeScreen({ quality: q === 'low' ? 'low' : q, ...opt }); s.group.position.set(x, y, z); s.group.rotation.y = PI - face; yard.thing(s.group, { x, z, r: opt.w / 2, far: 520, mfar: 170 }); s.at = [x, z]; live.push(s); const f = [sin(face), -cos(face)], h = opt.y || 8, reach = h * 0.7 + 5; pools.push({ x: x + f[0] * reach, y: C.y + 0.05, z: z + f[1] * reach, h: face, w: opt.w * 0.7 + 8, d: reach + 5, c: [0, 0, 0], live: s.glow, k: 0.1 * k }); lamps.push({ x, y: C.y, z, lo: h, hi: h + opt.h, w: opt.w * 0.7, c: [0, 0, 0], live: s.glow, k: 0.9 * k }); const m = Math.max(...s.glow.color, 0.01); air.add(x + f[0] * 8, h + 4, z + f[1] * 8, 34, s.glow.color.map((v) => v / m), 0.6 * k); return s; }

  /** small old shops leaning on the blank side of something big. u: which side */
  function flank(x, y, z, face, w, d, u) { const f = face + u * PI / 2, deck = ['a4', 'a2', 'a6', 'a4', 'a2']; let v = -d / 2 + 0.4; for (const n of deck) { const k = tpl(n); if (v + k.w > d / 2) break; const out = w / 2 + k.d, m = v + k.w / 2, px = x + cos(face) * u * out - sin(face) * (d / 2 + m), pz = z + sin(face) * u * out + cos(face) * (d / 2 + m); if (clearOfRoads(px - sin(f) * k.d / 2, pz + cos(f) * k.d / 2, k.w, k.d, f, 2)) { yard.put(k, px, y, pz, f); shine(k.glow, px, y, pz, f, k.w); } v += k.w + 0.1; } }

  yield;
  // ================================================================ THE SQUARE
  const K = ['station', 'round', 'slab', 'wedge', 'thin'].map((id) => C.corners.find((k) => k.id === id)).filter(Boolean), base = C.y + 0.1; for (const k of K) claim(k.x, k.z, k.w, k.d, k.h, 0);
  const arms = C.arms.filter((a) => !a.drive).map((a) => (a.id === 'hill' ? { ...a, x: a.x - 13, z: a.z + 9, from: 20 } : { ...a, from: 5 })); // the hill street slips past the corner of the wide wall
  const TURNS = { 'center-gai': [[70, -14], [104, -12]], hill: [[96, 13]] }; for (const a of arms) { const P = bent(a, TURNS[a.id] || [], C.y); for (let s = a.from + 5; s < a.len; s += 10) { P.at(s, o); claim(o.x, o.z, a.half * 2, 10, o.h); } }
  const front = (k, u = 0, f = 0) => [k.x + sin(k.h) * (k.d / 2 + f) + cos(k.h) * u, k.z - cos(k.h) * (k.d / 2 + f) + sin(k.h) * u];
  yield;
  yield* paintCards({ quality: HI });
  { // north-east: the glass corner. Its nose looks back down the avenue
    const k = K[1], [x, z] = front(k), g = yield* glassSteps({ floors: 11, R: 7, wing: 14, gap: [16.3, 27.4], seed: 2, quality: HI }); lit(g, x, base, z, k.h, 24, { reach: 2.4, haze: 1 }); const [sx, sz] = front(k, 0, 0.32); screen({ shape: 'corner', w: 30, h: 10.4, y: 16.7, radius: 7, shows: ['koi', 'dancer', 'waves', 'type'], seed: 3 }, sx, base, sz, k.h, 1.2);
    const [bx, bz] = front(k, 0, -9); lit(roofBoard({ key: 'b0', w: 17, quality: HI }), bx, base + g.size.h + 1, bz, k.h, 6, { haze: 0.2 });
  }
  yield;
  { // north: the wide wall. One picture as big as a tennis court, one tall, one over the door
    const k = K[2], [x, z] = front(k), H = 42; lit(screenHouse({ w: 33, h: H, d: 24, seed: 4, tone: '#38c8ff', style: 0, holes: [[-12.5, 14, 8.5, 27], [9, 9, 15, 34], [-12, 30, 4, 38]], quality: HI }), x, base, z, k.h, 30, { reach: 2.2, haze: 0.9 });
    const a = front(k, -2, 0.1), b = front(k, 11.9, 0.1); screen({ w: 20, h: 11.6, y: 14.8, shows: ['dancer', 'bloom', 'type', 'koi'], seed: 11 }, a[0], base, a[1], k.h, 1.1); screen({ w: 5.2, h: 23, y: 9.8, shows: ['waves', 'count', 'bloom'], seed: 5 }, b[0], base, b[1], k.h, 0.5);
    { const p = front(k, -4, 0.2); put(makePlayers({ w: 9, y: 30.4, quality: HI }), p[0], base, p[1], k.h); const c = front(k, -2, 0.55); put(makeCover({ w: 20, h: 11.6, x: 0, y: 20.6, z: 0, quality: HI }), c[0], base, c[1], k.h); }
    const c = front(k, -3, -7); lit(roofBoard({ key: 'b1', w: 19, quality: HI }), c[0], base + H + 0.9, c[1], k.h, 6, { haze: 0.3 });
  }
  yield;
  { // south-east: the first thing you see across the square. The station, low; behind it a long screen, and above that the black tower that counts
    const k = K[0], back = -15, [x, z] = front(k, 0, back), H = 47, fr = front, st = fr(k, 0, 0); claim(...fr(k, 0, back - 26), 33, 26, k.h, 0); lit(station({ w: 34, h: 11, d: 12, quality: HI }), st[0], base, st[1], k.h, 30, { reach: 1.8, haze: 0.4 }); lit(screenHouse({ w: 33, h: H, d: 26, seed: 9, tone: '#ff2c4a', style: 2, holes: [[-14, 13.6, 10, 24.8], [2.2, 25, 13, 46.4], [-13, 26, 0, 43]], quality: HI }), x, base, z, k.h, 30, { reach: 2.2, haze: 0.9 });
    const a = front(k, -2, back + 0.1); screen({ w: 23, h: 9.6, y: 14.4, shows: ['type', 'waves', 'dancer', 'bloom'], seed: 17 }, a[0], base, a[1], k.h, 1.1); const c = front(k, 7.6, back + 0.1); put(makeCountdown({ w: 8.6, h: 20, y: 25.6, quality: HI }), c[0], base, c[1], k.h); const e = front(k, -6.5, back + 0.2); lit(makeSuit({ suit: 'spade', size: 12, mount: 'wall', y: 29, quality: HI }), e[0], base, e[1], k.h, 6, { haze: 0.5 });
    { const p = front(k, -2, back + 0.55); put(makeCover({ w: 23, h: 9.6, x: 0, y: 19.2, z: 0, quality: HI }), p[0], base, p[1], k.h); } const b = front(k, 0, back - 10); if (!phone) put(makeBeam({ h: 240, y: H, quality: HI }), b[0], base, b[1], k.h);
  }
  yield;
  // the towers behind them, so the square is a room with walls
  for (const [i, u, b, w, d, h] of [[1, 14, 36, 24, 22, 78], [1, -26, 40, 26, 20, 108], [2, -20, 34, 24, 22, 86], [2, 16, 38, 26, 22, 70], [3, 6, 36, 26, 20, 58], [3, -30, 30, 22, 20, 76]]) { const k = K[i], [x, z] = front(k, u, -k.d - b + 14); if (clearOfRoads(x, z, w, d, k.h, 6) && fits(x, z, w, d, k.h)) { claim(x, z, w, d, k.h); ctx.tower(x, z, w, d, h, k.h, [0, 4, 1][i % 3], 1.2); } }
  // paving, the four zebras and the one that crosses them, stop lines, and the yellow tiles along every kerb
  const ring = (side, out) => { for (const [a, b, kind, lift] of [[0.76, 26, GROUND.STONE, 0.09], [0.95, 1.55, GROUND.DOT, 0.1], [4.4, 4.7, GROUND.BAR, 0.1]]) { const S = []; for (let s = at.scramble.s0 - 2; s <= at.scramble.s1 + 6; s += 3) { const p = spot(lap, s, side, a), e = spot(lap, s, side, Math.min(b, out)), y = o2.y + lift; S.push(side < 0 ? [[e.x, y, e.z], [p.x, y, p.z], s] : [[p.x, y, p.z], [e.x, y, e.z], s]); } floor.strip(kind, S); } }; ring(-1, 26); ring(1, 15);
  yield;
  for (const z of C.zebras) for (let t = -z.len / 2; t < z.len / 2; t += C.bar * 2) floor.rect(GROUND.ZEBRA, z.x + sin(z.h) * (t + C.bar / 2), z.y + 0.028, z.z - cos(z.h) * (t + C.bar / 2), z.h, z.wide, C.bar);
  yield;
  for (const s of [at.scramble.s0 - 4, at.scramble.s1 + 4]) { lap.at(s, o); floor.rect(GROUND.ZEBRA, o.x, o.y + 0.028, o.z, o.h, o.wl + o.wr - 1.2, 0.45); }
  yield;
  { const b = makeFlood({ w: 76, d: 76, gain: 0.3, ...(lite && { quality: HI }) }); put(b, C.x, C.y, C.z, 0); }

  yield;
  // ---- the crowd at the lights: a few hundred, umbrellas up, faces lit by their phones. All of them behind the kerb
  // the ground kept free of houses round the crossing is where people stand, so it does not count against them
  const footway = keepClear(KEEP.filter((k) => Math.hypot(k.x0 - C.x, k.z0 - C.z) > 1)), crowds = [], folk = [], people = (x, z, r2, opt, far = 150) => { const dry = ([a, b]) => footway(a, b, 0.5, 0.5, 0, 0.5); if (opt.people) opt = { ...opt, people: opt.people.filter((p) => dry([p.x, p.z])) }; if (opt.lanes) opt = { ...opt, lanes: opt.lanes.map((l) => { let [a, b] = [l[0], l[l.length - 1]]; if (l.length > 2) return l; for (let i = 0; i < 12 && !dry(a); i++) a = [a[0] + (b[0] - a[0]) * 0.06, a[1] + (b[1] - a[1]) * 0.06]; for (let i = 0; i < 12 && !dry(b); i++) b = [b[0] + (a[0] - b[0]) * 0.06, b[1] + (a[1] - b[1]) * 0.06]; return [a, b]; }) }; for (const p of opt.people || []) folk.push([p.x, p.z]); for (const l of opt.lanes || []) folk.push(...l); const c = makePeople({ quality: q, rain: 0.5, ...opt }); yard.thing(c.group, { x, z, r: r2, far, mfar: 24 }); for (const m of c.group.children) if (m.renderOrder > 0) yard.thing(m, { x, z, r: r2, far: 34, mfar: 0 }); /* a shadow under a shoe is not seen from across the street */ crowds.push({ c, x, z, r: r2 + far }); return c; }, each = phone ? 6 : lite ? 13 : 24;
  yield;
  yield* posePeople({ quality: q });
  { const outer = C.crowd.filter((c) => c.w > 9), inner = C.crowd.filter((c) => c.w <= 9), bunch = function* (list, n) { for (let i = 0; i < list.length; i += n) { const g = list.slice(i, i + n), who = [], mx = g.reduce((a, c) => a + c.x, 0) / g.length, mz = g.reduce((a, c) => a + c.z, 0) / g.length; for (const c of g) { const taken = [], many = Math.hypot(c.x - C.x, c.z - C.z) < 46 ? each * 0.6 : each * 0.25; /* most of them where the road turns past, a few further off */ for (let k = 0, t = 0; k < each && t < 260; t++) { const u = (r() - 0.5) * c.w, v = (Math.pow(r(), 1.5) - 0.5) * c.d; if (taken.some((e) => Math.hypot(e[0] - u, e[1] - v) < 0.72)) continue; taken.push([u, v]); k++; const x = c.x + cos(c.h) * u - sin(c.h) * v, z = c.z + sin(c.h) * u + cos(c.h) * v; const p = { x, z, y: C.y + 0.1, h: heading(c.h) + (r() + r() - 1) * 0.75 }; if (k <= many) who.push(p); } } people(mx, mz, 26, { people: who, seed: i + 3 }, 180); yield; } }; yield* bunch(outer, 6); yield* bunch(inner, 6); }
  yield;
  for (const a of arms) { const p = (s, u) => [a.x + sin(a.h) * s + cos(a.h) * u, a.z - cos(a.h) * s + sin(a.h) * u], lanes = a.id === 'tower' ? [[p(16, -11), p(16, 11)], [p(17.5, 11), p(17.5, -11)], [p(5, 10.6), p(80, 10.6)], [p(80, -10.6), p(5, -10.6)]] : [-0.6, -0.25, 0.2, 0.6].map((u) => [p(a.from + 1, u * a.half), p(a.from + 65, u * a.half)]); const m = p(40, 0); people(m[0], m[1], 40, { lanes, count: phone ? 10 : lite ? 26 : 46, seed: a.half * 10, y: C.y + 0.12 }, 120); }
  yield;
  // ---- signals, taxis at the station, a tree or two, the black arrows
  for (const [s, side] of [[at.scramble.s0 + 3, 1], [at.scramble.s0 + 3, -1], [at.scramble.s0 + 46, -1], [at.scramble.s0 + 86, -1], [at.scramble.s1 - 4, 1], [at.scramble.s1 - 4, -1]]) { const p = spot(lap, s, side, 1.1), back = s > at.scramble.s0 + 60 ? 0 : PI; items.push({ kind: 'signal', x: p.x, z: p.z, y: C.y + 0.09, h: heading(p.h + back), reach: (back ? -side : side) * (s > at.scramble.s0 + 20 && s < at.scramble.s1 - 20 ? 5 : 6.2), height: 6, cross: s > at.scramble.s0 + 20 && s < at.scramble.s1 - 20, ped: [heading(p.face) - heading(p.h + back)] }); }
  yield;
  yield* modelCars(TAXIS(q));
  { const k = K[3], cars = []; for (let i = 0; i < 6; i++) { const [x, z] = front(k, -12 + i * 5.2, 3.4); if (clearOfRoads(x, z, 5, 2, k.h, 3)) cars.push({ kind: i === 4 ? 'kei' : 'cab', x, z, y: C.y + 0.1, h: heading(k.h + PI / 2) }); } if (cars.length) park({ cars }, k.x, k.z, 26); }
  yield;
  { const k = K[1], a = front(k, -13, 7); if (!phone && clearOfRoads(a[0], a[1], 6, 2, k.h, 3.4)) lit(makeArrow({ len: 6, dir: 1, quality: HI }), a[0], base, a[1], k.h, 5, { haze: 0.2 }); const b = front(k, 14, 6); if (!phone && clearOfRoads(b[0], b[1], 9, 2, k.h, 3.4)) lit(makeCards({ cards: [['spade', 1], ['heart', 4], 'back'], w: 2.2, quality: HI }), b[0], base, b[1], k.h, 7, { haze: 0.2 }); }
  function park(opt, x, z, r2, far = 130) { const p = makeParked({ quality: q === 'high' ? 'mid' : q, ...opt }); yard.thing(p.group, { x, z, r: r2, far, mfar: 40 }); crowds.push({ c: p, x, z, r: r2 + far }); }

  yield;
  // ================================================================ ALONG THE LAP
  /** one more blade on the party wall, further out than the last: signs in three depths */
  const extra = (chance, lo, hi, out = 1.7) => (x, y, z, face, k) => { if (r() > chance) return; const n = 1 + (r() < 0.45), u = (r() < 0.5 ? -1 : 1) * (k.w / 2 - 0.1); let h0 = lo + r() * 3; for (let i = 0; i < n; i++) { const h = 2.6 + r() * 3.8; if (h0 + h > Math.min(hi, k.h - 1)) break; const K2 = kitAt(x, z), sg = findSign(null, { shape: 'v', rnd: r }); K2.at(x, y, z, PI - face, () => addBlade(K2, sg, u, h0, h, { z: 0.1, gap: 0.5 + r() * out, fl: r() < 0.1 ? 1 : 0 })); blades++; h0 += h + 0.5 + r() * 2; } };
  const side_ = onSideRoad();
  const slabs = (s0, s1, to = 4.55) => { for (const side of [-1, 1]) for (const [a, b, kind, up] of [[0.84, to, GROUND.SLAB, 0.19], [2.5, 2.8, GROUND.BAR, 0.197]]) { let S = []; const flush = () => { if (S.length > 1) floor.strip(kind, S); S = []; }; for (let s = s0; s <= s1; s += 4) { if (DISTRICTS[lap.D(s)]?.wall !== 'street' || [a, 2.6, b].some((u) => { const p = spot(lap, s, side, u); return side_(p.x, p.y, p.z, 0.3); })) { flush(); continue; } const p = spot(lap, s, side, a), e = spot(lap, s, side, b), y = o2.y + up; S.push(side < 0 ? [[e.x, y, e.z], [p.x, y, p.z], s] : [[p.x, y, p.z], [e.x, y, e.z], s]); } flush(); } };
  const both = (s0, s1, opt) => { for (const side of [-1, 1]) terrace(lap, s0, s1, side, opt); };
  const walk = (s0, s1, n, seed, off = 3.4) => { for (const side of [-1, 1]) { let lane = [], best = []; for (let s = s0; s <= s1; s += 8) { const p = spot(lap, s, side, off); if (clearOfRoads(p.x, p.z, 1.6, 1.6, 0, 1.2) && !HOUSES.some((h) => h.side === side && Math.abs(h.s - s) < 9)) lane.push([p.x, p.z]); else lane = []; if (lane.length > best.length) best = lane.slice(); } lane = best; if (lane.length < 3) continue; const m = lane[lane.length >> 1]; people(m[0], m[1], (s1 - s0) / 2, { lanes: [lane], count: Math.round(n * (phone ? 0.4 : lite ? 0.7 : 1)), seed: seed + side, y: spot(lap, (s0 + s1) / 2, side, 2).y + 0.02 }, 90); } };

  yield;
  // ---- the avenue into the square, and out under the railway
  slabs(at.exit.s0 + 60, L); slabs(0, at.scramble.s0); slabs(at.scramble.s1, at.trees2.s1);
  yield;
  for (let s = 60; s < at.scramble.s0 - 20; s += 165) walk(s, s + 145, 38, s); walk(at.rail.s0 + 6, at.rail.s1 - 6, 18, 9);

  yield;
  // ---- SHINJUKU: under the gate and into the canyon
  { const g = SCENE.gate, part = lit(streetGate({ half: g.half, high: g.high, quality: HI }), g.x, g.y, g.z, g.h + PI, 16, { reach: 1.8, haze: 1.2 }); shine(glowOf(part.pools), g.x, g.y, g.z, g.h, 16, { reach: 1.8, haze: 0 }); }
  const HUES = ['#c026ff', '#ff2a5c', '#2a6cff', '#ff7a1a', '#ff2ab0', '#12b8c8'].map((c) => lin(c)); // the colour of the air changes every fifty metres
  const n0 = SCENE.gate.s - 6, n1 = SCENE.neon.to - 4; slabs(at.gate.s0 - 10, n1); 
  /** poles down both kerbs, everything strung between them, and what collects at the foot of a wall */
  function clutter(s0, s1, { every = 30, wires = true, mess = 1, lamps: lan = 0, id = 'n', wall: wallAt = 4 }) {
    for (const side of [-1, 1]) { let was = null, k = 0; for (let s = s0 + (side > 0 ? every / 2 : 4); s < s1; s += every, k++) { const p = spot(lap, s, side, 1.35), name = `${id}${side}${k}`; if (!clearOfRoads(p.x, p.z, 0.4, 0.4, 0, 0.9)) { was = null; continue; } items.push({ kind: 'pole', id: name, x: p.x, z: p.z, y: p.y, h: heading(p.h), cans: 1 + (k % 3) }); if (was && wires) { const w = spot(lap, s - every, side, 1.35), drops = [], a = spot(lap, s - every * 0.55, side, 4.6), b = spot(lap, s - every * 0.25, side, 4.6); drops.push([a.x, a.y + 7.6, a.z], [b.x, b.y + 9.4, b.z]); items.push({ kind: 'cables', x: w.x, z: w.z, h: heading(p.h), from: [w.x, w.y + 11.2, w.z], to: [p.x, p.y + 11.2, p.z], drops: drops.slice(0, lean ? 1 : 2) }); } was = name; } }
    if (wires) for (let s = s0 + 20; s < s1; s += every * 1.5) { const a = spot(lap, s, -1, 1.35), b = spot(lap, s + 6, 1, 1.35); items.push({ kind: 'wire', x: a.x, z: a.z, from: [a.x, a.y + 10, a.z], to: [b.x, b.y + 9.6, b.z], sag: 1, r: 0.02, abs: 1 }); }
    if (lan) for (let s = s0 + 30; s < s1; s += lan) { const a = spot(lap, s, -1, 4.4), b = spot(lap, s, 1, 4.4); items.push({ kind: 'lanterns', x: a.x, z: a.z, from: [a.x, a.y + 7.4, a.z], to: [b.x, b.y + 7.4, b.z], n: 14, sag: 0.7, size: 1.35, abs: 1 }); }
    for (const side of [-1, 1]) for (let s = s0 + 5; s < s1; s += (5.5 + r() * 6) / mess) { const w = r(), wall = spot(lap, s, side, wallAt), kerb = spot(lap, s, side, 1.7), H = heading(wall.face), I = (kind, p, e = {}) => { if (clearOfRoads(p.x, p.z, 0.6, 0.6, 0, 1)) items.push({ kind, x: p.x, z: p.z, y: p.y + 0.015, h: H, ...e }); };
      if (w < 0.24) { const n = 1 + ((r() * 3) | 0); for (let i = 0; i < n; i++) I('vending', spot(lap, s + i * 1.08, side, wallAt + 0.15), { style: (r() * 4) | 0 }); s += n; } else if (w < 0.36) I('stand', kerb, { style: (r() * 4) | 0, h: H + 1.3 }); else if (w < 0.46) I('flag', wall, { style: (r() * 3) | 0 }); else if (w < 0.56) I('bags', kerb, { n: 5 }); else if (w < 0.66) I('crates', wall, {}); else if (w < 0.74) I('bin', wall, {}); else if (w < 0.82) I('cones', kerb, { n: 3, h: H }); else if (w < 0.9) I('foam', kerb, {}); else { I('cover', kerb, {}); I('steam', kerb, { H: 5, w: 0.8, a: 0.5 }); } }
  }
  clutter(n0 + 14, n1, { mess: lean ? 0.6 : 1, lamps: 74, wall: 2.75 });
  yield;
  for (let s = n0 + 10; s < n1 - 60; s += 96) walk(s, s + 80, 30, s, 2.1);
  yield;
  for (let s = n0 + 30, i = 0; s < n1 - 20; s += 47, i++) { const side = i % 2 ? 1 : -1, a = spot(lap, s, side, 1.75), b = spot(lap, s + 5.5, side, 1.75); if (clearOfRoads(a.x, a.z, 1.6, 1.6, 0, 0.6) && clearOfRoads(b.x, b.z, 1.6, 1.6, 0, 0.6)) park({ rows: [{ from: [a.x, a.z], to: [b.x, b.z], y: a.y, h: heading(a.face), mix: i % 3 ? 'bike' : 'scooter' }], seed: i + 2 }, a.x, a.z, 6, 70); }
  yield;
  if (!SCENE.bays) { const list = []; for (const [s0, side] of [[at.gate.s0 + 34, -1], [at.neon.s0 + 6, 1]]) for (let i = 0; i < 4; i++) { const p = spot(lap, s0 + i * 5.6, side, 2.35); if (clearOfRoads(p.x, p.z, 1.9, 4.6, p.h, 0.9)) list.push({ kind: 'cab', x: p.x, z: p.z, y: p.y, h: heading(p.h + (side < 0 ? 0 : 0)) }); } for (let i = 0; i < list.length; i += 4) park({ cars: list.slice(i, i + 4), seed: i }, list[i].x, list[i].z, 14); }
  // the other signs: one tall black thing at a time, with dark wall round it
  const other = (s, side, off, y, f, w, haze = 0.3) => { const p = spot(lap, s, side, off); lit(f({ quality: HI }), p.x, p.y + y, p.z, p.face, w, { haze }); };
  yield;
  if (!phone) {
    other(at.gate.s0 + 62, 1, 3.2, 0, (e) => makeSuit({ suit: 'heart', size: 7, mount: 'wall', turn: 1.1, y: 9, ...e }), 5, 0.5); other(at.ess1.s0 + 40, -1, 3.2, 0, (e) => makeRules({ w: 7, y: 6.2, seed: 2, turn: -1.1, ...e }), 6); other(at.ess2.s0 + 30, 1, 3.2, 0, (e) => makeSuit({ suit: 'club', size: 6.4, mount: 'wall', turn: 1.1, y: 11, ...e }), 5); other(at.neon.s0 + 30, -1, 3.2, 0, (e) => makePlayers({ w: 6, y: 7, turn: -1.1, ...e }), 5); other(at.left.s0 + 40, 1, 3.2, 0, (e) => makeSuit({ suit: 'diamond', size: 7, mount: 'wall', turn: 1.1, y: 10, ...e }), 5, 0.5); other(at.out.s0 + 30, 1, 3.2, 0, (e) => makeRules({ w: 6, y: 7, seed: 5, turn: 1.1, ...e }), 5);
    other(at.trees.s0 + 21.6, 1, 6.3, 0, (e) => makeShutters({ count: 3, ...e }), 8, 0.3); // garages by the railway, in the one gap between the shops and the piers
    other(at.trees.s0 + 60, 1, 6.45, 0, (e) => makeSuit({ suit: 'spade', size: 4.6, mount: 'wall', y: 6.2, ...e }), 4);
  }

  yield;
  /** what stands and hangs in a lane: lanterns or wires across, a few things at the walls, and an arch at both ends */
  const lane = (P, s0, s1, { lan = 11, wires = 0, key, set = ['crates', 'stand', 'bin', 'vending', 'flag'], tight }) => {
    if (lan) for (let s = s0 + 5; s < s1 - 4; s += lan) { const a = spot(P, s, -1, 0.7), b = spot(P, s, 1, 0.7); items.push({ kind: 'lanterns', x: a.x, z: a.z, from: [a.x, a.y + 4.5, a.z], to: [b.x, b.y + 4.5, b.z], n: 7, sag: 0.35, abs: 1, ...(tight ? { style: 1, color: '#ffb52e' } : null) }); }
    if (wires) for (let s = s0 + 8; s < s1 - 4; s += wires) { const a = spot(P, s, -1, 1.5), b = spot(P, s + 5, 1, 1.5); items.push({ kind: 'wire', x: a.x, z: a.z, from: [a.x, a.y + 7.4, a.z], to: [b.x, b.y + 6.9, b.z], sag: 0.7, r: 0.018, abs: 1 }); }
    for (let s = s0 + 9, i = 0; s < s1 - 4; s += 9, i++) { const side = i % 2 ? 1 : -1, p = spot(P, s, side, tight ? 0.62 : 1.15); if (!clearOfRoads(p.x, p.z, 0.6, 0.6, 0, 0.25)) continue; items.push({ kind: set[i % set.length], x: p.x, z: p.z, y: p.y - 0.1, h: heading(p.face), style: i % 3, n: 1 }); if (tight && i % 3 === 0) items.push({ kind: 'steam', x: p.x, z: p.z, y: p.y, H: 4.6, a: 0.45 }); }
    if (key) for (const [a, dir] of [[s0 - 6, 1], [s1 + 6, -1]]) { let s = a, ok = false; for (let i = 0; i < 40 && !ok; i++, s += dir) { P.at(s, o); const e = Math.max(o.wl, o.wr) + 1.1; ok = [-1, 1].every((u) => clearOfRoads(o.x + cos(o.h) * u * e, o.z + sin(o.h) * u * e, 0.3, 0.3, 0, 0.7)); } if (!ok) continue; lit(streetArch({ key, half: Math.max(o.wl, o.wr) + 1.1, high: 5.4, tone: '#ffc26a', post: [0.2, 0.04, 0.02], quality: HI }), o.x, o.y, o.z, o.h + PI, 6, { haze: 0.4 }); }
  };
  yield;
  const walls = createWalls({ yard, parts, shine, glowOf, claim, fits, clearOfRoads, inWater, floor, items, people, q, HI, r, lean });
  yield* buildWest({ walls, lap, road, spot, straight, lit, put, parts, screen, items, floor, claim, fits, clearOfRoads, people, walk, clutter, slabs, front, lane, shine, ctx, r, q, lean, phone, HI, arms, K, base, yard, C });

  yield;
  if (!lite) { // the home page turns back before it gets here
  // ---- GINZA: stone and gold, and the clock inside the long left
  { const c = SCENE.ginza.clock, h = c.h % (PI * 2), P = clockHouse({ quality: HI }), fx = c.x + sin(h) * 4, fz = c.z - cos(h) * 4; let k = 0; while (k < 14 && !clearOfRoads(fx - sin(h) * (P.size.d / 2 + k), fz + cos(h) * (P.size.d / 2 + k), P.size.w * 0.8, P.size.d, h, 4)) k++; const x = fx - sin(h) * k, z = fz + cos(h) * k; claim(x - sin(h) * P.size.d / 2, z + cos(h) * P.size.d / 2, P.size.w * 0.9, P.size.d, h); lit(P, x, spot(lap, at.ginzaturn.s0, 1, 1).y, z, h, 20, { reach: 1.8, haze: 0.9 }); }

  yield;
  // ---- AKIHABARA: walls of pictures where the road turns away, banners the height of a building
  for (const [i, c] of SCENE.akiba.corners.entries()) { const h = c.h; let k = 0; const w = 22, d = 14, F2 = (e) => [c.x + sin(h) * (c.r - e), c.z - cos(h) * (c.r - e)]; while (k < 24 && !clearOfRoads(F2(k)[0] - sin(h) * d / 2, F2(k)[1] + cos(h) * d / 2, w, d, h, 4)) k++; const [x, z] = F2(k), y = C.y + 0.17; if (inWater(x, z)) continue; claim(x - sin(h) * d / 2, z + cos(h) * d / 2, w, d, h); const g = (u, f) => [x + cos(h) * u + sin(h) * f, z + sin(h) * u - cos(h) * f]; lit(screenHouse({ w, h: 34, d, seed: 20 + i, tone: i ? '#3cff9a' : '#3a7aff', style: 0, holes: [[-8, 6, 8, 16], [-8, 17.5, 3, 27]], quality: HI }), x, y, z, h, 18, { reach: 1.6, haze: 0.8 }); for (const u of [-1, 1]) bare([{ w: w + 0.2, d, h: 34 }, x, y, z, h], u); const a = g(0, 0.1), b = g(-2.6, 0.1), e = g(6, 0); screen({ w: 15, h: 8.8, y: 6.6, shows: ['count', 'type', 'waves', 'dancer'], seed: 7 + i * 5 }, a[0], y, a[1], h, 0.9); screen({ w: 10, h: 8, y: 18, shows: ['koi', 'bloom', 'type'], seed: 9 + i }, b[0], y, b[1], h, 0.5); lit(banner({ key: i ? 'd3' : 'd0', h: 15, out: false, quality: HI }), e[0], y + 17, e[1], h, 4, { haze: 0.3 }); }
  yield;
  { P2: { const s = at.akiba.s0 + 14; lap.at(s, o); lit(streetArch({ key: 'denki', half: Math.max(o.wl, o.wr) + 1.4, high: 7.6, tone: '#5a9aff', post: [0.05, 0.08, 0.2], quality: HI }), o.x, o.y, o.z, o.h + PI, 14, { haze: 0.7 }); break P2; } }
  clutter(at.akiba.s0 + 24, at.akiba4.s1 - 10, { mess: 0.5, id: 'k', every: 1e4, wires: false }); for (let s = at.akiba.s0 + 20; s < at.akiba4.s1 - 60; s += 110) walk(s, s + 80, 26, s);

  yield;
  // ---- the east and the south, lot by lot: east.js
  yield* buildEast({ ctx, P: put, lap, spot, clearOfRoads, fits, claim, inWater, items, heading, q, floor, slabs, walk, park, shine, glowOf, lit, people, plan: ctx.plan, lean, phone, hang: ctx.hang, free: ctx.free, yard, parts, lamps, air, plant: (list) => plant({ hang: ctx.hang, trees: list, q }) });
  }

  yield;
  yield* walls.folk();
  // ---- the kerb: ranks, vans, buses, and zebras where a side street comes out
  const kerb = createKerb({ lap, spot, floor, park, items, clearOfRoads, heading, r, lean, phone }); yield* kerb.bays();
  for (const [s, l] of [[at.avenue0.s0 + 58, 0], [at.avenue.s0 + 150, 1], [at.avenue.s0 + 284, 0], [at.rail.s0 + 22, 0], [at.trees3.s0 + 40, 1], [at.gate.s0 + 88, 0], [at.neon.s0 + 44, 0], [at.down.s0 + 58, 0], [at.akiba2.s0 + 64, 1], [at.akiba4.s0 + 60, 0]]) kerb.crossing(s, { lights: l });
  kerb.corners(buildEast.roads || []); buildEast.roads = null;
  { const kept = kerb.tidy(items); items.length = 0; items.push(...kept); }

  yield;
  // ---- taller blocks behind every street, and the far city
  const office = { w: [18, 34], d: [16, 26], off: [5, 14], gap: [3, 12], h: [26, 96], style: [0, 4, 0, 4, 1], glow: 1 }, behind = { ...office, h: [34, 84], w: [16, 28], d: [16, 22], off: [17, 26], gap: [1, 7], skip: 0.1, margin: 8 };
  yield;
  for (const side of [-1, 1]) {
    yield* ctx.row(main, at.exit.s0 + 70, L, side, behind); yield; yield* ctx.row(main, 0, at.scramble.s0 - 10, side, behind); yield; yield* ctx.row(main, at.rail.s0, at.trees2.s1, side, { ...behind, h: [22, 48] }); yield; yield* ctx.row(main, at.gate.s0, at.out.s1, side, { ...behind, off: [16, 22], h: [44, 110] }); yield; yield* ctx.row(main, at.gate.s0, at.out.s1, side, { ...office, off: [44, 60], h: [90, 200], w: [24, 38], skip: 0.35 }); yield;
    yield* ctx.row(main, at.ramp.s0, at.offtower.s1, side, { ...office, off: [22, 40], h: [40, 118] }); yield; yield* ctx.row(main, at.ginza.s0, at.akiba4.s1, side, { ...behind, off: [24, 34], h: [40, 92] }); yield;
  }
  yield;
  for (let gx = -700; gx < 1840; gx += 66) for (let gz = -240; gz < 1080; gz += 58) {
    if (gz === 398 || gz === -240) yield;
    const [x, z] = ctx.plan.at(gx + (r() - 0.5) * 14, gz + (r() - 0.5) * 12), w = 24 + r() * 20, d = 20 + r() * 18; if (r() < 0.14 || inWater(x, z) || inWater(...ctx.plan.at(gx, gz - 26)) || !clearOfRoads(x, z, w, d, 0, 12) || !fits(x, z, w, d, 0) || !ctx.free(x, z, (w + d) * 0.2)) continue;
    const core = Math.max(0, 1 - Math.hypot(gx - 1000, gz - 560) / 420), west = Math.max(0, 1 - Math.hypot(gx - 300, gz - 560) / 380); placed.push([x, z, (w + d) / 4]); ctx.tower(x, z, w, d, 14 + r() * 26 + (core + west) * r() * 150, ctx.plan.h(0) + (r() - 0.5) * 0.06, [0, 4, 1, 2][(r() * 4) | 0], 1);
  }

  yield;
  // ================================================================ hand it all over
  for (const k of posters.values()) if (k.n) parts.push(boards(k));
  yield;
  for (const k of loose.values()) if (k.n) { parts.push(yield* k.doneSteps()); yield; }
  yield;
  { const m = yield* mergeSteps(parts, { cell: 148 }); for (const e of [...m.meshes, ...m.rest]) { const s = e.geometry.boundingSphere, soft = e.renderOrder > 0; e.matrixAutoUpdate = false; yard.thing(e, { x: s.center.x, z: s.center.z, r: s.radius, far: soft ? 280 : e.userData.kit === 'east' ? 300 : 400, mfar: soft ? 0 : 110 }); } }
  yield;
  for (const e of floor.meshes()) { e.userData.tiled = true; const s = e.geometry.boundingSphere; yard.thing(e, { x: s.center.x, z: s.center.z, r: s.radius, far: 420, mfar: 0, mirror: false, floor: true }); }
  yield;
  { // furniture, by neighbourhood; trees cost the most, so they keep to the middling model
    const cells = new Map(); for (const i of items) { const c = `${Math.floor(i.x / 100)},${Math.floor(i.z / 100)}`; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(i.abs || i.kind === 'cables' ? { ...i, x: 0, z: 0, y: 0 } : i); }
    for (const [c, list] of cells) { yield; const g = yield* clutterSteps({ quality: q === 'high' ? 'mid' : 'low', items: list, seed: c.length + list.length, cell: 1e6 }); for (const m of [...g.group.children]) { g.group.remove(m); m.userData.tiled = true; const s = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); yard.thing(m, { x: s.center.x, z: s.center.z, r: s.radius, far: 300, mfar: m.renderOrder > 0 ? 0 : 70 }); } }
  }
  ctx.signs = lamps.slice(); // a car passing them wears their light, see signsBy in ../world.js
  const wet = yield* groundLight({ pools, lamps, uniforms: { ...U, ...kitUniforms, uMirror: roadUniforms.uMirror }, COMMON }); for (const m of wet.meshes) add(m, { mirror: false });
  yield; { const sort = yield* yard.open(); (ctx.before || []).push(sort); }
  let glowAt = 0, calm = null; kitUniforms.uWall.value = 0.4;
  ticks.push((dt, clock, S, still) => {
    if (still !== calm) { calm = still; setCalm(still ? true : null); kitUniforms.uCalm.value = still ? 1 : 0; } // 'Camera shake and flashes' is off: steady signs, and no card called
    const e = yard.eye, h = takeover(clock); kitUniforms.uNeon.value = 0.92 - 0.76 * h.hush;
    for (const s of live) if ((s.at[0] - e.x) ** 2 + (s.at[1] - e.z) ** 2 < 620 * 620) s.update(clock);
    for (const p of crowds) if ((p.x - e.x) ** 2 + (p.z - e.z) ** 2 < p.r * p.r) p.c.update(clock, dt, e);
    if (clock - glowAt > 0.05 || clock < glowAt) { glowAt = clock; wet.update(); }
  });
  buildStreets.stats = { rects, folk, kinds: yard.kinds, things: items, buildings: yard.count, models: T.size, blades, pools: pools.length, lamps: lamps.length, items: items.length, west: walls.stats }; void lin;
}
