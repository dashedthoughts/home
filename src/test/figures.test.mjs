// The figures. Every car is put on a straight and on a circle, driven by the real physics (stepBody), timed, and held against the sheet in
// tools/review/FIGURES.md: 0 to 100, 100 to 200, a quarter mile, top speed, 100 to 0 and what it pulls round a steady bend. Within 5 percent.
//   node test/figures.test.mjs        prints the whole table. Change a figure on the sheet and here together
import assert from 'node:assert/strict';
import { freshBody, stepBody, gearTop, gearsOf, gripAt, DT } from '../src/game/physics.js';
import { CARS } from '../src/game/config.js';

const G = 9.81, KMH = 3.6;
//                  0-100  100-200  400 m   top   100-0   g at 100 km/h
export const SHEET = {
  wedge:   { t100: 3.6, t200: 6.4, mile: 11.5, top: 325, stop: 32.7, g: 1.04 },
  yoru:    { t100: 3.7, t200: 5.3, mile: 11.4, top: 270, stop: 34.0, g: 1.05 },
  vespera: { t100: 5.5, t200: 12.7, mile: 13.7, top: 290, stop: 39.0, g: 0.87 },
  tenrai:  { t100: 2.9, t200: 4.0, mile: 10.0, t300: 15, top: 350, stop: 32.0, g: 1.16 },
  ryusei:  { t100: 4.4, t200: 8.0, mile: 12.4, top: 290, stop: 34.5, g: 1.02 },
  skadi:   { t100: 2.8, t200: 5.0, mile: 10.4, t300: 14.5, top: 420, stop: 30.5, g: 1.3 },
  aliseo:  { t100: 2.9, t200: 4.7, mile: 10.3, top: 330, stop: 31.0, g: 1.15 },
  bike:    { t100: 3.2, t200: 4.0, mile: 10.2, top: 303, stop: 38.0, g: 1.25 },
};
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false, ...o });
const press = (o = {}) => ({ steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...o });
const roll = (car, V) => { const b = freshBody(car); b.V = V; b.throttle = 0.5; while (b.gear < gearsOf(car) && V > gearTop(car, b.gear) * 0.95) b.gear++; b.temp = 0.7; return b; };

export function measure(car) {
  const m = {}, b = freshBody(car); b.temp = 0.7; let d = 0;
  for (let t = 0; t < 90; t += DT) { stepBody(b, press({ throttle: 1 }), env(), DT, {}); d += b.V * DT; if (!m.t100 && b.V > 100 / KMH) m.t100 = t; if (!m.t200 && b.V > 200 / KMH) m.t200 = t - m.t100; if (!m.t300 && b.V > 300 / KMH) m.t300 = t; if (!m.mile && d > 402.3) { m.mile = t; m.trap = b.V * KMH; } }
  m.top = b.V * KMH;
  for (const [k, v] of [['stop', 100], ['stop200', 200]]) { const s = roll(car, v / KMH); m[k] = 0; while (s.V > 0.3) { stepBody(s, press({ brake: 1 }), env(), DT, {}); m[k] += s.V * DT; } }
  // round a steady circle at a steady speed: the most it pulls at any angle of the wheel, held for a second
  for (const [k, v] of [['g', 100], ['g250', 250]]) { m[k] = 0; for (let steer = 0.3; steer <= 1.001; steer += 0.05) { const c = roll(car, v / KMH); let a = 0, n = 0; for (let t = 0; t < 3; t += DT) { c.throttle = 0.3; stepBody(c, press({ steer, throttle: 0.3, analog: true }), env(), DT, {}); c.V = v / KMH; if (t > 2) { a += Math.abs(c.lat); n++; } } if (Math.abs(c.beta) < 0.2) m[k] = Math.max(m[k], a / n / G); } }
  return m;
}
if (process.argv[1]?.endsWith('figures.test.mjs')) {
  let bad = 0; const cell = (v, w, d = 2) => { const e = v / w - 1; if (Math.abs(e) > 0.05) bad++; return `${v.toFixed(d)}/${w}${Math.abs(e) > 0.05 ? `(${(e * 100).toFixed(0)}%)` : ''}`.padEnd(16); };
  console.log('ours/sheet'.padEnd(10), '0-100'.padEnd(16), '100-200'.padEnd(16), 'quarter mile'.padEnd(16), 'top'.padEnd(16), '100-0'.padEnd(16), 'g at 100'.padEnd(16), '0-300'.padEnd(16), 'g at 250, 200-0 m, 0-300 s');
  for (const [k, w] of Object.entries(SHEET)) { const m = measure(CARS[k]); console.log(k.padEnd(10), cell(m.t100, w.t100), cell(m.t200, w.t200), cell(m.mile, w.mile), cell(m.top, w.top, 0), cell(m.stop, w.stop, 1), cell(m.g, w.g), w.t300 ? cell(m.t300, w.t300, 1) : '-'.padEnd(16), `${m.g250.toFixed(2)}, ${m.stop200.toFixed(0)}, ${m.t300 ? m.t300.toFixed(1) : 'never'}`); }
  // honest means: engines keep a believable share of their power, and the air pushes on a believable size of car. No parachutes, no choked engines
  for (const [k, c] of Object.entries(CARS)) { assert.ok(c.eta >= 0.7 && c.eta <= 0.95, `${k} loses too much of its engine: ${c.eta}`); assert.ok(c.bike ? c.cda > 0.2 && c.cda < 0.5 : c.cda >= 0.5 && c.cda <= 1.2, `${k}: ${c.cda} m2 of air`); }
  // and the air: what a car pulls beyond its standing grip grows with the square of its speed
  for (const c of Object.values(CARS)) { const at = (v) => gripAt(c, v, { grip: 1 }) - c.grip; assert.ok(Math.abs(at(80) - 4 * at(40)) < 1e-9); }
  for (const [k, c] of Object.entries(CARS)) { const w = SHEET[k], [, kg, s, kmh, g] = c.papers; assert.ok(w, `${k} has no figures`); assert.deepEqual([s, kmh, g], [w.t100, w.top, w.g], `the garage says something else about ${k}`); assert.ok(Math.abs(c.mass * 1000 - kg - 80) < 25, `${k} is not the weight it says, and a driver`); }
  assert.equal(bad, 0, `${bad} figures are more than 5 percent out`); console.log('FIGURES: every car does what its papers say, within 5 percent');
}
