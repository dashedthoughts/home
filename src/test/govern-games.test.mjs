// The painted games' sharpness (src/games/govern.js) against made-up machines: node test/govern-games.test.mjs
import { makeGovern } from '../src/games/govern.js';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } };
// cost(level, t): ms a picture takes; vs: the screen's own beat. Pictures wait for the beat, as they do on a real screen
function run(cost, sec, { vs = 1000 / 60, caps = [2, 1.5, 1], gate = () => ({}) } = {}) {
  const G = makeGovern(), log = []; G.levels(caps); let t = 5000, at = [0, 0, 0], N = 0; const t0 = t; while (t - t0 < sec * 1000) { t += Math.max(1, Math.ceil(cost(G.level, (t - t0) / 1000) / vs - 1e-6)) * vs; N++; at[G.level]++; if (G.frame(t, gate((t - t0) / 1000))) log.push([(t - t0) / 1000, G.level]); }
  return { G, log, at: at.map((q) => q / N) };
}
const say = (l) => l.map(([t, v]) => `${t.toFixed(1)}s:${v}`).join(' ');
for (const vs of [1000 / 60, 1000 / 120]) {
  let r = run(() => 6, 120, { vs }); ok(!r.log.length, `a quick machine is let alone (${say(r.log)})`);
  r = run((l, t) => (t < 9 ? 40 : 6), 120, { vs }); ok(r.log.length >= 2 && r.G.level === 0 && r.log[r.log.length - 1][0] < 9 + 24, `after nine slow seconds the points come back (${say(r.log)})`);
  r = run((l, t) => (t < 5 ? 40 : 6), 120, { vs }); ok(r.G.level === 0 && r.log.length <= 2 && (!r.log.length || r.log[r.log.length - 1][0] < 20), `five slow seconds at the start leave no mark (${say(r.log)})`);
  r = run((l) => [30, 14, 8][l], 120, { vs }); ok(r.G.level === 1 && r.log.length <= 4, `a machine that can carry the second size stays there, and does not swing (${say(r.log)})`);
  r = run((l) => [60, 40, 14][l], 60, { vs }); ok(r.G.level === 2, `a slow one goes down twice (${say(r.log)})`);
  r = run((l, t) => (Math.floor(t * 2) % 6 ? 6 : 60), 60, { vs }); ok(!r.log.length, `hitches say nothing (${say(r.log)})`);
}
{ const r = run(() => 10, 240, { vs: 1000 / 30 }); ok(r.G.level === 0 && r.log.length <= 2 && r.at[0] > 0.95, `thirty a second to save the battery: it tries once and gives the points back (${say(r.log)})`); }
{ const r = run((l) => [30, 14, 8][l], 60, { gate: (t) => ({ down: t > 20, up: t > 20 }) }); ok(r.log[0][0] >= 20, `never in the middle of a blow (${say(r.log)})`); }
{ const G = makeGovern(); ok(G.levels([1.53, 1.5, 1]) === 1.53 && G.level === 0, 'the ratio of the page'); ok(G.levels([1]) === 1, 'one point a point: nothing to choose'); }
console.log(`${n - bad}/${n} sharpness checks passed`); process.exit(bad ? 1 : 0);
