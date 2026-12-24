// The races (track/routes.js): every one can be driven to its end by plain hands on the keys, at every difficulty, against rivals who also get home;
// what is not on a route is shut and looks shut; records, gates and the menu's figures hold. node test/routes.test.mjs [ids,...]
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 10 }) }, { get: (t, k) => t[k] ?? (() => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window ||= globalThis;
import { createSim, STEP } from '../src/game/sim.js';
import { ROUTES, GATES, KINDS, planOf, routesOf, raced } from '../src/game/track/routes.js';
import { RIVALS, MODES, keyOf } from '../src/game/config.js';
import { LATE } from '../src/game/duel.js';
import { routeArt, art, roads } from '../src/game/map.js';
import { driver } from './hands.mjs';
import { sheet, boardsOf } from '../src/game/render/races.js';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 6).join('\n    ')); } };
const only = process.argv[2]?.split(','), short = ROUTES.filter((r) => !r.full), KEYS = { digital: true, delay: 0.1, pace: 0.92 };
const start = (r, cfg = {}) => { T.useMap(r.map); const all = [], sim = createSim({ mode: 'play', seed: cfg.seed || 3, config: { mode: 'race', car: 'wedge', map: r.map, route: r.id, police: true, weather: r.rain ? 'rain' : 'clear', ...cfg }, onEvent: (e) => all.push(e) }); return { sim, S: sim.S, all, of: (t) => all.filter((e) => e.type === t) }; };
const race = (r, cfg, hands = KEYS) => { const g = start(r, cfg), go = driver({ ...hands, drift: r.kind === 'drift' }); let t = 0, end = null; for (; t < 400 && !end; t += STEP) { go(g.sim.input, g.S, g.sim); g.sim.step(STEP); end = g.all.find((e) => e.type === 'over' || e.type === 'complete') || null; } assert.ok(end, `${r.id}: still going at ${g.S.d.toFixed(0)}`); return { ...g, end }; };

if (!only) {
  check('a dozen races on four maps, no two alike', () => {
    assert.ok(ROUTES.length >= 12); assert.equal(new Set(ROUTES.map((r) => r.id)).size, ROUTES.length); for (const id in T.MAPS) assert.equal(routesOf(id)[0].id, id, 'the full lap comes first'), assert.ok(routesOf(id).length >= 2);
    for (const k of Object.keys(KINDS)) assert.ok(ROUTES.some((r) => r.kind === k), k); assert.ok(ROUTES.some((r) => r.back) && ROUTES.some((r) => r.loop));
    for (const r of ROUTES) { assert.ok(r.name && r.line && !/[–—]/.test(r.name + r.line), r.id); for (const w of r.ways || []) assert.ok(T.getMap(r.map).branches.some((b) => b.id === w), `${r.id}: no road called ${w}`); const a = routeArt(r); assert.ok(a.d.length > 100 && a.lift && +a.km > 1, r.id); }
    const shape = short.map((r) => { const p = planOf(r), m = T.getMap(r.map).main, o = {}; let w = 0; for (let i = 0; i < 100; i++) { const s = r.back ? r.from - (p.len * i) / 100 : (r.from || 0) + (p.len * i) / 100; T.sample(m, ((s % m.L) + m.L) % m.L, o); w += o.wl + o.wr; } return { id: r.id, kind: r.kind, km: p.len / 1000, rise: p.high - p.low, w: w / 100 }; }); say(shape.map((q) => `${q.id} ${q.km.toFixed(1)} km, ${q.rise.toFixed(0)} m, ${q.w.toFixed(1)} m wide`).join(' | '));
for (const a of shape) for (const b of shape) if (a.id < b.id && a.kind === b.kind) assert.ok(Math.abs(a.km - b.km) > 0.3 || Math.abs(a.rise - b.rise) > 5 || Math.abs(a.w - b.w) > 1, `${a.id} and ${b.id} are the same race twice`);
  });
  check('every board is on the painted sheet, and none lies over another', () => { // four of Tokyo's six gates once stood black, painted below the edge
    for (const id in T.MAPS) { const list = boardsOf(id), { H, at } = sheet(list); assert.equal(Math.log2(H) % 1, 0); for (const g of GATES[id]) assert.ok(at[`gate-${g.route}`] && at[`start-${g.route}`], g.route);
      for (const [n, w, h] of list) { const [x, y] = at[n]; assert.ok(x >= 0 && y >= 0 && x + w <= 1024 && y + h <= H, `${id}: ${n} is off the sheet`); for (const [m, u, v] of list) if (m !== n) { const [p, q] = at[m]; assert.ok(x + w <= p || p + u <= x || y + h <= q || q + v <= y, `${id}: ${n} lies over ${m}`); } } }
  });
  check('old races and old records are where they were', () => {
    assert.equal(keyOf('race', { map: 'kite', car: 'wedge' }), 'rl:race@2'); assert.equal(keyOf('lap', { map: 'tokyo', car: 'wedge' }), 'rl:lap@2:tokyo:wedge'); assert.equal(keyOf('race', { map: 'suzuka', car: 'wedge', route: null }), 'rl:race@2:suzuka');
    for (const map in T.MAPS) for (const route of [undefined, null, map, 'nonsense', 'hill-climb']) { if (route === 'hill-climb' && map === 'pass') continue; const r = raced('race', map, route); assert.ok(r.full && r.id === map); T.useMap(map); const S = createSim({ mode: 'play', seed: 1, config: { mode: 'race', map, route } }).S; assert.ok(!S.route && !S.goal && !S.duel); assert.equal(S.laps, MODES.race.laps); assert.equal(S.len, T.LAP_LENGTH); assert.equal(S.end, 2 * T.LAP_LENGTH); assert.equal(S.sectors, T.SECTORS); }
    for (const mode of ['roam', 'zen', 'free']) assert.equal(raced(mode, 'tokyo', 'ginza-drop'), null); assert.ok(raced('trial', 'tokyo', 'bayshore').full, 'nobody to beat on the clock there'); T.useMap('tokyo');
  });
  for (const r of ROUTES) check(`${r.name}: what is shut stops you, what is open lets you in`, () => {
    start(r, { police: false }); const M = T.getMap(r.map); assert.equal(T.ways.length, M.branches.length); if (r.loop) { assert.ok(T.isOpen.every((q) => !q)); return; }
    T.ways.forEach((b, i) => {
      const { sim, S } = start(r, { police: false }), want = r.full ? !b.back : (r.ways || []).includes(b.id); assert.equal(!!T.isOpen[i], want, `${b.id} is ${T.isOpen[i] ? 'open' : 'shut'}`);
      S.count = 0; S.pi = 0; S.cars.length = S.rivals.length = 0; S.duel = null; S.shutBehind = 0; const L = T.LAP_LENGTH; S.d = b.s0 - 60 + (S.from > b.s0 - 60 ? L * Math.ceil((S.from - b.s0) / L) : 0); S.end = 1e9; S.x = b.side * 2; S.B.V = 18; S.B.phi = 0; let into = 0;
      for (let t = 0; t < 7; t += STEP) { S.cars.length = 0; const inp = sim.input, k = T.curvature(T.paths[S.pi], S.pi ? S.bs : S.d); inp.up = S.B.V < 18; inp.axis = Math.max(-1, Math.min(1, k * 15 + ((S.pi ? 0 : b.o0) - S.x) * 0.1 - S.B.phi * 2.6)); sim.step(STEP); if (S.pi === i + 1) into++; assert.ok(S.x < P(S).wr + 0.5 && S.x > -P(S).wl - 0.5, 'through the barrier'); }
      assert.equal(into > 0, want, `${b.id} ${want ? 'would not let you in' : 'let you in'}`);
    });
  });
  check('every gate can be found, saved and started from, and stands on open road', () => {
    for (const map in T.MAPS) for (const g of GATES[map]) for (const flip of [false, true]) {
      T.useMap(map); const L = T.LAP_LENGTH, s = flip ? L - g.s : g.s, all = [], sim = createSim({ mode: 'play', seed: 2, config: { mode: 'roam', police: false, start: { map, s: (s - 60 + L) % L, flip } }, onEvent: (e) => all.push(e) }), S = sim.S;
      let t = 0; for (; t < 25 && !all.some((e) => e.type === 'gate'); t += STEP) { S.cars.length = 0; S.x = 0; S.B.phi = 0; const near = Math.abs(T.gap(T.wrap(S.d), s)) < 20; sim.input.up = S.B.V < (near ? 5 : 12); sim.input.down = S.B.V > 14; sim.input.act = near && S.B.V < 12 && S.prompt?.kind === 'gate' && S.prompt.route === g.route && (t * 4 | 0) % 2 === 0; sim.step(STEP); }
      assert.ok(all.some((e) => e.type === 'race-found' && e.id === g.route) && S.marks.races[g.route], `${g.route} was not found`); assert.ok(all.some((e) => e.type === 'gate' && e.id === g.route), `${g.route} would not start${flip ? ' from the other side' : ''}: ${JSON.stringify(S.prompt)}`);
    }
    for (const map in T.MAPS) { const A = art(map); assert.equal(A.RACES.length, routesOf(map).length); assert.ok(roads(map).length >= 3); const G = GATES[map]; for (const a of G) for (const b of G) if (a !== b) assert.ok(Math.abs(T.getMap(map).main.L && ((a.s - b.s + 1.5 * T.getMap(map).main.L) % T.getMap(map).main.L) - T.getMap(map).main.L / 2) > a.r + b.r, `${a.route} and ${b.route} share a stopping place`); }
  });
  check('a duel is won at the gate and nowhere else: a long lead ends nothing, and nobody waits all night', () => { // it once ended 100 m clear, anywhere on the road, with no line in sight
    for (const r of ROUTES.filter((q) => q.kind === 'duel')) for (const win of [true, false]) {
      const g = start(r, { foe: 0 }), { S } = g, R = S.rivals[0]; assert.equal(S.rivals.length, 1); assert.equal(S.field, 2); assert.equal(S.d, R.d, 'level at the lights'); assert.ok(Math.abs(S.x - R.x) > 3);
      let t = 0; while (S.count > 0 || S.raceT < 5) { g.sim.input.up = true; S.x = 0; S.B.phi = 0; g.sim.step(STEP); if ((t += STEP) > 20) break; } R.d = S.d + (win ? -300 : 300); for (let i = 0; i < 10; i++) g.sim.step(STEP); assert.ok(!g.of('complete').length, 'over before the line'); assert.ok(Math.abs(S.duel.gap) > 250 && S.duel.left > 500);
      if (win) S.d = S.end - 1, S.B.V = 30, S.B.phi = 0, S.x = 0; else R.d = S.end - 5, R.V = 40; for (t = 0; t < LATE + 3 && !g.of('complete').length; t += STEP) { g.sim.input.up = win; g.sim.input.down = !win && S.B.V > 5; if (win) S.x = S.B.phi = 0; g.sim.step(STEP); }
      const e = g.of('complete')[0]; assert.ok(e && e.reason === 'finish', r.id); assert.equal(e.pos, win ? 1 : 2); assert.equal(!!e.duel.late, !win); assert.equal(e.standings.length, 2); if (!win) assert.equal(g.of('duel-home').length, 1);
    }
    const r = ROUTES.find((q) => q.kind === 'duel');
    const who = [0, 1, 2].map((foe) => start(r, { foe }).S.rivals[0].name); assert.equal(new Set(who).size, 3); assert.equal(who[2], RIVALS[0].name, 'the best one last');
  });
  check('the clock alone: a sprint starts rolling, has splits and a ghost to race', () => {
    for (const id of ['ginza-drop', 'tower-ring', 'wrong-way-home']) { const r = ROUTES.find((q) => q.id === id), { end, S } = race(r, { mode: 'trial' }); assert.equal(end.reason, 'finish'); assert.equal(end.laps.length, 1); assert.equal(end.splits[0].length, 3); assert.ok(end.rec?.length > 400); assert.ok(Math.abs(end.laps[0] - end.time) < 0.1);
      const G = start(r, { mode: 'trial' }); G.sim.setGhost?.(end.rec); assert.equal(G.S.rivals.length, 0); assert.ok(S.d >= S.end); }
  });
}
function P(S) { return T.sample(T.paths[S.pi], S.pi ? S.bs : S.d, {}); }

// ---- every race, driven to its end
for (const r of only ? ROUTES.filter((q) => only.includes(q.id)) : short) check(`${r.name}: finished at every level, and it is a race`, () => {
  const pos = []; let hard = null; for (const difficulty of ['chill', 'street', 'redline']) for (const foe of r.kind === 'duel' ? [0, 1, 2] : [0]) {
    const { end, S, sim, of } = race(r, { difficulty, foe }), late = end.duel?.late; pos.push(end.pos); assert.equal(end.reason, 'finish', difficulty); assert.equal(end.field, r.kind === 'duel' ? 2 : 4); assert.ok(of('recover').length < 2 && S.hp > 0.4, `${difficulty}: ${of('recover').length} resets, ${S.hp} left`);
    assert.ok(!late, `${difficulty}: still on the road when they shut it`); assert.ok(end.time >= (r.kind === 'duel' ? 25 : 60) && end.time <= 215, `${difficulty}: ${end.time.toFixed(1)} s`);
    if (end.value || r.field === 1) { assert.equal(S.rivals.length, 0); assert.equal(end.standings.length, 4); assert.ok(end.value > 0, 'nothing scored'); const lo = end.standings.filter((q) => !q.you).pop().value; assert.ok(end.value > lo * 0.55, `${difficulty}: ${end.value} against ${lo}`); say(r.id, difficulty, end.pos, end.value, end.standings.map((q) => q.value).join(' ')); continue; }
    say(r.id, difficulty, foe, `P${end.pos} ${end.time.toFixed(1)} s`, end.standings.map((q) => `${q.name[0]}${q.home.toFixed(1)}`).join(' '));
    if (difficulty === 'redline') { const lead = Math.min(...end.standings.filter((q) => !q.you && q.home).map((q) => q.home)) - end.standings.find((q) => q.you).home; hard = Math.min(hard ?? 99, lead); } // how clear of the best of them you got home on Hard
    { const T0 = end.standings.map((q) => q.home); assert.ok(T0.every((q) => q > 0)); assert.ok(Math.max(...T0) - Math.min(...T0) < Math.min(...T0) * 0.32, `${difficulty}: spread out over ${(Math.max(...T0) - Math.min(...T0)).toFixed(0)} s`); assert.equal(end.splits.length, S.laps); }
    for (let t = 0; t < 30 && S.rivals.some((q) => !q.home); t += STEP) sim.step(STEP); assert.ok(S.rivals.every((q) => q.home), `${difficulty}: a rival never got home`);
  }
  if (r.kind !== 'speed' && r.kind !== 'drift') { const won = [3, 4, 5, 6, 7].map((seed) => race(r, { difficulty: 'chill', seed }).end.pos); say(r.id, 'easy, five times', won.join(' ')); assert.ok(won.filter((q) => q === 1).length >= 3, `too hard for somebody who is new to it: ${won}`); } /* one run is luck: plain hands win most of five */ if (hard != null) assert.ok(pos.slice(-pos.length / 3).some((q) => q > 1) || hard < 4, `the hardest level asks nothing: won by ${hard?.toFixed(1)} s`);
});
T.useMap(T.DEFAULT_MAP); console.log(`\nROUTES: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
