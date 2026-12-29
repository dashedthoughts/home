// What the speed page says of REDLINE's effects, from an engine made of paper: with a card clock, without one, on a phone, when nobody waits any more. And what the ladder makes of the prices
import assert from 'node:assert/strict'; import { createLadder, LADDER } from '../src/game/render/ladder.js';
const store = {}; let less = false, frames = 0; const real = globalThis.setTimeout;
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }; globalThis.setTimeout = (f, ms, ...a) => real(f, ms > 9000 ? ms : ms / 50, ...a); // waiting goes fifty times as quick, the ropes do not
let t = 0; globalThis.window = { innerWidth: 1000, innerHeight: 500, devicePixelRatio: 2, document: { hidden: false }, matchMedia: () => ({ matches: less }), requestAnimationFrame: (f) => setImmediate(() => { frames++; f((t += window.gap)); }), gap: 16.7 };
const { sunny, effects, why, rows } = await import('../src/lib/gauge.js'), { keep, known } = await import('../src/game/render/prices.js');
const PRICE = { base: 3.9, fog: 0.15, coat: 0.02, relief: 0.5, shadow: 1.2, ao: 0.7, rays: -0.04, blur: 0.6, beam: 0.04, night: 0.2, skin: 0.06, sky: 0.12, all: 7.41 };
const paper = ({ clock = true, phone = false, busy = false } = {}) => { const L = createLadder({ strong: true, phone }), said = [], S = { d: 0, x: 3, auto: { d: 0 } }, fx = { get pin() { return this.p ?? null; }, set pin(v) { this.p = v; L.pin(v); said.push(v === null ? 'free' : [].concat(v).join('+')); window.gap = v === 'none' ? 10 : 20; } };
  return { S, said, fx, ladder: L, effects: () => L.all(), state: () => S, configure(c) { said.push(c.time); }, restart() { S.d = 40; }, world: { snap() {} }, stats: () => ({ size: [1700, 850], clock }), costs: async (n, go) => (busy || !clock || phone || !go() ? null : PRICE) }; };
const say = (s) => Object.fromEntries(effects(s)); let n = 0; const check = async (name, f) => { await f(); n++; console.log(`ok ${name}`); };

await check('a card with a clock: a line for each effect, the whole picture, what stands and how large it is', async () => {
  const g = paper(), s = await sunny(g, () => {}, () => true), l = say(s); assert.equal(why(s), ''); assert.equal(g.said[0], 'outrun', 'where the sun is out'); assert.deepEqual([g.S.d, g.S.auto.d], [330, 330], 'always the same picture');
  for (const k of ['Shadows from the sun', 'Mist', 'Light rays', 'Dark corners', 'Road and rock detail', 'Lacquer on the paint', 'Motion blur', 'Headlight beams in the air', 'Light through skin and leaves', 'The sky in the paint']) assert.ok(k in l, k);
  assert.equal(l['Shadows from the sun'], '1.20 ms'); assert.equal(l['Light rays'], 'next to nothing', 'no effect costs less than nothing'); assert.match(l['One whole picture, everything on'], /^7\.4 ms/); assert.equal(l['On while it drove'], 'all eleven'); assert.equal(l['Size of the picture'], "1700 by 850, 85 of 100 of this screen's sharpness"); assert.equal(g.fx.p, undefined, 'nothing is held by hand');
});
await check('no clock, a phone, a busy machine: one line says so, and the pictures are counted with and without', async () => {
  for (const [o, word, mine] of [[{ clock: false }, /does not say/, 11], [{ clock: false, phone: true }, /does not say/, 2], [{ phone: true }, /light version/, 2], [{ busy: true }, /too busy/, 11]]) {
    const g = paper(o), s = await sunny(g, () => {}, () => true), l = say(s); assert.match(why(s), word); assert.equal(l['With its effects'], '50 pictures a second'); assert.equal(l['Without them'], '100 pictures a second'); assert.ok(!('Mist' in l)); assert.equal(g.said[1].split('+').length, mine, 'a phone is given nothing that it never has'); assert.equal(g.fx.pin, null, 'and afterwards the game decides again'); assert.equal(g.ladder.pinned, null);
  }
});
await check('less movement asked for: nothing is counted that stands still', async () => { less = true; const f = frames, s = await sunny(paper({ clock: false }), () => {}, () => true); assert.equal(frames, f); assert.match(why(s), /stands still/); assert.equal(s.both, null); assert.match(say(await sunny(paper(), () => {}, () => true))['Motion blur'], /^off/); less = false; });
await check('nobody waits any more: it ends at once and holds nothing', async () => { for (const after of [0, 1, 2, 3, 4, 5]) { let k = 0; const g = paper({ clock: false }); assert.equal(await sunny(g, () => {}, () => k++ < after), null); assert.equal(g.ladder.pinned, null); } });
await check('without a game there is no such list', () => { assert.deepEqual(effects(undefined), []); assert.equal(why(null), ''); assert.ok(rows({ first: 1, film: 'off', home: null }).length); });
await check('plain words: no long dashes', async () => { for (const o of [{}, { clock: false }, { phone: true }, { busy: true }]) { const s = await sunny(paper(o), () => {}, () => true); assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(effects(s)) + why(s))); } });
await check('the prices are kept for this card, by the size of the picture, and never turn the ladder\'s head', () => {
  assert.equal(known('a', 1e6), null); keep('a', 2e6, { shadow: 2, ao: 100, rays: -1 }); assert.equal(known('a', 1e6).shadow, 1); assert.equal(known('b', 1e6), null, 'another card'); assert.equal(known('', 1e6), null); const L = createLadder({ strong: true }), at = (id) => L.cost(LADDER.findIndex((r) => r.id === id));
  L.know(known('a', 1e6)); assert.equal(at('shadow'), 1); assert.equal(at('ao'), 2.8); assert.equal(at('rays'), 0.125); assert.equal(at('fog'), 0.15, 'not measured: the guess'); L.know(null); assert.equal(at('shadow'), 1); store['nc2:redline-costs'] = '{'; assert.equal(known('a', 1), null); store['nc2:redline-costs'] = '{"card":"a","pixels":1}'; assert.equal(known('a', 1), null);
});
console.log(`ok: ${n} things the speed page says of the effects`); process.exit(0);
