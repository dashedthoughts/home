// THE BAY and the edge of the city: the lit far shore, towers beyond towers, red lamps blinking on all of them, the big wheel,
// the red and white cranes of the port, boats with lanterns. And in the Outrun sky, palms along the Bayshore line.
import * as THREE from 'three';
import { main, map, sample, SCENE, LOOKOUT } from '../../track/circuit.js';
import { box, mat, block, facadeBatch, structBatch } from '../batch.js';
import { facadeMaterial, structMaterial, U } from '../lib.js';
import { plan as fresh } from './plan.js';
import { makeWheel } from './kit/wheel.js';
import { Beams, Solids, Lamps } from './kit/marks-lib.js';

const RED = [2.2, 0.09, 0.05], WARM = [1.2, 0.72, 0.34];
export function* buildBay(ctx) {
  const { add, hang, air, glints, placed, q, phone, lite, plan = fresh() } = ctx, L = new Lamps(); let r = seeded(77);
  // ---- the shore on the far side of the bay, and a ring of towers beyond the city on the land side
  const F = facadeBatch(), Q = structBatch(), put = (key, u, v, w, d, hgt, turn, style) => { const [x, z] = plan.at(u, v), h = plan.h(turn); const b = F.at(key * 1000 + 5, 5), s = r(); b.shore = key < 3; block(b, x, z, w, d, 0, hgt, h, s, style, 0.6); if (hgt > 90 && r() < 0.5) block(b, x, z, w * 0.66, d * 0.66, hgt, hgt * 0.16, h, s, style, 0, 0); if (hgt > 62) for (const u of hgt > 130 ? [-0.4, 0.4] : [0]) L.add(x + Math.cos(h) * w * u, hgt * (hgt > 90 ? 1.02 : 1) + 5, z + Math.sin(h) * w * u, 10, RED, 0.05 + r() * 0.95); };
  const SHORE = [[-3000, -1650], [-1900, -2050], [-700, -2280], [500, -2340], [1700, -2150], [2700, -1650], [3300, -1000], [3500, -560]];
  yield;
  for (let i = 1; i < SHORE.length; i++) { const [ax, az] = SHORE[i - 1], [bx, bz] = SHORE[i], m0 = plan.at((ax + bx) / 2, (az + bz) / 2), len = Math.hypot(bx - ax, bz - az), h = Math.atan2(bx - ax, -(bz - az)), nx = -(bz - az) / len, nz = (bx - ax) / len, side = nz < 0 ? 1 : -1;
    box(Q.at(5, 5), mat(m0[0], 1.2, m0[1], 10, 5, len + 20, plan.h(h)), [0.03, 0.032, 0.04]);
    for (let s = 0; s < len; s += 26) { const t = s / len, p = plan.at(ax + (bx - ax) * t, az + (bz - az) * t); L.add(p[0], 7, p[1], 7, i % 3 === 0 ? [0.8, 0.95, 1.2] : WARM); }
    for (let s = 20; s < len; ) { const w = 22 + r() * 46, back = 24 + r() * 210, t = (s + w / 2) / len, x = ax + (bx - ax) * t + nx * side * back, z = az + (bz - az) * t + nz * side * back, crowd = Math.exp(-(((x - 250) / 420) ** 2)) + Math.exp(-(((x - 2300) / 460) ** 2)) * 0.7; put(i > 4 ? 2 : i > 2 ? 1 : 0, x, z, w, 20 + r() * 26, 20 + r() * 46 + crowd * r() * 170, h + Math.PI / 2 + (r() - 0.5) * 0.2, [0, 4, 1, 2, 0][(r() * 5) | 0]); s += w * (0.5 + r() * 0.5); } }
  put(1, 330, -2420, 58, 52, 296, 0.2, 0);   // one very tall one, for the eye to hold
  yield;
  for (let k = 0; k < 150; k++) { const a = (-0.1 + 1.24 * (k / 150)) * Math.PI, d = 1750 + r() * 900, x = 560 + Math.cos(a) * d * 1.04, z = 120 + Math.sin(a) * d, crowd = 0.5 + 0.5 * Math.sin(a * 5 + 1); if (z < -420 || Math.hypot(x - 2560, z - 560) < 150) continue; put(a < 0.35 ? 3 : a < 1.5 ? 4 : a < 2.5 ? 5 : 6, x, z, 26 + r() * 40, 24 + r() * 30, 30 + r() * 60 + crowd * r() * 210, a + (r() - 0.5) * 0.5, [0, 4, 1, 0, 2][(r() * 5) | 0]); }
  yield;
  { const far = facadeMaterial({ haze: 0.36 }), under = facadeMaterial({ haze: 0.36, flip: true }), cells = [...F.cells.values()]; F.meshes(far).forEach((m, i) => { add(m, { mirror: false }); if (!phone && cells[i]?.shore) { const u = new THREE.Mesh(m.geometry, under); u.matrixAutoUpdate = false; u.frustumCulled = false; add(u, { mirror: false }); } }); for (const m of Q.meshes(structMaterial({ side: 2, haze: 0.4 }))) add(m, { mirror: false }); }
  yield;
  hang({ group: new THREE.Group().add(L.mesh({ haze: 0.3 })), stats: {} }, { mirror: false });
  glints.push([...plan.at(330, -2420), 296, 40, '#ffd9a8', 0.45], [...plan.at(2300, -1900), 170, 90, '#a9d4ff', 0.35]);

  yield;
  // ---- the big wheel, on the water between the bridge and the Tower
  { const [x, z] = plan.at(1168, -222), [vx, vz] = plan.at(790, -745), ry = Math.atan2(vx - x, vz - z), p = makeWheel({ radius: 46, hub: 57, quality: q === 'high' ? 'high' : q, light: 1.15 }); placed.push([x, z, 62]);
    hang(p, { x, z, y: 0.1, ry, update: (dt, clock) => p.update(clock) }); air.add(x, 50, z, 90, '#ff5a8a', 0.5); glints.push([x, z, 104, 34, '#ff5f8e', 0.9]); }

  yield* cranes(ctx); yield* boats(ctx); if (!lite || !phone) yield* palms(ctx);
  r = null;
}

// ---------------------------------------------------------------- the port: cranes like tall red animals at the water's edge
function* cranes({ S, hang, inWater, plan = fresh() }) {
  const B = new Beams(), L = new Lamps(), r = seeded(9), ORANGE = [0.5, 0.085, 0.03], WHITE = [0.5, 0.48, 0.45], fl = { flood: 0.8 };
  yield;
  for (let k = 0; k < 6; k++) { const x = -690 - k * 105, z = -838 + k * 1.6, up = k % 3 === 1, P = (u, y, v) => [x + u, y, z - v], H = 46; // v: out over the water
    for (const u of [-13, 13]) { for (const v of [-14, 14]) { B.add(P(u, 0, v), P(u, 24, v), 2.1, ORANGE, fl); B.add(P(u, 24, v), P(u, H, v * 0.75), 1.9, k % 2 ? WHITE : ORANGE, fl); } B.add(P(u, 24, -14), P(u, 24, 14), 1.9, WHITE, fl); B.add(P(u, 6, -14), P(u, 24, 14), 0.8, ORANGE, fl); B.add(P(u, H, -10), P(u, H, 10), 1.6, ORANGE, fl); B.add(P(u * 0.3, 70, 6), P(u, H, 10), 1.5, ORANGE, fl); B.add(P(u * 0.3, 70, 6), P(u, H, -10), 1.1, WHITE, fl); }
    for (const v of [-14, 14]) { B.add(P(-13, 24, v), P(13, 24, v), 1.8, ORANGE, fl); B.add(P(-13, H, v * 0.75), P(13, H, v * 0.75), 1.6, WHITE, fl); }
    const tip = up ? P(0, 108, 34) : P(0, H + 1, 74); for (const u of [-3, 3]) { B.add(P(u, H + 1, -30), P(u, H + 1, 14), 1.5, ORANGE, fl); const a = P(u, H + 1, 14), n = 6; for (let i = 0; i < n; i++) { const m = (t) => a.map((c, j) => c + (tip[j] + (j ? 0 : u) - c) * t); B.add(m(i / n), m((i + 1) / n), 1.5, i % 2 ? WHITE : ORANGE, fl); } B.add(P(u * 0.6, 70, 6), up ? P(u, 80, 24) : P(u, H + 1, 58), 0.4, WHITE, fl); B.add(P(u * 0.6, 70, 6), P(u, H + 1, -28), 0.4, WHITE, fl); }
    L.add(tip[0], tip[1] + 2, tip[2], 8, RED, r()); L.add(...P(0, 72, 6), 8, RED, r()); for (const v of [-18, 0, 20, 44]) if (!up || v < 10) L.add(...P(0, H - 1, v), 9, [1.3, 1.05, 0.7]); L.add(...P(0, 20, 0), 60, [0.09, 0.07, 0.045]); }
  yield;
  hang({ group: stood(plan.stand(-950, -834), B.mesh({ haze: 0.4, flood: [1.5, 1.25, 0.95], floodDir: [0.2, -0.5, 0.7] }), L.mesh({ haze: 0.4 })), stats: {} }, { mirror: false });
  // boxes stacked behind them
  const sea = [Math.sin(plan.h(0)) * 8, -Math.cos(plan.h(0)) * 8];
  const C = [[0.13, 0.03, 0.02], [0.03, 0.07, 0.12], [0.03, 0.09, 0.06], [0.14, 0.09, 0.02], [0.12, 0.12, 0.12], [0.09, 0.035, 0.05]];
  yield;
  for (let i = 0; i < 150; i++) { const [x, z] = plan.at(Math.round((-520 - r() * 560) / 13) * 13, Math.round((-800 + r() * 150) / 3.2) * 3.2), n = 1 + ((r() * 4) | 0); if (inWater(x, z) || inWater(...[0, 1].map((k) => [x, z][k] + sea[k]))) continue; const h = r() < 0.9 ? Math.PI / 2 : 0; for (let k = 0; k < n; k++) box(S.at(x, z), mat(x, 1.5 + k * 2.65, z, 2.45, 2.6, 12.2, plan.h(h)), C[(r() * 6) | 0]); }
}

// ---------------------------------------------------------------- boats: low wooden ones hung with lanterns, and a white ferry
function* boats({ hang, glints, phone, plan = fresh() }) {
  const Y = new Solids(), hull = [0.05, 0.025, 0.015], roof = [0.09, 0.03, 0.02], gold = [1, 0.7, 0.32];
  Y.wall([[-2.1, 9], [2.1, 9], [2.1, -8], [0, -12], [-2.1, -8]], 0, [[-2.5, 9.6], [2.5, 9.6], [2.5, -8.6], [0, -13.4], [-2.5, -8.6]], 1.3, hull, 0.3); Y.cap([[-2.5, 9.6], [2.5, 9.6], [2.5, -8.6], [0, -13.4], [-2.5, -8.6]], 1.3, hull, 0.4);
  Y.box(0, 1.5, 0.5, 4, 0.5, 16, hull, 0.5); Y.box(0, 3.35, 0.5, 4.8, 0.34, 17.6, roof, 1); for (const s of [-1, 1]) { const p = [[s * 2, 1.75, -7.5], [s * 2, 1.75, 8.5], [s * 2, 3.2, 8.5], [s * 2, 3.2, -7.5]]; const u = { uv: [[0, 0], [16, 0], [16, 1], [0, 1]], mode: 1, seed: 2 }; if (s > 0) Y.quad(p[1], p[0], p[3], p[2], gold, -1.5, u); else Y.quad(p[0], p[1], p[2], p[3], gold, -1.5, u); for (let i = 0; i < 12; i++) Y.box(s * 2.45, 2.95, -7.4 + i * 1.43, 0.34, 0.5, 0.34, [1, 0.12, 0.05], -1.7); }
  const V = new Solids(), W = [0.62, 0.64, 0.68]; V.wall([[-6, 26], [6, 26], [6, -20], [0, -32], [-6, -20]], 0, [[-7, 27], [7, 27], [7, -21], [0, -35], [-7, -21]], 5, [0.05, 0.09, 0.2], 0.5); V.cap([[-7, 27], [7, 27], [7, -21], [0, -35], [-7, -21]], 5, W, 0.7);
  yield;
  for (const [y, w, l0, l1] of [[5, 11, 24, -18], [8.2, 9.5, 21, -15], [11.4, 7, 10, -13]]) { const c = rectZ(w, l0, l1); V.wall(c, y, c, y + 0.7, W, 0.9); V.wall(c, y + 0.7, c, y + 2.4, [1, 0.9, 0.72], -1.35, { mode: 1, seed: y }); V.wall(c, y + 2.4, c, y + 3.2, W, 0.9); V.cap(c, y + 3.2, W, 0.6); }
  V.box(0, 16.4, 8, 3.4, 4.4, 4, [0.5, 0.08, 0.05], 0.8);
  const o = { haze: 0.7, flood: [0.8, 0.78, 0.74], floodDir: [0, 0.6, 0.4] }, n = phone ? 3 : 11, y = Y.instanced(n, o), v = V.mesh(o), M = new THREE.Matrix4(), RUN = [[1240, -430, 0.25, 2.1], [1150, -500, 2.9, 1.6], [1010, -420, 1.2, 1.4], [700, -500, 1.6, 1.8], [980, -600, 4.4, 1.2], [420, -640, 1.4, 1.7], [1420, -640, 5.6, 1.5], [230, -690, 1.3, 1.6], [40, -640, 4.6, 1.3], [-130, -600, 1.8, 1.9], [130, -560, 2.4, 1.2]].slice(0, n);
  const g = stood(plan.stand(1000, -600), y, v); hang({ group: g, stats: {} }, { mirror: false, update: (dt, t) => {
    RUN.forEach(([x, z, h, sp], i) => { const s = (((t * sp + i * 37) % 260) + 260) % 260, k = s < 130 ? s - 65 : 195 - s, a = s < 130 ? h : h + Math.PI; M.makeRotationY(Math.PI - a + Math.PI).setPosition(x + Math.sin(h) * k, SCENE.water.y - 0.3 + Math.sin(t * 0.8 + i) * 0.08, z - Math.cos(h) * k); y.setMatrixAt(i, M); }); y.instanceMatrix.needsUpdate = true;
    const u = ((t * 4) % 2400) - 1200; v.position.set(620 + u, SCENE.water.y - 0.6, -1240); v.rotation.y = -Math.PI / 2; } });
  glints.push([...plan.at(1240, -430), 4, 9, '#ff9a4a', 0.5], [...plan.at(700, -500), 4, 9, '#ff9a4a', 0.5]);
}
/** things modelled in drawn coordinates, in a group that stands them on the live map */
const stood = (M, ...kids) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(M); return new THREE.Group().add(g.add(...kids)); };
const rectZ = (w, z0, z1) => [[-w / 2, z0], [w / 2, z0], [w / 2, z1], [-w / 2, z1]];

// ---------------------------------------------------------------- palms: they only exist while the sun is going down
function* palms({ hang, q }) {
  const { at } = map, spots = [], o = {}, r = seeded(5), line = (s0, s1, off, step) => { for (let s = s0; s < s1; s += step) for (const side of [-1, 1]) { sample(main, s + (side > 0 ? step / 2 : 0), o); const x = side * ((side < 0 ? o.wl : o.wr) + off); spots.push([o.x + Math.cos(o.h) * x, o.y, o.z + Math.sin(o.h) * x, 0.92 + r() * 0.3, r() * 6.28]); } };
  line(at.wangan.s0 + 20, at.kasai.s1, 2.7, 23);
  yield;
  { const P = SCENE.island.poly; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; spots.push([a[0] + (b[0] - a[0]) * t, 0.3, a[1] + (b[1] - a[1]) * t, 0.8 + r() * 0.35, r() * 6.28]); } } }
  const T = new Solids(), bark = [0.16, 0.1, 0.075], leaf = [0.05, 0.11, 0.045], N = q === 'low' ? 5 : 7, bend = (t) => [Math.sin(t * 1.3) * 0.9, t * 8.4], ringAt = (t) => { const [x, y] = bend(t), R = 0.24 - 0.1 * t; return [ring6(R, x), y]; };
  T.box(0, -0.35, 0, 1.5, 1.1, 1.5, [0.12, 0.12, 0.13], 0.3);
  yield;
  for (let i = 0; i < 6; i++) { const [a, y0] = ringAt(i / 6), [b, y1] = ringAt((i + 1) / 6); T.wall(a, y0, b, y1, bark, 0.4); }
  const [tx, ty] = bend(1); for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283 + (k % 2) * 0.2, lift = k % 3 === 0 ? 0.9 : k % 3 === 1 ? 0.45 : 0.05, len = 3 + (k % 4) * 0.28, P = (t, w) => { const d = t * len, y = ty + lift * d - (0.16 + 0.06 * (k % 3)) * d * d, sw = w * Math.sin(Math.min(1, t * 1.15 + 0.12) * 3.05) * 0.62; return [tx + Math.cos(a) * d - Math.sin(a) * sw, y - Math.abs(w) * 0.26 * Math.sin(t * 3), Math.sin(a) * d + Math.cos(a) * sw]; };
    for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N; for (const s of [-1, 1]) for (let c = 0; c < 2; c++) { const t0 = t + (c * (u - t)) / 2, t1 = t0 + (u - t) * 0.36; T.quad(P(t0, 0), P(t1, 0), P(t1 + 0.06, s), P(t0 + 0.05, s), leaf, 0.35); } } } // each leaf is a comb of slips, so light comes through
  const ahead = [Math.sin(LOOKOUT.h), -Math.cos(LOOKOUT.h)], M = new THREE.Matrix4(), Rm = new THREE.Matrix4(), cells = new Map(); // in lengths of road, so only what is near is drawn; none in front of the garage's view
  yield;
  for (const p of spots) { const u = p[0] - LOOKOUT.x, v = p[2] - LOOKOUT.z, d = Math.hypot(u, v); if (d < 130 && (u * ahead[0] + v * ahead[1]) / d > 0.45) continue; const k = `${Math.floor(p[0] / 320)},${Math.floor(p[2] / 320)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
  yield;
  for (const L of cells.values()) { const m = T.instanced(L.length, { haze: 0.6, side: THREE.DoubleSide, flood: [0.9, 0.5, 0.35], floodDir: [0, -0.8, 0.3] }), c = [0, 0]; L.forEach(([x, y, z, s, a], i) => { M.makeScale(s, s, s).premultiply(Rm.makeRotationY(a)).setPosition(x, y, z); m.setMatrixAt(i, M); c[0] += x / L.length; c[1] += z / L.length; }); m.computeBoundingSphere(); m.frustumCulled = true;
    hang({ group: new THREE.Group().add(m), stats: {} }, { at: c, r: 200, far: 760, mfar: 90, when: () => U.uSunC.value.r > 0.01 }); }
}
const ring6 = (R, x) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 2 - (k / 6) * Math.PI * 2; return [x + Math.cos(a) * R, Math.sin(a) * R]; });
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
