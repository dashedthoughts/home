// Photo mode: the night comes back exactly as it was, and the camera is never under the road, in a wall or in the car. node test/photo.test.mjs
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis; globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
const G = '../src/game/', C = await import(G + 'track/circuit.js'), { onRoad } = await import(G + 'render/shots.js'), { createRig, roadRoom, yardRoom, openingPose } = await import(G + 'render/rig.js'), { createSim, STEP } = await import(G + 'sim.js'), { createWorld } = await import(G + 'render/world.js'), { createPhoto, LOOKS } = await import(G + 'render/photo.js'), { DEFAULT_CONFIG, QUALITY } = await import(G + 'config.js');
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }, o = {};

// ---- where the camera may stand
let looked = 0, near = 0;
for (const m of ['tokyo', 'kite', 'pass', 'suzuka']) { C.useMap(m); C.paths.forEach((p, pi) => { for (let n = 0; n < Math.max(4, p.L / 160); n++) {
  const s = rnd(4, p.L - 4), long = rnd() < 0.2; C.sample(p, s, o); const x = rnd(-o.bl + 1, o.br - 1), car = { x: o.x + Math.cos(o.h) * x, y: o.y - Math.sin(o.cam) * x, z: o.z + Math.sin(o.h) * x, h: o.h + rnd(-0.6, 0.6), W: long ? 0.42 : 1, L: long ? 2.05 : 4.6, H: long ? 1.45 : 1.24 };
  const room = roadRoom(pi, s, car), rig = createRig(room, car), roof = C.inTunnel(pi, s), poses = [openingPose(room, car)]; for (let k = 0; k < 14; k++) poses.push({ x: rnd(-18, 18), y: rnd(-2, 9), z: rnd(-18, 18), az: rnd(-7, 7), el: rnd(-1, 2), dist: rnd(0, 60) });
  for (const r of poses) { const a = rig.settle({ ...r }), at = `${m}, road ${pi} at ${s.toFixed(0)} m, ${JSON.stringify(r)}`, R = room(a.x, a.z); looked++; assert.ok([a.x, a.y, a.z, a.tx, a.ty, a.tz].every(Number.isFinite), at);
    assert.ok(R, `in a wall: ${at}`); assert.ok(a.y >= R.lo - 1e-6, `under the road: ${at}`); assert.ok(!rig.inCar(a.x, a.y, a.z), `in the car: ${at}`); if (roof && Math.hypot(a.x - car.x, a.z - car.z) < 6) assert.ok(a.y < car.y + 6, `through the roof: ${at}`);
    if (C.paths.length === 1) { assert.ok(onRoad(p, s, a.x, a.z, 60), `off the road: ${at}`); near++; } }
} }); }
for (let n = 0; n < 400; n++) { const car = { x: 3, y: 2, z: -5, h: rnd(-3, 3), W: 1, L: 4.6, H: 1.24 }, room = yardRoom(car, 1, 0.02), rig = createRig(room, car), a = rig.settle({ x: rnd(-18, 18), y: rnd(-2, 9), z: rnd(-18, 18), az: rnd(-7, 7), el: rnd(-1, 2), dist: rnd(0, 60) }); assert.ok(room(a.x, a.z) && a.y >= room(a.x, a.z).lo - 1e-6 && !rig.inCar(a.x, a.y, a.z), 'garage'); }

// ---- the same night afterwards. A real drive, a real world, a graphics card that only nods
const gl = { info: { render: {}, reset() {} }, properties: { get: () => ({}) }, capabilities: { maxTextureSize: 4096 }, rt: null, getRenderTarget() { return this.rt; }, setRenderTarget(t) { this.rt = t; }, clear() {}, render() {}, setPixelRatio() {}, setSize() {}, compile: () => new Set(), initTexture() {}, readRenderTargetPixels(_t, _x, _y, _w, _h, px) { px.set([20, 0, 0, 255]); } };
const cfg = { ...DEFAULT_CONFIG, map: 'kite', mode: 'race', weather: 'rain', police: true }; C.useMap('kite'); const sim = createSim({ mode: 'play', config: cfg, onEvent() {} }); let world; const fx = { full: true, view: 'chase', cam: 'chase', photo: null, orbit: null, frame: null };
await (await import(G + 'render/seats.js')).seats(); // the cabins are a file of their own, fetched before the world is made (engine.js does the same)
world = createWorld(gl, cfg, {}); world.all(); world.applyQuality(QUALITY.balanced); world.resize(1440, 810); world.sizeMirror(720, 405); sim.reset(11); world.snap(); sim.input.up = true;
for (let i = 0; i < 9 / STEP; i++) { if (i > 5 / STEP) sim.input.left = i % 90 < 45; sim.step(STEP); if (i % 4 === 0) world.update(sim, STEP * 4, fx); }
const deep = (v, seen = new Map()) => { if (typeof v === 'number') return Object.is(v, -0) ? 0 : v; if (!v || typeof v !== 'object') return typeof v === 'function' ? 'f' : v; if (seen.has(v)) return seen.get(v); if (ArrayBuffer.isView(v)) return Array.from(v); const c = Array.isArray(v) ? [] : {}; seen.set(v, c); for (const k of Object.keys(v)) c[k] = deep(v[k], seen); return c; };
const lens = () => [...world.camera.matrixWorld.elements, world.camera.fov], place = () => world.player().root.matrixWorld.elements.slice();
world.update(sim, 1e-7, fx); const before = deep(sim.S), saw = lens(), stood = place(); let dark = null;
let small = null, sights = 0;
const engine = { darkroom: { renderer: gl, canvas: { clientWidth: 1440, clientHeight: 810 }, fx, sim, world, warm: { look() {}, counts: () => ({ waiting: 0 }) }, bloom: { setSize() {}, render() {}, renderTargetsHorizontal: [{ texture: null }] }, cfg: () => cfg, on: () => 0, small(w, h) { small = [w, h]; }, sight(t, c, on, o) { sights++; assert.ok(t.depthTexture && c === world.camera && o.cut, 'corners and rays belong to this picture'); }, still: (dt) => { world.update(sim, dt, fx); world.scene.updateMatrixWorld(); }, fetch: () => false, pixelRatio: () => 1, samples: 4, bus: () => null },
  develop(d) { if (d) { world.hold(true); dark = d; return; } if (!dark) return; const w = dark; dark = null; w.close(); fx.photo = null; world.hold(false); } };
for (const cam of ['chase', 'cockpit', 'bonnet', 'far']) {
  fx.cam = cam; world.recut(); world.update(sim, 1e-7, fx); if (cam === 'cockpit') assert.ok(world.seated(), 'in the seat'); const from = lens(), p = createPhoto(engine, {}), S = sim.S;
  for (let i = 0; i < 60; i++) { p.orbit(rnd(-1, 1), rnd(-0.5, 0.5)); p.zoom(rnd(0.6, 1.6)); p.move(rnd(-2, 2), rnd(-2, 2), rnd(-1, 1)); p.change({ mm: rnd(10, 150), look: Object.keys(LOOKS)[i % 6], blur: rnd(), ev: rnd(-2, 2), roll: rnd(-20, 20), ...(i % 20 === 9 ? { weather: 'clear', time: 'dusk' } : {}) }); p.render();
    const c = world.camera.position, r = roadRoom(S.pi, S.pi ? S.bs : S.d, p.car)(c.x, c.z); assert.ok(r && c.y > r.lo - 0.01, 'the lens itself is over the road'); assert.ok(world.player().root.visible); }
  p.close(); assert.equal(fx.photo, null); world.update(sim, 1e-7, fx); assert.deepEqual(deep(sim.S), before, `the drive moved on (${cam})`); lens().forEach((v, i) => assert.ok(Math.abs(v - from[i]) < 1e-3, `${cam}: the lens came back elsewhere, ${i}: ${v} for ${from[i]}`)); place().forEach((v, i) => assert.ok(Math.abs(v - stood[i]) < 1e-6));
}
assert.ok(sights > 200 && small[0] === 1440, 'every picture has its own corners and rays');assert.ok(saw.length === 17); console.log(`photo: ok, ${looked} places for a camera on four maps (${near} on a lone road), and the same night after four visits`); process.exit(0);
