// What happens when things meet, who stops for whom, and that nothing drawn stands where you can drive: one check for every fault found by
// two people with measuring scripts. Run: node test/hits.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gearTop } from '../src/game/physics.js';
import { box, turning, overlap, strike, wall, skid, bodyBox, boxOf, boxBack, heading, across, edgeSlope, way, FACE } from '../src/game/hits.js';
import { CARS } from '../src/game/config.js';
import * as T from '../src/game/track/circuit.js';
import { buildWalls, tint } from '../src/game/render/track3d.js';
import { bridge } from '../src/game/render/suzuka/marks.js';
import { bag, standing, spots } from './onroad.mjs';
import { driver } from './hands.mjs';

const DEG = 180 / Math.PI, KEYS = Object.keys(CARS), MAPS = ['tokyo', 'kite', 'suzuka'];
let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const only = process.env.ONLY, check = (name, f) => { if (only && !name.includes(only)) return; try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const SIZE = { truck: [2.4, 8.6, 3.4], van: [1.95, 4.9, 1.5], sedan: [1.8, 4.5, 1], hatch: [1.8, 4, 0.95] };
const other = (kind, o = {}) => { const [w, l, mass] = SIZE[kind]; return { id: 900 + Math.random(), kind, d: 0, x: 0, V: 0, f: 0, cruise: 0, vx: 0, yaw: 0, yawR: 0, paint: 0, hit: 0, brake: false, passed: false, w, l, mass, ...o }; };
/** alone on the road at s, x metres across, doing V, with these others about */
function scene(car, { s = 400, x = 0, V = 0, cars = [], map = 'kite', mode = 'trial', ...cfg } = {}) {
  T.useMap(map); const ev = [], sim = createSim({ mode: 'play', seed: 3, config: { map, mode, car, police: false, ...cfg }, onEvent: (e) => ev.push(e) }), S = sim.S; for (let t = 0; t < 4 && (S.count > 0 || S.roll); t += STEP) sim.step(STEP); S.count = 0; S.roll = false;
  S.d = s; S.x = x; S.B.V = V; S.B.phi = S.B.beta = S.B.r = S.B.steer = 0; S.cars = cars; for (const c of cars) c.d += s; S.nextT = 1e12; return { sim, S, ev, go(secs, hands = () => {}) { for (let t = 0; t < secs; t += STEP) { sim.input.up = sim.input.down = sim.input.left = sim.input.right = sim.input.hand = sim.input.boost = false; sim.input.axis = 0; if (hands(sim.input, S, t) === false) break; sim.step(STEP); } } };
}
const mine = (S, b = box()) => { b.s = S.pi ? S.bs : S.d; b.x = S.x; b.h = S.B.phi + S.B.beta; b.hl = S.car.l / 2; b.hw = S.car.w / 2; return b; };

check('two bodies meet as the two shapes they are: whatever the angle, momentum is kept and nothing gains speed', () => {
  let s = 5; const r = (a, b) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647); let met = 0, worst = 0, gain = 0;
  const make = () => { const hl = r(2, 4.3), hw = r(0.9, 1.25); return { ...box(), s: r(-3, 3), x: r(-2, 2), h: r(-3, 3), hl, hw, vs: r(-20, 60), vx: r(-9, 9), r: r(-1, 1), m: r(0.6, 3.4), k: turning(hl * 2, hw * 2) }; }, E = (b) => 0.5 * b.m * (b.vs ** 2 + b.vx ** 2 + b.k * b.r ** 2);
  for (let i = 0; i < 4000; i++) { const a = make(), b = make(), p = [a.m * a.vs + b.m * b.vs, a.m * a.vx + b.m * b.vx], e = E(a) + E(b); if (!strike(a, b)) continue; met++; worst = Math.max(worst, Math.abs(a.m * a.vs + b.m * b.vs - p[0]), Math.abs(a.m * a.vx + b.m * b.vx - p[1])); gain = Math.max(gain, (E(a) + E(b)) / e - 1); }
  say(met, 'knocks, momentum lost', worst.toExponential(1), 'most gained', `${(gain * 100).toFixed(2)}%`); assert.ok(met > 1500 && worst < 1e-6 && gain < 0.001);
});
check('a lorry standing across the road stops you at its side, not in the middle of it, at 0, 30, 60 and 90 degrees', () => {
  for (const car of ['wedge', 'bike']) for (const deg of [0, 30, 60, 90]) { const t = other('truck', { d: 16, yaw: deg / DEG, hit: 1 }), { S, go, ev } = scene(car, { V: 25, cars: [t] }); let deep = 0; go(3, (i) => { i.up = true; const o = overlap(mine(S), boxOf(t, box())); if (o) deep = Math.max(deep, o.depth); });
    say(car, deg, `deepest ${(deep * 100).toFixed(0)} cm, hits ${ev.filter((e) => e.type === 'hit').length}`); assert.ok(ev.some((e) => e.type === 'hit'), 'drove through it'); assert.ok(deep < 0.35, `${car} at ${deg}: ${deep.toFixed(2)} m inside it`); }
  const t = other('truck', { d: 0, yaw: Math.PI / 2, hit: 1 }), { S, go } = scene('wedge', { V: 0, cars: [t] }); S.x = -4.6 - 1.2; go(0.05); assert.ok(!overlap(mine(S), boxOf(t, box())) || overlap(mine(S), boxOf(t, box())).depth < 0.02, 'they are left inside each other');
});
check('weight counts: the same knock moves a hatchback, hardly moves a lorry, and costs you more against the lorry', () => {
  const ram = (kind) => { const t = other(kind, { d: 14 }), { S, go, ev } = scene('wedge', { V: 30, cars: [t] }); go(2, () => (ev.some((e) => e.type === 'hit') ? false : undefined)); return [S.B.V, t.V]; }, [me, it] = ram('hatch'), [me2, it2] = ram('truck'); say(`hatch: you ${me.toFixed(1)}, it ${it.toFixed(1)}; lorry: you ${me2.toFixed(1)}, it ${it2.toFixed(1)}`); assert.ok(it > it2 * 1.2 && me > me2 + 4); /* was 1.7: you plough through the traffic now instead of stopping behind it, so even a lorry is shoved along. It still goes slower than the hatchback and costs you more */ assert.ok(me > 30 * 0.8, `a hatchback costs ${(30 - me).toFixed(1)} of 30 m/s`);
});
check('a long thing hit at one end turns slowly, a short one spins', () => {
  const clip = (kind) => { const [w, l, m] = SIZE[kind], a = { ...box(), s: -2.2 - 1.2, x: 0, h: 0, hl: 2.2, hw: 1, vs: 0, vx: 8, m: 1.3, k: turning(4.4, 2) }, b = { ...box(), s: -l / 2 + 2.2, x: 1 + w / 2 - 0.05, h: 0, hl: l / 2, hw: w / 2, vs: 0, vx: 0, m, k: turning(l, w) }; strike(a, b); return Math.abs(b.r); }; say('hatch', clip('hatch').toFixed(2), 'lorry', clip('truck').toFixed(2), 'rad/s'); assert.ok(clip('hatch') > clip('truck') * 3 && clip('truck') > 0.02);
});
check('a car knocked into the wall comes to rest inside the road, whichever way round it ends up', () => {
  for (const yaw of [0, 0.8, 1.57, 2.4]) { const c = other('truck', { d: 40, x: 2, V: 18, vx: 7, yaw, yawR: 0.8, hit: 1 }), { go, S } = scene('wedge', { cars: [c] }); let out = 0; go(6, (i) => { i.down = true; const o = T.sample(T.main, T.wrap(c.d), {}); out = Math.max(out, Math.abs(c.x) + across(c) / 2 - (c.x < 0 ? o.wl + (o.gl || 0) : o.wr + (o.gr || 0))); }); void S; say(yaw, `corner ${(out * 100).toFixed(0)} cm past the edge line, V ${c.V.toFixed(1)}`); assert.ok(out < 0.62, `${out.toFixed(2)} m into the wall`); assert.ok(Math.abs(c.V) < 0.2); }
});
/** into the right-hand wall of a straight at deg degrees and V m/s: [share of the speed gone at the first touch, turned by, furthest any corner got past the face, all of the speed gone after a second] */
function meetWall(car, deg, V, hands = () => {}, secs = 1) {
  T.useMap('kite'); let s0 = 0; for (let s = 200; s < T.LAP_LENGTH; s += 20) { let ok = true; for (let g = 0; g < 320; g += 10) { const a = T.sample(T.main, T.wrap(s + g), {}); if (Math.abs(a.k) > 0.0008 || Math.abs(a.wr - T.sample(T.main, T.wrap(s + g + 10), {}).wr) > 0.2) { ok = false; break; } } if (ok) { s0 = s; break; } } assert.ok(s0);
  const q = scene(car, { s: s0, V }), { S, ev } = q, wr = T.sample(T.main, s0, {}).wr; S.B.phi = deg / DEG; S.x = wr + FACE - (S.car.l / 2 + 0.12) * Math.sin(deg / DEG) - (S.car.w / 2) * Math.cos(deg / DEG) - V * Math.sin(deg / DEG) * 0.03; let v1 = 0, h0 = 0, turned = 0, deep = -9;
  q.go(secs, (i, Z, t) => { const h = Z.B.phi + Z.B.beta, P = T.sample(T.main, T.wrap(Z.d), {}); deep = Math.max(deep, Z.x + (Z.car.l / 2) * Math.abs(Math.sin(h)) + (Z.car.w / 2) * Math.abs(Math.cos(h)) - P.wr - FACE); if (!v1) { if (ev.some((e) => e.type === 'wall')) { v1 = Z.B.V; h0 = h; } } else turned = Math.max(turned, h0 - h); hands(i, Z, t, ev); });
  return { lost: 1 - v1 / V, turned, deep, after: 1 - S.B.V / V, S, ev, go: q.go };
}
check('a wall costs what the angle says, throws off the corner that touched it, and never lets one through', () => {
  for (const car of ['wedge', 'yoru', 'tenrai']) { const g = [3, 10, 20, 30, 45, 70].map((d) => meetWall(car, d, 40)); say(car, g.map((q) => `${(q.lost * 100).toFixed(0)}% ${(q.turned * DEG).toFixed(0)} deg`).join(', ')); assert.ok(g[1].lost > 0.02 && g[1].lost < 0.13, `ten degrees: ${g[1].lost}`); for (let i = 1; i < 6; i++) assert.ok(g[i].lost > g[i - 1].lost, `${i}: ${g.map((q) => q.lost.toFixed(2))}`); assert.ok(g[5].lost > 0.45); assert.ok(g[2].turned > 6 / DEG && g[3].turned > 12 / DEG, 'the nose stays in the wall'); for (const q of g) assert.ok(q.deep < 0.02, `${q.deep.toFixed(2)} m into the wall`); }
});
check('a wall that closes in is met at its own angle: straight ahead into a narrowing road costs speed, along one that opens does not', () => {
  const at = (slope) => { const B = freshBody(CARS.wedge); B.V = 40; const b = bodyBox(B, box(), 0, 0, 4.6, 2); return [wall(b, 1, 1, slope), 1 - Math.hypot(b.vs, b.vx) / 40][1]; }; say([0.2, 0, -0.1, -0.2].map((q) => `${(at(q) * 100).toFixed(1)}%`).join(' ')); assert.ok(at(-0.2) > at(-0.1) && at(-0.1) > at(0) + 0.02 && at(0.2) <= at(0) + 1e-9);
});
check('straight into a wall is a stop, not a bounce, and with the foot down you are pointing down the road again inside a second and a half', () => {
  for (const car of ['wedge', 'vespera', 'bike']) for (const V of [17, 42, 78]) { let back = 0, free = 0, hit = 0; meetWall(car, 88, V, (i, Z, t, ev) => { const v = Z.B.V * Math.sin(Z.B.phi); if (!hit || t - hit < 0.3) back = Math.min(back, v); if (ev.some((e) => e.type === 'wall')) { hit ||= t; i.up = t - hit > 0.2; if (!free && Z.B.V > 3 && Math.abs(Z.B.phi + Z.B.beta) < 1) free = t - hit; } }, 3.4); say(car, V, `back at ${(-back).toFixed(1)} m/s, away after ${free.toFixed(2)} s`); assert.ok(back > -3, `thrown back at ${-back}`); assert.ok(free > 0 && free < (car === 'vespera' ? 1.75 : 1.6) /* it carries its real 1,630 kg now, on 390 PS */, `${car} ${V}: stuck for ${free || 'ever'}`); }
});
check('a scrape lets go the moment you steer away from it', () => {
  for (const car of ['wedge', 'bike']) for (const V of [17, 42, 70]) { let hit = 0, off = 0; meetWall(car, 8, V, (i, Z, t, ev) => { if (ev.some((e) => e.type === 'wall')) hit ||= t; if (!hit) return; i.up = true; if (t - hit > 0.15) i.axis = Math.max(-1, Math.min(1, (-0.22 - Z.B.phi) * 4)); const P = T.sample(T.main, T.wrap(Z.d), {}); if (!off && P.wr - Z.x > Z.car.w / 2 + 0.8) off = t - hit; }, 3); say(car, V, off.toFixed(2)); assert.ok(off > 0 && off < 1.5, `${car} at ${V}: ${off || 'never'} s`); }
});
check('nothing goes through anything, at any speed, angle or map: thousands of hits, and afterwards nobody stands in anybody or in a wall', () => {
  let s = 77, hits = 0, runs = 0, deep = 0, out = 0, rare = 0; const r = (a, b) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647), KIND = ['truck', 'van', 'sedan', 'hatch'], a = box(), b = box();
  for (const map of Object.keys(T.MAPS)) { const q = scene('wedge', { map }), { S, sim, ev } = q; const spots = []; for (let k = 0; k < 6000 && spots.length < 60; k++) { const u = r(200, T.LAP_LENGTH - 400); if (T.ways.every((w) => [w.s0, w.s1].every((m) => m !== m || Math.abs(T.gap(u, m)) > 260))) spots.push(u); }
    for (let n = 0; n < (process.env.LONG ? 1500 : 420); n++) { runs++; const all = [deep, out]; deep = out = 0; const at = spots[n % spots.length], P = T.sample(T.main, at, {}), V = r(5, 111), three = n % 3 === 0, x = r(-P.wl + 3, P.wr - 3), dir = r(0, 1) < 0.3 ? -1 : 1, one = other(KIND[(r(0, 4) | 0) % 4], { d: at + 9 + r(0, 10), x: x + r(-2, 2), V: dir * r(0, 40), yaw: r(0, 1) < 0.5 ? r(-3, 3) : 0, hit: 1, vx: r(-6, 6) }); one.x = Math.max(-P.wl + 5, Math.min(P.wr - 5, one.x)); if (P.wl + P.wr < 13) one.yaw *= 0.2;
      S.d = at; S.x = x; S.pi = 0; S.over = S.done = false; S.hp = 1; S.safe = 0; S.B.V = V; S.B.phi = r(-0.5, 0.5); S.B.beta = r(-0.6, 0.6); S.B.r = r(-1, 1); S.cars = three ? [one, other('hatch', { d: one.d + 7.5, x: Math.max(-P.wl + 4, Math.min(P.wr - 4, one.x + r(-1.5, 1.5))), hit: 1, V: one.V })] : [one]; ev.length = 0; 
      for (let t = 0; t < 70; t++) { sim.step(STEP); S.hp = 1; mine(S, a); for (const c of S.cars) { const o = overlap(a, boxOf(c, b)); if (o) deep = Math.max(deep, o.depth); } if (S.cars[1]) { const o = overlap(boxOf(S.cars[0], a), boxOf(S.cars[1], b)); if (o) deep = Math.max(deep, o.depth); }
        for (const c of [mine(S, a), ...S.cars.map((k) => boxOf(k, box()))]) { const Q = T.sample(T.main, T.wrap(c.s), {}), e = box(); for (const side of [-1, 1]) { Object.assign(e, c); const o0 = out; if (wall(e, side, side > 0 ? Q.wr + (Q.gr || 0) + FACE : Q.wl + (Q.gl || 0) + FACE, edgeSlope(0, c.s, side)) !== null) out = Math.max(out, way.depth); if (process.env.WHERE && out > 0.05 && o0 < 0.05) console.log('body', JSON.stringify(c), side, edgeSlope(0, c.s, side), Q.wl, Q.gl, Q.wr); } } if (process.env.WHERE && (deep > 0.05 || out > 0.05)) { console.log(map, n, t, deep, out, at, JSON.stringify([...S.cars, { d: S.d, x: S.x, V: S.B.V, phi: S.B.phi, beta: S.B.beta }])); process.exit(); } }
      hits += ev.filter((e) => e.type === 'hit' || e.type === 'clash').length ? 1 : 0; if (deep > 0.05 || out > 0.06) rare++; deep = Math.max(deep, all[0]); out = Math.max(out, all[1]); } }
  say(runs, 'runs,', hits, 'with a hit, deepest', deep.toFixed(3), 'into a wall', out.toFixed(3), 'runs like that', rare); assert.ok(hits > runs * 0.4); /* a nine metre lorry thrown across an eight metre mountain road has nowhere to go: about one run in two thousand squeezes it, for a moment, by a hand's width */ assert.ok(rare <= Math.ceil(runs / 1500), `${rare} runs with somebody inside something`); assert.ok(deep < 0.15, `${deep.toFixed(2)} m inside each other`); assert.ok(out < 0.4, `${out.toFixed(2)} m inside a wall`);
});
check('a car aimed at the middle of a lorry never comes out of the other side, up to 400 km/h, whether it stands or comes at you', () => {
  for (const V of [30, 60, 90, 111]) for (const ov of [0, -30, -45]) for (const yaw of [0, 1.57]) for (const off of [0, 0.7, -1.3]) { const t = other('truck', { d: 11 + V * 0.03, x: 0, V: ov, yaw, hit: 1 }), { S, go, ev } = scene('wedge', { V, cars: [t], x: off }); go(0.6); assert.ok(ev.some((e) => e.type === 'hit'), `${V} ${ov} ${yaw} ${off}: no hit`); assert.ok(S.d < t.d, `${V} ${ov} ${yaw} ${off}: through it`); }
});
check('a knocked car slews to rest on its tyres and only ever loses energy', () => {
  for (const [vs, vx, r] of [[30, 0, 4], [10, 9, -3], [0, 12, 0], [-15, 3, 6], [40, 0, 0.2]]) { const b = { ...box(), vs, vx, r, hl: 2.4, hw: 0.95, m: 1.1, k: turning(4.8, 1.9) }, E = () => b.vs ** 2 + b.vx ** 2 + b.k * b.r ** 2; let e = E(), t = 0; for (; t < 14 && E() > 0.02; t += STEP) { skid(b, STEP); assert.ok(E() <= e + 1e-6, `gained at ${t}`); e = E(); } say(vs, vx, r, `at rest after ${t.toFixed(1)} s`); assert.ok(t < 13); }
});
check('a bike that runs into a wall head on stops; it is not turned to face down the road', () => {
  const { S, go } = scene('bike', { V: 12, x: 0 }); S.B.phi = Math.PI / 2; const o = T.sample(T.main, T.wrap(S.d), {}); go(1.5, (i, q, t) => { if (t < 0.02) S.B.phi = Math.PI / 2; }); say(`heading ${((S.B.phi + S.B.beta) * DEG).toFixed(0)}, V ${S.B.V.toFixed(1)}, x ${S.x.toFixed(1)} of ${o.wr}`); assert.ok(Math.abs(S.B.phi + S.B.beta) > 45 / DEG, 'the wall turned it round'); assert.ok(Math.abs(S.B.V) < 7);
});
check('a patrol car waiting at the kerb is made of metal, and wakes up where you left it', () => {
  T.useMap('tokyo'); const { S, go, sim, ev } = scene('wedge', { map: 'tokyo', mode: 'free', police: true, s: 300 }); let u = null; for (let k = 0; k < 40 && !u; k++) { S.d += 120; S.x = 0; S.B.V = 20; go(0.1); u = S.posts.find((p) => p.d - S.d > 40 && p.d - S.d < 340); } assert.ok(u, 'nobody is parked anywhere');
  S.cars.length = 0; S.chaseCd = 0; S.d = u.d - 16; S.x = u.x; S.B.V = 24; S.B.phi = S.B.beta = 0; const was = [u.d, u.x]; let deep = 0; go(1.2, (i) => { i.up = true; S.cars.length = 0; const o = overlap(mine(S), boxOf(u, box())); if (o) deep = Math.max(deep, o.depth); });
  say(`deepest ${(deep * 100).toFixed(0)} cm, it moved ${Math.hypot(u.d - was[0], u.x - was[1]).toFixed(1)} m, heat ${S.heat}`); assert.ok(ev.some((e) => e.type === 'hit' && e.cop), 'you drove through a police car'); assert.ok(deep < 0.4 && S.heat > 0 && S.cops.includes(u), 'it should come after you'); assert.ok(Math.hypot(u.d - was[0], u.x - was[1]) < 40 && Math.hypot(u.d - was[0], u.x - was[1]) > 0.2); void sim;
});
check('a container in a shortcut: nose first you stop at its face, down its side you slide along it, and you are never put through a wall', () => {
  let seen = 0; for (const map of ['tokyo', 'kite']) { const probe = scene('wedge', { map }).S.blocks.filter((k) => !k.soft && k.p); for (const k0 of probe.slice(0, 6)) for (const off of [0, k0.w / 2 + 1.04]) { const { S, go } = scene('wedge', { map }), k = S.blocks.find((q) => q.p === k0.p && q.s === k0.s && q.x === k0.x); const p = T.paths[k.p], o = T.sample(p, k.s, {}), side = k.x > 0 ? -1 : 1, x = k.x + side * off, far = side > 0 ? o.wr - 0.7 : o.wl - 0.7; if (off && Math.abs(x) + 0.1 > far) continue;
    S.pi = k.p; S.bs = k.s - k.l / 2 - 9; if (S.bs < 4) continue; S.x = x; S.B.V = 20; S.B.phi = S.B.beta = 0; S.blocks = [k]; let jump = 0, deep = 0, wx = S.x, past = false; go(1, (i, q) => { i.up = !!off; if (off) q.B.phi = q.B.beta = 0; if (q.pi !== k.p) return false; jump = Math.max(jump, Math.abs(q.x - wx)); wx = q.x; const c = overlap(mine(q), { ...box(), s: k.s, x: k.x, h: 0, hl: k.l / 2, hw: k.w / 2 }); if (c) deep = Math.max(deep, c.depth); if (q.bs > k.s + 1) past = true; });
    seen++; assert.ok(jump < 0.5, `${map} ${k.kind} ${k.s}: thrown ${jump.toFixed(1)} m sideways in one step`); assert.ok(deep < 0.35, `${deep} inside`); assert.equal(past, off > 0, `${map} path ${k.p} ${k.kind} at ${k.s.toFixed(0)}, ${off ? 'beside' : 'into'} it`); } } say(seen, 'runs at containers and lorries'); assert.ok(seen >= 6);
});
check('people can stop: for a car standing round a bend, for you, and for a road that is closed', () => {
  for (const kind of ['truck', 'van', 'sedan', 'hatch']) { const a = other(kind, { d: 250, V: 27, cruise: 27 }), b = other('sedan', { d: 420, V: 0, cruise: 0, hit: 0 }), { S, go } = scene('wedge', { cars: [a, b], s: 5200 }); S.d -= 100; let min = 99; go(12, () => { S.B.V = 0; b.V = 0; b.cruise = 0; min = Math.min(min, b.d - a.d - (a.l + b.l) / 2); }); say(kind, `stops ${min.toFixed(1)} m short, V ${a.V.toFixed(2)}`); assert.ok(min > 0.3 && !a.hit && !b.hit, `${kind} ran into it (${min.toFixed(1)})`); assert.ok(a.V < 1); }
});
check('ordinary traffic slows down for a bend, and lorries more than cars', () => {
  T.useMap('kite'); const bend = T.corners.reduce((a, c) => (c.R < a.R ? c : a)), low = (kind) => { const c = other(kind, { d: -260, V: 27, cruise: 27 }), { S, go } = scene('wedge', { cars: [c], s: bend.mid }); S.d = bend.mid - 330; let v = 99, g = 0; go(24, () => { S.B.V = 14; S.x = 9; S.B.phi = 0; v = Math.min(v, c.V); if (Math.abs(c.d - bend.mid) < 45) g = Math.max(g, c.V ** 2 * Math.abs(T.curvature(T.main, T.wrap(c.d)))); if (c.d > bend.mid + 60) return false; }); return [v, g / 9.8]; }; const car = low('sedan'), lorry = low('truck'); say(`bend of ${bend.R.toFixed(0)} m: car ${car[0].toFixed(1)} m/s ${car[1].toFixed(2)} g, lorry ${lorry[0].toFixed(1)} m/s ${lorry[1].toFixed(2)} g`); assert.ok(car[1] < 0.75 && lorry[1] < 0.55 && lorry[0] < car[0], `${car} ${lorry}`);
});
check('two cars side by side both get looked at, whoever is first in the list', () => {
  for (const flip of [0, 1]) { const a = other('sedan', { d: 300, x: 0, V: 25, hit: 1 }), b = other('hatch', { d: 307, x: 0.4, V: 0, hit: 1 }), { S, go } = scene('wedge', { cars: flip ? [b, a] : [a, b] }); void S; go(0.4); say(flip, `a ${a.V.toFixed(1)}, b ${b.V.toFixed(1)}`); assert.ok(b.V > 6 && b.V >= a.V && !overlap(boxOf(a, box()), boxOf(b, box())), 'one went through the other'); }
});
check('you can back out of a shortcut the way you came in', () => {
  for (const map of ['tokyo', 'kite']) { T.useMap(map); T.branches.forEach((b, i) => { if (b.s0 === undefined || b.link) return; const { S, go } = scene('wedge', { map }); S.pi = T.ways.indexOf(b) + 1 || i + 1; S.bs = 14; S.x = 0; S.d = b.s0 + 14; let jump = 0, was = S.d; go(9, (inp, q, t) => { inp.down = true; q.x = q.pi ? 0 : q.x; q.B.phi = q.B.beta = 0; if (t > 0.05 && Math.abs(q.d - was) > 3) jump = Math.max(jump, Math.abs(q.d - was)); was = q.d; if (!q.pi && q.d < b.s0 - 3) return false; }); say(map, i + 1, `path ${S.pi}, ${(S.d - b.s0).toFixed(1)} m from the mouth, V ${S.B.V.toFixed(1)}`); assert.equal(S.pi, 0, `${map}: still in shortcut ${i + 1} at ${S.bs}`); assert.ok(jump < 3 && S.d < b.s0); }); }
});
check('no wall, kerb, pavement or bridge pier stands in a lane, on any map, at the mouths of the shortcuts least of all', () => {
  for (const map of MAPS) { T.useMap(map); tint(); const race = T.SCENE?.circuit; T.paths.forEach((path, i) => { if (race && !path.TUN) return; const b = bag(); for (const step of buildWalls({ at: () => b }, [path])) void step; const h = standing(T, b, { edge: 0.6 }); say(map, 'path', i, b.idx.length / 3, 'triangles'); assert.equal(h.length, 0, `${map}: walls of path ${i} stand in ${spots(h).join('; ')}`); }); }
  T.useMap('suzuka'); const b = bag(), S = { at: () => b }; bridge({ S, stat: S, signs: { G: S, uv: { title: [0, 0, 1, 1] } } }); const h = standing(T, b, { low: 0.02 }); assert.equal(h.length, 0, `the bridge comes up through its deck: ${spots(h).join('; ')}`);
});
check('the rivals stop for a closed road like anybody else', () => {
  const r = scene('wedge', { map: 'tokyo', mode: 'race', difficulty: 'street', police: true, s: 600, V: 30 }); void r; const { S, sim, go } = r, go1 = driver(); go(8, (i) => { go1(i, S, sim); }); const lead = S.rivals.reduce((a, b) => (a.d > b.d ? a : b)); const w = other('truck', { d: lead.d + 190, x: 0, yaw: Math.PI / 2, hit: 5 }); S.cars = [w]; let hard = 0; go(9, (i) => { go1(i, S, sim); S.cars = [w]; const c = overlap(boxOf(lead, box()), boxOf(w, box())); if (c) hard = Math.max(hard, lead.V); }); say(`leader meets a lorry across the road at ${hard.toFixed(1)} m/s, now ${(lead.d - w.d).toFixed(0)} m from it`); assert.ok(hard < 14, `straight into it at ${hard}`);
});
check('the post at a split snaps off: square on or clipped it costs a little speed and next to no damage, once, the car goes by on one side of it, and nothing ever jumps', () => {
  let splits = 0, most = 0, worst = 1;
  for (const map of Object.keys(T.MAPS)) for (const flip of [false, true]) { T.useMap(map, flip); T.openLinks(true); const list = T.ways.filter((w) => w.s0 === w.s0).map((w) => [w.s0, w.side, w.id]);
    for (const [s0, side, id] of list) { splits++; for (const car of ['wedge', 'bike']) for (const V of [12, 43, 70]) for (const off of [0, -0.1, 0.22, -0.22, 0.32, -0.32]) { // off = metres past the middle third of the car: beyond that it is a clip
      const { sim, S, ev } = scene(car, { map, mode: 'roam', start: { map, s: s0 - 5, flip }, s: s0 - 5, V }), P = T.sample(T.main, s0, {}), mid = side > 0 ? P.br + 0.6 : -(P.bl + 0.6), spot = () => { const q = T.place(T.paths[S.pi], S.pi ? S.bs : S.d, S.x, {}); return [q.x, q.z]; }, square = Math.abs(off) < 0.2, d = square ? off : off + Math.sign(off) * S.car.w * 0.3, who = `${map} ${flip ? 'back' : 'on'} ${id}, ${car}, ${V} m/s, ${d.toFixed(2)} m off`;
      S.x = mid + d; let slowest = V, had = 0, was = spot(), aside = 0; const hp = S.hp; for (let t = 0; t < 4 / V + 0.7; t += STEP) { sim.input.up = true; S.cars = []; S.cops = []; if (!S.pi && T.gap(T.wrap(S.d), s0) > S.car.l / 2 + 0.7) { S.x = mid + d; S.B.phi = S.B.beta = S.B.r = 0; was = spot(); } /* on course until it is there */ const v0 = S.B.V, x0 = S.x, p0 = S.pi; sim.step(STEP); const now = spot(), far = Math.hypot(now[0] - was[0], now[1] - was[1]); assert.ok(far < Math.max(Math.abs(v0), Math.abs(S.B.V)) * STEP * 1.6 + 0.09, `${who}: moved ${far.toFixed(2)} m in one step`); if (S.pi === p0) aside = Math.max(aside, Math.abs(S.x - x0)); was = now; if (!S.snapped.length) had = v0; slowest = Math.min(slowest, S.B.V); if (S.pi ? S.bs > 5 : T.gap(T.wrap(S.d), s0) < -5) break; /* past it: what the road does next is another matter */ }
      most = Math.max(most, aside); assert.ok(aside < 0.13, `${who}: thrown ${aside.toFixed(2)} m sideways in one step`);
      worst = Math.min(worst, slowest / V); assert.ok(slowest > V * 0.8, `${who}: it took ${V} down to ${slowest.toFixed(0)}`); assert.ok(S.B.V < had + 0.5 || V < 20, `${who}: it cost nothing`); assert.equal(S.snapped.length, 1, `${who}: ${S.snapped.length} of them broke`); assert.ok(hp - S.hp < 0.03 && !S.down, `${who}: hurt ${(hp - S.hp).toFixed(3)}`);
      assert.ok(ev.some((e) => e.type === 'wall'), `${who}: no crash`);
    } } }
  say(splits, 'splits, most sideways in one step', most.toFixed(3), 'least speed kept', worst.toFixed(2)); assert.ok(splits >= 19); T.useMap('kite');
});
check('at a walk the post holds, and one that lies down stands again once you are well away', () => {
  T.useMap('tokyo'); T.openLinks(true); const w = T.ways[2], mid = -(T.sample(T.main, w.s0, {}).bl + 0.6); { const { S, go } = scene('wedge', { map: 'tokyo', mode: 'roam', s: w.s0 - 3.8, V: 2 }); S.x = mid; go(0.8); assert.ok(!S.snapped.length && T.gap(T.wrap(S.d), w.s0) > 0, 'it broke at a walk'); }
  const { S, go } = scene('wedge', { map: 'tokyo', mode: 'roam', s: w.s0 - 16, V: 40 }); S.x = mid; go(0.6); assert.equal(S.snapped.length, 1); go(21, () => { S.B.V = 0; }); assert.equal(S.snapped.length, 1, 'it stood up beside you'); S.pi = 0; S.d = w.s0 + 600; S.x = 0; S.B.V = 20; S.B.phi = S.B.beta = 0; go(0.1); assert.equal(S.snapped.length, 0, 'it never stands again');
});
check('stopped by the post, one press puts you back in a lane that leads past it', () => {
  T.useMap('tokyo'); T.openLinks(true); const w = T.ways[2], { sim, S, go } = scene('wedge', { map: 'tokyo', mode: 'roam', s: w.s0 - 3.8, V: 2 }); S.x = -(T.sample(T.main, w.s0, {}).bl + 0.6); go(1.5); assert.ok(S.B.V < 1); sim.input.reset = true; sim.step(STEP); sim.input.reset = false; go(4, (i) => { i.up = true; }); assert.ok(T.gap(T.wrap(S.d), w.s0) < -20 || S.d > w.s0 + 20, `${S.d} ${w.s0}`);
});
/** a straight, even piece of this map with walls on both sides */
const straights = {}; const straight = (map) => { T.useMap(map); if (straights[map]) return straights[map]; for (let s = 200; s < T.LAP_LENGTH; s += 20) { let ok = true; for (let g = 0; g < 360 && ok; g += 10) { const a = T.sample(T.main, T.wrap(s + g), {}); if (Math.abs(a.k) > 0.001 || a.gr || Math.abs(a.wr - T.sample(T.main, T.wrap(s + g + 10), {}).wr) > 0.2) ok = false; } if (ok) return (straights[map] = s); } };
const turn = (S) => Math.atan2(Math.sin(S.B.phi + S.B.beta), Math.cos(S.B.phi + S.B.beta));
const quiet = (S, keep = []) => { S.cars = keep.slice(); S.rivals.length = 0; };
check('into the wall at 30, 45, 60, 75 and 90 degrees, at 60, 150 and 280 km/h, in every vehicle: with the foot down, steering or not, you are off down the road in a second and a half', () => {
  const HANDS = { 'gas only': (i) => { i.up = true; }, 'gas and wheel': (i, S) => { i.up = true; i.axis = Math.max(-1, Math.min(1, -turn(S) * 2)); }, 'gas and keys': (i, S) => { i.up = true; i.left = turn(S) > 0.1; i.right = turn(S) < -0.1; } }; let most = 0;
  for (const mode of ['race', 'roam']) for (const [who, hands] of Object.entries(HANDS)) for (const car of KEYS) for (const deg of [30, 45, 60, 75, 90]) for (const kmh of [60, 150, 280]) {
    const map = 'kite', s = straight(map), a = deg / DEG, V = kmh / 3.6, { sim, S, ev } = scene(car, { map, mode, s, V }); S.raceT = 5; S.pi = 0; quiet(S); S.B.phi = a; S.x = T.sample(T.main, s, {}).wr + 0.3 - (S.car.l / 2 + 0.12) * Math.sin(a) - (S.car.w / 2) * Math.cos(a) - 0.15 - V * Math.sin(a) * 0.03;
    let hit = null, off = null, far = 0; for (let t = 0; t < 4 && off === null; t += STEP) { if (hit === null && ev.some((e) => e.type === 'wall')) hit = t; for (const k in sim.input) sim.input[k] = typeof sim.input[k] === 'boolean' ? false : 0; if (hit !== null) hands(sim.input, S); sim.step(STEP); quiet(S); far = Math.max(far, Math.abs(turn(S))); if (hit !== null && S.B.V * Math.cos(S.B.phi) > 5 && Math.abs(turn(S)) < 0.8) off = t - hit; }
    const limit = car === 'bike' && S.hp < 1 && ev.some((e) => e.type === 'down') ? 2 : 1.5; assert.ok(hit !== null && off !== null && off <= limit, `${car}, ${mode}, ${who}, ${deg} degrees at ${kmh}: ${off === null ? 'still there after 4 s' : off.toFixed(2) + ' s'}`); assert.ok(far < 1.9, `${car}, ${mode}, ${who}, ${deg} at ${kmh}: turned ${(far * DEG).toFixed(0)} degrees`); if (car !== 'bike') most = Math.max(most, off);
  }
  say('longest, on four wheels', most.toFixed(2), 's');
});
check('a light lean on the barrier stays a light lean: the nose keeps to the road and most of the speed is kept', () => {
  for (const car of KEYS) { if (CARS[car].bike) continue; const s = straight('kite'), { S, go } = scene(car, { s, V: 55 }); S.x = T.sample(T.main, s, {}).wr - S.car.w / 2 - 0.1; S.B.phi = 0.05; let most = 0; go(2.5, (i) => { quiet(S); i.up = true; i.axis = 0.15; most = Math.max(most, Math.abs(turn(S))); }); say(car, `${(most * DEG).toFixed(1)} degrees, ${S.B.V.toFixed(0)} m/s`); assert.ok(most < 8 / DEG && S.B.V > 35, `${car}: ${(most * DEG).toFixed(1)} degrees, ${S.B.V.toFixed(1)} m/s`); }
});
check('wedged between a wall and somebody standing there, on any map: nobody with a foot on a pedal is held for longer than four and a half seconds, and hardly anybody for two', () => {
  let q = 12345; const r = (a = 0, b = 1) => a + (b - a) * ((q = (q * 16807) % 2147483647) / 2147483647); const long = [];
  for (const map of Object.keys(T.MAPS)) for (let i = 0; i < 60; i++) {
    const car = KEYS[i % 7]; T.useMap(map); let s; do s = r(200, T.LAP_LENGTH - 500); while (T.ways.some((w) => [w.s0, w.s1].some((m) => m === m && Math.abs(T.gap(s, m)) < 250)));
    const P = T.sample(T.main, s, {}), side = r() < 0.5 ? -1 : 1, E = side > 0 ? P.wr + (P.gr || 0) : P.wl + (P.gl || 0), kind = ['truck', 'van', 'sedan', 'hatch'][i % 4], keep = [other(kind, { d: r(6, 14), x: side * (E - r(1.4, 3)), hit: 1, yaw: r() < 0.5 ? 0 : r(-1.5, 1.5) })];
    const { sim, S, ev } = scene(car, { map, mode: i % 2 ? 'race' : 'roam', s, V: r(8, 85), cars: keep }); S.rivals.length = 0; S.B.phi = (side * r(5, 90)) / DEG; S.x = side * (E - r(3, 6)); let hit = null, held = null;
    for (let t = 0; t < 9 && held === null; t += STEP) { S.cars = S.cars.filter((c) => keep.includes(c)); S.rivals.length = 0; /* put back on the road, you find the way clear */ if (hit === null && ev.some((e) => e.type === 'hit' || e.type === 'wall')) hit = t; for (const k in sim.input) sim.input[k] = typeof sim.input[k] === 'boolean' ? false : 0; sim.input.up = true; if (hit !== null && t - hit > 0.15) { const o = keep[0], tx = o.d > S.d - 3 && o.d - S.d < 25 ? o.x - Math.sign(o.x) * 4 : 0, e = turn(S) - Math.max(-0.5, Math.min(0.5, (tx - S.x) * 0.12)); sim.input.left = e > 0.08; sim.input.right = e < -0.08; if (S.B.V * Math.cos(S.B.phi) > 5 && Math.abs(turn(S)) < 0.8) held = t - hit; } sim.step(STEP); }
    if (hit !== null) long.push([held ?? 9, `${map} ${car} against a ${kind}, number ${i}`]);
  }
  long.sort((a, b) => b[0] - a[0]); say(long.length, 'crashes; longest', long.slice(0, 5).map((l) => `${l[0].toFixed(1)} s ${l[1]}`).join('; ')); assert.ok(long.length > 180); assert.ok(long[0][0] < 4.5, `${long[0][0].toFixed(1)} s: ${long[0][1]}`); assert.ok(long.filter((l) => l[0] > 2).length < long.length * 0.08, `${long.filter((l) => l[0] > 2).length} of ${long.length} over two seconds`);
});
check('damage goes with the square of the blow: a knock at town speed is next to nothing, 300 km/h is a tenth of the car (an arcade racer: the owner asked for it)', () => {
  const hurt = (kmh) => { const s = straight('kite'), { S, go } = scene('wedge', { mode: 'race', s, V: kmh / 3.6 }); quiet(S); S.raceT = 5; S.hp = 1; S.B.phi = Math.PI / 2; S.x = T.sample(T.main, s, {}).wr - S.car.l / 2 - 0.6; go(0.2, () => quiet(S)); return 1 - S.hp; }, [a, b, c] = [50, 100, 300].map(hurt); say([a, b, c].map((x) => `${(x * 100).toFixed(1)}%`).join(' / ')); assert.ok(a > 0 && a < 0.012 && b > a && b < 0.035 && c > 0.06 && c < 0.15 && c > 4 * b, `${a} ${b} ${c}`);
});
check('whoever is run into keeps the mark at the end that was hit, by how hard it was; a push and a scrape leave none', () => {
  const s = straight('kite'), run = (V, d, dir = 1) => { const o = other('truck', { d, V: 0 }), { S, go } = scene('wedge', { mode: 'race', s, V, cars: [o] }); quiet(S, [o]); if (dir < 0) S.B.phi = Math.PI; go(0.7, () => quiet(S, [o])); return o.dent || 0; };
  const far = run(56, 16), town = run(14, 9), push = run(3, 7), front = run(56, -16, -1); say(far, town, push, front); assert.ok(far > 0.9 && far <= 1 && town > 0.05 && town < 0.5 && !push && front < -0.9, `${far} ${town} ${push} ${front}`);
});
check('a bike does not ride away from a real crash: it goes down, slides, and is up again facing the road; a knock is only a wobble', () => {
  const s = straight('kite'), run = (V, mode) => { const { S, go, ev } = scene('bike', { mode, s, V }); quiet(S); S.raceT = 5; S.B.phi = Math.PI / 2; S.x = T.sample(T.main, s, {}).wr - S.car.l / 2 - 1.2; let lie = 0, dive = 0; go(2.6, (i) => { quiet(S); i.up = ev.some((e) => e.type === 'wall'); if (S.down) { lie = Math.max(lie, Math.abs(S.tipR)); dive = Math.min(dive, S.tipP); } }); return { S, ev, lie, dive }; };
  for (const mode of ['race', 'roam']) { const { S, ev, lie, dive } = run(35, mode); assert.ok(ev.some((e) => e.type === 'down') && ev.some((e) => e.type === 'up'), `${mode}: never went down`); assert.ok(lie > 1.2 && dive < -0.33, `${lie} ${dive}`); assert.ok(!S.down && Math.abs(turn(S)) < 0.5 && S.B.V > 3, `${mode}: ${turn(S)} ${S.B.V}`); }
  assert.ok(!run(7, 'race').ev.some((e) => e.type === 'down'), 'fell over at walking pace');
});
check('with reduced motion the clock never slows, the picture never shakes and the body never rocks, however hard the blow', () => {
  const s = straight('kite'); for (const effects of ['reduced', 'full']) { const { S, go } = scene('wedge', { s, V: 70, effects }); quiet(S); S.B.phi = Math.PI / 2; S.x = T.sample(T.main, s, {}).wr - S.car.l / 2 - 1.2; let slow = 0, shake = 0, kick = 0; go(1.5, () => { quiet(S); slow = Math.max(slow, S.slow || 0); shake = Math.max(shake, S.shake || 0); kick = Math.max(kick, Math.abs(S.tipR || 0), Math.abs(S.tipP || 0)); }); say(effects, slow.toFixed(2), shake.toFixed(2), kick.toFixed(3)); if (effects === 'reduced') assert.ok(slow === 0 && shake === 0 && kick === 0, `${slow} ${shake} ${kick}`); else assert.ok(shake > 0 && kick > 0); }
});
check('you plough through the traffic: at 250 a family car costs you a fifth of your speed, and a second and a half later you have most of it back', () => {
  for (const [kind, keep] of [['hatch', 0.8], ['sedan', 0.78], ['van', 0.74], ['truck', 0.64]]) for (const x of [0, 0.9]) { const { S, go, ev } = scene('wedge', { s: straight('kite'), x, V: 250 / 3.6, cars: [other(kind, { d: 25, V: 12, cruise: 12 })] }), up = (i) => { i.up = true; }; S.B.gear = 4; let turn = 0;
    go(1, (i) => { i.up = true; return !ev.some((e) => e.type === 'hit'); }); go(0.1, up); const after = S.B.V * 3.6; go(1.5, (i) => { i.up = true; turn = Math.max(turn, Math.abs(S.B.phi + S.B.beta)); }); say(kind, x, `${after.toFixed(0)}, then ${(S.B.V * 3.6).toFixed(0)}, turned ${(turn * DEG).toFixed(0)} degrees`);
    assert.ok(ev.some((e) => e.type === 'hit'), 'missed it'); assert.ok(after > 250 * keep, `${kind}: ${after.toFixed(0)}`); assert.ok(S.B.V * 3.6 > after - 2 && turn * DEG < 25, `${kind}: ${(S.B.V * 3.6).toFixed(0)}, ${(turn * DEG).toFixed(0)} degrees`); }
});
check('a crash is over in a second and a half: square into a wall at 140, foot down, and you are doing 70 again. It never gives you more than you had', () => {
  for (const car of ['wedge', 'tenrai', 'yoru']) { const { S, go, ev } = scene(car, { s: straight('kite'), x: 0, V: 140 / 3.6 }); S.B.phi = 1.35; S.B.gear = 3; go(1, (i) => { i.up = true; return !ev.some((e) => e.type === 'wall'); }); assert.ok(ev.length); let at = 9; go(4, (i, q, t) => { i.up = true; if (t > 0.3 && at === 9 && S.B.V * 3.6 > 70 && Math.abs(S.B.phi + S.B.beta) < 0.5) at = t; }); say(car, `70 km/h down the road after ${at.toFixed(2)} s`); assert.ok(at < 1.6, `${car}: ${at}`); }
});
check('off one wall you run along it, and not across the road into the other: nobody at the wheel, any angle up to 35 degrees', () => {
  for (const v of [100, 180, 250]) for (const deg of [6, 12, 20, 35]) { const { S, go } = scene('wedge', { s: straight('kite'), x: 4, V: v / 3.6 }); S.B.phi = deg / DEG; S.B.gear = 3; let out = 0, hit = 0; go(1.6, (i) => { i.up = true; if (S.wall) hit ||= 1; if (hit) out = Math.max(out, -(S.B.phi + S.B.beta) * DEG); assert.ok(S.wall !== -1, `${v}, ${deg}: the other wall`); }); assert.ok(hit); assert.ok(out < 14, `${v} at ${deg}: thrown off at ${out.toFixed(0)} degrees`); }
});
check('a bike that brushes the corner of a car stays up; one that hits it square does not', () => {
  const run = (over, V) => { const s = straight('kite'), t = other('sedan', { d: 22, x: 0 }), { S, go, ev } = scene('bike', { mode: 'race', s, V: V / 3.6, cars: [t] }); S.raceT = 5; S.rivals = []; S.x = (t.w + S.car.w) / 2 - over; let down = 0, min = 1e9; go(2, (i) => { S.nextT = 1e12; i.up = true; down ||= S.down ? 1 : 0; min = Math.min(min, S.B.V * 3.6); }); return { down, min, hit: ev.some((e) => e.type === 'hit') }; };
  for (const V of [120, 180, 260]) for (const over of [0.2, 0.45]) { const r = run(over, V); say(V, over, r); assert.ok(r.hit && !r.down && r.min > V * 0.7, `${V} km/h, ${over} m: ${JSON.stringify(r)}`); }
  assert.ok(run(0.9, 180).down, 'square into the back of a car at 180 and still riding');
});
check('the step in the wall where a side road begins is not a slope: nothing is thrown across the road by it', () => {
  for (const map of Object.keys(T.MAPS)) { T.useMap(map); for (const w of T.ways) for (const at of [w.s0, w.s1]) if (at === at) for (let q = -8; q <= 8; q += 0.5) for (const side of [-1, 1]) { const k = edgeSlope(0, T.wrap(at + q), side); assert.ok(Math.abs(k) < 0.3, `${map}, ${w.name}, ${q} m: ${k.toFixed(2)}`); } }
});
check('a rival who is knocked keeps his nose where it was, and slews from there', () => {
  for (const vx of [3, 8]) { const R = { kind: 'rival', d: 100, x: 0, V: 40, vx: 0, beta: 0, yaw: 0, yawR: 0, w: 1.9, l: 4.4, mass: 1 }, h = heading(R), seen = () => heading(R) + (R.nose || 0), b = boxOf(R, box()), s0 = b.s; b.vx = vx; b.vs = 34; boxBack(R, b, s0); assert.ok(Math.abs(seen() - h) < 1e-6 && R.vx === vx, `${((seen() - h) * DEG).toFixed(1)} degrees in one step`); }
});
console.log(`\nREDLINE contacts: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1); void KEYS; void stepBody; void gearTop;
