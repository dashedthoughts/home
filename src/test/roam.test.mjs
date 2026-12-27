// REDLINE free drive, headless: both ways along every road, turning round, the ways between the maps, and what there is to do there.
//   node test/roam.test.mjs [minutes]      (20 is what it was built to survive; the default is shorter)
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createSim, STEP } from '../src/game/sim.js';
import { MODES, keyOf } from '../src/game/config.js';
import { HOLD } from '../src/game/track/build.js';
import * as T from '../src/game/track/circuit.js';
import { art, sheet, nearest, placeOn, driven, share, cellOf } from '../src/game/map.js';
import { ROAM } from '../src/game/story.js';
import { PLAN } from '../src/game/safehouse.js';
import { goals, earned, tunnels, paintOf } from '../src/game/goals.js';

let n = 0, failed = 0; const say = (...a) => console.log('   ', ...a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const only = process.env.ONLY, asked = (name) => !only || only.split('|').some((q) => name.includes(q)), check = (name, f) => { if (!isMainThread) return; /* a thread only drives its own chases, see below */ if (!asked(name)) return; try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', String(e.stack).split('\n').slice(0, 3).join('\n    ')); } };
// nine chases run on threads beside the other checks, and are judged at the end (chase, below)
const CHASE = 'police follow you round and through: any level, both ways, and they turn when you do', NIGHTS = [[9, 1, 2], [3, 4, 5], [6, 7, 8]], mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const chases = isMainThread && asked(CHASE) ? Promise.all(NIGHTS.map((l) => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: l }); w.once('message', ok); w.once('error', (e) => ok(e)); w.once('exit', () => ok(new Error('a chase never came home'))); }))) : [];
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const spot = (S) => T.place(T.paths[S.pi], S.pi ? S.bs : S.d, S.x, {});
const world = (S) => { const p = spot(S), h = p.h + S.B.phi; return { x: p.x, y: p.y, z: p.z, vx: Math.sin(h) * S.B.V, vz: -Math.cos(h) * S.B.V, nose: h + S.B.beta }; };
const make = (map, start = {}, o = {}) => { T.useMap(map); const all = [], sim = createSim({ mode: 'play', seed: o.seed || 5, config: { mode: 'roam', police: false, ...(o.config || {}), start: { map, ...start } }, onEvent: (e) => all.push(e) }); return { sim, S: sim.S, all, of: (t) => all.filter((e) => e.type === t) }; };
const off = (S) => { const q = T.sample(T.paths[S.pi], S.pi ? S.bs : S.d, {}); return Math.max(S.x - q.wr - q.gr, -S.x - q.wl - q.gl); };

/** hands for the road ahead: keep to `x` (metres), hold `v`, slow for bends. Works on every road, because every road runs forwards */
function hold(sim, x, v = 30, lat = 7) { /* real tyres hold about 10 */
  const S = sim.S, i = sim.input, B = S.B, V = Math.max(3, Math.abs(B.V)), p = T.paths[S.pi], s = S.pi ? S.bs : S.d; let vm = v;
  if (T.mapId === 'pass' && !(S.pi && T.ways[S.pi - 1].link)) { const w = T.sample(p, s, {}); x = Math.abs(x) > (x < 0 ? w.bl : w.br) ? clamp(x, 2.9 - w.wl, w.wr - 2.9) : clamp(x, 2.9 - w.bl, w.br - 2.9); /* where a slip road begins there is room to one side, with a post in it: only for somebody who means to leave */ } // eight metres of road, not twenty. With 2 m the lap below still passes, but the long random drive at the end then spends its time against the rails and hardly ever gets turned round
  for (let g = 0; g < 90; g += 6) vm = Math.min(vm, Math.sqrt(lat / Math.max(Math.abs(T.curvature(p, s + g)), 1e-4) + (lat > 7 ? 16 : 7) * g));
  if (S.pi && !T.ways[S.pi - 1].link) for (const b of S.blocks) if (b.p === S.pi && !b.gone && b.s > S.bs - 4 && b.s - S.bs < 45) x = b.x > 0 ? -1.6 : 1.6;
  const k = T.curvature(p, s + V * 0.12), want = clamp((x - S.x) * 0.06, -0.35, 0.35), f = k * (Math.abs(k) > 0.035 ? 10 : 16) + (want - B.phi - B.beta * 0.5) * 1.8;
  if (S.pi) for (const c of S.through || []) { const g = c.bs - s; if (c.pi === S.pi && c.dir > 0 && g > 0 && g < 90 && Math.abs(c.x - S.x) < 2.7) vm = Math.min(vm, Math.sqrt(c.V * c.V + 12 * Math.max(0, g - 9))); } /* real brakes: see the car in front in time */
  i.axis = clamp(f, -1, 1); i.left = i.right = false; i.up = B.V < vm; i.down = B.V > vm + 3;
}

check('free drive is the first choice, and every other mode keeps its roads shut', () => {
  assert.equal(Object.keys(MODES)[0], 'roam'); assert.equal(MODES.roam.name, 'FREE DRIVE');
  make('tokyo'); assert.ok(T.linksOpen); assert.equal(T.ways.filter((w) => w.link).length, 6);
  for (const mode of ['race', 'trial', 'zen']) { createSim({ mode: 'play', seed: 1, config: { mode } }); assert.ok(!T.linksOpen, mode); assert.equal(T.paths.length, T.branches.length + 1); }
});
check('turning round moves nothing: the car, its speed and everybody else stay where they are, by new numbers', () => {
  for (const map of Object.keys(T.MAPS)) {
    const { sim, S } = make(map, { s: 700 }, { config: { police: true } }); for (let i = 0; i < 400; i++) { hold(sim, -3, 25); sim.step(STEP); }
    sim.police.force(3, true); for (let i = 0; i < 1500; i++) { hold(sim, -3, 25); sim.step(STEP); }
    const people = () => new Map([...S.cars, ...S.cops, ...S.rivals].map((c) => { const q = T.place(T.paths[c.pi || 0], c.pi ? c.bs : c.d, c.x, {}); return [c, [q.x, q.z]]; })); // each by who they are, not by place in the list: a car may join the road in the same step
    S.cops = S.cops.filter((c) => Math.abs(c.d - S.d) > 12); S.cars = S.cars.filter((c) => Math.abs(c.d - S.d) > 12); S.x = -1;
    S.B.phi = 1.6; S.B.beta = 0.3; const was = world(S), them = people(), f = T.flipped; S.B.V = 20; const go = world(S);
    sim.step(STEP); assert.notEqual(T.flipped, f); const is = world(S); assert.ok(Math.hypot(is.x - was.x, is.z - was.z) < 0.6, `you jumped ${Math.hypot(is.x - was.x, is.z - was.z)}`);
    assert.ok(Math.hypot(is.vx - go.vx, is.vz - go.vz) < 2, `and threw your speed away: ${map} ${[go.vx, go.vz, is.vx, is.vz].map((v) => v.toFixed(1))} x ${S.x.toFixed(1)}`); assert.ok(Math.abs(wrapA(is.nose - go.nose)) < 0.1); assert.ok(Math.cos(S.B.phi + S.B.beta) > 0.2, 'you face forwards now');
    const now = people(); let gone = 0; for (const [c, a] of them) { const b = now.get(c); if (!b) { gone++; continue; } assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5, `${map}: somebody else jumped ${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1)}`); } assert.ok(gone <= 1 && (them.size > 0 || map === 'suzuka'), /* a circuit without traffic or police: nobody there to vanish */ `${map}: ${gone} of ${them.size} vanished`);
    assert.equal(T.useMap(map, f).id, map);
  }
});
check('what the cars can do on the road the other way round is known before you turn, not worked out in the picture in which you do', () => {
  for (const map of Object.keys(T.MAPS)) {
    const { sim } = make(map, { s: 700 }, { config: { police: true } }), f = T.flipped, id = T.main; let n = 0; while (!sim.learn(1)) { assert.equal(T.main, id, 'and the road under you stays the one you drive on'); assert.equal(T.flipped, f); assert.ok(n++ < 5000); }
    T.useMap(map, !f); try { assert.ok(sim.learn(0), `${map}: something was left to work out`); } finally { T.useMap(map, f); }
  }
});
check('a whole lap either way round, on every map, without a wall', () => {
  for (const map of Object.keys(T.MAPS)) for (const flip of [false, true]) {
    const { sim, S, of } = make(map, { s: 40, flip }), d0 = S.d; let t = 0; for (; S.d < d0 + T.LAP_LENGTH && t < 900; t += STEP) { hold(sim, S.pi ? 0 : -3.2, 34); for (const c of S.cars) c.gone = true; S.cars.length = 0; sim.step(STEP); assert.ok(off(S) < 1.2, `left the road at ${S.d}`); }
    say(map, flip ? 'against the lap' : 'with it', `${t.toFixed(0)} s, ${of('wall').length} walls`); assert.ok(S.d >= d0 + T.LAP_LENGTH, `${map} ${flip}: stopped at ${S.d}`); assert.equal(T.flipped, flip); assert.ok(of('wall').length <= 2, `${of('wall').length} walls`); assert.ok(!of('lap').length && !of('recover').length);
  }
});
check('every way off the road can be driven from both its ends', () => { // 120 s: the ring round the Tower is 930 m, driven here at 11 m/s
  for (const map of Object.keys(T.MAPS)) for (const flip of [false, true]) {
    T.useMap(map, flip); T.openLinks(true); const list = T.ways.map((w, i) => [i, w]).filter(([, w]) => w.s0 === w.s0);
    for (const [i, w] of list) { const { sim, S, of } = make(map, { s: w.s0 - 70, flip }); S.cars.length = 0; let t = 0, was = false; S.x = w.side * 4; S.B.V = 18;
      for (; t < 120; t += STEP) { const b = T.ways[i]; hold(sim, S.pi ? 0 : was ? 0 : b.o0, S.pi && !b.link ? 11 : 20); S.cars.length = S.through.length = 0; sim.step(STEP); if (S.pi === i + 1) was = true; if (was && (!S.pi || S.next?.here)) break; }
      assert.ok(was, `${map} ${flip ? 'back' : 'on'}: missed ${w.id}`); if (w.link) assert.ok(S.next?.here && S.next.to === w.link.to, `${w.id} leads nowhere`); else assert.equal(S.pi, 0, `${w.id} never came out`); assert.ok(of('wall').length < 3, `${map} ${flip} ${w.id}: ${of('wall').map((e) => `${e.sev.toFixed(2)} x ${e.x.toFixed(1)}`)}`); }
  }
});
check('the tunnel lets you out on the other map, with your speed, your damage, the time and whoever is behind you', () => {
  for (const map of Object.keys(T.MAPS)) for (const flip of [false, true]) { T.useMap(map, flip); T.openLinks(true);
    T.ways.forEach((w, i) => { if (!w.link || w.s1 === w.s1) return; T.useMap(map, flip);
      const { sim, S, of } = make(map, { s: 100, flip }, { config: { police: true } }); S.pi = i + 1; S.bs = w.path.tube[0] + 20; S.d = T.mainS(S.pi, S.bs); S.x = -2; S.B.V = 40; S.hp = 0.7; S.boost = 0.5; sim.step(STEP);
      sim.police.force(4, true); const k = sim.police.add('swift', { pi: S.pi, bs: S.bs - 25, d: S.d - 25, x: 1, V: 38 }); let held = 0;
      for (let t = 0; t < 30 && held < 2; t += STEP) { hold(sim, -2, 40); sim.step(STEP); held = of('hold').length; assert.equal(S.pi, i + 1); assert.ok(S.bs < w.path.tube[1]); assert.ok(Math.abs(k.bs - S.bs) < 140 || k.out, 'the car behind was left in the loop'); }
      assert.equal(held, 2, 'no way to wait for a slow machine'); assert.ok(S.next.here); const before = { V: S.B.V, x: S.x, phi: S.B.phi, t: S.time, heat: S.heat, u: S.bs - w.path.tube[0], tail: S.bs - k.bs };
      const c = sim.cross(); assert.ok(c && T.mapId === w.link.to && T.flipped === flip); const b = T.ways[S.pi - 1]; assert.equal(b.link.to, map); assert.ok(Math.abs(S.bs - b.path.tube[0] - before.u) < 1e-6); const track = T.mapId === 'suzuka'; /* the police turn back at its gate */ assert.deepEqual([S.B.V, S.x, S.B.phi, S.time, S.heat, S.hp >= 0.7], [before.V, before.x, before.phi, before.t, track ? 0 : before.heat, true]);
      if (track) assert.equal(S.cops.length, 0); else if (!k.out) { assert.ok(S.cops.includes(k)); assert.ok(Math.abs(S.bs - k.bs - before.tail) < 1e-6); }
      S.cops.length = 0; /* the officer has shown he comes along. Left there he does his job: he sits in front and holds these hands, which never go round anybody, at walking pace */
      let t = 0; for (; t < 75 && S.pi; t += STEP) { hold(sim, S.pi ? -2 : -3, 26); sim.step(STEP); } assert.equal(S.pi, 0, `never came out on ${T.mapId}`); assert.ok(Math.abs(T.gap(S.d, b.s1)) < 30); assert.ok(off(S) < 1.2); }); }
});
check('people drive on the left, both ways, and nobody appears in front of you', () => {
  const { sim, S } = make('tokyo', { s: 2800 }); let on = 0, back = 0, wrongSide = 0, near = 999; const seen = new Set(S.cars.map((c) => c.id));
  for (let t = 0; t < 80; t += STEP) { hold(sim, -3, 24); sim.step(STEP); for (const c of S.cars) { if (!seen.has(c.id)) { seen.add(c.id); if (t > 0.1) near = Math.min(near, Math.abs(c.d - S.d)); } if (!c.hit) { if (c.dir > 0) on++; else back++; if (c.x * c.dir > 0.5) wrongSide++; } } }
  say(`${seen.size} cars, ${(on / (on + back) * 100).toFixed(0)}% going your way, the nearest arrived ${near.toFixed(0)} m off`); assert.ok(seen.size > 8 && on && back); assert.equal(wrongSide, 0); assert.ok(near > 200, `${near}`);
});
check('a mountain road two cars wide is not a town: a handful of cars about you, never a wall of them', () => { // it once had 27 on it, and one touch shut both lanes for good
  const { sim, S } = make('pass', { s: 700 }); let most = 0, sum = 0, k = 0; for (let t = 0; t < 60; t += STEP) { hold(sim, -2, 30); sim.step(STEP); const near = S.cars.filter((c) => Math.abs(c.d - S.d) < 350).length; most = Math.max(most, near); sum += near; k++; }
  say(`within 350 m: ${(sum / k).toFixed(1)} on average, ${most} at most`); assert.ok(most <= 9, `${most} cars`); assert.ok(sum / k > 0.8, 'nobody about');
});
check('a kind reset puts you in the left lane, facing the way you were going', () => {
  const { sim, S, of } = make('kite', { s: 900, flip: true }); for (let i = 0; i < 600; i++) { hold(sim, -3, 25); sim.step(STEP); } S.x = 6; S.B.phi = S.B.beta = 0.6; sim.input.reset = true; sim.step(STEP); sim.input.reset = false;
  assert.ok(T.flipped && of('recover').length === 1); assert.ok(S.x < -1.5 && Math.abs(S.B.phi) < 0.05 && S.B.V < 1);
});
check('a rival waits by a start line, a tap of the key is a yes, and one of you is first through the gate', () => { // every route, both ways round: test/duels.test.mjs
  let won = 0, ran = 0; for (const [map, s, v, seed] of [['tokyo', 5880, 75, 3], ['kite', 4900, 75, 4], ['suzuka', 5900, 14, 6]]) { const { sim, S, of } = make(map, { s }, { seed }); sim.duel.soon();
    let t = 0; for (; t < 240 && !of('duel-end').length; t += STEP) { const go = S.duel?.phase === 'race'; hold(sim, go ? T.lineAt(S.d) : -3, go ? v : 34, go ? 23 : 15); sim.input.boost = go && v > 50 && S.boost > 0.2; sim.input.act = S.duel?.phase === 'offer' && (S.time * 10 | 0) % 2 === 0; sim.step(STEP); if (S.pi) break; }
    assert.ok(of('duel-offer').length && of('duel-on').length === 1, `${map}: nobody to race`); const r = of('duel-end')[0]; assert.ok(r, `${map}: it never ended`); say(map, r.id, r.who, r.won ? 'beaten' : 'won', `by ${r.by.toFixed(0)} m`); ran++; if (r.won) { won++; assert.ok(Object.values(S.marks.wins)[0] === 1); } }
  assert.equal(ran, 3); assert.ok(won >= 1 && won < ran, `${won} of ${ran}`);
});
check('drift spots, speed cameras and stops know you both ways round, and keep only your best', () => {
  for (const map of Object.keys(T.MAPS)) { T.useMap(map); assert.ok(T.ZONES.length && T.CAMERAS.length >= 2 && T.STOPS.length); for (const flip of [false, true]) {
    T.useMap(map, flip); for (const c of T.CAMERAS.slice()) { const { sim, S, of } = make(map, { s: c.s - 30, flip }); for (const V of [40, 30, 44]) { S.d = c.s - 20; sim.step(STEP); S.B.V = V; S.B.phi = 0; for (let i = 0; i < 200; i++) { S.cars.length = 0; hold(sim, S.x, V, 16); sim.step(STEP); } sim.roam.turn(() => {}); } assert.deepEqual(of('camera').map((e) => e.best), [true, false, true], `${map} ${c.id} ${flip}`); }
    for (const z of T.ZONES.slice()) { const { sim, S, of } = make(map, { s: z.from + 5, flip }); sim.step(STEP); assert.equal(S.zone?.id, z.id); S.score += 900; sim.step(STEP); assert.equal(S.zone.pts, 900); S.d = z.to + 5; sim.step(STEP); assert.ok(of('zone')[0]?.best); assert.equal(S.marks.zones[z.id], 900); }
    for (const p of T.STOPS.slice()) { const { sim, S, of } = make(map, { s: p.s, flip }); sim.step(STEP); assert.equal(S.prompt?.kind, p.kind); sim.input.act = true; sim.step(STEP); assert.equal(of(p.kind).length, 1); }
  } }
});
check('case files are kept map by map, and there for the finding both ways round', () => {
  const { sim, S, of } = make('tokyo', {}, { config: { marks: { files: { tokyo: [0, 3], kite: [1] } } } }); assert.deepEqual(S.found, [0, 3]); T.useMap('tokyo', true); const f = T.FILE_SPOTS[1]; T.useMap('tokyo');
  const b = make('tokyo', { s: 100, flip: true }); b.S.pi = f.p; if (f.p) { b.S.bs = f.s - 1; b.S.d = T.mainS(f.p, f.s); } else b.S.d = f.s - 1; b.S.x = f.x; b.S.B.V = 20; for (let i = 0; i < 20; i++) b.sim.step(STEP); assert.ok(b.S.found.includes(1), 'cannot be picked up backwards'); assert.ok(!of('casefile').length);
});
/** two and a half minutes with the police behind you, thirty seconds on each level, and one turn in the road on each: how often you got round, and for how many steps one of them was near you and going your way after it */
function chase(seed) {
  const { sim, S } = make('tokyo', { s: 6600 }, { config: { police: true }, seed }); let turned = 0, near = 0, most = 0; const heats = new Set();
  for (const level of [1, 2, 3, 4, 5]) { sim.police.force(level, true); heats.add(S.heat); let back = 0, round = false; const from = turned; for (let t = 0; t < 30; t += STEP) { round ||= turned > from; const u = t > 12 && t < 19 && !round; /* they lean on you, so he keeps at it until he is round, for seven seconds */ if (u) { if (S.B.V < 0.6 && t > 13 && back < -0.5) back = 0.9 /* and then half a second forward, or he would back into the wall behind him for ever */; back -= STEP; const r = back > 0; sim.input.axis = r ? -1 : 1; sim.input.hand = !r && S.B.V > 9; /* a handbrake turn */ sim.input.up = !r && S.B.V < 8; sim.input.down = r || S.B.V > 11; /* nose against a wall: back off it on the other lock, like anybody */ } else { hold(sim, S.pi ? 0 : -3, 30); sim.input.hand = false; } const f = T.flipped; sim.step(STEP); S.nick = 0; S.bust = 0; if (T.flipped !== f) turned++; most = Math.max(most, S.cops.length); for (const c of S.cops) { assert.ok(Number.isFinite(c.d + c.x + c.B.V)); if (t > 26 && Math.abs(c.d - S.d) < 60 && Math.abs(wrapA(c.B.phi + c.B.beta)) < 0.8) near++; } } }
  return { seed, turned, near, most, heats: heats.size };
}
// one chase alone hangs on a hair: a car two centimetres longer turned three times instead of five. So nine of them are driven, on threads beside the other checks, and the middle one counts
if (!isMainThread) parentPort.postMessage(workerData.map(chase));

check('the way through to another map has people in it, both ways, and it is on the clock from portal to portal', () => {
  for (const [map, V] of [['tokyo', 34], ['suzuka', 46], ['kite', 46]]) for (const flip of [false, true]) { T.useMap(map, flip); T.openLinks(true); const w = T.ways.find((q) => q.link && q.s0 === q.s0), { sim, S, of } = make(map, { s: w.s0 - 60, flip }); S.x = w.side * 4; S.B.V = 20;
    const met = { on: new Set(), back: new Set() }, seen = new Map(); let near = 999, t = 0, was = false; for (; t < 200; t += STEP) {
      hold(sim, S.pi ? (S.through.some((c) => c.pi === S.pi && c.dir > 0 && c.bs > S.bs && c.bs - S.bs < 95 && c.x < -2.2) ? -0.4 : -4) : was ? -3 : w.o0, S.pi ? V : 20); if (S.next?.here && T.mapId === map) { const n = S.through.length; sim.cross(); assert.ok(S.through.length >= Math.min(1, n - 2), 'everybody vanished at the swap'); } sim.step(STEP); if (S.pi) was = true; else if (was) break;
      for (const c of S.through) { assert.ok(Number.isFinite(c.bs + c.x + c.d) && c.pi && c.bs > 0 && c.bs < T.paths[c.pi].L); if (!seen.has(c.id)) { seen.set(c.id, c); near = Math.min(near, Math.abs(c.bs - S.bs)); } if (c.pi === S.pi && Math.abs(c.bs - S.bs) < 12) met[c.dir > 0 ? 'on' : 'back'].add(c.id); } assert.ok(S.through.length < 14); }
    assert.ok(was && !S.pi && T.mapId === w.link.to, `${map}: never got there`); assert.ok(near > 240, `somebody appeared ${near.toFixed(0)} m off`); assert.ok(met.back.size >= 2, `${map}: ${met.back.size} came the other way`); assert.ok(met.on.size + met.back.size >= 4, `${map}: ${met.on.size + met.back.size} people in ${t.toFixed(0)} s`);
    const out = of('out')[0]; assert.equal(out.map, w.link.to); assert.equal(out.name, T.map.place.name); assert.ok(out.run.best && out.run.V > V * 0.5 && /* a knock in the traffic costs real speed now */ out.run.V < V * 1.15, `${out.run.V} at ${V}`); assert.equal(S.marks.runs[w.link.road], out.run.V); assert.equal(S.run, null);
    if (!flip) say(`${map} to ${w.link.to}: ${met.on.size} passed, ${met.back.size} met, ${out.run.V.toFixed(1)} m/s on average`); }
});
check('the tenth case file is good news and no more: free drive goes on, and other modes still end there', () => {
  for (const mode of ['roam', 'free']) { T.useMap('tokyo'); const all = [], sim = createSim({ mode: 'play', seed: 5, config: { mode, map: 'tokyo', police: false, start: { map: 'tokyo', s: 100 }, marks: {} }, onEvent: (e) => all.push(e) }), S = sim.S; if (!S.roam && MODES[mode].laps) continue;
    for (let i = 0; i < 1200 && (i < 5 || S.count > 0); i++) sim.step(STEP);     S.found = T.FILE_SPOTS.map((_, i) => i).slice(0, 9); S.files = 9; const f = T.FILE_SPOTS[9]; S.pi = f.p; S.bs = f.p ? f.s - 1 : 0; S.d = f.p ? T.mainS(f.p, f.s) : f.s - 1; S.x = f.x; S.B.V = 20; for (let i = 0; i < 400; i++) { hold(sim, S.x, 20); sim.step(STEP); }
    assert.equal(all.filter((e) => e.type === 'casefile').length, 1, mode); assert.equal(S.done || S.over || all.some((e) => e.type === 'complete' || e.type === 'over'), mode !== 'roam', mode); }
});
check('every goal can be reached, pays its paint once, and says how', () => {
  const ids = Object.keys(T.MAPS), M = { zones: {}, cams: {}, wins: {}, runs: {}, seen: {} }; assert.deepEqual(earned(M, [], {}), []); assert.deepEqual(earned(M, [1, 2, 3, 4, 4], {}), []); assert.deepEqual(earned(M, [0, 1, 2, 3, 4], {}), ['files'], 'five files, on the spot'); assert.deepEqual(earned(M, [0, 1, 2, 3, 4], { files: 1 }), []);
  for (const id of ids) { const m = T.getMap(id); m.ZONES.forEach((z) => { M.zones[z.id] = 100; }); m.CAMERAS.forEach((c) => { M.cams[c.id] = 30; }); M.seen[id] = m.paths.slice(0, m.branches.length + 1).flatMap((p, pi) => { const c = new Set(); for (let s = 0; s < p.L - 30; s += 9) c.add(cellOf(pi, s)); return [...c]; }); }
  assert.deepEqual(earned(M, [], {}), ['drift', 'camera'], 'the tunnels are roads too'); for (const t of tunnels()) M.runs[t] = 50; assert.equal(tunnels().length, 5); for (const w of ['kurogane', 'mira', 'otto']) M.wins[w] = 1;
  assert.deepEqual(earned(M, Array.from({ length: 10 }, (_, i) => i), { files: 1 }).sort(), goals(M).map((g) => g.lock).sort()); for (const g of goals(M)) { const p = paintOf(g.lock); assert.ok(p?.how && !/[–—]/.test(p.how + g.name)); }
});

// ---------------------------------------------------------------- a long drive with nobody at the wheel who knows where they are going
const minutes = +process.argv[2] || 5;
check('the map of everything holds every map, joined up, and a point on it is a place you can start', () => {
  const ids = Object.keys(T.MAPS); for (const shape of ['wide', 'tall', 'row']) {
    const W = sheet(shape); assert.deepEqual(Object.keys(W.at).sort(), [...ids].sort()); assert.equal(W.ROADS.length, new Set(ids.flatMap((a) => T.getMap(a).links.map((l) => [a, l.to].sort().join()))).size, 'one line for every pair of maps with a road between them');
    const box = (i) => { const b = art(i).box, [x, z] = W.at[i]; return [b[0] + x, b[1] + z, b[0] + x + b[2], b[1] + z + b[3]]; }; for (const a of ids) for (const b of ids) if (a < b) { const p = box(a), q = box(b); assert.ok(p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1], `${a} lies over ${b}`); }
  }
  // the dotted lines go round things. Where a tunnel starts inside a lap it has to pass under that lap once, and that is all
  const across = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  for (const shape of ['wide', 'tall', 'row']) { const W = sheet(shape); for (const r of W.ROADS) { let under = {}; for (let k = 1; k < r.line.length; k++) { for (const id of ids) { const m = T.getMap(id), [x, z] = W.at[id]; for (const p of m.paths.slice(0, m.branches.length + 1)) for (let i = 4; i <= p.n; i += 4) if (across(r.line[k - 1], r.line[k], [p.X[i - 4] + x, p.Z[i - 4] + z], [p.X[i] + x, p.Z[i] + z])) under[id] = (under[id] || 0) + 1; }
    for (const id of ids) { const [x, z] = W.NAMES[id], q = r.line[k]; assert.ok(Math.abs(q[0] - x) > 480 || q[1] > z + 20 || q[1] < z - 90, `${shape}: the line ${r.id} runs through the name of ${id}`); } }
    for (const id in under) assert.ok(under[id] === 1 && (id === r.from || id === r.to), `${shape}: ${r.id} crosses ${id} ${under[id]} times`); } }
  for (const id of ids) for (const m of art(id).SPOTS) assert.ok(m.s.length === 2 && m.s.every((s) => s >= 0 && s <= T.getMap(id).LAP_LENGTH), `${m.id} is nowhere on the road`);
  for (const id of ids) {
    const L = T.getMap(id).LAP_LENGTH; for (const s of [40, L * 0.4, L * 0.9]) { const p = placeOn(id, s), n = nearest(id, p.x + 5, p.z), q = placeOn(id, n.s); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 14 && p.name); }
    const all = Array.from({ length: Math.ceil(L / 100) }, (_, i) => cellOf(0, i * 100 + 1)); assert.equal(share(id, []), 0); assert.ok(share(id, all) > 0.6 && share(id, all) <= 1 && driven(id, all).length > 500); assert.ok(share(id, [...all, cellOf(T.getMap(id).branches.length + 1, 5)]) === share(id, all), 'a link road is nobody\'s street');
    const spots = art(id).SPOTS; assert.ok(['drift', 'camera', 'garage', 'photo'].every((k) => spots.some((s) => s.kind === k)), id);
  }
  const names = ids.flatMap((id) => art(id).SPOTS.map((s) => s.id)); assert.equal(new Set(names).size, names.length, 'records are kept by these names');
  assert.ok(!/[–—]/.test(JSON.stringify([ROAM, MODES])), 'a dash in something a player reads');
});
check(`${minutes} minutes of any exit, any way round, on every map: never off the road, never stuck, never NaN, nothing piling up`, () => {
  const r = rng(77), { sim, S, all, of } = make('tokyo', { s: 300 }, { config: { police: true }, seed: 11 }); let lane = -3, v = 34, wish = 0, turn = 0, slow = 0, worst = 0, ready = 0, back = 0, hand = 1; const maps = {}, roads = new Set(), ways = { on: 0, back: 0 }, most = { cars: 0, cops: 0, rivals: 0, strips: 0 }; let stuckAt = null, stuckMost = 0; let homes = 0;
  for (let t = 0; t < minutes * 60; t += STEP) {
    if (S.next) { ready += STEP; if (ready > wish * 6 && S.next.here) { sim.cross(); ready = 0; } } else ready = 0;
    if ((t % 6) < STEP) { lane = -2 - r() * 4; v = 22 + r() * 34; wish = r(); }
    if (turn <= 0 && back <= 0 && r() < STEP / 24 && !S.pi) { turn = 7; hand = S.x > 0 ? -1 : 1; } if (back <= 0 && turn <= 0 && r() < STEP / 60) back = 2.5;
    if (turn <= 0 && back <= 0 && !S.pi && T.mapId !== 'pass' && (ways.back < minutes * 8 || (ways.on < minutes * 8 && t > minutes * 25)) && t > minutes * 12 && (t % 10) < STEP) { turn = 7; hand = S.x > 0 ? -1 : 1; } // the dice may never turn it round in a short drive: both ways have to be seen, so it turns itself, where the road is wide enough to
    const fork = S.fork; let x = lane; if (S.pi) x = T.ways[S.pi - 1].link ? -2 : 0; else if (fork) { const b = T.ways.find((w) => w.s0 === w.s0 && Math.abs(T.gap(T.wrap(S.d), w.s0) - fork.dist) < 1.5); if (b && fork.dist < 110 && (wish > 0.45 || (b.link && (!maps[b.link.to] || T.mapId === 'pass')))) x = b.o0; }
    if (turn > 0) { const f = T.flipped; sim.input.axis = hand; sim.input.up = S.B.V < 7; sim.input.down = S.B.V > 9; sim.step(STEP); turn = T.flipped !== f ? 0 : turn - STEP; }
    else if (back > 0) { sim.input.up = false; sim.input.down = true; sim.input.axis = 0; sim.step(STEP); back -= STEP; }
    else { hold(sim, x, v); sim.input.act = r() < 0.01; sim.step(STEP); }
    for (const q of [S.d, S.x, S.bs, S.B.V, S.B.phi, S.B.beta, S.boost]) assert.ok(Number.isFinite(q), `NaN at ${t}`); if (S.house) homes += STEP; else worst = Math.max(worst, off(S)); assert.ok(off(S) < (S.house ? PLAN.face + PLAN.deep : 1.35), /* a press beside a safe house drives you in: the garage stands off the road */ `off the road on ${T.mapId} ${S.pi}:${(S.pi ? S.bs : T.wrap(S.d)).toFixed(0)} by ${off(S)}`);
    if (S.pi) assert.ok(S.bs > -1 && S.bs < T.paths[S.pi].L + 1); const p = world(S); assert.ok(p.y > -60 && p.y < 230); // the pass is 202 m up
    maps[T.mapId] = (maps[T.mapId] || 0) + STEP; roads.add(`${T.mapId} ${T.paths[S.pi].id || 'lap'} ${T.flipped ? 'back' : 'on'}`); ways[T.flipped ? 'back' : 'on'] += STEP; most.cars = Math.max(most.cars, S.cars.length); most.cops = Math.max(most.cops, S.cops.length); most.rivals = Math.max(most.rivals, S.rivals.length); most.strips = Math.max(most.strips, S.strips.length);
    if (!stuckAt || Math.hypot(p.x - stuckAt.x, p.z - stuckAt.z) > 12 || S.nick > 0) stuckAt = { x: p.x, z: p.z, t }; stuckMost = Math.max(stuckMost, t - stuckAt.t); assert.ok(t - stuckAt.t < 40, `stuck on ${T.mapId} ${S.pi}:${S.pi ? S.bs : T.wrap(S.d)} x ${S.x} phi ${S.B.phi} V ${S.B.V}`);
  }
  say(Object.entries(maps).map(([k, s]) => `${k} ${(s / 60).toFixed(1)} min`).join(', '), `| with the lap ${(ways.on / 60).toFixed(1)}, against ${(ways.back / 60).toFixed(1)} | ${roads.size} roads, ${of('arrive').length} crossings, ${S.turns} turns`); say(JSON.stringify(most), `furthest over the edge ${worst.toFixed(2)} m, longest in one place ${stuckMost.toFixed(0)} s, in a safe house ${homes.toFixed(0)} s, resets ${of('recover').length}`);
  assert.ok(most.cars < 30 && most.cops < 24 && most.rivals <= 1 && most.strips < 8); assert.ok(ways.back > minutes * 6 && ways.on > minutes * 6); if (minutes >= 20) { assert.ok(Object.keys(maps).length >= 3); assert.ok(of('arrive').length >= 4); }
});
const nine = await chases;
check(CHASE, () => {
  for (const q of nine) if (q instanceof Error) throw q; const all = nine.flat(), turned = all.map((q) => q.turned), near = all.map((q) => q.near); say(`turned ${turned} times, near you for ${near} steps, ${Math.max(...all.map((q) => q.most))} cars at most`);
  assert.equal(all.length, 9); for (const q of all) { assert.equal(q.heats, 5); assert.ok(q.near > 200, `nobody came round after you on night ${q.seed}`); } assert.ok(mid(turned) >= 4, `turned ${turned}`); assert.ok(mid(near) > 2000, `they lose interest: ${near}`);
});
T.useMap(T.DEFAULT_MAP); T.openLinks(false);
if (isMainThread) console.log(`\nFREE DRIVE: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
