// The home page's film never has to stop: when it may start, what a slow line gets, and that a mouse the page slides away under asks for nothing.
//   node test/smooth.test.mjs
import assert from 'node:assert/strict';
let n = 0; const ok = async (name, f) => { await f(); n++; console.log('ok', name); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hear = []; globalThis.window = { addEventListener: (k, f) => hear.push([k, f]) }; globalThis.requestAnimationFrame = (f) => setTimeout(f, 5);
const { enough, readyAhead, gather } = await import('../src/lib/ahead.js'), { dwell } = await import('../src/lib/dwell.js');
const film = (pieces, at = 0, duration = 27) => ({ currentTime: at, duration, buffered: { length: pieces.length, start: (i) => pieces[i][0], end: (i) => pieces[i][1] } });

await ok('whatever the line, a film that was let go plays to its end without a stop', () => {
  // the film as it is: its first seconds weigh half as much again as the rest, and the browser counts them as if they were like all others
  const heavy = (t) => (t < 9 ? 1.4 * t : 12.6 + (t - 9) * (14.4 / 18)); let let_go = 0;
  for (let line = 1.0; line < 12; line += 0.1) { let t = 0.3; while (t < 40 && !enough({ have: line * t, rate: line, rest: 27, idle: false })) t += 0.08; if (t >= 40) continue; if (line < 1.15) { assert.ok(line * t >= 26, 'too slow a line waits for all of it'); continue; }
    let_go++; for (let s = 0; s < 27; s += 0.1) assert.ok(Math.min(27, line * (t + s)) >= heavy(s) - 1e-6, `line ${line.toFixed(1)}: dry after ${s.toFixed(1)} s`); }
  assert.ok(let_go > 90);
});
await ok('a quick line waits for next to nothing, a browser that has stopped fetching is not waited for', () => { assert.ok(enough({ have: 3.1, rate: 6, rest: 27, idle: false })); assert.ok(!enough({ have: 0.4, rate: 6, rest: 27, idle: false })); assert.ok(enough({ have: 3, rate: 0.2, rest: 27, idle: true })); assert.ok(enough({ have: 1, rate: 0.2, rest: 1.2, idle: false })); });
await ok('it counts from where the film stands, and only what hangs together', () => { assert.equal(readyAhead(film([[0, 5], [8, 20]])), 5); assert.equal(readyAhead(film([[0, 5], [8, 20]], 9)), 11); assert.equal(readyAhead(film([[0, 5], [8, 20]], 6)), 0); assert.equal(readyAhead(film([])), 0); });
await ok('gather says ready on a good line and slow on a poor one, once', async () => {
  for (const [rate, says] of [[8, 'ready'], [0.7, 'slow']]) { const v = film([[0, 0.3]]), t0 = performance.now(), heard = []; v.buffered.end = () => 0.3 + ((performance.now() - t0) / 1000) * rate; const stop = gather(v, { ready: () => heard.push('ready'), slow: () => heard.push('slow') }); await sleep(says === 'slow' ? 3500 : 900); stop(); assert.deepEqual(heard, [says]); }
});
await ok('a cabinet the page scrolls past is left alone; one the pointer rests on is not; leaving calls it off', async () => {
  const roll = () => hear.filter(([k]) => k === 'scroll').forEach(([, f]) => f()); let asked = 0; const id = setInterval(roll, 30); dwell(() => asked++, 60); await sleep(700); assert.equal(asked, 0); clearInterval(id); await sleep(900); assert.equal(asked, 1);
  const off = dwell(() => asked++, 60); off(); await sleep(300); assert.equal(asked, 1);
});
console.log(`${n} checks passed`);
