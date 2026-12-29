// Police on motorbikes in a street fight (patrol.js): when they join, that a quick man always gets away from them and a slow one does not, and whole races with them.   node test/patrol.test.mjs   (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { ARREST, UNIT } from '../src/game/patrol.js';
import { heading } from '../src/game/hits.js';
import { driver } from './hands.mjs';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')); } };
function make(map, config = {}, seed = 5) { T.useMap(map); const out = { ev: [], end: null }; const sim = createSim({ mode: 'play', seed, config: { mode: 'brawl', map, car: 'bike', difficulty: 'street', police: true, raced: 9, ...config }, onEvent: (e) => { out.ev.push({ ...e, at: out.S?.raceT || 0 }); if (e.type === 'over' || e.type === 'complete') out.end = e; } }); return Object.assign(out, { sim, S: sim.S, of: (t) => out.ev.filter((e) => e.type === t) }); }
const turn = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** alone on the road with one of them, gap metres ahead of you, both doing V */
function alone(map, gap, V, config) {
  const q = make(map, config), { sim, S } = q; for (let i = 0; i < 500; i++) sim.step(STEP); S.raceT = 40; S.d = S.from + 900; S.x = 1; S.cars = []; S.nextT = 1e9; Object.assign(S.B, { V, phi: 0, beta: 0 }); S.rivals.forEach((R, i) => { R.d = S.d + 300 + i * 9; R.V = 40; });
  sim.patrol.join(); const R = S.patrol[0]; Object.assign(R, { d: S.d + gap, x: -1.5, V: V || 20 }); return Object.assign(q, { R });
}
/** what: 'quick' = straight back with the throttle open, 'slow' = on the brake all the way, 'stand' = never moves at all */
function fallen(map, gap, V, what, config) {
  const q = alone(map, gap, V, config), { sim, S, R } = q; let t = 0, up = 0, most = 0, d = R.d, x = R.x, h = heading(R), jump = 0, whirl = 0; if (what !== 'stand') sim.tumble(1);
  for (; t < 13 && !q.end; t += STEP) {
    sim.input.throttle = what === 'quick' ? 1 : 0; sim.input.brake = what === 'quick' ? 0 : 1; if (what === 'stand') S.B.V = 0; sim.step(STEP); most = Math.max(most, S.bust); assert.ok(Number.isFinite(R.d + R.x + R.V + R.yaw + S.bust)); T.sample(T.main, T.wrap(R.d), Q);
    assert.ok(Math.abs(R.x) < Q.bl + 0.5, `he rides ${R.x} m from the middle`); jump = Math.max(jump, Math.hypot(R.d - d, R.x - x) - Math.hypot(R.V, R.vx) * STEP * 1.6); const to = heading(R); whirl = Math.max(whirl, turn(to - h)); d = R.d; x = R.x; h = to; if (!S.down && !up && what !== 'stand') up = t; if (up && t > up + 2.5) break;
  } return { ...q, t, up, most, jump, whirl };
}
const Q = {}, GAPS = [-90, -40, -12, -3, 6, 25, 60];
for (const map of ['tokyo', 'pass', 'kite']) check(`${map}: whoever runs straight back to his bike is never arrested, on any level, wherever they are`, () => {
  let seen = 0; for (const difficulty of ['street', 'redline']) for (const V of [22, 45]) for (const gap of V === 22 ? GAPS : [-40, -3, 6]) { const r = fallen(map, gap, V, 'quick', { difficulty }); assert.equal(r.end, null, `arrested after ${r.t.toFixed(1)} s, he ${gap} m from you at ${V} m/s, ${difficulty}`); assert.ok(r.up > 0 && r.up < 10); assert.ok(r.jump < 0.12, `he jumps ${r.jump.toFixed(2)} m`); assert.ok(r.whirl < 0.12, `he turns ${r.whirl.toFixed(2)} rad in a step`); if (r.most > 0.05) seen++; } say(map, 'saw the meter', seen);
});
check('who takes his time is, with the word first', () => { let got = 0; for (const gap of GAPS) { const r = fallen('tokyo', gap, 40, 'slow'); say('slow', gap, r.end?.reason || 'free', r.t.toFixed(1), r.most.toFixed(2)); if (!r.end) continue; got++; assert.equal(r.end.reason, 'busted'); assert.equal(r.of('arrest').length, 1); assert.ok(r.of('boxed').length >= 1); assert.ok(r.of('arrest')[0].at - r.of('boxed')[0].at > 0.4); } assert.ok(got >= 2, `${got} arrests`); });
check('who stands about is arrested, from before and from behind, and the race is over', () => { for (const gap of GAPS) { const r = fallen('tokyo', gap, 0, 'stand'); assert.equal(r.end?.reason, 'busted', `${gap}`); assert.ok(r.S.over); assert.equal(r.S.reason, 'busted'); assert.ok(r.t > 1.6 && r.t < 12.5, `${gap}: ${r.t}`); assert.ok(r.jump < 0.12 && r.whirl < 0.12, `${gap}: ${r.jump} ${r.whirl}`); const by = r.of('arrest')[0].by; assert.equal(by, 'UNIT 1'); assert.ok(Math.hypot(r.R.d - r.S.d, r.R.x - r.S.x) <= ARREST.near + 0.1); } });
check('riding by, or with him far off, nothing happens to you', () => { const q = alone('kite', -3, 30); const { sim, S, R } = q; for (let i = 0; i < 1200; i++) { S.B.V = 30; S.B.phi = 0; S.x = 1; R.d = S.d - 1; R.x = -0.5; R.V = 30; S.cars = []; sim.step(STEP); } assert.equal(S.bust, 0); assert.equal(q.end, null); });
check('knocked off he comes back once, without his baton, and then he is gone', () => {
  const { sim, S, R, of } = alone('kite', -12, 24); assert.equal(R.brawl.weapon, 'baton'); assert.ok(R.cop && R.kind === 'rival'); assert.ok(!S.rivals.includes(R)); const drop = () => { R.brawl.down = 1e-4; R.brawl.side = R.brawl.to = 1; }; const ride = (s) => { for (let i = 0; i < s / STEP; i++) { S.B.V = 24; S.B.phi = 0; S.B.beta = 0; S.x = 0; S.cars = []; S.down = 0; S.foot = null; sim.step(STEP); } };
  drop(); ride(0.5); assert.ok(R.brawl.foot); ride(9); assert.equal(R.brawl.down, 0); assert.equal(R.brawl.foot, null); assert.equal(R.brawl.weapon, null); assert.ok(R.brawl.hp > 1); assert.ok(S.patrol.includes(R)); drop(); ride(4); assert.ok(R.brawl.down > 3); assert.equal(R.brawl.foot.phase, 'up'); ride(12); assert.equal(S.patrol.length, 0); assert.equal(of('mount').filter((e) => e.id === R.id).length, 1);
});
const strike = () => { const go = driver({ pace: 0.9 }); let cd = 0; return (sim, S) => { go(sim.input, S, sim); cd -= STEP; if (cd > 0) return; const R = S.rivals.find((r) => !r.brawl.down && Math.abs(r.d - S.d) < 1.8 && Math.abs(r.x - S.x) < 2.4); if (R) { sim.input[R.x < S.x ? 'punchL' : 'punchR'] = true; cd = 0.6; } }; };
function race(map, config, seed) {
  const q = make(map, config, seed), { sim, S } = q, hands = strike(); let most = 0, near = 0; const marks = new Set(), was = new Map(); for (let t = 0; t < 400 && !q.end; t += STEP) {
    hands(sim, S); const down = S.down; sim.step(STEP); most = Math.max(most, S.patrol.filter((R) => R.falls < UNIT.falls).length); assert.equal(S.cops.length, 0, 'police cars stay away'); assert.equal(S.heat, 0); if (S.down) assert.ok(S.down < 10, 'down for ever'); assert.ok(Number.isFinite(S.d + S.x + S.B.V + S.bust + S.hp));
    for (const R of [...S.rivals, ...S.patrol]) { assert.ok(Number.isFinite(R.d + R.x + R.V + R.yaw)); if (R.brawl.down && !(R.falls >= UNIT.falls)) assert.ok(R.brawl.down < 10.2, `${R.name} down for ${R.brawl.down.toFixed(1)}`); } for (const R of S.patrol) { if (Math.abs(R.d - S.d) < 70) near += STEP / S.patrol.length; marks.add(R.brawl.mark); if (R.brawl.phase !== 'far') assert.ok(!S.down || down < 0.1); }
    if (q.of('arrest').length) assert.equal(S.reason, 'busted');
  }
  say(map, JSON.stringify(config), q.end?.reason, S.raceT.toFixed(0), 'units', q.of('unit').map((e) => e.at.toFixed(0)).join(' '), 'near', near.toFixed(0), 'marks', [...marks].join(' '), 'downs', q.of('down').length, 'bowled', q.of('bowled').length, 'boxed', q.of('boxed').length); return { ...q, most, near, marks };
}
check('a whole race on NORMAL: one of them joins after a while, goes for more than you, and nobody rides better for being watched', () => { const q = race('kite', {}); assert.ok(['finish', 'busted', 'wreck'].includes(q.end?.reason)); assert.equal(q.of('unit').length, 1); assert.ok(q.of('unit')[0].at > UNIT.first[0]); assert.equal(q.most, 1); assert.ok(q.near > 30); assert.ok(q.marks.size >= 3, [...q.marks].join()); assert.ok(!q.end.standings.some((r) => /UNIT/.test(r.name))); assert.equal(q.end.field, 7); });
check('two on the last level, one on the first, with a season; none on EASY alone, on the circuit, or switched off', () => {
  const two = race('kite', { difficulty: 'redline', fight: { road: 'kite', level: 2 } }); assert.equal(two.of('unit').length, 2); assert.equal(two.most, 2); assert.notEqual(two.of('unit')[0].name, two.of('unit')[1].name);
  const short = (map, config) => { const q = make(map, config), { sim, S } = q, hands = strike(); for (let t = 0; t < 45 && !q.end; t += STEP) { hands(sim, S); sim.step(STEP); assert.equal(S.cops.length, 0); } return q.of('unit').length; };
  assert.equal(short('kite', { difficulty: 'chill', fight: { road: 'kite', level: 0 } }), 1); assert.equal(short('kite', { difficulty: 'chill' }), 0); assert.equal(short('suzuka', { difficulty: 'redline' }), 0); assert.equal(short('kite', { police: false }), 0);
});
check('no other mode has them: there the cars still come', () => { for (const mode of ['race', 'roam', 'trial']) { const { sim, S } = make('kite', { mode }); for (let i = 0; i < 600; i++) sim.step(STEP); assert.equal(S.patrol.length, 0); assert.equal(S.foot, null); } const { sim, S } = make('kite', { mode: 'race' }); for (let i = 0; i < 600; i++) sim.step(STEP); sim.police.force(1); for (let i = 0; i < 100; i++) sim.step(STEP); assert.ok(S.cops.length > 0); });
console.log(failed ? `patrol: ${failed} FAILED, ${n} ok` : `patrol: ${n} checks ok`); process.exit(failed ? 1 : 0);
