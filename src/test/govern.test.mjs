// The automatic sharpness against made-up machines and a made-up clock. Cost of a picture = fixed + per million points x points.
import assert from 'node:assert/strict'; import { createGovernor, createSecondLook, FLOOR } from '../src/game/govern.js';
const SCREEN = 1707 * 1067, RATIO = 1.5, BASE = 1.25e6, SHARP = Math.sqrt(3.0);
/** drive a machine for so many seconds. card(points in millions, second) -> ms of the card's time; page: ms of the page's own work; clock: does the browser lend the card's clock */
function run({ card, page = () => 4, clock = true, hz = 60, scale = 1, secs = 20, quality = null, strong = false, told = (c) => c }) {
  let base = BASE, plain = Math.sqrt(base / SCREEN), t = 0, low = 0; const G = createGovernor({ top: SHARP, scale, budget: 13, canLow: true, strong }), log = [], late = [], tick = 1000 / hz, q = [];
  while (t < secs * 1000) {
    const pr = Math.min(RATIO, plain * G.scale), mp = (SCREEN * pr * pr) / 1e6, c = card(mp, t / 1000), work = Math.max(c, page(t / 1000)), gap = Math.ceil(work / tick - 0.001) * tick; // the screen waits for whole refreshes
    t += gap; q.push(told(c, t / 1000)); late.push([t, gap]); const r = G.frame(t, gap, clock && q.length > 3 ? q.shift() : null, RATIO / plain);
    if (r) { if (r.low) { low++; base = 0.72e6; plain = Math.sqrt(base / SCREEN); } log.push([+(t / 1000).toFixed(2), +G.scale.toFixed(2)]); quality?.(); }
  }
  const pr = Math.min(RATIO, plain * G.scale), end = (SCREEN * pr * pr) / 1e6; return { log, low, end, pr, ms: card(end, secs), late, slowSecs: late.filter(([a, g]) => g > 20).reduce((a, [, g]) => a + g, 0) / 1000 };
}
const say = (n, r) => console.log(`${n}: ${r.end.toFixed(2)} Mpx at ${r.pr.toFixed(2)}, card ${r.ms.toFixed(1)} ms, ${r.log.length} changes ${JSON.stringify(r.log)}, ${r.slowSecs.toFixed(1)} s of slow frames${r.low ? ', went to LOW' : ''}`);

{ const r = run({ card: (m) => 1 + m * 1.1, scale: SHARP }); say('RTX 4070', r); assert.equal(r.log.length, 0, 'a strong card is left alone'); assert.ok(r.pr >= 1.33, 'and gets all it may climb to'); }
{ const r = run({ card: (m) => 2 + m * 9, scale: 0.9 }); say('Intel', r); assert.ok(r.ms <= 14.6 && r.ms > 7.5, 'fits its budget and uses it'); assert.ok(r.log.length <= 3, 'finds its level and stays'); assert.ok(r.slowSecs < 0.5); }
{ const r = run({ card: (m) => 4 + m * 26, scale: 0.9 }); say('very slow', r); assert.ok(r.low === 1, 'goes to LOW when smaller is not enough'); assert.ok(r.log.find(([, s]) => s < 0.9)[0] < 0.6, 'the first step comes within 0.6 s'); assert.ok(r.log.length < 9, 'no hunting'); }
{ const r = run({ card: (m) => (2 + m * 5) * 2.4, scale: SHARP }); say('strong by name, busy', r); assert.ok(r.log[0][0] < 0.7, 'it notices at once'); assert.ok(r.ms < 14.6); assert.ok(r.slowSecs < 1.2); }
{ const r = run({ card: (m, t) => (2 + m * 3) * (t > 5 && t < 12 ? 3 : 1), scale: 1.2, secs: 90 }); say('something else took the card for 7 s', r); assert.ok(r.end > 1.9, 'and it recovers'); }
{ const r = run({ card: (m) => 2 + m * 14, clock: false, scale: 1 }); say('no clock, slow card', r); assert.ok(r.slowSecs < 2.5, 'gaps tell too, only later'); assert.ok(r.log.length <= 8); }
{ const r = run({ card: (m) => 1 + m, page: () => 25, clock: false, scale: 1, secs: 25 }); say('no clock, slow page', r); assert.ok(r.end >= 1.2, 'it is not the pixels, so they come back'); }
{ const r = run({ card: (m) => 1 + m, page: () => 25, scale: 1, secs: 25 }); say('clock, slow page', r); assert.equal(r.log.filter(([, s]) => s < 1).length, 0, 'the card is not to blame and stays sharp'); }
{ const r = run({ card: (m) => 1 + m * 1.5, hz: 240, scale: SHARP }); say('240 Hz', r); assert.ok(r.pr >= 1.33); }
for (const hz of [240, 120, 60]) { const r = run({ card: (m) => 1 + m * 1.1, told: (c, t) => (t < 12 ? c * 4.6 : c), hz, strong: true, scale: SHARP, secs: 14 }); say(`strong card that dozes in the garage for 12 s, ${hz} Hz`, r); assert.ok(r.log.every(([, s]) => s >= 0.999), 'never below a full picture on the word of a sleepy clock'); if (hz > 60) assert.equal(r.log.length, 0, 'the pictures come faster than it claims, so it is not believed'); }
{ const r = run({ card: (m) => (2 + m * 5) * 2.4, strong: true, scale: SHARP }); say('strong by name, really busy', r); assert.ok(r.log[0][0] < 1 && r.ms < 16.7, 'one that is short of time still gives way'); assert.ok(r.slowSecs < 1.5); }
{ const r = run({ card: (m) => 300 + m * 500, clock: false, scale: 1, secs: 60 }); say('no graphics card at all', r); assert.equal(r.low, 1); assert.ok(r.log[0][0] < 14); }
{ const G = createGovernor({ scale: 1, top: 1.6 }); let r = null; for (let t = 0; t < 400; t += 16) r ||= G.frame(t, 16, 9); assert.equal(G.frame(9000, 8600, null), null, 'coming back to the page is not a slow frame'); assert.ok(FLOOR < 1); }
{ const go = (ms, secs, L = createSecondLook(), scale = 1) => { for (let t = 0; t < secs; t += 1 / 60) L.hear(ms, 1 / 60, scale); return L; };
  assert.equal(go(3, 20).take(), true, 'time to spare on LOW: up again'); assert.equal(go(3, 5).take(), false, 'not after a moment'); assert.equal(go(9, 60).take(), false, 'a card that is busy on LOW stays there'); assert.equal(go(3, 60, undefined, 0.8).take(), false, 'nor one that has to draw small');
  assert.equal(go(null, 60).take(), false, 'and without a clock nobody guesses'); const L = go(3, 20); L.take(); assert.equal(go(3, 60, L).take(), false, 'once only'); }
// ---- the ladder: effects go before sharpness does, come back when there is room, and do not come and go
{ const { createLadder, LADDER } = await import('../src/game/render/ladder.js'), N = LADDER.length;
  const L = createLadder({ strong: true }); assert.equal(L.level, N, 'a strong card starts with everything'); assert.equal(L.on('blur'), 1); L.down(); const LAST = LADDER.at(-1).id; assert.equal(L.on(LAST), 1, 'nothing pops'); L.step(0.25); assert.ok(L.on(LAST) > 0.4 && L.on(LAST) < 0.6); L.step(0.3); assert.equal(L.on(LAST), 0); assert.equal(L.on('blur'), 1); assert.equal(L.on('shadow'), 1); assert.equal(L.on('nonsense'), 0);
  L.pin('shadow+ao'); assert.deepEqual([L.on('shadow'), L.on('ao'), L.on('relief'), L.level], [1, 1, 0, N - 1]); L.pin('none'); assert.equal(L.on('fog'), 0); L.pin(3); assert.equal(L.on('relief'), 1); assert.equal(L.on('shadow'), 0); L.pin(null); assert.equal(L.on('rays'), 1); assert.throws(() => L.pin('sunshine'));
  for (const o of [{ quality: 'low' }, { phone: true, strong: true }, { lite: true, strong: true }]) { const l = createLadder(o); assert.equal(l.top, 0); assert.equal(l.up(), false); assert.deepEqual(LADDER.filter((r) => l.on(r.id)).map((r) => r.id), ['fog', 'coat'], 'LOW, phones and the home page have what costs nothing, and no more'); }
  assert.ok(createLadder({}).level < N, 'a card nobody knows climbs');
  /** ms: what the plain picture costs by points and second. part: what the rungs really cost, times the guess. Pixels as in run() above */
  const climb = ({ card, part = 1, strong = true, clock = true, page = () => 4, hz = 60, secs = 40, keep = false, top = SHARP, scale = SHARP, told = (c) => c, menu = false, know = null }) => {
    const plain = Math.sqrt(BASE / SCREEN), most = RATIO / plain, l = createLadder({ strong }), G = createGovernor({ top, scale, budget: 13, strong, keep, ladder: l }), tick = 1000 / hz, q = [], log = []; G.menu = menu; l.know(know); let t = 0, slow = 0, bare = 0;
    while (t < secs * 1000) { const mp = (SCREEN * Math.min(RATIO, plain * G.scale) ** 2) / 1e6, fx = LADDER.reduce((a, r) => a + r.ms * l.on(r.id), 0) * part * (mp / 2.5), c = card(mp, t / 1000) + fx, gap = Math.ceil(Math.max(c, page(t / 1000)) / tick - 0.001) * tick; t += gap; if (gap > 20) slow += gap / 1000; l.step(gap / 1000); q.push(told(c, t / 1000));
      const r = G.frame(t, gap, clock && q.length > 3 ? q.shift() : null, most); if (r) log.push([+(t / 1000).toFixed(1), r.rung ?? null, +Math.min(G.scale, most).toFixed(2)]); if (Math.min(G.scale, most) < Math.min(top, most) * 0.98 && l.level) bare++; }
    return { level: l.level, G, log, slow, sharp: Math.min(G.scale, most) / Math.min(top, most), bare };
  }, tell = (n, r) => console.log(`${n}: ${r.level} of ${N} rungs, sharpness ${r.sharp.toFixed(2)}, ${r.slow.toFixed(1)} s slow, ${JSON.stringify(r.log)}`);
  { const r = climb({ card: (m) => 1 + m * 1.1 }); tell('ladder, RTX 4070', r); assert.equal(r.log.length, 0, 'everything on, left alone'); }
  { const r = climb({ card: (m) => 1 + m * 2.2, part: 3 }); tell('ladder, half as quick', r); assert.ok(r.level < N && r.level > 0 && r.sharp > 0.98, 'effects went, no pixel did'); assert.ok(r.slow < 2.5); assert.ok(r.log.length <= 6, 'no see-saw'); }
  { const r = climb({ card: (m) => 3 + m * 6, part: 3, secs: 60 }); tell('ladder, much too slow', r); assert.equal(r.level, 0, 'all of them gone'); assert.ok(r.sharp < 1); assert.ok(r.log.findIndex(([, n]) => n === null) > r.log.findIndex(([, n]) => n === 0), 'and only then smaller'); assert.ok(r.slow < 5); assert.equal(r.bare, 0, 'never an effect on a picture that is not sharp'); }
  { const r = climb({ card: (m, t) => (1 + m * 1.1) * (t > 5 && t < 12 ? 4 : 1), part: 0.8, secs: 120 }); tell('ladder, something else took the card for 7 s', r); assert.equal(r.level, N, 'they come back'); assert.ok(r.sharp > 0.98); }
  { const r = climb({ card: (m) => 1 + m * 0.9, strong: false, scale: 1, secs: 60 }); tell('ladder, unknown but quick', r); assert.equal(r.level, N, 'it climbs'); assert.ok(r.sharp > 0.98, 'sharp first'); assert.equal(r.log.findIndex(([, n]) => n !== null) > r.log.findIndex(([, n]) => n === null), true); }
  { const r = climb({ card: (m) => 1 + m * 6, part: 2, keep: true, top: 1, scale: 1 }); tell('ladder, HIGH by hand on a slow card', r); const s = climb({ card: (m) => 6 + m * 14, part: 2, keep: true, top: 1, scale: 1 }); tell('ladder, HIGH on a very slow one', s); assert.equal(s.level, 0); assert.equal(s.G.scale, 1, 'its pixels stay whatever happens'); }
  { const r = climb({ card: (m) => 1 + m * 1.1, told: (c, t) => c * 3, menu: true, secs: 20 }); tell('ladder, a strong card dozing in the garage', r); assert.equal(r.level, N, 'nothing goes on the word of a sleepy clock'); }
  { const r = climb({ card: (m) => 1 + m, page: () => 25, clock: false, secs: 40 }); tell('ladder, no clock, slow page', r); assert.equal(r.level, N, 'fewer effects and no quicker: it is not the card, they come back'); }
  for (const by of [100, 3, 1, 0.3, 0]) { const know = Object.fromEntries(LADDER.map((r) => [r.id, r.ms * by])), r = climb({ card: (m) => 1 + m * 2.2, part: 3, know }); tell(`ladder, half as quick, told prices ${by} times the guess`, r); assert.ok(r.level < N && r.level > 0 && r.sharp > 0.98 && r.slow < 2.5 && r.log.length <= 6, 'a wrong price from the speed page does no harm');
    const s = climb({ card: (m, t) => (1 + m * 1.1) * (t > 5 && t < 12 ? 4 : 1), part: 0.8, secs: 120, know }); tell('   and back after 7 s without the card', s); assert.equal(s.level, N); }
  { const r = climb({ card: (m) => 6 + m * 3.6, part: 1.5, secs: 300 }); tell('ladder, on the edge for five minutes', r); assert.ok(r.log.length < 14, 'what had to go twice stays away longer'); }
  // laps of a road with three places that cost half as much again. What fits on the straight and not there used to come on every quiet stretch and go in every heavy one: 26 changes in a quarter of an hour
  for (const b of [1.6, 1.9, 2, 2.2]) { const r = climb({ card: (m, t) => (1 + m * b) * (1 + 0.5 * [[0, 14], [30, 45], [95, 110]].some(([x, y]) => (t + 20) % 200 > x && (t + 20) % 200 < y)), secs: 900 }); tell(`ladder, 15 minutes of laps, heavy in three places, ${b}`, r); assert.ok(r.log.length <= 6, 'it settles on what fits all the way round'); }
}
console.log('ok: the picture finds its size');
