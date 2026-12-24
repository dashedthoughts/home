// Head to head (duel.js, DUELS in track/routes.js): every one on every map, both ways round, has a start, a road without a gap, a gate you can see coming, and
// an end. Then each is driven in free drive, from the offer to the result.   node test/duels.test.mjs [ids,...]
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { DUELS, ROUTES, duelsOf, planOf, FOES } from '../src/game/track/routes.js';
import { RIVALS } from '../src/game/config.js';
import { LATE } from '../src/game/duel.js';
import { routeArt } from '../src/game/map.js';
import { driver } from './hands.mjs';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 5).join('\n    ')); } };
const only = process.argv[2]?.split(','), list = only ? DUELS.filter((r) => only.includes(r.id)) : DUELS;
const make = (r, o = {}) => { T.useMap(r.map, !!r.back); const from = planOf(r).from, all = [], sim = createSim({ mode: 'play', seed: o.seed || 3, config: { mode: 'roam', police: true, map: r.map, car: 'wedge', start: { map: r.map, s: T.wrap(from - (o.before || 560)), flip: !!r.back }, marks: { duels: { [r.id]: { beat: o.beat || 0, t: 0 } } } }, onEvent: (e) => all.push({ ...e, at: sim?.S.time }) }); sim.duel.soon(r.id); return { sim, S: sim.S, all, of: (t) => all.filter((e) => e.type === t) }; };
/** drive until `stop(S)`, saying yes to whoever waits */
const go = (g, stop, { hands = driver({}), yes = true, max = 240, each } = {}) => { const slow = driver({ pace: 0.5 }); for (let t = 0; t < max; t += STEP) { const D = g.S.duel; (D?.phase === 'race' ? hands : slow)(g.sim.input, g.S, g.sim); if (D?.phase !== 'race') g.sim.input.boost = false; g.sim.input.act = yes && D?.phase === 'offer' && (g.S.time * 4 | 0) % 2 === 0; g.sim.step(STEP); each?.(g.S); if (stop(g.S)) return true; } return false; };

/** from how far off the gate at s can be seen, coming from `dir`: straight past the houses, the hillside and the brow of the road, metres */
function sight(M, s, dir) {
  const m = M.main, L = m.L, w = (q) => ((q % L) + L) % L, a = {}, g = {}, c = {}; T.sample(m, w(s), g); let ok = 0;
  for (let far = 20; far <= 600; far += 10) { T.sample(m, w(s - dir * far), a); const dx = g.x - a.x, dz = g.z - a.z, n = Math.hypot(dx, dz);
    for (let q = 8; q < far; q += 8) { T.sample(m, w(s - dir * q), c); const px = c.x - a.x, pz = c.z - a.z, D = M.DISTRICTS[m.D[Math.min(m.n, Math.round(w(s - dir * q) / m.ds))]], side = M.SCENE?.pass ? 14 : M.SCENE?.circuit ? 35 : D.wall === 'street' || D.wall === 'tunnel' ? Math.min(c.bl, c.br) + 3.5 : 28; if (Math.abs(px * dz - pz * dx) / n > side || c.y > a.y + 1.2 + (g.y + 5.3 - a.y) * ((px * dx + pz * dz) / n / n)) return ok; } ok = far; }
  return ok;
}

if (!only) {
  check('three or more on every map, each way round, and one in every race menu', () => {
    assert.equal(new Set(DUELS.map((r) => r.id)).size, DUELS.length); assert.equal(new Set(DUELS.map((r) => r.name)).size, DUELS.length); assert.ok(DUELS.some((r) => r.id === 'downhill-duel'), 'old records keep their name');
    for (const map in T.MAPS) { for (const back of [false, true]) assert.ok(duelsOf(map, back).length >= 3, `${map}, ${back ? 'back' : 'on'}: ${duelsOf(map, back).length}`); assert.ok(ROUTES.some((r) => r.map === map && r.kind === 'duel'), `${map}: none in the menu`); }
  });
}
for (const r of list) check(`${r.name}: a start for two, a road without a gap, a gate in plain sight`, () => {
  const M = T.getMap(r.map), m = M.main, L = m.L, w = (s) => ((s % L) + L) % L, dir = r.back ? -1 : 1, p = planOf(r), o = {}, gap = (a, b) => { let d = (((b - a) % L) + L) % L; return d > L / 2 ? d - L : d; }; T.useMap(r.map);
  assert.ok(r.kind === 'duel' && r.ends && !/[–—]/.test(r.name + r.ends + (r.line || ''))); assert.ok(p.len >= 1500 && p.len <= 3100, `${p.len.toFixed(0)} m`);
  for (let i = 1; i < p.line.length; i++) assert.ok(Math.hypot(p.line[i][0] - p.line[i - 1][0], p.line[i][1] - p.line[i - 1][1]) < 13, 'a gap in the road'); const A = routeArt(r); assert.ok(A.START && A.END && A.d.startsWith('M') && !A.d.includes('NaN'));
  { const s = w(r.from), q = T.sample(m, s, o), e = T.sample(m, w(r.to), {}); assert.ok(Math.hypot(q.x - p.line[0][0], q.z - p.line[0][1]) < 1, 'the line begins at the start'); const z = p.line[p.line.length - 1]; assert.ok(Math.hypot(e.x - z[0], e.z - z[1]) < 13, 'and ends at the gate'); }
  for (let q = -30; q <= 30; q += 5) { T.sample(m, w(r.from + q), o); assert.ok(o.bl > 3.4 && o.br > 3.4, 'no room for two at the start'); assert.ok(Math.abs(o.k) < 1 / 55, `the start is in a bend of ${(1 / Math.abs(o.k)).toFixed(0)} m`); }
  const under = (s) => M.TUNNELS.some(([a, b]) => gap(a, w(s)) >= 0 && gap(w(s), b) >= 0 && Math.abs(gap(a, w(s))) < b - a + 1); for (const d of [-60, 0, 60]) assert.ok(!under(r.from + dir * d), 'the start is in a tunnel'); for (let d = 0; d <= 80; d += 10) assert.ok(!under(r.to - dir * d), 'the gate stands in or just after a tunnel'); assert.ok(!under(r.to + dir * 5));
  for (const c of M.corners) { const into = gap(c.s, w(r.to)); assert.ok(!(into > 0 && into < c.end - c.s), `the gate stands in ${c.name || 'a bend'}`); const past = dir > 0 ? gap(c.end, w(r.to)) : gap(w(r.to), c.s); if (c.R < 70) assert.ok(!(past > 0 && past < 55), 'the gate stands blind behind a bend'); }
  for (const b of M.ways) for (const s of [b.s0, b.s1]) if (s === s) assert.ok(Math.abs(gap(s, w(r.to))) > 14 && (s === b.s1 || Math.abs(gap(s, w(r.from))) > 40), `${b.id || b.name} leaves right at the line`);
  const v = sight(M, r.to, dir); say(r.id, `${(p.len / 1000).toFixed(1)} km, seen from ${v} m`); assert.ok(v >= 250, `the gate is only seen from ${v} m`);
});
for (const r of list) check(`${r.name}: every way off it is shut while it lasts, and only then`, () => {
  const g = make(r), M = T.getMap(r.map), Z = T.shutStretch(r.map, r), shut = M.widths([]), m = M.main, L = m.L, k = T.ways.length; assert.ok(T.isOpen.every(Boolean)); const open = [Float64Array.from(T.main.WL), Float64Array.from(T.main.WR)];
  T.closeRoads(r); assert.ok(Z.b - Z.a > planOf(r).len + 40); let n = 0;
  for (let i = 0; i < k; i++) { const b = T.ways[i]; if (!(b.s0 === b.s0)) continue; const s = r.back ? L - b.s0 : b.s0, on = [s - L, s, s + L].some((q) => q > Z.a && q < Z.b); assert.equal(!T.isOpen[i], on, `${b.id || b.name}`); if (on) n++; }
  for (let i = 0; i <= m.n; i++) { const s = i * m.ds, on = [s - L, s, s + L].some((q) => q > Z.a + 2 && q < Z.b - 2), j = r.back ? m.n - i : i, l = r.back ? T.main.WR[j] : T.main.WL[j], q = r.back ? T.main.WL[j] : T.main.WR[j]; if (on) { assert.equal(l, shut[0][i]); assert.equal(q, shut[1][i]); } }
  [T.main.WL, T.main.WR].forEach((W, j) => { const all = r.back ? Float64Array.from(shut[1 - j]).reverse() : shut[j], step = (A, i) => Math.abs(A[i] - A[i - 1]); for (let i = 1; i <= T.main.n; i++) assert.ok(step(W, i) < Math.max(step(open[j], i), step(all, i)) + 0.1, `the wall jumps at ${(i * T.main.ds).toFixed(0)}`); }); // (at the nose of a fork it does so anyway)
  T.closeRoads(null); assert.ok(T.isOpen.every(Boolean)); assert.deepEqual([...T.main.WL], [...open[0]]); assert.deepEqual([...T.main.WR], [...open[1]]); say(r.id, n, 'turnings shut'); r.shut = n; void g;
});
if (!only) check('at least one on every map goes past a turning', () => { for (const map in T.MAPS) assert.ok(DUELS.some((r) => r.map === map && r.shut > 0), map); });
list.forEach((r, i) => check(`${r.name}: offered, lined up, raced and won`, () => {
  const foe = i % 3, g = make(r, { beat: (1 << foe) - 1, seed: 3 + i }), { S } = g; assert.ok(go(g, (q) => q.duel?.phase === 'offer', { yes: false, max: 30 }), 'nobody waits'); const D = S.duel, R = S.rivals[0]; assert.equal(D.id, r.id); assert.ok(D.start > 300 && D.start < 860, `${D.start}`); assert.equal(R.V, 0); assert.ok(R.d < D.from && R.d > S.d + 100); assert.equal(R.idx, FOES[foe]); assert.ok(T.isOpen.every(Boolean));
  assert.ok(go(g, (q) => q.duel?.phase === 'line', { max: 1 })); let near = 1e9, v = 0, was = S.d; assert.ok(go(g, (q) => q.duel?.phase === 'race', { max: 90, each: (q) => { assert.ok(Math.abs(q.d - was) < 1.2, 'the car was moved'); was = q.d; near = Math.abs(q.d - R.d); v = q.B.V; } }), 'the line never came'); assert.ok(near < 3, `${near.toFixed(1)} m apart at the line`); assert.ok(v > 9 && v < 26, `${v} m/s at the line`); assert.ok(Math.abs(R.x - S.x) > 2, 'one in the other');
  assert.deepEqual(g.of('count').map((e) => e.n), [3, 2, 1]); assert.equal(g.of('go').length, 1); let to = 0, first = null; const seen = go(g, (q) => q.duel?.phase === 'done' || !q.duel, { each: (q) => { to = Math.max(to, Math.abs(q.duel?.gap || 0)); if (!first) first = R.d >= D.to && S.d < D.to ? 'him' : S.d >= D.to ? 'me' : null; assert.equal(q.pi, 0); assert.ok(!q.heat, 'the police'); assert.ok(!q.cops.some((c) => Math.abs(c.d - q.d) < 80), `a patrol car on the road: ${q.cops.map((c) => c.job + ' ' + (c.d - q.d).toFixed(0))}`); } }); assert.ok(seen && S.duel, 'it never ended');
  const E = S.duel.result, e = g.of('duel-end')[0]; say(r.id, E.who, E.won ? 'beaten' : 'won', `by ${E.by.toFixed(0)} m, ${E.secs?.toFixed(1)} s, in ${E.time.toFixed(1)} s, ${to.toFixed(0)} m apart at most`); assert.equal(E.won, first === 'me', 'the wrong winner'); assert.ok(e && e.won === E.won); assert.ok(E.time > 20 && E.time < 110, `${E.time}`); assert.ok(Math.abs(S.d - D.to) < 3 || E.time === 0); assert.ok(g.of('hit').filter((h) => h.at > g.of('go')[0].at && h.who !== R.name).length === 0, 'somebody was in the way');
  assert.equal(S.marks.wins[R.id] || 0, E.won ? 1 : 0); assert.equal(!!(S.marks.duels[r.id].beat & (1 << foe)), E.won); assert.ok(S.marks.duels[r.id].t > 0); assert.equal(E.next, E.won ? FOES[(foe + 1) % 3] : R.idx); assert.ok(RIVALS[E.next].name === E.nextName);
  assert.ok(go(g, (q) => !q.duel, { yes: false, max: 30 })); assert.ok(T.isOpen.every(Boolean), 'the turnings stayed shut');
}));
if (!only) {
  const some = ['bay-duel', 'coil-return', 'spoon-return', 'dam-shrine'].map((id) => DUELS.find((r) => r.id === id));
  check('left standing, you lose, and you are told; nobody waits for ever', () => { for (const r of some) { const g = make(r); assert.ok(go(g, (q) => q.duel?.phase === 'race')); for (const k in g.sim.input) g.sim.input[k] = typeof g.sim.input[k] === 'boolean' ? false : 0; let t = 0; for (; t < 200 && g.S.duel?.phase === 'race'; t += STEP) { g.sim.input.down = g.S.B.V > 2; g.sim.step(STEP); } const E = g.S.duel?.result; assert.ok(E && !E.won && g.S.duel.late && E.time === 0 && E.secs === null, r.id); assert.equal(g.of('duel-home').length, 1); assert.ok(t < 95 + LATE, `${t}`); assert.equal(Object.keys(g.S.marks.wins).length, 0); assert.ok(!g.S.marks.duels[r.id].t); } });
  check('turning round in a race turns nothing: you are told, and set back on the route', () => { for (const r of some) { const g = make(r); assert.ok(go(g, (q) => q.duel?.phase === 'race' && q.duel.me > 0.2)); const f = T.flipped; g.S.B.phi = 3; g.S.B.V = 9; let wrong = 0; for (let t = 0; t < 8 && !g.of('recover').length; t += STEP) { g.sim.input.up = true; g.sim.input.axis = 0; g.sim.input.boost = g.sim.input.down = false; g.sim.step(STEP); wrong = Math.max(wrong, g.S.wrong); } assert.equal(T.flipped, f); assert.ok(wrong > 1, 'no warning'); assert.ok(g.of('recover').length === 1 && Math.cos(g.S.B.phi) > 0.8, `${r.id}: ${g.of('recover').length} ${g.S.B.phi} ${wrong} ${g.S.duel?.phase}`); assert.equal(g.S.duel.phase, 'race'); assert.ok(go(g, (q) => q.duel?.phase === 'done'), 'and it still ends'); } });
  check('no means no: drive on, say no, turn round or take a turning, and the road is as it was', () => {
    const r = some[0]; { const g = make(r); assert.ok(go(g, (q) => q.duel?.phase === 'offer', { yes: false })); assert.ok(go(g, (q) => !q.duel, { yes: false })); assert.equal(g.of('duel-off')[0].why, 'passed'); assert.ok(g.S.time < 60); }
    { const g = make(r); go(g, (q) => q.duel?.phase === 'offer', { yes: false }); g.sim.duel.decline(); assert.equal(g.S.duel, null); assert.ok(go(g, (q) => !q.rivals.length, { yes: false, max: 60 }), 'he never left'); }
    { const g = make(r); go(g, (q) => q.duel?.phase === 'line'); g.S.B.phi = Math.PI; const f = T.flipped; g.sim.step(STEP); assert.equal(T.flipped, f, 'the road turned while you were lining up'); }
    { const g = make(r); go(g, (q) => q.duel?.phase === 'offer', { yes: false }); g.S.B.phi = Math.PI; g.sim.step(STEP); assert.ok(T.flipped && !g.S.duel); }
    { const g = make(r); go(g, (q) => q.duel?.phase === 'race'); g.sim.duel.off('left'); assert.equal(g.S.duel, null); assert.ok(T.isOpen.every(Boolean)); assert.ok(g.of('duel-off')[0].live); }
  });
  check('one press and you race again: both rolling, side by side, on the same road', () => { for (const r of some) { const g = make(r); assert.ok(go(g, (q) => q.duel?.phase === 'done')); const E = g.S.duel.result; g.sim.input.act = false; g.sim.step(STEP); g.sim.input.act = true; g.sim.step(STEP); assert.equal(g.of('duel-again').length, 1); assert.equal(g.S.duel.phase, 'line'); assert.equal(g.S.rivals[0].idx, E.next); assert.ok(g.S.B.V > 8 && Math.abs(g.S.d - g.S.rivals[0].d) < 6); assert.ok(go(g, (q) => q.duel?.phase === 'race', { max: 40 })); assert.ok(Math.abs(g.S.duel.gap) < 3); assert.ok(go(g, (q) => q.duel?.phase === 'done')); } });
}
console.log(failed ? `duels: ${failed} FAILED, ${n} ok` : `duels: ${n} checks ok`); process.exit(failed ? 1 : 0);
