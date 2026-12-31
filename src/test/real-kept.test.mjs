// Balanced and Real are kept apart in what a player keeps: laps, ghosts, races, the speeds of a free drive. And a saved game from before opens.
//   node test/real-kept.test.mjs
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const box = new Map(); globalThis.localStorage = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k), key: (i) => [...box.keys()][i] ?? null, get length() { return box.size; } }; globalThis.window ||= Object.assign(new EventTarget(), { localStorage: globalThis.localStorage, matchMedia: () => ({ matches: false, addEventListener() {} }), location: { hash: '', search: '' } }); globalThis.document ||= Object.assign(new EventTarget(), { documentElement: { dataset: {} } });
const at = resolve(dirname(fileURLToPath(import.meta.url)), '../src'), out = await build({ stdin: { resolveDir: at, loader: 'js', contents: "export * from './lib/store.js'; export { keyFor, record, bestOf, raceOf } from './game/Races.jsx'; export { createDiary, memory } from './game/Roam.jsx'; export { DEFAULT_CONFIG, CARS, paintFor } from './game/config.js'; export { FIT } from './game/custom.js'; export { garageOf, carOf } from './game/real.js';" }, bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', loader: { '.css': 'text' }, define: { 'process.env.NODE_ENV': '"production"' }, plugins: [{ name: 'raw', setup(b) { b.onResolve({ filter: /\?raw$/ }, () => ({ path: 'x', namespace: 'raw' })); b.onLoad({ filter: /.*/, namespace: 'raw' }, () => ({ contents: 'export default ""' })); } }], banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }, external: ['node:*'] });
const G = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text.replace('import.meta.url', JSON.stringify(import.meta.url))).toString('base64')}`);
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); }, cfg = (o) => ({ ...G.DEFAULT_CONFIG, map: 'kite', car: 'tenrai', ...o });

ok('laps and ghosts: one set under each, and neither touches the other', () => {
  for (const kind of ['lap', 'ghost2', 'race']) for (const map of ['kite', 'tokyo', 'suzuka', 'pass']) for (const mode of ['race', 'trial']) { box.clear(); const b = cfg({ map, mode }), r = { ...b, stats: 'real' }; G.setBestBy(G.keyFor(kind, b), { t: 80 }); assert.equal(G.getBestBy(G.keyFor(kind, r)), 0); G.setBestBy(G.keyFor(kind, r), { t: 95 }); assert.deepEqual(G.getBestBy(G.keyFor(kind, b)), { t: 80 }); G.setBestBy(G.keyFor(kind, b), { t: 79 }); assert.deepEqual(G.getBestBy(G.keyFor(kind, r)), { t: 95 }); }
});
ok('the result of a race is a record only among its own', () => {
  box.clear(); const b = cfg({ mode: 'race' }), r = { ...b, stats: 'real' }, R = G.raceOf(b), end = (time) => ({ mode: 'race', reason: 'finish', pos: 1, time, value: time }); if (!R) return; G.record(R, b, end(100)); const was = G.getBestBy(G.keyFor('race', b)); G.record(R, r, end(90)); assert.deepEqual(G.getBestBy(G.keyFor('race', b)), was); assert.ok(G.getBestBy(G.keyFor('race', r))); assert.notDeepEqual(G.getBestBy(G.keyFor('race', r)), was);
});
ok('a free drive: what is found is found, its speeds and scores are kept apart', () => {
  box.clear(); const S = (o) => ({ found: [2], marks: { zones: {}, cams: {}, wins: {}, runs: {}, duels: {}, races: {}, ...o } }), d = G.createDiary(); d.open(false); d.save(S({ zones: { a: 900 }, cams: { c: 80 }, runs: { x: 60 }, duels: { q: { beat: 2, t: 50 } } }), 'kite');
  const m = d.open(true); assert.ok(m.zones.a > 0 && m.zones.a < 1); assert.ok(m.cams.c < 1 && m.runs.x < 1); assert.deepEqual(m.duels.q, { beat: 2, t: 0 }); assert.deepEqual(m.files.kite, [2]);
  d.save(S({ zones: { a: 300, b: 200 }, cams: { c: 95 }, runs: { x: 40 }, duels: { q: { beat: 3, t: 70 } } }), 'kite'); const back = d.open(false); assert.equal(back.zones.a, 900); assert.equal(back.cams.c, 80); assert.equal(back.runs.x, 60); assert.deepEqual(back.duels.q, { beat: 3, t: 50 }); assert.ok(back.zones.b > 0 && back.zones.b < 1, 'found on Real is found');
  d.save(S({ zones: { a: 950, b: 10 }, cams: { c: 81 }, runs: { x: 61 }, duels: back.duels }), 'kite'); const again = d.open(true); assert.equal(again.zones.a, 300); assert.equal(again.zones.b, 200); assert.equal(again.cams.c, 95); assert.equal(again.duels.q.t, 70); assert.equal(d.open(false).zones.a, 950);
});
ok('a saved game from before opens, on Balanced and as built, and rubbish does no harm', () => {
  for (const old of [{ v: 2, car: 'yoru', livery: 3, wrap: 'sakura', glow: 2, map: 'tokyo' }, { car: 'gone', glow: 0 }, { v: 2, car: 'wedge', fit: null, stats: 7 }, { v: 2, car: 'veleno', fit: { rim: 'x', plate: 12, helmet: {} }, stats: 'Real' }, {}]) { box.clear(); G.setRaceConfig(old); const c = G.getRaceConfig(); assert.equal(c.stats, 'balanced'); assert.deepEqual({ ...c.fit, plate: '' }, G.FIT); assert.ok(G.CARS[c.car]); assert.ok(G.paintFor(c).key); assert.equal(G.carOf(c), G.CARS[c.car]); }
  box.clear(); G.setRaceConfig({ ...cfg({}), stats: 'real', fit: { ...G.FIT, rim: 'black', plate: 'ABC' } }); const c = G.getRaceConfig(); assert.equal(c.stats, 'real'); assert.equal(c.fit.plate, 'ABC');
});
console.log(`${n} passed`);
