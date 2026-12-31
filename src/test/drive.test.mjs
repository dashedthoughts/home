// What the drive judge found, one check for each: the slide at the real scramble, the rivals' grip, being set back in a shortcut.
// Run: node test/drive.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gearTop, gearsOf, gripAt } from '../src/game/physics.js';
import { TYRES, CARS, DEFAULT_CONFIG } from '../src/game/config.js';
import * as T from '../src/game/track/circuit.js';
import { driver } from './hands.mjs';

const DEG = 180 / Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };

check('the car you start with holds a slide on turn and throttle alone, dry and wet, and two seconds at full lock do not spin it', () => {
  const car = CARS[DEFAULT_CONFIG.car];
  for (const grip of [1, 0.8]) for (const V of [28, 36]) {
    const b = freshBody(car); b.V = V; while (b.gear < gearsOf(car) && gearTop(car, b.gear) < V * 1.1) b.gear++; const env = { grip, brake: 1, k: 0, x: 0, cam: 0, slope: 0, az: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, manual: false, top: 1 }; let held = 0, peak = 0;
    for (let t = 0; t < 2.6; t += STEP) { stepBody(b, { steer: 1, throttle: 1, brake: 0, hand: t < 0.3, boost: false }, env, STEP, {}); if (t > 0.3 && Math.abs(b.beta) > 0.17) held += STEP; if (t < 2) peak = Math.max(peak, Math.abs(b.beta) * DEG); }
    say(`${V} m/s, grip ${grip}: ${held.toFixed(2)} s of 2.3, ${peak.toFixed(0)} degrees`); assert.ok(held > 1.9, `at ${V} m/s, grip ${grip}: held ${held.toFixed(2)} s`); assert.ok(peak < 85, `went round: ${peak.toFixed(0)}`);
  }
});

/** plain hands on the arrow keys: one decision every 60 ms, on what was seen 120 ms ago. They come in at V, keep to it, turn in, and break the back
 *  loose with a stab of the brake, gas still down (kick), or a dab of the handbrake. Then only left, right and the gas. Returns the longest slide in seconds, 0 if it met a wall or spun */
const C = () => T.corners.find((c) => /scramble/.test(c.name));
function scramble(car, weather, start, { V, x, e, hold }) {
  const c = C(); let wall = 0; const sim = createSim({ mode: 'play', seed: 1, config: { map: 'tokyo', mode: 'trial', car, assist: false, weather }, onEvent: (q) => { if (q.type === 'wall') wall++; } }), S = sim.S, B = S.B, i = sim.input, past = [];
  S.count = 0; S.roll = false; S.d = c.s - 40; S.x = x; S.cars = []; S.nextT = 1e12; Object.assign(B, { V, phi: 0, beta: 0, r: 0 }); B.gear = 1; while (B.gear < gearsOf(S.car) && gearTop(S.car, B.gear) < V * 1.1) B.gear++;
  let k = 0, first = null, seg = 0, most = 0, spun = false;
  for (let t = 0; t < 7; t += STEP) {
    const u = S.d - c.s; past.push([B.beta, B.r, B.phi, S.x, B.V]); const h = past[Math.max(0, past.length - 15)]; i.up = true; i.down = i.hand = false; if (u >= e && first === null) first = t;
    if (first === null) { i.up = h[4] < V; i.left = i.right = false; } else { const q = t - first; if (start === 'hand') i.hand = q < 0.3; else i.down = q > 0.25 && q < 0.4; if (q > 0.6) i.up = h[4] < V * 0.98 || Math.abs(h[0]) < 0.2; /* with this much engine a foot that never lifts only runs wide: they breathe on the gas */
      if (k++ % 7 === 0) { if (q < hold) { i.left = true; i.right = false; } else if (u > c.end - c.s - 12) { const p = h[2] + h[0] + h[1] * 0.15; i.left = p > 0.08; i.right = p < -0.08; } else { const out = h[2] + h[3] * 0.03, want = 0.5 + clamp(out * 2, -0.35, 0.2), p = -h[0] + (-h[1] - h[4] / 60) * 0.14; i.left = p < want - 0.05; i.right = p > want + 0.1; } } }
    sim.step(STEP); if (B.drift) most = Math.max(most, (seg += STEP)); else seg = 0; spun ||= Math.abs(B.beta) > 1.6;
  }
  return wall || spun ? 0 : most;
}
/** so many goes at it, from a spread of speeds, places and moments to turn in: how many held on for s seconds without touching anything */
function goes(car, weather, start, n = 60) { T.useMap('tokyo'); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, all = [], wet = weather === 'rain', most = Math.sqrt(gripAt(CARS[car], 20, { grip: wet ? 0.8 : 1 }) * C().R); /* as fast as its own tyres could take it round */ for (let j = 0; j < n; j++) all.push(scramble(car, weather, start, { V: most * (0.7 + 0.22 * rnd()), x: -2 + rnd() * 9, e: rnd() * 16 - (wet ? 6 : 4), hold: 0.35 + rnd() * 0.25 })); return { over: (s) => all.filter((v) => v > s).length / n, best: Math.max(...all) }; }

check('the car you start with crosses the scramble sideways on the arrow keys alone, a stab of the brake and then the gas, dry and wet: no handbrake, no help, two and a half seconds', () => {
  for (const weather of ['clear', 'rain']) { const g = goes(DEFAULT_CONFIG.car, weather, 'kick'); say(weather, `${(g.over(1.5) * 100).toFixed(0)}% of tries held 1.5 s, ${(g.over(2.5) * 100).toFixed(0)}% held 2.5 s, best ${g.best.toFixed(1)}`); assert.ok(g.over(2.5) > 0.25, `${weather}: ${g.over(2.5)}`); }
});
check('with a dab of the handbrake the others slide there too, each in its way: the tail-happy ones longest, the hybrid hardly at all', () => {
  const G = {}; for (const car of Object.keys(CARS)) { if (CARS[car].bike) continue; const dry = goes(car, 'clear', 'hand', 40), wet = goes(car, 'rain', 'hand', 40); G[car] = [dry.best, wet.best]; say(car, `dry best ${dry.best.toFixed(1)}, wet best ${wet.best.toFixed(1)}, over 1.5 s ${(dry.over(1.5) * 100).toFixed(0)}% and ${(wet.over(1.5) * 100).toFixed(0)}%`); }
  for (const car of [DEFAULT_CONFIG.car, 'yoru']) assert.ok(G[car][0] > 2.5 && G[car][1] > 2.5, `${car}: ${G[car]}`); for (const car of ['vespera', 'ryusei', 'skadi']) assert.ok(G[car][0] > 1 && G[car][1] > 2.5, `${car}: ${G[car]}`); assert.ok(G.tenrai[0] < G.vespera[0]);
});
check('every car slides on the same tyre: only the drift coupe has settings of its own for it, and no car gets by without traction control figures that a real one would have', () => {
  // the old numbers (gas, at, snap) were a switch and are gone: see handling.test.mjs for what the slide has to do instead
  assert.deepEqual([TYRES.spin, TYRES.keys, TYRES.caster], [1.6, 0.6, 0.14]); for (const [k, c] of Object.entries(CARS)) { assert.ok(c.gas === undefined && c.at === undefined && c.snap === undefined, k); if (k !== 'yoru') assert.ok(c.late === undefined && c.rest === undefined && c.trail === undefined && c.sure === undefined, k); }
  assert.deepEqual(Object.keys(CARS).filter((k) => CARS[k].tc), ['wedge', 'tenrai', 'skadi', 'aliseo', 'sturm', 'colosse']);
});

check('the rivals corner on your tyres: whatever they do, on the line, off it or on nitrous, wet or dry, their path never asks for more grip than there is', () => {
  for (const map of ['tokyo', 'kite', 'suzuka']) for (const weather of ['clear', 'rain']) { T.useMap(map); const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'race', car: 'wedge', map, weather, difficulty: 'redline', police: false }, onEvent() {} }), go = driver({ pace: 0.93 }), S = sim.S, rec = S.rivals.map(() => []), o = {}; let on = 0, n = 0; const over = [];
    for (let i = 0; i < 120 * 100; i++) { go(sim.input, S, sim); sim.step(STEP); if (i % 12 === 0) S.rivals.forEach((r, j) => { T.sample(T.main, T.wrap(r.d), o); rec[j].push([o.x + Math.cos(o.h) * r.x, o.z + Math.sin(o.h) * r.x, r.V, r.boost > 0, S.wetNow && !T.inTunnel(0, r.d) ? 0.8 : 1, 9.8 * o.cam, Math.abs(r.x) > o.wl + 0.2 - r.w / 2 || r.hit > 0 || [S, ...S.rivals, ...S.cars].some((q) => { const c = q === S ? S.car : q; return q !== r && Math.abs(q.d - r.d) < (c.l + r.l) / 2 + 0.3 && Math.abs(q.x - r.x) < (c.w + r.w) / 2 + 0.25; })]); }); }
    S.rivals.forEach((r, j) => { const R = rec[j]; for (let i = 3; i < R.length - 3; i++) { const a = R[i - 3], b = R[i], c = R[i + 3]; if (R.slice(i - 3, i + 4).some((q) => q[6])) continue; /* a wall or another car has its own say, a light rub of the doors too */ n++; if (b[3]) on++; const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]), g = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)) / 0.3 * b[2] - b[5]) / gripAt(r.spec, b[2], { grip: Math.max(a[4], b[4], c[4]) }); if (g > 1.1) over.push(g); } });
    say(map, weather, `${((100 * over.length) / n).toFixed(2)}% over their grip, at most ${Math.max(0, ...over).toFixed(2)} of it; ${on} looks with the nitrous on`); assert.ok(over.length / n < 0.004, `${map} ${weather}: ${over.length} of ${n}`); assert.ok(on > 20, 'and they still use it'); }
});

check('set back in a shortcut, you never land inside whatever is parked there, and you have room to go on', () => {
  let seen = 0; for (const map of ['tokyo', 'kite']) { T.useMap(map); const make = () => createSim({ mode: 'play', seed: 3, config: { map, mode: 'trial', car: 'vespera', police: false }, onEvent() {} });
    make().S.blocks.forEach((q, i) => { if (q.soft || !q.p) return; const sim = make(), S = sim.S, k = S.blocks[i], path = T.paths[k.p]; if (k.s < 14 || k.s > path.L - 14) return; S.count = 0; S.roll = false; S.raceT = 5; S.cars = []; S.nextT = 1e12; S.pi = k.p; S.bs = k.s - 3; S.d = T.mainS(S.pi, S.bs); S.x = k.x; Object.assign(S.B, { V: 0, phi: 2, beta: 0, r: 0 }); sim.input.reset = true; sim.step(STEP); sim.input.reset = false;
      const o = T.sample(path, S.bs, {}), gap = Math.abs(S.x - k.x) - (k.w + S.car.w) / 2; seen++; say(map, k.kind, k.p, `at ${k.s.toFixed(0)}: ${gap.toFixed(2)} m clear`); assert.ok(gap > 0, `${map} ${k.kind} at ${k.s.toFixed(0)}: ${(-gap).toFixed(2)} m inside it`); assert.ok(S.x > -o.wl && S.x < o.wr, 'on the road'); }); }
  assert.ok(seen >= 4, `${seen} seen`);
});

console.log(`\nDRIVE: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); process.exit(failed ? 1 : 0);
