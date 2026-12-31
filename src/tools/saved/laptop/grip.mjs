// node tools/saved/laptop/grip.mjs <name> <json for HOLD>, from src/ : nine races without a picture. How near are they, how often does a place change, where is it dull
const [, , name = 'now', more = '{}'] = process.argv, { race, T } = await import('../../../test/light-ride.mjs'), { HOLD } = await import('../../../src/game/pack.js'); Object.assign(HOLD, JSON.parse(more));
const all = [];
for (const pace of (process.env.P || "0.85,0.92,1").split(",").map(Number)) for (const seed of [1, 2]) {
  const o = { alone: 0, longest: 0, run: 0, runAt: 0, at: 0, swaps: 0, last: 0, close: 0, lead: 0, wide: 0, dull: 0, dullAt: 0, since: 0, t: 0, spread: 0 }; let pos = 0;
  const { S } = race({ map: 'field', pace, seed, max: 260, after: 3, each(S) { if (S.count > 0 || S.done || S.raceT < 0.05) return; const dt = 1 / 120, g = S.rivals.map((r) => r.d - S.d), n = Math.min(...g.map(Math.abs)), V = Math.max(20, S.B.V); o.t += dt; const u = S.d / S.end;
    if (n > 45) { o.alone += dt; o.run += dt; if (o.run > o.longest) { o.longest = o.run; o.runAt = S.d; } } else o.run = 0;
    if (S.pos !== pos) { if (pos) o.swaps++; pos = S.pos; o.since = 0; } o.since += dt; if (o.since > o.dull) { o.dull = o.since; o.dullAt = S.d; }
    if (u > 0.75) { o.last += dt; if (n / V < 1) o.close += dt; const f = Math.max(...g); if (f < 0) o.lead += dt; if (f < 0 && f > -25) o.wide += dt; } } });
  const home = S.rivals.map((r) => (r.home ? r.home - S.raceT : 9)); all.push({ pace, pos: S.pos, by: Math.min(...home), ...o });
}
for (const p of [...new Set(all.map((o) => o.pace))]) { const a = all.filter((o) => o.pace === p), m = (f) => a.reduce((s, o) => s + f(o), 0) / a.length; console.log(`${name.padEnd(14)} pace ${p}: ${m((o) => o.t).toFixed(0)} s | alone ${m((o) => o.alone).toFixed(1)} s, longest ${m((o) => o.longest).toFixed(1)} | swaps/min ${m((o) => (o.swaps * 60) / o.t).toFixed(1)} | last quarter <1 s: ${m((o) => (100 * o.close) / o.last).toFixed(0)} %, leads ${m((o) => (100 * o.lead) / o.last).toFixed(0)} % | longest without a swap ${m((o) => o.dull).toFixed(0)} s, ends at ${a.map((o) => Math.round(o.dullAt)).join('/')} | home ${a.map((o) => o.pos + '. ' + (o.by > 0 ? '+' : '') + o.by.toFixed(2)).join(' ')}`); }
