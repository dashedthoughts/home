// #/play?open=all: everything is open, and nothing that is kept is touched
import assert from 'node:assert/strict';
import * as custom from '../src/game/custom.js';
import { trying, allOpen } from '../src/lib/trying.js';

const kept = { 'nc2:best:rl:unlocks': '{"win":1}', 'nc2:best:rl:lap:tokyo:hibari': '{"t":90}', 'nc2:redline': '{"v":2,"car":"vespera","livery":1}' }, box = new Map(Object.entries(kept));
globalThis.localStorage = { get length() { return box.size; }, key: (i) => [...box.keys()][i], getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
assert.ok(trying('#/play?open=all') && trying('#/play?light=field&open=all')); for (const a of ['', '#/play', '#/play?open=1', '#/play?light=field', '#/open=all']) assert.ok(!trying(a), a);

globalThis.location = { hash: '#/play?open=all' };
const S = await import('../src/lib/store.js'), { createSeason, KEY, LEVELS } = await import('../src/game/season.js'), { createLast } = await import('../src/game/last.js'), { due, undercloth, WON } = await import('../src/game/line.js'), { LIVERIES, WRAPS } = await import('../src/game/config.js');
const u = S.getBestBy('rl:unlocks'); for (const list of [LIVERIES, WRAPS, ...Object.values(custom).filter(Array.isArray)]) for (const o of list) if (o?.lock) assert.ok(u[o.lock], `${o.name} is still locked`);
const w = S.getBestBy(WON); assert.ok(!due(w)); assert.deepEqual(undercloth(w, { white: true }), [true, true, true, true]);
const store = { get: S.getBestBy, set: S.setBestBy }, Z = createSeason(store); assert.equal(KEY, 'rl:season'); for (let l = 0; l < LEVELS; l++) assert.ok(Z.open(l), `level ${l + 1}`); assert.ok(Z.finished && Z.state.cash > 1e6); assert.ok(createLast(store, () => Z).open, 'the last rider');
const c = S.getRaceConfig(); assert.equal(c.car, 'vespera'); S.setRaceConfig({ ...c, car: 'tenrai' }); assert.equal(S.getRaceConfig().car, 'tenrai', 'a choice holds while the page is open'); S.setBestBy('rl:raced', 7); assert.equal(S.getBestBy('rl:raced'), 7); S.setBestBy(KEY, { v: 1 });
assert.deepEqual(Object.fromEntries(box), kept, 'nothing that is kept has changed'); assert.ok(allOpen() !== allOpen());

globalThis.location = { hash: '#/play' }; const N = await import('../src/lib/store.js?plain'); assert.deepEqual(N.getBestBy('rl:unlocks'), { win: 1 }); assert.equal(N.getBestBy(WON), 0); N.setBestBy('rl:raced', 1); assert.equal(box.get('nc2:best:rl:raced'), '1'); // the page as everybody has it
console.log('trying: ok');
