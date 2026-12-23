// The cars themselves, checked without a screen: sound geometry, a fair triangle bill, a seat for the driver, and a character each.
//   node test/cars.test.mjs     VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { createVehicle, buildCar, SPECS, SLOT } from '../src/game/render/vehicles.js';
import { SEATS } from '../src/game/render/cockpit.js';
import { MARQUES } from '../src/game/render/marques.js';
import { CARS, LIVERIES } from '../src/game/config.js';
import { freshBody, stepBody, gearTop } from '../src/game/physics.js';
import { lap, keysLap, EXPERT } from './hands.mjs';

let n = 0, failed = 0; const NEW = Object.keys(MARQUES), LOCKED = 'vespera', FREE = NEW.filter((k) => k !== LOCKED), // LOCKED: the owner wants this one left exactly as it is, small flaws and all
  STEP = 1 / 120, DEG = 180 / Math.PI;
const check = (name, f) => { try { f(); n++; console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAILED ${name}\n    ${e.message}`); } };
const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const env = { grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false };
const press = (o) => ({ steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...o });
const look = (kind, q) => { const v = createVehicle(kind, LIVERIES[0], { q }), box = [9, 9, 9, -9, -9, -9]; let tris = 0, bad = 0; v.root.updateMatrixWorld(true);
  v.root.traverse((m) => { if (!m.isMesh || !m.geometry) return; const g = m.geometry, p = g.attributes.position; tris += (g.index ? g.index.count : p.count) / 3 * (m.isInstancedMesh ? m.count : 1);
    for (const k of ['position', 'normal']) { const a = g.attributes[k]; if (a) for (const x of a.array) if (!Number.isFinite(x)) bad++; }
    for (let i = 0; i < p.count; i++) { const e = m.matrixWorld.elements, x = p.getX(i), y = p.getY(i), z = p.getZ(i); [0, 1, 2].forEach((r) => { const w = e[r] * x + e[r + 4] * y + e[r + 8] * z + e[r + 12]; box[r] = Math.min(box[r], w); box[r + 3] = Math.max(box[r + 3], w); }); } });
  return { v, tris, bad, box }; };
const SHOW = Object.fromEntries(['wedge', 'yoru', ...NEW].map((k) => [k, { near: look(k, 1), far: look(k, 0.5) }]));

// a camera with no lens: which slot is seen first at every 4 mm, the car turned by yaw and nodded by pitch. Glass and the parts in skip are left out
function shadow(v, yaw, pitch = 0, skip = []) {
  const W = 720, H = 360, at = 0.004, slot = new Int8Array(W * H).fill(-1), depth = new Float32Array(W * H).fill(-99), turn = new THREE.Matrix4().makeRotationX(pitch).multiply(new THREE.Matrix4().makeRotationY(yaw)), p = new THREE.Vector3(), M = new THREE.Matrix4(); v.root.updateMatrixWorld(true);
  const put = (x, y, z) => { p.set(x, y - 0.6, z).applyMatrix4(turn); return [p.x / at + W / 2, p.y / at + H / 2, p.z]; };
  v.root.traverse((m) => { if (!m.isMesh || m.material === v.glass || skip.includes(m)) return; const P = m.geometry.attributes.position, S = m.geometry.attributes.aS, I = m.geometry.index.array, q = []; M.copy(m.matrixWorld);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); q.push(put(p.x, p.y, p.z)); }
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [q[I[i]], q[I[i + 1]], q[I[i + 2]]], D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0])); x++) {
        const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (s < 0 || t < 0 || s + t > 1) continue; const z = a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]), k = y * W + x; if (z > depth[k]) { depth[k] = z; slot[k] = S.getX(I[i]); } } } });
  return { W, H, slot, depth, put };
}
/** scraps of one slot: patches of it too small to be anything on purpose */
function scraps({ W, H, slot, depth }, want, near, under = 90) { // near = only what stands closer to us than this
  const seen = new Uint8Array(W * H), found = []; for (let k = 0; k < W * H; k++) { if (seen[k] || slot[k] !== want || depth[k] < near) continue; const q = [k]; seen[k] = 1; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const o = q[i] + d; if (o >= 0 && o < W * H && !seen[o] && slot[o] === want) { seen[o] = 1; q.push(o); } } if (q.length > 5 && q.length < under) { found.push(q.length); say(`${q.length} at`, ((k % W - W / 2) * 0.004).toFixed(3), (((k / W | 0) - H / 2) * 0.004 + 0.6).toFixed(3)); } } return found;
}

// VESPERA 12 is locked by the owner. "Leave it and just do not change anything at all for that." If this fails, the car has changed: put it back.
// Do not store new prints to make it pass. They were taken from the car as it stood at commit 8c95259, to a hundredth of a millimetre.
const PRINT = { // quality: [points in the body, body and glass, the whole car on its wheels]
  1: [23216, 'de8a11a7548c17c4', 'aa09b6d6996e4cbd'], 0.75: [21925, 'c3a63898e341d6a9', '425869381c417424'], 0.5: [8367, 'f1a0c8124ef39683', '309e0d0f4e28778f'],
  0.45: [8285, 'f309ec2ec0ba11a8', '2dfed028a4cf026e'], 0.3: [5682, '7e429f510a0be3ae', '71053b3f71823b35'],
};
const DRIVE = { name: 'VESPERA 12', kind: 'Eighties wedge', blurb: 'Twelve cylinders behind your ears. Keep the revs up, and do not lift in a bend.',
  top: 85, accel: 19.6, grip: 24.6, brake: 31, turn: 0.92, charge: 0.95, tough: 0.9, mass: 1.5, w: 2.06, l: 4.46, engine: [0.6, 0.86, 1.2, 1],
  wb: 2.55, front: 0.43, shift: 0.18, turnInertia: 2, lock: 0.56, gripF: 1.05, gripR: 1.055, barF: 0.1, barR: 0.07, peakF: 0.18, peakR: 0.115, fallF: 1.45, fallR: 1.36, rwd: 1, power: 0.92, bias: 0.6, counter: 1, caster: 0.45, calm: 1.25, fin: 11, wide: 0.38, soft: 0.04,
  stats: { SPEED: 0.95, LAUNCH: 0.7, GRIP: 0.86, SLIDE: 0.62 },
  seat: { eye: [0.36, 0.945, 0.31], tip: 0.105, base: [0.72, -1.02], head: [1.058, -0.1], wb: 0.78, wt: 0.61, wheel: [0.36, 0.617, -0.14], tilt: 0.42, rim: 0.18, dy: -0.015, style: 'gt', cut: -1, roof: 1, sq: 0.45, hood: 0.98 } };
function print(o) { const h = createHash('sha256'), num = (a) => { h.update(Buffer.from(Int32Array.from(a, (x) => Math.round(x * 1e5 + 0.137)).buffer)); }, geo = (g) => { for (const k of ['position', 'normal', 'aS']) num(g.attributes[k].array); h.update(Buffer.from(Int32Array.from(g.index.array).buffer)); };
  for (const g of o.geos) geo(g); num(o.nums); return h.digest('hex').slice(0, 16); }
const tell = (G) => [G.wr, G.tw, G.L, G.W, ...G.wheels.flat(), ...[G.lamps.head, G.lamps.tail, G.lamps.pipe].flatMap((l) => [l.length, ...l.flat()])];
check('VESPERA 12 is the car the owner locked: every point, wheel, lamp, seat and number', () => {
  const got = {}; for (const q of [1, 0.75, 0.5, 0.45, 0.3]) { const G = buildCar(SPECS.vespera, q), v = createVehicle('vespera', LIVERIES[0], { q }), geos = [], at = []; assert.equal(G.aero, null); v.root.updateMatrixWorld(true); v.root.traverse((m) => { at.push(...m.matrixWorld.elements); if (m.isMesh && m.geometry.attributes.aS) geos.push(m.geometry); }); assert.ok(geos.length >= 6); got[q] = [G.body.attributes.position.count, print({ geos: [G.body, G.glass], nums: tell(G) }), print({ geos, nums: at })]; }
  say('print', JSON.stringify(got)); assert.deepEqual(got, PRINT); assert.deepEqual({ ...CARS.vespera, seat: SEATS.vespera }, DRIVE);
});
check('the black panels at the back lie on the paint, whole: no scraps of body colour come through', () => {
  const torn = []; for (const k of FREE) for (const d of ['near', 'far']) { const bits = scraps(shadow(SHOW[k][d].v, 0), SLOT.PAINT, SPECS[k].L / 2 - 0.02); if (bits.length) torn.push(`${k} ${d}: ${bits}`); } say('scraps', torn.join('; ') || 'none'); assert.deepEqual(torn, []);
});
// a hit is bad when it is nothing at all, or paint, seat or metal more than a hand's width in: nearer than that is the arch's own edge
check('nobody can see into a car through its wheel arches', () => {
  const open = []; for (const k of Object.keys(SHOW).filter((q) => q !== LOCKED)) for (const d of ['near', 'far']) for (const yaw of [-Math.PI / 2 - 0.8, -Math.PI / 2, -Math.PI / 2 + 0.8]) for (const pitch of [0, -0.1]) { const v = SHOW[k][d].v, s = SPECS[k], hubs = []; for (const w of v.wheels) w.hub.traverse((m) => hubs.push(m)); const pic = shadow(v, yaw, pitch, hubs); let bad = 0, n_ = 0; const what = new Set();
    for (const w of v.wheels.filter((q) => q.sg > 0)) { const A = (w.front ? s.arch : s.archR || s.arch) - 0.02, z0 = w.hub.position.z, x = w.hub.position.x + w.tw / 2; for (let a = 0.05; a < Math.PI; a += 0.1) for (let r = 0.12; r < 1; r += 0.12) { const [X, Y, Z] = pic.put(x, w.y + Math.sin(a) * A * r, z0 + Math.cos(a) * A * r), i = Math.round(Y) * pic.W + Math.round(X); if (pic.depth[i] > Z) continue; n_++; if (![SLOT.RUBBER, SLOT.TRIM].includes(pic.slot[i]) && (pic.slot[i] < 0 || Z - pic.depth[i] > 0.25)) { bad++; what.add(pic.slot[i]); } } }
    assert.ok(n_ > 100); if (bad > n_ * 0.006) open.push(`${k} ${d} ${yaw.toFixed(1)} ${pitch}: ${bad} of ${n_}, slots ${[...what]}`); } say('open arches', open.join('; ') || 'none'); assert.deepEqual(open, []);
});
check('every car is sound: no broken points, nothing under the road, as big as the game thinks it is', () => {
  for (const k of NEW) for (const [d, o] of Object.entries(SHOW[k])) { const [x0, y0, z0, x1, y1, z1] = o.box; say(k, d, `${o.tris} triangles, ${(x1 - x0).toFixed(2)} x ${(z1 - z0).toFixed(2)} x ${y1.toFixed(2)}`);
    assert.equal(o.bad, 0, `${k} ${d} has ${o.bad} broken numbers`); assert.ok(y0 > -0.06, `${k} ${d} goes ${y0} into the road`); assert.ok(y1 < 1.6 && y1 > 1, `${k} is ${y1} tall`);
    assert.ok(z1 - z0 > CARS[k].l - 0.15 && z1 - z0 < CARS[k].l + 0.35, `${k} is ${z1 - z0} long, the game says ${CARS[k].l}`); assert.ok(Math.abs(x0 + x1) < 0.12, `${k} is lopsided: ${x0} to ${x1}`); }
});
check('the triangle bill: up to 1.6 of the first cars close by, 1.4 at a distance', () => {
  for (const [d, k] of [['near', 1.6], ['far', 1.4]]) { const was = Math.max(SHOW.wedge[d].tris, SHOW.yoru[d].tris); for (const c of NEW) assert.ok(SHOW[c][d].tris < was * k, `${c} ${d}: ${SHOW[c][d].tris} against ${was}`); }
});
check('every vehicle in the garage has a shape and a seat the cabin can use', () => {
  for (const k of Object.keys(CARS)) { const s = SEATS[k]; assert.ok(s, `${k} has no seat`); for (const f of s.bike ? ['eye'] : ['eye', 'base', 'head', 'wheel']) assert.ok(s[f].every(Number.isFinite), `${k} ${f}`); }
  for (const k of NEW) { const s = SEATS[k]; assert.ok(SPECS[k]); assert.equal(s.eye[0], s.wheel[0], `${k}: the driver sits beside the wheel`); assert.ok(s.eye[1] > s.wheel[1] + 0.2 && s.eye[2] - s.wheel[2] > 0.3 && s.eye[2] - s.wheel[2] < 0.6, `${k}: arms`); assert.ok(s.eye[1] < SHOW[k].near.box[4] - 0.08, `${k}: head through the roof`); }
});
check('the active wing lifts with speed, stands up on the brakes and lies down again', () => {
  const v = SHOW.tenrai.near.v, at = (V, b) => { for (let i = 0; i < 240; i++) v.air(V, b, STEP); return [v.wing.position.y, v.wing.rotation.x]; }; const rest = at(0, 0), fast = at(70, 0), stop = at(70, 1), back = at(0, 0);
  assert.ok(fast[0] > rest[0] + 0.03, 'it stays down'); assert.ok(Math.abs(stop[1]) > Math.abs(fast[1]) + 0.15, 'it does not brake'); assert.ok(Math.abs(back[0] - rest[0]) < 0.01 && Math.abs(back[1] - rest[1]) < 0.02);
});
check('each one drives like itself', () => {
  const roll = (k, V) => { const b = freshBody(CARS[k]); b.V = V; b.throttle = 0.4; while (b.gear < 6 && V > gearTop(CARS[k], b.gear) * 0.95) b.gear++; return b; };
  const run = (k, V, T, f) => { const b = roll(k, V); let slide = 0; for (let t = 0; t < T; t += STEP) { stepBody(b, press(f(t)), env, STEP, {}); slide = Math.max(slide, Math.abs(b.beta) * DEG); } return { V: b.V, slide }; };
  const M = {}; for (const k of NEW) M[k] = { launch: run(k, 0, 1, () => ({ throttle: 1 })).V, two: run(k, 0, 4, () => ({ throttle: 1 })).V, top: run(k, 40, 30, () => ({ throttle: 1 })).V * 3.6, lift: run(k, 35, 2, (t) => ({ steer: 1, throttle: t < 0.8 ? 0.5 : 0 })).slide, power: run(k, 25, 3, () => ({ steer: 1, throttle: 1 })).slide }, say(k, JSON.stringify(M[k], (q, v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
  assert.ok(NEW.every((k) => k === 'tenrai' || M[k].launch < M.tenrai.launch - 1), 'the hybrid leaves first'); assert.ok(M.ryusei.launch < M.tenrai.launch && M.ryusei.two / M.ryusei.launch > 1.1 * M.tenrai.two / M.tenrai.launch, 'the turbos arrive late');
  assert.ok(M.hibari.top < M.ryusei.top - 15 && M.ryusei.top < M.vespera.top, 'the saloon is the slow one'); assert.ok(M.hibari.power > 20 && M.hibari.power > M.ryusei.power + 10, 'and slides on the throttle alone'); assert.ok(M.vespera.lift > M.tenrai.lift + 6, 'lift in the wedge and the tail comes round');
});
check('no one car wins everywhere: the quick ones are close on every map, and the maps have different winners', () => {
  const QUICK = ['tenrai', 'vespera', 'ryusei'], first = {};
  for (const map of ['kite', 'tokyo']) { const all = {}; for (const [who, drive] of [['expert', (m, c) => lap(m, c, EXPERT)], ['keys', keysLap]]) { const t = QUICK.map((c) => drive(map, c)); all[who] = t; say(map, who, QUICK.map((c, i) => `${c} ${t[i].toFixed(1)}`).join('  ')); assert.ok(Math.max(...t) - Math.min(...t) < 0.015 * Math.min(...t), `${map}, ${who}: ${t.map((x) => x.toFixed(1))}`); }
    first[map] = [all.expert, all.keys].map((t) => QUICK[t.indexOf(Math.min(...t))]); }
  say('first, expert then keys', JSON.stringify(first)); assert.notEqual(first.kite[0], first.tokyo[0]); assert.ok(new Set([...first.kite, ...first.tokyo]).size > 1, 'one car wins everything');
});
console.log(`\nCARS: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
