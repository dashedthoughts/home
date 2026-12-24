// What stands along the film's road (road.js): stands in for render/tokyo/index.js in the filming build. Everything is the game's own drawing,
// from render/tokyo/kit: the Tower, the big wheel, the suspension bridge, houses, trees, palms. Only the places are the film's.
import * as THREE from 'three';
import { SCENE, ISLANDS, map, sample, main } from '../../src/game/track/circuit.js';
import { box, mat, block, beam, facadeBatch, structBatch, rgb } from '../../src/game/render/batch.js';
import { structMaterial, facadeMaterial, Air } from '../../src/game/render/lib.js';
import { makeTower } from '../../src/game/render/tokyo/kit/tower.js';
import { makeWheel, makeBroadcastTower } from '../../src/game/render/tokyo/kit/wheel.js';
import { makeBridge } from '../../src/game/render/tokyo/kit/bridge.js';
import { Solids, Lamps } from '../../src/game/render/tokyo/kit/marks-lib.js';

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function* buildTokyo({ S, F, G, add, addBatch }) {
  const dusk = window.FILM.mood === 'outrun', r = seeded(41), ticks = [], glints = [], air = new Air([-1200, -1700, 2400, 2100], 10), L = structBatch(), W = SCENE.water.y;
  const { q, p, cape } = SCENE.film, Q = new Lamps(), o = {};
  const put = (part, x, y, z, ry = 0, mirror = true) => { const g = part.group || part; g.position.set(x, y, z); g.rotation.y = ry; add(g, { mirror }); return part; };
  const upside = (part, x, y, z, ry = 0) => { const g = part.group; g.position.set(x, y, z); g.rotation.y = ry; g.scale.y = -1; g.traverse((m) => { if (m.isMesh && m.material.transparent) m.renderOrder = -1; }); add(g, { mirror: false }); };
  void G;

  // ---- the bridge, hung on the road that is already there
  { const B = SCENE.bridge, half = main.WL[Math.round(B.mid / main.ds)], m = B.towers, x = (m[0].x + m[1].x) / 2, z = (m[0].z + m[1].z) / 2, h = m[0].h;
    const deck = (u) => sample(main, B.mid + u, o).y - W + 0.02, opt = { span: B.span, side: 60, width: half * 2 + 4.2, towerH: 91, truss: 6.8, roadway: false, posts: false, deck, light: dusk ? 0.16 : 0.62, lamp: dusk ? '#ffd9b0' : '#f2fff4', haze: dusk ? 0.3 : 0.42, hang: [true, true] };
    put(makeBridge({ ...opt, quality: 'high', lod: false }), x, W, z, Math.PI / 2 - h); upside(makeBridge({ ...opt, quality: 'low', lod: false }), x, W, z, Math.PI / 2 - h);
    for (const t of m) { if (!dusk) { glints.push([t.x, t.z, 92, 9, '#dfeaff', 0.6]); air.add(t.x, t.y + 14, t.z, 60, '#a9c4ff', 0.3); } } }

  // ---- the Tower, left of the road on its own piece of shore, and the wheel on the right
  { const { x, z } = SCENE.tower; put(makeTower({ quality: 'high', light: dusk ? 0.5 : 1 }), x, 0.1, z, Math.PI / 2);
    air.add(x, 26, z, 120, '#ff8a2c', dusk ? 0.25 : 0.6); glints.push([x, z, 310, 26, '#ff7a24', dusk ? 0.5 : 1.3]); }
  { const { x, z } = SCENE.wheel, w = put(makeWheel({ radius: 46, hub: 57, quality: 'high', light: dusk ? 0.75 : 1.1 }), x, 0.1, z, -0.5); ticks.push((t) => w.update(t)); glints.push([x, z, 104, 34, '#ff5f8e', 0.8]); }
  yield;

  // ---- the shores: the land each of them stands on, houses well back from the road, trees at the water
  const T = [], land = (poly) => ISLANDS.push(poly);
  land([[q.x - 60, q.z + 500], [q.x - 74, q.z - 90], [q.x - 92, q.z - 250], [q.x - 104, q.z - 420], [q.x - 200, q.z - 470], [q.x - 420, q.z - 440], [q.x - 1100, q.z - 300], [q.x - 1100, q.z + 500]]);
  land([[q.x + 70, q.z + 500], [q.x + 86, q.z - 120], [q.x + 128, q.z - 330], [q.x + 126, q.z - 640], [q.x + 260, q.z - 660], [q.x + 520, q.z - 480], [q.x + 1100, q.z - 380], [q.x + 1100, q.z + 500]]);
  const house = (x, z, w, d, hgt, style) => { block(F.at(x, z), x, z, w, d, 0, hgt, (r() - 0.5) * 0.3, r(), style, 0.5); if (hgt > 58) Q.add(x, hgt + 4, z, 8, [2.2, 0.09, 0.05], 0.05 + r() * 0.95); };
  for (const [side, x0, x1, z0, z1, n] of [[-1, 330, 900, 420, -330, 62], [1, 300, 860, 420, -430, 58]]) for (let i = 0; i < n; i++) { const u = r(), x = q.x + side * (x0 + (x1 - x0) * u), z = q.z + z0 + (z1 - z0) * r(); if (side < 0 && Math.hypot(x - SCENE.tower.x, z - SCENE.tower.z) < 150) continue; house(x, z, 18 + r() * 26, 16 + r() * 22, 18 + r() * 34 + u * r() * 90, [0, 4, 1, 2, 0][(r() * 5) | 0]); }
  yield;
  for (const [side, edge] of [[-1, (f) => 92 + Math.max(0, f - 60) * 0.06], [1, (f) => 104 + Math.max(0, f - 60) * 0.11]]) for (let f = -60; f < (side < 0 ? 400 : 620); f += 9 + r() * 5) { const x = q.x + side * (edge(f) + r() * 16), z = q.z - f; if (side > 0 && Math.hypot(x - SCENE.wheel.x, z - SCENE.wheel.z) < 66) continue; T.push([x, 0.1, z, 0.7 + r() * 0.5]); if (r() < 0.3) Q.add(x + 4, 4, z, 6, [1.1, 0.72, 0.38]); }
  for (let f = -40; f < 420; f += 24) for (const [side, edge] of [[-1, 74 + f * 0.075], [1, 88 + f * 0.1]]) Q.add(q.x + side * edge, 4.2, q.z - f, 7, [1.2, 0.76, 0.4]); // lamps along both quays

  // ---- the island where the road goes to ground: a low dark hill over the tunnel, its portal, palms along the ridge
  { const b = S.at(p.x, p.z), grass = [0.016, 0.02, 0.016], conc = [0.075, 0.07, 0.072], at = (x, y, f) => [p.x + x, y, p.z - f], top = p.y + 8.8;
    const ring = (k, y) => cape.map(([x, z]) => { const cx = p.x + 110, cz = p.z - 160; return [cx + (x - cx) * k, y, cz + (z - cz) * k]; });
    void ring; void top;
    const hill = (x, f) => { const inX = Math.min(1, Math.max(0, (Math.abs(x) - 9) / 60)), back = Math.min(1, Math.max(0, (f - 2) / 26)); return Math.max(0.3, (p.y + 8 + 6 * back + 3 * Math.sin(x * 0.05 + f * 0.03)) * (1 - inX * inX * (3 - 2 * inX) * 0.62)); };
    for (let x = -84; x < 250; x += 9) for (let f = 1.5; f < 240; f += 9) { const inside = x > -9 && x + 9 < 9 && f < 1; if (inside) continue; const P = (u, g) => { const e = Math.min(1, Math.max(0, Math.min(u + 84, 250 - u, g + 30, 240 - g) / 40)); return at(u, hill(u, g) * e * (3 - 2 * e) * e + 0.2, g); }, a = P(x, f), c = P(x + 9, f), d = P(x + 9, f + 9), g = P(x, f + 9); const e1 = new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)), e2 = new THREE.Vector3().subVectors(new THREE.Vector3(...g), new THREE.Vector3(...a)); void e1; void e2; tri(b, a, c, d, g, grass); }
    for (const k of [-1, 1]) { const w = 8.6; box(b, mat(...at(k * (w + 19), p.y - 1, 0.4), 38, 16, 1.6), conc); }
    box(b, mat(...at(0, p.y + 8, 0.4), 94, 3.6, 1.6), conc); beam(b, ...at(-47, p.y + 9.9, -0.6), ...at(47, p.y + 9.9, -0.6), 0.16, dusk ? rgb('#ff4fa8', 1.1) : rgb('#ffcf9a', 0.8), 0.7);
    for (let x = -80; x < 240; x += 13 + r() * 6) { const f = 22 + r() * 90; T.push([p.x + x, hill(x, f) - 0.2, p.z - f, 0.8 + r() * 0.5, true]); } }
  yield;
  // the edge of the island and of both shores: a stone quay
  for (const poly of ISLANDS) for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 900) box(S.at(a[0], a[1]), mat((a[0] + c[0]) / 2, -0.4, (a[1] + c[1]) / 2, 1.4, 1.8, len + 1, Math.atan2(c[0] - a[0], -(c[1] - a[1]))), [0.035, 0.034, 0.038]); }

  yield* plant(T, dusk, add);
  // ---- far things: the pale broadcast tower beyond the wheel, and a rank of real houses on the other side of the water
  put(makeBroadcastTower({ quality: 'low', haze: 0.3 }), q.x + 820, 0, q.z - 2300, 0, true);
  { const B = facadeBatch(); for (const side of [-1, 1]) for (let i = 0; i < 64; i++) { const a = side * (0.42 + 0.95 * (i / 64) + 0.02 * r()), d = 1700 + r() * 700, hgt = (24 + r() * 46 + (r() < 0.3 ? r() * 130 : 0)); block(B.at(5, 5), q.x + Math.sin(a) * d, q.z - 520 - Math.cos(a) * d, 26 + r() * 44, 24 + r() * 30, 0, hgt, -a + (r() - 0.5) * 0.4, r(), [0, 4, 1, 2, 0][(r() * 5) | 0], 0.4); if (hgt > 80) Q.add(q.x + Math.sin(a) * d, hgt + 5, q.z - 520 - Math.cos(a) * d, 10, [2.2, 0.09, 0.05], 0.05 + r() * 0.95); } for (const m of B.meshes(facadeMaterial({ haze: 0.36 }))) add(m, { mirror: false }); }
  { const m = Q.mesh({ haze: 0.4 }); add(new THREE.Group().add(m), { mirror: false }); }
  yield* L.steps(structMaterial({ side: 2, haze: 0.34 }), add); void addBatch; void map; void rgb;
  return {
    lights: [[0, -50, 0, 1]], glints, yard: true, air: air.bake(), before: [], forget() {},
    tick(dt, clock) { for (const f of ticks) f(clock); }, mirror() {},
    sunAt: () => 0, // due north: the way the road runs
  };
}
/** a piece of hillside, lit from the sky only */
function tri(b, a, c, d, g, col) { const n = (p, q, s) => new THREE.Vector3().subVectors(new THREE.Vector3(...q), new THREE.Vector3(...p)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...s), new THREE.Vector3(...p))).normalize(), N = n(a, c, g), k = 0.5 + 0.4 * Math.abs(N.y), i = b.n; for (const p of [a, c, d, g]) { b.a.position.push(...p); b.a.normal.push(N.x, Math.abs(N.y), N.z); b.a.aC.push(col[0] * k, col[1] * k, col[2] * k, 0); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4; }

/** round trees on the quays, and in the Outrun mood palms in their place */
function* plant(spots, dusk, add) {
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), rnd = seeded(5), T = new Solids(), bark = [0.16, 0.1, 0.075], leaf = [0.05, 0.11, 0.045];
  const ring6 = (rad, x) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 2 - (k / 6) * Math.PI * 2; return [x + Math.cos(a) * rad, Math.sin(a) * rad]; });
  if (dusk) { // the palm of render/tokyo/bay.js
    const bend = (t) => [Math.sin(t * 1.3) * 0.9, t * 8.4], ringAt = (t) => { const [x, y] = bend(t), Rr = 0.24 - 0.1 * t; return [ring6(Rr, x), y]; };
    for (let i = 0; i < 6; i++) { const [a, y0] = ringAt(i / 6), [b, y1] = ringAt((i + 1) / 6); T.wall(a, y0, b, y1, bark, 0.4); }
    const [tx, ty] = bend(1); for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283 + (k % 2) * 0.2, lift = k % 3 === 0 ? 0.9 : k % 3 === 1 ? 0.45 : 0.05, len = 3 + (k % 4) * 0.28, P = (t, w) => { const d = t * len, y = ty + lift * d - (0.16 + 0.06 * (k % 3)) * d * d, sw = w * Math.sin(Math.min(1, t * 1.15 + 0.12) * 3.05) * 0.62; return [tx + Math.cos(a) * d - Math.sin(a) * sw, y - Math.abs(w) * 0.26 * Math.sin(t * 3), Math.sin(a) * d + Math.cos(a) * sw]; };
      for (let i = 0; i < 7; i++) { const t = i / 7, u = (i + 1) / 7; for (const s of [-1, 1]) for (let c = 0; c < 2; c++) { const t0 = t + (c * (u - t)) / 2, t1 = t0 + (u - t) * 0.36; T.quad(P(t0, 0), P(t1, 0), P(t1 + 0.06, s), P(t0 + 0.05, s), leaf, 0.35); } } }
  } else { T.box(0, 1, 0, 0.3, 2.4, 0.3, bark, 0.3); for (const [y, w] of [[2.3, 1.5], [3.3, 2.3], [4.5, 2.1], [5.6, 1.2]]) T.wall(ring6(w, 0), y - 0.6, ring6(w * 0.8, 0), y + 0.6, leaf, 0.5), T.cap(ring6(w * 0.8, 0), y + 0.6, leaf, 0.3); }
  yield;
  const m = T.instanced(spots.length, { haze: 0.6, side: THREE.DoubleSide, flood: dusk ? [0.12, 0.06, 0.06] : [0.5, 0.42, 0.3], floodDir: [0, -0.8, 0.3] });
  spots.forEach(([x, y, z, s, hill], i) => { const k = s * (dusk ? 1.15 : hill ? 1.1 : 1); M.makeScale(k, k * (dusk ? 0.9 + rnd() * 0.45 : 1), k).premultiply(R.makeRotationY(rnd() * 6.283)).setPosition(x, y, z); m.setMatrixAt(i, M); });
  m.frustumCulled = false; add(new THREE.Group().add(m));
}
