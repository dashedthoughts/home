// The liveries: each one draws on every car, on both sides, has a name, and old saved garages still open.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import { ATLAS, ART, drawWrap } from '../src/game/render/liveries.js';
import { MARKS } from '../src/game/render/sponsors.js';
import { WRAPS, LIVERIES, CARS, DEFAULT_CONFIG, paintFor, wrapOf, isPale, GONE } from '../src/game/config.js';

// a sheet of paper that only remembers where the pen has been
globalThis.Path2D = class { constructor(d) { assert.ok(/^M/.test(d)); } };
function paper(w, h) {
  let m = [1, 0, 0, 1, 0, 0], clip = null, stack = [], pts = [];
  const bad = (a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('a number that is not one'); };
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const at = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], marks = {}, cols = new Set();
  const ink = (what) => { if (what === 'stroke') cols.add(String(c.strokeStyle)); else cols.add(String(c.fillStyle)); const k = clip ? clip.join() : 'none'; (marks[k] ||= 0); const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]); if (!clip || (Math.max(...X) >= clip[0] && Math.min(...X) <= clip[0] + clip[2] && Math.max(...Y) >= clip[1] && Math.min(...Y) <= clip[1] + clip[3])) marks[k] += pts.length; }; // counted in points: a whole name is one stroke of the pen
  const c = { canvas: { width: w, height: h }, marks, cols, fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1,
    save() { stack.push([m, clip]); }, restore() { assert.ok(stack.length, 'restore without save'); [m, clip] = stack.pop(); }, depth: () => stack.length,
    setTransform(...a) { bad(a); m = a; }, transform(...a) { bad(a); m = mul(m, a); }, translate(x, y) { bad([x, y]); m = mul(m, [1, 0, 0, 1, x, y]); }, scale(x, y) { bad([x, y]); m = mul(m, [x, 0, 0, y, 0, 0]); }, rotate(a) { bad([a]); m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    beginPath() { pts = []; }, closePath() {}, clip() { if (!clip && pts.box) clip = pts.box; }, rect(x, y, a, b) { bad([x, y, a, b]); pts = [at(x, y), at(x + a, y + b)]; if (m[1] === 0) pts.box = [...at(x, y), a * m[0], b * m[3]]; },
    moveTo(x, y) { bad([x, y]); pts.push(at(x, y)); }, lineTo(x, y) { bad([x, y]); pts.push(at(x, y)); }, quadraticCurveTo(...a) { bad(a); pts.push(at(a[2], a[3])); }, bezierCurveTo(...a) { bad(a); pts.push(at(a[4], a[5])); },
    arc(x, y, r) { bad([x, y, r]); assert.ok(r >= 0, 'a circle turned inside out'); pts.push(at(x, y)); }, ellipse(x, y, a, b) { bad([x, y, a, b]); assert.ok(a >= 0 && b >= 0, 'an oval turned inside out'); pts.push(at(x, y)); },
    fill() { ink('fill'); }, stroke() { ink('stroke'); }, clearRect() {}, drawImage() {},
    fillRect(x, y, a, b) { bad([x, y, a, b]); pts = [at(x, y), at(x + a, y + b)]; ink('fill'); }, strokeRect(x, y, a, b) { bad([x, y, a, b]); pts = [at(x, y), at(x + a, y + b)]; ink('stroke'); }, createLinearGradient: () => ({ addColorStop() {} }) };
  return c;
}

// the measure of each real car. three.js comes along in the bundle, no screen is needed for the shapes
const dir = fs.mkdtempSync('.liveries-'), out = `${dir}/v.mjs`;
await esbuild.build({ stdin: { contents: "export { createVehicle, measure, shellOf, buildCar, SPECS } from './src/game/render/vehicles.js'; export { bannerOf, headOf } from './src/game/render/banner.js';", resolveDir: process.cwd(), loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { createVehicle, measure, shellOf, buildCar, SPECS, bannerOf, headOf } = await import(pathToFileURL(out).href); fs.rmSync(dir, { recursive: true });

const A = ATLAS, SIDES = { left: [0, A.left, A.W, A.right - 1], right: [0, A.right, A.W, A.right - 1], top: [0, A.top, A.W, 2 * A.HW * A.K], front: [0, A.face, A.rear, A.HF * A.KF], back: [A.rear, A.face, 2 * A.HW * A.KB, A.HF * A.KB] };
{ const b = Object.values(SIDES); for (const [i, p] of b.entries()) { assert.ok(p[0] + p[2] <= A.W + 1 && p[1] + p[3] <= A.H + 1, 'a view hangs over the edge of the sheet'); for (const q of b.slice(i + 1)) assert.ok(p[0] + p[2] <= q[0] + 1 || q[0] + q[2] <= p[0] + 1 || p[1] + p[3] <= q[1] + 1 || q[1] + q[3] <= p[1] + 1, 'two views on top of each other'); } }

const cars = Object.keys(CARS).map((k) => { const v = createVehicle(k, paintFor({ livery: 0 }), { q: 1 }), M = measure(k, CARS[k].bike ? { lamps: v.lamps } : buildCar(SPECS[k], 1, {})); assert.ok(M.Z0 < M.zf && M.zf < M.zr && M.zr < M.Z1, k); v.dispose?.(); return [k, M]; });
assert.ok(cars.length >= 6);
for (const w of WRAPS) for (const [k, M] of cars) for (const L of LIVERIES) { const pale = isPale(L.body); // every paint: the second colour of a design is made from it
  const c = paper(A.W, A.H), look = drawWrap(c, w.id, { ...M, pale, body: L.body }, 1); assert.ok(look && look.shine >= 0, w.id); assert.equal(c.depth(), 0, `${w.id} leaves the sheet turned`);
  for (const [n, b] of Object.entries(SIDES)) { const hits = Object.entries(c.marks).filter(([q]) => { const r = q.split(',').map(Number); return r.every((v, i) => Math.abs(v - b[i]) < 2); }).reduce((s, [, v]) => s + v, 0); assert.ok(hits > (n === 'left' || n === 'right' ? 8 : 0), `${w.id} on ${k}: nothing drawn on the ${n} (${hits})`); }
  assert.ok(c.cols.size >= 2, `${w.id} has hardly any colour`); // two inks and the paint of the car: a race car has three colours in all, not ten
}
// the eye goes on the lamp: on the lid itself when the lamps lift out of the bonnet, up or down. And a number stands clear of strakes and wheels
{ const down = { lamps: { head: [[0.7, 0.46, -2.2]], tail: [[0.6, 0.6, 2.2]] }, lids: [{ open: [0.66, 0.7, -1.88] }] }; assert.deepEqual(measure('vespera', down).lamp, [0.66, 0.7, -1.88]); assert.deepEqual(measure('vespera', { lamps: down.lamps }).lamp, down.lamps.head[0]); }
for (const [k, M] of cars) assert.equal(!!M.split, k === 'vespera' || k === 'tenrai', k);
// the shell the teeth are painted on lies over the real nose: at the front of the car in the middle, and further back at the corners, never bulging out in front of it
for (const [k, M] of cars) { if (M.bike) continue; const n = shellOf(buildCar(SPECS[k], 1, {}), M), at = (x, y) => n[0] + n[1] * x * x + n[2] * x ** 4 + n[3] * (y - 0.4) + n[4] * (y - 0.4) ** 2; assert.ok(n.length === 6 && n.every(Number.isFinite), k); for (const y of [0.25, 0.4, 0.5]) { const m = at(0, y), c = at(0.8, y); assert.ok(Math.abs(m - M.Z0) < 0.3 && c > m && c < M.zf, `${k}: the teeth hang at ${m.toFixed(2)} in the middle and ${c.toFixed(2)} at the corner, the nose is at ${M.Z0}`); } }
assert.equal(drawWrap(paper(A.W, A.H), 'nobody', cars[0][1], 1), null);
// a name on the head of the windscreen: every car has a strip of its own glass for it, over the driver's eyes and a finger's breadth high
for (const [k, M] of cars) { if (M.bike) continue; const g = buildCar(SPECS[k], 1, {}).glass, head = headOf(g), b = bannerOf(g, 0); assert.ok(b && head > -1.2 && head < 0.9, `${k} has no room for a banner`); b.computeBoundingBox(); const q = b.boundingBox; assert.ok(q.max.x - q.min.x > 0.7 && q.max.z <= head + 0.02 && q.max.z - q.min.z < 0.2 && q.min.y > 0.85, `${k}: the banner lies at ${JSON.stringify(q)}`); }
// the names: every letter of them is there (sponsors.js throws when one is not), and none is empty
for (const [id, m] of Object.entries(MARKS)) { const c = paper(100, 100); m.draw(c, '#fff', '#000'); assert.ok(m.w > 0.5 && m.w < 18 && Object.keys(c.marks).length, id); assert.equal(c.depth(), 0, id); }
// wheels and brakes come with it on a car, and a motorbike keeps its own
assert.ok(paintFor({ ...DEFAULT_CONFIG, car: 'wedge', wrap: 'namiura' }).rim); assert.equal(paintFor({ ...DEFAULT_CONFIG, car: 'diva', wrap: 'namiura' }).rim, undefined); assert.equal(paintFor({ ...DEFAULT_CONFIG, car: 'wedge' }).rim, undefined);
{ const v = createVehicle('wedge', paintFor({ livery: 3 }), { q: 1 }), had = v.wheels[0].disc.material, plate = had.uniforms.uCol.value.map((c) => c.getHexString()).join(); v.paint(paintFor({ livery: 3, car: 'wedge', wrap: 'namiura' })); assert.notEqual(v.wheels[0].disc.material, had); assert.equal(had.uniforms.uCol.value.map((c) => c.getHexString()).filter((c, i) => c !== plate.split(',')[i]).length <= 3, true, 'the plate changed colour with the wheels'); v.paint(paintFor({ livery: 3 })); assert.equal(v.wheels[0].disc.material, had); v.dispose(); }

// names, notes, and what is earned
assert.ok(WRAPS.length >= 4 && new Set(WRAPS.map((w) => w.id)).size === WRAPS.length);
for (const w of WRAPS) { assert.ok(ART[w.id] && w.name && w.note, w.id); assert.ok(!/[\u2013\u2014]/.test(w.name + w.note + (w.how || '')), `${w.id}: a long dash`); assert.ok(!w.best || CARS[w.best], w.id); if (w.lock) assert.ok(w.how && LIVERIES.some((l) => l.lock === w.lock && l.how === w.how) && wrapOf(w.lock) === w, `${w.id}: nothing pays for it`); }
assert.ok(WRAPS.some((w) => !w.lock) && WRAPS.some((w) => w.lock)); // some are there from the first day, some are earned
for (const [was, now] of Object.entries(GONE)) assert.ok(!ART[was] && WRAPS.some((w) => w.id === now && !w.lock), `${was} has nothing in its place`);

// what the car wears
assert.equal(DEFAULT_CONFIG.wrap, ''); assert.equal(paintFor(DEFAULT_CONFIG).wrap, undefined); assert.equal(paintFor({ livery: 3 }).body, LIVERIES[3].body);
{ const a = paintFor({ livery: 2, wrap: 'onigawara', quality: 'high' }); assert.equal(a.body, LIVERIES[2].body); assert.equal(a.wrap, 'onigawara'); assert.equal(a.small, false); assert.equal(paintFor({ livery: 2, wrap: 'onigawara', quality: 'high' }), a, 'the same coat every time it is asked for'); assert.equal(paintFor({ livery: 2, wrap: 'onigawara', quality: 'low' }).small, true); assert.ok(isPale(LIVERIES[0].body) && !isPale(LIVERIES[2].body)); }

// garages saved before there were liveries, and ones with a livery we do not have
const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => delete box[k] }; globalThis.window ??= globalThis;
const { getRaceConfig, setRaceConfig } = await import('../src/lib/store.js');
box['nc2:redline'] = JSON.stringify({ car: 'yoru', livery: 4, quality: 'high', v: 2 }); let g = getRaceConfig(); assert.equal(g.livery, 4); assert.equal(g.wrap, ''); assert.equal(paintFor(g).body, LIVERIES[4].body);
box['nc2:redline'] = JSON.stringify({ car: 'yoru', livery: 1, wrap: 'gone', v: 2 }); assert.equal(getRaceConfig().wrap, '');
setRaceConfig({ ...g, wrap: 'zanzo' }); assert.equal(getRaceConfig().wrap, 'zanzo');
for (const was in GONE) { box['nc2:redline'] = JSON.stringify({ car: 'yoru', livery: 1, wrap: was, v: 2 }); assert.equal(getRaceConfig().wrap, GONE[was], 'a car that was saved in an old livery wears a new one'); }
console.log(`liveries: ${WRAPS.length} drawn on ${cars.length} vehicles, both sides, light and dark paint`);
