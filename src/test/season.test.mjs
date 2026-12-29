// The season of street fights (season.js): the ledger by rule, a life of races for a good, a middling and a poor player, and every road of it ridden to its end.   node test/season.test.mjs   (VERBOSE=1 for the numbers, RIDE=0 without the rides, RIDE=high-0,bay-2 for some)
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 10 }) }, { get: (t, k) => t[k] ?? (() => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window ||= globalThis;
import { createSim, STEP } from '../src/game/sim.js';
import { createSeason, fresh, sound, KEY, LEVELS } from '../src/game/season.js';
import { STREETS, STAKES, SHOP, CARS, MODES, DIFFICULTY, TIMES, worked } from '../src/game/config.js';
import { ROUTES, DUELS, FIGHTS, fightOf, planOf, raced, routesOf } from '../src/game/track/routes.js';
import { sheet, boardsOf } from '../src/game/render/races.js';
import { driver } from './hands.mjs';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 5).join('\n    ')); } };
const box = (q) => { const m = new Map(q === undefined ? [] : [[KEY, q]]); return { m, get: (k) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : 0), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; };
const run = (Z, road, level, end) => { assert.ok(Z.start(road, level), `${road} ${level} is shut`); return Z.settle({ reason: 'finish', pos: 1, hp: 1, downs: 0, ...end }); }, ids = STREETS.map((r) => r.id);

check('five roads of our own names, three levels, each longer, later or wetter, and quicker', () => {
  assert.equal(STREETS.length, 5); assert.equal(FIGHTS.length, 5 * LEVELS); assert.equal(new Set([...ROUTES, ...DUELS].map((r) => r.id).concat(FIGHTS.map((r) => r.id), ids)).size, new Set([...ROUTES, ...DUELS].map((r) => r.id)).size + FIGHTS.length + 5, 'an id is used twice'); assert.ok(new Set(STREETS.map((r) => r.map)).size >= 3);
  for (const r of STREETS) { assert.ok(!/[–—]/.test(r.name + r.line)); assert.ok(!ROUTES.some((q) => q.name === r.name)); const km = [0, 1, 2].map((l) => planOf(fightOf(r.id, l)).len / 1000); say(r.name, km.map((v) => v.toFixed(2)).join(' '), 'km'); assert.ok(km[0] > 3 && km[1] > km[0] + 0.4 && km[2] > km[1] + 0.4 && km[2] < 7, `${r.id}: ${km}`); assert.equal(new Set(r.legs.map((q) => q.time + !!q.rain)).size, 3); }
  const D = Object.values(DIFFICULTY); assert.ok(D[0].traffic < D[1].traffic && D[1].traffic < D[2].traffic && D[0].pace < D[1].pace && D[1].pace < D[2].pace);
});
check('every start and every finish stands on open, straight road: no tunnel, no turning, no bend at the flag', () => {
  for (const r of FIGHTS) { const M = T.getMap(r.map), m = M.main, L = m.L, o = {}, dir = r.back ? -1 : 1, tight = r.map === 'pass' ? 1 / 90 : 1 / 260; assert.ok(TIMES[r.sky], r.sky);
    for (const [what, s, a, b] of [['start', r.from, -70, 80], ['finish', r.to, r.map === 'pass' ? -110 : -220, 60]]) for (let q = a; q <= b; q += 5) { const at = (((s + dir * q) % L) + L) % L; T.sample(m, at, o); assert.ok(Math.abs(o.k) <= tight, `${r.id}: a bend at the ${what}, ${q} m`); assert.ok(!M.TUNNELS.some((t) => at > t[0] && at < t[1]), `${r.id}: the ${what} is in a tunnel`); assert.ok(!M.branches.some((w) => [w.s0, w.s1].some((e) => Math.abs(e - at) < 4)), `${r.id}: a turning at the ${what}`); }
    assert.ok(L - planOf(r).len > 300, `${r.id}: the finish runs into the barrier behind the start`); }
});
check('a street fight finds its road, no other mode sees one, and the race menu is as it was', () => {
  for (const r of FIGHTS) { assert.equal(raced('brawl', r.map, r.id), r); for (const mode of ['race', 'trial']) assert.ok(raced(mode, r.map, r.id).full); assert.equal(raced('roam', r.map, r.id), null); } assert.equal(raced('brawl', 'kite', 'kite'), null); assert.equal(raced('brawl', 'tokyo', 'high-0'), null); assert.equal(raced('brawl', 'tokyo', undefined), null); for (const id in T.MAPS) assert.ok(routesOf(id).every((q) => !q.road));
  for (const id in T.MAPS) { const with5 = sheet(boardsOf(id)).H, before = sheet(boardsOf(id).filter(([k]) => !ids.some((q) => k === `start-${q}`))).H; assert.equal(with5, before, `${id}: the painted sheet has grown`); for (const r of STREETS.filter((q) => q.map === id)) assert.ok(boardsOf(id).some(([k]) => k === `start-${r.id}`)); }
});
check('a new season: a little money, five roads open, nothing on the bike', () => {
  const Z = createSeason(box()); assert.deepEqual(Z.state, fresh()); assert.equal(Z.last(), 0); assert.ok(Z.open(0) && !Z.open(1) && !Z.open(2) && !Z.open(3) && !Z.open(-1)); assert.equal(Z.start('high', 1), null); assert.equal(Z.start('nowhere', 0), null);
  const c = Z.start(0); assert.deepEqual(c, { mode: 'brawl', map: 'kite', route: 'high-0', difficulty: 'chill', time: 'dusk', weather: 'clear', fight: { road: 'high', level: 0, kit: { weapon: null, armour: 0, tune: 0 }, grudges: {} } }); assert.equal(Z.road(0).place, 0);
});
check('the ledger: purse and knock downs in, fine and repairs out, in that order, to the yen', () => {
  const Z = createSeason(box()), a = run(Z, 'high', 0, { pos: 2, hp: 0.6, downs: 3 }); assert.deepEqual(a, { road: 'high', level: 0, place: 2, purse: 35000, fine: 0, repair: 7200, bonus: 4500, downs: 3, was: 10000, total: 42300, short: 0, passed: true, opened: null, finished: false }); assert.equal(Z.state.cash, 42300);
  const b = run(Z, 'river', 0, { reason: 'wreck', pos: 1, hp: 0, downs: 1 }); assert.equal(b.place, 0); assert.equal(b.purse, 0); assert.equal(b.bonus, 1500); assert.equal(b.repair, 18000); assert.equal(b.total, 42300 + 1500 - 18000); assert.ok(!b.passed && !Z.road('river').place);
  const c = run(Z, 'fox', 0, { reason: 'busted', hp: 0.5 }); assert.equal(c.fine, 15000); assert.equal(c.repair, 9000); assert.equal(c.total, b.total - 24000);
  const d = run(Z, 'fox', 0, { reason: 'busted', hp: 0.1 }); assert.equal(d.fine, c.total, 'they take what there is'); assert.equal(d.total, 0); assert.equal(d.short, 15000 - d.fine + 16200); assert.ok(Z.start('high', 0), 'and still you may ride'); const h = run(Z, 'high', 0, { pos: 7, hp: 0.1 }); assert.equal(h.repair, 1000, 'whoever gets home keeps half of it'); assert.equal(h.total, 1000);
  for (const [pos, want] of STAKES.purse.entries()) assert.equal(run(Z, 'dock', 0, { pos: pos + 1 }).purse, want); assert.ok(STAKES.purse.every((v, i, q) => v > 0 && (!i || v < q[i - 1])));
});
check('nonsense at the end of a race costs nobody a yen he has not got, and never breaks the book', () => {
  const Z = createSeason(box()); for (const end of [{}, { reason: 'finish' }, { reason: 'finish', pos: 99, hp: NaN }, { reason: 'wreck', hp: -3 }, { reason: 'finish', pos: 1, hp: 7, downs: -4 }, { reason: 'busted', downs: 1e9 }, { reason: 'park', cash: -1e9 }, { reason: 'finish', pos: 2, cash: 1e12 }]) { Z.start('high', 0); const r = Z.settle(end); assert.ok(Number.isInteger(Z.state.cash) && Z.state.cash >= 0); assert.ok(r.bonus <= STAKES.most * STAKES.knock[0]); assert.equal(r.total, r.was + r.purse + r.bonus - r.fine - r.repair); }
  { const b = box(), Q = createSeason(b), start = () => Q.start('high', 0); start(); const got = Q.settle({ reason: 'finish', pos: 4, hp: 1, downs: 5, cash: 7500, grudges: { otto: -0.9, mira: 0.05, x: 9, sable: NaN } }); assert.equal(got.bonus, 7500, 'what the race counted is what is paid'); // as the race itself sends it
    assert.deepEqual(start().fight.grudges, { otto: -0.6 }, 'he remembers, and it fades'); assert.deepEqual(createSeason(b).state.grudges, { otto: -0.6 }, 'and it is kept'); Q.anew(); assert.deepEqual(Q.start('high', 0).fight.grudges, {}); }
  assert.equal(createSeason(box()).settle({ reason: 'finish', pos: 1 }), null, 'a race that was not of the season'); assert.equal(createSeason(box()).settle(null), null); assert.equal(createSeason(box()).settle({ reason: 'finish', pos: 1, hp: 1, route: 'bay-0' }).road, 'bay');
});
check('the first three on all five roads open the next level, the best place stays, and the last road ends the season', () => {
  const K = box(), Z = createSeason(K); for (let l = 0; l < LEVELS; l++) ids.forEach((id, i) => { assert.equal(Z.last(), l); const lose = run(Z, id, l, { pos: 4 }); assert.ok(!lose.passed && lose.opened === null); const r = run(Z, id, l, { pos: 3 }); assert.ok(r.passed); assert.equal(r.opened, i === 4 && l < 2 ? l + 1 : null); assert.equal(r.finished, i === 4 && l === 2); if (i < 4) assert.equal(Z.next(id, l).id, ids[i + 1]); else if (l < 2) assert.equal(Z.next(id, l).level, l + 1); else assert.equal(Z.next(id, l), null); });
  assert.ok(Z.finished); assert.equal(Z.state.seasons, 1); run(Z, 'high', 0, { pos: 6 }); assert.equal(Z.road('high', 0).place, 3); run(Z, 'high', 0, { pos: 1 }); assert.equal(Z.road('high', 0).place, 1); assert.equal(run(Z, 'bay', 2, { pos: 1 }).finished, false, 'it ends once'); assert.equal(Z.state.seasons, 1);
  const cash = Z.state.cash; assert.deepEqual(createSeason(K).state, Z.state, 'it is all on record'); Z.anew(); assert.equal(Z.last(), 0); assert.equal(Z.state.cash, cash); assert.ok(!Z.finished);
});
check('the shop: you pay once, a weapon is gone after the race, armour and engine work stay, and nothing is sold twice', () => {
  const Z = createSeason(box({ ...fresh(), cash: 1000000 })); assert.ok(Z.buy('bat')); assert.ok(!Z.buy('bat') && !Z.buy('chain'), 'one in the hand'); assert.equal(Z.state.cash, 988000); assert.equal(Z.start('high', 0).fight.kit.weapon, 'bat'); run(Z, 'high', 0, { pos: 7 }); assert.equal(Z.kit().weapon, null); assert.ok(Z.buy('chain'));
  for (const k of ['armour', 'tune']) { assert.equal(Z.price(k), SHOP[k].price[0]); assert.ok(Z.buy(k)); assert.equal(Z.price(k), SHOP[k].price[1]); assert.ok(Z.buy(k)); assert.equal(Z.price(k), 0); assert.ok(!Z.buy(k)); assert.equal(Z.kit()[k], 2); }
  const poor = createSeason(box()); assert.ok(!poor.buy('bat') && !poor.buy('tune') && !poor.buy('rocket')); assert.equal(poor.state.cash, STAKES.start); assert.ok(Z.kit() !== Z.state.kit, 'nobody outside writes in the book');
});
check('old saves, broken saves, no store at all: a fresh season and never an error', () => {
  const good = { ...fresh(), cash: 5, places: { 'high-0': 2, 'gone-7': 1 } }; assert.deepEqual(sound(good), { ...good, places: { 'high-0': 2 } });
  for (const bad of [undefined, null, 0, 1, 'x', [], {}, { v: 9 }, { ...fresh(), cash: -1 }, { ...fresh(), cash: 'lots' }, { ...fresh(), cash: 1.5 }, { ...fresh(), cash: null }, { ...fresh(), places: [] }, { ...fresh(), places: { 'high-0': 0 } }, { ...fresh(), places: { 'high-0': 'first' } }, { ...fresh(), kit: null }, { ...fresh(), kit: { weapon: 'rocket', armour: 0, tune: 0 } }, { ...fresh(), kit: { weapon: 'constructor', armour: 0, tune: 0 } }, { ...fresh(), kit: { weapon: 'armour', armour: 0, tune: 0 } }, { ...fresh(), kit: { weapon: null, armour: 3, tune: 0 } }, { ...fresh(), races: NaN }]) assert.deepEqual(createSeason(box(bad)).state, fresh(), JSON.stringify(bad));
  const none = createSeason(); assert.ok(run(none, 'high', 0, {}).total > 0); const deaf = createSeason({ get() { throw new Error('blocked'); }, set() { throw new Error('full'); } }); assert.ok(run(deaf, 'high', 0, {}).total > 0);
});
check('engine work is felt and no more: two steps of it leave every bike within twenty percent of the best', () => {
  const bikes = Object.entries(CARS).filter(([, c]) => c.bike), most = (f) => Math.max(...bikes.map(([, c]) => f(worked(c, 2)))), least = (f) => Math.min(...bikes.map(([, c]) => f(c))); for (const [k, f] of Object.entries({ top: (c) => c.top, grip: (c) => c.grip, brake: (c) => c.brake })) { say(k, (least(f) / most(f)).toFixed(3)); assert.ok(least(f) >= most(f) * 0.8, `${k}: ${least(f)} against ${most(f)}`); }
  for (const [k, c] of bikes) { assert.equal(worked(c, 0), c); const a = worked(c, 1), b = worked(c, 2); assert.ok(b.top > a.top && a.top > c.top && b.top < c.top * 1.03 && b.kw < c.kw * 1.06, k); } assert.equal(worked(CARS.wedge, 2), CARS.wedge);
});

// ---- a life of races. A player is how often he comes 1st to 7th at each level, how often he wrecks or is arrested on top of that, how broken the bike is and how many he knocks down
const PLAYERS = {
  good: { pos: [[34, 24, 16, 12, 7, 4, 3], [22, 20, 16, 16, 12, 8, 6], [15, 17, 15, 18, 15, 12, 8]], wreck: [0.02, 0.05, 0.08], nab: [0, 0.04, 0.07], hurt: 0.3, downs: 3 },
  middling: { pos: [[0, 0, 1, 1, 1, 0, 0], [0, 0, 1, 1, 1, 0, 0], [0, 0, 1, 1, 1, 0, 0]], wreck: [0.05, 0.08, 0.1], nab: [0, 0.06, 0.08], hurt: 0.4, downs: 1.5 },
  poor: { pos: [[0, 1, 4, 10, 25, 30, 30], [0, 0, 2, 8, 25, 32, 33], [0, 0, 1, 6, 25, 33, 35]], wreck: [0.15, 0.25, 0.3], nab: [0, 0.12, 0.15], hurt: 0.6, downs: 0.7 },
};
const dice = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
function life(P, seed, most) { // he rides the roads he has not come through, buys what stays when he has half as much again, and a bat when it is small change
  const Z = createSeason(box()), rnd = dice(seed * 7919 + 1); let races = 0, low = 1e9, from = 0, broke = 0, firsts = [0, 0, 0]; const at = [];
  while (races < most && !Z.finished) {
    for (const k of ['armour', 'tune']) if (Z.price(k) && Z.state.cash > Z.price(k) * 1.5) Z.buy(k); if (Z.state.cash > 60000) Z.buy('bat');
    const r = Z.next(from) || Z.road(from), l = Z.last(), W = P.pos[l], u = rnd() * W.reduce((a, b) => a + b); let pos = 1, sum = 0; for (const w of W) { if (u < (sum += w)) break; pos++; } assert.ok(Z.start(r.id, l));
    const q = rnd(), reason = q < P.wreck[l] ? 'wreck' : q < P.wreck[l] + P.nab[l] ? 'busted' : 'finish', was = Z.state.cash, e = Z.settle({ reason, pos: Math.min(7, pos), hp: reason === 'wreck' ? 0 : 1 - Math.min(1, P.hurt * 2 * rnd()), downs: Math.round(P.downs * 2 * rnd()) }); races++; firsts[l]++; from = STREETS.findIndex((s) => s.id === r.id);
    low = Math.min(low, Z.state.cash); if (!Z.state.cash) broke++; assert.ok(Z.state.cash >= 0 && Number.isInteger(Z.state.cash)); assert.ok(Z.open(0) && Z.open(Z.last()), 'locked out'); if (e.opened) at.push(races); void was;
  } return { races, done: Z.finished, cash: Z.state.cash, kit: Z.kit(), broke, at, level: Z.last(), each: firsts };
}
check('a good player ends the season in 25 to 35 races, a middling one goes on earning and gets there too, a poor one is never shut out', () => {
  const many = (k, most, N = 400) => Array.from({ length: N }, (_, i) => life(PLAYERS[k], i + 1, most)), mean = (A, f) => A.reduce((a, q) => a + f(q), 0) / A.length, mid = (A, f) => A.map(f).sort((a, b) => a - b)[A.length >> 1];
  const tell = (k, A) => say(k.padEnd(9), `races ${mean(A, (q) => q.races).toFixed(1)} (half of them under ${mid(A, (q) => q.races)}), by level ${[0, 1, 2].map((l) => mean(A, (q) => q.each[l]).toFixed(1)).join(' ')}, to the end ${(100 * mean(A, (q) => +q.done)).toFixed(0)}%, money left ${Math.round(mean(A, (q) => q.cash) / 1000)}k, armour ${mean(A, (q) => q.kit.armour).toFixed(1)}, engine ${mean(A, (q) => q.kit.tune).toFixed(1)}, broke after ${(100 * mean(A, (q) => q.broke / q.races)).toFixed(0)}% of races`);
  const G = many('good', 200), M = many('middling', 200), B = many('poor', 120); tell('good', G); tell('middling', M); tell('poor', B);
  assert.ok(G.every((q) => q.done)); const g = mean(G, (q) => q.races); assert.ok(g >= 25 && g <= 35, `a good one needs ${g.toFixed(1)} races`); assert.ok(mean(G, (q) => q.kit.armour + q.kit.tune) > 2.5, 'and can buy most of the shop on the way');
  assert.ok(mean(M, (q) => +q.done) > 0.95 && mean(M, (q) => q.races) > g * 1.4); assert.ok(mean(M, (q) => q.kit.armour + q.kit.tune) > 1.5); assert.ok(mean(M, (q) => q.broke / q.races) < 0.05, 'a middling one is hardly ever broke');
  assert.ok(mean(B, (q) => q.cash) > SHOP.bat.price[0] && mean(B, (q) => q.broke / q.races) < 0.3, 'even he can put something by');
  // on paper, for one race of a middling player: 3rd, 4th or 5th, four tenths of the bike broken, a knock down or two, and now and then a wreck or an arrest
  for (let l = 0; l < LEVELS; l++) { const P = PLAYERS.middling, home = 1 - P.wreck[l] - P.nab[l], purse = (home * STAKES.times[l] * (STAKES.purse[2] + STAKES.purse[3] + STAKES.purse[4])) / 3, knock = P.downs * STAKES.knock[l], mend = STAKES.repair[l] * (P.wreck[l] + (1 - P.wreck[l]) * P.hurt) /* at the most */, fine = P.nab[l] * STAKES.fine[l], net = purse + knock - mend - fine; say(`level ${l + 1}, middling, a race: purse ${Math.round(purse)} + knock downs ${knock} - repairs ${Math.round(mend)} - fines ${Math.round(fine)} = ${Math.round(net)}`); assert.ok(net > SHOP.bat.price[0] * 0.5, `level ${l + 1}: ${net.toFixed(0)} a race`); }
});

// ---- the roads themselves, ridden with plain hands that strike whoever is beside them
const only = process.env.RIDE; if (only !== '0') for (const r of FIGHTS.filter((q) => !only || only.split(',').includes(q.id))) check(`${r.name}, level ${r.level + 1}: seven start, somebody wins, you come home`, () => {
  T.useMap(r.map); const Z = createSeason(box({ ...fresh(), places: Object.fromEntries(FIGHTS.map((q) => [q.id, 1])), kit: { weapon: null, armour: 0, tune: 1 } })), c = Z.start(r.road, r.level); let end = null, S = null; const sim = createSim({ mode: 'play', seed: 2, config: { car: 'bike', police: false, raced: 9, ...c }, onEvent: (e) => { if (e.type === 'over' || e.type === 'complete') end = e; } }); S = sim.S; const go = driver({ pace: 0.9 });
  assert.equal(S.rivals.length, 6); assert.equal(S.field, 7); assert.equal(S.route.id, r.id); assert.ok(S.car.top > CARS.bike.top, 'the engine work is in the bike'); let cd = 0, cars = 0, seen = 0; const met = new Set();
  for (let t = 0; t < 420 && !end; t += STEP) { go(sim.input, S, sim); cd -= STEP; if (cd <= 0) { const R = S.rivals.find((q) => !q.brawl.down && Math.abs(q.d - S.d) < 1.8 && Math.abs(q.x - S.x) < 2.4); if (R) { sim.input[R.x < S.x ? 'punchL' : 'punchR'] = true; cd = 0.6; } } sim.step(STEP); for (const q of S.cars) met.add(q.id); cars = Math.max(cars, S.cars.length); seen += STEP; }
  say(r.id, `${(S.len / 1000).toFixed(1)} km`, end?.reason, `P${end?.pos} in ${S.raceT.toFixed(0)} s, ${met.size} cars on the road, hp ${S.hp.toFixed(2)}, ${end?.downs} down`); assert.equal(end?.reason, 'finish'); assert.ok(S.raceT > 70 && S.raceT < 330, `${S.raceT.toFixed(0)} s`); assert.ok(met.size >= 4, `${met.size} cars`); assert.ok(Number.isFinite(end.hp)); const w = Z.settle(end); assert.equal(w.road, r.road); assert.equal(w.level, r.level); assert.equal(w.place, end.pos);
});
T.useMap(T.DEFAULT_MAP); console.log(failed ? `season: ${failed} FAILED, ${n} ok` : `season: ${n} checks ok`); process.exit(failed ? 1 : 0);
