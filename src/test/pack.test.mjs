// The race of light as it is meant to be told: who is where at which place, for somebody who rides well and for somebody who is new to it. A scripted rider, both maps, three paces.
import assert from 'node:assert/strict';
import { race, T } from './light-ride.mjs';
import { ROW, burning, startShot } from '../src/game/render/field/row.js';
import { bright } from '../src/game/render/field/count.js';
import { LOW } from '../src/game/render/lens.js';
import { place, PLAN, HOLD } from '../src/game/pack.js';
let n = 0; const check = (name, f) => { const out = f(); n++; console.log(`ok  ${name}${out ? ` (${out})` : ''}`); };
/** one race, and what was seen of it from his saddle */
export function told(map, pace, seed, more = {}) {
  const o = { at: {}, first: null, lead: 0, floor: [0, 0], ahead: 0, steps: 0, sheet: 0, open: 0, top: 0, jump: 0, home: {}, mine: null, crowd: 0 }, was = {}, marks = map === 'field' ? [400, 1200, 2000, 3000, 4100, 5000, 6500, 8600, 10700, 11800, 12900] : [400, 2500, 5000, 7500, 9700];
  const { S } = race({ map, pace, seed, max: 260, after: 6, ...more, each(S) {
    if (S.count > 0) return; S.rivals.forEach((r) => { if (r.d >= S.end) o.home[r.id] ??= S.time; if (!S.done) { const v = was[r.id]; if (v !== undefined) o.jump = Math.max(o.jump, Math.abs(r.V - v) * 120); was[r.id] = r.V; o.top = Math.max(o.top, r.V); } }); if (S.done) { o.mine ??= S.time; return; }
    const g = S.rivals.map((r) => r.d - S.d), most = Math.max(...g), s = T.wrap(S.d), lap = Math.floor(S.d / T.LAP_LENGTH); for (const m of marks) if (!o.at[m] && S.d >= m) o.at[m] = { pos: S.pos, g: g.map(Math.round) };
    if (S.raceT > 4) { o.steps++; if (g.some((v) => v > 8 && v < 45)) o.ahead++; if (most < 0) { o.first ??= S.d; o.lead = Math.max(o.lead, -most); } } if (map === 'field' && s > 3830 && s < 4400) o.floor[lap] = Math.max(o.floor[lap], ...g.map(Math.abs));
    let k = 0; for (let i = 0; i < 6; i++) k = Math.max(k, Math.abs(T.curvature(T.main, S.d + i * 20))); if (k < 0.004 && S.raceT > 4) { o.open++; if (S.rivals.some((r, i) => g[i] > 8 && g[i] < 45 && Math.abs(r.x - S.x) > 1.5)) o.sheet++; }
  } }); o.pos = S.pos; o.t = S.raceT; o.S = S; o.gaps = S.rivals.map((r) => (o.home[r.id] ? o.home[r.id] - o.mine : 9)); o.first = o.first && Math.round(o.first); return o;
}
const line = (o) => Object.entries(o.at).map(([m, q]) => `${m}: ${q.pos}. [${q.g.join(' ')}]`).join('  ');
if (process.argv[2] === 'strong') { for (const pace of [1, 1.1, 1.2, 1.3]) { const o = told('field', pace, 1, { keys: false }); console.log(`${pace}: ${o.pos}. in ${o.t.toFixed(1)} s, others ${o.gaps.map((v) => v.toFixed(2)).join(' ')} | leads first at ${o.first}, by ${o.lead.toFixed(0)} m | floor ${o.floor.map((v) => v.toFixed(0)).join('/')} | ahead ${((100 * o.ahead) / o.steps).toFixed(0)} sheet ${((100 * o.sheet) / o.open).toFixed(0)} jump ${o.jump.toFixed(0)} top ${(o.top * 3.6).toFixed(0)}\n    ${line(o)}`); } process.exit(); }
if (process.argv[2] === 'table') { const [, , , map = 'field'] = process.argv; for (const [pace, seeds] of [[1, [1, 2, 3, 4]], [0.92, [1, 2, 3]], [0.85, [1, 2, 3]]]) for (const seed of seeds) { const o = told(map, pace, seed); console.log(`${map} ${pace} #${seed}: ${o.pos}. in ${o.t.toFixed(1)} s, others ${o.gaps.map((v) => (v > 0 ? '+' : '') + v.toFixed(2)).join(' ')} | leads first at ${o.first}, by ${o.lead.toFixed(0)} m | floor ${o.floor.map((v) => v.toFixed(0)).join('/')} | somebody ahead ${((100 * o.ahead) / o.steps).toFixed(0)} %, as a sheet ${((100 * o.sheet) / o.open).toFixed(0)} % | top ${(o.top * 3.6).toFixed(0)}\n    ${line(o)}`); } process.exit(); }

check('the plan: in the order of the grid, everybody within reach of the lens on the black floor, and it never jumps', () => {
  for (const q of [0, 0.5, 1]) for (let u = 0; u <= 2; u += 0.005) { const g = [0, 1, 2, 3, 4].map((i) => place(u, i, q)); for (let i = 1; i < 5; i++) assert.ok(g[i] < g[i - 1], `${u} ${q}: ${g}`); if (u > 0.02 && u < 1.98) for (let i = 0; i < 5; i++) assert.ok(Math.abs(place(u + 0.005, i, q) - g[i]) < 6, `${u} ${i}`); if ((u > 0.58 && u < 0.667) || (u > 1.58 && u < 1.667)) assert.ok(Math.max(...g.map(Math.abs)) < 62, `${u}: ${g}`); }
  assert.ok(PLAN.good.length > 5 && HOLD.top <= 1.12);
});
const well = [1, 2].map((s) => told('field', 1, s)), fresh = [1, 2].map((s) => told('field', 0.85, s));
check('ridden well: sixth or fifth at the start, third after a lap, in front only at the end of the last old plain, home first by 0.05 to 0.8 s', () => { for (const o of well) { assert.ok(o.at[400].pos >= 5 && o.at[1200].pos >= 4, line(o)); assert.equal(o.at[6500].pos, 3, line(o)); assert.ok(o.first > T.LAP_LENGTH + 5200 - 150, `leads at ${o.first}`); assert.ok(o.lead < 60); assert.equal(o.pos, 1); const by = Math.min(...o.gaps); assert.ok(by > 0.05 && by < 0.8, `by ${by}`); } return well.map((o) => `+${Math.min(...o.gaps).toFixed(2)} s`).join(', '); });
check('new to it: third or fourth, and whoever wins is less than six seconds up the road', () => { for (const o of fresh) { assert.ok(o.pos === 3 || o.pos === 4, `place ${o.pos}`); assert.ok(Math.min(...o.gaps) > -6); } return fresh.map((o) => `${o.pos}., ${Math.min(...o.gaps).toFixed(2)} s`).join(', '); });
check('black floor: all six within 65 m, in both laps, for both of them', () => { for (const o of [...well, ...fresh]) for (const f of o.floor) assert.ok(f > 0 && f < 65, `${f}`); });
check('hardly ever alone: somebody 8 to 45 m ahead most of the way, and on the straights beside his line, so that a wall is a sheet', () => { for (const o of [...well, ...fresh]) { assert.ok(o.ahead / o.steps > 0.85, `${o.ahead / o.steps}`); assert.ok(o.sheet / o.open > 0.7, `${o.sheet / o.open}`); } });
check('nobody is a machine out of a rubber band: never more than 12 % over the top of it, and no jump in anybody\'s speed', () => { for (const o of [...well, ...fresh]) { assert.ok(o.top < 120 * 1.12, `${o.top * 3.6}`); assert.ok(o.jump < 130, `${o.jump} m/s2`); } });
check('the same in the dark city: first when ridden well, third or fourth when not', () => { const a = told('tokyo', 1, 1), b = told('tokyo', 0.85, 1); assert.equal(a.pos, 1, line(a)); assert.ok(Math.min(...a.gaps) < 0.8); assert.ok(b.pos === 3 || b.pos === 4); assert.ok(Math.min(...b.gaps) > -6); assert.ok(a.ahead / a.steps > 0.8); return `+${Math.min(...a.gaps).toFixed(2)} s, ${b.pos}.`; });
check('the start: one after the other comes on, he last, and the lens ends where the drive begins; five rings, all of them on before the lights go out, each gone when he is through', () => {
  const at = (i) => { let t = 0; while (burning(t, i) < 0.99) t += 0.005; return t; }, on = [0, 1, 2, 3, 4, -1].map(at); for (let i = 1; i < 6; i++) assert.ok(on[i] > on[i - 1], on.join(' ')); assert.ok(on[5] < ROW.all);
  const foes = [0, 1, 2, 3, 4].map((i) => ({ d: -12 - 5 * i, x: i % 2 ? 2.6 : -2.6 })), you = { d: -37, x: 2.6 }, a = {}, b = {}; for (let t = 0; t < ROW.all; t += 1 / 60) { startShot(t, foes, you, a); startShot(t + 1 / 60, foes, you, b); assert.ok(Math.hypot(a.d - b.d, a.x - b.x, a.y - b.y) < 1.6, `a jump at ${t}`); assert.ok(a.y >= 0.4); }
  startShot(ROW.all, foes, you, a); assert.ok(Math.abs(a.d - you.d + LOW.back) < 0.01 && Math.abs(a.x - you.x) < 0.01 && Math.abs(a.y - LOW.h) < 0.01, JSON.stringify(a));
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => bright(i, 3.4)), [0, 0, 0, 0, 0]); assert.ok([0, 1, 2, 3, 4].every((i) => bright(i, 0.5) === 1 && bright(i, -2, 1) === 0));
});
check('somebody very strong, ten seconds quicker a race and without any help: nobody loses touch with him, he is in the pack on the black floor, and he has to win it at the end', () => { const o = told('field', 1, 1, { assist: false, keys: false }); assert.equal(o.pos, 1, line(o)); assert.ok(o.t < 166, `${o.t}`); assert.ok(o.ahead / o.steps > 0.75, `${o.ahead / o.steps}`); for (const f of o.floor) assert.ok(f < 70, `${f}`); const by = Math.min(...o.gaps); assert.ok(by < 0.8, `${by}`); return `${o.t.toFixed(0)} s, +${by.toFixed(2)}, floor ${o.floor.map((v) => v.toFixed(0)).join(' and ')} m`; });
console.log(`pack: ${n} checks passed`);
