// DAIKOKU: the parking area under the bridge ramps. Wet asphalt under tall lamps, rows of parked cars with their bonnets up, the
// people who brought them, a service building, machines selling hot coffee. In the garage your own car stands in the middle of it.
import * as THREE from 'three';
import { main, map, paths, branches, sample, SCENE, LOOKOUT } from '../../track/circuit.js';
import { box, mat, beam, quad, rgb } from '../batch.js';
import { yardMaterial } from '../lib.js';
import { makeParked, modelCars } from './kit/parked.js';
import { posePeople } from './kit/people.js';
import { clutterSteps, heading } from './kit/clutter.js';
import { makeSigns } from './kit/gantry.js';
import { Lamps, Solids } from './kit/marks-lib.js';

const STEEL = [0.13, 0.135, 0.145], CONC = [0.1, 0.102, 0.112], LINE = [0.3, 0.3, 0.285], DARK = [0.03, 0.031, 0.036], BACK = 1.4; // from the asphalt to where someone may stand: the thickest barrier is 1.05 m, and then their shoulders
export function* buildDaikoku(ctx) {
  buildDaikoku.folk = [];
  const { S, hang, add, air, r, q, phone, lite, placed, glints, plan } = ctx, D = SCENE.lot, poly = SCENE.island.poly, y = D.y - 0.03, { at } = map, o = {};
  const cx = poly.reduce((a, p) => a + p[0] / poly.length, 0), cz = poly.reduce((a, p) => a + p[1] / poly.length, 0);
  yield;
  // ---- the yard, one wet sheet, and the sea wall round it
  { const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, y, 0), m = new THREE.Mesh(g, yardMaterial()); add(m, { mirror: false }); hang.watch(m, cx, cz, 330, 900);
    poly.forEach(([x0, z0], i) => { const [x1, z1] = poly[(i + 1) % poly.length], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 24), h = Math.atan2(x1 - x0, -(z1 - z0));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, L = Math.hypot(x1 - x0, z1 - z0) / n, b = S.at(x, z); if (!ctx.clearOfRoads(x, z, 1.4, L, h, 0.6)) continue; box(b, mat(x, -0.4, z, 1.1, 3.4, L + 0.4, h), CONC); box(b, mat(x, 1.36, z, 0.5, 0.12, L + 0.4, h), STEEL); if (k % 2 === 0) box(b, mat(x, 1.5, z, 0.3, 0.16, 0.5, h), rgb('#cfe0ff', 0.8), 0.4); } }); }
  yield;
  // ---- painted bays: one long line each, and a stop block at its head
  for (const v of D.bays) { const c = Math.cos(v.h), n = Math.sin(v.h), b = S.at(v.x, v.z), p = (u, f) => [v.x + c * u + n * f, D.y + 0.012, v.z + n * u - c * f], X = -v.w / 2; quad(b, p(X - 0.05, -2.5), p(X + 0.05, -2.5), p(X + 0.05, 2.5), p(X - 0.05, 2.5), LINE, 0, false); if (Math.hypot(v.x - LOOKOUT.x, v.z - LOOKOUT.z) < 170) box(b, mat(v.x + n * 2.25, D.y + 0.06, v.z - c * 2.25, 1.7, 0.13, 0.17, v.h), [0.2, 0.2, 0.19]); }
  // ---- lamps: four heads on a tall pole, cold white; a high mast in the middle of each spiral
  const L = new Lamps(), cold = [0.62, 0.66, 0.76];
  yield;
  for (const l of D.lamps) { const b = S.at(l.x, l.z); beam(b, l.x, 0, l.z, l.x, l.high, l.z, 0.26, STEEL); box(b, mat(l.x, 0.8, l.z, 0.7, 1.1, 0.7), [0.42, 0.3, 0.02]); for (const [u, w] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) { beam(b, l.x, l.high, l.z, l.x + u, l.high + 0.25, l.z + w, 0.1, STEEL); box(b, mat(l.x + u * 1.15, l.high + 0.2, l.z + w * 1.15, u ? 0.9 : 0.42, 0.1, u ? 0.42 : 0.9), rgb('#eaf1ff', 1), 0.75); L.add(l.x + u * 1.15, l.high + 0.12, l.z + w * 1.15, 3, cold); } air.add(l.x, 4, l.z, 19, '#c8d8ff', 0.95); }
  yield;
  for (const s of D.spirals) { const b = S.at(s.x, s.z), H = 34; beam(b, s.x, 0, s.z, s.x, H, s.z, 0.8, STEEL); placed.push([s.x, s.z, 8]); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, x = s.x + Math.cos(a) * 2, z = s.z + Math.sin(a) * 2; beam(b, s.x, H, s.z, x, H - 0.3, z, 0.12, STEEL); box(b, mat(x, H - 0.4, z, 0.7, 0.14, 0.7), rgb('#ffc079', 1), 0.8); L.add(x, H - 0.5, z, 8, [1.6, 0.95, 0.42]); } L.add(s.x, H - 1, s.z, 60, [0.1, 0.055, 0.022]); air.add(s.x, 14, s.z, 62, '#ff9a3c', 0.6);
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 6 + r() * (s.r - 20), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, k = 1.2 + r() * 1.6; ctx.trees.push([x, y, z, k * 0.42]); } }
  yield;
  const high = L.mesh({ haze: 0.5, gain: 0.999 }); high.userData.glow = true; // of its own, so that dress.js can put these out
  hang({ group: new THREE.Group().add(high), stats: {} }, { at: [cx, cz], r: 340 });
  glints.push([cx, cz + 60, 14, 120, '#cfdcff', 0.16]);

  yield;
  // ---- the cars. Full rows by the road you drive and round the lookout, a few further off
  { const road = []; for (const p of [main, branches[1].path]) for (let s = 0; s < p.L; s += 5) { if (p === main && (s < at.lotin.s0 || s > at.lotout.s1)) continue; sample(p, s, o); road.push([o.x, o.z]); }
    const near = (v) => Math.min(...road.map(([x, z]) => Math.hypot(v.x - x, v.z - z)), (Math.hypot(v.x - LOOKOUT.x, v.z - LOOKOUT.z) - 14) * 0.45);
    const cars = [], cap = phone ? 60 : lite ? 60 : q === 'high' ? 330 : 200; let run = 0, on = true;
    const B = []; for (const [i, v] of D.bays.entries()) { const d = near(v); if (d < (q === 'high' ? 120 : 62)) B.push({ v, d }); if (i % 40 === 39) yield; } yield;
    for (const { v, d } of B) { if (--run < 0) { run = 2 + r() * 9; on = r() < (d < 46 ? 0.97 : q === 'high' ? 0.66 : 0.4); } if (!on || r() < (d < 46 ? 0.03 : 0.07)) continue; cars.push({ d, c: { kind: ['gt', 'box', 'long', 'coupe', 'hatch', 'box', 'gt', 'long', 'coupe'][(r() * 9) | 0], x: v.x + (r() - 0.5) * 0.2, y: D.y, z: v.z + (r() - 0.5) * 0.3, h: heading(v.h) + (r() - 0.5) * 0.05 + (r() < 0.25 ? Math.PI : 0) } }); }
    // and the ones who park wherever there is room: nose to the wall of the road, all along the middle straight, to watch who goes by
    for (let s = at.lotrow.s0 - 40; s < at.lotrow.s1 - 20; s += 3.5) { sample(main, s, o); air.add(o.x, o.y + 3, o.z, 24, '#c8d8ff', 0.1); for (const side of [-1, 1]) { if (r() < 0.3) continue; const u = side * ((side < 0 ? o.wl : o.wr) + 4.6 + r() * 0.5), x = o.x + Math.cos(o.h) * u, z = o.z + Math.sin(o.h) * u; if (!inside(poly, x, z) || !ctx.clearOfRoads(x, z, 5, 2, o.h, 1.2) || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 22 || cars.some((k) => Math.hypot(k.c.x - x, k.c.z - z) < 4.4)) continue;
      cars.push({ d: 0, c: { kind: ['gt', 'box', 'long', 'coupe', 'hatch'][(r() * 5) | 0], x, y: D.y, z, h: heading(o.h - side * (Math.PI / 2 - 0.25 + r() * 0.12)), on: r() < 0.6 ? 0.7 : 0 } }); } }
    yield;
    // two loose rows down both sides of both roads through the yard, under the ring too: wherever a car fits, one stands, and only a road at this height or a pier keeps it out
    { const low = [], high = []; for (const p of paths) for (let s = 0; s < p.L; s += 4) { sample(p, s, o); if (Math.hypot(o.x - cx, o.z - cz) > 330) continue; if (o.y < D.y + 6) low.push([o.x, o.z, Math.max(o.wl, o.wr)]); if (o.y >= 6 && s % 32 === 0) high.push([o.x, o.z]); }
      const room = (x, z, w) => inside(poly, x, z) && !low.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + w) && !high.some((k) => Math.hypot(k[0] - x, k[1] - z) < 4.6) && Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) > 24 && Math.hypot(x - D.shops.x, z - D.shops.z) > 30;
      for (const [p, a, b] of [[main, at.lotin.s0 + 20, at.lotout.s1 - 20], [branches[1].path, 24, branches[1].path.L - 24]]) for (const [out, share] of [[4.7, 0.86], [10.9, 0.7]]) for (let s = a, n = 0; s < b; s += 2.9) { if (++n % 12 === 0) yield; for (const side of [-1, 1]) { if (r() > share) continue; sample(p, s, o); const u = side * ((side < 0 ? o.wl : o.wr) + out + r() * 0.4), x = o.x + Math.cos(o.h) * u, z = o.z + Math.sin(o.h) * u; if (!room(x, z, 3.6) || cars.some((k) => Math.hypot(k.c.x - x, k.c.z - z) < (Math.abs(Math.cos(k.c.h - heading(o.h - side * Math.PI / 2))) > 0.9 ? 2.6 : 4.3))) continue;
        cars.push({ d: out > 8 ? 12 : 1, c: { kind: ['gt', 'box', 'long', 'coupe', 'hatch', 'box', 'gt'][(r() * 7) | 0], x, y: D.y, z, h: heading(o.h - side * (Math.PI / 2 - 0.12 + r() * 0.1)) + (out > 8 ? Math.PI : 0), on: r() < 0.35 ? 0.7 : 0 } }); } } }
    yield;
    // the row along the sea wall that stands behind your own car in the garage: the regulars, with room left in the middle for the view of yours
    { const LO = (u, f) => [LOOKOUT.x + Math.cos(LOOKOUT.h) * u + Math.sin(LOOKOUT.h) * f, LOOKOUT.z + Math.sin(LOOKOUT.h) * u - Math.cos(LOOKOUT.h) * f];
      for (const [dir, n] of [[1, 9], [-1, 8]]) for (let i = 0; i < n; i++) { const w = wallNear(poly, LO(0, 30), LOOKOUT), u = dir * (2 + i * 3.1) + (dir > 0 ? 0 : -3.1), x = w.x + w.tx * u + w.nx * 4.4, z = w.z + w.tz * u + w.nz * 4.4; if (!inside(poly, x, z) || !ctx.clearOfRoads(x, z, 5, 2, 0, 1) || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 20 || cars.some((k) => Math.hypot(k.c.x - x, k.c.z - z) < 2.6)) continue;
        cars.push({ d: -1, c: { kind: ['box', 'gt', 'coupe', 'long', 'hatch'][(i * 2 + (dir > 0 ? 0 : 1)) % 5], x, y: D.y, z, h: Math.atan2(w.nx, w.nz) + (r() - 0.5) * 0.06, open: i % 3 === 1 ? 1 : 0, on: i % 2 ? 0.8 : 0, glow: [false, '#28c8ff', '#ff2c8c', false, '#9a3cff'][i % 5] } }); }
      for (const f of [16, 28]) { const [x, z] = LO(-6, f); air.add(x, 3, z, 22, '#c8d8ff', 0.5); } }
    yield; cars.sort((a, b) => a.d - b.d); const rest = cars.splice(cap); // the back rows: too far off to walk up to, so only ever a shape, a cabin and its lamps
    // in neighbourhoods: near ones are real cars with their owners, far ones a low dark shape with its lamps lit
    const cells = new Map(); for (const { c } of cars) { const k = `${Math.floor(c.x / 52)},${Math.floor(c.z / 52)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(c); }
    const shell = (G, c) => { const s = Math.sin(c.h), k = Math.cos(c.h), at = (x, y, z) => [c.x + x * k + z * s, c.y + y, c.z - x * s + z * k], put = (x, y, z, w, hh, d, col, a) => G.box(...at(x, y, z), w, hh, d, col, a, { ry: c.h, skip: 'b' }); put(0, 0.55, 0, 1.74, 0.62, 4.3, c.paint, 0.8); put(0, 1.02, -0.25, 1.4, 0.42, 2, [0.02, 0.022, 0.03], 0.5); if (c.on) { put(0, 0.66, 2.16, 1.4, 0.1, 0.04, [1, 0.95, 0.85], -1.6); put(0, 0.7, -2.16, 1.4, 0.09, 0.04, [1, 0.05, 0.03], -1.3); } if (c.hasGlow) put(0, 0.12, 0, 1.9, 0.05, 4.4, c.glow, -0.9); };
    { const G = new Solids(), P2 = [[0.5, 0.5, 0.52], [0.03, 0.03, 0.035], [0.16, 0.17, 0.19], [0.32, 0.02, 0.02], [0.02, 0.06, 0.2], [0.45, 0.46, 0.44], [0.05, 0.05, 0.06]]; if (rest.length) { let i = 0; for (const { c } of rest) { shell(G, { ...c, paint: P2[(r() * P2.length) | 0], on: r() < 0.3, hasGlow: false }); if (++i % 16 === 0) yield; } yield; hang({ group: new THREE.Group().add(G.mesh({ haze: 0.7, flood: [0.7, 0.74, 0.85], floodDir: [0, 1, 0] })), stats: {} }, { at: [cx, cz], r: 220, far: 620, mfar: 0 }); } }
    if (!ctx.away) { /* the workshop only needs the ground they take */ yield* modelCars({ quality: q }); yield* posePeople({ quality: q });
    // nobody stands nearer to a road than the back of its barrier
    const lanes = []; for (const p of paths) for (let s = 0; s < p.L; s += 1) { sample(p, s, o); if (Math.abs(o.y - D.y) < 5 && Math.hypot(o.x - cx, o.z - cz) < 520) lanes.push([o.x, o.z, Math.cos(o.h), Math.sin(o.h), o.wl + BACK, o.wr + BACK]); } yield;
    const dry = (x, z) => !lanes.some(([a, b, c, n, l, w]) => { const dx = x - a, dz = z - b; if (Math.abs(dx * n - dz * c) > 1.1) return false; const u = dx * c + dz * n; return u > -l && u < w; });
    let seed = 7; for (const list of cells.values()) { const X = list.reduce((a, c) => a + c.x / list.length, 0), Z = list.reduce((a, c) => a + c.z / list.length, 0), P = { at: [X, Z], r: 32 }, reach = q === 'high' ? 44 : q === 'mid' ? 46 : 34, p = makeParked({ cars: list, quality: q, owners: q === 'high' ? 0.4 : 0.28, near: 8, lamp: '#dfe8ff', lampLight: 0.95, seed: seed++, dry }); buildDaikoku.folk.push(...p.folk);
      hang(p, { ...P, far: reach, mfar: 14, update: (dt, clock, S0, cam) => p.update(clock, dt, cam) }); yield;
      const G = new Solids(); for (const c of p.cars) shell(G, c);
      hang({ group: new THREE.Group().add(G.mesh({ haze: 0.7, flood: [0.7, 0.74, 0.85], floodDir: [0, 1, 0] })), stats: {} }, { ...P, far: 900, mfar: 0, when: (d) => d >= reach }); yield; } } }

  yield;
  // ---- the service building, open all night
  { const s = D.shops, G = new Solids(), n = s.w / 2, d = s.d / 2, W = [0.32, 0.15, 0.1], F = (u, f) => [s.x - Math.cos(s.h) * u + Math.sin(s.h) * f, s.z - Math.sin(s.h) * u - Math.cos(s.h) * f], front = (u, f) => { const [x, z] = F(u, f); return { x, z, y, h: heading(s.h) }; }, warm = [1, 0.86, 0.62], b = S.at(s.x, s.z); placed.push([s.x, s.z, 30]);
    G.box(0, 4, -0.2, s.w, 8, s.d - 0.4, W, 0.5); G.box(0, 8.3, 0, s.w + 2, 0.7, s.d + 2, W, 0.8); G.box(0, 3.9, d + 1.7, s.w + 1, 0.36, 3.8, W, 0.9);
    G.quad([-n + 1, 0.3, d + 0.02], [n - 1, 0.3, d + 0.02], [n - 1, 3.5, d + 0.02], [-n + 1, 3.5, d + 0.02], warm, -1.5, { uv: [[0, 0], [s.w - 2, 0], [s.w - 2, 1], [0, 1]], mode: 1, seed: 3 });
    G.quad([-n + 3, 4.9, d + 0.02], [n - 3, 4.9, d + 0.02], [n - 3, 7.2, d + 0.02], [-n + 3, 7.2, d + 0.02], [0.85, 0.92, 1], -0.75, { uv: [[0, 0], [s.w - 6, 0], [s.w - 6, 1], [0, 1]], mode: 1, seed: 5 });
    for (let x = -n + 1; x <= n; x += 5.5) { G.box(x, 1.9, d + 3.3, 0.24, 3.8, 0.24, W, 0.7); G.box(x + 2.7, 3.68, d + 1.6, 2.2, 0.06, 0.3, [1, 0.97, 0.9], -2.2); }
    for (const x of [-n + 6, n - 9]) G.box(x, 9.6, -1, 5, 2, 4, [0.2, 0.2, 0.21], 0.3);
    const m = G.mesh({ haze: 0.8, flood: [0.8, 0.82, 0.9], floodDir: [0, -0.4, 1] }); hang({ group: new THREE.Group().add(m), stats: {} }, { x: s.x, y, z: s.z, ry: heading(s.h), r: 30, far: 700 });
    air.add(F(0, 14)[0], 4, F(0, 14)[1], 40, '#ffd09a', 0.7); void b;
    // its sign, on two legs over the roof, and one at the way in
    const lot = [{ type: 'post', at: [F(-6, 2)[0], 8.6, F(-6, 2)[1]], ry: heading(s.h), lit: true, bottom: 1.2, sign: { kind: 'parking', jp: '大黒パーキングエリア', en: 'DAIKOKU PARKING AREA', w: 15, h: 4.6 } }]; sample(main, at.lotin.s0 + 4, o); const u = -(o.wl + 2.6);
    lot.push({ type: 'post', at: [o.x + Math.cos(o.h) * u, D.y, o.z + Math.sin(o.h) * u], ry: -o.h, sign: { kind: 'parking', to: 'parking', arrow: 'up' } });
    hang(makeSigns({ list: lot, quality: 'mid', light: 2.2, haze: 0.6 }), { at: [cx, cz], r: 200, far: 700 });
    // machines along the front, a second bank by the lamps, bins, cones across the lanes nobody uses
    const items = []; for (let i = 0; i < 11; i++) items.push({ kind: 'vending', ...front(-17 + i * 1.12, d + 0.6), style: i % 4 }); for (let i = 0; i < 3; i++) items.push({ kind: 'bin', n: 3, ...front(-3 + i * 1.6, d + 0.6) });
    const bank = [[LOOKOUT.x - 27, LOOKOUT.z + 20], [LOOKOUT.x + 62, LOOKOUT.z - 6]]; for (const [x, z] of bank) if (ctx.clearOfRoads(x, z, 9, 2, 0, 1)) { for (let i = 0; i < 6; i++) items.push({ kind: 'vending', x: x + i * 1.14, z, y, h: Math.PI, style: (i * 3) % 4 }); items.push({ kind: 'bin', n: 3, x: x + 7.6, z, y, h: Math.PI }); air.add(x + 3, 2, z - 3, 12, '#dff0ff', 0.7); }
    for (let i = 0; i < 7; i++) { const v = D.bays[(r() * D.bays.length) | 0]; items.push({ kind: 'cone', x: v.x, z: v.z, y, h: r() * 3 }); }
    if (!lite) hang(yield* clutterSteps({ items, quality: q, cell: 260 }), { at: [cx, cz], r: 260, far: 260, mfar: 60 }); }
  void DARK; void paths;
}
/** the point of an outline nearest to [x, z], which way the wall runs there and which way is in */
const wallNear = (P, [x, z], into) => { let best = 1e9, o = null; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(x - X, z - Z); if (d < best) { best = d; const s = Math.sign((into.x - X) * -dz + (into.z - Z) * dx) || 1; o = { x: X, z: Z, tx: dx / L, tz: dz / L, nx: (-dz / L) * s, nz: (dx / L) * s }; } } return o; };
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
