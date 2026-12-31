// What stands in a rider's way: barriers that must not end his race, steel he must get round, and nothing solid that is not drawn.   node test/obstruct.test.mjs   (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP, SIZES, mulberry } from '../src/game/sim.js';
import { FACE, across } from '../src/game/hits.js';
import { FIGHTS } from '../src/game/track/routes.js';
import { buildRoad, ROAD_SPECS } from '../src/game/render/road/index.js'; import { sizeOf } from '../src/game/road.js';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')); } };
const DEG = 180 / Math.PI, BIKES = ['bike', 'diva', 'veleno', 'vektor', 'kurenai'];
function start(map, o = {}) { T.useMap(map); const ev = [], sim = createSim({ mode: 'play', seed: o.seed || 3, config: { mode: 'brawl', map, car: 'bike', difficulty: 'street', police: false, raced: 9, ...o.config }, onEvent: (e) => ev.push(e) }); for (let i = 0; i < 500; i++) sim.step(STEP); return { sim, S: sim.S, ev }; }
T.useMap('kite'); const flat = (() => { for (let s = 900; s < T.LAP_LENGTH; s += 20) { let ok = true; for (let g = 0; g < 600 && ok; g += 10) { const a = T.sample(T.main, T.wrap(s + g), {}), b = T.sample(T.main, T.wrap(s + g + 10), {}); ok = Math.abs(a.k) < 0.0012 && !a.gr && Math.abs(a.wr - b.wr) < 0.2; } if (ok) return s; } })();
/** into the barrier on the right at so many km/h and degrees, throttle open, nothing else done. hook = something to change just before */
function into(kmh, deg, config, hook) {
  const { sim, S, ev } = start('kite', { config }), V = kmh / 3.6, a = deg / DEG, P = T.sample(T.main, flat, {}); S.hp = 1; S.safe = 0; S.pi = 0; S.d = S.from + flat; S.cars = []; S.nextT = 1e12; S.raceT = 9; S.rivals.forEach((r) => { r.d += 3000; }); ev.length = 0;
  Object.assign(S.B, { V, phi: a, beta: 0, r: 0, lean: 0, leanR: 0, steer: 0, wob: 0 }); S.x = P.wr + FACE - (S.car.l / 2 + 0.12) * Math.sin(a) - (S.car.w / 2) * Math.cos(a) - V * Math.sin(a) * 0.03; hook?.(S);
  const r = { down: false, low: V, hp: 1, back: null, hits: 0, along: 9, ev }; let hit = null;
  for (let t = 0; t < 12; t += STEP) {
    if (hit === null) { S.B.phi = a; S.B.lean = S.B.leanR = 0; } sim.input.up = true; S.cars = []; S.rivals.forEach((q) => { q.d = S.d + 3000; }); const k = ev.length; sim.step(STEP); for (const e of ev.slice(k)) { if (e.type === 'wall') { hit ??= t; r.hits++; } if (e.type === 'down') r.down = true; }
    if (hit === null) continue; const v = S.B.V * Math.cos(S.B.phi); if (t - hit < 0.5 || S.down) r.low = Math.min(r.low, v); if (t - hit < 3) r.hp = Math.min(r.hp, S.hp); if (Math.abs(t - hit - 0.3) < STEP) r.along = Math.abs(S.B.phi + S.B.beta); if (r.back === null && t - hit > 0.05 && !S.down && v >= 0.8 * V) r.back = t - hit; if (r.back !== null && t - hit > 3) break;
  }
  r.lost = 1 - r.low / V; return r;
}

for (const [name, config] of [['in a street fight', {}], ['in free drive', { mode: 'roam' }], ['in a race', { mode: 'race' }]]) check(`${name} a barrier met at up to thirty degrees is a scrape, at any speed: he stays on, keeps five sixths of his speed, and is turned along it`, () => {
  for (const kmh of [100, 160, 220, 280]) for (const deg of [5, 10, 20, 30]) { const r = into(kmh, deg, config), w = `${kmh} km/h, ${deg} degrees`; say(w, 'lost', r.lost.toFixed(2), 'hp', r.hp.toFixed(3), 'hits', r.hits); assert.ok(!r.down, `${w}: off`); assert.ok(r.hits > 0, `${w}: never touched`); assert.ok(r.lost < 0.18, `${w}: ${r.lost}`); assert.ok(r.hp > 0.985, `${w}: ${r.hp}`); assert.ok(r.back < 0.3, `${w}: ${r.back} s`); assert.ok(r.hits <= 2, `${w}: ${r.hits} hits`); assert.ok(r.along < 0.16, `${w}: ${r.along} still at an angle`); }
});
check('every bike of the garage is let off the same way', () => { for (const car of BIKES) for (const deg of [10, 28]) { const r = into(200, deg, { car }); assert.ok(!r.down && r.lost < 0.18 && r.hp > 0.985, `${car} ${deg}: ${r.lost}`); } });
check('only a square, fast hit throws him, and it costs far less than it did: a tenth, not a fifth', () => {
  for (const kmh of [100, 160, 220]) { const r = into(kmh, 90, {}); say(kmh, r.hp); assert.ok(r.down, `${kmh}: stayed on`); assert.ok(r.hp > 0.88 && r.hp < 0.96, `${kmh}: ${r.hp}`); } assert.ok(!into(45, 90, {}).down); for (const kmh of [100, 220]) assert.ok(!into(kmh, 45, {}).down, `${kmh} at 45`);
});
check('a hard blow into the barrier may still put him down, but only if there is not much left of him, and not long afterwards', () => {
  const by = (left, ago, side = 1) => { let who; const r = into(160, 15, {}, (S) => { who = S.rivals[0]; S.brawl.hp = S.brawl.hpMax * left; S.brawl.sent = { by: who, side, at: S.time - ago }; }); r.told = r.ev.filter((e) => e.type === 'floored' && e.who === 'YOU'); return r; };
  const r = by(0.3, 0); assert.ok(r.down); assert.equal(r.told.length, 1); assert.equal(r.told[0].into, 'wall'); assert.ok(!by(0.9, 0).down, 'strong'); assert.ok(!by(0.3, 2).down, 'long ago'); assert.ok(!by(0.3, 0, -1).down, 'the other side');
});
check('the steel in the back road does not hold anybody: foot down and nothing else, on two wheels or four, riding into it or fallen before it', () => {
  for (const [car, mode, thrown] of [['bike', 'brawl', 0], ['bike', 'brawl', 1], ['bike', 'roam', 0], ['wedge', 'race', 0]]) for (const x of [-4, -2.7, -1.9]) for (const V of [6, 25]) {
    const { sim, S, ev } = start('kite', { config: { mode, car } }); S.rivals.length = 0; S.raceT = 9; S.nextT = 1e12; S.pi = 2; S.bs = thrown ? 100 : 104; S.x = x; Object.assign(S.B, { V, phi: 0, beta: 0, r: 0 }); if (thrown) sim.tumble(1); let slow = 0, most = 0, t = 0;
    for (; t < 20 && S.pi === 2 && S.bs < 126; t += STEP) { S.cars = []; sim.input.up = true; sim.step(STEP); slow = !S.down && Math.abs(S.B.V) < 5 ? slow + STEP : 0; most = Math.max(most, slow); }
    const w = `${car} ${mode} x ${x} at ${V}`; assert.ok(S.bs >= 126 || S.pi !== 2, `${w}: still there`); assert.ok(most < 1, `${w}: held ${most.toFixed(1)} s`); assert.ok(!ev.some((e) => e.type === 'recover'), `${w}: put back`);
  }
});
check('the traffic is as solid as it is drawn, and no wider', () => {
  for (const kind of Object.keys(ROAD_SPECS)) { const [w, l] = sizeOf(kind), P = buildRoad(kind, 'near').body.attributes.position.array, xs = [], zs = []; for (let i = 0; i < P.length; i += 3) { xs.push(Math.abs(P[i])); zs.push(P[i + 2]); } xs.sort((a, b) => a - b); const W = 2 * xs[Math.floor(xs.length * 0.98)], L = zs.reduce((a, z) => Math.max(a, z), -99) - zs.reduce((a, z) => Math.min(a, z), 99); say(kind, w, W, l, L); assert.ok(w - W < 0.1 && l - L < 0.1, `${kind}: solid ${w} x ${l}, drawn ${W.toFixed(2)} x ${L.toFixed(2)}`); }
});

/** somebody who is no good at it: foot down nearly always, sees the traffic every other time, forgets the bars for a second or two, and now and then steers the wrong way */
function poor(seed) {
  const r = mulberry(seed * 77 + 5), q = []; let tx = 0, think = 0, blind = 0, wrong = 0, ws = 1, next = 8, lazy = 0;
  return (i, S, prof) => {
    const B = S.B, V = Math.max(1, B.V), path = T.paths[S.pi], s = S.pi ? S.bs : S.d, P = T.sample(path, S.pi ? s : T.wrap(s), {}), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length];
    if ((think -= STEP) <= 0) { think = 0.35 + r() * 0.3; if (r() < 0.5) blind = 1 + r(); let bc = 1e9; const w = (S.pi ? Math.min(P.wl, P.wr) : P.bl) - 1.2; for (let k = -3; k <= 3; k++) { const x = (k / 3) * w; let c = Math.abs(x - S.x) * 0.12 + r() * 0.5; if (blind <= 0) for (const o of S.pi ? S.through : S.cars) { const g = o.pi ? o.bs - S.bs : o.d - S.d; if (g > -3 && g < 8 + Math.max(4, V - o.V) * 2 && Math.abs(o.x - x) < across(o) / 2 + 0.7) c += 20; } if (c < bc) { bc = c; tx = x; } } }
    blind -= STEP; if ((next -= STEP) <= 0) { next = 6 + r() * 12; wrong = 0.3 + r() * 0.5; ws = r() < 0.5 ? -1 : 1; } wrong -= STEP; if (r() < 0.004) lazy = 0.8 + r() * 1.2; lazy -= STEP;
    const k = T.curvature(path, s + V * 0.35), h = B.phi + (B.lat / Math.max(8, V) - k * V) * 0.3; q.push(k * V * 0.9 + (Math.max(-0.22, Math.min(0.22, (tx - S.x) * 0.035)) - h) * 2.4); const w = q.length > 0.2 / STEP ? q.shift() : 0, st = lazy > 0 ? 0 : wrong > 0 ? ws : Math.abs(w) > 0.12 ? Math.sign(w) : 0, brake = B.V > (S.pi ? 34 : Math.min(at(S.d + V * 0.1), at(S.d + V * 0.45))) * 1.12 + 3;
    i.up = !brake; i.down = brake; i.left = st < 0 && !S.foot; i.right = st > 0 && !S.foot;
  };
}
check('a poor rider is never held up for long in a street fight, and comes home', () => {
  const pick = ['kite', 'tokyo', 'pass'].map((m, i) => FIGHTS.filter((f) => f.map === m)[i]); let falls = 0;
  for (const [i, f] of pick.entries()) {
    T.useMap(f.map); let end = null, back = 0, slow = 0, most = 0; const sim = createSim({ mode: 'play', seed: 21 + i, config: { mode: 'brawl', map: f.map, car: BIKES[i], difficulty: ['chill', 'street', 'redline'][f.level], raced: 9, route: f.id, fight: { road: f.road, level: f.level, kit: {}, grudges: {} } }, onEvent: (e) => { if (e.type === 'over' || e.type === 'complete') end = e; if (e.type === 'recover') back++; } }), S = sim.S, go = poor(21 + i);
    for (let t = 0; t < 420 && !end; t += STEP) { go(sim.input, S, sim.profile(S.car)); sim.step(STEP); slow = S.raceT > 3 && S.count <= 0 && !S.down && !end && Math.abs(S.B.V) < 5 ? slow + STEP : 0; most = Math.max(most, slow); }
    say(f.id, end?.reason, 'falls', S.brawl.falls, 'held', most.toFixed(2), 'back', back, 'hp', S.hp.toFixed(2)); falls += S.brawl.falls; assert.equal(end?.reason, 'finish', `${f.id}: ${end?.reason}`); assert.ok(most < 2, `${f.id}: held ${most.toFixed(1)} s`); assert.equal(back, 0, `${f.id}: put back`);
  }
  say('falls', falls);
});
console.log(failed ? `obstruct: ${failed} FAILED, ${n} ok` : `obstruct: ${n} checks ok`); process.exit(failed ? 1 : 0);
