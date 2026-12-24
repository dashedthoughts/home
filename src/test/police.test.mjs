// REDLINE police, checked without a screen: heat, honesty, road blocks, getting away and getting caught.
//   node test/police.test.mjs          VERBOSE=1 prints the measurements. It is long: node test/police.test.mjs 1/3 runs every third check, so that three can run side by side
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, STEP } from '../src/game/sim.js';
import { gripAt, wheelFor } from '../src/game/physics.js';
import { UNITS, LEVELS, TOW, DRAWN, hidesOf, policeHud } from '../src/game/police.js';
import { MODES, CARS } from '../src/game/config.js';
import { RADIO, POLICE_WORDS, colourWord, speak } from '../src/game/radio.js';
import { houses, PLAN, RULES } from '../src/game/safehouse.js';
import * as T from '../src/game/track/circuit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); let n = 0, failed = 0, seenChecks = 0; const check = (name, f) => { if (seenChecks++ % parts !== part - 1) return; T.useMap('tokyo'); try { f(); n++; console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAILED ${name}\n    ${e.message}`); } };

/** somebody who can drive: the line, round whatever is in the way, through the gap in a road block. pace 1 = nothing left */
function driver(pace = 0.92) {
  return (inp, S, sim) => {
    const B = S.B, V = Math.max(1, B.V), prof = sim.profile(S.car), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length], P = T.sample(T.paths[S.pi], S.pi ? S.bs : S.d, {});
    let tx, k, aim; const C = S.closure, near = C && C.d - S.d > 0 && C.d - S.d < 170;
    if (S.pi) { tx = 0; for (const b of S.blocks) if (b.p === S.pi && !b.gone && b.s > S.bs - 3 && b.s - S.bs < 45) tx = b.x > 0 ? -1.6 : 1.6; k = T.curvature(T.paths[S.pi], S.bs + V * 0.12); aim = 26; }
    else {
      tx = near ? C.gap : T.lineAt(S.d + V * 0.3);
      if (!near && !S.fork?.in) { let best = tx, bc = 1e9; for (const c of [tx, -5.6, -3.6, -1.8, 0, 1.8, 3.6, 5.6]) { let v = Math.abs(c - tx) * 0.5 + Math.abs(c - S.x) * 0.15; for (const o of [...S.cars, ...S.rivals, ...S.cops]) { const g = o.d - S.d, look = 10 + Math.max(0, V - o.V) * 2.6; if (!o.pi && g > -5 && g < look && Math.abs(o.x - c) < (o.w + S.car.w) / 2 + 0.5) v += 24 - (20 * g) / look; } if (v < bc) { bc = v; best = c; } } tx = best; }
      aim = Math.min(at(S.d + V * 0.05), at(S.d + V * 0.2)) * pace; if (near) aim = Math.min(aim, 44); k = T.curvature(T.main, S.d + V * 0.12);
    }
    const phi = clamp((tx - S.x) * 0.035, -0.3, 0.3), soon = B.phi + (B.lat / Math.max(8, V) - P.k * V) * 0.06, slip = Math.sign(B.beta) * Math.max(0, Math.abs(B.beta) - 0.1), ov = V - aim;
    inp.axis = clamp(wheelFor(S.car, (k * V * V + (phi - soon) * V * 2.8) / gripAt(S.car, V, { grip: S.pi ? 1.5 : 1 })) - slip * 1.6, -1, 1); inp.down = ov > 1.2; inp.up = ov < 0.6; inp.boost = S.boost > 0.25 && Math.abs(k) < 0.004 && aim > V + 3; inp.auto = false;
    inp.reset = V < 3 && S.time % 1.2 < 0.05;
  };
}
function chase({ level = 0, hold = true, seed = 1, max = 60, mode = 'free', hands = driver(), each, until, config = {} }) {
  const ev = {}, log = []; let end = null; const sim = createSim({ mode: 'play', seed, config: { mode, ...config }, onEvent: (e) => { ev[e.type] = (ev[e.type] || 0) + 1; log.push(e); if (!end && ['escaped', 'nabbed', 'over'].includes(e.type)) end = e; } });
  let t = 0; while (t < 12 + seed || sim.S.pi) { hands.warm ? hands.warm(sim.input, sim.S, sim) : driver()(sim.input, sim.S, sim); sim.step(STEP); t += STEP; } end = null;
  if (level) sim.police.force(level, hold); t = 0; while (t < max && !(until ? until(sim.S, ev) : end)) { hands(sim.input, sim.S, sim); sim.step(STEP); each?.(sim.S, sim, t); t += STEP; }
  return { S: sim.S, sim, ev, end, t, log };
}
const sit = (inp, S, sim) => { if (!S.heat) return driver()(inp, S, sim); Object.assign(inp, { up: false, down: S.B.V > 1, axis: 0, boost: false }); };

/** a chase on the way to a safe house. eyes(t, S) = can anybody see you now? Presses the key the moment the door says yes, or as soon as it can when greedy */
function toHouse({ map = 'kite', id = 'four', flip = false, eyes = () => false, greedy = false, level = 3, far = 1e4, max = 45, mode = 'roam', after = 0, more = {} } = {}) {
  T.useMap(map, flip); const h = houses().find((q) => q.id === id), log = [], sim = createSim({ mode: 'play', seed: 5, config: { mode, map, start: { s: h.s - 160, flip }, ...more }, onEvent: (e) => log.push(e) }), S = sim.S; let t = 0, first = null, done = 0;
  const cop = () => { S.cops = far < 1000 ? S.cops.filter((u) => u.mine) : []; if (far < 1000 && !S.cops.length) { const u = sim.police.add('patrol', { d: S.d - far, x: S.x, V: 0 }); if (u) u.mine = true; } for (const u of S.cops) { u.d = S.d - far; u.leave = false; } };
  S.B.V = 14; if (level) { sim.police.force(level); S.bounty = 1234; } while (t < max) {
    if (!S.house || S.house.phase === 'in' || S.house.phase === 'back') { cop(); if (S.heat) { S.cooldown = 0; const see = eyes(t, S); S.seen = see; S.unseen = see ? 0 : 5; } } S.hp = S.house || done ? S.hp : 0.4; S.cars = S.house ? S.cars : [];
    const ov = S.B.V - 14; Object.assign(sim.input, { up: ov < 0, down: ov > 1, axis: clamp((-S.x - (h.side < 0 ? 2.6 : 2.6)) * 0.06 - S.B.phi * 2, -1, 1), act: S.prompt?.kind === 'safe' && !S.prompt.slow && (greedy || S.prompt.state === 'open') && Math.round(t * 60) % 2 === 0 }); if (S.prompt?.kind === 'safe') first ||= { ...S.prompt, g: h.s - T.wrap(S.d) };
    sim.step(STEP); t += STEP; if (log.some((e) => e.type === 'safe-out') && (done += STEP) > after) break; if (!S.house && T.wrap(S.d) > h.s + 40 && !done) break;
  }
  return { sim, S, log, t, h, first, types: log.map((e) => e.type), n: (k) => log.filter((e) => e.type === k).length };
}
check('safe houses: two or three on every map with police, none where there is none, each on a straight and level piece of road, the same doors from both sides', () => {
  for (const [map, least] of [['tokyo', 3], ['kite', 2], ['pass', 2], ['suzuka', 0]]) for (const flip of [false, true]) {
    T.useMap(map, flip); const H = houses(); assert.equal(H.length, least, map); for (const h of H) { let k = 0; for (let a = -10; a <= 10; a += 2) k = Math.max(k, Math.abs(T.curvature(T.main, h.s + a))); assert.ok(k < 0.004, `${map} ${h.id}: the road bends there`); assert.ok(Math.abs(h.o.cam) < 0.02 && Math.abs(h.o.g) < 0.1, `${map} ${h.id}: camber ${h.o.cam}, slope ${h.o.g}`); assert.ok(/^[A-Z ]+$/.test(h.name)); }
    if (flip) { const back = H.map((h) => ({ id: h.id, x: h.o.x, z: h.o.z, side: h.side })); T.useMap(map, false); for (const [i, h] of houses().entries()) { assert.equal(h.id, back[i].id); assert.ok(Math.hypot(h.o.x - back[i].x, h.o.z - back[i].z) < 0.3 && h.side === -back[i].side, 'one door, whichever way you come'); } }
  }
});
check('a safe house with nobody looking: in you go, the chase ends once, heat gone, bounty yours, car mended, and out you come on your own side', () => {
  for (const [map, ids] of [['tokyo', ['ramp', 'solder', 'shed']], ['kite', ['lane', 'four']], ['pass', ['barn', 'mill']]]) for (const id of ids) for (const flip of [false, true]) {
    let worst = 9; const r = toHouse({ map, id, flip, after: 0.5 }), S = r.S, e = r.log.find((q) => q.type === 'escaped'), who = `${map} ${id}${flip ? ' the other way' : ''}`;
    assert.equal(r.n('escaped'), 1, `${who}: ${r.types}`); assert.equal(r.n('safe'), 1, who); assert.equal(r.n('safe-out'), 1, who); assert.equal(e.safe, r.h.name); assert.ok(e.bounty >= 1234 && Math.round(S.bank) === Math.round(e.bounty), `${who}: ${S.bank} banked of ${e.bounty}`);
    assert.ok(S.heat === 0 && S.bounty >= 0 && S.hp === 1 && S.flat === 0 && !S.nick && !S.house, who); assert.ok(S.x < 0 && Math.abs(S.B.phi) < 0.2 && S.B.V > 4, `${who}: x ${S.x.toFixed(1)}, ${S.B.V.toFixed(1)} m/s`); assert.ok(r.sim.den.closed(r.h) > 150, 'and that door stays shut for now');
  }
});
check('seen: the shutter stays shut, the radio says so, and the car stays yours', () => {
  const r = toHouse({ eyes: () => true, far: 60, greedy: true }); assert.equal(r.first.state, 'seen'); assert.ok(r.n('safe-shut') >= 1 && !r.n('safe-in') && !r.n('safe') && !r.n('escaped')); assert.ok(r.S.heat > 0); assert.ok(r.log.some((e) => e.type === 'radio' && RADIO.safeSeen.includes(e.text)), 'the radio says it');
  // nobody at the press, but somebody comes round the corner before the wheel is turned
  let went = 0; const late = toHouse({ far: 60, eyes: (t, S) => { if (S.house) went ||= t; return went > 0 && t > went + 0.4; } }); assert.ok(late.n('safe-in') === 1 && late.n('safe-shut') === 1 && !late.n('escaped') && !late.S.house, late.types.join(' ')); assert.ok(Math.abs(late.S.x) < 6 && late.S.heat > 0);
});
check('seen from a long way back is seen, and so is the lamp of the helicopter; seen half way in, you back out again and nothing is over', () => {
  const r = toHouse({ eyes: () => true, far: 180, greedy: true }); assert.equal(r.n('safe'), 0); assert.ok(r.n('safe-shut') >= 1);
  const { sim, h } = toHouse(); sim.S.heat = 4; sim.S.seen = false; sim.S.time += 999; assert.equal(sim.den.why(h), 'open'); sim.S.heli = { sees: true }; assert.equal(sim.den.why(h), 'seen'); sim.S.heli = null; sim.S.seen = true; sim.S.cops = []; assert.equal(sim.den.why(h), 'seen');
  for (const deep of [0.5, 1.2]) { let phases = '', far = 0; const late = toHouse({ far: 90, eyes: (t, S) => { const K = S.house; if (K && !phases.endsWith(K.phase)) phases += ` ${K.phase}`; if (K) far = Math.max(far, K.u); return (K && K.th > deep) || phases.includes('back'); } }); assert.equal(phases, ' in back'); assert.ok(late.n('safe-shut') === 1 && !late.n('safe') && !late.n('escaped') && late.S.heat > 0 && !late.S.house && Math.abs(late.S.x) < 7, `${late.types} x ${late.S.x}`); assert.ok(far < late.h.door + 3); }
});
check('the same door again: shut for three minutes, then open, and a different door is not', () => {
  const { sim, S, h } = toHouse(); assert.ok(RULES.again >= 120 && RULES.again <= 300); assert.equal(sim.den.why(h), 'used'); assert.equal(sim.den.why(houses().find((q) => q.id !== h.id)), 'open'); S.time += RULES.again - 20; assert.equal(sim.den.why(h), 'used'); S.time += 21; assert.equal(sim.den.why(h), 'open');
});
check('no chase: the door is open and mends the car, without closing it. In a race there is no door at all', () => {
  const r = toHouse({ level: 0 }); assert.ok(r.n('safe') === 1 && !r.n('escaped') && r.S.hp === 1); assert.equal(r.sim.den.why(r.h), 'open');
  const race = toHouse({ mode: 'race', max: 25 }); assert.ok(!race.n('safe-in') && !race.first && !race.S.den);
});
check('inside: a held breath of five seconds, any key cuts it short, and the car never touches the door, the walls or the gap in the rail', () => {
  const plain = {}, cut = {}; for (const [o, skip] of [[plain, false], [cut, true]]) {
    T.useMap('kite'); const h = houses().find((q) => q.id === 'four'), sim = createSim({ mode: 'play', seed: 9, config: { mode: 'roam', map: 'kite', start: { s: h.s - 100 } }, onEvent: (e) => { if (e.type === 'safe') o.at = t; if (e.type === 'safe-open') o.open = t; } }); let t = 0; const S = sim.S; S.B.V = 14; sim.police.force(2); let door = 9, rail = 9, was = null, jump = 0;
    while (!o.open || S.house) { if (!S.house) { S.cops = []; S.seen = false; S.unseen = 5; S.cooldown = 0; if (h.s - T.wrap(S.d) < 60) sim.den.turnIn(h.i); } else if (S.house.phase === 'in') { S.cops = []; S.seen = false; S.unseen = 5; S.cooldown = 0; } if (skip && o.at && t > o.at + 0.8) sim.den.skip(); sim.input.up = !S.house; sim.step(STEP); t += STEP; assert.ok(t < 60, 'it ends');
      const K = S.house; if (!K) { was = null; continue; } if (K.phase === 'in') assert.ok(K.th > -0.4 && K.th < 1.7, `pointing ${K.th.toFixed(2)}`); if (was && was.p === K.phase) jump = Math.max(jump, Math.hypot(K.a - was.a, K.u - was.u)); was = { a: K.a, u: K.u, p: K.phase };
      const c = Math.cos(K.th), s = Math.sin(K.th), L = S.car.l / 2, W = S.car.w / 2; for (const l of [-L, L]) for (const w of [-W, W]) { const a = K.a + c * l - s * w, u = K.u + s * l + c * w; if (u > h.w + 0.4 && u < h.door) rail = Math.min(rail, PLAN.open - Math.abs(a)); if (u >= h.door - 0.1 && u < h.door + 0.5) door = Math.min(door, PLAN.door - Math.abs(a)); if (u > h.door + 0.5) door = Math.min(door, PLAN.bay - Math.abs(a), h.door + PLAN.deep - u); } }
    assert.ok(door > 0.4, `${door.toFixed(2)} m to the door post`); assert.ok(rail > 0.5, `${rail.toFixed(2)} m to the end of the rail`); assert.ok(jump < 0.35, `moved ${jump.toFixed(2)} m in one step`); o.t = o.open - o.at;
  }
  say(`held ${plain.t.toFixed(1)} s, cut short ${cut.t.toFixed(1)} s`); assert.ok(plain.t > 4 && plain.t < 5.3); assert.ok(cut.t < 1.2); T.useMap('tokyo');
});
check('five levels, each with more to deal with than the last', () => {
  assert.equal(LEVELS.length, 6); for (let i = 2; i <= 5; i++) { const a = LEVELS[i - 1], b = LEVELS[i]; assert.ok(b.squad.length >= a.squad.length && b.cool > a.cool && b.see > a.see && b.pull < a.pull, `level ${i}`); }
  assert.ok(!LEVELS[2].block && LEVELS[3].rolling && !LEVELS[3].still && LEVELS[4].still && LEVELS[4].heli && !LEVELS[3].heli); assert.deepEqual(LEVELS[5].squad.filter((r) => r === 'elite').length, 2); assert.equal(LEVELS[1].boxes + LEVELS[1].pits, 0, 'level 1 only follows'); // one car on you, a second waiting further on
  assert.ok(UNITS.patrol.top < UNITS.swift.top && UNITS.swift.top < UNITS.elite.top && UNITS.heavy.mass > 2 * UNITS.swift.mass); assert.ok(TOW <= 0.3, 'the help a distant car gets stays small');
});
check('heat climbs one level at a time, stops at 3 in a race and at 5 on a free drive, and never starts in a trial', () => {
  for (const [mode, top] of [['free', 5], ['race', 3], ['trial', 0], ['zen', 0]]) {
    assert.equal(MODES[mode].police ? MODES[mode].heat : 0, top); const { sim } = chase({ mode, max: 0 }), seen = [0]; sim.S.chaseCd = 0;
    for (let i = 0; i < 60; i++) { if (MODES[mode].police) sim.police.raise(0.5); if (sim.S.heat !== seen.at(-1)) seen.push(sim.S.heat); assert.ok(sim.S.heatBar >= 0 && sim.S.heatBar <= 1); }
    assert.deepEqual(seen, Array.from({ length: top + 1 }, (_, i) => i), mode);
  }
});
check('they remember a car that got away, and forget it if you drive quietly', () => {
  const { S, sim } = chase({ max: 0 }); const run = () => { S.cops = []; S.cars = []; S.B.V = 20; sim.step(STEP); }; const lose = () => { let t = 0; while (S.heat && t < 90) { run(); t += STEP; } assert.equal(S.heat, 0); };
  S.heat = 0; S.chaseCd = 0; sim.police.start('spotted'); const first = S.heat; lose(); S.chaseCd = 0; sim.police.start('spotted'); assert.equal(first, 1); assert.equal(S.heat, 2, 'the second chase starts harder'); lose();
  for (let t = 0; t < 260 && !S.heat; t += STEP) { S.beat = null; run(); } if (S.heat) return; S.chaseCd = 0; sim.police.start('spotted'); assert.equal(S.heat, 1, 'and is forgotten in time');
});
check('they drive by the rules: no car appears in view, jumps, or beats its own top speed', () => {
  for (const level of [1, 3, 5]) {
    const was = new Map(); let jump = 0, fast = 0, made = 0, first = true;
    chase({ level, max: 45, seed: level, until: () => false, each: (S, sim) => {
      for (const u of S.cops) {
        const p = was.get(u.id), ds = Math.abs(u.d - S.d);
        const post = T.POLICE_POSTS.some((q) => Math.abs(T.gap(T.wrap(u.d), q.s)) < 25); // one that was parked by the road all along may of course pull out
        if (!p && !first && !post) { made++; assert.ok(ds > 90, `${u.role} appeared ${ds.toFixed(0)} m away`); if (ds < 640) assert.ok(u.pi || S.pi || !sim.police.sight(0, S.d, S.x, 0, u.d, 0) || u.d < S.d - 225, `${u.role} (${u.job}) appeared in plain sight at ${(u.d - S.d).toFixed(0)} m`); }
        if (p && p.pi === u.pi && !u.pi) jump = Math.max(jump, Math.abs(u.d - p.d) - Math.abs(u.V) * STEP * 1.3);
        fast = Math.max(fast, u.B.V / u.car.top); was.set(u.id, { d: u.d, pi: u.pi });
      } first = false; } });
    say(`level ${level}: ${made} called, furthest jump ${jump.toFixed(2)} m, fastest ${(fast * 100).toFixed(0)}% of top`); assert.ok(jump < 1.6, `moved ${jump.toFixed(2)} m in one step`); assert.ok(fast < 1.12, `${fast.toFixed(2)} of its top speed`);
  }
});
check('the first level can be lost, but takes some driving; the captain is another matter', () => {
  const one = [1, 2, 3, 4, 5, 6].map((seed) => chase({ level: 1, seed, max: 200 })), five = [1, 2, 3].map((seed) => chase({ level: 5, seed, max: 240 }));
  say('level 1', one.map((r) => `${r.end?.type} ${r.t.toFixed(0)}s`).join(', ')); say('level 5', five.map((r) => `${r.end?.type} ${r.t.toFixed(0)}s`).join(', '));
  assert.ok(one.filter((r) => r.end?.type === 'escaped').length >= 5 && one.every((r) => r.end?.type !== 'nabbed'), 'level 1 should be there to be lost'); const avg = (a) => a.reduce((s, r) => s + r.t, 0) / a.length; assert.ok(avg(one) > 35 && one.every((r) => r.t > 18), `level 1 is a chase, not a formality: ${avg(one).toFixed(0)} s`); assert.ok(five.every((r) => r.end?.type !== 'escaped' || r.t > 60), 'nobody walks away from the captain'); assert.ok(five.filter((r) => r.end?.type === 'escaped').length <= 1, 'level 5 let too many go');
});
check('a road block always has one gap a car fits through, seen from far enough away, with no spikes in it', () => {
  let made = 0; for (let seed = 1; seed <= 10; seed++) {
    const { S, sim } = chase({ max: 0, seed }); sim.police.force(4, true); const at = [300, 900, 1500, 2300, 3300, 4200].map((d) => S.d + d)[seed % 6]; if (T.inTunnel(0, T.wrap(at))) continue; S.cops.length = 0; S.strips.length = 0; S.closure = null; sim.police.block('static', at); const C = S.closure; made++;
    const wide = 2 * C.half; assert.ok(wide >= Math.max(...Object.values(CARS).map((c) => c.w)) + 1.6, `gap ${wide}`); assert.ok(C.gap - C.half > -C.wl - 0.5 && C.gap + C.half < C.wr + 0.5, 'the gap is on the road');
    for (const u of S.cops) if (u.job === 'parked') assert.ok(Math.abs(u.x - C.gap) - u.w / 2 >= C.half - 0.45, `a parked ${u.role} stands in the gap`); for (const s of S.strips) assert.ok(Math.abs(s.x - C.gap) - s.w / 2 >= C.half - 0.05, 'spikes in the gap');
  } assert.ok(made >= 6);
});
check('a closed road is seen in good time however fast you come, and says so earlier the faster you are', () => {
  let made = 0; for (const [map, V] of [['tokyo', 90], ['kite', 90], ['kite', 45]]) for (let seed = 1; seed <= 6; seed++) {
    T.useMap(map); const log = [], sim = createSim({ mode: 'play', seed, config: { mode: 'roam', map, car: 'skadi', start: { s: (T.LAP_LENGTH * seed) / 6.5 } }, onEvent: (e) => log.push(e) }), { S } = sim; if (T.inTunnel(0, S.d)) continue; sim.police.force(4, true); const at = S.d, warm = () => { S.cars.length = 0; S.cops = S.cops.filter((u) => u.closure); S.seen = true; S.unseen = S.bust = S.cooldown = 0; S.x = 0; S.B.phi = S.B.beta = S.B.r = 0; S.B.V = V; S.hp = 1; };
    for (let t = 0; t < 40 && !S.closure; t += STEP) { warm(); S.d = at + ((t * 40) % 900); sim.step(STEP); } const C = S.closure; if (!C || C.d - S.d < 140) continue; made++; const view = Math.min(260, V * 2.8);
    assert.ok(sim.police.sight(0, C.d - 125, 0, 0, C.d, 0), `${map}: not in sight from 125 m`); if (V > 80) { const own = sim.profile(S.car), here = own[Math.floor((T.wrap(C.d - 200) / T.LAP_LENGTH) * own.length) % own.length]; assert.ok(sim.police.sight(0, C.d - view, 0, 0, C.d, 0), `${map}: hidden until ${view.toFixed(0)} m at ${V} m/s (${here.toFixed(0)} possible)`); assert.ok(Math.max(...C.flares.map((f) => C.d - f.d)) > 200, 'the flares begin too late'); }
    for (let t = 0; t < 15 && !log.some((e) => e.type === 'block-near') && S.d < C.d; t += STEP) { warm(); sim.step(STEP); } const e = log.find((q) => q.type === 'block-near'); assert.ok(e && e.dist / V > 2.5, `${map}: told ${e?.dist.toFixed(0)} m before it`); 
  } say(`${made} closed roads`); assert.ok(made >= 5, `only ${made}`);
});
check('a car that waits further on is up to speed when a fast car gets there, not standing still', () => {
  for (const [role, V, far] of [['patrol', 55, 280], ['swift', 65, 300], ['elite', 72, 330]]) { const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'roam', map: 'tokyo', car: 'skadi', start: { s: 5350 } } }), { S } = sim; sim.police.force(3, true); S.cops.length = 0; const u = sim.police.add(role, { d: S.d + far, x: 3, V: 0, job: 'trap', lights: false }); let t = 0;
    for (; t < 14 && u.d - S.d > 12; t += STEP) { S.cars.length = 0; S.cops = [u]; S.strips.length = 0; S.closure = null; S.B.V = V; S.seen = true; S.unseen = 0; S.x = -3; S.B.phi = S.B.beta = S.B.r = 0; sim.step(STEP); } say(role, `${(u.V * 3.6).toFixed(0)} km/h as you come by at ${(V * 3.6).toFixed(0)}, after ${t.toFixed(1)} s`); assert.ok(u.V > V * 0.6, `${role} was doing ${u.V.toFixed(0)} of ${V} m/s`); }
});
check('spikes cost grip and speed for a while, then you are whole again', () => {
  const { S, sim } = chase({ max: 0 }); S.flat = 1; const e = { grip: 1, top: 1 }; sim.police.tyres(e); assert.ok(e.grip < 0.75 && e.top < 0.65); S.flat = 0; const w = { grip: 1, top: 1 }; sim.police.tyres(w); assert.deepEqual(w, { grip: 1, top: 1 });
});
check('stop and they box you in: a free drive loses the bounty and goes on, a race ends', () => {
  const r = chase({ level: 3, hands: sit, max: 60, until: (S, ev) => ev.released }); assert.ok(r.ev.boxed >= 1, 'no warning first'); assert.equal(r.ev.nabbed, 1); assert.ok(!r.ev.over); assert.equal(r.S.bounty, 0); assert.equal(r.S.heat, 0); assert.ok(r.S.chaseCd > 5, 'and a breather');
  const race = chase({ level: 2, mode: 'race', hands: sit, max: 60, until: (S, ev) => ev.over }); assert.equal(race.end?.type === 'nabbed' || race.S.reason === 'busted', true); assert.equal(race.S.reason, 'busted'); for (let i = 0; i < 240; i++) race.sim.step(STEP); assert.ok(race.S.B.V > -0.5, `caught, and still rolling backwards at ${race.S.B.V}`);
});
check('boost is a last chance once the bar is half full', () => {
  let used = 0; const r = chase({ level: 2, max: 40, hands: (inp, S, sim) => { sit(inp, S, sim); if (S.bust > 0.55 && !used) { S.boost = 1; inp.boost = true; used = S.bust; } }, until: (S, ev) => ev.breakout || ev.nabbed }); assert.equal(r.ev.breakout, 1); assert.ok(r.S.bust < used);
});
check('out of sight the bar fills, and lying low in a hiding place fills it faster', () => {
  const run = (hide) => { const { S, sim } = chase({ max: 0 }); sim.police.force(2, true); const h = hidesOf().find((q) => q.pi === 0 && !q.name.includes('LINE')) || hidesOf()[0]; S.cops.length = 0; S.pi = h.pi; if (h.pi) S.bs = h.s; S.d = Math.floor(S.d / T.LAP_LENGTH) * T.LAP_LENGTH + h.d + (hide ? 0 : 60); S.x = h.x * (hide ? 1 : 0); S.B.V = 0; S.cars = []; let t = 0; while (S.heat && t < 40) { S.cops = []; S.cars = []; Object.assign(sim.input, { up: false, down: S.B.V > 0.5 }); sim.step(STEP); t += STEP; } return t; };
  const open = run(false), hid = run(true); say(`lost in ${open.toFixed(1)} s in the open, ${hid.toFixed(1)} s hidden`); assert.ok(open < 30 && hid < open * 0.65, `${open} ${hid}`); assert.ok(hidesOf().length >= 4, 'enough places to hide');
});
check('a hit on the back wheel turns you round the way a real one would, and hits knock them out', () => {
  const { S, sim } = chase({ max: 0 }); S.cars = []; Object.assign(S.B, { V: 40, phi: 0, beta: 0, r: 0 }); S.x = 0; sim.input.axis = 0; sim.police.force(3, true); S.cops.length = 0; const u = sim.police.add('swift', { d: S.d - 3.5, x: 1.9, V: 41, phi: -0.14 }); u.touched = 0; const r0 = S.B.r; let r1 = 0; for (let i = 0; i < 24; i++) { S.cars = []; sim.step(STEP); r1 = Math.max(r1, S.B.r - r0); } assert.ok(r1 > 0.25, `pushed on the back right, the nose should come right: ${r1.toFixed(2)}`);
  let down = null; const w = chase({ max: 0 }); w.sim.police.force(3, true); w.S.cops.length = 0; const v = w.sim.police.add('patrol', { d: w.S.d + 12, x: w.S.x, V: 5 }); for (let i = 0; i < 240 && !down; i++) { w.S.cars = []; w.S.B.V = 55; w.S.x = v.x; w.sim.step(STEP); if (v.out) down = v; } assert.ok(down, 'a flat out hit should finish a patrol car'); assert.ok(w.ev.takedown >= 1 && w.S.takedowns >= 1);
});
check('no car is ever on the road that the renderer could not draw', () => {
  const most = {}; for (const seed of [2, 6, 12]) { const h = driver(seed % 4 ? 0.8 : 0.92); chase({ level: seed === 2 ? 5 : 4 + (seed % 2), seed, max: 110, hands: h, until: () => false, each: (S) => { const n = {}; for (const u of S.cops) n[u.role] = (n[u.role] || 0) + 1; for (const k in n) { most[k] = Math.max(most[k] || 0, n[k]); assert.ok(n[k] <= DRAWN[k], `${n[k]} ${k} at once`); } } }); }
  const { S, sim } = chase({ max: 0 }); sim.police.force(4, true); S.cops.length = 0; const made = [0, 1, 2, 3, 4, 5, 6].map((i) => sim.police.add('heavy', { d: S.d + 20 + i * 9, x: 2, job: 'parked' })).filter(Boolean); assert.equal(made.length, DRAWN.heavy, 'the next one is refused while you can see them all');
  made[0].d = S.d - 300; made[0].out = 1; assert.ok(sim.police.add('heavy', { d: S.d + 300, x: 2 }), 'a wreck far behind makes way'); assert.ok(!S.cops.includes(made[0])); say('most at once', JSON.stringify(most));
});
check('R does not get you out of an arrest, and is still free when nobody is near', () => {
  const tap = (level, seed) => { let k = 0; return chase({ level, seed, max: 90, hands: (inp, S, sim) => { sit(inp, S, sim); k++; inp.reset = S.bust > 0.3 && k % 60 < 30; } }); };
  for (const level of [1, 2, 3]) for (const seed of [1, 4]) { const r = tap(level, seed); assert.equal(r.end?.type, 'nabbed', `level ${level}, seed ${seed}: ${r.end?.type || 'still free'} after ${r.t.toFixed(0)} s`); }
  const { S, sim } = chase({ max: 0 }); S.cars = []; S.cops = []; S.B.V = 0; S.B.phi = 1.2; sim.input.reset = true; sim.step(STEP); assert.ok(S.B.V > 8 && Math.abs(S.B.phi) < 0.1, 'nobody near: back on the road and rolling');
});
check('a moving road block always leaves room to pass, for as long as it lasts', () => {
  let made = 0, least = 99; for (const level of [3, 4, 5]) for (const at of [300, 700, 2500, 3300, 3700]) {
    const { S, sim } = chase({ max: 0, seed: made + 1 }); sim.police.force(level, true); Object.assign(S, { cops: [], cars: [], strips: [], closure: null, pi: 0 }); S.d = Math.ceil(S.d / T.LAP_LENGTH) * T.LAP_LENGTH + at - 260; S.x = 0; sim.police.block('rolling', S.d + 260); const wall = S.cops.slice(), K = wall[0].block; assert.ok(wall.length >= 2); made++;
    for (let t = 0; t < 13; t += STEP) { S.cars = []; S.cops = S.cops.filter((u) => wall.includes(u)); S.pi = 0; S.d = Math.max(S.d, wall[0].d - 24); S.x = 0; S.B.V = Math.max(0, wall[0].B.V); S.B.phi = 0; sim.step(STEP); if (K.cars.length < 2) break;
      const p = T.sample(T.main, T.wrap(wall[0].d), {}), xs = wall.filter((u) => Math.abs(u.d - wall[0].d) < 7).map((u) => [u.x - u.w / 2, u.x + u.w / 2]).sort((a, b) => a[0] - b[0]); let from = -p.wl - T.WALL, room = 0; for (const [a, b] of xs) { room = Math.max(room, a - from); from = Math.max(from, b); } room = Math.max(room, (T.main.WB ? T.lookup(T.main, T.main.WB, wall[0].d) : p.wr) + T.WALL - from); least = Math.min(least, room); }
  } say(`${made} moving blocks, least room ${least.toFixed(1)} m`); assert.ok(least >= 3.6, `closed to ${least.toFixed(2)} m`);
});
check('a moving road block fits any road: on the mountain, two cars wide, one car may be all of it, and nothing ever loses its place', () => {
  let made = 0; for (const map of Object.keys(T.MAPS)) { T.useMap(map); for (let s = 200; s < T.LAP_LENGTH - 300; s += 310) for (const level of [3, 5]) {
    const sim = createSim({ mode: 'play', seed: s, config: { mode: 'race', car: 'bike', map, difficulty: 'redline' } }), S = sim.S; S.count = 0; sim.police.force(level, true); Object.assign(S, { cops: [], cars: [], strips: [], closure: null, pi: 0 }); S.d = s; S.B.V = 30; sim.police.block('rolling', s + 260); if (!S.cops.length) continue; made++;
    const at = T.sample(T.main, T.wrap(s + 260), {}); assert.ok(S.cops.length === 1 || S.cops.length * 2.1 + 4.4 <= at.bl + at.br, `${map}: ${S.cops.length} abreast at ${s}`); for (let i = 0; i < 90; i++) sim.step(STEP); for (const u of S.cops) assert.ok([u.d, u.x, u.V].every(Number.isFinite), `${map} ${s}: a police car is nowhere`);
  } } T.useMap(T.DEFAULT_MAP); assert.ok(made > 100, `${made}`);
});
check('ordinary traffic keeps the way to the gap clear', () => {
  let met = 0, plugged = 0; for (let seed = 1; seed <= 12; seed++) { const done = new Set(); chase({ level: 4, seed, max: 70, until: () => false, each: (S) => { const C = S.closure; if (!C || S.pi || done.has(C) || C.d - S.d > 150 || C.d - S.d < 100) return; done.add(C); met++; if (S.cars.some((o) => C.d - o.d > 3 && C.d - o.d < 150 && Math.abs(o.x - C.gap) < C.half + o.w / 2 - 0.6)) plugged++; } }); }
  say(`${met} closed roads met, traffic in line with the gap at ${plugged}`); assert.ok(met >= 8); assert.ok(plugged <= met * 0.1, `${plugged} of ${met}`);
});
check('when it is over they all go home, and only ramming a police car breaks the quiet', () => {
  for (const seed of [1, 4, 5]) for (const how of ['away', 'caught']) {
    const { S, sim } = chase({ max: 0, seed }); sim.police.force(4, true); S.cops.length = 0; S.strips.length = 0; S.closure = null; sim.police.block('static', S.d + 330); sim.police.add('heavy', { d: S.d + 420, x: 2, V: 0, phi: Math.PI, dir: -1, job: 'wait', closure: S.closure });
    if (how === 'away') { S.seen = false; S.unseen = 9; S.cooldown = 0.9999; S.cops = S.cops.filter((u) => u.job !== 'tail'); S.x = 0; for (let t = 0; t < 6 && S.heat; t += STEP) { S.cooldown = Math.max(S.cooldown, 0.9999); S.seen = false; sim.step(STEP); } } else { S.nick = 0.02; for (let i = 0; i < 9; i++) sim.step(STEP); }
    assert.equal(S.heat, 0, how); assert.ok(S.chaseCd > 5); assert.ok(!S.cops.some((u) => u.job === 'wait' || u.job === 'ram'), `${how}: a truck is still waiting`); assert.equal(S.strips.length, 0);
    S.hits += 5; S.nearMisses += 5; for (let i = 0; i < 60; i++) { S.cars = []; S.cops = []; S.hits++; S.B.V = 30; sim.step(STEP); } assert.equal(S.heat, 0, 'crashing in the quiet time woke them'); assert.equal(S.heatBar, 0);
    const u = sim.police.add('patrol', { d: S.d + 9, x: S.x, V: 5, job: 'tail' }); for (let i = 0; i < 90 && !S.heat; i++) { S.cars = []; S.B.V = 45; S.x = u.x; sim.step(STEP); } assert.ok(S.heat > 0, 'ramming one should');
  }
});
check('heat is for what you do: a slow driver is not hunted, and one patrol car lets a slow car go', () => {
  const far = (pace) => { const { S, sim } = chase({ max: 0, seed: 3 }); S.chaseCd = 0; sim.police.start('spotted'); const h = driver(pace); let t = 0; for (; t < 90 && S.heat; t += STEP) { S.seen = true; S.unseen = 0; S.cooldown = 0; S.cars = []; S.hits = 0; S.nearMisses = 0; S.cops = S.cops.filter((u) => Math.abs(u.d - S.d) > 12); h(sim.input, S, sim); sim.step(STEP); } return { up: S.heat + S.heatBar, t, S }; };
  const fast = far(0.94), slow = far(0.62); say(`90 s in sight: flat out ${fast.up.toFixed(2)}, slow ${slow.up.toFixed(2)} and let go after ${slow.t.toFixed(0)} s`); assert.ok(fast.up > 1.5); assert.equal(slow.S.heat, 0); assert.ok(slow.t > 45 && slow.t < 85, `${slow.t}`);
});
check('the flag counts as getting away; stopping in front of them does not', () => {
  const run = (reason) => { const r = chase({ level: 2, mode: reason === 'park' || reason === 'slip' ? 'free' : 'race', max: 6, until: () => false }), { S, sim, log } = r; S.bounty = 4000; const bank = S.bank; if (reason === 'finish') { S.lap = S.laps; S.sector = T.SECTORS.length - 1; S.d = S.laps * T.LAP_LENGTH - 0.4; S.pi = 0; S.B.V = 40; S.B.phi = 0; for (let i = 0; i < 9 && !S.done; i++) sim.step(STEP); } else { S.seen = reason !== 'slip'; sim.park(); } const e = log.find((x) => x.type === 'complete'); assert.ok(e, reason); return { e, bank, S }; };
  const f = run('finish'); assert.ok(f.e.chase.kept && f.e.bounty >= f.bank + 4000, `${f.e.bounty}`); assert.ok(f.e.bestChase.bounty >= 4000); const p = run('park'); assert.equal(p.e.chase.kept, false); assert.equal(p.e.chase.bounty, 4000); assert.equal(p.e.bounty, Math.round(p.bank)); assert.ok(run('slip').e.chase.kept);
});
check('the page gets what it needs', () => { const r = chase({ level: 4, max: 12, until: () => false }), h = policeHud(r.S, r.sim.police); for (const k of ['heat', 'heatBar', 'cooldown', 'bust', 'bounty', 'units', 'hides', 'seen', 'rear']) assert.ok(h[k] !== undefined, k); assert.equal(h.heat, 4); assert.ok(h.bounty > 0); });
check('every line on the radio is short, plain and finished', () => {
  const words = [...Object.values(RADIO).flat(), ...Object.values(POLICE_WORDS).flat()], o = { car: 'grand tourer', colour: colourWord('#d9d9d9'), place: 'Lantern Row' }; assert.ok(words.length > 80);
  for (const w of words) { const s = speak(w.replace('{n}', '100').replace('{side}', 'left'), o); assert.ok(!/[\u2013\u2014{}]|undefined|TODO/.test(s), s); assert.ok(s.length < 100, s); }
  for (const f of ['PoliceHud.jsx', 'radio.js', 'police.js']) assert.ok(!/[\u2013\u2014]/.test(readFileSync(new URL(`../src/game/${f}`, import.meta.url), 'utf8')), `a long dash in ${f}`);
});
check('let go means let go: whoever stood round you, there is an open lane in front of you, and so there is after Back on the road', () => {
  for (const map of ['pass', 'tokyo', 'kite']) for (const s of [647, 1975, 4554]) for (const again of [false, true]) { T.useMap(map); let out = 0; const sim = createSim({ mode: 'play', seed: 4, config: { mode: 'roam', map, police: true, start: { map, s } }, onEvent: (e) => { if (e.type === 'released') out++; } }), S = sim.S;
    sim.police.force(3); S.cops.length = 0; for (const [ds, x, dead] of [[5, 0, 1], [6, -3, 1], [6, 3, 0], [0.2, 2.4, 0], [0.2, -2.4, 1], [-6, 0, 0], [12, 1, 1]]) { const u = sim.police.add('patrol', { d: S.d + ds, x: clamp(S.x + x, 1 - T.sample(T.main, S.d, {}).bl, T.sample(T.main, S.d, {}).br - 1), V: 0 }) || S.cops[S.cops.length - 1]; if (dead) { u.out = 1; u.outT = 2; u.loose = true; } } const n = S.cops.length; assert.ok(n >= 5, `only ${n} came`);
    S.nick = 0.05; S.cars = []; if (again) { S.nick = 0; S.heat = 0; S.chaseCd = 20; for (const u of S.cops) if (!u.out) u.leave = true; sim.input.reset = true; } for (let i = 0; i < 12 && !(again ? i : out); i++) sim.step(STEP); sim.input.reset = false; if (!again) assert.equal(out, 1); assert.equal(S.heat, 0);
    const near = S.cops.filter((u) => !u.pi && u.d - S.d > 0 && u.d - S.d < 30 && Math.abs(u.x - S.x) < (u.w + S.car.w) / 2 + 0.2); assert.equal(near.length, 0, `${map} ${s}, ${again ? 'asked' : 'let go'}: ${near.map((u) => `${(u.d - S.d).toFixed(1)} m on, ${(u.x - S.x).toFixed(1)} across, out ${u.out}, ${u.W}`)} still in front of you`); assert.ok(Math.abs(S.B.phi) < 0.1);
    const d0 = S.dist; let t = 0; for (; t < 9 && S.dist - d0 < 40; t += STEP) { const k = T.curvature(T.main, S.d + 4), P = T.sample(T.main, S.d, {}); Object.assign(sim.input, { up: S.B.V < 13, down: false, axis: clamp(k * 14 - (S.B.phi + S.B.beta) * 2.4 - (S.x - clamp(S.x, 2.4 - P.bl, P.br - 2.4)) * 0.2, -1, 1) }); S.cars = []; sim.step(STEP); } assert.ok(t < 9, `${map} ${s}: ${(S.dist - d0).toFixed(0)} m in nine seconds`); }
});
check('Suzuka is a race circuit: no patrol, no parked car, no heat, and a chase ends at its gate', () => {
  T.useMap('suzuka'); const ev = [], sim = createSim({ mode: 'play', seed: 3, config: { mode: 'roam', car: 'wedge', map: 'suzuka' }, onEvent: (e) => ev.push(e) }), S = sim.S, go = driver(0.95); S.count = 0;
  for (let t = 0; t < 70; t += STEP) { go(sim.input, S, sim); sim.step(STEP); assert.ok(!S.heat && !S.cops.length && !S.posts.length && !S.beat, `police at ${t.toFixed(1)} s`); }
  S.heat = 3; S.chase = 40; S.bounty = 900; sim.police.arrive([]); for (let i = 0; i < 60; i++) sim.step(STEP); assert.equal(S.heat, 0); assert.equal(S.cops.length, 0); assert.equal(ev.filter((e) => e.type === 'escaped').length, 1); T.useMap('tokyo');
});
console.log(`\nREDLINE police: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
