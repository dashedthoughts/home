// THE SIGNS THAT CALL YOU. One stands dead ahead wherever the lap sends you somewhere: the four suits as tall as houses, one arrow in
// the dark, a row of cards, a board of rules, red light going up behind the fast one. Near each of them nothing else is lit: no
// advertising, no floodlight masts. The parts come from tokyo/kit/cards.js; this file only decides where they go.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { main, map, wrap, LAP_LENGTH } from '../../track/circuit.js';
import { beam, box, mat } from '../batch.js';
import { makeSuit, makeArrow, makeCard, makeRules, makeBeam, takeover, setCalm, callCard } from '../tokyo/kit/cards.js';
import { paintCards } from '../tokyo/kit/cardart.js';
import { frame } from './trackside.js';

const STEEL = [0.15, 0.155, 0.17], DARK = [0.028, 0.029, 0.036];
const near = (x, z) => { let b = 1e18, k = 0; for (let i = 0; i < main.n; i++) { const d = (main.X[i] - x) ** 2 + (main.Z[i] - z) ** 2; if (d < b) { b = d; k = i; } } return k * main.ds; };

/** where each one is read from. s = that place on the lap: the sign stands straight ahead of it, past the wall */
export const callsOf = (at) => [
  { id: 't1', s: at.t1.s0 - 60, suit: 'spade', size: 36 },
  { id: 'ess', s: at.s1.s0 - 10, suit: 'heart', size: 28 },
  { id: 'ess2', s: at.s3.s0, suit: 'diamond', size: 21 },
  { id: 'climb', s: at.s4.s0 - 10, suit: 'club', size: 24 },
  { id: 'deg2', s: at.degs.s0 + 20, arrow: 26, dark: true },
  { id: 'hairpin', s: at.brake.s0, suit: 'diamond', size: 24 },
  { id: 'spoon', s: at.tospoon.s0 + 30, cards: 9 },
  { id: 'r130', s: at.r130.s0 - 40, suit: 'heart', size: 38, beams: true },
  { id: 'chicane', s: at.tochicane.s1 - 50, rules: 28 },
];

/** the ground they claim, before anything else is built round them. Adds x, y, z, h, near and base to each */
export function planCalls({ land, stands, taken }) {
  const out = [];
  for (const c of callsOf(map.at)) {
    const f = frame(c.s), half = (c.size || c.arrow || c.rules || c.cards * 6) / 2; let d = 40, p;
    for (; d < 420; d += 2) { p = f.at(0, 0, d); if (land.out(p[0], p[2]) > (c.arrow ? 3.5 : half * 0.6 + 5)) break; }
    const n = near(p[0], p[2]), g = frame(n), side = (p[0] - g.x) * Math.cos(g.h) + (p[2] - g.z) * Math.sin(g.h) < 0 ? -1 : 1, st = stands.find((q) => q.side === side && n > q.s0 - 6 && n < q.s1 + 6);
    let base; if (st) { p = st.at(n).p(st.roofed ? 8 : st.D + 3, 0); base = st.at(n).y + st.top - (st.roofed ? 0.3 : 0); } else base = Math.max(land.at(p[0], p[2]), g.y) + (c.arrow ? 3.2 : 3.4);
    const q = { ...c, x: p[0], z: p[2], y: base, h: f.h, near: n, side, st, roof: !!(st && st.roofed), ground: land.at(p[0], p[2]) }; out.push(q);
    taken.push([q.x, q.z, half + 4]); for (let k = 40; k < d; k += 14) { const t = f.at(0, 0, k); taken.push([t[0], t[2], 9]); } // no tree in the line of sight
  }
  /** is this stretch of wall kept dark for one of them? */
  const quiet = (s, pad = 0) => out.some((c) => wrap(s - c.s + 30 + pad) < wrap(c.near - c.s) + 80 + pad * 2);
  return { list: out, quiet, dark: (s) => { let k = 1; for (const c of out) if (c.dark) { const u = wrap(s - c.s + LAP_LENGTH / 2) - LAP_LENGTH / 2, L = wrap(c.near - c.s) + 60; k = Math.min(k, 0.4 + 0.6 * Math.max(0, Math.min(1, u < 0 ? -u / 60 : (u - L) / 50))); } return k; } };
}

export function* buildCalls({ stat, calls, stands, addStatic, ticks, lite, phone }) {
  const quality = lite || phone ? 'low' : 'mid', o = { quality, spill: false }; yield* paintCards({ quality });
  /** set the parts down at x, y, z, read from heading h, and draw them as two meshes */
  const put = function* (list) { const by = {}; for (const [part, x, y, z, h] of list) { part.group.position.set(x, y, z); part.group.rotation.y = -h; part.group.updateMatrixWorld(true); yield; for (const m of part.group.children) { m.geometry.applyMatrix4(m.matrixWorld); (by[m.userData.kit] ||= []).push(m); } }
    for (const ms of Object.values(by)) { const m = ms[0]; if (ms.length > 1) m.geometry = mergeGeometries(ms.map((q) => q.geometry)); m.geometry.computeBoundingSphere(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.removeFromParent(); m.matrixAutoUpdate = false; m.updateMatrix(); addStatic(m); yield; } };
  for (const c of calls.list) {
    const { x, y, z, h } = c, C = Math.cos(h), N = Math.sin(h), on = (u, v, w = 0) => [x + C * u - N * w, y + v, z + N * u + C * w], b = stat.at(x, z), parts = []; // u to the reader's right, w towards him
    if (c.suit) parts.push([makeSuit({ ...o, suit: c.suit, size: c.size, mount: 'roof', dead: c.id === 'climb' ? 'right' : 'none' }), x, y, z, h]); yield;
    if (c.suit) { // these are read from one side only, and the road comes round behind them: a plain steel back, ribbed, so none of the light comes through
      const R = c.size / 2, W = R * 2.24, H = R * 2.32, cy = 1.6 + R * 1.12; box(b, mat(...on(0, cy, -0.62), W, H, 0.6, h), [0.05, 0.052, 0.06]);
      for (let k = 0; k < 6; k++) box(b, mat(...on(0, cy + (k / 5 - 0.5) * H * 0.94, -1), W, 0.3, 0.24, h), STEEL); for (let k = 0; k < 5; k++) box(b, mat(...on((k / 4 - 0.5) * W * 0.96, cy, -1.2), 0.3, H, 0.24, h), STEEL);
    }
    if (c.arrow) parts.push([makeArrow({ ...o, len: c.arrow, dir: 1, y: 1.2, label: false }), x, y, z, h]); yield;
    if (c.cards) [['spade', 1], ['heart', 4], ['club', 5], ['diamond', 7], null].forEach((k, i) => { const u = (i - 2) * (c.cards + 1.6), q = c.st ? c.st.at(c.near - c.side * u) : null, a = q ? q.p(8, c.st.top - 0.3) : on(u, 0); parts.push([makeCard({ ...o, w: c.cards, ...(k ? { suit: k[0], rank: k[1] } : { back: true }) }), ...a, h]); if (q) for (const v of [-3, 3]) beam(b, a[0] + C * v, a[1] + 0.3, a[2] + N * v, a[0] + C * v, a[1] - 0.8, a[2] + N * v, 0.4, STEEL); }); // each on its own feet, along the curve of the roof
    if (c.rules) { parts.push([makeRules({ ...o, w: c.rules, mount: 'stand', y: 1.6, seed: 2 }), x, y, z, h]); for (const u of [-0.36, 0, 0.36]) { const u1 = u * c.rules; beam(b, ...on(u1, 0, -4), ...on(u1, 7, -0.5), 0.2, STEEL); } }
    if (c.beams) for (const u of [-24, 24]) { const p = on(u, 0, -6); parts.push([makeBeam({ ...o, h: 300, r: 1.5 }), ...p, h]); beam(b, p[0], c.ground - 2, p[2], ...p, 1.6, STEEL); }
    if (c.roof && !c.cards) for (const u of [-0.44, -0.15, 0.15, 0.44]) { const v = u * (c.size || c.rules); beam(b, ...on(v, 0.2), ...on(v, -0.7), 0.4, STEEL); }
    if (!c.roof) { const w = (c.size || c.arrow || 12) * 0.42; for (const u of [-w, -w * 0.33, w * 0.33, w]) { const p = on(u, 0, -0.1); beam(b, p[0], c.ground - 2, p[2], ...p, 0.34, STEEL); if (y - c.ground > 4) { const q = on(u, -(y - c.ground) * 0.5, -0.1); beam(b, ...on(u, 0, -c.size * 0.31 - 0.6 || -3), q[0], c.ground - 2, q[2], 0.2, STEEL); } } box(b, mat(...on(0, -0.15, c.size ? -c.size * 0.15 : 0), w * 2.3, 0.3, c.size ? c.size * 0.4 : 1.4, h), DARK); }
    yield; yield* put(parts);
  }
  { // the main stand: all four of them in a row along the roof, turned to the cars coming down to the line
    const q = stands.find((s) => s.name === 'main'), parts = []; if (q) ['spade', 'heart', 'club', 'diamond'].forEach((suit, i) => { const f = q.at(q.s0 + (q.s1 - q.s0) * (0.34 + i * 0.13)), p = f.p(9, q.top - 0.3), b = stat.at(p[0], p[2]), h = f.h - 0.7; for (const v of [-5, -1.7, 1.7, 5]) beam(b, p[0] + Math.cos(h) * v, p[1] + 0.2, p[2] + Math.sin(h) * v, p[0] + Math.cos(h) * v, p[1] - 0.8, p[2] + Math.sin(h) * v, 0.3, STEEL); parts.push([makeSuit({ ...o, suit, size: 13, mount: 'roof', dead: 'none' }), ...p, h]); }); yield; yield* put(parts); }
  let was = 0, calm = null;
  ticks.push((dt, clock, S, still) => {
    if (still !== calm) { calm = still; setCalm(still ? true : null); }
    const t = S && !(S.count > 0) ? S.raceT : 0; if (was < 1.7 && t >= 1.7 && t < 3) callCard('spade', 1); was = t; // a moment after the green light everything in the place turns over the same card
    takeover(clock);
  });
}
