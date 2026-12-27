// Does the car sit on the road? The owner said the roads feel like ice. These are the ways it slid without being asked, one check for each, on keys that are on or off.
// Run: node test/grip.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gearTop, gearsOf, tempGrip, DT } from '../src/game/physics.js';
import { CARS } from '../src/game/config.js';
import * as T from '../src/game/track/circuit.js';
import { kerbs, onKerb } from '../src/game/track/kerbs.js';

const DEG = 180 / Math.PI, ALL = Object.keys(CARS), GRIP = ALL.filter((k) => !CARS[k].bike && k !== 'yoru'); // YORU 90 slides on the gas: that is what it is for
let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false, ...o });
/** a car at v km/h under a script of the time. each looks on after every step */
function drive(k, v, secs, hands, each, e = env()) { const c = CARS[k], b = freshBody(c); b.V = v / 3.6; b.throttle = 1; while (b.gear < gearsOf(c) && b.V > gearTop(c, b.gear) * 0.95) b.gear++; for (let t = 0; t < secs; t += DT) { stepBody(b, { steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...hands(t) }, e, DT, {}); each?.(b, t); } return b; }
const slip = (k, v, secs, hands) => { let m = 0; drive(k, v, secs, hands, (b) => { m = Math.max(m, Math.abs(b.beta) * DEG); }); return m; }, SPEEDS = [100, 120, 150, 200, 250];

check('nobody asked for a slide: wheel over and gas down for four seconds, a dab off the gas, brakes in the bend, one bend straight into the next. The body stays in line', () => {
  for (const k of GRIP) for (const v of SPEEDS) { const got = [slip(k, v, 4, () => ({ steer: 1, throttle: 1 })), slip(k, v, 3, (t) => ({ steer: 1, throttle: t > 0.6 && t < 0.72 ? 0 : 1 })), slip(k, v, 3, (t) => ({ steer: t < 0.7 ? -1 : 1, throttle: t > 0.5 && t < 1.2 ? 0 : 1 })), slip(k, v, 3, (t) => (t > 0.6 && t < 1.1 ? { steer: 1, brake: 1 } : { steer: 1, throttle: 1 }))];
    say(k, v, got.map((a) => a.toFixed(1)).join('  ')); assert.ok(got.slice(0, 3).every((a) => a < 4.5) && got[3] < 7, `${k} at ${v}: ${got.map((a) => a.toFixed(1))}`); }
});
check('asked, it goes: a stab of the brake with the gas down, or the handbrake. Changing pedals with both down for a moment is not asking', () => {
  for (const k of GRIP) for (const v of [100, 150, 200]) { const stab = slip(k, v, 2, (t) => ({ steer: 1, throttle: 1, brake: t > 0.6 && t < 0.75 ? 1 : 0 })), hand = slip(k, v, 2, (t) => ({ steer: 1, throttle: 1, hand: t > 0.3 && t < 0.6 })), feet = slip(k, v, 3, (t) => ({ steer: 1, throttle: t < 0.65 || t > 1 ? 1 : 0, brake: t > 0.6 && t < 1.1 ? 1 : 0 }));
    say(k, v, `stab ${stab.toFixed(0)}, handbrake ${hand.toFixed(0)}, both feet ${feet.toFixed(1)}`); assert.ok(stab > 15 && stab < 60 && hand > 30 && hand < 80 && feet < 7, `${k} at ${v}: ${stab} ${hand} ${feet}`); }
});
check('a key turns the car now, and the car stops turning when the key is let go', () => {
  for (const k of ALL) for (const v of [100, 150, 200]) { const V = v / 3.6, lat = [], keep = (b) => { b.V = V; }; drive(k, v, 1.5, () => ({ steer: 1, throttle: 0.4 }), (b) => { keep(b); lat.push(b.lat); }); const top = lat.slice(-40).reduce((a, q) => a + q) / 40, at = lat.findIndex((q) => q > top * 0.9) * DT;
    let let_ = 0; const end = drive(k, v, 3, (t) => ({ steer: t < 0.6 ? 1 : 0, throttle: 0.4 }), (b, t) => { keep(b); if (t < 0.6) let_ = b.phi; }).phi, late = (end - let_) * V / top; // late = how many seconds of full pull it goes on for
    say(k, v, `90% of the pull after ${at.toFixed(2)} s, goes on for ${late.toFixed(2)} s`); assert.ok(at < (CARS[k].bike ? 0.43 : k === 'yoru' ? 0.36 : 0.31), `${k} at ${v}: ${at}`); assert.ok(late < (k === 'yoru' ? 0.33 : 0.3), `${k} at ${v}: turns on for ${late}`); }
});
check('a tap on a key is a nudge: the shorter it is the less it does, it never swings back, and a tenth of a second is no jolt', () => {
  for (const k of ALL) for (const v of [80, 150, 250]) { const V = v / 3.6, tap = (d) => { let x = 0, back = 0, pull = 0; drive(k, v, 1, (t) => ({ steer: t < d ? 1 : 0, throttle: 0.4 }), (b) => { b.V = V; x += V * Math.sin(b.phi) * DT; back = Math.min(back, b.r * DEG); pull = Math.max(pull, b.lat); }); return { x, back, pull }; }, a = tap(0.06), b = tap(0.1), c = tap(0.25);
    say(k, v, `${a.x.toFixed(2)} ${b.x.toFixed(2)} ${c.x.toFixed(2)} m to the side in a second, ${b.pull.toFixed(1)} m/s²`); assert.ok(a.x > 0.1 && a.x < 0.65 && b.x > a.x * 1.3 && b.x < 1.6 && c.x > b.x * 1.8, `${k} at ${v}: ${a.x} ${b.x} ${c.x}`); assert.ok(b.back > -3 && b.pull < 0.6 * CARS[k].grip, `${k} at ${v}: ${b.back} ${b.pull}`); }
});
check('a slide that was asked for starts at once: a third of a second after the handbrake, or after the brake comes up again', () => {
  for (const k of ALL.filter((q) => !CARS[q].bike)) for (const v of [80, 130, 200]) { const at = (hands, from) => { let on = NaN; drive(k, v, 2, hands, (b, t) => { if (t >= from && !(on >= 0) && Math.abs(b.beta) * DEG > 10) on = t - from; }); return on; }, hand = at((t) => ({ steer: 1, throttle: 1, hand: t > 0.5 && t < 0.8 }), 0.5), stab = at((t) => ({ steer: 1, throttle: 1, brake: t > 0.5 && t < 0.64 ? 1 : 0 }), 0.64);
    say(k, v, `handbrake ${hand.toFixed(2)} s, brake ${stab.toFixed(2)} s`); assert.ok(hand < 0.3 && stab < 0.3, `${k} at ${v}: ${hand} ${stab}`); }
});
check('you hear the limit before you are over it, and nothing on a straight', () => {
  for (const k of ALL) for (const v of [100, 200, 300]) { const b = drive(k, v, 1.2, () => ({ steer: 1, throttle: 0.4 })); assert.ok(b.sing > 0.3, `${k} at ${v}: ${b.sing}`); assert.equal(drive(k, v, 1.2, () => ({ throttle: 0.4 })).sing, 0); }
});
check('dry tyres are never cold, and a key held through a long bend does not cook them', () => {
  for (const k of ALL) { assert.equal(tempGrip(drive(k, 150, 12, () => ({ throttle: 0.3 })).temp), 1, `${k} is cold`); if (k !== 'yoru') assert.ok(tempGrip(drive(k, 150, 4, () => ({ steer: 1, throttle: 0.5 })).temp) > 0.98, `${k} is cooked`); }
});
check('a clear night is not rain, however much the road shines', () => { T.useMap('tokyo'); const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', map: 'tokyo', weather: 'clear' } }); for (let t = 0; t < 1; t += STEP) sim.step(STEP); assert.equal(sim.S.wet, false); assert.equal(sim.S.wetNow, false); });
check('the car shakes on a kerb where one is painted and nowhere else, and it is the same kerb the other way round', () => {
  const o = {}; for (const id of ['tokyo', 'kite', 'suzuka', 'pass']) { T.useMap(id); const K = kerbs(), was = []; let some = 0, n_ = 0;
    for (let s = 0; s < T.main.L; s += 2) for (const side of [-1, 1]) { T.sample(T.main, s, o); const x = side > 0 ? o.wr - 0.3 : 0.3 - o.wl, on = onKerb(s, x, o); n_++; if (on) { some++; assert.ok((side > 0 ? K.R : K.L)[Math.round(s / T.main.ds)] > 0.5); assert.ok(!onKerb(s, 0, o)); } if (id === 'tokyo' && ['street', 'plaza'].includes(T.DISTRICTS[T.districtAt(T.main, s)].wall)) assert.ok(!on, `a kerb in town at ${s}`); was.push([s, x, on]); }
    say(id, `${((100 * some) / n_).toFixed(0)}% of the edges have one`); assert.ok(id === 'pass' ? !some : some > 100); T.useMap(id, true); for (const [s, x, on] of was) { if (s < 4) continue; T.sample(T.main, T.main.L - s, o); assert.equal(onKerb(T.main.L - s, -x, o), on, `${id} backwards at ${s}`); } }
  T.useMap('tokyo');
});
check('no road has a step in it: bends and banking grow, they are not switched on', () => {
  const a = {}, b = {}; for (const id of ['tokyo', 'kite', 'suzuka', 'pass']) { T.useMap(id); for (const p of T.allPaths) { let k = 0, c = 0; for (let s = 2; s < p.L - 4; s += 1) { T.sample(p, s, a); T.sample(p, s + 1, b); k = Math.max(k, Math.abs(b.k - a.k)); c = Math.max(c, Math.abs(b.cam - a.cam)); } say(id, p.id, k.toFixed(4), c.toFixed(4)); assert.ok(k < 0.0055 && c < 0.0045, `${id} ${p.id}: ${k} ${c}`); } } T.useMap('tokyo');
});
console.log(`\nGRIP: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); process.exit(failed ? 1 : 0);
