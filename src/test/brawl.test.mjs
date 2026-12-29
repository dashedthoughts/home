// STREET FIGHT (brawl.js): a whole race on two maps with a plain pair of hands that strikes whoever is beside it.   node test/brawl.test.mjs   (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { CARS, MODES, BRAWLERS } from '../src/game/config.js';
import { driver } from './hands.mjs';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')); } };
function run(map, o = {}) {
  T.useMap(map); const ev = []; let end = null, S = null; const sim = createSim({ mode: 'play', seed: o.seed || 1, config: { mode: 'brawl', map, car: o.car || 'bike', difficulty: o.difficulty || 'street', police: false, raced: 9 }, onEvent: (e) => { ev.push({ ...e, at: S?.raceT || 0 }); if (e.type === 'over' || e.type === 'complete') end = e; } }); S = sim.S; const go = driver({ pace: 0.9 });
  let cd = 0, gone = 0, most = 0, crowd = 0, rode = 0; for (let t = 0; t < 400 && !end; t += STEP) {
    go(sim.input, S, sim); cd -= STEP; if (o.fight !== false && cd <= 0) { const R = S.rivals.find((r) => !r.brawl.down && Math.abs(r.d - S.d) < 1.8 && Math.abs(r.x - S.x) < 2.4); if (R) { sim.input[R.x < S.x ? 'punchL' : 'punchR'] = true; cd = 0.6; } } sim.step(STEP);
    if (S.count <= 0 && S.end - S.d > 450 && S.raceT > 6 && !S.down) { if (S.rivals.some((r) => Math.abs(r.d - S.d) < 2.2 && Math.abs(r.x - S.x) < 2.6)) gone = 0; else most = Math.max(most, gone += STEP); } crowd = Math.max(crowd, S.rivals.filter((r) => r.brawl.phase !== 'far').length);
    if (S.rivals.filter((r) => Math.abs(r.d - S.d) < 120).length > 2) rode += STEP; o.each?.(S);
  }
  const of = (type, f = () => true) => ev.filter((e) => e.type === type && f(e)).length, q = { S, sim, ev, end, most, crowd, near: rode / S.raceT, mine: of('blow', (e) => e.by === 'YOU'), his: of('blow', (e) => e.on === 'YOU'), floored: of('floored', (e) => e.by === 'YOU'), fell: of('floored', (e) => e.who === 'YOU'), downs: of('down'), beside: of('alongside') };
  say(map, o.difficulty || 'street', o.fight === false ? 'no fists' : '', JSON.stringify({ end: end?.reason, pos: end?.pos, t: +S.raceT.toFixed(0), most: +most.toFixed(1), crowd, near: +q.near.toFixed(2), beside: q.beside, mine: q.mine, his: q.his, floored: q.floored, fell: q.fell, downs: q.downs, hits: S.hits })); return q;
}
const races = ['kite', 'tokyo'].map((map) => { let was = new Map(), back = 0; const q = run(map, { each(S) { for (const R of S.rivals) { const d = R.brawl.down; if (was.get(R) > 0 && !d) back++; was.set(R, d); assert.ok(Number.isFinite(R.d + R.x + R.V + S.d + S.x)); } } }); return { map, back, ...q }; });
for (const q of races) check(`${q.map}: a whole race, somebody beside you every twelve seconds, blows land, riders fall and come back`, () => {
  assert.equal(q.end?.reason, 'finish'); assert.equal(q.end.field, 7); assert.ok(q.most < 12, `alone for ${q.most.toFixed(1)} s`); assert.ok(q.mine >= 6, `${q.mine} blows of yours`); assert.ok(q.floored >= 2, `${q.floored} floored`); assert.ok(q.back >= q.floored - 1, `${q.back} of ${q.floored} back`); assert.equal(q.end.downs, q.floored); assert.ok(q.near > 0.8, `three of them near you ${q.near.toFixed(2)} of the time`);
});
check('who does not strike back is struck, goes down, gets up and still comes home', () => { const q = run('kite', { fight: false, difficulty: 'redline' }); assert.equal(q.end?.reason, 'finish'); assert.ok(q.his >= 5, `${q.his} blows`); assert.ok(q.fell >= 1); assert.ok(q.crowd <= 2); });
check('on EASY never two of them at once', () => { const q = run('kite', { difficulty: 'chill' }); assert.equal(q.crowd, 1); assert.equal(q.end?.reason, 'finish'); });
check('a street fight is for bikes: a car stays outside, the bike used last is the one you get', () => {
  T.useMap('kite'); const at = (config) => createSim({ mode: 'play', seed: 1, config: { mode: 'brawl', map: 'kite', ...config } }); assert.equal(at({ car: 'wedge' }).config.car, 'bike'); assert.equal(at({ car: 'wedge', bike: 'kolben' }).config.car, 'kolben'); assert.equal(at({ car: 'vektor' }).config.car, 'vektor');
  const s = at({ car: 'veleno' }); s.configure({ car: 'wedge' }); assert.ok(CARS[s.config.car].bike); assert.equal(new Set(BRAWLERS.map((r) => r.car)).size, 5); assert.ok(BRAWLERS.every((r) => CARS[r.car].bike)); assert.ok(MODES.brawl.bikes);
});
check('no other mode knows about it', () => { T.useMap('kite'); for (const mode of ['race', 'trial', 'zen', 'roam']) { const s = createSim({ mode: 'play', seed: 1, config: { mode, map: 'kite', car: 'wedge' } }); s.input.punchL = true; for (let i = 0; i < 1200; i++) s.step(STEP); assert.equal(s.S.brawl, null); assert.equal(s.config.car, 'wedge'); assert.ok(s.S.rivals.every((r) => !r.brawl && !r.aim)); } });
console.log(failed ? `brawl: ${failed} FAILED, ${n} ok` : `brawl: ${n} checks ok`); process.exit(failed ? 1 : 0);
