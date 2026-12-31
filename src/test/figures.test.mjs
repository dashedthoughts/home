// The figures. Every car is put on a straight and on a circle, driven by the real physics (stepBody), timed, and held against the sheet below,
// each car after its real one, nobody more than 20 percent off the best: 0 to 100, 100 to 200, a quarter mile, top speed, 100 to 0 and what it pulls round a steady bend. Within 5 percent.
//   node test/figures.test.mjs        prints the whole table. Change a figure on the sheet and here together
import assert from 'node:assert/strict';
import { freshBody, stepBody, gearTop, gearsOf, gripAt, DT } from '../src/game/physics.js';
import { CARS } from '../src/game/config.js';

const G = 9.81, KMH = 3.6;
//                  0-100  100-200  400 m   top   100-0   g at 100 km/h
export const SHEET = {
  wedge:   { t100: 2.7, t200: 3.65, mile: 9.6, top: 390, stop: 21.5, g: 1.67 },
  yoru:    { t100: 2.4, t200: 3.15, mile: 9.1, top: 365, stop: 21.5, g: 1.62 },
  vespera: { t100: 2.75, t200: 3.7, mile: 9.6, top: 385, stop: 22.5, g: 1.6 },
  tenrai:  { t100: 2.3, t200: 3.1, mile: 9.0, top: 415, stop: 20, g: 1.76 },
  ryusei:  { t100: 2.7, t200: 3.5, mile: 9.6, top: 375, stop: 21, g: 1.77 },
  skadi:   { t100: 2.45, t200: 3.1, mile: 9.1, top: 425, stop: 20.5, g: 1.66 },
  aliseo:  { t100: 2.4, t200: 3.35, mile: 9.2, top: 395, stop: 19.5, g: 1.8 },
  sturm:   { t100: 2.4, t200: 3.2, mile: 9.1, top: 405, stop: 20.5, g: 1.75 },
  colosse: { t100: 2.45, t200: 3.05, mile: 9.05, top: 415, stop: 22, g: 1.62 },
  bike:    { t100: 2.35, t200: 3.25, mile: 9.1, top: 356, stop: 21.5, g: 1.85 },
  veleno:  { t100: 2.3, t200: 3.15, mile: 9.0, top: 362, stop: 22.5, g: 1.9 },
  diva:    { t100: 2.5, t200: 3.45, mile: 9.35, top: 368, stop: 22, g: 1.78 },
  vektor:  { t100: 2.4, t200: 3.1, mile: 9.1, top: 378, stop: 23, g: 1.66 },
  kurenai: { t100: 2.3, t200: 3.4, mile: 9.2, top: 360, stop: 23, g: 1.68 },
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
  for (const [k, c] of Object.entries(CARS)) { assert.ok(c.eta >= 0.7 && c.eta <= 0.95, `${k} loses too much of its engine: ${c.eta}`); assert.ok(c.bike ? c.cda >= 0.2 && c.cda < 0.5 : c.cda >= 0.5 && c.cda <= 1.2, `${k}: ${c.cda} m2 of air`); }
  // and the air: what a car pulls beyond its standing grip grows with the square of its speed
  for (const c of Object.values(CARS)) { const at = (v) => gripAt(c, v, { grip: 1 }) - c.grip; assert.ok(Math.abs(at(80) - 4 * at(40)) < 1e-9); }
  for (const [k, c] of Object.entries(CARS)) { const w = SHEET[k], [, kg, s, kmh, g] = c.papers; assert.ok(w, `${k} has no figures`); assert.deepEqual([s, kmh, g], [w.t100, w.top, w.g], `the garage says something else about ${k}`); assert.ok(Math.abs(c.mass * 1000 - kg - 80) < 25, `${k} is not the weight it says, and a driver`); }
  // the owner's order of 25 December: variety, after the real cars. Nobody is more than 20 percent off the best at anything, on the sheet and on the road, and the two hypercars are ahead of the grand tourer
  { const did = Object.fromEntries(Object.entries(CARS).map(([k, c]) => [k, measure(c)])), KEYS = ['t100', 't200', 'mile', 'top', 'stop', 'g'];
    for (const [name, T, most] of [['sheet', SHEET, 1.2], ['road', did, 1.21 /* a time is counted in steps */]]) { for (const q of KEYS) { const v = Object.values(T).map((c) => c[q]), r = Math.max(...v) / Math.min(...v); assert.ok(r <= most, `${name}, ${q}: ${r.toFixed(3)} from best to worst`); } for (const k of ['tenrai', 'skadi']) assert.ok(T[k].t100 < T.wedge.t100 && T[k].t200 < T.wedge.t200 && T[k].top > T.wedge.top, `${name}: ${k} is not ahead of the grand tourer`); } }
  assert.equal(bad, 0, `${bad} figures are more than 5 percent out`); console.log('FIGURES: every car does what its papers say, within 5 percent');
}
