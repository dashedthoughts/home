// THE LANDMARKS: what you steer by, and how you know which town this is.
//   here         the Tower, the pale broadcast tower far off, the harbour bridge and its reflection, the loop line and its train
//   highroad.js  the expressway: girders, piers, sound walls, green signs, distance posts, the tunnel
//   daikoku.js   the parking area: spiral ramps, lamps, parked cars and the people round them
//   works.js     the night plant and the airliner by the Bayshore line, lit boards over the C1
//   bay.js       the water's edge all round: far shore, big wheel, cranes, boats, and the palms of the Outrun sky
// Where things go comes from SCENE (track/tokyo.js); what they are made of from kit/.
import { main, map, paths, SCENE, sample, inWater } from '../../track/circuit.js';
import * as THREE from 'three';
import { box, mat } from '../batch.js';
import { Lamps, Solids, line as makeLine } from './kit/marks-lib.js';
import { towerSteps } from './kit/tower.js';
import { bridgeSteps } from './kit/bridge.js';
import { viaductSteps, makeTrain } from './kit/train.js';
import { broadcastSteps } from './kit/wheel.js';
import { buildHighroad } from './highroad.js';
import { buildDaikoku } from './daikoku.js';
import { buildBay } from './bay.js';
import { buildWorks } from './works.js';

export function* buildMarks(ctx) {
  const { hang, mirrored, air, placed, lights, q, lite, phone, glints, plan } = ctx;
  yield* tower(ctx);
  yield;
  // ---- the far one, white and blue, a kilometre and a half behind the red one
  { const FAR = plan.at(2560, 560), p = yield* broadcastSteps({ quality: q === 'high' ? 'mid' : 'low', haze: 0.3 }); hang(p, { x: FAR[0], z: FAR[1], y: 0 }); }

  yield;
  // ---- the harbour bridge, hung on the road that is already there
  if (!lite) { const B = SCENE.bridge, [A, C] = B.towers, x = (A.x + C.x) / 2, z = (A.z + C.z) / 2, mid = (A.s + C.s) / 2, h = A.h, W = SCENE.water.y, o = {};
    const deck = (u) => sample(main, mid + u, o).y - W + 0.02, span = C.s - A.s, opt = { span, side: Math.min(A.s - B.anchors[0].s, B.anchors[1].s - C.s) - 6, width: A.half * 2 + 4.2, towerH: 91, truss: 6.8, roadway: false, posts: false, deck, light: 1.12, hang: [-1, 1].map((e) => under(mid + e * (span / 2 + Math.min(A.s - B.anchors[0].s, B.anchors[1].s - C.s) + 7))) };
    hang(yield* bridgeSteps({ ...opt, quality: q }), { x, y: W, z, ry: Math.PI / 2 - h }); yield;
    if (!phone) mirrored(yield* bridgeSteps({ ...opt, quality: 'low', lod: false, light: 0.9 }), { x, y: W, z, ry: Math.PI / 2 - h });
    for (const t of [A, C]) { glints.push([t.x, t.z, 92, 9, '#dfeaff', 0.6]); air.add(t.x, t.y + 14, t.z, 60, '#a9c4ff', 0.34); }
    for (let s = B.from; s < B.to; s += 60) { sample(main, s, o); air.add(o.x, o.y + 10, o.z, 40, '#9fbcff', 0.1); } }

  yield;
  // ---- the loop line over the street south of the square
  { const o = {}, T = SCENE.train, R = SCENE.rail, rail = 8.25, P = T.path.filter(([x, z]) => Math.hypot(x - R.x, z - R.z) < 1260).map(([x, z]) => [x, rail, z]);
    const at = nearest(P, R.x, R.z), v = { line: makeLine(P) }, len = v.line.length, n = Math.ceil(len / 230); // in lengths of 230 m, so only what is near is drawn
    // no pier in any street the line crosses: how long the gap is follows from how squarely it crosses
    const cuts = T.over.map((c) => { const s = nearest(P, c.x, c.z); sample(paths[c.p], c.s, o); const k = Math.max(0.35, Math.abs(Math.sin(c.h - o.h))); return [s - (c.half + 1.2 + 4.75 * Math.sqrt(1 - k * k)) / k - 1.4, s + (c.half + 1.2 + 4.75 * Math.sqrt(1 - k * k)) / k + 1.4]; });
    for (let i = 0; i < n; i++) { const a = (len * i) / n, b = (len * (i + 1)) / n, m = v.line.off((a + b) / 2, 0, 0), Q = []; for (let s = a; s <= b + 0.1; s += (b - a) / 12) Q.push(v.line.off(Math.min(s, len), 0, 0)); const gap = cuts.filter(([p, q2]) => q2 > a && p < b).map(([p, q2]) => [p - a, q2 - a]), near = Math.hypot(m[0] - R.x, m[2] - R.z) < 260; hang(yield* viaductSteps({ line: Q, height: rail, span: 26, gaps: gap, quality: near ? q : 'low', haze: 1 }), { at: [m[0], m[2]], r: (b - a) / 2 + 10, far: near ? 330 : 300 }); yield; }
    const t = makeTrain({ line: v.line, cars: phone ? 6 : 10, speed: 17, wait: 90, phase: at + 40, quality: q === 'high' ? 'mid' : 'low', light: 1.25 }); hang(t, { r: 1100, far: 400, update: (dt, clock) => t.update(clock) }); yield;
    if (!lite) { const u = makeTrain({ line: v.line, cars: 8, speed: -15, track: -1, wait: 420, phase: 300, stripe: '#e0a020', quality: 'low', light: 1.2 }); hang(u, { r: 1100, far: 400, update: (dt, clock) => u.update(clock) }); }
    ctx.done.railway = true; ctx.railLine = v.line; }
  yield;

  yield* views(ctx); yield; yield* buildHighroad(ctx); if (!lite) { yield* buildDaikoku(ctx); yield* buildBay(ctx); yield* buildWorks(ctx); } // the home page never gets to the water
  void lights; void placed;
}

/** the Tower, its garden and the light it throws on everything near */
function* tower(ctx0) {
  const { S, hang, air, placed, glints, q, r, plan } = ctx0;
  const { x, z, y, high, base } = SCENE.tower; placed.push([x, z, 152]); for (const [px, pz, R] of [[792, -84, 44], [860, -52, 50], [1150, 150, 40], [976, -160, 46], [952, -232, 46], [925, -300, 46]]) placed.push([...plan.at(px, pz), R]); // the park: nothing between the ring and the Tower
  yield;
  hang(yield* towerSteps({ quality: q, light: 1.12 }), { x, y, z, ry: Math.PI / 2 });
  air.add(x, 26, z, 120, '#ff8a2c', 0.8); air.add(x, 60, z, 190, '#ff6a1c', 0.22);
  glints.push([x, z, high * 0.94, 26, '#ff7a24', 1.5]);
  // the garden: a paved round, low walls, floodlight boxes at its feet, a ring of clipped trees
  const b = S.at(x, z), stone = [0.12, 0.09, 0.07];
  box(b, mat(x, 0.16, z, base * 2.9, 0.12, base * 2.9), [0.05, 0.042, 0.038]);
  yield;
  for (let k = 0; k < 4; k++) for (const u of [-0.78, -0.45, 0.45, 0.78]) { const a = k * Math.PI / 2, d = base * 1.5, px = x + Math.cos(a) * d - Math.sin(a) * u * d, pz = z + Math.sin(a) * d + Math.cos(a) * u * d; box(b, mat(px, 0.5, pz, 9, 0.8, 1.1, a + Math.PI / 2), stone); for (let i = -1; i < 2; i++) { const s = 2.1 + r() * 0.9, qx = px - Math.sin(a) * i * 3, qz = pz + Math.cos(a) * i * 3; box(b, mat(qx, 0.9 + s / 2, qz, s, s, s, r()), [0.05, 0.055, 0.022]); } }
  yield* park(ctx0);
}

/** Shiba park: round trees by the hundred, lit from below, lamps on the paths, and the great roof of the temple gate */
function* park(ctx) {
  const { hang, clearOfRoads, r, q, air, plan } = ctx, { x: X, z: Z } = SCENE.tower, TX = 1030, spots = [], L = new Lamps(), low = q === 'low';
  yield;
  for (let i = 0; i < (low ? 260 : 620); i++) { if (i % 60 === 59) yield; const a = r() * 6.283, d = 72 + Math.sqrt(r()) * 96, u = TX + Math.cos(a) * d - (r() < 0.25 ? 90 + r() * 80 : 0), v = Math.sin(a) * d * (u < TX - 170 ? 0.5 : 1) - (u < TX - 170 ? 40 : 0), [x, z] = plan.at(u, v); if (Math.hypot(x - X, z - Z) < 70 || (Math.abs(v) < 26 && u < TX) || !clearOfRoads(x, z, 5, 5, 0, 2.5)) continue; spots.push([x, z, 0.75 + r() * 0.75]); }
  yield;
  for (const [x, z, k] of spots) { ctx.trees.push([x, 0.1, z, k]); if (ctx.trees.length % 9 === 0) L.add(x + 3, 3.4, z + 2, 3.4, [1.3, 0.9, 0.5]); }
  const g = new THREE.Group().add(L.mesh({ haze: 0.7 })); hang({ group: g, stats: {} }, { at: [X, Z], r: 190, far: 700 });
  // the gate of the temple, on the avenue side of the ring: two storeys of red timber under wide tiled roofs
  const gate = (() => { const [gx, gz] = plan.at(TX - 88, 62), h = plan.h(-Math.PI / 2); for (let i = 0; i < 400; i++) { const a = i * 2.4, R = Math.sqrt(i) * 6, x = gx + Math.cos(a) * R, z = gz + Math.sin(a) * R; if (Math.hypot(x - X, z - Z) > 78 && !inWater(x, z) && clearOfRoads(x, z, 35, 21, h, 4)) return [x, z]; } return [gx, gz]; })(); // the nearest open ground: its eaves keep off every deck
  yield;
  ctx.done.temple = [gate[0], gate[1], 36, 22, plan.h(-Math.PI / 2)]; const N = new Solids(), red = [0.2, 0.045, 0.026], tile = [0.06, 0.065, 0.075], w = 21, roof = (y, W, D, H, up) => { const A = [[-W, D], [W, D], [W, -D], [-W, -D]], B = [[-W * 0.62, D * 0.12], [W * 0.62, D * 0.12], [W * 0.62, -D * 0.12], [-W * 0.62, -D * 0.12]], C = A.map(([a, b]) => [a * 0.84, b * 0.62]); N.wall(A, y, C, y + H * 0.32, tile, 0.35); N.wall(C, y + H * 0.32, B, y + H, tile, 0.18); N.cap(B, y + H, tile, 0.2); N.cap(A, y - 0.02, red, 1.6, false); N.box(0, y + H + 0.3, 0, W * 1.3, 0.9, 1, tile, 0.4); void up; };
  for (let i = 0; i < 6; i++) for (const d of [-4, 0, 4]) N.box(-w / 2 + (i * w) / 5, 4.4, d, 0.9, 8.8, 0.9, red, 1.3); N.box(0, 6.5, 0, w + 1, 1, 9, red, 1.5); roof(8.6, 16.5, 9.5, 3.4); N.box(0, 12.6, 0, w - 2, 3.4, 7, red, 1.4); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) N.box(-8 + i * 2, 12.6, s * 3.55, 1.1, 1.9, 0.1, [1, 0.72, 0.4], -0.5); roof(14.4, 17.5, 10.5, 6.6);
  yield;
  hang({ group: new THREE.Group().add(N.mesh({ haze: 0.7, flood: [1.5, 1.05, 0.6], floodDir: [0, -0.7, 0.6] })), stats: {} }, { x: gate[0], z: gate[1], y: 0.1, ry: Math.PI - plan.h(-Math.PI / 2), r: 30, far: 800 }); air.add(gate[0], 8, gate[1], 34, '#ff7a3a', 0.4);
}

/** every round tree anyone asked for: ctx.trees holds [x, y, z, size]. east.js plants them once the houses in the park have taken their ground. One instanced draw per neighbourhood */
export function* trees({ hang, trees: list, q }) {
  const cells = new Map(), NEAR = 60, bark = [0.055, 0.046, 0.038], CROWN = [[0, 5.5, 0, 1.55], [1.55, 4.7, 0.6, 1.3], [-1.4, 4.9, -0.75, 1.35], [0.35, 4.6, -1.6, 1.2], [-0.6, 4.45, 1.55, 1.25], [1.1, 3.75, -0.7, 0.95], [-1.75, 3.9, 0.5, 0.95], [0.5, 6.3, 0.5, 0.9]];
  // a crown is eight dark masses with the sky between them, each one covered in small leaves that stand out of it every way: the edge is all leaf, never a ball
  const shape = function* (low) { const n = low ? 5 : 7, J = low ? 2 : 4, G = new Solids(), h = (i, p, c) => { const s = Math.sin(i * p + c * 7) * 43758.5; return s - Math.floor(s); };
    G.box(0, 1.7, 0, 0.3, 3.4, 0.3, bark, 0.7, { skip: 'tb' }); for (const [x, y, z, R] of low ? [] : CROWN.slice(1, 6)) { const L = Math.hypot(x, z); G.box(x * 0.45, 3.1 + (y - 3.1) * 0.45, z * 0.45, 0.11, Math.hypot(L, y - 3.1) * 0.95, 0.11, bark, 0.6, { skip: 'tb', ry: -Math.atan2(z, x), rz: -Math.atan2(L, y - 3.1) }); void R; }
    for (const [K, [cx, cy, cz, R]] of CROWN.entries()) { yield; const c = [0.034 + 0.012 * h(K, 5.1, 1), 0.062 + 0.012 * h(K, 3.7, 2), 0.024], up = (v) => 0.3 + 0.75 * (0.5 - v / 2) + 0.35 * Math.max(0, (4.6 - cy) / 1.6); // the lamps stand below: the underside is lit, the top goes to the sky
      const P = (i, j) => { const a = ((i % n) / n) * 6.283 + j * 0.4 + K, v = (j / J) * Math.PI, k = R * (low ? 0.95 : 0.76) * (1 + 0.16 * Math.sin((i % n) * 2.4 + j * 3.1 + K)); return [cx + Math.cos(a) * Math.sin(v) * k, cy - Math.cos(v) * k * 0.85, cz + Math.sin(a) * Math.sin(v) * k]; }, N = (p) => { const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, dark = c.map((e) => e * (low ? 0.7 : 0.38));
      for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const q = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)]; G.quad(...q, dark, q.map((p) => up((p[1] - cy) / R)), { n: q.map(N) }); }
      const m = Math.round((low ? 5 : 72) * R * R); for (let i = 0; i < m; i++) { const v = 1 - (2 * (i + 0.5)) / m, a = i * 2.39996 + K, e = Math.sqrt(1 - v * v), d = [Math.cos(a) * e, v, Math.sin(a) * e], k = R * (0.72 + 0.42 * h(i, 3.1, K)), p = [cx + d[0] * k, cy + d[1] * k * 0.88, cz + d[2] * k], s = low ? 0.5 : 0.16 + 0.14 * h(i, 5.3, K), t = h(i, 9.7, K) * 6.283, u = [-Math.sin(a), 0, Math.cos(a)], w = [-v * Math.cos(a), e, -v * Math.sin(a)], C = Math.cos(t), S = Math.sin(t), t1 = (h(i, 7.7, K) - 0.5) * 1.5, t2 = (h(i, 6.1, K) - 0.5) * 1.5, A = u.map((q, j) => -q * C + w[j] * S + d[j] * t1), B = u.map((q, j) => q * S + w[j] * C + d[j] * t2), q = (x, y) => p.map((o, j) => o + s * (A[j] * x + B[j] * y)), g = c.map((o) => o * (0.4 + 1.5 * h(i, 2.3, K) ** 2)), l = up(v) * (0.55 + 0.8 * h(i, 4.9, K)); G.quad(q(-1, 0.05), q(-0.1, -0.42), q(1.05, -0.05), q(0.1, 0.42), g, l, { n: [d, d, d, d] }); }
    } return G; };
  for (const t of list) { const k = `${Math.floor(t[0] / 180)},${Math.floor(t[2] / 180)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), far = yield* shape(true), near = q === 'low' ? far : yield* shape(false); yield;
  for (const L of cells.values()) for (const [G, when] of q === 'low' ? [[far, null]] : [[near, (d) => d < NEAR], [far, (d) => d >= NEAR]]) { const wood = L.some((t) => Math.hypot(t[0] - SCENE.tower.x, t[2] - SCENE.tower.z) < 260), m = G.instanced(L.length, { haze: 0.8, flood: wood ? [1.3, 0.62, 0.24] : [1.15, 1.18, 1.25], floodDir: [0, -0.8, 0.2] }); // the hill burns with the Tower, the car park stands under white lamps
      let cx = 0, cz = 0; L.forEach(([x, y, z, s], i) => { M.makeScale(s, s, s).premultiply(T.makeRotationY(i * 1.7)).setPosition(x, y, z); m.setMatrixAt(i, M); cx += x / L.length; cz += z / L.length; });
    m.name = 'trees'; m.computeBoundingSphere(); m.frustumCulled = true; hang({ group: new THREE.Group().add(m), stats: {} }, { at: [cx, cz], r: 130, far: 430, mfar: 40, when }); yield; }
}

/** what you came to see stays in sight: no building between the ring and the Tower, nor between the high road and the wheel and the bridge */
function* views({ placed, plan }) {
  const { at } = map, o = {}, wheel = plan.at(1168, -222), look = function* (s0, s1, [x, z], from, to, R) { for (let s = s0; s < s1; s += 24) { sample(main, s, o); const d = Math.hypot(x - o.x, z - o.z); for (let k = from; k < Math.min(to, d - 60); k += 16) placed.push([o.x + ((x - o.x) * k) / d, o.z + ((z - o.z) * k) / d, R]); } yield; };
  yield* look(at.ring3.s0 + 60, at.towerout.s1, [SCENE.tower.x, SCENE.tower.z], 26, 400, 9); yield* look(at.split.s0 + 60, at.tower.s0 + 90, wheel, 26, 260, 9); yield* look(at.river1.s1, at.bridge.s0 + 40, wheel, 26, 200, 9);
}
/** does a road pass below the lap at s, where an anchorage would stand? */
const under = (s) => { const a = sample(main, s, {}), o = {}; return paths.some((p) => { for (let t = 0; t < p.L; t += 4) { sample(p, t, o); if (o.y < a.y - 5 && Math.hypot(o.x - a.x, o.z - a.z) < 36 + o.wl) return true; } return false; }); };
const nearest = (P, x, z) => { let d = 0, best = 1e9, at = 0; for (let i = 1; i < P.length; i++) { const [ax, , az] = P[i - 1], [bx, , bz] = P[i], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t < 1; t += 1 / Math.ceil(L)) { const q = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); if (q < best) { best = q; at = d + t * L; } } d += L; } return at; };
