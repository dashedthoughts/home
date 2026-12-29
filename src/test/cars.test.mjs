// The cars themselves, checked without a screen: sound geometry, a fair triangle bill, a seat for the driver, and a character each.
//   node test/cars.test.mjs     VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createVehicle, buildCar, shapes, SPECS, SLOT } from '../src/game/render/vehicles.js';
import { SEATS } from '../src/game/render/cockpit.js';
import { MARQUES } from '../src/game/render/marques.js';
import { CARS, LIVERIES, coatOf, paintFor, rideIn } from '../src/game/config.js';
import { U } from '../src/game/render/lib.js';
import { freshBody, stepBody, gearTop, gearsOf, gripAt } from '../src/game/physics.js';
import { lap, keysLap, EXPERT } from './hands.mjs';
import * as STORE from '../src/lib/store.js';

let n = 0, failed = 0; const NEW = Object.keys(MARQUES),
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
function shadow(v, yaw, pitch = 0, skip = [], W = 720, H = 360) {
  const at = 0.004, slot = new Int8Array(W * H).fill(-1), depth = new Float32Array(W * H).fill(-99), turn = new THREE.Matrix4().makeRotationX(pitch).multiply(new THREE.Matrix4().makeRotationY(yaw)), p = new THREE.Vector3(), M = new THREE.Matrix4(); v.root.updateMatrixWorld(true);
  const put = (x, y, z) => { p.set(x, y - 0.6, z).applyMatrix4(turn); return [p.x / at + W / 2, p.y / at + H / 2, p.z]; };
  v.root.traverse((m) => { if (!m.isMesh || m.material === v.glass || skip.includes(m)) return; const P = m.geometry.attributes.position, S = m.geometry.attributes.aS, I = m.geometry.index.array, q = []; M.copy(m.matrixWorld);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); q.push(put(p.x, p.y, p.z)); }
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [q[I[i]], q[I[i + 1]], q[I[i + 2]]], D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0])); x++) {
        const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (s < 0 || t < 0 || s + t > 1) continue; const z = a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]), k = y * W + x; if (z > depth[k]) { depth[k] = z; slot[k] = S.getX(I[i]); } } } });
  return { W, H, slot, depth, put };
}
/** scraps of one slot: patches of it too small to be anything on purpose */
function scraps({ W, H, slot, depth }, want, near, under = 90, meant = 0) { // near = only what stands closer to us than this, meant = half as wide as a line down the middle that is there on purpose
  const seen = new Uint8Array(W * H), found = []; for (let k = 0; k < W * H; k++) { if (seen[k] || slot[k] !== want || depth[k] < near) continue; const q = [k]; seen[k] = 1; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const o = q[i] + d; if (o >= 0 && o < W * H && !seen[o] && slot[o] === want) { seen[o] = 1; q.push(o); } } if (q.length > 5 && q.length < under && !q.every((o) => Math.abs((o % W) - W / 2) * 0.004 <= meant)) { found.push(q.length); say(`${q.length} at`, ((k % W - W / 2) * 0.004).toFixed(3), (((k / W | 0) - H / 2) * 0.004 + 0.6).toFixed(3)); } } return found;
}

// VESPERA 12: on 23 December the owner asked for a new look, so its shape is free: it passes the same checks as every other car, and further down one of its own. On 24 December he asked for
// real figures in every car, so how it drives was set again from FIGURES.md. The owner had it set again on 25 December. That is locked now, as are its wheels and the driver's seat. If this fails, a driving number has changed: put it back.
const DRIVE = { // the owner's word of 25 December: variety after the real cars. It pays grip and launch, and gains a strong pull at high revs, a tough body and long easy slides
  name: 'VESPERA 12', kind: 'Eighties wedge', blurb: 'Twelve cylinders behind your ears. Keep the revs up, let the tail go long and easy.', papers: [1250, 1630, 2.75, 385, 1.6], mass: 1.71, kw: 916.6, eta: 0.9, speeds: [0, 92, 142, 196, 256, 322, 396], cut: 0.16, engine: [0.62, 0.78, 1.05, 1], top: 107.4, grip: 16.73, aero: 0.0007, brake: 17.3, bite: 0.77, turn: 0.88, charge: 0.95, tough: 0.85, w: 1.98, l: 4.49, wb: 2.55, front: 0.41, shift: 0.18, turnInertia: 1.9, lock: 0.56, gripF: 1.05, gripR: 1.03, barF: 0.1, barR: 0.07, peakF: 0.15, peakR: 0.11, fallF: 1.45, fallR: 1.36, rwd: 1, power: 1.6, bias: 0.66, counter: 1, caster: 0.8, calm: 2.8, fin: 6, wide: 0.38, soft: 0.07, cda: 1.071, loose: 3, stats: { SPEED: 0.7391304347826088, LAUNCH: 0.55, GRIP: 0.55, SLIDE: 0.8725411558371821 },
  seat: { eye: [0.36, 0.945, 0.31], tip: 0.105, base: [0.72, -1.02], head: [1.058, -0.1], wb: 0.78, wt: 0.61, wheel: [0.36, 0.617, -0.14], tilt: 0.42, rim: 0.18, dy: -0.015, style: 'gt', cut: -1, roof: 1, sq: 0.45, hood: 0.98 } };
check('VESPERA 12 drives as the owner locked it: every number, where its wheels stand, and the seat', () => {
  const { cd, ...car } = CARS.vespera; /* worked out from the rest the first time it moves */ assert.deepEqual({ ...car, seat: SEATS.vespera }, DRIVE);
  const G = buildCar(SPECS.vespera, 1); assert.deepEqual(G.wheels.map((w) => w.map((x) => +x.toFixed(4))), [[-0.76, 0.316, -1.29, -1, 0.225, 0], [0.76, 0.316, -1.29, 1, 0.225, 0], [-0.8395, 0.331, 1.26, -1, 0.255, 0], [0.8395, 0.331, 1.26, 1, 0.255, 0]] /* tyres of the true size, 25 December */); assert.equal(+G.W.toFixed(4), 0.989);
});
// The bill as it stood before the redraws of 23 December (all of VESPERA 12, the front of TENRAI HX): a new look may cost up to 15 percent more, no further.
// Close by, TENRAI HX has since been given a body of its own and up to 60000 for it; from 0.6 down it keeps to the old bill
// VESPERA 12 got a tail with real openings in it, then a nose and lamps of the same kind: near by it too may go to 60000, far away the old limit stands
const BILL = { vespera: { 1: 52170, 0.75: 52170, 0.6: 16624, 0.5: 14954, 0.45: 14406, 0.3: 9060 }, tenrai: { 1: 52170, 0.75: 52170, 0.6: 18390, 0.5: 15144, 0.45: 14732, 0.3: 9338 } };
check('the two redrawn cars cost at most 15 percent more triangles than the ones they replaced, at any distance, and no more pieces', () => {
  /* the moving wing is a piece, and near by its legs are another. The wipers move too: one piece more, near by only (wipers.test.mjs) */ for (const [k, bill] of Object.entries(BILL)) for (const [q, was] of Object.entries(bill)) { const o = look(k, +q), now = o.tris; let parts = 0; o.v.root.traverse((m) => { if (m.isMesh && m.name !== 'wipers') parts++; }); say(k, q, now, 'was', was, 'pieces', parts); assert.ok(now <= was * (k === 'tenrai' && (q === '0.3' || +q > 0.7) ? 1.17 : 1.15) /* its new lamps, seen from afar too, and close by the driver's helmet */, `${k} ${q}: ${now}, was ${was}`); assert.ok(parts <= (+q > 0.7 ? 10 : 6) + (k === 'tenrai' ? (o.v.root.getObjectByName('legs') ? 2 : 1) : 0), `${k} ${q}: ${parts} pieces`); }
});
// what makes VESPERA 12 itself, measured on the finished shape and not on the numbers that drew it: from the side, from above, from behind
check('VESPERA 12 keeps its signature: five strakes, wide hips, a low flat nose, a blind across the tail, and the tyres standing free under a cut up bumper', () => {
  for (const d of ['near', 'far']) { const v = SHOW.vespera[d].v, side = shadow(v, -Math.PI / 2, 0, [], 1240), back = shadow(v, 0), at = (P, x, y) => P.slot[Math.round((y - 0.6) / 0.004 + P.H / 2) * P.W + Math.round(x / 0.004 + P.W / 2)], wide = (z) => { const y0 = Math.round((0.55 - 0.6) / 0.004 + side.H / 2); let m = 0; for (let y = y0 - 60; y < y0 + 60; y++) m = Math.max(m, side.depth[y * side.W + Math.round(-z / 0.004 + side.W / 2)]); return m; }, tall = (z) => { let y = side.H - 1; while (side.slot[y * side.W + Math.round(-z / 0.004 + side.W / 2)] < 0) y--; return (y - side.H / 2) * 0.004 + 0.6; };
    for (const z of [-0.5, 0, 0.5, 0.7]) { /* a strake = paint with black under it and over it */ let runs = 0, was = SLOT.PAINT, black = false; for (let y = 0.31; y < 0.76; y += 0.004) { const s = at(side, -z, y); if (s !== SLOT.PAINT && was === SLOT.PAINT) { if (black) runs++; black = true; } was = s; } say(d, z, 'strakes', runs); assert.ok(runs === 5, `${d}: ${runs} strakes at ${z}`); }
    assert.ok(wide(1.2) - wide(-0.6) > 0.06 /* true widths since 25 December: 1.98 m over the hips */, `the hips stand out ${(wide(1.2) - wide(-0.6)).toFixed(3)} beyond the door`); assert.ok(tall(-2.0) < 0.72 && tall(-1.3) < 0.82 /* a lamp lid stands at the first, the wing over the true tyre at the second */, `the nose is low: ${tall(-2.0).toFixed(3)}, ${tall(-1.3).toFixed(3)}`); assert.ok(tall(0.2) > 1.1 && tall(0.2) < 1.185, 'and so is the roof: 0.57 of the width, as in the photograph the tail was drawn from');
    assert.ok(tall(1.2) > tall(1.7) && tall(1.7) > tall(2.0) && tall(2.0) > 0.78 /* the true tail ends at 2.08 */, 'the sails run down to a cut off tail');
    let red = 0, paint = 0, amber = 0, clear = 0; for (let x = -0.85; x < 0.85; x += 0.01) for (let y = 0.555; y < 0.73; y += 0.004) { const s = at(back, x, y); red += s === SLOT.TAIL; amber += s === SLOT.BLUE; clear += s === SLOT.RIM; paint += s === SLOT.PAINT; } say(d, 'behind the blind: red', red, 'amber', amber, 'clear', clear); assert.ok(red > 700 && amber > 330 && clear > 120, `lamps behind the blind: red ${red}, amber ${amber}, clear ${clear}`); assert.equal(paint, 0, 'no paint in the blind'); for (const x of [-0.95, 0.95]) for (const y of [0.1, 0.17]) assert.equal(at(back, x, y), SLOT.RUBBER, `a tyre at ${x}, ${y}`); for (const x of [-0.522, -0.443, 0.443, 0.522]) assert.ok([SLOT.RUBBER, SLOT.TRIM].includes(at(back, x, 0.306)), 'a pipe is open'); for (const x of [-0.7, 0.7]) for (const y of [0.24, 0.3, 0.4, 0.5]) assert.equal(at(back, x, y), SLOT.PAINT, 'a plain painted panel under it'); }
});
check('VESPERA 12 shuts its lamps flush in the bonnet, and stands them up at night', () => {
  const L = U.uHeadI.value, v = createVehicle('vespera', LIVERIES[0], { q: 0.95 }), nose = () => { const p = shadow(v, -Math.PI / 2, 0, [], 1240); let y = p.H - 1; while (p.slot[y * p.W + Math.round(2.15 / 0.004 + p.W / 2)] < 0) y--; return (y - p.H / 2) * 0.004 + 0.6; };
  U.uHeadI.value = 0; v.pose(0, 0, 0, 0, 0); const shut = nose(), low = v.lamps.head[0][1]; assert.equal(v.lamps.halo, 0, 'a lamp shut in the bonnet throws no light over the nose'); U.uHeadI.value = 1; let n_ = 0; while (n_ < 120 && nose() < shut + 0.05) { for (let i = 0; i < 6; i++) v.air(20, 0, STEP); n_ += 6; } for (let i = 0; i < 90; i++) v.air(20, 0, STEP); const up = nose(); assert.ok(v.lamps.halo > 0.3, 'and has its glow when it stands'); U.uHeadI.value = 0; v.pose(0, 0, 0, 0, 0); const again = nose(); U.uHeadI.value = L;
  { const P = v.body?.geometry?.attributes.position || (() => { let g; v.root.traverse((m) => { if (!g && m.isMesh && m.geometry.attributes.position.updateRanges.length) g = m.geometry; }); return g.attributes.position; })(), was = P.array.slice(), sent = (i) => P.updateRanges.some((r) => i >= r.start && i < r.start + r.count); // what the card is told must be all that moved, on both sides
    P.clearUpdateRanges(); U.uHeadI.value = 1; for (let i = 0; i < 90; i++) v.air(20, 0, STEP); let moved = 0, left = 0, right = 0; for (let i = 0; i < was.length; i++) if (was[i] !== P.array[i]) { moved++; assert.ok(sent(i), 'a lid moved and the card was not told'); const x = P.array[i - i % 3]; if (x < 0) left++; else right++; } U.uHeadI.value = 0; v.pose(0, 0, 0, 0, 0); U.uHeadI.value = L; assert.ok(moved > 100 && left > 50 && right > 50, `${left} and ${right} points moved`); say('points moved', left, right); }
  say('shut', shut.toFixed(3), 'up', up.toFixed(3), 'after', n_); assert.ok(up - shut > 0.07 && up - shut < 0.13, `they rise ${(up - shut).toFixed(3)}`); assert.ok(n_ > 6 && n_ < 90, 'in a moment, not at once'); assert.ok(Math.abs(again - shut) < 0.005, 'and lie down again'); assert.ok(v.lamps.head[0][1] === low);
});
check('TENRAI HX is itself, near and far: a low nose with one pylon, a drop of glass far forward, a hollow flank with a mouth at its end, one round lamp a side in a dark tail', () => {
  const DARK = [SLOT.RUBBER, SLOT.TRIM];
  for (const d of ['near', 'far']) { const v = SHOW.tenrai[d].v, front = shadow(v, Math.PI), back = shadow(v, 0), side = shadow(v, -Math.PI / 2, 0, [], 1240), top = shadow(v, 0, Math.PI / 2, [], 720, 1240);
    const px = (P, x, y) => Math.round((y - 0.6) / 0.004 + P.H / 2) * P.W + Math.round(x / 0.004 + P.W / 2), at = (P, x, y) => P.slot[px(P, x, y)], wide = (y, z) => side.depth[px(side, -z, y)], tall = (z) => { let y = side.H - 1; while (side.slot[y * side.W + Math.round(-z / 0.004 + side.W / 2)] < 0) y--; return (y - side.H / 2) * 0.004 + 0.6; }, down = (x, z) => { const [X, Y] = top.put(x, 0.6, z); return top.slot[Math.round(Y) * top.W + Math.round(X)]; };
    const share = (P, x0, x1, y0, y1, is) => { let n_ = 0, all = 0; for (let x = x0; x < x1; x += 0.01) for (let y = y0; y < y1; y += 0.01) { all++; n_ += is.includes(at(P, x, y)); } return n_ / all; };
    // the line of it: everything low in front, the roof far forward, a long fall to a tail that stands high
    say(d, 'heights', [-2.2, -1.9, -1.175, 0.1, 1.1, 1.8, 2.2].map((z) => tall(z).toFixed(2)).join(' ')); assert.ok(tall(-2.2) < 0.49 && tall(-1.9) < 0.6 && tall(-1.175) < 0.8, 'the nose is low, the front wings are high'); let peak = 0, best = 0; for (let z = -1.2; z < 1.6; z += 0.02) if (tall(z) > best) { best = tall(z); peak = z; } assert.ok(best > 1.08 && best < 1.14 && peak < 0.3, `the roof stands ${best.toFixed(2)} at ${peak.toFixed(2)}`); assert.ok(tall(2.2) > 0.78 && tall(2.2) < 0.9, 'a high tail');
    // the mouth: dark right and left of one pylon in the body's colour, over a wing in the same
    for (const s of [-1, 1]) assert.ok(share(front, s > 0 ? 0.1 : -0.42, s > 0 ? 0.42 : -0.1, 0.22, 0.34, DARK) > 0.95, 'the mouth is dark'); assert.equal(at(front, 0, 0.28), SLOT.PAINT, 'one pylon'); assert.equal(at(front, 0.3, 0.17), SLOT.PAINT, 'a wing across the foot of it'); for (const s of [-1, 1]) assert.ok(DARK.includes(at(front, s * 0.6, 0.25)), 'a duct at each corner');
    for (const x of [-0.1, 0, 0.1]) { assert.ok(DARK.includes(down(x, -1.96)), `the way out over the bonnet at ${x}`); assert.equal(down(x, -2.1), SLOT.PAINT, 'closed in front of it'); }
    // the flank is hollowed out over one ridge, and ends in a mouth
    assert.ok(wide(0.27, -0.1) - wide(0.5, -0.1) > 0.07, `the hollow is ${(wide(0.27, -0.1) - wide(0.5, -0.1)).toFixed(3)} deep`); assert.equal(at(side, 0.1, 0.5), SLOT.PAINT); assert.ok(DARK.includes(at(side, -0.45, 0.5)), 'the mouth'); assert.ok(wide(0.62, 1.05) > wide(0.62, 0) + 0.02, 'the hip stands out behind it');
    // the tail: a lamp a side and nothing red between them but the fog lamp, dark from pipe to pipe
    for (const s of [-1, 1]) { let red = 0; for (let x = 0.65; x < 0.87; x += 0.004) for (let y = 0.6; y < 0.8; y += 0.004) red += [SLOT.TAIL, SLOT.RED].includes(at(back, s * x, y)); assert.ok(red > 350, `the round lamp: ${red}`); } assert.equal(share(back, -0.55, 0.55, 0.4, 0.8, [SLOT.TAIL]), 0, 'no band of light across'); for (const s of [-1, 1]) assert.ok(share(back, s > 0 ? 0.2 : -0.5, s > 0 ? 0.5 : -0.2, 0.43, 0.62, DARK) > 0.9, 'the tail is open and dark'); assert.equal(at(back, 0, 0.74), SLOT.PAINT, 'under a lip in the body\'s colour'); }
});
// SKADI V8, measured on the finished shape: near and far, so it is itself in a race as well as in the garage
check('SKADI V8 is one drop of glass on a low, short body: no painted pillar in the visor, the roof floating on black, one line down to the tail', () => {
  const DARK = [SLOT.RUBBER, SLOT.TRIM];
  for (const d of ['near', 'far']) { const v = SHOW.skadi[d].v, G = SHOW.skadi[d], side = shadow(v, -Math.PI / 2, 0, [], 1240), front = shadow(v, Math.PI), back = shadow(v, 0), top = shadow(v, 0, Math.PI / 2, [], 720, 1240);
    const px = (P, x, y) => Math.round((y - 0.6) / 0.004 + P.H / 2) * P.W + Math.round(x / 0.004 + P.W / 2), at = (P, x, y) => P.slot[px(P, x, y)], tall = (z) => { let y = side.H - 1; while (side.slot[y * side.W + Math.round(-z / 0.004 + side.W / 2)] < 0) y--; return (y - side.H / 2) * 0.004 + 0.6; }, wide = (y, z) => side.depth[px(side, -z, y)];
    // proportion: length, height, the cabin well forward, hardly anything in front of the wheel
    assert.ok(G.box[5] - G.box[2] < 4.6 && G.box[4] < 1.17, `${d}: ${(G.box[5] - G.box[2]).toFixed(2)} long, ${G.box[4].toFixed(2)} high`); assert.ok(SPECS.skadi.zf - SPECS.skadi.arch - G.box[2] < 0.6, 'almost no overhang in front');
    let peak = -9, best = 0; for (let z = -1.2; z < 1.6; z += 0.02) if (tall(z) > best) { best = tall(z); peak = z; } assert.ok(peak < 0.45, `the highest point is forward: ${peak}`); for (let z = 0.5, was = tall(0.4); z < 1.7; z += 0.1) { const y = tall(z); assert.ok(y < was + 0.002 && was - y < 0.05, `${d}: a step in the line at ${z.toFixed(1)}`); was = y; }
    // the visor from the front: no paint between the roof and the bonnet, from pillar to pillar
    let paint = 0; for (let x = -0.5; x <= 0.5; x += 0.02) for (let y = 0.82; y < 0.96; y += 0.01) if (at(front, x, y) === SLOT.PAINT) { const p = front.depth[px(front, x, y)]; if (p > 0.35) paint++; } assert.equal(paint, 0, `${d}: paint in the visor`);
    const seen = (x, z) => { const p = top.put(x, 0.6, z); return top.slot[Math.round(p[1]) * top.W + Math.round(p[0])]; }; assert.equal(seen(0, 0.2), SLOT.PAINT, 'a roof panel'); for (const z of [-0.18, 0.57]) assert.ok(DARK.includes(seen(0, z)), `${d}: and black before and behind it, at ${z}`);
    // the flank: the skin sinks from the door on, and the wing stands over the end of it. Air in at the front, out through the bonnet, the arches and the tail
    assert.ok(wide(0.5, -0.3) - wide(0.5, 0.45) > 0.03, `${d}: the door leads it in`); assert.ok(DARK.includes(at(side, -0.55, 0.5)), 'the intake is open'); assert.ok(wide(0.5, 0.8) - wide(0.5, 0.6) > 0.12, `${d}: and the edge of the wing stands over it: ${(wide(0.5, 0.8) - wide(0.5, 0.6)).toFixed(3)}`); assert.ok(DARK.includes(at(side, -0.8, 0.5)), `${d}: the black sweep runs on to the wheel`);
    for (const x of [-0.45, -0.3, 0, 0.3, 0.45]) assert.ok(DARK.includes(at(front, x, 0.12)), `${d}: the mouth at ${x}`); for (const x of [-0.72, -0.69, -0.66, 0.66, 0.69, 0.72]) for (const y of [0.27, 0.29]) assert.ok(DARK.includes(at(front, x, y)), `${d}: paint in the corner duct at ${x}, ${y}`); assert.ok(DARK.includes(seen(0, -1.4)), `${d}: the slot in the middle of the bonnet`); for (const x of [-0.25, 0.25]) assert.equal(seen(x, -1.5), SLOT.PAINT);
    // the lamps: in front only in the two almonds, behind one ring a side in a black band
    let red = [0, 0], stray = 0; for (let x = -0.95; x < 0.95; x += 0.006) for (let y = 0.4; y < 0.9; y += 0.006) if (at(back, x, y) === SLOT.TAIL) { if (Math.abs(x) > 0.3 && y > 0.58 && y < 0.8) red[x > 0 ? 1 : 0]++; else stray++; } say(d, 'red', red, 'stray', stray, 'peak', peak.toFixed(2)); assert.ok(red[0] > 40 && Math.abs(red[0] - red[1]) < red[0] * 0.2 && !stray); for (const x of [-0.25, 0.25]) assert.ok(DARK.includes(at(back, x, 0.68)), 'in a black band');
    assert.ok(v.wheels.every((w) => w.front || w.tw > v.wheels.find((q) => q.front).tw + 0.05), 'wider wheels at the back'); }
});
check('SKADI V8 costs no more than the heaviest of the cars that were there, at any distance, and no more pieces', () => {
  for (const q of [1, 0.75, 0.6, 0.5, 0.45, 0.3]) { const o = look('skadi', q), most = Math.max(...['wedge', 'yoru', 'vespera', 'tenrai', 'ryusei'].map((k) => look(k, q).tris)); let parts = 0; o.v.root.traverse((m) => { if (m.isMesh && m.name !== 'wipers') parts++; }); say(q, o.tris, 'of', most, 'pieces', parts); assert.ok(o.tris <= most, `${q}: ${o.tris} of ${most}`); assert.ok(parts <= (q > 0.7 ? 10 : 6), `${q}: ${parts} pieces`); }
});
check('a saved game with a car that has left opens on another, and its laps and ghosts go along', () => {
  const box = new Map(), was = globalThis.localStorage; globalThis.localStorage = { get length() { return box.size; }, key: (i) => [...box.keys()][i], getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  const put = (k, v) => box.set(`nc2:${k}`, JSON.stringify(v)); put('redline', { v: 2, car: 'hibari', livery: 3 }); put('best:rl:lap:hibari', { t: 100, splits: [1] }); put('best:rl:lap:yoru', { t: 101 }); put('best:rl:ghost2:tokyo:hibari', { t: 180, rec: [1, 2] }); put('best:rl:lap:suzuka:hibari', { t: 110 }); put('best:rl:lap:suzuka:yoru', { t: 105 });
  const { getRaceConfig, getBestBy } = STORE, c = getRaceConfig(); assert.equal(c.car, 'yoru'); assert.equal(c.livery, 3); assert.deepEqual([getBestBy('rl:lap:yoru').t, getBestBy('rl:ghost2:tokyo:yoru').rec.length, getBestBy('rl:lap:suzuka:yoru').t], [100, 2, 105]); assert.ok(![...box.keys()].some((k) => k.includes('hibari')), 'nothing left behind'); put('redline', { v: 2, car: 'nobody' }); assert.equal(getRaceConfig().car, 'wedge'); globalThis.localStorage = was;
});
check('a saved game with the twin that has left opens on the four in its place: the choice and the paint go along, the laps stay as they were and count for nobody', () => {
  const box = new Map(), was = globalThis.localStorage; globalThis.localStorage = { get length() { return box.size; }, key: (i) => [...box.keys()][i], getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  const put = (k, v) => box.set(`nc2:${k}`, JSON.stringify(v)); put('redline', { v: 2, car: 'kolben', livery: 2 }); put('rl:bike', 'kolben'); put('best:rl:lap:kolben', { t: 90 }); put('best:rl:ghost2:tokyo:kolben', { t: 170, rec: [1] });
  const { getRaceConfig, getBestBy } = STORE, c = getRaceConfig(); assert.equal(c.car, 'diva'); assert.equal(c.livery, 2); assert.ok(!getBestBy('rl:lap:diva') && !getBestBy('rl:ghost2:tokyo:diva'), 'a slower machine holds no record of the new one'); assert.equal(getBestBy('rl:lap:kolben').t, 90); globalThis.localStorage = was;
  assert.equal(rideIn('brawl', 'wedge', 'kolben'), 'diva'); assert.equal(rideIn('sprint', 'kolben', null), 'diva'); assert.equal(rideIn('brawl', 'wedge', 'nobody'), 'bike');
});
check('the four in a row stands in its maker\'s red and silver, not in the dark red of the others, on the bike and on the chip alike; any other paint is everybody\'s', () => {
  const own = coatOf({ car: 'diva' }), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), [r, g, b] = hex(own.body); assert.ok(r > 205 && g < 50 && b < 50, own.body); assert.ok(Math.min(...hex(own.stripe)) > 180); assert.equal(own.name, LIVERIES[3].name); assert.equal(paintFor({ car: 'diva' }).body, own.body);
  assert.equal(paintFor({ car: 'veleno' }).body, LIVERIES[3].body); assert.equal(paintFor({ car: 'diva', livery: 3 }).body, own.body); for (const i of [0, 1, 2]) assert.equal(paintFor({ car: 'diva', livery: i, painted: true }).body, LIVERIES[i].body);
});
// ALISEO V6, the open one: sky over the seats until it rains, and then a roof that costs no more pieces
check('ALISEO V6 is open: sky over both seats and the driver in plain view, a hard roof for rain, and the engine under glass', () => {
  for (const d of ['near', 'far']) { const v = SHOW.aliseo[d].v, G = v.body.children[0].geometry;
    assert.equal(v.closed, false); const open = G.drawRange.count; assert.ok(open < G.index.count && open > G.index.count * 0.9, `${d}: ${open} of ${G.index.count}`); v.roof(true); assert.ok(G.drawRange.count > open); assert.equal(v.closed, true); v.roof(false); assert.equal(G.drawRange.count, open); }
  const last = SHOW.aliseo.near.v.body.children[0].geometry, P = last.attributes.position, I = last.index.array; let low = 9; for (let i = last.drawRange.count; i < I.length; i++) low = Math.min(low, P.getY(I[i])); assert.ok(low > 0.92 /* its edge comes down from the pillar to the hoop */, `a piece of the roof hangs at ${low}`); for (let i = 0; i < last.drawRange.count; i += 3) { const c = [0, 1, 2].map((j) => I[i + j]), y = Math.min(...c.map((q) => P.getY(q))), z = c.map((q) => P.getZ(q)), x = c.map((q) => Math.abs(P.getX(q))); if (y > 1.12 && Math.min(...z) > 0 && Math.max(...z) < 0.45 && Math.max(...x) < 0.5) assert.fail(`something stands over the seats at ${y}`); }
});
check('a car made a panel at a time, behind the menu, is the same car to the last point', () => {
  for (const [k, q] of [['wedge', 0.55], ['tenrai', 0.95]]) { let n = 0; for (const _ of shapes(k, q)) { void _; n++; } assert.ok(n > 40, `${k} in ${n} pieces`);
    const a = createVehicle(k, LIVERIES[0], { q }).body.children[0].geometry, b = buildCar(SPECS[k], q).body; for (const n_ of ['position', 'normal', 'aS']) assert.deepEqual(a.attributes[n_].array, b.attributes[n_].array); assert.deepEqual(a.index.array, b.index.array); }
});
check('the black panels at the back lie on the paint, whole: no scraps of body colour come through', () => {
  const torn = []; for (const k of NEW) for (const d of ['near', 'far']) { const bits = scraps(shadow(SHOW[k][d].v, 0), SLOT.PAINT, SPECS[k].L / 2 - 0.02, 90, k === 'aliseo' ? 0.024 : 0 /* the paint between its two stripes */); if (bits.length) torn.push(`${k} ${d}: ${bits}`); } say('scraps', torn.join('; ') || 'none'); assert.deepEqual(torn, []);
});
// a hit is bad when it is nothing at all, or paint, seat or metal more than a hand's width in: nearer than that is the arch's own edge
check('nobody can see into a car through its wheel arches', () => {
  const open = []; for (const k of Object.keys(SHOW)) for (const d of ['near', 'far']) for (const yaw of [-Math.PI / 2 - 0.8, -Math.PI / 2, -Math.PI / 2 + 0.8]) for (const pitch of [0, -0.1]) { const v = SHOW[k][d].v, s = SPECS[k], hubs = []; for (const w of v.wheels) w.hub.traverse((m) => hubs.push(m)); const pic = shadow(v, yaw, pitch, hubs); let bad = 0, n_ = 0; const what = new Set();
    for (const w of v.wheels.filter((q) => q.sg > 0)) { const A = (w.front ? s.arch : s.archR || s.arch) - 0.02, z0 = w.hub.position.z, x = w.hub.position.x + w.tw / 2; for (let a = 0.05; a < Math.PI; a += 0.1) for (let r = 0.12; r < 1; r += 0.12) { const [X, Y, Z] = pic.put(x, w.y + Math.sin(a) * A * r, z0 + Math.cos(a) * A * r), i = Math.round(Y) * pic.W + Math.round(X); if (pic.depth[i] > Z) continue; n_++; if (![SLOT.RUBBER, SLOT.TRIM].includes(pic.slot[i]) && (pic.slot[i] < 0 || Z - pic.depth[i] > 0.25)) { bad++; what.add(pic.slot[i]); } } }
    assert.ok(n_ > 100); if (bad > n_ * 0.006) open.push(`${k} ${d} ${yaw.toFixed(1)} ${pitch}: ${bad} of ${n_}, slots ${[...what]}`); } say('open arches', open.join('; ') || 'none'); assert.deepEqual(open, []);
});
check('every car is sound: no broken points, nothing under the road, as big as the game thinks it is', () => {
  for (const k of NEW) for (const [d, o] of Object.entries(SHOW[k])) { const [x0, y0, z0, x1, y1, z1] = o.box; say(k, d, `${o.tris} triangles, ${(x1 - x0).toFixed(2)} x ${(z1 - z0).toFixed(2)} x ${y1.toFixed(2)}`);
    assert.equal(o.bad, 0, `${k} ${d} has ${o.bad} broken numbers`); assert.ok(y0 > -0.06, `${k} ${d} goes ${y0} into the road`); assert.ok(y1 < 1.6 && y1 > 1, `${k} is ${y1} tall`);
    assert.ok(z1 - z0 > CARS[k].l - 0.15 && z1 - z0 < CARS[k].l + 0.35, `${k} is ${z1 - z0} long, the game says ${CARS[k].l}`); assert.ok(Math.abs(x0 + x1) < 0.12, `${k} is lopsided: ${x0} to ${x1}`); }
});
check('the triangle bill: up to 1.6 of the first cars close by, 1.4 at a distance', () => {
  for (const [d, k] of [['near', 1.6], ['far', 1.4]]) { const was = Math.max(SHOW.wedge[d].tris, SHOW.yoru[d].tris); for (const c of NEW) assert.ok(SHOW[c][d].tris < ((c === 'tenrai' || c === 'aliseo') && d === 'near' ? 61500 /* with a driver in a real helmet */ : was * k), `${c} ${d}: ${SHOW[c][d].tris} against ${was}`); }
});
check('every vehicle in the garage has a shape and a seat the cabin can use', () => {
  for (const k of Object.keys(CARS)) { const s = SEATS[k]; assert.ok(s, `${k} has no seat`); for (const f of s.bike ? ['eye'] : ['eye', 'base', 'head', 'wheel']) assert.ok(s[f].every(Number.isFinite), `${k} ${f}`); }
  for (const k of NEW) { const s = SEATS[k]; assert.ok(SPECS[k]); assert.equal(s.eye[0], s.wheel[0], `${k}: the driver sits beside the wheel`); assert.ok(s.eye[1] > s.wheel[1] + 0.2 && s.eye[2] - s.wheel[2] > 0.3 && s.eye[2] - s.wheel[2] < 0.6, `${k}: arms`); assert.ok(s.eye[1] < SHOW[k].near.box[4] - 0.08, `${k}: head through the roof`); }
});
// THE WING OF TENRAI, as it was measured on photographs and on a kit true to scale (December 2026): 1.33 m wide, 0.32 m deep in the middle and 0.18 at the ends, the band under the slot between the lamps.
// All the way up its lip stands 0.12 m higher in the middle and 0.075 at the ends, about 30 degrees steeper. It used to be a plate on two posts that stood up by 56 degrees: the real one never does that
const points = (o) => { const out = []; o.updateWorldMatrix(true, true); for (const m of o.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); } return out; };
const blow = (v, V, b, n = 240) => { for (let i = 0; i < n; i++) v.air(V, b, STEP); };
check('the wing of TENRAI has the size, the place and the way up of the real one, near and far', () => {
  for (const q of [1, 0.6, 0.45, 0.3]) { const v = createVehicle('tenrai', LIVERIES[0], { q }), rest = points(v.wing), skin = rest.map((p, i) => [p, i]).filter(([p]) => p.z > 1.965 && p.y > 0.637), about = (is, want, by, what) => assert.ok(Math.abs(is - want) <= by, `${q}: ${what} ${is.toFixed(3)}, wanted ${want}`);
    const lip = (x) => skin.filter(([p]) => Math.abs(p.x - x) < 0.02).reduce((a, b) => (b[0].z > a[0].z ? b : a)), wide = Math.max(...rest.map((p) => p.x)) * 2, deep = (x) => { const z = skin.filter(([p]) => Math.abs(p.x - x) < 0.02).map(([p]) => p.z); return Math.max(...z) - Math.min(...z); };
    about(wide, 1.33, 0.05, 'width'); about(wide / 1.992, 0.667, 0.025, 'share of the car'); const e = wide / 2; about(deep(0), 0.32, 0.015, 'depth'); about(deep(e), 0.18, 0.015, 'depth at the ends'); about(lip(0)[0].z - lip(e)[0].z, 0.13, 0.02, 'bow of the lip');
    const [mid, end] = [lip(0)[1], lip(e)[1]], up = (V, b) => { blow(v, V, b); const now = points(v.wing); return [now[mid].y - rest[mid].y, now[end].y - rest[end].y, -v.wing.rotation.x * DEG]; };
    const slow = up(12, 0), fast = up(40, 0), flat = up(90, 0), stop = up(60, 1), back = up(0, 0); say(q, 'wing', wide.toFixed(3), deep(0).toFixed(3), deep(e).toFixed(3), fast.map((x) => x.toFixed(3)).join(' '), stop.map((x) => x.toFixed(3)).join(' '));
    assert.ok(Math.abs(slow[0]) < 1e-3, 'at rest up to 14 m/s'); assert.ok(fast[0] > 0.05 && fast[0] < 0.09 && fast[2] > 8, `raised at speed: ${fast}`); assert.ok(flat[0] < fast[0] * 0.5, 'flat out it lies down again'); about(stop[0], 0.12, 0.007, 'rise'); about(stop[1], 0.075, 0.009, 'rise at the ends'); about(stop[2], 31, 3, 'tilt'); assert.ok(stop[0] > fast[0] + 0.03 && stop[2] > fast[2] + 10, 'higher and steeper under the brakes'); assert.ok(Math.abs(back[0]) < 1e-3); }
});
check('it moves smoothly and quickly, whatever the frames are', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) { const v = createVehicle('tenrai', LIVERIES[0], { q: 0.3 }); let t = 0, was = 0, speed = 0, done = 0; for (; t < 1; t += dt) { v.air(50, 1, dt); const a = -v.wing.rotation.x; assert.ok(a >= was - 1e-6, 'it goes one way'); const now = (a - was) / dt; assert.ok(Math.abs(now - speed) < 170 * dt, 'no jerk'); speed = now; was = a; if (!done && a * DEG > 27.5) done = t + dt; } assert.ok(done > 0.15 && done < 0.45, `up in ${done.toFixed(2)} s at ${(1 / dt).toFixed(0)} frames`); v.air(0, 0, 5); assert.ok(Math.abs(v.wing.rotation.x) < 1e-3, 'one long frame does not throw it'); }
});
check('nothing of the wing goes through anything on its way: deck, lamps, post, mesh', () => {
  const tris = (m) => { m.updateWorldMatrix(true, false); const p = m.geometry.attributes.position, I = m.geometry.index.array, P = [], out = []; for (let i = 0; i < p.count; i++) P.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); for (let i = 0; i < I.length; i += 3) { const t = [P[I[i]], P[I[i + 1]], P[I[i + 2]]]; out.push({ t, b: new THREE.Box3().setFromPoints(t) }); } return out; };
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), d = new THREE.Vector3(), through = (a, b, t) => { d.subVectors(b, a); const l = d.length(); if (l < 1e-6) return false; ray.set(a, d.divideScalar(l)); const p = ray.intersectTriangle(t[0], t[1], t[2], false, hit); return !!p && hit.distanceTo(a) < l; };
  for (const q of [1, 0.6, 0.45, 0.3]) { const v = createVehicle('tenrai', LIVERIES[0], { q }), at = new THREE.Box3(new THREE.Vector3(-0.02, 0.4, 1.85), new THREE.Vector3(0.72, 0.95, 2.4)), body = tris(v.root.children[0].children[0]).filter((t) => t.b.intersectsBox(at)); assert.ok(body.length > 300, 'the tail');
    let found = 0; for (const [V, b, n] of [[0, 0, 1], [30, 0, 60], [60, 1, 60], [0, 0, 80]]) for (let i = 0; i < n; i++) { v.air(V, b, 1 / 60); if (i % 5 && i < n - 1) continue; for (const w of tris(v.wing.children[0])) if (w.b.max.x > 0) for (const o of body) if (w.b.intersectsBox(o.b)) for (let e = 0; e < 3; e++) if (through(w.t[e], w.t[(e + 1) % 3], o.t) || through(o.t[e], o.t[(e + 1) % 3], w.t)) { if (!found++) say(q, V, b, i, hit.toArray().map((x) => x.toFixed(3)).join(' ')); } }
    assert.equal(found, 0, `${q}: the wing touches the body`); }
});
check('a crash is a few numbers on this one car: the shape all of its kind share is never touched, and a new car has none of it (more in damage.test.mjs)', () => {
  for (const k of ['wedge', 'yoru', ...NEW]) {
    const v = createVehicle(k, LIVERIES[0], { q: 1 }), w = createVehicle(k, LIVERIES[0], { q: 1 }), base = v.whole.attributes.position.array, was = base.slice(), nose = { x: 0.3, y: 0.52, z: -v.L / 2 }, U = v.mat.uniforms, skin = v.body.children.find((m) => m.geometry === v.whole);
    assert.ok(skin && !v.dent(nose, { x: 0, y: 0, z: 1 }, 0.01), `${k}: a scrape leaves a dent`); assert.ok(v.dent(nose, { x: 0, y: 0, z: 1 }, 0.17)); assert.ok(v.dents.length && U.uHurt.value === 2 && skin.geometry !== v.whole, `${k}: nothing happened`);
    assert.ok(!w.dents.length && w.mat.uniforms.uHurt.value === 0 && w.body.children.some((m) => m.geometry === w.whole), `${k}: every car of this kind is dented`); assert.deepEqual(base, was); v.heal(); assert.ok(skin.geometry === v.whole && !v.dents.length && U.uHurt.value === 0, `${k}: it is not whole again`); v.dispose(); w.dispose();
  }
});
check('each one drives like itself', () => {
  const roll = (k, V) => { const b = freshBody(CARS[k]); b.V = V; b.throttle = 0.4; while (b.gear < gearsOf(CARS[k]) && V > gearTop(CARS[k], b.gear) * 0.95) b.gear++; return b; };
  const run = (k, V, T, f) => { const b = roll(k, V); let slide = 0; for (let t = 0; t < T; t += STEP) { stepBody(b, press(f(t)), env, STEP, {}); slide = Math.max(slide, Math.abs(b.beta) * DEG); } return { V: b.V, slide }; };
  const M = {}; for (const k of NEW) M[k] = { launch: run(k, 0, 1, () => ({ throttle: 1 })).V, two: run(k, 0, 4, () => ({ throttle: 1 })).V, top: run(k, 40, 30, () => ({ throttle: 1 })).V * 3.6, lift: run(k, 35, 2, (t) => ({ steer: 1, throttle: t < 0.8 ? 0.5 : 0 })).slide, power: run(k, 25, 3, () => ({ steer: 1, throttle: 1 })).slide }, say(k, JSON.stringify(M[k], (q, v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
  // all of one class since 24 December: nobody is left standing at the lights, and how the shove arrives is what differs
  assert.ok(NEW.every((k) => Math.abs(M[k].launch - M.tenrai.launch) < 2.2 && Math.abs(M[k].two - M.tenrai.two) < 7), 'one of them is left behind'); const foot = (k) => { const b = roll(k, 30); b.throttle = 0; for (let t = 0; t < 1; t += STEP) stepBody(b, press({}), env, STEP, {}); const v0 = b.V; let v1; for (let t = 0; t < 1.5; t += STEP) { stepBody(b, press({ throttle: 1 }), env, STEP, {}); if (t < 0.4) v1 = b.V; } return (v1 - v0) / 0.4 / ((b.V - v1) / 1.1); };
  say('the first 0.4 s of full throttle against the second after', NEW.map((k) => `${k} ${foot(k).toFixed(2)}`).join('  ')); assert.ok(foot('ryusei') < foot('tenrai') * 0.85 && foot('ryusei') < foot('yoru') * 0.9, 'the turbos arrive late');
  for (const [k, c] of Object.entries(CARS)) if (k !== 'skadi' && !c.bike) assert.ok(run(k, 40, 30, () => ({ throttle: 1 })).V * 3.6 < M.skadi.top - 5, `${k} is as fast as the northern one`);
  assert.ok(M.skadi.two / M.skadi.launch > M.tenrai.two / M.tenrai.launch, 'it builds first, and then it shoves'); const out = (k, throttle, tc) => { const b = roll(k, 12); let slide = 0; for (let t = 0; t < 3; t += STEP) { stepBody(b, press({ steer: 1, throttle }), { ...env, tc }, STEP, {}); slide = Math.max(slide, Math.abs(b.beta) * DEG); } return slide; }; say('out of a slow corner with the electronics off, flat and on half', NEW.map((k) => `${k} ${out(k, 1, false).toFixed(1)} ${out(k, 0.5, false).toFixed(1)}`).join('  '));
  // since 27 December the tail only goes when it is asked to (grip.test.mjs): the careful right foot is for those who switch the electronics off
  assert.ok(out('skadi', 1) < 6 && out('skadi', 1, false) > 6 && out('skadi', 1, false) < 45 && out('skadi', 0.5, false) < out('skadi', 1, false) - 2, 'out of a slow one it wants a careful right foot, and thanks you for it'); assert.ok(gripAt(CARS.skadi, 70, env) - gripAt(CARS.skadi, 0, env) > 1.6 * (gripAt(CARS.vespera, 70, env) - gripAt(CARS.vespera, 0, env)), 'the air holds it down'); assert.ok(M.vespera.lift > 1.6 * M.tenrai.lift && NEW.every((k) => M[k].lift < 14), 'lift in the wedge and the tail moves most, and nobody is thrown off for it');
});
// The owner's order of 24 December: level the cars. Which one you like is a matter of taste, on every map and with either pair of hands; none of them is a wrong choice
check('all of them are level: on a lap, nobody is more than 6 percent away from the middle of the field', () => {
  for (const map of ['kite', 'tokyo']) for (const [who, drive] of [['expert', (m, c) => lap(m, c, EXPERT)], ['keys', keysLap]]) {
    const t = Object.fromEntries(Object.keys(CARS).map((c) => [c, drive(map, c)])), all = Object.values(t).sort((a, b) => a - b), mid = all[all.length >> 1]; say(map, who, Object.entries(t).map(([c, v]) => `${c} ${v.toFixed(1)}`).join('  '));
    for (const [c, v] of Object.entries(t)) assert.ok(Math.abs(v / mid - 1) < 0.06, `${map}, ${who}, ${c}: ${v.toFixed(1)} against ${mid.toFixed(1)}`);
  }
});
check('no car sinks into the road: under the hardest brakes, in the hardest bend and over the worst bump its lowest part stays above it', () => {
  const p = new THREE.Vector3(); for (const k of Object.keys(CARS)) { if (CARS[k].bike) continue; const v = SHOW[k]?.near.v || createVehicle(k, LIVERIES[0], { q: 1 }), P = v.whole.attributes.position.array, body = v.root.children.find((o) => o.children.some((m) => m.geometry === v.whole)); let low = 9;
    for (const nod of [-0.12, -0.05, 0, 0.05, 0.12]) for (const roll of [-0.14, -0.05, 0, 0.05, 0.14]) for (const sink of [-0.09, 0, 0.05]) { v.pose(nod, roll, sink, 0, 0); body.updateMatrix(); for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0.5) low = Math.min(low, p.fromArray(P, i).applyMatrix4(body.matrix).y); }
    v.pose(0, 0, 0, 0, 0); say(k, (low * 100).toFixed(1), 'cm'); assert.ok(low > 0.015, `${k}: ${(low * 100).toFixed(1)} cm`); }
});
console.log(`\nCARS: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
