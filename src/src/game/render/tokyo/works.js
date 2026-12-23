// THE NIGHT PLANT: a refinery on its own island beside the Bayshore line, lamps on every landing. Without it that kilometre is parapet and
// sky. Also here: the airliner coming in low over the bay, and the big lit boards that face the expressway from the roofs.
import * as THREE from 'three';
import { main, map, sample, SCENE } from '../../track/circuit.js';
import { box, mat, beam } from '../batch.js';
import { Beams, Solids, Lamps } from './kit/marks-lib.js';
import { roofBoard } from './signs.js';

const STEEL = [0.2, 0.2, 0.21], TANK = [0.42, 0.42, 0.4], CONC = [0.12, 0.12, 0.125], RUST = [0.3, 0.13, 0.07], RED = [2.2, 0.09, 0.05];
const WARM = [2.3, 1.36, 0.56], COLD = [1.6, 1.95, 2.05], GREEN = [0.6, 2, 1.1];
const round = (R, x, z, n = 10) => Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 - (k / n) * Math.PI * 2; return [x + Math.cos(a) * R, z + Math.sin(a) * R]; });
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function* buildWorks(ctx) {
  const { q, lite, phone } = ctx; if (!(lite && phone)) yield* plant(ctx); if (!lite) yield* airliner(ctx); yield* boards(ctx); void q;
}

// ---------------------------------------------------------------- the plant, x along the road (the way you drive), z towards it
function* plant({ hang, mirrored, air, glints, q, phone }) {
  const { at } = map, W = at.wangan, o = sample(main, W.s0 + (W.s1 - W.s0) * 0.62, {}), off = o.wr + 118, x = o.x + Math.cos(o.h) * off, z = o.z + Math.sin(o.h) * off, y = SCENE.water.y;
  const make = (low) => {
    const S = new Solids(), B = new Beams(), L = new Lamps(), V = new Lamps(), r = seeded(31), n = low ? 7 : 12, D = 62; // D: from the middle to the quay by the road
    const lamp = (X, Y, Z, c = WARM, s = 3.4) => L.add(X, Y, Z, s, c), tube = (X, Z, R, y0, y1, c, a, m = n) => { S.wall(round(R, X, Z, m), y0, round(R, X, Z, m), y1, c, a); };
    // the island: a concrete quay with a lamp every 20 m
    S.box(0, 1.2, 0, 430, 3.6, D * 2, CONC, 0.35, { skip: 'b' }); for (let u = -210; u <= 210; u += low ? 42 : 21) { lamp(u, 9, D - 3, u % 63 ? WARM : COLD, 5); if (!low) B.add([u, 3, D - 3], [u, 9, D - 3], 0.22, STEEL, { flood: 0.4 }); }
    // columns: tall thin vessels with a landing every six metres, and lamps on every landing
    const column = (X, Z, R, H, c) => { tube(X, Z, R, 3, H, c, [0.95, 0.95, 0.35, 0.35]); S.cap(round(R, X, Z, n), H, c, 0.4); if (!low) tube(X, Z, R * 0.4, H, H + 5, c, 0.4, 6); for (let k = 9, i = 0; k < H; k += low ? 12 : 6, i++) { const a = i * 2.1; S.wall(round(R + 1.3, X, Z, n), k, round(R + 1.3, X, Z, n), k + 0.35, STEEL, 0.9); if (!low) { S.cap(round(R + 1.3, X, Z, n), k, STEEL, 0.7, false); S.wall(round(R + 1.3, X, Z, n), k + 1.1, round(R + 1.3, X, Z, n), k + 1.2, STEEL, 0.9); } for (const e of [0, 2.1, 4.2]) lamp(X + Math.cos(a + e) * (R + 1.4), k + 2, Z + Math.sin(a + e) * (R + 1.4), i % 4 === 3 ? COLD : WARM, 2.9); } L.add(X, H + 6, Z, 7, RED, r()); };
    column(-96, 18, 2.6, 62, TANK); column(-84, 22, 1.9, 48, TANK); column(-75, 14, 2.2, 55, TANK); column(-60, 24, 1.5, 38, RUST); column(74, 26, 2.8, 50, TANK); column(86, 18, 1.7, 41, TANK);
    // open steel, five floors of it, pipes and vessels inside
    const frame = (X, Z, w, d, floors, h = 6.4) => { for (let f = 0; f <= floors; f++) { const Y = 3 + f * h; for (const s of [-1, 1]) { B.add([X - w / 2, Y, Z + (s * d) / 2], [X + w / 2, Y, Z + (s * d) / 2], 0.5, STEEL, { flood: 0.9 }); B.add([X + (s * w) / 2, Y, Z - d / 2], [X + (s * w) / 2, Y, Z + d / 2], 0.5, STEEL, { flood: 0.7 }); } if (f && !low) S.box(X, Y, Z, w - 1, 0.14, d - 1, STEEL, 0.45); if (f < floors) for (let u = -w / 2; u <= w / 2 + 0.1; u += w / 4) { for (const s of [-1, 1]) B.add([X + u, Y, Z + (s * d) / 2], [X + u, Y + h, Z + (s * d) / 2], 0.45, STEEL, { flood: 0.8 }); if (r() < 0.85) lamp(X + u, Y + h - 1, Z + d / 2, r() < 0.3 ? COLD : r() < 0.12 ? GREEN : WARM, 3.1); if (!low && u < w / 2 && (f + Math.round(u)) % 2 === 0) B.add([X + u, Y, Z + d / 2], [X + u + w / 4, Y + h, Z + d / 2], 0.24, STEEL, { flood: 0.8 }); if (!low && r() < 0.6 && u < w / 2 - 1) { const R = 0.9 + r() * 1.3; tube(X + u + w / 8, Z + (r() - 0.5) * d * 0.5, R, Y, Y + h * (0.5 + r() * 0.4), r() < 0.4 ? RUST : TANK, 0.8, 7); } } } };
    frame(-26, 20, 44, 18, 5); frame(-44, -16, 26, 16, 7); frame(40, 14, 34, 16, 4); frame(118, 22, 30, 16, 3); frame(-138, 12, 34, 18, 4);
    // pipe bridge along the front: a dozen lines of pipe on trestles, a lamp at each
    for (let u = -190; u < 150; u += 17) { for (const v of [42, 48]) B.add([u, 3, v], [u, 12.4, v], 0.42, STEEL, { flood: 0.9 }); B.add([u, 9, 41], [u, 9, 49], 0.36, STEEL, { flood: 0.9 }); B.add([u, 12.4, 41], [u, 12.4, 49], 0.36, STEEL, { flood: 0.9 }); lamp(u, 8.2, 49.4, WARM, 2.8); }
    for (let k = 0; k < (low ? 3 : 7); k++) { const v = low ? 42.5 + k * 2.6 : 41.8 + k * 1.05, Y = k % 2 ? 9.5 : 12.9; B.add([-190, Y, v], [150, Y, v], 0.5 + (k % 3) * 0.18, [TANK, RUST, STEEL][k % 3], { flood: 0.95 }); }
    // tanks: three balls on legs, a row of drums with a stair winding up each
    for (const [X, Z] of [[150, -8], [178, 10], [172, -30]]) { const R = 9.5, Y = 15, m = low ? 4 : 7, at2 = (j) => { const a = -Math.PI / 2 + (j / m) * Math.PI; return [Math.max(0.05, Math.cos(a) * R), Y + Math.sin(a) * R]; }; for (let j = 0; j < m; j++) { const [r0, y0] = at2(j), [r1, y1] = at2(j + 1); S.wall(round(r0, X, Z, n), y0, round(r1, X, Z, n), y1, TANK, 1.1 - (j / m) * 0.8); } for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; B.add([X + Math.cos(a) * R * 0.96, 3, Z + Math.sin(a) * R * 0.96], [X + Math.cos(a) * R * 0.96, Y, Z + Math.sin(a) * R * 0.96], 0.7, TANK, { flood: 0.9 }); } for (let k = 0; k < 5; k++) lamp(X + Math.cos(0.5 + k * 0.5) * (R + 0.4), 6 + k * 4.2, Z + Math.sin(0.5 + k * 0.5) * (R + 0.4), COLD, 2.6); lamp(X, Y + R + 1, Z, COLD, 4); }
    for (const [X, R, H] of [[-196, 12, 15], [-172, 9, 19], [-184, 13, 13]]) { const Z = X === -184 ? -26 : 14; tube(X, Z, R, 3, H, TANK, [0.9, 0.9, 0.35, 0.35], low ? 10 : 18); S.cap(round(R, X, Z, low ? 10 : 18), H, TANK, 0.3); for (let k = 0; k < 7; k++) { const a = 0.3 + k * 0.36; lamp(X + Math.cos(a) * (R + 0.6), 4 + (k * (H - 3)) / 6, Z + Math.sin(a) * (R + 0.6), WARM, 2.3); } }
    // chimneys, red and white, and the thin one that burns
    for (const [X, Z, H, R] of [[-8, -34, 104, 3.4], [24, -40, 88, 2.8]]) { const m = low ? 5 : 9; for (let j = 0; j < m; j++) { const k = (i) => R * (1.25 - (0.4 * i) / m); S.wall(round(k(j), X, Z, n), 3 + (j * H) / m, round(k(j + 1), X, Z, n), 3 + ((j + 1) * H) / m, j % 2 === (m & 1 ? 0 : 1) ? [0.5, 0.06, 0.03] : [0.6, 0.59, 0.56], [0.75, 0.75, 0.6, 0.6]); } for (const v of [0.45, 0.72, 1]) for (const s of [-1, 1]) L.add(X + s * R, 3 + H * v, Z + 1, v === 1 ? 9 : 6, RED, X < 0 ? 0.3 : 0.8); }
    { const X = 122, Z = -26, H = 74; for (let j = 0; j < 3; j++) { const a = (j / 3) * 6.283, p = (k) => [X + Math.cos(a) * 5.5 * (1 - k * 0.85), 3 + H * k, Z + Math.sin(a) * 5.5 * (1 - k * 0.85)]; B.add(p(0), p(1), 0.42, [0.5, 0.1, 0.05], { flood: 0.6 }); if (!low) for (let i = 0; i < 9; i++) { const b = ((j + 1) / 3) * 6.283, k = i / 9, g = (i + 1) / 9; B.add(p(k), [X + Math.cos(b) * 5.5 * (1 - g * 0.85), 3 + H * g, Z + Math.sin(b) * 5.5 * (1 - g * 0.85)], 0.2, STEEL, { flood: 0.6 }); } } tube(X, Z, 0.5, 3, H + 7, STEEL, 0.7, 6); }
    // steam, lit from below: wide faint lamps, one above the other, leaning with the wind
    for (const [X, Y, Z] of [[-8, 108, -34], [24, 92, -40], [-75, 58, 14], [40, 32, 14]]) for (let k = 0; k < 16; k++) { const t = k / 15; V.add(X + t * t * 46 + Math.sin(k * 2.3) * (1 + t * 5), Y + 2 + t * 46, Z, 8 + t * 34, [0.2, 0.135, 0.105].map((v) => v * (1 - t) ** 1.4)); }
    for (const X of [-110, -30, 50, 130]) L.add(X, 16, 10, 85, [0.11, 0.06, 0.022]); // the glow over the whole yard
    const m = { haze: 0.5, flood: [0.74, 0.48, 0.25], floodDir: [0.1, -0.55, 0.8] }; return new THREE.Group().add(S.mesh({ ...m, grime: 0.4 }), B.mesh(m), L.mesh({ haze: 0.45 }), V.mesh({ haze: 0.45, mist: true }));
  };
  const ry = -o.h - Math.PI / 2, g = make(q === 'low'), P = { x, y: 0, z, ry };
  // the flame on the thin stack: three soft lights that never settle
  const F = new Lamps(); F.add(0, 0, 0, 12, [2.6, 1.0, 0.24]); F.add(1.5, 3.6, 0, 10, [2.2, 0.62, 0.1]); F.add(3.6, 7, 0, 7, [1.4, 0.3, 0.04]); F.add(0, 0, 0, 60, [0.16, 0.06, 0.015]); const fire = F.mesh({ haze: 0.4 }), hold = new THREE.Group().add(fire); hold.position.set(122, 85, -26); g.add(hold);
  yield;
  hang({ group: g, stats: {} }, { ...P, r: 230, far: 1500, mfar: 200, update: (dt, t) => { hold.scale.set(1 + 0.1 * Math.sin(t * 13), 1 + 0.16 * Math.sin(t * 9.1) + 0.1 * Math.sin(t * 23), 1); hold.rotation.z = -0.1 + 0.08 * Math.sin(t * 5.3); } });
  yield;
  if (!phone && q === 'high') { const u = mirrored({ group: make(true) }, { ...P, y: y * 2 }); hang.watch(u.group, x, z, 230, 700); }
  air.add(x, 24, z, 170, '#ffa347', 0.5); glints.push([x, z, 60, 150, '#ffb060', 0.5]);
}

// ---------------------------------------------------------------- in to land over the bay: lights first, then the shape, then it is over you and gone
function* airliner({ hang }) {
  const S = new Solids(), L = new Lamps(), W = [0.6, 0.62, 0.66], T = [0.05, 0.12, 0.3], n = 10, R = 2.9, ring = (R1, y) => round(R1, 0, 0, n).map(([a, b]) => [a, b + y]);
  // modelled nose up, then laid down: rings along the body
  const body = [[-31, 0.4, 1.6], [-22, 2.2, 0.8], [-14, R, 0], [16, R, 0], [22, 2.4, -0.2], [26, 1.1, -0.7], [27, 0.1, -0.9]]; for (let i = 1; i < body.length; i++) { const [a, r0, y0] = body[i - 1], [b, r1, y1] = body[i]; S.wall(ring(r0, y0), a, ring(r1, y1), b, W, 0.55); }
  const flat = new THREE.Group(), hull = S.mesh({ haze: 0.5, flood: [0.5, 0.5, 0.55], floodDir: [0, 1, 0] }); hull.rotation.x = -Math.PI / 2; flat.add(hull); // y along the body becomes -z, the way it flies
  const V = new Solids(), slab = (P, y, t, c, a) => { const Q = P.map(([x, z]) => [x, z]); V.wall(Q, y - t / 2, Q, y + t / 2, c, a); V.cap(Q, y + t / 2, c, a); V.cap(Q, y - t / 2, c, a * 1.4, false); };
  yield;
  for (const s of [-1, 1]) { const w = [[s * 2, -6], [s * 28, 9], [s * 28, 12], [s * 2, 5]], t = [[s * 0.8, 24], [s * 10, 30], [s * 10, 32], [s * 0.8, 30]]; slab(s > 0 ? w.reverse() : w, -1.4, 0.5, W, 0.4); slab(s > 0 ? t.reverse() : t, 2, 0.3, W, 0.4); V.box(s * 9.5, -3, -3, 2.6, 2.6, 5.4, W, 0.5); V.box(s * 2.93, 0.75, -0.5, 0.05, 0.42, 34, [1, 0.88, 0.66], -1.1); V.box(s * 3.2, -4.2, 3, 0.8, 1.8, 2, [0.03, 0.03, 0.03], 0.2); }
  V.quad([0, 2.4, 20], [0, 11, 29], [0, 11, 32.5], [0, 2.4, 31], T, 0.9); V.quad([0, 2.4, 31], [0, 11, 32.5], [0, 11, 29], [0, 2.4, 20], T, 0.9); flat.add(V.mesh({ haze: 0.5, flood: [0.7, 0.7, 0.75], floodDir: [0, 1, 0] }));
  yield;
  for (const s of [-1, 1]) { L.add(s * 3.4, -1.6, -7, 16, [2.4, 2.3, 2.1]); L.add(s * 3.4, -1.6, -7, 60, [0.12, 0.12, 0.115]); } L.add(0, -2, -24, 9, [1.8, 1.8, 1.7]); L.add(-28.4, -1.2, 10, 6, [2.4, 0.1, 0.05]); L.add(28.4, -1.2, 10, 6, [0.1, 2.2, 0.5]); L.add(0, 3.4, 0, 8, RED, 0.2); L.add(0, 1, 32, 7, [2, 2, 2], 0.7); flat.add(L.mesh({ haze: 0.25 }));
  // the way in: down across the bay, over the road two thirds of the way along the straight, every fifty seconds
  const { at } = map, o = sample(main, at.wangan.s0 + (at.wangan.s1 - at.wangan.s0) * 0.72, {}), h = o.h - 0.42, SPAN = 3400, EVERY = 52, SPEED = 74; const g = new THREE.Group().add(flat);
  yield;
  hang({ group: g, stats: {} }, { mirror: false, r: 0, far: 1e6, update: (dt, t) => { const d = ((t * SPEED + 1500) % (EVERY * SPEED)) - 1900; flat.visible = d < SPAN - 1900; g.position.set(o.x + Math.sin(h) * d, 88 - d * 0.052, o.z - Math.cos(h) * d); g.rotation.set(0, -h, 0); flat.rotation.x = 0.045; } });
}

// ---------------------------------------------------------------- boards on the roofs that look down on the C1, and two on legs in the water by the Bayshore
function* boards(ctx) {
  const { S, hang, air, tower, clearOfRoads, free, placed, q, lite } = ctx, { at } = map, o = {}, D = Math.PI;
  // [lap distance of the board, side, width, which, metres above the deck]. Each faces the driver coming, turned a little to the road
  const C1 = [[at.offices.s0 + 178, 1, 18, 'b1', 9], [at.offices2.s0 + 60, -1, 20, 'b0', 11], [at.offices2.s1 - 24, 1, 17, 'b2', 8], [at.ring1.s1 - 50, -1, 19, 'b3', 9], [at.ring2.s1 + 20, 1, 18, 'b4', 10], [at.ring4.s0 + 30, -1, 17, 'b1', 9], [at.drop.s0 + 40, -1, 18, 'b2', 10],
    [at.climb.s0 + 90, -1, 16, 'b4', 7], [at.offices.s0 + 96, -1, 15, 'b3', 6], [at.offices2.s0 + 150, 1, 16, 'b0', 7], [at.ring1.s0 + 120, 1, 16, 'b2', 6], [at.ring2.s0 + 70, -1, 16, 'b0', 7], [at.ring3.s1 - 40, 1, 15, 'b4', 6]];
  let k = 0; for (const [s, side, w, key, up] of lite ? C1.slice(0, 3) : C1) for (const out of [13, 17, 22, 28]) {
    sample(main, s, o); const e = side * ((side < 0 ? o.wl : o.wr) + out), x = o.x + Math.cos(o.h) * e, z = o.z + Math.sin(o.h) * e, roof = Math.max(12, o.y + up - 4);
    if (!clearOfRoads(x, z, 13, 15, o.h, 2.5) || !free(x, z, 9)) continue;
    tower(x, z, 13, 15, roof, o.h, [1, 4, 2][k % 3], 0.6, { plain: true }); placed.push([x, z, 10]);
    const face = o.h + D + side * 0.34; hang(roofBoard({ key, w, quality: q }), { x, y: roof, z, ry: D - face, r: 12, far: 620, mfar: 150 }); air.add(x + Math.sin(face) * 10, roof + 5, z - Math.cos(face) * 10, 36, { b0: '#2a9aff', b1: '#ff9a20', b2: '#ff5a3c', b3: '#ffe8cc', b4: '#28d890' }[key], key === 'b3' ? 0.2 : 0.45); k++; break;
  }
  yield;
  if (!lite) for (const [s, key] of [[at.wangan.s0 + 330, 'b3'], [at.kasai.s0 - 70, 'b0']]) { sample(main, s, o); const e = -(o.wl + 26), x = o.x + Math.cos(o.h) * e, z = o.z + Math.sin(o.h) * e, y = o.y + 3, b = S.at(x, z), c = Math.cos(o.h), n = Math.sin(o.h), W = 24;
    for (const u of [-8, 8]) for (const v of [-1.4, -4]) beam(b, x + c * u + n * v, -3, z + n * u - c * v, x + c * u + n * v, y, z + n * u - c * v, 0.7, [0.09, 0.09, 0.1]); for (const u of [-8, 8]) box(b, mat(x + c * u - n * 0, 0.2, z + n * u, 3.4, 3.6, 6, o.h), [0.1, 0.1, 0.105]);
    const face = o.h + D - 0.3; hang(roofBoard({ key, w: W, quality: q, gain: key === 'b3' ? 0.62 : 1.2 }), { x, y, z, ry: D - face, r: 14, far: 900, mfar: 150 }); air.add(x, y + 6, z, 44, key === 'b0' ? '#2a9aff' : '#ffe8cc', key === 'b0' ? 0.5 : 0.16); }
}
