// THE LAST RIDER (src/game/last.js): shut before, open after, kept for good, and a race that can be won and lost.   node test/last.test.mjs
import assert from 'node:assert/strict';
import { LAST, ROAD, createLast, isLast, lastPatch, lastTold, skyTold, foesOf } from '../src/game/last.js';
import { createSeason, fresh, KEY } from '../src/game/season.js';
import { BRAWLERS, STREETS, LIVERIES, CARS } from '../src/game/config.js';
import { raced } from '../src/game/track/routes.js';
import { createSim, STEP } from '../src/game/sim.js';
import { useMap } from '../src/game/track/circuit.js';
import { driver } from './hands.mjs';
import { boardsOf } from '../src/game/render/races.js';

const check = (name, f) => { f(); console.log(`ok  ${name}`); };
const shop = (o = {}) => { const m = new Map(Object.entries(o)); return { get: (k) => structuredClone(m.get(k)), set: (k, v) => m.set(k, structuredClone(v)) }; };
const through = (n) => { const places = {}; for (let l = 0; l < 3; l++) for (const r of STREETS) if (Object.keys(places).length < n) places[`${r.id}-${l}`] = 2; return { ...fresh(), places }; };
const both = (book, o = {}) => { const s = shop({ ...(book ? { [KEY]: book } : {}), ...o }), Z = createSeason(s); return { s, Z, L: createLast(s, () => Z) }; };

check('a sky you picked stands over the one a road brings, and only then', () => { const on = (c) => ({ ...c, ...lastTold(c, {}), ...skyTold(c) }), c = { mode: 'brawl', ...lastPatch(), time: 'outrun', weather: 'rain' }; assert.equal(on(c).time, ROAD.sky); assert.equal(on({ ...c, ownSky: true }).time, 'outrun'); assert.equal(on({ ...c, ownSky: true }).weather, 'rain'); assert.ok(on(c).fight); });
check('shut until all fifteen roads are through, then open', () => { assert.equal(both().L.open, false); assert.equal(both(through(14)).L.open, false); assert.equal(both(through(15)).L.open, true); });
check('whoever finished a season before this finds him at once, and a new season does not send him away', () => {
  assert.equal(both({ ...fresh(), seasons: 1 }).L.open, true); const q = both({ ...through(15), seasons: 1 }); q.Z.anew(); assert.equal(q.L.open, true); assert.equal(q.L.beaten, false);
  q.L.settle({ route: ROAD.id, reason: 'finish', pos: 1 }); q.Z.anew(); assert.equal(q.L.beaten, true); assert.equal(createLast(q.s, () => createSeason(shop())).open, true, 'also when the season itself is gone');
});
check('tried without limit, counted, and the first win says so once', () => {
  const { L, Z } = both({ ...fresh(), seasons: 1 }), cash = Z.state.cash; for (const e of [{ reason: 'finish', pos: 2 }, { reason: 'wreck', pos: 1 }, { reason: 'busted', pos: 2 }]) assert.deepEqual(L.settle({ route: 'last', ...e }), { won: false, first: false }); assert.equal(L.beaten, false);
  assert.deepEqual(L.settle({ route: 'last', reason: 'finish', pos: 1 }), { won: true, first: true }); assert.deepEqual(L.settle({ route: 'last', reason: 'finish', pos: 1 }), { won: true, first: false }); assert.deepEqual(L.state, { tried: 5, beat: 2 }); assert.equal(L.settle({ route: 'high-0', reason: 'finish', pos: 1 }), null); assert.equal(Z.state.cash, cash, 'no money in it');
  for (const bad of [null, 7, 'x', { tried: -1, beat: 1.5 }]) assert.deepEqual(createLast(shop({ 'rl:last': bad }), () => Z).state, { tried: 0, beat: 0 });
});
const C = (car = 'bike') => { const c = { mode: 'brawl', car, raced: 9, ...lastPatch() }; return { ...c, ...lastTold(c, { weapon: null, armour: 1, tune: 1 }) }; };
check('his race is found by its settings, and by nothing else', () => {
  assert.ok(isLast(C())); assert.equal(isLast({ ...C(), mode: 'race' }), false); assert.equal(isLast({ ...C(), street: { road: 'high', level: 0 } }), false); assert.equal(raced('brawl', ROAD.map, 'last'), ROAD); assert.equal(raced('race', ROAD.map, 'last').id, ROAD.map); assert.equal(lastTold({ mode: 'brawl', street: null, route: null, map: 'tokyo' }), null);
  assert.equal(foesOf({}), BRAWLERS); assert.equal(foesOf(C()).length, 1); assert.ok(boardsOf(ROAD.map).some(([name]) => name === `start-${ROAD.road}`), 'his start has its board'); assert.ok(CARS[LAST.car].bike); assert.ok(LIVERIES.some((l) => l.lock === 'last'));
});
const ride = (pace, fists, seed) => { const c = C(); useMap(c.map); let end = null; const sim = createSim({ mode: 'play', seed, config: c, onEvent: (e) => { if (e.type === 'over' || e.type === 'complete') end = e; } }), S = sim.S, go = driver({ pace }); assert.equal(S.rivals.length, 1); assert.equal(S.rivals[0].name, LAST.name); let cd = 0, blows = 0, most = 0;
  for (let t = 0; t < 300 && !end; t += STEP) { go(sim.input, S, sim); cd -= STEP; const R = S.rivals[0]; most = Math.max(most, S.patrol.length); if (fists && cd <= 0 && !R.brawl.down && Math.abs(R.d - S.d) < 1.8 && Math.abs(R.x - S.x) < 2.4) { sim.input[R.x < S.x ? 'punchL' : 'punchR'] = true; cd = 0.5; } sim.step(STEP); if (S.brawl.wound > 0) blows++; } assert.equal(most, 0, 'no police'); assert.equal(end?.field, 2); return end; };
check('the race itself: two of them, no police, it can be won and it can be lost', () => { const all = []; for (const [p, f] of [[0.99, true], [0.95, true], [0.8, false]]) for (const seed of [1, 2]) all.push(ride(p, f, seed)); assert.ok(all.every((e) => e.reason === 'finish' || e.reason === 'wreck')); const won = all.map((e) => e.reason === 'finish' && e.pos === 1); assert.ok(won.some(Boolean), 'nobody can beat him'); assert.ok(won.some((w) => !w), 'everybody beats him'); });
