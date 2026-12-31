// The light trails of the two electric machines: none below 140 km/h, all of it from 180 on, on nitrous at any speed, for rivals too, soft at both ends, and gone afterwards. node test/trail.test.mjs
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis; globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
const G = '../src/game/', THREE = await import('three'), C = await import(G + 'track/circuit.js'), { createSim, STEP } = await import(G + 'sim.js'), { createWorld } = await import(G + 'render/world.js'), { U } = await import(G + 'render/lib.js'), { SLOT } = await import(G + 'render/vehicles.js'), { beamAir } = await import(G + 'render/beam.js'), { CARS, DEFAULT_CONFIG, QUALITY, TRAIL } = await import(G + 'config.js');
const gl = { info: { render: {}, reset() {} }, properties: { get: () => ({}) }, capabilities: { maxTextureSize: 4096 }, rt: null, getRenderTarget() { return this.rt; }, setRenderTarget(t) { this.rt = t; }, clear() {}, render() {}, setPixelRatio() {}, setSize() {}, compile: () => new Set(), initTexture() {} };
const cfg = { ...DEFAULT_CONFIG, map: 'kite', mode: 'race', weather: 'rain', time: 'tokyo', police: false }; C.useMap('kite'); const fx = { full: true, view: 'chase', cam: 'chase', photo: null, orbit: null, frame: null };
await (await import(G + 'render/seats.js')).seats(); const sim = createSim({ mode: 'play', config: cfg, onEvent() {} }), world = createWorld(gl, cfg, {}); world.all(); world.applyQuality(QUALITY.balanced); world.resize(1280, 720);
const bands = () => { const l = []; world.scene.traverse((o) => { if (o.geometry?.attributes.aAcross) l.push(o); }); return l; }, seen = () => bands().filter((o) => o.visible), DT = 1 / 60;
assert.equal(bands().length, 1, 'one band is there before anybody is fast: its shader is asked for early'); assert.equal(TRAIL.from * 3.6, 140); assert.equal(TRAIL.full * 3.6, 180);
/** stand still in the model, move along the road at V for t seconds and look at every picture */
const ride = (V, t, set = {}) => { const S = sim.S; for (let q = 0; q < t; q += DT) { S.d += V * DT; Object.assign(S.B, { V, boosting: false, wheelie: 0, up: false, lean: 0 }, set); world.update(sim, DT, fx); } };
const tall = (m) => { const a = m.geometry.attributes.aAge.array, n = m.geometry.drawRange.count / 18 + 1; let k = 0; for (let i = 0; i < n; i++) k = Math.max(k, a[i * 8 + 1]); return { k, n, first: a[1], ends: a[(n - 1) * 8 + 1] }; };
for (const kind of Object.keys(CARS)) {
  const next = { ...cfg, car: kind }; sim.configure?.(next); world.applyConfig(next); sim.reset(11); world.snap(); sim.S.cars = []; sim.S.d = 300; const me = world.player();
  ride(75, 1.5); if (!['vektor', 'kurenai'].includes(kind)) { assert.ok(!me.trail, kind); assert.equal(seen().length, 0, `${kind}: burns fuel, draws no light`); continue; }
  assert.equal(seen().length, 1, `${kind}: a trail at 270`); assert.ok(tall(seen()[0]).k > 0.99, `${kind}: all of it`);
  world.snap(); assert.equal(seen().length, 0, `${kind}: put somewhere else, no band across the town`); ride(130 / 3.6, 2); assert.equal(seen().length, 0, `${kind}: none at 130`);
  ride(160 / 3.6, 2); assert.ok(Math.abs(tall(seen()[0]).k - 0.5) < 0.02, `${kind}: half of it at 160`); world.snap(); ride(20, 1, { boosting: true }); assert.ok(tall(seen()[0]).k > 0.9, `${kind}: on nitrous at any speed`);
  // it begins softly, and once he is slow it ends softly and the rest goes away by itself
  world.snap(); ride(60, 0.1); assert.ok(tall(seen()[0]).k < 0.5, `${kind}: it does not jump out`); ride(60, 3); const long = tall(seen()[0]); assert.ok(long.n > 80, `${kind}: ${long.n} pieces`); ride(20, 0.8); assert.ok(tall(seen()[0]).first < 0.02, `${kind}: slow, he lays no more`); assert.ok(tall(seen()[0]).k > 0.9, `${kind}: what stands, stands`); ride(20, 4); assert.equal(seen().length, 0, `${kind}: all gone`);
  // it stands on the road where the machine was, not beside it, not in the road
  world.snap(); ride(60, 1); const g = seen()[0].geometry, P = g.attributes.position.array; for (let i = 4; i < tall(seen()[0]).n; i++) { const lo = P[i * 12 + 1], hi = P[i * 12 + 4]; assert.ok(hi - lo > 0.1 && hi - lo < 0.75, `${kind}: ${(hi - lo).toFixed(2)} m tall`); assert.ok(Number.isFinite(P[i * 12] + P[i * 12 + 2])); }
  world.snap(); fx.full = false; ride(70, 1); assert.equal(seen().length, 0, `${kind}: with fewer effects none`); fx.full = true;
}
// a rival on such a machine has one too, and the band of one who is gone is used again
{ const next = { ...cfg, car: 'falce' in CARS ? 'falce' : 'bike', mode: 'brawl' }; sim.configure?.(next); world.applyConfig(next); sim.reset(11); world.all(); world.snap(); const S = sim.S, hot = S.rivals.filter((r) => ['vektor', 'kurenai'].includes(r.car)); assert.ok(hot.length >= 2, 'two of them ride such machines');
  const run = (V, t) => { for (let q = 0; q < t; q += DT) { S.d += 60 * DT; S.B.V = 60; S.cars = []; for (const r of S.rivals) { r.V = V; r.d = S.d + 12 + 9 * S.rivals.indexOf(r); r.boost = 0; } world.update(sim, DT, fx); } };
  run(60, 1.5); assert.equal(seen().length, hot.length, 'each of them draws his own'); run(25, 5); assert.equal(seen().length, 0); const n = bands().length; run(60, 1); assert.equal(bands().length, n, 'no new ones are made'); }
console.log('trail: ok'); process.exit(0);
