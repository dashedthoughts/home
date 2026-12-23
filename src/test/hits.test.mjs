// What happens when things meet, who stops for whom, and that nothing drawn stands where you can drive: one check for every fault found by
// two people with measuring scripts. Run: node test/hits.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gearTop } from '../src/game/physics.js';
import { box, turning, overlap, strike, rail, boxOf, across } from '../src/game/hits.js';
import { CARS } from '../src/game/config.js';
import * as T from '../src/game/track/circuit.js';
import { buildWalls, tint } from '../src/game/render/track3d.js';
import { bridge } from '../src/game/render/suzuka/marks.js';
import { bag, standing, spots } from './onroad.mjs';
import { driver } from './hands.mjs';

const DEG = 180 / Math.PI, KEYS = Object.keys(CARS), MAPS = ['tokyo', 'kite', 'suzuka'];
let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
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
  const ram = (kind) => { const t = other(kind, { d: 14 }), { S, go, ev } = scene('wedge', { V: 30, cars: [t] }); go(2, () => (ev.some((e) => e.type === 'hit') ? false : undefined)); return [S.B.V, t.V]; }, [me, it] = ram('hatch'), [me2, it2] = ram('truck'); say(`hatch: you ${me.toFixed(1)}, it ${it.toFixed(1)}; lorry: you ${me2.toFixed(1)}, it ${it2.toFixed(1)}`); assert.ok(it > it2 * 1.7 && me > me2 + 4);
});
check('a long thing hit at one end turns slowly, a short one spins', () => {
  const clip = (kind) => { const [w, l, m] = SIZE[kind], a = { ...box(), s: -2.2 - 1.2, x: 0, h: 0, hl: 2.2, hw: 1, vs: 0, vx: 8, m: 1.3, k: turning(4.4, 2) }, b = { ...box(), s: -l / 2 + 2.2, x: 1 + w / 2 - 0.05, h: 0, hl: l / 2, hw: w / 2, vs: 0, vx: 0, m, k: turning(l, w) }; strike(a, b); return Math.abs(b.r); }; say('hatch', clip('hatch').toFixed(2), 'lorry', clip('truck').toFixed(2), 'rad/s'); assert.ok(clip('hatch') > clip('truck') * 3 && clip('truck') > 0.02);
});
check('a car knocked into the wall comes to rest inside the road, whichever way round it ends up', () => {
  for (const yaw of [0, 0.8, 1.57, 2.4]) { const c = other('truck', { d: 40, x: 2, V: 18, vx: 7, yaw, yawR: 0.8, hit: 1 }), { go, S } = scene('wedge', { cars: [c] }); let out = 0; go(6, (i) => { i.down = true; const o = T.sample(T.main, T.wrap(c.d), {}); out = Math.max(out, Math.abs(c.x) + across(c) / 2 - (c.x < 0 ? o.wl + (o.gl || 0) : o.wr + (o.gr || 0))); }); void S; say(yaw, `corner ${(out * 100).toFixed(0)} cm past the edge line, V ${c.V.toFixed(1)}`); assert.ok(out < 0.62, `${out.toFixed(2)} m into the wall`); assert.ok(Math.abs(c.V) < 0.2); }
});
check('touching a wall costs what the angle says: a graze a little, a tenth of your speed at the most at ten degrees, and it never turns the car for you', () => {
  for (const car of ['wedge', 'yoru', 'tenrai']) { const touch = (deg) => { const b = freshBody(CARS[car]); b.V = 40; b.phi = deg / DEG; const h0 = b.phi + b.beta; rail(b, 1, 0, STEP); return [1 - b.V / 40, b.phi, h0 - (b.phi + b.beta)]; }, g = [2, 5, 10, 20, 40].map((d) => touch(d)); say(car, g.map((q) => `${(q[0] * 100).toFixed(0)}%`).join(' ')); assert.ok(g[2][0] > 0.05 && g[2][0] < 0.11, `${g[2][0]}`); for (let i = 1; i < 5; i++) assert.ok(g[i][0] > g[i - 1][0]); assert.ok(g[4][0] > 0.35); assert.ok(g.every((q) => Math.abs(q[2]) < 0.02), 'the wall turned the car'); }
});
check('a wall that closes in is met at its own angle: straight ahead into a narrowing road costs speed, along one that opens does not', () => {
  const at = (slope) => { const b = freshBody(CARS.wedge); b.V = 40; rail(b, 1, slope, STEP); return 1 - b.V / 40; }; say([0.2, 0, -0.1, -0.2].map((q) => `${(at(q) * 100).toFixed(1)}%`).join(' ')); assert.ok(at(-0.2) > at(-0.1) && at(-0.1) > at(0) + 0.02 && at(0.2) <= at(0) + 1e-9);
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
check('the post at a split is a solid thing: square on you stop at its face, clipped it scrapes you off to one side, and nothing ever jumps', () => {
  let splits = 0, most = 0;
  for (const map of Object.keys(T.MAPS)) for (const flip of [false, true]) { T.useMap(map, flip); T.openLinks(true); const list = T.ways.filter((w) => w.s0 === w.s0).map((w) => [w.s0, w.side, w.id]);
    for (const [s0, side, id] of list) { splits++; for (const car of ['wedge', 'bike']) for (const V of [12, 43, 70]) for (const off of [0, -0.1, 0.22, -0.22, 0.32, -0.32]) { // off = metres past the middle third of the car: beyond that it is a clip
      const { sim, S, ev } = scene(car, { map, mode: 'roam', start: { map, s: s0 - 5, flip }, s: s0 - 5, V }), P = T.sample(T.main, s0, {}), mid = side > 0 ? P.br + 0.6 : -(P.bl + 0.6), spot = () => { const q = T.place(T.paths[S.pi], S.pi ? S.bs : S.d, S.x, {}); return [q.x, q.z]; }, square = Math.abs(off) < 0.2, d = square ? off : off + Math.sign(off) * S.car.w * 0.3, who = `${map} ${flip ? 'back' : 'on'} ${id}, ${car}, ${V} m/s, ${d.toFixed(2)} m off`;
      S.x = mid + d; let slowest = V, front = false, was = spot(), aside = 0; for (let t = 0; t < 4 / V + 0.7; t += STEP) { sim.input.up = true; S.cars = []; S.cops = []; if (!S.pi && T.gap(T.wrap(S.d), s0) > S.car.l / 2 + 0.7) { S.x = mid + d; S.B.phi = S.B.beta = S.B.r = 0; was = spot(); } /* on course until it is there */ const v0 = S.B.V, x0 = S.x, p0 = S.pi; sim.step(STEP); const now = spot(), far = Math.hypot(now[0] - was[0], now[1] - was[1]); assert.ok(far < Math.max(Math.abs(v0), Math.abs(S.B.V)) * STEP * 1.6 + 0.09, `${who}: moved ${far.toFixed(2)} m in one step`); if (S.pi === p0) aside = Math.max(aside, Math.abs(S.x - x0)); was = now; if (S.B.V < 1 && slowest >= 1) front = !S.pi && T.gap(T.wrap(S.d), s0) > 0; slowest = Math.min(slowest, S.B.V); if (S.pi ? S.bs > 5 : T.gap(T.wrap(S.d), s0) < -5) break; /* past it: what the road does next is another matter */ }
      most = Math.max(most, aside); assert.ok(aside < 0.13, `${who}: thrown ${aside.toFixed(2)} m sideways in one step`);
      if (square) { assert.ok(slowest < 1, `${who}: drove through it at ${slowest.toFixed(0)}`); assert.ok(front, `${who}: stopped behind it`); } else assert.ok(slowest > V * (car === 'bike' ? 0.35 : 0.5), `${who}: a clip took it down to ${slowest.toFixed(0)}`);
      assert.ok(ev.some((e) => e.type === 'wall'), `${who}: no crash`);
    } } }
  say(splits, 'splits, most sideways in one step', most.toFixed(3)); assert.ok(splits >= 19); T.useMap('kite');
});
check('stopped by the post, one press puts you back in a lane that leads past it', () => {
  T.useMap('tokyo'); T.openLinks(true); const w = T.ways[2], { sim, S, go } = scene('wedge', { map: 'tokyo', mode: 'roam', s: w.s0 - 16, V: 40 }); S.x = -(T.sample(T.main, w.s0, {}).bl + 0.6); go(1.5); assert.ok(S.B.V < 1); sim.input.reset = true; sim.step(STEP); sim.input.reset = false; go(4, (i) => { i.up = true; }); assert.ok(T.gap(T.wrap(S.d), w.s0) < -20 || S.d > w.s0 + 20, `${S.d} ${w.s0}`);
});
console.log(`\nREDLINE contacts: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1); void KEYS; void stepBody; void gearTop;
