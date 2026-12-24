// One thing at a time under the top edge of a phone: who comes first, who waits. node test/banner.test.mjs
import assert from 'node:assert/strict';
const { pick, PLACES, createBanner } = await import('../src/game/banner.js');
assert.equal(pick('', 0, {}), ''); assert.equal(pick('', 0, { music: true }), 'music');
assert.equal(pick('', 0, { music: true, how: true, sign: true, chain: true }), 'sign', 'the turn sign, then the lesson, then the music');
assert.equal(pick('how', 0, { how: true, sign: true }), 'sign', 'a bend does not wait');
assert.equal(pick('sign', 0, { how: true, bust: true }), 'bust'); assert.equal(pick('sign', 50, { how: true }), null, 'a breath in between'); assert.equal(pick('sign', 300, { how: true }), 'how'); assert.equal(pick('sign', 300, {}), '');
const order = PLACES.map((p) => p[0]); for (const [a, b] of [['bust', 'sign'], ['brake', 'offer'], ['offer', 'sign'], ['sign', 'toast'], ['toast', 'how'], ['how', 'music'], ['call', 'music']]) assert.ok(order.indexOf(a) < order.indexOf(b), `${a} before ${b}`);
// a page that only knows which of the places are there
const there = new Set(), el = { dataset: {}, querySelector: (q) => (there.has(q) ? {} : null) }, B = createBanner(() => el), q = Object.fromEntries(PLACES); let t = 1000;
const run = (ms, song = 'Song') => { for (let k = 0; k < ms; k += 100) B.tick(t += 100, song); return el.dataset.say; };
assert.equal(run(200), 'music', 'the name of a song'); assert.equal(run(6000), '', 'and it folds away'); assert.equal(run(200, 'Next'), 'music', 'the next one');
there.add(q.sign); assert.equal(run(100, 'Next'), 'sign'); assert.ok(B.busy()); assert.equal(run(9000, 'Next'), 'sign'); there.delete(q.sign); assert.equal(run(100, 'Next'), ''); assert.equal(run(500, 'Next'), 'music', 'it waited, its time did not run'); assert.ok(!B.busy());
there.add('.rl-heat.show'); run(100, 'Next'); assert.equal(el.dataset.chase, '1'); assert.equal(run(6000, 'Next'), ''); assert.equal(run(300, ''), '');
console.log('banner: ok, one at a time and in order');
