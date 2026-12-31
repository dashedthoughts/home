// How a car sits at speed: away from the line the nose may come up, at 200 and more it lies level and lower than at rest, over a crest too. Every car. node test/stance.test.mjs
import assert from 'node:assert/strict';
const G = '../src/game/', { CARS } = await import(G + 'config.js'), { freshBody, stepBody, gearTop, gearsOf } = await import(G + 'physics.js'), { pitchAt, heaveAt, held } = await import(G + 'render/stance.js'), { SWAY } = await import(G + 'render/vehicles.js');
assert.equal(held(16), 0); assert.equal(held(55), 1); for (let v = 0, was = 0; v < 90; v += 0.5) { assert.ok(held(v) >= was); was = held(v); }
/** how high the nose stands over where it stands at rest, metres, 1.9 m in front of the middle; and the tail */
const at = (pitch, heave, V) => { const p = pitchAt(pitch * 1.25, V), h = heaveAt(heave, V); return [h + 1.9 * Math.sin(SWAY[0] * Math.tanh(p / SWAY[0])), h - 1.9 * Math.sin(SWAY[0] * Math.tanh(p / SWAY[0]))]; };
const all = { pitch: 0.0375, heave: 0.075 }, cm = (v) => +(v * 100).toFixed(1), rows = [];
for (const kmh of [0, 60, 100, 150, 200, 300]) { const V = kmh / 3.6, [n] = at(all.pitch, 0, V), [c] = at(all.pitch, all.heave, V); rows.push(`${kmh} km/h: nose ${cm(n)} cm, over a crest ${cm(c)}`); if (kmh >= 200) { assert.ok(n < 0.001, `${kmh}: full throttle, the nose is ${cm(n)} cm up`); assert.ok(c < 0.016, `${kmh}: over a crest ${cm(c)}`); } }
assert.ok(at(all.pitch, 0, 0)[0] > 0.04, 'off the line it still lifts its nose'); assert.ok(heaveAt(-0.075, 70) === -0.075, 'never lower than its springs go'); assert.ok(pitchAt(-0.05, 60) <= -0.05, 'it still dips under the brakes'); assert.equal(pitchAt(0, 0), 0); assert.equal(heaveAt(0, 0), 0);
// and driven: every car flat out from 200 on
const env = { grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false }; let n = 0;
for (const k in CARS) { const car = CARS[k]; if (car.bike) continue; const B = freshBody(car); B.V = 200 / 3.6; while (B.gear < gearsOf(car) && B.V > gearTop(car, B.gear) * 0.95) B.gear++; let top = -9; for (let i = 0; i < 480; i++) { stepBody(B, { steer: 0, throttle: 1, brake: 0, hand: false, boost: false }, env, 1 / 120, {}); if (i > 60) top = Math.max(top, at(B.pitch, B.heave, B.V)[0]); } assert.ok(Number.isFinite(top) && top < 0.002, `${k}: flat out its nose is ${cm(top)} cm up`); n++; } assert.ok(n >= 9);
console.log('stance: ok\n' + rows.join('\n')); process.exit(0);
