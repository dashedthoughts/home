// THE WEST: Shibuya, Omotesando, Cat Street, Shinjuku and its lantern alley, built from the real lots in their real order.
//   lots.js     the survey: every plot along the real streets, its width, height and use   (Map data (c) OpenStreetMap contributors)
//   walls.js    lays them along a road: shops below, a wall of their own above, side streets where the real ones open
// Everything hangs on SCENE names, map.at pieces and the road's own frames, so the map can be turned or redrawn under it.
import { main, map, SCENE, branches } from '../../track/circuit.js';
import { Kit, KIND, WALL, lin, rng } from './kit/signbase.js';
import { findSign, addSign, addBlade } from './kit/signs.js';
import { box, boards } from './signs.js';
import { street, turned } from './lots.js';
import { lotWall, facade } from './kit/lotwall.js';
import { GROUND } from './floor.js';
import { keepClear } from '../kit.js';
import { heading } from './kit/clutter.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, D = PI / 180;
const cat = (...S) => ({ left: S.flatMap((s) => s.left), right: S.flatMap((s) => s.right) }), one = (r, a) => a[(r() * a.length) | 0];
/** the part of a surveyed street between two distances, counted again from nought */
const part = (S, a, b) => ({ ...S, len: b - a, ...Object.fromEntries(['left', 'right'].map((k) => [k, S[k].filter((e) => e.at >= a && e.at < b).map((e) => ({ ...e, at: e.at - a }))])) });
/** a quiet sign: of a few drawn from the sheet, the one with the least colour in it */
const calm = (n) => (e) => { let best = null; for (let i = 0; i < n; i++) { const s = findSign(null, e), c = s.color, m = Math.max(...c, 0.01), sat = (m - Math.min(...c)) / m; if (!best || sat < best.sat) best = { s, sat }; } return best.s; };

// ---------------------------------------------------------------- what each quarter is made of: a lot goes in, a building comes out
const COLD = [0.78, 0.88, 1], AMBER = [1, 0.72, 0.45];
/** one house in a few is lit from outside, its whole wall one colour */
const lamplit = (r, chance, cs) => (r() < chance ? { glow: lin(one(r, cs)), flood: 5 + r() * 5 } : null);
const LOOK = {
  shibuya(e, deep, s, r = Math.random) {
    const tall = e.h > 20, style = e.use === 'r' ? 'flats' : e.w > 13 ? one(r, ['retail', 'glass', 'blank', 'office', 'blank']) : e.w < 6.4 ? one(r, ['zakkyo', 'tile', 'zakkyo', 'office']) : one(r, ['office', 'tile', 'zakkyo', 'glass', 'retail', 'tile', 'blank']);
    return { style, street: COLD, wash: deep ? 2 : 3.4, sign: r() < 0.5 ? calm(3) : null, ...lamplit(r, 0.22, ['#3a4cff', '#e8f2ff', '#8a4cff', '#ff3c5a']), signs: { stack: e.w < 13 && r() < 0.6, blades: r() < 0.75 ? 1 + (r() < 0.25) : 0, band: r() < 0.3, flat: style !== 'blank' && r() < 0.35, top: r() < 0.5, grid: style === 'blank' ? 2 + (tall ? 1 : 0) : 0, board: tall && e.w > 6 && r() < 0.5 ? 11 : 0, tubes: r() < 0.5, lines: r() < 0.3 }, pool: e.w > 12 ? ['konbini', 'drug', 'lobby', 'arcade', 'salon'] : e.use === 'o' && r() < 0.4 ? ['lobby', 'cafe', 'konbini'] : null };
  },
  /** the same houses where they stand round the crossing: every wall let to somebody, and a board on every roof */
  square(e, deep, s, r = Math.random) { const l = LOOK.shibuya(e, deep, s, r); return { ...l, wash: 5, ...lamplit(r, 0.42, ['#3a4cff', '#e8f2ff', '#8a4cff', '#ff3c5a', '#30d0ff']), signs: { ...l.signs, stack: e.w < 14 && r() < 0.8, blades: 1 + (r() < 0.6), band: r() < 0.6, flat: r() < 0.6, top: 1, grid: 3, tubes: r() < 0.7, lines: r() < 0.5, board: e.w > 5.5 && r() < 0.8 ? 9 + r() * 4 : 0 }, pool: e.w > 12 ? l.pool : null }; },
  /** the long straight where he comes home out of the white (OUT.to, light.js): the houses of Shibuya, and nearly every one of them hung with signs on its whole front. The dice for that are its own, so nothing after it moves. few: a weak machine hangs the large ones only */
  neon: (few) => (e, deep, s, r = Math.random) => { const l = LOOK.shibuya(e, deep, s, r); if (deep) return l; const q = rng(Math.round(s * 64) + Math.round(e.h * 8) * 7919), blank = e.w > 11 && q() < 0.5; for (let i = 0; i < 3; i++) q(); const most = few ? 0.5 : 1; return { ...l, sign: null, wash: 5, ...(blank ? { style: 'blank' } : null), ...lamplit(q, 0.45, ['#3a4cff', '#e8f2ff', '#8a4cff', '#ff3c5a', '#30d0ff', '#ff3ca0']), signs: { ...l.signs, stack: e.w < 14 && q() < 0.48 * most, blades: 1 + (q() < 0.55 * most), band: q() < 0.3 * most, flat: q() < 0.7, top: 1, grid: blank ? 4 : few ? 2 : 3, tubes: q() < 0.7, lines: q() < 0.25 * most, board: e.w > 5.5 && q() < 0.75 ? 9 + q() * 4 : 0 }, more: { flat: 1, blades: 1, grid: 2, tubes: 1 } }; },
  gai(e, deep, s, r = Math.random) { return { style: one(r, ['zakkyo', 'tile', 'zakkyo', 'retail', 'blank', 'office']), street: AMBER, wash: 4, ...lamplit(r, 0.2, ['#ff3c5a', '#4c50ff', '#ffb050']), signs: { stack: r() < 0.5, blades: 1 + (r() < 0.6), band: r() < 0.6, flat: r() < 0.4, top: r() < 0.3, grid: 1, tubes: 1, board: r() < 0.2 ? 7 : 0 } }; },
  omote(e, deep, s, r = Math.random) {
    const style = e.w > 40 ? 'plaster' : e.h > 26 ? one(r, ['glass', 'tile']) : one(r, ['glass', 'retail', 'plaster', 'tile', 'glass', 'steel']);
    return { style, street: AMBER, wash: 2.4, stairs: 0, stairDoor: false, sign: calm(6), share: 0.5, signs: { stack: false, blades: r() < 0.12 ? 1 : 0, flat: r() < 0.22, corner: 0 } };
  },
  cat(e, deep, s, r = Math.random) { return { style: one(r, ['plaster', 'timber', 'plaster', 'tile', 'glass', 'plaster', 'timber', 'steel']), street: AMBER, wash: 2.2, stairs: 0.7, stairDoor: false, sign: calm(4), signs: { stack: false, blades: r() < 0.22 ? 1 : 0, flat: r() < 0.2, corner: 0 } }; },
  avenue(e, deep, s, r = Math.random) { return { style: e.w > 12 ? one(r, ['blank', 'office', 'retail', 'glass']) : one(r, ['zakkyo', 'office', 'tile', 'retail', 'zakkyo']), wash: 5.5, ...lamplit(r, 0.62, ['#3a5cff', '#ffd23c', '#f4f6ff', '#ff7a2a', '#5a8cff']), flood: 9, signs: { stack: r() < 0.8, blades: 1 + (r() < 0.4), band: r() < 0.6, flat: r() < 0.5, top: 1, grid: 2, tubes: r() < 0.8, lines: r() < 0.55, board: r() < 0.85 ? 12 : 0 } }; },
  kabuki(e, deep, s, r = Math.random) {
    const w = e.w; return { style: w > 13 ? one(r, ['blank', 'retail', 'tile', 'office']) : one(r, ['zakkyo', 'zakkyo', 'tile', 'zakkyo', 'office', 'retail']), street: one(r, [AMBER, [1, 0.55, 0.62], COLD, AMBER]), wash: 3.6, ...lamplit(r, 0.18, ['#ff2a5c', '#7a3cff', '#ff8a2a', '#2a6cff']), signs: { stack: r() < 0.72, blades: r() < 0.55 ? 1 : r() < 0.5 ? 2 : 0, band: r() < 0.3, flat: r() < 0.35, top: r() < 0.5, grid: 2, tubes: r() < 0.6, board: r() < 0.25 ? 8 : 0 } };
  },
};
const SHOPS = {
  shibuya: ['konbini', 'drug', 'arcade', 'salon', 'lobby', 'ramen', 'shutter', 'bar', 'cafe', 'ticket', 'hotel', 'parking'], gai: ['ramen', 'drug', 'arcade', 'izakaya', 'konbini', 'bar', 'shutter', 'tavern', 'soba', 'karaoke', 'ticket'], omote: ['vitrine', 'window', 'salon', 'vitrine', 'window', 'salon'], cat: ['closet0', 'closet1', 'closet2', 'bistro', 'closet0', 'closet1', 'cafe', 'closet2', 'closet0', 'flower', 'closet1', 'bistro', 'closet2', 'shut'], homes: ['home', 'home2', 'closet0', 'home', 'bistro', 'closet1', 'home2', 'shut'],
  avenue: ['konbini', 'drug', 'ramen', 'arcade', 'shutter', 'tavern', 'soba', 'karaoke', 'ticket', 'hotel', 'parking'], kabuki: ['izakaya', 'bar', 'ramen', 'tavern', 'shutter', 'arcade', 'hotel', 'konbini', 'karaoke', 'drug', 'soba', 'ticket', 'parking', 'bar'],
};

/** a road that bends where there is no road to drive: turns = [[metres, degrees], ...]. rise: metres climbed per metre after `from` */
export function bent(a, turns, y0, { rise = 0, from = 30 } = {}) {
  const N = Math.ceil(a.len / 2) + 1, X = [a.x], Z = [a.z], H = []; for (let i = 0; i <= N; i++) { let h = a.h; for (const [s, g] of turns) h += g * D * Math.min(1, Math.max(0, (i * 2 - s + 6) / 12)); H.push(h); X.push(X[i] + sin(h) * 2); Z.push(Z[i] - cos(h) * 2); }
  return { L: a.len, half: a.half, at(s, q) { const i = Math.max(0, Math.min(N - 1, Math.floor(s / 2))), t = s / 2 - i; q.x = X[i] + (X[i + 1] - X[i]) * t; q.z = Z[i] + (Z[i + 1] - Z[i]) * t; q.h = H[i]; q.y = y0 + Math.max(0, s - from) * rise; return q; }, edge: () => a.half };
}

/** the corner with a wall of boards: eight of them, one above another, on the thin end of a wedge */
function wedge(HI, shops) {
  const k = new Kit(HI), P = new Kit(HI), L = { w: 21, d: 15, h: 34, style: 'office', tone: [0.42, 0.42, 0.41], seed: 77, cut: { side: 1, by: 2.4 }, stair: false, signs: { corner: 0 }, shops, street: COLD, wash: 5 }; L.g = 4.2; lotWall(k, L);
  for (let i = 0; i < 8; i++) { const y = 6.6 + i * 3.35; if (i % 3 === 1) box(P, `b${(i * 2) % 5}`, -4.6, y, 0.45, 8.2, 3.1, 0.5, 1.15, lin('#fff0e0'), { halo: 0.05 }); else { const s = calm(3)({ shape: 'h' }), w = Math.min(8.2, 3.1 * s.aspect); k.box(-4.6, y, 0.3, 8.4, 3.2, 0.3, [0.5, 0.5, 0.5], { skip: 'b' }); addSign(k, s, -4.6, y, w, { z: 0.44, d: 0.12, halo: 0.06 }); } }
  for (let i = 0; i < 3; i++) addBlade(k, findSign(null, { shape: 'v' }), 9.6, 6 + i * 8.6, 7.4, { z: 0.2, gap: 0.3 }); return [k.done({ size: { w: 21, h: 34, d: 15 } }), boards(P)];
}
/** the silver drum on the prow where two streets fork */
function drum(HI) {
  const k = new Kit(HI), R = 8.5, H = 43, seg = k.hi ? 28 : 16, silver = [0.42, 0.43, 0.45], white = lin('#eaf4ff'), pts = Array.from({ length: seg + 1 }, (_, i) => [sin((i / seg) * PI * 2) * R, cos((i / seg) * PI * 2) * R]);
  for (let i = 0; i < seg; i++) { const a = pts[i], b = pts[i + 1]; facade(k, a, b, 0.2, 5, [0.1, 0.1, 0.11], { pane: 2, cell: 2, share: 1, seed: 3, floors: 1, div: 6 }); facade(k, a, b, 5, 33, silver, { pane: 1, tex: WALL.PANEL, cell: 1.9, share: 0.42, seed: 11 + i, floors: 8, div: 7 }); }
  const band = (y, h, r, c, o = {}) => k.turned(0, y, 0, [[r, 0], [r, h]], seg, c, o); for (let f = 0; f <= 8; f++) { band(4.8 + f * 3.5, 0.9, R + 0.22, silver, { }); } band(33, 7.4, R + 0.05, [0.03, 0.03, 0.035]); band(40.4, 1.6, R + 0.5, silver); band(33, 0.5, R + 0.45, silver);
  k.turned(0, 41.99, 0, [[R + 0.5, 0], [0, 0.01]], seg, [0.12, 0.12, 0.12]); for (const y of [33.6, 40.2]) k.turned(0, y, 0, [[R + 0.5, 0], [R + 0.5, 0.16]], seg, white, { kind: KIND.GLOW, gain: 2.6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3, s = calm(2)({ shape: 'h' }), w = Math.min(7, 5 * s.aspect); k.at(sin(a) * (R - 0.5), 0, cos(a) * (R - 0.5), a, () => addSign(k, s, 0, 36.9, w, { z: 0.6, d: 0.3, halo: 0.05 })); k.pool(sin(a) * (R + 3), 6, cos(a) * (R + 3), COLD, 5, { radius: 9 }); }
  k.box(0, H + 1, 0, 6, 2, 6, silver, { skip: 'd' }); k.bar([0, H, 0], [0, H + 9, 0], 0.16, [0.3, 0.3, 0.3]); return k.done({ size: { w: R * 2, h: H, d: R * 2 } });
}
/** railway girders over the road: two tracks wide, brick piers on the pavement, light under the deck. span: metres between the piers */
function girders(HI, half, wide = 11) {
  const k = new Kit(HI), y = 5.9, L = half + 26, green = [0.09, 0.15, 0.13], brick = [0.26, 0.13, 0.09], cool = lin('#e8f2ff');
  for (const z of [-wide / 2, wide / 2]) { k.box(0, y + 0.75, z, L * 2, 1.5, 0.35, green, { div: 3 }); for (let x = -L; x <= L; x += 2.6) k.box(x, y + 0.75, z + Math.sign(z) * 0.22, 0.12, 1.4, 0.12, green, { skip: 'td' }); for (const e of [0.06, 1.46]) k.box(0, y + e, z, L * 2, 0.12, 0.7, green, { div: 6 }); k.box(0, y + 2.2, z, L * 2, 0.06, 0.06, [0.3, 0.3, 0.3], { div: 9 }); for (let x = -L; x <= L; x += 3) k.box(x, y + 1.9, z, 0.05, 0.8, 0.05, [0.3, 0.3, 0.3], { skip: 'td' }); }
  k.box(0, y + 0.2, 0, L * 2, 0.2, wide, [0.12, 0.12, 0.12], { skip: 'fb', div: 3 }); for (let x = -L; x <= L; x += 3.2) k.box(x, y - 0.02, 0, 0.25, 0.4, wide - 0.4, green, { skip: 'fbt' });
  for (const s of [-1, 1]) { const x = s * (half + 1.2); for (const z of [-wide / 2 + 1, 0, wide / 2 - 1]) { k.box(x, y / 2, z, 0.8, y, 1.2, brick, { wall: WALL.BRICK, div: 1.4, skip: 'td' }); k.box(x, 0.5, z, 0.95, 1, 1.35, [0.5, 0.42, 0.05], { skip: 'd' }); } k.box(s * (half + 6.4), y / 2, 0, 0.5, y, wide, brick, { wall: WALL.TILE, div: 1.8, skip: 'td' }); for (const z of [-3, 3]) { k.box(x + s * 2.4, y - 0.35, z, 0.16, 0.08, 2.2, cool, { kind: KIND.GLOW, gain: 3 }); k.pool(x + s * 2.4, y - 0.7, z, cool, 5, { w: 1, radius: 8 }); } }
  for (const z of [-wide / 2, wide / 2]) { const w = 5.2; k.at(0, 0, z, z > 0 ? 0 : PI, () => { const s = calm(4)({ shape: 'h' }); addSign(k, s, half * 0.4, y + 0.76, Math.min(w, 1.05 * s.aspect), { z: 0.24, d: 0.05, halo: 0.03 }); }); } // one board on each side of the bridge
  return k.done({ size: { w: L * 2, h: y + 2.3, d: wide } });
}
/** a footbridge: thin deck, stairs down both pavements, lamps in the rail */
function footbridge(HI, half) {
  const k = new Kit(HI), y = 5.9, L = half + 3.4, c = [0.42, 0.43, 0.42], warm = lin('#ffe6bc'); k.box(0, y, 0, L * 2 + 2, 0.55, 2.6, c, { div: 2 }); k.box(0, y - 0.45, 0, L * 2, 0.4, 0.8, c, { skip: 't', div: 3 });
  for (const s of [-1, 1]) { for (const [a, b] of [[-L - 1, L + 1]]) { const q = s > 0 ? [a, b] : [b, a]; k.quad([q[0], y + 0.28, s * 1.25], [q[1], y + 0.28, s * 1.25], [q[1], y + 1.4, s * 1.25], [q[0], y + 1.4, s * 1.25], c, { kind: KIND.RAIL, wall: 112, uv: [0, 0, L * 2 + 2, 1.12] }); k.box(0, y + 1.42, s * 1.25, L * 2 + 2, 0.08, 0.1, c); k.box(0, y + 1.34, s * 1.2, L * 2 + 1.6, 0.04, 0.05, warm, { kind: KIND.GLOW, gain: 1.5 }); } for (let x = -L + 1; x < L; x += 5) k.pool(x, y + 1.2, s * 1.6, warm, 0.5, { quiet: true, radius: 3 });
    k.box(s * (half + 1.3), y / 2, 0, 0.55, y, 0.55, c, { skip: 'td', div: 2 }); const n = 16; for (let i = 0; i < n; i++) k.box(s * (L + 0.2), y - 0.2 - (i / n) * y, -1.4 - i * 0.46, 1.7, 0.12, 0.5, c); for (const q of [-0.85, 0.85]) k.bar([s * (L + 0.2) + q, y + 1.1, -1.2], [s * (L + 0.2) + q, 1.1, -1.4 - n * 0.46], 0.07, c); k.bar([s * (L + 0.2), y - 0.5, -1.2], [s * (L + 0.2), 0, -1.4 - n * 0.46], 0.28, c); }
  return k.done({ size: { w: L * 2, h: y + 1.5, d: 3 } });
}

/** everything west of the river. W: what streets.js hands on (see its call) */
export function* buildWest(W) {
  const { walls, lap, road, spot, straight, lit, put, parts, screen, items, floor, claim, fits, clearOfRoads, people, walk, clutter, slabs, front, ctx, r, q, lean, phone, HI, arms, K, base, yard, C, shine } = W, { at } = map, L = main.L, S = (p, id) => street(p, id), o = {}, G = SCENE.gate;
  const both = function* (P, s0, s1, set, opt) { yield* walls.row(P, s0, s1, -1, set.left, opt); yield* walls.row(P, s0, s1, 1, set.right, opt); };
  /** the nearest place behind x, z where a w x d thing facing `face` fits */
  const settle = (x, z, face, w, d, margin = 3, reach = 60) => { for (let k = 0; k < reach; k += 1.5) { const fx = x - sin(face) * k, fz = z + cos(face) * k, bx = fx - sin(face) * d / 2, bz = fz + cos(face) * d / 2; if (clearOfRoads(bx, bz, w, d, face, margin) && fits(bx, bz, w, d, face)) { claim(bx, bz, w, d, face); return [fx, fz]; } } return null; };
  const tower = (x, z, w, d, h, face, style, glow) => { if (clearOfRoads(x, z, w, d, face, 5) && fits(x, z, w, d, face)) { claim(x, z, w, d, face); ctx.tower(x, z, w, d, h, face, style, glow); return true; } return false; };

  // ================================================================ SHIBUYA
  { // the drum: where the wide street splits, a hundred and thirty metres short of the lights
    const s = at.scramble.s0 - 132, p = spot(lap, s, -1, 15); lap.at(s, o); if (clearOfRoads(p.x, p.z, 19, 19, p.face, 2) && fits(p.x, p.z, 17, 17, p.face)) { claim(p.x, p.z, 17.4, 17.4, p.face); lit(drum(HI), p.x, p.y, p.z, p.face, 17, { reach: 2, haze: 0.6 }); }
  }
  const dogen = S('shibuya', 'dogenzaka'), town = { off: 4.9, margin: 3, shops: SHOPS.shibuya, look: LOOK.shibuya, haze: 0.3, round: 'konbini', high: 18 };
  { const to = at.scramble.s0 - 3, neon = LOOK.neon(lean || q === 'low'); yield* both(lap, to - dogen.len, to, dogen, { ...town, look: (e, d, s, q2) => (s > to - 120 ? LOOK.square : neon)(e, d, s, q2) }); yield; const more = cat(turned(S('shibuya', 'koen')), turned(S('shibuya', 'bunkamura')), turned(S('shibuya', 'inokashira'))); yield* both(lap, 0, to - dogen.len - 4, more, { ...town, look: neon }); yield* both(lap, at.exit.s0 + 66, L - 2, cat(turned(S('shibuya', 'jingu')), turned(S('shibuya', 'meiji'))), { ...town, look: neon }); }
  yield;
  { // the wedge and its eight boards, on the near right corner
    const k = K[3], shops = [['drug', 7], ['konbini', 9], ['bar', 3.4]], [x, z] = front(k, 0, 1), face = k.h; for (const p of wedge(HI, shops)) lit(p, x, base, z, face, 21, { reach: 1.8, haze: 0.5 }); walls.front(shops.map(([n, w]) => [n, (w * 18.6) / 19.4]), x, base, z, face, -10.5);
  }
  if (K[4]) { // the long thin block across from the station: shops below, two tall boards on its end
    const k = K[4], w = k.w, one3 = [[-0.5, 0.21, 27, 'zakkyo', { stack: 1, blades: 1, band: 1, top: 1, board: 5 }], [-0.29, 0.56, 35, 'blank', { board: 13, tubes: 1, band: 1 }], [0.27, 0.23, 22, 'tile', { stack: 1, blades: 2, band: 1, flat: 1, board: 6 }]];
    for (const [a, b, h, style, signs] of one3) { const lw = w * b - 0.1, u = (a + b / 2) * w, [x, z] = front(k, -u, 1); yield* walls.set({ w: lw, d: 13, h, style, tone: style === 'blank' ? [0.2, 0.2, 0.23] : [0.42, 0.4, 0.37], seed: 58 + b * 100, stair: false, wash: 6, street: COLD, air: COLD, signs, ...(style === 'blank' ? { glow: lin('#7a9cff'), flood: 3 } : {}), shops: walls.fill(lw, ['drug', 'konbini', 'arcade', 'karaoke', 'ramen'], false, x, z) }, x, base, z, k.h, 0.4); }
    { const [x, z] = front(k, w * 0.01, 1.4); screen({ w: w * 0.52, h: 13.5, y: 15.5, shows: ['type', 'koi', 'bloom', 'dancer'], seed: 29 }, x, base, z, k.h, 1.2); }
  }
  { // the plaza by the station: clipped trees, dark, the one quiet place here
    const k = K[0]; for (let i = 0; i < 9; i++) { const [x, z] = front(k, 14 + (i % 3) * 5 - 2, 5 + ((i / 3) | 0) * 5); if (clearOfRoads(x, z, 2, 2, 0, 3)) items.push({ kind: 'tree', x, z, y: base, h: i * 2.1, H: 7 + r() * 2.4, lod: 1 }); }
const behind = (w, d, h, style, glow, list) => { for (const [u, f] of list) { const [x, z] = front(k, u, f); if (tower(x, z, w, d, h, k.h, style, glow)) return; } };
    behind(36, 32, 230, 0, 1.25, [[2, -66], [10, -70], [-8, -72], [16, -78], [-16, -80], [24, -88], [0, -96]]); behind(24, 24, 118, 4, 1.1, [[-36, -52], [-44, -60], [44, -56], [40, -76], [-50, -80]]);
  }
  // ---- the streets that leave the square
  for (const a of arms) {
    yield;
    const wide = a.id === 'tower', gai = a.id === 'center-gai', hill = a.id === 'hill', y = C.y + 0.12, P = gai ? bent(a, [[70, -14], [104, -12]], C.y + 0.1) : hill ? bent(a, [[96, 13]], C.y + 0.1, { rise: 0.035, from: 40 }) : bent(a, [], C.y + 0.1), pav = wide ? 4 : gai ? 0.1 : 3;
    const strip = (kind, u0, u1, up) => { const Q = []; for (let s = a.from; s <= a.len; s += 5) { P.at(s, o); const c = cos(o.h), n = sin(o.h); Q.push([[o.x + c * u0, o.y + up, o.z + n * u0], [o.x + c * u1, o.y + up, o.z + n * u1], s]); } floor.strip(kind, Q); };
    strip(gai ? GROUND.STONE : GROUND.ASPHALT, -a.half, a.half, 0.02); for (const s of [-1, 1]) strip(GROUND.SLAB, s < 0 ? -a.half - pav : a.half, s < 0 ? -a.half : a.half + pav, 0.07); void y;
    const set = gai ? S('shibuya', 'centergai') : hill ? S('shibuya', 'koen') : S('shibuya', 'miyamasu'), opt = { off: pav + 0.1, margin: 4, lift: 0.08, shops: gai ? SHOPS.gai : SHOPS.shibuya, look: gai ? LOOK.gai : LOOK.square, haze: gai ? 0.5 : 0.3, wide: gai ? 11 : 16, deep: 11, every: 40 };
    if (wide) for (const e of [-1, 1]) yield* walls.row(P, 46, a.len + 40, e, e < 0 ? set.right : set.left, { ...opt, off: pav + 1.5, low: 17, high: 12, cap: 34, wide: 11, cut: 11, every: 60, deep: 10 }); // beyond the tracks: a street of narrow houses, and the Tower in the gap at the end of it
    yield* walls.row(P, a.from, a.len - 2, -1, set.left, { ...opt, off: wide ? 36.5 : opt.off }); yield* walls.row(P, wide ? 78 : a.from, a.len - 2, 1, set.right, opt); // the station stands at the near end of the wide one
    if (wide) { const [x, z] = [a.x + sin(a.h) * 150 + cos(a.h) * -(a.half + 20.5), a.z - cos(a.h) * 150 + sin(a.h) * -(a.half + 20.5)]; floor.rect(GROUND.STONE, x, y + 0.05, z, a.h, 32.8, 200); for (let t = 6; t < 13; t += 0.9) floor.rect(GROUND.ZEBRA, a.x + sin(a.h) * 16 + cos(a.h) * ((t - 9.4) * 2.4), y + 0.01, a.z - cos(a.h) * 16 + sin(a.h) * ((t - 9.4) * 2.4), a.h, 0.5, 4); }
    else { // it ends in a plain tall wall
      P.at(a.len, o); const face = o.h + PI, w = a.half * 2 + 9, h = gai ? 31 : 38, bx = o.x - sin(face) * 5, bz = o.z + cos(face) * 5; if (clearOfRoads(bx, bz, w, 10, face, 3)) { claim(bx, bz, w - 8, 9, face); yield* walls.set({ w, d: 10, h, style: gai ? 'blank' : 'tile', tone: [0.42, 0.38, 0.32], stair: false, wash: 4, signs: { flat: 1, top: 1 }, shops: walls.fill(w, opt.shops, true) }, o.x, o.y, o.z, face, 0.4); }
      if (gai) for (let s = 14; s < a.len - 8; s += 13) { P.at(s, o); const u = (s % 26 ? 1 : -1) * (a.half - 0.7); items.push({ kind: s % 3 ? 'stand' : 'flag', x: o.x + cos(o.h) * u, z: o.z + sin(o.h) * u, y: o.y, h: s, style: s % 4 }); }
    }
  }
  yield;
  for (const k of K) { const [x, z] = front(k, 0, 6); claim(x, z, k.w + 4, 11, k.h); } // nothing stands in front of the four corners
  // round the outside of the square, between the big corners, then out under the railway
  { const out = Math.sign(at.scramble.deg || 1) > 0 ? -1 : 1, opt = { ...town, look: LOOK.square, off: 11, margin: 8, every: 1e9, deep: 10, depths: [] }; yield* walls.row(lap, at.scramble.s0 + 4, at.scramble.s1, out, S('shibuya', 'viaduct').left, opt); yield* walls.row(lap, at.scramble.s0 + 4, at.scramble.s1, -out, S('shibuya', 'station').right, opt); }
  yield* both(lap, at.rail.s0 + 2, at.trees1.s0, part(S('shibuya', 'meiji'), 120, 260), { ...town, every: 50 });

  // ================================================================ OMOTESANDO
  const omote = { off: 6.6, margin: 3.4, shops: SHOPS.omote, look: LOOK.omote, haze: 0.2, cap: 27, wide: 26, deep: 13, low: 11, every: 44, round: 'window', lane: 6, cut: 13.5 }, end = G.s - 88;
  yield* both(lap, at.trees1.s0, end, part(S('omotesando', 'omotesando'), 120, 729), omote);
  { const Z = SCENE.trees, every = 9; for (let s = Z.from, i = 0; s < end + 8; s += every, i++) for (const side of [-1, 1]) { const p = spot(lap, s, side, Z.off); items.push({ kind: 'tree', x: p.x, z: p.z, y: p.y, h: i * 1.7, H: 10 + r() * 2.6, lights: '#ffd49a', lod: 1 }); if (i % 4 === 1) { const e = spot(lap, s + every / 2, side, 1.6); items.push({ kind: 'planter', x: e.x, z: e.z, y: e.y, h: heading(e.face) }); } else if (i % 4 === 3) { const e = spot(lap, s + every / 2, side, 1.3); items.push({ kind: 'lampTown', x: e.x, z: e.z, y: e.y, h: heading(e.face), H: 5.5 }); } } }
  { const s = (at.trees.s0 + at.trees.s1) / 2; lap.at(s, o); put(footbridge(HI, Math.max(o.wl, o.wr) + 0.8), o.x, o.y + 0.1, o.z, o.h); }
  for (let s = at.trees1.s0 + 20; s < end - 90; s += 100) walk(s, s + 90, 16, s, 4.2);
  yield;
  // ---- Cat Street: two and three floors, plaster, timber and steel, stairs up the outside, small homes where the shops run out
  { const P = road(branches.find((b) => b.id === 'cat').path), c0 = S('omotesando', 'cat'), c1 = S('omotesando', 'homes'), opt = { off: 1.75, margin: 1.2, lift: 0.1, shops: SHOPS.cat, look: LOOK.cat, haze: 0.16, hk: 0.62, cap: 12.5, cut: 9.5, wide: 9.5, deep: 8, low: 5.8, high: 4, every: 38, lane: 5, round: 'bistro', fine: 1, dress: (q2) => { // what stands on the step: clothes, a bench, a table for two, green things in pots
    const n = Math.max(1, Math.round(q2.w / 2.3)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * q2.w + (r() - 0.5) * 0.6, f = 0.62, x = q2.x + sin(q2.face) * f - cos(q2.face) * u, z = q2.z - cos(q2.face) * f - sin(q2.face) * u; if (r() < 0.16 || !clearOfRoads(x, z, 0.5, 0.5, 0, 0.35)) continue; const kind = one(r, ['rack', 'planter', 'bench', 'rack', 'bench', 'stand', 'planter']); items.push({ kind, x, z, y: q2.y - 0.02, h: heading(q2.face), style: kind === 'bench' ? (r() < 0.6 ? 1 : 0) : (r() * 4) | 0, w: kind === 'planter' ? 0.9 : undefined, d: 0.36 }); } } }, m = P.L * 0.62; yield* both(P, 16, m, c0, opt); yield* both(P, m, P.L - 16, c1, { ...opt, shops: SHOPS.homes, hk: 0.8, cap: 10.5 });
    W.lane(P, 16, P.L - 16, { lan: 0, key: 'cat', wires: 26, set: ['planter', 'stand', 'bin', 'pole', 'crates'] }); }
  yield;

  // ================================================================ SHINJUKU
  const yasu = S('kabukicho', 'yasukuni'), ave = { off: 5.2, margin: 3, shops: SHOPS.avenue, look: LOOK.avenue, haze: 0.4, low: 27, cap: 47, wide: 15, deep: 13, every: 60 };
  { const s = G.s - 66; lap.at(s, o); const half = Math.max(o.wl, o.wr) + 1.2, p = lit(girders(HI, half), o.x, o.y, o.z, o.h, 14, { haze: 0.2 }); void p; for (const u of [-1, 1]) claim(o.x + cos(o.h) * u * (half + 17), o.z + sin(o.h) * u * (half + 17), 28, 12, o.h, 0);
    // the arches of the loop line beside the bridge are let: paving, a row of small bars that face the traffic, their crates, signs and a rail for bicycles
    if (ctx.railLine) { const R = ctx.railLine, offRoad = keepClear([]), row = ['izakaya', 'stall1', 'bar', 'stall3', 'soba', 'stall0', 'ramen', 'stall5', 'tavern', 'stall2', 'bar', 'stall6'], ys = o.y, a = lap.at(s - 14, {}), pts = Array.from({ length: 41 }, (_, i) => { const e = lap.at(s - 140 + i * 7, {}); return [e.x, e.z]; }), road2 = (x, z) => pts.reduce((m, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? q : m)), y = ys + 0.195; let i = 0, u = 0, best = 1e9; for (let v = 0; v < R.length; v += 3) { const p = R.off(v, 0, 0), d = Math.hypot(p[0] - a.x, p[2] - a.z); if (d < best) { best = d; u = v; } } const end2 = u + 78; u = Math.max(0, u - 78);
      while (u < end2) { const n = row[i % row.length], U = walls.unit(n), p = R.off(u, 0, 0), q2 = R.off(u + U.w, 0, 0), mx = (p[0] + q2[0]) / 2, mz = (p[2] + q2[2]) / 2, t = Math.atan2(q2[2] - p[2], q2[0] - p[0]), nx = -sin(t), nz = cos(t), by = road2(mx, mz), side = (by[0] - mx) * nx + (by[1] - mz) * nz > 0 ? 1 : -1, // open towards the nearest bit of road
        face = Math.atan2(nx * side, -nz * side), f = (l, k) => [mx + cos(t) * l + nx * side * k, mz + sin(t) * l + nz * side * k]; u += U.w + 0.25; i++;
        if (!offRoad(mx, mz, U.w, 9.4, face, 1.6)) { i--; u += 2; continue; } floor.rect(GROUND.SLAB, mx, y, mz, face, U.w + 0.3, 11.5); const [x, z] = f(0, 2.4); walls.front([[n, U.w]], x, y, z, face, -U.w / 2); shine(U.glow, x, y, z, face, U.w, { haze: 0.35 });
        const [ix, iz] = f(U.w * 0.42, 3.4), [bx, bz] = f(0, 5.3); if (i % 2) items.push({ kind: ['vending', 'crates', 'stand', 'bin'][(i >> 1) % 4], x: ix, z: iz, y, h: heading(face), style: i % 4 }); if (i % 3 === 0 && offRoad(bx, bz, 2, 1, face, 1.4)) items.push({ kind: 'planter', x: bx, z: bz, y, h: heading(face) }); } } }
  { let green = false; const look = (e, d, s, q2) => { const l = LOOK.avenue(e, d, s, q2); if (!green && s > G.s - 112 && e.w > 6) { green = true; return { ...l, style: 'lantern', signs: { flat: 0 }, h: 40, stair: false, street: lin('#26fb89'), wash: 6 }; } return l; }; yield* walls.row(lap, G.s - 58, G.s - 3, -1, part(yasu, 200, 454).left, ave); yield* walls.row(lap, G.s - 58, G.s - 3, 1, part(yasu, 160, 454).right, ave); yield* both(lap, end + 1, G.s - 73, part(yasu, 40, 200), { ...ave, look }); }
  { // the corner past the railway on the right: a paved lane goes in beside the arches, small houses along it, bicycles and machines at the kerb, and the end wall of the block is let to signs
    const s = G.s - 60; lap.at(s, o); const h = o.h + PI / 2, u = o.wr + 5.4, P = bent({ x: o.x + cos(o.h) * u, z: o.z + sin(o.h) * u, h, len: 84, half: 3.2 }, [], o.y + 0.2), Q = {}, strip = [], back = o.h + PI;
    for (let t = 0; t <= 84; t += 3) { P.at(t, Q); const c = cos(Q.h), n = sin(Q.h); strip.push([[Q.x - c * 4.4, Q.y, Q.z - n * 4.4], [Q.x + c * 8, Q.y, Q.z + n * 8], t]); } floor.strip(GROUND.STONE, strip); void back;
    // and the near side of the arches is a small paved yard, not bare ground: somebody's crates, a machine, a sign on wheels
    { const e = {}, q2 = {}, yard2 = []; for (let t = G.s - 86; t <= G.s - 50; t += 3) { lap.at(t, e); const c = cos(e.h), n = sin(e.h), u0 = e.wr + 4.3; let u1 = u0; while (u1 < u0 + 34 && clearOfRoads(e.x + c * (u1 + 2), e.z + n * (u1 + 2), 2, 3, e.h, 1)) u1 += 2; yard2.push([[e.x + c * u0, e.y + 0.19, e.z + n * u0], [e.x + c * u1, e.y + 0.19, e.z + n * u1], t]); } floor.strip(GROUND.STONE, yard2);
      for (const [t, u, kind, style] of [[-73, 8.4, 'vending', 1], [-74.2, 8.4, 'vending', 3], [-76.5, 8.8, 'crates', 0], [-71, 7.2, 'stand', 2], [-79, 9, 'bin', 0], [-81, 7.6, 'flag', 1], [-68, 14, 'vending', 0], [-70, 18, 'crates', 1], [-72, 24, 'stand', 0]]) { lap.at(G.s + t, q2); const x = q2.x + cos(q2.h) * (q2.wr + u), z = q2.z + sin(q2.h) * (q2.wr + u); if (clearOfRoads(x, z, 1, 1, 0, 2) && fits(x, z, 0.8, 0.8, 0)) items.push({ kind, x, z, y: q2.y + 0.19, h: heading(q2.h - PI / 2), style }); } }
    yield* walls.row(P, 1, 82, -1, part(yasu, 160, 454).left, { ...ave, off: 1.6, margin: 1.5, low: 14, cap: 26, wide: 9, deep: 9, every: 1e9, shops: SHOPS.kabuki, look: LOOK.kabuki });
    // the slit between the end wall and the viaduct closes on three houses, one behind another, hung with signs and turned to whoever looks down it
    if (ctx.railLine) { const R = ctx.railLine, from = lap.at(G.s - 38, {}); let u = 0, best = 1e9; for (let v = 0; v < R.length; v += 3) { const p = R.off(v, 0, 0), d = Math.hypot(p[0] - from.x, p[2] - from.z); if (d < best) { best = d; u = v; } }
      const e = R.off(u + 60, 0, 0), way = (e[0] - from.x) * sin(from.h) - (e[2] - from.z) * cos(from.h) > 0 ? 1 : -1, open = keepClear([]); for (const [D, w, h, side, style] of [[78, 13, 24, 0, 'tile'], [112, 17, 34, 0, 'blank'], [156, 22, 48, 0, 'tile']]) { let p = null; for (let v = u; v > 0 && v < R.length; v += way * 2) { p = R.off(v, 0, 0); if (Math.hypot(p[0] - from.x, p[2] - from.z) > D) break; } if (!p) continue; const q0 = R.off(u, 0, 0), l = Math.hypot(p[0] - q0[0], p[2] - q0[2]), dx = (p[0] - q0[0]) / l, dz = (p[2] - q0[2]) / l, k = (sin(from.h) * -dz + -cos(from.h) * dx) > 0 ? 1 : -1; // on the road's side of the rails
        for (let off = 7 + w / 2; off < 30; off += 3) { const x = p[0] + -dz * k * off, z = p[2] + dx * k * off, face = Math.atan2(from.x - x, z - from.z), bx = x - sin(face) * 5.5, bz = z + cos(face) * 5.5; if (!clearOfRoads(bx, bz, w, 11, face, 3) || !open(bx, bz, w, 11, face, 0.5) || !fits(bx, bz, w, 11, face)) continue; claim(bx, bz, w, 11, face); yield* walls.set({ w, d: 11, h, style, tone: [[0.2, 0.17, 0.16], [0.15, 0.16, 0.19], [0.19, 0.18, 0.17]][side], stair: false, wash: 5, signs: { flat: 3, top: 1, board: h > 30 ? 9 : 0 }, shops: walls.fill(w, SHOPS.kabuki, true) }, x, from.y + 0.17, z, face, 0.6); floor.rect(GROUND.STONE, x + sin(face) * 9, from.y + 0.15, z - cos(face) * 9, face, w + 8, 20); ctx.done.slit = (ctx.done.slit || 0) + 1; break; } } } }
  yield;
  for (let s = G.s - 56; s < G.s - 12; s += 4.4) for (const side of [-1, 1]) { const e = spot(lap, s, side, 1.2); items.push({ kind: 'planter', x: e.x, z: e.z, y: e.y, h: heading(e.face) }); } // the hedge at the kerb
  { // the end of the view through the gate: the cinema and its hotel, and the pale tower behind both
    lap.at(at.gate.s1, o); const h0 = o.h, face = h0 + PI, p = settle(o.x + sin(h0) * 62, o.z - cos(h0) * 62, face, 34, 20, 3.4); if (p) { const [x, z] = p, y = o.y + 0.17, k = new Kit(HI), H = 38; lotWall(k, { w: 34, d: 20, h: H, g: 5, style: 'blank', tone: [0.2, 0.2, 0.22], seed: 91, stair: false, signs: { board: 16 }, wash: 6 }); addSign(k, findSign('大衆酒場'), -9.6, 9, 11, { z: 0.2, d: 0.4 }); for (let i = 0; i < 3; i++) addBlade(k, findSign(null, { shape: 'v' }), 15.6, 7 + i * 10, 8.6, { z: 0.2, gap: 0.4 }); lit(k.done(), x, y, z, face, 30, { reach: 2, haze: 0.9 }); walls.front([['arcade', 11], ['drug', 9], ['karaoke', 7.5], ['ticket', 6.5]], x, y, z, face, -17); const f = (u2, b) => [x + sin(face) * b - cos(face) * u2, z - cos(face) * b - sin(face) * u2], s = f(1, 0.4); screen({ w: 19, h: 10.6, y: 15, shows: ['dancer', 'type', 'bloom', 'count'], seed: 23 }, s[0], y, s[1], face, 0.9); const t = f(0, -34), v = f(-26, -92); ctx.tower(t[0], t[1], 32, 20, 128, face, 4, 1.2); tower(v[0], v[1], 30, 30, 225, face, 0, 1.3); }
  }
  yield;
  const n0 = G.s + 2, n1 = SCENE.neon.to - 4, kab = { off: 3.35, margin: 2.4, shops: SHOPS.kabuki, look: LOOK.kabuki, haze: 0.42, wide: 12, deep: 11, every: 36, low: 11, hk: 0.95, cap: 40, high: 16, round: 'izakaya' }, lanes = cat(S('kabukicho', 'ichiban'), S('kabukicho', 'sakura'), S('kabukicho', 'cinema'), S('kabukicho', 'hanamichi'), S('kabukicho', 'central')); W.kabuki = kab;
  yield* both(lap, n0, n1, lanes, kab); yield;
  // ---- the lantern alley: a counter every two and a half metres, eaves over the asphalt
  { const P = road(branches.find((b) => b.id === 'yokocho').path), deck = ['stall0', 'stall1', 'stall2', 'stall3', 'stall5', 'stall4', 'stall6']; const id = 4000; for (const side of [-1, 1]) { let s = 10, i = side > 0 ? 3 : 0, run = 0; while (s < P.L - 10) { const U = walls.unit(deck[(i * 3 + ((i / 7) | 0)) % deck.length]), w = U.w * (0.94 + r() * 0.12), a = spot(P, s, side, 1.2), b = spot(P, s + w, side, 1.2), face = Math.atan2(b.x - a.x, -(b.z - a.z)) - side * PI / 2, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, bx = x - sin(face) * 1.5, bz = z + cos(face) * 1.5; if (run > 34 || !clearOfRoads(bx, bz, w, 3, face, 1.12) || !fits(bx, bz, w - 0.3, 3, face, id)) { s += 1.3; run = 0; continue; } claim(bx, bz, w, 3, face, id); yard.put(U, x, a.y - 0.08, z, face, w / U.w); W.shine(U.glow, x, a.y - 0.08, z, face, w, { haze: 0.3 }); s += w; run += w; i++; } }
    for (const side of [-1, 1]) yield* walls.row(P, 14, P.L - 14, side, S('kabukicho', side < 0 ? 'golden' : 'cinema').left, { ...kab, off: 4.4, margin: 3, lift: 0.1, cap: 24, wide: 9, deep: 7, every: 1e9, haze: 0 }); // the taller backs behind the stalls
    W.lane(P, 12, P.L - 12, { lan: 8, key: 'yokocho', tight: 1, set: ['crates', 'stand', 'bin', 'flag', 'crates'] }); for (let i = 0; i < 5; i++) for (const s of [13 + i * 1.08, P.L - 18 + i * 1.08]) { const p = spot(P, s, 1, 0.95); if (clearOfRoads(p.x, p.z, 0.8, 0.8, 0, 0.3)) items.push({ kind: 'vending', x: p.x, z: p.z, y: p.y - 0.1, h: heading(p.face), style: i % 4 }); } }
  void put; void parts; void straight; void clutter; void slabs; void lean; void phone; void q;
}
