// Glitch, the race of light in which walls hold: whole races on both maps. Nobody rides through a wall, nobody stands in anybody, whoever has no room breaks and comes back, and it never ends a race.   node test/glitch.test.mjs
import assert from 'node:assert/strict';
import { race, grid, STEP, T } from './light-ride.mjs';
import { HARD, GLITCH, airTo } from '../src/game/hard.js';
import { settingsFor } from '../src/game/light.js';
import { askedFor, askedOut } from '../src/game/engine.js';

assert.deepEqual([settingsFor('light-field').hard, settingsFor('light-field', null, 'glitch').hard, settingsFor('light-field', null, true).hard, settingsFor('light-field', null, 1).hard], [false, 'glitch', true, true]);
for (const [q, how] of [['', 'glitch'], ['&hard=1', true], ['&open=1', false], ['&open=all', 'glitch'], ['&hard=1&open=1', true]]) assert.equal(askedFor(`#/play?light=field${q}`).hard, how, q); for (const [a, b] of [['#/play', '#/play'], ['#/play?light=tokyo', '#/play'], ['#/play?light=field&hard=1&rider=red&open=1', '#/play'], ['#/play?open=all&light=field', '#/play?open=all']]) { assert.equal(askedOut(a), b); assert.equal(askedFor(askedOut(a)), null); } // once: in the garage afterwards nothing of it is left
console.log('ok  the address: Glitch, unless it asks for one of the others');

const inside = (a, b) => Math.min((a.l + b.l) / 2 - Math.abs(a.d - b.d), (a.w + b.w) / 2 - Math.abs(a.x - b.x)), count = (L, f) => L.filter(f).length;
for (const [map, seed] of [['tokyo', 1], ['tokyo', 2], ['tokyo', 3], ['field', 1], ['field', 2], ['field', 3]]) {
  const run = []; let deep = 0, deep2 = 0, stuck = 0, tight = 0, spread = 0; const beside = new Map();
  const { S, events } = race({ map, hard: 'glitch', keys: false, seed, each: (S) => {
    if (S.count > 0) return; if (!S.done) { const D = [S.d, ...S.rivals.map((r) => r.d)]; spread = Math.max(...D) - Math.min(...D); } assert.equal(S.light.hard, null); tight = Math.max(tight, S.light.glitch.tight); if (S.down || S.done) return; if (S.raceT > 5 && S.B.V < 8) stuck += STEP;
    const A = [{ d: S.d, x: S.x, w: S.car.w, l: S.car.l }, ...S.rivals.filter((r) => !r.gone)]; A.forEach((a, i) => A.slice(i + 1).forEach((b, j) => { if ((i ? a : S.light.glitch).pinch || S.light.glitch.tight >= 0.7 && !i || b.pinch) return; /* where two walls run together there is no room for two, until one of them breaks */ const key = i * 8 + j, o = inside(a, b); run[key] = o > 0.05 ? (run[key] || 0) + 1 : 0; if (run[key] < 0.05 / STEP) return; /* an overlap is one when it stands for three pictures, 0.05 s: a brush that is undone at once nobody sees */ if (i) deep2 = Math.max(deep2, o); else deep = Math.max(deep, o); }));
    if (S.raceT > HARD.peace && !(S.safe > 0) && !S.light.turn && !(S.light.swing?.on < 0) && !S.light.leap && S.light.glitch.tight < 1 /* where two walls run into each other you are between them until you break */) beside.set(S.time, S.rivals.map((r) => r.d - S.d));
  } });
  const through = count(events, (e) => { const g = e.type === 'cross' && beside.get(e.at)?.[e.idx]; return g > HARD.from + 1 && g < HARD.to - 1; });
  const blown = count(events, (e) => e.type === 'cut' && e.why === 'squeeze'), chops = events.filter((e) => e.type === 'chop'), scrapes = count(events, (e) => e.type === 'graze');
  assert.ok(S.done && S.reason !== 'out', 'it ends at the flag'); assert.ok(S.rivals.every((r) => !r.out && r.home), 'everybody comes home'); assert.ok(blown <= 3, `blown out ${blown} times`); assert.ok(scrapes >= 5 && scrapes < 80, `${scrapes} scrapes`); assert.equal(through, 0, 'nobody rides through a wall that holds'); assert.ok(deep < 0.1 && deep2 < 0.15, `you ${deep.toFixed(2)} m in somebody, they ${deep2.toFixed(2)} m in each other`); assert.ok(stuck < 1, `${stuck} s`); assert.ok(tight > 0.3);
  console.log(`ok  ${map}, seed ${seed}: place ${S.pos}, ${scrapes} scrapes, blown out ${blown}, rivals ${chops.length} (${count(chops, (e) => e.by === 'YOU')} by you), first and last ${Math.round(spread)} m apart when you came home`);
}

// one wall beside you: leaning on it with everything you have, you stay on your side, it costs little, and it lets you go at once
/** you behind rival i on an empty straight, he lies x metres from the middle, and nobody else is there */
function stand(x, two = null) {
  const { sim, S, events } = grid({ map: 'tokyo', hard: 'glitch', seed: 3, assist: false }); while (S.count > 0) sim.step(STEP); S.raceT = 20; const hold = (V = 60) => S.rivals.forEach((r, i) => { const at = i === 0 ? x : i === 1 && two !== null ? two : null; r.gone = 0; r.whole = 0; if (at === null) { r.d = S.d + 900 + 30 * i; r.V = V; } else { r.d = S.d + 16 + 5 * i; r.x = r.tx = at; r.V = V; r.vx = 0; } });
  let s = 0, free = 0; while (free < 260) { s += 5; free = Math.abs(T.curvature(T.main, s)) < 4e-4 ? free + 5 : 0; } S.d = s - 255; S.x = 0; S.B.V = 60; S.B.phi = S.B.beta = S.B.r = 0; S.safe = 0; hold(); return { sim, S, events, hold };
}
{ const q = stand(1.2); let over = -9, most = 0, was = null; for (let k = 0; k < 1.6 / STEP; k++) { const I = q.sim.input; I.up = true; I.right = k > 0.5 / STEP; I.left = false; q.sim.step(STEP); q.hold(); if (k > 0.5 / STEP) { over = Math.max(over, q.S.x - 1.2); if (was !== null) most = Math.max(most, Math.abs(q.S.x - was)); was = q.S.x; } }
  const g = q.events.filter((e) => e.type === 'graze'); assert.ok(over < 0, `${over} m over it`); assert.ok(Math.abs(q.S.x - (1.2 - q.S.car.w / 2 - airTo(q.S.B.lean, 1))) < 0.15, `along it, ${q.S.x}`); assert.ok(g.length >= 1 && g.length <= 1 + Math.ceil(1.1 / GLITCH.again) && g.every((e) => e.side === 1 && e.idx === 0), `${g.length} scrapes told`); assert.ok(q.S.B.V > 55, `${q.S.B.V} m/s left of 60`); assert.ok(!q.S.down && most < 0.15, `no jump: ${most}`);
  for (let k = 0; k < 0.6 / STEP; k++) { const I = q.sim.input; I.right = false; I.left = true; q.sim.step(STEP); q.hold(); } assert.ok(q.S.x < 0.4, `and away from it: ${q.S.x}`); console.log(`ok  leaning on a wall: held, ${g.length} scrapes told in 1.1 s, from 60 to ${q.S.B.V.toFixed(0)} m/s with the throttle open all the while, and it lets go`); }

// two walls that close: it is told before it happens, it takes its quarter of a second, and you are built again
{ const q = stand(1.4, -1.4); let t = 0, none = 0; for (; t < 4 && !q.S.down; t += STEP) { q.sim.input.up = true; q.sim.step(STEP); const w = Math.max(0.3, 1.4 - 0.9 * t); q.S.rivals[0].d = q.S.d + 16; q.S.rivals[1].d = q.S.d + 24; q.S.rivals[0].x = q.S.rivals[0].tx = w; q.S.rivals[1].x = q.S.rivals[1].tx = -w; if (q.S.light.glitch.tight >= 1) none += STEP; }
  const told = q.events.findIndex((e) => e.type === 'squeeze'), cut = q.events.findIndex((e) => e.type === 'cut'); assert.ok(q.S.down && q.events[cut]?.why === 'squeeze', 'no room: blown out'); assert.ok(told >= 0 && told < cut && q.events.filter((e) => e.type === 'squeeze').every((e) => e.k > 0 && e.k <= 1), 'and told before'); assert.ok(none > GLITCH.blown - 0.05 && none < GLITCH.blown + 0.2, `${none} s without room`);
  for (let k = 0; k < 2.5 / STEP; k++) { q.sim.step(STEP); q.hold(); q.S.rivals.forEach((r, i) => { r.d = q.S.d + 900 + 30 * i; }); } assert.ok(!q.S.down && !q.S.done && !q.S.light.out1, 'built again, and the race goes on'); console.log(`ok  two walls close: told first, ${none.toFixed(2)} s without room, then blown out and built again, and no life is gone`); }
